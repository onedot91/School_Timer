import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { ClassShopRejection } from './classShop.js';
import { ClassShopRequestError, loadPendingClassShopRequest, sendClassShopRequest, submitClassShopRequest, type ClassShopRequest } from './classShopClient.js';

const request: ClassShopRequest = { requestId: 'request-0001', command: { type: 'sell', buyer: 7, amount: 30, cashier: 2 } };
const sale = { id: 'request-0001', buyer: 7, amount: 30, cashier: 2, soldAt: '2026-12-23T02:00:00.000Z' };
const noWait = async () => undefined;

const withServer = (t: TestContext, reply: (call: number) => Response) => {
  const stored = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => { stored.set(key, value); },
    removeItem: (key: string) => { stored.delete(key); },
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage, location: { hash: '' }, addEventListener() {}, dispatchEvent() {} } });
  t.after(() => { Reflect.deleteProperty(globalThis, 'window'); });
  const bodies: unknown[] = [];
  t.mock.method(globalThis, 'fetch', async (input: unknown, init?: RequestInit) => {
    if (input !== '/api/student-economy') return new Response(null, { status: 204 });
    bodies.push(JSON.parse(String(init?.body)));
    return reply(bodies.length);
  });
  return bodies;
};

test('응답을 못 받으면 같은 요청 ID로 다시 보내고 확인되면 보관을 지운다', async (t) => {
  const bodies = withServer(t, (call) => {
    if (call === 1) throw new TypeError('offline');
    if (call === 2) return Response.json({ error: 'STORAGE_DATABASE_TIMEOUT' }, { status: 502 });
    return Response.json({ sales: [sale] });
  });
  assert.deepEqual(await submitClassShopRequest(request, sendClassShopRequest, noWait), [sale]);
  assert.equal(bodies.length, 3);
  assert.ok(bodies.every((body) => JSON.stringify(body) === JSON.stringify({ protocolVersion: 2, requestId: 'request-0001', classShop: request.command })));
  assert.equal(loadPendingClassShopRequest(), null);
});

test('끝내 확인하지 못한 요청은 새로고침 뒤에도 남는다', async (t) => {
  withServer(t, () => { throw new TypeError('offline'); });
  await assert.rejects(submitClassShopRequest(request, sendClassShopRequest, noWait), TypeError);
  assert.deepEqual(loadPendingClassShopRequest(), request);
});

test('고마가 모자라면 다시 보내지 않고 보관도 지운다', async (t) => {
  const bodies = withServer(t, () => Response.json({ error: 'CLASS_SHOP_INSUFFICIENT_CURRENCY', businessRejected: true }, { status: 400 }));
  await assert.rejects(submitClassShopRequest(request, sendClassShopRequest, noWait),
    (error: unknown) => error instanceof ClassShopRejection && error.code === 'CLASS_SHOP_INSUFFICIENT_CURRENCY');
  assert.equal(bodies.length, 1);
  assert.equal(loadPendingClassShopRequest(), null);
});

test('권한이 끊긴 요청은 반복하지 않지만 결과를 모르므로 남겨 둔다', async (t) => {
  const bodies = withServer(t, () => Response.json({ error: 'DEVICE_REGISTRATION_REQUIRED' }, { status: 401 }));
  await assert.rejects(submitClassShopRequest(request, sendClassShopRequest, noWait),
    (error: unknown) => error instanceof ClassShopRequestError && error.status === 401);
  assert.equal(bodies.length, 1);
  assert.deepEqual(loadPendingClassShopRequest(), request);
});
