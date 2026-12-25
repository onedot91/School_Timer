import assert from 'node:assert/strict';
import { mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { build } from 'vite';
import { deploymentAssets } from '../../dev/deploymentAssets';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

test('Vite 설정이 불러오는 로컬 빌드 파일은 Vercel 배포에서 제외되지 않는다', async () => {
  const root = path.resolve(import.meta.dirname, '../..');
  const source = await readFile(path.join(root, 'vite.config.ts'), 'utf8');
  const dependencies = [...source.matchAll(/from\s+['"](\.\/[^'"]+)['"]/g)]
    .map(match => `${match[1].slice(2)}.ts`);
  assert.ok(dependencies.length > 0);
  for (const file of dependencies) {
    const result = spawnSync('git', ['-c', `core.excludesFile=${path.join(root, '.vercelignore')}`,
      'check-ignore', '--no-index', file], { cwd: root, encoding: 'utf8' });
    assert.ifError(result.error);
    assert.equal(result.status, 1, `${file} is excluded from the Vercel build: ${result.stdout}${result.stderr}`);
  }
});

test('배포 ID가 붙은 지연 CSS는 stylesheet로 적용하고 로드가 끝난 뒤 화면을 연다', async () => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'school-css-preload-')));
  await writeFile(path.join(root, 'package.json'), '{"type":"module"}');
  await writeFile(path.join(root, 'index.html'), '<script type="module" src="/main.js"></script>');
  await writeFile(path.join(root, 'main.js'), 'window.openPage = () => import("./page.js");');
  await writeFile(path.join(root, 'page.js'), 'import "./page.css"; export const ready = true;');
  await writeFile(path.join(root, 'page.css'), '.classword-grid { display: grid; }');
  const result = await build({ root, configFile: false, logLevel: 'silent', plugins: [deploymentAssets('dpl_CssTest')],
    build: { modulePreload: { polyfill: false }, minify: true } });
  assert.ok(!Array.isArray(result) && 'output' in result);
  const entry = result.output.find(output => output.type === 'chunk' && output.isEntry);
  assert.ok(entry);
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const links: { rel: string; href: string; events: Map<string, () => void> }[] = [];
  const browser: { openPage?: () => Promise<unknown> } = {};
  Object.defineProperty(globalThis, 'window', { configurable: true, value: browser });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {
    getElementsByTagName: () => links,
    querySelector: () => null,
    createElement: () => ({ rel: '', href: '', events: new Map<string, () => void>(),
      addEventListener(this: { events: Map<string, () => void> }, name: string, listener: () => void) { this.events.set(name, listener); } }),
    head: { appendChild: (link: typeof links[number]) => { links.push(link); } },
  } });
  try {
    await import(pathToFileURL(path.join(root, 'dist', entry.fileName)).href);
    assert.ok(browser.openPage);
    let completed = false;
    const loading = browser.openPage().then(() => { completed = true; });
    const css = links.find(link => link.href.includes('.css'));
    assert.ok(css);
    assert.match(css.href, /\.css\?dpl=dpl_CssTest$/);
    assert.equal(css.rel, 'stylesheet');
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.equal(completed, false);
    assert.ok(css.events.has('load'));
    css.events.get('load')?.();
    await loading;
    assert.equal(completed, true);
  } finally {
    for (const [name, descriptor] of [['window', previousWindow], ['document', previousDocument]] as const) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});

test('실제 빌드의 HTML, 지연 import, 공유 import, CSS preload 경로에 배포 ID를 붙인다', async () => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'school-assets-')));
  await writeFile(path.join(root, 'index.html'), '<script type="module" src="/main.js"></script>');
  await writeFile(path.join(root, 'main.js'), 'import { value } from "./shared.js"; window.value = value; window.openPage = () => import("./page.js");');
  await writeFile(path.join(root, 'shared.js'), 'export const value = Math.random();');
  await writeFile(path.join(root, 'page.js'), 'import { value } from "./shared.js"; import "./page.css"; export default value;');
  await writeFile(path.join(root, 'page.css'), 'body { color: green; }');
  for (const id of ['dpl_Test123', undefined]) {
    const result = await build({ root, configFile: false, logLevel: 'silent', plugins: [deploymentAssets(id)], build: { write: false, minify: false } });
    assert.ok(!Array.isArray(result) && 'output' in result);
    const outputs = result.output;
    const html = outputs.find(output => output.fileName === 'index.html');
    assert.ok(html?.type === 'asset' && typeof html.source === 'string');
    const code = outputs.filter(output => output.type === 'chunk').map(output => output.code).join('\n');
    if (id) {
      assert.match(html.source, /\.js\?dpl=dpl_Test123/);
      assert.match(code, /import\("\.\/page-[^"?]+\.js\?dpl=dpl_Test123"\)/);
      assert.match(code, /\.css\?dpl=dpl_Test123/);
      assert.doesNotMatch(code, /["'][^"']*\.js["']/);
      assert.ok(outputs.every(output => !output.fileName.includes('?')));
    } else {
      assert.doesNotMatch(html.source + code, /\?dpl=/);
    }
  }
});

test('앞선 문구에 다른 따옴표나 역슬래시가 있어도 모든 화면 파일 주소에 배포 ID를 붙인다', async () => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'school-quotes-')));
  await writeFile(path.join(root, 'index.html'), '<script type="module" src="/main.js"></script>');
  await writeFile(path.join(root, 'main.js'), String.raw`window.labels = ["it's", "a\\b", 'say "hi"'];
    window.openPage = () => import("./page.js"); window.openOther = () => import("./other.js");`);
  await writeFile(path.join(root, 'page.js'), 'export const page = "it\'s"; export const next = () => import("./other.js");');
  await writeFile(path.join(root, 'other.js'), 'export const other = "other";');
  const result = await build({ root, configFile: false, logLevel: 'silent', plugins: [deploymentAssets('dpl_Quotes')], build: { write: false, minify: true } });
  assert.ok(!Array.isArray(result) && 'output' in result);
  const names = result.output.map((output) => path.posix.basename(output.fileName)).filter((name) => name.endsWith('.js'));
  assert.equal(names.length, 3);
  const references = result.output.flatMap((output) => {
    const text = output.type === 'chunk' ? output.code : String(output.source);
    return names.flatMap((name) => text.split(name).slice(1).map((after) => `${name}${after.slice(0, 15)}`));
  });
  assert.ok(references.length >= 4);
  assert.deepEqual(references.filter((reference) => !reference.endsWith('.js?dpl=dpl_Quotes')), []);
});
