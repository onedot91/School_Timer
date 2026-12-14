import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  canReadSharedBackend,
  canWriteSharedBackend,
  resolveAppDataMode,
} from './dataMode.ts';
import { shouldEnableSupabaseSettings } from './supabaseSettings.ts';

test('개발 모드는 요청값에 따라 연습용 또는 보기 전용으로 정해진다', () => {
  // Given
  const isProduction = false;

  // When
  const mockMode = resolveAppDataMode(isProduction, undefined);
  const readonlyMode = resolveAppDataMode(isProduction, 'readonly');

  // Then
  assert.equal(mockMode, 'mock');
  assert.equal(readonlyMode, 'readonly');
});

test('배포 빌드는 개발 환경변수와 관계없이 운영 모드를 사용한다', () => {
  // Given
  const isProduction = true;

  // When
  const mode = resolveAppDataMode(isProduction, 'readonly');

  // Then
  assert.equal(mode, 'production');
});

test('보기 전용 모드는 공유 데이터를 읽되 쓸 수 없다', () => {
  // Given
  const mode = 'readonly';

  // When
  const canRead = canReadSharedBackend(mode);
  const canWrite = canWriteSharedBackend(mode);

  // Then
  assert.equal(canRead, true);
  assert.equal(canWrite, false);
});

test('기본 개발 모드는 보안 프록시가 있어도 공유 설정을 사용하지 않는다', () => {
  // Given
  const hasSupabaseCredentials = true;

  // When
  const enabled = shouldEnableSupabaseSettings({
    hasSupabaseCredentials,
    usesServerProxy: true,
    dataMode: 'mock',
  });

  // Then
  assert.equal(enabled, false);
});

test('보기 전용 모드는 보안 프록시가 연결되면 공유 설정을 읽는다', () => {
  // Given
  const hasSupabaseCredentials = true;

  // When
  const enabled = shouldEnableSupabaseSettings({
    hasSupabaseCredentials,
    usesServerProxy: true,
    dataMode: 'readonly',
  });

  // Then
  assert.equal(enabled, true);
});

test('보안 프록시가 없으면 익명 Supabase 설정 저장을 시도하지 않는다', () => {
  // Given
  const hasSupabaseCredentials = true;

  // When
  const enabled = shouldEnableSupabaseSettings({
    hasSupabaseCredentials,
    usesServerProxy: false,
    dataMode: 'production',
  });

  // Then
  assert.equal(enabled, false);
});

test('학생 설정 변경은 서버가 병합할 투영된 행만 사용한다', async () => {
  const source = await readFile(new URL('./supabaseSettings.ts', import.meta.url), 'utf8');
  const updateStart = source.indexOf('export const updateSharedSettings');
  const updateEnd = source.indexOf('\nexport const donateToClassGoal', updateStart);
  const updateSource = source.slice(updateStart, updateEnd);

  assert.doesNotMatch(source, /\/api\/shared-settings\?full=1/);
  assert.match(source, /'X-Storage-Projection': '1', 'X-Storage-Compact': '1'/);
  assert.match(updateSource, /loadWritableSharedSettingsRow\(\)/);
});

test('서버 프록시 모드에서는 Supabase 브라우저 클라이언트 없이 API를 호출한다', async () => {
  const source = await readFile(new URL('./supabaseSettings.ts', import.meta.url), 'utf8');
  const functionNames = [
    'fetchSharedSettingsRow',
    'fetchSharedSettingsUpdatedAt',
    'saveSharedSettings',
    'updateSharedSettings',
    'donateToClassGoal',
    'loadAnnouncementNote',
    'loadAnnouncementNoteHistory',
    'saveAnnouncementNote',
  ] as const;

  functionNames.forEach((functionName) => {
    const functionStart = source.indexOf(`const ${functionName}`);
    const functionEnd = source.indexOf('\nexport const ', functionStart + 1);
    const functionSource = source.slice(functionStart, functionEnd < 0 ? undefined : functionEnd);
    const proxyBranch = functionSource.indexOf('if (useServerProxy)');
    const browserClientGuard = functionSource.indexOf('if (!supabase)');

    assert.ok(proxyBranch >= 0, `${functionName}에 서버 프록시 분기가 있어야 합니다.`);
    assert.ok(
      browserClientGuard < 0 || proxyBranch < browserClientGuard,
      `${functionName}의 서버 프록시 분기는 브라우저 클라이언트 검사보다 먼저 실행되어야 합니다.`,
    );
  });
});

test('학생 저장 함수는 보기 전용에서 성공을 가장하지 않고 쓰기를 거절한다', async () => {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: false, envDir: false, logLevel: 'silent',
    server: { middlewareMode: true, watch: null },
    define: {
      'import.meta.env.PROD': 'false',
      'import.meta.env.VITE_DATA_MODE': JSON.stringify('readonly'),
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://readonly-test.supabase.co'),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
    },
  });
  const originalFetch = globalThis.fetch;
  let requests = 0;
  let updates = 0;
  globalThis.fetch = async () => { requests += 1; throw new Error('Unexpected network call'); };
  try {
    const client = await server.ssrLoadModule('/src/lib/supabaseSettings.ts') as typeof import('./supabaseSettings.js');
    assert.equal(client.isSupabaseSettingsEnabled, true);
    await assert.rejects(client.updateStudentSharedSettings(7, () => {
      updates += 1;
      return {};
    }), /READ_ONLY_DATA_MODE/);
    assert.equal(requests, 0);
    assert.equal(updates, 0);
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
});

test('기부 응답이 멈추면 기부를 다시 보내지 않고 처리 기록만 확인한다', async context => {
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
  try {
    const client = await server.ssrLoadModule('/src/lib/supabaseSettings.ts') as typeof import('./supabaseSettings.js');
    const progress = await server.ssrLoadModule('/src/lib/saveProgress.ts') as typeof import('./saveProgress.js');
    const schedule = globalThis.setTimeout;
    const deadlines: number[] = [];
    context.mock.method(globalThis, 'setTimeout', (callback: () => void, delay: number) => {
      deadlines.push(delay);
      return schedule(callback, 5);
    });
    const result = { donatedAmount: 6, balance: 94, totalAmount: 6, targetAmount: 500, completed: false };
    const requests: unknown[] = [];
    let scenario = '';
    context.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
      assert.equal(url, '/api/class-donation');
      requests.push(JSON.parse(String(init.body)));
      if (scenario === 'rejected') return Response.json({ error: 'CLASS_DONATION_COMPLETED' }, { status: 400 });
      if (scenario === 'success') return Response.json(result);
      if (requests.length === 2 && scenario !== 'stalled') {
        return Response.json(scenario === 'unknown' ? null : scenario === 'wrong' ? { ...result, donatedAmount: 7 } : result);
      }
      if (scenario === 'body') return new Response(new ReadableStream());
      return new Promise<Response>(() => {});
    });
    for (scenario of ['stalled', 'body', 'unknown', 'wrong', 'success', 'rejected']) {
      requests.length = deadlines.length = 0;
      const save = client.donateToClassGoal(7, 6, 'donation-test');
      if (scenario === 'body' || scenario === 'success') assert.deepEqual(await save, result);
      else await assert.rejects(save);
      assert.equal(progress.getSaveProgress(), false);
      const command = { protocolVersion: 2, studentNumber: 7, requestId: 'donation-test' };
      const single = scenario === 'success' || scenario === 'rejected';
      assert.deepEqual(deadlines, single ? [12000] : [12000, 4000]);
      assert.deepEqual(requests, [{ ...command, amount: 6 }, ...single ? [] : [{ ...command, receiptOnly: true }]]);
    }
  } finally {
    await server.close();
  }
});
