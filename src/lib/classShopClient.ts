import { applyClassShopCommand, CLASS_SHOP_REJECTIONS, ClassShopRejection, normalizeClassShopSales, parseClassShopCommand, type ClassShopCommand, type ClassShopSale } from './classShop.js';
import { appDataMode } from './dataMode.js';
import { createBrowserRequestId } from './requestId.js';
import { classifySaveFailure } from './saveFailure.js';
import { reportSaveFailure } from './saveFailureClient.js';

export interface ClassShopRequest {
  readonly requestId: string;
  readonly command: ClassShopCommand;
}

export class ClassShopRequestError extends Error {
  readonly name = 'ClassShopRequestError';
  constructor(readonly code: string, readonly status: number) { super(code); }
}

const PENDING_STORAGE_KEY = 'school-timer-class-shop-pending-v1';
const MOCK_STORAGE_KEY = 'school-timer-class-shop-mock-v1';
const REQUEST_TIMEOUT_MS = 15_000;
const READ_TIMEOUT_MS = 10_000;
const RETRY_DELAYS_MS = [1_000, 2_000] as const;

const asRecord = (value: unknown): Record<string, unknown> => (
  value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : {}
);
const readStored = (key: string): unknown => {
  try { return JSON.parse(window.localStorage.getItem(key) ?? 'null'); } catch { return null; }
};
const writeStored = (key: string, value: unknown) => {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch { /* 저장 공간이 막혀도 계산은 계속한다. */ }
};

/** 저장됐는지 확인하지 못한 요청. 새로고침해도 같은 ID로 다시 확인한다. */
export const loadPendingClassShopRequest = (): ClassShopRequest | null => {
  const { requestId, command: rawCommand } = asRecord(readStored(PENDING_STORAGE_KEY));
  const command = parseClassShopCommand(rawCommand);
  return typeof requestId === 'string' && command ? { requestId, command } : null;
};

export const createClassShopRequest = (command: ClassShopCommand): ClassShopRequest => ({ requestId: createBrowserRequestId(), command });

const callApi = async (init: RequestInit, query = ''): Promise<ClassShopSale[]> => {
  const response = await fetch(`/api/student-economy${query}`, { credentials: 'same-origin', cache: 'no-store', ...init });
  if (!response.ok) {
    const { error } = asRecord(await response.json().catch(() => null));
    const rejection = CLASS_SHOP_REJECTIONS.find((code) => code === error);
    if (rejection) throw new ClassShopRejection(rejection);
    throw new ClassShopRequestError(typeof error === 'string' ? error : 'CLASS_SHOP_HTTP_ERROR', response.status);
  }
  const body = asRecord(await response.json());
  if (!Array.isArray(body.sales)) throw new ClassShopRequestError('CLASS_SHOP_INVALID_RESPONSE', 502);
  return normalizeClassShopSales(body.sales);
};

export const loadClassShopSales = async (): Promise<ClassShopSale[]> => (
  appDataMode === 'mock'
    ? normalizeClassShopSales(asRecord(readStored(MOCK_STORAGE_KEY)).classShopSales)
    : callApi({ signal: AbortSignal.timeout(READ_TIMEOUT_MS) }, '?classShop=1')
);

export const sendClassShopRequest = ({ requestId, command }: ClassShopRequest): Promise<ClassShopSale[]> => callApi({
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ protocolVersion: 2, requestId, classShop: command }), signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
});

const sendByDataMode = async (request: ClassShopRequest): Promise<ClassShopSale[]> => {
  if (appDataMode === 'readonly') throw new ClassShopRequestError('CLASS_SHOP_READ_ONLY', 403);
  if (appDataMode === 'production') return sendClassShopRequest(request);
  const next = applyClassShopCommand(readStored(MOCK_STORAGE_KEY), request.command, { requestId: request.requestId, createdAt: new Date().toISOString() });
  writeStored(MOCK_STORAGE_KEY, next);
  return normalizeClassShopSales(next.classShopSales);
};

const isUnsettled = (error: unknown) => (
  !(error instanceof ClassShopRequestError) || error.status === 409 || error.status === 429 || error.status >= 500
);

/** 같은 ID로만 다시 보낸다. 끝내 확인하지 못하면 요청을 남겨 두고 오류를 던진다. */
export const submitClassShopRequest = async (
  request: ClassShopRequest, send = sendByDataMode,
  wait: (ms: number) => Promise<unknown> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
): Promise<ClassShopSale[]> => {
  writeStored(PENDING_STORAGE_KEY, request);
  for (let attempt = 0; ; attempt += 1) {
    try {
      const sales = await send(request);
      writeStored(PENDING_STORAGE_KEY, null);
      return sales;
    } catch (error) {
      if (error instanceof ClassShopRejection) {
        writeStored(PENDING_STORAGE_KEY, null);
        throw error;
      }
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay !== undefined && isUnsettled(error)) { await wait(delay); continue; }
      const code = classifySaveFailure(error);
      if (code) {
        reportSaveFailure('economy', code, request.command.cashier, {
          requestId: request.requestId, endpoint: '/api/student-economy', retryCount: attempt,
          operation: request.command.type === 'sell' ? 'class_shop_sell' : 'class_shop_cancel',
          ...(error instanceof ClassShopRequestError ? { errorCode: error.code, httpStatus: error.status } : {}),
        });
      }
      throw error;
    }
  }
};
