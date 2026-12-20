import assert from 'node:assert/strict';
import test from 'node:test';

import handler from '../../api/shared-settings.js';
import { createStorageV2Fixture } from './storageV2Fixture.js';
import studentEconomyHandler from '../../api/student-economy.js';
import { claimDailyEmotionRewardInSettings, claimNumberBaseballRewardInSettings, claimWeeklyEmotionRewardInSettings, claimSudokuRewardInSettings, normalizeCurrencyBalances, normalizeCurrencyHistory, normalizeAuctionAwards, AUCTION_ITEM_IDS } from '../../src/lib/currency.js';
import { normalizeStudentPetStates } from '../../src/lib/studentPet.js';
import { appendNumberBaseballAttempt, createNumberBaseballAnswer, createNumberBaseballProgressEntry, getNumberBaseballGameId } from '../../src/lib/numberBaseball.js';
import { createStudentEmotionEntry, upsertStudentEmotionEntry } from '../../src/lib/studentEmotion.js';
import { createDeviceSessionToken } from '../../src/server/deviceSession.js';
import { createLibraryCompetition } from '../../src/lib/libraryCompetition.js';

const SESSION_SECRET = 'test-device-session-secret-that-is-at-least-32-characters';
let environmentSequence = 0;
const createResponse = () => {
  let statusCode = 200;
  let body: unknown;
  const response = {
    setHeader: () => undefined,
    status: (code: number) => { statusCode = code; return response; },
    json: (value: unknown) => { body = value; },
  };
  return { response, result: () => ({ statusCode, body }) };
};

const withEnvironment = async (run: () => Promise<void>) => {
  const originals = {
    url: process.env.SUPABASE_URL,
    key: process.env.SUPABASE_SERVICE_ROLE_KEY,
    secret: process.env.DEVICE_SESSION_SECRET,
  };
  environmentSequence += 1;
  process.env.SUPABASE_URL = `https://school-timer-${environmentSequence}.supabase.co`;
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test';
  process.env.DEVICE_SESSION_SECRET = SESSION_SECRET;
  try {
    await run();
  } finally {
    if (originals.url === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originals.url;
    if (originals.key === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = originals.key;
    if (originals.secret === undefined) delete process.env.DEVICE_SESSION_SECRET;
    else process.env.DEVICE_SESSION_SECRET = originals.secret;
  }
};

const studentHeaders = (studentNumber: number) => ({
  cookie: `__Host-school-timer-device=${createDeviceSessionToken({ role: 'student', studentNumber }, SESSION_SECRET)}`,
  'sec-fetch-site': 'same-origin',
  'x-storage-projection': '1',
});

const teacherHeaders = () => ({
  cookie: `__Host-school-timer-device=${createDeviceSessionToken({ role: 'teacher' }, SESSION_SECRET)}`,
  'sec-fetch-site': 'same-origin',
  'x-storage-projection': '1',
});

test('scoped polling derives its scope from the session and preserves the teacher and disabled fallback', async () => {
  await withEnvironment(async () => {
    const previousProtocol = process.env.STORAGE_PROTOCOL_VERSION;
    const previousPolling = process.env.STORAGE_SCOPED_POLLING;
    const originalFetch = globalThis.fetch;
    process.env.STORAGE_PROTOCOL_VERSION = '2';
    process.env.STORAGE_SCOPED_POLLING = '1';
    const requests: string[] = [];
    globalThis.fetch = async (input, init) => {
      requests.push(String(input));
      if (String(input).endsWith('/storage_load_updated_at')) return Response.json('2026-09-16T00:00:00Z');
      if (String(input).endsWith('/storage_load_read_marker')) return Response.json({ updatedAt: '2026-09-16T00:00:00Z', readMarker: 'c'.repeat(32) });
      assert.ok(String(input).endsWith('/storage_load_scope_metadata'));
      const body = JSON.parse(String(init?.body));
      assert.deepEqual(body.p_scope.wallets, [7]);
      assert.deepEqual(body.p_scope.writeResources, []);
      assert.ok(body.p_scope.resources.some((selector: { path: string; mail?: { actor: number } }) => selector.path === '/studentLife/letters' && selector.mail?.actor === 7));
      assert.ok(!body.p_scope.resources.some((selector: { path: string }) => selector.path === '/studentLife'));
      return Response.json({ updatedAt: '2026-09-16T00:00:00Z', readVersion: 'a'.repeat(32) });
    };
    try {
      const student = createResponse();
      await handler({ method: 'GET', headers: studentHeaders(7), query: { metadata: '1', scoped: '1', studentNumber: '8' } }, student.response);
      assert.equal(student.result().statusCode, 200);
      assert.equal(Reflect.get(student.result().body as object, 'readVersion'), 'a'.repeat(32));
      const cheapStart = requests.length;
      const unchanged = createResponse();
      await handler({ method: 'GET', headers: studentHeaders(7), query: {
        metadata: '1', scoped: '1', knownReadMarker: 'c'.repeat(32),
      } }, unchanged.response);
      assert.deepEqual(unchanged.result().body, { updatedAt: '2026-09-16T00:00:00Z', readMarker: 'c'.repeat(32), unchanged: true });
      assert.deepEqual(requests.slice(cheapStart).map(url => url.split('/').at(-1)), ['storage_load_read_marker']);
      const changedStart = requests.length;
      const changed = createResponse();
      await handler({ method: 'GET', headers: studentHeaders(7), query: {
        metadata: '1', scoped: '1', knownReadMarker: 'd'.repeat(32), studentNumber: '8',
      } }, changed.response);
      assert.equal(Reflect.get(changed.result().body as object, 'readVersion'), 'a'.repeat(32));
      assert.deepEqual(requests.slice(changedStart).map(url => url.split('/').at(-1)), ['storage_load_read_marker', 'storage_load_scope_metadata']);
      const invalidStart = requests.length;
      await handler({ method: 'GET', headers: studentHeaders(7), query: {
        metadata: '1', scoped: '1', knownReadMarker: 'invalid',
      } }, createResponse().response);
      assert.deepEqual(requests.slice(invalidStart).map(url => url.split('/').at(-1)), ['storage_load_scope_metadata']);
      const teacher = createResponse();
      await handler({ method: 'GET', headers: teacherHeaders(), query: { metadata: '1', scoped: '1' } }, teacher.response);
      assert.equal(teacher.result().statusCode, 200);
      assert.ok(requests.at(-1)?.endsWith('/storage_load_updated_at'));
      delete process.env.STORAGE_SCOPED_POLLING;
      await handler({ method: 'GET', headers: studentHeaders(7), query: { metadata: '1', scoped: '1' } }, createResponse().response);
      assert.ok(requests.at(-1)?.endsWith('/storage_load_updated_at'));
      const count = requests.length;
      const anonymous = createResponse();
      await handler({ method: 'GET', query: { metadata: '1', scoped: '1' } }, anonymous.response);
      assert.equal(anonymous.result().statusCode, 401);
      assert.equal(requests.length, count);
    } finally {
      globalThis.fetch = originalFetch;
      if (previousProtocol === undefined) delete process.env.STORAGE_PROTOCOL_VERSION; else process.env.STORAGE_PROTOCOL_VERSION = previousProtocol;
      if (previousPolling === undefined) delete process.env.STORAGE_SCOPED_POLLING; else process.env.STORAGE_SCOPED_POLLING = previousPolling;
    }
  });
});

test('combined scoped polling uses one RPC for idle and busy students and preserves fallback routes', async () => {
  await withEnvironment(async () => {
    const previousProtocol = process.env.STORAGE_PROTOCOL_VERSION;
    const previousPolling = process.env.STORAGE_SCOPED_POLLING;
    const originalFetch = globalThis.fetch;
    process.env.STORAGE_PROTOCOL_VERSION = '2';
    process.env.STORAGE_SCOPED_POLLING = '2';
    const updatedAt = '2026-10-06T00:00:00Z';
    const readMarker = 'c'.repeat(32);
    const readVersion = 'a'.repeat(32);
    const requests: { rpc: string | undefined; payload: Record<string, unknown> }[] = [];
    globalThis.fetch = async (input, init) => {
      const rpc = String(input).split('/').at(-1);
      const payload = JSON.parse(String(init?.body));
      requests.push({ rpc, payload });
      if (rpc === 'storage_load_updated_at') return Response.json(updatedAt);
      assert.equal(rpc, 'storage_poll_scope');
      assert.deepEqual(payload.p_scope.wallets, [7]);
      assert.deepEqual(payload.p_scope.writeResources, []);
      assert.ok(payload.p_scope.resources.some((selector: { path: string; mail?: { actor: number } }) => selector.path === '/studentLife/letters' && selector.mail?.actor === 7));
      return Response.json(payload.p_known_read_marker === readMarker
        ? { updatedAt, readMarker, unchanged: true } : { updatedAt, readMarker, readVersion });
    };
    try {
      for (const knownReadMarker of [readMarker, 'd'.repeat(32), 'invalid', undefined, [readMarker]]) {
        const start = requests.length;
        const capture = createResponse();
        await handler({ method: 'GET', headers: studentHeaders(7), query: {
          metadata: '1', scoped: '1', studentNumber: '8', knownReadMarker,
        } }, capture.response);
        assert.equal(capture.result().statusCode, 200);
        assert.deepEqual(capture.result().body, knownReadMarker === readMarker
          ? { updatedAt, readMarker, unchanged: true } : { updatedAt, readMarker, readVersion });
        assert.deepEqual(requests.slice(start).map(request => request.rpc), ['storage_poll_scope']);
        assert.equal(requests.at(-1)?.payload.p_known_read_marker,
          typeof knownReadMarker === 'string' && /^[a-f0-9]{32}$/.test(knownReadMarker) ? knownReadMarker : null);
      }
      for (const headers of [teacherHeaders(), studentHeaders(24)]) {
        const capture = createResponse();
        await handler({ method: 'GET', headers, query: { metadata: '1', scoped: '1' } }, capture.response);
        assert.deepEqual(capture.result(), { statusCode: 200, body: { updatedAt } });
        assert.equal(requests.at(-1)?.rpc, 'storage_load_updated_at');
      }
      const count = requests.length;
      const anonymous = createResponse();
      await handler({ method: 'GET', query: { metadata: '1', scoped: '1' } }, anonymous.response);
      assert.equal(anonymous.result().statusCode, 401);
      assert.equal(requests.length, count);
    } finally {
      globalThis.fetch = originalFetch;
      if (previousProtocol === undefined) delete process.env.STORAGE_PROTOCOL_VERSION; else process.env.STORAGE_PROTOCOL_VERSION = previousProtocol;
      if (previousPolling === undefined) delete process.env.STORAGE_SCOPED_POLLING; else process.env.STORAGE_SCOPED_POLLING = previousPolling;
    }
  });
});

test('combined scoped polling rejects malformed, mismatched and failed upstream results without fallback', async () => {
  await withEnvironment(async () => {
    const previousProtocol = process.env.STORAGE_PROTOCOL_VERSION;
    const previousPolling = process.env.STORAGE_SCOPED_POLLING;
    const originalFetch = globalThis.fetch;
    process.env.STORAGE_PROTOCOL_VERSION = '2';
    process.env.STORAGE_SCOPED_POLLING = '2';
    const base = { updatedAt: '2026-10-06T00:00:00Z', readMarker: 'c'.repeat(32) };
    const log = test.mock.method(console, 'error', () => undefined);
    try {
      const failures = [
        () => Response.json(null),
        () => Response.json({ ...base, updatedAt: 'invalid', readVersion: 'a'.repeat(32) }),
        () => Response.json({ ...base, readMarker: 'invalid', readVersion: 'a'.repeat(32) }),
        () => Response.json(base),
        () => Response.json({ ...base, readVersion: 'invalid' }),
        () => Response.json({ ...base, unchanged: true }),
        () => Response.json({ ...base, readMarker: 'd'.repeat(32), unchanged: true, readVersion: 'a'.repeat(32) }),
        () => Response.json({ ...base, unchanged: false, readVersion: 'a'.repeat(32) }),
        () => Response.json({ code: '40001' }, { status: 503 }),
        () => { throw new TypeError('network failure'); },
      ];
      for (const failure of failures) {
        let calls = 0;
        globalThis.fetch = async (input) => {
          calls += 1;
          assert.ok(String(input).endsWith('/storage_poll_scope'));
          return failure();
        };
        const capture = createResponse();
        await handler({ method: 'GET', headers: studentHeaders(7), query: {
          metadata: '1', scoped: '1', knownReadMarker: 'd'.repeat(32),
        } }, capture.response);
        assert.deepEqual(capture.result(), { statusCode: 502, body: { error: 'SHARED_SETTINGS_READ_FAILED' } });
        assert.equal(calls, 1);
      }
    } finally {
      log.mock.restore();
      globalThis.fetch = originalFetch;
      if (previousProtocol === undefined) delete process.env.STORAGE_PROTOCOL_VERSION; else process.env.STORAGE_PROTOCOL_VERSION = previousProtocol;
      if (previousPolling === undefined) delete process.env.STORAGE_SCOPED_POLLING; else process.env.STORAGE_SCOPED_POLLING = previousPolling;
    }
  });
});

test('숫자 야구는 학생 범위 데이터로 완료와 보상을 저장하고 다른 학생 기록을 보존한다', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const createdAt = '2026-09-07T00:00:00.000Z';
    const otherHistory = [{
      id: 'other-reward', studentNumber: 8, before: 100, after: 140,
      delta: 40, reason: 'manual', createdAt,
    }];
    const gameId = getNumberBaseballGameId(7, '2026-37');
    const entry = appendNumberBaseballAttempt(
      createNumberBaseballProgressEntry(gameId),
      createNumberBaseballAnswer(7, '2026-37'),
      createNumberBaseballAnswer(7, '2026-37'),
      createdAt,
    );
    assert.ok(entry);
    const previous = {
      currencyBalances: { 7: 100, 8: 140 },
      currencyHistory: { 7: [], 8: otherHistory },
      studentNumberBaseball: {},
    };
    let savedValue: unknown;
    globalThis.fetch = async (_input, init) => {
      if (init?.method === 'PATCH') {
        savedValue = JSON.parse(String(init.body)).value;
        return Response.json([{ id: 'school-timer-main' }]);
      }
      return Response.json([{ id: 'school-timer-main', value: previous, updated_at: createdAt }]);
    };
    try {
      const reward = claimNumberBaseballRewardInSettings({
        currencyBalances: { 7: 100 }, currencyHistory: { 7: [] }, studentNumberBaseball: {},
      }, 7, gameId, 20, createdAt);
      const { response, result } = createResponse();
      await handler({
        method: 'PUT', headers: studentHeaders(7),
        body: {
          value: { ...reward.value, studentNumberBaseball: { '7:2026-37': entry } },
          expectedUpdatedAt: createdAt,
        },
      }, response);
      assert.equal(result().statusCode, 200);
      assert.deepEqual(savedValue, {
        ...previous,
        currencyBalances: { 7: 120, 8: 140 },
        currencyHistory: { 7: reward.history['7'], 8: otherHistory },
        studentNumberBaseball: { '7:2026-37': entry },
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

for (const weekComplete of [false, true]) {
  test(`감정 구슬은 학생 범위에서 기록과 ${weekComplete ? '주간' : '일일'} 보상을 저장하고 재시도해도 중복 지급하지 않는다`, async () => {
    await withEnvironment(async () => {
      const originalFetch = globalThis.fetch;
      const dates = ['2026-09-07', '2026-09-08', '2026-09-09', '2026-09-10', '2026-09-11'];
      const dateKey = weekComplete ? dates[4] : dates[0];
      const createdAt = `${dateKey}T03:00:00.000Z`;
      const entries = (weekComplete ? dates : [dateKey]).map((date) => (
        createStudentEmotionEntry(7, 'happy', '연습 기록', new Date(`${date}T03:00:00.000Z`))
      ));
      const entry = entries.at(-1);
      assert.ok(entry);
      const otherEntry = createStudentEmotionEntry(8, 'calm', '다른 학생 기록', new Date(createdAt));
      const previous = {
        currencyBalances: { 7: 100, 8: 145 },
        currencyHistory: { 7: [], 8: [{ id: 'preserve-other-history' }] },
        studentEmotionHistory: { 7: entries.slice(0, -1), 8: [otherEntry] },
      };
      const fake = createStatefulPostgrest({ id: 'school-timer-main', value: previous, updated_at: createdAt });
      globalThis.fetch = fake.fetch;
      try {
        let scoped: Record<string, unknown> = {
          currencyBalances: { 7: 100 }, currencyHistory: { 7: [] },
          studentEmotionHistory: { 7: entries.slice(0, -1) },
        };
        for (let attempt = 0; attempt < 2; attempt += 1) {
          const history = upsertStudentEmotionEntry({ 7: entries }, entry);
          const daily = claimDailyEmotionRewardInSettings({ ...scoped, studentEmotionHistory: history }, 7, dateKey, createdAt);
          const weekly = claimWeeklyEmotionRewardInSettings(daily.value, 7, dates, createdAt);
          const { response, result } = createResponse();
          await handler({
            method: 'PUT', headers: studentHeaders(7),
            body: { value: weekly.value, expectedUpdatedAt: fake.state()?.updated_at },
          }, response);
          assert.equal(result().statusCode, 200);
          const saved = fake.state()?.value;
          assert.deepEqual(saved?.currencyBalances, { 7: weekComplete ? 130 : 105, 8: 145 });
          assert.deepEqual(saved?.currencyHistory, { 7: weekly.history['7'], 8: previous.currencyHistory[8] });
          assert.deepEqual(saved?.studentEmotionHistory, { 7: history['7'], 8: [otherEntry] });
          assert.equal(weekly.history['7'].length, weekComplete ? 2 : 1);
          scoped = weekly.value;
        }
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });
}

test('학생 입찰 저장은 다른 학생 잔액과 기존 낙찰 및 교사 설정을 보존한다', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const createdAt = '2026-09-07T03:00:00.000Z';
    const previous = {
      version: 2,
      currencyBalances: { 7: 100, 8: 145 },
      currencyHistory: { 8: [{ id: 'preserve-history' }] },
      auctionBids: {},
      auctionBidHistory: {},
      auctionAwards: { 'past-item': { winner: 8, amount: 5, awardedAt: createdAt } },
    };
    const fake = createStatefulPostgrest({ id: 'school-timer-main', value: previous, updated_at: createdAt });
    globalThis.fetch = fake.fetch;
    try {
      const auctionBids = { 'item-a': { amount: 10, bidder: 7 } };
      const auctionBidHistory = { 'item-a': [{ itemId: 'item-a', amount: 10, bidder: 7, createdAt }] };
      const { response, result } = createResponse();
      await handler({
        method: 'PUT', headers: studentHeaders(7),
        body: { value: {
          currencyBalances: { 7: 100 }, currencyHistory: {},
          auctionAwards: previous.auctionAwards, auctionBids, auctionBidHistory,
        }, expectedUpdatedAt: createdAt },
      }, response);
      assert.equal(result().statusCode, 200);
      assert.deepEqual(fake.state()?.value, { ...previous, auctionBids, auctionBidHistory });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('unregistered devices cannot read shared classroom settings', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    let fetchCalled = false;
    globalThis.fetch = async () => { fetchCalled = true; return Response.json([]); };
    try {
      const { response, result } = createResponse();
      await handler({ method: 'GET' }, response);
      assert.equal(result().statusCode, 401);
      assert.equal(fetchCalled, false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('registered devices can poll only the shared settings timestamp', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const requests: string[] = [];
    globalThis.fetch = async (input) => {
      requests.push(String(input));
      return Response.json([{ updated_at: '2026-09-05T00:00:01.000Z' }]);
    };
    try {
      const first = createResponse();
      const second = createResponse();
      await Promise.all([first, second].map(({ response }) => handler({
        method: 'GET',
        headers: studentHeaders(7),
        query: { metadata: '1' },
      }, response)));

      assert.equal(first.result().statusCode, 200);
      assert.equal(second.result().statusCode, 200);
      assert.deepEqual(first.result().body, { updatedAt: '2026-09-05T00:00:01.000Z' });
      assert.deepEqual(second.result().body, { updatedAt: '2026-09-05T00:00:01.000Z' });
      assert.equal(requests.length, 1);
      assert.match(requests[0] ?? '', /select=updated_at/);
      assert.doesNotMatch(requests[0] ?? '', /select=[^&]*value/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('authenticated metadata can verify the deployed legacy-write guard without reading student content', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const originalGuard = process.env.STORAGE_REQUIRE_EDIT_REVISIONS;
    globalThis.fetch = async () => Response.json([{ updated_at: '2026-09-05T00:00:01.000Z' }]);
    try {
      for (const enabled of ['0', '1']) {
        process.env.STORAGE_REQUIRE_EDIT_REVISIONS = enabled;
        const capture = createResponse();
        await handler({ method: 'GET', headers: studentHeaders(7), query: { metadata: '1', capabilities: '1' } }, capture.response);
        assert.equal(capture.result().statusCode, 200);
        assert.deepEqual(capture.result().body, { updatedAt: '2026-09-05T00:00:01.000Z',
          storageCapabilities: { receiptOnly: true, editRevisionsRequired: enabled === '1' } });
      }
    } finally {
      globalThis.fetch = originalFetch;
      if (originalGuard === undefined) delete process.env.STORAGE_REQUIRE_EDIT_REVISIONS;
      else process.env.STORAGE_REQUIRE_EDIT_REVISIONS = originalGuard;
    }
  });
});

test('an older metadata request cannot replace the version cached by a completed write', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    let releaseMetadata: (() => void) | undefined;
    let markMetadataStarted: (() => void) | undefined;
    const metadataGate = new Promise<void>((resolve) => { releaseMetadata = resolve; });
    const metadataStarted = new Promise<void>((resolve) => { markMetadataStarted = resolve; });
    globalThis.fetch = async (input, init) => {
      if (!init?.method && new URL(String(input)).searchParams.get('select') === 'updated_at') {
        markMetadataStarted?.();
        await metadataGate;
        return Response.json([{ updated_at: '2026-09-05T00:00:00.000Z' }]);
      }
      if (!init?.method) {
        return Response.json([{
          id: 'school-timer-main', value: { schedule: [] }, updated_at: '2026-09-05T00:00:00.000Z',
        }]);
      }
      return Response.json([{ id: 'school-timer-main' }]);
    };

    try {
      const metadataResponses = [createResponse(), createResponse()];
      const pendingMetadata = Promise.all(metadataResponses.map(({ response }) => handler({
        method: 'GET',
        headers: studentHeaders(7),
        query: { metadata: '1' },
      }, response)));
      await metadataStarted;

      const writeResponse = createResponse();
      await handler({
        method: 'PUT',
        headers: teacherHeaders(),
        body: { value: { schedule: ['수학'] }, expectedUpdatedAt: '2026-09-05T00:00:00.000Z' },
      }, writeResponse.response);
      const writtenUpdatedAt = (writeResponse.result().body as { updatedAt: string }).updatedAt;
      releaseMetadata?.();
      await pendingMetadata;

      const nextMetadataResponse = createResponse();
      await handler({
        method: 'GET',
        headers: studentHeaders(7),
        query: { metadata: '1' },
      }, nextMetadataResponse.response);

      metadataResponses.forEach(({ result }) => {
        assert.deepEqual(result().body, { updatedAt: writtenUpdatedAt });
      });
      assert.deepEqual(nextMetadataResponse.result().body, { updatedAt: writtenUpdatedAt });
    } finally {
      releaseMetadata?.();
      globalThis.fetch = originalFetch;
    }
  });
});

test('student sessions receive only their own large JSON map entries', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const requests: string[] = [];
    globalThis.fetch = async (input) => {
      requests.push(String(input));
      return Response.json([{
        id: 'school-timer-main',
        updated_at: '2026-09-05T00:00:01.000Z',
        auctionItems: [{ id: 'day-1' }],
        currencyBalances: 145,
        currencyHistory: [{ id: 'history-7' }],
        studentEconomy: { deposit: 30 },
      }]);
    };
    try {
      const { response, result } = createResponse();
      await handler({ method: 'GET', headers: studentHeaders(7) }, response);

      assert.equal(result().statusCode, 200);
      assert.equal(requests.length, 1);
      const select = new URL(requests[0] ?? '').searchParams.get('select') ?? '';
      assert.match(select, /currencyHistory:value->currencyHistory->"7"/);
      assert.match(select, /studentEconomy:value->studentEconomy->"7"/);
      assert.doesNotMatch(select, /(?:^|,)value(?:,|$)/);

      const row = result().body as {
        scope?: string;
        value?: Record<string, unknown>;
      };
      assert.equal(row.scope, 'student');
      assert.deepEqual(row.value?.auctionItems, [{ id: 'day-1' }]);
      assert.deepEqual(row.value?.currencyBalances, { 7: 145 });
      assert.deepEqual(row.value?.currencyHistory, { 7: [{ id: 'history-7' }] });
      assert.deepEqual(row.value?.studentEconomy, { 7: { deposit: 30 } });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('teacher reads stay complete while student full queries remain scoped', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const requests: string[] = [];
    globalThis.fetch = async (input) => {
      requests.push(String(input));
      const select = new URL(String(input)).searchParams.get('select');
      if (select !== 'id,value,updated_at') {
        return Response.json([{
          id: 'school-timer-main',
          auctionItems: [{ id: 'day-1' }],
          currencyBalances: 145,
          updated_at: '2026-09-05T00:00:01.000Z',
        }]);
      }
      return Response.json([{
        id: 'school-timer-main',
        value: { scheduleNotice: 'teacher-only' },
        updated_at: '2026-09-05T00:00:01.000Z',
      }]);
    };
    try {
      const teacherResponse = createResponse();
      await handler({ method: 'GET', headers: teacherHeaders() }, teacherResponse.response);
      const studentResponse = createResponse();
      await handler({
        method: 'GET',
        headers: studentHeaders(7),
        query: { full: '1' },
      }, studentResponse.response);

      assert.equal(requests.length, 2);
      assert.equal(new URL(requests[0] ?? '').searchParams.get('select'), 'id,value,updated_at');
      assert.doesNotMatch(new URL(requests[1] ?? '').searchParams.get('select') ?? '', /(?:^|,)value(?:,|$)/);
      assert.equal((teacherResponse.result().body as { scope?: string }).scope, 'full');
      const studentRow = studentResponse.result().body as {
        scope?: string;
        value?: Record<string, unknown>;
      };
      assert.equal(studentRow.scope, 'student');
      assert.deepEqual(studentRow.value?.currencyBalances, { 7: 145 });
      assert.equal(Reflect.has(studentRow.value ?? {}, 'scheduleNotice'), false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('student sessions cannot change teacher-owned settings', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    let fetchCount = 0;
    globalThis.fetch = async () => {
      fetchCount += 1;
      return Response.json([{ id: 'school-timer-main', value: { schedule: ['수학'], currencyBalances: { 7: 100 } }, updated_at: '2026-09-05T00:00:00.000Z' }]);
    };
    try {
      const { response, result } = createResponse();
      await handler({
        method: 'PUT',
        headers: studentHeaders(7),
        body: { value: { schedule: ['체육'], currencyBalances: { 7: 100 } }, expectedUpdatedAt: '2026-09-05T00:00:00.000Z' },
      }, response);
      assert.equal(result().statusCode, 403);
      assert.equal(fetchCount, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('student sessions can update only their own balance entry', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const requests: string[] = [];
    let savedValue: unknown;
    globalThis.fetch = async (input, init) => {
      requests.push(String(input));
      if (requests.length === 1) {
        return Response.json([{ id: 'school-timer-main', value: { schedule: ['수학'], currencyBalances: { 7: 100, 8: 100 } }, updated_at: '2026-09-05T00:00:00.000Z' }]);
      }
      savedValue = JSON.parse(String(init?.body)).value;
      return Response.json([{ id: 'school-timer-main' }]);
    };
    try {
      const { response, result } = createResponse();
      await handler({
        method: 'PUT',
        headers: studentHeaders(7),
        body: { value: { currencyBalances: { 7: 105 } }, expectedUpdatedAt: '2026-09-05T00:00:00.000Z' },
      }, response);
      assert.equal(result().statusCode, 200);
      assert.equal(requests.length, 2);
      assert.equal(new URL(requests[1] ?? '').searchParams.get('select'), 'id');
      assert.deepEqual(savedValue, {
        schedule: ['수학'],
        currencyBalances: { 7: 105, 8: 100 },
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('student scoped updates keep the merged settings value within the size limit', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    let fetchCount = 0;
    globalThis.fetch = async () => {
      fetchCount += 1;
      return Response.json([{
        id: 'school-timer-main',
        value: { schedule: 'a'.repeat(600_000) },
        updated_at: '2026-09-05T00:00:00.000Z',
      }]);
    };

    try {
      const { response, result } = createResponse();
      await handler({
        method: 'PUT',
        headers: studentHeaders(7),
        body: {
          value: { studentLife: 'b'.repeat(600_000) },
          expectedUpdatedAt: '2026-09-05T00:00:00.000Z',
        },
      }, response);

      assert.deepEqual(result(), {
        statusCode: 400,
        body: { error: 'INVALID_SHARED_SETTINGS' },
      });
      assert.equal(fetchCount, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('generic student settings writes cannot forge processed economy request IDs', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    let fetchCount = 0;
    globalThis.fetch = async () => {
      fetchCount += 1;
      return Response.json([{
        id: 'school-timer-main',
        value: { studentEconomy: { 7: { processedRequestIds: [] } } },
        updated_at: '2026-09-05T00:00:00.000Z',
      }]);
    };
    try {
      const { response, result } = createResponse();
      await handler({
        method: 'PUT',
        headers: studentHeaders(7),
        body: {
          value: { studentEconomy: { 7: { processedRequestIds: ['forged-request'] } } },
          expectedUpdatedAt: '2026-09-05T00:00:00.000Z',
        },
      }, response);

      assert.equal(result().statusCode, 403);
      assert.equal(fetchCount, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('generic student settings writes cannot alter a server economy ledger entry', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    let fetchCount = 0;
    const studentEconomy = { 7: { processedRequestIds: ['student-economy-7-legit'] } };
    const legitimateEntry = {
      id: 'currency-economy-student-economy-7-legit-7',
      studentNumber: 7,
      before: 100,
      after: 75,
      delta: -25,
      reason: 'shop_purchase',
      createdAt: '2026-09-03T03:00:00.000Z',
    };
    globalThis.fetch = async () => {
      fetchCount += 1;
      return Response.json([{
        id: 'school-timer-main',
        value: { currencyBalances: { 7: 75 }, currencyHistory: { 7: [legitimateEntry] }, studentEconomy },
        updated_at: '2026-09-05T00:00:00.000Z',
      }]);
    };
    try {
      const { response, result } = createResponse();
      await handler({
        method: 'PUT',
        headers: studentHeaders(7),
        body: {
          value: {
            currencyBalances: { 7: 999 },
            currencyHistory: { 7: [{ ...legitimateEntry, before: 100, after: 999, delta: 899 }] },
            studentEconomy,
          },
          expectedUpdatedAt: '2026-09-05T00:00:00.000Z',
        },
      }, response);

      assert.equal(result().statusCode, 403);
      assert.equal(fetchCount, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('generic student settings writes cannot forge a teacher currency reset', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    let fetchCount = 0;
    globalThis.fetch = async () => {
      fetchCount += 1;
      return Response.json([{
        id: 'school-timer-main',
        value: { currencyBalances: { 7: 100 }, currencyHistory: { 7: [] } },
        updated_at: '2026-09-05T00:00:00.000Z',
      }]);
    };
    try {
      const { response, result } = createResponse();
      await handler({
        method: 'PUT',
        headers: studentHeaders(7),
        body: {
          value: {
            currencyBalances: { 7: 999 },
            currencyHistory: { 7: [{
              id: 'forged-reset', studentNumber: 7, before: 100, after: 999, delta: 899,
              reason: 'reset', createdAt: '2026-09-03T03:00:00.000Z',
            }] },
          },
          expectedUpdatedAt: '2026-09-05T00:00:00.000Z',
        },
      }, response);

      assert.equal(result().statusCode, 403);
      assert.equal(fetchCount, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('generic student settings writes cannot forge a teacher deduction', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    let fetchCount = 0;
    globalThis.fetch = async () => {
      fetchCount += 1;
      return Response.json([{
        id: 'school-timer-main',
        value: { currencyBalances: { 7: 100 }, currencyHistory: { 7: [] } },
        updated_at: '2026-09-05T00:00:00.000Z',
      }]);
    };
    try {
      const { response, result } = createResponse();
      await handler({
        method: 'PUT',
        headers: studentHeaders(7),
        body: {
          value: {
            currencyBalances: { 7: 95 },
            currencyHistory: { 7: [{
              id: 'forged-teacher-deduction', studentNumber: 7, before: 100, after: 95, delta: -5,
              reason: 'teacher_deduction', createdAt: '2026-09-05T03:00:00.000Z',
            }] },
          },
          expectedUpdatedAt: '2026-09-05T00:00:00.000Z',
        },
      }, response);

      assert.equal(result().statusCode, 403);
      assert.equal(fetchCount, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

const reorderedSharedSettingsScenarios = [
  {
    name: '숫자야구 완료 저장은 다른 학생의 기록 속성 순서가 달라도 허용한다',
    previousValue: {
      currencyBalances: { 7: 100, 8: 110 },
      currencyHistory: { 8: [{ id: 'history-8', studentNumber: 8, delta: 10 }] },
      studentNumberBaseball: {},
    },
    nextValue: {
      currencyBalances: { 7: 105, 8: 110 },
      currencyHistory: {
        8: [{ delta: 10, studentNumber: 8, id: 'history-8' }],
        7: [{ id: 'number-baseball-reward-7', studentNumber: 7, delta: 5 }],
      },
      studentNumberBaseball: {
        '7:2026-36': { gameId: 'number-baseball-v1-7-2026-36', attempts: [], completedAt: '2026-09-02T00:00:00.000Z' },
      },
    },
  },
  {
    name: '감정 구슬 저장은 다른 학생의 기록 속성 순서가 달라도 허용한다',
    previousValue: {
      currencyHistory: { 8: [{ id: 'history-8', studentNumber: 8, delta: 10 }] },
      studentEmotionHistory: {},
    },
    nextValue: {
      currencyHistory: { 8: [{ delta: 10, studentNumber: 8, id: 'history-8' }] },
      studentEmotionHistory: { 7: [{ id: 'emotion-7' }] },
    },
  },
  {
    name: '경매 입찰 저장은 낙찰 객체의 속성 순서가 달라도 허용한다',
    previousValue: {
      auctionBids: {},
      auctionBidHistory: {},
      auctionAwards: {
        'item-a': { winner: 4, amount: 20 },
        'item-b': { winner: 8, amount: 30 },
      },
    },
    nextValue: {
      auctionBids: { 'item-c': { amount: 40, bidder: 7 } },
      auctionBidHistory: { 'item-c': [{ itemId: 'item-c', amount: 40, bidder: 7 }] },
      auctionAwards: {
        'item-b': { amount: 30, winner: 8 },
        'item-a': { amount: 20, winner: 4 },
      },
    },
  },
] as const;

for (const scenario of reorderedSharedSettingsScenarios) {
  test(scenario.name, async () => {
    await withEnvironment(async () => {
      const originalFetch = globalThis.fetch;
      let fetchCount = 0;
      globalThis.fetch = async () => {
        fetchCount += 1;
        return fetchCount === 1
          ? Response.json([{ id: 'school-timer-main', value: scenario.previousValue, updated_at: '2026-09-05T00:00:00.000Z' }])
          : Response.json([{ id: 'school-timer-main' }]);
      };

      try {
        const { response, result } = createResponse();
        await handler({
          method: 'PUT',
          headers: studentHeaders(7),
          body: { value: scenario.nextValue, expectedUpdatedAt: '2026-09-05T00:00:00.000Z' },
        }, response);

        assert.equal(result().statusCode, 200);
        assert.equal(fetchCount, 2);
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });
}

const economyUpdateScenarios = [
  {
    name: '일반 학생 설정 API는 예금 상태를 직접 저장하지 않는다',
    balance: 115,
    historyId: 'deposit-1',
    studentEconomy: { 1: { deposit: 30 } },
  },
  {
    name: '일반 학생 설정 API는 증권 상태를 직접 저장하지 않는다',
    balance: 135,
    historyId: 'investment-1',
    studentEconomy: {
      1: { investments: { sprout: { investedAmount: 10, currentAmount: 10 } } },
    },
  },
];

for (const scenario of economyUpdateScenarios) {
  test(scenario.name, async () => {
    await withEnvironment(async () => {
      // Given
      const originalFetch = globalThis.fetch;
      const previousValue = {
        schedule: ['수학'],
        currencyBalances: { 1: 145 },
        currencyHistory: { 1: [] },
        studentEconomy: {},
      };
      const normalizedBalances = Object.fromEntries(
        Array.from({ length: 23 }, (_, index) => [String(index + 1), index === 0 ? scenario.balance : 100]),
      );
      const normalizedHistory = Object.fromEntries(
        Array.from({ length: 23 }, (_, index) => [String(index + 1), index === 0 ? [{ id: scenario.historyId }] : []]),
      );
      let fetchCount = 0;
      globalThis.fetch = async () => {
        fetchCount += 1;
        return fetchCount === 1
          ? Response.json([{ id: 'school-timer-main', value: previousValue, updated_at: '2026-09-05T00:00:00.000Z' }])
          : Response.json([{ id: 'school-timer-main' }]);
      };

      try {
        const { response, result } = createResponse();

        // When
        await handler({
          method: 'PUT',
          headers: studentHeaders(1),
          body: {
            value: {
              ...previousValue,
              currencyBalances: normalizedBalances,
              currencyHistory: normalizedHistory,
              studentEconomy: scenario.studentEconomy,
            },
            expectedUpdatedAt: '2026-09-05T00:00:00.000Z',
          },
        }, response);

        // Then
        assert.equal(result().statusCode, 403);
        assert.equal(fetchCount, 1);
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });
}

test('student sessions cannot change another student balance entry', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    let fetchCount = 0;
    globalThis.fetch = async () => {
      fetchCount += 1;
      return Response.json([{ id: 'school-timer-main', value: { currencyBalances: { 7: 100 } }, updated_at: '2026-09-05T00:00:00.000Z' }]);
    };
    try {
      const { response, result } = createResponse();
      await handler({
        method: 'PUT',
        headers: studentHeaders(7),
        body: { value: { currencyBalances: { 7: 100, 8: 999 } }, expectedUpdatedAt: '2026-09-05T00:00:00.000Z' },
      }, response);
      assert.equal(result().statusCode, 403);
      assert.equal(fetchCount, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('teacher update with a known version rereads authoritative books before writing', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const requests: string[] = [];
    globalThis.fetch = async (input, init) => {
      requests.push(String(input));
      return init?.method === 'PATCH'
        ? Response.json([{ id: 'school-timer-main' }])
        : Response.json([{
            id: 'school-timer-main',
            value: { studentLife: { books: [{
              id: 'book-1', studentNumber: 1, title: '권위 책', author: '작가', pageCount: 10,
              createdAt: '2026-09-05T00:00:00.000Z', colorIndex: 0, librarySlot: 4,
            }] } },
            updated_at: '2026-09-05T00:00:00.000Z',
          }]);
    };
    try {
      const { response, result } = createResponse();
      await handler({
        method: 'PUT',
        headers: teacherHeaders(),
        body: { value: { dailyWriting: { assignment: null } }, expectedUpdatedAt: '2026-09-05T00:00:00.000Z' },
      }, response);
      assert.equal(result().statusCode, 200);
      assert.equal(requests.length, 2);
      assert.equal(
        new URL(requests[1] ?? '').searchParams.get('updated_at'),
        'eq.2026-09-05T00:00:00.000Z',
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

type FakeSettingsRow = { id: string; value: Record<string, unknown>; updated_at: string };

const createStatefulPostgrest = (
  initial: FakeSettingsRow | null,
  options: { readBarrier?: number; throwAfterFirstCommit?: boolean } = {},
) => {
  let row = initial ? structuredClone(initial) : null;
  let readCount = 0;
  let releaseReads: (() => void) | undefined;
  const readsReady = options.readBarrier
    ? new Promise<void>((resolve) => { releaseReads = resolve; })
    : Promise.resolve();
  let committedThenThrew = false;
  const requests: Array<{ url: string; method: string; body: unknown }> = [];

  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    const method = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    requests.push({ url: url.toString(), method, body });
    if (url.hostname.endsWith('.supabase.co') === false) throw new Error('unexpected outbound fetch');

    if (method === 'GET') {
      const snapshot = row ? structuredClone(row) : null;
      readCount += 1;
      if (options.readBarrier && readCount === options.readBarrier) releaseReads?.();
      if (options.readBarrier && readCount <= options.readBarrier) await readsReady;
      const select = url.searchParams.get('select');
      if (snapshot && select && !select.split(',').includes('value')) {
        return Response.json([Object.fromEntries(select.split(',').map((field) => {
          if (field === 'id') return ['id', snapshot.id];
          if (field === 'updated_at') return ['updated_at', snapshot.updated_at];
          const match = /^(\w+):value->(\w+)(?:->"(\d+)")?$/.exec(field);
          assert.ok(match, `unsupported projection: ${field}`);
          const raw = snapshot.value[match[2]];
          const projected = match[3] && raw && typeof raw === 'object'
            ? Reflect.get(raw, match[3]) : match[3] ? null : raw;
          return [match[1], projected ?? null];
        }))]);
      }
      return Response.json(snapshot ? [snapshot] : []);
    }
    if (method === 'PATCH') {
      const expected = url.searchParams.get('updated_at')?.replace(/^eq\./, '') ?? '';
      if (!row || row.updated_at !== expected) return Response.json([]);
      row = { id: row.id, value: structuredClone(body.value), updated_at: body.updated_at };
      if (options.throwAfterFirstCommit && !committedThenThrew) {
        committedThenThrew = true;
        throw new DOMException('synthetic timeout after commit', 'TimeoutError');
      }
      return Response.json([{ id: row.id }]);
    }
    if (method === 'POST') {
      if (row) return Response.json({ code: '23505' }, { status: 409 });
      row = structuredClone(body);
      return Response.json([{ id: row?.id }]);
    }
    return Response.json({ error: 'unsupported' }, { status: 500 });
  };
  return { fetch, state: () => structuredClone(row), requests };
};

const createStatefulStorageV2 = (initial: FakeSettingsRow | null, options: { readBarrier?: number; throwAfterFirstCommit?: boolean } = {}) => {
  const fixture = createStorageV2Fixture(initial?.value ?? { currencyBalances: Object.fromEntries(Array.from({ length: 23 }, (_, index) => [index + 1, 0])) }, initial?.updated_at);
  const requests: Array<{ url: string; method: string; body: unknown }> = [];
  let reads = 0;
  let release: (() => void) | undefined;
  const barrier = new Promise<void>(resolve => { release = resolve; });
  if (options.throwAfterFirstCommit) fixture.loseNextCommitResponse();
  const fetcher: typeof fetch = async (input, init) => {
    requests.push({ url: String(input), method: init?.method ?? 'GET', body: init?.body ? JSON.parse(String(init.body)) : null });
    const response = await fixture.fetch(input, init);
    if ((String(input).endsWith('/storage_load_snapshot') || String(input).endsWith('/storage_load_scope') || String(input).endsWith('/storage_place_library_book'))) {
      reads += 1;
      if (options.readBarrier && reads === options.readBarrier) release?.();
      if (options.readBarrier && reads <= options.readBarrier) await barrier;
    }
    return response;
  };
  return { fetch: fetcher, state: fixture.read, requests, receipts: fixture.receipts };
};

const placementCommand = (
  requestId: string,
  slotId: number,
  title = '달빛 우체국',
) => ({
  protocolVersion: 2,
  action: 'placeLibraryBook',
  requestId,
  slotId,
  book: { kind: 'new', title, author: '고마 작가', pageCount: 321 },
});

test('current-season placement commits and returns its authoritative projection in one RPC', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const originalNow = Date.now;
    const at = '2026-09-15T00:00:00.000Z';
    const fake = createStatefulStorageV2({
      id: 'school-timer-main', updated_at: at,
      value: {
        currencyBalances: { 1: 145, 2: 999 }, currencyHistory: { 1: [], 2: [] },
        studentLife: { books: [] },
        libraryCompetition: createLibraryCompetition({ seasonId: '2026-09', seed: 'placement-current', startedAt: at, bookIds: [] }),
      },
    });
    Date.now = () => Date.parse(at);
    globalThis.fetch = fake.fetch;
    try {
      const result = createResponse();
      await handler({ method: 'PUT', headers: studentHeaders(1), body: { ...placementCommand('11111111-1111-4111-8111-111111111111', 17), seasonId: '2026-09' } }, result.response);
      assert.equal(result.result().statusCode, 200);
      assert.deepEqual(fake.requests.map(request => new URL(request.url).pathname), [
        '/rest/v1/rpc/storage_place_library_book',
      ]);
      assert.deepEqual(fake.state().value.currencyBalances, { 1: 155, 2: 999 });
      const payload = result.result().body as { value: Record<string, unknown>; updatedAt: string };
      assert.deepEqual(payload.value.currencyBalances, { 1: 155 });
      assert.equal(payload.updatedAt, fake.state().updated_at);
    } finally {
      globalThis.fetch = originalFetch;
      Date.now = originalNow;
    }
  });
});

test('placement rolls over the season and reloads the student wallet and history before rewarding', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const originalNow = Date.now;
    const at = '2026-09-15T00:00:00.000Z';
    const previousAt = '2026-08-15T00:00:00.000Z';
    const history = [{ id: 'previous-reward', studentNumber: 1, before: 100, after: 145, delta: 45, reason: 'manual', createdAt: previousAt }];
    const otherHistory = [{ ...history[0], id: 'other-reward', studentNumber: 2, after: 999, delta: 899 }];
    const oldBook = { id: 'previous-book', studentNumber: 2, title: '지난달 책', author: '작가', pageCount: 100, createdAt: previousAt, colorIndex: 0, librarySlot: 17 };
    const fake = createStatefulStorageV2({
      id: 'school-timer-main', updated_at: previousAt,
      value: {
        currencyBalances: { 1: 145, 2: 999 }, currencyHistory: { 1: history, 2: otherHistory },
        studentLife: { books: [oldBook] },
        libraryCompetition: createLibraryCompetition({ seasonId: '2026-08', seed: 'placement-rollover', startedAt: previousAt, bookIds: [oldBook.id] }),
      },
    });
    Date.now = () => Date.parse(at);
    globalThis.fetch = fake.fetch;
    try {
      const result = createResponse();
      await handler({ method: 'PUT', headers: studentHeaders(1), body: { ...placementCommand('22222222-2222-4222-8222-222222222222', 17), seasonId: '2026-09' } }, result.response);
      assert.equal(result.result().statusCode, 200);
      assert.equal(fake.requests.length, 5);
      const commits = fake.requests.filter(request => request.url.endsWith('/storage_commit_scoped_mutation'));
      assert.equal(commits.length, 1);
      assert.deepEqual(Reflect.get(Object(commits[0].body), 'p_archive').books, [oldBook]);
      const reads = fake.requests.filter(request => request.url.endsWith('/storage_load_scope'));
      assert.deepEqual(reads.map(request => Reflect.get(Object(request.body), 'p_scope').wallets), [[], []]);
      const state = fake.state().value;
      assert.deepEqual(state.currencyBalances, { 1: 155, 2: 999 });
      assert.deepEqual(Reflect.get(Object(state.currencyHistory), '2'), otherHistory);
      const savedHistory = Reflect.get(Object(state.currencyHistory), '1') as Array<{ id: string }>;
      assert.equal(savedHistory.length, 2);
      assert.deepEqual(savedHistory.find(entry => entry.id === history[0].id), history[0]);
      assert.equal(Reflect.get(Object(state.libraryCompetition), 'seasonId'), '2026-09');
      const books = Reflect.get(Object(state.studentLife), 'books') as Array<{ id: string }>;
      assert.equal(books.length, 1);
      assert.notEqual(books[0].id, oldBook.id);
    } finally {
      globalThis.fetch = originalFetch;
      Date.now = originalNow;
    }
  });
});

test('placement rejects invalid competition state without writing', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const fake = createStatefulStorageV2({
      id: 'school-timer-main', updated_at: '2026-09-15T00:00:00.000Z',
      value: { currencyBalances: { 1: 145 }, studentLife: { books: [] }, libraryCompetition: { seasonId: '2026-09' } },
    });
    globalThis.fetch = fake.fetch;
    try {
      const result = createResponse();
      await handler({ method: 'PUT', headers: studentHeaders(1), body: placementCommand('33333333-3333-4333-8333-333333333333', 17) }, result.response);
      assert.deepEqual(result.result(), { statusCode: 502, body: { error: 'LIBRARY_COMPETITION_INVALID_STATE' } });
      assert.ok(fake.requests.every(request => request.url.endsWith('/storage_place_library_book')));
      assert.deepEqual(fake.state().value.currencyBalances, { 1: 145 });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('다른 탭의 학생 인증으로 바뀐 책장 저장은 서버 기록과 보상을 변경하지 않는다', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const originalRequirement = process.env.STORAGE_REQUIRE_EDIT_REVISIONS;
    let accesses = 0;
    globalThis.fetch = async () => { accesses += 1; return Response.json([]); };
    try {
      for (const strict of ['0', '1']) {
        process.env.STORAGE_REQUIRE_EDIT_REVISIONS = strict;
        const result = createResponse();
        await handler({ method: 'PUT', headers: studentHeaders(2), body: JSON.stringify({
          ...placementCommand('11111111-1111-4111-8111-111111111111', 17), expectedStudentNumber: 1,
        }) }, result.response);
        assert.deepEqual(result.result(), { statusCode: 403, body: { error: 'STUDENT_FORBIDDEN' } });
      }
      const missing = createResponse();
      await handler({ method: 'PUT', headers: studentHeaders(2), body: placementCommand('22222222-2222-4222-8222-222222222222', 18) }, missing.response);
      assert.deepEqual(missing.result(), { statusCode: 426, body: { error: 'STORAGE_PROTOCOL_UPGRADE_REQUIRED' } });
      const receipt = createResponse();
      await handler({ method: 'GET', headers: studentHeaders(2), query: { requestId: '11111111-1111-4111-8111-111111111111', receiptOnly: '1', studentNumber: '1' } }, receipt.response);
      assert.deepEqual(receipt.result(), { statusCode: 403, body: { error: 'STUDENT_SETTINGS_SCOPE_VIOLATION' } });
      assert.equal(accesses, 0);
    } finally {
      globalThis.fetch = originalFetch;
      if (originalRequirement === undefined) delete process.env.STORAGE_REQUIRE_EDIT_REVISIONS;
      else process.env.STORAGE_REQUIRE_EDIT_REVISIONS = originalRequirement;
    }
  });
});

test('placement command is student-only and returns an authoritative student projection', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const fake = createStatefulStorageV2({
      id: 'school-timer-main',
      value: {
        schedule: ['비공개'], currencyBalances: { 1: 0, 2: 999 },
        studentLife: { letters: [{
          id: 'keep', recipient: 1, senderLabel: '선생님', senderStudentNumber: null,
          replyToId: null, title: '안내', content: '보존', createdAt: '2026-09-05T00:00:00.000Z', readAt: null,
        }], books: [] },
      },
      updated_at: '2026-09-05T00:00:00.000Z',
    });
    globalThis.fetch = fake.fetch;
    try {
      const command = { ...placementCommand('11111111-1111-4111-8111-111111111111', 17), expectedStudentNumber: 1 };
      const teacher = createResponse();
      await handler({ method: 'PUT', headers: teacherHeaders(), body: command }, teacher.response);
      assert.deepEqual(teacher.result(), { statusCode: 403, body: { error: 'LIBRARY_BOOK_FORBIDDEN' } });

      const student = createResponse();
      await handler({ method: 'PUT', headers: studentHeaders(1), body: JSON.stringify(command) }, student.response);
      assert.equal(student.result().statusCode, 200);
      const payload = student.result().body as { book: { librarySlot?: number }; updatedAt: string; value: Record<string, unknown> };
      assert.equal(payload.book.librarySlot, 17);
      assert.equal(typeof payload.updatedAt, 'string');
      assert.equal(Reflect.has(payload.value, 'schedule'), false);
      assert.deepEqual(payload.value.currencyBalances, { 1: 10 });
      assert.equal(Reflect.has(payload.value.studentLife as object, 'letters'), false);
      assert.equal(((fake.state().value.studentLife as { letters: Array<{ id: string }> }).letters)[0]?.id, 'keep');
      assert.equal((fake.state()?.value.studentLife as { books: unknown[] }).books.length, 1);
      const receipt = fake.receipts.get(`student:1:${command.requestId}`);
      assert.ok(receipt);
      assert.deepEqual(Reflect.get(Object(receipt.result), 'book'), payload.book);
      const repeated = createResponse();
      await handler({ method: 'PUT', headers: studentHeaders(1), body: command }, repeated.response);
      assert.equal(repeated.result().statusCode, 200);
      assert.deepEqual(Reflect.get(Object(repeated.result().body), 'book'), payload.book);
      assert.deepEqual(fake.state().value.currencyBalances, { 1: 10, 2: 999 });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('same-slot race has exactly one winner while different-slot CAS retries retain both books', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const initial = { id: 'school-timer-main', value: { currencyBalances: { 1: 0, 2: 0 }, currencyHistory: {}, studentLife: { books: [] } }, updated_at: '2026-09-05T00:00:00.000Z' };
    try {
      const same = createStatefulStorageV2(initial, { readBarrier: 2 });
      globalThis.fetch = same.fetch;
      const sameResponses = [createResponse(), createResponse()];
      await Promise.all([
        handler({ method: 'PUT', headers: studentHeaders(1), body: placementCommand('11111111-1111-4111-8111-111111111111', 9, '첫 책') }, sameResponses[0].response),
        handler({ method: 'PUT', headers: studentHeaders(2), body: placementCommand('22222222-2222-4222-8222-222222222222', 9, '둘째 책') }, sameResponses[1].response),
      ]);
      assert.deepEqual(sameResponses.map(({ result }) => result().statusCode).sort(), [200, 409]);
      assert.equal((same.state()?.value.studentLife as { books: unknown[] }).books.length, 1);

      const different = createStatefulStorageV2(initial, { readBarrier: 2 });
      globalThis.fetch = different.fetch;
      const differentResponses = [createResponse(), createResponse()];
      await Promise.all([
        handler({ method: 'PUT', headers: studentHeaders(1), body: placementCommand('33333333-3333-4333-8333-333333333333', 10, '셋째 책') }, differentResponses[0].response),
        handler({ method: 'PUT', headers: studentHeaders(2), body: placementCommand('44444444-4444-4444-8444-444444444444', 11, '넷째 책') }, differentResponses[1].response),
      ]);
      assert.deepEqual(differentResponses.map(({ result }) => result().statusCode), [200, 200]);
      const books = (different.state()?.value.studentLife as { books: Array<{ librarySlot: number }> }).books;
      assert.deepEqual(books.map((book) => book.librarySlot).sort(), [10, 11]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('simultaneous first book records preserve both commands without replacing the shared source', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const fake = createStatefulStorageV2(null, { readBarrier: 2 });
    globalThis.fetch = fake.fetch;
    try {
      const responses = [createResponse(), createResponse()];
      await Promise.all([
        handler({ method: 'PUT', headers: studentHeaders(1), body: placementCommand('55555555-5555-4555-8555-555555555555', 20) }, responses[0].response),
        handler({ method: 'PUT', headers: studentHeaders(2), body: placementCommand('66666666-6666-4666-8666-666666666666', 21) }, responses[1].response),
      ]);
      assert.deepEqual(responses.map(({ result }) => result().statusCode), [200, 200]);
      assert.equal((fake.state()?.value.studentLife as { books: unknown[] }).books.length, 2);
      const commits = fake.requests.filter(request => request.url.endsWith('/storage_place_library_book'));
      assert.equal(commits.length, 2);
      assert.equal(fake.receipts.size, 2);
      assert.equal(fake.requests.some(request => new URL(request.url).pathname.endsWith('/app_settings')), false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('timeout after commit replay returns the same receipt and does not duplicate reward', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const fake = createStatefulStorageV2({
      id: 'school-timer-main', value: { currencyBalances: { 1: 0 }, currencyHistory: { 1: [] }, studentLife: { books: [] } },
      updated_at: '2026-09-05T00:00:00.000Z',
    }, { throwAfterFirstCommit: true });
    globalThis.fetch = fake.fetch;
    try {
      const response = createResponse();
      await handler({
        method: 'PUT', headers: studentHeaders(1),
        body: placementCommand('77777777-7777-4777-8777-777777777777', 31),
      }, response.response);
      assert.equal(response.result().statusCode, 200);
      const state = fake.state();
      assert.equal((state?.value.studentLife as { books: unknown[] }).books.length, 1);
      assert.equal((state?.value.currencyBalances as Record<string, number>)['1'], 10);
      assert.equal(((state?.value.currencyHistory as Record<string, unknown[]>)['1'] ?? []).length, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('generic writers preserve authoritative books, monotonic versions, and the 1MB rejection leaves state unchanged', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const originalNow = Date.now;
    const initialUpdatedAt = '2026-09-05T00:00:00.000Z';
    const authoritativeBook = {
      id: 'authoritative', studentNumber: 1, title: '보존', author: '작가', pageCount: 10,
      createdAt: '2026-09-05T00:00:00.000Z', colorIndex: 0, librarySlot: 1,
    };
    const fake = createStatefulPostgrest({
      id: 'school-timer-main', value: { marker: 'old', studentLife: { books: [authoritativeBook], letters: [{ id: 'old-letter' }] } },
      updated_at: initialUpdatedAt,
    });
    Date.now = () => Date.parse(initialUpdatedAt);
    globalThis.fetch = fake.fetch;
    try {
      const beforeVersion = fake.state()?.updated_at ?? '';
      const write = createResponse();
      await handler({
        method: 'PUT', headers: teacherHeaders(),
        body: { value: { marker: 'new', studentLife: { books: [], letters: [{ id: 'new-letter' }] } }, expectedUpdatedAt: beforeVersion },
      }, write.response);
      assert.equal(write.result().statusCode, 200);
      assert.equal(Date.parse(fake.state()?.updated_at ?? ''), Date.parse(beforeVersion) + 1);
      assert.deepEqual((fake.state()?.value.studentLife as { books: unknown }).books, [authoritativeBook]);

      const beforeOversize = fake.state();
      const oversized = createResponse();
      await handler({
        method: 'PUT', headers: teacherHeaders(),
        body: { value: { huge: 'x'.repeat(1_048_577) }, expectedUpdatedAt: fake.state()?.updated_at },
      }, oversized.response);
      assert.equal(oversized.result().statusCode, 400);
      assert.deepEqual(fake.state(), beforeOversize);
    } finally {
      Date.now = originalNow;
      globalThis.fetch = originalFetch;
    }
  });
});

test('fixed-millisecond economy and library writers cannot alias a CAS version or erase either result', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const originalNow = Date.now;
    const initialUpdatedAt = '2026-08-26T00:00:00.000Z';
    const fake = createStatefulStorageV2({
      id: 'school-timer-main',
      value: {
        currencyBalances: { 1: 145 }, currencyHistory: { 1: [] }, studentEconomy: {},
        studentLife: { letters: [], books: [], failureStories: [], failureProfileAssignments: {} },
      },
      updated_at: initialUpdatedAt,
    }, { readBarrier: 2 });
    Date.now = () => Date.parse(initialUpdatedAt);
    globalThis.fetch = fake.fetch;
    try {
      const economy = createResponse();
      const library = createResponse();
      await Promise.all([
        studentEconomyHandler({
          method: 'POST', headers: studentHeaders(1),
          body: {
            protocolVersion: 2, studentNumber: 1,
            action: { type: 'open_deposit', amount: 30, dateKey: '2026-08-26' },
            requestId: 'student-economy-cross-writer-cas',
          },
        }, economy.response),
        handler({
          method: 'PUT', headers: studentHeaders(1),
          body: placementCommand('88888888-8888-4888-8888-888888888888', 40),
        }, library.response),
      ]);
      assert.equal(economy.result().statusCode, 200);
      assert.equal(library.result().statusCode, 200);
      const state = fake.state();
      assert.equal((state?.value.studentLife as { books: unknown[] }).books.length, 1);
      assert.equal(Reflect.get(
        Reflect.get(state?.value.studentEconomy as object, '1') as object,
        'deposit',
      ), 30);
      assert.equal((state?.value.currencyBalances as Record<string, number>)['1'], 125);
      assert.equal(Date.parse(state?.updated_at ?? ''), Date.parse(initialUpdatedAt) + 2);
    } finally {
      Date.now = originalNow;
      globalThis.fetch = originalFetch;
    }
  });
});

test('placement rejects malformed authoritative rows and upstream write failures without reporting success', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = async () => Response.json([{
        id: 'school-timer-main', value: { studentLife: { books: [] } }, updated_at: 'not-a-date',
      }]);
      const malformed = createResponse();
      await handler({
        method: 'PUT', headers: studentHeaders(1),
        body: placementCommand('99999999-9999-4999-8999-999999999999', 50),
      }, malformed.response);
      assert.deepEqual(malformed.result(), { statusCode: 502, body: { error: 'LIBRARY_COMPETITION_INVALID_RESPONSE' } });

      let fetchCount = 0;
      const backing = createStorageV2Fixture({ studentLife: { books: [] } });
      globalThis.fetch = async (input, init) => {
        fetchCount += 1;
        return String(input).endsWith('/storage_place_library_book')
          ? Response.json({ error: 'synthetic' }, { status: 500 })
          : backing.fetch(input, init);
      };
      const failedWrite = createResponse();
      await handler({
        method: 'PUT', headers: studentHeaders(1),
        body: placementCommand('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab', 51),
      }, failedWrite.response);
      assert.deepEqual(failedWrite.result(), { statusCode: 502, body: { error: 'LIBRARY_SAVE_FAILED' } });
      assert.equal(fetchCount, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('placement rejects an unconfirmed transaction without reporting success or retrying a false result', async () => {
  await withEnvironment(async () => {
    const originalFetch = globalThis.fetch;
    const authoritative = {
      id: 'school-timer-main', value: { marker: 'keep', studentLife: { books: [] } },
      updated_at: '2026-09-05T00:00:00.000Z',
    };
    let reads = 0;
    let patches = 0;
    const backing = createStorageV2Fixture(authoritative.value, authoritative.updated_at);
    globalThis.fetch = async (input, init) => {
      if ((String(input).endsWith('/storage_load_snapshot') || String(input).endsWith('/storage_load_scope'))) {
        reads += 1;
        return backing.fetch(input, init);
      }
      patches += 1;
      return Response.json({ saved: false });
    };
    try {
      const response = createResponse();
      await handler({
        method: 'PUT', headers: studentHeaders(1),
        body: placementCommand('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 60),
      }, response.response);
      assert.deepEqual(response.result(), { statusCode: 502, body: { error: 'LIBRARY_COMPETITION_INVALID_RESPONSE' } });
      assert.equal(reads, 0);
      assert.equal(patches, 1);
      assert.deepEqual(authoritative.value, { marker: 'keep', studentLife: { books: [] } });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test('학생 저장 클라이언트는 실제 조회 범위, 연속 저장 캐시, 충돌 재시도에서도 타인 기록을 보존한다', async () => {
  const { createServer } = await import('vite');
  await withEnvironment(async () => {
    const server = await createServer({
      configFile: false, envDir: false, logLevel: 'silent',
      server: { middlewareMode: true, watch: null },
      define: {
        'import.meta.env.PROD': 'true',
        'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(process.env.SUPABASE_URL),
        'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
      },
    });
    const originalFetch = globalThis.fetch;
    const createdAt = '2026-09-07T03:00:00.000Z';
    const otherHistory = [{ id: 'other-history', studentNumber: 8, before: 100, after: 145, delta: 45, reason: 'manual', createdAt }];
    const otherPet = { ...normalizeStudentPetStates({})['8'], name: '다른 학생 펫' };
    const initial = {
      version: 42, teacherOnly: { notice: '보존할 설정' },
      auctionItems: [{ id: 'item-1', name: '테스트 물품', startPrice: 10, dayIndex: 0 }],
      auctionBids: {}, auctionBidHistory: {}, auctionAwards: { legacy: { winner: 8 } },
      currencyBalances: { 7: 100, 8: 145 }, currencyHistory: { 7: [], 8: otherHistory },
      studentPets: { 7: normalizeStudentPetStates({})['7'], 8: otherPet },
      studentEconomy: { 7: { deposit: 30 }, 8: { deposit: 50 } },
      studentEmotionHistory: { 8: [createStudentEmotionEntry(8, 'calm', '보존할 감정', new Date(createdAt))] },
      studentNumberBaseball: { '8:legacy': { legacy: true } },
      studentSudoku: { '8:legacy': { legacy: true } },
    };
    const fake = createStatefulPostgrest({ id: 'school-timer-main', value: initial, updated_at: createdAt });
    const statuses: number[] = [];
    const methods: string[] = [];
    let forceConflict = false;
    let failBeforeRequest = false;
    let loseReceipt = false;
    globalThis.fetch = async (input, init) => {
      if (String(input) !== '/api/shared-settings') return fake.fetch(input, init);
      methods.push(init?.method ?? 'GET');
      if (failBeforeRequest) {
        failBeforeRequest = false;
        throw new TypeError('Failed to fetch');
      }
      if (forceConflict && init?.method === 'PUT') {
        forceConflict = false;
        const concurrent = createResponse();
        await handler({ method: 'PUT', headers: teacherHeaders(), body: {
          value: { ...fake.state()?.value, currencyBalances: { 7: 125, 8: 177 } },
          expectedUpdatedAt: fake.state()?.updated_at,
        } }, concurrent.response);
        assert.equal(concurrent.result().statusCode, 200);
      }
      const request = createResponse();
      await handler({
        method: init?.method ?? 'GET', headers: studentHeaders(7),
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      }, request.response);
      const result = request.result();
      statuses.push(result.statusCode);
      if (loseReceipt && init?.method === 'PUT' && result.statusCode === 200) {
        loseReceipt = false;
        throw new TypeError('Failed to fetch');
      }
      return Response.json(result.body, { status: result.statusCode });
    };
    try {
      const client = await server.ssrLoadModule('/src/lib/supabaseSettings.ts') as typeof import('../../src/lib/supabaseSettings.js');
      assert.equal(client.isSupabaseSettingsEnabled, true);
      const row = await client.loadSharedSettingsRow();
      assert.equal(row?.scope, 'student');
      assert.ok(row?.value && typeof row.value === 'object');
      assert.deepEqual(Reflect.get(row.value, 'currencyBalances'), { 7: 100 });
      assert.equal(Reflect.get(row.value, 'studentMissionVisibility'), null);
      assert.equal(Reflect.has(row.value, 'teacherOnly'), false);

      await client.updateStudentSharedSettings(7, (value) => {
        const reward = claimNumberBaseballRewardInSettings(value, 7, 'roundtrip-game', 20, createdAt);
        return { ...reward.value, studentNumberBaseball: { '7:2026-37': { attempts: [] } } };
      });
      assert.deepEqual(methods, ['GET', 'PUT'], '화면에서 조회한 학생 범위를 저장 전 다시 조회하지 않는다');
      await client.updateStudentSharedSettings(7, (value) => {
        const reward = claimDailyEmotionRewardInSettings(value, 7, '2026-09-07', createdAt);
        return { ...reward.value, studentEmotionHistory: { 7: [createStudentEmotionEntry(7, 'happy', '조회 후 저장', new Date(createdAt))] } };
      });
      forceConflict = true;
      await client.updateStudentSharedSettings(7, (value) => {
        assert.ok(value && typeof value === 'object');
        assert.deepEqual(Reflect.get(value, 'auctionItems'), initial.auctionItems);
        const reward = claimSudokuRewardInSettings(value, 7, 'roundtrip-sudoku', 5, createdAt);
        return { ...reward.value, studentSudoku: { '7:2026-37:easy': { cells: [] } } };
      });
      await client.updateStudentSharedSettings(7, (value) => {
        assert.ok(value && typeof value === 'object');
        return {
          ...value, version: 1,
          currencyBalances: normalizeCurrencyBalances(Reflect.get(value, 'currencyBalances')),
          currencyHistory: normalizeCurrencyHistory(Reflect.get(value, 'currencyHistory')),
          studentPets: { ...normalizeStudentPetStates(Reflect.get(value, 'studentPets')), 7: { ...otherPet, name: '내 펫' } },
          auctionAwards: normalizeAuctionAwards(Reflect.get(value, 'auctionAwards'), AUCTION_ITEM_IDS),
          auctionBids: { 'item-1': { amount: 10, bidder: 7 } },
          auctionBidHistory: { 'item-1': [{ itemId: 'item-1', amount: 10, bidder: 7, createdAt }] },
        };
      });
      const saved = fake.state()?.value;
      assert.ok(saved);
      assert.deepEqual(saved.currencyBalances, { 7: 130, 8: 177 });
      assert.deepEqual(normalizeCurrencyHistory(saved.currencyHistory)['8'], otherHistory);
      assert.equal(normalizeCurrencyHistory(saved.currencyHistory)['7'].length, 3);
      assert.deepEqual(saved.studentEconomy, initial.studentEconomy);
      assert.deepEqual(saved.auctionAwards, initial.auctionAwards);
      assert.deepEqual(saved.teacherOnly, initial.teacherOnly);
      assert.equal(saved.version, 42);
      assert.deepEqual(saved.auctionBids, { 'item-1': { amount: 10, bidder: 7 } });
      for (const field of ['studentPets', 'studentEmotionHistory', 'studentSudoku', 'studentNumberBaseball']) {
        const key = field === 'studentPets' || field === 'studentEmotionHistory' ? '8' : '8:legacy';
        assert.ok(saved[field] && typeof saved[field] === 'object');
        assert.deepEqual(Reflect.get(saved[field], key), Reflect.get(initial[field], key));
      }
      assert.equal(statuses.filter((status) => status === 409).length, 1);
      assert.ok(statuses.every((status) => status === 200 || status === 409));
      client.invalidateSharedSettingsCache();
      await client.updateStudentSharedSettings(7, (value) => claimSudokuRewardInSettings(value, 7, 'roundtrip-sudoku', 5, createdAt).value);
      assert.deepEqual(fake.state()?.value.currencyBalances, { 7: 130, 8: 177 });

      failBeforeRequest = true;
      client.invalidateSharedSettingsCache();
      await client.updateStudentSharedSettings(7, (value) => claimSudokuRewardInSettings(value, 7, 'network-retry', 5, createdAt).value);
      assert.equal(failBeforeRequest, false);
      assert.deepEqual(fake.state()?.value.currencyBalances, { 7: 135, 8: 177 });
      loseReceipt = true;
      let lostReceiptUpdaterCalls = 0;
      await client.updateStudentSharedSettings(7, (value) => {
        lostReceiptUpdaterCalls += 1;
        return claimSudokuRewardInSettings(value, 7, 'lost-receipt', 5, createdAt).value;
      });
      assert.equal(lostReceiptUpdaterCalls, 1, '응답 유실 복구는 이미 실행한 updater를 다시 호출하지 않는다');
      assert.equal(loseReceipt, false);
      assert.deepEqual(fake.state()?.value.currencyBalances, { 7: 140, 8: 177 });
      assert.equal(normalizeCurrencyHistory(fake.state()?.value.currencyHistory)['7'].length, 5);
      assert.deepEqual(fake.state()?.value.studentEconomy, initial.studentEconomy);
      failBeforeRequest = true;
      await client.updateStudentSharedSettings(7, (value) => claimSudokuRewardInSettings(value, 7, 'lost-receipt', 5, createdAt).value);
      assert.equal(failBeforeRequest, false);
      assert.deepEqual(fake.state()?.value.currencyBalances, { 7: 140, 8: 177 });

      const forbidden = createResponse();
      await handler({ method: 'PUT', headers: studentHeaders(7), body: {
        value: { currencyBalances: { 8: 999 } }, expectedUpdatedAt: fake.state()?.updated_at,
      } }, forbidden.response);
      assert.equal(forbidden.result().statusCode, 403);
      assert.deepEqual(fake.state()?.value.currencyBalances, { 7: 140, 8: 177 });
      await assert.rejects(client.updateStudentSharedSettings(8, () => ({ currencyBalances: { 8: 999 } })), /SHARED_API_HTTP_403/);
      assert.deepEqual(fake.state()?.value.currencyBalances, { 7: 140, 8: 177 });
      const beforeFailure = fake.state();
      let failedAttempts = 0;
      globalThis.fetch = async () => {
        failedAttempts += 1;
        throw new TypeError('Failed to fetch');
      };
      await assert.rejects(client.updateStudentSharedSettings(7, (value) => value), /Failed to fetch/);
      assert.equal(failedAttempts, 7, '조건부 저장 3회와 최초·최종 결과 확인 조회 각 2회로 제한한다');
      assert.deepEqual(fake.state(), beforeFailure);
    } finally {
      globalThis.fetch = originalFetch;
      await server.close();
    }
  });
});

test('공유 설정 전송은 불확실한 저장을 한 번만 적용하고 조회로 확인한다', async (context) => {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: false, envDir: false, logLevel: 'silent',
    server: { middlewareMode: true, watch: null },
    define: {
      'import.meta.env.PROD': 'true',
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://fake.invalid'),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
    },
  });
  const originalFetch = globalThis.fetch;
  const originalSetTimeout = globalThis.setTimeout;
  try {
    const client = await server.ssrLoadModule('/src/lib/supabaseSettings.ts') as typeof import('../../src/lib/supabaseSettings.js');
    const delays: number[] = [];
    context.mock.method(globalThis, 'setTimeout', (callback: () => void, delay?: number) => {
      delays.push(delay ?? 0);
      return originalSetTimeout(callback, delay === 45_000 || delay === 12_000 ? 20 : 0);
    });
    for (const scenario of ['lost', 'mismatch', 'conflict', '502', '503', '504', 'uncommitted-503', 'long-retry', 'invalid-receipt', 'request-timeout', 'body-timeout']) {
      client.invalidateSharedSettingsCache();
      let row = { id: 'school-timer-main', value: { counter: 0, nested: { a: 1, b: 2 } }, updated_at: '2026-09-07T00:00:00.000Z', scope: 'full' };
      let puts = 0;
      let updaterCalls = 0;
      let applied = 0;
      globalThis.fetch = async (input, init) => {
        assert.equal(String(input), '/api/shared-settings');
        if (init?.method !== 'PUT') return Response.json(row);
        puts += 1;
        if (puts === 1 && scenario === 'uncommitted-503') {
          return Response.json({}, { status: 503, headers: { 'Retry-After': '1' } });
        }
        if (puts === 1 && scenario === 'conflict') {
          row = { ...row, value: { ...row.value, counter: 10 }, updated_at: '2026-09-07T00:00:00.001Z' };
        }
        const body = JSON.parse(String(init.body));
        if (body.expectedUpdatedAt !== row.updated_at) return Response.json({}, { status: 409 });
        row = { ...row, value: { ...body.value, nested: { b: 2, a: 1 } }, updated_at: '2026-09-07T00:00:00.002Z' };
        applied += 1;
        if (puts === 1) {
          if (scenario === 'mismatch') row.value.counter += 10;
          if (scenario === 'lost' || scenario === 'mismatch') throw new TypeError('Failed to fetch');
          if (['502', '503', '504'].includes(scenario)) return Response.json({}, { status: Number(scenario), headers: { 'Retry-After': '1' } });
          if (scenario === 'long-retry') return Response.json({}, { status: 503, headers: { 'Retry-After': '999999' } });
          if (scenario === 'invalid-receipt') return Response.json({});
          if (scenario === 'request-timeout') return new Promise<Response>(() => {});
          if (scenario === 'body-timeout') return new Response(new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode('{')); } }));
        }
        return Response.json({ updatedAt: row.updated_at });
      };
      const save = client.updateSharedSettings((value) => {
        updaterCalls += 1;
        assert.ok(value && typeof value === 'object');
        const counter = Reflect.get(value, 'counter');
        assert.equal(typeof counter, 'number');
        return { ...value, counter: counter + 1 };
      });
      if (scenario === 'mismatch') {
        await assert.rejects(save, /SHARED_SETTINGS_SAVE_UNCONFIRMED/);
        assert.equal(row.value.counter, 11);
      } else {
        assert.equal(await save, row.updated_at);
        assert.equal(row.value.counter, scenario === 'conflict' ? 11 : 1);
      }
      assert.equal(updaterCalls, scenario === 'conflict' ? 2 : 1, scenario);
      assert.equal(applied, 1, scenario);
      assert.equal(puts, ['mismatch', 'conflict', 'uncommitted-503'].includes(scenario) ? 2 : 1, scenario);
    }
    assert.ok(delays.includes(1000), '짧은 Retry-After를 준수한다');
    assert.ok(delays.every((delay) => delay <= 3000 || delay === 45_000 || delay === 12_000), '긴 Retry-After는 재전송하지 않고 결과를 확인한다');
    client.invalidateSharedSettingsCache();
    globalThis.fetch = async () => Response.json({});
    let malformedUpdaterCalls = 0;
    await assert.rejects(client.updateSharedSettings(() => { malformedUpdaterCalls += 1; return {}; }), /INVALID_RESPONSE/);
    assert.equal(malformedUpdaterCalls, 0);
    let metadataCalls = 0;
    globalThis.fetch = async (input) => {
      assert.equal(String(input), '/api/shared-settings?metadata=1');
      metadataCalls += 1;
      if (metadataCalls === 1) return Response.json({}, { status: 503 });
      return Response.json({ updatedAt: 'metadata-recovered' });
    };
    assert.equal(await client.loadSharedSettingsUpdatedAt(), 'metadata-recovered');
    assert.equal(metadataCalls, 2);
    let overloadReads = 0;
    globalThis.fetch = async () => {
      overloadReads++;
      return Response.json({ error: 'SHARED_SETTINGS_READ_FAILED' }, { status: 502, headers: { 'Retry-After': '5' } });
    };
    await assert.rejects(client.loadSharedSettingsRow(), { retryAfterMs: 5000 });
    assert.equal(overloadReads, 1, 'DB 시간 초과 때 즉시 전체 조회를 반복하지 않는다');
    let stalledReads = 0;
    globalThis.fetch = async () => { stalledReads += 1; return new Promise<Response>(() => {}); };
    delays.length = 0;
    await assert.rejects(client.loadSharedSettingsRow(), /SHARED_SETTINGS_REQUEST_TIMEOUT/);
    assert.equal(stalledReads, 2, '멈춘 조회는 한 번만 재시도한다');
    assert.equal(delays.filter(delay => delay === 12_000).length, 2);
    assert.ok(!delays.includes(45_000), '조회에 저장용 45초 대기 시간을 사용하지 않는다');
    globalThis.fetch = async () => Response.json(null);
    assert.equal(await client.loadSharedSettingsRow(), null, '실패한 공용 조회를 제거하여 다음 조회가 복구된다');
  } finally {
    context.mock.restoreAll();
    globalThis.fetch = originalFetch;
    await server.close();
  }
});


test('조회 실패 진단은 단계와 시간만 남기고 원문·학생 내용·인증 정보를 기록하지 않는다', async (t) => {
  await withEnvironment(async () => {
    const log = t.mock.method(console, 'error', () => {});
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
      throw new DOMException('private-student-answer cookie=secret-token', 'TimeoutError');
    });
    const response = createResponse();
    const headers = new Map<string, string>();
    await handler({ method: 'GET', headers: studentHeaders(1) }, {
      ...response.response, setHeader: (name, value) => { headers.set(name, value); },
    });
    assert.equal(response.result().statusCode, 502);
    assert.equal(headers.get('Retry-After'), '5');
    assert.equal(log.mock.callCount(), 1);
    const fields: unknown = log.mock.calls[0].arguments[1];
    assert.ok(fields && typeof fields === 'object');
    assert.equal(Reflect.get(fields, 'stage'), 'snapshot');
    assert.equal(Reflect.get(fields, 'errorName'), 'TimeoutError');
    assert.equal(Reflect.get(fields, 'code'), 'SHARED_SETTINGS_READ_FAILED');
    assert.ok(Number.isFinite(Reflect.get(fields, 'elapsedMs')));
    assert.ok(!JSON.stringify(log.mock.calls).includes('secret-token'));
    assert.ok(!JSON.stringify(log.mock.calls).includes('private-student-answer'));
    fetchMock.mock.mockImplementation(async () => { throw new Error('STORAGE_DATABASE_HTTP_503'); });
    await handler({ method: 'GET', query: { metadata: '1' }, headers: studentHeaders(1) }, createResponse().response);
    assert.equal(Reflect.get(log.mock.calls[1].arguments[1], 'stage'), 'metadata');
    assert.equal(Reflect.get(log.mock.calls[1].arguments[1], 'code'), 'STORAGE_DATABASE_HTTP_503');
  });
});

test('teacher viewing an ordinary student reads only that scope and student cookies cannot switch numbers', async () => {
  await withEnvironment(async () => {
    const previous = process.env.STORAGE_PROTOCOL_VERSION;
    const original = globalThis.fetch;
    const fake = createStorageV2Fixture({ studentPets: { '7': { name: 'own' }, '8': { name: 'other' } } });
    const calls: string[] = [];
    process.env.STORAGE_PROTOCOL_VERSION = '2';
    globalThis.fetch = async (url, options) => {
      calls.push(String(url).split('/').pop() ?? '');
      return fake.fetch(url, options);
    };
    try {
      const read = async (headers: Record<string, string>) => {
        const output = createResponse();
        await handler({ method: 'GET', query: { overview: '1' }, headers }, output.response);
        return output.result();
      };
      const view = { 'x-storage-student-view': '7' };
      const result = await read({ ...teacherHeaders(), ...view });
      assert.equal(result.statusCode, 200);
      assert.match(JSON.stringify(result.body), /"own"/);
      assert.doesNotMatch(JSON.stringify(result.body), /"other"/);
      assert.equal((await read({ ...studentHeaders(8), ...view })).statusCode, 403);
      assert.equal((await read({ ...teacherHeaders(), 'x-storage-student-view': '0' })).statusCode, 400);
      assert.deepEqual(calls, ['storage_load_scope']);
      assert.equal((await read(teacherHeaders())).statusCode, 200);
      assert.equal(calls.at(-1), 'storage_load_snapshot');
    } finally {
      globalThis.fetch = original;
      if (previous === undefined) delete process.env.STORAGE_PROTOCOL_VERSION;
      else process.env.STORAGE_PROTOCOL_VERSION = previous;
    }
  });
});
