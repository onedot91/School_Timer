import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('Netlify and Vercel deployment headers deny unused browser capabilities', async () => {
  const netlify = await readFile(new URL('../../netlify.toml', import.meta.url), 'utf8');
  const vercel = JSON.parse(await readFile(new URL('../../vercel.json', import.meta.url), 'utf8')) as {
    readonly regions?: readonly string[];
    readonly headers?: readonly {
      readonly headers?: readonly { readonly key?: string; readonly value?: string }[];
    }[];
  };
  const vercelHeaders = Object.fromEntries(
    (vercel.headers?.[0]?.headers ?? []).flatMap((header) => (
      header.key && header.value ? [[header.key, header.value]] : []
    )),
  );
  const permissionsPolicy = /"Permissions-Policy"\s*=\s*"([^"]+)"/.exec(netlify)?.[1];
  const contentSecurityPolicy = /"Content-Security-Policy"\s*=\s*"([^"]+)"/.exec(netlify)?.[1];

  assert.deepEqual(vercel.regions, ['icn1']);
  assert.equal(permissionsPolicy, 'camera=(), microphone=(), geolocation=()');
  assert.equal(vercelHeaders['Permissions-Policy'], permissionsPolicy);
  assert.equal(vercelHeaders['Content-Security-Policy'], contentSecurityPolicy);
  assert.doesNotMatch(contentSecurityPolicy ?? '', /supabase\.co/);
  assert.match(contentSecurityPolicy ?? '', /style-src[^;]*https:\/\/cdn\.jsdelivr\.net/);
  assert.match(contentSecurityPolicy ?? '', /style-src[^;]*https:\/\/fonts\.googleapis\.com/);
  assert.match(contentSecurityPolicy ?? '', /font-src[^;]*https:\/\/cdn\.jsdelivr\.net/);
  assert.match(contentSecurityPolicy ?? '', /font-src[^;]*https:\/\/fonts\.gstatic\.com/);
});

test('배포 번호가 붙은 화면 코드만 브라우저에 오래 보관하고 첫 페이지는 매번 확인한다', async () => {
  const netlify = await readFile(new URL('../../netlify.toml', import.meta.url), 'utf8');
  const vercel = JSON.parse(await readFile(new URL('../../vercel.json', import.meta.url), 'utf8')) as {
    readonly headers: readonly { readonly source: string; readonly headers: readonly { readonly key: string; readonly value: string }[] }[];
  };
  const cacheRules = Object.fromEntries(vercel.headers.flatMap(({ source, headers }) => headers
    .filter(({ key }) => key === 'Cache-Control').map(({ value }) => [source, value])));

  assert.deepEqual(cacheRules, {
    '/': 'no-cache',
    '/index.html': 'no-cache',
    '/app-startup.js': 'no-cache',
    '/assets/(.*)': 'public, max-age=31536000, immutable',
  });
  assert.match(netlify, /for = "\/assets\/\*"\s*\[headers\.values\]\s*"Cache-Control" = "public, max-age=31536000, immutable"/);
});
