import { randomInt, timingSafeEqual } from 'node:crypto';
import { logStorageFailure } from '../src/server/storageFailureDiagnostics.js';
import {
  AUCTION_ITEM_IDS,
  CURRENCY_BALANCE_MAX,
  CURRENCY_STUDENT_NUMBERS,
  DEFAULT_CURRENCY_BALANCE,
  TEST_STUDENT_NUMBER,
  appendCurrencyHistoryEntry,
  getReservedAuctionBidAmount,
  normalizeAuctionAwards,
  normalizeAuctionBids,
  normalizeAuctionItems,
  normalizeCurrencyBalances,
  normalizeCurrencyHistory,
} from '../src/lib/currency.js';
import { createHousePurchaseLetter, HOUSE_CREATOR_REWARD } from '../src/lib/studentHouseReward.js';
import { createBankMailboxLetters } from '../src/lib/bankMailbox.js';
import { applyTeacherPenaltiesInSettings } from '../src/lib/currency.js';
import {
  applyStudentEconomyAction,
  getKoreanDateKey,
  normalizeStudentEconomyState,
  getStudentEconomyState,
  normalizeStudentEconomyStates,
  type StudentEconomyAction,
} from '../src/lib/studentEconomy.js';
import { patchStudentEconomySettings } from '../src/lib/studentEconomySettings.js';
import { createStudentLetter, normalizeStudentLifeState, pruneExpiredStudentLetters } from '../src/lib/studentLife.js';
import {
  purchaseStudentProfile,
  type StudentProfileEconomyAction,
  type StudentProfilePurchaseReason,
} from '../src/lib/studentProfilePurchase.js';
import { getDeviceSession, type RequestHeaders } from '../src/server/deviceSession.js';
import { isCrossSiteRequest } from '../src/server/requestRateLimit.js';
import { commitScopedStorageMutationAndLoad, getStorageReceipt, loadScopedStorageSnapshot, prepareStorageCommand, StorageRepositoryError, type ScopedStorageSnapshot } from '../src/server/storageV2Repository.js';
import { createStorageProjectionPatch, withRecentHistory } from '../src/server/storageProjection.js';
import { economyResultScope, economyStorageScope } from '../src/server/economyStorageScope.js';
import { loadTeacherLoanReport } from '../src/server/teacherLoanHistoryRepository.js';
import { handleClassShopRequest } from '../src/server/classShopHandler.js';
import { TeacherLoanHistoryError } from '../src/lib/teacherLoanHistory.js';

interface ApiRequest {
  readonly method?: string;
  readonly query?: Readonly<Record<string, string | readonly string[] | undefined>>;
  readonly body?: unknown;
  readonly headers?: RequestHeaders;
}

interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (statusCode: number) => ApiResponse;
  json: (body: unknown) => void;
}

const MAX_REQUEST_BYTES = 8_192;
const UPDATE_RETRY_LIMIT = 5;
const ACTION_TYPES = new Set([
  'deposit',
  'withdraw',
  'save',
  'open_deposit',
  'close_deposit',
  'claim_deposit',
  'borrow',
  'repay',
  'settle_overdue_loan',
  'transfer',
  'buy_item',
  'draw_character',
  'choose_draw_character',
  'select_character',
  'claim_halloween_character',
  'claim_christmas_character',
  'buy_house',
  'select_house',
  'buy_custom_house_coupon',
  'register_custom_house',
  'invest',
  'withdraw_investment',
  'settle_investments',
  'draw_profile',
  'select_profile',
]);
const ACTION_ERRORS = new Set([
  'HOUSE_CREATOR_BALANCE_LIMIT',
  'ALL_CHARACTERS_OWNED',
  'CHARACTER_NOT_OWNED',
  'CHARACTER_CHOICE_PENDING',
  'HALLOWEEN_EVENT_ENDED',
  'CHRISTMAS_EVENT_CLOSED',
  'CHRISTMAS_EVENT_CLAIMED',
  'INVALID_CHARACTER_CHOICE',
  'CUSTOM_HOUSE_COUPON_OWNED',
  'CUSTOM_HOUSE_COUPON_REQUIRED',
  'CUSTOM_HOUSE_NAME_REQUIRED',
  'CUSTOM_HOUSE_NOT_REGISTERED',
  'DEPOSIT_NOT_AVAILABLE_TODAY',
  'DEPOSIT_NOT_FOUND',
  'DEPOSIT_NOT_MATURED',
  'EXCESSIVE_LOAN_REPAYMENT',
  'HOUSE_ALREADY_OWNED',
  'HOUSE_ALREADY_REPAIRED',
  'HOUSE_NOT_OWNED',
  'HOUSE_SHOP_LOCKED',
  'INSUFFICIENT_AVAILABLE_CURRENCY',
  'INSUFFICIENT_BANK_BALANCE',
  'INVALID_BANK_AMOUNT',
  'INVALID_BANK_DATE',
  'INVALID_ECONOMY_AMOUNT',
  'INVALID_INVESTMENT_AMOUNT',
  'INVALID_TRANSFER_RECIPIENT',
  'INVESTMENT_LIMIT_EXCEEDED',
  'INVESTMENT_NOT_FOUND',
  'LOAN_LIMIT_EXCEEDED',
  'STOCK_MARKET_CLOSED',
  'TRANSFER_AMOUNT_LIMIT_EXCEEDED',
  'TRANSFER_DAILY_LIMIT_REACHED',
  'UNKNOWN_HOUSE',
  'UNKNOWN_SHOP_ITEM',
  'UNKNOWN_STOCK',
]);

const asRecord = (value: unknown): Record<string, unknown> => (
  value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {}
);

type StudentEconomyApiAction = StudentEconomyAction | StudentProfileEconomyAction;

const isStudentProfileAction = (action: StudentEconomyApiAction): action is StudentProfileEconomyAction => (
  action.type === 'draw_profile' || action.type === 'select_profile'
);

const getProfilePurchaseMessage = (reason: StudentProfilePurchaseReason, price: number) => {
  if (reason === 'purchased') return price > 0 ? `${price} 고마로 프로필을 바꿨습니다.` : '첫 프로필을 받았습니다.';
  if (reason === 'profile_in_use') return '다른 학생이 사용 중인 프로필입니다.';
  if (reason === 'insufficient_currency') return '사용 가능한 고마가 부족합니다.';
  if (reason === 'first_profile_must_be_random') return '첫 프로필은 랜덤으로만 받을 수 있습니다.';
  if (reason === 'no_profile_available') return '지금은 받을 수 있는 프로필이 없습니다.';
  if (reason === 'already_selected') return '이미 사용 중인 프로필입니다.';
  return '프로필을 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.';
};

const parseBody = (body: unknown) => {
  const parsed = typeof body === 'string' ? JSON.parse(body) : body;
  if (!parsed || typeof parsed !== 'object') return null;
  if (Buffer.byteLength(JSON.stringify(parsed), 'utf8') > MAX_REQUEST_BYTES) return null;
  const studentNumber = Reflect.get(parsed, 'studentNumber');
  const requestId = Reflect.get(parsed, 'requestId');
  const action = Reflect.get(parsed, 'action');
  const actionType = action && typeof action === 'object' ? Reflect.get(action, 'type') : null;
  if (
    !Number.isInteger(studentNumber)
    || studentNumber < 1
    || studentNumber > TEST_STUDENT_NUMBER
    || typeof requestId !== 'string'
    || requestId.length < 8
    || requestId.length > 160
    || !/^[a-zA-Z0-9-]+$/.test(requestId)
    || typeof actionType !== 'string'
    || !ACTION_TYPES.has(actionType)
  ) return null;
  if (actionType === 'select_profile' && typeof Reflect.get(action as object, 'profileImage') !== 'string') return null;
  if (actionType === 'choose_draw_character'
    && (typeof Reflect.get(action as object, 'characterId') !== 'string'
      || typeof Reflect.get(action as object, 'drawRequestId') !== 'string')) return null;
  if ((actionType === 'claim_halloween_character' || actionType === 'claim_christmas_character') && typeof Reflect.get(action as object, 'characterId') !== 'string') return null;
  return { studentNumber, requestId, action: action as StudentEconomyApiAction } as const;
};

const getConfiguration = () => {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const sessionSecret = process.env.DEVICE_SESSION_SECRET;
  return url && key && sessionSecret?.length >= 32 ? { url: url.replace(/\/$/, ''), key, sessionSecret } : null;
};

const createDomainMutation = (
  currentValue: unknown,
  studentNumber: number,
  action: StudentEconomyApiAction,
  requestId: string,
  createdAt: string,
  characterDrawRoll?: number,
  profileDrawRoll = 0,
) => {
  const current = asRecord(currentValue);
  const studentKey = String(studentNumber);
  const balances = normalizeCurrencyBalances(current.currencyBalances);
  const history = normalizeCurrencyHistory(current.currencyHistory);
  const economyStates = normalizeStudentEconomyStates(current.studentEconomy);
  const studentLife = pruneExpiredStudentLetters(normalizeStudentLifeState(current.studentLife), createdAt);
  const bids = normalizeAuctionBids(current.auctionBids, AUCTION_ITEM_IDS);
  const awards = normalizeAuctionAwards(current.auctionAwards, AUCTION_ITEM_IDS);
  const activeAuctionItemIds = normalizeAuctionItems(current.auctionItems).map((item) => item.id);
  const wallet = balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE;
  const reserved = getReservedAuctionBidAmount(
    bids,
    studentNumber,
    undefined,
    awards,
    activeAuctionItemIds,
  );

  if (isStudentProfileAction(action)) {
    const currentEconomy = normalizeStudentEconomyState(economyStates[studentKey]);
    const assignedProfile = studentLife.failureProfileAssignments[studentKey] ?? null;
    const profileHistoryId = `currency-profile-${requestId}`;
    if (currentEconomy.processedRequestIds.includes(requestId)) {
      const profilePrice = Math.abs(
        history[studentKey]?.find((entry) => entry.id === profileHistoryId)?.delta ?? 0,
      );
      return {
        nextValue: current,
        response: {
          balance: wallet,
          currencyBalanceEntries: { [studentKey]: wallet },
          currencyHistoryEntries: { [studentKey]: history[studentKey] ?? [] },
          studentEconomy: currentEconomy,
          studentLife,
          message: '이미 처리되었습니다.',
          applied: true,
          profileImage: assignedProfile,
          profilePrice,
          profileReason: 'purchased' as const,
        },
      };
    }

    const purchase = action.type === 'draw_profile'
      ? { type: 'random' as const }
      : { type: 'selected' as const, profileImage: action.profileImage };
    const profileResult = purchaseStudentProfile(
      current,
      studentNumber,
      purchase,
      Math.max(0, wallet - reserved),
      () => profileDrawRoll,
      createdAt,
      profileHistoryId,
    );
    const nextEconomy = profileResult.applied
      ? {
          ...currentEconomy,
          processedRequestIds: [...currentEconomy.processedRequestIds, requestId].slice(-24),
        }
      : currentEconomy;
    const nextValue = profileResult.applied
      ? patchStudentEconomySettings({
          currentValue: profileResult.value,
          currencyBalanceEntries: { [studentKey]: profileResult.balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE },
          currencyHistoryEntries: { [studentKey]: profileResult.history[studentKey] ?? [] },
          studentEconomyEntries: { [studentKey]: nextEconomy },
          studentLife: profileResult.studentLife,
        })
      : current;

    return {
      nextValue,
      response: {
        balance: profileResult.balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE,
        currencyBalanceEntries: { [studentKey]: profileResult.balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE },
        currencyHistoryEntries: { [studentKey]: profileResult.history[studentKey] ?? [] },
        studentEconomy: nextEconomy,
        studentLife: profileResult.studentLife,
        message: getProfilePurchaseMessage(profileResult.reason, profileResult.price),
        applied: profileResult.applied,
        profileImage: profileResult.profileImage,
        profilePrice: profileResult.price,
        profileReason: profileResult.reason,
      },
    };
  }

  const result = applyStudentEconomyAction({
    state: economyStates[studentKey],
    studentNumber,
    action,
    wallet,
    availableWallet: Math.max(0, wallet - reserved),
    requestId,
    shopCatalog: current.studentShopCatalog,
    stockMarket: current.studentStockMarket,
    characterDrawRoll,
    todayDateKey: getKoreanDateKey(new Date(createdAt)),
  });

  let nextBalances = { ...balances, [studentKey]: result.wallet };
  let nextHistory = result.applied && (result.wallet !== wallet || result.ownAccountAmount !== 0)
    ? appendCurrencyHistoryEntry(history, {
        id: `currency-economy-${requestId}-${studentKey}`,
        studentNumber,
        before: wallet,
        after: result.wallet,
        reason: result.reason,
        createdAt,
        ownAccountAmount: result.ownAccountAmount,
      })
    : history;
  const changedStudentKeys = [studentKey];

  if (result.applied && action.type === 'transfer') {
    const recipientKey = String(action.recipientNumber);
    const recipientWallet = balances[recipientKey] ?? DEFAULT_CURRENCY_BALANCE;
    changedStudentKeys.push(recipientKey);
    nextBalances = { ...nextBalances, [recipientKey]: recipientWallet + action.amount };
    nextHistory = appendCurrencyHistoryEntry(nextHistory, {
      id: `currency-economy-${requestId}-${recipientKey}`,
      studentNumber: action.recipientNumber,
      before: recipientWallet,
      after: recipientWallet + action.amount,
      reason: result.reason,
      createdAt,
    });
  }

  const houseLetter = createHousePurchaseLetter({ action, studentNumber, applied: result.applied, createdAt });
  if (houseLetter) {
    const creatorKey = String(houseLetter.recipient);
    const before = balances[creatorKey] ?? DEFAULT_CURRENCY_BALANCE;
    if (before > CURRENCY_BALANCE_MAX - HOUSE_CREATOR_REWARD) throw new Error('HOUSE_CREATOR_BALANCE_LIMIT');
    changedStudentKeys.push(creatorKey);
    nextBalances[creatorKey] = before + HOUSE_CREATOR_REWARD;
    nextHistory = appendCurrencyHistoryEntry(nextHistory, {
      id: `currency-economy-${requestId}-${creatorKey}`,
      studentNumber: houseLetter.recipient,
      before,
      after: before + HOUSE_CREATOR_REWARD,
      reason: 'house_creator_reward',
      createdAt,
    });
  }

  const nextStudentLife = result.applied
    ? [...createBankMailboxLetters({ action, studentNumber, requestId, createdAt, overdueLoan: result.overdueLoan }), ...(houseLetter ? [houseLetter] : [])].reduce(
        (life, letter) => createStudentLetter(life, letter),
        studentLife,
      )
    : studentLife;
  // 연체: 원금은 대기에 넣고, 벌금은 1단계로 즉시 차감한다. 감당 못 하는 입찰은 취소된다.
  const penalized = result.applied && result.overdueLoan
    ? applyTeacherPenaltiesInSettings({
      ...current,
      currencyBalances: nextBalances,
      currencyHistory: nextHistory,
      studentEconomy: { ...economyStates, [studentKey]: result.state },
      studentLife: nextStudentLife,
    }, {
      studentNumbers: [studentNumber], tier: result.overdueLoan.penaltyTier, teacherReason: '대출 기한 지남',
      requestId: `overdue-${requestId}`, createdAt, silent: true,
    })
    : null;
  const finalBalances = penalized ? normalizeCurrencyBalances(penalized.currencyBalances) : nextBalances;
  const finalHistory = penalized ? normalizeCurrencyHistory(penalized.currencyHistory) : nextHistory;
  const finalState = penalized ? getStudentEconomyState(normalizeStudentEconomyStates(penalized.studentEconomy), studentNumber) : result.state;
  const finalLife = penalized ? normalizeStudentLifeState(penalized.studentLife) : nextStudentLife;
  const currencyBalanceEntries = Object.fromEntries(
    changedStudentKeys.map((key) => [key, finalBalances[key] ?? DEFAULT_CURRENCY_BALANCE]),
  );
  const currencyHistoryEntries = Object.fromEntries(
    changedStudentKeys.map((key) => [key, finalHistory[key] ?? []]),
  );
  const nextValue = patchStudentEconomySettings({
    currentValue: current,
    currencyBalanceEntries,
    currencyHistoryEntries,
    studentEconomyEntries: { [studentKey]: finalState },
    studentLife: finalLife,
    ...(penalized ? { auction: Object.fromEntries(
      (['auctionBids', 'auctionBidHistory'] as const).flatMap((key) => (penalized[key] !== current[key] ? [[key, penalized[key]]] : [])),
    ) } : {}),
  });

  return {
    nextValue,
    response: {
      balance: finalBalances[studentKey] ?? result.wallet,
      currencyBalanceEntries,
      currencyHistoryEntries,
      studentEconomy: finalState,
      studentLife: finalLife,
      message: result.message,
      applied: result.applied,
      ...(result.applied && (action.type === 'borrow' || action.type === 'repay')
        ? { loanTransaction: { type: action.type, amount: action.amount } } : {}),
    },
  };
};

// Domain normalizers are for calculation. Persist only new ledger/letter records and the actor's state.
const createMutation = (...args: Parameters<typeof createDomainMutation>) => {
  const mutation = createDomainMutation(...args);
  const current = asRecord(args[0]);
  const rawLife = asRecord(current.studentLife);
  const rawHistory = asRecord(current.currencyHistory);
  const rawLetters = Array.isArray(rawLife.letters) ? rawLife.letters : [];
  const existingLetterIds = new Set(rawLetters.map((letter) => asRecord(letter).id));
  const addedLetters = mutation.response.studentLife.letters.filter((letter) => !existingLetterIds.has(letter.id));
  const currencyHistory = { ...rawHistory };
  for (const [studentKey, entries] of Object.entries(mutation.response.currencyHistoryEntries)) {
    const original = Array.isArray(rawHistory[studentKey]) ? rawHistory[studentKey] : [];
    const originalIds = new Set(original.map((entry) => asRecord(entry).id));
    currencyHistory[studentKey] = [...original, ...entries.filter((entry) => !originalIds.has(entry.id))];
  }
  const studentKey = String(args[1]);
  const profile = mutation.response.studentLife.failureProfileAssignments[studentKey];
  const rawProfiles = asRecord(rawLife.failureProfileAssignments);
  const studentLife = {
    ...rawLife,
    ...(addedLetters.length ? { letters: [...rawLetters, ...addedLetters] } : {}),
    ...(profile !== undefined && profile !== rawProfiles[studentKey]
      ? { failureProfileAssignments: { ...rawProfiles, [studentKey]: profile } } : {}),
  };
  return { ...mutation, nextValue: {
    ...mutation.nextValue, currencyHistory, studentLife,
    studentEconomy: { ...asRecord(current.studentEconomy), [studentKey]: {
      ...asRecord(asRecord(current.studentEconomy)[studentKey]), ...mutation.response.studentEconomy,
    } },
  } };
};

const scopeEconomyResult = (value: unknown, studentNumber: number, role: 'teacher' | 'student'): unknown => {
  if (role === 'teacher') return value;
  const result = asRecord(value), life = asRecord(result.studentLife);
  const own = String(studentNumber);
  const ownEntries = (entries: unknown): Record<string, unknown> => {
    const record = asRecord(entries);
    return Object.hasOwn(record, own) ? { [own]: record[own] } : {};
  };
  return { ...result,
    currencyBalanceEntries: ownEntries(result.currencyBalanceEntries),
    currencyHistoryEntries: ownEntries(result.currencyHistoryEntries),
    studentLife: { ...life, letters: (Array.isArray(life.letters) ? life.letters : []).filter(letter => {
      const row = asRecord(letter);
      return row.recipient === studentNumber || row.senderStudentNumber === studentNumber;
    }) },
  };
};

const currentEconomyResponse = async (
  configuration: NonNullable<ReturnType<typeof getConfiguration>>, role: 'teacher' | 'student', value: unknown, studentNumber: number, currentSnapshot?: ScopedStorageSnapshot,
) => {
  const loaded = currentSnapshot ?? await loadScopedStorageSnapshot(configuration, economyResultScope(studentNumber));
  const snapshot = role === 'student' ? withRecentHistory(loaded) : loaded;
  const own = String(studentNumber), current = snapshot.value;
  const balance = normalizeCurrencyBalances(current.currencyBalances)[own];
  const history = normalizeCurrencyHistory(current.currencyHistory)[own] ?? [];
  const economy = normalizeStudentEconomyState(asRecord(current.studentEconomy)[own]);
  const life = normalizeStudentLifeState(current.studentLife);
  const result = asRecord(scopeEconomyResult(value, studentNumber, 'student'));
  return { ...result, balance, currencyBalanceEntries: { [own]: balance }, currencyHistoryEntries: { [own]: history },
    studentEconomy: economy, studentLife: life, updatedAt: snapshot.updated_at,
    ...('profileImage' in result ? { profileImage: life.failureProfileAssignments[own] ?? null } : {}),
    // Bids are left out: this response does not read the timetable that hides lunch bids, and the
    // bid screen receives them through its own redacted reads.
    storagePatch: createStorageProjectionPatch(snapshot, { ...current, auctionBids: undefined }),
  };
};

type Configuration = NonNullable<ReturnType<typeof getConfiguration>>;

const executeEconomyCommand = async (
  configuration: Configuration, actorKey: string, role: 'student' | 'teacher',
  parsed: NonNullable<ReturnType<typeof parseBody>>, scheduledDueDate?: string,
) => {
  const scope = economyStorageScope(parsed.studentNumber, parsed.action, parsed.requestId);
  const createdAt = new Date().toISOString();
  const characterDrawRoll = parsed.action.type === 'draw_character' ? randomInt(10) : undefined;
  const profileDrawRoll = parsed.action.type === 'draw_profile' ? randomInt(1_000_000) / 1_000_000 : 0;
  for (let attempt = 0; attempt < UPDATE_RETRY_LIMIT; attempt += 1) {
    try {
      const prepared = await prepareStorageCommand(configuration, actorKey, parsed.requestId, scope, {
        action: 'student-economy', payload: { studentNumber: parsed.studentNumber, action: parsed.action },
      }, economyResultScope(parsed.studentNumber));
      if (prepared.receipt.found) return { result: prepared.receipt.result, snapshot: prepared.snapshot };
      const current = prepared.snapshot;
      if (scheduledDueDate) {
        const state = normalizeStudentEconomyState(asRecord(current.value.studentEconomy)[String(parsed.studentNumber)]);
        if (state.loanDueDate !== scheduledDueDate || !state.loan) return { result: null, snapshot: current };
      }
      // The commit checks the same receipt under its lock; business rejection also confirms before responding.
      const mutation = createMutation(current.value, parsed.studentNumber, parsed.action, parsed.requestId, createdAt, characterDrawRoll, profileDrawRoll);
      const committed = await commitScopedStorageMutationAndLoad(configuration, {
        snapshot: current, value: mutation.nextValue, actorKey, requestId: parsed.requestId,
        action: 'student-economy', payload: { studentNumber: parsed.studentNumber, action: parsed.action },
        result: scopeEconomyResult({ ...mutation.response, updatedAt: createdAt }, parsed.studentNumber, role),
      }, economyResultScope(parsed.studentNumber));
      if (committed.saved) {
        if (!committed.snapshot) throw new StorageRepositoryError(502, 'STORAGE_INVALID_RESPONSE');
        return { result: committed.result, snapshot: committed.snapshot };
      }
    } catch (error) {
      const retryable = error instanceof StorageRepositoryError && error.code === 'STORAGE_SERIALIZATION_RETRY';
      if (!retryable || attempt + 1 >= UPDATE_RETRY_LIMIT) throw error;
    }
    if (attempt + 1 < UPDATE_RETRY_LIMIT) await new Promise((resolve) => setTimeout(resolve, 25 * 2 ** attempt + randomInt(40)));
  }
  throw new StorageRepositoryError(409, 'STORAGE_CONFLICT');
};

const settleOverdueLoans = async (configuration: Configuration) => {
  const today = getKoreanDateKey();
  const params = new URLSearchParams({
    category: 'eq.studentEconomy', deleted: 'eq.false', owner_number: `in.(${CURRENCY_STUDENT_NUMBERS.join(',')})`,
    select: 'owner_number,due_date:value->data->>loanDueDate',
    'value->data->>loanDueDate': `lt.${today}`,
  });
  const response = await fetch(`${configuration.url}/rest/v1/storage_resources?${params}`, {
    headers: { apikey: configuration.key, Authorization: `Bearer ${configuration.key}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new StorageRepositoryError(502, 'STORAGE_INVALID_RESPONSE');
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new StorageRepositoryError(502, 'STORAGE_INVALID_RESPONSE');
  let failed = 0;
  for (const row of rows) {
    const { owner_number: studentNumber, due_date: due } = asRecord(row);
    if (typeof studentNumber !== 'number' || !CURRENCY_STUDENT_NUMBERS.includes(studentNumber)
      || typeof due !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(due) || due >= today) continue;
    const startedAt = Date.now();
    try {
      // Recheck the debt in the versioned snapshot on every attempt, including races with login.
      await executeEconomyCommand(configuration, `cron:overdue:${studentNumber}`, 'student', {
        studentNumber, requestId: `loan-due-${due}-${studentNumber}`, action: { type: 'settle_overdue_loan' },
      }, due);
    } catch (error) {
      failed += 1;
      logStorageFailure(error, { route: '/api/student-economy', stage: 'command', startedAt });
    }
  }
  return failed;
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  const startedAt = Date.now();
  response.setHeader('Cache-Control', 'no-store');
  const configuration = getConfiguration();
  if (!configuration) {
    response.status(503).json({ error: 'STUDENT_ECONOMY_NOT_CONFIGURED' });
    return;
  }
  if (request.method === 'GET' && request.headers?.authorization !== undefined && !Object.keys(request.query ?? {}).length) {
    const secret = process.env.CRON_SECRET;
    const authorization = request.headers.authorization;
    const expected = Buffer.from(`Bearer ${secret}`);
    if (!secret || typeof authorization !== 'string' || Buffer.byteLength(authorization) !== expected.length
      || !timingSafeEqual(Buffer.from(authorization), expected) || isCrossSiteRequest(request.headers)) {
      response.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    try {
      const failed = await settleOverdueLoans(configuration);
      response.status(failed ? 502 : 200).json({ failed });
    } catch (error) {
      logStorageFailure(error, { route: '/api/student-economy', stage: 'command', startedAt });
      response.status(502).json({ error: 'OVERDUE_LOAN_SETTLEMENT_FAILED' });
    }
    return;
  }
  const session = getDeviceSession(request.headers, configuration.sessionSecret);
  if (!session) {
    response.status(401).json({ error: 'DEVICE_REGISTRATION_REQUIRED' });
    return;
  }
  if (request.method === 'GET') {
    if (request.query?.classShop === '1') { await handleClassShopRequest(configuration, session, response); return; }
    if (request.query?.history === 'loans') {
      if (session.role !== 'teacher') { response.status(403).json({ error: 'TEACHER_REQUIRED' }); return; }
      try { response.status(200).json(await loadTeacherLoanReport(configuration)); }
      catch (error) { response.status(502).json({ error: error instanceof TeacherLoanHistoryError ? error.code : 'LOAN_HISTORY_UNAVAILABLE' }); }
      return;
    }
    const requestId = request.query?.requestId;
    const studentNumber = Number(request.query?.studentNumber);
    if (request.query?.protocolVersion !== '2' || typeof requestId !== 'string' || !/^[a-zA-Z0-9-]{8,160}$/.test(requestId)
      || !Number.isInteger(studentNumber) || studentNumber < 1 || studentNumber > TEST_STUDENT_NUMBER) {
      response.status(400).json({ error: 'INVALID_STUDENT_ECONOMY_REQUEST' }); return;
    }
    if (session.role === 'student' && session.studentNumber !== studentNumber) {
      response.status(403).json({ error: 'STUDENT_ECONOMY_SCOPE_VIOLATION' }); return;
    }
    if (request.headers?.['x-storage-projection'] !== '1') {
      response.status(426).json({ error: 'STORAGE_PROTOCOL_UPGRADE_REQUIRED' }); return;
    }
    try {
      const receipt = await getStorageReceipt(configuration, `${session.role}:${session.role === 'student' ? session.studentNumber : 0}:economy:${studentNumber}`, requestId);
      if (request.query?.receiptOnly === '1') {
        response.status(200).json(receipt.found ? { status: 'committed', action: receipt.action, payloadHash: receipt.payloadHash,
          committedAt: receipt.committedAt, result: scopeEconomyResult(receipt.result, studentNumber, 'student') } : { status: 'unknown' });
        return;
      }
      response.status(200).json(receipt.found ? { status: 'committed', result: await currentEconomyResponse(configuration, session.role, receipt.result, studentNumber) } : { status: 'unknown' });
    } catch (error) {
      logStorageFailure(error, { route: '/api/student-economy', stage: 'receipt', startedAt });
      response.status(error instanceof StorageRepositoryError ? error.status : 502).json({ error: error instanceof StorageRepositoryError ? error.code : 'STUDENT_ECONOMY_STATUS_UNAVAILABLE' });
    }
    return;
  }
  if (request.method !== 'POST') {
    response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }
  if (isCrossSiteRequest(request.headers)) {
    response.status(403).json({ error: 'CROSS_SITE_REQUEST_BLOCKED' });
    return;
  }

  let confirmBeforeRejection: (() => Promise<boolean>) | undefined;
  try {
    const rawBody: unknown = typeof request.body === 'string' ? JSON.parse(request.body) : request.body;
    if (asRecord(rawBody).protocolVersion !== 2) {
      response.status(426).json({ error: 'STORAGE_PROTOCOL_UPGRADE_REQUIRED' }); return;
    }
    if (asRecord(rawBody).classShop !== undefined) {
      await handleClassShopRequest(configuration, session, response, asRecord(rawBody)); return;
    }
    const parsed = parseBody(rawBody);
    if (!parsed) {
      response.status(400).json({ error: 'INVALID_STUDENT_ECONOMY_ACTION' });
      return;
    }
    if (session.role === 'student' && session.studentNumber !== parsed.studentNumber) {
      response.status(403).json({ error: 'STUDENT_ECONOMY_SCOPE_VIOLATION' });
      return;
    }

    if (request.headers?.['x-storage-projection'] !== '1') {
      response.status(426).json({ error: 'STORAGE_PROTOCOL_UPGRADE_REQUIRED' }); return;
    }
    const actorKey = `${session.role}:${session.role === 'student' ? session.studentNumber : 0}:economy:${parsed.studentNumber}`;
    confirmBeforeRejection = async () => {
      const confirmed = await getStorageReceipt(configuration, actorKey, parsed.requestId, {
        action: 'student-economy', payload: { studentNumber: parsed.studentNumber, action: parsed.action },
      });
      if (!confirmed.found) return false;
      response.status(200).json(await currentEconomyResponse(configuration, session.role, confirmed.result, parsed.studentNumber));
      return true;
    };
    const saved = await executeEconomyCommand(configuration, actorKey, session.role, parsed);
    response.status(200).json(await currentEconomyResponse(configuration, session.role, saved.result, parsed.studentNumber, saved.snapshot));
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (confirmBeforeRejection && (ACTION_ERRORS.has(message) || error instanceof StorageRepositoryError
      && error.status === 409 && error.code !== 'STORAGE_REQUEST_REUSED')) {
      try { if (await confirmBeforeRejection()) return; }
      catch (confirmationError) {
        logStorageFailure(confirmationError, { route: '/api/student-economy', stage: 'confirmation', startedAt });
        const reused = confirmationError instanceof StorageRepositoryError && confirmationError.code === 'STORAGE_REQUEST_REUSED';
        response.status(reused ? 409 : 502).json({ error: reused ? 'STORAGE_REQUEST_REUSED' : 'STORAGE_CONFIRMATION_UNAVAILABLE' });
        return;
      }
    }
    if (ACTION_ERRORS.has(message)) {
      response.status(400).json({ error: message, businessRejected: true });
      return;
    }
    if (error instanceof SyntaxError) {
      response.status(400).json({ error: 'INVALID_BODY' });
      return;
    }
    if (error instanceof StorageRepositoryError) {
      logStorageFailure(error, { route: '/api/student-economy', stage: 'command', startedAt });
      response.status(error.status).json({ error: error.code }); return;
    }
    logStorageFailure(error, { route: '/api/student-economy', stage: 'command', startedAt });
    response.status(502).json({ error: 'STUDENT_ECONOMY_UPDATE_FAILED' });
  }
}
