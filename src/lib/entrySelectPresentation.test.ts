import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import EntrySelectPage from '../pages/EntrySelectPage';

const renderEntrySelect = (teacherEntryVisible: boolean) => renderToStaticMarkup(createElement(EntrySelectPage, {
  onSelectNumber: async () => undefined,
  requiresRegistration: false,
  deviceSession: null,
  teacherEntryVisible,
}));

test('교사 입장 이력이 있으면 번호 선택 화면에 0번과 테스트 입장을 바로 표시한다', () => {
  // Given
  const teacherEntryVisible = true;

  // When
  const markup = renderEntrySelect(teacherEntryVisible);

  // Then
  assert.match(markup, /aria-label="0번 학급 시계 선택"/);
  assert.match(markup, /aria-label="테스트 입장 선택"/);
  assert.match(markup, />테스트</);
  assert.doesNotMatch(markup, /aria-label="24번 경매장 선택"/);
  assert.doesNotMatch(markup, /aria-label="0번 표시 잠금 해제"/);
});

test('교사 입장 이력이 없으면 0번과 테스트 입장을 숨기고 잠금 해제 버튼을 유지한다', () => {
  // Given
  const teacherEntryVisible = false;

  // When
  const markup = renderEntrySelect(teacherEntryVisible);

  // Then
  assert.doesNotMatch(markup, /aria-label="0번 학급 시계 선택"/);
  assert.doesNotMatch(markup, /aria-label="테스트 입장 선택"/);
  assert.doesNotMatch(markup, />테스트</);
  assert.match(markup, /aria-label="1번 경매장 선택"/);
  assert.match(markup, /aria-label="23번 경매장 선택"/);
  assert.match(markup, /aria-label="0번 표시 잠금 해제"/);
});

test('교사 기기 세션은 학생 번호 선택에도 재사용한다', () => {
  const rootApp = readFileSync(new URL('../RootApp.tsx', import.meta.url), 'utf8');
  const entrySelect = readFileSync(new URL('../pages/EntrySelectPage.tsx', import.meta.url), 'utf8');
  assert.match(rootApp, /deviceSessionMatchesEntry\(deviceSession, studentNumber\)/);
  assert.match(rootApp, /deviceSessionMatchesEntry\(session, storedNumber\)/);
  assert.match(entrySelect, /deviceSessionMatchesEntry\(deviceSession, studentNumber\)/);
});

test('계산대 버튼은 상점을 여는 날에만 보이고 번호 선택 단축키로만 나온다', () => {
  const props = { onSelectNumber: async () => undefined, requiresRegistration: false, deviceSession: null, teacherEntryVisible: false };
  assert.doesNotMatch(renderToStaticMarkup(createElement(EntrySelectPage, props)), /계산대/);
  assert.match(renderToStaticMarkup(createElement(EntrySelectPage, { ...props, onOpenClassShop: async () => undefined })), /계산대<\/button>/);
  const rootApp = readFileSync(new URL('../RootApp.tsx', import.meta.url), 'utf8');
  assert.match(rootApp, /onOpenClassShop=\{isClassShopOpen\(getServerSyncedNow\(\)\) \? openClassShop : undefined\}/);
  assert.match(rootApp, /activePage = <ClassShopPage \/>;/);
  assert.match(rootApp, /lazy\(\(\) => import\('\.\/pages\/ClassShopPage'\)\)/);
});
