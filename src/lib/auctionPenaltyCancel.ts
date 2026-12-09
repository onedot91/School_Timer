import {
  AUCTION_ITEM_IDS, getReservedAuctionBidAmount, normalizeAuctionAwards, normalizeAuctionBidHistory,
  normalizeAuctionBids, normalizeCurrencyBalances, type AuctionBidHistoryEntry,
} from './currency.js';
import { getPendingTeacherDeductionAmount, getStudentEconomyState, normalizeStudentEconomyStates } from './studentEconomy.js';

const getLatestBidTime = (history: readonly AuctionBidHistoryEntry[], bidder: number) => (
  history.reduce((latest, item) => (item.bidder === bidder ? Math.max(latest, Date.parse(item.createdAt) || 0) : latest), 0)
);

const getHighestBid = (history: readonly AuctionBidHistoryEntry[]) => history.reduce<AuctionBidHistoryEntry | null>(
  (best, item) => (best === null || item.amount > best.amount ? item : best), null,
);

/** 벌금으로 사용 가능 잔액이 줄어 감당 못 하는 입찰을 가장 최근 것부터 취소한다. */
export const cancelUnaffordableAuctionBidsInSettings = (
  value: Record<string, unknown>,
  studentNumber: number,
): Record<string, unknown> => {
  const itemIds = AUCTION_ITEM_IDS;
  const wallet = normalizeCurrencyBalances(value.currencyBalances)[String(studentNumber)] ?? 0;
  const state = getStudentEconomyState(normalizeStudentEconomyStates(value.studentEconomy), studentNumber);
  const limit = wallet - getPendingTeacherDeductionAmount(state.pendingDeductions);
  const awards = normalizeAuctionAwards(value.auctionAwards, itemIds);
  const bids = normalizeAuctionBids(value.auctionBids, itemIds);
  const history = normalizeAuctionBidHistory(value.auctionBidHistory, itemIds);
  const reservedOf = () => getReservedAuctionBidAmount(bids, studentNumber, undefined, awards, itemIds);
  if (reservedOf() <= limit) return value;

  while (reservedOf() > limit) {
    const leading = itemIds.filter((id) => bids[id].bidder === studentNumber && !awards[id]);
    if (leading.length === 0) break;
    const target = leading.reduce((latest, id) => (
      getLatestBidTime(history[id], studentNumber) >= getLatestBidTime(history[latest], studentNumber) ? id : latest
    ));
    history[target] = history[target].filter((item) => item.bidder !== studentNumber);
    const next = getHighestBid(history[target]);
    bids[target] = next ? { amount: next.amount, bidder: next.bidder } : { amount: 0, bidder: null };
  }
  return { ...value, auctionBids: bids, auctionBidHistory: history };
};
