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

test('교사 화면 겨울 테마는 12월 한 달 동안만 켜진다', () => {
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 10, 30, 23, 59, 59)), null);
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 11, 1, 0, 0, 0)), 'winter');
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 11, 25, 12, 0, 0)), 'winter');
  assert.equal(getTeacherSeasonalTheme(new Date(2026, 11, 31, 23, 59, 59)), 'winter');
  assert.equal(getTeacherSeasonalTheme(new Date(2027, 0, 1, 0, 0, 0)), null);
  assert.equal(getTeacherSeasonalTheme(new Date(2027, 11, 15, 9, 0, 0)), 'winter');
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
