import assert from 'node:assert/strict';
import test from 'node:test';
import { calculatePenaltyAmount, getStudentTotalAssets, isPenaltyTier } from './penalty.js';

test('총재산 100 이하는 단계와 상관없이 50고마 고정', () => {
  assert.equal(calculatePenaltyAmount(100, 3), 50);
  assert.equal(calculatePenaltyAmount(100, 1), 50);
  assert.equal(calculatePenaltyAmount(0, 1), 50);
});

test('총재산 100 초과는 1/4, 1/2, 전재산 (내림)', () => {
  assert.equal(calculatePenaltyAmount(101, 1), 25);
  assert.equal(calculatePenaltyAmount(101, 2), 50);
  assert.equal(calculatePenaltyAmount(101, 3), 101);
  assert.equal(calculatePenaltyAmount(400, 1), 100);
  assert.equal(calculatePenaltyAmount(401, 2), 200);
});

test('isPenaltyTier는 1~3 정수만 허용', () => {
  assert.equal(isPenaltyTier(2), true);
  assert.equal(isPenaltyTier(4), false);
  assert.equal(isPenaltyTier('1'), false);
  assert.equal(isPenaltyTier(null), false);
});

test('총재산 = 지갑 + 예금 + 투자', () => {
  const position = { investedAmount: 10, currentAmount: 10, lastSettledDateKey: '2026-10-14', lastChangeAmount: 0, lastStage: 'rise' as const };
  assert.equal(getStudentTotalAssets(30, { deposit: 20, investments: { sunny: position } }), 60);
});
