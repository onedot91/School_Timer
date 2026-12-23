import assert from 'node:assert/strict';
import test from 'node:test';
import { applyClassShopCommand, ClassShopRejection, getClassShopTotal, normalizeClassShopSales, parseClassShopCommand } from './classShop.js';
import { isClassShopOpen } from './classShopConfig.js';
import { normalizeCurrencyBalances, normalizeCurrencyHistory } from './currency.js';

const at = '2026-12-23T02:00:00.000Z';
const base = {
  currencyBalances: { 7: 100, 8: 50 },
  currencyHistory: { 7: [{ id: 'keep' }], 8: [{ id: 'other' }] },
  studentEconomy: { 7: { deposit: 3, legacy: 'keep' } },
  untouched: { any: 1 },
};
const sell = (value: unknown, amount: number, requestId = 'request-0001', createdAt = at) => (
  applyClassShopCommand(value, { type: 'sell', buyer: 7, amount, cashier: 2 }, { requestId, createdAt })
);
const cancel = (value: unknown, requestId = 'request-0002', buyer = 7) => (
  applyClassShopCommand(value, { type: 'cancel', buyer, saleId: 'request-0001', cashier: 12 }, { requestId, createdAt: at })
);
const rejects = (run: () => unknown, code: string) => assert.throws(run, (error: unknown) => error instanceof ClassShopRejection && error.code === code);

test('계산하면 손님 고마만 줄고 영수증과 내역이 남는다', () => {
  const next = sell(base, 30);
  assert.deepEqual(next.currencyBalances, { 7: 70, 8: 50 });
  const history = normalizeCurrencyHistory(next.currencyHistory)['7'];
  assert.deepEqual([history[0].delta, history[0].reason], [-30, 'shop_purchase']);
  assert.deepEqual((next.currencyHistory as Record<string, unknown[]>)['7'][0], { id: 'keep' });
  assert.deepEqual((next.currencyHistory as Record<string, unknown[]>)['8'], [{ id: 'other' }]);
  assert.equal(next.studentEconomy, base.studentEconomy);
  assert.equal(next.untouched, base.untouched);
  assert.deepEqual(next.classShopSales, [{ id: 'request-0001', buyer: 7, amount: 30, cashier: 2, soldAt: at }]);
});

test('같은 요청은 다시 차감하지 않는다', () => {
  const once = sell(base, 30);
  assert.deepEqual(sell(once, 30), once);
});

test('가진 고마를 모두 쓸 수 있고 1고마라도 모자라면 거절한다', () => {
  assert.equal(normalizeCurrencyBalances(sell(base, 100).currencyBalances)['7'], 0);
  rejects(() => sell(base, 101), 'CLASS_SHOP_INSUFFICIENT_CURRENCY');
});

test('차감 예정 고마는 쓸 수 없다', () => {
  const value = { ...base, studentEconomy: { 7: { pendingDeductions: [
    { id: 'pending-1', settlementRequestId: 'pending-1', amount: 40, teacherReason: '테스트', createdAt: at },
  ] } } };
  sell(value, 60);
  rejects(() => sell(value, 61), 'CLASS_SHOP_INSUFFICIENT_CURRENCY');
});

test('취소하면 전액을 한 번만 돌려주고 영수증은 남긴다', () => {
  const canceled = cancel(sell(base, 30));
  assert.deepEqual(canceled.currencyBalances, { 7: 100, 8: 50 });
  const sales = normalizeClassShopSales(canceled.classShopSales);
  assert.deepEqual(sales, [{ id: 'request-0001', buyer: 7, amount: 30, cashier: 2, soldAt: at, canceledAt: at, canceledBy: 12 }]);
  assert.equal(getClassShopTotal(sales), 0);
  assert.deepEqual(normalizeCurrencyHistory(canceled.currencyHistory)['7'].map((entry) => entry.delta).sort(), [-30, 30]);
  rejects(() => cancel(canceled, 'request-0003'), 'CLASS_SHOP_ALREADY_CANCELED');
});

test('없는 영수증이나 다른 손님의 영수증은 취소하지 않는다', () => {
  rejects(() => cancel(base), 'CLASS_SHOP_SALE_NOT_FOUND');
  rejects(() => cancel(sell(base, 30), 'request-0002', 8), 'CLASS_SHOP_SALE_NOT_FOUND');
});

test('한국 날짜 12월 23일에만 연다', () => {
  assert.equal(isClassShopOpen(Date.parse('2026-12-22T14:59:59.999Z')), false);
  assert.equal(isClassShopOpen(Date.parse('2026-12-22T15:00:00.000Z')), true);
  assert.equal(isClassShopOpen(Date.parse('2026-12-23T14:59:59.999Z')), true);
  assert.equal(isClassShopOpen(Date.parse('2026-12-23T15:00:00.000Z')), false);
  rejects(() => sell(base, 30, 'request-0001', '2026-12-23T15:00:00.000Z'), 'CLASS_SHOP_CLOSED');
});

test('잘못된 번호·금액·주인은 받지 않는다', () => {
  const valid = { type: 'sell', buyer: 7, amount: 30, cashier: 2 };
  assert.deepEqual(parseClassShopCommand(valid), valid);
  for (const wrong of [{ buyer: 0 }, { buyer: 24 }, { amount: 0 }, { amount: -5 }, { amount: 1.5 }, { amount: '30' }, { cashier: 7 }, { type: 'give' }]) {
    assert.equal(parseClassShopCommand({ ...valid, ...wrong }), null);
  }
});
