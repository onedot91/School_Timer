import {
  AUCTION_ITEM_IDS,
  CURRENCY_BALANCE_MAX,
  CURRENCY_STUDENT_NUMBERS,
  DEFAULT_CURRENCY_BALANCE,
  clampCurrencyBalance,
  getReservedAuctionBidAmount,
  normalizeAuctionAwards,
  normalizeAuctionBids,
  normalizeAuctionItems,
  type CurrencyHistoryEntry,
} from './currency.js';
import { isClassShopCashier, isClassShopOpen, type ClassShopCashier } from './classShopConfig.js';
import { getStudentAvailableBalance, normalizeStudentEconomyState } from './studentEconomy.js';

export interface ClassShopSale {
  readonly id: string;
  /** `studentNumber`라고 쓰면 저장소가 학생 개인 기록으로 나누므로 `buyer`를 쓴다. */
  readonly buyer: number;
  readonly amount: number;
  readonly cashier: ClassShopCashier;
  readonly soldAt: string;
  readonly canceledAt?: string;
  readonly canceledBy?: ClassShopCashier;
}

export type ClassShopCommand =
  | { readonly type: 'sell'; readonly buyer: number; readonly amount: number; readonly cashier: ClassShopCashier }
  | { readonly type: 'cancel'; readonly buyer: number; readonly saleId: string; readonly cashier: ClassShopCashier };

export const CLASS_SHOP_REJECTIONS = [
  'CLASS_SHOP_CLOSED',
  'CLASS_SHOP_INSUFFICIENT_CURRENCY',
  'CLASS_SHOP_SALE_NOT_FOUND',
  'CLASS_SHOP_ALREADY_CANCELED',
] as const;
export type ClassShopRejectionCode = (typeof CLASS_SHOP_REJECTIONS)[number];

export class ClassShopRejection extends Error {
  readonly name = 'ClassShopRejection';
  constructor(readonly code: ClassShopRejectionCode) { super(code); }
}

const asRecord = (value: unknown): Record<string, unknown> => (
  value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : {}
);
const isStudent = (value: unknown): value is number => typeof value === 'number' && CURRENCY_STUDENT_NUMBERS.includes(value);
const isAmount = (value: unknown): value is number => (
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= CURRENCY_BALANCE_MAX
);
const isTime = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value));
const isRequestId = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9-]{8,100}$/.test(value);

export const parseClassShopCommand = (value: unknown): ClassShopCommand | null => {
  const { type, buyer, amount, saleId, cashier } = asRecord(value);
  if (!isStudent(buyer) || !isClassShopCashier(cashier)) return null;
  if (type === 'sell' && isAmount(amount)) return { type, buyer, amount, cashier };
  if (type === 'cancel' && isRequestId(saleId)) return { type, buyer, saleId, cashier };
  return null;
};

/** 최근 영수증이 먼저 온다. */
export const normalizeClassShopSales = (value: unknown): ClassShopSale[] => (
  (Array.isArray(value) ? value : []).flatMap((item): ClassShopSale[] => {
    const { id, buyer, amount, cashier, soldAt, canceledAt, canceledBy } = asRecord(item);
    if (!isRequestId(id) || !isStudent(buyer) || !isAmount(amount) || !isClassShopCashier(cashier) || !isTime(soldAt)) return [];
    return [{ id, buyer, amount, cashier, soldAt,
      ...(isTime(canceledAt) ? { canceledAt, ...(isClassShopCashier(canceledBy) ? { canceledBy } : {}) } : {}) }];
  }).sort((left, right) => Date.parse(right.soldAt) - Date.parse(left.soldAt))
);

export const getClassShopTotal = (sales: readonly ClassShopSale[]) => (
  sales.reduce((total, sale) => (sale.canceledAt ? total : total + sale.amount), 0)
);

/** 바뀐 지갑, 새 고마 내역, 해당 영수증만 고친다. 나머지 저장 값은 그대로 돌려준다. */
export const applyClassShopCommand = (
  value: unknown,
  command: ClassShopCommand,
  { requestId, createdAt }: { readonly requestId: string; readonly createdAt: string },
): Record<string, unknown> => {
  const current = asRecord(value);
  const rawSales: unknown[] = Array.isArray(current.classShopSales) ? current.classShopSales : [];
  const key = String(command.buyer);
  const rawBalances = asRecord(current.currencyBalances);
  const before = key in rawBalances ? clampCurrencyBalance(rawBalances[key]) : DEFAULT_CURRENCY_BALANCE;
  const change = (after: number, sales: readonly unknown[]): Record<string, unknown> => {
    const rawHistory = asRecord(current.currencyHistory);
    const entries: unknown[] = Array.isArray(rawHistory[key]) ? rawHistory[key] : [];
    const entry: CurrencyHistoryEntry = {
      id: `currency-class-shop-${requestId}`, studentNumber: command.buyer,
      delta: after - before, before, after, reason: 'shop_purchase', createdAt,
    };
    return {
      ...current,
      currencyBalances: { ...rawBalances, [key]: after },
      currencyHistory: { ...rawHistory, [key]: [...entries, entry] },
      classShopSales: sales,
    };
  };

  if (command.type === 'sell') {
    if (rawSales.some((sale) => asRecord(sale).id === requestId)) return current;
    if (!isClassShopOpen(Date.parse(createdAt))) throw new ClassShopRejection('CLASS_SHOP_CLOSED');
    const reserved = getReservedAuctionBidAmount(
      normalizeAuctionBids(current.auctionBids, AUCTION_ITEM_IDS), command.buyer, undefined,
      normalizeAuctionAwards(current.auctionAwards, AUCTION_ITEM_IDS),
      normalizeAuctionItems(current.auctionItems).map((item) => item.id),
    );
    const economy = normalizeStudentEconomyState(asRecord(current.studentEconomy)[key]);
    if (command.amount > getStudentAvailableBalance(before, economy, reserved)) {
      throw new ClassShopRejection('CLASS_SHOP_INSUFFICIENT_CURRENCY');
    }
    const sale: ClassShopSale = {
      id: requestId, buyer: command.buyer, amount: command.amount, cashier: command.cashier, soldAt: createdAt,
    };
    return change(before - command.amount, [...rawSales, sale]);
  }

  const sale = normalizeClassShopSales(rawSales).find((item) => item.id === command.saleId && item.buyer === command.buyer);
  if (!sale) throw new ClassShopRejection('CLASS_SHOP_SALE_NOT_FOUND');
  if (sale.canceledAt) throw new ClassShopRejection('CLASS_SHOP_ALREADY_CANCELED');
  if (!isClassShopOpen(Date.parse(createdAt))) throw new ClassShopRejection('CLASS_SHOP_CLOSED');
  return change(clampCurrencyBalance(before + sale.amount), rawSales.map((item) => (
    asRecord(item).id === sale.id ? { ...asRecord(item), canceledAt: createdAt, canceledBy: command.cashier } : item
  )));
};
