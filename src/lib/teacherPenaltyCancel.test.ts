import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CURRENCY_BALANCE_MAX, applyTeacherPenaltiesInSettings, cancelTeacherPenaltyInSettings, getCancellableTeacherPenalties,
  normalizeCurrencyBalances, normalizeCurrencyHistory,
} from './currency.js';
import { getStudentEconomyState, normalizeStudentEconomyStates } from './studentEconomy.js';
import { normalizeStudentLifeState } from './studentLife.js';

const createdAt = '2026-12-14T00:00:00.000Z';
const world = (students: Record<number, { wallet: number; deposit?: number }>) => ({
  currencyBalances: Object.fromEntries(Object.entries(students).map(([n, s]) => [n, s.wallet])),
  currencyHistory: {},
  studentEconomy: Object.fromEntries(Object.entries(students).map(([n, s]) => [n, s.deposit ? {
    deposit: s.deposit,
    deposits: [{ id: 'dep-1', principal: s.deposit, interest: 0, openedDateKey: '2026-12-08', maturityDateKey: '2026-12-12' }],
  } : {}])),
  studentLife: { letters: [] },
});
const penalize = (value: Record<string, unknown>, studentNumbers: number[], requestId = 'teacher-req') => (
  applyTeacherPenaltiesInSettings(value, { studentNumbers, tier: 1, teacherReason: '검수용 사유', requestId, createdAt })
);
const cancel = (value: Record<string, unknown>, studentNumber: number, penaltyRequestId = 'teacher-req') => (
  cancelTeacherPenaltyInSettings(value, { studentNumber, penaltyRequestId, createdAt })
);
const walletOf = (value: Record<string, unknown>, n: number) => normalizeCurrencyBalances(value.currencyBalances)[String(n)];
const pendingOf = (value: Record<string, unknown>, n: number) => (
  getStudentEconomyState(normalizeStudentEconomyStates(value.studentEconomy), n).pendingDeductions
);
const lettersOf = (value: Record<string, unknown>, n: number) => (
  normalizeStudentLifeState(value.studentLife).letters.filter(letter => letter.recipient === n)
);

test('벌금 취소는 즉시 차감한 금액을 돌려주고 차감 편지를 회수한다', () => {
  const penalized = penalize(world({ 16: { wallet: 400 } }), [16]);
  assert.equal(walletOf(penalized, 16), 300);
  assert.equal(lettersOf(penalized, 16).length, 1);
  const { value, withdrawnLetterIds } = cancel(penalized, 16);
  assert.equal(walletOf(value, 16), 400);
  assert.equal(lettersOf(value, 16).length, 0);
  assert.equal(withdrawnLetterIds.length, 1);
  assert.equal(normalizeCurrencyHistory(value.currencyHistory)['16'].at(0)?.reason, 'manual');
});

test('예금에서 빠진 금액까지 포함해 전부 돌려준다', () => {
  const penalized = penalize(world({ 16: { wallet: 20, deposit: 380 } }), [16]);
  assert.equal(walletOf(penalized, 16), 0);
  const { value } = cancel(penalized, 16);
  assert.equal(walletOf(value, 16), 100);
});

test('주급 차감 대기로 미룬 금액도 지운다', () => {
  const penalized = penalize(world({ 16: { wallet: 30 } }), [16]);
  assert.equal(pendingOf(penalized, 16).length, 1);
  const { value } = cancel(penalized, 16);
  assert.equal(walletOf(value, 16), 30);
  assert.equal(pendingOf(value, 16).length, 0);
});

test('다른 학생의 벌금은 그대로 둔다', () => {
  const penalized = penalize(world({ 16: { wallet: 400 }, 17: { wallet: 200 } }), [16, 17]);
  const { value } = cancel(penalized, 16);
  assert.equal(walletOf(value, 17), 150);
  assert.equal(lettersOf(value, 17).length, 1);
});

test('이미 취소한 벌금은 다시 돌려주지 않는다', () => {
  const once = cancel(penalize(world({ 16: { wallet: 400 } }), [16]), 16).value;
  const twice = cancel(once, 16);
  assert.equal(walletOf(twice.value, 16), 400);
  assert.equal(twice.cancelled, false);
});

test('없는 벌금은 거절한다', () => {
  assert.throws(() => cancel(world({ 16: { wallet: 400 } }), 16), /TEACHER_PENALTY_NOT_FOUND/);
});

test('취소할 수 있는 벌금 목록은 최신순이며 취소한 것과 1인1역 벌금을 뺀다', () => {
  let value = penalize(world({ 16: { wallet: 400 } }), [16], 'teacher-a');
  value = applyTeacherPenaltiesInSettings(value, { studentNumbers: [16], tier: 1, teacherReason: '1인1역', requestId: 'role-2026-12-14-x', createdAt });
  value = applyTeacherPenaltiesInSettings(value, { studentNumbers: [16], tier: 1, teacherReason: '두 번째', requestId: 'teacher-b', createdAt: '2026-12-14T01:00:00.000Z' });
  assert.deepEqual(getCancellableTeacherPenalties(value, 16).map(item => item.penaltyRequestId), ['teacher-b', 'teacher-a']);
  value = cancel(value, 16, 'teacher-b').value;
  assert.deepEqual(getCancellableTeacherPenalties(value, 16).map(item => item.penaltyRequestId), ['teacher-a']);
  const [record] = getCancellableTeacherPenalties(value, 16);
  assert.equal(record.amount, 100);
});

test('지갑 한도를 넘게 되면 취소하지 않는다', () => {
  const penalized = penalize(world({ 16: { wallet: 400 } }), [16]);
  const full = { ...penalized, currencyBalances: { 16: CURRENCY_BALANCE_MAX - 10 } };
  assert.throws(() => cancel(full, 16), /CURRENCY_BALANCE_LIMIT/);
});
