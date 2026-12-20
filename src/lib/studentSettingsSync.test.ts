import assert from 'node:assert/strict';
import test from 'node:test';
import { loadDeviceSession, notifyDeviceSessionRejected } from './deviceSessionClient.js';
import {
  isStudentSettingsSnapshotFresh,
  loadStudentSettingsSnapshot,
  parseStudentSettingsSnapshot,
  shouldLoadFullStudentSettings,
  STUDENT_FOREGROUND_SYNC_COOLDOWN_MS,
  STUDENT_SETTINGS_SYNC_INTERVAL_MS,
  STUDENT_SETTINGS_DEFAULT_SYNC_INTERVAL_MS,
  STUDENT_CLASSWORD_SYNC_INTERVAL_MS,
  STUDENT_SETTINGS_CACHE_KEY,
  storeStudentProfileSnapshot,
  studentSettingsRetryDelay,
  studentSettingsPollInterval,
  studentSettingsBurstDelay,
  studentSettingsInitialDelay,
} from './studentSettingsSync';

test('조회 실패는 간격을 늘리고 서버 대기 시간과 기기별 분산을 유지한다', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 20].map(count => studentSettingsRetryDelay(count, new Error('busy'), () => 0)),
    [5_000, 10_000, 20_000, 40_000, 60_000, 60_000]);
  assert.equal(studentSettingsRetryDelay(5, null, () => 0.5), 66_000);
  assert.equal(studentSettingsRetryDelay(2, Object.assign(new Error('busy'), { retryAfterMs: 120_000 }), () => 0.5), 120_000);
  assert.equal(studentSettingsPollInterval(10_000, () => 0), 10_000);
  assert.equal(studentSettingsPollInterval(10_000, () => 0.5), 11_000);
  assert.equal(studentSettingsPollInterval(2_000, () => 0.5), 2_200);
});

test('student settings only reload fully when the shared timestamp changes', () => {
  assert.equal(shouldLoadFullStudentSettings(null, '2026-08-10T00:00:00.000Z'), true);
  assert.equal(shouldLoadFullStudentSettings('2026-08-10T00:00:00.000Z', '2026-08-10T00:00:00.000Z'), false);
  assert.equal(shouldLoadFullStudentSettings('2026-08-10T00:00:00.000Z', '2026-08-10T00:01:00.000Z'), true);
});

test('동시 접속 분산은 학생별 순서와 탭별 편차를 유지하며 2초 이내다', () => {
  const delays = Array.from({ length: 24 }, (_, index) => studentSettingsBurstDelay(index + 1, () => 0));
  assert.equal(delays[0], 0);
  assert.equal(delays[23], 1_725);
  assert.ok(delays.every((delay, index) => index === 0 || delay > delays[index - 1]));
  assert.equal(studentSettingsBurstDelay(24, () => 1), 1_975);
  assert.equal(studentSettingsBurstDelay(1, () => 0.5), 125);
});

test('학생 최초 조회는 교사 즉시 조회를 위해 250ms 뒤부터 2.1초 이내로 분산한다', () => {
  const delays = Array.from({ length: 23 }, (_, index) => studentSettingsInitialDelay(index + 1, () => 0));
  assert.equal(delays[0], 250);
  assert.equal(delays[22], 1900);
  assert.equal(studentSettingsInitialDelay(24, () => 1), 2025);
});

test('경매는 2초, 일반 상점과 개요는 DB 부하를 줄이려 20초 간격으로 공유 변경을 확인한다', () => {
  assert.equal(STUDENT_SETTINGS_SYNC_INTERVAL_MS.overview, 20_000);
  assert.equal(STUDENT_SETTINGS_SYNC_INTERVAL_MS.store, 20_000);
  assert.equal(STUDENT_SETTINGS_SYNC_INTERVAL_MS['store-auction'], 2_000);
  assert.equal(STUDENT_SETTINGS_SYNC_INTERVAL_MS.emotions, undefined);
  assert.equal(STUDENT_SETTINGS_SYNC_INTERVAL_MS.missions, undefined);
  assert.equal(STUDENT_FOREGROUND_SYNC_COOLDOWN_MS, 2_000);
  assert.equal(STUDENT_SETTINGS_DEFAULT_SYNC_INTERVAL_MS, 20_000);
  assert.equal(STUDENT_CLASSWORD_SYNC_INTERVAL_MS, 15_000);
});

test('프로필 저장보다 늦게 도착한 과거 조회는 거부하고 같은 버전과 이후 변경은 반영한다', () => {
  const savedAt = '2026-09-05T10:00:01.001Z';
  assert.equal(isStudentSettingsSnapshotFresh('2026-09-05T10:00:01.000Z', savedAt), false);
  assert.equal(isStudentSettingsSnapshotFresh(savedAt, savedAt), true);
  assert.equal(isStudentSettingsSnapshotFresh('2026-09-05T10:00:01.002Z', savedAt), true);
  assert.equal(isStudentSettingsSnapshotFresh(undefined, savedAt), false);
  assert.equal(isStudentSettingsSnapshotFresh('invalid', savedAt), false);
  assert.equal(isStudentSettingsSnapshotFresh(savedAt, null), true);
  assert.equal(isStudentSettingsSnapshotFresh('2026-09-05T10:00:01.001001Z', '2026-09-05T10:00:01.001002Z'), false);
  assert.equal(isStudentSettingsSnapshotFresh('2026-09-05T10:00:01.001003Z', '2026-09-05T10:00:01.001002Z'), true);
});

test('프로필 저장은 재입장 캐시도 갱신하되 전체 동기화 시각과 다른 영역은 유지한다', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const stored = new Map<string, string>([[STUDENT_SETTINGS_CACHE_KEY, JSON.stringify({
    studentNumber: 1, updatedAt: '2026-09-05T10:00:00.000Z',
    value: { auctionBids: { first: { bidder: 1, amount: 20 } }, studentLife: { failureProfileAssignments: { 1: 'old' } } },
  })]]);
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    localStorage: { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => stored.set(key, value) },
  } });
  try {
    const life = { failureProfileAssignments: { 1: 'new', 2: 'unchanged' } };
    assert.equal(storeStudentProfileSnapshot(2, life), false);
    assert.equal(storeStudentProfileSnapshot(1, life), true);
    const cached = loadStudentSettingsSnapshot(1);
    assert.deepEqual(cached?.value.studentLife, life);
    assert.deepEqual(cached?.value.auctionBids, { first: { bidder: 1, amount: 20 } });
    assert.equal(cached?.updatedAt, '2026-09-05T10:00:00.000Z');
    assert.equal(shouldLoadFullStudentSettings(cached?.updatedAt ?? null, '2026-09-05T10:00:01.000Z'), true);
    stored.set(STUDENT_SETTINGS_CACHE_KEY, 'broken json');
    assert.equal(storeStudentProfileSnapshot(1, life), false);
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('학생 설정 스냅샷은 같은 학생 번호에서만 재사용한다', () => {
  const stored = JSON.stringify({
    studentNumber: 7,
    updatedAt: '2026-08-10T00:00:00.000Z',
    value: { currencyBalances: { 7: 145 } },
  });

  assert.equal(parseStudentSettingsSnapshot(stored, 8), null);
  assert.deepEqual(parseStudentSettingsSnapshot(stored, 7), {
    studentNumber: 7,
    updatedAt: '2026-08-10T00:00:00.000Z',
    value: { currencyBalances: { 7: 145 } },
  });
});

test('잘못된 캐시 날짜와 브라우저 저장소 접근 실패는 서버 조회를 막지 않는다', () => {
  assert.equal(parseStudentSettingsSnapshot(JSON.stringify({ studentNumber: 24, updatedAt: 'invalid', value: {} }), 24), null);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    localStorage: { getItem: () => { throw new Error('Storage unavailable'); } },
  } });
  try {
    assert.equal(loadStudentSettingsSnapshot(24), null);
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('인증과 화면 준비 시간은 교사 우선 대기에서만 빼고 학생별 분산은 보존한다', () => {
  assert.deepEqual([0, 400, 900].map(elapsed => elapsed + studentSettingsInitialDelay(12, () => 0, elapsed)),
    [1075, 1225, 1725]);
  for (let student = 1; student <= 23; student++) {
    assert.equal(studentSettingsInitialDelay(student, () => 0.5, 5000), (student - 1) * 75 + 25);
  }
});

test('교사 기기의 학생 화면은 바로 조회하고 등록이 해제되면 다시 분산한다', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => Response.json({ role: 'teacher' });
    await loadDeviceSession();
    assert.equal(studentSettingsInitialDelay(23, () => 1), 0);
    notifyDeviceSessionRejected();
    assert.equal(studentSettingsInitialDelay(23, () => 1), 1950);
    globalThis.fetch = async () => Response.json({ role: 'student', studentNumber: 23 });
    await loadDeviceSession();
    assert.equal(studentSettingsInitialDelay(23, () => 1), 1950);
  } finally {
    notifyDeviceSessionRejected();
    globalThis.fetch = original;
  }
});
