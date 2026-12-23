/** 번호 선택 화면도 불러오므로 다른 모듈을 가져오지 않는다. */
export const CLASS_SHOP_DATE_KEY = '2026-12-23';
export const CLASS_SHOP_CASHIERS = [2, 12] as const;
export type ClassShopCashier = (typeof CLASS_SHOP_CASHIERS)[number];

export const isClassShopCashier = (value: unknown): value is ClassShopCashier => (
  CLASS_SHOP_CASHIERS.some((cashier) => cashier === value)
);

export const isClassShopOpen = (now: number) => (
  new Date(now + 9 * 60 * 60 * 1000).toISOString().slice(0, 10) === CLASS_SHOP_DATE_KEY
);
