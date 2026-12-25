# 벌금 단계제 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 교사 차감·연체·1인1역 감점을 재산 비례 1~3단계 벌금으로 통일하고, 못 낸 몫은 다음 주급에서 자동 차감하며, 감당 못 하는 경매 입찰은 취소한다.

**Architecture:** 기존 `pendingDeductions` 대기열을 확장한다. 벌금 금액은 벌금이 정해지는 순간의 총재산으로 계산해 고정하고, 가능한 만큼 즉시 차감(지갑 → 예금 → 투자), 나머지는 `settleAt: 'weekly'` 대기 항목으로 남긴다. 저장 시 자동 정산은 없애고 주급 사이클에서만 정산한다. 대기 합계는 사용 가능 잔액에서 빠진다.

**Tech Stack:** TypeScript, React 19, Vite, Node test runner(`npm test`), Vercel API(`api/`), Supabase(JSONB 공용 설정).

**Spec:** `docs/superpowers/specs/2026-12-09-penalty-tiers-design.md`

## Global Constraints

- 총재산 100 이하 → 단계와 무관하게 **50고마 고정**. 100 초과 → 1단계 `floor(총재산/4)`, 2단계 `floor(총재산/2)`, 3단계 총재산 전액.
- 총재산 = 지갑 + 예금 원금 + 투자 현재가. 대출은 빼지 않는다.
- 차감 순서: 지갑 → 예금 → 증권사 투자금.
- 연체와 1인1역 미이행은 1단계. 화폐 조정(음수)은 단계제가 아니라 정액 차감.
- 사용자 문구는 한국어, 초등 3학년이 훑어봐도 알 수 있게 짧게. 설명 문구 최소화(AGENTS.md).
- 저장 항목 id, JSONB 키, RPC 시그니처, 거래 내역 사유 문자열은 호환 계약이다. 새 거래 내역 사유는 만들지 않고 기존 `'teacher_deduction'`을 쓴다.
- `src/server/`를 브라우저 번들에 import하지 않는다. `api/`→`src/server/` 상대 import는 `.js` 확장자.
- `as any`, `@ts-ignore` 금지. 외부 입력은 normalizer를 거친다.
- 학생 공용 설정 변경은 `updateStudentSharedSettings`를 쓰고 다른 학생 데이터 보존을 테스트한다.
- 실제 학생 데이터로 QA하지 않는다. mock 데이터만 사용.
- 검증 명령: `npm run lint`, `npm test`, `npm run build`. 브라우저 검수는 내장 브라우저만 사용.

## Review Focus

1. 총재산이 정확히 100 / 101 / 0인 학생: 50 고정 / 25(1단계) / 즉시 0 + 대기 50.
2. 같은 `requestId`로 재전송(네트워크 재시도): 두 번 차감되지 않는다.
3. 모둠 차감에서 학생마다 재산이 다르다: 각자 총재산으로 따로 계산한다.
4. 주급 정산에서 지갑이 대기액보다 적다: 가능한 만큼만 차감하고 나머지는 대기에 남는다.
5. 경매 취소: 다른 입찰자가 없는 품목 / 이미 낙찰된 품목 / 같은 학생이 여러 품목 1위인 경우.
6. 새 필드가 없는 기존 대기 항목이 정상 로드되고 주급에 정산된다.
7. 역할 결과를 감점에서 취소로 바꾸면 즉시 차감분 환급과 대기분 삭제가 모두 된다.

---

## File Structure

- Create `src/lib/penalty.ts` — 벌금 금액 계산, 단계 타입, 총재산 계산. 순수 함수.
- Create `src/lib/penalty.test.ts`
- Create `src/lib/auctionPenaltyCancel.ts` — 감당 못 하는 입찰 취소. 순수 함수(설정 객체 in/out).
- Create `src/lib/auctionPenaltyCancel.test.ts`
- Modify `src/lib/studentEconomy.ts` — 대기 항목 필드, 사용 가능 잔액, 연체 액션.
- Modify `src/lib/currency.ts` — 벌금 적용 함수, 주급 정산, 대기 큐.
- Modify `src/lib/classroomRoleMission.ts` — 역할 감점을 벌금으로.
- Modify `src/lib/studentPet.ts`, `src/pages/AuctionPage.tsx` — 저장 시 자동 정산 제거, 사용 가능 잔액.
- Modify `src/server/teacherStorageCommands.ts`, `src/server/studentStorageCommands.ts`, `api/student-economy.ts` — 단계 payload 검증, 사용 가능 잔액.
- Modify `src/pages/TimerPage.tsx` — 차감 대화상자 단계 선택·미리보기, 주급 사이클 연결.
- Modify `src/components/student/StudentPendingDeductionBadge.tsx`, `src/lib/bankMailbox.ts` — 문구.
- Tests: 기존 `src/lib/pendingTeacherDeductions.test.ts`, `src/lib/overdueLoan.test.ts`, `src/lib/currency.test.ts`, `tests/api/student-economy.test.ts`, `tests/api/storageCommands.test.ts`를 갱신한다.

---

### Task 1: 벌금 금액 계산

**Files:**
- Create: `src/lib/penalty.ts`
- Test: `src/lib/penalty.test.ts`

**Interfaces:**
- Produces:
  - `type PenaltyTier = 1 | 2 | 3`
  - `PENALTY_FLAT_AMOUNT = 50`, `PENALTY_FLAT_THRESHOLD = 100`
  - `getStudentTotalAssets(wallet: number, state: Pick<StudentEconomyState,'deposit'|'investments'>): number`
  - `calculatePenaltyAmount(totalAssets: number, tier: PenaltyTier): number`
  - `isPenaltyTier(value: unknown): value is PenaltyTier`

- [ ] **Step 1: 실패하는 테스트 작성** — `calculatePenaltyAmount`: `(100,3)→50`, `(0,1)→50`, `(101,1)→25`, `(101,2)→50`, `(101,3)→101`, `(400,1)→100`, `(401,2)→200`(내림). `isPenaltyTier(2)` true, `isPenaltyTier(4)`/`'1'`/`null` false. `getStudentTotalAssets(30, {deposit: 20, investments: {…currentAmount 10}})→60`.
- [ ] **Step 2: 실행해 실패 확인** — `npx tsx --test src/lib/penalty.test.ts` → 모듈 없음 오류.
- [ ] **Step 3: 구현** — 위 시그니처대로. 투자 합계는 `getStudentInvestmentBalance`(`studentEconomy.ts`)를 재사용.
- [ ] **Step 4: 통과 확인** — 같은 명령, 전부 PASS.
- [ ] **Step 5: 커밋** — `feat: add penalty amount calculation`

### Task 2: 대기 항목 확장과 사용 가능 잔액

**Files:**
- Modify: `src/lib/studentEconomy.ts:265-292` (`PendingTeacherDeduction`, `normalizePendingTeacherDeductions`), 파일 끝 쪽에 헬퍼 추가
- Test: `src/lib/pendingTeacherDeductions.test.ts`

**Interfaces:**
- Consumes: Task 1 `PenaltyTier`, `isPenaltyTier`.
- Produces:
  - `PendingTeacherDeduction`에 선택 필드 `settleAt?: 'weekly'`, `penaltyTier?: PenaltyTier` 추가.
  - `getStudentAvailableBalance(wallet: number, state: Pick<StudentEconomyState,'pendingDeductions'>, reservedBidAmount: number): number` = `max(0, wallet − reservedBidAmount − 대기 합계)`.

- [ ] **Step 1: 실패하는 테스트 작성** — (a) 새 필드 없는 기존 항목이 그대로 정규화된다(Review Focus 6). (b) `penaltyTier: 2, settleAt: 'weekly'` 항목이 보존되고 `penaltyTier: 9`는 필드만 버려진다. (c) `getStudentAvailableBalance(100, {pendingDeductions:[{amount:30,…}]}, 20) === 50`, 음수는 0.
- [ ] **Step 2: 실행해 실패 확인** — `npx tsx --test src/lib/pendingTeacherDeductions.test.ts`.
- [ ] **Step 3: 구현** — normalizer에 두 필드를 읽어 유효할 때만 포함. 헬퍼는 `getPendingTeacherDeductionAmount` 재사용.
- [ ] **Step 4: 통과 확인.**
- [ ] **Step 5: 커밋** — `feat: extend pending deductions with penalty fields`

### Task 3: 경매 입찰 취소

**Files:**
- Create: `src/lib/auctionPenaltyCancel.ts`
- Test: `src/lib/auctionPenaltyCancel.test.ts`

**Interfaces:**
- Consumes: `getReservedAuctionBidAmount`, `normalizeAuctionBids`, `normalizeAuctionBidHistory`, `normalizeAuctionAwards`, `createStudentLetter`(`currency.ts`/학생 편지 모듈), `getStudentAvailableBalance`.
- Produces: `cancelUnaffordableAuctionBidsInSettings(value: Record<string, unknown>, studentNumber: number, createdAt: string): Record<string, unknown>`. `auctionBids`, `auctionBidHistory`, `studentLife`만 바꾼다.

- [ ] **Step 1: 실패하는 테스트 작성**
  - 지갑 100, 대기 0, 학생 3이 품목 A(60)·B(50) 1위, B가 더 최근 → 지갑이 70이 되면 B만 취소: `auctionBids.B`는 직전 다른 입찰자 최고 입찰로 복귀, 학생 3의 B 입찰 기록은 삭제, A는 유지.
  - 다른 입찰자가 없으면 `{amount: 0, bidder: null}`.
  - 낙찰된 품목(`auctionAwards[item]` 있음)은 건드리지 않는다.
  - 감당 가능하면 입력과 동일한 값을 반환.
  - 취소된 학생과 1위를 되찾은 학생에게 편지가 생긴다(`studentLife` 편지 수 증가).
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현** — 예약 합계가 `지갑 − 대기 합계`를 넘는 동안, 해당 학생의 미낙찰 1위 입찰을 `createdAt`(입찰 기록 기준) 최신순으로 하나씩 취소하고 재계산. 편지 문구 예: "벌금 때문에 ○○ 입찰이 취소됐어요" / "○○ 1위가 됐어요".
- [ ] **Step 4: 통과 확인.**
- [ ] **Step 5: 커밋** — `feat: cancel unaffordable auction bids`

### Task 4: 벌금 적용 엔진

**Files:**
- Modify: `src/lib/currency.ts` (`queueTeacherCurrencyDeductionInSettings` 근처 ~607, `applyTeacherCurrencyDeductionInSettings` ~468 재사용)
- Test: `src/lib/currency.test.ts`

**Interfaces:**
- Consumes: Task 1~3.
- Produces:
  - `applyTeacherPenaltiesInSettings(value: Record<string, unknown>, options: { studentNumbers: readonly number[]; tier: PenaltyTier; teacherReason: string; requestId: string; createdAt?: string }): Record<string, unknown>`
  - `queueTeacherCurrencyDeductionInSettings`의 요청에 선택 필드 `penaltyTier?: PenaltyTier` 추가. 대기 항목은 항상 `settleAt: 'weekly'`.
  - 같은 ID 규칙: 학생별 기준 id `${requestId}-${studentNumber}`, 즉시분 `…-now`, 대기분 `…-later`(두 요청이 `processedRequestIds`를 공유하므로 구분 필요).

- [ ] **Step 1: 실패하는 테스트 작성** (Review Focus 1~3)
  - 지갑 100·예금 0: tier 3 → 지갑 50, 대기 없음, 거래 내역 사유 `teacher_deduction`.
  - 지갑 30·예금 0: → 지갑 0, 대기 20(`penaltyTier`, `settleAt:'weekly'`).
  - 지갑 0·자산 0: → 대기 50.
  - 지갑 100·예금 200·투자 100(총 400), tier 1 → 100 차감(지갑 100 전부), 예금 그대로.
  - 같은 `requestId` 두 번 호출 → 결과 동일(재차감 없음).
  - 두 학생(재산 400, 120), tier 2 → 각 200 / 60.
  - 차감 후 경매 입찰이 감당 불가면 취소됨(Task 3 호출 확인).
- [ ] **Step 2: 실패 확인** — `npx tsx --test src/lib/currency.test.ts`.
- [ ] **Step 3: 구현** — 학생별로 총재산 → `calculatePenaltyAmount` → `min(금액, 총재산)`만 기존 `applyTeacherCurrencyDeductionInSettings`로 즉시 차감 → 남은 금액은 queue 함수로 대기 → 마지막에 `cancelUnaffordableAuctionBidsInSettings`. 기존 `applyTeacherCurrencyDeductionsInSettings`의 `deferIfInsufficient`(화폐 조정 경로)는 유지하되 큐 항목에 `settleAt:'weekly'`가 붙게 한다.
- [ ] **Step 4: 통과 확인.**
- [ ] **Step 5: 커밋** — `feat: apply tiered penalties with weekly queue`

### Task 5: 자동 정산 제거와 주급 정산

**Files:**
- Modify: `src/lib/currency.ts:633` (`settlePendingTeacherDeductionsInSettings`), `createWeeklyCurrencyCycle` (~1139)
- Modify: `src/lib/studentPet.ts:527` (자동 정산 호출 제거)
- Modify: `src/pages/AuctionPage.tsx:2320` (연체 직후 자동 정산 호출 제거)
- Modify: `src/pages/TimerPage.tsx:~7704` (주급 사이클 호출부가 `studentLife`도 저장)
- Test: `src/lib/currency.test.ts`, `src/lib/pendingTeacherDeductions.test.ts`

**Interfaces:**
- Consumes: Task 4 대기 항목.
- Produces: `createWeeklyCurrencyCycle(value, interestCreatedAt, taxCreatedAt, allowanceCreatedAt)`의 반환 타입에 `studentLife: unknown` 추가. 입력 `value.studentLife`를 받아 정산 편지를 반영한다. 주급 지급 **이후** `settlePendingTeacherDeductionsInSettings`를 호출한다.

- [ ] **Step 1: 실패하는 테스트 작성** (Review Focus 4, 6)
  - 대기 50, 주급 후 지갑 130 → 지갑 80, 대기 비움.
  - 대기 50, 주급 후 지갑 20 → 지갑 0, 대기 30 남음.
  - `storeStudentPetSnapshot`로 저장해도 대기가 정산되지 않는다.
  - `createWeeklyCurrencyCycle`에 `settleAt` 없는 기존 대기 항목을 넣어도 정산된다.
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현** — 위 호출 제거·추가. `createWeeklyCurrencyCycle` 호출처를 `rg "createWeeklyCurrencyCycle"`로 전부 찾아 반환값의 `studentLife`를 저장하게 한다(서버 명령 경로가 있으면 그쪽도).
- [ ] **Step 4: 통과 확인.**
- [ ] **Step 5: 커밋** — `feat: settle pending penalties in weekly cycle only`

### Task 6: 대기 중 지갑 사용 제한

**Files:**
- Modify: `api/student-economy.ts:~193`, `src/server/studentStorageCommands.ts:~92`, `src/pages/AuctionPage.tsx`(`availableWallet`을 계산하는 곳), 입찰·상점·기부·펫 먹이·예금·투자를 검사하는 나머지 호출처 (`rg "getReservedAuctionBidAmount|availableWallet|INSUFFICIENT_AVAILABLE_CURRENCY|INSUFFICIENT_FUNDS"`로 전부 찾는다)
- Test: `tests/api/student-economy.test.ts`, `tests/api/studentStorageCommands.test.ts`

**Interfaces:**
- Consumes: Task 2 `getStudentAvailableBalance`.
- Produces: 모든 지갑 지출 검사가 `getStudentAvailableBalance(wallet, state, reserved)`를 사용한다.

- [ ] **Step 1: 실패하는 테스트 작성** — 지갑 100·대기 70인 학생이 (a) 펫 먹이(`STUDENT_PET_FEED_AMOUNT`) 비용이 31 이상이면 `INSUFFICIENT_FUNDS`, (b) 30만 쓰는 예금 가입은 성공, (c) 31 예금 가입은 `INSUFFICIENT_AVAILABLE_CURRENCY`. 입찰도 같은 기준.
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현** — 각 호출처에서 대기 합계를 빼도록 교체. 클라이언트 표시(남은 금액)와 서버 검증이 같은 헬퍼를 쓰게 한다.
- [ ] **Step 4: 통과 확인.**
- [ ] **Step 5: 커밋** — `feat: reserve pending penalties from spendable balance`

### Task 7: 교사 차감 API와 화면

**Files:**
- Modify: `src/server/teacherStorageCommands.ts:136-141` (`teacher.currency.deduct`), `src/lib/teacherStorageClient.ts`(요청 타입), `src/pages/TimerPage.tsx:7410-7480` 및 차감 대화상자 JSX
- Test: `tests/api/storageCommands.test.ts`, 필요 시 `src/lib/teacherStorageClient` 관련 테스트

**Interfaces:**
- Consumes: Task 4 `applyTeacherPenaltiesInSettings`, Task 1 `isPenaltyTier`.
- Produces: `teacher.currency.deduct` payload = `{ studentNumbers: number[]; tier: PenaltyTier; teacherReason: string }`. `amount`·`deferIfInsufficient`는 더 이상 받지 않는다(받으면 400). 화폐 조정(음수)은 기존 `teacher.currency.adjust` 경로 유지.

- [ ] **Step 1: 실패하는 테스트 작성** — 유효한 `tier`로 호출하면 학생별 금액 차감, `tier: 4`·누락·`amount`만 있는 요청은 거부, 선택하지 않은 학생 데이터는 변경되지 않음(학생 범위 보존).
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현** — 서버 명령을 엔진 호출로 교체. TimerPage 대화상자: 금액 입력 대신 1·2·3단계 선택(라벨: 1단계 1/4, 2단계 1/2, 3단계 전재산), 선택한 학생별 예상 차감액 한 줄 미리보기(`calculatePenaltyAmount`), 사유 필수 유지. 로컬(Supabase 미사용) 경로도 같은 엔진을 쓴다. 저장 실패는 기존 `saveFailureClient` 경로.
- [ ] **Step 4: 통과 확인.**
- [ ] **Step 5: 커밋** — `feat: choose penalty tier in teacher deduction`

### Task 8: 연체를 1단계 벌금으로

**Files:**
- Modify: `src/lib/studentEconomy.ts:1097-1116` (`settle_overdue_loan`), `src/lib/bankMailbox.ts:~71`, 호출처 `api/student-economy.ts`, `src/pages/AuctionPage.tsx`
- Test: `src/lib/overdueLoan.test.ts`, `tests/api/student-economy.test.ts`

**Interfaces:**
- Consumes: Task 4.
- Produces: `settle_overdue_loan` 결과의 `overdueLoan`이 `{ repayment: number; penaltyTier: 1 }`. 대기에는 **원금만** 넣고(`settleAt:'weekly'`), 벌금은 호출처가 `applyTeacherPenaltiesInSettings(…, tier:1, teacherReason:'대출 기한 지남')`로 원금 상환 **전** 총재산 기준으로 적용한다.

- [ ] **Step 1: 실패하는 테스트 작성** — 대출 200·지갑 400: 10% 벌금(20)이 더 이상 붙지 않고, 대기 항목 금액 = 200, 1단계 벌금 = floor(총재산/4)가 별도로 차감됨. 같은 `requestId` 재전송 시 벌금이 한 번만 적용.
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현** — 순서를 지켜 벌금 먼저, 원금 대기 나중. 은행 우편 문구에서 "10% 벌금" 제거("벌금은 한 번만" 취지는 유지, 새 문구는 짧게).
- [ ] **Step 4: 통과 확인.**
- [ ] **Step 5: 커밋** — `feat: charge overdue loans as tier 1 penalty`

### Task 9: 1인1역 감점을 1단계 벌금으로

**Files:**
- Modify: `src/lib/classroomRoleMission.ts:~255-295` (`applyClassroomRoleMissionResultInSettings`), `src/server/teacherStorageCommands.ts:143-149`, 역할 결과 타입 정규화 부분
- Test: `src/lib/classroomRoleMission.test.ts`

**Interfaces:**
- Consumes: Task 4.
- Produces: 역할 결과가 `'penalized'`일 때 `applyTeacherPenaltiesInSettings`(tier 1, `teacherReason:'1인1역 제대로 하지 않음'`, requestId `classroom-role-${dateKey}-${studentNumber}`)를 호출한다. 감점 취소 시 즉시 차감분을 환급하고 대기분(`id`가 `…-later`)을 삭제한다. 환급할 금액은 거래 내역 항목 id로 찾는다.

- [ ] **Step 1: 실패하는 테스트 작성** (Review Focus 7) — 총재산 300 학생 감점 → 75 차감. 결과를 `undefined`로 되돌리면 지갑이 복원되고 편지가 회수된다. 지갑 10인 학생 감점 → 즉시 10 + 대기 40, 되돌리면 대기 삭제 + 10 환급. 보상(`rewarded`) 전환 시 기존 +20 계산은 유지.
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현** — 기존 고정 `−20` 델타는 보상 쪽만 남기고 감점 쪽은 엔진으로 교체. `getClassroomRoleMissionBalanceDelta`의 감점 분기와 호환되게 테스트를 갱신한다.
- [ ] **Step 4: 통과 확인.**
- [ ] **Step 5: 커밋** — `feat: classroom role penalty uses tier 1`

### Task 10: 학생 문구와 최종 검증

**Files:**
- Modify: `src/components/student/StudentPendingDeductionBadge.tsx`, `src/components/student/TodayFriendMissionForm.tsx`(문구 유지 여부 확인만), 교사 거래 내역 라벨 필요 시 `TeacherCurrencyHistoryPanel.tsx`
- Test: 기존 프레젠테이션 테스트가 있으면 갱신

**Interfaces:**
- Consumes: 앞선 모든 Task.

- [ ] **Step 1:** 뱃지 대화상자 설명을 "다음 주급에서 차감돼요."로 변경. 편지 문구(대기)도 같은 문장으로 통일.
- [ ] **Step 2:** `npm run lint && npm test && npm run build` — 모두 통과.
- [ ] **Step 3:** `npm run dev`(mock 모드)에서 내장 브라우저로 교사 차감(1·2·3단계, 모둠), 학생 뱃지·편지, 경매 취소를 `1280×650`, `1280×600`, `1280×800`에서 확인. 실제 학생 데이터 사용 금지. 개발 서버와 탭은 마친 뒤 정리.
- [ ] **Step 4: 커밋** — `feat: update penalty student copy`

---

## Self-Review 메모

- Spec 커버: 규칙 1~5 → Task 1·4·5·6·3, 호출 경로(교사/연체/역할/조정) → Task 7·8·9, 문구 → Task 10, 호환성 → Task 2·5.
- 타입 일관성: `PenaltyTier`, `applyTeacherPenaltiesInSettings`, `getStudentAvailableBalance`, `cancelUnaffordableAuctionBidsInSettings` 이름을 전 Task에서 동일하게 사용.
- 열린 부분(구현자 판단): 편지 문구 최종본, 점심 비공개 구간 입찰의 취소 시점 처리, `createWeeklyCurrencyCycle` 호출처 전수 확인.
