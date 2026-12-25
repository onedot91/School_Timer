import {
  CURRENCY_STUDENT_NUMBERS, DEFAULT_CURRENCY_BALANCE, appendCurrencyHistoryEntry, applyTeacherPenaltiesInSettings,
  clampCurrencyBalance, createTeacherCurrencyDeductionLetter, normalizeCurrencyBalances,
  normalizeCurrencyHistory,
} from './currency.js';
import { getStudentEconomyState, getStudentInvestmentBalance, normalizeStudentEconomyStates } from './studentEconomy.js';
import { normalizeStudentLifeState } from './studentLife.js';
import { getStudentEmotionExcusedDay } from './studentEmotionCalendar.js';
import { STUDENT_PET_STORAGE_KEY } from './studentPet.js';

export const CLASSROOM_ROLE_MISSION_REWARD = 20;
export const CLASSROOM_ROLE_MISSION_STORAGE_KEY = 'classroomRoleMission-v1';
export const DEFAULT_CLASSROOM_ROLE_ANCHOR_DATE_KEY = '2026-08-26';
export const CLASSROOM_ROLE_NAMES = [
  '칠판 전문가',
  '재활용 전문가',
  '크롬북 전문가',
  '밀대 전문가',
  '물수건 전문가',
  '우유 전문가',
] as const;

export const CLASSROOM_ROLE_ASSIGNMENT_NAMES = [
  ...CLASSROOM_ROLE_NAMES,
  '우유 전문가',
] as const;

export type ClassroomRoleName = (typeof CLASSROOM_ROLE_NAMES)[number];
export type ClassroomRoleMissionResult = 'rewarded' | 'penalized';

export interface ClassroomRoleAssignment {
  readonly roleName: ClassroomRoleName;
  readonly studentNumber: number;
}

export interface ClassroomRoleMissionSettings {
  readonly enabled: boolean;
  readonly anchorDateKey: string;
  readonly anchorStartStudentNumber: number;
  // 시작 번호를 바꾸기 전 기준. anchorDateKey보다 앞선 날짜의 담당을 계산할 때만 쓴다.
  readonly previousAnchorDateKey?: string;
  readonly previousAnchorStartStudentNumber?: number;
  readonly results: Readonly<Record<string, Readonly<Record<string, ClassroomRoleMissionResult>>>>;
}

const isRecord = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);

const formatLocalDateKey = (date: Date) => {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getTodayClassroomRoleDateKey = () => formatLocalDateKey(new Date());

const parseDateKeyAtUtcNoon = (dateKey: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day, 12);
  const parsed = new Date(timestamp);
  if (
    parsed.getUTCFullYear() !== year
    || parsed.getUTCMonth() !== month - 1
    || parsed.getUTCDate() !== day
  ) return null;
  return timestamp;
};

const normalizeStudentNumber = (value: unknown) => {
  const numericValue = typeof value === 'number' ? value : Number(value);
  const roundedValue = Number.isFinite(numericValue) ? Math.floor(numericValue) : 1;
  return CURRENCY_STUDENT_NUMBERS.includes(roundedValue) ? roundedValue : 1;
};

const normalizeResults = (value: unknown): ClassroomRoleMissionSettings['results'] => {
  if (!isRecord(value)) return {};
  const results: Record<string, Record<string, ClassroomRoleMissionResult>> = {};
  Object.entries(value)
    .sort(([leftDateKey], [rightDateKey]) => rightDateKey.localeCompare(leftDateKey))
    .slice(0, 31)
    .forEach(([dateKey, rawDailyResults]) => {
      if (parseDateKeyAtUtcNoon(dateKey) === null || !isRecord(rawDailyResults)) return;
      const dailyResults: Record<string, ClassroomRoleMissionResult> = {};
      Object.entries(rawDailyResults).forEach(([studentKey, result]) => {
        if (
          CURRENCY_STUDENT_NUMBERS.includes(Number(studentKey))
          && (result === 'rewarded' || result === 'penalized')
        ) dailyResults[studentKey] = result;
      });
      if (Object.keys(dailyResults).length > 0) results[dateKey] = dailyResults;
    });
  return results;
};

export const normalizeClassroomRoleMissionSettings = (
  value: unknown,
  fallbackDateKey = DEFAULT_CLASSROOM_ROLE_ANCHOR_DATE_KEY,
): ClassroomRoleMissionSettings => {
  const parsed = isRecord(value) ? value : {};
  const anchorDateKey = typeof parsed.anchorDateKey === 'string'
    && parseDateKeyAtUtcNoon(parsed.anchorDateKey) !== null
    ? parsed.anchorDateKey
    : fallbackDateKey;
  return {
    enabled: parsed.enabled !== false,
    anchorDateKey,
    anchorStartStudentNumber: normalizeStudentNumber(parsed.anchorStartStudentNumber),
    ...(typeof parsed.previousAnchorDateKey === 'string'
      && parseDateKeyAtUtcNoon(parsed.previousAnchorDateKey) !== null
      && parsed.previousAnchorDateKey < anchorDateKey ? {
        previousAnchorDateKey: parsed.previousAnchorDateKey,
        previousAnchorStartStudentNumber: normalizeStudentNumber(parsed.previousAnchorStartStudentNumber),
      } : {}),
    results: normalizeResults(parsed.results),
  };
};

export const getPreviousClassroomRoleSchoolDateKey = (dateKey: string) => {
  let timestamp = parseDateKeyAtUtcNoon(dateKey);
  if (timestamp === null) return dateKey;
  let previousDateKey: string;
  // 공휴일·학교 쉬는 날은 날짜만 건너뛴다. 담당 번호 순환은 평일 기준 그대로다.
  do {
    timestamp -= 86_400_000;
    previousDateKey = new Date(timestamp).toISOString().slice(0, 10);
  } while ([0, 6].includes(new Date(timestamp).getUTCDay()) || getStudentEmotionExcusedDay(previousDateKey) !== null);
  return previousDateKey;
};

export const isClassroomRoleSchoolDay = (dateKey: string) => {
  const timestamp = parseDateKeyAtUtcNoon(dateKey);
  if (timestamp === null) return false;
  const day = new Date(timestamp).getUTCDay();
  return day !== 0 && day !== 6;
};

const getSchoolDayIndex = (timestamp: number) => {
  const day = Math.floor(timestamp / 86_400_000);
  // 1970-01-05 is Monday; Saturday and Sunday keep Friday's index.
  const mondayOffset = day - 4;
  const week = Math.floor(mondayOffset / 7);
  return week * 5 + Math.min(mondayOffset - week * 7, 4);
};

const getDateOffset = (anchorDateKey: string, dateKey: string) => {
  const anchorTimestamp = parseDateKeyAtUtcNoon(anchorDateKey);
  const dateTimestamp = parseDateKeyAtUtcNoon(dateKey);
  if (anchorTimestamp === null || dateTimestamp === null) return 0;
  return getSchoolDayIndex(dateTimestamp) - getSchoolDayIndex(anchorTimestamp);
};

const wrapStudentNumber = (value: number) => (
  ((value - 1) % CURRENCY_STUDENT_NUMBERS.length + CURRENCY_STUDENT_NUMBERS.length)
  % CURRENCY_STUDENT_NUMBERS.length + 1
);

export const getClassroomRoleAssignments = (
  settingsValue: unknown,
  dateKey = getTodayClassroomRoleDateKey(),
): readonly ClassroomRoleAssignment[] => {
  const settings = normalizeClassroomRoleMissionSettings(settingsValue);
  if (!settings.enabled) return [];
  const { previousAnchorDateKey, previousAnchorStartStudentNumber } = settings;
  const [anchorDateKey, startStudentNumber] = dateKey < settings.anchorDateKey
    && previousAnchorDateKey !== undefined && previousAnchorStartStudentNumber !== undefined
    ? [previousAnchorDateKey, previousAnchorStartStudentNumber]
    : [settings.anchorDateKey, settings.anchorStartStudentNumber];
  const firstStudentNumber = wrapStudentNumber(startStudentNumber + getDateOffset(anchorDateKey, dateKey));
  return CLASSROOM_ROLE_ASSIGNMENT_NAMES.map((roleName, index) => ({
    roleName,
    studentNumber: wrapStudentNumber(firstStudentNumber + index),
  }));
};

export const getStudentClassroomRole = (
  settingsValue: unknown,
  studentNumber: number,
  dateKey = getTodayClassroomRoleDateKey(),
) => !isClassroomRoleSchoolDay(dateKey) ? null : getClassroomRoleAssignments(settingsValue, dateKey)
  .find((assignment) => assignment.studentNumber === studentNumber) ?? null;

export const setClassroomRoleMissionStartForDate = (
  settingsValue: unknown,
  studentNumber: number,
  dateKey = getTodayClassroomRoleDateKey(),
): ClassroomRoleMissionSettings => {
  const settings = normalizeClassroomRoleMissionSettings(settingsValue);
  return {
    ...settings,
    ...(settings.anchorDateKey < dateKey ? {
      previousAnchorDateKey: settings.anchorDateKey,
      previousAnchorStartStudentNumber: settings.anchorStartStudentNumber,
    } : {}),
    anchorDateKey: dateKey,
    anchorStartStudentNumber: normalizeStudentNumber(studentNumber),
    results: Object.fromEntries(
      Object.entries(settings.results).filter(([resultDateKey]) => resultDateKey !== dateKey),
    ),
  };
};

export const setClassroomRoleMissionResult = (
  settingsValue: unknown,
  studentNumber: number,
  result: ClassroomRoleMissionResult | undefined,
  dateKey = getTodayClassroomRoleDateKey(),
): ClassroomRoleMissionSettings => {
  const settings = normalizeClassroomRoleMissionSettings(settingsValue);
  const studentKey = String(normalizeStudentNumber(studentNumber));
  const dailyResults = settings.results[dateKey] ?? {};
  if (dailyResults[studentKey] === result) return settings;
  if (result === undefined) {
    const nextDailyResults = Object.fromEntries(
      Object.entries(dailyResults).filter(([resultStudentKey]) => resultStudentKey !== studentKey),
    );
    const nextResults = Object.fromEntries(
      Object.entries(settings.results).filter(([resultDateKey]) => resultDateKey !== dateKey),
    );
    if (Object.keys(nextDailyResults).length > 0) nextResults[dateKey] = nextDailyResults;
    return { ...settings, results: nextResults };
  }
  return {
    ...settings,
    results: {
      ...settings.results,
      [dateKey]: { ...dailyResults, [studentKey]: result },
    },
  };
};

export const getClassroomRoleMissionBalanceDelta = (
  previousResult: ClassroomRoleMissionResult | undefined,
  nextResult: ClassroomRoleMissionResult | undefined,
) => {
  if (previousResult === nextResult) return 0;
  if (nextResult === undefined) {
    return previousResult === 'rewarded'
      ? -CLASSROOM_ROLE_MISSION_REWARD
      : CLASSROOM_ROLE_MISSION_REWARD;
  }
  if (nextResult === 'rewarded') {
    return previousResult === 'penalized'
      ? CLASSROOM_ROLE_MISSION_REWARD * 2
      : CLASSROOM_ROLE_MISSION_REWARD;
  }
  return previousResult === 'rewarded'
    ? CLASSROOM_ROLE_MISSION_REWARD * -2
    : -CLASSROOM_ROLE_MISSION_REWARD;
};

const CLASSROOM_ROLE_DEDUCTION_LETTER_ID_PREFIX = 'teacher-deduction-letter-classroom-role-';

export const getClassroomRoleDeductionLetterId = (dateKey: string, studentNumber: number) => (
  `${CLASSROOM_ROLE_DEDUCTION_LETTER_ID_PREFIX}${dateKey}-${studentNumber}`
);

const withdrawClassroomRoleDeductionLetter = (studentLife: unknown, dateKey: string, studentNumber: number) => {
  const life = normalizeStudentLifeState(studentLife);
  const letterId = getClassroomRoleDeductionLetterId(dateKey, studentNumber);
  return { ...life, letters: life.letters.filter((letter) => letter.id !== letterId) };
};

// The deduction letter a role-result change took back, so letter-preserving writers do not restore it.
export const getWithdrawnClassroomRoleLetterIds = (
  beforeSettings: unknown,
  afterSettings: unknown,
  studentNumber: number,
  dateKey: string,
): readonly string[] => {
  const studentKey = String(studentNumber);
  const before = normalizeClassroomRoleMissionSettings(beforeSettings).results[dateKey]?.[studentKey];
  const after = normalizeClassroomRoleMissionSettings(afterSettings).results[dateKey]?.[studentKey];
  return before === 'penalized' && after !== 'penalized'
    ? [getClassroomRoleDeductionLetterId(dateKey, studentNumber)]
    : [];
};

const ROLE_PENALTY_REASON = '1인1역 제대로 하지 않음';

// 마지막으로 매긴 역할 벌금 중 아직 환급하지 않은 것: 즉시 차감된 전체 금액(지갑+예금+투자)을 돌려받는다.
const findRolePenaltyRefund = (
  history: ReturnType<typeof normalizeCurrencyHistory>, studentKey: string, dateKey: string,
) => {
  const pattern = new RegExp(`^currency-economy-role-${dateKey}-.+-${studentKey}-now-${studentKey}$`);
  const entries = history[studentKey] ?? [];
  const refunded = new Set(entries.map((entry) => entry.id));
  const open = entries.filter((entry) => entry.reason === 'teacher_deduction' && pattern.test(entry.id) && !refunded.has(`${entry.id}-refund`));
  const latest = open.reduce<(typeof open)[number] | null>((best, entry) => (
    best === null || (Date.parse(entry.createdAt) || 0) >= (Date.parse(best.createdAt) || 0) ? entry : best
  ), null);
  return latest ? { entryId: latest.id, amount: -latest.delta + (latest.ownAccountAmount ?? 0) } : null;
};

const removeRolePenaltyPending = (value: Record<string, unknown>, studentNumber: number, dateKey: string) => {
  const studentKey = String(studentNumber);
  const pattern = new RegExp(`^role-${dateKey}-.+-${studentKey}-later$`);
  const rawEconomies = isRecord(value.studentEconomy) ? value.studentEconomy : {};
  const state = getStudentEconomyState(normalizeStudentEconomyStates(rawEconomies), studentNumber);
  const pending = state.pendingDeductions.filter((item) => !pattern.test(item.id));
  if (pending.length === state.pendingDeductions.length) return value;
  return { ...value, studentEconomy: { ...rawEconomies, [studentKey]: {
    ...(isRecord(rawEconomies[studentKey]) ? rawEconomies[studentKey] : {}), ...state, pendingDeductions: pending,
  } } };
};

export const applyClassroomRoleMissionResultInSettings = (
  value: unknown,
  { studentNumber, nextResult, dateKey, requestId, createdAt }: {
    studentNumber: number;
    nextResult: ClassroomRoleMissionResult | undefined;
    dateKey: string;
    requestId: string;
    createdAt: string;
  },
): Record<string, unknown> => {
  const current = isRecord(value) ? value : {};
  const settings = normalizeClassroomRoleMissionSettings(current.classroomRoleMission);
  if (!isClassroomRoleSchoolDay(dateKey) || !getStudentClassroomRole(settings, studentNumber, dateKey)) return current;
  const studentKey = String(studentNumber);
  const previousResult = settings.results[dateKey]?.[studentKey];
  const history = normalizeCurrencyHistory(current.currencyHistory);
  const historyId = `classroom-role-${requestId}`;
  if (previousResult === nextResult || history[studentKey]?.some((entry) => entry.id === historyId)) return current;
  const balances = normalizeCurrencyBalances(current.currencyBalances);
  const before = balances[studentKey] ?? DEFAULT_CURRENCY_BALANCE;
  const refund = previousResult === 'penalized' ? findRolePenaltyRefund(history, studentKey, dateKey) : null;
  const afterRefund = clampCurrencyBalance(before + (refund?.amount ?? 0));
  const rewardDelta = (nextResult === 'rewarded' ? CLASSROOM_ROLE_MISSION_REWARD : 0)
    - (previousResult === 'rewarded' ? CLASSROOM_ROLE_MISSION_REWARD : 0);
  const after = clampCurrencyBalance(afterRefund + rewardDelta);
  let nextHistory = history;
  if (refund) {
    nextHistory = appendCurrencyHistoryEntry(nextHistory, {
      id: `${refund.entryId}-refund`, studentNumber, before, after: afterRefund, reason: 'classroom_role', createdAt,
    });
  }
  nextHistory = appendCurrencyHistoryEntry(nextHistory, {
    id: historyId, studentNumber, before: afterRefund, after, reason: 'classroom_role', createdAt,
  });
  let next: Record<string, unknown> = {
    ...current,
    currencyBalances: { ...(isRecord(current.currencyBalances) ? current.currencyBalances : {}), [studentKey]: after },
    currencyHistory: { ...(isRecord(current.currencyHistory) ? current.currencyHistory : {}), [studentKey]: nextHistory[studentKey] },
    classroomRoleMission: setClassroomRoleMissionResult(settings, studentNumber, nextResult, dateKey),
    ...(previousResult === 'penalized' && nextResult !== 'penalized' ? {
      studentLife: withdrawClassroomRoleDeductionLetter(current.studentLife, dateKey, studentNumber),
    } : {}),
  };
  if (previousResult === 'penalized') next = removeRolePenaltyPending(next, studentNumber, dateKey);
  if (nextResult === 'penalized') {
    const stateBefore = getStudentEconomyState(normalizeStudentEconomyStates(next.studentEconomy), studentNumber);
    const penalized = applyTeacherPenaltiesInSettings(next, {
      studentNumbers: [studentNumber], tier: 1, teacherReason: ROLE_PENALTY_REASON,
      requestId: `role-${dateKey}-${requestId}`, createdAt, silent: true,
    });
    const stateAfter = getStudentEconomyState(normalizeStudentEconomyStates(penalized.studentEconomy), studentNumber);
    const walletDeduction = after - (normalizeCurrencyBalances(penalized.currencyBalances)[studentKey] ?? after);
    const depositDeduction = stateBefore.deposit - stateAfter.deposit;
    const investmentDeduction = getStudentInvestmentBalance(stateBefore) - getStudentInvestmentBalance(stateAfter);
    const amount = walletDeduction + depositDeduction + investmentDeduction;
    // 엔진은 모든 학생을 정규화하므로, 다른 학생의 원본 기록은 그대로 두고 이 학생 항목만 가져온다.
    const ownEntry = (key: 'currencyBalances' | 'currencyHistory' | 'studentEconomy') => ({
      ...(isRecord(next[key]) ? next[key] : {}),
      [studentKey]: isRecord(penalized[key]) ? penalized[key][studentKey] : undefined,
    });
    const scoped: Record<string, unknown> = {
      ...penalized, currencyBalances: ownEntry('currencyBalances'),
      currencyHistory: ownEntry('currencyHistory'), studentEconomy: ownEntry('studentEconomy'),
    };
    next = amount > 0 ? {
      ...scoped,
      studentLife: createTeacherCurrencyDeductionLetter(scoped.studentLife, {
        studentNumber, amount, teacherReason: ROLE_PENALTY_REASON, depositDeduction, investmentDeduction,
        requestId: `classroom-role-${dateKey}-${studentNumber}`, createdAt,
      }),
    } : scoped;
  }
  return next;
};

export const loadStoredClassroomRoleMissionSettings = () => {
  try {
    const snapshot: unknown = JSON.parse(localStorage.getItem(STUDENT_PET_STORAGE_KEY) ?? 'null');
    if (isRecord(snapshot) && 'classroomRoleMission' in snapshot) {
      return normalizeClassroomRoleMissionSettings(snapshot.classroomRoleMission);
    }
    const saved = localStorage.getItem(CLASSROOM_ROLE_MISSION_STORAGE_KEY);
    return normalizeClassroomRoleMissionSettings(saved ? JSON.parse(saved) : null);
  } catch (error) {
    if (error instanceof Error) return normalizeClassroomRoleMissionSettings(null);
    throw error;
  }
};

export const storeClassroomRoleMissionSettings = (value: unknown) => {
  try {
    const snapshot: unknown = JSON.parse(localStorage.getItem(STUDENT_PET_STORAGE_KEY) ?? 'null');
    if (isRecord(snapshot) && 'classroomRoleMission' in snapshot) {
      localStorage.setItem(STUDENT_PET_STORAGE_KEY, JSON.stringify({
        ...snapshot, classroomRoleMission: normalizeClassroomRoleMissionSettings(value),
      }));
      return true;
    }
    localStorage.setItem(
      CLASSROOM_ROLE_MISSION_STORAGE_KEY,
      JSON.stringify(normalizeClassroomRoleMissionSettings(value)),
    );
    return true;
  } catch (error) {
    if (error instanceof Error) return false;
    throw error;
  }
};
