import assert from 'node:assert/strict';
import test from 'node:test';
import { AUCTION_ITEM_IDS, applyTeacherPenaltiesInSettings, normalizeAuctionBids, normalizeCurrencyBalances, normalizeCurrencyHistory } from './currency.js';
import { getStudentEconomyState, normalizeStudentEconomyStates } from './studentEconomy.js';

const createdAt = '2026-12-09T00:00:00.000Z';
const position = (currentAmount: number) => ({ investedAmount: currentAmount, currentAmount, lastSettledDateKey: '2026-12-09', lastChangeAmount: 0, lastStage: 'rise' });
const deposit = (principal: number) => ({ id: 'dep-1', principal, interest: 0, openedDateKey: '2026-12-08', maturityDateKey: '2026-12-12' });

const world = (students: Record<number, { wallet: number; deposit?: number; invest?: number }>, extra: Record<string, unknown> = {}) => ({
  currencyBalances: Object.fromEntries(Object.entries(students).map(([n, s]) => [n, s.wallet])),
  currencyHistory: {},
  studentEconomy: Object.fromEntries(Object.entries(students).map(([n, s]) => [n, {
    ...(s.deposit ? { deposit: s.deposit, deposits: [deposit(s.deposit)] } : {}),
    ...(s.invest ? { investments: { sunny: position(s.invest) } } : {}),
  }])),
  studentLife: { letters: [] },
  ...extra,
});
const penalize = (value: Record<string, unknown>, tier: 1 | 2 | 3, studentNumbers: number[], requestId = 'req-1') => (
  applyTeacherPenaltiesInSettings(value, { studentNumbers, tier, teacherReason: '검수용 사유', requestId, createdAt })
);
const stateOf = (value: Record<string, unknown>, n: number) => getStudentEconomyState(normalizeStudentEconomyStates(value.studentEconomy), n);
const walletOf = (value: Record<string, unknown>, n: number) => normalizeCurrencyBalances(value.currencyBalances)[String(n)];

test('총재산 100: 3단계여도 50만 차감', () => {
  const next = penalize(world({ 3: { wallet: 100 } }), 3, [3]);
  assert.equal(walletOf(next, 3), 50);
  assert.equal(stateOf(next, 3).pendingDeductions.length, 0);
  assert.equal(normalizeCurrencyHistory(next.currencyHistory)['3'].at(-1)?.reason, 'teacher_deduction');
});

test('지갑이 모자라면 즉시 가능한 만큼 차감하고 나머지는 주급 대기', () => {
  const next = penalize(world({ 3: { wallet: 30 } }), 3, [3]);
  assert.equal(walletOf(next, 3), 0);
  const [pending] = stateOf(next, 3).pendingDeductions;
  assert.equal(pending.amount, 20);
  assert.equal(pending.settleAt, 'weekly');
  assert.equal(pending.penaltyTier, 3);
});

test('자산이 전혀 없으면 50 전부 대기', () => {
  const next = penalize(world({ 3: { wallet: 0 } }), 1, [3]);
  assert.equal(stateOf(next, 3).pendingDeductions[0].amount, 50);
});

test('1단계는 총재산 1/4을 지갑 → 예금 → 투자 순서로 차감', () => {
  const next = penalize(world({ 3: { wallet: 20, deposit: 200, invest: 180 } }), 1, [3]);
  assert.equal(walletOf(next, 3), 0);
  assert.equal(stateOf(next, 3).deposit, 120);
  assert.equal(stateOf(next, 3).pendingDeductions.length, 0);
});

test('모둠 차감은 학생마다 각자 총재산으로 계산', () => {
  const next = penalize(world({ 3: { wallet: 400 }, 4: { wallet: 120 } }), 2, [3, 4]);
  assert.equal(walletOf(next, 3), 200);
  assert.equal(walletOf(next, 4), 60);
});

test('같은 requestId로 다시 호출해도 두 번 차감되지 않는다', () => {
  const once = penalize(world({ 3: { wallet: 400 }, 4: { wallet: 10 } }), 1, [3, 4]);
  const twice = penalize(once, 1, [3, 4]);
  assert.equal(walletOf(twice, 3), 300);
  assert.equal(stateOf(twice, 4).pendingDeductions.length, 1);
  assert.equal(stateOf(twice, 4).pendingDeductions[0].amount, 40);
});

test('벌금 뒤 감당 못 하는 경매 입찰은 취소된다', () => {
  const [itemA] = AUCTION_ITEM_IDS;
  const value = world({ 3: { wallet: 120 } }, {
    auctionBids: { [itemA]: { amount: 100, bidder: 3 } },
    auctionBidHistory: { [itemA]: [{ itemId: itemA, bidder: 3, amount: 100, createdAt }] },
    auctionAwards: {},
  });
  const next = penalize(value, 1, [3]);
  assert.equal(walletOf(next, 3), 90);
  assert.deepEqual(normalizeAuctionBids(next.auctionBids, AUCTION_ITEM_IDS)[itemA], { amount: 0, bidder: null });
});

// --- 주급 정산 ---
import { createWeeklyCurrencyCycle } from './currency.js';
import { storeStudentPetSnapshot, STUDENT_PET_STORAGE_KEY } from './studentPet.js';

const cycleAt = '2026-12-14T01:00:00.000Z';
const pendingItem = (amount: number, extra: Record<string, unknown> = {}) => ({
  id: 'pend-1', settlementRequestId: 'pending-abc', amount, teacherReason: '검수용 사유', createdAt, ...extra,
});
const cycle = (pending: unknown[]) => createWeeklyCurrencyCycle({
  currencyBalances: { 1: 0 }, currencyHistory: {}, studentLife: { letters: [] },
  studentEconomy: { 1: { pendingDeductions: pending } },
}, cycleAt, cycleAt, cycleAt);

test('주급 지급 뒤 대기 벌금을 지갑에서 차감한다', () => {
  const baseline = cycle([]).balances['1'];
  assert.ok(baseline > 50);
  const result = cycle([pendingItem(50, { settleAt: 'weekly', penaltyTier: 1 })]);
  assert.equal(result.balances['1'], baseline - 50);
  assert.equal(getStudentEconomyState(normalizeStudentEconomyStates(result.economy), 1).pendingDeductions.length, 0);
});

test('주급이 대기액보다 적으면 가능한 만큼만 차감하고 나머지는 남긴다', () => {
  const baseline = cycle([]).balances['1'];
  const result = cycle([pendingItem(baseline + 500, { settleAt: 'weekly' })]);
  assert.equal(result.balances['1'], 0);
  const [rest] = getStudentEconomyState(normalizeStudentEconomyStates(result.economy), 1).pendingDeductions;
  assert.equal(rest.amount, 500);
});

test('settleAt이 없는 기존 대기 항목도 주급에 정산된다', () => {
  const baseline = cycle([]).balances['1'];
  assert.equal(cycle([pendingItem(10)]).balances['1'], baseline - 10);
});

test('학생 앱 저장만으로는 대기 벌금이 정산되지 않는다', () => {
  const values = new Map<string, string>();
  const base = world({ 3: { wallet: 100 } });
  const withPending = { ...base, studentEconomy: { '3': { pendingDeductions: [pendingItem(30, { settleAt: 'weekly' })] } } };
  const ok = storeStudentPetSnapshot({
    studentPets: {}, currencyBalances: normalizeCurrencyBalances(withPending.currencyBalances), currencyHistory: {},
    studentEconomy: normalizeStudentEconomyStates(withPending.studentEconomy), studentLife: { letters: [], mailbox: {} } as never,
    auctionItems: [], auctionBids: {}, auctionBidHistory: {}, auctionAwards: {},
  }, { getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); } });
  assert.equal(ok, true);
  const persisted: unknown = JSON.parse(values.get(STUDENT_PET_STORAGE_KEY) ?? '{}');
  assert.ok(persisted && typeof persisted === 'object');
  assert.equal(normalizeCurrencyBalances(Reflect.get(persisted, 'currencyBalances'))['3'], 100);
  assert.equal(getStudentEconomyState(normalizeStudentEconomyStates(Reflect.get(persisted, 'studentEconomy')), 3).pendingDeductions.length, 1);
});

// --- 대기 중 지출 제한 ---
import { applyStudentEconomyAction, STUDENT_DEPOSIT_MINIMUM } from './studentEconomy.js';
import { finalizeAuctionAwardInSettings } from './currency.js';

test('낙찰 금액은 지갑에서 대기 벌금을 뺀 잔액 안에서만 가능하다', () => {
  const [itemA] = AUCTION_ITEM_IDS;
  const value = world({ 3: { wallet: 100 } }, {
    auctionBids: { [itemA]: { amount: 50, bidder: 3 } }, auctionBidHistory: {}, auctionAwards: {},
  });
  const withPending = { ...value, studentEconomy: { '3': { pendingDeductions: [pendingItem(60, { settleAt: 'weekly' })] } } };
  assert.throws(() => finalizeAuctionAwardInSettings(withPending, { itemId: itemA, winner: 3, amount: 50, awardedAt: createdAt }), /INSUFFICIENT_CURRENCY_FOR_AUCTION_AWARD/);
  const ok = { ...value, studentEconomy: { '3': { pendingDeductions: [pendingItem(50, { settleAt: 'weekly' })] } } };
  assert.equal(finalizeAuctionAwardInSettings(ok, { itemId: itemA, winner: 3, amount: 50, awardedAt: createdAt }).awarded, true);
});

test('예금 가입은 대기 벌금을 뺀 잔액까지만 가능하다', () => {
  const wallet = STUDENT_DEPOSIT_MINIMUM + 40;
  const run = (amount: number) => applyStudentEconomyAction({
    state: { pendingDeductions: [pendingItem(40, { settleAt: 'weekly' })] }, studentNumber: 3,
    action: { type: 'open_deposit', amount, dateKey: '2026-12-09' }, wallet, availableWallet: wallet, requestId: `dep-${amount}`,
  });
  assert.throws(() => run(STUDENT_DEPOSIT_MINIMUM + 1), /INSUFFICIENT_AVAILABLE_CURRENCY/);
  assert.equal(run(STUDENT_DEPOSIT_MINIMUM).applied, true);
});

// --- 교사 차감 명령 ---
import { applyTeacherStorageCommand } from '../server/teacherStorageCommands.js';
import { storageCommandScope } from '../server/storageCommandScope.js';

const command = (value: Record<string, unknown>, payload: unknown) => {
  const result = applyTeacherStorageCommand(value, 'teacher.currency.deduct', payload, { requestId: 'cmd-1', createdAt });
  assert.ok(result);
  return result.value;
};

test('교사 차감 명령은 단계로 학생별 벌금을 적용한다', () => {
  const next = command(world({ 3: { wallet: 400 }, 4: { wallet: 80 } }), { studentNumbers: [3, 4], tier: 2, teacherReason: '검수용 사유' });
  assert.equal(walletOf(next, 3), 200);
  assert.equal(walletOf(next, 4), 30);
});

test('교사 차감 명령은 잘못된 단계와 금액 직접 입력을 거절한다', () => {
  const value = world({ 3: { wallet: 400 } });
  for (const payload of [
    { studentNumbers: [3], tier: 4, teacherReason: '사유' },
    { studentNumbers: [3], teacherReason: '사유' },
    { studentNumbers: [3], amount: 10, teacherReason: '사유' },
    { studentNumbers: [3], tier: 1, amount: 10, teacherReason: '사유' },
  ]) assert.throws(() => command(value, payload));
});

test('교사 차감 명령의 범위에는 경매 입찰 취소를 위한 경매 항목이 포함된다', () => {
  const scope = storageCommandScope('teacher.currency.deduct', { studentNumbers: [3], tier: 1, teacherReason: '사유' }, { role: 'teacher', expiresAt: 0 });
  const paths = JSON.stringify(scope);
  assert.ok(paths.includes('auctionBids') && paths.includes('auctionBidHistory'));
});

test('역할 결과 명령의 범위에는 학생 경제 상태와 경매 항목이 포함된다', () => {
  const scope = storageCommandScope('teacher.role.result', { studentNumber: 3, nextResult: 'penalized', dateKey: '2026-09-07' }, { role: 'teacher', expiresAt: 0 });
  const paths = JSON.stringify(scope);
  assert.ok(paths.includes('studentEconomy') && paths.includes('auctionBids'));
});
