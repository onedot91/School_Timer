// 큰 원본 그림에서 화면에 보여 줄 작은 그림(public/display)을 만든다. 원본은 바꾸지 않는다.
// 사용법: npm run images   (cwebp 필요: brew install webp)
// 대상과 크기는 src/lib/displayImageSets.json에서 정한다. 바뀐 원본만 다시 만든다.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, open, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const publicDir = path.join(root, 'public');
const displayDir = path.join(publicDir, 'display');
const manifestPath = path.join(root, 'dev/displayImageManifest.json');
const run = promisify(execFile);
const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));

const listOriginals = async () => {
  const sets = await readJson(path.join(root, 'src/lib/displayImageSets.json'));
  const inFolders = await Promise.all(Object.entries(sets.folders).map(async ([folder, options]) =>
    (await readdir(path.join(publicDir, folder)))
      .filter((name) => name.endsWith('.png'))
      .map((name) => ({ file: `${folder}/${name.normalize('NFC')}`, ...options }))));
  const single = Object.entries(sets.files).map(([file, options]) => ({ file: file.normalize('NFC'), ...options }));
  return [...inFolders.flat(), ...single].sort((a, b) => (a.file < b.file ? -1 : 1));
};

/** PNG 머리말에서 가로·세로 크기를 읽는다. */
const readPngSize = async (file) => {
  const handle = await open(file);
  try {
    const { buffer } = await handle.read(Buffer.alloc(24), 0, 24, 0);
    if (buffer.toString('ascii', 12, 16) !== 'IHDR') throw new Error(`PNG가 아닙니다: ${file}`);
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  } finally {
    await handle.close();
  }
};

const convert = async ({ file, longest, lossless }) => {
  const source = path.join(publicDir, file);
  const target = path.join(displayDir, file.replace(/\.png$/, '.webp'));
  const { width, height } = await readPngSize(source);
  const resize = Math.max(width, height) <= longest ? [] : ['-resize', ...(width >= height ? [longest, 0] : [0, longest])];
  const quality = lossless ? ['-near_lossless', 60] : ['-q', 85, '-alpha_q', 90];
  await mkdir(path.dirname(target), { recursive: true });
  await run('cwebp', ['-quiet', '-m', 6, ...quality, ...resize, '-o', target, '--', source].map(String));
};

const removeOrphans = async (expected) => {
  if (!existsSync(displayDir)) return [];
  const entries = await readdir(displayDir, { recursive: true, withFileTypes: true });
  const orphans = entries.filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => !expected.has(path.relative(displayDir, file).normalize('NFC')));
  await Promise.all(orphans.map((file) => rm(file)));
  return orphans;
};

const originals = await listOriginals();
const previous = existsSync(manifestPath) ? await readJson(manifestPath) : {};
const manifest = {};
const queue = [];
for (const original of originals) {
  const { size } = await stat(path.join(publicDir, original.file));
  manifest[original.file] = `${size}@${original.longest}`;
  const isCurrent = previous[original.file] === manifest[original.file]
    && existsSync(path.join(displayDir, original.file.replace(/\.png$/, '.webp')));
  if (!isCurrent) queue.push(original);
}
const total = queue.length;
await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) await convert(next);
}));
const orphans = await removeOrphans(new Set(originals.map(({ file }) => file.replace(/\.png$/, '.webp'))));
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`작은 그림 ${total}개를 만들고 ${orphans.length}개를 지웠습니다. 전체 ${originals.length}개.`);
