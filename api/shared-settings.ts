import { isDeepStrictEqual } from 'node:util';
import { handleStorageCommand } from '../src/server/storageCommandHandler.js';
import { requiresStudentEditRevisions } from '../src/server/storageClientContract.js';
import { createStorageProjectionPatch } from '../src/server/storageProjection.js';
import { loadTeacherChanges, parseReadManifest } from '../src/server/storageProgressiveRead.js';
import { formatServerTiming, withStorageRequestTiming } from '../src/server/storageRequestTiming.js';
import { prioritizeStorageRead, StorageReadBusyError } from '../src/server/storageReadPriority.js';
import { loadScopedStorageChangesForRead, loadScopedStorageSnapshot, loadScopedStorageSnapshotForRead, loadScopedStorageMetadata, pollScopedStorageMetadata, loadStorageReadMarker, loadStorageSnapshot, loadStorageSnapshotForRead, loadStorageUpdatedAt } from '../src/server/storageV2Repository.js';
import { TEST_STUDENT_NUMBER } from '../src/lib/studentIdentity.js';

import {
  parseLibraryPlacementCommand,
  replaceSnapshotBooksWithAuthoritative,
  type LibraryPlacementCommand,
} from '../src/lib/canvasLibraryPlacement.js';
import { getDeviceSession, type RequestHeaders } from '../src/server/deviceSession.js';
import { isCrossSiteRequest } from '../src/server/requestRateLimit.js';
import { AUCTION_ITEM_IDS } from '../src/lib/currency.js';
import { createHash } from 'node:crypto';
import { getAuctionSealedWindow, redactSealedAuctionForStudent, type AuctionSealedWindow } from '../src/lib/auctionBidRules.js';
import { STUDENT_MUTABLE_MAP_FIELDS, STUDENT_MUTABLE_PROGRESS_FIELDS, STUDENT_MUTABLE_SHARED_FIELDS } from '../src/lib/studentSettingsUpdate.js';
import { competitionView, ensureCompetition, isCompetitionCommand, updateCompetitionSettings } from '../src/server/libraryCompetitionService.js';
import { placeCompetitionBook, competitionRecord, LibraryCompetitionError, loadCompetitionHistory, loadCompetitionRow } from '../src/server/libraryCompetitionRepository.js';

interface ApiRequest {
  readonly method?: string;
  readonly body?: unknown;
  readonly headers?: RequestHeaders;
  readonly query?: Record<string, string | readonly string[] | undefined>;
}

interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (statusCode: number) => ApiResponse;
  json: (body: unknown) => void;
}

interface SettingsRow {
  readonly id: string;
  readonly value: unknown;
  readonly updated_at?: string;
  readonly scope?: 'full' | 'student';
}

type WritableSettingsRow = {
  readonly id: typeof SETTINGS_ID;
  readonly value: Record<string, unknown>;
  readonly updated_at: string;
};

const SETTINGS_ID = 'school-timer-main';
const MAX_SETTINGS_BYTES = 1_048_576;
const UPDATED_AT_CACHE_TTL_MS = 1_000;
const STUDENT_SHARED_FIELDS = [
  'auctionBids',
  'auctionItems',
  'auctionBidHistory',
  'auctionAwards',
  'auctionMissions',
  'classroomRoleMission',
  'studentMissionVisibility',
  'classDonation',
  'studentShopCatalog',
  'studentStockMarket',
  'studentLife',
  'libraryCompetition',
  'dailyWriting',
  'studentSudoku',
  'studentNumberBaseball',
  'studentCircleDrawing',
  // Read-only for students: drives the break-end class prep banner and lock.
  'weeklySchedule',
  'weeklySubjects',
  'scheduleClockOffsetSeconds',
  'classPrepRelease',
] as const;
const STUDENT_SCOPED_MAP_FIELDS = [
  ...STUDENT_MUTABLE_MAP_FIELDS,
  'studentEconomy',
] as const;
const STUDENT_MUTABLE_FIELDS = new Set([
  ...STUDENT_MUTABLE_SHARED_FIELDS,
  ...STUDENT_MUTABLE_MAP_FIELDS,
  ...STUDENT_MUTABLE_PROGRESS_FIELDS,
  'studentEconomy',
]);

type UpdatedAtCache = {
  readonly url: string;
  readonly value: string | null;
  readonly expiresAt: number;
};

let updatedAtCache: UpdatedAtCache | null = null;
let updatedAtRequest: { readonly url: string; readonly promise: Promise<string | null> } | null = null;
let updatedAtCacheGeneration = 0;

const parseBody = (body: unknown) => {
  const parsed = typeof body === 'string' ? JSON.parse(body) : body;
  if (!parsed || typeof parsed !== 'object') return null;
  const value = Reflect.get(parsed, 'value');
  const expectedUpdatedAt = Reflect.get(parsed, 'expectedUpdatedAt');
  if (expectedUpdatedAt !== null && expectedUpdatedAt !== undefined && typeof expectedUpdatedAt !== 'string') return null;
  return { value, expectedUpdatedAt: expectedUpdatedAt ?? null } as const;
};

const asRecord = (value: unknown): Record<string, unknown> => (
  value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {}
);

const parseWritableRow = (value: unknown): WritableSettingsRow => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('SHARED_SETTINGS_DATABASE_INVALID_RESPONSE');
  }
  const id = Reflect.get(value, 'id');
  const rowValue = Reflect.get(value, 'value');
  const updatedAt = Reflect.get(value, 'updated_at');
  if (id !== SETTINGS_ID || !rowValue || typeof rowValue !== 'object' || Array.isArray(rowValue)
    || typeof updatedAt !== 'string' || !Number.isFinite(Date.parse(updatedAt))) {
    throw new Error('SHARED_SETTINGS_DATABASE_INVALID_RESPONSE');
  }
  return { id: SETTINGS_ID, value: asRecord(rowValue), updated_at: updatedAt };
};

const valuesEqual = (left: unknown, right: unknown) => isDeepStrictEqual(left, right);

const getProtectedCurrencyHistoryEntries = (value: unknown, studentNumber: number) => {
  const entries = asRecord(value)[String(studentNumber)];
  return Array.isArray(entries)
    ? entries.filter((entry) => {
        const reason = asRecord(entry).reason;
        return reason === 'shop_purchase'
          || reason === 'stock_trade'
          || reason === 'bank_transfer'
          || reason === 'teacher_deduction'
          || reason === 'reset';
      })
    : [];
};

const onlyOwnMapEntryChanged = (
  previous: unknown,
  next: unknown,
  studentNumber: number,
  missingValue?: unknown,
) => {
  const studentKey = String(studentNumber);
  const previousRecord = asRecord(previous);
  const nextRecord = asRecord(next);
  const keys = new Set([...Object.keys(previousRecord), ...Object.keys(nextRecord)]);
  for (const key of keys) {
    const previousValue = key in previousRecord ? previousRecord[key] : missingValue;
    const nextValue = key in nextRecord ? nextRecord[key] : missingValue;
    if (key !== studentKey && !valuesEqual(previousValue, nextValue)) return false;
  }
  return true;
};

const onlyOwnProgressChanged = (
  previous: unknown,
  next: unknown,
  studentNumber: number,
) => {
  const prefix = `${studentNumber}:`;
  const previousRecord = asRecord(previous);
  const nextRecord = asRecord(next);
  const keys = new Set([...Object.keys(previousRecord), ...Object.keys(nextRecord)]);
  for (const key of keys) {
    if (!key.startsWith(prefix) && !valuesEqual(previousRecord[key], nextRecord[key])) return false;
  }
  return true;
};

const canStudentUpdate = (previous: unknown, next: unknown, studentNumber: number) => {
  const previousRecord = asRecord(previous);
  const nextRecord = asRecord(next);
  const keys = new Set([...Object.keys(previousRecord), ...Object.keys(nextRecord)]);
  for (const key of keys) {
    if (!STUDENT_MUTABLE_FIELDS.has(key) && !valuesEqual(previousRecord[key], nextRecord[key])) return false;
  }

  for (const key of ['currencyBalances', 'currencyHistory', 'studentEmotionHistory', 'studentPets', 'studentEconomy']) {
    const missingValue = key === 'currencyBalances' ? 100 : key === 'currencyHistory' ? [] : undefined;
    if (!onlyOwnMapEntryChanged(previousRecord[key], nextRecord[key], studentNumber, missingValue)) return false;
  }
  const previousStudentEconomy = asRecord(previousRecord.studentEconomy)[String(studentNumber)];
  const nextStudentEconomy = asRecord(nextRecord.studentEconomy)[String(studentNumber)];
  if (!valuesEqual(previousStudentEconomy, nextStudentEconomy)) return false;
  if (!valuesEqual(
    getProtectedCurrencyHistoryEntries(previousRecord.currencyHistory, studentNumber),
    getProtectedCurrencyHistoryEntries(nextRecord.currencyHistory, studentNumber),
  )) return false;
  if (!onlyOwnProgressChanged(previousRecord.studentSudoku, nextRecord.studentSudoku, studentNumber)) return false;
  if (!onlyOwnProgressChanged(previousRecord.studentNumberBaseball, nextRecord.studentNumberBaseball, studentNumber)) return false;
  // Scores are written only by the storage command, which rescores the drawing on the server.
  return valuesEqual(previousRecord.studentCircleDrawing, nextRecord.studentCircleDrawing);
};

const mergeStudentUpdate = (previous: unknown, next: unknown) => {
  const previousRecord = asRecord(previous);
  const nextRecord = asRecord(next);
  const merged = { ...previousRecord, ...nextRecord };
  for (const key of STUDENT_SCOPED_MAP_FIELDS) {
    if (!(key in nextRecord)) continue;
    merged[key] = { ...asRecord(previousRecord[key]), ...asRecord(nextRecord[key]) };
  }
  return merged;
};

const getConfiguration = () => {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const sessionSecret = process.env.DEVICE_SESSION_SECRET;
  return url && key && sessionSecret?.length >= 32 ? { url: url.replace(/\/$/, ''), key, sessionSecret } : null;
};

const supabaseHeaders = (key: string) => ({
  Accept: 'application/json',
  apikey: key,
  Authorization: `Bearer ${key}`,
});

const loadRow = async (url: string, key: string, readOnly = false) => {
  if (process.env.STORAGE_PROTOCOL_VERSION === '2') {
    const snapshot = await (readOnly ? loadStorageSnapshotForRead : loadStorageSnapshot)({ url, key });
    return { id: 'school-timer-main' as const, value: snapshot.value, updated_at: snapshot.updated_at,
      storagePatch: createStorageProjectionPatch(snapshot, snapshot.value, true) };
  }
  const result = await fetch(`${url}/rest/v1/app_settings?id=eq.${SETTINGS_ID}&select=id,value,updated_at`, {
    headers: supabaseHeaders(key),
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) throw new Error(`SHARED_SETTINGS_READ_HTTP_${result.status}`);
  const rows: unknown = await result.json();
  if (!Array.isArray(rows)) throw new Error('SHARED_SETTINGS_DATABASE_INVALID_RESPONSE');
  return rows.length > 0 ? parseWritableRow(rows[0]) : null;
};

const nextUpdatedAt = (currentUpdatedAt: string | null): string => {
  const currentTime = currentUpdatedAt === null ? -1 : Date.parse(currentUpdatedAt);
  if (currentUpdatedAt !== null && !Number.isFinite(currentTime)) {
    throw new Error('SHARED_SETTINGS_DATABASE_INVALID_RESPONSE');
  }
  return new Date(Math.max(Date.now(), currentTime + 1)).toISOString();
};

const cacheUpdatedAt = (url: string, updatedAt: string) => {
  updatedAtCacheGeneration += 1;
  updatedAtCache = {
    url,
    value: updatedAt,
    expiresAt: Date.now() + UPDATED_AT_CACHE_TTL_MS,
  };
};

/**
 * `window` is the lunch window when the caller already knows it; otherwise it is read from the
 * timetable in `value`, which every student scope that carries bids also reads.
 */
const projectStudentValue = (value: unknown, studentNumber: number, window?: AuctionSealedWindow | null): Record<string, unknown> => {
  const source = asRecord(value);
  const studentKey = String(studentNumber);
  const projected = Object.fromEntries([
    ...STUDENT_SHARED_FIELDS.map((field) => [field, source[field]]),
    ...STUDENT_SCOPED_MAP_FIELDS.map((field) => {
      const ownValue = asRecord(source[field])[studentKey];
      return [field, ownValue === undefined ? {} : { [studentKey]: ownValue }];
    }),
  ]);
  if (process.env.STORAGE_PROTOCOL_VERSION === '2') {
    const life = asRecord(projected.studentLife);
    projected.studentLife = { ...life, letters: Array.isArray(life.letters) ? life.letters.filter(letter => {
      const entry = asRecord(letter);
      return entry.recipient === studentNumber || entry.senderStudentNumber === studentNumber;
    }) : [] };
    for (const field of STUDENT_MUTABLE_PROGRESS_FIELDS) projected[field] = Object.fromEntries(
      Object.entries(asRecord(projected[field])).filter(([key]) => key.startsWith(`${studentNumber}:`)),
    );
  }
  return redactSealedAuctionForStudent(projected, studentNumber, window === undefined
    ? getAuctionSealedWindow(Date.now(), source.weeklySchedule, source.scheduleClockOffsetSeconds) : window);
};

const saveValue = async (
  url: string,
  key: string,
  current: WritableSettingsRow | null,
  value: Record<string, unknown>,
  updatedAt: string,
): Promise<'saved' | 'conflict'> => {
  const endpoint = current
    ? `${url}/rest/v1/app_settings?id=eq.${SETTINGS_ID}&updated_at=eq.${encodeURIComponent(current.updated_at)}&select=id`
    : `${url}/rest/v1/app_settings?select=id`;
  const result = await fetch(endpoint, {
    method: current ? 'PATCH' : 'POST',
    headers: {
      ...supabaseHeaders(key),
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(current
      ? { value, updated_at: updatedAt }
      : { id: SETTINGS_ID, value, updated_at: updatedAt }),
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) {
    if (!current) {
      const failure: unknown = await result.json().catch(() => null);
      if (result.status === 409 || asRecord(failure).code === '23505') return 'conflict';
    }
    throw new Error(`SHARED_SETTINGS_WRITE_HTTP_${result.status}`);
  }
  const savedRows: unknown = await result.json();
  if (!Array.isArray(savedRows)) throw new Error('SHARED_SETTINGS_DATABASE_INVALID_RESPONSE');
  return savedRows.length > 0 ? 'saved' : 'conflict';
};

const waitForRetry = async () => {
  const delayMs = 20 + Math.floor(Math.random() * 81);
  await new Promise<void>((resolve) => setTimeout(resolve, delayMs));
};
const hasLibraryProjectionCapability = (headers: RequestHeaders | undefined): boolean =>
  Object.entries(headers ?? {}).some(([name, value]) => name.toLowerCase() === 'x-storage-projection' && value === '1');

const handleLibraryPlacement = async (
  command: LibraryPlacementCommand,
  studentNumber: number,
  configuration: { readonly url: string; readonly key: string },
  response: ApiResponse,
) => {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const { book, row } = await placeCompetitionBook(configuration, studentNumber, command);
      const value = projectStudentValue(row.value, studentNumber);
      cacheUpdatedAt(configuration.url, row.updated_at);
      response.status(200).json({ book, updatedAt: row.updated_at, value,
        storagePatch: createStorageProjectionPatch(row, value) });
      return;
    } catch (error) {
      if (attempt === 0 && error instanceof LibraryCompetitionError && error.code === 'LIBRARY_SEASON_ROLLOVER_REQUIRED') {
        await ensureCompetition(configuration, false);
        continue;
      }
      const ambiguous = error instanceof TypeError || (error instanceof DOMException && error.name === 'TimeoutError');
      if (attempt === 0 && ambiguous) continue;
      throw error;
    }
  }
};

// Each bid changes the bid history, so reading it as one part re-sent the whole class history to every student.
const BID_HISTORY_PATH = '/auctionBidHistory';
const BID_HISTORY_ITEM_PATHS = AUCTION_ITEM_IDS.map(itemId => `${BID_HISTORY_PATH}/${itemId}`);
const bidItemReadsEnabled = (): boolean => process.env.STORAGE_BID_ITEM_READS === '1';
const studentReadScope = (studentNumber: number, bidItems = false): import('../src/server/storageScope.js').StorageScope => ({
  resources: [
    ...STUDENT_SHARED_FIELDS.filter(field => field !== 'studentLife').flatMap(field => (
      bidItems && `/${field}` === BID_HISTORY_PATH ? BID_HISTORY_ITEM_PATHS.map(path => ({ path })) : [{
        path: `/${field}`,
        ...(STUDENT_MUTABLE_PROGRESS_FIELDS.some(progress => progress === field) ? { students: [studentNumber] } : {}),
      }]
    )),
    // Fetch only this mailbox in PostgreSQL, rather than transferring every
    // student's letters to the Function and discarding them afterwards.
    { path: '/studentLife/letters', mail: { actor: studentNumber, direction: 'participant' } },
    { path: '/studentLife/books' },
    { path: '/studentLife/failureStories' },
    { path: '/studentLife/failureProfileAssignments' },
    ...STUDENT_SCOPED_MAP_FIELDS.filter(field => field !== 'currencyBalances' && field !== 'currencyHistory')
      .map(field => ({ path: `/${field}`, students: [studentNumber] })),
  ],
  wallets: [studentNumber],
  history: [studentNumber],
  writeResources: [],
  writeWallets: [],
});

/** A student manifest names only this student's read selectors and wallet. */
const parseStudentReadManifest = (raw: unknown, studentNumber: number, bidItems: boolean): Record<string, string> | null => {
  if (raw === undefined) return null;
  if (typeof raw !== 'string' || raw.length > 32768) throw new Error('STORAGE_INVALID_READ_MANIFEST');
  const known = parseReadManifest(JSON.parse(raw));
  const keysOf = (items: boolean) => [...studentReadScope(studentNumber, items).resources.map(selection => `scope:${selection.path}`), `wallet:${studentNumber}`, LUNCH_SEAL_PART];
  const allowed = new Set([...keysOf(false), ...keysOf(true)]);
  if (Object.keys(known).some(name => !allowed.has(name))) throw new Error('STORAGE_INVALID_READ_MANIFEST');
  // Digests of the other bid-history layout are ignored, so a screen open across a flag change re-reads that part once.
  const current = new Set(keysOf(bidItems));
  return Object.fromEntries(Object.entries(known).filter(([name]) => current.has(name)));
};

// Lunch bids are hidden from other students. A change read only carries the parts that changed, so
// the timetable deciding lunch is kept per Function instance, keyed by its parts' digests.
const LUNCH_SEAL_PART = 'scope:/auctionLunchSeal';
const SCHEDULE_PATHS = ['/weeklySchedule', '/scheduleClockOffsetSeconds'] as const;
const OPEN_SEAL_TOKEN = createHash('md5').update('open').digest('hex');
let scheduleCache: { readonly key: string; readonly weeklySchedule: unknown; readonly offset: unknown } | null = null;
const sealTokenOf = (window: AuctionSealedWindow | null) => window
  ? createHash('md5').update(`sealed:${window.startMs}:${window.endMs}`).digest('hex') : OPEN_SEAL_TOKEN;
const isAuctionBidPart = (name: string) => name === 'scope:/auctionBids' || name.startsWith(`scope:${BID_HISTORY_PATH}`);

const loadLunchSchedule = async (url: string, key: string, changes: { manifest: Record<string, string>; complete: boolean; snapshot: { value: Record<string, unknown> } }) => {
  const { manifest, complete, snapshot: { value } } = changes;
  const cacheKey = SCHEDULE_PATHS.map(path => manifest[`scope:${path}`] ?? '').join('|');
  // A complete read holds the whole scope, so a missing timetable means there is none.
  if (complete || ('weeklySchedule' in value && 'scheduleClockOffsetSeconds' in value)) {
    scheduleCache = { key: cacheKey, weeklySchedule: value.weeklySchedule, offset: value.scheduleClockOffsetSeconds };
  } else if (scheduleCache?.key !== cacheKey) {
    const row = await loadScopedStorageSnapshotForRead({ url, key }, { resources: SCHEDULE_PATHS.map(path => ({ path })),
      wallets: [], history: [], writeResources: [], writeWallets: [], revisionKeys: [] });
    scheduleCache = { key: cacheKey, weeklySchedule: row.value.weeklySchedule, offset: row.value.scheduleClockOffsetSeconds };
  }
  return scheduleCache;
};

const loadStudentChanges = async (url: string, key: string, studentNumber: number, known: Record<string, string> | null, bidItems: boolean) => {
  const scope = studentReadScope(studentNumber, bidItems);
  const shownToken = known?.[LUNCH_SEAL_PART];
  const storedKnown = known && Object.fromEntries(Object.entries(known).filter(([name]) => name !== LUNCH_SEAL_PART));
  let changes = await loadScopedStorageChangesForRead({ url, key }, scope, storedKnown);
  const schedule = await loadLunchSchedule(url, key, changes);
  const window = getAuctionSealedWindow(Date.now(), schedule.weeklySchedule, schedule.offset);
  const token = sealTokenOf(window);
  // Digests track stored rows, not what the student was shown. After a lunch the browser holds bids
  // with the lunch bids left out, so its bid parts are sent again; entering lunch needs nothing,
  // because everything the browser already holds was visible.
  if (storedKnown && shownToken !== undefined && shownToken !== OPEN_SEAL_TOKEN && shownToken !== token) {
    changes = await loadScopedStorageChangesForRead({ url, key }, scope,
      Object.fromEntries(Object.entries(storedKnown).filter(([name]) => !isAuctionBidPart(name))));
  }
  const { snapshot, complete } = changes;
  const manifest = { ...changes.manifest, [LUNCH_SEAL_PART]: token };
  const value = projectStudentValue(snapshot.value, studentNumber, window);
  return { id: SETTINGS_ID, value, updated_at: snapshot.updated_at, scope: 'student' as const, readManifest: manifest,
    ...(snapshot.readVersion ? { readVersion: snapshot.readVersion } : {}),
    ...(snapshot.readMarker ? { readMarker: snapshot.readMarker } : {}),
    storagePatch: createStorageProjectionPatch(snapshot, value, complete) };
};
const loadStudentRow = async (url: string, key: string, studentNumber: number, overview = false) => {
  if (process.env.STORAGE_PROTOCOL_VERSION === '2') {
    // The existing scoped RPC supports classroom students 1..23; keep the test entry compatible.
    const fullScope = studentReadScope(studentNumber);
    const overviewFields = new Set(['/auctionBids', '/auctionItems', '/auctionBidHistory', '/auctionAwards', '/studentEmotionHistory', '/studentPets', '/studentEconomy', '/studentLife/letters', '/studentLife/failureProfileAssignments',
      '/weeklySchedule', '/weeklySubjects', '/scheduleClockOffsetSeconds', '/classPrepRelease']);
    const partial = overview && studentNumber !== TEST_STUDENT_NUMBER;
    const scope = partial ? { ...fullScope, resources: fullScope.resources.filter(selection => overviewFields.has(selection.path)), history: [] } : fullScope;
    const row = studentNumber === TEST_STUDENT_NUMBER
      ? await loadStorageSnapshotForRead({ url, key })
      : await loadScopedStorageSnapshotForRead({ url, key }, scope);
    const value = projectStudentValue(row.value, studentNumber);
    return { id: SETTINGS_ID, value, updated_at: row.updated_at, scope: 'student' as const,
      ...(row.kind === 'scoped' && row.readVersion ? { readVersion: row.readVersion } : {}),
      ...(row.kind === 'scoped' && row.readMarker ? { readMarker: row.readMarker } : {}),
      ...(partial ? { readScope: 'overview' as const } : {}),
      storagePatch: createStorageProjectionPatch(row, value, !partial) };
  }
  const studentKey = String(studentNumber);
  const select = [
    'id',
    'updated_at',
    ...STUDENT_SHARED_FIELDS.map((field) => `${field}:value->${field}`),
    ...STUDENT_SCOPED_MAP_FIELDS.map((field) => `${field}:value->${field}->"${studentKey}"`),
  ].join(',');
  const endpoint = new URL(`${url}/rest/v1/app_settings`);
  endpoint.searchParams.set('id', `eq.${SETTINGS_ID}`);
  endpoint.searchParams.set('select', select);
  const result = await fetch(endpoint, {
    headers: supabaseHeaders(key),
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) throw new Error(`SHARED_SETTINGS_READ_HTTP_${result.status}`);
  const rows: unknown = await result.json();
  if (!Array.isArray(rows) || rows.length === 0 || !rows[0] || typeof rows[0] !== 'object') return null;
  const projectedRow = rows[0];
  const value = redactSealedAuctionForStudent(Object.fromEntries([
    ...STUDENT_SHARED_FIELDS.map((field) => [field, Reflect.get(projectedRow, field)]),
    ...STUDENT_SCOPED_MAP_FIELDS.map((field) => {
      const ownValue = Reflect.get(projectedRow, field);
      return [field, ownValue === null || ownValue === undefined ? {} : { [studentKey]: ownValue }];
    }),
  ]), studentNumber, getAuctionSealedWindow(Date.now(), Reflect.get(projectedRow, 'weeklySchedule'), Reflect.get(projectedRow, 'scheduleClockOffsetSeconds')));
  const updatedAt = Reflect.get(projectedRow, 'updated_at');
  return {
    id: SETTINGS_ID,
    value,
    updated_at: typeof updatedAt === 'string' ? updatedAt : undefined,
    scope: 'student' as const,
  };
};

const loadUpdatedAt = async (url: string, key: string) => {
  if (process.env.STORAGE_PROTOCOL_VERSION === '2') return loadStorageUpdatedAt({ url, key });
  if (updatedAtCache?.url === url && updatedAtCache.expiresAt > Date.now()) {
    return updatedAtCache.value;
  }
  if (updatedAtRequest?.url === url) return updatedAtRequest.promise;

  const cacheGeneration = updatedAtCacheGeneration;
  const cacheExpiresAt = Date.now() + UPDATED_AT_CACHE_TTL_MS;
  const fetchPromise = (async () => {
    const result = await fetch(`${url}/rest/v1/app_settings?id=eq.${SETTINGS_ID}&select=updated_at`, {
      headers: supabaseHeaders(key),
      signal: AbortSignal.timeout(8000),
    });
    if (!result.ok) throw new Error(`SHARED_SETTINGS_READ_HTTP_${result.status}`);
    const rows: unknown = await result.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const updatedAt = Reflect.get(rows[0], 'updated_at');
    return typeof updatedAt === 'string' ? updatedAt : null;
  })();
  const promise = fetchPromise.then((value) => {
    if (cacheGeneration !== updatedAtCacheGeneration && updatedAtCache?.url === url) {
      return updatedAtCache.value;
    }
    updatedAtCache = { url, value, expiresAt: cacheExpiresAt };
    return value;
  });
  const request = { url, promise };
  updatedAtRequest = request;

  try {
    return await promise;
  } finally {
    if (updatedAtRequest === request) updatedAtRequest = null;
  }
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  const startedAt = Date.now();
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Storage-Edit-Revisions', requiresStudentEditRevisions() ? 'required' : 'optional');
  const configuration = getConfiguration();
  if (!configuration) {
    response.status(503).json({ error: 'SHARED_SETTINGS_NOT_CONFIGURED' });
    return;
  }
  const device = getDeviceSession(request.headers, configuration.sessionSecret);
  if (!device) {
    response.status(401).json({ error: 'DEVICE_REGISTRATION_REQUIRED' });
    return;
  }
  // A registered teacher keeps the teacher cookie when opening a student's screen.
  // Narrow only settings reads. Commands and receipts still use the authenticated device.
  const view = request.method === 'GET' && request.query?.requestId === undefined
    ? Object.entries(request.headers ?? {}).find(([name]) => name.toLowerCase() === 'x-storage-student-view')?.[1]
    : undefined;
  if (view !== undefined && (typeof view !== 'string' || !/^(?:[1-9]|1[0-9]|2[0-3])$/.test(view))) {
    response.status(400).json({ error: 'INVALID_STUDENT_VIEW' }); return;
  }
  if (device.role === 'student' && view !== undefined && Number(view) !== device.studentNumber) {
    response.status(403).json({ error: 'STUDENT_FORBIDDEN' }); return;
  }
  const session = device.role === 'teacher' && view !== undefined
    ? { role: 'student' as const, studentNumber: Number(view), expiresAt: device.expiresAt }
    : device;
  if (request.method === 'POST' || (request.method === 'GET' && request.query?.requestId !== undefined)) {
    if (request.method === 'POST' && isCrossSiteRequest(request.headers)) {
      response.status(403).json({ error: 'CROSS_SITE_REQUEST_BLOCKED' }); return;
    }
    await handleStorageCommand(request, response, configuration, session, projectStudentValue);
    return;
  }
  if (request.method === 'GET') {
    try {
      await prioritizeStorageRead(session.role, async () => {
        if (request.query?.libraryCompetitionHistory === '1') {
          const month = request.query.month;
          if (month !== undefined && (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month))) {
            response.status(400).json({ error: 'INVALID_LIBRARY_COMPETITION_COMMAND' });
            return;
          }
          response.status(200).json(await loadCompetitionHistory(configuration, typeof month === 'string' ? month : undefined));
          return;
        }
        if (request.query?.libraryCompetition === '1') {
          if (process.env.STORAGE_PROTOCOL_VERSION === '2' && !hasLibraryProjectionCapability(request.headers)) {
            response.status(426).json({ error: 'STORAGE_PROTOCOL_UPGRADE_REQUIRED' }); return;
          }
          const row = await loadCompetitionRow(configuration);
          const value = session.role === 'teacher' ? row?.value ?? {} : projectStudentValue(row?.value, session.studentNumber);
          response.status(200).json({ ok: true, competition: competitionView(row), value, ...(row ? { storagePatch: createStorageProjectionPatch(row, value) } : {}), updatedAt: row?.updated_at ?? null, rolledOver: false });
          return;
        }
        const metadataOnly = request.query?.metadata === '1';
        if (metadataOnly) {
          if (process.env.STORAGE_PROTOCOL_VERSION === '2' && ['1', '2'].includes(process.env.STORAGE_SCOPED_POLLING ?? '')
            && request.query?.scoped === '1' && session.role === 'student' && session.studentNumber !== TEST_STUDENT_NUMBER) {
            const knownReadMarker = request.query?.knownReadMarker;
            const scope = studentReadScope(session.studentNumber, bidItemReadsEnabled() && request.query?.bidItems === '1');
            if (process.env.STORAGE_SCOPED_POLLING === '2') {
              response.status(200).json(await pollScopedStorageMetadata(configuration, scope,
                typeof knownReadMarker === 'string' && /^[a-f0-9]{32}$/.test(knownReadMarker) ? knownReadMarker : null));
              return;
            }
            if (typeof knownReadMarker === 'string' && /^[a-f0-9]{32}$/.test(knownReadMarker)) {
              const marker = await loadStorageReadMarker(configuration);
              if (marker.readMarker === knownReadMarker) {
                response.status(200).json({ ...marker, unchanged: true });
                return;
              }
            }
            response.status(200).json(await loadScopedStorageMetadata(configuration, scope));
            return;
          }
          response.status(200).json({ updatedAt: await loadUpdatedAt(configuration.url, configuration.key),
            ...(request.query?.capabilities === '1' ? { storageCapabilities: {
              receiptOnly: true, editRevisionsRequired: requiresStudentEditRevisions(),
            } } : {}),
          });
          return;
        }
        const shouldLoadFullRow = session.role === 'teacher';
        if (shouldLoadFullRow && process.env.STORAGE_PROTOCOL_VERSION === '2' && process.env.STORAGE_PROGRESSIVE_READS === '1'
          && request.query?.changes === '1') {
          const raw = Object.entries(request.headers ?? {}).find(([name]) => name.toLowerCase() === 'x-storage-read-manifest')?.[1];
          let known: Record<string, string> | null = null;
          if (raw !== undefined) {
            try {
              if (typeof raw !== 'string' || raw.length > 32768) throw new Error('INVALID');
              known = parseReadManifest(JSON.parse(raw));
            } catch {
              response.status(400).json({ error: 'STORAGE_INVALID_READ_MANIFEST' }); return;
            }
          }
          const row = await withStorageRequestTiming(async timing => {
            try { return await loadTeacherChanges(configuration, known); }
            finally { response.setHeader('Server-Timing', formatServerTiming(Date.now() - startedAt, timing)); }
          });
          if (row.storagePatch.complete && Object.entries(request.headers ?? {}).some(([name, value]) => name.toLowerCase() === 'x-storage-compact' && value === '1')) {
            const { value: _value, ...compact } = row;
            response.status(200).json({ ...compact, encoding: 'storage-patch' });
          } else response.status(200).json(row);
          return;
        }
        if (!shouldLoadFullRow && Object.entries(request.headers ?? {}).some(([name, value]) => name.toLowerCase() === 'x-storage-changes' && value === '1')
          && request.query?.overview !== '1' && process.env.STORAGE_PROTOCOL_VERSION === '2'
          && process.env.STORAGE_STUDENT_CHANGES === '1' && session.studentNumber !== TEST_STUDENT_NUMBER) {
          let known: Record<string, string> | null;
          const bidItems = bidItemReadsEnabled()
            && Object.entries(request.headers ?? {}).some(([name, value]) => name.toLowerCase() === 'x-storage-bid-items' && value === '1');
          try {
            known = parseStudentReadManifest(Object.entries(request.headers ?? {}).find(([name]) => name.toLowerCase() === 'x-storage-read-manifest')?.[1], session.studentNumber, bidItems);
          } catch {
            response.status(400).json({ error: 'STORAGE_INVALID_READ_MANIFEST' }); return;
          }
          const row = await withStorageRequestTiming(async timing => {
            try { return await loadStudentChanges(configuration.url, configuration.key, session.studentNumber, known, bidItems); }
            finally { response.setHeader('Server-Timing', formatServerTiming(Date.now() - startedAt, timing)); }
          });
          if (row.storagePatch.complete && Object.entries(request.headers ?? {}).some(([name, value]) => name.toLowerCase() === 'x-storage-compact' && value === '1')) {
            const { value: _value, ...compact } = row;
            response.status(200).json({ ...compact, encoding: 'storage-patch' });
          } else response.status(200).json(row);
          return;
        }
        const row = shouldLoadFullRow
          ? await loadRow(configuration.url, configuration.key, true)
          : await loadStudentRow(configuration.url, configuration.key, session.studentNumber,
            request.query?.overview === '1' && process.env.STORAGE_PROGRESSIVE_READS === '1');
        const payload = row && shouldLoadFullRow ? { ...row, scope: 'full' } : row;
        if (payload && 'storagePatch' in payload && asRecord(payload.storagePatch).complete === true
          && Object.entries(request.headers ?? {}).some(([name, value]) => name.toLowerCase() === 'x-storage-compact' && value === '1')) {
          const { value: _value, ...compact } = payload;
          response.status(200).json({ ...compact, encoding: 'storage-patch' });
        } else {
          response.status(200).json(payload);
        }
      });
    } catch (error) {
      if (error instanceof StorageReadBusyError) {
        response.setHeader('Retry-After', '5');
        response.status(503).json({ error: 'STORAGE_READ_BUSY' });
        return;
      }
      if (error instanceof LibraryCompetitionError) {
        response.status(error.status).json({ error: error.code });
        return;
      }
      const message = error instanceof Error ? error.message : '';
      console.error('Shared settings read failure.', {
        stage: request.query?.libraryCompetition === '1' || request.query?.libraryCompetitionHistory === '1' ? 'library' : request.query?.metadata === '1' ? 'metadata' : 'snapshot',
        errorName: error instanceof Error && ['Error', 'TypeError', 'TimeoutError', 'AbortError', 'SyntaxError', 'StorageRepositoryError'].includes(error.name) ? error.name : 'UnknownError',
        code: /^(STORAGE_[A-Z0-9_]{1,64}|SHARED_SETTINGS_READ_HTTP_[0-9]{3})$/.test(message) ? message : 'SHARED_SETTINGS_READ_FAILED',
        elapsedMs: Date.now() - startedAt,
      });
      // A full classroom retrying immediately keeps exhausted database connections busy.
      if (error instanceof Error && (error.name === 'TimeoutError' || message === 'STORAGE_DATABASE_TIMEOUT'
        || message === 'STORAGE_DATABASE_HTTP_503' || message === 'SHARED_SETTINGS_READ_HTTP_503')) {
        response.setHeader('Retry-After', '5');
      }
      response.status(502).json({ error: 'SHARED_SETTINGS_READ_FAILED' });
    }
    return;
  }
  if (request.method !== 'PUT') {
    response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }
  if (isCrossSiteRequest(request.headers)) {
    response.status(403).json({ error: 'CROSS_SITE_REQUEST_BLOCKED' });
    return;
  }

  try {
    const commandBody: unknown = typeof request.body === 'string' ? JSON.parse(request.body) : request.body;
    if (process.env.STORAGE_PROTOCOL_VERSION === '2'
      && (!commandBody || typeof commandBody !== 'object' || Reflect.get(commandBody, 'protocolVersion') !== 2)) {
      response.status(409).json({ error: 'STORAGE_PROTOCOL_REQUIRED' }); return;
    }
    if (isCompetitionCommand(commandBody)) {
      const command = competitionRecord(commandBody);
      if (command.action === 'libraryCompetitionSettings' && session.role !== 'teacher') {
        response.status(403).json({ error: 'LIBRARY_COMPETITION_FORBIDDEN' });
        return;
      }
      try {
        if (Buffer.byteLength(JSON.stringify(command), 'utf8') > 16_384) throw new LibraryCompetitionError('INVALID_LIBRARY_COMPETITION_COMMAND', 400);
        if (command.action === 'libraryCompetitionHistory') {
          if (command.month !== undefined && (typeof command.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(command.month))) throw new LibraryCompetitionError('INVALID_LIBRARY_COMPETITION_COMMAND', 400);
          response.status(200).json(await loadCompetitionHistory(configuration, typeof command.month === 'string' ? command.month : undefined));
          return;
        }
        if (command.action === 'libraryCompetition' && command.intent !== 'open' && command.intent !== 'enter') throw new LibraryCompetitionError('INVALID_LIBRARY_COMPETITION_COMMAND', 400);
        if (process.env.STORAGE_PROTOCOL_VERSION === '2' && !hasLibraryProjectionCapability(request.headers)) {
          response.status(426).json({ error: 'STORAGE_PROTOCOL_UPGRADE_REQUIRED' }); return;
        }
        const result = command.action === 'libraryCompetitionSettings'
          ? await updateCompetitionSettings(configuration, command)
          : await ensureCompetition(configuration, command.intent === 'open');
        const row = result.row;
        if (row) cacheUpdatedAt(configuration.url, row.updated_at);
        const value = session.role === 'teacher' ? row?.value ?? {} : projectStudentValue(row?.value, session.studentNumber);
        response.status(200).json({ ok: true, competition: competitionView(row), value, ...(row ? { storagePatch: createStorageProjectionPatch(row, value) } : {}), updatedAt: row?.updated_at ?? null, rolledOver: result.rolledOver });
      } catch (error) {
        if (error instanceof LibraryCompetitionError) response.status(error.status).json({ error: error.code });
        else response.status(502).json({ error: 'LIBRARY_COMPETITION_SAVE_FAILED' });
      }
      return;
    }
    const { expectedStudentNumber: placementStudent, ...placementBody } = asRecord(commandBody);
    const placement = parseLibraryPlacementCommand(placementBody);
    if (placement.ok) {
      if (session.role !== 'student') {
        response.status(403).json({ error: 'LIBRARY_BOOK_FORBIDDEN' });
        return;
      }
      if (placementStudent === undefined && requiresStudentEditRevisions()) { response.status(426).json({ error: 'STORAGE_PROTOCOL_UPGRADE_REQUIRED' }); return; }
      if (placementStudent !== undefined && placementStudent !== session.studentNumber) { response.status(403).json({ error: 'STUDENT_FORBIDDEN' }); return; }
      if (process.env.STORAGE_PROTOCOL_VERSION === '2' && !hasLibraryProjectionCapability(request.headers)) {
        response.status(426).json({ error: 'STORAGE_PROTOCOL_UPGRADE_REQUIRED' }); return;
      }
      try {
        await handleLibraryPlacement(
          placement.command,
          session.studentNumber,
          configuration,
          response,
        );
      } catch (error) {
        if (error instanceof LibraryCompetitionError) response.status(error.status).json({ error: error.code });
        else response.status(502).json({ error: 'LIBRARY_SAVE_FAILED' });
      }
      return;
    }
    if (request.body && typeof request.body === 'object'
      && Reflect.get(request.body, 'action') === 'placeLibraryBook') {
      response.status(400).json({ error: 'INVALID_LIBRARY_COMMAND' });
      return;
    }
    if (process.env.STORAGE_PROTOCOL_VERSION === '2') {
      response.status(409).json({ error: 'STORAGE_COMMAND_REQUIRED' }); return;
    }
    const parsed = parseBody(request.body);
    const serializedIncoming = parsed ? JSON.stringify(parsed.value) : undefined;
    if (!parsed || serializedIncoming === undefined
      || Buffer.byteLength(serializedIncoming, 'utf8') > MAX_SETTINGS_BYTES) {
      response.status(400).json({ error: 'INVALID_SHARED_SETTINGS' });
      return;
    }
    const current = await loadRow(configuration.url, configuration.key);
    if (parsed.expectedUpdatedAt !== null
      && parsed.expectedUpdatedAt !== (current?.updated_at ?? null)) {
      response.status(409).json({ error: 'SHARED_SETTINGS_CONFLICT' });
      return;
    }
    const mergedValue = session.role === 'student'
      ? mergeStudentUpdate(current?.value ?? null, parsed.value)
      : parsed.value;
    if (Buffer.byteLength(JSON.stringify(mergedValue), 'utf8') > MAX_SETTINGS_BYTES) {
      response.status(400).json({ error: 'INVALID_SHARED_SETTINGS' });
      return;
    }
    const mergedRecord = asRecord(mergedValue);
    const currentRecord = asRecord(current?.value);
    const nextValue = Reflect.has(mergedRecord, 'studentLife') || Reflect.has(currentRecord, 'studentLife') || Reflect.has(mergedRecord, 'libraryCompetition') || Reflect.has(currentRecord, 'libraryCompetition')
      ? replaceSnapshotBooksWithAuthoritative(mergedValue, current?.value ?? {})
      : mergedRecord;
    if (Buffer.byteLength(JSON.stringify(nextValue), 'utf8') > MAX_SETTINGS_BYTES) {
      response.status(400).json({ error: 'INVALID_SHARED_SETTINGS' });
      return;
    }
    if (session.role === 'student' && !canStudentUpdate(current?.value ?? null, nextValue, session.studentNumber)) {
      response.status(403).json({ error: 'STUDENT_SETTINGS_SCOPE_VIOLATION' });
      return;
    }
    const updatedAt = nextUpdatedAt(current?.updated_at ?? null);
    const saved = await saveValue(configuration.url, configuration.key, current, nextValue, updatedAt);
    if (saved === 'conflict') {
      response.status(409).json({ error: 'SHARED_SETTINGS_CONFLICT' });
      return;
    }
    cacheUpdatedAt(configuration.url, updatedAt);
    response.status(200).json({ updatedAt });
  } catch (error) {
    if (error instanceof SyntaxError) {
      response.status(400).json({ error: 'INVALID_BODY' });
      return;
    }
    console.error('Failed to save shared settings.', error);
    response.status(502).json({ error: 'SHARED_SETTINGS_WRITE_FAILED' });
  }
}
