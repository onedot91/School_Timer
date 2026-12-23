import { getStorageAvailability } from './storageAvailability.js';

export const SAVE_FAILURE_FEATURES = {
  settings: '학급 설정', numberBaseball: '숫자 야구', emotion: '감정 구슬', auction: '경매 입찰',
  sudoku: '스도쿠', circleDrawing: '원 그리기', pet: '펫', studentLife: '학생 기록', economy: '고마 거래',
  donation: '기부', announcement: '알림장', classword: 'ㄱㄴㄷ 게임', todayFriend: '오늘의 친구', library: '책장', newspaper: '신문 질문',
} as const;
export type SaveFailureFeature = keyof typeof SAVE_FAILURE_FEATURES;
export const SAVE_FAILURE_CODES = ['network', 'permission', 'conflict', 'server', 'storage', 'response'] as const;
export type SaveFailureCode = typeof SAVE_FAILURE_CODES[number];
export const SAVE_FAILURE_CODE_LABELS: Record<SaveFailureCode, string> = {
  network: '연결 실패', permission: '저장 권한 오류', conflict: '동시 저장 충돌',
  server: '서버 저장 실패', storage: '기기 저장 실패', response: '저장 응답 오류',
};
export type SaveFailureReport = {
  id: string;
  studentNumber: number;
  feature: SaveFailureFeature;
  code: SaveFailureCode;
  occurredAt: string;
  diagnostics?: SaveFailureDiagnostics;
};
export const SAVE_FAILURE_VIEWS = {
  teacher: '교사 화면', overview: '광장', store: '상점', 'store-auction': '경매장',
  'store-bank': '은행', 'store-shop': '고마 상점', 'store-donation': '기부',
  missions: '미션', emotions: '감정 구슬', 'number-baseball': '숫자 야구', sudoku: '스도쿠', 'circle-drawing': '원 그리기',
  classword: 'ㄱㄴㄷ 게임', 'today-friend': '오늘의 친구', mailbox: '우체통', newspaper: '신문 질문',
  library: '도서관', 'library-bookstore': '책방', 'library-bookshelf': '책장', 'library-failure-board': '실패 게시판',
} as const;
export const SAVE_FAILURE_OPERATIONS = ['classword_entry', 'classword_quiz', 'newspaper_submit',
  'deposit', 'withdraw', 'save', 'open_deposit', 'close_deposit', 'claim_deposit', 'borrow', 'repay',
  'transfer', 'buy_item', 'draw_character', 'choose_draw_character', 'select_character', 'claim_halloween_character', 'claim_christmas_character',
  'buy_house', 'select_house', 'buy_custom_house_coupon', 'register_custom_house', 'invest', 'withdraw_investment',
  'settle_investments', 'settle_overdue_loan', 'draw_profile', 'select_profile', 'class_shop_sell', 'class_shop_cancel'] as const;
export type SaveFailureDiagnostics = {
  operation?: typeof SAVE_FAILURE_OPERATIONS[number];
  receiptOutcome?: 'unknown' | 'error' | 'not_attempted';
  receiptErrorCode?: string;
  receiptHttpStatus?: number;
  receiptErrorName?: string;
  errorCode?: string;
  causeCode?: string;
  httpStatus?: number;
  errorName?: string;
  endpoint?: string;
  view?: keyof typeof SAVE_FAILURE_VIEWS;
  online?: boolean;
  requestId?: string;
  buildVersion?: string;
  stage?: 'draft' | 'write' | 'receipt' | 'refresh' | 'recovery';
  retryCount?: number;
  storageBackend?: 'indexedDB' | 'localStorage';
  storageOperation?: 'write' | 'replace' | 'confirm';
  elapsedMs?: number;
};
export const parseSaveFailureDiagnostics = (value: unknown): SaveFailureDiagnostics | undefined => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const result: SaveFailureDiagnostics = {};
  for (const field of ['errorCode', 'causeCode'] as const) {
    const code = Reflect.get(value, field);
    if (typeof code === 'string' && (/^(?:SHARED_|STUDENT_|QUESTION_|LIBRARY_|CLASSWORD_|TODAY_FRIEND_|WEEKLY_MISSIONS?_|DEVICE_|ANNOUNCEMENT_|CLASS_DONATION_|CLASS_SHOP_|LOCAL_|AUCTION_|INVALID_|CROSS_SITE_|RATE_LIMIT_|STORAGE)[A-Z0-9_]{1,64}$/.test(code)
      || code === 'TEACHER_SETTING_CONFLICT' || code === 'RESOURCE_REVISION_CONFLICT')) result[field] = code;
  }
  const operation = Reflect.get(value, 'operation');
  const knownOperation = SAVE_FAILURE_OPERATIONS.find(item => item === operation);
  if (knownOperation) result.operation = knownOperation;
  const receiptOutcome = Reflect.get(value, 'receiptOutcome');
  if (receiptOutcome === 'unknown' || receiptOutcome === 'error' || receiptOutcome === 'not_attempted') result.receiptOutcome = receiptOutcome;
  const receiptCode = Reflect.get(value, 'receiptErrorCode');
  if (typeof receiptCode === 'string' && /^(?:CLASSWORD_|STUDENT_|STORAGE|SHARED_)[A-Z0-9_]{1,64}$/.test(receiptCode)) result.receiptErrorCode = receiptCode;
  const receiptStatus = Reflect.get(value, 'receiptHttpStatus');
  if (Number.isInteger(receiptStatus) && receiptStatus >= 400 && receiptStatus <= 599) result.receiptHttpStatus = receiptStatus;
  const receiptName = Reflect.get(value, 'receiptErrorName');
  if (['Error', 'TypeError', 'TimeoutError', 'AbortError', 'SyntaxError'].includes(receiptName)) result.receiptErrorName = receiptName;
  const status = Reflect.get(value, 'httpStatus');
  if (Number.isInteger(status) && status >= 400 && status <= 599) result.httpStatus = status;
  const errorName = Reflect.get(value, 'errorName');
  if (['Error', 'TypeError', 'TimeoutError', 'AbortError', 'QuotaExceededError', 'SyntaxError', 'SecurityError', 'InvalidStateError', 'UnknownError', 'VersionError', 'NotFoundError', 'DataCloneError', 'ConstraintError', 'TransactionInactiveError'].includes(errorName)) result.errorName = errorName;
  const endpoint = Reflect.get(value, 'endpoint');
  if (['/api/shared-settings', '/api/student-economy', '/api/classword', '/api/today-friend', '/api/newspaper', '/api/class-donation', '/api/announcement-notes', '/api/weekly-mission', '/api/weekly-missions'].includes(endpoint)) result.endpoint = endpoint;
  const view = Reflect.get(value, 'view');
  if (typeof view === 'string' && Object.hasOwn(SAVE_FAILURE_VIEWS, view)) result.view = view as keyof typeof SAVE_FAILURE_VIEWS;
  const online = Reflect.get(value, 'online');
  if (typeof online === 'boolean') result.online = online;
  const requestId = Reflect.get(value, 'requestId');
  if (typeof requestId === 'string' && /^[a-zA-Z0-9:_-]{8,160}$/.test(requestId)) result.requestId = requestId;
  const buildVersion = Reflect.get(value, 'buildVersion');
  if (typeof buildVersion === 'string' && (buildVersion === 'development'
    || (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(buildVersion) && Number.isFinite(Date.parse(buildVersion))))) result.buildVersion = buildVersion;
  const stage = Reflect.get(value, 'stage');
  if (stage === 'draft' || stage === 'write' || stage === 'receipt' || stage === 'refresh' || stage === 'recovery') result.stage = stage;
  const retryCount = Reflect.get(value, 'retryCount');
  if (typeof retryCount === 'number' && Number.isInteger(retryCount) && retryCount >= 0 && retryCount <= 100) result.retryCount = retryCount;
  const storageBackend = Reflect.get(value, 'storageBackend');
  if (storageBackend === 'indexedDB' || storageBackend === 'localStorage') result.storageBackend = storageBackend;
  const storageOperation = Reflect.get(value, 'storageOperation');
  if (storageOperation === 'write' || storageOperation === 'replace' || storageOperation === 'confirm') result.storageOperation = storageOperation;
  const elapsedMs = Reflect.get(value, 'elapsedMs');
  if (typeof elapsedMs === 'number' && Number.isInteger(elapsedMs) && elapsedMs >= 0 && elapsedMs <= 600_000) result.elapsedMs = elapsedMs;
  return Object.keys(result).length > 0 ? result : undefined;
};
export type SaveFailureAlert = SaveFailureReport & { acknowledgedAt: string | null; receivedAt?: string };
export const SAVE_FAILURE_ROW_PREFIX = 'school-timer-save-alert-';
export const SAVE_FAILURE_POLL_MS = 5000;

export const parseSaveFailureReport = (value: unknown): SaveFailureReport | null => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const id = Reflect.get(value, 'id');
  const studentNumber = Reflect.get(value, 'studentNumber');
  const feature = Reflect.get(value, 'feature');
  const code = Reflect.get(value, 'code');
  const occurredAt = Reflect.get(value, 'occurredAt');
  if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{8,80}$/.test(id)
    || typeof studentNumber !== 'number' || !Number.isInteger(studentNumber) || studentNumber < 0 || studentNumber > 23
    || typeof feature !== 'string' || !Object.hasOwn(SAVE_FAILURE_FEATURES, feature)
    || !SAVE_FAILURE_CODES.some((candidate) => candidate === code)
    || typeof occurredAt !== 'string' || occurredAt.length > 32 || !Number.isFinite(Date.parse(occurredAt))) return null;
  const diagnostics = parseSaveFailureDiagnostics(Reflect.get(value, 'diagnostics'));
  return { id, studentNumber, feature: feature as SaveFailureFeature, code: code as SaveFailureCode, occurredAt, ...(diagnostics ? { diagnostics } : {}) };
};

export const parseSaveFailureAlert = (value: unknown): SaveFailureAlert | null => {
  const report = parseSaveFailureReport(value);
  if (!report) return null;
  const acknowledgedAt = Reflect.get(Object(value), 'acknowledgedAt');
  if (acknowledgedAt !== null && (typeof acknowledgedAt !== 'string' || !Number.isFinite(Date.parse(acknowledgedAt)))) return null;
  const receivedAt = Reflect.get(Object(value), 'receivedAt');
  return { ...report, acknowledgedAt, ...(typeof receivedAt === 'string' && Number.isFinite(Date.parse(receivedAt)) ? { receivedAt } : {}) };
};

export const classifySaveFailure = (error: unknown): SaveFailureCode | null => {
  if (getStorageAvailability(error)) return null;
  if (!(error instanceof Error) && !(typeof DOMException !== 'undefined' && error instanceof DOMException)) return null;
  const errorCode = Reflect.get(error, 'code');
  if (typeof errorCode === 'string' && ['QUESTION_CONFLICT', 'QUESTION_WEEK_CHANGED', 'QUESTION_NOT_FOUND', 'QUESTION_REQUEST_REUSED'].includes(errorCode)) return null;
  if (errorCode === 'STUDENT_ECONOMY_CONFIRMATION_REQUIRED' || errorCode === 'CLASSWORD_CONFIRMATION_REQUIRED') return 'response';
  if (Reflect.get(error, 'serverCode') === 'STORAGE_CONFIRMATION_REQUIRED') return 'response';
  if (errorCode === 'CLASSWORD_INITIAL_OCCUPIED' || errorCode === 'CLASSWORD_STUDENT_ALREADY_ENTERED' || errorCode === 'CLASSWORD_ENTRY_CHANGED') return null;
  if (errorCode === 'CLASSWORD_REWARD_LIMIT_EXCEEDED' || errorCode === 'CLASSWORD_REWARD_PENDING') return null;
  if (errorCode === 'CLASSWORD_REWARD_SAVE_FAILED') return 'storage';
  if (errorCode === 'CLASSWORD_REWARD_EVIDENCE_MISMATCH') return 'response';
  const status = Reflect.get(error, 'status') ?? Number(/(?:HTTP_|HTTP )([0-9]{3})/.exec(error.message)?.[1]);
  if (status === 409 && ['AUCTION_ITEM_NOT_REMOVABLE', 'AUCTION_ALREADY_AWARDED', 'AUCTION_BID_CHANGED', 'INSUFFICIENT_CURRENCY_FOR_AUCTION_AWARD']
    .includes(Reflect.get(error, 'serverCode') ?? errorCode ?? error.message)) return null;
  if (status === 401 || status === 403) return 'permission';
  if (status === 409 || error.message === 'SHARED_SETTINGS_CONFLICT') return 'conflict';
  if (status === 408 || status === 429 || status >= 500) return 'server';
  if (error.message === 'STORAGE_SCOPE_VIOLATION' || Reflect.get(error, 'serverCode') === 'STORAGE_SCOPE_VIOLATION' || errorCode === 'STORAGE_SCOPE_VIOLATION') return 'server';
  if (error.name === 'QuotaExceededError' || /LOCAL_SAVE_FAILED|STORAGE/.test(error.message)) return 'storage';
  if (error.name === 'SyntaxError' || /INVALID_RESPONSE|SHARED_SETTINGS_SAVE_UNCONFIRMED/.test(error.message) || (typeof errorCode === 'string' && errorCode.endsWith('_INVALID_RESPONSE'))) return 'response';
  if (error.name === 'TypeError' || error.name === 'TimeoutError' || error.name === 'AbortError' || errorCode === 'LIBRARY_COMPETITION_NETWORK') return 'network';
  return null;
};

export const isDelayedSaveFailure = (alert: SaveFailureAlert): boolean =>
  Boolean(alert.receivedAt && Date.parse(alert.receivedAt) - Date.parse(alert.occurredAt) >= 5 * 60 * 1000);

export const getSaveFailureScopeFeature = (feature: string): SaveFailureFeature => {
  if (feature === 'student.economy' || feature.startsWith('teacher.currency.')) return 'economy';
  if (feature === 'teacher.todayFriend.review') return 'todayFriend';
  if (feature === 'student.auction.bid' || feature.startsWith('teacher.auction.')) return 'auction';
  if (feature.startsWith('student.letter.') || feature.startsWith('student.failure.')) return 'studentLife';
  if (feature.startsWith('student.emotion.')) return 'emotion';
  if (feature.startsWith('student.sudoku.')) return 'sudoku';
  if (feature.startsWith('student.baseball.')) return 'numberBaseball';
  if (feature.startsWith('student.circle.')) return 'circleDrawing';
  if (feature.startsWith('student.pet.')) return 'pet';
  if (feature === 'classword' || feature === 'classword-input' || feature === 'classword-request') return 'classword';
  if (feature === 'todayFriend' || feature === 'today-friend-input') return 'todayFriend';
  if (feature === 'library' || feature === 'library-input' || feature === 'library-placement') return 'library';
  return 'settings';
};

export const groupSaveFailureAlerts = (alerts: readonly SaveFailureAlert[]): SaveFailureAlert[][] => {
  const groups = new Map<string, SaveFailureAlert[]>();
  for (const alert of alerts) {
    const details = alert.diagnostics;
    const key = JSON.stringify([alert.studentNumber, alert.feature, alert.code, details?.errorCode,
      details?.causeCode, details?.httpStatus, details?.endpoint, details?.view, details?.stage,
      details?.online, details?.buildVersion, details?.storageBackend, details?.storageOperation, details?.operation,
      details?.receiptOutcome, details?.receiptErrorCode, details?.receiptHttpStatus, details?.receiptErrorName]);
    const group = groups.get(key);
    if (group) group.push(alert); else groups.set(key, [alert]);
  }
  return [...groups.values()];
};
