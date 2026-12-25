import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../../public/app-startup.js', import.meta.url), 'utf8');

const ORIGIN = 'https://school.example';
type StartupEvent = { preventDefault: () => void; payload?: unknown };
type AssetResponse = { ok: boolean; arrayBuffer: () => Promise<ArrayBuffer> };

function setup(storage = new Map<string, string>(), online = true, storageBlocked = false, respond: (url: string, cache?: string) => Promise<boolean> = async () => true) {
  const listeners = new Map<string, (event?: StartupEvent) => void>();
  const requests: string[] = [];
  let giveUpWaiting: (() => void) | undefined;
  const startup = { isConnected: true };
  const message = { textContent: '로딩' };
  let click: (() => void) | undefined;
  const reload = { hidden: true, addEventListener: (_name: string, handler: () => void) => { click = handler; } };
  let timeout: (() => void) | undefined;
  let observe: (() => void) | undefined;
  let reloadCount = 0;
  let disconnected = false;
  const documentElement = { dataset: {} };
  const context = {
    navigator: { onLine: online },
    sessionStorage: {
      getItem: (key: string) => { if (storageBlocked) throw new Error('blocked'); return storage.get(key) ?? null; },
      setItem: (key: string, value: string) => storage.set(key, value),
    },
    URL,
    fetch: async (url: string, options?: { cache?: string }): Promise<AssetResponse> => {
      requests.push(options?.cache ? `${options.cache} ${url}` : url);
      return { ok: await respond(url, options?.cache), arrayBuffer: async () => new ArrayBuffer(0) };
    },
    document: {
      documentElement,
      querySelectorAll: (selector: string) => {
        assert.equal(selector, 'link[href*="/assets/"], script[src*="/assets/"]');
        return [{ src: `${ORIGIN}/assets/index-A.js?dpl=dpl_A` }, { href: `${ORIGIN}/assets/index-A.css?dpl=dpl_A` }];
      },
      getElementById: (id: string) => ({ 'app-startup': startup, 'app-startup-message': message, 'app-startup-reload': reload })[id],
    },
    window: {
      schoolChunkRecovery: undefined as { canReload: () => boolean; stop: () => void; tryReload: () => boolean } | undefined,
      setTimeout: (callback: () => void, delay: number) => {
        if (delay === 3000) { giveUpWaiting = callback; return 2; }
        assert.equal(delay, 15000); timeout = callback; return 1;
      },
      clearTimeout: () => { timeout = undefined; },
      addEventListener: (name: string, handler: (event?: StartupEvent) => void) => listeners.set(name, handler),
      removeEventListener: (name: string) => listeners.delete(name),
      location: { origin: ORIGIN, reload: () => { reloadCount++; } },
    },
    MutationObserver: class {
      constructor(callback: () => void) { observe = callback; }
      observe() {}
      disconnect() { disconnected = true; }
    },
  };
  runInNewContext(source, context);
  assert.ok(context.window.schoolChunkRecovery);
  let prevented = 0;
  return {
    recovery: context.window.schoolChunkRecovery,
    startup, message, reload, listeners, documentElement, requests,
    failChunk: (payload?: unknown) => listeners.get('vite:preloadError')?.({ preventDefault: () => { prevented++; }, payload }),
    prevented: () => prevented, giveUpWaiting: () => giveUpWaiting?.(),
    tick: () => timeout?.(), commit: () => { startup.isConnected = false; observe?.(); },
    click: () => click?.(), reloadCount: () => reloadCount, disconnected: () => disconnected,
  };
}

/** 새로 받기와 다시 열기는 비동기라 남은 작업이 끝날 때까지 기다린다. */
const settle = () => new Promise<void>((resolve) => { setImmediate(resolve); });

test('앱이 시작되지 않아도 15초 후 복구 버튼을 표시하며 자동 새로고침하지 않는다', () => {
  const state = setup();
  assert.equal(state.reload.hidden, true);
  state.tick();
  assert.equal(state.reload.hidden, false);
  assert.match(state.message.textContent, /시간이 걸리고/);
  assert.equal(state.reloadCount(), 0);
  state.click();
  assert.equal(state.reloadCount(), 1);
});

test('React 시작 후 초기 안내 타이머와 오류 감시를 해제한다', () => {
  const state = setup();
  state.commit();
  state.tick();
  assert.equal(state.reload.hidden, true);
  assert.equal(state.disconnected(), true);
  assert.equal(state.listeners.has('error'), false);
  assert.equal(state.listeners.has('unhandledrejection'), false);
});

test('이미 조작한 화면의 청크 오류는 자동 새로고침하지 않는다', async () => {
  const state = setup();
  state.listeners.get('pointerdown')?.();
  state.failChunk();
  await settle();
  assert.match(state.message.textContent, /새 버전/);
  assert.deepEqual(state.documentElement.dataset, { appChunkFailed: 'true' });
  assert.equal(state.reloadCount(), 0);
});

test('초기 청크 오류는 탭당 한 번만 새로고침하고 반복 실패는 복구 화면으로 전달한다', async () => {
  const storage = new Map<string, string>();
  const state = setup(storage);
  state.failChunk();
  state.failChunk();
  await settle();
  assert.equal(state.reloadCount(), 1);
  assert.equal(state.prevented(), 2);
  assert.deepEqual(state.documentElement.dataset, {});
  const nextPage = setup(storage);
  nextPage.failChunk();
  await settle();
  assert.equal(nextPage.reloadCount(), 0);
  assert.deepEqual(nextPage.documentElement.dataset, { appChunkFailed: 'true' });
});

test('오프라인과 저장소 차단은 자동 복구하지 않는다', async () => {
  for (const state of [setup(new Map(), false), setup(new Map(), true, true)]) {
    state.failChunk();
    await settle();
    assert.equal(state.reloadCount(), 0);
  }
});

test('미보관 내용 또는 앱 화면 표시 후에는 자동 복구하지 않는다', async () => {
  const unsafe = setup();
  unsafe.recovery.canReload = () => false;
  const ready = setup();
  ready.recovery.stop();
  for (const state of [unsafe, ready]) {
    state.failChunk();
    await settle();
    assert.equal(state.reloadCount(), 0);
    assert.deepEqual(state.documentElement.dataset, { appChunkFailed: 'true' });
  }
});

const MISSING_CHUNK = `${ORIGIN}/assets/AuctionPage-A.js?dpl=dpl_A`;
const chunkError = (url = MISSING_CHUNK) => new TypeError(`Failed to fetch dynamically imported module: ${url}`);
/** 배포를 되돌린 뒤: 서버에는 파일이 있지만 브라우저에는 예전 404 응답이 보관돼 있다. */
const staleMissing = async (url: string, cache?: string) => url !== MISSING_CHUNK || cache === 'reload';

test('보관된 404 때문에 열리지 않으면 그 파일만 새로 받은 뒤 다시 연다', async () => {
  const state = setup(new Map(), true, false, staleMissing);
  state.failChunk(chunkError());
  assert.equal(state.reloadCount(), 0);
  await settle();
  assert.deepEqual(state.requests.filter((request) => request.startsWith('reload ')), [`reload ${MISSING_CHUNK}`]);
  assert.equal(state.reloadCount(), 1);
});

test('자동으로 다시 열 수 없으면 버튼을 누르기 전에 새로 받아 둔다', async () => {
  const state = setup(new Map(), true, false, staleMissing);
  state.recovery.stop();
  state.failChunk(chunkError());
  await settle();
  assert.ok(state.requests.includes(`reload ${MISSING_CHUNK}`));
  assert.equal(state.reloadCount(), 0);
});

test('첫 화면 파일이 404로 보관돼 앱이 시작되지 않아도 안내와 함께 새로 받아 둔다', async () => {
  const entry = `${ORIGIN}/assets/index-A.js?dpl=dpl_A`;
  const state = setup(new Map(), true, false, async (url, cache) => url !== entry || cache === 'reload');
  state.tick();
  await settle();
  assert.deepEqual(state.requests.filter((request) => request.startsWith('reload ')), [`reload ${entry}`]);
  assert.equal(state.reloadCount(), 0);
});

test('새로 받기가 끝나지 않아도 3초 뒤에는 다시 연다', async () => {
  const state = setup(new Map(), true, false, () => new Promise<boolean>(() => {}));
  state.failChunk(chunkError());
  await settle();
  assert.equal(state.reloadCount(), 0);
  state.giveUpWaiting();
  await settle();
  assert.equal(state.reloadCount(), 1);
});

test('다른 사이트 주소는 새로 받지 않는다', async () => {
  const state = setup();
  state.failChunk(chunkError('https://external.example/assets/Secret.js'));
  await settle();
  assert.ok(state.requests.length > 0);
  assert.ok(state.requests.every((request) => request.includes(ORIGIN)));
});
