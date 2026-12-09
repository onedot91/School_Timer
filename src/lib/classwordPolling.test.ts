import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';
import { STUDENT_CLASSWORD_SYNC_INTERVAL_MS, studentSettingsPollInterval, studentSettingsRetryDelay } from './studentSettingsSync';

const source = readFileSync(new URL('../components/student/StudentClasswordPage.tsx', import.meta.url), 'utf8');
const script = ts.transpileModule(source.slice(source.indexOf('  const refresh = useCallback'), source.indexOf('  const submitQuiz =')),
  { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

const harness = (appDataMode = 'production', online = true, random = () => 0) => {
  let now = Date.parse('2026-09-28T09:00:00+09:00'), timerId = 0;
  let today = '2026-09-28';
  const timers = new Map<number, { at: number; interval: number; run: () => void }>();
  const listeners = new Map<string, () => void>();
  const boards: unknown[] = [], quizzes: unknown[] = [], viewRequests = { count: 0 };
  const boardRequests: { resolve: (value: unknown) => void; reject: (error: Error) => void }[] = [];
  const quizRequests: { resolve: (value: unknown) => void; reject: (error: Error) => void }[] = [];
  const navigator = { onLine: online }, document = { visibilityState: 'visible' };
  let cleanup = () => {};
  const events = {
    addEventListener: (name: string, run: () => void) => listeners.set(name, run),
    removeEventListener: (name: string) => listeners.delete(name),
  };
  const schedule = (run: () => void, delay: number, interval = 0) => {
    timers.set(++timerId, { at: now + Math.trunc(delay), interval, run });
    return timerId;
  };
  runInNewContext(script, {
    useCallback: (callback: unknown) => callback,
    useEffect: (run: () => () => void) => { cleanup = run(); },
    window: { ...events, setTimeout: schedule, clearTimeout: (id: number) => timers.delete(id),
      setInterval: (run: () => void, delay: number) => schedule(run, delay, delay), clearInterval: (id: number) => timers.delete(id) },
    document: Object.assign(document, events), navigator,
    Date: { now: () => now, parse: Date.parse }, Math,
    STUDENT_CLASSWORD_SYNC_INTERVAL_MS,
    studentSettingsPollInterval: (interval: number) => studentSettingsPollInterval(interval, random),
    studentSettingsRetryDelay: (failures: number, error: unknown) => studentSettingsRetryDelay(failures, error, random),
    dateKey: today, displayDateKey: today, studentNumber: 1, readOnly: false, appDataMode,
    getKoreanDateKey: () => today,
    readGenerationRef: { current: 0 }, boardReadSequenceRef: { current: 0 }, quizReadSequenceRef: { current: 0 },
    completionCountRef: { current: 0 },
    loadClasswordBoard: () => new Promise((resolve, reject) => boardRequests.push({ resolve, reject })),
    // One request carries both halves; each half settles through boardRequests/quizRequests.
    loadClasswordStudentView: () => {
      viewRequests.count += 1;
      return Promise.all([
        new Promise((resolve, reject) => boardRequests.push({ resolve, reject })),
        new Promise((resolve, reject) => quizRequests.push({ resolve, reject })),
      ]).then(([board, quiz]) => ({ board, quiz }));
    },
    setBoard: (value: unknown) => boards.push(value), setQuizState: (value: unknown) => quizzes.push(value),
    setLoading: () => {}, setQuizLoading: () => {}, setFeedback: () => {}, setQuizLoadError: () => {},
    setDateKey: (value: string) => { today = value; },
    getErrorMessage: () => '조회 실패', playClasswordSound: async () => {}, CLASSWORD_LOCAL_CHANGE_EVENT: 'local-change',
  });
  const flush = () => new Promise<void>(resolve => setImmediate(resolve));
  const advance = async (ms: number) => {
    const until = now + ms;
    while (true) {
      const next = [...timers].filter(([, timer]) => timer.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      const [id, timer] = next;
      now = timer.at;
      if (timer.interval) timer.at += timer.interval;
      else timers.delete(id);
      timer.run();
      await flush();
    }
    now = until;
    await flush();
  };
  const settle = async (index: number) => {
    boardRequests[index].resolve({ dateKey: today, entries: [] });
    quizRequests[index].resolve({ dateKey: today });
    await flush();
  };
  return { advance, settle, flush, viewRequests, boardRequests, quizRequests, boards, quizzes, navigator, document, timers, listeners,
    event: (name: string) => listeners.get(name)?.(), cleanup: () => cleanup() };
};

test('8초 조회 중 폴링·포커스가 요청을 겹치거나 정상 응답을 무효화하지 않는다', async () => {
  const h = harness();
  await h.advance(8_000);
  h.event('focus');
  h.event('visibilitychange');
  assert.equal(h.boardRequests.length, 1);
  assert.equal(h.quizRequests.length, 1);
  assert.equal(h.viewRequests.count, 1, 'Board and quiz arrive in one request');
  await h.settle(0);
  assert.equal(h.boards.length, 1);
  assert.equal(h.quizzes.length, 1);
  await h.advance(14_999);
  assert.equal(h.boardRequests.length, 1, 'Successful reads wait 15 seconds to spare the database');
  await h.advance(1);
  assert.equal(h.boardRequests.length, 2);
  h.cleanup();
});

test('실패 시 5초·10초로 물러나고 포커스 반복이 재시도 대기를 우회하지 않는다', async () => {
  const h = harness();
  for (let index = 0; index < 2; index++) {
    h.boardRequests[index].reject(new Error('synthetic failure'));
    h.quizRequests[index].resolve({ dateKey: '2026-09-28' });
    await h.flush();
    h.event('focus');
    h.event('online');
    await h.advance((index + 1) * 5_000 - 1);
    assert.equal(h.boardRequests.length, index + 1);
    await h.advance(1);
    assert.equal(h.boardRequests.length, index + 2);
  }
  await h.settle(2);
  await h.advance(15_000);
  assert.equal(h.boardRequests.length, 4, 'Successful read resets the backoff');
  h.cleanup();
});

test('Retry-After를 지키면서 저장 알림은 최신 조회를 즉시 시작한다', async () => {
  const h = harness();
  h.boardRequests[0].reject(Object.assign(new Error('synthetic throttle'), { retryAfterMs: 30_000 }));
  h.quizRequests[0].resolve({ dateKey: '2026-09-28' });
  await h.flush();
  await h.advance(29_999);
  assert.equal(h.boardRequests.length, 1);
  h.event('local-change');
  assert.equal(h.boardRequests.length, 2);
  await h.settle(1);
  await h.advance(1);
  assert.equal(h.boardRequests.length, 2, 'Old retry timer is cleared');
  h.cleanup();
});

test('소수점 지터를 브라우저 타이머가 버려도 실패 후 폴링이 멈추지 않는다', async () => {
  const h = harness('production', true, () => 0.123456);
  h.boardRequests[0].reject(new Error('synthetic failure'));
  h.quizRequests[0].resolve({ dateKey: '2026-09-28' });
  await h.flush();
  await h.advance(5_124);
  assert.equal(h.boardRequests.length, 2);
  h.cleanup();
});

test('조회 중 저장 알림은 완료 후 한 번 새로 조회하며 화면 종료 뒤 응답은 적용하지 않는다', async () => {
  const h = harness();
  h.event('local-change');
  h.event('local-change');
  assert.equal(h.boardRequests.length, 1);
  await h.settle(0);
  assert.equal(h.boardRequests.length, 2);
  assert.equal(h.quizRequests.length, 2);
  h.cleanup();
  await h.settle(1);
  assert.equal(h.boards.length, 1);
  assert.equal(h.quizzes.length, 1);
  assert.equal(h.timers.size, 0);
  assert.equal(h.listeners.size, 0);
});

test('오프라인·숨겨진 화면에서는 폴링을 멈추고 복귀하면 실패 후에도 조회를 재개한다', async () => {
  const h = harness();
  h.boardRequests[0].reject(new TypeError('synthetic network failure'));
  h.quizRequests[0].reject(new TypeError('synthetic network failure'));
  await h.flush();
  h.navigator.onLine = false;
  await h.advance(10_000);
  h.event('focus');
  assert.equal(h.boardRequests.length, 1);
  h.navigator.onLine = true;
  h.document.visibilityState = 'hidden';
  h.event('online');
  assert.equal(h.boardRequests.length, 1);
  h.document.visibilityState = 'visible';
  h.event('visibilitychange');
  assert.equal(h.boardRequests.length, 2);
  await h.settle(1);
  h.cleanup();
});

test('연습 모드는 인터넷 연결 없이 로컬 낱말판을 읽는다', async () => {
  const h = harness('mock', false);
  assert.equal(h.boardRequests.length, 1);
  await h.settle(0);
  assert.equal(h.boards.length, 1);
  await h.advance(3_000);
  assert.equal(h.boardRequests.length, 2);
  h.cleanup();
});
