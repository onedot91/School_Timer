import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test, { afterEach, beforeEach } from 'node:test';
import { loadFeatureFont } from './featureFonts';

interface FakeLink { rel: string; href: string; onerror: (() => void) | null; remove: () => void }

let links: FakeLink[] = [];
const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');

beforeEach(() => {
  links = [];
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: (): FakeLink => {
        const link: FakeLink = { rel: '', href: '', onerror: null, remove: () => { links = links.filter((item) => item !== link); } };
        return link;
      },
      head: {
        append: (link: FakeLink) => links.push(link),
        querySelector: (selector: string) => links.find((link) => selector === `link[href="${link.href}"]`) ?? null,
      },
    },
  });
});

afterEach(() => {
  if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
  else Reflect.deleteProperty(globalThis, 'document');
});

test('화면에 필요한 글꼴 목록만 한 번 받는다', () => {
  loadFeatureFont('writing');
  loadFeatureFont('writing');
  assert.equal(links.length, 1);
  assert.equal(links[0].rel, 'stylesheet');
  assert.match(links[0].href, /family=Noto\+Serif\+KR:wght@400\.\.900&display=swap$/);

  loadFeatureFont('auction');
  assert.equal(links.length, 2);
  assert.match(links[1].href, /family=Gowun\+Dodum&family=Jua&display=swap$/);
});

test('글꼴을 받지 못하면 다음에 화면을 열 때 다시 받는다', () => {
  loadFeatureFont('writing');
  links[0].onerror?.();
  assert.equal(links.length, 0);
  loadFeatureFont('writing');
  assert.equal(links.length, 1);
});

test('글꼴 주소는 배포 보안 설정이 허용하는 곳이다', () => {
  loadFeatureFont('writing');
  loadFeatureFont('auction');
  const config = readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8');
  const allowed = /style-src ([^;]+);/.exec(config)?.[1].split(' ') ?? [];
  for (const { href } of links) assert.ok(allowed.includes(new URL(href).origin), href);
});
