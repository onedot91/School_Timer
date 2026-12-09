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
