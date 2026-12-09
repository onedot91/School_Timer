import assert from 'node:assert/strict';
import test, { afterEach, beforeEach, mock } from 'node:test';

import handler from '../../api/classword.js';
import { getDailyClasswordQuiz } from '../../src/lib/classwordQuiz.js';
import { createDeviceSessionToken } from '../../src/server/deviceSession.js';

// The student classword screen reads its board and quiz in one API call and one database call
// (supabase/classword_student_read.sql), with the separate reads as a fallback until that SQL is applied.
const SESSION_SECRET = 'test-device-session-secret-that-is-at-least-32-characters';
const TODAY = '2026-09-04';
beforeEach(() => mock.timers.enable({ apis: ['Date'], now: new Date(`${TODAY}T01:00:00.000Z`) }));
afterEach(() => mock.timers.reset());

const entry = { id: '00000000-0000-4000-8000-000000000001', round_date: TODAY, initial: 'ㄱ', word: '가방', student_number: 3,
  created_at: '2026-09-04T00:10:00+00:00', updated_at: '2026-09-04T00:10:00+00:00' };
const question = getDailyClasswordQuiz(TODAY);
const completion = (studentNumber: number, questionId = question.id) => ({ quiz_date: TODAY, question_id: questionId, student_number: studentNumber, completed_at: '2026-09-04T00:20:00+00:00' });
const rewardLedger = [{ delta: 7, reason: 'weekly_mission', balance_before: 100, balance_after: 107 }];

const call = async (fetcher: typeof fetch, role: 'student' | 'teacher' = 'student') => {
  const originals = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY, secret: process.env.DEVICE_SESSION_SECRET, fetch: globalThis.fetch };
  process.env.SUPABASE_URL = 'https://school-timer.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test';
  process.env.DEVICE_SESSION_SECRET = SESSION_SECRET;
  globalThis.fetch = fetcher;
  let statusCode = 200, body: unknown;
  const response = { setHeader: () => undefined, status: (code: number) => { statusCode = code; return response; }, json: (value: unknown) => { body = value; } };
  try {
    await handler({ method: 'GET', query: { student: '1', dateKey: TODAY }, headers: {
      cookie: `__Host-school-timer-device=${createDeviceSessionToken(role === 'teacher' ? { role } : { role, studentNumber: 3 }, SESSION_SECRET)}`,
      'sec-fetch-site': 'same-origin',
    } }, response);
  } finally {
    globalThis.fetch = originals.fetch;
    for (const [name, value] of [['SUPABASE_URL', originals.url], ['SUPABASE_SERVICE_ROLE_KEY', originals.key], ['DEVICE_SESSION_SECRET', originals.secret]] as const) {
      if (value === undefined) delete process.env[name]; else process.env[name] = value;
    }
  }
  return { statusCode, body: body as { board: { entries: unknown[]; topic: string }; quiz: Record<string, unknown> } };
};

test('학생 낱말 화면은 한 번의 DB 호출로 낱말판과 퀴즈 상태를 받는다', async () => {
  const urls: string[] = [];
  let sent: unknown;
  const result = await call(async (input, init) => {
    urls.push(String(input));
    sent = JSON.parse(String(init?.body));
    return Response.json({ rounds: [{ round_date: TODAY, topic: '' }], entries: [entry], quizzes: [],
      completions: [completion(5), completion(3, 'another-question'), completion(3)], rewards: [{ reward_amount: 7 }], ledger: rewardLedger });
  });
  assert.deepEqual(urls, ['https://school-timer.supabase.co/rest/v1/rpc/classword_student_read']);
  assert.deepEqual(sent, { p_date: TODAY, p_student: 3 });
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.board.entries.length, 1);
  assert.equal(Reflect.get(result.body.quiz.question as object, 'id'), question.id);
  assert.equal(Object.hasOwn(result.body.quiz.question as object, 'answer'), false, 'Students never receive the answer');
  assert.equal(result.body.quiz.completed, true);
  assert.equal(result.body.quiz.rewardAmount, 7);
});

test('다른 문제의 완료나 장부와 맞지 않는 보상은 완료로 보지 않는다', async () => {
  const otherQuestion = await call(async () => Response.json({ rounds: [], entries: [], quizzes: [],
    completions: [completion(3, 'another-question')], rewards: [{ reward_amount: 7 }], ledger: rewardLedger }));
  assert.equal(otherQuestion.body.quiz.completed, false);
  assert.equal(otherQuestion.body.quiz.rewardAmount, null);
  const unbacked = await call(async () => Response.json({ rounds: [], entries: [], quizzes: [],
    completions: [completion(3)], rewards: [{ reward_amount: 7 }], ledger: [] }));
  assert.equal(unbacked.body.quiz.completed, false);
});

test('교사가 직접 낸 문제는 학생에게 정답 없이 보이고 그 문제의 완료만 센다', async () => {
  const custom = { question_id: 'teacher-2026-09-04', initial_hint: 'ㅂㄹ', meaning: '남을 돕는 마음', answer: '배려',
    written_prefix: '친구를 ', written_suffix: '했다.', spoken_prefix: '친구를 ', spoken_suffix: '했어.' };
  const result = await call(async () => Response.json({ rounds: [], entries: [], quizzes: [custom],
    completions: [completion(3)], rewards: [{ reward_amount: 7 }], ledger: rewardLedger }));
  assert.equal(Reflect.get(result.body.quiz.question as object, 'id'), custom.question_id);
  assert.equal(Object.hasOwn(result.body.quiz.question as object, 'answer'), false);
  assert.equal(result.body.quiz.completed, false, 'A completion of the automatic question does not count');
});

test('DB 함수가 아직 없으면 기존 개별 조회로 같은 응답을 만든다', async () => {
  const paths: string[] = [];
  const result = await call(async (input) => {
    const url = String(input);
    paths.push(url.replace('https://school-timer.supabase.co/rest/v1/', '').split('?')[0]);
    if (url.includes('/rpc/classword_student_read')) return Response.json({ code: 'PGRST202' }, { status: 404 });
    if (url.includes('/classword_rounds?')) return Response.json([]);
    if (url.includes('/classword_entries?')) return Response.json([entry]);
    if (url.includes('/classword_quizzes?')) return Response.json([]);
    if (url.includes('/classword_quiz_completions?')) return Response.json([completion(3)]);
    if (url.includes('/weekly_mission_rewards?')) return Response.json([{ reward_amount: 7 }]);
    if (url.includes('/wallet_ledger?')) return Response.json(rewardLedger);
    return Response.json([], { status: 500 });
  });
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.board.entries.length, 1);
  assert.equal(result.body.quiz.completed, true);
  assert.equal(result.body.quiz.rewardAmount, 7);
  assert.equal(paths[0], 'rpc/classword_student_read');
});

test('DB 시간 초과는 대체 조회 없이 오류로 알린다', async () => {
  let calls = 0;
  const result = await call(async () => { calls += 1; return Response.json({ message: 'canceling statement due to statement timeout' }, { status: 500 }); });
  assert.equal(result.statusCode, 502);
  assert.equal(calls, 1);
});

test('교사는 학생 전용 조회를 쓸 수 없다', async () => {
  let calls = 0;
  const result = await call(async () => { calls += 1; return Response.json({}); }, 'teacher');
  assert.equal(result.statusCode, 403);
  assert.equal(calls, 0);
});
