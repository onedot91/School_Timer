import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import manifestJson from '../../dev/displayImageManifest.json' with { type: 'json' };
import { getDisplayImageSrc } from './displayImage';
import sets from './displayImageSets.json' with { type: 'json' };

const HOW_TO_FIX = '원본을 추가하거나 바꿨다면 `npm run images`로 작은 그림을 다시 만들어 주세요.';
const publicUrl = new URL('../../public/', import.meta.url);
const fileUrl = (path: string) => new URL(path.split('/').map(encodeURIComponent).join('/'), publicUrl);
const listPngs = (folder: string) => readdirSync(new URL(`${folder}/`, publicUrl)).filter((name) => name.endsWith('.png'));

const manifest: Readonly<Record<string, string>> = manifestJson;
const originals = [
  ...Object.entries(sets.folders).flatMap(([folder, { longest }]) =>
    listPngs(folder).map((name) => ({ path: `${folder}/${name}`, longest }))),
  ...Object.entries(sets.files).map(([path, { longest }]) => ({ path, longest })),
];

test('목록에 있는 원본 PNG만 작은 그림 경로로 바꾸고 뒤에 붙은 값은 유지한다', () => {
  assert.equal(getDisplayImageSrc('/goma-skins/여우 고마.png'), '/display/goma-skins/여우 고마.webp');
  assert.equal(getDisplayImageSrc('/student-plaza.png'), '/display/student-plaza.webp');
  assert.equal(getDisplayImageSrc('/(편지용) 선생님.png'), '/display/(편지용) 선생님.webp');
  assert.equal(getDisplayImageSrc('/character.png?v=20260301'), '/display/character.webp?v=20260301');
});

test('이미 작은 그림이거나 목록에 없는 그림은 원래 경로를 쓴다', () => {
  for (const src of [
    '/goma-skins/christmas-santa-goma.webp',
    '/student-characters/christmas/character-1.png',
    '/student-house-after.webp',
    '/failure-profiles/thumbs/01-bear.png',
    '/display/student-plaza.webp',
    '/constructor/character.png',
    'https://example.com/goma-skins/fox.png',
    'data:image/png;base64,AAAA',
    '',
  ]) assert.equal(getDisplayImageSrc(src), src);
});

test('모든 원본에 최신 작은 그림이 있다', () => {
  assert.ok(originals.length > 200);
  for (const { path, longest } of originals) {
    const original = statSync(fileUrl(path)).size;
    assert.equal(manifest[path], `${original}@${longest}`, `${path}: ${HOW_TO_FIX}`);
    const copy = readFileSync(fileUrl(getDisplayImageSrc(`/${path}`).slice(1)));
    assert.equal(copy.toString('ascii', 8, 12), 'WEBP', path);
    assert.ok(copy.length < original, path);
  }
});

test('원본이 없는 작은 그림을 남기지 않고 파일 이름은 주소와 같은 글자로 저장한다', () => {
  const expected = originals.map(({ path }) => `display/${path.slice(0, -4)}.webp`).sort();
  const walk = (folder: string): string[] => readdirSync(new URL(`${folder}/`, publicUrl), { withFileTypes: true })
    .filter((entry) => entry.name !== '.DS_Store')
    .flatMap((entry) => entry.isDirectory() ? walk(`${folder}/${entry.name}`) : [`${folder}/${entry.name}`]);
  assert.deepEqual(walk('display').sort(), expected, HOW_TO_FIX);
  assert.deepEqual(Object.keys(manifest).sort(), originals.map(({ path }) => path).sort(), HOW_TO_FIX);
  for (const path of expected) assert.equal(path, path.normalize('NFC'));
});

/** 처음부터 작은 그림만 담는 목록이라 바꿀 필요가 없는 값 */
const SMALL_IMAGE_VALUES = new Set(['profile.imageSrc', 'card.imageSrc', 'skin.imageSrc', 'FAILURE_RANDOM_PROFILE_OPTION.imageSrc']);

test('화면은 큰 원본을 직접 그리지 않고 작은 그림으로 바꿔 그린다', () => {
  const srcUrl = new URL('../', import.meta.url);
  const sources = readdirSync(srcUrl, { recursive: true, encoding: 'utf8' })
    .filter((path) => /\.tsx?$/.test(path) && !path.includes('.test.'))
    .map((path) => ({ path, text: readFileSync(new URL(path, srcUrl), 'utf8') }));
  const originalConstants = new Set(sources.flatMap(({ text }) => [...text.matchAll(/const (\w+)(?:: \w+)? = '([^']+)';/g)])
    .filter(([, , value]) => getDisplayImageSrc(value) !== value)
    .map(([, name]) => name));
  assert.ok(originalConstants.has('STOCK_MAIL_STAMP'));

  const problems: string[] = [];
  for (const { path, text } of sources.filter((source) => source.path.endsWith('.tsx'))) {
    const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const report = (node: ts.Node) => problems.push(`${path}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${node.getText()}`);
    const checkSource = (node: ts.Node): void => {
      if (ts.isCallExpression(node) && node.expression.getText() === 'getDisplayImageSrc') return;
      if (ts.isStringLiteral(node) && getDisplayImageSrc(node.text) !== node.text) report(node);
      if (ts.isIdentifier(node) && originalConstants.has(node.text)) report(node);
      if (ts.isPropertyAccessExpression(node) && /^(imageSrc|speechImageSrc)$/.test(node.name.text) && !SMALL_IMAGE_VALUES.has(node.getText())) report(node);
      ts.forEachChild(node, checkSource);
    };
    const visit = (node: ts.Node): void => {
      if (ts.isJsxAttribute(node) && node.name.getText() === 'src' && node.initializer) checkSource(node.initializer);
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  assert.deepEqual(problems, []);
});
