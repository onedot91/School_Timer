# 로딩 최적화 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 그림·글꼴·코드 파일이 화면을 늦추는 시간을 줄인다.

**Architecture:** 원본 PNG 경로는 식별자로 그대로 두고, `<img src>`에 넣을 때만 `getDisplayImageSrc`가 `public/display/`의 WebP 경로로 바꾼다. 복사본은 Node 스크립트가 만들고 테스트가 누락·오래됨을 잡는다. 특별 글꼴은 그 화면이 마운트될 때 스타일시트 링크를 붙인다. `/assets/`는 1년 보관하고, 화면 파일 실패 시 복구 코드가 보관된 응답을 새로 받는다.

**Tech Stack:** React 19, Vite 6, TypeScript, Node test runner(tsx), cwebp 1.6, Vercel 헤더 설정.

**Spec:** `docs/superpowers/specs/2026-12-25-loading-optimization-design.md`

## Global Constraints

- 배포·커밋·푸시는 하지 않는다. 사용자가 요청할 때만 한다.
- 원본 이미지 경로, 스킨·집 id, JSONB 키는 호환 계약이다. 바꾸지 않는다.
- npm 의존성을 추가하지 않는다. `as any`, `@ts-ignore`, `transition: all` 금지.
- 화면 검수는 내장 브라우저와 연습 데이터로만 한다: 1280×650, 1280×600, 1280×800.
- 검증: `npm run lint`, `npm test`, `LC_ALL=C LANG=C npm run build`.
- 전후 측정은 같은 측정 서버, 같은 조건에서 한다.

## Review Focus

1. 원본 PNG를 바꾸고 복사본을 다시 만들지 않음 → 테스트가 실패하고 `npm run images`를 안내한다. (Task 1)
2. 이미 WebP인 크리스마스 스킨·캐릭터 → 경로를 그대로 쓴다. (Task 1)
3. `?v=20260301`처럼 뒤에 값이 붙은 경로 → 값은 유지하고 파일만 바꾼다. (Task 1)
4. 공백·괄호가 있는 한글 파일 이름(`(편지용) 선생님.png`) → NFC 이름으로 복사본이 있다. (Task 1)
5. 글꼴 서버에 연결되지 않음 → 화면은 기본 글꼴로 열리고 다음에 열 때 다시 받는다. (Task 3)
6. 배포를 되돌렸을 때 보관된 404 → 복구 코드가 새로 받아 다시 연다. (Task 4)

---

### Task 1: 작은 그림과 누락 검사

**Files:** Create `src/lib/displayImageSets.json`, `src/lib/displayImage.ts`, `src/lib/displayImage.test.ts`, `dev/generateDisplayImages.mjs`, `dev/displayImageManifest.json`, `public/display/**`; Modify `package.json`(`"images"`).

**Interfaces:** Produces `getDisplayImageSrc(src: string): string`. 목록에 있는 `.png`만 `/display/<같은 경로>.webp<원래 쿼리>`로 바꾸고 나머지는 그대로 돌려준다.

- [x] `displayImage.test.ts` 작성: 경로 변환(위 Review Focus 2~4), 목록의 모든 PNG에 최신 복사본이 있음(`manifest[file] === "<원본 바이트>@<긴 변>"`), 남는 복사본 없음, 이름이 NFC, 모두 WebP이며 원본보다 작음.
- [x] 실행해 실패 확인: `node --import tsx --test src/lib/displayImage.test.ts`
- [x] `displayImageSets.json`(폴더·파일별 긴 변), `displayImage.ts`, 생성 스크립트 구현. 긴 변: 스킨 480, 캡슐 400(무손실), 집 960, 미션 480, 오늘의 친구 1200, 교실 캐릭터 800, 광장 1440, 기부 캐릭터 640, 목수 640, 은행 600, 우편배달부 400, 우표 240, 교사 안내 곰 640, 독서 곰 640, `character.png` 500.
- [x] `npm run images` 실행 후 테스트 통과 확인.

### Task 2: 화면에 연결

**Files:** Modify 학생 화면(`StudentPetStage`, `StudentOverviewPage`, `StudentShopPage`, `StudentCharacterInitialChoice`, `StudentCharacterGacha`, `StudentCharacterGachaReveal`, `StudentHouseCelebration`, `StudentMissionCard`, `StudentTodayFriendPage`/`TodayFriendIllustrationIntro`, `StudentPlaza`, `StudentDonationPage`, `StudentMailboxPage`, `StudentBankPage`, `StudentClassPrep`, `ClasswordQuiz`), 교사 화면(`TimerPage`, `StudentCharacterPeek`, `TeacherWritingSettings`), 관련 테스트.

**Interfaces:** Consumes `getDisplayImageSrc`.

- [x] `displayImage.test.ts`에 "화면 코드가 원본을 직접 그리지 않는다" 검사 추가, 실패 확인.
- [x] `<img src>`와 미리 받기 경로만 바꾼다. `split`·`key`·`data-*`에 쓰는 원본 경로는 유지한다.
- [x] 스킨·집 고르기, 집 상점, 교사 집 목록에 `loading="lazy"`.
- [x] 기존 테스트의 기대 경로를 복사본 경로로 고치고 `npm run lint`, `npm test` 통과.

### Task 3: 글꼴

**Files:** Create `src/lib/featureFonts.ts`, `src/lib/featureFonts.test.ts`; Modify `index.html`, `src/index.css`, `StudentMailboxPage`, `TodayFriendMissionForm`, `AuctionRoom`, `src/lib/routeCodeSplitting.test.ts`.

**Interfaces:** Produces `loadFeatureFont(name: 'writing' | 'auction'): void`. 같은 링크는 한 번만 붙이고, 실패하면 링크를 지워 다음에 다시 받는다. 화면이 뜬 뒤(`useEffect`)에만 부른다.

- [x] 테스트 작성·실패 확인: 첫 화면 HTML에 외부 스타일시트가 없음, SUIT `@font-face`가 앱 CSS에 있고 `font-display: swap`, 링크 중복 없음, 실패 시 제거.
- [x] 구현하고 통과 확인. Noto Serif KR은 `wght@400..900`로 요청한다(목록 116KB → 23KB, 글꼴 파일은 같음).

### Task 4: 코드 파일 보관

**Files:** Modify `vercel.json`, `netlify.toml`, `public/app-startup.js`, `src/lib/appStartup.test.ts`, `src/lib/securityHeaders.test.ts`, `docs/deployment-recovery.md`.

**Interfaces:** `/assets/(.*)` → `Cache-Control: public, max-age=31536000, immutable`. `vite:preloadError`가 나면 화면이 요청한 `/assets/` 파일을 `cache: 'reload'`로 새로 받고(최대 3초) 새로고침한다.

- [x] 테스트 작성·실패 확인 → 구현 → 통과. 기존 규칙(탭당 한 번, 조작 중에는 자동 새로고침 안 함)은 그대로다.
- [x] 측정 서버에서 "404 보관 → 되돌리기" 상황을 만들어 실제 브라우저로 복구를 확인한다.

### Task 5: 정리

**Files:** Modify `src/index.css`, `index.html`; Create `public/favicon-192.png`.

- [x] 소스·빌드 결과·테스트 어디에도 없는 클래스의 규칙만 지운다. 일부만 안 쓰는 선택자는 그 선택자만 지운다.
- [x] 주요 화면의 계산된 스타일을 전후로 비교해 차이가 없음을 확인한다.
- [x] 탭 아이콘은 작은 파일로 바꾸고 `/favicon.png`는 연결 확인용으로 남긴다.

### Task 6: 확인

- [x] `npm run lint`, `npm test`, `LC_ALL=C LANG=C npm run build`.
- [x] 학생·교사 주요 화면을 세 크기에서 보고, 복사본이 화면보다 작아 흐려지는 곳이 없는지 확인한다.
- [x] 전후 받은 양과 시간을 같은 조건으로 측정한다.
