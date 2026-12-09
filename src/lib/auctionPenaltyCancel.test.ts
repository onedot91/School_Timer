import assert from 'node:assert/strict';
import test from 'node:test';
import { AUCTION_ITEM_IDS, normalizeAuctionBidHistory, normalizeAuctionBids } from './currency.js';
import { cancelUnaffordableAuctionBidsInSettings } from './auctionPenaltyCancel.js';

const [itemA, itemB] = AUCTION_ITEM_IDS;
const entry = (itemId: string, bidder: number, amount: number, createdAt: string) => ({ itemId, bidder, amount, createdAt });

const build = (wallet: number, extra: Record<string, unknown> = {}) => ({
  currencyBalances: { '3': wallet },
  auctionBids: { [itemA]: { amount: 60, bidder: 3 }, [itemB]: { amount: 50, bidder: 3 } },
  auctionBidHistory: {
    [itemA]: [entry(itemA, 5, 40, '2026-12-07T01:00:00.000Z'), entry(itemA, 3, 60, '2026-12-07T02:00:00.000Z')],
    [itemB]: [entry(itemB, 3, 50, '2026-12-07T03:00:00.000Z')],
  },
  auctionAwards: {},
  studentEconomy: {},
  ...extra,
});

const read = (value: Record<string, unknown>) => ({
  bids: normalizeAuctionBids(value.auctionBids, AUCTION_ITEM_IDS),
  history: normalizeAuctionBidHistory(value.auctionBidHistory, AUCTION_ITEM_IDS),
});

test('감당 가능하면 아무것도 바꾸지 않는다', () => {
  const value = build(110);
  assert.deepEqual(cancelUnaffordableAuctionBidsInSettings(value, 3), value);
});

test('가장 최근 입찰부터 취소하고 다른 입찰자가 없으면 입찰 없음', () => {
  const { bids, history } = read(cancelUnaffordableAuctionBidsInSettings(build(70), 3));
  assert.deepEqual(bids[itemB], { amount: 0, bidder: null });
  assert.equal(history[itemB].length, 0);
  assert.deepEqual(bids[itemA], { amount: 60, bidder: 3 });
});

test('취소되면 다른 입찰자의 최고 입찰이 1위가 된다', () => {
  const { bids, history } = read(cancelUnaffordableAuctionBidsInSettings(build(40), 3));
  assert.deepEqual(bids[itemA], { amount: 40, bidder: 5 });
  assert.equal(history[itemA].every(item => item.bidder !== 3), true);
  assert.deepEqual(bids[itemB], { amount: 0, bidder: null });
});

test('이미 낙찰된 품목은 건드리지 않는다', () => {
  const awards = { [itemB]: { itemId: itemB, winner: 3, amount: 50, awardedAt: '2026-12-07T04:00:00.000Z' } };
  const { bids } = read(cancelUnaffordableAuctionBidsInSettings(build(60, { auctionAwards: awards }), 3));
  assert.deepEqual(bids[itemB], { amount: 50, bidder: 3 });
  assert.deepEqual(bids[itemA], { amount: 60, bidder: 3 });
});

test('차감 대기 금액도 사용 가능 잔액에서 빠진다', () => {
  const pending = [{ id: 'p-1', settlementRequestId: 'pending-abc', amount: 50, teacherReason: '사유', createdAt: '2026-12-07T00:00:00.000Z' }];
  const value = build(110, { studentEconomy: { '3': { pendingDeductions: pending } } });
  const { bids } = read(cancelUnaffordableAuctionBidsInSettings(value, 3));
  assert.deepEqual(bids[itemB], { amount: 0, bidder: null });
});
