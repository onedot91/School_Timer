import { deferSaveFailure, reportDeferredSaveFailure, resolveDeferredSaveFailure } from './saveFailureClient.js';
import { appDataMode } from './dataMode.js';
import { captureStorageResponseContext, isStorageResponseContextCurrent } from './storageResponseOrder.js';
import { getSaveFailureScopeFeature as recoveryFeature, type SaveFailureFeature } from './saveFailure.js';

export interface RecoveryRequest {
  readonly id: string;
  readonly actor: number;
  readonly feature: string;
  readonly createdAt: string;
  readonly mode: 'automatic' | 'confirm-only';
  readonly contextKey?: string;
  readonly transaction?: RecoveryTransaction;
}
export interface RecoveryTransaction {
  readonly requestId: string;
  readonly createdAt: string;
  readonly kind: 'adjust' | 'set' | 'deduct' | 'reset';
  readonly studentNumbers: readonly number[];
  readonly amount?: number;
  readonly reviewedAt?: string;
}
export interface SaveRecoveryAdapter {
  readonly id: string;
  readonly list: (actor: number) => Promise<readonly RecoveryRequest[]>;
  readonly confirm: (request: RecoveryRequest) => Promise<boolean>;
  readonly retry: (request: RecoveryRequest) => Promise<void>;
  readonly eligible: (request: RecoveryRequest) => boolean;
}
export interface SaveRecoveryStatus {
  readonly pending: number;
  readonly recovering: boolean;
  readonly paused: boolean;
  readonly refreshPending: boolean;
  readonly issues: readonly SaveRecoveryIssue[];
}
export interface SaveRecoveryIssue {
  readonly feature: SaveFailureFeature;
  readonly reason: 'confirmation' | 'context' | 'error' | 'waiting';
  readonly httpStatus?: number;
  readonly transaction?: RecoveryTransaction;
}
export const isReviewedRecoveryIssue = (issue: SaveRecoveryIssue): boolean => issue.reason === 'confirmation' && !!issue.transaction?.reviewedAt;
export interface SaveRecoveryPassResult {
  readonly pending: number;
  readonly failed: boolean;
  readonly retryAfterMs: number;
  readonly failedRequests: readonly RecoveryRequest[];
  readonly waitingMs: number;
  readonly attempted: boolean;
}
const adapters = new Map<string, SaveRecoveryAdapter>();
const statuses = new Map<number, SaveRecoveryStatus>();
const refreshVersions = new Map<number, number>();
const listeners = new Set<() => void>();
const wakeListeners = new Set<(resume: boolean) => void>();
const queues = new Map<number, Promise<unknown>>();
const activeRecoveryPasses = new Map<number, Promise<SaveRecoveryPassResult>>();
let revision = 0;
const emptyStatus: SaveRecoveryStatus = { pending: 0, recovering: false, paused: false, refreshPending: false, issues: [] };
export const SAVE_RECOVERED_EVENT = 'school-timer-save-recovered';
export const subscribeSaveRecovery = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const getSaveRecoverySnapshot = () => revision;
export const getSaveRecoveryStatus = (actor: number): SaveRecoveryStatus => statuses.get(actor) ?? emptyStatus;
const publish = (actor: number, patch: Partial<SaveRecoveryStatus>) => {
  statuses.set(actor, { ...getSaveRecoveryStatus(actor), ...patch });
  revision += 1;
  listeners.forEach(listener => listener());
};
export const markTeacherTransactionReviewed = (requestId: string, reviewedAt: string) => {
  publish(0, { issues: getSaveRecoveryStatus(0).issues.map(issue => issue.transaction?.requestId === requestId
    ? { ...issue, transaction: { ...issue.transaction, reviewedAt } } : issue) });
};
export const notifySaveRecovery = (resume = false) => { wakeListeners.forEach(listener => listener(resume)); };
export const registerSaveRecoveryAdapter = (adapter: SaveRecoveryAdapter) => {
  adapters.set(adapter.id, adapter);
  notifySaveRecovery();
  return () => { if (adapters.get(adapter.id) === adapter) adapters.delete(adapter.id); };
};
export const serializeStudentSave = <T>(actor: number, work: () => Promise<T>): Promise<T> => {
  const run = (queues.get(actor) ?? Promise.resolve()).then(work, work);
  queues.set(actor, run);
  void run.finally(() => { if (queues.get(actor) === run) queues.delete(actor); }).catch(() => undefined);
  return run;
};
export const getSaveRefreshVersion = (actor: number): number => refreshVersions.get(actor) ?? 0;
export const isSaveRefreshVersionCurrent = (actor: number, version: number): boolean => getSaveRefreshVersion(actor) === version;
export const markSaveRefreshPending = (actor: number) => {
  refreshVersions.set(actor, getSaveRefreshVersion(actor) + 1);
  publish(actor, { refreshPending: true });
};
export const markSaveRefreshComplete = (actor: number, version: number) => {
  if (!isSaveRefreshVersionCurrent(actor, version)) return;
  if (getSaveRecoveryStatus(actor).refreshPending) publish(actor, { refreshPending: false });
};
export const announceSaveRecovered = (actor: number) => {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(SAVE_RECOVERED_EVENT, { detail: { actor } }));
};
export const SAVE_RECOVERY_DELAY_PREFIX = 'school-timer-save-recovery-not-before-v1:';
const recoveryDeadlines = new Map<string, number>();
const deadlineKey = (actor: number, requestId: string): string | null => (
  Number.isInteger(actor) && actor >= 0 && actor <= 23 && typeof requestId === 'string' && requestId.length > 0 && requestId.length <= 160
    ? `${SAVE_RECOVERY_DELAY_PREFIX}${actor}:${encodeURIComponent(requestId)}` : null
);
const readRecoveryDeadline = (key: string): number => {
  let deadline = recoveryDeadlines.get(key) ?? 0;
  try {
    const stored = typeof window === 'undefined' ? null : window.localStorage.getItem(key);
    const value = stored === null ? 0 : Number(stored);
    if (Number.isSafeInteger(value) && value > 0) deadline = Math.max(deadline, value);
  } catch { /* A blocked device store must not shorten a known server deadline. */ }
  if (deadline > 0) recoveryDeadlines.set(key, deadline);
  return deadline;
};

/** Persist server Retry-After per actor and immutable request, including the first foreground failure. */
export const deferSaveRecoveryUntil = (actor: number, requestId: string, delayMs: number): void => {
  const key = deadlineKey(actor, requestId);
  if (!key || !Number.isFinite(delayMs) || delayMs <= 0) return;
  const deadline = Math.max(readRecoveryDeadline(key), Date.now() + Math.ceil(delayMs));
  if (!Number.isSafeInteger(deadline)) return;
  recoveryDeadlines.set(key, deadline);
  try { if (typeof window !== 'undefined') window.localStorage.setItem(key, String(deadline)); }
  catch { /* Keep the server deadline in memory when local persistence is unavailable. */ }
};

/** Manual retries must also check this delay before issuing another POST. Receipt reads remain safe. */
export const getSaveRecoveryDelay = (actor: number, requestId: string): number => {
  const key = deadlineKey(actor, requestId);
  return key ? Math.max(0, readRecoveryDeadline(key) - Date.now()) : 0;
};
export const clearSaveRecoveryDelay = (actor: number, requestId: string) => {
  const key = deadlineKey(actor, requestId);
  if (!key) return;
  recoveryDeadlines.delete(key);
  try { if (typeof window !== 'undefined') window.localStorage.removeItem(key); } catch { /* An expired deadline never changes a committed result. */ }
};
export const recoveryRetryDelay = (attempt: number, retryAfterMs = 0, random = Math.random): number => (
  Math.max(retryAfterMs, Math.min(30_000, 1000 * 2 ** Math.max(0, attempt - 1) * (0.8 + random() * 0.4)))
);
export const canRetrySaveError = (error: unknown): boolean => {
  if (!(error instanceof Error)) return false;
  if (['SESSION_CHANGED', 'SAVE_DRAFT_PENDING', 'STUDENT_EDIT_CONFLICT', 'STUDENT_SAVE_CONTEXT_CHANGED'].includes(error.message)) return false;
  const status: unknown = Reflect.get(error, 'status');
  return status === undefined || status === 408 || status === 429 || (typeof status === 'number' && status >= 500);
};
type RetrySchedule = Map<string, { attempts: number; nextAt: number }>;
const runSaveRecoveryPassInternal = async (actor: number, isCurrent: () => boolean, schedule?: RetrySchedule): Promise<SaveRecoveryPassResult> => {
  let pending = 0, retryAfterMs = 0, waitingMs = 0, failed = false, attempted = false;
  const failedRequests: RecoveryRequest[] = [];
  const issues: SaveRecoveryIssue[] = [];
  publish(actor, { recovering: true });
  try {
    for (const adapter of adapters.values()) {
      const requests = await adapter.list(actor);
      for (const request of requests) {
        if (!isCurrent()) return { pending, failed: false, retryAfterMs, failedRequests, waitingMs, attempted };
        if (request.actor !== actor) continue;
        const transaction = actor === 0 && request.transaction ? { transaction: request.transaction } : {};
        const retry = schedule?.get(request.id);
        if (retry?.nextAt === Infinity) {
          pending += 1;
          issues.push({ feature: recoveryFeature(request.feature), reason: request.mode === 'confirm-only' ? 'confirmation' : 'error', ...transaction });
          continue;
        }
        const remainingDelay = Math.max(getSaveRecoveryDelay(actor, request.id), (retry?.nextAt ?? 0) - Date.now());
        if (remainingDelay > 0) {
          pending += 1;
          issues.push({ feature: recoveryFeature(request.feature), reason: 'waiting', ...transaction });
          waitingMs = waitingMs === 0 ? remainingDelay : Math.min(waitingMs, remainingDelay);
          continue;
        }
        try {
          attempted = true;
          if (await adapter.confirm(request)) { schedule?.delete(request.id); clearSaveRecoveryDelay(actor, request.id); resolveDeferredSaveFailure(actor, request.id); announceSaveRecovered(actor); continue; }
          if (!isCurrent()) return { pending, failed: false, retryAfterMs, failedRequests, waitingMs, attempted };
          if (request.mode === 'automatic' && adapter.eligible(request)) {
            // A concurrent foreground request can receive Retry-After while this receipt read is in flight.
            const delayAfterReceipt = getSaveRecoveryDelay(actor, request.id);
            if (delayAfterReceipt > 0) {
              pending += 1;
              issues.push({ feature: recoveryFeature(request.feature), reason: 'waiting', ...transaction });
              waitingMs = waitingMs === 0 ? delayAfterReceipt : Math.min(waitingMs, delayAfterReceipt);
              continue;
            }
            await adapter.retry(request);
            schedule?.delete(request.id);
            clearSaveRecoveryDelay(actor, request.id);
            resolveDeferredSaveFailure(actor, request.id);
            announceSaveRecovered(actor);
          } else {
            pending += 1;
            issues.push({ feature: recoveryFeature(request.feature), reason: request.mode === 'confirm-only' ? 'confirmation' : 'context', ...transaction });
            // An unknown receipt can precede a late commit. Only poll; never repeat the financial write.
            if (request.mode === 'confirm-only') {
              failed = true;
              failedRequests.push(request);
            }
          }
        } catch (error) {
          pending += 1;
          const status: unknown = error instanceof Error ? Reflect.get(error, 'status') : undefined;
          issues.push({ feature: recoveryFeature(request.feature), reason: 'error', ...transaction,
            ...(typeof status === 'number' && Number.isInteger(status) && status >= 400 && status <= 599 ? { httpStatus: status } : {}) });
          if ((request.mode === 'confirm-only' || adapter.eligible(request)) && canRetrySaveError(error)) {
            failed = true;
            failedRequests.push(request);
            deferSaveFailure(recoveryFeature(request.feature), error, actor, { requestId: request.id, stage: 'recovery' });
          } else reportDeferredSaveFailure(actor, request.id, { stage: 'recovery' });
          const delay: unknown = error instanceof Error ? Reflect.get(error, 'retryAfterMs') : undefined;
          if (typeof delay === 'number' && Number.isFinite(delay) && delay > 0) {
            deferSaveRecoveryUntil(actor, request.id, delay);
            retryAfterMs = Math.max(retryAfterMs, delay);
          }
        }
      }
    }
  } catch { failed = true; attempted = true; pending += 1; issues.push({ feature: 'studentLife', reason: 'error' }); }
  finally { publish(actor, { pending, recovering: false, issues }); }
  return { pending, failed, retryAfterMs, failedRequests, waitingMs, attempted };
};

export const runSaveRecoveryPass = (actor: number, isCurrent: () => boolean = () => true, schedule?: RetrySchedule): Promise<SaveRecoveryPassResult> => {
  const active = activeRecoveryPasses.get(actor);
  if (active) return active;
  const pass = runSaveRecoveryPassInternal(actor, isCurrent, schedule);
  activeRecoveryPasses.set(actor, pass);
  void pass.then(() => {
    if (activeRecoveryPasses.get(actor) === pass) activeRecoveryPasses.delete(actor);
  }, () => {
    if (activeRecoveryPasses.get(actor) === pass) activeRecoveryPasses.delete(actor);
  });
  return pass;
};

export const requestSaveRecovery = (actor: number): Promise<SaveRecoveryPassResult> => runSaveRecoveryPass(actor);

export const SAVE_RECOVERY_FOCUS_WAKE_COOLDOWN_MS = 60_000;

export const startSaveRecovery = (actor: number): (() => void) => {
  if (typeof window === 'undefined' || appDataMode !== 'production') return () => undefined;
  const context = captureStorageResponseContext();
  const schedule: RetrySchedule = new Map();
  let stopped = false, running = false, wakeRequested = false, listingFailures = 0, timer: ReturnType<typeof setTimeout> | undefined;
  const current = () => !stopped && isStorageResponseContextCurrent(context);
  const pass = async () => {
    timer = undefined;
    if (!current() || running || !navigator.onLine) return;
    running = true;
    try {
      const result = await runSaveRecoveryPass(actor, current, schedule);
      if (!current()) return;
      let nextDelay = result.waitingMs || Infinity;
      for (const request of result.failedRequests) {
        const attempts = (schedule.get(request.id)?.attempts ?? 0) + 1;
        const delay = attempts >= 5 ? Infinity : recoveryRetryDelay(attempts, getSaveRecoveryDelay(actor, request.id));
        schedule.set(request.id, { attempts, nextAt: Date.now() + delay });
        nextDelay = Math.min(nextDelay, delay);
        if (attempts >= 5) reportDeferredSaveFailure(actor, request.id, { retryCount: attempts, stage: 'recovery' });
      }
      // Listing failures have no request ID. Bound those independently of individual saves.
      listingFailures = result.failed && !result.failedRequests.length ? listingFailures + 1 : 0;
      if (listingFailures && listingFailures < 5) nextDelay = Math.min(nextDelay, recoveryRetryDelay(listingFailures));
      publish(actor, { paused: result.pending > 0 && !Number.isFinite(nextDelay) });
      if (Number.isFinite(nextDelay)) timer = setTimeout(() => void pass(), Math.min(2_147_483_647, nextDelay));
    } finally {
      running = false;
      if (wakeRequested && current()) {
        wakeRequested = false;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => void pass(), 250);
      }
    }
  };
  const wake = () => {
    if (!current()) return;
    schedule.clear();
    listingFailures = 0;
    if (running) { wakeRequested = true; return; }
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void pass(), 250 + Math.random() * 1000);
  };
  const requestWake = (resume: boolean) => {
    if (resume) { wake(); return; }
    if (!current()) return;
    if (running) { wakeRequested = true; return; }
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void pass(), 250);
  };
  // Chromebook tab switches fire focus constantly; each wake re-reads every pending receipt.
  // Online recovery, explicit resumes and scheduled retries are not throttled.
  let lastFocusWakeAt = Date.now();
  const focus = () => {
    if (document.visibilityState === 'hidden') return;
    const now = Date.now();
    if (now - lastFocusWakeAt < SAVE_RECOVERY_FOCUS_WAKE_COOLDOWN_MS) return;
    lastFocusWakeAt = now;
    wake();
  };
  window.addEventListener('online', wake);
  window.addEventListener('focus', focus);
  document.addEventListener('visibilitychange', focus);
  wakeListeners.add(requestWake);
  wake();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    wakeListeners.delete(requestWake);
    window.removeEventListener('online', wake);
    window.removeEventListener('focus', focus);
    document.removeEventListener('visibilitychange', focus);
  };
};
