import { calculatePenaltyAmount, getStudentTotalAssets, type PenaltyTier } from './penalty.js';
import { cancelUnaffordableAuctionBidsInSettings } from './auctionPenaltyCancel.js';
import {
  applyStudentEconomyTax,
  applyTeacherCurrencyDeduction,
  getKoreanDateKey,
  getPendingTeacherDeductionAmount,
  getStudentEconomyState,
  getStudentInvestmentBalance,
  normalizeStudentEconomyStates,
  settleStudentInvestments,
  type StudentEconomyStates,
} from './studentEconomy.js';
import { normalizeStudentEmotionHistory } from './studentEmotion.js';
import { isStudentEmotionWeekComplete } from './studentEmotionCalendar.js';
import { createStudentLetter, normalizeStudentLifeState } from './studentLife.js';
import { TEST_STUDENT_NUMBER } from './studentIdentity.js';

export { TEST_STUDENT_NUMBER, formatStudentNumberLabel } from './studentIdentity.js';

export type CurrencyBalances = Record<string, number>;

export type CurrencyHistoryReason =
  | 'manual'
  | 'reset'
  | 'tax'
  | 'allowance'
  | 'auction_award'
  | 'weekly_mission'
  | 'daily_emotion'
  | 'weekly_emotion'
  | 'sudoku_mission'
  | 'number_baseball_mission'
  | 'circle_drawing_mission'
  | 'classroom_role'
  | 'daily_writing'
  | 'class_donation'
  | 'pet_feed'
  | 'bank_transfer'
  | 'shop_purchase'
  | 'house_creator_reward'
  | 'stock_trade'
  | 'teacher_deduction'
  | 'bulk_adjust';

export interface CurrencyHistoryEntry {
  id: string;
  studentNumber: number;
  delta: number;
  before: number;
  after: number;
  reason: CurrencyHistoryReason;
  createdAt: string;
  /** 지갑과 본인 예금·투자·대출 사이에서 옮긴 원금(지갑 기준 부호). 보유 고마 증감은 delta - ownAccountAmount다. */
  ownAccountAmount?: number;
}

export type CurrencyHistory = Record<string, CurrencyHistoryEntry[]>;

export interface CurrencyTaxResult {
  balances: CurrencyBalances;
  economy: StudentEconomyStates;
}

export interface AuctionBid {
  amount: number;
  bidder: number | null;
}

export interface AuctionItem {
  id: string;
  name: string;
  startPrice: number;
  dayIndex: number;
  isConfigured?: true;
}

export type AuctionMissionRewardAmount = number | readonly [number, number];

export interface AuctionMission {
  id: string;
  content: string;
  rewardAmount: AuctionMissionRewardAmount;
  illustrationIndex: number;
}

export type AuctionBids = Record<string, AuctionBid>;

export interface AuctionBidHistoryEntry {
  itemId: string;
  bidder: number;
  amount: number;
  createdAt: string;
}

export type AuctionBidHistory = Record<string, AuctionBidHistoryEntry[]>;

export interface AuctionAward {
  itemId: string;
  winner: number;
  amount: number;
  awardedAt: string;
}

export type AuctionAwards = Record<string, AuctionAward | null>;

export interface AuctionAwardedItem {
  item: AuctionItem;
  award: AuctionAward;
}

export const CURRENCY_STUDENT_NUMBERS = Array.from({ length: 23 }, (_, index) => index + 1);
export const DEFAULT_CURRENCY_BALANCE = 100;
export const TEST_STUDENT_INITIAL_BALANCE = 1000;
export const WEEKLY_CURRENCY_ALLOWANCE = 100;
export const CURRENCY_BALANCE_MIN = 0;
export const CURRENCY_BALANCE_MAX = 999999;
export const CURRENCY_BALANCE_STEP = 5;
export const CURRENCY_UNIT_LABEL = '고마';
export const DAILY_EMOTION_MISSION_REWARD = 5;
export const WEEKLY_EMOTION_MISSION_REWARD = 25;
/** Smallest stored bid unit. The raise between bids comes from auctionBidRules. */
export const AUCTION_BID_STEP = 1;
export const AUCTION_MISSIONS_STORAGE_KEY = 'auctionMissions-v1';
export const AUCTION_MISSION_MAX_COUNT = 4;
export const AUCTION_MISSION_ILLUSTRATION_COUNT = 4;
export const AUCTION_WEEKDAY_LABELS = ['월', '화', '수', '목', '금'];
export const AUCTION_WEEKDAY_NAMES = ['월요일', '화요일', '수요일', '목요일', '금요일'];
export const AUCTION_DAY_ACCENTS = [
  { border: '#9CCDBE', soft: '#F6FBF8', chip: '#007A57' },
  { border: '#E1C38F', soft: '#FFFBF3', chip: '#9A6418' },
  { border: '#9CCFDA', soft: '#F6FCFD', chip: '#1C7D88' },
  { border: '#BFADE0', soft: '#FBF9FE', chip: '#6A4B9B' },
  { border: '#E3AAA5', soft: '#FFFAF9', chip: '#A34F45' },
] as const;
export const DEFAULT_AUCTION_ITEM_COUNT = AUCTION_WEEKDAY_LABELS.length;
export const AUCTION_MAX_ITEMS_PER_DAY = 6;
export const AUCTION_MAX_ITEM_COUNT = 30;
const AUCTION_LEGACY_ITEM_IDS = ['item-a', 'item-b', 'item-c', 'item-d', 'item-e'];

export const createAuctionItemTemplate = (dayIndex: number, slotIndex: number): AuctionItem => {
  const normalizedDayIndex = Math.max(0, Math.min(AUCTION_WEEKDAY_LABELS.length - 1, dayIndex));
  const normalizedSlotIndex = Math.max(0, Math.min(AUCTION_MAX_ITEMS_PER_DAY - 1, slotIndex));

  return {
    id: normalizedSlotIndex === 0
      ? AUCTION_LEGACY_ITEM_IDS[normalizedDayIndex] ?? `item-${normalizedDayIndex + 1}-1`
      : `item-${normalizedDayIndex + 1}-${normalizedSlotIndex + 1}`,
    name: normalizedSlotIndex === 0
      ? '물품'
      : `물품 ${normalizedSlotIndex + 1}`,
    startPrice: 10,
    dayIndex: normalizedDayIndex,
  };
};
export const AUCTION_ITEM_TEMPLATES: AuctionItem[] = AUCTION_WEEKDAY_LABELS.flatMap((_, dayIndex) =>
  Array.from({ length: AUCTION_MAX_ITEMS_PER_DAY }, (_slot, slotIndex) =>
    createAuctionItemTemplate(dayIndex, slotIndex),
  ),
);
export const DEFAULT_AUCTION_ITEMS: AuctionItem[] = AUCTION_WEEKDAY_LABELS.map((_, dayIndex) =>
  createAuctionItemTemplate(dayIndex, 0),
);
export const AUCTION_ITEM_IDS = AUCTION_ITEM_TEMPLATES.map((item) => item.id);
export const STUDENT_LABEL_COLORS = [
  '#2F6F73',
  '#315E9B',
  '#A95545',
  '#7A5A9E',
  '#B2793A',
  '#4F7F52',
  '#8A4F76',
  '#3E7895',
  '#9A6642',
  '#5E6F9F',
  '#7A783C',
  '#A34D64',
  '#4D697E',
  '#6F5C8F',
  '#8D6A3D',
  '#59646A',
  '#8F4E86',
  '#5A7B63',
  '#4D7D88',
  '#76548A',
  '#9B5F3F',
  '#3F7A6B',
  '#6A5F58',
];

export const getStudentLabelStyle = (studentNumber: number) => ({
  backgroundColor: STUDENT_LABEL_COLORS[(studentNumber - 1) % STUDENT_LABEL_COLORS.length],
  color: '#FFFFFF',
  textShadow: '0 1px 2px rgba(0, 0, 0, 0.28)',
});

export const formatCurrency = (value: number) =>
  `${value.toLocaleString('ko-KR')} ${CURRENCY_UNIT_LABEL}`;

export const formatCurrencyAmount = (value: number) =>
  value.toLocaleString('ko-KR');

export const formatMissionReward = (value: number | readonly number[]) => {
  if (typeof value === 'number') return `${formatCurrencyAmount(value)}${CURRENCY_UNIT_LABEL}`;
  const rewardAmounts = [...value].sort((left, right) => left - right);
  const minimumAmount = rewardAmounts[0] ?? 0;
  if (rewardAmounts.length === 1) return `${formatCurrencyAmount(minimumAmount)}${CURRENCY_UNIT_LABEL}`;
  const maximumAmount = rewardAmounts.at(-1) ?? minimumAmount;
  return `${formatCurrencyAmount(minimumAmount)}~${formatCurrencyAmount(maximumAmount)}${CURRENCY_UNIT_LABEL}`;
};

export const getAuctionItemDisplayName = (itemName: string, dayIndex: number) => {
  const weekdayName = AUCTION_WEEKDAY_NAMES[dayIndex];
  if (!weekdayName) return itemName;

  const prefix = `${weekdayName} `;
  if (!itemName.startsWith(prefix)) return itemName;

  const displayName = itemName.slice(prefix.length);
  return displayName.length > 0 ? displayName : itemName;
};

export const isUnusedAuctionItem = (
  item: AuctionItem,
  auctionBids: AuctionBids,
  auctionBidHistory: AuctionBidHistory,
  auctionAwards: AuctionAwards,
) => (
  !item.isConfigured &&
  /^물품(?: \d+)?$/.test(getAuctionItemDisplayName(item.name, item.dayIndex).trim()) &&
  !auctionBids[item.id]?.bidder &&
  !(auctionBids[item.id]?.amount > 0) &&
  !auctionAwards[item.id] &&
  !(auctionBidHistory[item.id]?.length > 0)
);

export const getStudentVisibleAuctionItems = (
  auctionItems: readonly AuctionItem[],
  auctionBids: AuctionBids,
  auctionBidHistory: AuctionBidHistory,
  auctionAwards: AuctionAwards,
) => auctionItems.filter((item) => !isUnusedAuctionItem(
  item,
  auctionBids,
  auctionBidHistory,
  auctionAwards,
));

export const getAuctionAwardsForDay = (
  auctionItems: readonly AuctionItem[],
  auctionAwards: AuctionAwards,
  dayIndex: number,
): AuctionAwardedItem[] => auctionItems
  .flatMap((item) => {
    const award = auctionAwards[item.id];
    return item.dayIndex === dayIndex && award ? [{ item, award }] : [];
  })
  .sort((left, right) => left.award.awardedAt.localeCompare(right.award.awardedAt));

export const clampCurrencyBalance = (value: unknown) => {
  const numericValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numericValue)) return DEFAULT_CURRENCY_BALANCE;
  return Math.max(CURRENCY_BALANCE_MIN, Math.min(CURRENCY_BALANCE_MAX, Math.floor(numericValue)));
};

export const getDefaultCurrencyBalance = (studentNumber: number) => (
  studentNumber === TEST_STUDENT_NUMBER ? TEST_STUDENT_INITIAL_BALANCE : DEFAULT_CURRENCY_BALANCE
);

export const clampAuctionBidAmount = (value: unknown) => {
  const numericValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numericValue)) return 0;
  return Math.max(0, Math.floor(numericValue / AUCTION_BID_STEP) * AUCTION_BID_STEP);
};

export const clampAuctionMissionRewardAmount = (value: unknown) => {
  const numericValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numericValue)) return 0;
  return Math.max(CURRENCY_BALANCE_MIN, Math.min(CURRENCY_BALANCE_MAX, Math.floor(numericValue)));
};

export const normalizeAuctionMissionRewardAmount = (value: unknown): AuctionMissionRewardAmount => {
  if (!Array.isArray(value)) return clampAuctionMissionRewardAmount(value);

  const firstAmount = clampAuctionMissionRewardAmount(value[0]);
  const secondAmount = clampAuctionMissionRewardAmount(value[1]);
  return firstAmount <= secondAmount
    ? [firstAmount, secondAmount]
    : [secondAmount, firstAmount];
};

export const createDefaultCurrencyBalances = (): CurrencyBalances =>
  CURRENCY_STUDENT_NUMBERS.reduce<CurrencyBalances>((balances, studentNumber) => {
    balances[String(studentNumber)] = DEFAULT_CURRENCY_BALANCE;
    return balances;
  }, {});

export const createDefaultCurrencyHistory = (): CurrencyHistory =>
  CURRENCY_STUDENT_NUMBERS.reduce<CurrencyHistory>((history, studentNumber) => {
    history[String(studentNumber)] = [];
    return history;
  }, {});

export const normalizeCurrencyBalances = (value: unknown): CurrencyBalances => {
  const parsed = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const balances = CURRENCY_STUDENT_NUMBERS.reduce<CurrencyBalances>((nextBalances, studentNumber) => {
    const key = String(studentNumber);
    nextBalances[key] = key in parsed ? clampCurrencyBalance(parsed[key]) : DEFAULT_CURRENCY_BALANCE;
    return nextBalances;
  }, {});
  const testStudentKey = String(TEST_STUDENT_NUMBER);
  if (testStudentKey in parsed) balances[testStudentKey] = clampCurrencyBalance(parsed[testStudentKey]);
  return balances;
};

export const adjustCurrencyBalancesForStudents = (
  balances: CurrencyBalances,
  studentNumbers: readonly number[],
  delta: number,
): CurrencyBalances => {
  const normalizedBalances = normalizeCurrencyBalances(balances);
  const selectedStudentNumbers = CURRENCY_STUDENT_NUMBERS.filter((studentNumber) => studentNumbers.includes(studentNumber));

  return selectedStudentNumbers.reduce<CurrencyBalances>((nextBalances, studentNumber) => {
    const key = String(studentNumber);
    nextBalances[key] = clampCurrencyBalance((normalizedBalances[key] ?? DEFAULT_CURRENCY_BALANCE) + delta);
    return nextBalances;
  }, { ...normalizedBalances });
};

const CURRENCY_HISTORY_REASONS = [
  'manual',
  'reset',
  'tax',
  'allowance',
  'auction_award',
  'weekly_mission',
  'daily_emotion',
  'weekly_emotion',
  'sudoku_mission',
  'number_baseball_mission',
  'circle_drawing_mission',
  'classroom_role',
  'daily_writing',
  'class_donation',
  'pet_feed',
  'bank_transfer',
  'shop_purchase',
  'house_creator_reward',
  'stock_trade',
  'teacher_deduction',
  'bulk_adjust',
] as const satisfies readonly CurrencyHistoryReason[];

const isCurrencyHistoryReason = (value: unknown): value is CurrencyHistoryReason =>
  typeof value === 'string' && CURRENCY_HISTORY_REASONS.some((reason) => reason === value);

const createCurrencyHistoryId = (studentNumber: number, createdAt: string, reason: CurrencyHistoryReason) =>
  `currency-${studentNumber}-${createdAt}-${reason}-${Math.random().toString(36).slice(2, 8)}`;

export const normalizeCurrencyHistory = (value: unknown): CurrencyHistory => {
  const parsed = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const studentNumbers = String(TEST_STUDENT_NUMBER) in parsed
    ? [...CURRENCY_STUDENT_NUMBERS, TEST_STUDENT_NUMBER]
    : CURRENCY_STUDENT_NUMBERS;
  return studentNumbers.reduce<CurrencyHistory>((history, studentNumber) => {
    const key = String(studentNumber);
    const rawEntries = Array.isArray(parsed[key]) ? parsed[key] : [];
    history[key] = rawEntries
      .map((rawEntry): CurrencyHistoryEntry | null => {
        const entry = rawEntry && typeof rawEntry === 'object' ? (rawEntry as Record<string, unknown>) : {};
        const entryStudentNumber = entry.studentNumber === studentNumber
          ? entry.studentNumber
          : studentNumber;
        const before = clampCurrencyBalance(entry.before);
        const after = clampCurrencyBalance(entry.after);
        const createdAt = typeof entry.createdAt === 'string' && entry.createdAt.trim()
          ? entry.createdAt.trim()
          : '';
        const reason = isCurrencyHistoryReason(entry.reason) ? entry.reason : null;
        const ownAccountAmount = typeof entry.ownAccountAmount === 'number' && Number.isInteger(entry.ownAccountAmount)
          && entry.ownAccountAmount !== 0 && Math.abs(entry.ownAccountAmount) <= CURRENCY_BALANCE_MAX
          ? entry.ownAccountAmount
          : null;

        if (entryStudentNumber !== studentNumber || !createdAt || !reason) return null;

        return {
          id: typeof entry.id === 'string' && entry.id.trim()
            ? entry.id.trim()
            : createCurrencyHistoryId(studentNumber, createdAt, reason),
          studentNumber,
          delta: after - before,
          before,
          after,
          reason,
          createdAt,
          ...(ownAccountAmount === null ? {} : { ownAccountAmount }),
        };
      })
      .filter((entry): entry is CurrencyHistoryEntry => entry !== null)
      .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
    return history;
  }, {});
};

export const appendCurrencyHistoryEntry = (
  history: CurrencyHistory,
  entry: Omit<CurrencyHistoryEntry, 'id' | 'delta' | 'createdAt'> & { id?: string; createdAt?: string },
): CurrencyHistory => {
  const normalizedHistory = normalizeCurrencyHistory(history);
  const studentKey = String(entry.studentNumber);
  const createdAt = entry.createdAt ?? new Date().toISOString();
  const before = clampCurrencyBalance(entry.before);
  const after = clampCurrencyBalance(entry.after);
  const ownAccountAmount = entry.ownAccountAmount ?? 0;
  if (before === after && ownAccountAmount === 0 && entry.reason !== 'classroom_role') return normalizedHistory;

  return {
    ...normalizedHistory,
    [studentKey]: [
      {
        id: entry.id?.trim() || createCurrencyHistoryId(entry.studentNumber, createdAt, entry.reason),
        studentNumber: entry.studentNumber,
        delta: after - before,
        before,
        after,
        reason: entry.reason,
        createdAt,
        ...(ownAccountAmount === 0 ? {} : { ownAccountAmount }),
      },
      ...(normalizedHistory[studentKey] ?? []),
    ],
  };
};

export const createTeacherCurrencyDeductionLetter = (
  studentLife: unknown,
  { studentNumber, amount, teacherReason, requestId, createdAt, depositDeduction = 0, investmentDeduction = 0 }: {
    studentNumber: number;
    amount: number;
    teacherReason: string;
    requestId: string;
    createdAt: string;
    depositDeduction?: number;
    investmentDeduction?: number;
  },
) => {
  return createStudentLetter(normalizeStudentLifeState(studentLife), {
    id: `teacher-deduction-letter-${requestId}`,
    recipient: studentNumber,
    senderLabel: '선생님',
    senderStudentNumber: null,
    title: '고마 차감 안내',
    content: [
      `선생님이 ${amount.toLocaleString('ko-KR')}고마를 차감했어요.`,
      '',
      '차감 사유',
      `: ${teacherReason.trim().slice(0, 60)}`,
      ...(depositDeduction > 0
        ? ['', `보유 고마가 부족해 ${depositDeduction.toLocaleString('ko-KR')}고마는 예금에서 사용했어요.`]
        : []),
      ...(investmentDeduction > 0
        ? ['', `${investmentDeduction.toLocaleString('ko-KR')}고마는 증권사 투자금에서 사용했어요.`]
        : []),
    ].join('\n'),
    createdAt,
  });
};

export const applyTeacherCurrencyDeductionInSettings = (
  value: unknown,
  {
    studentNumber,
    amount,
    teacherReason,
    requestId,
    createdAt = new Date().toISOString(),
    silent = false,
  }: {
    studentNumber: number;
    amount: number;
    teacherReason: string;
    requestId: string;
    createdAt?: string;
    silent?: boolean;
  },
) => {
  if (!CURRENCY_STUDENT_NUMBERS.includes(studentNumber)) throw new Error('INVALID_STUDENT_NUMBER');
  const normalizedReason = teacherReason.trim().slice(0, 60);
  if (normalizedReason.length === 0) throw new Error('TEACHER_DEDUCTION_REASON_REQUIRED');

  const current = value && typeof value === 'object' && !Array.isArray(value)
    ? { ...(value as Record<string, unknown>) }
    : {};
  const balances = normalizeCurrencyBalances(current.currencyBalances);
  const history = normalizeCurrencyHistory(current.currencyHistory);
  const economy = normalizeStudentEconomyStates(current.studentEconomy);
  const studentKey = String(studentNumber);
  const before = balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE;
  const deduction = applyTeacherCurrencyDeduction({
    state: getStudentEconomyState(economy, studentNumber),
    wallet: before,
    amount,
    requestId,
  });
  if (!deduction.applied) {
    return {
      value: current,
      applied: false,
      wallet: before,
      deposit: getStudentEconomyState(economy, studentNumber).deposit,
      walletDeduction: 0,
      depositDeduction: 0,
      investmentDeduction: 0,
    };
  }

  const historyEntry: CurrencyHistoryEntry = {
    id: `currency-economy-${requestId}-${studentKey}`,
    studentNumber,
    delta: deduction.wallet - before,
    before,
    after: deduction.wallet,
    reason: 'teacher_deduction',
    createdAt,
    ...(deduction.depositDeduction + deduction.investmentDeduction > 0
      ? { ownAccountAmount: deduction.depositDeduction + deduction.investmentDeduction }
      : {}),
  };
  const nextHistory = normalizeCurrencyHistory({
    ...history,
    [studentKey]: [historyEntry, ...(history[studentKey] ?? [])],
  });
  const nextLife = silent || normalizedReason === '화폐 조정' ? current.studentLife : createTeacherCurrencyDeductionLetter(current.studentLife, {
    studentNumber, amount, teacherReason: normalizedReason, requestId, createdAt,
    depositDeduction: deduction.depositDeduction,
    investmentDeduction: deduction.investmentDeduction,
  });

  return {
    value: {
      ...current,
      currencyBalances: { ...balances, [studentKey]: deduction.wallet },
      currencyHistory: nextHistory,
      studentEconomy: { ...economy, [studentKey]: deduction.state },
      studentLife: nextLife,
    },
    applied: true,
    wallet: deduction.wallet,
    deposit: deduction.state.deposit,
    walletDeduction: deduction.walletDeduction,
    depositDeduction: deduction.depositDeduction,
    investmentDeduction: deduction.investmentDeduction,
  };
};

export const applyTeacherCurrencyDeductionsInSettings = (
  value: unknown,
  { studentNumbers, deferIfInsufficient = false, ...deduction }: Omit<Parameters<typeof applyTeacherCurrencyDeductionInSettings>[1], 'studentNumber'> & { studentNumbers: readonly number[]; deferIfInsufficient?: boolean },
) => {
  const targets = [...new Set(studentNumbers)];
  if (targets.length === 0 || targets.some(number => !CURRENCY_STUDENT_NUMBERS.includes(number))) {
    throw new Error('INVALID_STUDENT_NUMBER');
  }
  let nextValue = value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : {};
  for (const studentNumber of targets) {
    const request = { ...deduction, studentNumber, requestId: `${deduction.requestId}-${studentNumber}` };
    const state = getStudentEconomyState(normalizeStudentEconomyStates(nextValue.studentEconomy), studentNumber);
    const wallet = normalizeCurrencyBalances(nextValue.currencyBalances)[String(studentNumber)] ?? DEFAULT_CURRENCY_BALANCE;
    if (deferIfInsufficient && wallet + state.deposit + getStudentInvestmentBalance(state) < deduction.amount) {
      nextValue = queueTeacherCurrencyDeductionInSettings(nextValue, request);
    } else nextValue = applyTeacherCurrencyDeductionInSettings(nextValue, request).value;
  }
  return { value: nextValue };
};

// Teacher increases first correct pending deductions, newest first; any remainder is credited.
export const applyTeacherCurrencyIncreaseInSettings = (
  value: Record<string, unknown>, studentNumbers: readonly number[], amount: number,
  requestId: string, createdAt: string,
): Record<string, unknown> => {
  const record = (input: unknown): Record<string, unknown> => input && typeof input === 'object' && !Array.isArray(input) ? Object.fromEntries(Object.entries(input)) : {};
  const rawEconomies = record(value.studentEconomy);
  const economies = { ...rawEconomies };
  const balances = normalizeCurrencyBalances(value.currencyBalances);
  let history = normalizeCurrencyHistory(value.currencyHistory);
  for (const number of studentNumbers) {
    const key = String(number);
    const state = getStudentEconomyState(normalizeStudentEconomyStates(rawEconomies), number);
    let remaining = amount;
    const pending = [...state.pendingDeductions];
    for (let i = pending.length - 1; i >= 0 && remaining > 0; i--) {
      const deduction = pending[i];
      const reduction = Math.min(remaining, deduction.amount);
      remaining -= reduction;
      if (reduction === deduction.amount) pending.splice(i, 1);
      else pending[i] = { ...deduction, amount: deduction.amount - reduction };
    }
    if (remaining !== amount) economies[key] = { ...record(rawEconomies[key]), ...state, pendingDeductions: pending };
    if (remaining > 0) {
      const before = balances[key];
      const after = clampCurrencyBalance(before + remaining);
      history = appendCurrencyHistoryEntry(history, { id: `teacher-${requestId}-${number}`, studentNumber: number,
        before, after, reason: studentNumbers.length === 1 ? 'manual' : 'bulk_adjust', createdAt });
      balances[key] = after;
    }
  }
  return { ...value, currencyBalances: balances, currencyHistory: history, studentEconomy: economies };
};

export const queueTeacherCurrencyDeductionInSettings = (
  value: Record<string, unknown>,
  { studentNumber, amount, teacherReason, requestId, createdAt = new Date().toISOString(), penaltyTier }: Parameters<typeof applyTeacherCurrencyDeductionInSettings>[1] & { penaltyTier?: PenaltyTier },
): Record<string, unknown> => {
  if (!CURRENCY_STUDENT_NUMBERS.includes(studentNumber) || !Number.isInteger(amount) || amount < 1 || amount > CURRENCY_BALANCE_MAX
    || !/^[a-zA-Z0-9_-]{1,200}$/.test(requestId) || !Number.isFinite(Date.parse(createdAt))) throw new Error('INVALID_TEACHER_DEDUCTION');
  const reason = teacherReason.trim().slice(0, 60);
  if (!reason) throw new Error('TEACHER_DEDUCTION_REASON_REQUIRED');
  const rawEconomy = value.studentEconomy && typeof value.studentEconomy === 'object' && !Array.isArray(value.studentEconomy)
    ? Object.fromEntries(Object.entries(value.studentEconomy)) : {};
  const state = getStudentEconomyState(normalizeStudentEconomyStates(rawEconomy), studentNumber);
  if (state.pendingDeductions.some(item => item.id === requestId) || state.processedRequestIds.includes(requestId)) return value;
  const settlementRequestId = `pending-${crypto.randomUUID()}`;
  return {
    ...value,
    studentEconomy: { ...rawEconomy, [String(studentNumber)]: { ...state,
      pendingDeductions: [...state.pendingDeductions, {
        id: requestId, settlementRequestId, amount, teacherReason: reason, createdAt, settleAt: 'weekly' as const,
        ...(penaltyTier ? { penaltyTier } : {}),
      }],
      processedRequestIds: [...state.processedRequestIds, requestId].slice(-24),
    } },
  };
};

// 벌금: 금액은 지금의 총재산으로 고정하고, 가능한 만큼 즉시 차감, 나머지는 주급 정산 대기로 남긴다.
export const applyTeacherPenaltiesInSettings = (
  value: Record<string, unknown>,
  { studentNumbers, tier, teacherReason, requestId, createdAt = new Date().toISOString(), silent = false }: {
    studentNumbers: readonly number[]; tier: PenaltyTier; teacherReason: string; requestId: string; createdAt?: string; silent?: boolean;
  },
): Record<string, unknown> => studentNumbers.reduce<Record<string, unknown>>((next, studentNumber) => {
  const studentRequestId = `${requestId}-${studentNumber}`;
  const nowId = `${studentRequestId}-now`;
  const laterId = `${studentRequestId}-later`;
  const state = getStudentEconomyState(normalizeStudentEconomyStates(next.studentEconomy), studentNumber);
  if (state.processedRequestIds.includes(nowId) || state.processedRequestIds.includes(laterId)) return next;
  const wallet = normalizeCurrencyBalances(next.currencyBalances)[String(studentNumber)] ?? DEFAULT_CURRENCY_BALANCE;
  const totalAssets = getStudentTotalAssets(wallet, state);
  const amount = calculatePenaltyAmount(totalAssets, tier);
  const immediate = Math.min(amount, totalAssets);
  let result = next;
  if (immediate > 0) {
    result = applyTeacherCurrencyDeductionInSettings(result, { studentNumber, amount: immediate, teacherReason, requestId: nowId, createdAt, silent }).value;
  }
  if (amount > immediate) {
    result = queueTeacherCurrencyDeductionInSettings(result, { studentNumber, amount: amount - immediate, teacherReason, requestId: laterId, createdAt, penaltyTier: tier });
  }
  return cancelUnaffordableAuctionBidsInSettings(result, studentNumber);
}, value);

export interface CancellableTeacherPenalty {
  readonly penaltyRequestId: string;
  readonly amount: number;
  readonly createdAt: string;
}

const teacherPenaltyHistoryId = (penaltyRequestId: string, studentNumber: number) => (
  `currency-economy-${penaltyRequestId}-${studentNumber}-now-${studentNumber}`
);
const teacherPenaltyLetterId = (penaltyRequestId: string, studentNumber: number) => (
  `teacher-deduction-letter-${penaltyRequestId}-${studentNumber}-now`
);

// 1인1역 벌금(role-)은 역할 화면에서 취소하므로 교사 벌금만 고른다.
export const getCancellableTeacherPenalties = (value: Record<string, unknown>, studentNumber: number): CancellableTeacherPenalty[] => {
  const key = String(studentNumber);
  const entries = normalizeCurrencyHistory(value.currencyHistory)[key] ?? [];
  const ids = new Set(entries.map(entry => entry.id));
  const nowPattern = new RegExp(`^currency-economy-(.+)-${key}-now-${key}$`);
  const laterPattern = new RegExp(`^(.+)-${key}-later$`);
  const records = new Map<string, { amount: number; createdAt: string }>();
  for (const entry of entries) {
    const match = entry.reason === 'teacher_deduction' ? nowPattern.exec(entry.id) : null;
    if (!match || match[1].startsWith('role-') || ids.has(`${entry.id}-refund`)) continue;
    records.set(match[1], { amount: -entry.delta + (entry.ownAccountAmount ?? 0), createdAt: entry.createdAt });
  }
  for (const pending of getStudentEconomyState(normalizeStudentEconomyStates(value.studentEconomy), studentNumber).pendingDeductions) {
    const match = pending.penaltyTier ? laterPattern.exec(pending.id) : null;
    if (!match || match[1].startsWith('role-')) continue;
    const record = records.get(match[1]);
    records.set(match[1], { amount: (record?.amount ?? 0) + pending.amount, createdAt: record?.createdAt ?? pending.createdAt });
  }
  return [...records].map(([penaltyRequestId, record]) => ({ penaltyRequestId, ...record }))
    .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
};

// 교사 벌금 취소: 즉시 차감분(지갑+예금+투자)은 지갑으로 돌려주고, 남은 주급 차감 대기와 차감 편지를 지운다.
export const cancelTeacherPenaltyInSettings = (
  value: Record<string, unknown>,
  { studentNumber, penaltyRequestId, createdAt }: {
    studentNumber: number; penaltyRequestId: string; createdAt: string;
  },
): { value: Record<string, unknown>; cancelled: boolean; withdrawnLetterIds: readonly string[] } => {
  if (!CURRENCY_STUDENT_NUMBERS.includes(studentNumber) || !/^[a-zA-Z0-9_-]{1,200}$/.test(penaltyRequestId)
    || penaltyRequestId.startsWith('role-')) throw new Error('INVALID_TEACHER_PENALTY');
  const key = String(studentNumber);
  const history = normalizeCurrencyHistory(value.currencyHistory);
  const entryId = teacherPenaltyHistoryId(penaltyRequestId, studentNumber);
  const entry = (history[key] ?? []).find(item => item.id === entryId && item.reason === 'teacher_deduction');
  const alreadyRefunded = (history[key] ?? []).some(item => item.id === `${entryId}-refund`);
  const rawEconomies = value.studentEconomy && typeof value.studentEconomy === 'object' && !Array.isArray(value.studentEconomy)
    ? Object.fromEntries(Object.entries(value.studentEconomy)) : {};
  const state = getStudentEconomyState(normalizeStudentEconomyStates(rawEconomies), studentNumber);
  const pendingId = `${penaltyRequestId}-${studentNumber}-later`;
  const pending = state.pendingDeductions.filter(item => item.id !== pendingId);
  const hasPending = pending.length !== state.pendingDeductions.length;
  if (!hasPending && (!entry || alreadyRefunded)) {
    if (alreadyRefunded) return { value, cancelled: false, withdrawnLetterIds: [] };
    throw new Error('TEACHER_PENALTY_NOT_FOUND');
  }
  let next: Record<string, unknown> = hasPending ? {
    ...value,
    studentEconomy: { ...rawEconomies, [key]: { ...(rawEconomies[key] && typeof rawEconomies[key] === 'object' ? rawEconomies[key] : {}), ...state, pendingDeductions: pending } },
  } : value;
  const withdrawnLetterIds: string[] = [];
  if (entry && !alreadyRefunded) {
    const refund = -entry.delta + (entry.ownAccountAmount ?? 0);
    const before = normalizeCurrencyBalances(value.currencyBalances)[key] ?? DEFAULT_CURRENCY_BALANCE;
    if (before + refund > CURRENCY_BALANCE_MAX) throw new Error('CURRENCY_BALANCE_LIMIT');
    const after = before + refund;
    const nextHistory = appendCurrencyHistoryEntry(history, {
      id: `${entryId}-refund`, studentNumber, before, after, reason: 'manual', createdAt,
    });
    const letterId = teacherPenaltyLetterId(penaltyRequestId, studentNumber);
    const life = normalizeStudentLifeState(value.studentLife);
    withdrawnLetterIds.push(letterId);
    next = {
      ...next,
      currencyBalances: { ...(value.currencyBalances && typeof value.currencyBalances === 'object' && !Array.isArray(value.currencyBalances) ? value.currencyBalances : {}), [key]: after },
      currencyHistory: { ...(value.currencyHistory && typeof value.currencyHistory === 'object' && !Array.isArray(value.currencyHistory) ? value.currencyHistory : {}), [key]: nextHistory[key] },
      studentLife: { ...life, letters: life.letters.filter(letter => letter.id !== letterId) },
    };
  }
  return { value: next, cancelled: true, withdrawnLetterIds };
};

export const settlePendingTeacherDeductionsInSettings = (value: Record<string, unknown>, createdAt = new Date().toISOString(), studentNumbers: readonly number[] = CURRENCY_STUDENT_NUMBERS): Record<string, unknown> => {
  const record = (input: unknown): Record<string, unknown> => input && typeof input === 'object' && !Array.isArray(input) ? Object.fromEntries(Object.entries(input)) : {};
  let next = value;
  for (const studentNumber of studentNumbers) {
    const state = getStudentEconomyState(normalizeStudentEconomyStates(next.studentEconomy), studentNumber);
    for (const pending of state.pendingDeductions) {
      const current = getStudentEconomyState(normalizeStudentEconomyStates(next.studentEconomy), studentNumber);
      const wallet = record(next.currencyBalances)[String(studentNumber)];
      if (typeof wallet !== 'number' || !Number.isInteger(wallet) || wallet < 0 || wallet > CURRENCY_BALANCE_MAX) break;
      const amount = Math.min(pending.amount, wallet + current.deposit + getStudentInvestmentBalance(current));
      if (amount <= 0) break;
      const result = applyTeacherCurrencyDeductionInSettings(next, { studentNumber, amount, teacherReason: pending.teacherReason,
        requestId: `${pending.settlementRequestId}-${pending.amount}`, createdAt, silent: true });
      const economies = normalizeStudentEconomyStates(result.value.studentEconomy);
      const settled = getStudentEconomyState(economies, studentNumber);
      const key = String(studentNumber);
      const originalEconomies = record(next.studentEconomy);
      next = { ...result.value,
        currencyBalances: { ...record(next.currencyBalances), [key]: normalizeCurrencyBalances(result.value.currencyBalances)[key] },
        currencyHistory: { ...record(next.currencyHistory), [key]: normalizeCurrencyHistory(result.value.currencyHistory)[key] },
        studentEconomy: { ...originalEconomies, [key]: { ...record(originalEconomies[key]), ...settled,
          pendingDeductions: settled.pendingDeductions.flatMap(item => item.id !== pending.id ? [item]
            : amount < pending.amount ? [{ ...item, amount: pending.amount - amount }] : []),
        } },
      };
      if (amount < pending.amount) break;
    }
  }
  return next;
};

const getDailyEmotionRewardId = (studentNumber: number, dateKey: string) => (
  `daily-emotion-${studentNumber}-${dateKey}`
);

export const hasDailyEmotionReward = (
  currencyHistory: unknown,
  studentNumber: number,
  dateKey: string,
) => (
  normalizeCurrencyHistory(currencyHistory)[String(studentNumber)] ?? []
).some((entry) => entry.id === getDailyEmotionRewardId(studentNumber, dateKey));

const withStudentCurrencyReward = (
  current: Record<string, unknown>,
  studentKey: string,
  balance: number,
  entries: CurrencyHistoryEntry[],
): Record<string, unknown> => {
  const storedBalances = current.currencyBalances && typeof current.currencyBalances === 'object' && !Array.isArray(current.currencyBalances)
    ? Object.fromEntries(Object.entries(current.currencyBalances)) : {};
  const storedHistory = current.currencyHistory && typeof current.currencyHistory === 'object' && !Array.isArray(current.currencyHistory)
    ? Object.fromEntries(Object.entries(current.currencyHistory)) : {};
  return {
    ...current,
    currencyBalances: { ...storedBalances, [studentKey]: balance },
    currencyHistory: { ...storedHistory, [studentKey]: entries },
  };
};

export const claimDailyEmotionRewardInSettings = (
  value: unknown,
  studentNumber: number,
  dateKey: string,
  createdAt = new Date().toISOString(),
): {
  value: Record<string, unknown>;
  awarded: boolean;
  balance: number;
  history: CurrencyHistory;
} => {
  const current = value && typeof value === 'object'
    ? { ...(value as Record<string, unknown>) }
    : {};
  const balances = normalizeCurrencyBalances(current.currencyBalances);
  const history = normalizeCurrencyHistory(current.currencyHistory);
  const studentKey = String(studentNumber);
  const rewardId = getDailyEmotionRewardId(studentNumber, dateKey);
  const existingEntries = history[studentKey] ?? [];
  const before = balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE;

  if (existingEntries.some((entry) => entry.id === rewardId) || before > CURRENCY_BALANCE_MAX - DAILY_EMOTION_MISSION_REWARD) {
    return { value: current, awarded: false, balance: before, history };
  }

  const after = before + DAILY_EMOTION_MISSION_REWARD;
  const nextHistory = {
    ...history,
    [studentKey]: [
      {
        id: rewardId,
        studentNumber,
        delta: DAILY_EMOTION_MISSION_REWARD,
        before,
        after,
        reason: 'daily_emotion' as const,
        createdAt,
      },
      ...existingEntries,
    ],
  };
  return {
    value: withStudentCurrencyReward(current, studentKey, after, nextHistory[studentKey]),
    awarded: true,
    balance: after,
    history: nextHistory,
  };
};

const getWeeklyEmotionRewardId = (studentNumber: number, mondayDateKey: string) => (
  `weekly-emotion-${studentNumber}-${mondayDateKey}`
);

export const hasWeeklyEmotionReward = (
  currencyHistory: unknown,
  studentNumber: number,
  mondayDateKey: string,
) => (
  normalizeCurrencyHistory(currencyHistory)[String(studentNumber)] ?? []
).some((entry) => entry.id === getWeeklyEmotionRewardId(studentNumber, mondayDateKey));

export const claimWeeklyEmotionRewardInSettings = (
  value: unknown,
  studentNumber: number,
  weekdayDateKeys: readonly string[],
  createdAt = new Date().toISOString(),
): {
  value: Record<string, unknown>;
  awarded: boolean;
  balance: number;
  history: CurrencyHistory;
} => {
  const current = value && typeof value === 'object'
    ? { ...(value as Record<string, unknown>) }
    : {};
  const balances = normalizeCurrencyBalances(current.currencyBalances);
  const history = normalizeCurrencyHistory(current.currencyHistory);
  const studentKey = String(studentNumber);
  const existingEntries = history[studentKey] ?? [];
  const before = balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE;
  const mondayDateKey = weekdayDateKeys[0] ?? '';
  const rewardId = getWeeklyEmotionRewardId(studentNumber, mondayDateKey);
  const emotionDateKeys = new Set(
    (normalizeStudentEmotionHistory(current.studentEmotionHistory)[studentKey] ?? [])
      .map((entry) => entry.dateKey),
  );
  const isWeekComplete = isStudentEmotionWeekComplete(weekdayDateKeys, emotionDateKeys);

  if (
    !isWeekComplete
    || existingEntries.some((entry) => entry.id === rewardId)
    || before > CURRENCY_BALANCE_MAX - WEEKLY_EMOTION_MISSION_REWARD
  ) {
    return { value: current, awarded: false, balance: before, history };
  }

  const after = before + WEEKLY_EMOTION_MISSION_REWARD;
  const nextHistory = {
    ...history,
    [studentKey]: [
      {
        id: rewardId,
        studentNumber,
        delta: WEEKLY_EMOTION_MISSION_REWARD,
        before,
        after,
        reason: 'weekly_emotion' as const,
        createdAt,
      },
      ...existingEntries,
    ],
  };
  return {
    value: withStudentCurrencyReward(current, studentKey, after, nextHistory[studentKey]),
    awarded: true,
    balance: after,
    history: nextHistory,
  };
};

export const hasSudokuReward = (
  currencyHistory: unknown,
  studentNumber: number,
  puzzleId: string,
) => (
  normalizeCurrencyHistory(currencyHistory)[String(studentNumber)] ?? []
).some((entry) => entry.id === `sudoku-reward-${puzzleId}`);

export const claimSudokuRewardInSettings = (
  value: unknown,
  studentNumber: number,
  puzzleId: string,
  rewardAmount: number,
  createdAt = new Date().toISOString(),
): {
  value: Record<string, unknown>;
  awarded: boolean;
  balance: number;
  history: CurrencyHistory;
} => {
  const current = value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {};
  const balances = normalizeCurrencyBalances(current.currencyBalances);
  const history = normalizeCurrencyHistory(current.currencyHistory);
  const studentKey = String(studentNumber);
  const before = balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE;
  const rewardId = `sudoku-reward-${puzzleId}`;
  const existingEntries = history[studentKey] ?? [];
  if (
    existingEntries.some((entry) => entry.id === rewardId)
    || (rewardAmount !== 5 && rewardAmount !== 15)
    || before > CURRENCY_BALANCE_MAX - rewardAmount
  ) {
    return { value: current, awarded: false, balance: before, history };
  }
  const after = before + rewardAmount;
  const nextHistory: CurrencyHistory = {
    ...history,
    [studentKey]: [{
      id: rewardId,
      studentNumber,
      delta: rewardAmount,
      before,
      after,
      reason: 'sudoku_mission',
      createdAt,
    }, ...existingEntries],
  };
  const nextValue = {
    ...current,
    currencyBalances: { ...balances, [studentKey]: after },
    currencyHistory: nextHistory,
  };
  return {
    value: nextValue,
    awarded: true,
    balance: after,
    history: nextHistory,
  };
};

export const hasNumberBaseballReward = (
  currencyHistory: unknown,
  studentNumber: number,
  gameId: string,
) => (
  normalizeCurrencyHistory(currencyHistory)[String(studentNumber)] ?? []
).some((entry) => entry.id === `number-baseball-reward-${gameId}`);

export const claimNumberBaseballRewardInSettings = (
  value: unknown,
  studentNumber: number,
  gameId: string,
  rewardAmount: number,
  createdAt = new Date().toISOString(),
): {
  value: Record<string, unknown>;
  awarded: boolean;
  balance: number;
  history: CurrencyHistory;
} => {
  const current = value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {};
  const balances = normalizeCurrencyBalances(current.currencyBalances);
  const history = normalizeCurrencyHistory(current.currencyHistory);
  const studentKey = String(studentNumber);
  const before = balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE;
  const rewardId = `number-baseball-reward-${gameId}`;
  const existingEntries = history[studentKey] ?? [];
  if (
    existingEntries.some((entry) => entry.id === rewardId)
    || ![5, 10, 20].includes(rewardAmount)
    || before > CURRENCY_BALANCE_MAX - rewardAmount
  ) {
    return { value: current, awarded: false, balance: before, history };
  }
  const after = before + rewardAmount;
  const nextHistory: CurrencyHistory = {
    ...history,
    [studentKey]: [{
      id: rewardId,
      studentNumber,
      delta: rewardAmount,
      before,
      after,
      reason: 'number_baseball_mission',
      createdAt,
    }, ...existingEntries],
  };
  return {
    value: withStudentCurrencyReward(current, studentKey, after, nextHistory[studentKey]),
    awarded: true,
    balance: after,
    history: nextHistory,
  };
};

export const hasCircleDrawingReward = (
  currencyHistory: unknown,
  studentNumber: number,
  rewardId: string,
) => (
  normalizeCurrencyHistory(currencyHistory)[String(studentNumber)] ?? []
).some((entry) => entry.id === rewardId);

/** One reward per student per day; `rewardId` comes from `getCircleDrawingRewardId`. */
export const claimCircleDrawingRewardInSettings = (
  value: unknown,
  studentNumber: number,
  rewardId: string,
  rewardAmount: number,
  createdAt = new Date().toISOString(),
): {
  value: Record<string, unknown>;
  awarded: boolean;
  balance: number;
  history: CurrencyHistory;
} => {
  const current = value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {};
  const balances = normalizeCurrencyBalances(current.currencyBalances);
  const history = normalizeCurrencyHistory(current.currencyHistory);
  const studentKey = String(studentNumber);
  const before = balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE;
  const existingEntries = history[studentKey] ?? [];
  if (
    existingEntries.some((entry) => entry.id === rewardId)
    || ![5, 10, 15, 20].includes(rewardAmount)
    || before > CURRENCY_BALANCE_MAX - rewardAmount
  ) {
    return { value: current, awarded: false, balance: before, history };
  }
  const after = before + rewardAmount;
  const nextHistory: CurrencyHistory = {
    ...history,
    [studentKey]: [{
      id: rewardId,
      studentNumber,
      delta: rewardAmount,
      before,
      after,
      reason: 'circle_drawing_mission',
      createdAt,
    }, ...existingEntries],
  };
  return {
    value: withStudentCurrencyReward(current, studentKey, after, nextHistory[studentKey]),
    awarded: true,
    balance: after,
    history: nextHistory,
  };
};

export const applyAuctionAwardToCurrencyState = (
  balances: CurrencyBalances,
  history: CurrencyHistory,
  award: AuctionAward,
): { balances: CurrencyBalances; history: CurrencyHistory } => {
  const normalizedBalances = normalizeCurrencyBalances(balances);
  const studentKey = String(award.winner);
  const before = normalizedBalances[studentKey] ?? DEFAULT_CURRENCY_BALANCE;
  const after = clampCurrencyBalance(before - award.amount);
  const nextBalances = {
    ...normalizedBalances,
    [studentKey]: after,
  };
  const nextHistory = appendCurrencyHistoryEntry(history, {
    studentNumber: award.winner,
    before,
    after,
    reason: 'auction_award',
    createdAt: award.awardedAt,
  });

  return {
    balances: nextBalances,
    history: nextHistory,
  };
};

export class AuctionAwardError extends Error {
  readonly status = 409;
  constructor(readonly code: 'AUCTION_ALREADY_AWARDED' | 'AUCTION_BID_CHANGED' | 'INSUFFICIENT_CURRENCY_FOR_AUCTION_AWARD') {
    super(code);
  }
}

export const finalizeAuctionAwardInSettings = (
  value: unknown,
  award: AuctionAward,
): {
  value: Record<string, unknown>;
  awarded: boolean;
  balances: CurrencyBalances;
  history: CurrencyHistory;
  awards: AuctionAwards;
} => {
  const current = value && typeof value === 'object'
    ? { ...(value as Record<string, unknown>) }
    : {};
  const balances = normalizeCurrencyBalances(current.currencyBalances);
  const history = normalizeCurrencyHistory(current.currencyHistory);
  const awards = normalizeAuctionAwards(current.auctionAwards, AUCTION_ITEM_IDS);

  const existingAward = awards[award.itemId];
  if (existingAward) {
    if (existingAward.winner !== award.winner || existingAward.amount !== award.amount
      || existingAward.awardedAt !== award.awardedAt) throw new AuctionAwardError('AUCTION_ALREADY_AWARDED');
    return { value: current, awarded: false, balances, history, awards };
  }

  const bids = normalizeAuctionBids(current.auctionBids, AUCTION_ITEM_IDS);
  const currentBid = bids[award.itemId];
  if (currentBid?.bidder !== award.winner || currentBid.amount !== award.amount) {
    throw new AuctionAwardError('AUCTION_BID_CHANGED');
  }

  const studentKey = String(award.winner);
  const winnerState = getStudentEconomyState(normalizeStudentEconomyStates(current.studentEconomy), award.winner);
  if (balances[studentKey] - getPendingTeacherDeductionAmount(winnerState.pendingDeductions) < award.amount) {
    throw new AuctionAwardError('INSUFFICIENT_CURRENCY_FOR_AUCTION_AWARD');
  }

  const nextCurrency = applyAuctionAwardToCurrencyState(balances, history, award);
  const nextAwards = { ...awards, [award.itemId]: award };
  return {
    value: {
      ...current,
      currencyBalances: nextCurrency.balances,
      currencyHistory: nextCurrency.history,
      auctionAwards: nextAwards,
    },
    awarded: true,
    balances: nextCurrency.balances,
    history: nextCurrency.history,
    awards: nextAwards,
  };
};

export const collectCurrencyTax = (balances: CurrencyBalances, economy: StudentEconomyStates): CurrencyTaxResult => {
  const normalizedEconomy = normalizeStudentEconomyStates(economy);
  return CURRENCY_STUDENT_NUMBERS.reduce<CurrencyTaxResult>((next, studentNumber) => {
    const key = String(studentNumber);
    const state = normalizedEconomy[key];
    if (!state) {
      next.balances[key] = clampCurrencyBalance(Math.ceil((balances[key] ?? DEFAULT_CURRENCY_BALANCE) / 2));
      return next;
    }
    const result = applyStudentEconomyTax({ state, wallet: balances[key] ?? DEFAULT_CURRENCY_BALANCE });
    next.balances[key] = clampCurrencyBalance(result.wallet);
    next.economy[key] = result.state;
    return next;
  }, { balances: { ...balances }, economy: { ...normalizedEconomy } });
};

export const grantWeeklyCurrencyAllowance = (balances: CurrencyBalances): CurrencyBalances =>
  CURRENCY_STUDENT_NUMBERS.reduce<CurrencyBalances>((nextBalances, studentNumber) => {
    const key = String(studentNumber);
    nextBalances[key] = clampCurrencyBalance((balances[key] ?? DEFAULT_CURRENCY_BALANCE) + WEEKLY_CURRENCY_ALLOWANCE);
    return nextBalances;
  }, { ...balances });

const settleWeeklyDeposits = (
  balances: CurrencyBalances,
  economy: StudentEconomyStates,
): CurrencyTaxResult => {
  const normalizedEconomy = normalizeStudentEconomyStates(economy);
  return CURRENCY_STUDENT_NUMBERS.reduce<CurrencyTaxResult>((next, studentNumber) => {
    const key = String(studentNumber);
    const state = normalizedEconomy[key];
    const wallet = balances[key] ?? DEFAULT_CURRENCY_BALANCE;
    if (!state) {
      next.balances[key] = wallet;
      return next;
    }

    const payout = state.deposits.reduce((sum, deposit) => sum + deposit.principal + deposit.interest, 0);
    next.balances[key] = wallet + payout;
    next.economy[key] = {
      ...state,
      deposit: 0,
      deposits: [],
    };
    return next;
  }, { balances: { ...balances }, economy: { ...normalizedEconomy } });
};

const sellWeeklyInvestments = (
  balances: CurrencyBalances,
  economy: StudentEconomyStates,
  dateKey: string,
  stockMarket: unknown,
): CurrencyTaxResult => CURRENCY_STUDENT_NUMBERS.reduce<CurrencyTaxResult>((next, studentNumber) => {
  const key = String(studentNumber);
  const state = economy[key];
  if (!state) return next;
  const settledState = settleStudentInvestments(state, dateKey, stockMarket);
  const payout = Object.values(settledState.investments).reduce((sum, position) => sum + position.currentAmount, 0);
  next.balances[key] = (balances[key] ?? DEFAULT_CURRENCY_BALANCE) + payout;
  next.economy[key] = { ...settledState, investments: {} };
  return next;
}, { balances: { ...balances }, economy: { ...economy } });

export const createWeeklyCurrencyCycle = (
  value: unknown,
  interestCreatedAt: string,
  taxCreatedAt: string,
  allowanceCreatedAt: string,
): CurrencyTaxResult & { history: CurrencyHistory } => {
  const current = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const previousBalances = normalizeCurrencyBalances(current.currencyBalances);
  const interestResult = settleWeeklyDeposits(
    previousBalances,
    normalizeStudentEconomyStates(current.studentEconomy),
  );
  const stockResult = sellWeeklyInvestments(
    interestResult.balances,
    interestResult.economy,
    getKoreanDateKey(new Date(interestCreatedAt)),
    current.studentStockMarket,
  );
  const taxResult = collectCurrencyTax(
    stockResult.balances,
    stockResult.economy,
  );
  const balances = grantWeeklyCurrencyAllowance(taxResult.balances);
  const appendChanges = (
    history: CurrencyHistory,
    beforeBalances: CurrencyBalances,
    afterBalances: CurrencyBalances,
    reason: CurrencyHistoryReason,
    createdAt: string,
  ) => CURRENCY_STUDENT_NUMBERS.reduce<CurrencyHistory>((nextHistory, studentNumber) => {
    const studentKey = String(studentNumber);
    return appendCurrencyHistoryEntry(nextHistory, {
      studentNumber,
      before: beforeBalances[studentKey] ?? DEFAULT_CURRENCY_BALANCE,
      after: afterBalances[studentKey] ?? DEFAULT_CURRENCY_BALANCE,
      reason,
      createdAt,
    });
  }, history);
  const historyAfterInterest = appendChanges(
    normalizeCurrencyHistory(current.currencyHistory),
    previousBalances,
    interestResult.balances,
    'bank_transfer',
    interestCreatedAt,
  );
  const historyAfterStocks = appendChanges(
    historyAfterInterest,
    interestResult.balances,
    stockResult.balances,
    'stock_trade',
    interestCreatedAt,
  );
  const historyAfterTax = appendChanges(
    historyAfterStocks,
    stockResult.balances,
    taxResult.balances,
    'tax',
    taxCreatedAt,
  );
  const settled = settlePendingTeacherDeductionsInSettings({
    currencyBalances: balances,
    currencyHistory: appendChanges(historyAfterTax, taxResult.balances, balances, 'allowance', allowanceCreatedAt),
    studentEconomy: taxResult.economy,
  }, allowanceCreatedAt);
  return {
    balances: normalizeCurrencyBalances(settled.currencyBalances),
    economy: normalizeStudentEconomyStates(settled.studentEconomy),
    history: normalizeCurrencyHistory(settled.currencyHistory),
  };
};

export const normalizeAuctionItems = (value: unknown): AuctionItem[] => {
  const parsedItems = Array.isArray(value) ? value : [];
  if (parsedItems.length === 0) return DEFAULT_AUCTION_ITEMS.map((item) => ({ ...item }));

  const usedIds = new Set<string>();
  const daySlotCounts = Array.from({ length: AUCTION_WEEKDAY_LABELS.length }, () => 0);
  const normalizedItems: AuctionItem[] = [];

  parsedItems.slice(0, AUCTION_MAX_ITEM_COUNT).forEach((rawItem, index) => {
    const item = rawItem && typeof rawItem === 'object' ? (rawItem as Record<string, unknown>) : {};
    const rawDayIndex = typeof item.dayIndex === 'number'
      ? item.dayIndex
      : index < AUCTION_WEEKDAY_LABELS.length
        ? index
        : AUCTION_WEEKDAY_LABELS.length - 1;
    const dayIndex = Math.max(0, Math.min(AUCTION_WEEKDAY_LABELS.length - 1, Math.floor(rawDayIndex)));
    const slotIndex = daySlotCounts[dayIndex];
    if (slotIndex >= AUCTION_MAX_ITEMS_PER_DAY) return;

    daySlotCounts[dayIndex] += 1;
    const defaultItem = createAuctionItemTemplate(dayIndex, slotIndex);
    const rawId = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : '';
    const fallbackItem = AUCTION_ITEM_TEMPLATES.find((template) => (
      template.dayIndex === dayIndex && !usedIds.has(template.id)
    ));
    const id = AUCTION_ITEM_IDS.includes(rawId) && !usedIds.has(rawId)
      ? rawId
      : !usedIds.has(defaultItem.id)
        ? defaultItem.id
        : fallbackItem?.id ?? defaultItem.id;
    usedIds.add(id);

    const name = typeof item.name === 'string' && item.name.trim()
      ? item.name.trim().slice(0, 24)
      : defaultItem.name;

    normalizedItems.push({
      id,
      name,
      startPrice: defaultItem.startPrice,
      dayIndex,
      ...(item.isConfigured === true ? { isConfigured: true as const } : {}),
    });
  });

  return normalizedItems.length > 0 ? normalizedItems : DEFAULT_AUCTION_ITEMS.map((item) => ({ ...item }));
};

const getObjectField = (value: unknown, field: string): unknown => {
  if (!value || typeof value !== 'object' || !(field in value)) return undefined;
  return Reflect.get(value, field);
};

const createUniqueMissionId = (index: number, usedIds: ReadonlySet<string>) => {
  const baseId = `mission-${index + 1}`;
  if (!usedIds.has(baseId)) return baseId;

  let suffix = 2;
  let candidateId = `${baseId}-${suffix}`;
  while (usedIds.has(candidateId)) {
    suffix += 1;
    candidateId = `${baseId}-${suffix}`;
  }
  return candidateId;
};

const getFirstAvailableMissionIllustrationIndex = (
  usedIndexes: ReadonlySet<number>,
  preferredIndex: number,
) => {
  for (let offset = 0; offset < AUCTION_MISSION_ILLUSTRATION_COUNT; offset += 1) {
    const candidateIndex = (preferredIndex + offset) % AUCTION_MISSION_ILLUSTRATION_COUNT;
    if (!usedIndexes.has(candidateIndex)) return candidateIndex;
  }
  return 0;
};

export const pickAvailableAuctionMissionIllustrationIndex = (
  missions: readonly AuctionMission[],
  randomValue: number,
): number | null => {
  const usedIndexes = new Set(missions.map((mission) => mission.illustrationIndex));
  const availableIndexes = Array.from(
    { length: AUCTION_MISSION_ILLUSTRATION_COUNT },
    (_, index) => index,
  ).filter((index) => !usedIndexes.has(index));
  if (availableIndexes.length === 0) return null;

  const normalizedRandomValue = Number.isFinite(randomValue)
    ? Math.min(Math.max(randomValue, 0), 0.999_999)
    : 0;
  return availableIndexes[Math.floor(normalizedRandomValue * availableIndexes.length)] ?? null;
};

export const normalizeAuctionMissions = (value: unknown): AuctionMission[] => {
  if (!Array.isArray(value)) return [];

  const usedIds = new Set<string>();
  const usedIllustrationIndexes = new Set<number>();
  const normalizedMissions: AuctionMission[] = [];

  value.forEach((rawMission, index) => {
    if (normalizedMissions.length >= AUCTION_MISSION_MAX_COUNT) return;
    const rawContent = getObjectField(rawMission, 'content');
    const content = typeof rawContent === 'string'
      ? rawContent.trim()
      : '';
    if (!content) return;

    const rawId = getObjectField(rawMission, 'id');
    const trimmedId = typeof rawId === 'string' ? rawId.trim() : '';
    const id = trimmedId && !usedIds.has(trimmedId)
      ? trimmedId
      : createUniqueMissionId(index, usedIds);
    usedIds.add(id);

    const rawIllustrationIndex = getObjectField(rawMission, 'illustrationIndex');
    const illustrationIndex = typeof rawIllustrationIndex === 'number'
      && Number.isInteger(rawIllustrationIndex)
      && rawIllustrationIndex >= 0
      && rawIllustrationIndex < AUCTION_MISSION_ILLUSTRATION_COUNT
      && !usedIllustrationIndexes.has(rawIllustrationIndex)
      ? rawIllustrationIndex
      : getFirstAvailableMissionIllustrationIndex(usedIllustrationIndexes, index);
    usedIllustrationIndexes.add(illustrationIndex);

    normalizedMissions.push({
      id,
      content,
      rewardAmount: normalizeAuctionMissionRewardAmount(getObjectField(rawMission, 'rewardAmount')),
      illustrationIndex,
    });
  });

  return normalizedMissions;
};

export const getMinimumAuctionBid = (item: AuctionItem, currentAmount: number, step = AUCTION_BID_STEP) => (
  currentAmount > 0 ? Math.max(item.startPrice, currentAmount + step) : item.startPrice
);

export const hasAuctionBidAmount = (
  history: AuctionBidHistory,
  itemId: string,
  amount: number,
) => (history[itemId] ?? []).some((entry) => entry.amount === amount);

export const getReservedAuctionBidAmount = (
  bids: AuctionBids,
  studentNumber: number,
  excludedItemId?: string,
  awards?: AuctionAwards,
  activeItemIds?: string[],
) =>
  Object.entries(bids).reduce((total, [itemId, bid]) => {
    if (activeItemIds && !activeItemIds.includes(itemId)) return total;
    if (itemId === excludedItemId || bid.bidder !== studentNumber) return total;
    if (awards?.[itemId]) return total;
    return total + bid.amount;
  }, 0);

// Auction days follow the classroom's Korean weekday, not the server's UTC clock.
const getKoreanWeekday = (date: Date) => new Date(date.getTime() + 9 * 60 * 60 * 1000).getUTCDay();

export const getAuctionVisibleItemCount = (date = new Date(), itemCount = AUCTION_MAX_ITEM_COUNT) => {
  const day = getKoreanWeekday(date);
  if (day === 0 || day === 6) return 0;
  if (day === 5) return Math.min(itemCount, AUCTION_MAX_ITEM_COUNT);
  return Math.min(day, itemCount, AUCTION_MAX_ITEM_COUNT);
};

export const getAuctionVisibleDayCount = (date = new Date()) => {
  const day = getKoreanWeekday(date);
  if (day === 0 || day === 6) return 0;
  return Math.min(day, AUCTION_WEEKDAY_LABELS.length);
};

export const normalizeAuctionBids = (value: unknown, itemIds: string[]): AuctionBids => {
  const parsed = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return itemIds.reduce<AuctionBids>((bids, itemId) => {
    const rawBid = parsed[itemId];
    const bid = rawBid && typeof rawBid === 'object' ? (rawBid as Record<string, unknown>) : {};
    const bidder = typeof bid.bidder === 'number' && CURRENCY_STUDENT_NUMBERS.includes(bid.bidder)
      ? bid.bidder
      : null;
    bids[itemId] = {
      amount: clampAuctionBidAmount(bid.amount ?? 0),
      bidder,
    };
    return bids;
  }, {});
};

export const normalizeAuctionBidHistory = (value: unknown, itemIds: string[]): AuctionBidHistory => {
  const parsed = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return itemIds.reduce<AuctionBidHistory>((history, itemId) => {
    const rawEntries = Array.isArray(parsed[itemId]) ? parsed[itemId] : [];
    history[itemId] = rawEntries
      .map((rawEntry): AuctionBidHistoryEntry | null => {
        const entry = rawEntry && typeof rawEntry === 'object' ? (rawEntry as Record<string, unknown>) : {};
        const bidder = typeof entry.bidder === 'number' && CURRENCY_STUDENT_NUMBERS.includes(entry.bidder)
          ? entry.bidder
          : null;
        const amount = clampAuctionBidAmount(entry.amount ?? 0);
        const createdAt = typeof entry.createdAt === 'string' && entry.createdAt.trim()
          ? entry.createdAt
          : '';

        if (!bidder || amount <= 0) return null;

        return {
          itemId,
          bidder,
          amount,
          createdAt,
        };
      })
      .filter((entry): entry is AuctionBidHistoryEntry => entry !== null)
      .sort((a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0));
    return history;
  }, {});
};

export const normalizeAuctionAwards = (value: unknown, itemIds: string[]): AuctionAwards => {
  const parsed = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return itemIds.reduce<AuctionAwards>((awards, itemId) => {
    const rawAward = parsed[itemId];
    const award = rawAward && typeof rawAward === 'object' ? (rawAward as Record<string, unknown>) : {};
    const winner = typeof award.winner === 'number' && CURRENCY_STUDENT_NUMBERS.includes(award.winner)
      ? award.winner
      : null;
    const amount = clampAuctionBidAmount(award.amount ?? 0);
    const awardedAt = typeof award.awardedAt === 'string' && award.awardedAt.trim()
      ? award.awardedAt
      : '';

    awards[itemId] = winner && amount > 0
      ? {
          itemId,
          winner,
          amount,
          awardedAt,
        }
      : null;
    return awards;
  }, {});
};
