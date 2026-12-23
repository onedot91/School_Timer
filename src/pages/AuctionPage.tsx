import { appDataMode } from '../lib/dataMode';
import { getAuctionBidErrorMessage } from '../lib/auctionBidError';
import { mergeStudentEconomyLife } from '../lib/studentEconomyClient';
import { getPendingTeacherDeductionAmount } from '../lib/studentEconomy';
import { applyTeacherPenaltiesInSettings } from '../lib/currency';
import { confirmStudentAuctionBidDraft, confirmStudentStorageDraft, loadStudentStorageDraft, isRejectedStudentStorageDraft, executeStudentEconomyWithDraft, confirmStudentEconomyDraft, hasUnconfirmedStudentEconomyDraft, executeStudentStorageCommand, loadStudentStorageFormDraft, clearStudentStorageFormDraft, saveStudentStorageFormDraft, rebaseStudentStorageFormDraft, hasUnconfirmedStudentStorageDraft, subscribeStudentStorageDrafts, readyStudentStorageDrafts } from '../lib/studentStorageCommand';
import { StorageCommandError } from '../lib/storageCommandClient';
import { captureStorageResponseContext, isStorageResponseContextCurrent, readLatestStorageProjection, readStorageRevisions } from '../lib/storageResponseOrder';
import { createStudentEmotionConflictSnapshot, type StudentEmotionConflictSnapshot, type StudentEmotionSaveConflict } from '../lib/studentEmotionConflict';
import { CURRENCY_BALANCE_MAX } from '../lib/currency';
import { storageAvailabilityMessage } from '../lib/storageAvailabilityCopy';
import { createHousePurchaseLetter, HOUSE_CREATOR_REWARD } from '../lib/studentHouseReward';
import { reportSaveFailure } from '../lib/saveFailureClient';
import { SAVE_RECOVERED_EVENT, getSaveRefreshVersion, isSaveRefreshVersionCurrent, markSaveRefreshComplete, markSaveRefreshPending } from '../lib/saveRecovery';
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { subscribeSaveProgress, getSaveProgress, getServerSaveProgress } from '../lib/saveProgress';
import { ArrowRight, Lock, Minus, Plus, X } from 'lucide-react';
import { animate as animateMotion, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { AppRecoveryScreen } from '../components/AppRecovery';
import StudentActionProgress from '../components/student/StudentActionProgress';
import StudentToast from '../components/student/StudentToast';
import StudentLoadingSkeleton, { getStudentLoadingSkeletonVariant, StudentLoadingPage } from '../components/student/StudentLoadingSkeleton';
import type { StudentToast as StudentToastValue, StudentToastTone } from '../lib/studentToast';
import { getAuctionBidAmountIssue } from '../lib/studentAmountIssue';
import { getStudentEconomyRejectionMessage, isStudentProfileRejection, shouldToastStudentEconomyResult } from '../lib/studentEconomyRejection';
import StudentOverviewPage from '../components/student/StudentOverviewPage';
import StudentConfirmDialog from '../components/student/StudentConfirmDialog';
import StudentClassPrep from '../components/student/StudentClassPrep';
import { loadStoredClassPrepSource } from '../lib/classPrepLocalStore';
import type { ClassPrepSource } from '../lib/useClassPrepState';
import {
  auctionBidTakesLead,
  checkAuctionBid,
  getAuctionBidMinimum,
  getAuctionLeadBeforeWindow,
  getAuctionSealedWindow,
  getOwnWindowBidAmount,
  getStudentReservedAuctionAmount,
} from '../lib/auctionBidRules';
import { getServerSyncedNow } from '../lib/serverClock';
import { AuctionProfile, getAuctionLotLabel, getAuctionLotState } from '../components/AuctionItemCard';
import type { ClassPrepState } from '../lib/classPrep';
import { CLASS_PREP_BLOCKED_MESSAGE, isClassPrepBlockedEconomyAction, isClassPrepBlockingStage } from '../lib/classPrepGuard';
import { ClassPrepBlockingContext } from '../lib/classPrepGuardContext';
import { getKoreanDateKey } from '../lib/classword';
import type { StudentStoreSection } from '../components/student/StudentPlaza';
import {
  AUCTION_BID_STEP,
  AUCTION_ITEM_IDS,
  CURRENCY_UNIT_LABEL,
  AUCTION_MISSIONS_STORAGE_KEY,
  DEFAULT_CURRENCY_BALANCE,
  getDefaultCurrencyBalance,
  DEFAULT_AUCTION_ITEMS,
  clampAuctionBidAmount,
  formatCurrency,
  getAuctionItemDisplayName,
  getAuctionVisibleDayCount,
  getStudentVisibleAuctionItems,
  normalizeAuctionAwards,
  normalizeAuctionBidHistory,
  normalizeAuctionBids,
  normalizeAuctionItems,
  normalizeAuctionMissions,
  normalizeCurrencyBalances,
  normalizeCurrencyHistory,
  appendCurrencyHistoryEntry,
  claimDailyEmotionRewardInSettings,
  claimWeeklyEmotionRewardInSettings,
  hasDailyEmotionReward,
  formatStudentNumberLabel,
  type AuctionAwards,
  type AuctionBidHistory,
  type AuctionItem,
  type AuctionMission,
  type AuctionBids,
  type CurrencyBalances,
  type CurrencyHistory,
} from '../lib/currency';
import {
  isSupabaseSettingsEnabled,
  donateToClassGoal,
  invalidateSharedSettingsCache,
  loadSharedSettingsRow,
  loadStudentOverviewSettingsRow,
  loadSharedSettingsUpdatedAt,
} from '../lib/supabaseSettings';
import {
  applyClassDonation,
  createClassDonationThankYouLetter,
  getClassDonationMaximum,
  getClassDonationPublicState,
  isClassDonationCompleted,
  type ClassDonationPublicState,
} from '../lib/classDonation';
import { loadStoredClassDonationSettings, storeClassDonationSettings } from '../lib/classDonationLocalStore';
import { playAuctionSound, prepareAuctionAudio } from '../lib/auctionAudio';
import {
  STUDENT_EMOTIONS,
  createStudentEmotionEntry,
  getStudentEmotionEntries,
  getStudentEmotion,
  getKoreanLocalDateKey,
  getSchoolWeekDateKeys,
  getTodayStudentEmotionEntry,
  loadStoredStudentEmotionHistory,
  mergeStudentEmotionHistories,
  normalizeStudentEmotionHistory,
  storeStudentEmotionHistory,
  upsertStudentEmotionEntry,
  type StudentEmotionHistory,
  type StudentEmotionId,
} from '../lib/studentEmotion';
import {
  hasPersonalQuestionSubmission,
  loadQuestionSubmissionStatuses,
} from '../lib/questionSubmissionStatus';
import { useModalFocus } from '../lib/useModalFocus';
import {
  STUDENT_PET_FEED_AMOUNT,
  applyStudentPetPositionOverrides,
  feedStudentPetEgg,
  grantEveryStudentPet,
  hasHatchedEveryStudentPet,
  getStudentPetState,
  loadStoredStudentPetSnapshot,
  moveStudentPet,
  moveGomaCharacter,
  nameStudentPet,
  normalizeStudentPetStates,
  selectStudentPet,
  storeStudentPetPositionOverride,
  storeStudentPetSnapshot,
  type StudentPetState,
  type StudentPetStates,
} from '../lib/studentPet';
import {
  applyStudentEconomyAction,
  isChristmasGiftOpen,
  getStudentEconomyState,
  loadStoredStudentStockMarket,
  loadStoredStudentShopCatalog,
  normalizeStudentEconomyStates,
  normalizeStudentShopCatalog,
  normalizeStudentStockMarket,
  type StudentEconomyAction,
  type StudentEconomyStates,
  type StudentShopCatalogItem,
  type StudentStockMarket,
} from '../lib/studentEconomy';
import { createBrowserRequestId } from '../lib/requestId';
import {
  CanvasLibraryPlacementExpectedError,
  placeCanvasLibraryBook,
} from '../lib/canvasLibraryClient';
import type { LibraryBookDraft, LibraryPlacedBook } from '../lib/canvasLibraryWorld';
import {
  loadStoredClassroomRoleMissionSettings,
  normalizeClassroomRoleMissionSettings,
  type ClassroomRoleMissionSettings,
} from '../lib/classroomRoleMission';
import {
  loadStoredStudentMissionVisibility,
  normalizeStudentMissionVisibility,
  type StudentMissionVisibility,
} from '../lib/studentMissionVisibility';
import {
  createWeeklyMissionStatuses,
  claimPersonalQuestionRewardInSettings,
  BOOK_STACK_WEEKLY_MISSION_TYPE,
  CLASSWORD_WORD_ENTRY_WEEKLY_MISSION_TYPE,
  FAILURE_EXHIBITION_WEEKLY_MISSION_TYPE,
  PERSONAL_QUESTION_WEEKLY_MISSION_TYPE,
  getKoreanIsoWeekKey,
  getWeeklyMissionStatus,
  hasWeeklyMissionReward,
  WEEKLY_MISSION_TYPES,
  type WeeklyMissionStatuses,
} from '../lib/weeklyMission';
import { syncWeeklyMissions } from '../lib/weeklyMissionClient';
import {
  isStudentSettingsSnapshotFresh,
  loadStudentSettingsSnapshot,
  shouldLoadFullStudentSettings,
  storeStudentSettingsSnapshot,
  storeStudentProfileSnapshot,
  STUDENT_SETTINGS_DEFAULT_SYNC_INTERVAL_MS,
  STUDENT_FOREGROUND_SYNC_COOLDOWN_MS,
  STUDENT_SETTINGS_SYNC_INTERVAL_MS,
  studentSettingsRetryDelay,
  studentSettingsPollInterval,
  studentSettingsBurstDelay,
  studentSettingsInitialDelay,
} from '../lib/studentSettingsSync';
import {
  TEACHER_LETTER_RECIPIENT,
  applyPendingStudentLetterReads,
  createStudentLetter,
  getStudentLetters,
  getStudentSentLetters,
  getUnreadStudentLetterCount,
  loadStoredStudentLifeState,
  markStudentLetterRead,
  normalizeCurrentStudentLifeState,
  normalizeStudentLifeState,
  storeStudentLifeState,
  updateStoredStudentLifeState,
  type StudentLifeState,
} from '../lib/studentLife';
import {
  getFailureProfileImage,
  getFailureStoriesNewestFirst,
  toggleFailureStamp,
  type FailureStampId,
} from '../lib/failureExhibition';
import { createFailureExhibitionMissionEntry } from '../lib/failureExhibitionMission';
import {
  purchaseStudentProfile,
  type StudentProfilePurchase,
  type StudentProfilePurchaseOutcome,
} from '../lib/studentProfilePurchase';
import { createBankMailboxLetters } from '../lib/bankMailbox';
import { useStudentSudokuState } from '../lib/useStudentSudokuState';
import { useStudentNumberBaseballState } from '../lib/useStudentNumberBaseballState';
import { useStudentCircleDrawingState } from '../lib/useStudentCircleDrawingState';
import { createNumberBaseballProgressEntry } from '../lib/numberBaseball';
import type { SudokuDifficulty } from '../lib/sudoku';
import {
  hasDailyWritingLetterForDate,
  hasDailyWritingReward,
  loadStoredDailyWritingState,
  normalizeDailyWritingState,
  type DailyWritingState,
} from '../lib/dailyWriting';
import {
  getStudentFeatureFallbackView,
  getUnavailableStudentFeature,
  type StudentFeatureReleaseId,
} from '../lib/studentFeatureRelease';
import { libraryCompetitionClient, LibraryCompetitionClientError, type LibraryCompetitionResponse } from '../lib/libraryCompetitionClient';
import { parseLibraryCompetitionState } from '../lib/libraryCompetition';
import StableLabel from '../components/StableLabel';

const AuctionRoom = lazy(() => import('../components/AuctionRoom'));
const StudentEmotionPage = lazy(() => import('../components/student/StudentEmotionPage'));
const StudentMissionsPage = lazy(() => import('../components/student/StudentMissionsPage'));
const StudentMailboxPage = lazy(() => import('../components/student/StudentMailboxPage'));
const StudentLibraryPage = lazy(() => import('../components/student/StudentLibraryPage'));
const StudentStorePage = lazy(() => import('../components/student/StudentStorePage'));
const StudentSudokuPage = lazy(() => import('../components/student/StudentSudokuPage'));
const StudentNumberBaseballPage = lazy(() => import('../components/student/StudentNumberBaseballPage'));
const StudentCircleDrawingPage = lazy(() => import('../components/student/StudentCircleDrawingPage'));
const StudentClasswordPage = lazy(() => import('../components/student/StudentClasswordPage'));
const StudentTodayFriendPage = lazy(() => import('../components/student/StudentTodayFriendPage'));
const StudentNewspaperPage = lazy(() => import('../components/student/StudentNewspaperPage'));

interface AuctionPageProps {
  entryStartedAt: number;
  studentNumber: number;
}

type StudentView = 'overview' | 'emotions' | 'missions' | 'newspaper' | 'today-friend' | 'classword' | 'sudoku' | 'number-baseball' | 'circle-drawing' | 'mailbox' | 'library' | 'library-bookstore' | 'library-bookshelf' | 'library-failure-board' | 'store' | 'store-bank' | 'store-shop' | 'store-auction' | 'store-securities' | 'store-securities-trade' | 'store-donation';

type SharedSettingsValue = {
  currencyBalances?: unknown;
  auctionBids?: unknown;
  auctionItems?: unknown;
  auctionBidHistory?: unknown;
  auctionAwards?: unknown;
  auctionMissions?: unknown;
  classroomRoleMission?: unknown;
  studentMissionVisibility?: unknown;
  currencyHistory?: unknown;
  classDonation?: unknown;
  studentEmotionHistory?: unknown;
  studentPets?: unknown;
  studentEconomy?: unknown;
  studentShopCatalog?: unknown;
  studentStockMarket?: unknown;
  studentLife?: unknown;
  libraryCompetition?: unknown;
  dailyWriting?: unknown;
  studentSudoku?: unknown;
  studentNumberBaseball?: unknown;
  studentCircleDrawing?: unknown;
  weeklySchedule?: unknown;
  weeklySubjects?: unknown;
  scheduleClockOffsetSeconds?: unknown;
  classPrepRelease?: unknown;
};

const AUCTION_LUNCH_CLOCK_REFRESH_MS = 15_000;

const CLASS_PREP_LOCKED_SYNC_INTERVAL_MS = 3_000;

const STUDENT_VIEW_HASHES: Record<StudentView, string> = {
  overview: '#student-overview',
  emotions: '#student-emotions',
  missions: '#student-missions',
  newspaper: '#student-newspaper',
  'today-friend': '#student-today-friend',
  classword: '#student-classword',
  sudoku: '#student-sudoku',
  'number-baseball': '#student-number-baseball',
  'circle-drawing': '#student-circle-drawing',
  mailbox: '#student-mailbox',
  library: '#student-library',
  'library-bookstore': '#student-library-bookstore',
  'library-bookshelf': '#student-library-bookshelf',
  'library-failure-board': '#student-library-failure-board',
  store: '#student-store',
  'store-bank': '#student-store-bank',
  'store-shop': '#student-store-shop',
  'store-auction': '#student-store-auction',
  'store-securities': '#student-store-securities',
  'store-securities-trade': '#student-store-securities-trade',
  'store-donation': '#student-store-donation',
};

const STORE_VIEW_BY_SECTION: Record<StudentStoreSection, StudentView> = {
  plaza: 'store',
  bank: 'store-bank',
  shop: 'store-shop',
  auction: 'store-auction',
  securities: 'store-securities',
  'securities-trade': 'store-securities-trade',
  donation: 'store-donation',
};

const getStoreSection = (view: StudentView): StudentStoreSection => (
  Object.entries(STORE_VIEW_BY_SECTION).find(([, storeView]) => storeView === view)?.[0] as StudentStoreSection | undefined
) ?? 'plaza';

const isStudentStoreView = (view: StudentView) => view === 'store' || view.startsWith('store-');

type StudentUnavailableNoticeFeature = Exclude<StudentFeatureReleaseId, 'failureExhibition' | 'petEgg'>;

const STUDENT_UNAVAILABLE_FEATURE_COPY: Readonly<Record<StudentUnavailableNoticeFeature, {
  kicker: string;
  title: string;
  description: string;
}>> = {
  bank: {
    kicker: '금고 너머의 소리',
    title: '은행 안에서 동전들이 속닥이고 있어요',
    description: '무슨 이야기를 나누는지는 아직 비밀이에요. 문이 열리는 날을 기다려 주세요.',
  },
  securities: {
    kicker: '오늘의 수상한 움직임',
    title: '숫자들이 어디론가 바쁘게 움직이고 있어요',
    description: '위로 갈지 아래로 갈지 아무도 모른대요. 곧 그 비밀을 함께 살펴봐요.',
  },
  bookstore: {
    kicker: '책장 사이의 비밀',
    title: '책방에서 사각사각 종이 넘기는 소리가 나요',
    description: '아직 제목이 없는 이야기가 숨어 있나 봐요. 책방 문은 조금 뒤에 열릴 거예요.',
  },
  emotionOrbs: {
    kicker: '마음빛 관찰 중',
    title: '감정구슬이 아직 자기 색을 고르고 있어요',
    description: '어떤 빛으로 반짝일지 곧 알게 될 거예요. 조금만 기다려 주세요.',
  },
};

const getStudentViewFromHash = (): StudentView => {
  const matchedView = Object.entries(STUDENT_VIEW_HASHES).find(([, hash]) => hash === window.location.hash)?.[0];
  return matchedView && matchedView in STUDENT_VIEW_HASHES ? matchedView as StudentView : 'overview';
};

const getStoredAuctionMissions = (): AuctionMission[] => {
  try {
    const saved = localStorage.getItem(AUCTION_MISSIONS_STORAGE_KEY);
    return saved ? normalizeAuctionMissions(JSON.parse(saved)) : [];
  } catch (error) {
    if (error instanceof Error) return [];
    throw error;
  }
};

const getInitialAuctionMissions = (): AuctionMission[] => (
  isSupabaseSettingsEnabled ? [] : getStoredAuctionMissions()
);

const getInitialSelectedAuctionItemId = () => {
  const visibleDayCount = getAuctionVisibleDayCount();
  const currentDayIndex = Math.max(0, visibleDayCount - 1);
  return DEFAULT_AUCTION_ITEMS.find((item) => item.dayIndex === currentDayIndex)?.id
    ?? DEFAULT_AUCTION_ITEMS[0]?.id
    ?? '';
};

/** On the test server (mock data) student 1 owns every pet, so all of them can be checked there. */
const TEST_SERVER_ALL_PETS_STUDENT = 1;
const grantTestServerPets = (studentNumber: number) => {
  if (appDataMode !== 'mock' || studentNumber !== TEST_SERVER_ALL_PETS_STUDENT) return;
  const snapshot = loadStoredStudentPetSnapshot();
  const pet = getStudentPetState(snapshot.studentPets, studentNumber);
  if (hasHatchedEveryStudentPet(pet)) return;
  storeStudentPetSnapshot({ ...snapshot, studentPets: { ...snapshot.studentPets, [String(studentNumber)]: grantEveryStudentPet(pet) } });
};

/**
 * Opacity only, `--student-motion-state` (180ms); reduced motion skips it. No transform: it would make the view
 * the containing block of its `position: fixed` children (walking pets, dialog backdrops) for the duration.
 */
const STUDENT_VIEW_ENTER_KEYFRAMES: Keyframe[] = [{ opacity: 0.3 }, { opacity: 1 }];
const STUDENT_VIEW_ENTER_TIMING = { duration: 180, easing: 'ease-out' } as const;

export default function AuctionPage({ studentNumber, entryStartedAt }: AuctionPageProps) {
  const [, setDraftRevision] = useState(0);
  useEffect(() => {
    let active = true;
    const update = () => { if (active) setDraftRevision(revision => revision + 1); };
    const unsubscribe = subscribeStudentStorageDrafts(update);
    void readyStudentStorageDrafts().then(update);
    return () => { active = false; unsubscribe(); };
  }, [studentNumber]);
  const shouldReduceMotion = useReducedMotion();
  const [currencyBalances, setCurrencyBalances] = useState<CurrencyBalances>(() => (
    isSupabaseSettingsEnabled
      ? normalizeCurrencyBalances(null)
      : loadStoredStudentPetSnapshot().currencyBalances
  ));
  const [currencyHistory, setCurrencyHistory] = useState<CurrencyHistory>(() => (
    isSupabaseSettingsEnabled
      ? normalizeCurrencyHistory(null)
      : loadStoredStudentPetSnapshot().currencyHistory
  ));
  const {
    studentSudokuProgress,
    hasCompletedWeeklySudokuMission,
    activeSudokuDifficulty,
    completedSudokuDifficulty,
    saveSudokuProgress,
    startSudoku,
    completeSudoku,
    applySharedStudentSudoku,
    refreshLocalStudentSudoku,
    sudokuConflict,
    inspectSudokuConflict,
    continueSudokuFromLatest,
  } = useStudentSudokuState({
    studentNumber,
    currencyHistory,
    onSharedSettingsChange: (value, updatedAt) => applySharedSettingsValue(value, updatedAt),
    onCurrencyBalancesChange: setCurrencyBalances,
    onCurrencyHistoryChange: setCurrencyHistory,
  });
  const {
    progressEntry: numberBaseballEntry,
    status: numberBaseballStatus,
    hasReward: hasNumberBaseballReward,
    weekKey: numberBaseballWeekKey,
    gameId: numberBaseballGameId,
    startGame: startNumberBaseball,
    saveProgress: saveNumberBaseballProgress,
    completeGame: completeNumberBaseball,
    applySharedProgress: applySharedNumberBaseball,
    refreshLocalProgress: refreshLocalNumberBaseball,
    baseballConflict,
    inspectBaseballConflict,
    continueBaseballFromLatest,
  } = useStudentNumberBaseballState({
    studentNumber,
    currencyHistory,
    onSharedSettingsChange: (value, updatedAt) => applySharedSettingsValue(value, updatedAt),
    onCurrencyBalancesChange: setCurrencyBalances,
    onCurrencyHistoryChange: setCurrencyHistory,
  });
  const {
    entry: circleDrawingEntry,
    challenge: circleDrawingChallenge,
    tries: circleDrawingTries,
    recordTry: recordCircleDrawingTry,
    submit: submitCircleDrawing,
    applySharedProgress: applySharedCircleDrawing,
    refreshLocalProgress: refreshLocalCircleDrawing,
  } = useStudentCircleDrawingState({
    studentNumber,
    currencyHistory,
    onSharedSettingsChange: (value, updatedAt) => applySharedSettingsValue(value, updatedAt),
    onCurrencyBalancesChange: setCurrencyBalances,
    onCurrencyHistoryChange: setCurrencyHistory,
  });
  const [auctionItems, setAuctionItems] = useState<AuctionItem[]>(() => (
    isSupabaseSettingsEnabled ? normalizeAuctionItems(null) : loadStoredStudentPetSnapshot().auctionItems
  ));
  const [auctionBids, setAuctionBids] = useState<AuctionBids>(() => (
    isSupabaseSettingsEnabled
      ? normalizeAuctionBids(null, AUCTION_ITEM_IDS)
      : loadStoredStudentPetSnapshot().auctionBids
  ));
  const [auctionBidHistory, setAuctionBidHistory] = useState<AuctionBidHistory>(() => (
    isSupabaseSettingsEnabled
      ? normalizeAuctionBidHistory(null, AUCTION_ITEM_IDS)
      : loadStoredStudentPetSnapshot().auctionBidHistory
  ));
  const [auctionAwards, setAuctionAwards] = useState<AuctionAwards>(() => (
    isSupabaseSettingsEnabled
      ? normalizeAuctionAwards(null, AUCTION_ITEM_IDS)
      : loadStoredStudentPetSnapshot().auctionAwards
  ));
  const [auctionBidClock, setAuctionBidClock] = useState(getServerSyncedNow);
  const [auctionMissions, setAuctionMissions] = useState<AuctionMission[]>(getInitialAuctionMissions);
  const [classroomRoleMission, setClassroomRoleMission] = useState<ClassroomRoleMissionSettings>(
    loadStoredClassroomRoleMissionSettings,
  );
  const [studentMissionVisibility, setStudentMissionVisibility] = useState<StudentMissionVisibility>(
    loadStoredStudentMissionVisibility,
  );
  const [classDonation, setClassDonation] = useState<ClassDonationPublicState>(() => getClassDonationPublicState(
    isSupabaseSettingsEnabled ? null : loadStoredClassDonationSettings(window.localStorage),
  ));
  const [studentEmotionHistory, setStudentEmotionHistory] = useState<StudentEmotionHistory>(
    loadStoredStudentEmotionHistory,
  );
  const [studentPetStates, setStudentPetStates] = useState<StudentPetStates>(() => {
    if (isSupabaseSettingsEnabled) {
      return applyStudentPetPositionOverrides({ [String(studentNumber)]: getStudentPetState({}, studentNumber) });
    }
    grantTestServerPets(studentNumber);
    return loadStoredStudentPetSnapshot().studentPets;
  });
  const [studentEconomyStates, setStudentEconomyStates] = useState<StudentEconomyStates>(() => (
    isSupabaseSettingsEnabled ? {} : loadStoredStudentPetSnapshot().studentEconomy
  ));
  const [studentShopCatalog, setStudentShopCatalog] = useState<StudentShopCatalogItem[]>(() => (
    isSupabaseSettingsEnabled ? normalizeStudentShopCatalog(undefined) : loadStoredStudentShopCatalog()
  ));
  const [studentStockMarket, setStudentStockMarket] = useState<StudentStockMarket>(() => (
    isSupabaseSettingsEnabled ? normalizeStudentStockMarket(undefined) : loadStoredStudentStockMarket()
  ));
  const [studentLife, setStudentLife] = useState<StudentLifeState>(() => (
    isSupabaseSettingsEnabled ? normalizeStudentLifeState(null) : loadStoredStudentLifeState()
  ));
  const [classPrepSource, setClassPrepSource] = useState<ClassPrepSource | null>(null);
  const [classPrepStage, setClassPrepStage] = useState<ClassPrepState['stage']>('idle');
  const isClassPrepLocked = classPrepStage === 'locked';
  const isClassPrepBlocking = isClassPrepBlockingStage(classPrepStage);
  const [dailyWriting, setDailyWriting] = useState<DailyWritingState>(() => (
    isSupabaseSettingsEnabled ? normalizeDailyWritingState(null) : loadStoredDailyWritingState()
  ));
  const [isStudentLifeSaving, setIsStudentLifeSaving] = useState(false);
  const [studentLifeSaveMessage, setStudentLifeSaveMessage] = useState<string | null>(null);
  const studentLetterReadOverlayRef = useRef<Map<string, string>>(new Map());
  const [profilePurchaseType, setProfilePurchaseType] = useState<StudentProfilePurchase['type'] | null>(null);
  const [isPetSaving, setIsPetSaving] = useState(false);
  const [isEconomySaving, setIsEconomySaving] = useState(false);
  const isEconomySavingRef = useRef(false);
  const studentPetStatesRef = useRef(studentPetStates);
  const petPositionSaveQueueRef = useRef(Promise.resolve());
  const [isEmotionSaving, setIsEmotionSaving] = useState(false);
  const [emotionSaveConflict, setEmotionSaveConflict] = useState<StudentEmotionSaveConflict | null>(null);
  const emotionSaveConflictRef = useRef<StudentEmotionSaveConflict | null>(null);
  const emotionConflictDateRef = useRef<string | null>(null);
  const emotionSaveOperationRef = useRef<symbol | null>(null);
  const emotionActorRef = useRef(studentNumber);
  const emotionMountedRef = useRef(true);
  emotionActorRef.current = studentNumber;
  useEffect(() => {
    emotionMountedRef.current = true;
    return () => { emotionMountedRef.current = false; };
  }, []);
  const [weeklyMissionStatuses, setWeeklyMissionStatuses] = useState<WeeklyMissionStatuses>(() => (
    createWeeklyMissionStatuses('loading')
  ));
  const [hasWeeklyMissionSyncError, setHasWeeklyMissionSyncError] = useState(false);
  const [activeStudentView, setActiveStudentView] = useState<StudentView>(() => getStudentViewFromHash());
  const [competitionSeasonId, setCompetitionSeasonId] = useState<string | null>(null);
  const [unavailableStudentFeature, setUnavailableStudentFeature] = useState<StudentUnavailableNoticeFeature | null>(() => {
    const feature = getUnavailableStudentFeature(getStudentViewFromHash());
    return feature === 'petEgg' || feature === 'failureExhibition' ? null : feature;
  });
  const [sudokuDifficulty, setSudokuDifficulty] = useState<SudokuDifficulty>(activeSudokuDifficulty ?? 'basic');

  useEffect(() => {
    studentPetStatesRef.current = studentPetStates;
  }, [studentPetStates]);

  const setStudentLifeSnapshot = useCallback((snapshot: StudentLifeState) => {
    setStudentLife(applyPendingStudentLetterReads(
      snapshot,
      studentNumber,
      studentLetterReadOverlayRef.current,
    ));
  }, [studentNumber]);

  useEffect(() => {
    if (activeSudokuDifficulty) setSudokuDifficulty(activeSudokuDifficulty);
  }, [activeSudokuDifficulty]);
  const [bidAmounts, setBidAmounts] = useState<Record<string, number>>({});
  const [bidAmountDrafts, setBidAmountDrafts] = useState<Record<string, string>>({});
  const [selectedItemId, setSelectedItemId] = useState(getInitialSelectedAuctionItemId);
  const [isLoading, setIsLoading] = useState(isSupabaseSettingsEnabled);
  const [hasSettingsLoadError, setHasSettingsLoadError] = useState(false);
  const [isSubmittingItemId, setIsSubmittingItemId] = useState<string | null>(null);
  const [bidRecovery, setBidRecovery] = useState<{ itemId: string; requestId: string; amount: number } | null>(null);
  const [isConfirmingBid, setIsConfirmingBid] = useState(false);
  const confirmingBidRef = useRef(false);
  const [pendingBid, setPendingBid] = useState<{ itemId: string; amount: number } | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [studentToast, setStudentToast] = useState<StudentToastValue | null>(null);
  const studentToastIdRef = useRef(0);
  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [donationAmountDraft, setDonationAmountDraft] = useState('1');
  const [isDonating, setIsDonating] = useState(false);
  const [donationError, setDonationError] = useState('');
  const [activeModal, setActiveModal] = useState<'bid' | 'status' | null>(null);
  const [renderedPendingBid, setRenderedPendingBid] = useState<{ itemId: string; amount: number } | null>(null);
  const [renderedStatusMessage, setRenderedStatusMessage] = useState('');
  const bidMaterialProgress = useMotionValue(0);
  const bidMaterialScale = useTransform(bidMaterialProgress, [0, 1], [0.965, 1]);
  const bidMaterialFilter = useTransform(bidMaterialProgress, (progress) => `blur(${(1 - progress) * 10}px) saturate(${0.92 + progress * 0.08})`);
  const statusMaterialProgress = useMotionValue(0);
  const statusMaterialScale = useTransform(statusMaterialProgress, [0, 1], [0.965, 1]);
  const statusMaterialFilter = useTransform(statusMaterialProgress, (progress) => `blur(${(1 - progress) * 10}px) saturate(${0.92 + progress * 0.08})`);
  const pendingBidStateRef = useRef(pendingBid);
  const statusMessageStateRef = useRef(statusMessage);
  pendingBidStateRef.current = pendingBid;
  statusMessageStateRef.current = statusMessage;
  const bidDialogRef = useRef<HTMLDivElement>(null);
  const [bidDialogElement, setBidDialogElement] = useState<HTMLDivElement | null>(null);
  const setBidDialogNode = useCallback((node: HTMLDivElement | null) => {
    bidDialogRef.current = node;
    setBidDialogElement(node);
  }, []);
  const bidTriggerRef = useRef<HTMLButtonElement>(null);
  const statusDialogRef = useRef<HTMLDivElement>(null);
  const [statusDialogElement, setStatusDialogElement] = useState<HTMLDivElement | null>(null);
  const setStatusDialogNode = useCallback((node: HTMLDivElement | null) => {
    statusDialogRef.current = node;
    setStatusDialogElement(node);
  }, []);
  const statusReturnFocusRef = useRef<HTMLElement>(null);
  const donationDialogRef = useRef<HTMLDivElement>(null);
  const donationTriggerRef = useRef<HTMLButtonElement>(null);
  const pendingDonationRef = useRef<{ requestId: string; amount: number } | null>(null);
  const donatingRef = useRef(false);
  const shouldReturnStatusFocusRef = useRef(false);
  const pageScrollRef = useRef<HTMLDivElement>(null);
  const unavailableFeatureTriggerRef = useRef<HTMLElement>(null);
  const sharedSettingsUpdatedAtRef = useRef<string | null>(null);
  const hasLoadedSharedSettingsRef = useRef(!isSupabaseSettingsEnabled);
  const hasLoadedOverviewRef = useRef(false);
  const minimumSettingsUpdatedAtRef = useRef<string | null>(null);
  const isSharedSettingsRefreshInFlightRef = useRef(false);
  const pendingFullSettingsRefreshRef = useRef(false);
  const nextSettingsPollAtRef = useRef(0);
  const settingsReadFailuresRef = useRef(0);
  const nextSettingsReadAtRef = useRef(0);

  const openUnavailableStudentFeature = useCallback((feature: StudentUnavailableNoticeFeature) => {
    unavailableFeatureTriggerRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    setUnavailableStudentFeature(feature);
  }, []);

  useLayoutEffect(() => {
    const syncViewFromHistory = () => {
      const requestedView = getStudentViewFromHash();
      const unavailableFeature = getUnavailableStudentFeature(requestedView);
      if (unavailableFeature === 'failureExhibition') {
        setUnavailableStudentFeature(null);
        setActiveStudentView(requestedView);
      } else if (unavailableFeature && unavailableFeature !== 'petEgg') {
        const fallbackView = getStudentFeatureFallbackView(unavailableFeature);
        openUnavailableStudentFeature(unavailableFeature);
        setActiveStudentView(fallbackView);
        window.history.replaceState(null, '', STUDENT_VIEW_HASHES[fallbackView]);
      } else {
        setActiveStudentView(requestedView);
      }
      pageScrollRef.current?.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', syncViewFromHistory);
    window.addEventListener('popstate', syncViewFromHistory);
    syncViewFromHistory();
    return () => {
      window.removeEventListener('hashchange', syncViewFromHistory);
      window.removeEventListener('popstate', syncViewFromHistory);
    };
  }, [openUnavailableStudentFeature]);

  const navigateStudentView = useCallback((view: StudentView) => {
    const unavailableFeature = getUnavailableStudentFeature(view);
    if (unavailableFeature === 'failureExhibition') {
      setUnavailableStudentFeature(null);
      setActiveStudentView(view);
      pageScrollRef.current?.scrollTo({ top: 0 });
      if (window.location.hash !== STUDENT_VIEW_HASHES[view]) window.location.hash = STUDENT_VIEW_HASHES[view];
      return;
    }
    if (unavailableFeature && unavailableFeature !== 'petEgg') {
      openUnavailableStudentFeature(unavailableFeature);
      return;
    }
    const targetHash = STUDENT_VIEW_HASHES[view];
    setActiveStudentView(view);
    pageScrollRef.current?.scrollTo({ top: 0 });
    if (window.location.hash !== targetHash) window.location.hash = targetHash;
  }, [openUnavailableStudentFeature]);

  useEffect(() => {
    pageScrollRef.current?.scrollTo({ top: 0, left: 0 });
  }, [activeStudentView]);

  // Student screen changes are real navigation: the new view (or its skeleton) settles in without remounting anything.
  const studentViewMainRef = useRef<HTMLElement>(null);
  const previousStudentViewRef = useRef(activeStudentView);
  useLayoutEffect(() => {
    if (previousStudentViewRef.current === activeStudentView) return undefined;
    previousStudentViewRef.current = activeStudentView;
    const view = studentViewMainRef.current?.lastElementChild;
    if (!(view instanceof HTMLElement) || shouldReduceMotion || typeof view.animate !== 'function') return undefined;
    const animation = view.animate(STUDENT_VIEW_ENTER_KEYFRAMES, STUDENT_VIEW_ENTER_TIMING);
    // A paused animation clock (background tab, throttled frame) must never leave the screen half-transparent.
    const settle = window.setTimeout(() => animation.finish(), STUDENT_VIEW_ENTER_TIMING.duration + 200);
    return () => {
      window.clearTimeout(settle);
      animation.cancel();
    };
  }, [activeStudentView, shouldReduceMotion]);

  const focusAuctionReturnTarget = useCallback(() => {
    const storedTarget = statusReturnFocusRef.current;
    const bidTarget = document.getElementById('auction-bid-trigger');
    const bidTargetCanFocus = bidTarget?.isConnected
      && !bidTarget.matches(':disabled, [aria-disabled="true"]');
    const amountTarget = document.getElementById('auction-bid-amount-input');
    const returnTarget = bidTargetCanFocus
      ? bidTarget
      : amountTarget?.isConnected
        ? amountTarget
        : storedTarget;
    if (returnTarget?.isConnected && !returnTarget.matches(':disabled, [aria-disabled="true"]')) {
      returnTarget.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    if (pendingBid) {
      setRenderedPendingBid(pendingBid);
      if (activeModal === null || activeModal === 'bid') setActiveModal('bid');
      return;
    }
    if (activeModal === null && statusMessage) {
      setRenderedStatusMessage(statusMessage);
      setActiveModal('status');
    }
  }, [activeModal, pendingBid, statusMessage]);

  useEffect(() => {
    if (activeModal !== 'bid' || !renderedPendingBid) return;
    const target = pendingBid ? 1 : 0;
    const controls = animateMotion(bidMaterialProgress, target, {
      duration: shouldReduceMotion ? 0.16 : 0.34,
      ease: shouldReduceMotion ? 'easeOut' : [0.2, 0.8, 0.2, 1],
      onComplete: () => {
        if (target !== 0 || pendingBidStateRef.current) return;
        setRenderedPendingBid(null);
        if (statusMessageStateRef.current) {
          setRenderedStatusMessage(statusMessageStateRef.current);
          setActiveModal('status');
        } else {
          setActiveModal(null);
          window.requestAnimationFrame(focusAuctionReturnTarget);
        }
      },
    });
    return () => controls.stop();
  }, [activeModal, bidMaterialProgress, focusAuctionReturnTarget, pendingBid, renderedPendingBid, shouldReduceMotion]);

  useEffect(() => {
    if (activeModal !== 'status' || !renderedStatusMessage) return;
    const target = statusMessage ? 1 : 0;
    const controls = animateMotion(statusMaterialProgress, target, {
      duration: shouldReduceMotion ? 0.16 : 0.34,
      ease: shouldReduceMotion ? 'easeOut' : [0.2, 0.8, 0.2, 1],
      onComplete: () => {
        if (target !== 0 || statusMessageStateRef.current) return;
        setRenderedStatusMessage('');
        setActiveModal(null);
        shouldReturnStatusFocusRef.current = false;
        window.requestAnimationFrame(focusAuctionReturnTarget);
      },
    });
    return () => controls.stop();
  }, [activeModal, focusAuctionReturnTarget, renderedStatusMessage, shouldReduceMotion, statusMaterialProgress, statusMessage]);

  const showStatusMessage = (message: string) => {
    setBidRecovery(null);
    const activeElement = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    statusReturnFocusRef.current = activeElement && !bidDialogRef.current?.contains(activeElement)
      ? activeElement
      : bidTriggerRef.current;
    if (bidDialogRef.current) {
      setPendingBid(null);
      window.requestAnimationFrame(() => setStatusMessage(message));
      return;
    }
    setRenderedStatusMessage(message);
    setActiveModal('status');
    setStatusMessage(message);
  };

  const showStudentToast = (message: string, tone: StudentToastTone) => {
    studentToastIdRef.current += 1;
    setStudentToast({ id: studentToastIdRef.current, message, tone });
  };
  const showSuccessToast = (message: string) => showStudentToast(message, 'success');
  const showWarningToast = (message: string) => showStudentToast(message, 'warning');

  const dismissStudentToast = useCallback((id: number) => {
    setStudentToast((current) => (current?.id === id ? null : current));
  }, []);

  const dismissStatusMessage = () => {
    if (confirmingBidRef.current) return;
    setBidRecovery(null);
    shouldReturnStatusFocusRef.current = true;
    setStatusMessage('');
  };

  useModalFocus({
    dialogRef: bidDialogRef,
    isOpen: activeModal === 'bid' && bidDialogElement !== null,
    onDismiss: () => {
      if (!isSubmittingItemId) setPendingBid(null);
    },
    isDismissible: isSubmittingItemId === null,
    returnFocusRef: bidTriggerRef,
  });

  useModalFocus({
    dialogRef: donationDialogRef,
    isOpen: isDonationOpen,
    onDismiss: () => {
      if (!isDonating) setIsDonationOpen(false);
    },
    isDismissible: !isDonating,
    returnFocusRef: donationTriggerRef,
  });

  useModalFocus({
    dialogRef: statusDialogRef,
    isOpen: activeModal === 'status' && statusDialogElement !== null,
    onDismiss: dismissStatusMessage,
    isDismissible: !isConfirmingBid,
    returnFocusRef: statusReturnFocusRef,
  });

  const studentKey = String(studentNumber);
  const currentDateKey = getKoreanLocalDateKey();
  const [todayFriendMailboxRecipient, setTodayFriendMailboxRecipient] = useState<number | null>(null);
  useEffect(() => {
    if (activeStudentView !== 'mailbox') return;
    let isCancelled = false;
    setTodayFriendMailboxRecipient(null);
    void import('../lib/todayFriendClient').then(({ loadStudentTodayFriendMission }) => (
      loadStudentTodayFriendMission(studentNumber, currentDateKey)
    )).then((mission) => {
      if (!isCancelled) setTodayFriendMailboxRecipient(mission?.partnerNumber ?? null);
    }).catch((error: unknown) => {
      if (!(error instanceof Error)) throw error;
      if (!isCancelled) setTodayFriendMailboxRecipient(null);
    });
    return () => { isCancelled = true; };
  }, [activeStudentView, currentDateKey, studentNumber]);
  const studentLetters = getStudentLetters(studentLife, studentNumber, currentDateKey);
  const studentPet = getStudentPetState(studentPetStates, studentNumber);
  const todayEmotionEntry = getTodayStudentEmotionEntry(studentEmotionHistory, studentNumber);
  const studentEmotionEntries = getStudentEmotionEntries(studentEmotionHistory, studentNumber);
  const todayEmotion = getStudentEmotion(todayEmotionEntry?.emotionId);
  const hasCompletedDailyEmotionMission = todayEmotionEntry !== null
    && hasDailyEmotionReward(currencyHistory, studentNumber, todayEmotionEntry.dateKey);
  const hasCurrentDailyWritingMission = dailyWriting.assignment?.dateKey === currentDateKey
    || hasDailyWritingLetterForDate(studentLetters, currentDateKey);
  const hasCompletedDailyWritingMission = hasCurrentDailyWritingMission
    && hasDailyWritingReward(currencyHistory, studentNumber, currentDateKey);
  const balance = currencyBalances[studentKey] ?? getDefaultCurrencyBalance(studentNumber);
  const missionBalanceRef = useRef(balance);
  useEffect(() => { missionBalanceRef.current = balance; }, [balance]);
  const studentVisibleAuctionItems = useMemo(() => getStudentVisibleAuctionItems(
    auctionItems,
    auctionBids,
    auctionBidHistory,
    auctionAwards,
  ), [auctionAwards, auctionBidHistory, auctionBids, auctionItems]);
  const activeAuctionItemIds = studentVisibleAuctionItems.map((item) => item.id);
  const auctionSealedWindowValue = getAuctionSealedWindow(
    auctionBidClock,
    classPrepSource?.weeklySchedule,
    classPrepSource?.clockOffsetSeconds,
  );
  // Keep the same object while the window is unchanged, so memoized views do not recompute.
  const auctionSealedWindow = useMemo(() => auctionSealedWindowValue,
    [auctionSealedWindowValue?.startMs, auctionSealedWindowValue?.endMs]);
  // During lunch the screen shows each lead as it stood before lunch, worked out from the history,
  // so neither a stale copy nor the student's own lunch bid is shown as the lead.
  const displayedAuctionBids = useMemo<AuctionBids>(() => (auctionSealedWindow
    ? Object.fromEntries(AUCTION_ITEM_IDS.map((itemId) => [itemId,
      getAuctionLeadBeforeWindow(auctionBidHistory, itemId, auctionSealedWindow) ?? { amount: 0, bidder: null }]))
    : auctionBids), [auctionBidHistory, auctionBids, auctionSealedWindow]);
  const reservedAmount = getStudentReservedAuctionAmount({
    bids: auctionBids,
    history: auctionBidHistory,
    awards: auctionAwards,
    activeItemIds: activeAuctionItemIds,
    studentNumber,
    window: auctionSealedWindow,
  });
  useEffect(() => {
    // Lunch seals the bids, so the screen re-reads the clock to switch modes on time.
    const timer = window.setInterval(() => setAuctionBidClock(getServerSyncedNow()), AUCTION_LUNCH_CLOCK_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);
  const ownAuctionBidAmounts = useMemo(() => (auctionSealedWindow
    ? Object.fromEntries(studentVisibleAuctionItems.flatMap(({ id }) => {
      const amount = getOwnWindowBidAmount(auctionBidHistory, id, studentNumber, auctionSealedWindow);
      return amount === null ? [] : [[id, amount]];
    }))
    : {}), [auctionBidHistory, auctionSealedWindow, studentNumber, studentVisibleAuctionItems]);
  const getAuctionBidRejection = (
    item: AuctionItem,
    amount: number,
    state: { bids: AuctionBids; history: AuctionBidHistory; awards: AuctionAwards; balance: number } = {
      bids: auctionBids, history: auctionBidHistory, awards: auctionAwards,
      balance: balance - getPendingTeacherDeductionAmount(studentEconomy.pendingDeductions),
    },
  ) => checkAuctionBid({
    item,
    amount,
    studentNumber,
    activeItemIds: activeAuctionItemIds,
    window: auctionSealedWindow,
    ...state,
  });
  const getAuctionBidRejectionMessage = (item: AuctionItem, rejection: string) => (
    rejection === 'BID_TOO_LOW'
      ? `${formatCurrency(getAuctionBidMinimum({ item, bids: auctionBids, history: auctionBidHistory, studentNumber, window: auctionSealedWindow }))}부터 입찰할 수 있습니다.`
      : getAuctionBidErrorMessage(new Error(rejection))
  );
  const availableBalance = Math.max(0, balance - reservedAmount);
  const activeStoreSection = getStoreSection(activeStudentView);
  const studentEconomy = getStudentEconomyState(studentEconomyStates, studentNumber);
  const maximumDonation = getClassDonationMaximum(classDonation, availableBalance);
  const hasCompletedClassDonation = isClassDonationCompleted(classDonation);
  const shouldShowClassDonation = classDonation.enabled || hasCompletedClassDonation;
  const donationAmount = Math.floor(Number(donationAmountDraft));
  const isDonationAmountValid = Number.isInteger(donationAmount)
    && donationAmount >= 1
    && donationAmount <= maximumDonation;
  const visibleDayCount = getAuctionVisibleDayCount();
  // Students see only today's items; earlier days are still reserved but not on the stage.
  const todayAuctionItems = useMemo(() => studentVisibleAuctionItems.filter((item) => (
    visibleDayCount > 0 && item.dayIndex === visibleDayCount - 1
  )), [studentVisibleAuctionItems, visibleDayCount]);
  // Open on an item still taking bids; fall back to the first one once all are awarded.
  const firstVisibleItem = todayAuctionItems.find((item) => !auctionAwards[item.id]) ?? todayAuctionItems[0] ?? null;
  const studentSentLetters = getStudentSentLetters(studentLife, studentNumber);
  const failureStories = getFailureStoriesNewestFirst(studentLife.failureStories);
  const profileAssignments = studentLife.failureProfileAssignments;
  const unreadLetterCount = getUnreadStudentLetterCount(studentLife, studentNumber, currentDateKey);
  const mailDraftValue = loadStudentStorageFormDraft(studentNumber, 'student.letter.send');
  const mailDraft = typeof mailDraftValue.title === 'string' && typeof mailDraftValue.content === 'string'
    ? { recipient: typeof mailDraftValue.recipient === 'number' ? mailDraftValue.recipient : TEACHER_LETTER_RECIPIENT, title: mailDraftValue.title, content: mailDraftValue.content, ...(typeof mailDraftValue.replyToId === 'string' ? { replyToId: mailDraftValue.replyToId } : {}) } : undefined;
  const failureDraftValue = loadStudentStorageFormDraft(studentNumber, 'student.failure.create');
  const failureDraft = typeof failureDraftValue.failure === 'string' && typeof failureDraftValue.lesson === 'string'
    ? { failure: failureDraftValue.failure, lesson: failureDraftValue.lesson } : undefined;
  const emotionDraftValue = loadStudentStorageFormDraft(studentNumber, 'student.emotion.save', currentDateKey);
  const draftEmotionDefinition = STUDENT_EMOTIONS.find(({ id }) => id === emotionDraftValue.emotionId);
  const emotionDraft = typeof emotionDraftValue.comment === 'string' && typeof emotionDraftValue.selfMessage === 'string'
    ? { emotionId: draftEmotionDefinition?.id ?? null, comment: emotionDraftValue.comment, selfMessage: emotionDraftValue.selfMessage } : undefined;
  useEffect(() => {
    emotionSaveConflictRef.current = null;
    emotionConflictDateRef.current = null;
    emotionSaveOperationRef.current = null;
    setEmotionSaveConflict(null);
    setIsEmotionSaving(false);
  }, [studentNumber, currentDateKey]);

  const saveStudentLifeChange = async (change: (current: StudentLifeState) => StudentLifeState, action: string, payload: unknown, entityId?: string) => {
    if (isStudentLifeSaving) return false;
    setStudentLifeSaveMessage(null);
    setIsStudentLifeSaving(true);
    try {
      let saved = studentLife;
      if (isSupabaseSettingsEnabled) {
        const response = await executeStudentStorageCommand(studentNumber, action, payload, entityId);
        applySharedSettingsValue(response.value, response.updatedAt);
        return true;
      } else {
        saved = await updateStoredStudentLifeState(change);
      }
      setStudentLifeSnapshot(saved);
      clearStudentStorageFormDraft(studentNumber, action, entityId);
      return true;
    } catch (error) {
      setStudentLifeSaveMessage(storageAvailabilityMessage(error));
      if (error instanceof Error) return false;
      throw error;
    } finally {
      setIsStudentLifeSaving(false);
    }
  };

  const sendStudentLetter = (recipient: number, title: string, content: string, replyToId?: string) => saveStudentLifeChange((current) => createStudentLetter(current, {
    id: createBrowserRequestId(), recipient, senderLabel: formatStudentNumberLabel(studentNumber), senderStudentNumber: studentNumber, replyToId, title, content, createdAt: new Date().toISOString(),
  }), 'student.letter.send', { recipient, title, content, ...(replyToId ? { replyToId } : {}) });

  const sendTodayFriendLetter = (letter: {
    readonly id: string;
    readonly recipient: number;
    readonly title: string;
    readonly content: string;
  }) => saveStudentLifeChange((current) => createStudentLetter(current, {
    ...letter,
    senderLabel: formatStudentNumberLabel(studentNumber),
    senderStudentNumber: studentNumber,
    createdAt: new Date().toISOString(),
  }), 'student.letter.send', { letterId: letter.id, recipient: letter.recipient, title: letter.title, content: letter.content }, letter.id);

  const readStudentLetter = async (letterId: string) => {
    if (studentLetterReadOverlayRef.current.has(letterId)) return;
    const readAt = new Date().toISOString();
    studentLetterReadOverlayRef.current.set(letterId, readAt);
    setStudentLife((current) => markStudentLetterRead(current, studentNumber, letterId, readAt));
    try {
      let saved = studentLife;
      if (isSupabaseSettingsEnabled) {
        const response = await executeStudentStorageCommand(studentNumber, 'student.letter.read', { letterId }, letterId);
        applySharedSettingsValue(response.value, response.updatedAt);
        return;
      } else {
        saved = await updateStoredStudentLifeState((current) => (
          markStudentLetterRead(current, studentNumber, letterId, readAt)
        ));
      }
      setStudentLifeSnapshot(saved);
    } catch (error) {
      studentLetterReadOverlayRef.current.delete(letterId);
      setStudentLife((current) => ({
        ...current,
        letters: current.letters.map((letter) => (
          letter.id === letterId && letter.recipient === studentNumber && letter.readAt === readAt
            ? { ...letter, readAt: null }
            : letter
        )),
      }));
      console.error('Failed to mark student letter as read.', error);
    }
  };

  const createStudentFailureStory = async (failure: string, lesson: string) => {
    if (isStudentLifeSaving) return false;
    setIsStudentLifeSaving(true);
    try {
      const input = {
        id: createBrowserRequestId(),
        studentNumber,
        failure,
        lesson,
        createdAt: new Date().toISOString(),
      };
      let result = createFailureExhibitionMissionEntry({
        currencyBalances,
        currencyHistory,
        studentLife,
      }, input);

      if (isSupabaseSettingsEnabled) {
        const response = await executeStudentStorageCommand(studentNumber, 'student.failure.create', { failure, lesson });
        applySharedSettingsValue(response.value, response.updatedAt);
        return true;
      } else {
        const snapshot = loadStoredStudentPetSnapshot();
        result = createFailureExhibitionMissionEntry({
          ...snapshot,
          studentLife: loadStoredStudentLifeState(),
        }, input);
        if (!result.applied) return false;
        storeStudentLifeState(result.studentLife);
        if (!storeStudentPetSnapshot({
          ...snapshot,
          studentLife: result.studentLife,
          currencyBalances: result.balances,
          currencyHistory: result.history,
        })) return false;
      }

      if (!result.applied) return false;
      setStudentLifeSnapshot(result.studentLife);
      setCurrencyBalances(result.balances);
      setCurrencyHistory(result.history);
      clearStudentStorageFormDraft(studentNumber, 'student.failure.create');
      return true;
    } catch (error) {
      if (error instanceof Error) return false;
      throw error;
    } finally {
      setIsStudentLifeSaving(false);
    }
  };

  const confirmPendingStudentFailureStory = async () => {
    if (isStudentLifeSaving || !isSupabaseSettingsEnabled) return false;
    setIsStudentLifeSaving(true);
    try {
      const response = await confirmStudentStorageDraft(studentNumber, 'student.failure.create');
      if (!response) return false;
      applySharedSettingsValue(response.value, response.updatedAt);
      return true;
    } catch (error) {
      if (error instanceof Error) return false;
      throw error;
    } finally {
      setIsStudentLifeSaving(false);
    }
  };

  const stampStudentFailureStory = (storyId: string, stampId: FailureStampId) => saveStudentLifeChange((current) => ({
    ...current,
    failureStories: toggleFailureStamp(current.failureStories, storyId, studentNumber, stampId),
  }), 'student.failure.stamp', { storyId, stampId }, storyId);

  const selectStudentFailureProfile = async (purchase: StudentProfilePurchase): Promise<StudentProfilePurchaseOutcome> => {
    if (isStudentLifeSaving) return { ok: false, message: '프로필 변경을 처리하고 있어요.' };
    if (isClassPrepBlocking) return { ok: false, message: CLASS_PREP_BLOCKED_MESSAGE };
    setProfilePurchaseType(purchase.type);
    setIsStudentLifeSaving(true);
    const createdAt = new Date().toISOString();

    try {
      if (isSupabaseSettingsEnabled) {
        const action = purchase.type === 'random'
          ? { type: 'draw_profile' as const }
          : { type: 'select_profile' as const, profileImage: purchase.profileImage };
        const result = await executeStudentEconomyWithDraft(studentNumber, action);
        if (result.refreshPending) {
          applySharedSettingsValue(null, result.updatedAt);
          void refreshAuctionState({ forceFull: true });
          return result.applied && result.profileImage
            ? { ok: true, profileImage: result.profileImage, price: result.profilePrice ?? 0 }
            : { ok: false, message: '저장됨 · 화면 갱신 중' };
        }
        if (!isStudentSettingsSnapshotFresh(result.updatedAt, minimumSettingsUpdatedAtRef.current)) {
          void refreshAuctionState({ forceFull: true });
          return result.applied && result.profileImage ? { ok: true, profileImage: result.profileImage, price: result.profilePrice ?? 0 } : { ok: false, message: result.message };
        }
        minimumSettingsUpdatedAtRef.current = result.updatedAt;
        const savedLife = mergeStudentEconomyLife(studentLife, result.studentLife);
        setStudentLifeSnapshot(savedLife);
        storeStudentProfileSnapshot(studentNumber, savedLife);
        setCurrencyBalances((current) => ({ ...current, ...result.currencyBalanceEntries }));
        setCurrencyHistory((current) => ({ ...current, ...result.currencyHistoryEntries }));
        setStudentEconomyStates((current) => ({ ...current, [studentKey]: result.studentEconomy }));
        sharedSettingsUpdatedAtRef.current = null;
        invalidateSharedSettingsCache();
        void refreshAuctionState({ forceFull: true });
        if (!result.applied || !result.profileImage) {
          if (purchase.type === 'selected') {
            if (!result.applied && result.message && isStudentProfileRejection(result.profileReason)) showWarningToast(result.message);
            else showStatusMessage(result.message);
          }
          return { ok: false, message: result.message };
        }
        if (purchase.type === 'selected') showSuccessToast(result.message);
        return { ok: true, profileImage: result.profileImage, price: result.profilePrice ?? 0 };
      }

      const snapshot = loadStoredStudentPetSnapshot();
      const currentWallet = snapshot.currencyBalances[studentKey] ?? getDefaultCurrencyBalance(studentNumber);
      const result = purchaseStudentProfile(
        snapshot,
        studentNumber,
        purchase,
        Math.max(0, currentWallet - reservedAmount),
        Math.random,
        createdAt,
      );
      if (result.applied && !storeStudentPetSnapshot({
        ...snapshot,
        currencyBalances: result.balances,
        currencyHistory: result.history,
        studentLife: result.studentLife,
      })) return { ok: false, message: '프로필을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' };

      if (!result.applied) {
        const reason = result.reason;
        const message = reason === 'profile_in_use'
          ? '다른 학생이 사용 중인 프로필입니다.'
          : reason === 'insufficient_currency'
            ? '사용 가능한 고마가 부족합니다.'
            : reason === 'first_profile_must_be_random'
              ? '첫 프로필은 랜덤으로만 받을 수 있습니다.'
              : reason === 'no_profile_available'
                ? '지금은 받을 수 있는 프로필이 없습니다.'
                : reason === 'already_selected'
                  ? '이미 사용 중인 프로필입니다.'
                  : '프로필을 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.';
        if (purchase.type === 'selected') {
          if (isStudentProfileRejection(reason)) showWarningToast(message);
          else showStatusMessage(message);
        }
        return { ok: false, message };
      }

      setStudentLifeSnapshot(result.studentLife);
      setCurrencyBalances(result.balances);
      setCurrencyHistory(result.history);
      if (purchase.type === 'selected') showSuccessToast(`${formatCurrency(result.price)}로 프로필을 바꿨어요.`);
      if (result.profileImage === null) {
        return { ok: false, message: '프로필 결과를 확인하지 못했습니다. 새로고침해 주세요.' };
      }
      return { ok: true, profileImage: result.profileImage, price: result.price };
    } catch (error) {
      if (error instanceof Error) {
        const message = '프로필을 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.';
        if (purchase.type === 'selected') showStatusMessage(message);
        return { ok: false, message };
      }
      throw error;
    } finally {
      setProfilePurchaseType(null);
      setIsStudentLifeSaving(false);
    }
  };

  const feedStudentPet = async () => {
    if (isPetSaving || isClassPrepBlocking) return false;
    setIsPetSaving(true);
    try {
      let savedPet = studentPet;
      let savedBalances = currencyBalances;

      if (isSupabaseSettingsEnabled) {
        const response = await executeStudentStorageCommand(studentNumber, 'student.pet.feed', {});
        applySharedSettingsValue(response.value, response.updatedAt);
        return true;
      } else {
        const snapshot = loadStoredStudentPetSnapshot();
        const currentPet = getStudentPetState(snapshot.studentPets, studentNumber);
        if (hasHatchedEveryStudentPet(currentPet)) return false;
        const latestBalance = snapshot.currencyBalances[studentKey] ?? getDefaultCurrencyBalance(studentNumber);
        if (latestBalance - reservedAmount < STUDENT_PET_FEED_AMOUNT) return false;
        const nextBalance = latestBalance - STUDENT_PET_FEED_AMOUNT;
        savedPet = feedStudentPetEgg(currentPet, studentNumber);
        savedBalances = { ...snapshot.currencyBalances, [studentKey]: nextBalance };
        const stored = storeStudentPetSnapshot({
          ...snapshot,
          studentPets: { ...snapshot.studentPets, [studentKey]: savedPet },
          currencyBalances: savedBalances,
          currencyHistory: appendCurrencyHistoryEntry(snapshot.currencyHistory, {
            studentNumber,
            before: latestBalance,
            after: nextBalance,
            reason: 'pet_feed',
          }),
        });
        if (!stored) return false;
      }

      setCurrencyBalances(savedBalances);
      setStudentPetStates((previous) => ({ ...previous, [studentKey]: savedPet }));
      return true;
    } catch (error) {
      console.error('Failed to feed student pet.', error);
      void refreshAuctionState();
      return false;
    } finally {
      setIsPetSaving(false);
    }
  };

  const saveStudentPet = async (updatePet: (currentPet: StudentPetState) => StudentPetState | null, action: string, payload: unknown) => {
    if (isPetSaving) return false;
    setIsPetSaving(true);
    try {
      let savedPets = studentPetStates;
      if (isSupabaseSettingsEnabled) {
        const response = await executeStudentStorageCommand(studentNumber, action, payload);
        applySharedSettingsValue(response.value, response.updatedAt);
        return true;
      } else {
        const snapshot = loadStoredStudentPetSnapshot();
        const currentPet = getStudentPetState(snapshot.studentPets, studentNumber);
        const nextPet = updatePet(currentPet);
        if (!nextPet) return false;
        savedPets = normalizeStudentPetStates({
          ...snapshot.studentPets,
          [studentKey]: nextPet,
        });
        if (!storeStudentPetSnapshot({ ...snapshot, studentPets: savedPets })) return false;
      }
      setStudentPetStates(savedPets);
      return true;
    } catch (error) {
      console.error('Failed to save student pet.', error);
      return false;
    } finally {
      setIsPetSaving(false);
    }
  };

  const nameCurrentStudentPet = (name: string) => saveStudentPet((currentPet) => nameStudentPet(currentPet, name), 'student.pet.name', { name });

  const changeStudentPet = (petId: string) => saveStudentPet((currentPet) => selectStudentPet(currentPet, petId), 'student.pet.select', { petId });

  const saveStudentPetPosition = (
    target: 'pet' | 'goma',
    position: StudentPetState['position'],
  ) => {
    const currentPet = getStudentPetState(studentPetStatesRef.current, studentNumber);
    const nextPet = target === 'pet'
      ? moveStudentPet(currentPet, position)
      : moveGomaCharacter(currentPet, position);
    if (!nextPet) return Promise.resolve(false);

    const nextPets = normalizeStudentPetStates({
      ...studentPetStatesRef.current,
      [studentKey]: nextPet,
    });
    studentPetStatesRef.current = nextPets;
    setStudentPetStates(nextPets);

    if (!isSupabaseSettingsEnabled) {
      const snapshot = loadStoredStudentPetSnapshot();
      return Promise.resolve(storeStudentPetSnapshot({ ...snapshot, studentPets: nextPets }));
    }

    storeStudentPetPositionOverride(studentNumber, nextPet);
    const scheduledSave = petPositionSaveQueueRef.current
      .catch(() => undefined)
      .then(async () => {
        await executeStudentStorageCommand(studentNumber, 'student.pet.move', { target, position }, target);
      });
    petPositionSaveQueueRef.current = scheduledSave;
    return scheduledSave.then(() => true).catch((error) => {
      console.error('Failed to save student pet position.', error);
      return false;
    });
  };

  const moveCurrentStudentPet = (position: StudentPetState['position']) => (
    saveStudentPetPosition('pet', position)
  );

  const moveCurrentGomaCharacter = (position: StudentPetState['gomaPosition']) => (
    saveStudentPetPosition('goma', position)
  );

  const selectedItem = useMemo(
    () => {
      return todayAuctionItems.find((item) => item.id === selectedItemId) ?? firstVisibleItem;
    },
    [firstVisibleItem, selectedItemId, todayAuctionItems],
  );

  const applySharedSettingsValue = useCallback((value: SharedSettingsValue | null, updatedAt?: string) => {
    if (value === null) {
      markSaveRefreshPending(studentNumber);
      return false;
    }
    if (!isStudentSettingsSnapshotFresh(updatedAt, minimumSettingsUpdatedAtRef.current)) return false;
    if (updatedAt) minimumSettingsUpdatedAtRef.current = updatedAt;
    setCompetitionSeasonId(parseLibraryCompetitionState(value.libraryCompetition)?.seasonId ?? null);
    setCurrencyBalances(normalizeCurrencyBalances(value.currencyBalances));
    setCurrencyHistory(normalizeCurrencyHistory(value.currencyHistory));
    setAuctionItems(normalizeAuctionItems(value.auctionItems));
    setAuctionBids(normalizeAuctionBids(value.auctionBids, AUCTION_ITEM_IDS));
    // Some responses read only part of the auction; keep the last known mode when the flag is absent.
    setAuctionBidHistory(normalizeAuctionBidHistory(value.auctionBidHistory, AUCTION_ITEM_IDS));
    setAuctionAwards(normalizeAuctionAwards(value.auctionAwards, AUCTION_ITEM_IDS));
    setAuctionMissions(normalizeAuctionMissions(value.auctionMissions));
    setClassroomRoleMission(normalizeClassroomRoleMissionSettings(value.classroomRoleMission));
    setStudentMissionVisibility(normalizeStudentMissionVisibility(value.studentMissionVisibility));
    setClassDonation(getClassDonationPublicState(value.classDonation));
    setStudentEmotionHistory(normalizeStudentEmotionHistory(value.studentEmotionHistory));
    const normalizedPetStates = applyStudentPetPositionOverrides(value.studentPets);
    studentPetStatesRef.current = normalizedPetStates;
    setStudentPetStates(normalizedPetStates);
    setStudentEconomyStates(normalizeStudentEconomyStates(value.studentEconomy));
    setStudentShopCatalog(normalizeStudentShopCatalog(value.studentShopCatalog));
    setStudentStockMarket(normalizeStudentStockMarket(value.studentStockMarket));
    const normalizedStudentLife = normalizeCurrentStudentLifeState(value.studentLife);
    studentLetterReadOverlayRef.current.forEach((_readAt, letterId) => {
      if (normalizedStudentLife.letters.some((letter) => (
        letter.id === letterId && letter.recipient === studentNumber && letter.readAt !== null
      ))) studentLetterReadOverlayRef.current.delete(letterId);
    });
    setStudentLifeSnapshot(normalizedStudentLife);
    setDailyWriting(normalizeDailyWritingState(value.dailyWriting));
    if (value.weeklySchedule !== undefined) {
      setClassPrepSource({
        weeklySchedule: value.weeklySchedule,
        weeklySubjects: value.weeklySubjects ?? null,
        clockOffsetSeconds: value.scheduleClockOffsetSeconds ?? 0,
        release: value.classPrepRelease ?? null,
      });
    }
    applySharedStudentSudoku(value);
    applySharedNumberBaseball(value);
    applySharedCircleDrawing(value);
    const weekKey = getKoreanIsoWeekKey();
    setWeeklyMissionStatuses((previous) => WEEKLY_MISSION_TYPES.reduce<WeeklyMissionStatuses>(
      (statuses, missionType) => ({
        ...statuses,
        [missionType]: hasWeeklyMissionReward(value.currencyHistory, studentNumber, weekKey, missionType)
          ? 'completed'
          : previous[missionType],
      }),
      previous,
    ));
    return true;
  }, [applySharedCircleDrawing, applySharedNumberBaseball, applySharedStudentSudoku, setStudentLifeSnapshot, studentNumber]);

  const reloadStudentEmotionConflict = useCallback(async (conflictDate?: string) => {
    const context = captureStorageResponseContext();
    if (context.actor !== String(studentNumber)) return;
    const current = () => emotionMountedRef.current && emotionActorRef.current === studentNumber && isStorageResponseContextCurrent(context);
    const dateKey = conflictDate ?? emotionConflictDateRef.current ?? getKoreanLocalDateKey();
    emotionConflictDateRef.current = dateKey;
    const expireIfDateChanged = () => {
      if (dateKey === getKoreanLocalDateKey()) return false;
      const expired: StudentEmotionSaveConflict = { status: 'expired' };
      emotionSaveConflictRef.current = expired;
      setEmotionSaveConflict(expired);
      return true;
    };
    if (expireIfDateChanged()) return;
    const checking: StudentEmotionSaveConflict = { status: 'checking' };
    emotionSaveConflictRef.current = checking;
    setEmotionSaveConflict(checking);
    try {
      invalidateSharedSettingsCache();
      await loadSharedSettingsRow();
      if (!current() || emotionSaveConflictRef.current !== checking) return;
      if (expireIfDateChanged()) return;
      const projection = readLatestStorageProjection(context);
      const snapshot = projection ? createStudentEmotionConflictSnapshot(studentNumber, dateKey,
        projection.value.studentEmotionHistory, readStorageRevisions(context)) : null;
      if (!projection || !snapshot) throw new Error('STUDENT_EMOTION_REVISION_UNAVAILABLE');
      applySharedSettingsValue(projection.value, projection.updatedAt);
      const ready: StudentEmotionSaveConflict = { status: 'ready', snapshot };
      emotionSaveConflictRef.current = ready;
      setEmotionSaveConflict(ready);
    } catch {
      if (!current() || emotionSaveConflictRef.current !== checking) return;
      const unavailable: StudentEmotionSaveConflict = { status: 'unavailable' };
      emotionSaveConflictRef.current = unavailable;
      setEmotionSaveConflict(unavailable);
    }
  }, [applySharedSettingsValue, studentNumber]);

  const saveStudentEmotion = useCallback(async (emotionId: StudentEmotionId, comment: string, selfMessage: string, resolution?: StudentEmotionConflictSnapshot) => {
    if (emotionSaveOperationRef.current) return false;
    const dateKey = getKoreanLocalDateKey();
    const context = captureStorageResponseContext();
    const current = () => emotionMountedRef.current && emotionActorRef.current === studentNumber
      && (!isSupabaseSettingsEnabled || (context.actor === String(studentNumber) && isStorageResponseContextCurrent(context)));
    if (!current()) return false;
    if (resolution) {
      const conflict = emotionSaveConflictRef.current;
      if (conflict?.status !== 'ready' || conflict.snapshot !== resolution || resolution.studentNumber !== studentNumber) return false;
      if (resolution.dateKey !== dateKey) { await reloadStudentEmotionConflict(resolution.dateKey); return false; }
      rebaseStudentStorageFormDraft(studentNumber, 'student.emotion.save', { emotionId, comment, selfMessage, dateKey }, { ...resolution.expectedRevisions }, dateKey);
    } else if (emotionSaveConflictRef.current) return false;
    const operation = Symbol();
    emotionSaveOperationRef.current = operation;
    const currentResponse = () => current() && emotionSaveOperationRef.current === operation && dateKey === getKoreanLocalDateKey();
    setIsEmotionSaving(true);
    try {
      const entry = createStudentEmotionEntry(studentNumber, emotionId, comment, new Date(), todayEmotionEntry, selfMessage);
      let savedHistory: StudentEmotionHistory = {};
      let savedCurrencyHistory: CurrencyHistory = currencyHistory;
      let savedBalances = currencyBalances;
      if (isSupabaseSettingsEnabled) {
        const response = await executeStudentStorageCommand(studentNumber, 'student.emotion.save', { emotionId, comment, selfMessage }, entry.dateKey);
        if (!currentResponse()) return false;
        applySharedSettingsValue(response.value, response.updatedAt);
        emotionSaveConflictRef.current = null;
        emotionConflictDateRef.current = null;
        setEmotionSaveConflict(null);
        return true;
      } else {
        savedHistory = upsertStudentEmotionEntry(studentEmotionHistory, entry);
        if (!storeStudentEmotionHistory(savedHistory)) { reportSaveFailure('emotion', 'storage', studentNumber); return false; }
        const snapshot = loadStoredStudentPetSnapshot();
        const dailyReward = claimDailyEmotionRewardInSettings(
          { ...snapshot, studentEmotionHistory: savedHistory }, studentNumber, entry.dateKey, entry.updatedAt,
        );
        const weeklyReward = claimWeeklyEmotionRewardInSettings(
          dailyReward.value, studentNumber, getSchoolWeekDateKeys(), entry.updatedAt,
        );
        savedBalances = normalizeCurrencyBalances(weeklyReward.value.currencyBalances);
        savedCurrencyHistory = weeklyReward.history;
        if ((dailyReward.awarded || weeklyReward.awarded) && !storeStudentPetSnapshot({
          ...snapshot, currencyBalances: savedBalances, currencyHistory: savedCurrencyHistory,
        })) { reportSaveFailure('emotion', 'storage', studentNumber); return false; }
      }
      setStudentEmotionHistory(savedHistory);
      setCurrencyBalances(savedBalances);
      setCurrencyHistory(savedCurrencyHistory);
      clearStudentStorageFormDraft(studentNumber, 'student.emotion.save', entry.dateKey);
      return true;
    } catch (error) {
      if (currentResponse() && error instanceof StorageCommandError && error.serverCode === 'STUDENT_EDIT_CONFLICT') {
        await reloadStudentEmotionConflict(dateKey);
      }
      return false;
    } finally {
      if (emotionSaveOperationRef.current === operation) {
        emotionSaveOperationRef.current = null;
        if (current()) setIsEmotionSaving(false);
      }
    }
  }, [applySharedSettingsValue, currencyBalances, currencyHistory, reloadStudentEmotionConflict, studentEmotionHistory, studentNumber, todayEmotionEntry]);

  const refreshAuctionState = useCallback(async ({ forceFull = false, manualRetry = false }: { forceFull?: boolean; manualRetry?: boolean } = {}) => {
    if (!isSupabaseSettingsEnabled) {
      const localPetSnapshot = loadStoredStudentPetSnapshot();
      setCurrencyBalances(localPetSnapshot.currencyBalances);
      setCurrencyHistory(localPetSnapshot.currencyHistory);
      setAuctionItems(localPetSnapshot.auctionItems);
      setAuctionBids(localPetSnapshot.auctionBids);
      setAuctionBidHistory(localPetSnapshot.auctionBidHistory);
      setAuctionAwards(localPetSnapshot.auctionAwards);
      setAuctionMissions(getStoredAuctionMissions());
      setClassroomRoleMission(loadStoredClassroomRoleMissionSettings());
      setClassDonation(getClassDonationPublicState(loadStoredClassDonationSettings(window.localStorage)));
      setStudentEmotionHistory(loadStoredStudentEmotionHistory());
      setStudentPetStates(localPetSnapshot.studentPets);
      setStudentEconomyStates(localPetSnapshot.studentEconomy);
      setStudentShopCatalog(loadStoredStudentShopCatalog());
      setStudentLifeSnapshot(loadStoredStudentLifeState());
      setDailyWriting(loadStoredDailyWritingState());
      setClassPrepSource(loadStoredClassPrepSource(window.localStorage));
      refreshLocalStudentSudoku();
      refreshLocalNumberBaseball();
      refreshLocalCircleDrawing();
      setIsLoading(false);
      return;
    }

    if (!manualRetry && Date.now() < nextSettingsReadAtRef.current) {
      if (forceFull) pendingFullSettingsRefreshRef.current = true;
      return;
    }
    if (isSharedSettingsRefreshInFlightRef.current) {
      if (forceFull || (!hasLoadedSharedSettingsRef.current && activeStudentView !== 'overview')) pendingFullSettingsRefreshRef.current = true;
      return;
    }
    isSharedSettingsRefreshInFlightRef.current = true;
    if (!hasLoadedSharedSettingsRef.current && forceFull) setIsLoading(true);

    try {
      let shouldForceFull = forceFull || pendingFullSettingsRefreshRef.current;
      let passes = 0;
      do {
        passes += 1;
        pendingFullSettingsRefreshRef.current = false;
        let shouldLoadFull = shouldForceFull || !hasLoadedSharedSettingsRef.current || sharedSettingsUpdatedAtRef.current === null;
        try {
          if (!shouldLoadFull) {
            const updatedAt = await loadSharedSettingsUpdatedAt();
            shouldLoadFull = shouldLoadFullStudentSettings(sharedSettingsUpdatedAtRef.current, updatedAt);
            if (!shouldLoadFull) setHasSettingsLoadError(false);
          }

          if (shouldLoadFull) {
            const refreshVersion = getSaveRefreshVersion(studentNumber);
            const row = !hasLoadedSharedSettingsRef.current && !shouldForceFull && activeStudentView === 'overview'
              ? await loadStudentOverviewSettingsRow() : await loadSharedSettingsRow();
            if (!isSaveRefreshVersionCurrent(studentNumber, refreshVersion)) {
              pendingFullSettingsRefreshRef.current = true;
              shouldForceFull = true;
              continue;
            }
            if (!row || !row.value || typeof row.value !== 'object' || Array.isArray(row.value)) {
              throw new Error('SHARED_SETTINGS_INVALID_RESPONSE');
            }
            const value = row.value as SharedSettingsValue;
            if (row.readScope === 'overview') {
              if (applySharedSettingsValue(value, row.updated_at)) {
                hasLoadedOverviewRef.current = true;
                setIsLoading(false);
              } else if (!hasLoadedOverviewRef.current) {
                throw new Error('SHARED_SETTINGS_STALE_RESPONSE');
              }
              setHasSettingsLoadError(false);
              settingsReadFailuresRef.current = 0;
              nextSettingsReadAtRef.current = 0;
              if (pendingFullSettingsRefreshRef.current) {
                shouldForceFull = true;
                continue;
              }
              break;
            }
            if (applySharedSettingsValue(value, row?.updated_at)) {
              hasLoadedSharedSettingsRef.current = true;
              setHasSettingsLoadError(false);
              markSaveRefreshComplete(studentNumber, refreshVersion);
              sharedSettingsUpdatedAtRef.current = row?.updated_at ?? null;
              if (row?.updated_at && row.value && typeof row.value === 'object') {
                storeStudentSettingsSnapshot({ studentNumber, updatedAt: row.updated_at, value });
              }
            } else if (!hasLoadedSharedSettingsRef.current) {
              throw new Error('SHARED_SETTINGS_STALE_RESPONSE');
            }
          }
          settingsReadFailuresRef.current = 0;
          nextSettingsReadAtRef.current = 0;
        } catch (error) {
          settingsReadFailuresRef.current += 1;
          nextSettingsReadAtRef.current = Date.now() + studentSettingsRetryDelay(settingsReadFailuresRef.current, error);
          // A failed version check says nothing about whether the snapshot changed.
          // Keep a failed home read lightweight unless another feature requested full data.
          if (shouldLoadFull && (shouldForceFull || hasLoadedSharedSettingsRef.current || activeStudentView !== 'overview')) {
            pendingFullSettingsRefreshRef.current = true;
          }
          setHasSettingsLoadError(true);
          console.error('Failed to load auction state from Supabase.', error);
          break;
        }
        shouldForceFull = pendingFullSettingsRefreshRef.current;
      } while (shouldForceFull && passes < 2);
    } finally {
      isSharedSettingsRefreshInFlightRef.current = false;
      setIsLoading(false);
    }
  }, [activeStudentView, applySharedSettingsValue, refreshLocalCircleDrawing, refreshLocalNumberBaseball, refreshLocalStudentSudoku, setStudentLifeSnapshot, studentNumber]);

  const applyCompetitionSnapshot = useCallback((response: LibraryCompetitionResponse) => {
    setCompetitionSeasonId(response.competition.state?.seasonId ?? null);
    if (response.value.studentLife === undefined) return;
    if (isSupabaseSettingsEnabled) {
      if (!applySharedSettingsValue(response.value, response.updatedAt ?? undefined)) return;
      if (response.updatedAt) {
        sharedSettingsUpdatedAtRef.current = response.updatedAt;
        storeStudentSettingsSnapshot({ studentNumber, updatedAt: response.updatedAt, value: response.value });
      }
    } else {
      setStudentLifeSnapshot(normalizeCurrentStudentLifeState(response.value.studentLife));
      if (response.value.currencyBalances !== undefined) setCurrencyBalances(normalizeCurrencyBalances(response.value.currencyBalances));
      if (response.value.currencyHistory !== undefined) setCurrencyHistory(normalizeCurrencyHistory(response.value.currencyHistory));
    }
  }, [applySharedSettingsValue, setStudentLifeSnapshot, studentNumber]);

  useEffect(() => {
    if (!['library', 'library-bookstore', 'library-bookshelf', 'library-failure-board'].includes(activeStudentView)) return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await libraryCompetitionClient.read('enter');
        if (active) applyCompetitionSnapshot(response);
      } catch (error) {
        if (!(error instanceof LibraryCompetitionClientError)) throw error;
      }
    };
    const onVisible = () => { if (document.visibilityState === 'visible') void refresh(); };
    void refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => { active = false; document.removeEventListener('visibilitychange', onVisible); };
  }, [activeStudentView, applyCompetitionSnapshot]);

  const placeLibraryBook = async (
    draft: LibraryBookDraft,
    slotId: number,
  ): Promise<LibraryPlacedBook | null> => {
    const result = await placeCanvasLibraryBook(draft, slotId, competitionSeasonId ?? undefined);
    if (result.ok === false) {
      if (result.error.code === 'LIBRARY_SEASON_CHANGED') {
        try { applyCompetitionSnapshot(await libraryCompetitionClient.read('enter')); }
        catch (error) { if (!(error instanceof LibraryCompetitionClientError)) throw error; }
      }
      if (result.error.code === 'LIBRARY_SLOT_OCCUPIED' || result.error.code === 'SHARED_SETTINGS_CONFLICT') {
        await refreshAuctionState({ forceFull: true });
      }
      throw new CanvasLibraryPlacementExpectedError(result.error);
    }
    if (result.value === null) {
      applySharedSettingsValue(null, result.updatedAt);
      void refreshAuctionState({ forceFull: true });
      return result.placedBook;
    }
    setCompetitionSeasonId(parseLibraryCompetitionState(result.value.libraryCompetition)?.seasonId ?? null);
    if (isSupabaseSettingsEnabled) {
      if (applySharedSettingsValue(result.value, result.updatedAt)) {
        sharedSettingsUpdatedAtRef.current = result.updatedAt;
        storeStudentSettingsSnapshot({ studentNumber, updatedAt: result.updatedAt, value: result.value });
      }
    } else {
      setStudentLifeSnapshot(normalizeCurrentStudentLifeState(result.value.studentLife));
      setCurrencyBalances(normalizeCurrencyBalances(result.value.currencyBalances));
      setCurrencyHistory(normalizeCurrencyHistory(result.value.currencyHistory));
    }
    return result.placedBook;
  };

  useEffect(() => {
    if (!isSupabaseSettingsEnabled) return;
    const snapshot = loadStudentSettingsSnapshot(studentNumber);
    if (!snapshot) return;
    if (!applySharedSettingsValue(snapshot.value, snapshot.updatedAt)) return;
  }, [applySharedSettingsValue, studentNumber]);

  useEffect(() => {
    let lastForegroundRefreshAt = 0;
    let isActive = true;
    let isRefreshing = false;
    let scheduledRefresh: number | undefined;
    const syncView = activeStudentView === 'store-auction' ? 'store-auction'
      : isStudentStoreView(activeStudentView) ? 'store' : activeStudentView;
    const viewIntervalMs = STUDENT_SETTINGS_SYNC_INTERVAL_MS[syncView] ?? STUDENT_SETTINGS_DEFAULT_SYNC_INTERVAL_MS;
    // A teacher release should reach a locked screen quickly.
    const intervalMs = isClassPrepLocked ? Math.min(viewIntervalMs, CLASS_PREP_LOCKED_SYNC_INTERVAL_MS) : viewIntervalMs;
    const recovered = (event: Event) => {
      if (event instanceof CustomEvent && event.detail?.actor === studentNumber) void refreshAuctionState({ forceFull: true });
    };
    window.addEventListener(SAVE_RECOVERED_EVENT, recovered);
    const refreshWhenVisible = async () => {
      if (!isActive || isRefreshing) return;
      if (scheduledRefresh !== undefined) window.clearTimeout(scheduledRefresh);
      scheduledRefresh = undefined;
      isRefreshing = true;
      try {
        if (document.visibilityState !== 'visible') return;
        if (!navigator.onLine && isSupabaseSettingsEnabled) {
          if (!hasLoadedSharedSettingsRef.current && !(hasLoadedOverviewRef.current && activeStudentView === 'overview')) {
            setHasSettingsLoadError(true);
            setIsLoading(false);
          }
          return;
        }
        await refreshAuctionState();
        if (isActive && hasLoadedSharedSettingsRef.current) {
          nextSettingsPollAtRef.current = Date.now() + intervalMs;
        }
      } finally {
        isRefreshing = false;
        if (isActive) {
          const retryIn = nextSettingsReadAtRef.current - Date.now();
          const waitingForScreen = !hasLoadedSharedSettingsRef.current
            && !(hasLoadedOverviewRef.current && activeStudentView === 'overview');
          const delay = waitingForScreen && retryIn > 0 && navigator.onLine && document.visibilityState === 'visible'
            ? retryIn : studentSettingsPollInterval(intervalMs);
          scheduledRefresh = window.setTimeout(() => { void refreshWhenVisible(); }, delay);
        }
      }
    };
    if (isSupabaseSettingsEnabled) {
      const delay = hasLoadedSharedSettingsRef.current || hasLoadedOverviewRef.current
        ? studentSettingsBurstDelay(studentNumber) : studentSettingsInitialDelay(studentNumber, Math.random, Date.now() - entryStartedAt);
      const remaining = hasLoadedSharedSettingsRef.current && !pendingFullSettingsRefreshRef.current
        && !isClassPrepLocked && syncView !== 'store-auction'
        ? Math.max(0, nextSettingsPollAtRef.current - Date.now()) : 0;
      scheduledRefresh = window.setTimeout(() => { void refreshWhenVisible(); }, remaining + delay);
    } else void refreshWhenVisible();
    const refreshOnReturn = () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine || isRefreshing) return;
      const now = Date.now();
      if (now - lastForegroundRefreshAt < STUDENT_FOREGROUND_SYNC_COOLDOWN_MS) return;
      lastForegroundRefreshAt = now;
      if (scheduledRefresh !== undefined) window.clearTimeout(scheduledRefresh);
      scheduledRefresh = window.setTimeout(() => { void refreshWhenVisible(); }, studentSettingsBurstDelay(studentNumber));
    };
    window.addEventListener('focus', refreshOnReturn);
    window.addEventListener('online', refreshOnReturn);
    document.addEventListener('visibilitychange', refreshOnReturn);

    return () => {
      isActive = false;
      window.removeEventListener(SAVE_RECOVERED_EVENT, recovered);
      if (scheduledRefresh !== undefined) window.clearTimeout(scheduledRefresh);
      window.removeEventListener('focus', refreshOnReturn);
      window.removeEventListener('online', refreshOnReturn);
      document.removeEventListener('visibilitychange', refreshOnReturn);
    };
  }, [activeStudentView, entryStartedAt, isClassPrepLocked, refreshAuctionState, studentNumber]);

  useEffect(() => {
    let isActive = true;
    let isSyncing = false;
    let nextSyncAt = 0;
    let scheduledSync: number | undefined;

    const syncWeeklyMission = async () => {
      if (!isActive || document.visibilityState !== 'visible' || !navigator.onLine) return;
      if (isSupabaseSettingsEnabled && !hasLoadedSharedSettingsRef.current && !hasLoadedOverviewRef.current) {
        if (scheduledSync === undefined) scheduledSync = window.setTimeout(() => {
          scheduledSync = undefined;
          if (isActive) void syncOnReturn();
        }, 2_000 + Math.random() * 2_000);
        return;
      }
      if (isSyncing || Date.now() < nextSyncAt) return;
      isSyncing = true;
      try {
        const result = await syncWeeklyMissions(studentNumber);
        if (!isActive) return;
        setWeeklyMissionStatuses(result.missions.reduce<WeeklyMissionStatuses>(
          (statuses, mission) => ({
            ...statuses,
            [mission.missionType]: getWeeklyMissionStatus(mission),
          }),
          createWeeklyMissionStatuses('incomplete'),
        ));
        setHasWeeklyMissionSyncError(false);
        if (result.missions.some(mission => mission.awarded || mission.balance !== missionBalanceRef.current)) {
          await refreshAuctionState();
        }
      } catch (error) {
        if (!isActive) return;
        const retryAfterMs: unknown = error instanceof Error ? Reflect.get(error, 'retryAfterMs') : undefined;
        if (typeof retryAfterMs === 'number' && Number.isFinite(retryAfterMs)) nextSyncAt = Date.now() + retryAfterMs;
        const isExpectedLocalFallback = error instanceof Error
          && (error.message === 'BACKEND_WRITE_DISABLED' || error.message === 'WEEKLY_MISSIONS_HTTP_404');
        if (!isExpectedLocalFallback) console.warn('Failed to sync weekly mission.', error);
        if (!isExpectedLocalFallback && isSupabaseSettingsEnabled) {
          setHasWeeklyMissionSyncError(true);
          setWeeklyMissionStatuses((previous) => WEEKLY_MISSION_TYPES.reduce<WeeklyMissionStatuses>(
            (statuses, missionType) => ({ ...statuses, [missionType]: previous[missionType] === 'completed' || previous[missionType] === 'inProgress'
              ? previous[missionType] : 'unavailable' }), previous,
          ));
          return;
        }

        try {
          const submissionStatuses = await loadQuestionSubmissionStatuses();
          if (!isActive) return;
          const isCompleted = hasPersonalQuestionSubmission(submissionStatuses, studentNumber);
          setHasWeeklyMissionSyncError(false);
          const localSnapshot = !isSupabaseSettingsEnabled
            ? loadStoredStudentPetSnapshot()
            : null;
          const localClasswordCompleted = localSnapshot !== null && hasWeeklyMissionReward(
            localSnapshot.currencyHistory,
            studentNumber,
            getKoreanDateKey(),
            CLASSWORD_WORD_ENTRY_WEEKLY_MISSION_TYPE,
          );
          if (!isCompleted) {
            setWeeklyMissionStatuses((previous) => ({
              ...previous,
              [PERSONAL_QUESTION_WEEKLY_MISSION_TYPE]: 'incomplete',
              classword_word_entry: localClasswordCompleted
                ? 'completed'
                : previous.classword_word_entry === 'inProgress' ? 'inProgress' : 'unavailable',
            }));
            return;
          }

          if (localSnapshot !== null) {
            const reward = claimPersonalQuestionRewardInSettings(
              localSnapshot,
              studentNumber,
              true,
            );
            const nextBalances = normalizeCurrencyBalances(reward.value.currencyBalances);
            const nextHistory = normalizeCurrencyHistory(reward.value.currencyHistory);
            if (reward.awarded && !storeStudentPetSnapshot({
              ...localSnapshot,
              currencyBalances: nextBalances,
              currencyHistory: nextHistory,
            })) throw new Error('WEEKLY_MISSION_LOCAL_SAVE_FAILED');
            setCurrencyBalances(nextBalances);
            setCurrencyHistory(nextHistory);
            setWeeklyMissionStatuses((previous) => ({
              ...previous,
              [PERSONAL_QUESTION_WEEKLY_MISSION_TYPE]: 'completed',
              classword_word_entry: localClasswordCompleted
                ? 'completed'
                : previous.classword_word_entry === 'inProgress' ? 'inProgress' : 'unavailable',
            }));
            return;
          }

          setWeeklyMissionStatuses((previous) => ({
            ...previous,
            [PERSONAL_QUESTION_WEEKLY_MISSION_TYPE]: 'unavailable',
            classword_word_entry: previous.classword_word_entry === 'inProgress' ? 'inProgress' : 'unavailable',
          }));
        } catch (fallbackError) {
          if (!isActive) return;
          console.warn('Failed to load weekly mission completion fallback.', fallbackError);
          setHasWeeklyMissionSyncError(true);
          setWeeklyMissionStatuses((previous) => WEEKLY_MISSION_TYPES.reduce<WeeklyMissionStatuses>(
            (statuses, missionType) => ({
              ...statuses,
              [missionType]: previous[missionType] === 'completed' || previous[missionType] === 'inProgress'
                ? previous[missionType]
                : 'unavailable',
            }),
            previous,
          ));
        }
      } finally {
        isSyncing = false;
        nextSyncAt = Math.max(nextSyncAt, Date.now() + 30_000 + Math.random() * 5_000);
      }
    };

    setWeeklyMissionStatuses((previous) => WEEKLY_MISSION_TYPES.reduce<WeeklyMissionStatuses>(
      (statuses, missionType) => ({
        ...statuses,
        [missionType]: previous[missionType] === 'completed' || previous[missionType] === 'inProgress'
          ? previous[missionType]
          : 'loading',
      }),
      previous,
    ));
    // Leave the first classroom read window free of background settlement requests.
    nextSyncAt = Date.now() + 3_000 + 2 * studentSettingsBurstDelay(studentNumber);
    const syncOnReturn = () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine || isSyncing) return;
      if (scheduledSync !== undefined) return;
      scheduledSync = window.setTimeout(() => {
        scheduledSync = undefined;
        if (isActive && document.visibilityState === 'visible') void syncWeeklyMission();
      }, Math.max(nextSyncAt - Date.now(), studentSettingsBurstDelay(studentNumber)));
    };
    syncOnReturn();
    window.addEventListener('focus', syncOnReturn);
    window.addEventListener('online', syncOnReturn);
    const syncAfterNewspaperChange = () => {
      if (scheduledSync !== undefined) {
        window.clearTimeout(scheduledSync);
        scheduledSync = undefined;
      }
      nextSyncAt = Math.min(nextSyncAt, Date.now() + 5_000);
      syncOnReturn();
    };
    window.addEventListener('school-timer-newspaper-change', syncAfterNewspaperChange);
    document.addEventListener('visibilitychange', syncOnReturn);

    return () => {
      isActive = false;
      if (scheduledSync !== undefined) window.clearTimeout(scheduledSync);
      window.removeEventListener('focus', syncOnReturn);
      window.removeEventListener('online', syncOnReturn);
      window.removeEventListener('school-timer-newspaper-change', syncAfterNewspaperChange);
      document.removeEventListener('visibilitychange', syncOnReturn);
    };
  }, [studentNumber]);

  const selectItem = (item: AuctionItem) => {
    const itemIndex = auctionItems.findIndex((auctionItem) => auctionItem.id === item.id);
    if (itemIndex < 0 || item.dayIndex >= visibleDayCount) return;

    const minimumBid = getAuctionBidMinimum({ item, bids: auctionBids, history: auctionBidHistory, studentNumber, window: auctionSealedWindow });
    setSelectedItemId(item.id);
    setBidAmountDrafts((previous) => ({
      ...previous,
      [item.id]: previous[item.id] ?? String(Math.max(minimumBid, clampAuctionBidAmount(bidAmounts[item.id] ?? minimumBid))),
    }));
    setBidAmounts((previous) => ({
      ...previous,
      [item.id]: Math.max(minimumBid, clampAuctionBidAmount(previous[item.id] ?? minimumBid)),
    }));
  };

  const updateBidAmountDraft = (itemId: string, nextValue: string) => {
    const numericText = nextValue.replace(/[^\d]/g, '');
    setBidAmountDrafts((previous) => ({ ...previous, [itemId]: numericText }));
    setBidAmounts((previous) => ({
      ...previous,
      [itemId]: numericText ? clampAuctionBidAmount(Number(numericText)) : 0,
    }));
  };

  const commitBidAmountDraft = (itemId: string, minimumBid: number, maxBid: number) => {
    const parsedAmount = Number(bidAmountDrafts[itemId] ?? '');
    const nextAmount = Number.isFinite(parsedAmount) && parsedAmount > 0
      ? Math.min(maxBid, Math.max(minimumBid, clampAuctionBidAmount(parsedAmount)))
      : minimumBid;
    setBidAmountDrafts((previous) => ({ ...previous, [itemId]: String(nextAmount) }));
    setBidAmounts((previous) => ({ ...previous, [itemId]: nextAmount }));
  };

  const stepBidAmount = (itemId: string, delta: number, minimumBid: number, maxBid: number) => {
    const current = clampAuctionBidAmount(bidAmounts[itemId] ?? minimumBid);
    const nextAmount = Math.max(minimumBid, Math.min(Math.max(minimumBid, maxBid), current + delta));
    setBidAmountDrafts((previous) => ({ ...previous, [itemId]: String(nextAmount) }));
    setBidAmounts((previous) => ({ ...previous, [itemId]: nextAmount }));
  };

  const offerPendingBidRecovery = (itemId: string) => {
    if (!hasUnconfirmedStudentStorageDraft(studentNumber, 'student.auction.bid', itemId)) return false;
    const draft = loadStudentStorageDraft(studentNumber, 'student.auction.bid', itemId);
    const payload = draft?.payload;
    const amount: unknown = payload && typeof payload === 'object' ? Reflect.get(payload, 'amount') : undefined;
    if (!draft || typeof amount !== 'number' || !Number.isFinite(amount)) return false;
    showStatusMessage(`${formatCurrency(amount)} 입찰 결과가 미확인 상태입니다. 같은 입찰로 다시 확인해 주세요.`);
    setBidRecovery({ itemId, requestId: draft.requestId, amount });
    return true;
  };

  const confirmPreviousBid = async () => {
    if (!bidRecovery || confirmingBidRef.current) return;
    const pending = bidRecovery;
    confirmingBidRef.current = true;
    setIsConfirmingBid(true);
    try {
      const response = await confirmStudentAuctionBidDraft(studentNumber, pending.itemId, pending.requestId);
      if (response?.value && isStudentSettingsSnapshotFresh(response.updatedAt, minimumSettingsUpdatedAtRef.current)) {
        minimumSettingsUpdatedAtRef.current = response.updatedAt;
        setAuctionBids(normalizeAuctionBids(response.value.auctionBids, AUCTION_ITEM_IDS));
        setAuctionBidHistory(normalizeAuctionBidHistory(response.value.auctionBidHistory, AUCTION_ITEM_IDS));
      }
      setBidRecovery(null);
      shouldReturnStatusFocusRef.current = true;
      setStatusMessage('');
      void refreshAuctionState({ forceFull: true, manualRetry: true });
    } catch (error) {
      showStatusMessage(getAuctionBidErrorMessage(error));
      if (!isRejectedStudentStorageDraft(studentNumber, 'student.auction.bid', pending.itemId)) setBidRecovery(pending);
      void refreshAuctionState({ forceFull: true, manualRetry: true });
    } finally {
      confirmingBidRef.current = false;
      setIsConfirmingBid(false);
    }
  };

  const submitBid = async (item: AuctionItem, confirmedBidAmount: number) => {
    if (isSubmittingItemId) return;

    const bidAmount = clampAuctionBidAmount(confirmedBidAmount);
    const rejection = getAuctionBidRejection(item, bidAmount);
    if (rejection) {
      showStatusMessage(getAuctionBidRejectionMessage(item, rejection));
      return;
    }

    setIsSubmittingItemId(item.id);
    setStatusMessage('');

    try {
      if (isSupabaseSettingsEnabled) {
        const response = await executeStudentStorageCommand(studentNumber, 'student.auction.bid', { itemId: item.id, amount: bidAmount }, item.id);
        const updatedAt = response.updatedAt;
        if (response.value === null) applySharedSettingsValue(null, updatedAt);
        const savedBids = response.value ? normalizeAuctionBids(response.value.auctionBids, AUCTION_ITEM_IDS) : auctionBids;
        const savedBidHistory = response.value ? normalizeAuctionBidHistory(response.value.auctionBidHistory, AUCTION_ITEM_IDS) : auctionBidHistory;
        if (response.value && isStudentSettingsSnapshotFresh(updatedAt ?? undefined, minimumSettingsUpdatedAtRef.current)) {
          if (updatedAt) minimumSettingsUpdatedAtRef.current = updatedAt;
          setAuctionBids(savedBids);
          setAuctionBidHistory(savedBidHistory);
        }
        void refreshAuctionState({ forceFull: true });
      } else {
        const snapshot = loadStoredStudentPetSnapshot();
        const currentBids = snapshot.auctionBids;
        const currentHistory = snapshot.auctionBidHistory;
        const currentAwards = snapshot.auctionAwards;
        if (currentAwards[item.id]) throw new Error('ALREADY_AWARDED');
        const latestBalance = snapshot.currencyBalances[studentKey] ?? getDefaultCurrencyBalance(studentNumber);
        const latestRejection = getAuctionBidRejection(item, bidAmount, {
          bids: currentBids, history: currentHistory, awards: currentAwards, balance: latestBalance,
        });
        if (latestRejection) throw new Error(latestRejection);
        const nextBids = auctionBidTakesLead(currentBids, item.id, bidAmount, auctionSealedWindow) ? {
          ...currentBids,
          [item.id]: {
            amount: bidAmount,
            bidder: studentNumber,
          },
        } : currentBids;
        const nextHistory = {
          ...currentHistory,
          [item.id]: [
            ...(currentHistory[item.id] ?? []),
            {
              itemId: item.id,
              bidder: studentNumber,
              amount: bidAmount,
              createdAt: new Date().toISOString(),
            },
          ],
        };
        if (!storeStudentPetSnapshot({
          ...snapshot,
          auctionBids: nextBids,
          auctionBidHistory: nextHistory,
        })) throw new Error('AUCTION_BID_LOCAL_SAVE_FAILED');
        setAuctionBids(nextBids);
        setAuctionBidHistory(nextHistory);
      }

      setBidAmounts((previous) => ({ ...previous, [item.id]: bidAmount + AUCTION_BID_STEP }));
      setBidAmountDrafts((previous) => ({ ...previous, [item.id]: String(bidAmount + AUCTION_BID_STEP) }));
      void playAuctionSound('bid');
      showSuccessToast('입찰했어요.');
    } catch (error) {
      if (!isSupabaseSettingsEnabled && error instanceof Error && error.message === 'AUCTION_BID_LOCAL_SAVE_FAILED') reportSaveFailure('auction', 'storage', studentNumber);
      console.error('Failed to submit auction bid.', error);
      if (!offerPendingBidRecovery(item.id)) showStatusMessage(getAuctionBidErrorMessage(error));
      void refreshAuctionState();
    } finally {
      setIsSubmittingItemId(null);
    }
  };

  const openBidConfirm = (item: AuctionItem, bidAmount: number) => {
    if (offerPendingBidRecovery(item.id)) return;
    if (isClassPrepBlocking) {
      showStatusMessage(CLASS_PREP_BLOCKED_MESSAGE);
      return;
    }
    void prepareAuctionAudio();

    const confirmedAmount = clampAuctionBidAmount(bidAmount);
    const rejection = getAuctionBidRejection(item, confirmedAmount);
    if (rejection) {
      showStatusMessage(getAuctionBidRejectionMessage(item, rejection));
      return;
    }

    const nextPendingBid = { itemId: item.id, amount: confirmedAmount };
    setRenderedPendingBid(nextPendingBid);
    setActiveModal('bid');
    setPendingBid(nextPendingBid);
  };

  const confirmPendingBid = async () => {
    if (!pendingBid) return;
    if (isClassPrepBlocking) {
      showStatusMessage(CLASS_PREP_BLOCKED_MESSAGE);
      return;
    }
    void prepareAuctionAudio();

    const item = auctionItems.find((auctionItem) => auctionItem.id === pendingBid.itemId);
    if (!item) {
      setPendingBid(null);
      showStatusMessage('입찰할 물품을 찾지 못했습니다.');
      return;
    }

    try {
      await submitBid(item, pendingBid.amount);
    } finally {
      setPendingBid(null);
    }
  };

  const openDonation = () => {
    if (!classDonation.enabled || maximumDonation < 1 || activeModal !== null) return;
    if (isClassPrepBlocking) {
      showStatusMessage(CLASS_PREP_BLOCKED_MESSAGE);
      return;
    }
    const pending = pendingDonationRef.current;
    setDonationAmountDraft(pending ? String(pending.amount) : '');
    if (!pending) setDonationError('');
    setIsDonationOpen(true);
  };

  const confirmDonation = async () => {
    if ((!isDonationAmountValid && !pendingDonationRef.current) || donatingRef.current) return;
    if (isClassPrepBlocking) {
      setDonationError(CLASS_PREP_BLOCKED_MESSAGE);
      return;
    }
    donatingRef.current = true;
    setIsDonating(true);
    setDonationError('');
    try {
      const requestId = pendingDonationRef.current?.requestId ?? `class-donation-${studentNumber}-${createBrowserRequestId()}`;
      let result;
      if (isSupabaseSettingsEnabled) {
        pendingDonationRef.current = { requestId, amount: donationAmount };
        result = await donateToClassGoal(studentNumber, donationAmount, requestId);
      } else {
        const createdAt = new Date().toISOString();
        const storedDonation = loadStoredClassDonationSettings(window.localStorage);
        const isReplay = storedDonation.history.some((entry) => entry.id === requestId);
        const snapshot = loadStoredStudentPetSnapshot();
        const currentBalance = snapshot.currencyBalances[studentKey] ?? getDefaultCurrencyBalance(studentNumber);
        const localDonation = applyClassDonation(storedDonation, {
          studentNumber,
          amount: donationAmount,
          balance: currentBalance,
          availableBalance: Math.max(0, currentBalance - reservedAmount),
          requestId,
          createdAt,
        });
        const savedLife = isReplay ? snapshot.studentLife : createClassDonationThankYouLetter(snapshot.studentLife, {
          studentNumber, donatedAmount: localDonation.result.donatedAmount, requestId, createdAt,
        });
        const savedHistory = isReplay ? snapshot.currencyHistory : appendCurrencyHistoryEntry(snapshot.currencyHistory, {
          id: `currency-${requestId}`,
          studentNumber,
          before: currentBalance,
          after: localDonation.result.balance,
          reason: 'class_donation',
          createdAt,
        });
        if (!storeClassDonationSettings(window.localStorage, localDonation.settings)) {
          reportSaveFailure('donation', 'storage', studentNumber);
          throw new Error('CLASS_DONATION_LOCAL_SAVE_FAILED');
        }
        if (!storeStudentPetSnapshot({
          ...snapshot,
          currencyBalances: { ...snapshot.currencyBalances, [studentKey]: localDonation.result.balance },
          currencyHistory: savedHistory,
          studentLife: savedLife,
        })) {
          storeClassDonationSettings(window.localStorage, storedDonation);
          reportSaveFailure('donation', 'storage', studentNumber);
          throw new Error('CLASS_DONATION_LOCAL_SAVE_FAILED');
        }
        result = localDonation.result;
        setStudentLifeSnapshot(savedLife);
        setCurrencyBalances((previous) => ({ ...previous, [studentKey]: localDonation.result.balance }));
        setCurrencyHistory(savedHistory);
        setClassDonation((previous) => ({ ...previous, targetAmount: result.targetAmount, totalAmount: result.totalAmount }));
      }
      setIsDonationOpen(false);
      pendingDonationRef.current = null;
      showSuccessToast(`${formatCurrency(result.donatedAmount)}를 기부했어요.`);
    } catch (error) {
      const code = error instanceof Error ? Reflect.get(error, 'serverCode') : undefined;
      if (error instanceof Error && Reflect.get(error, 'status') === 400) {
        pendingDonationRef.current = null;
        setDonationError(code === 'INSUFFICIENT_AVAILABLE_CURRENCY' ? '쓸 수 있는 고마가 부족해요.'
          : code === 'CLASS_DONATION_COMPLETED' ? '목표를 다 채웠어요.'
          : code === 'CLASS_DONATION_DISABLED' ? '지금은 기부할 수 없어요.'
          : '기부할 금액을 다시 확인해 주세요.');
      } else {
        setDonationError('기부 결과를 확인하지 못했어요. 다시 시도해 주세요.');
      }
    } finally {
      donatingRef.current = false;
      setIsDonating(false);
      if (isSupabaseSettingsEnabled) {
        invalidateSharedSettingsCache();
        markSaveRefreshPending(studentNumber);
        sharedSettingsUpdatedAtRef.current = null;
        void refreshAuctionState({ forceFull: true });
      }
    }
  };

  const retryPendingStudentEconomy = async () => {
    if (isEconomySavingRef.current) return;
    isEconomySavingRef.current = true;
    setIsEconomySaving(true);
    try {
      const result = await confirmStudentEconomyDraft(studentNumber);
      if (result?.refreshPending) {
        applySharedSettingsValue(null, result.updatedAt);
        void refreshAuctionState({ forceFull: true });
        return;
      }
      if (result && isStudentSettingsSnapshotFresh(result.updatedAt, minimumSettingsUpdatedAtRef.current)) {
        setCurrencyBalances((previous) => ({ ...previous, ...result.currencyBalanceEntries }));
        setCurrencyHistory((previous) => ({ ...previous, ...result.currencyHistoryEntries }));
        setStudentEconomyStates((previous) => ({ ...previous, [studentKey]: result.studentEconomy }));
        setStudentLifeSnapshot(mergeStudentEconomyLife(studentLife, result.studentLife));
        minimumSettingsUpdatedAtRef.current = result.updatedAt;
        showSuccessToast(result.message || '저장 결과를 확인했어요.');
        void refreshAuctionState({ forceFull: true });
      }
    } catch {
      showStatusMessage('처리 결과를 확인하지 못했습니다. 같은 요청으로 다시 확인해 주세요.');
    } finally {
      isEconomySavingRef.current = false;
      setIsEconomySaving(false);
    }
  };

  const runStudentEconomyAction = async (action: StudentEconomyAction) => {
    if (isEconomySavingRef.current) return false;
    if (isClassPrepBlockedEconomyAction(classPrepStage, action)) {
      showStatusMessage(CLASS_PREP_BLOCKED_MESSAGE);
      return false;
    }
    isEconomySavingRef.current = true;
    setIsEconomySaving(true);
    try {
      const requestId = `student-economy-${studentNumber}-${createBrowserRequestId()}`;
      let savedBalances = currencyBalances;
      let savedHistory = currencyHistory;
      let savedEconomyStates = studentEconomyStates;
      let savedStudentLife = studentLife;
      let resultMessage = '';

      if (isSupabaseSettingsEnabled) {
        const result = await executeStudentEconomyWithDraft(studentNumber, action);
        if (result.refreshPending) {
          applySharedSettingsValue(null, result.updatedAt);
          void refreshAuctionState({ forceFull: true });
          return true;
        }
        if (!isStudentSettingsSnapshotFresh(result.updatedAt, minimumSettingsUpdatedAtRef.current)) {
          void refreshAuctionState({ forceFull: true });
          return true;
        }
        minimumSettingsUpdatedAtRef.current = result.updatedAt;
        savedBalances = { ...currencyBalances, ...result.currencyBalanceEntries };
        savedHistory = { ...currencyHistory, ...result.currencyHistoryEntries };
        savedEconomyStates = { ...studentEconomyStates, [studentKey]: result.studentEconomy };
        savedStudentLife = mergeStudentEconomyLife(studentLife, result.studentLife);
        resultMessage = result.message;
        sharedSettingsUpdatedAtRef.current = null;
        invalidateSharedSettingsCache();
      } else {
        const bankMailCreatedAt = new Date().toISOString();
        const snapshot = loadStoredStudentPetSnapshot();
        const currentWallet = snapshot.currencyBalances[studentKey] ?? getDefaultCurrencyBalance(studentNumber);
        const result = applyStudentEconomyAction({
          state: snapshot.studentEconomy[studentKey],
          studentNumber,
          action,
          wallet: currentWallet,
          availableWallet: Math.max(0, currentWallet - reservedAmount),
          requestId,
          shopCatalog: studentShopCatalog,
          stockMarket: studentStockMarket,
        });
        resultMessage = result.message;
        savedEconomyStates = { ...snapshot.studentEconomy, [studentKey]: result.state };
        const currentStudentLife = loadStoredStudentLifeState();
        savedStudentLife = result.applied
          ? createBankMailboxLetters({ action, studentNumber, requestId, createdAt: bankMailCreatedAt, overdueLoan: result.overdueLoan }).reduce(
              (life, letter) => createStudentLetter(life, letter),
              currentStudentLife,
            )
          : currentStudentLife;
        let nextBalances = { ...snapshot.currencyBalances, [studentKey]: result.wallet };
        savedHistory = result.applied && result.wallet !== currentWallet
          ? appendCurrencyHistoryEntry(snapshot.currencyHistory, {
              studentNumber,
              before: currentWallet,
              after: result.wallet,
              reason: result.reason,
            })
          : snapshot.currencyHistory;
        if (result.applied && action.type === 'transfer') {
          const recipientKey = String(action.recipientNumber);
          const recipientWallet = snapshot.currencyBalances[recipientKey] ?? DEFAULT_CURRENCY_BALANCE;
          nextBalances = { ...nextBalances, [recipientKey]: recipientWallet + action.amount };
          savedHistory = appendCurrencyHistoryEntry(savedHistory, {
            studentNumber: action.recipientNumber,
            before: recipientWallet,
            after: recipientWallet + action.amount,
            reason: result.reason,
          });
        }
        const houseLetter = createHousePurchaseLetter({ action, studentNumber, applied: result.applied, createdAt: bankMailCreatedAt });
        if (houseLetter) {
          const creatorKey = String(houseLetter.recipient);
          const before = nextBalances[creatorKey] ?? DEFAULT_CURRENCY_BALANCE;
          if (before > CURRENCY_BALANCE_MAX - HOUSE_CREATOR_REWARD) throw new Error('HOUSE_CREATOR_BALANCE_LIMIT');
          nextBalances[creatorKey] = before + HOUSE_CREATOR_REWARD;
          savedHistory = appendCurrencyHistoryEntry(savedHistory, {
            id: `currency-economy-${requestId}-${creatorKey}`,
            studentNumber: houseLetter.recipient,
            before,
            after: before + HOUSE_CREATOR_REWARD,
            reason: 'house_creator_reward',
            createdAt: bankMailCreatedAt,
          });
          savedStudentLife = createStudentLetter(savedStudentLife, houseLetter);
        }
        let penalizedAuction: Pick<typeof snapshot, 'auctionBids' | 'auctionBidHistory'> = snapshot;
        if (action.type === 'settle_overdue_loan' && result.applied && result.overdueLoan) {
          // 연체: 원금은 대기에 있고, 벌금은 1단계로 바로 차감한다. 감당 못 하는 입찰은 취소된다.
          const penalized = applyTeacherPenaltiesInSettings({
            ...snapshot, currencyBalances: nextBalances, currencyHistory: savedHistory,
            studentEconomy: savedEconomyStates, studentLife: savedStudentLife,
          }, {
            studentNumbers: [studentNumber], tier: result.overdueLoan.penaltyTier, teacherReason: '대출 기한 지남',
            requestId: `overdue-${requestId}`, createdAt: bankMailCreatedAt, silent: true,
          });
          nextBalances = normalizeCurrencyBalances(penalized.currencyBalances);
          savedHistory = normalizeCurrencyHistory(penalized.currencyHistory);
          savedEconomyStates = normalizeStudentEconomyStates(penalized.studentEconomy);
          penalizedAuction = {
            auctionBids: normalizeAuctionBids(penalized.auctionBids, AUCTION_ITEM_IDS),
            auctionBidHistory: normalizeAuctionBidHistory(penalized.auctionBidHistory, AUCTION_ITEM_IDS),
          };
        }
        savedBalances = nextBalances;
        if (!storeStudentPetSnapshot({
          ...snapshot,
          currencyBalances: nextBalances,
          currencyHistory: savedHistory,
          studentEconomy: savedEconomyStates,
          studentLife: savedStudentLife,
          auctionBids: penalizedAuction.auctionBids,
          auctionBidHistory: penalizedAuction.auctionBidHistory,
        })) { reportSaveFailure('economy', 'storage', studentNumber); return false; }
        setAuctionBids(penalizedAuction.auctionBids);
        setAuctionBidHistory(penalizedAuction.auctionBidHistory);

      }

      setCurrencyBalances(savedBalances);
      setCurrencyHistory(savedHistory);
      setStudentEconomyStates(savedEconomyStates);
      setStudentLifeSnapshot(savedStudentLife);
      if (resultMessage && shouldToastStudentEconomyResult(action.type)) showSuccessToast(resultMessage);
      if (isSupabaseSettingsEnabled) void refreshAuctionState({ forceFull: true });
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const storageMessage = storageAvailabilityMessage(error);
      if (message === 'CHRISTMAS_EVENT_CLAIMED') void refreshAuctionState({ forceFull: true });
      const rejectionMessage = storageMessage ? null : getStudentEconomyRejectionMessage(message, action.type);
      if (rejectionMessage && shouldToastStudentEconomyResult(action.type)) {
        showWarningToast(rejectionMessage);
        return false;
      }
      const userMessage = storageMessage ?? (message === 'SAVE_DRAFT_PENDING'
        ? '이전 고마 처리의 저장 결과를 먼저 확인해 주세요.'
        : message === 'STUDENT_ECONOMY_CONFIRMATION_REQUIRED'
          ? '아직 결과를 확인하지 못했어요. 다시 누르지 말고 잠시 기다려 주세요.'
          : rejectionMessage ?? '처리하지 못했습니다. 다시 시도해 주세요.');
      showStatusMessage(userMessage);
      return false;
    } finally {
      isEconomySavingRef.current = false;
      setIsEconomySaving(false);
    }
  };

  const overdueAttemptRef = useRef<string | null>(null);
  useEffect(() => {
    if (appDataMode === 'readonly' || isLoading || isEconomySaving || !(hasLoadedSharedSettingsRef.current || hasLoadedOverviewRef.current)) return;
    const due = studentEconomy.loanDueDate;
    if (!due || studentEconomy.loan <= 0 || due >= getKoreanDateKey()) return;
    const key = `${studentNumber}:${due}:${studentEconomy.loan}`;
    if (overdueAttemptRef.current === key) return;
    overdueAttemptRef.current = key;
    void runStudentEconomyAction({ type: 'settle_overdue_loan' });
  }, [studentNumber, studentEconomy.loanDueDate, studentEconomy.loan, isLoading, isEconomySaving]);

  const isSavePending = useSyncExternalStore(subscribeSaveProgress, getSaveProgress, getServerSaveProgress);
  const isStudentActionPending = isLoading
    || isSavePending
    || isStudentLifeSaving
    || isPetSaving
    || isEconomySaving
    || isEmotionSaving
    || isSubmittingItemId !== null
    || isDonating;
  const isProfileGachaSaving = activeStudentView === 'store-shop'
    && profilePurchaseType === 'random'
    && isStudentLifeSaving;

  if (!hasLoadedSharedSettingsRef.current && !(hasLoadedOverviewRef.current && activeStudentView === 'overview')) {
    return isLoading || !hasSettingsLoadError ? <StudentLoadingPage label="학생 기록 불러오는 중" variant={getStudentLoadingSkeletonVariant(activeStudentView)} /> : (
      <AppRecoveryScreen
        title="학생 기록을 불러오지 못했어요"
        description="연결을 확인하고 다시 시도해 주세요."
        actionLabel="다시 시도"
        onRetry={() => void refreshAuctionState({ forceFull: true, manualRetry: true })}
      />
    );
  }

  const page = (
    <div ref={pageScrollRef} className="auction-page student-mode-page custom-scrollbar h-[100dvh] w-full overflow-y-auto overscroll-contain px-3 py-3 sm:px-5 md:py-5" data-auction-hall={activeStudentView === 'store-auction' ? 'true' : undefined} aria-busy={isStudentActionPending}>
      <StudentClassPrep source={classPrepSource} onStageChange={setClassPrepStage} />
      <StudentActionProgress isActive={isStudentActionPending && !isProfileGachaSaving} />
      <StudentToast toast={studentToast} onDone={dismissStudentToast} />
      <main ref={studentViewMainRef} className="mx-auto w-full max-w-7xl">
        {isSupabaseSettingsEnabled && hasUnconfirmedStudentEconomyDraft(studentNumber) ? (
          <section className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3" role="status" aria-label="고마 처리 확인">
            <span>확인이 필요한 고마 처리가 있어요.</span>
            <button type="button" className="student-primary-action" disabled={isEconomySaving || isStudentLifeSaving} onClick={() => void retryPendingStudentEconomy()}>저장 다시 확인</button>
          </section>
        ) : null}
        <Suspense
          fallback={<StudentLoadingSkeleton variant={getStudentLoadingSkeletonVariant(activeStudentView)} />}
        >
        {activeStudentView === 'overview' ? (
          <StudentOverviewPage
            studentNumber={studentNumber}
            profileAssignments={profileAssignments}
            balance={balance}
            availableBalance={availableBalance}
            reservedAmount={reservedAmount}
            isLoading={isLoading}
            pendingDeductions={studentEconomy.pendingDeductions}
            pet={studentPet}
            isPetSaving={isPetSaving}
            todayEmotion={todayEmotion}
            hasUnreadMail={unreadLetterCount > 0}
            isHouseRepaired={(studentEconomy.inventory.house_repair ?? 0) > 0}
            ownedCharacterIds={studentEconomy.ownedCharacterIds}
            activeCharacterId={studentEconomy.activeCharacterId}
            isCharacterSaving={isEconomySaving}
            onClaimChristmasGift={!isLoading && appDataMode !== 'readonly' && !studentEconomy.christmas2026Claimed
              && isChristmasGiftOpen(getKoreanDateKey()) && !isClassPrepBlocking && !activeModal
              && !isDonationOpen && !unavailableStudentFeature
              && (isEconomySaving || !isSupabaseSettingsEnabled || !hasUnconfirmedStudentEconomyDraft(studentNumber))
                ? characterId => runStudentEconomyAction({ type: 'claim_christmas_character', characterId })
                : undefined}
            ownedHouseIds={studentEconomy.ownedHouseIds}
            activeHouseId={studentEconomy.activeHouseId}
            customHouseDesign={studentEconomy.customHouseDesign}
            isHouseSaving={isEconomySaving}
            onFeedPet={feedStudentPet}
            onNamePet={nameCurrentStudentPet}
            onChangePet={changeStudentPet}
            onMovePet={moveCurrentStudentPet}
            onMoveGoma={moveCurrentGomaCharacter}
            onSelectCharacter={(characterId) => runStudentEconomyAction({ type: 'select_character', characterId })}
            onSelectHouse={(houseId) => runStudentEconomyAction({ type: 'select_house', houseId })}
            onOpenEmotions={() => navigateStudentView('emotions')}
            onOpenMissions={() => navigateStudentView('missions')}
            onOpenStore={() => navigateStudentView('store')}
            onOpenProfileShop={() => navigateStudentView('store-shop')}
            onOpenMailbox={() => navigateStudentView('mailbox')}
            onOpenLibrary={() => navigateStudentView('library')}
          />
        ) : null}
        {activeStudentView === 'emotions' ? (
          <StudentEmotionPage
            key={`${studentNumber}:${currentDateKey}`}
            studentNumber={studentNumber}
            draft={emotionDraft}
            hasPendingSave={hasUnconfirmedStudentStorageDraft(studentNumber, 'student.emotion.save', currentDateKey)}
            onDraftChange={(draft) => saveStudentStorageFormDraft(studentNumber, 'student.emotion.save', draft, currentDateKey)}
            todayEntry={todayEmotionEntry}
            history={studentEmotionEntries}
            isSaving={isEmotionSaving}
            saveConflict={emotionSaveConflict}
            onReloadConflict={() => reloadStudentEmotionConflict()}
            onResolveConflict={(snapshot, emotionId, comment, selfMessage) => saveStudentEmotion(emotionId, comment, selfMessage, snapshot)}
            onSave={saveStudentEmotion}
            onBack={() => navigateStudentView('overview')}
          />
        ) : null}
        {activeStudentView === 'missions' ? (
          <StudentMissionsPage
            studentNumber={studentNumber}
            profileAssignments={profileAssignments}
            balance={balance}
            availableBalance={availableBalance}
            reservedAmount={reservedAmount}
            isLoading={isLoading}
            auctionMissions={auctionMissions}
            classroomRoleMission={classroomRoleMission}
            studentMissionVisibility={studentMissionVisibility}
            weeklyMissionStatuses={weeklyMissionStatuses}
            hasSyncError={hasWeeklyMissionSyncError}
            isDailyEmotionMissionCompleted={hasCompletedDailyEmotionMission}
            hasDailyWritingMission={hasCurrentDailyWritingMission}
            isDailyWritingMissionCompleted={hasCompletedDailyWritingMission}
            isWeeklySudokuMissionCompleted={hasCompletedWeeklySudokuMission}
            isFailureExhibitionMissionCompleted={hasWeeklyMissionReward(
              currencyHistory,
              studentNumber,
              getKoreanIsoWeekKey(),
              FAILURE_EXHIBITION_WEEKLY_MISSION_TYPE,
            )}
            isBookStackMissionCompleted={hasWeeklyMissionReward(
              currencyHistory,
              studentNumber,
              getKoreanIsoWeekKey(),
              BOOK_STACK_WEEKLY_MISSION_TYPE,
            )}
            activeSudokuDifficulty={activeSudokuDifficulty}
            completedSudokuDifficulty={completedSudokuDifficulty}
            numberBaseballStatus={numberBaseballStatus}
            circleDrawingScore={circleDrawingEntry?.score ?? null}
            onOpenCircleDrawing={() => navigateStudentView('circle-drawing')}
            onOpenEmotions={() => navigateStudentView('emotions')}
            onOpenMailbox={() => navigateStudentView('mailbox')}
            onOpenFailureExhibition={() => navigateStudentView('library-failure-board')}
            onOpenBookStack={() => navigateStudentView('library-bookshelf')}
            onOpenSudoku={async (difficulty) => {
              const startedDifficulty = await startSudoku(difficulty);
              if (!startedDifficulty) {
                showStatusMessage('스도쿠 설정을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
                return;
              }
              setSudokuDifficulty(startedDifficulty);
              navigateStudentView('sudoku');
            }}
            onOpenNumberBaseball={async () => {
              const started = await startNumberBaseball();
              if (!started) {
                showStatusMessage('숫자야구를 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.');
                return;
              }
              navigateStudentView('number-baseball');
            }}
            onOpenClassword={() => navigateStudentView('classword')}
            onOpenTodayFriend={() => navigateStudentView('today-friend')}
            onOpenNewspaper={() => navigateStudentView('newspaper')}
            onBack={() => navigateStudentView('overview')}
          />
        ) : null}
        {activeStudentView === 'newspaper' ? (
          <StudentNewspaperPage studentNumber={studentNumber} onBack={() => navigateStudentView('missions')}
            onReward={() => refreshAuctionState({ forceFull: true })} />
        ) : null}
        {activeStudentView === 'today-friend' ? (
          <StudentTodayFriendPage
            studentNumber={studentNumber}
            profileAssignments={profileAssignments}
            onSendLetter={sendTodayFriendLetter}
            onBack={() => navigateStudentView('missions')}
          />
        ) : null}
        {activeStudentView === 'classword' ? (
          <StudentClasswordPage
            studentNumber={studentNumber}
            profileAssignments={profileAssignments}
            onRewardBalance={() => {
              void refreshAuctionState({ forceFull: true });
            }}
            onMissionSubmitted={(awarded) => {
              setWeeklyMissionStatuses((previous) => ({
                ...previous,
                classword_word_entry: awarded || previous.classword_word_entry === 'completed'
                  ? 'completed'
                  : 'inProgress',
              }));
            }}
            onBack={() => navigateStudentView('missions')}
          />
        ) : null}
        {activeStudentView === 'sudoku' ? (
          <StudentSudokuPage
            studentNumber={studentNumber}
            difficulty={sudokuDifficulty}
            progress={studentSudokuProgress}
            hasReward={hasCompletedWeeklySudokuMission}
            onSave={saveSudokuProgress}
            onComplete={completeSudoku}
            conflict={sudokuConflict}
            onConflictRefresh={inspectSudokuConflict}
            onContinueFromLatest={continueSudokuFromLatest}
            onBack={() => navigateStudentView('missions')}
          />
        ) : null}
        {activeStudentView === 'number-baseball' ? (
          <StudentNumberBaseballPage
            studentNumber={studentNumber}
            weekKey={numberBaseballWeekKey}
            entry={numberBaseballEntry ?? createNumberBaseballProgressEntry(numberBaseballGameId)}
            hasReward={hasNumberBaseballReward}
            onSave={saveNumberBaseballProgress}
            onComplete={completeNumberBaseball}
            conflict={baseballConflict}
            onConflictRefresh={inspectBaseballConflict}
            onContinueFromLatest={continueBaseballFromLatest}
            onBack={() => navigateStudentView('missions')}
          />
        ) : null}
        {activeStudentView === 'circle-drawing' ? (
          <StudentCircleDrawingPage
            key={`${studentNumber}:${circleDrawingChallenge.centerX}:${circleDrawingChallenge.centerY}:${circleDrawingChallenge.radius}`}
            challenge={circleDrawingChallenge}
            entry={circleDrawingEntry}
            tries={circleDrawingTries}
            onTry={recordCircleDrawingTry}
            onSubmit={submitCircleDrawing}
            onBack={() => navigateStudentView('missions')}
          />
        ) : null}
        {activeStudentView === 'mailbox' ? (
          <StudentMailboxPage
            draft={mailDraft}
            todayFriendNumber={todayFriendMailboxRecipient}
            saveErrorMessage={studentLifeSaveMessage}
            hasPendingSave={hasUnconfirmedStudentStorageDraft(studentNumber, 'student.letter.send')}
            onDraftChange={(draft) => saveStudentStorageFormDraft(studentNumber, 'student.letter.send', draft)}
            studentNumber={studentNumber}
            profileAssignments={profileAssignments}
            letters={studentLetters}
            sentLetters={studentSentLetters}
            unreadCount={unreadLetterCount}
            isSaving={isStudentLifeSaving}
            onRead={readStudentLetter}
            onSend={sendStudentLetter}
            onBack={() => navigateStudentView('overview')}
          />
        ) : null}
        {activeStudentView === 'library' || activeStudentView === 'library-bookstore' || activeStudentView === 'library-bookshelf' || activeStudentView === 'library-failure-board' ? (
          <StudentLibraryPage
            key={activeStudentView}
            studentNumber={studentNumber}
            books={studentLife.books}
            onPlace={placeLibraryBook}
            competitionSeasonId={competitionSeasonId}
            onCompetitionSnapshot={applyCompetitionSnapshot}
            failureStories={failureStories}
            profileAssignments={profileAssignments}
            isFailureSaving={isStudentLifeSaving}
            failureDraft={failureDraft}
            hasPendingFailureSave={hasUnconfirmedStudentStorageDraft(studentNumber, 'student.failure.create')}
            onFailureDraftChange={(draft) => saveStudentStorageFormDraft(studentNumber, 'student.failure.create', draft)}
            onCreateFailure={createStudentFailureStory}
            onConfirmPendingFailure={confirmPendingStudentFailureStory}
            onStampFailure={stampStudentFailureStory}
            initialFailureBoardOpen={activeStudentView === 'library-failure-board'}
            onBack={() => navigateStudentView('overview')}
          />
        ) : null}
        {isStudentStoreView(activeStudentView) ? (
          <StudentStorePage
            studentNumber={studentNumber}
            profileAssignments={profileAssignments}
            balance={balance}
            availableBalance={availableBalance}
            reservedAmount={reservedAmount}
            isLoading={isLoading}
            section={activeStoreSection}
            economyState={studentEconomy}
            stockMarket={studentStockMarket}
            isEconomySaving={isEconomySaving || isStudentLifeSaving}
            donation={{
              itemName: classDonation.itemName,
              totalAmount: classDonation.totalAmount,
              targetAmount: classDonation.targetAmount,
              canDonate: shouldShowClassDonation && maximumDonation >= 1 && !isLoading,
              isCompleted: hasCompletedClassDonation,
              triggerRef: donationTriggerRef,
              onDonate: openDonation,
            }}
            onEconomyAction={runStudentEconomyAction}
            onSelectProfile={selectStudentFailureProfile}
            onOpenSection={(section) => navigateStudentView(STORE_VIEW_BY_SECTION[section])}
            onBack={() => navigateStudentView(activeStoreSection === 'plaza' ? 'overview' : activeStoreSection === 'securities-trade' ? 'store-securities' : 'store')}
          >
          <AuctionRoom
          auctionItems={todayAuctionItems}
          auctionBids={displayedAuctionBids}
          auctionAwards={auctionAwards}
          isLunchSealed={auctionSealedWindow !== null}
          ownBidAmounts={ownAuctionBidAmounts}
          studentNumber={studentNumber}
          selectedItemId={selectedItem?.id ?? null}
          profileAssignments={profileAssignments}
          onSelectItem={selectItem}
          seat={selectedItem ? (() => {
            const currentBid = displayedAuctionBids[selectedItem.id] ?? { amount: 0, bidder: null };
            const award = auctionAwards[selectedItem.id] ?? null;
            const hasPendingBid = hasUnconfirmedStudentStorageDraft(studentNumber, 'student.auction.bid', selectedItem.id);
            const selectedItemDisplayName = getAuctionItemDisplayName(selectedItem.name, selectedItem.dayIndex);
            const ownLunchBid = ownAuctionBidAmounts[selectedItem.id] ?? null;
            const lotState = getAuctionLotState(currentBid, award, auctionSealedWindow !== null, studentNumber);
            const leader = award?.winner ?? currentBid.bidder;
            const shownAmount = award?.amount ?? (lotState === 'empty' ? 0 : currentBid.amount);
            const leaderLabel = getAuctionLotLabel(lotState, leader);
            const slotIndex = Math.max(0, todayAuctionItems.findIndex((item) => item.id === selectedItem.id));
            const seatLead = (
              <>
                <span className="auction-bar-lead">
                  <AuctionProfile state={lotState} leader={leader} slotIndex={slotIndex} profileAssignments={profileAssignments} />
                  {leaderLabel ? <span className="auction-ticket-label">{leaderLabel}</span> : null}
                </span>
                <span className="auction-bar-info">
                  <h2 className="auction-bar-name">{selectedItemDisplayName}</h2>
                  {lotState === 'lunch' ? (
                    <>
                      <span className="auction-ticket-before"><small>점심 전</small><strong>{shownAmount}</strong><small>고마</small></span>
                      {ownLunchBid !== null ? <span className="auction-ticket-own">내가 부른 값 <strong>{ownLunchBid}</strong> 고마</span> : null}
                    </>
                  ) : (
                    <span className="auction-bar-price"><strong key={shownAmount}>{shownAmount}</strong><small>고마</small></span>
                  )}
                </span>
              </>
            );
            if (award) {
              return (
                <div className="auction-bar" data-state={lotState}>
                  {seatLead}
                  <span className="auction-bar-won">{award.winner}번이 가져갔어요</span>
                  {hasPendingBid ? <button type="button" onClick={() => offerPendingBidRecovery(selectedItem.id)}
                    className="auction-bar-submit">이전 입찰 확인</button> : null}
                </div>
              );
            }
            const minimumBid = getAuctionBidMinimum({ item: selectedItem, bids: auctionBids, history: auctionBidHistory, studentNumber, window: auctionSealedWindow });
            const reservedExcludingItem = getStudentReservedAuctionAmount({
              bids: auctionBids,
              history: auctionBidHistory,
              awards: auctionAwards,
              activeItemIds: activeAuctionItemIds,
              studentNumber,
              window: auctionSealedWindow,
              excludedItemId: selectedItem.id,
            });
            const maxBid = clampAuctionBidAmount(Math.max(0, balance - reservedExcludingItem));
            const selectedBidAmount = clampAuctionBidAmount(bidAmounts[selectedItem.id] ?? minimumBid);
            const bidAmountDraft = bidAmountDrafts[selectedItem.id] ?? String(selectedBidAmount || minimumBid);
            const canSubmit =
              !isLoading &&
              isSubmittingItemId === null &&
              (hasPendingBid || (selectedBidAmount >= minimumBid && selectedBidAmount <= maxBid));
            const bidAmountIssue = isLoading || hasPendingBid
              ? null
              : getAuctionBidAmountIssue({ draft: bidAmountDraft, amount: selectedBidAmount, minimumBid, maxBid });

            return (
              <div className="auction-bar" data-state={lotState}>
                {seatLead}
                <span className="auction-bar-controls">
                  <span className="auction-bar-stepper">
                    <button
                      type="button"
                      className="auction-bar-step"
                      onClick={() => stepBidAmount(selectedItem.id, -AUCTION_BID_STEP, minimumBid, maxBid)}
                      disabled={hasPendingBid}
                      aria-label={`1${CURRENCY_UNIT_LABEL} 내리기`}
                    >
                      <Minus size={22} strokeWidth={3} aria-hidden="true" />
                    </button>
                    <label data-invalid={bidAmountIssue ? 'true' : undefined} className="auction-bid-input auction-bar-input">
                      <input
                        id="auction-bid-amount-input"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={bidAmountDraft}
                        onChange={(event) => updateBidAmountDraft(selectedItem.id, event.target.value)}
                        onBlur={() => commitBidAmountDraft(selectedItem.id, minimumBid, maxBid)}
                        onKeyDown={(event) => {
                          if (event.nativeEvent.isComposing) return;
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            commitBidAmountDraft(selectedItem.id, minimumBid, maxBid);
                            openBidConfirm(selectedItem, selectedBidAmount);
                          }
                        }}
                        aria-label={`${selectedItemDisplayName} 입찰 금액`}
                        aria-invalid={bidAmountIssue ? true : undefined}
                        aria-describedby="auction-bid-amount-issue"
                        placeholder={String(minimumBid)}
                      />
                    </label>
                    <button
                      type="button"
                      className="auction-bar-step"
                      onClick={() => stepBidAmount(selectedItem.id, AUCTION_BID_STEP, minimumBid, maxBid)}
                      disabled={hasPendingBid}
                      aria-label={`1${CURRENCY_UNIT_LABEL} 올리기`}
                    >
                      <Plus size={22} strokeWidth={3} aria-hidden="true" />
                    </button>
                  </span>
                  <p id="auction-bid-amount-issue" className="student-amount-issue auction-bid-amount-issue" aria-live="polite">{bidAmountIssue ?? ''}</p>
                </span>
                <button
                  id="auction-bid-trigger"
                  ref={bidTriggerRef}
                  type="button"
                  onClick={() => openBidConfirm(selectedItem, selectedBidAmount)}
                  disabled={!canSubmit}
                  className="auction-bar-submit"
                >
                  <span className="auction-profile auction-bar-me" aria-hidden="true">
                    <img src={getFailureProfileImage(studentNumber, profileAssignments)} alt="" width={192} height={192} decoding="async" />
                  </span>
                  {isSubmittingItemId === selectedItem.id ? '...' : hasPendingBid ? '이전 입찰 확인' : '팻말 들기'}
                </button>
              </div>
            );
          })() : null}
          />
          </StudentStorePage>
        ) : null}
        </Suspense>
      </main>
      {unavailableStudentFeature ? (
        <StudentConfirmDialog
          isOpen
          kicker={STUDENT_UNAVAILABLE_FEATURE_COPY[unavailableStudentFeature].kicker}
          title={STUDENT_UNAVAILABLE_FEATURE_COPY[unavailableStudentFeature].title}
          description={STUDENT_UNAVAILABLE_FEATURE_COPY[unavailableStudentFeature].description}
          confirmLabel="알겠어요"
          cancelLabel={null}
          isPending={false}
          returnFocusRef={unavailableFeatureTriggerRef}
          onCancel={() => setUnavailableStudentFeature(null)}
          onConfirm={() => setUnavailableStudentFeature(null)}
        />
      ) : null}
      {isDonationOpen ? (
        <div
          className="auction-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/32 px-4"
          role="presentation"
          onClick={() => {
            if (!isDonating) setIsDonationOpen(false);
          }}
        >
          <div
            ref={donationDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="class-donation-title"
            onClick={(event) => event.stopPropagation()}
            className="class-donation-dialog apple-material-layer w-full max-w-[28rem] rounded-[1.75rem] border-2 border-[#8DC9B7] bg-white p-5 shadow-[0_28px_70px_rgba(28,45,40,0.24)]"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="class-donation-title" className="section-title text-[length:var(--type-title)] font-extrabold text-[var(--apple-text-primary)]">학급 기부</h2>
              <button
                type="button"
                onClick={() => setIsDonationOpen(false)}
                disabled={isDonating}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--apple-separator)] text-[var(--apple-text-primary)] disabled:opacity-50"
                aria-label="기부 창 닫기"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-4 rounded-[1rem] border border-[#DCEAE3] bg-[var(--apple-surface-tint)] p-3">
              <div className="font-mono text-[length:var(--type-heading)] font-black text-[var(--apple-accent)]">
                {formatCurrency(classDonation.totalAmount)} / {formatCurrency(classDonation.targetAmount)}
              </div>
              <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[var(--apple-control-pressed)]">
                <span
                  className="block h-full rounded-full bg-[var(--apple-accent)]"
                  style={{ width: `${Math.min(100, (classDonation.totalAmount / classDonation.targetAmount) * 100)}%` }}
                />
              </span>
            </div>

            <label className="mt-4 block">
              <span className="sr-only">기부할 고마</span>
              <div className="grid h-12 grid-cols-[minmax(0,1fr)_auto] items-center rounded-[0.9rem] border-2 border-[#9FC7B8] bg-white px-4 focus-within:border-[var(--apple-accent)]">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={donationAmountDraft}
                  onChange={(event) => setDonationAmountDraft(event.target.value.replace(/\D/g, ''))}
                  disabled={isDonating}
                  readOnly={pendingDonationRef.current !== null}
                  placeholder="금액 입력"
                  className="h-full min-w-0 bg-transparent text-center font-mono text-[length:var(--type-heading)] font-black text-[var(--apple-text-primary)] outline-none placeholder:font-sans placeholder:text-[length:var(--type-body)] placeholder:text-[var(--apple-text-tertiary)]"
                  autoFocus
                />
                <span className="font-mono font-black text-[var(--apple-accent)]">고마</span>
              </div>
            </label>

            <p className="mt-2 text-right text-[length:var(--type-label)] font-extrabold text-[var(--apple-text-tertiary)]">
              기부 후 {formatCurrency(Math.max(0, availableBalance - (isDonationAmountValid ? donationAmount : 0)))}
            </p>
            {!donationError && !isDonationAmountValid && donationAmountDraft !== '' ? (
              <p className="mt-2 text-[length:var(--type-label)] font-extrabold text-[var(--student-warning)]">
                1 이상 {formatCurrency(maximumDonation)} 이하로 입력해 주세요.
              </p>
            ) : null}
            {donationError ? (
              <p role="alert" className="mt-2 text-[length:var(--type-label)] font-extrabold text-[var(--student-warning)]">{donationError}</p>
            ) : null}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsDonationOpen(false)}
                disabled={isDonating}
                className="h-12 rounded-[0.9rem] border-2 border-[var(--apple-separator)] bg-white font-extrabold text-[var(--apple-text-primary)] disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => void confirmDonation()}
                disabled={(!isDonationAmountValid && !pendingDonationRef.current) || isDonating}
                className="h-12 rounded-[0.9rem] bg-[var(--apple-accent)] font-extrabold text-white disabled:cursor-not-allowed disabled:bg-[#C9D4CD]"
              >
                <StableLabel busy={isDonating} busyLabel="처리 중..." label={pendingDonationRef.current ? '다시 시도' : '기부하기'} />
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {activeModal === 'bid' && renderedPendingBid ? (() => {
        const pendingItem = auctionItems.find((item) => item.id === renderedPendingBid.itemId);
        const pendingItemName = pendingItem
          ? getAuctionItemDisplayName(pendingItem.name, pendingItem.dayIndex)
          : '선택한 물품';
        const lastPendingItemChar = pendingItemName.trim().slice(-1);
        const pendingItemParticle = lastPendingItemChar && (lastPendingItemChar.charCodeAt(0) - 0xac00) % 28 > 0
          ? '을'
          : '를';
        const pendingCurrentBid = renderedPendingBid.itemId
          ? displayedAuctionBids[renderedPendingBid.itemId] ?? { amount: 0, bidder: null }
          : { amount: 0, bidder: null };

        return (
          <motion.div
            key="auction-confirm-material"
            className="auction-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/32 px-4"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: pendingBid ? 1 : 0, pointerEvents: pendingBid ? 'auto' : 'none' }}
            transition={{ duration: shouldReduceMotion ? 0.16 : 0.18, ease: 'easeOut' }}
            onClick={() => {
              if (!isSubmittingItemId) setPendingBid(null);
            }}
          >
            <motion.div
              ref={setBidDialogNode}
              className="apple-material-layer auction-confirm-dialog w-full max-w-[34rem] break-keep rounded-[1.75rem] border-2 border-[#8DC9B7] bg-white p-6 text-left shadow-[0_28px_70px_rgba(28,45,40,0.24)]"
              role="dialog"
              aria-modal="true"
              aria-labelledby="auction-bid-confirm-title"
              onClick={(event) => event.stopPropagation()}
              style={shouldReduceMotion
                ? { opacity: bidMaterialProgress }
                : { opacity: bidMaterialProgress, scale: bidMaterialScale, filter: bidMaterialFilter }}
            >
              <h2 id="auction-bid-confirm-title" className="section-title text-center text-[length:var(--type-title)] font-extrabold leading-tight text-[var(--apple-text-primary)]">
                {pendingItemName}{pendingItemParticle}{' 이\u00a0금액으로 입찰할까요?'}
              </h2>

              <div className="mt-5 rounded-[1.15rem] border border-[#D7E6DE] bg-[var(--apple-surface-tint)] p-4">
                <div className={auctionSealedWindow ? 'grid gap-3' : 'grid gap-3 lg:grid-cols-[minmax(0,1fr)_2.5rem_minmax(0,1fr)] lg:items-center'}>
                  {auctionSealedWindow ? null : (
                  <>
                  <div className="rounded-[1rem] border border-[#D7E6DE] bg-white px-4 py-3">
                    <div className="text-[length:var(--type-caption)] font-black text-[var(--apple-text-tertiary)]">현재 최고가</div>
                    <div className="mt-1 font-mono text-[length:var(--type-heading)] font-black leading-none text-[var(--ink)]">
                      {formatCurrency(pendingCurrentBid.amount)}
                    </div>
                  </div>
                  <div className="auction-bid-flow-arrow hidden h-10 w-10 items-center justify-center rounded-full bg-white text-[var(--apple-accent)] shadow-sm ring-1 ring-[#D7E6DE] lg:inline-flex">
                    <ArrowRight size={22} strokeWidth={3} />
                  </div>
                  </>
                  )}
                  <div className="rounded-[1rem] border-2 border-[#8DC9B7] bg-white px-4 py-3 text-right">
                    <div className="text-[length:var(--type-caption)] font-black text-[var(--apple-accent)]">당신의 입찰 금액</div>
                    <div className="mt-1 font-mono text-[length:var(--type-title)] font-black leading-none text-[var(--apple-accent)]">
                      {formatCurrency(renderedPendingBid.amount)}
                    </div>
                  </div>
                </div>

              </div>

              <div className="mt-4 rounded-[1rem] border border-[#E4D7C9] bg-[var(--paper)] px-4 py-3 text-[length:var(--type-body)] font-extrabold leading-6 text-[#6E5139]">
                입찰 후에는 <strong className="text-[var(--student-warning)] underline decoration-[var(--student-warning)]/30 underline-offset-4">되돌릴 수 없습니다.</strong> 금액과 물품을 확인한 뒤 진행해 주세요.
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPendingBid(null)}
                  disabled={isSubmittingItemId !== null}
                  className="inline-flex h-12 items-center justify-center rounded-[0.95rem] border-2 border-[#E0BF8D] bg-[var(--apple-surface)] px-4 text-[length:var(--type-body)] font-extrabold text-[#8A5A1F] transition-colors hover:bg-[#FFF2DA] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  다시 확인하기
                </button>
                <button
                  type="button"
                  onClick={() => void confirmPendingBid()}
                  disabled={isSubmittingItemId !== null}
                  className="inline-flex h-12 items-center justify-center rounded-[0.95rem] bg-[var(--apple-accent)] px-4 text-[length:var(--type-body)] font-extrabold text-white shadow-[0_10px_20px_rgba(0,122,87,0.16)] transition-colors hover:bg-[var(--apple-accent-pressed)] disabled:cursor-not-allowed disabled:bg-[#C9D4CD]"
                >
                  <StableLabel busy={isSubmittingItemId !== null} busyLabel="입찰 처리 중..." label={'입찰하기'} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        );
      })() : null}
      {activeModal === 'status' && renderedStatusMessage ? (
        <motion.div
          key="auction-status-material"
          className="auction-modal-backdrop auction-status-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/20 px-4"
          role="presentation"
          onClick={dismissStatusMessage}
          initial={{ opacity: 0 }}
          animate={{ opacity: statusMessage ? 1 : 0, pointerEvents: statusMessage ? 'auto' : 'none' }}
          transition={{ duration: shouldReduceMotion ? 0.16 : 0.18, ease: 'easeOut' }}
        >
          <motion.div
            ref={setStatusDialogNode}
            className="apple-material-layer auction-status-dialog w-full max-w-[18rem] break-keep rounded-[1.35rem] border-2 border-[#9FC7B8] bg-white px-5 py-4 text-center shadow-[0_24px_60px_rgba(31,24,18,0.22)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auction-status-message"
            onClick={(event) => event.stopPropagation()}
            style={shouldReduceMotion
              ? { opacity: statusMaterialProgress }
              : { opacity: statusMaterialProgress, scale: statusMaterialScale, filter: statusMaterialFilter }}
          >
            <p id="auction-status-message" aria-live="polite" className="font-mono text-[length:var(--type-title)] font-black text-[var(--apple-accent-pressed)]">{renderedStatusMessage}</p>
            <button
              type="button"
              onClick={bidRecovery ? () => void confirmPreviousBid() : dismissStatusMessage}
              disabled={isConfirmingBid}
              className="mt-4 inline-flex min-h-[2.875rem] min-w-[6.5rem] items-center justify-center rounded-[0.85rem] bg-[var(--apple-accent-pressed)] px-4 text-[length:var(--type-body)] font-extrabold text-white transition-colors hover:bg-[#005336]"
            >
              <StableLabel busy={isConfirmingBid} busyLabel="확인 중…" label={bidRecovery ? `${formatCurrency(bidRecovery.amount)} 입찰 확인` : '확인'} />
            </button>
            {bidRecovery ? <button type="button" disabled={isConfirmingBid} onClick={dismissStatusMessage}
              className="mt-2 inline-flex min-h-[2.875rem] w-full items-center justify-center rounded-xl text-[length:var(--type-body-sm)] font-bold text-[var(--apple-accent-pressed)]">닫기</button> : null}
          </motion.div>
        </motion.div>
      ) : null}
    </div>
  );

  return <ClassPrepBlockingContext.Provider value={isClassPrepBlocking}>{page}</ClassPrepBlockingContext.Provider>;
}
