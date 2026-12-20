import { createClient } from '@supabase/supabase-js';
import { acceptStorageProjection, captureStorageResponseContext, compareStorageTimestamps, isStorageResponseContextCurrent, readLatestStorageProjection, StorageResponseActorChangedError, type StorageResponseContext } from './storageResponseOrder.js';
import { isStorageRecord } from './storageV2Codec.js';
import { parseReadManifest } from './storageReadManifest.js';
import { parseStorageProjectionPatch, type StorageProjectionPatch } from './storageProjectionPatch.js';
import { parseClassDonationResult } from './classDonation.js';
import { isReadOnlyDataMode } from './dataMode.js';
import { createStudentSettingsUpdate, STUDENT_MUTABLE_MAP_FIELDS } from './studentSettingsUpdate.js';
import { getSaveFailureFeature, withSaveFailureReporting } from './saveFailureClient.js';
import { trackSaveActivity } from './saveActivity.js';
import {
  isSupabaseSettingsEnabled,
  shouldEnableSupabaseSettings,
  supabaseAnonKey,
  supabaseUrl,
  useServerProxy,
} from './supabaseConfig.js';

export { isSupabaseSettingsEnabled, shouldEnableSupabaseSettings } from './supabaseConfig.js';

export const SHARED_SETTINGS_ID = 'school-timer-main';

export type SettingsRow = {
  id: string;
  value: unknown;
  updated_at?: string;
  scope?: 'full' | 'student';
  storagePatch?: StorageProjectionPatch;
  readVersion?: string;
  readMarker?: string;
  readManifest?: Record<string, string>;
  readScope?: 'overview';
};

let cachedWritableSharedSettingsRow: SettingsRow | null | undefined;
let settingsCacheGeneration = 0;
let settingsActorContext: StorageResponseContext | undefined;
let studentReadState: { version: string; updatedAt: string; marker?: string; bidItems: boolean } | undefined;
let teacherReadManifest: Record<string, string> | undefined;
// Digests of the student scope parts already in the projection cache; the server then sends only changed parts.
let studentReadManifest: Record<string, string> | undefined;
let teacherChangesSupported = false;
let sharedSettingsRead: {
  actorGeneration: number;
  generation: number;
  cachedRow: SettingsRow | null | undefined;
  promise: Promise<SettingsRow | null>;
} | undefined;
let sharedSettingsMetadataRead: {
  actorGeneration: number;
  generation: number;
  cachedRow: SettingsRow | null | undefined;
  promise: Promise<string | null>;
} | undefined;
let sharedSettingsUpdateQueue: Promise<unknown> = Promise.resolve();

const enqueueSharedSettingsUpdate = <T>(update: () => Promise<T>) => {
  const result = trackSaveActivity(() => sharedSettingsUpdateQueue.then(update));
  sharedSettingsUpdateQueue = result.catch(() => undefined);
  return result;
};

export const invalidateSharedSettingsCache = () => {
  settingsCacheGeneration += 1;
  cachedWritableSharedSettingsRow = undefined;
  studentReadState = undefined;
};

const synchronizeSettingsActor = (): StorageResponseContext => {
  const context = captureStorageResponseContext();
  if (settingsActorContext?.generation !== context.generation) {
    invalidateSharedSettingsCache();
    teacherReadManifest = undefined;
    studentReadManifest = undefined;
    teacherChangesSupported = false;
    settingsActorContext = context;
  }
  return context;
};

const orderSettingsRow = (context: StorageResponseContext, row: SettingsRow | null): SettingsRow | null => {
  if (!row) {
    const latest = readLatestStorageProjection(context);
    return latest ? { id: SHARED_SETTINGS_ID, value: latest.value, updated_at: latest.updatedAt, scope: latest.scope } : null;
  }
  if (!isStorageRecord(row.value) || typeof row.updated_at !== 'string') throw new Error('SHARED_SETTINGS_INVALID_RESPONSE');
  const projection = acceptStorageProjection(context, { value: row.value, updatedAt: row.updated_at, scope: row.scope, storagePatch: row.storagePatch });
  return { id: row.id, value: projection.value, updated_at: projection.updatedAt, scope: projection.scope };
};

export interface AnnouncementNoteRecord {
  date_key: string;
  date_text: string;
  note: string;
  updated_at?: string;
}

const supabase = isSupabaseSettingsEnabled && !useServerProxy
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

const fetchJsonOnce = async (
  input: string, init?: RequestInit,
  requestTimeoutMs = !init?.method || init.method === 'GET' ? 12_000 : 45_000,
) => {
  const controller = new AbortController();
  const abort = () => controller.abort(init?.signal?.reason);
  init?.signal?.addEventListener('abort', abort, { once: true });
  if (init?.signal?.aborted) abort();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const error = new DOMException('SHARED_SETTINGS_REQUEST_TIMEOUT', 'TimeoutError');
      controller.abort(error);
      reject(error);
    }, requestTimeoutMs);
  });
  try {
    return await Promise.race([timeout, (async () => {
      const response = await fetch(input, {
        credentials: 'same-origin', cache: 'no-store', ...init, signal: controller.signal,
      });
      if (!response.ok) {
        const error = new Error(`SHARED_API_HTTP_${response.status}`);
        Reflect.set(error, 'status', response.status);
        const body: unknown = await response.json().catch(() => null);
        if (body && typeof body === 'object') Reflect.set(error, 'serverCode', Reflect.get(body, 'error'));
        const retryAfter = response.headers.get('Retry-After');
        if (retryAfter) {
          const delay = /^\d+(\.\d+)?$/.test(retryAfter)
            ? Number(retryAfter) * 1000 : Date.parse(retryAfter) - Date.now();
          if (Number.isFinite(delay)) Reflect.set(error, 'retryAfterMs', Math.max(0, delay));
        }
        throw error;
      }
      const value: unknown = response.status === 204 ? null : await response.json();
      if (input === '/api/shared-settings' && init?.method === 'PUT'
        && (!value || typeof value !== 'object' || typeof Reflect.get(value, 'updatedAt') !== 'string'
          || !Reflect.get(value, 'updatedAt'))) {
        const error = new Error('SHARED_SETTINGS_INVALID_RESPONSE');
        Reflect.set(error, 'uncertainWrite', true);
        throw error;
      }
      return value;
    })()]);
  } catch (error) {
    if (error instanceof Error || error instanceof DOMException) Reflect.set(error, 'endpoint', input.split('?')[0]);
    throw error;
  } finally {
    clearTimeout(timer);
    init?.signal?.removeEventListener('abort', abort);
  }
};

const fetchJson = async (
  input: string,
  init?: RequestInit,
  retryNetwork = false,
  confirmUncertainWrite?: () => Promise<{ updatedAt: string } | undefined>,
) => {
  const retryLimit = !init?.method || init.method === 'GET' ? 1 : 2;
  let uncertainWrite = false;
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fetchJsonOnce(input, init);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      const transient = ['TypeError', 'TimeoutError', 'AbortError'].includes(error.name)
        || [502, 503, 504].includes(Reflect.get(error, 'status'));
      uncertainWrite ||= init?.method === 'PUT' && (transient || error.name === 'SyntaxError');
      if (uncertainWrite) Reflect.set(error, 'uncertainWrite', true);
      if (uncertainWrite && attempt === 0 && confirmUncertainWrite) {
        const receipt = await confirmUncertainWrite().catch(() => undefined);
        if (receipt) return receipt;
      }
      if (!retryNetwork || attempt >= retryLimit || !transient || init?.signal?.aborted
        || Reflect.get(error, 'retryAfterMs') > 3000) throw error;
      const delay = Math.max(250 * 2 ** attempt + Math.random() * 250, Reflect.get(error, 'retryAfterMs') ?? 0);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

const SHARED_SETTINGS_UPDATE_RETRY_LIMIT = 5;

const parseSettingsRow = (value: unknown): SettingsRow | null => {
  if (value === null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('SHARED_SETTINGS_INVALID_RESPONSE');
  const id = Reflect.get(value, 'id');
  const settings: unknown = Reflect.get(value, 'value');
  const timestamp = Reflect.get(value, 'updated_at');
  const scope = Reflect.get(value, 'scope');
  const storagePatch: unknown = Reflect.get(value, 'storagePatch');
  const readVersion: unknown = Reflect.get(value, 'readVersion');
  const readMarker: unknown = Reflect.get(value, 'readMarker');
  const readManifest: unknown = Reflect.get(value, 'readManifest');
  const parsedPatch = storagePatch === undefined ? undefined : parseStorageProjectionPatch(storagePatch);
  const compact = Reflect.get(value, 'encoding') === 'storage-patch';
  if (id !== SHARED_SETTINGS_ID || (compact ? !parsedPatch?.complete : !settings || typeof settings !== 'object' || Array.isArray(settings))
    || typeof timestamp !== 'string' || !timestamp
    || (scope !== undefined && scope !== 'student' && scope !== 'full')) throw new Error('SHARED_SETTINGS_INVALID_RESPONSE');
  return { id, value: compact ? {} : settings, updated_at: timestamp, ...(scope === 'student' || scope === 'full' ? { scope } : {}),
    ...(typeof readVersion === 'string' && /^[a-f0-9]{32}$/.test(readVersion) ? { readVersion } : {}),
    ...(typeof readMarker === 'string' && /^[a-f0-9]{32}$/.test(readMarker) ? { readMarker } : {}),
    ...(readManifest === undefined ? {} : { readManifest: parseReadManifest(readManifest) }),
    ...(Reflect.get(value, 'readScope') === 'overview' ? { readScope: 'overview' as const } : {}),
    ...(parsedPatch ? { storagePatch: parsedPatch } : {}) };
};

const equalJson = (left: unknown, right: unknown): boolean => {
  if (left === right) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length
      && left.every((item, index) => equalJson(item, right[index]));
  }
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length
    && keys.every((key) => Object.hasOwn(right, key) && equalJson(Reflect.get(left, key), Reflect.get(right, key)));
};

const matchesSavedUpdate = (actual: unknown, intended: unknown, studentNumber?: number) => {
  if (studentNumber === undefined) return equalJson(actual, intended);
  if (!actual || !intended || typeof actual !== 'object' || typeof intended !== 'object') return false;
  return Object.entries(intended).every(([field, expected]) => {
    const received = Reflect.get(actual, field);
    if (STUDENT_MUTABLE_MAP_FIELDS.some((name) => name === field)) {
      return !!received && !!expected && typeof received === 'object' && typeof expected === 'object'
        && equalJson(Reflect.get(received, String(studentNumber)), Reflect.get(expected, String(studentNumber)));
    }
    return equalJson(received, expected);
  });
};

export const loadSharedSettings = async () => {
  const data = await loadSharedSettingsRow();
  return data?.value ?? null;
};

const studentViewHeaders = ({ actor }: StorageResponseContext): Record<string, string> =>
  actor && /^(?:[1-9]|1[0-9]|2[0-3])$/.test(actor) ? { 'X-Storage-Student-View': actor } : {};

const fetchSharedSettingsRow = async (context: StorageResponseContext, overview = false) => {
  if (!isSupabaseSettingsEnabled) return null;
  if (useServerProxy) {
    const generation = settingsCacheGeneration;
    const manifest = context.actor === '0' ? teacherReadManifest : overview ? undefined : studentReadManifest;
    const received = parseSettingsRow(await fetchJson(context.actor === '0' ? '/api/shared-settings?changes=1'
      : overview ? '/api/shared-settings?overview=1' : '/api/shared-settings', {
      headers: { ...studentViewHeaders(context), 'X-Storage-Projection': '1', 'X-Storage-Compact': '1', ...(context.actor !== '0' && !overview ? { 'X-Storage-Changes': '1', 'X-Storage-Bid-Items': '1' } : {}),
        ...(manifest ? { 'X-Storage-Read-Manifest': JSON.stringify(manifest) } : {}) },
    }, true));
    if (received?.readManifest && !received.storagePatch?.complete && !manifest) throw new Error('SHARED_SETTINGS_INVALID_RESPONSE');
    const row = orderSettingsRow(context, received);
    // Student projections contain every field the scoped writer needs. Keep newer receipts
    // when a background read that started before a save arrives afterwards.
    const currentTimestamp = cachedWritableSharedSettingsRow?.updated_at;
    const isFresh = !currentTimestamp || (row?.updated_at && compareStorageTimestamps(row.updated_at, currentTimestamp) >= 0);
    if (generation === settingsCacheGeneration && isFresh && received?.readScope !== 'overview' && (row?.scope === 'full' || row?.scope === 'student')) {
      cachedWritableSharedSettingsRow = row;
      const nextManifest = received?.readManifest && received.updated_at === row.updated_at ? received.readManifest : undefined;
      if (context.actor === '0') teacherReadManifest = nextManifest;
      else studentReadManifest = nextManifest;
      if (context.actor === '0') teacherChangesSupported = received?.readManifest !== undefined;
      studentReadState = received?.scope === 'student' && received.readVersion && received.updated_at === row.updated_at
        ? { version: received.readVersion, updatedAt: received.updated_at, marker: received.readMarker,
          // The poll must compare the same scope layout that produced this version.
          bidItems: Object.keys(received.readManifest ?? {}).some(key => key.startsWith('scope:/auctionBidHistory/')) } : undefined;
    } else if (generation === settingsCacheGeneration && isFresh && row?.updated_at !== currentTimestamp) {
      cachedWritableSharedSettingsRow = undefined;
    }
    return row && received?.readScope === 'overview' ? { ...row, readScope: 'overview' as const } : row;
  }
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('app_settings')
    .select('id,value,updated_at')
    .eq('id', SHARED_SETTINGS_ID)
    .maybeSingle<SettingsRow>();

  if (error) {
    throw error;
  }

  const ordered = orderSettingsRow(context, data ?? null);
  cachedWritableSharedSettingsRow = ordered;
  return ordered;
};

export const loadSharedSettingsRow = (): Promise<SettingsRow | null> => {
  const context = synchronizeSettingsActor();
  if (sharedSettingsRead?.actorGeneration === context.generation && sharedSettingsRead?.generation === settingsCacheGeneration
    && sharedSettingsRead.cachedRow === cachedWritableSharedSettingsRow) return sharedSettingsRead.promise;
  const request = {
    actorGeneration: context.generation,
    generation: settingsCacheGeneration,
    cachedRow: cachedWritableSharedSettingsRow,
    promise: fetchSharedSettingsRow(context),
  };
  sharedSettingsRead = request;
  const clear = () => { if (sharedSettingsRead === request) sharedSettingsRead = undefined; };
  void request.promise.then(clear, clear);
  return request.promise;
};

let teacherSettingsPrefetch: { actorGeneration: number; generation: number; promise: Promise<SettingsRow | null> } | undefined;

// 교사 화면 코드와 기기 확인을 기다리지 않고 첫 설정 조회를 미리 출발시킨다.
export const prefetchTeacherSettingsRow = (): void => {
  if (!isSupabaseSettingsEnabled || teacherSettingsPrefetch) return;
  const context = synchronizeSettingsActor();
  if (context.actor !== '0') return;
  const promise = loadSharedSettingsRow();
  promise.catch(() => undefined);
  teacherSettingsPrefetch = { actorGeneration: context.generation, generation: settingsCacheGeneration, promise };
};

// 첫 교사 조회는 미리 출발한 요청을 한 번만 이어받고, 이후 조회는 항상 새로 요청한다.
export const loadInitialTeacherSettingsRow = (): Promise<SettingsRow | null> => {
  const prefetched = teacherSettingsPrefetch;
  teacherSettingsPrefetch = undefined;
  const context = synchronizeSettingsActor();
  if (prefetched?.actorGeneration === context.generation && prefetched.generation === settingsCacheGeneration) return prefetched.promise;
  return loadSharedSettingsRow();
};

export const canLoadTeacherSettingsChanges = (): boolean => synchronizeSettingsActor().actor === '0' && teacherChangesSupported;

export const loadStudentOverviewSettingsRow = (): Promise<SettingsRow | null> => fetchSharedSettingsRow(synchronizeSettingsActor(), true);

const loadWritableSharedSettingsRow = async () => {
  if (!isSupabaseSettingsEnabled) return null;
  return loadSharedSettingsRow();
};

const fetchSharedSettingsUpdatedAt = async (context: StorageResponseContext): Promise<string | null> => {
  if (!isSupabaseSettingsEnabled) return null;
  if (useServerProxy) {
    const readState = studentReadState;
    // Student polling already schedules the next check with backoff after a failure.
    const retryNetwork = context.actor === null || context.actor === '0';
    const result: unknown = await fetchJson(`/api/shared-settings?metadata=1${readState
      ? `&scoped=1${readState.bidItems ? '&bidItems=1' : ''}${readState.marker ? `&knownReadMarker=${readState.marker}` : ''}` : ''}`, { headers: studentViewHeaders(context) }, retryNetwork);
    if (!isStorageResponseContextCurrent(context)) throw new StorageResponseActorChangedError();
    if (!isStorageRecord(result) || (result.updatedAt !== null && typeof result.updatedAt !== 'string')) throw new Error('SHARED_SETTINGS_INVALID_RESPONSE');
    if (readState?.marker && result.unchanged === true && result.readMarker === readState.marker) {
      return studentReadState === readState ? readState.updatedAt : null;
    }
    if (readState && typeof result.readVersion === 'string') {
      if (studentReadState !== readState || result.readVersion !== readState.version) return null;
      readState.marker = typeof result.readMarker === 'string' && /^[a-f0-9]{32}$/.test(result.readMarker) ? result.readMarker : undefined;
      return readState.updatedAt;
    }
    return typeof result.updatedAt === 'string' ? result.updatedAt : null;
  }
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('app_settings')
    .select('updated_at')
    .eq('id', SHARED_SETTINGS_ID)
    .maybeSingle<Pick<SettingsRow, 'updated_at'>>();

  if (error) {
    throw error;
  }

  return data?.updated_at ?? null;
};

export const loadSharedSettingsUpdatedAt = (): Promise<string | null> => {
  const context = synchronizeSettingsActor();
  if (sharedSettingsMetadataRead?.actorGeneration === context.generation && sharedSettingsMetadataRead.generation === settingsCacheGeneration
    && sharedSettingsMetadataRead.cachedRow === cachedWritableSharedSettingsRow) return sharedSettingsMetadataRead.promise;
  const request = {
    actorGeneration: context.generation,
    generation: settingsCacheGeneration,
    cachedRow: cachedWritableSharedSettingsRow,
    promise: fetchSharedSettingsUpdatedAt(context),
  };
  sharedSettingsMetadataRead = request;
  const clear = () => { if (sharedSettingsMetadataRead === request) sharedSettingsMetadataRead = undefined; };
  void request.promise.then(clear, clear);
  return request.promise;
};

export const saveSharedSettings = async (value: unknown) => {
  return withSaveFailureReporting('settings', async () => {
    if (!isSupabaseSettingsEnabled) return null;
    if (isReadOnlyDataMode) return (await loadSharedSettingsRow())?.updated_at ?? null;

    if (useServerProxy) {
      const context = synchronizeSettingsActor();
      const result = await fetchJson('/api/shared-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value }),
      }) as { updatedAt: string };
      cachedWritableSharedSettingsRow = orderSettingsRow(context, {
        id: SHARED_SETTINGS_ID, value, updated_at: result.updatedAt, scope: 'full',
      });
      return result.updatedAt;
    }
    if (!supabase) return null;

    const updatedAt = new Date().toISOString();

    const { error } = await supabase.from('app_settings').upsert({
      id: SHARED_SETTINGS_ID,
      value,
      updated_at: updatedAt,
    });

    if (error) {
      throw error;
    }

    return updatedAt;
  });
};

export const updateSharedSettings = async (
  updater: (currentValue: unknown) => unknown,
  studentNumber?: number,
) => {
  return withSaveFailureReporting(getSaveFailureFeature(), () => enqueueSharedSettingsUpdate(async () => {
    if (!isSupabaseSettingsEnabled) return null;
    if (isReadOnlyDataMode) return (await loadSharedSettingsRow())?.updated_at ?? null;

    if (useServerProxy) {
      for (let attempt = 0; attempt < SHARED_SETTINGS_UPDATE_RETRY_LIMIT; attempt += 1) {
        const context = synchronizeSettingsActor();
        const generation = settingsCacheGeneration;
        const currentRow = cachedWritableSharedSettingsRow === undefined
          ? await loadWritableSharedSettingsRow()
          : cachedWritableSharedSettingsRow;
        const nextValue = updater(currentRow?.value ?? null);
        const studentUpdate = studentNumber === undefined
          ? null
          : createStudentSettingsUpdate(currentRow?.value, nextValue, studentNumber);
        const confirmSavedUpdate = async () => {
          invalidateSharedSettingsCache();
          const savedRow = await loadWritableSharedSettingsRow();
          if (typeof savedRow?.updated_at === 'string'
            && savedRow.updated_at !== currentRow?.updated_at
            && matchesSavedUpdate(savedRow.value, studentUpdate?.patch ?? nextValue, studentNumber)) {
            return { updatedAt: savedRow.updated_at };
          }
          return undefined;
        };
        try {
          const result = await fetchJson('/api/shared-settings', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ value: studentUpdate?.patch ?? nextValue, expectedUpdatedAt: currentRow?.updated_at ?? null }),
          }, typeof currentRow?.updated_at === 'string', confirmSavedUpdate) as { updatedAt: string };
          const ordered = orderSettingsRow(context, {
            id: SHARED_SETTINGS_ID, value: studentUpdate?.value ?? nextValue, updated_at: result.updatedAt, scope: currentRow?.scope,
          });
          if (generation === settingsCacheGeneration) cachedWritableSharedSettingsRow = ordered;
          return result.updatedAt;
        } catch (error) {
          if (error instanceof Error && Reflect.get(error, 'uncertainWrite')) {
            const receipt = await confirmSavedUpdate();
            if (receipt) return receipt.updatedAt;
            throw new Error('SHARED_SETTINGS_SAVE_UNCONFIRMED', { cause: error });
          }
          if (error instanceof Error && Reflect.get(error, 'status') === 409) {
            invalidateSharedSettingsCache();
            continue;
          }
          throw error;
        }
      }
      throw new Error('SHARED_SETTINGS_CONFLICT');
    }
    if (!supabase) return null;

    for (let attempt = 0; attempt < SHARED_SETTINGS_UPDATE_RETRY_LIMIT; attempt += 1) {
      const currentRow = await loadSharedSettingsRow();
      const updatedValue = updater(currentRow?.value ?? null);
      const nextValue = studentNumber === undefined
        ? updatedValue
        : createStudentSettingsUpdate(currentRow?.value, updatedValue, studentNumber).value;
      const updatedAt = new Date().toISOString();

      if (!currentRow) {
        const { error } = await supabase.from('app_settings').insert({
          id: SHARED_SETTINGS_ID,
          value: nextValue,
          updated_at: updatedAt,
        });

        if (!error) return updatedAt;
        if (error.code === '23505') continue;
        throw error;
      }

      const { data, error } = await supabase
        .from('app_settings')
        .update({
          value: nextValue,
          updated_at: updatedAt,
        })
        .eq('id', SHARED_SETTINGS_ID)
        .eq('updated_at', currentRow.updated_at ?? '')
        .select('id')
        .maybeSingle<{ id: string }>();

      if (error) {
        throw error;
      }

      if (data) return updatedAt;
    }

    throw new Error('SHARED_SETTINGS_CONFLICT');
  }), studentNumber);
};

export const updateStudentSharedSettings = async (
  studentNumber: number,
  updater: (currentValue: unknown) => unknown,
) => {
  if (isReadOnlyDataMode) throw new Error('READ_ONLY_DATA_MODE');
  return updateSharedSettings(updater, studentNumber);
};

export const donateToClassGoal = async (
  studentNumber: number,
  amount: number,
  requestId: string,
) => {
  return withSaveFailureReporting('donation', async () => {
    if (!isSupabaseSettingsEnabled) throw new Error('CLASS_DONATION_NOT_CONFIGURED');
    if (isReadOnlyDataMode) throw new Error('READ_ONLY_DATA_MODE');
    if (useServerProxy) {
      const command = { protocolVersion: 2, studentNumber, requestId };
      const send = async (receiptOnly: boolean) => {
        const result = parseClassDonationResult(await fetchJsonOnce('/api/class-donation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(receiptOnly ? { ...command, receiptOnly: true } : { ...command, amount }),
        }, receiptOnly ? 4_000 : 12_000));
        if (result.donatedAmount !== amount) throw new Error('CLASS_DONATION_INVALID_RESPONSE');
        return result;
      };
      try {
        return await send(false);
      } catch (error) {
        const status = error instanceof Error ? Reflect.get(error, 'status') : undefined;
        if (status && status !== 408 && status < 500) throw error;
        // A dropped response can follow a committed debit. Only read its receipt.
        const confirmed = await send(true).catch(() => null);
        if (confirmed) return confirmed;
        throw error;
      }
    }
    if (!supabase) throw new Error('CLASS_DONATION_NOT_CONFIGURED');
    const { data, error } = await supabase.rpc('donate_to_class_goal', {
      p_student_number: studentNumber,
      p_amount: amount,
      p_request_id: requestId,
    });
    if (error) throw error;
    return parseClassDonationResult(data);
  }, studentNumber);
};

export const loadAnnouncementNote = async (dateKey: string) => {
  if (!isSupabaseSettingsEnabled) return null;
  if (useServerProxy) {
    return fetchJson(`/api/announcement-notes?dateKey=${encodeURIComponent(dateKey)}`) as Promise<AnnouncementNoteRecord | null>;
  }
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('announcement_notes')
    .select('date_key,date_text,note,updated_at')
    .eq('date_key', dateKey)
    .maybeSingle<AnnouncementNoteRecord>();

  if (error) {
    throw error;
  }

  return data ?? null;
};

export const loadAnnouncementNoteHistory = async (limit = 120) => {
  if (!isSupabaseSettingsEnabled) return [];
  if (useServerProxy) {
    return fetchJson(`/api/announcement-notes?limit=${Math.min(120, Math.max(1, Math.floor(limit)))}`) as Promise<AnnouncementNoteRecord[]>;
  }
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('announcement_notes')
    .select('date_key,date_text,note,updated_at')
    .order('date_key', { ascending: false })
    .limit(limit)
    .returns<AnnouncementNoteRecord[]>();

  if (error) {
    throw error;
  }

  return data ?? [];
};

export const saveAnnouncementNote = async (record: AnnouncementNoteRecord) => {
  return withSaveFailureReporting('announcement', async () => {
    if (!isSupabaseSettingsEnabled) return;
    if (isReadOnlyDataMode) return;

    if (useServerProxy) {
      await fetchJson('/api/announcement-notes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });
      return;
    }
    if (!supabase) return;

    const { error } = await supabase.from('announcement_notes').upsert({
      date_key: record.date_key,
      date_text: record.date_text,
      note: record.note,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      throw error;
    }
  });
};
