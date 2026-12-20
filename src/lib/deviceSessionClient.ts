export type BrowserDeviceSession =
  | { readonly role: 'teacher' }
  | { readonly role: 'student'; readonly studentNumber: number };

export const deviceSessionMatchesEntry = (
  session: BrowserDeviceSession | null,
  entryNumber: number,
) => (
  session?.role === 'teacher'
  || (session?.role === 'student' && session.studentNumber === entryNumber)
);

const parseSession = (value: unknown): BrowserDeviceSession | null => {
  if (!value || typeof value !== 'object') return null;
  const role = Reflect.get(value, 'role');
  if (role === 'teacher') return { role };
  const studentNumber = Reflect.get(value, 'studentNumber');
  if (
    role === 'student'
    && Number.isInteger(studentNumber)
    && studentNumber >= 1
    && studentNumber <= 24
  ) {
    return { role, studentNumber };
  }
  return null;
};

export class DeviceSessionRequestError extends Error {
  constructor(readonly status: number, readonly code: string | null, readonly retryAfter: string | null = null) {
    super(`DEVICE_SESSION_HTTP_${status}${code ? `_${code}` : ''}`);
  }
}

const readErrorCode = async (response: Response) => {
  try {
    const body: unknown = await response.json();
    const code = body && typeof body === 'object' ? Reflect.get(body, 'error') : null;
    return typeof code === 'string' ? code : null;
  } catch (error) {
    if (error instanceof Error) return null;
    throw error;
  }
};

const requestSession = async (init?: RequestInit) => {
  const response = await fetch('/api/device-session', {
    credentials: 'same-origin',
    cache: 'no-store',
    ...init,
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new DeviceSessionRequestError(response.status, await readErrorCode(response), response.headers.get('Retry-After'));
  if (response.status === 204) return null;
  return parseSession(await response.json());
};

export const DEVICE_SESSION_READ_TIMEOUT_MS = 15_000;

export const DEVICE_SESSION_MUTATION_TIMEOUT_MS = 15_000;

// Scheduling hint only. API authorization always uses the signed cookie.
let teacherDeviceForScheduling = false;
export const isTeacherDeviceForScheduling = () => teacherDeviceForScheduling;

const requestSessionWithTimeout = async (init: RequestInit = {}, timeoutMs = DEVICE_SESSION_READ_TIMEOUT_MS) => {
  const signal = init.signal;
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) controller.abort();
  const timeout = setTimeout(abort, timeoutMs);
  try {
    const session = await requestSession({ ...init, signal: controller.signal });
    if (!controller.signal.aborted) teacherDeviceForScheduling = session?.role === 'teacher';
    return session;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
};

export const loadDeviceSession = async (signal?: AbortSignal) => {
  try {
    return await requestSessionWithTimeout({ signal });
  } catch (error) {
    const transient = error instanceof TypeError || (error instanceof DeviceSessionRequestError
      && [502, 503, 504].includes(error.status) && !error.retryAfter);
    const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
    if (!transient || signal?.aborted || offline()) throw error;
    await new Promise<void>(resolve => {
      const finish = () => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', finish);
        resolve();
      };
      const timer = setTimeout(finish, 250 + Math.random() * 1_000);
      signal?.addEventListener('abort', finish, { once: true });
    });
    signal?.throwIfAborted();
    if (offline()) throw error;
    return requestSessionWithTimeout({ signal });
  }
};

export const registerDeviceSession = (entryNumber: number, registrationKey?: string) => requestSessionWithTimeout({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ entryNumber, registrationKey }),
}, DEVICE_SESSION_MUTATION_TIMEOUT_MS);

export const clearDeviceSession = () => requestSessionWithTimeout({ method: 'DELETE' }, DEVICE_SESSION_MUTATION_TIMEOUT_MS);

export const DEVICE_SESSION_REJECTED_EVENT = 'school-timer-device-session-rejected';

/** A 401 from any API means this tab's cookie no longer authorizes the device. */
export const notifyDeviceSessionRejected = () => {
  teacherDeviceForScheduling = false;
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  window.dispatchEvent(new Event(DEVICE_SESSION_REJECTED_EVENT));
};
