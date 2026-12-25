import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const rootAppSource = readFileSync(new URL('../RootApp.tsx', import.meta.url), 'utf8');
const mainSource = readFileSync(new URL('../main.tsx', import.meta.url), 'utf8');
const timerPageSource = readFileSync(new URL('../pages/TimerPage.tsx', import.meta.url), 'utf8');
const auctionPageSource = readFileSync(new URL('../pages/AuctionPage.tsx', import.meta.url), 'utf8');
const indexHtmlSource = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const stylesheetSource = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

test('초기 번호 선택 화면은 교사와 학생 앱 번들을 필요할 때만 불러온다', () => {
  assert.match(rootAppSource, /lazy\(\(\) => import\('\.\/pages\/TimerPage'\)\)/);
  assert.match(rootAppSource, /lazy\(\(\) => import\('\.\/pages\/AuctionPage'\)\)/);
  assert.match(rootAppSource, /void preloadEntryPage\(selectedEntryNumber\)[\s\S]*?void loadDeviceSession\(controller.signal\)/);
  assert.match(rootAppSource, /void preloadEntryPage\(studentNumber\)[\s\S]*?if \(requiresDeviceRegistration\)/);
  assert.doesNotMatch(rootAppSource, /import TimerPage from '\.\/pages\/TimerPage'/);
  assert.doesNotMatch(rootAppSource, /import AuctionPage from '\.\/pages\/AuctionPage'/);
  assert.match(rootAppSource, /from '\.\/lib\/supabaseConfig'/);
  assert.doesNotMatch(rootAppSource, /from '\.\/lib\/supabaseSettings'/);
  assert.match(rootAppSource, /<Suspense fallback=\{<PageLoadFallback \/>\}>/);
});

test('학생 첫 화면에 필요 없는 기능 UI는 기능을 열 때 불러온다', () => {
  assert.match(auctionPageSource, /const StudentMissionsPage = lazy\(\(\) => import\('\.\.\/components\/student\/StudentMissionsPage'\)\)/);
  assert.match(auctionPageSource, /const StudentStorePage = lazy\(\(\) => import\('\.\.\/components\/student\/StudentStorePage'\)\)/);
  assert.doesNotMatch(auctionPageSource, /import StudentMissionsPage from/);
  assert.doesNotMatch(auctionPageSource, /import StudentStorePage from/);
  assert.match(auctionPageSource, /<Suspense[\s\S]*?fallback=\{<StudentLoadingSkeleton variant=\{getStudentLoadingSkeletonVariant\(activeStudentView\)\} \/>\}/);
});

test('낱말판 전용 스타일은 번호 선택 화면에서 미리 내려받지 않는다', () => {
  const classwordPageSource = readFileSync(new URL('../components/student/StudentClasswordPage.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(mainSource, /import '\.\/classword\.css'/);
  assert.doesNotMatch(auctionPageSource, /import '\.\.\/classword\.css'/);
  assert.match(timerPageSource, /import '\.\.\/classword\.css'/);
  assert.match(classwordPageSource, /import '\.\.\/\.\.\/classword\.css'/);
});

test('학생 홈 배경은 페이지 청크보다 먼저 받고 다른 홈 그림보다 우선한다', () => {
  const petStageSource = readFileSync(new URL('../components/student/StudentPetStage.tsx', import.meta.url), 'utf8');
  assert.match(rootAppSource, /if \(selectedEntryNumber > 0\) preloadStudentHomeScene\(\)/);
  assert.match(rootAppSource, /preloadStudentHomeScene\(\)/);
  assert.match(rootAppSource, /link\.href = STUDENT_HOME_SCENE_SRC/);
  assert.match(rootAppSource, /\/student-home-mail\.webp/);
  assert.match(petStageSource, /className="student-home-scene"/);
  assert.match(petStageSource, /fetchPriority="high"/);
  assert.match(petStageSource, /fetchPriority="low"/);
  assert.doesNotMatch(stylesheetSource, /student-overview-home/);
  assert.doesNotMatch(stylesheetSource, /background-image:\s*url\('\/student-home-mail/);
});

test('처리 중 고마 그림은 홈 배경보다 낮은 우선순위로 미리 받는다', () => {
  assert.match(rootAppSource, /from '\.\/lib\/gomaLoadingArt'/);
  assert.match(rootAppSource, /link\.dataset\.preload = 'goma-loading'/);
  assert.match(rootAppSource, /link\.fetchPriority = 'low'/);
  assert.match(rootAppSource, /preloadStudentHomeScene\(\);\s*preloadGomaLoadingArt\(\);/);
});

test('첫 화면은 외부 글꼴 목록을 기다리지 않고 기본 글꼴이 늦어도 글자를 먼저 보여 준다', () => {
  assert.doesNotMatch(indexHtmlSource, /<link[^>]*rel="stylesheet"/);
  assert.doesNotMatch(indexHtmlSource, /fonts\.(googleapis|gstatic)\.com/);
  assert.match(indexHtmlSource, /rel="preconnect" href="https:\/\/cdn\.jsdelivr\.net" crossorigin/);
  assert.match(stylesheetSource, /@font-face \{\s*font-family: "SUIT Variable";[^}]*font-weight: 100 900;[^}]*font-display: swap;[^}]*https:\/\/cdn\.jsdelivr\.net\/gh\/sun-typeface\/SUIT@2\/fonts\/variable\/woff2\/SUIT-Variable\.woff2/);
  assert.doesNotMatch(stylesheetSource, /@import url\("https:\/\//);
});

test('경매와 글쓰기 글꼴은 그 글꼴을 쓰는 화면에서만 받는다', () => {
  assert.match(stylesheetSource, /--font-writing: "Noto Serif KR", serif;/);
  assert.match(stylesheetSource, /\.student-mailbox-view \.student-letter-paper \{[\s\S]*?font-family: var\(--font-writing\);/);
  assert.match(stylesheetSource, /\.student-mailbox-view \.student-letter-paper :is\(h2, p, \.student-letter-footer, input, select, textarea\),[\s\S]*?font-family: var\(--font-writing\);/);
  assert.match(stylesheetSource, /\.today-friend-form input:not\(\[type='checkbox'\]\),\s*\.today-friend-form textarea \{\s*font-family: var\(--font-writing\);/);
  assert.match(stylesheetSource, /\.student-mode-page\[data-auction-hall="true"\] \{\s*--auction-display-font: "Jua"[^}]*--auction-text-font: "Gowun Dodum"/);
  for (const [path, font] of [
    ['../components/student/StudentMailboxPage.tsx', 'writing'],
    ['../components/student/TodayFriendMissionForm.tsx', 'writing'],
    ['../components/AuctionRoom.tsx', 'auction'],
  ]) assert.ok(readFileSync(new URL(path, import.meta.url), 'utf8').includes(`useEffect(() => loadFeatureFont('${font}'), []);`), path);
});
