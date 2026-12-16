import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadStudentTodayFriendMission } from './todayFriendClient';

test('주말에는 저장소나 서버를 조회하지 않고 미션 없음으로 반환한다', async () => {
  assert.equal(await loadStudentTodayFriendMission(1, '2026-09-05'), null);
  assert.equal(await loadStudentTodayFriendMission(1, '2026-09-06'), null);
});

test('테스트 학생은 평일에도 오늘의 친구 미션을 받지 않는다', async () => {
  assert.equal(await loadStudentTodayFriendMission(24, '2026-09-04'), null);
});

test('금요일과 다음 월요일에는 해당 날짜의 미션을 정상적으로 준비한다', async () => {
  const memory = new Map<string, string>();
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => memory.set(key, value),
    } },
  });
  try {
    for (const dateKey of ['2026-09-04', '2026-09-07']) {
      const mission = await loadStudentTodayFriendMission(1, dateKey);
      assert.ok(mission);
      assert.equal(mission.dateKey, dateKey);
      assert.equal(mission.studentNumber, 1);
      assert.notEqual(mission.partnerNumber, 1);
    }
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('오늘의 친구 조회는 일시적 서버 오류만 한 번 더 확인한다', async (t) => {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: false, envDir: false, logLevel: 'silent', server: { middlewareMode: true, watch: null },
    define: { 'import.meta.env.PROD': 'true', 'import.meta.env.DEV': 'false' },
  });
  t.after(() => server.close());
  const client = await server.ssrLoadModule('/src/lib/todayFriendClient.ts') as typeof import('./todayFriendClient.js');
  const dateKey = '2026-12-16';
  let calls = 0;
  let status = 500;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    if (calls === 2 && status === 500) return Response.json({ dateKey, studentNumber: 1, partnerNumber: 2, genre: 'interview', question: null, submission: null });
    return Response.json({ error: 'TODAY_FRIEND_REQUEST_FAILED' }, { status });
  });
  assert.equal((await client.loadStudentTodayFriendMission(1, dateKey))?.partnerNumber, 2);
  assert.equal(calls, 2);
  for (status of [403, 429, 502]) {
    calls = 0;
    await assert.rejects(client.loadStudentTodayFriendMission(1, dateKey), { status });
    assert.equal(calls, status === 502 ? 2 : 1);
  }
});
