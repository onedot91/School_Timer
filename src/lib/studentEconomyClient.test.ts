import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';

import { canonicalStorageJson } from './storageV2Codec.js';
import { loadStudentEconomyReceipt, mergeStudentEconomyLife, StudentEconomyRequestError, updateStudentEconomy } from './studentEconomyClient.js';
import { applyStudentEconomyAction, createStudentEconomyState } from './studentEconomy.js';
import { normalizeStudentLifeState } from './studentLife.js';
import { collectSaveFailureDiagnostics } from './saveFailureDiagnostics.js';

const successfulResponse = () => Response.json({
  balance: 115,
  currencyBalanceEntries: { 1: 115 },
  currencyHistoryEntries: { 1: [] },
  studentEconomy: createStudentEconomyState(),
  studentLife: normalizeStudentLifeState({}),
  message: 'saved',
  applied: true,
  updatedAt: 'v2',
});

const committedReceipt = async (action: unknown) => {
  const bytes = new TextEncoder().encode(canonicalStorageJson({ action: 'student-economy', payload: { studentNumber: 1, action } }));
  const payloadHash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return { status: 'committed', action: 'student-economy', payloadHash, committedAt: '2026-09-09T00:00:00Z', result: await successfulResponse().json() };
};

test('오프라인 감지 후에는 즉시 영수증 조회를 소진하지 않고 실제 조회 횟수를 보고한다', async context => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: false } });
  const methods: string[] = [];
  context.mock.method(globalThis, 'fetch', async (_input: unknown, init?: RequestInit) => {
    methods.push(init?.method ?? 'GET');
    throw new TypeError('Load failed');
  });
  try {
    await assert.rejects(updateStudentEconomy({ studentNumber: 1, action: { type: 'deposit', amount: 30 }, requestId: 'offline-economy' }),
      (error: unknown) => error instanceof StudentEconomyRequestError && error.code === 'STUDENT_ECONOMY_CONFIRMATION_REQUIRED'
        && Reflect.get(error, 'retryCount') === 0);
    assert.deepEqual(methods, ['POST']);
  } finally {
    if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator); else Reflect.deleteProperty(globalThis, 'navigator');
  }
});

test('학생 거래는 v2 요청을 한 번 보내고 업무 거절은 재전송하지 않는다', async () => {
  const originalFetch = globalThis.fetch;
  const bodies: unknown[] = [];
  globalThis.fetch = async (_input, init) => {
    assert.equal(new Headers(init?.headers).get('X-Storage-Projection'),'1');
    bodies.push(JSON.parse(String(init?.body)));
    return Response.json({ error: 'INSUFFICIENT_AVAILABLE_CURRENCY', businessRejected: true }, { status: 400 });
  };
  try {
    await assert.rejects(updateStudentEconomy({ studentNumber: 1, action: { type: 'deposit', amount: 30 }, requestId: 'insufficient-money' }),
      (error: unknown) => error instanceof StudentEconomyRequestError && error.code === 'INSUFFICIENT_AVAILABLE_CURRENCY');
    assert.deepEqual(bodies, [{ protocolVersion: 2, studentNumber: 1, action: { type: 'deposit', amount: 30 }, requestId: 'insufficient-money' }]);
  } finally { globalThis.fetch = originalFetch; }
});

test('거래 응답이 끊겨도 전송을 반복하지 않고 같은 요청의 확정 영수증을 조회한다', async () => {
  const originalFetch = globalThis.fetch;
  const requests: { url: string; method: string }[] = [];
  globalThis.fetch = async (input, init) => {
    assert.equal(new Headers(init?.headers).get('X-Storage-Projection'),'1');
    requests.push({ url: String(input), method: init?.method ?? 'GET' });
    if (init?.method === 'POST') throw new TypeError('Load failed');
    return Response.json(String(input).includes('receiptOnly=1') ? await committedReceipt({ type: 'deposit', amount: 30 }) : { status: 'committed', result: await successfulResponse().json() });
  };
  try {
    const result = await updateStudentEconomy({ studentNumber: 1, action: { type: 'deposit', amount: 30 }, requestId: 'lost-response-id' });
    assert.equal(result.balance, 115);
    assert.deepEqual(requests.map(({ method }) => method), ['POST', 'GET', 'GET']);
    const query = new URL(requests[1].url, 'https://school.example').searchParams;
    assert.equal(query.get('requestId'), 'lost-response-id');
    assert.equal(query.get('studentNumber'), '1');
  } finally { globalThis.fetch = originalFetch; }
});

/** 확인 대기 시간을 실제로 기다리지 않고 기록만 한다. */
const skipConfirmationDelays = (context: TestContext) => {
  const originalSetTimeout = globalThis.setTimeout;
  const delays: number[] = [];
  context.mock.method(globalThis, 'setTimeout', (callback: () => void, delay = 0) => {
    if (delay >= 45_000) return originalSetTimeout(callback, delay);
    delays.push(delay);
    return originalSetTimeout(callback, 0);
  });
  return delays;
};

test('서버가 시간 초과로 답한 뒤 몇 초 늦게 저장된 뽑기도 실패가 아니라 성공으로 확인한다', async context => {
  const delays = skipConfirmationDelays(context);
  const action = { type: 'draw_character' as const };
  let posts = 0;
  context.mock.method(globalThis, 'fetch', async (input: unknown, init?: RequestInit) => {
    if (init?.method === 'POST') { posts += 1; return Response.json({ error: 'STORAGE_DATABASE_TIMEOUT' }, { status: 502 }); }
    // DB 문장 제한이 8초이므로, 실패 응답 뒤에도 그만큼 늦게 저장이 끝날 수 있다.
    if (delays.reduce((sum, delay) => sum + delay, 0) < 8000) return Response.json({ status: 'unknown' });
    return Response.json(String(input).includes('receiptOnly=1') ? await committedReceipt(action)
      : { status: 'committed', result: await successfulResponse().json() });
  });
  const result = await updateStudentEconomy({ studentNumber: 1, action, requestId: 'late-commit-draw' });
  assert.equal(result.applied, true);
  assert.equal(result.balance, 115);
  assert.equal(posts, 1, '늦은 저장을 기다리는 동안 뽑기를 다시 보내지 않는다');
});

test('영수증 조회 자체가 실패하면 늦은 저장 대기 시간까지 조회를 늘리지 않는다', async context => {
  skipConfirmationDelays(context);
  let receipts = 0;
  context.mock.method(globalThis, 'fetch', async (_input: unknown, init?: RequestInit) => {
    if (init?.method !== 'POST') receipts += 1;
    throw new TypeError('Load failed');
  });
  await assert.rejects(updateStudentEconomy({ studentNumber: 1, action: { type: 'deposit', amount: 30 }, requestId: 'receipt-network-failure' }), /CONFIRMATION_REQUIRED/);
  assert.equal(receipts, 3);
});

test('조회로 저장을 확정하지 못하면 수동 재시도 필요 상태를 유지한다', async context => {
  skipConfirmationDelays(context);
  const originalFetch = globalThis.fetch;
  let writes = 0;
  globalThis.fetch = async (_input, init) => {
    if (init?.method === 'POST') { writes += 1; throw new DOMException('timed out', 'TimeoutError'); }
    return Response.json({ status: 'unknown' });
  };
  try {
    await assert.rejects(updateStudentEconomy({ studentNumber: 1, action: { type: 'deposit', amount: 30 }, requestId: 'uncertain-request' }),
      (error: unknown) => {
        assert.ok(error instanceof StudentEconomyRequestError);
        assert.equal(error.code, 'STUDENT_ECONOMY_CONFIRMATION_REQUIRED');
        const diagnostics = collectSaveFailureDiagnostics(error);
        assert.equal(diagnostics?.errorName, 'TimeoutError');
        assert.equal(diagnostics?.stage, 'receipt');
        assert.equal(diagnostics?.retryCount, 7);
        assert.equal(diagnostics?.httpStatus, undefined);
        return true;
      });
    assert.equal(writes, 1);
  } finally { globalThis.fetch = originalFetch; }
});

test('거래 응답이 잘못되면 저장 성공으로 반환하지 않는다', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json(null);
  try {
    await assert.rejects(updateStudentEconomy({ studentNumber: 1, action: { type: 'select_character', characterId: null }, requestId: 'invalid-response' }), /CONFIRMATION_REQUIRED/);
  } finally { globalThis.fetch = originalFetch; }
});

test('잘못된 거래 map이나 누락된 상태를 기본값 성공으로 바꾸지 않는다', async () => {
  const originalFetch = globalThis.fetch;
  try {
    for (const [index, invalid] of [
      { currencyBalanceEntries: { 1: 'bad' } }, { currencyHistoryEntries: { 1: null } },
      { studentEconomy: {} }, { studentLife: {} },
    ].entries()) {
      globalThis.fetch = async () => Response.json({ ...await successfulResponse().json(), ...invalid });
      await assert.rejects(updateStudentEconomy({ studentNumber: 1, action: { type: 'select_character', characterId: null }, requestId: `invalid-map-${index}` }), /CONFIRMATION_REQUIRED/);
    }
  } finally { globalThis.fetch = originalFetch; }
});

test('서버 거래 로직의 기존 입금 응답은 저장 성공으로 수신한다', async () => {
  const originalFetch = globalThis.fetch;
  const action = { type: 'deposit' as const, amount: 20 };
  const transaction = applyStudentEconomyAction({ state: createStudentEconomyState(), action, wallet: 100, availableWallet: 100, requestId: 'legacy-deposit' });
  globalThis.fetch = async () => Response.json({ balance: transaction.wallet, currencyBalanceEntries: { 1: transaction.wallet }, currencyHistoryEntries: { 1: [] }, studentEconomy: transaction.state, studentLife: normalizeStudentLifeState({}), message: transaction.message, applied: transaction.applied, updatedAt: 'v2' });
  try {
    const result = await updateStudentEconomy({ studentNumber: 1, action, requestId: 'legacy-deposit' });
    assert.equal(result.balance, 80);
    assert.equal(result.refreshPending, undefined);
    assert.ok(result.studentEconomy);
    assert.equal(result.studentEconomy.deposit, 20);
  } finally { globalThis.fetch = originalFetch; }
});

test('서버 점검이나 긴 대기 응답은 자동 재전송하지 않는다', async () => {
  const originalFetch = globalThis.fetch;
  try {
    for (const [status, error] of [[503, 'STORAGE_MAINTENANCE'], [429, 'TOO_MANY_REQUESTS']] as const) {
      let attempts = 0;
      globalThis.fetch = async () => { attempts += 1; return Response.json({ error }, { status }); };
      await assert.rejects(updateStudentEconomy({ studentNumber: 1, action: { type: 'select_character', characterId: null }, requestId: 'paused-request' }), new RegExp(error));
      assert.equal(attempts, 1);
    }
  } finally { globalThis.fetch = originalFetch; }
});

test('본문 연결 실패와 상태 조회 실패가 계속되어도 성공으로 숨기지 않는다', async () => {
  const originalFetch = globalThis.fetch;
  let attempts = 0;
  globalThis.fetch = async () => {
    attempts += 1;
    return new Response(new ReadableStream({ start(controller) { controller.error(new TypeError('terminated')); } }));
  };
  try {
    await assert.rejects(updateStudentEconomy({ studentNumber: 1, action: { type: 'select_character', characterId: null }, requestId: 'body-failure' }), /CONFIRMATION_REQUIRED/);
    assert.equal(attempts, 4);
  } finally { globalThis.fetch = originalFetch; }
});

test('25개 거래의 응답 유실 뒤 늦게 확정된 영수증은 재저장 없이 확인한다', async context => {
  const writes: string[] = [];
  const reads = new Map<string, number>();
  const action = { type: 'deposit' as const, amount: 30 };
  context.mock.method(globalThis, 'fetch', async (input: unknown, init?: RequestInit) => {
    if (init?.method === 'POST') {
      writes.push(String(init.body));
      throw new TypeError('Load failed');
    }
    const url = new URL(String(input), 'https://school.example');
    const id = url.searchParams.get('requestId') ?? '';
    if (url.searchParams.has('receiptOnly')) {
      const count = (reads.get(id) ?? 0) + 1;
      reads.set(id, count);
      return Response.json(count < 3 ? { status: 'unknown' } : await committedReceipt(action));
    }
    return Response.json({ status: 'committed', result: await successfulResponse().json() });
  });
  const results = await Promise.all(Array.from({ length: 25 }, (_, index) => updateStudentEconomy({
    studentNumber: 1, action, requestId: `delayed-receipt-${index}`,
  })));
  assert.equal(writes.length, 25);
  assert.equal(new Set(writes).size, 25);
  assert.deepEqual([...reads.values()], Array(25).fill(3));
  assert.ok(results.every(result => result.balance === 115));
});

test('부분 경제 응답은 캐시의 도서·실패 이야기와 다른 지갑을 비우지 않는다', async () => {
  const { acceptStorageProjection, captureStorageResponseContext } = await import('./storageResponseOrder.js');
  const { splitStorageState } = await import('./storageV2Codec.js');
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const originalFetch = globalThis.fetch;
  Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:{getItem:()=> '1'}}});
  try {
    const life=normalizeStudentLifeState({books:[{id:'preserved-book',studentNumber:1,title:'책',author:'작가',pageCount:20,colorIndex:1,createdAt:'2026-09-08T00:00:00Z'}]});
    assert.equal(life.books.length,1);
    const context=captureStorageResponseContext();
    acceptStorageProjection(context,{value:{currencyBalances:{1:145,2:777},currencyHistory:{1:[],2:[]},studentEconomy:{1:createStudentEconomyState()},studentLife:life},updatedAt:'2026-09-08T00:00:00Z',scope:'student'});
    const partial={currencyBalances:{1:115},currencyHistory:{1:[]},studentEconomy:{1:createStudentEconomyState()},studentLife:{letters:[],failureProfileAssignments:{}}};
    const encoded=splitStorageState(partial);
    const revisions=Object.fromEntries([...encoded.resources.map(row=>[row.resource_key,2]),['wallet:1',2]]);
    globalThis.fetch=async()=>Response.json({...await successfulResponse().json(),updatedAt:'2026-09-08T00:00:01Z',storagePatch:{...encoded,revisions,historyStudents:[1],deletedKeys:[],complete:false}});
    const result=await updateStudentEconomy({studentNumber:1,action:{type:'deposit',amount:30},requestId:'partial-response-id'});
    assert.ok(result.studentLife);
    assert.deepEqual(result.studentLife.books,life.books);
    assert.equal(result.balance,115);
  } finally {globalThis.fetch=originalFetch;if(originalWindow)Object.defineProperty(globalThis,'window',originalWindow);else Reflect.deleteProperty(globalThis,'window');}
});

test('프로필 부분 결과를 저장할 때 기존 도서와 타인 프로필·편지 읽음 상태를 보존한다', async () => {
  const { FAILURE_PROFILE_IMAGES } = await import('./failureExhibition.js');
  const current=normalizeStudentLifeState({
    books:[{id:'profile-keeps-book',studentNumber:1,title:'기존 책',author:'작가',pageCount:20,colorIndex:1,createdAt:'2026-09-08T00:00:00Z'}],
    letters:[{id:'profile-keeps-read',recipient:1,senderLabel:'선생님',title:'기존 편지',content:'내용',createdAt:'2026-09-08T00:00:00Z',readAt:'2026-09-08T00:10:00Z'}],
    failureProfileAssignments:{1:FAILURE_PROFILE_IMAGES[0],2:FAILURE_PROFILE_IMAGES[1]},
  });
  const incoming=normalizeStudentLifeState({letters:current.letters.map(letter=>({...letter,readAt:null})),failureProfileAssignments:{1:FAILURE_PROFILE_IMAGES[2]}});
  const saved=mergeStudentEconomyLife(current,incoming);
  assert.equal(saved.failureProfileAssignments['1'],FAILURE_PROFILE_IMAGES[2]);
  assert.equal(saved.failureProfileAssignments['2'],FAILURE_PROFILE_IMAGES[1]);
  assert.deepEqual(saved.books,current.books);
  assert.equal(saved.letters[0]?.readAt,'2026-09-08T00:10:00Z');
});


test('경제 저장 영수증 확인 뒤 화면 조회만 실패하면 잔액 기본값 없이 저장 완료를 반환한다', async context => {
  const action = { type: 'deposit', amount: 30 };
  const requests: string[] = [];
  context.mock.method(globalThis, 'fetch', async (url: unknown, init?: RequestInit) => {
    requests.push(init?.method ?? 'GET');
    if (init?.method === 'POST') throw new TypeError('response lost');
    if (String(url).includes('receiptOnly=1')) return Response.json(await committedReceipt(action));
    return Response.json({ error: 'DISPLAY_UNAVAILABLE' }, { status: 503 });
  });
  const result = await updateStudentEconomy({ studentNumber: 1, action: { type: 'deposit', amount: 30 }, requestId: 'committed-display-lost' });
  assert.equal(result.refreshPending, true);
  assert.equal(result.applied, true);
  assert.equal(result.balance, null);
  assert.equal(result.currencyBalanceEntries, null);
  assert.equal(result.studentLife, null);
  assert.deepEqual(requests, ['POST', 'GET', 'GET']);
});

test('경제 영수증의 요청 내용 해시가 다르면 확정하거나 화면에 적용하지 않는다', async context => {
  let reads = 0;
  context.mock.method(globalThis, 'fetch', async () => { reads++; return Response.json(await committedReceipt({ type: 'deposit', amount: 40 })); });
  await assert.rejects(loadStudentEconomyReceipt(1, 'mismatched-receipt', { type: 'deposit', amount: 30 }), /STORAGE_REQUEST_REUSED/);
  assert.equal(reads, 1);
});

test('경제 영수증 조회 장애를 미저장으로 반환하지 않는다', async context => {
  context.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'STATUS_UNAVAILABLE' }, { status: 503 }));
  await assert.rejects(loadStudentEconomyReceipt(1, 'receipt-unavailable', { type: 'deposit', amount: 30 }), /STUDENT_ECONOMY_STATUS_UNAVAILABLE/);
});
