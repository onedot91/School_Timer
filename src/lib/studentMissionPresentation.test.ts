import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StudentMissionCard from '../components/student/StudentMissionCard';
import StudentMissionsPage from '../components/student/StudentMissionsPage';
import { createWeeklyMissionStatuses } from './weeklyMission';
import { getTodayClassroomRoleDateKey, normalizeClassroomRoleMissionSettings } from './classroomRoleMission';
import { normalizeStudentMissionVisibility } from './studentMissionVisibility';

test('수동 미션 카드는 상태 표정 대신 선생님 얼굴을 표시한다', () => {
  // Given
  const missionCard = createElement(StudentMissionCard, {
    title: '글밥짓기',
    rewardAmount: 25,
    verificationMode: 'manual',
    actionLabel: '글밥 편지 확인',
    onAction: () => undefined,
  });

  // When
  const markup = renderToStaticMarkup(missionCard);

  // Then
  assert.match(markup, /student-mission-teacher-face/);
  assert.match(markup, /data-mood="happy"/);
  assert.match(markup, /src="\/mission-status-faces\/teacher\.png"/);
  assert.doesNotMatch(markup, /student-mission-teacher-portrait/);
  assert.doesNotMatch(markup, /data-status=/);
});

test('자동 미션 카드는 현재 진행 상태 얼굴을 표시한다', () => {
  // Given
  const missionCard = createElement(StudentMissionCard, {
    title: '스도쿠',
    rewardAmount: [5, 15],
    verificationMode: 'automatic',
    status: 'inProgress',
    actionLabel: '이어 풀기',
    onAction: () => undefined,
  });

  // When
  const markup = renderToStaticMarkup(missionCard);

  // Then
  assert.match(markup, /student-mission-status-face/);
  assert.match(markup, /data-status="inProgress"/);
  assert.match(markup, /src="\/mission-status-faces\/in-progress\.png"/);
  assert.doesNotMatch(markup, /student-mission-face-mouth/);
});

test('ㄱㄴㄷ 게임은 자동 상태를 유지하면서 수동 미션처럼 표시한다', () => {
  const missionCard = createElement(StudentMissionCard, {
    title: 'ㄱㄴㄷ 게임',
    rewardAmount: 5,
    verificationMode: 'automatic',
    status: 'inProgress',
    statusPresentation: 'teacher',
    actionLabel: '낱말판 보기',
    onAction: () => undefined,
  });

  const markup = renderToStaticMarkup(missionCard);

  assert.match(markup, /student-mission-card-manual/);
  assert.match(markup, /student-mission-teacher-face/);
  assert.match(markup, /당일 마감 후 자동으로 확인하는 미션/);
  assert.doesNotMatch(markup, /data-status="inProgress"/);
});

test('완료 상태는 생성된 초록 웃는 얼굴 이미지를 표시한다', () => {
  // Given
  const missionCard = createElement(StudentMissionCard, {
    title: '감정 구슬 넣기',
    rewardAmount: 5,
    verificationMode: 'automatic',
    status: 'completed',
    actionLabel: '감정 보기',
    onAction: () => undefined,
  });

  // When
  const markup = renderToStaticMarkup(missionCard);

  // Then
  assert.match(markup, /src="\/mission-status-faces\/completed\.png"/);
});

test('오류 상태 카드는 오류 발생 안내를 제공한다', () => {
  // Given
  const missionCard = createElement(StudentMissionCard, {
    title: '스도쿠',
    rewardAmount: [5, 15],
    verificationMode: 'automatic',
    status: 'error',
    actionLabel: '문제 풀기',
    onAction: () => undefined,
  });

  // When
  const markup = renderToStaticMarkup(missionCard);

  // Then
  assert.match(markup, /상태: 오류 발생/);
});

test('전용 일러스트 카드는 별도 설명을 그림 위에 표시하지 않는다', () => {
  // Given
  const missionCard = createElement(StudentMissionCard, {
    title: '숫자 야구',
    description: '이번 주의 숫자를 맞히고 있어요.',
    illustrationSrc: '/mission-illustrations/number-baseball.png',
    rewardAmount: [5, 20],
    verificationMode: 'automatic',
    status: 'inProgress',
    actionLabel: '이어 하기',
    onAction: () => undefined,
  });

  // When
  const markup = renderToStaticMarkup(missionCard);

  // Then
  assert.match(markup, /student-mission-card[^\"]*has-illustration/);
  assert.doesNotMatch(markup, /student-mission-card-copy/);
  assert.match(markup, /aria-label="[^"]*이번 주의 숫자를 맞히고 있어요/);
});

test('1인 1역 일러스트는 역할 캡션을 표시한다', () => {
  // Given
  const missionCard = createElement(StudentMissionCard, {
    title: '1인 1역',
    illustrationSrc: '/mission-illustrations/classroom-role.png',
    illustrationCaption: '칠판 전문가',
    rewardAmount: 20,
    verificationMode: 'manual',
    actionLabel: '역할 수행',
  });

  // When
  const markup = renderToStaticMarkup(missionCard);

  // Then
  assert.match(markup, /student-mission-card-copy/);
  assert.match(markup, />칠판 전문가</);
});

test('교사가 추가한 미션은 일일 미션의 가장 앞에 표시된다', () => {
  // Given
  const missionsPage = createElement(StudentMissionsPage, {
    studentNumber: 1,
    profileAssignments: {},
    balance: 100,
    availableBalance: 100,
    reservedAmount: 0,
    isLoading: false,
    auctionMissions: [{ id: 'teacher-mission', content: '인사하기', rewardAmount: 5, illustrationIndex: 2 }],
    classroomRoleMission: normalizeClassroomRoleMissionSettings({ enabled: false }),
    weeklyMissionStatuses: createWeeklyMissionStatuses('incomplete'),
    hasSyncError: false,
    isDailyEmotionMissionCompleted: false,
    hasDailyWritingMission: false,
    isDailyWritingMissionCompleted: false,
    isWeeklySudokuMissionCompleted: false,
    isFailureExhibitionMissionCompleted: false,
    isBookStackMissionCompleted: false,
    activeSudokuDifficulty: null,
    completedSudokuDifficulty: null,
    numberBaseballStatus: 'incomplete',
    circleDrawingScore: null,
    onOpenCircleDrawing: () => undefined,
    onOpenEmotions: () => undefined,
    onOpenMailbox: () => undefined,
    onOpenFailureExhibition: () => undefined,
    onOpenBookStack: () => undefined,
    onOpenSudoku: () => undefined,
    onOpenNumberBaseball: () => undefined,
    onOpenClassword: () => undefined,
    onOpenTodayFriend: () => undefined,
    onBack: () => undefined,
  });

  // When
  const markup = renderToStaticMarkup(missionsPage);

  // Then
  const teacherMissionIndex = markup.indexOf('인사하기');
  const emotionMissionIndex = markup.indexOf('감정 구슬 넣기');
  const writingMissionIndex = markup.indexOf('글밥짓기');
  const todayFriendMissionIndex = markup.indexOf('오늘의 친구');
  const classwordMissionIndex = markup.indexOf('ㄱㄴㄷ 게임');
  const weeklyMissionIndex = markup.indexOf('주간 미션');
  const personalQuestionMissionIndex = markup.indexOf('신문에 개인 질문하기');
  const failureExhibitionMissionIndex = markup.indexOf('실패 전시하기');
  const sudokuMissionIndex = markup.indexOf('스도쿠');
  assert.ok(teacherMissionIndex >= 0);
  assert.ok(teacherMissionIndex < writingMissionIndex);
  assert.ok(todayFriendMissionIndex >= 0);
  assert.ok(todayFriendMissionIndex < writingMissionIndex);
  assert.ok(writingMissionIndex < emotionMissionIndex);
  assert.ok(emotionMissionIndex < classwordMissionIndex);
  assert.ok(classwordMissionIndex < weeklyMissionIndex);
  assert.ok(weeklyMissionIndex < personalQuestionMissionIndex);
  assert.ok(personalQuestionMissionIndex < failureExhibitionMissionIndex);
  assert.ok(failureExhibitionMissionIndex < sudokuMissionIndex);
  assert.match(markup, /src="\/display\/mission-illustrations\/teacher-mission-3\.webp"/);
  assert.match(markup, /src="\/display\/mission-illustrations\/today-friend\.webp"/);
  assert.match(markup, /student-mission-illustration-title/);
  assert.match(markup, />인사하기</);
  assert.match(markup, /student-mission-card-manual/);
  assert.match(markup, /일일 미션/);
  assert.match(markup, /매일매일 할 수 있는 미션/);
  assert.match(markup, /주간 미션/);
  assert.match(markup, /일주일에 한 번 할 수 있는 미션/);
  assert.equal(markup.match(/<header class="student-group-heading">/g)?.length, 2);
  assert.match(markup, /<h2 id="daily-mission-title">일일 미션<\/h2><p class="student-group-heading-description">\(매일매일 할 수 있는 미션\)<\/p>/);
  assert.match(markup, /<h2 id="weekly-mission-title">주간 미션<\/h2><p class="student-group-heading-description">\(일주일에 한 번 할 수 있는 미션\)<\/p>/);
  assert.match(markup, /실패 전시하기/);
  assert.match(markup, /책책책 책을 읽읍시다/);
  assert.match(markup, /보상 10고마/);
  assert.match(markup, /ㄱㄴㄷ 게임[\s\S]*?보상 5고마/);
  assert.doesNotMatch(markup, /\d+개|\d+\/\d+ 완료/);
});

test('교사가 비공개로 정한 기본 미션만 학생 미션 화면에서 숨긴다', () => {
  const missionsPage = createElement(StudentMissionsPage, {
    studentNumber: 1,
    profileAssignments: {},
    balance: 100,
    availableBalance: 100,
    reservedAmount: 0,
    isLoading: false,
    auctionMissions: [{ id: 'teacher-mission', content: '교사 추가 미션', rewardAmount: 5, illustrationIndex: 0 }],
    classroomRoleMission: normalizeClassroomRoleMissionSettings({ enabled: true }),
    studentMissionVisibility: normalizeStudentMissionVisibility({
      todayFriend: false,
      emotionOrbs: false,
      sudoku: false,
    }),
    weeklyMissionStatuses: createWeeklyMissionStatuses('incomplete'),
    hasSyncError: false,
    isDailyEmotionMissionCompleted: false,
    hasDailyWritingMission: false,
    isDailyWritingMissionCompleted: false,
    isWeeklySudokuMissionCompleted: false,
    isFailureExhibitionMissionCompleted: false,
    isBookStackMissionCompleted: false,
    activeSudokuDifficulty: null,
    completedSudokuDifficulty: null,
    numberBaseballStatus: 'incomplete',
    circleDrawingScore: null,
    onOpenCircleDrawing: () => undefined,
    onOpenEmotions: () => undefined,
    onOpenMailbox: () => undefined,
    onOpenFailureExhibition: () => undefined,
    onOpenBookStack: () => undefined,
    onOpenSudoku: () => undefined,
    onOpenNumberBaseball: () => undefined,
    onOpenClassword: () => undefined,
    onOpenTodayFriend: () => undefined,
    onBack: () => undefined,
  });

  const markup = renderToStaticMarkup(missionsPage);

  assert.match(markup, /교사 추가 미션/);
  assert.match(markup, /1인 1역/);
  assert.match(markup, /글밥짓기/);
  assert.doesNotMatch(markup, /오늘의 친구/);
  assert.doesNotMatch(markup, /감정 구슬 넣기/);
  assert.doesNotMatch(markup, /스도쿠/);
});

test('테스트 학생 미션 화면은 오늘의 친구를 미리보기로 연다', () => {
  const markup = renderToStaticMarkup(createElement(StudentMissionsPage, {
    studentNumber: 24,
    profileAssignments: {},
    balance: 1000,
    availableBalance: 1000,
    reservedAmount: 0,
    isLoading: false,
    auctionMissions: [],
    classroomRoleMission: normalizeClassroomRoleMissionSettings({ enabled: true }),
    weeklyMissionStatuses: createWeeklyMissionStatuses('incomplete'),
    hasSyncError: false,
    isDailyEmotionMissionCompleted: false,
    hasDailyWritingMission: false,
    isDailyWritingMissionCompleted: false,
    isWeeklySudokuMissionCompleted: false,
    isFailureExhibitionMissionCompleted: false,
    isBookStackMissionCompleted: false,
    activeSudokuDifficulty: null,
    completedSudokuDifficulty: null,
    numberBaseballStatus: 'incomplete',
    circleDrawingScore: null,
    onOpenCircleDrawing: () => undefined,
    onOpenEmotions: () => undefined,
    onOpenMailbox: () => undefined,
    onOpenFailureExhibition: () => undefined,
    onOpenBookStack: () => undefined,
    onOpenSudoku: () => undefined,
    onOpenNumberBaseball: () => undefined,
    onOpenClassword: () => undefined,
    onOpenTodayFriend: () => undefined,
    onBack: () => undefined,
  }));

  assert.match(markup, /오늘의 친구/);
  assert.match(markup, /글밥짓기/);
});

test('1인 1역 카드는 배정된 역할 또는 오늘 역할 없음을 표시한다', t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-08-27T02:00:00Z') });
  const baseProps = {
    profileAssignments: {},
    balance: 100,
    availableBalance: 100,
    reservedAmount: 0,
    isLoading: false,
    auctionMissions: [],
    weeklyMissionStatuses: createWeeklyMissionStatuses('incomplete'),
    hasSyncError: false,
    isDailyEmotionMissionCompleted: false,
    hasDailyWritingMission: false,
    isDailyWritingMissionCompleted: false,
    isWeeklySudokuMissionCompleted: false,
    isFailureExhibitionMissionCompleted: false,
    isBookStackMissionCompleted: false,
    activeSudokuDifficulty: null,
    completedSudokuDifficulty: null,
    numberBaseballStatus: 'incomplete' as const,
    circleDrawingScore: null,
    onOpenCircleDrawing: () => undefined,
    onOpenEmotions: () => undefined,
    onOpenMailbox: () => undefined,
    onOpenFailureExhibition: () => undefined,
    onOpenBookStack: () => undefined,
    onOpenSudoku: () => undefined,
    onOpenNumberBaseball: () => undefined,
    onOpenClassword: () => undefined,
    onOpenTodayFriend: () => undefined,
    onBack: () => undefined,
  };
  const settings = normalizeClassroomRoleMissionSettings({
    enabled: true,
    anchorDateKey: getTodayClassroomRoleDateKey(),
    anchorStartStudentNumber: 1,
  });

  const assignedMarkup = renderToStaticMarkup(createElement(StudentMissionsPage, {
    ...baseProps,
    studentNumber: 1,
    classroomRoleMission: settings,
  }));
  const unassignedMarkup = renderToStaticMarkup(createElement(StudentMissionsPage, {
    ...baseProps,
    studentNumber: 23,
    classroomRoleMission: settings,
  }));

  assert.match(assignedMarkup, />칠판 전문가</);
  assert.doesNotMatch(assignedMarkup, /오늘 역할:/);
  assert.doesNotMatch(assignedMarkup.match(/student-mission-card-manual[^>]*>/)?.[0] ?? '', /is-disabled/);
  assert.match(unassignedMarkup, /오늘 역할 없음/);
  assert.match(unassignedMarkup.match(/student-mission-card-manual[^>]*>/)?.[0] ?? '', /is-disabled/);
});

test('전용 일러스트가 있는 미션 카드는 해당 4대3 이미지를 표시한다', () => {
  // Given
  const missionsPage = createElement(StudentMissionsPage, {
    studentNumber: 1,
    profileAssignments: {},
    balance: 100,
    availableBalance: 100,
    reservedAmount: 0,
    isLoading: false,
    auctionMissions: [],
    classroomRoleMission: normalizeClassroomRoleMissionSettings({ enabled: false }),
    weeklyMissionStatuses: createWeeklyMissionStatuses('incomplete'),
    hasSyncError: false,
    isDailyEmotionMissionCompleted: false,
    hasDailyWritingMission: false,
    isDailyWritingMissionCompleted: false,
    isWeeklySudokuMissionCompleted: false,
    isFailureExhibitionMissionCompleted: false,
    isBookStackMissionCompleted: false,
    activeSudokuDifficulty: null,
    completedSudokuDifficulty: null,
    numberBaseballStatus: 'incomplete',
    circleDrawingScore: null,
    onOpenCircleDrawing: () => undefined,
    onOpenEmotions: () => undefined,
    onOpenMailbox: () => undefined,
    onOpenFailureExhibition: () => undefined,
    onOpenBookStack: () => undefined,
    onOpenSudoku: () => undefined,
    onOpenNumberBaseball: () => undefined,
    onOpenClassword: () => undefined,
    onOpenTodayFriend: () => undefined,
    onBack: () => undefined,
  });

  // When
  const markup = renderToStaticMarkup(missionsPage);

  // Then
  assert.match(markup, /src="\/display\/mission-illustrations\/classroom-role\.webp"/);
  assert.match(markup, /src="\/display\/mission-illustrations\/emotion-orbs\.webp"/);
  assert.match(markup, /src="\/display\/mission-illustrations\/writing\.webp"/);
  assert.match(markup, /src="\/display\/mission-illustrations\/sudoku\.webp"/);
  assert.match(markup, /src="\/display\/mission-illustrations\/number-baseball\.webp"/);
  assert.match(markup, /src="\/display\/mission-illustrations\/newspaper-question\.webp"/);
  assert.match(markup, /src="\/display\/mission-illustrations\/failure-exhibition\.webp"/);
  assert.match(markup, /src="\/display\/mission-illustrations\/read-books\.webp"/);
  assert.match(markup, /src="\/display\/mission-illustrations\/classword-game\.webp"/);
  assert.match(markup, /src="\/display\/mission-illustrations\/today-friend\.webp"/);
});
