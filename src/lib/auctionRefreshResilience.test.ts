import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('a failed background auction refresh keeps the current student screen usable', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
  const refreshStart = source.indexOf('const refreshAuctionState = useCallback');
  const refreshEnd = source.indexOf('\n  useEffect(() => {', refreshStart);
  const refreshSource = source.slice(refreshStart, refreshEnd);
  const failureHandler = refreshSource.slice(refreshSource.indexOf('} catch (error) {'));

  assert.doesNotMatch(failureHandler, /setAuctionMissions\(\[\]\)/);
  assert.doesNotMatch(failureHandler, /showStatusMessage\(/);
});

test('연습 모드 새로고침은 저장된 기부 설정을 유지한다', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
  const refreshStart = source.indexOf('const refreshAuctionState = useCallback');
  const sharedStart = source.indexOf('    let refreshSucceeded = false;', refreshStart);
  const localRefresh = source.slice(refreshStart, sharedStart);

  assert.match(localRefresh, /loadStoredClassDonationSettings\(window\.localStorage\)/);
  assert.doesNotMatch(localRefresh, /setClassDonation\(getClassDonationPublicState\(null\)\)/);
});

test('student sync checks settings metadata before requesting the full settings value', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');

  assert.match(source, /loadSharedSettingsUpdatedAt\(\)/);
  assert.match(source, /shouldLoadFullStudentSettings\(/);
  assert.doesNotMatch(source, /}, 3000\)/);
});

test('all student views refresh shared profiles and discard snapshots older than a committed profile', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
  assert.match(source, /STUDENT_SETTINGS_SYNC_INTERVAL_MS\[syncView\] \?\? STUDENT_SETTINGS_DEFAULT_SYNC_INTERVAL_MS/);
  assert.match(source, /if \(!isStudentSettingsSnapshotFresh\(updatedAt, minimumSettingsUpdatedAtRef.current\)\) return false/);
  const purchase = source.slice(source.indexOf('const selectStudentFailureProfile = async'), source.indexOf('const feedStudentPet = async'));
  assert.match(purchase, /minimumSettingsUpdatedAtRef.current = result.updatedAt/);
  assert.match(purchase, /const savedLife = mergeStudentEconomyLife\(studentLife, result.studentLife\)/);
  assert.match(purchase, /setStudentLifeSnapshot\(savedLife\)/);
  assert.match(purchase, /storeStudentProfileSnapshot\(studentNumber, savedLife\)/);
  assert.match(purchase, /refreshAuctionState\(\{ forceFull: true \}\)/);
});

test('student economy saves refresh the full row instead of treating a partial response as synchronized', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
  const actionStart = source.indexOf('const runStudentEconomyAction = async');
  const actionEnd = source.indexOf('\n  const currentLayoutMode', actionStart);
  const actionSource = source.slice(actionStart, actionEnd);

  assert.match(actionSource, /sharedSettingsUpdatedAtRef\.current = null/);
  assert.match(actionSource, /refreshAuctionState\(\{ forceFull: true \}\)/);
  assert.doesNotMatch(actionSource, /sharedSettingsUpdatedAtRef\.current = result\.updatedAt/);
});

test('a forced full refresh is queued when a metadata refresh is already running', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
  const refreshStart = source.indexOf('const refreshAuctionState = useCallback');
  const refreshEnd = source.indexOf('\n  useEffect(() => {', refreshStart);
  const refreshSource = source.slice(refreshStart, refreshEnd);

  assert.match(refreshSource, /if \(forceFull\) pendingFullSettingsRefreshRef\.current = true/);
  assert.match(refreshSource, /do \{/);
  assert.match(refreshSource, /shouldForceFull = pendingFullSettingsRefreshRef\.current/);
  assert.match(refreshSource, /while \(shouldForceFull && passes < 2\)/);
});

test('student economy actions take an immediate ref lock before React rerenders', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
  const actionStart = source.indexOf('const runStudentEconomyAction = async');
  const actionEnd = source.indexOf('\n  const currentLayoutMode', actionStart);
  const actionSource = source.slice(actionStart, actionEnd);

  assert.match(actionSource, /if \(isEconomySavingRef\.current\) return false/);
  assert.match(actionSource, /isEconomySavingRef\.current = true;\n\s+setIsEconomySaving\(true\)/);
  assert.match(actionSource, /finally \{\n\s+isEconomySavingRef\.current = false;\n\s+setIsEconomySaving\(false\)/);
});

test('local failure story creation keeps the saved student life in the combined pet snapshot', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
  const creationStart = source.indexOf('const createStudentFailureStory = async');
  const creationEnd = source.indexOf('\n\n  const stampStudentFailureStory', creationStart);
  const creationSource = source.slice(creationStart, creationEnd);

  assert.match(creationSource, /storeStudentLifeState\(result\.studentLife\)/);
  assert.match(creationSource, /storeStudentPetSnapshot\(\{\s*\.\.\.snapshot,\s*studentLife: result\.studentLife,/);
});
test('입찰 저장은 잔액과 교사 소유 설정을 다시 쓰지 않는다', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
  const start = source.indexOf('const submitBid =');
  const sharedStart = source.indexOf('await executeStudentStorageCommand', start);
  const sharedEnd = source.indexOf('void refreshAuctionState({ forceFull: true });', sharedStart);
  assert.ok(start >= 0 && sharedStart > start && sharedEnd > sharedStart);
  const sharedSave = source.slice(sharedStart, sharedEnd);
  assert.match(sharedSave, /'student\.auction\.bid', \{ itemId: item\.id, amount: bidAmount \}/);
  assert.match(sharedSave, /response\.value\.auctionBids/);
  assert.match(sharedSave, /response\.value\.auctionBidHistory/);
  assert.doesNotMatch(sharedSave, /(?:currencyBalances|currencyHistory|auctionAwards|version):/);
});


test('입찰은 서버 저장 확인 직후 반영하고 전체 조회는 백그라운드에서 진행한다', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
  const start = source.indexOf('const submitBid =');
  const end = source.indexOf('} else {', start);
  const bid = source.slice(start, end);
  assert.match(bid, /const response = await executeStudentStorageCommand/);
  assert.match(bid, /const updatedAt = response\.updatedAt/);
  assert.match(bid, /setAuctionBids\(savedBids\)/);
  assert.match(bid, /setAuctionBidHistory\(savedBidHistory\)/);
  assert.match(bid, /isStudentSettingsSnapshotFresh\(updatedAt/);
  assert.match(bid, /void refreshAuctionState\(\{ forceFull: true \}\)/);
  assert.doesNotMatch(bid, /await refreshAuctionState/);
});

test('기부 결과가 나오면 후속 조회를 기다리지 않고 잠금을 풀고 미확인 요청은 유지한다', async () => {
  const source = await readFile(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
  const donation = source.slice(source.indexOf('const openDonation ='), source.indexOf('const retryPendingStudentEconomy ='));
  assert.match(donation, /pendingDonationRef\.current\?\.requestId \?\?/);
  assert.match(donation, /donatingRef\.current = true;[\s\S]*await donateToClassGoal/);
  assert.match(donation, /finally \{\s*donatingRef\.current = false;\s*setIsDonating\(false\);[\s\S]*void refreshAuctionState\(\{ forceFull: true \}\)/);
  assert.doesNotMatch(donation, /await refreshAuctionState/);
});
