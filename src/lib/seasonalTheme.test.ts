import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { getTeacherSeasonalTheme } from './seasonalTheme';

test('교사 화면 할로윈 테마는 10월 30일과 31일에만 켜진다', () => {
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 9, 29, 23, 59, 59)), null);
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 9, 30, 0, 0, 0)), 'halloween');
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 9, 31, 23, 59, 59)), 'halloween');
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 10, 1, 0, 0, 0)), null);
  assert.equal(getTeacherSeasonalTheme(new Date(2027, 9, 31, 12, 0, 0)), 'halloween');
});

test('교사 화면 겨울 테마는 크리스마스 주간을 제외한 12월에 켜진다', () => {
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 10, 30, 23, 59, 59)), null);
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 11, 1, 0, 0, 0)), 'winter');
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 11, 26, 12, 0, 0)), 'winter');
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 11, 31, 23, 59, 59)), 'winter');
  assert.equal(getTeacherSeasonalTheme(new Date(2027, 0, 1, 0, 0, 0)), null);
  assert.equal(getTeacherSeasonalTheme(new Date(2027, 11, 15, 9, 0, 0)), 'winter');
});

test('2026년 크리스마스 주간은 한국 시간 월요일부터 금요일까지만 적용된다', () => {
  assert.equal(getTeacherSeasonalTheme(new Date('2026-12-20T14:59:59.999Z')), 'winter');
  assert.equal(getTeacherSeasonalTheme(new Date('2026-12-20T15:00:00Z')), 'christmas');
  assert.equal(getTeacherSeasonalTheme(new Date('2026-12-25T14:59:59.999Z')), 'christmas');
  assert.equal(getTeacherSeasonalTheme(new Date('2026-12-25T15:00:00Z')), 'winter');
  assert.equal(getTeacherSeasonalTheme(new Date('2027-12-24T12:00:00+09:00')), 'winter');
});

test('잘못된 날짜에서는 계절 테마를 켜지 않는다', () => {
  assert.equal(getTeacherSeasonalTheme(new Date(Number.NaN)), null);
});

const readSelectors = async (fileName: string) => {
  const css = await readFile(new URL(`../${fileName}`, import.meta.url), 'utf8');
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
    .match(/[^{}@]+(?=\{)/g)
    ?.flatMap((group) => group.split(/,(?![^()]*\))/))
    .map((selector) => selector.trim())
    .filter((selector) => selector && !selector.startsWith('(') && !selector.startsWith('media')) ?? [];
};

test('할로윈 스타일은 할로윈 표시가 붙은 교사 화면과 장식 요소에만 적용된다', async () => {
  const selectors = await readSelectors('teacherHalloween.css');
  assert.ok(selectors.length > 0);
  for (const selector of selectors) {
    assert.match(selector, /^(\.teacher-app\[data-season="halloween"\]|\.halloween-)/, selector);
  }
});

test('겨울 스타일은 겨울 표시가 붙은 교사 화면과 장식 요소에만 적용된다', async () => {
  const selectors = await readSelectors('teacherWinter.css');
  assert.ok(selectors.length > 0);
  for (const selector of selectors) {
    assert.match(selector, /^(\.teacher-app\[data-season="winter"\]|\.winter-)/, selector);
  }
});

test('크리스마스에는 캐릭터별 의상을 입고 특별 모션 선택과 재생만 건너뛴다', async () => {
  const { STUDENT_CHARACTERS, getChristmasCharacter } = await import('./studentCharacters');
  const page = await readFile(new URL('../pages/TimerPage.tsx', import.meta.url), 'utf8');
  const stage = await readFile(new URL('../components/teacher/StudentCharacterStage.tsx', import.meta.url), 'utf8');
  const dressed = STUDENT_CHARACTERS.map(getChristmasCharacter);
  assert.equal(new Set(dressed.map(c => c.imageSrc)).size, STUDENT_CHARACTERS.length);
  for (const [index, character] of dressed.entries()) {
    const original = STUDENT_CHARACTERS[index];
    assert.equal(character.id, original.id);
    assert.notEqual(character.imageSrc, original.imageSrc);
    assert.equal(character.speechImageSrc, undefined);
    assert.ok(character.speech?.trim(), character.id);
    const file = await readFile(new URL(`../../public${character.imageSrc}`, import.meta.url));
    assert.equal(file.toString('ascii', 8, 12), 'WEBP', character.id);
  }
  assert.match(page, /const isChristmas = seasonalTheme === 'christmas'/);
  assert.match(page, /specialMotionsEnabled=\{!isChristmas\}/);
  assert.ok(page.includes('isChristmas ? getChristmasCharacter(walker.character) : walker.character'));
  assert.ok(page.includes('isChristmas ? visibleStudentCharacters.map(getChristmasCharacter) : visibleStudentCharacters'));
  assert.match(stage, /if \(specialMotionsEnabled\) nodes.forEach[\s\S]*?schedule.recordAppearance\(\)[\s\S]*?schedule.complete\(\)/);
  assert.match(stage, /\[schedule, specialMotionsEnabled\]/);
});

test('크리스마스 거북이와 자동차는 이동 방향을 보고 자판기 문구는 반전되지 않는다', async () => {
  const { STUDENT_CHARACTERS, getChristmasCharacter } = await import('./studentCharacters');
  const characters = STUDENT_CHARACTERS.map(getChristmasCharacter);
  const facing = (id: string) => characters.find(character => character.id === id)?.walkTransform;
  for (const id of ['student-7-orange-car', 'student-7-additional']) {
    assert.deepEqual(facing(id), { left: 'none', right: 'scaleX(-1)' });
  }
  for (const id of ['student-4-turtle', 'student-16-melon-turtle', 'student-19-additional']) {
    assert.deepEqual(facing(id), { left: 'scaleX(-1)', right: 'none' });
  }
  assert.deepEqual(facing('student-3-vending-machine'), { left: 'none', right: 'none' });
  assert.ok(characters.every(c => !c.walkTransform?.right.includes('rotate')));
});

test('교사 타이머의 안내 곰과 우유 곰은 크리스마스 및 기본 이미지가 모두 준비되어 있다', async () => {
  const page = await readFile(new URL('../pages/TimerPage.tsx', import.meta.url), 'utf8');
  for (const path of ['teacher-christmas/milk.webp', 'teacher-christmas/announcement.webp', 'first-break-bear.png', 'character.png']) {
    assert.ok(page.includes(`'/${path}`));
    const bytes = await readFile(new URL(`../../public/${path}`, import.meta.url));
    assert.ok(bytes.length > 0, path);
  }
  assert.ok(page.includes('isChristmas ? christmasNotificationImage : defaultNotificationImage'));
  assert.ok(page.includes('key={timerNotificationImageSrc}'));
  assert.ok(!page.includes('Character<br/>Area'));
});
