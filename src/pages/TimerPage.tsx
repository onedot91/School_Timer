import { SAVE_RECOVERED_EVENT, getSaveRefreshVersion, isSaveRefreshVersionCurrent, markSaveRefreshComplete, markSaveRefreshPending } from '../lib/saveRecovery';
import { HOUSE_MAIL_STAMP } from '../lib/studentHouseReward';
import { STOCK_MAIL_SENDER, STOCK_MAIL_STAMP, TEACHER_MAIL_SENDERS } from '../lib/studentLife';
import { recordSaveTiming } from '../lib/saveTiming';
import { addTeacherCurrencyClick, pendingTeacherCurrencyDelta, TEACHER_CURRENCY_BATCH_DELAY_MS, type PendingTeacherCurrencyAdjustment, type TeacherCurrencyClickBatch } from '../lib/teacherCurrencyBatch';
import { executeTeacherStorageCommand, getTeacherSettingsEditorRequestId, confirmTeacherSettingsEditor, teacherCommandScope, teacherStorageDrafts, saveTeacherSettingsEditor, syncTeacherSettingsEditor, loadTeacherSettingsEditor, isTeacherStorageCommandPaused, teacherSettingsSaveErrorMessage, teacherCurrencySaveErrorMessage } from '../lib/teacherStorageClient';
import { storageAvailabilityMessage } from '../lib/storageAvailabilityCopy';
import { StorageCommandError } from '../lib/storageCommandClient';
import { getAuctionAwardErrorMessage } from '../lib/auctionAwardError';
import { readConfirmedAuctionAward } from '../lib/auctionAwardConfirmation';
import { applyAcknowledgedTeacherChanges, createTeacherSettingsChanges, isStorageRecord, type TeacherSettingChange } from '../lib/teacherStorageCommand';
import { getTodayFriendDateKey } from '../lib/todayFriend';
import { loadTeacherTodayFriendState } from '../lib/todayFriendClient';
import { getTodayFriendPendingReviewCount } from '../lib/teacherTodayFriendReviewPresentation';
﻿import React, { lazy, Suspense, useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { flushSync } from 'react-dom';
import '../classword.css';
import { reportSaveFailure } from '../lib/saveFailureClient';
import { classifySaveFailure } from '../lib/saveFailure';
import { isReadOnlyDataMode } from '../lib/dataMode';
import StudentCharacterStage from '../components/teacher/StudentCharacterStage';
import { SpecialMotionSchedule } from '../components/teacher/studentCharacterSpecialMotion';
import { TeacherHalloweenPumpkin, TeacherHalloweenScenery } from '../components/teacher/TeacherHalloweenDecor';
import { ChristmasWreath } from '../components/teacher/ChristmasDecor';
import { TeacherWinterDateFlake, TeacherWinterEarmuffs, TeacherWinterScenery } from '../components/teacher/TeacherWinterDecor';
import { getTeacherSeasonalTheme } from '../lib/seasonalTheme';
import StudentCharacterPeek from '../components/teacher/StudentCharacterPeek';
import TeacherSaveFailureWarning from '../components/teacher/TeacherSaveFailureWarning';
import SettingsPanelFrame, { SettingsStatusChip } from '../components/teacher/SettingsPanelFrame';
import TeacherLoadingState, { TeacherLoadingBar } from '../components/teacher/TeacherLoadingState';
import TeacherQuestionSubmissionGrid from '../components/teacher/TeacherQuestionSubmissionGrid';
import TeacherStockWeekImport from '../components/teacher/TeacherStockWeekImport';
import TeacherInvestmentStatus from '../components/teacher/TeacherInvestmentStatus';
import { applyStockMarketWeekImport, getStockMarketWeekLabel } from '../lib/stockMarketWeekImport';
import TeacherRewardAudit from '../components/teacher/TeacherRewardAudit';
import { StorageAvailabilityBanner } from '../components/StorageAvailabilityBanner';
import { calculatePenaltyAmount, getStudentTotalAssets, type PenaltyTier } from '../lib/penalty';
import { ArrowDown, ArrowUp, BookOpen, CalendarClock, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, ClipboardCheck, Coffee, Coins, Copy, Download, Gamepad2, GripVertical, Hammer, HandCoins, HeartHandshake, HeartPulse, House, Landmark, LetterText, LoaderCircle, Lock, LockOpen, Mail, MessageCircleQuestion, Music, NotebookText, Package, Pause, PersonStanding, Play, Plus, ReceiptText, RotateCcw, Search, Send, Settings, Sparkles, Star, StickyNote, Timer, Trash2, TrendingUp, Trophy, Upload, Users, Utensils, Volume2, VolumeX, X, type LucideIcon } from 'lucide-react';
import { animate as animateMotion, AnimatePresence, motion, MotionConfig, useMotionValue, useTransform } from 'motion/react';
import {
  buildStudentRosterBulkInput,
  createDefaultCaseState,
  createHistoryEntry,
  createUniqueCaseLabel,
  getCaseBounds,
  getCaseDrawData,
  getHiddenQueueInstruction,
  getCaseLabelByIndex,
  getCaseSummaryLabel,
  getInitialRandomDrawState,
  getStudentDisplayText,
  getStudentName,
  isStudentDrawShortcutKey,
  MAX_DRAW_NUMBER,
  MAX_HISTORY_LENGTH,
  MIN_DRAW_NUMBER,
  normalizeCaseLabel,
  normalizeSavedRandomDrawState,
  parseStudentRosterBulkInput,
  persistRandomDrawState,
  playRandomDrawSound,
  prepareRandomDrawAudio,
  RANDOM_DRAW_DURATION_MS,
  RANDOM_DRAW_RESULT_DISPLAY_MS,
  REPEAT_PICK_PROBABILITY,
  removeHiddenNumberQueueItem,
  sampleOne,
  type RandomDrawCaseState,
  type RandomDrawHistoryEntry,
  type SavedRandomDrawState,
} from '../lib/randomDraw';
import {
  type AnnouncementNoteRecord,
  isSupabaseSettingsEnabled,
  loadAnnouncementNote,
  loadAnnouncementNoteHistory,
  loadSharedSettingsRow,
  loadInitialTeacherSettingsRow,
  canLoadTeacherSettingsChanges,
  loadSharedSettingsUpdatedAt,
  saveAnnouncementNote,
} from '../lib/supabaseSettings';
import {
  getAuctionAwardKeys,
  getWeeklyMissionRewardIds,
} from '../lib/weeklyMission';
import {
  isClassDonationCompleted,
  normalizeClassDonationSettings,
  type ClassDonationSettings,
} from '../lib/classDonation';
import { CLASS_DONATION_MAIL_IMAGE_SOURCE } from '../lib/classDonation';
import { loadStoredClassDonationSettings, storeClassDonationSettings } from '../lib/classDonationLocalStore';
import { useModalFocus } from '../lib/useModalFocus';
import {
  STUDENT_EMOTION_ZONES,
  getKoreanLocalDateKey,
  getStudentEmotion,
  getStudentEmotionEntries,
  getTodayStudentEmotionEntry,
  loadStoredStudentEmotionHistory,
  normalizeStudentEmotionHistory,
  storeStudentEmotionHistory,
  type StudentEmotionEntry,
  type StudentEmotionHistory,
  type StudentEmotionZoneId,
} from '../lib/studentEmotion';
import {
  loadStoredStudentPetSnapshot,
  normalizeStudentPetStates,
  storeStudentPetSnapshot,
  type StudentPetStates,
} from '../lib/studentPet';
import {
  getStudentCharacterPrizes,
  getKoreanDateKey as getStudentEconomyDateKey,
  STUDENT_HOUSE_DESIGNS,
  STUDENT_STOCKS,
  orderTeacherHouseShopCatalog,
  loadStoredStudentShopCatalog,
  loadStoredStudentStockMarket,
  normalizeStudentEconomyStates,
  normalizeStudentInvestmentSettings,
  normalizeStudentShopCatalog,
  normalizeStudentStockMarket,
  storeStudentStockMarket,
  storeStudentShopCatalog,
  upsertStudentStockMarketEntry,
  updateStudentInvestmentSettings,
  getInvestmentStagePresentation,
  getInvestmentStageFromPercent,
  getInvestmentWeekDateKeys,
  investmentMultiplierToPercent,
  getPendingTeacherDeductionAmount,
  getStudentInvestmentBalance,
  type StudentEconomyStates,
  type StudentShopCatalogItem,
  type StudentStockId,
  type StudentStockMarket,
  type StudentInvestmentRounding,
} from '../lib/studentEconomy';
import { FAILURE_EMPTY_PROFILE_IMAGE, FAILURE_PROFILE_OPTIONS, getFailureProfileImage, type FailureProfileAssignments } from '../lib/failureExhibition';

import {
  ALL_STUDENTS_LETTER_RECIPIENT,
  createStudentLetter,
  createStudentLetters,
  getTeacherConversationOrder,
  getTeacherLetterRecipients,
  getTeacherStudentConversation,
  getUnreadTeacherLetterCount,
  loadStoredStudentLifeState,
  markTeacherLettersRead,
  normalizeCurrentStudentLifeState,
  normalizeStudentLifeState,
  storeStudentLifeState,
  TEACHER_MAIL_STUDENT_NUMBERS,
  type StudentLifeState,
} from '../lib/studentLife';
import {
  createEmptyFeaturedWriting,
  loadStoredBookstoreSettings,
  moveFeaturedWriting,
  normalizeBookstoreSettings,
  storeBookstoreSettings,
  type BookstoreSettings,
  type FeaturedWriting,
} from '../lib/bookstore';
import { StudentEmotionOrbVisual } from '../components/student/StudentEmotionOrb';
import { MissionRewardInput } from '../components/teacher/MissionRewardInput';
import TeacherMailRecipientPicker from '../components/teacher/TeacherMailRecipientPicker';
import AuctionAwardPresentationDialog, {
  AUCTION_CEREMONY_TIMING,
  type AuctionAwardPresentation,
} from '../components/teacher/AuctionAwardPresentationDialog';
import {
  loadQuestionSubmissionStatuses,
  type QuestionSubmissionStatus,
} from '../lib/questionSubmissionStatus';
import {
  getStudentCharacterRoster,
  STUDENT_CHARACTERS,
  getChristmasCharacter,
  STUDENT_CHARACTER_WALK_SECONDS,
  type StudentCharacter,
} from '../lib/studentCharacters';
import { resolveLockedStudentCharacterWalker, type StudentCharacterWalkLock } from '../lib/studentCharacterWalkLock';
import { getDisplayImageSrc } from '../lib/displayImage';
import {
  cancelDailyWritingRewardInSettings,
  claimDailyWritingRewardInSettings,
  getDailyWritingAssignedDateKeys,
  hasDailyWritingReward,
  isDailyWritingWeekday,
  loadStoredDailyWritingState,
  markDailyWritingStudentRewarded,
  normalizeDailyWritingState,
  publishDailyWritingAssignment,
  storeDailyWritingState,
  type DailyWritingState,
  unmarkDailyWritingStudentRewarded,
} from '../lib/dailyWriting';
import { DAILY_WRITING_STAMP_IMAGE_SOURCE } from '../lib/dailyWriting';

type StockMarketDraft = {
  returnPercent: number | '' | 'closed';
  comment: string;
};

type StockMarketWeekDrafts = Record<string, Record<StudentStockId, StockMarketDraft>>;
import {
  AUCTION_DAY_ACCENTS,
  AUCTION_ITEM_IDS,
  AUCTION_MAX_ITEMS_PER_DAY,
  AUCTION_MAX_ITEM_COUNT,
  AUCTION_MISSION_MAX_COUNT,
  AUCTION_MISSIONS_STORAGE_KEY,
  AUCTION_WEEKDAY_LABELS,
  applyTeacherCurrencyDeductionsInSettings,
  applyTeacherPenaltiesInSettings,
  applyTeacherCurrencyIncreaseInSettings,
  cancelTeacherPenaltyInSettings,
  getCancellableTeacherPenalties,
  createAuctionItemTemplate,
  CURRENCY_BALANCE_MAX,
  CURRENCY_BALANCE_STEP,
  CURRENCY_STUDENT_NUMBERS,
  DEFAULT_CURRENCY_BALANCE,
  finalizeAuctionAwardInSettings,
  appendCurrencyHistoryEntry,
  clampCurrencyBalance,
  createWeeklyCurrencyCycle,
  createDefaultCurrencyBalances,
  createDefaultCurrencyHistory,
  formatCurrencyAmount,
  formatCurrency,
  formatStudentNumberLabel,
  getAuctionAwardsForDay,
  getAuctionItemDisplayName,
  getAuctionVisibleDayCount,
  getStudentLabelStyle,
  isUnusedAuctionItem as isUnusedAuctionItemValue,
  normalizeAuctionAwards,
  normalizeAuctionBidHistory,
  normalizeAuctionBids,
  normalizeAuctionItems,
  normalizeAuctionMissions,
  pickAvailableAuctionMissionIllustrationIndex,
  normalizeCurrencyBalances,
  normalizeCurrencyHistory,
  type CurrencyHistory,
  type CurrencyHistoryReason,
  type AuctionMission,
  type AuctionMissionRewardAmount,
  type AuctionAward,
  type AuctionAwards,
  type AuctionBidHistory,
  type AuctionBidHistoryEntry,
  type AuctionBids,
  type AuctionItem,
  type CurrencyBalances,
} from '../lib/currency';
import { getWeeklyAuctionCloseCycle } from '../lib/weeklyAuctionCycle';
import {
  getClassroomRoleAssignments,
  applyClassroomRoleMissionResultInSettings,
  isClassroomRoleSchoolDay,
  getPreviousClassroomRoleSchoolDateKey,
  getTodayClassroomRoleDateKey,
  loadStoredClassroomRoleMissionSettings,
  normalizeClassroomRoleMissionSettings,
  setClassroomRoleMissionStartForDate,
  storeClassroomRoleMissionSettings,
  type ClassroomRoleMissionResult,
  type ClassroomRoleMissionSettings,
} from '../lib/classroomRoleMission';
import {
  loadStoredStudentMissionVisibility,
  normalizeStudentMissionVisibility,
  storeStudentMissionVisibility,
  STUDENT_MISSION_VISIBILITY_GROUPS,
  type StudentMissionVisibility,
} from '../lib/studentMissionVisibility';
import StableLabel from '../components/StableLabel';
import StatusSlot from '../components/StatusSlot';
import { getClassPrepState, parseClassPrepRelease, type ClassPrepRelease } from '../lib/classPrep';
import { hasMorningActivityEnded, isMorningSlot, MORNING_ACTIVITY_LABEL } from '../lib/morningActivity';
import { CLASS_PREP_RELEASE_STORAGE_KEY } from '../lib/classPrepLocalStore';
import { normalizeTournament, type Tournament } from '../lib/tournament';
import { loadStoredTournament, storeTournament } from '../lib/tournamentLocalStore';
import { getServerSyncedNow } from '../lib/serverClock';
import { startInitialLoadWithRetry, type InitialLoadRetryHandle } from '../lib/initialLoadRetry';
import { setSaveActivityPending } from '../lib/saveActivity';

const TeacherWritingSettings = lazy(() => import('../components/teacher/TeacherWritingSettings'));
const TeacherTournamentPanel = lazy(() => import('../components/teacher/TeacherTournamentPanel'));
const TeacherClasswordPanel = lazy(() => import('../components/teacher/TeacherClasswordPanel'));
const TeacherTodayFriendPanel = lazy(() => import('../components/teacher/TeacherTodayFriendPanel'));
const TeacherNewspaperPanel = lazy(() => import('../components/teacher/TeacherNewspaperPanel'));
const TeacherLoanHistoryPanel = lazy(() => import('../components/teacher/TeacherLoanHistoryPanel'));
const TeacherCurrencyHistoryPanel = lazy(() => import('../components/teacher/TeacherCurrencyHistoryPanel'));
const TeacherLibraryCompetitionPanel = lazy(() => import('../components/teacher/TeacherLibraryCompetitionPanel').then((module) => ({ default: module.TeacherLibraryCompetitionPanel })));

const TeacherPanelLoadFallback = () => <TeacherLoadingState label="불러오는 중" />;
// 자체 API로 조회하는 패널. 나머지는 공용 설정을 받은 뒤에야 실제 상태를 보여 줄 수 있다.
const SELF_LOADING_SETTINGS_PANELS: ReadonlySet<SettingsPanel> = new Set(['newspaper', 'classword', 'today-friend', 'library-competition']);

type TimerType = 'break' | 'lunch' | 'class' | 'morning' | 'none';
type SettingsPanel = 'today' | 'schedule' | 'subjects' | 'draw' | 'auction' | 'donation' | 'missions' | 'shop' | 'stocks' | 'currency-history' | 'loan-history' | 'emotion' | 'mail' | 'writing' | 'newspaper' | 'classword' | 'today-friend' | 'bookstore' | 'library-competition';
type TeacherShopTab = 'items' | 'skins' | 'houses' | 'characters';
type SettingsNavigationGroup = {
  readonly label: string;
  readonly showHeading?: boolean;
  readonly items: readonly {
    readonly panel: SettingsPanel;
    readonly label: string;
    readonly icon: LucideIcon;
  }[];
};
type WatchFaceGlance = 'center' | 'left' | 'right' | 'up';
type AuctionManagementAction = 'weeklyClose' | 'currency';
type CurrencyAdjustmentTarget = 'student' | 'group' | 'all';
type CurrencyAdjustmentSummary = {
  readonly target: CurrencyAdjustmentTarget;
  readonly delta: number;
};
type EmotionCalendarDay = {
  readonly date: Date;
  readonly dateKey: string;
  readonly isCurrentMonth: boolean;
};

const SETTINGS_NAVIGATION_GROUPS: readonly SettingsNavigationGroup[] = [
  {
    label: '오늘',
    showHeading: false,
    items: [
      { panel: 'today', label: '오늘', icon: House },
    ],
  },
  {
    label: '오늘 처리',
    items: [
      { panel: 'auction', label: '경매', icon: Coins },
      { panel: 'missions', label: '미션', icon: ClipboardCheck },
      { panel: 'mail', label: '편지', icon: Mail },
      { panel: 'today-friend', label: '오늘의 친구', icon: HeartHandshake },
      { panel: 'writing', label: '글쓰기', icon: NotebookText },
      { panel: 'newspaper', label: '신문 질문', icon: MessageCircleQuestion },
      { panel: 'emotion', label: '감정', icon: HeartPulse },
    ],
  },
  {
    label: '학급 설정',
    items: [
      { panel: 'subjects', label: '과목', icon: BookOpen },
      { panel: 'schedule', label: '시간표', icon: CalendarClock },
      { panel: 'draw', label: '추첨', icon: Sparkles },
      { panel: 'classword', label: '낱말판', icon: StickyNote },
      { panel: 'library-competition', label: '책방 챌린지', icon: Trophy },
      { panel: 'stocks', label: '증권', icon: Star },
      { panel: 'donation', label: '기부', icon: HandCoins },
      { panel: 'shop', label: '기타', icon: Package },
    ],
  },
  {
    label: '기록',
    items: [
      { panel: 'currency-history', label: '입출금', icon: Landmark },
      { panel: 'loan-history', label: '대출 내역', icon: ReceiptText },
    ],
  },
] as const;
const SETTINGS_NAVIGATION_ITEMS = SETTINGS_NAVIGATION_GROUPS.flatMap((group) => group.items);
const AUCTION_MISSION_RECOMMENDED_LENGTH = 18;
const TEACHER_SETTINGS_SAVE_ACTIVITY = 'teacher.settings.debounce';

const EMOTION_CALENDAR_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const emotionCalendarMonthFormatter = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
});
const emotionCalendarDateFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  weekday: 'short',
});

const teacherLetterDateFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const teacherThreadDateFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'numeric',
  day: 'numeric',
});

const formatTeacherLetterDate = (createdAt: string): string => {
  const date = new Date(createdAt);
  return Number.isNaN(date.getTime()) ? '날짜 확인 불가' : teacherLetterDateFormatter.format(date);
};

const formatTeacherThreadDate = (createdAt: string): string => {
  const date = new Date(createdAt);
  return Number.isNaN(date.getTime()) ? '' : teacherThreadDateFormatter.format(date);
};

const formatCurrencyAdjustmentSummary = ({ delta }: CurrencyAdjustmentSummary) => {
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
  return `${sign}${Math.abs(delta)}`;
};

const currencyHistoryDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
});
const getCurrencyHistoryDateKey = (date: Date) => {
  const values = Object.fromEntries(currencyHistoryDateFormatter.formatToParts(date).map((part) => [part.type, part.value]));
  return `${values.year ?? ''}-${values.month ?? ''}-${values.day ?? ''}`;
};

const getEmotionCalendarDate = (dateKey: string) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const getEmotionCalendarDays = (visibleMonth: Date): EmotionCalendarDay[] => {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

  return Array.from({ length: cellCount }, (_, index) => {
    const date = new Date(year, month, index - firstWeekday + 1);
    return {
      date,
      dateKey: getKoreanLocalDateKey(date),
      isCurrentMonth: date.getMonth() === month,
    };
  });
};
interface ScheduleSlot {
  id: string;
  name: string;
  subject?: string;
  type: TimerType;
  start: number; // minutes from 00:00
  end: number;
}

interface AnnouncementItem {
  id: string;
  text: string;
}

interface AnnouncementOverlayTimerState {
  isVisible: boolean;
  timeText: string;
  progress: number;
  timerType: TimerType;
  timerTypeLabel: string;
  currentSlotName: string;
}

interface ManualTimerState {
  totalTime: number;
  timeLeft: number;
  isRunning: boolean;
  endTime: number | null;
  isVisible: boolean;
}

interface TimerAppState {
  manual: ManualTimerState;
}

interface SharedSchoolTimerSettings {
  version: 1;
  weeklySchedule: WeeklySchedule;
  weeklySubjects?: WeeklySubjectSchedule;
  subjectCatalog?: SubjectCatalog;
  scheduleNotice: string;
  scheduleNoticeHighlights?: NoticeHighlightRange[];
  isNoticeEnabled: boolean;
  scheduleClockOffsetSeconds: number;
  scheduleYoutubeUrls: string[];
  scheduleYoutubeFavorites: ScheduleYoutubeFavorite[];
  isScheduleYoutubeVisible: boolean;
  randomDraw: SavedRandomDrawState;
  manualTimer: {
    totalTime: number;
    isVisible: boolean;
  };
  currencyBalances: CurrencyBalances;
  currencyHistory: CurrencyHistory;
  auctionItems: AuctionItem[];
  auctionBids: AuctionBids;
  auctionBidHistory: AuctionBidHistory;
  auctionAwards: AuctionAwards;
  auctionMissions: AuctionMission[];
  classroomRoleMission: ClassroomRoleMissionSettings;
  studentMissionVisibility: StudentMissionVisibility;
  classDonation: ClassDonationSettings;
  studentEmotionHistory: StudentEmotionHistory;
  studentPets: StudentPetStates;
  studentLife: StudentLifeState;
  dailyWriting: DailyWritingState;
  bookstoreSettings: BookstoreSettings;
  studentEconomy?: StudentEconomyStates;
  studentShopCatalog: StudentShopCatalogItem[];
  studentStockMarket: StudentStockMarket;
  classPrepRelease: ClassPrepRelease | null;
  tournament: Tournament | null;
}

interface NoticeHighlightRange {
  start: number;
  end: number;
  color: NoticeHighlightColorId;
}

interface DrawOverlayState {
  caseId: string;
  displayText: string;
  kind: 'normal' | 'repeat' | 'empty' | 'reset';
  number: number | null;
}

interface ScheduleYoutubeFavorite {
  id: string;
  name: string;
  urls: string[];
  title?: string;
  channelTitle?: string;
  thumbnailUrl?: string;
}

interface ScheduleYoutubeSearchResult {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
}

interface ScheduleYoutubeMetadata {
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
}

const getUniqueDrawHistoryEntries = (historyEntries: RandomDrawHistoryEntry[]) => {
  const repeatedNumberSet = new Set(
    historyEntries.filter((entry) => entry.kind === 'repeat').map((entry) => entry.number),
  );
  const visibleNumberSet = new Set<number>();
  const orphanRepeatEntries: RandomDrawHistoryEntry[] = [];
  const visibleEntries: RandomDrawHistoryEntry[] = [];

  historyEntries.forEach((entry) => {
    if (visibleNumberSet.has(entry.number)) {
      return;
    }

    if (entry.kind === 'repeat') {
      orphanRepeatEntries.push(entry);
      return;
    }

    visibleNumberSet.add(entry.number);
    visibleEntries.push(
      repeatedNumberSet.has(entry.number)
        ? {
          ...entry,
          kind: 'repeat',
          sourceEntryId: entry.id,
        }
        : entry,
    );
  });

  orphanRepeatEntries.forEach((entry) => {
    if (visibleNumberSet.has(entry.number)) {
      return;
    }

    visibleNumberSet.add(entry.number);
    visibleEntries.push(entry);
  });

  return visibleEntries;
};

type WeeklySchedule = {
  [key: number]: ScheduleSlot[]; // 1: Mon, 2: Tue, 3: Wed, 4: Thu, 5: Fri
};
type WeeklySubjectSchedule = Record<string, Record<number, Record<string, string>>>;
type SubjectCatalog = string[];

const MORNING_DEFAULT_DURATION = 15;
const CLASS_DURATION = 40;
const BREAK_DURATION = 10;
const BACKGROUND_MUSIC_VOLUME = 0.24;
const BACKGROUND_MUSIC_SRC = '/background_music.mp3';
const SCHEDULE_CLOCK_OFFSET_LIMIT_SECONDS = 59;
const WEEKDAYS = [1, 2, 3, 4, 5];
const ANNOUNCEMENT_MIN_VISIBLE_LINES = 6;
const ANNOUNCEMENT_MAX_VISIBLE_LINES = 14;
const ANNOUNCEMENT_MIN_RULE_GAP_PX = 52;
const ANNOUNCEMENT_SAFETY_PHRASE = '차 조심, 낯선 사람 조심!';
const ANNOUNCEMENT_NOTE_PLACEHOLDER = '알림장을 입력하세요';
const ANNOUNCEMENT_NOTE_HIGHLIGHTS_STORAGE_KEY = 'announcementNoteHighlights-v1';
const AUCTION_AWARD_QUEUE_ADVANCE_DELAY_MS = AUCTION_CEREMONY_TIMING.resultHold;
const QUESTION_SUBMISSION_AUTO_REFRESH_MS = 15_000;
const WEEKLY_SUBJECTS_STORAGE_KEY = 'weeklySubjects-v1';
const SUBJECT_CATALOG_STORAGE_KEY = 'subjectCatalog-v1';
const SCHEDULE_NOTICE_HIGHLIGHTS_STORAGE_KEY = 'scheduleNoticeHighlights-v1';
const MEMO_NOTE_STORAGE_KEY = 'school-memo-note-v1';
const MEMO_NOTE_PLACEHOLDER = '메모 입력';
const MEMO_NOTE_MIN_FONT_SCALE = 0;
const MEMO_NOTE_MAX_FONT_SCALE = 100;
const MEMO_NOTE_DEFAULT_FONT_SCALE = 10;
const MEMO_NOTE_FONT_SCALE_STEP = 5;
const MEMO_NOTE_MIN_FONT_SIZE = 18;
const MEMO_NOTE_MAX_FONT_SIZE = 168;
const SCHEDULE_YOUTUBE_URLS_STORAGE_KEY = 'scheduleYoutubeUrls-v2';
const SCHEDULE_YOUTUBE_METADATA_STORAGE_KEY = 'scheduleYoutubeMetadata-v1';
const DRAW_OVERLAY_DISMISS_DURATION_MS = 260;
const DEFAULT_SUBJECT_CATALOG: SubjectCatalog = [
  '국어',
  '수학',
  '사회',
  '과학',
  '영어',
  '체육',
  '음악',
  '미술',
  '실과',
  '도덕',
];
const MAX_SUBJECT_NAME_LENGTH = 24;
const SUBJECT_UNSET_LABEL = '과목';
const SUBJECT_CATALOG_DATALIST_ID = 'subject-catalog-options';
const SUBJECT_WEEK_CHOICES = [
  { offset: -1, label: '지난주' },
  { offset: 0, label: '이번주' },
  { offset: 1, label: '다음주' },
  { offset: 2, label: '다다음주' },
] as const;

let sharedBackgroundMusicAudio: HTMLAudioElement | null = null;

const getSharedBackgroundMusicAudio = () => {
  if (typeof window === 'undefined') return null;

  if (!sharedBackgroundMusicAudio) {
    sharedBackgroundMusicAudio = new Audio();
    sharedBackgroundMusicAudio.preload = 'none';
    sharedBackgroundMusicAudio.loop = true;
  }

  sharedBackgroundMusicAudio.volume = BACKGROUND_MUSIC_VOLUME;
  sharedBackgroundMusicAudio.loop = true;

  return sharedBackgroundMusicAudio;
};

const hasBackgroundMusicSource = (audio: HTMLAudioElement) => audio.getAttribute('src') === BACKGROUND_MUSIC_SRC;

const attachBackgroundMusicSource = (audio: HTMLAudioElement) => {
  audio.preload = 'none';
  audio.src = BACKGROUND_MUSIC_SRC;
};

const SCHEDULE_YOUTUBE_LEGACY_URL_STORAGE_KEY = 'scheduleYoutubeUrl-v1';
const SCHEDULE_YOUTUBE_VISIBLE_STORAGE_KEY = 'scheduleYoutubeVisible-v1';
const SCHEDULE_YOUTUBE_FAVORITES_STORAGE_KEY = 'scheduleYoutubeFavorites-v1';
const TIMER_APP_STATE_STORAGE_KEY = 'timerAppStateV3';
const LEGACY_TIMER_APP_STATE_STORAGE_KEY = 'timerAppStateV2';
const MEMO_NOTE_TEXT_COLORS = [
  { id: 'black', label: '검정', value: '#2c1e16' },
  { id: 'red', label: '빨강', value: '#c7684a' },
  { id: 'blue', label: '파랑', value: '#2d63b8' },
] as const;
const NOTICE_HIGHLIGHT_COLORS = [
  { id: 'coral', label: '코랄', value: '#c95f49' },
] as const;
type NoticeHighlightColorId = (typeof NOTICE_HIGHLIGHT_COLORS)[number]['id'];
const DRAW_EMPTY_MESSAGE = '완료';
const DRAW_RESET_MESSAGE = '섞는 중';
const DRAW_SHORTCUT_LABEL = '→ / Enter';
const DRAW_RESET_EFFECT_DURATION_MS = 940;
const SECRET_DRAW_MAX_LENGTH = 240;
const SECRET_DRAW_BUTTON_LABEL = '예약 결과';
const SECRET_DRAW_SECTION_LABEL = '다음 결과 예약';
const SECRET_DRAW_SECTION_DESCRIPTION =
  '쉼표로 여러 번호를 입력하면 다음 추첨부터 순서대로 적용됩니다. 이미 나온 번호도 한 번 더 나오게 할 수 있습니다.';
const SECRET_DRAW_INPUT_LABEL = '예약 번호 목록';
const SECRET_DRAW_HINT = '예: 7, 12, 18. 빈칸으로 반영하면 예약이 해제됩니다.';
const SECRET_DRAW_CLEAR_LABEL = '지우기';
const SECRET_DRAW_APPLY_LABEL = '반영';
const SECRET_DRAW_EMPTY_LABEL = '없음';
const DRAWN_BALLS_SECTION_LABEL = '뽑힌 공';
const DRAWN_BALLS_SECTION_DESCRIPTION = '선택한 상황에서 이미 나온 공을 확인합니다.';
const DRAWN_BALLS_EMPTY_LABEL = '아직 뽑힌 공이 없습니다.';
const NORMAL_WIN_PARTICLES = [
  { angle: '6deg', distance: '6.3rem', size: '0.72rem', delay: '0ms' },
  { angle: '34deg', distance: '5.6rem', size: '0.54rem', delay: '38ms' },
  { angle: '66deg', distance: '6.9rem', size: '0.68rem', delay: '12ms' },
  { angle: '96deg', distance: '5.9rem', size: '0.58rem', delay: '54ms' },
  { angle: '126deg', distance: '6.7rem', size: '0.74rem', delay: '18ms' },
  { angle: '156deg', distance: '5.3rem', size: '0.5rem', delay: '64ms' },
  { angle: '188deg', distance: '6rem', size: '0.6rem', delay: '22ms' },
  { angle: '218deg', distance: '5.4rem', size: '0.52rem', delay: '58ms' },
  { angle: '248deg', distance: '6.8rem', size: '0.7rem', delay: '8ms' },
  { angle: '282deg', distance: '5.7rem', size: '0.56rem', delay: '48ms' },
  { angle: '316deg', distance: '6.5rem', size: '0.66rem', delay: '26ms' },
  { angle: '344deg', distance: '5.8rem', size: '0.58rem', delay: '42ms' },
] as const;

const DEFAULT_MANUAL_TIMER_STATE: ManualTimerState = {
  totalTime: 300,
  timeLeft: 300,
  isRunning: false,
  endTime: null,
  isVisible: false,
};

const MANUAL_TIMER_PRESETS = [
  { label: '+1분', seconds: 60 },
  { label: '+3분', seconds: 180 },
  { label: '+5분', seconds: 300 },
] as const;
const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_IFRAME_API_SRC = 'https://www.youtube.com/iframe_api';
const YOUTUBE_SEARCH_API_SRC = 'https://www.googleapis.com/youtube/v3/search';
const YOUTUBE_SEARCH_MAX_RESULTS = 6;
const YOUTUBE_PLAYER_STATE_ENDED = 0;
const YOUTUBE_PLAYER_STATE_PLAYING = 1;
const YOUTUBE_END_DETECTION_SECONDS = 0.6;

const YOUTUBE_SEARCH_API_KEY =
  typeof import.meta.env.VITE_YOUTUBE_API_KEY === 'string'
    ? import.meta.env.VITE_YOUTUBE_API_KEY.trim()
    : '';

interface YoutubePlayerInstance {
  cueVideoById: (videoId: string | { videoId: string; startSeconds?: number }) => void;
  loadVideoById: (videoId: string | { videoId: string; startSeconds?: number }) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getVideoData?: () => {
    title?: string;
    author?: string;
  };
  mute: () => void;
  unMute: () => void;
  pauseVideo: () => void;
  playVideo: () => void;
  destroy: () => void;
}

interface YoutubePlayerEvent {
  target: YoutubePlayerInstance;
}

interface YoutubePlayerStateChangeEvent extends YoutubePlayerEvent {
  data: number;
}

interface YoutubeIframeApi {
  Player: new (
    element: HTMLElement,
    options: {
      width?: string | number;
      height?: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: YoutubePlayerEvent) => void;
        onAutoplayBlocked?: (event: YoutubePlayerEvent) => void;
        onStateChange?: (event: YoutubePlayerStateChangeEvent) => void;
      };
    },
  ) => YoutubePlayerInstance;
}

interface YoutubeSearchApiResponse {
  items?: Array<{
    id?: {
      videoId?: string;
    };
    snippet?: {
      title?: string;
      channelTitle?: string;
      thumbnails?: {
        default?: { url?: string };
        medium?: { url?: string };
        high?: { url?: string };
      };
    };
  }>;
  error?: {
    message?: string;
  };
}

declare global {
  interface Window {
    YT?: YoutubeIframeApi;
    onYouTubeIframeAPIReady?: () => void;
    __schoolTimerYoutubeIframeApiPromise?: Promise<YoutubeIframeApi>;
  }
}

type MemoTextColorId = (typeof MEMO_NOTE_TEXT_COLORS)[number]['id'];

const createSlotId = () => Math.random().toString(36).slice(2, 11);

const getFixedDurationByType = (type: TimerType) => {
  if (type === 'class') return CLASS_DURATION;
  if (type === 'break') return BREAK_DURATION;
  return null;
};

const getFixedScheduleNameByType = (type: TimerType) => {
  if (type === 'break') return '쉬는 시간';
  if (type === 'lunch') return '점심시간';
  return null;
};

const clampScheduleClockOffsetSeconds = (value: unknown) => {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(
    -SCHEDULE_CLOCK_OFFSET_LIMIT_SECONDS,
    Math.min(SCHEDULE_CLOCK_OFFSET_LIMIT_SECONDS, Math.trunc(numeric)),
  );
};

const clampMemoFontScale = (value: unknown) => {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return MEMO_NOTE_DEFAULT_FONT_SCALE;
  return Math.max(MEMO_NOTE_MIN_FONT_SCALE, Math.min(MEMO_NOTE_MAX_FONT_SCALE, Math.round(numeric)));
};

const normalizeNoticeHighlightRanges = (value: unknown, text: string): NoticeHighlightRange[] => {
  if (!Array.isArray(value) || text.length === 0) return [];
  const validColorIds = new Set<NoticeHighlightColorId>(NOTICE_HIGHLIGHT_COLORS.map((color) => color.id));

  const ranges = value
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const range = entry as Partial<NoticeHighlightRange>;
      const start = Math.max(0, Math.min(text.length, Math.trunc(Number(range.start))));
      const end = Math.max(0, Math.min(text.length, Math.trunc(Number(range.end))));
      if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
      const normalizedStart = Math.min(start, end);
      const normalizedEnd = Math.max(start, end);
      const color = validColorIds.has(range.color as NoticeHighlightColorId)
        ? (range.color as NoticeHighlightColorId)
        : NOTICE_HIGHLIGHT_COLORS[0].id;
      return normalizedEnd > normalizedStart ? { start: normalizedStart, end: normalizedEnd, color } : null;
    })
    .filter((range): range is NoticeHighlightRange => range !== null)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  return ranges.reduce<NoticeHighlightRange[]>((merged, range) => {
    const previous = merged[merged.length - 1];
    if (!previous || range.start > previous.end || previous.color !== range.color) {
      merged.push(range);
      return merged;
    }
    previous.end = Math.max(previous.end, range.end);
    return merged;
  }, []);
};

const removeNoticeHighlightRange = (
  ranges: NoticeHighlightRange[],
  target: NoticeHighlightRange,
  text: string,
) => {
  const nextRanges = ranges.flatMap<NoticeHighlightRange>((range) => {
    if (target.end <= range.start || target.start >= range.end) {
      return [range];
    }

    const splitRanges: NoticeHighlightRange[] = [];
    if (target.start > range.start) {
      splitRanges.push({ start: range.start, end: target.start, color: range.color });
    }
    if (target.end < range.end) {
      splitRanges.push({ start: target.end, end: range.end, color: range.color });
    }
    return splitRanges;
  });

  return normalizeNoticeHighlightRanges(nextRanges, text);
};

const getAnnouncementNoteHighlightStorageKey = (dateKey: string) =>
  `${ANNOUNCEMENT_NOTE_HIGHLIGHTS_STORAGE_KEY}:${dateKey}`;

const getMemoFontSizeFromScale = (scale: number) =>
  Math.round(
    MEMO_NOTE_MIN_FONT_SIZE +
      ((MEMO_NOTE_MAX_FONT_SIZE - MEMO_NOTE_MIN_FONT_SIZE) * clampMemoFontScale(scale)) / 100,
  );

const getMemoTextColorById = (colorId: MemoTextColorId) =>
  MEMO_NOTE_TEXT_COLORS.find((color) => color.id === colorId) || MEMO_NOTE_TEXT_COLORS[0];

const getMemoTextColorByValue = (value: string | null | undefined) => {
  const normalized = (value || '').trim().toLowerCase();
  if (!normalized) return null;

  const rgbValueMap = new Map(
    MEMO_NOTE_TEXT_COLORS.map((color) => {
      const hex = color.value.slice(1);
      const red = Number.parseInt(hex.slice(0, 2), 16);
      const green = Number.parseInt(hex.slice(2, 4), 16);
      const blue = Number.parseInt(hex.slice(4, 6), 16);
      return [color.id, `rgb(${red}, ${green}, ${blue})`];
    }),
  );

  return (
    MEMO_NOTE_TEXT_COLORS.find(
      (color) =>
        normalized === color.id ||
        normalized === color.value ||
        normalized === rgbValueMap.get(color.id),
    ) || null
  );
};

const clampDrawNumberInput = (value: string, fallback: number) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(MIN_DRAW_NUMBER, Math.min(MAX_DRAW_NUMBER, Math.trunc(numeric)));
};

const buildHiddenDrawResultInput = (queue: number[]) => queue.join(', ');

const getStoredScheduleYoutubeVisibility = () => {
  try {
    const saved = localStorage.getItem(SCHEDULE_YOUTUBE_VISIBLE_STORAGE_KEY);
    if (saved === null) return true;
    return saved === 'true';
  } catch {
    return true;
  }
};

const extractYoutubeVideoId = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const normalizedValue = YOUTUBE_VIDEO_ID_PATTERN.test(trimmed)
    ? `https://youtu.be/${trimmed}`
    : /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

  try {
    const url = new URL(normalizedValue);
    const hostname = url.hostname.replace(/^www\./, '').toLowerCase();
    let candidate = '';

    if (hostname === 'youtu.be') {
      candidate = url.pathname.split('/').filter(Boolean)[0] || '';
    } else if (
      hostname === 'youtube.com' ||
      hostname === 'm.youtube.com' ||
      hostname === 'music.youtube.com' ||
      hostname === 'youtube-nocookie.com'
    ) {
      candidate = url.searchParams.get('v') || '';
      if (!candidate) {
        const pathParts = url.pathname.split('/').filter(Boolean);
        if (['embed', 'shorts', 'live', 'v'].includes(pathParts[0] || '')) {
          candidate = pathParts[1] || '';
        }
      }
    }

    const cleanedCandidate = candidate.replace(/[^A-Za-z0-9_-]/g, '');
    return YOUTUBE_VIDEO_ID_PATTERN.test(cleanedCandidate) ? cleanedCandidate : null;
  } catch {
    return null;
  }
};

const buildScheduleYoutubeWatchUrl = (videoId: string) => `https://www.youtube.com/watch?v=${videoId}`;

const createScheduleYoutubeFavoriteId = () => `youtube-favorite-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const buildScheduleYoutubeLyricsQuery = (query: string) => {
  const normalizedQuery = query.trim();
  if (/(^|\s)(가사|lyrics?|lyric\s+video)(\s|$)/i.test(normalizedQuery)) {
    return normalizedQuery;
  }
  return `${normalizedQuery} 가사`;
};

const normalizeScheduleYoutubeUrls = (values: unknown) => {
  if (!Array.isArray(values)) return [];

  return values
    .map((value) => (typeof value === 'string' ? value : ''))
    .map((value) => extractYoutubeVideoId(value))
    .filter((videoId): videoId is string => videoId !== null)
    .map((videoId) => buildScheduleYoutubeWatchUrl(videoId));
};

const normalizeScheduleYoutubeFavorites = (values: unknown): ScheduleYoutubeFavorite[] => {
  if (!Array.isArray(values)) return [];

  return values.reduce<ScheduleYoutubeFavorite[]>((favorites, value, index) => {
    if (!value || typeof value !== 'object') return favorites;

    const favorite = value as Partial<ScheduleYoutubeFavorite>;
    const urls = normalizeScheduleYoutubeUrls(favorite.urls).slice(0, 1);
    if (urls.length === 0) return favorites;

    favorites.push({
      id:
        typeof favorite.id === 'string' && favorite.id.trim().length > 0
          ? favorite.id
          : `youtube-favorite-${index + 1}`,
      name:
        typeof favorite.name === 'string' && favorite.name.trim().length > 0
          ? favorite.name.trim()
          : `즐겨찾기 ${index + 1}`,
      urls,
      title: typeof favorite.title === 'string' ? favorite.title.trim() : undefined,
      channelTitle: typeof favorite.channelTitle === 'string' ? favorite.channelTitle.trim() : undefined,
      thumbnailUrl: typeof favorite.thumbnailUrl === 'string' ? favorite.thumbnailUrl.trim() : undefined,
    });
    return favorites;
  }, []);
};

const normalizeScheduleYoutubeMetadataMap = (value: unknown): Record<string, ScheduleYoutubeMetadata> => {
  if (!value || typeof value !== 'object') return {};

  return Object.entries(value as Record<string, unknown>).reduce<Record<string, ScheduleYoutubeMetadata>>(
    (metadataMap, [url, metadata]) => {
      if (!metadata || typeof metadata !== 'object') return metadataMap;

      const parsed = metadata as Partial<ScheduleYoutubeMetadata>;
      const title = typeof parsed.title === 'string' ? parsed.title.trim() : '';
      if (!title) return metadataMap;

      metadataMap[url] = {
        title,
        channelTitle: typeof parsed.channelTitle === 'string' ? parsed.channelTitle.trim() : '',
        thumbnailUrl: typeof parsed.thumbnailUrl === 'string' ? parsed.thumbnailUrl.trim() : '',
      };
      return metadataMap;
    },
    {},
  );
};

const getStoredScheduleYoutubeMetadataMap = () => {
  try {
    const savedMetadata = localStorage.getItem(SCHEDULE_YOUTUBE_METADATA_STORAGE_KEY);
    if (!savedMetadata) return {};
    return normalizeScheduleYoutubeMetadataMap(JSON.parse(savedMetadata));
  } catch {
    return {};
  }
};

const getStoredScheduleYoutubeUrls = () => {
  try {
    const savedUrls = localStorage.getItem(SCHEDULE_YOUTUBE_URLS_STORAGE_KEY);
    if (savedUrls) {
      const parsed = JSON.parse(savedUrls);
      if (Array.isArray(parsed)) {
        return normalizeScheduleYoutubeUrls(parsed);
      }
      if (typeof parsed === 'string') {
        return normalizeScheduleYoutubeUrls([parsed]);
      }
    }
  } catch {
    // Ignore malformed data and fall back to legacy storage.
  }

  try {
    return normalizeScheduleYoutubeUrls([
      localStorage.getItem(SCHEDULE_YOUTUBE_LEGACY_URL_STORAGE_KEY) || '',
    ]);
  } catch {
    return [];
  }
};

const mergeScheduleYoutubeUrls = (currentUrls: string[], nextUrls: string[]) => {
  const mergedUrls = [...currentUrls];
  const seenUrls = new Set(currentUrls);

  nextUrls.forEach((url) => {
    if (seenUrls.has(url)) return;
    seenUrls.add(url);
    mergedUrls.push(url);
  });

  return mergedUrls;
};

const loadYoutubeIframeApi = () => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube iframe API is unavailable on the server.'));
  }

  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (window.__schoolTimerYoutubeIframeApiPromise) {
    return window.__schoolTimerYoutubeIframeApiPromise;
  }

  window.__schoolTimerYoutubeIframeApiPromise = new Promise<YoutubeIframeApi>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${YOUTUBE_IFRAME_API_SRC}"]`);
    const previousReady = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      if (window.YT?.Player) {
        resolve(window.YT);
        return;
      }
      reject(new Error('YouTube iframe API loaded without a Player constructor.'));
    };

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = YOUTUBE_IFRAME_API_SRC;
      script.async = true;
      script.onerror = () => reject(new Error('Failed to load the YouTube iframe API.'));
      document.head.appendChild(script);
      return;
    }

    existingScript.addEventListener(
      'error',
      () => reject(new Error('Failed to load the YouTube iframe API.')),
      { once: true },
    );
  }).catch((error) => {
    window.__schoolTimerYoutubeIframeApiPromise = undefined;
    throw error;
  });

  return window.__schoolTimerYoutubeIframeApiPromise;
};

const getInitialScheduleYoutubeState = () => {
  const storedUrls = getStoredScheduleYoutubeUrls();
  return {
    appliedUrls: storedUrls,
    inputValue: '',
    isVisible: storedUrls.length > 0 ? getStoredScheduleYoutubeVisibility() : false,
  };
};

const parseHiddenDrawResultInput = (rawValue: string, minNumber: number, maxNumber: number) => {
  const trimmed = rawValue.trim();
  if (!trimmed) return [];

  return (trimmed.match(/\d{1,3}/g) ?? [])
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value))
    .map((value) => Math.trunc(value))
    .filter((value) => value >= minNumber && value <= maxNumber)
    .slice(0, SECRET_DRAW_MAX_LENGTH);
};

const isEditableShortcutTarget = (target: EventTarget | null) => {
  const element = target as HTMLElement | null;
  if (!element) return false;
  if (element.isContentEditable) return true;

  const tagName = element.tagName;
  return (
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' ||
    tagName === 'SELECT' ||
    tagName === 'BUTTON' ||
    tagName === 'A'
  );
};

const isTextEntryShortcutTarget = (target: EventTarget | null) => {
  const element = target as HTMLElement | null;
  if (!element) return false;
  if (element.isContentEditable) return true;

  const tagName = element.tagName;
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';
};

const isComposingKeyboardEvent = (event: KeyboardEvent | React.KeyboardEvent<HTMLElement>) => {
  const nativeEvent = 'nativeEvent' in event ? event.nativeEvent : event;
  return nativeEvent.isComposing;
};

const sanitizeMemoHtml = (value: unknown) => {
  if (typeof value !== 'string' || value.trim().length === 0) return '';

  const sourceRoot = document.createElement('div');
  sourceRoot.innerHTML = value;
  const sanitizedRoot = document.createElement('div');

  const sanitizeNode = (node: Node): Node[] => {
    if (node.nodeType === Node.TEXT_NODE) {
      return [document.createTextNode(node.textContent || '')];
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return [];
    }

    const element = node as HTMLElement;
    const tagName = element.tagName.toLowerCase();

    if (tagName === 'br') {
      return [document.createElement('br')];
    }

    if (tagName === 'div' || tagName === 'p') {
      const block = document.createElement('div');
      Array.from(element.childNodes).forEach((child) => {
        sanitizeNode(child).forEach((sanitizedChild) => block.appendChild(sanitizedChild));
      });
      if (!block.hasChildNodes()) {
        block.appendChild(document.createElement('br'));
      }
      return [block];
    }

    if (tagName === 'span' || tagName === 'font') {
      const colorOption = getMemoTextColorByValue(
        element.dataset.memoColor || element.style.color || element.getAttribute('color'),
      );
      const childContainer = document.createElement('div');
      Array.from(element.childNodes).forEach((child) => {
        sanitizeNode(child).forEach((sanitizedChild) => childContainer.appendChild(sanitizedChild));
      });
      const childNodes = Array.from(childContainer.childNodes);

      if (!colorOption) {
        return childNodes;
      }

      const span = document.createElement('span');
      span.dataset.memoColor = colorOption.id;
      span.style.color = colorOption.value;
      childNodes.forEach((child) => span.appendChild(child));
      return span.textContent || span.querySelector('br') ? [span] : [];
    }

    const fallbackContainer = document.createElement('div');
    Array.from(element.childNodes).forEach((child) => {
      sanitizeNode(child).forEach((sanitizedChild) => fallbackContainer.appendChild(sanitizedChild));
    });
    return Array.from(fallbackContainer.childNodes);
  };

  Array.from(sourceRoot.childNodes).forEach((child) => {
    sanitizeNode(child).forEach((sanitizedChild) => sanitizedRoot.appendChild(sanitizedChild));
  });

  return sanitizedRoot.innerHTML;
};

const getPlainTextFromMemoHtml = (value: string) => {
  if (!value) return '';

  const root = document.createElement('div');
  root.innerHTML = sanitizeMemoHtml(value);
  return (root.textContent || '').replace(/\u00a0/g, ' ').trim();
};

const getAdjustedScheduleDate = (timeMs: number, offsetSeconds: number) =>
  new Date(timeMs + clampScheduleClockOffsetSeconds(offsetSeconds) * 1000);

const getCurrentScheduleWeekday = (offsetSeconds: number) => {
  const currentDay = getAdjustedScheduleDate(getServerSyncedNow(), offsetSeconds).getDay();
  return WEEKDAYS.includes(currentDay) ? currentDay : WEEKDAYS[0];
};

const renderAnnouncementSafetySegments = (text: string, keyPrefix: string) => {
  const sourceText = text.length > 0 ? text : '\u200b';
  const segments: React.ReactNode[] = [];
  let searchStart = 0;
  let matchCount = 0;

  while (searchStart < sourceText.length) {
    const matchIndex = sourceText.indexOf(ANNOUNCEMENT_SAFETY_PHRASE, searchStart);
    if (matchIndex === -1) {
      segments.push(sourceText.slice(searchStart));
      break;
    }

    if (matchIndex > searchStart) {
      segments.push(sourceText.slice(searchStart, matchIndex));
    }

    segments.push(
      <span key={`${keyPrefix}-safety-${matchCount}`} className="announcement-note-highlight-safety">
        {ANNOUNCEMENT_SAFETY_PHRASE}
      </span>,
    );

    searchStart = matchIndex + ANNOUNCEMENT_SAFETY_PHRASE.length;
    matchCount += 1;
  }

  return segments;
};

const renderAnnouncementNoteLine = (
  text: string,
  keyPrefix: string,
  lineStart: number,
  highlightRanges: NoticeHighlightRange[] = [],
) => {
  const sourceText = text.length > 0 ? text : '\u200b';
  const ranges = highlightRanges
    .map((range) => ({
      ...range,
      start: Math.max(0, Math.min(sourceText.length, range.start - lineStart)),
      end: Math.max(0, Math.min(sourceText.length, range.end - lineStart)),
    }))
    .filter((range) => range.end > range.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  if (ranges.length === 0) {
    return renderAnnouncementSafetySegments(sourceText, keyPrefix);
  }

  const segments: React.ReactNode[] = [];
  let cursor = 0;

  ranges.forEach((range, index) => {
    if (range.start > cursor) {
      segments.push(...renderAnnouncementSafetySegments(sourceText.slice(cursor, range.start), `${keyPrefix}-plain-${index}`));
    }

    segments.push(
      <span
        key={`${keyPrefix}-highlight-${index}`}
        className={`announcement-note-highlight-text announcement-note-highlight-text-${range.color || NOTICE_HIGHLIGHT_COLORS[0].id}`}
      >
        {sourceText.slice(range.start, range.end)}
      </span>,
    );
    cursor = range.end;
  });

  if (cursor < sourceText.length) {
    segments.push(...renderAnnouncementSafetySegments(sourceText.slice(cursor), `${keyPrefix}-plain-end`));
  }

  return segments;
};

const renderAnnouncementNoteDisplay = (text: string, highlightRanges: NoticeHighlightRange[] = []) => {
  const lines = text.length > 0 ? text.split('\n') : [''];
  const isPlaceholderVisible = text.length === 0;
  let lineStart = 0;

  return lines.map((line, index) => {
    const currentLineStart = lineStart;
    lineStart += line.length + 1;

    return (
      <div key={`announcement-note-line-${index}`} className="announcement-note-display-line">
        <span className="announcement-note-display-marker">{index + 1}.</span>
        <span
          className={`announcement-note-display-line-text${isPlaceholderVisible ? ' announcement-note-display-line-text-placeholder' : ''}`}
        >
          {isPlaceholderVisible
            ? ANNOUNCEMENT_NOTE_PLACEHOLDER
            : renderAnnouncementNoteLine(
                line,
                `announcement-note-line-${index}`,
                currentLineStart,
                highlightRanges,
              )}
        </span>
      </div>
    );
  });
};

const getScheduleClockParts = (timeMs: number, offsetSeconds: number) => {
  const adjustedNow = getAdjustedScheduleDate(timeMs, offsetSeconds);
  return {
    dayOfWeek: adjustedNow.getDay(),
    currentMinutes: adjustedNow.getHours() * 60 + adjustedNow.getMinutes(),
    currentSeconds: adjustedNow.getSeconds(),
  };
};

const getSchedulePeriodNumber = (slot: Pick<ScheduleSlot, 'name' | 'type'>) => {
  if (slot.type !== 'class') return null;
  const match = slot.name.trim().match(/^(\d+)\s*교시$/);
  return match ? match[1] : null;
};

const getScheduleSlotSubject = (slot: Pick<ScheduleSlot, 'subject'>) =>
  typeof slot.subject === 'string' ? slot.subject.trim() : '';

const getScheduleSubjectKey = (slot: ScheduleSlot) => getSchedulePeriodNumber(slot) ?? slot.name.trim();

const isSubjectEditableClassSlot = (slot: ScheduleSlot) =>
  slot.type === 'class' && getSchedulePeriodNumber(slot) !== null;

const getWeekStartDate = (date: Date) => {
  const weekStart = new Date(date);
  weekStart.setHours(0, 0, 0, 0);
  const day = weekStart.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  weekStart.setDate(weekStart.getDate() + offset);
  return weekStart;
};

const formatDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getWeekKeyForDate = (date: Date) => formatDateKey(getWeekStartDate(date));

const getDefaultSubjectWeekKeyForDate = (date: Date) => {
  const targetDate = new Date(date);
  const day = targetDate.getDay();
  if (day === 0 || day === 6) {
    targetDate.setDate(targetDate.getDate() + 7);
  }
  return getWeekKeyForDate(targetDate);
};

const getWeekOfMonthByMonday = (weekStart: Date) => {
  const firstDayOfMonth = new Date(weekStart.getFullYear(), weekStart.getMonth(), 1);
  const firstMonday = getWeekStartDate(firstDayOfMonth);
  if (firstMonday.getMonth() !== weekStart.getMonth()) {
    firstMonday.setDate(firstMonday.getDate() + 7);
  }
  return Math.max(1, Math.floor((weekStart.getTime() - firstMonday.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1);
};

const getWeekOptionLabel = (weekKey: string) => {
  const weekStart = new Date(`${weekKey}T00:00:00`);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 4);
  const month = weekStart.getMonth() + 1;
  const weekOfMonth = getWeekOfMonthByMonday(weekStart);
  return `${weekStart.getFullYear()}년 ${month}월 ${weekOfMonth}주 (${month}/${weekStart.getDate()}-${weekEnd.getMonth() + 1}/${weekEnd.getDate()})`;
};

const buildSubjectWeekOptions = (centerDate: Date) => {
  const centerWeekStart = getWeekStartDate(centerDate);
  return SUBJECT_WEEK_CHOICES.map(({ offset, label }) => {
    const weekStart = new Date(centerWeekStart);
    weekStart.setDate(centerWeekStart.getDate() + offset * 7);
    const key = formatDateKey(weekStart);
    const dateLabel = getWeekOptionLabel(key);
    return { key, label: `${label} · ${dateLabel}`, dateLabel };
  });
};

const normalizeWeeklySubjects = (value: unknown): WeeklySubjectSchedule => {
  if (!value || typeof value !== 'object') return {};

  return Object.entries(value as Record<string, unknown>).reduce<WeeklySubjectSchedule>((weeks, [weekKey, weekValue]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(weekKey) || !weekValue || typeof weekValue !== 'object') return weeks;

    const normalizedDays = Object.entries(weekValue as Record<string, unknown>).reduce<Record<number, Record<string, string>>>(
      (days, [dayKey, dayValue]) => {
        const day = Number(dayKey);
        if (!WEEKDAYS.includes(day) || !dayValue || typeof dayValue !== 'object') return days;

        const normalizedSubjects = Object.entries(dayValue as Record<string, unknown>).reduce<Record<string, string>>(
          (subjects, [subjectKey, subjectValue]) => {
            const key = subjectKey.trim();
            const subject = typeof subjectValue === 'string' ? subjectValue.trim() : '';
            if (key.length > 0 && subject.length > 0 && subject !== SUBJECT_UNSET_LABEL) {
              subjects[key] = subject;
            }
            return subjects;
          },
          {},
        );

        if (Object.keys(normalizedSubjects).length > 0) {
          days[day] = normalizedSubjects;
        }
        return days;
      },
      {},
    );

    if (Object.keys(normalizedDays).length > 0) {
      weeks[weekKey] = normalizedDays;
    }
    return weeks;
  }, {});
};

const normalizeSubjectName = (value: unknown) => (
  typeof value === 'string'
    ? value.replace(/\s+/g, ' ').trim().slice(0, MAX_SUBJECT_NAME_LENGTH)
    : ''
);

const normalizeAssignedSubjectName = (value: unknown) => {
  const subject = normalizeSubjectName(value);
  return subject === SUBJECT_UNSET_LABEL ? '' : subject;
};

const getSubjectInputState = (value: string) => {
  const subject = normalizeAssignedSubjectName(value);
  if (!subject) return 'empty';
  return subject === '영어' || subject === '체육' ? 'sky' : 'configured';
};

const normalizeSubjectCatalog = (value: unknown, fallback: SubjectCatalog = DEFAULT_SUBJECT_CATALOG): SubjectCatalog => {
  if (!Array.isArray(value)) {
    return normalizeSubjectCatalog(fallback, []);
  }

  const subjects = value.reduce<SubjectCatalog>((items, item) => {
    const subject = normalizeSubjectName(item);
    if (subject.length > 0 && !items.includes(subject)) {
      items.push(subject);
    }
    return items;
  }, []);

  return subjects;
};

const getWeeklySubject = (
  weeklySubjects: WeeklySubjectSchedule,
  weekKey: string,
  day: number,
  slot: ScheduleSlot,
) => {
  if (!isSubjectEditableClassSlot(slot)) return '';
  const subjectKey = getScheduleSubjectKey(slot);
  return normalizeAssignedSubjectName(weeklySubjects[weekKey]?.[day]?.[subjectKey] ?? '');
};

const buildWeeklySubjectsFromSchedule = (
  schedule: WeeklySchedule,
  weekKey: string,
): WeeklySubjectSchedule => {
  const weekSubjects = WEEKDAYS.reduce<Record<number, Record<string, string>>>((days, day) => {
    const daySubjects = (schedule[day] || []).reduce<Record<string, string>>((subjects, slot) => {
      if (!isSubjectEditableClassSlot(slot)) return subjects;
      const subject = getScheduleSlotSubject(slot);
      if (subject.length > 0) {
        subjects[getScheduleSubjectKey(slot)] = subject;
      }
      return subjects;
    }, {});

    if (Object.keys(daySubjects).length > 0) {
      days[day] = daySubjects;
    }
    return days;
  }, {});

  return Object.keys(weekSubjects).length > 0 ? { [weekKey]: weekSubjects } : {};
};

const getScheduleSlotDisplayTitle = (slot: ScheduleSlot, subject = getScheduleSlotSubject(slot)) => {
  if (slot.type !== 'class') return slot.name;
  const periodNumber = getSchedulePeriodNumber(slot);
  const baseLabel = periodNumber ? `${periodNumber}교시` : slot.name;
  return subject ? `${baseLabel} ${subject}` : baseLabel;
};

const getScheduleSlotTimerLabel = (slot: ScheduleSlot, subject = getScheduleSlotSubject(slot)) => {
  if (slot.type !== 'class') return slot.name;
  return subject || slot.name;
};

const getNextClassPeriodName = (daySchedule: ScheduleSlot[]) => {
  const periodNumbers = daySchedule
    .filter((slot) => slot.type === 'class')
    .map((slot) => Number(getSchedulePeriodNumber(slot)))
    .filter((periodNumber) => Number.isFinite(periodNumber) && periodNumber > 0);
  const nextPeriodNumber = periodNumbers.length > 0 ? Math.max(...periodNumbers) + 1 : 1;
  return `${nextPeriodNumber}교시`;
};

const normalizeDaySchedule = (daySchedule: ScheduleSlot[]) => {
  const cloned = (daySchedule || []).map((slot) => ({ ...slot }));
  const morningSlots = cloned.filter(isMorningSlot);
  const morningSlot =
    morningSlots[0] || {
      id: createSlotId(),
      name: MORNING_ACTIVITY_LABEL,
      type: 'morning' as TimerType,
      start: 540 - MORNING_DEFAULT_DURATION,
      end: 540,
    };

  const others = cloned
    .filter((slot) => !isMorningSlot(slot))
    .map((slot) => {
      const fixedScheduleName = getFixedScheduleNameByType(slot.type);
      const fixedDuration = getFixedDurationByType(slot.type);
      if (fixedDuration !== null) {
        return {
          ...slot,
          name: fixedScheduleName ?? slot.name,
          end: slot.start + fixedDuration,
        };
      }
      if (slot.end <= slot.start) {
        return {
          ...slot,
          name: fixedScheduleName ?? slot.name,
          end: slot.start + 1,
        };
      }
      return fixedScheduleName ? { ...slot, name: fixedScheduleName } : slot;
    })
    .sort((a, b) => a.start - b.start);

  const ordered = [
    {
      ...morningSlot,
      id: morningSlot.id || createSlotId(),
      name: MORNING_ACTIVITY_LABEL,
      type: 'morning' as TimerType,
    },
    ...others,
  ];

  const normalized: ScheduleSlot[] = [];
  for (let i = 0; i < ordered.length; i += 1) {
    const slot = ordered[i];
    const fixedDuration = getFixedDurationByType(slot.type);
    const rawDuration = slot.end - slot.start;
    const fallbackDuration = rawDuration > 0 ? rawDuration : (slot.type === 'morning' ? MORNING_DEFAULT_DURATION : 1);
    const duration = Math.max(1, fixedDuration ?? fallbackDuration);

    const startFallback = slot.type === 'morning' ? 540 - MORNING_DEFAULT_DURATION : 540;
    const start = Math.max(0, Number.isFinite(slot.start) ? slot.start : startFallback);
    normalized.push({
      ...slot,
      subject: slot.type === 'class' ? getScheduleSlotSubject(slot) : '',
      start,
      end: start + duration,
    });
  }

  return normalized;
};

const normalizeWeeklySchedule = (schedule: WeeklySchedule): WeeklySchedule => {
  const normalized: WeeklySchedule = {};
  WEEKDAYS.forEach((day) => {
    const daySchedule = Array.isArray(schedule?.[day]) ? schedule[day] : [];
    normalized[day] = normalizeDaySchedule(daySchedule);
  });
  return normalized;
};
const defaultDailySchedule: ScheduleSlot[] = [
  { id: 'm0', name: MORNING_ACTIVITY_LABEL, type: 'morning', start: 525, end: 540 },
  { id: '1', name: '1교시', type: 'class', start: 540, end: 580 },
  { id: '2', name: '쉬는 시간', type: 'break', start: 580, end: 590 },
  { id: '3', name: '2교시', type: 'class', start: 590, end: 630 },
  { id: '4', name: '쉬는 시간', type: 'break', start: 630, end: 640 },
  { id: '5', name: '3교시', type: 'class', start: 640, end: 680 },
  { id: '6', name: '쉬는 시간', type: 'break', start: 680, end: 690 },
  { id: '7', name: '4교시', type: 'class', start: 690, end: 730 },
  { id: '8', name: '점심시간', type: 'lunch', start: 730, end: 780 },
  { id: '9', name: '5교시', type: 'class', start: 780, end: 820 },
  { id: '10', name: '쉬는 시간', type: 'break', start: 820, end: 830 },
  { id: '11', name: '6교시', type: 'class', start: 830, end: 870 },
];

const defaultWeeklySchedule: WeeklySchedule = normalizeWeeklySchedule({
  1: defaultDailySchedule.map((slot) => ({ ...slot, id: createSlotId() })),
  2: defaultDailySchedule.map((slot) => ({ ...slot, id: createSlotId() })),
  3: defaultDailySchedule.map((slot) => ({ ...slot, id: createSlotId() })),
  4: defaultDailySchedule.map((slot) => ({ ...slot, id: createSlotId() })),
  5: defaultDailySchedule.map((slot) => ({ ...slot, id: createSlotId() })),
});

const initialTeacherSettingsEditorScope = { studentNumber: 0, feature: 'teacher.settings.initial.editor', entityId: 'classroom' };

const loadInitialTeacherSettingsChanges = (): TeacherSettingChange[] => {
  const saved = teacherStorageDrafts.load(initialTeacherSettingsEditorScope)?.draft.payload;
  if (!isStorageRecord(saved) || !Array.isArray(saved.changes)) return [];
  return saved.changes.flatMap(change => isStorageRecord(change) && typeof change.field === 'string'
    && 'before' in change && 'after' in change
    ? [{ field: change.field, before: change.before, after: change.after }] : []);
};

const mergeInitialTeacherSettingsChanges = (
  previous: readonly TeacherSettingChange[], next: readonly TeacherSettingChange[],
): TeacherSettingChange[] => {
  const merged = new Map(previous.map(change => [change.field, change]));
  for (const change of next) {
    const before = merged.get(change.field);
    let after = change.after;
    if (before && change.field === 'auctionItems') {
      const initialItems = normalizeAuctionItems(change.before);
      const editedItems = normalizeAuctionItems(change.after).filter(item => (
        JSON.stringify(item) !== JSON.stringify(initialItems.find(initial => initial.id === item.id))
      ));
      const items = normalizeAuctionItems(before.after).map(item => editedItems.find(edited => edited.id === item.id) ?? item);
      after = [...items, ...editedItems.filter(item => !items.some(existing => existing.id === item.id))];
    }
    merged.set(change.field, { ...change, before: before ? before.before : change.before, after });
  }
  return [...merged.values()];
};

const normalizeSharedSchoolTimerSettings = (value: unknown): SharedSchoolTimerSettings | null => {
  if (!value || typeof value !== 'object') return null;

  const parsed = value as Partial<SharedSchoolTimerSettings>;
  const manualTimer =
    parsed.manualTimer && typeof parsed.manualTimer === 'object'
      ? (parsed.manualTimer as Partial<SharedSchoolTimerSettings['manualTimer']>)
      : {};
  const weeklySchedule = normalizeWeeklySchedule((parsed.weeklySchedule || defaultWeeklySchedule) as WeeklySchedule);
  const hasStoredWeeklySubjects = Object.prototype.hasOwnProperty.call(parsed, 'weeklySubjects');
  const weeklySubjects = normalizeWeeklySubjects(parsed.weeklySubjects);
  const subjectCatalog = normalizeSubjectCatalog(parsed.subjectCatalog);

  return {
    version: 1,
    weeklySchedule,
    weeklySubjects: hasStoredWeeklySubjects
      ? weeklySubjects
      : buildWeeklySubjectsFromSchedule(weeklySchedule, getWeekKeyForDate(new Date())),
    subjectCatalog,
    scheduleNotice: typeof parsed.scheduleNotice === 'string' ? parsed.scheduleNotice : '',
    scheduleNoticeHighlights: normalizeNoticeHighlightRanges(
      parsed.scheduleNoticeHighlights,
      typeof parsed.scheduleNotice === 'string' ? parsed.scheduleNotice : '',
    ),
    isNoticeEnabled: parsed.isNoticeEnabled === true,
    scheduleClockOffsetSeconds: clampScheduleClockOffsetSeconds(parsed.scheduleClockOffsetSeconds),
    scheduleYoutubeUrls: normalizeScheduleYoutubeUrls(parsed.scheduleYoutubeUrls),
    scheduleYoutubeFavorites: normalizeScheduleYoutubeFavorites(parsed.scheduleYoutubeFavorites),
    isScheduleYoutubeVisible: parsed.isScheduleYoutubeVisible === true,
    randomDraw: normalizeSavedRandomDrawState(parsed.randomDraw),
    manualTimer: {
      totalTime:
        typeof manualTimer.totalTime === 'number' && manualTimer.totalTime > 0
          ? Math.floor(manualTimer.totalTime)
          : DEFAULT_MANUAL_TIMER_STATE.totalTime,
      isVisible: manualTimer.isVisible === true,
    },
    currencyBalances: normalizeCurrencyBalances(parsed.currencyBalances),
    currencyHistory: normalizeCurrencyHistory(parsed.currencyHistory),
    auctionItems: normalizeAuctionItems(parsed.auctionItems),
    auctionBids: normalizeAuctionBids(parsed.auctionBids, AUCTION_ITEM_IDS),
    auctionBidHistory: normalizeAuctionBidHistory(parsed.auctionBidHistory, AUCTION_ITEM_IDS),
    auctionAwards: normalizeAuctionAwards(parsed.auctionAwards, AUCTION_ITEM_IDS),
    auctionMissions: normalizeAuctionMissions(parsed.auctionMissions),
    classroomRoleMission: normalizeClassroomRoleMissionSettings(parsed.classroomRoleMission),
    studentMissionVisibility: normalizeStudentMissionVisibility(parsed.studentMissionVisibility),
    classDonation: normalizeClassDonationSettings(parsed.classDonation),
    studentEmotionHistory: normalizeStudentEmotionHistory(parsed.studentEmotionHistory),
    studentPets: normalizeStudentPetStates(parsed.studentPets),
    studentLife: normalizeStudentLifeState(parsed.studentLife),
    dailyWriting: normalizeDailyWritingState(parsed.dailyWriting),
    bookstoreSettings: normalizeBookstoreSettings(parsed.bookstoreSettings),
    studentEconomy: normalizeStudentEconomyStates(parsed.studentEconomy),
    studentShopCatalog: normalizeStudentShopCatalog(parsed.studentShopCatalog),
    studentStockMarket: normalizeStudentStockMarket(parsed.studentStockMarket),
    classPrepRelease: parseClassPrepRelease(parsed.classPrepRelease),
    tournament: normalizeTournament(parsed.tournament),
  };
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

const hasBlankAuctionMissionDraft = (missions: AuctionMission[]) =>
  missions.some((mission) => mission.content.trim().length === 0);

const DAYS = ['\uC77C', '\uC6D4', '\uD654', '\uC218', '\uBAA9', '\uAE08', '\uD1A0'];
const ANNOUNCEMENT_STORAGE_KEY = 'school-announcements-v4';
const ANNOUNCEMENT_CLOSING_MESSAGE = '차 조심, 낯선 사람 조심!';
const ANNOUNCEMENT_WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
const MANUAL_TIMER_ALARM_VOLUME_MULTIPLIER = 2.8;
const CLASS_END_IMAGE_DURATION_SECONDS = 120;
const CLASS_END_IMAGE_MESSAGES = ['우유 가져가!', '우유 갖다 놔!'];

let announcementAudioContext: AudioContext | null = null;
let announcementAudioPreparePromise: Promise<AudioContext | null> | null = null;

const createAnnouncementId = () => `announcement-${Math.random().toString(36).slice(2, 11)}`;
const createEmptyAnnouncement = (): AnnouncementItem => ({ id: createAnnouncementId(), text: '' });

const getAnnouncementAudioContext = () => {
  try {
    const AudioContextConstructor = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextConstructor) return null;
    if (!announcementAudioContext) {
      announcementAudioContext = new AudioContextConstructor();
    }
    return announcementAudioContext;
  } catch {
    return null;
  }
};

const prepareAnnouncementAudio = () => {
  if (!announcementAudioPreparePromise) {
    announcementAudioPreparePromise = (async () => {
      try {
        const ctx = getAnnouncementAudioContext();
        if (!ctx) return null;

        if (ctx.state === 'suspended') {
          await ctx.resume();
        }

        return ctx;
      } catch {
        return null;
      } finally {
        announcementAudioPreparePromise = null;
      }
    })();
  }

  return announcementAudioPreparePromise;
};

const playAnnouncementSound = async (kind: 'pop' | 'tada') => {
  try {
    const ctx = await prepareAnnouncementAudio();
    if (!ctx) return;

    const playTone = (
      frequency: number,
      startOffset: number,
      duration: number,
      type: OscillatorType,
      volume: number,
    ) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = ctx.currentTime + startOffset;
      const endTime = startTime + duration;

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, startTime);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(120, frequency * 1.06), endTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(volume, startTime + duration * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

      oscillator.connect(gain);
      gain.connect(ctx.destination);

      oscillator.start(startTime);
      oscillator.stop(endTime + 0.02);
    };

    if (kind === 'pop') {
      playTone(720, 0, 0.08, 'triangle', 0.09);
      playTone(980, 0.03, 0.06, 'sine', 0.05);
      return;
    }

    playTone(660, 0, 0.08, 'triangle', 0.07);
    playTone(880, 0.08, 0.1, 'triangle', 0.08);
    playTone(1174, 0.2, 0.16, 'sine', 0.06);
  } catch {
    // Ignore browsers that block or do not support Web Audio.
  }
};

const formatAnnouncementDate = (date: Date) =>
  `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${ANNOUNCEMENT_WEEKDAYS[date.getDay()]}`;

const parseAnnouncementDate = (value: string) => {
  const trimmed = value.trim();
  const koreanMatch = trimmed.match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/);
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const parts = koreanMatch ?? isoMatch;

  if (!parts) return null;

  const year = Number(parts[1]);
  const month = Number(parts[2]);
  const day = Number(parts[3]);
  const parsed = new Date(year, month - 1, day);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
};

const normalizeAnnouncementDateText = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return formatAnnouncementDate(new Date());

  const parsed = parseAnnouncementDate(trimmed);
  return parsed ? formatAnnouncementDate(parsed) : trimmed;
};

const normalizeAnnouncementItems = (value: unknown): AnnouncementItem[] => {
  if (!Array.isArray(value)) return [createEmptyAnnouncement()];

  const normalized = value
    .map((item) => {
      if (typeof item === 'string') {
        return { id: createAnnouncementId(), text: item };
      }

      if (item && typeof item === 'object') {
        const nextItem = item as Partial<AnnouncementItem>;
        return {
          id:
            typeof nextItem.id === 'string' && nextItem.id.trim().length > 0
              ? nextItem.id
              : createAnnouncementId(),
          text: typeof nextItem.text === 'string' ? nextItem.text : '',
        };
      }

      return null;
    })
    .filter((item): item is AnnouncementItem => item !== null);

  return normalized.length > 0 ? normalized : [createEmptyAnnouncement()];
};

const getAnnouncementDateKey = (value: string) => {
  const parsed = parseAnnouncementDate(value) ?? new Date();
  const year = parsed.getFullYear().toString();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getAnnouncementAuctionDayIndex = (value: string) => {
  const day = (parseAnnouncementDate(value) ?? new Date()).getDay();
  if (day < 1 || day > AUCTION_WEEKDAY_LABELS.length) return null;
  return day - 1;
};

const formatAnnouncementUpdatedAt = (value?: string) => {
  if (!value) return '';

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';

  const hours = String(parsed.getHours()).padStart(2, '0');
  const minutes = String(parsed.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

const getTodayAnnouncementDateText = () => formatAnnouncementDate(new Date());
const getTodayAnnouncementDateKey = () => getAnnouncementDateKey(getTodayAnnouncementDateText());

function NotebookOverlayTimerBadge({
  liveTimer,
  captureStatic = false,
}: {
  liveTimer: AnnouncementOverlayTimerState;
  captureStatic?: boolean;
}) {
  const shouldShowLiveTimerSlotName =
    liveTimer.currentSlotName.length > 0 &&
    liveTimer.currentSlotName !== '일정 없음' &&
    liveTimer.currentSlotName.replace(/\s+/g, '') !== liveTimer.timerTypeLabel.replace(/\s+/g, '');
  const liveTimerBadgeLabel = shouldShowLiveTimerSlotName ? liveTimer.currentSlotName : liveTimer.timerTypeLabel;
  const liveTimerProgress = Math.max(0, Math.min(1, liveTimer.progress));
  const liveTimerRadius = 40;
  const liveTimerCircumference = 2 * Math.PI * liveTimerRadius;
  const liveTimerStrokeDashoffset = liveTimerCircumference * (1 - liveTimerProgress);
  const liveTimerStrokeColor =
    liveTimer.timerType === 'class'
      ? '#5C8D6D'
      : liveTimer.timerType === 'break'
        ? '#7AA160'
        : liveTimer.timerType === 'morning'
          ? '#D19A43'
          : liveTimer.timerType === 'lunch'
            ? '#C47A52'
            : '#B89E87';

  if (!liveTimer.isVisible) return null;

  return (
    <div
      className={`announcement-date-badge${captureStatic ? ' announcement-date-badge-static' : ''}`}
      aria-label={`${liveTimerBadgeLabel} ${liveTimer.timeText}`}
    >
      {!captureStatic ? (
        <svg viewBox="0 0 100 100" className="announcement-date-badge-ring" aria-hidden="true">
          <circle className="announcement-date-badge-track" cx="50" cy="50" r={liveTimerRadius} />
          <circle
            className="announcement-date-badge-fill"
            cx="50"
            cy="50"
            r={liveTimerRadius}
            stroke={liveTimerStrokeColor}
            strokeDasharray={liveTimerCircumference}
            strokeDashoffset={liveTimerStrokeDashoffset}
          />
        </svg>
      ) : null}
      <div className="announcement-date-badge-content">
        <span className="announcement-date-badge-icon">
          {liveTimer.timerType === 'break' ? (
            <Coffee size={15} strokeWidth={2.2} />
          ) : liveTimer.timerType === 'lunch' ? (
            <Utensils size={15} strokeWidth={2.2} />
          ) : liveTimer.timerType === 'class' || liveTimer.timerType === 'morning' ? (
            <CalendarClock size={15} strokeWidth={2.2} />
          ) : (
            <Timer size={15} strokeWidth={2.2} />
          )}
        </span>
        <span className="announcement-date-badge-time">{liveTimer.timeText}</span>
        <span className="announcement-date-badge-label">{liveTimerBadgeLabel}</span>
      </div>
    </div>
  );
}

const getAnnouncementTypography = (count: number) => {
  if (count <= 4) {
    return {
      listGap: 'gap-4',
      numberClass: 'text-[clamp(1.55rem,3.2vw,2.1rem)]',
      textClass: 'text-[clamp(1.28rem,2.45vw,1.72rem)] leading-[1.56]',
      inputClass: 'text-[clamp(1.16rem,2.2vw,1.5rem)]',
    };
  }

  if (count <= 6) {
    return {
      listGap: 'gap-3',
      numberClass: 'text-[clamp(1.42rem,2.9vw,1.9rem)]',
      textClass: 'text-[clamp(1.18rem,2.1vw,1.5rem)] leading-[1.54]',
      inputClass: 'text-[clamp(1.08rem,1.9vw,1.34rem)]',
    };
  }

  if (count <= 8) {
    return {
      listGap: 'gap-2.5',
      numberClass: 'text-[clamp(1.24rem,2.5vw,1.62rem)]',
      textClass: 'text-[clamp(1.05rem,1.85vw,1.28rem)] leading-[1.5]',
      inputClass: 'text-[clamp(1rem,1.7vw,1.18rem)]',
    };
  }

  return {
    listGap: 'gap-2',
    numberClass: 'text-[clamp(1.12rem,2.15vw,1.42rem)]',
    textClass: 'text-[clamp(0.96rem,1.55vw,1.1rem)] leading-[1.46]',
    inputClass: 'text-[clamp(0.92rem,1.45vw,1.04rem)]',
  };
};

const playAlarm = () => {
  void (async () => {
    try {
      const ctx = await prepareAnnouncementAudio();
      if (!ctx) return;

      const playBellLayer = (
        frequency: number,
        startTime: number,
        duration: number,
        type: OscillatorType,
        peakVolume: number,
        endFrequency = frequency,
      ) => {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        const sustainMidpoint = startTime + duration * 0.34;
        const endTime = startTime + duration;
        const adjustedPeakVolume = Math.min(peakVolume * MANUAL_TIMER_ALARM_VOLUME_MULTIPLIER, 0.35);

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, startTime);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(120, endFrequency), endTime);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(adjustedPeakVolume, startTime + Math.min(0.04, duration * 0.16));
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, adjustedPeakVolume * 0.42), sustainMidpoint);
        gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

        oscillator.connect(gain);
        gain.connect(ctx.destination);

        oscillator.start(startTime);
        oscillator.stop(endTime + 0.04);
      };

      const playBellStrike = (
        frequency: number,
        startOffset: number,
        duration: number,
        peakVolume: number,
      ) => {
        const startTime = ctx.currentTime + startOffset;

        // Stack a few bright bell partials so the finish sound carries longer and reads clearly.
        playBellLayer(frequency, startTime, duration, 'triangle', peakVolume, frequency * 1.016);
        playBellLayer(frequency * 2, startTime + 0.012, duration * 0.78, 'sine', peakVolume * 0.42, frequency * 2.012);
        playBellLayer(frequency * 0.5, startTime, duration * 0.96, 'sine', peakVolume * 0.22, frequency * 0.503);
      };

      playBellStrike(523.25, 0, 0.74, 0.09);
      playBellStrike(659.25, 0.5, 0.8, 0.1);
      playBellStrike(783.99, 1.02, 0.92, 0.11);
      playBellStrike(1046.5, 1.58, 1.52, 0.125);
      playBellStrike(523.25, 1.58, 1.22, 0.04);
    } catch (e) {
      console.error("Audio playback failed", e);
    }
  })();
};

const getInitialAppState = (): TimerAppState => {
  const saved =
    localStorage.getItem(TIMER_APP_STATE_STORAGE_KEY) ||
    localStorage.getItem(LEGACY_TIMER_APP_STATE_STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      const savedManual = parsed?.manual || {};
      const totalTime =
        typeof savedManual.totalTime === 'number' && savedManual.totalTime > 0
          ? Math.floor(savedManual.totalTime)
          : DEFAULT_MANUAL_TIMER_STATE.totalTime;
      let timeLeft =
        typeof savedManual.timeLeft === 'number' && savedManual.timeLeft >= 0
          ? Math.min(Math.floor(savedManual.timeLeft), totalTime)
          : totalTime;
      let endTime =
        typeof savedManual.endTime === 'number' && Number.isFinite(savedManual.endTime)
          ? savedManual.endTime
          : null;
      let isRunning = savedManual.isRunning === true && endTime !== null;

      if (isRunning && endTime !== null) {
        timeLeft = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
        if (timeLeft === 0) {
          isRunning = false;
          endTime = null;
        }
      } else {
        endTime = null;
      }

      return {
        manual: {
          totalTime,
          timeLeft,
          isRunning,
          endTime,
          isVisible:
            savedManual.isVisible === true ||
            parsed?.mode === 'manual' ||
            isRunning,
        },
      };
    } catch (e) {}
  }
  return {
    manual: DEFAULT_MANUAL_TIMER_STATE,
  };
};

const getStoredScheduleYoutubeFavorites = () => {
  try {
    const savedFavorites = localStorage.getItem(SCHEDULE_YOUTUBE_FAVORITES_STORAGE_KEY);
    if (!savedFavorites) return [];
    return normalizeScheduleYoutubeFavorites(JSON.parse(savedFavorites));
  } catch {
    return [];
  }
};

function AnnouncementNotebookOverlay({
  isOpen,
  onClose,
  liveTimer,
  auctionItems,
  auctionAwards,
  profileAssignments,
  awardableAuctionItems,
  auctionBids,
  onOpenAwardConfirm,
  onStartAwardQueue,
}: {
  isOpen: boolean;
  onClose: () => void;
  liveTimer: AnnouncementOverlayTimerState;
  auctionItems: AuctionItem[];
  auctionAwards: AuctionAwards;
  profileAssignments: FailureProfileAssignments;
  awardableAuctionItems: AuctionItem[];
  auctionBids: AuctionBids;
  onOpenAwardConfirm: (item: AuctionItem) => void;
  onStartAwardQueue: (items: AuctionItem[]) => void;
}) {
  const [dateText, setDateText] = useState(() => getTodayAnnouncementDateText());
  const [noteText, setNoteText] = useState('');
  const [hasHydrated, setHasHydrated] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isViewingHistoryRecord, setIsViewingHistoryRecord] = useState(false);
  const [isAwardQueueConfirmOpen, setIsAwardQueueConfirmOpen] = useState(false);
  const [announcementHistory, setAnnouncementHistory] = useState<AnnouncementNoteRecord[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [todayAnnouncementDateKey, setTodayAnnouncementDateKey] = useState(() => getTodayAnnouncementDateKey());
  const [noteHighlightRanges, setNoteHighlightRanges] = useState<NoticeHighlightRange[]>([]);
  const [pendingNoteHighlightRange, setPendingNoteHighlightRange] = useState<NoticeHighlightRange | null>(null);
  const [noteHighlightPopoverPosition, setNoteHighlightPopoverPosition] = useState({ x: 0, y: 0 });
  const [announcementSaveState, setAnnouncementSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>(
    isSupabaseSettingsEnabled ? 'idle' : 'saved',
  );
  const [remoteLoadedDateKey, setRemoteLoadedDateKey] = useState<string | null>(
    isSupabaseSettingsEnabled ? null : getTodayAnnouncementDateKey(),
  );
  const [isAwardMenuOpen, setIsAwardMenuOpen] = useState(false);

  const noteEditorRef = useRef<HTMLDivElement>(null);
  const notePaperBodyRef = useRef<HTMLDivElement>(null);
  const noteDisplayRef = useRef<HTMLDivElement>(null);
  const noteTextareaRef = useRef<HTMLTextAreaElement>(null);
  const announcementDialogRef = useRef<HTMLDivElement>(null);
  const announcementAwardConfirmRef = useRef<HTMLDivElement>(null);
  const announcementAwardTriggerRef = useRef<HTMLButtonElement>(null);
  const announcementAwardCancelRef = useRef<HTMLButtonElement>(null);
  const announcementHistoryTriggerRef = useRef<HTMLButtonElement>(null);
  const hasRestoredRef = useRef(false);
  const hasEditedNoteTextRef = useRef(false);
  const remoteLoadTokenRef = useRef(0);
  const remoteSaveTimeoutRef = useRef<number | null>(null);
  const [noteRuleGapPx, setNoteRuleGapPx] = useState(104);

  useModalFocus({
    dialogRef: announcementDialogRef,
    isOpen,
    onDismiss: onClose,
    initialFocusRef: noteTextareaRef,
    isDismissible: !isHistoryOpen && !isAwardQueueConfirmOpen,
  });

  useModalFocus({
    dialogRef: announcementAwardConfirmRef,
    isOpen: isOpen && isAwardQueueConfirmOpen,
    onDismiss: () => setIsAwardQueueConfirmOpen(false),
    initialFocusRef: announcementAwardCancelRef,
    returnFocusRef: announcementAwardTriggerRef,
  });

  useEffect(() => {
    if (!isOpen) setIsAwardQueueConfirmOpen(false);
  }, [isOpen]);

  useEffect(() => {
    if (hasRestoredRef.current) return;
    hasRestoredRef.current = true;

    try {
      localStorage.removeItem(ANNOUNCEMENT_STORAGE_KEY);
    } catch {
      // Ignore storage access errors.
    }

    try {
      const saved = sessionStorage.getItem(ANNOUNCEMENT_STORAGE_KEY);
      if (!saved) return;

      const parsed = JSON.parse(saved);
      const restoredDate =
        parsed && typeof parsed === 'object' && typeof parsed.date === 'string'
          ? normalizeAnnouncementDateText(parsed.date)
          : getTodayAnnouncementDateText();
      const restoredDateKey = getAnnouncementDateKey(restoredDate);
      if (restoredDateKey !== getTodayAnnouncementDateKey()) {
        sessionStorage.removeItem(ANNOUNCEMENT_STORAGE_KEY);
        return;
      }
      const restoredNote =
        parsed && typeof parsed === 'object' && typeof parsed.note === 'string'
          ? parsed.note
          : normalizeAnnouncementItems(parsed?.announcements)
              .map((announcement) => announcement.text.trimEnd())
              .filter((text) => text.length > 0)
              .join('\n');

      setDateText(restoredDate);
      setNoteText(restoredNote);
    } catch {
      // Ignore invalid session data and keep defaults.
    } finally {
      setHasHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const frame = window.requestAnimationFrame(() => {
      const textarea = noteTextareaRef.current;
      if (!textarea) return;

      textarea.focus();
      const cursorPosition = textarea.value.length;
      textarea.setSelectionRange(cursorPosition, cursorPosition);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    let frame = 0;
    const syncRuleGap = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const editor = noteEditorRef.current;
        if (!editor) return;

        const hardLineCount = Math.max(1, noteText.split('\n').length);
        const visibleLineTarget = Math.min(
          ANNOUNCEMENT_MAX_VISIBLE_LINES,
          Math.max(ANNOUNCEMENT_MIN_VISIBLE_LINES, hardLineCount + 1),
        );
        const nextGap = Math.max(ANNOUNCEMENT_MIN_RULE_GAP_PX, Math.round(editor.clientHeight / visibleLineTarget));
        setNoteRuleGapPx((previous) => (previous === nextGap ? previous : nextGap));
      });
    };

    syncRuleGap();

    const editor = noteEditorRef.current;
    if (!editor || typeof ResizeObserver === 'undefined') {
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new ResizeObserver(() => {
      syncRuleGap();
    });
    observer.observe(editor);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [isOpen, noteText]);

  const pagePaddingClass = 'p-2 sm:p-3 lg:px-4 lg:pb-4 lg:pt-3 xl:px-5 xl:pb-5 xl:pt-3';
  const paperTopClass = 'px-3 pb-2 pt-3 sm:px-5 sm:pb-3 sm:pt-4';
  const paperBodyClass = 'px-3 pb-3 pt-0 sm:px-5 sm:pb-4 sm:pt-0';
  const stageLayoutClass = 'h-full w-full max-w-[1160px] min-h-0 flex-col';
  const paperShellLayoutClass = 'flex min-h-0 flex-1 flex-col';
  const paperBodyLayoutClass = 'flex flex-1 min-h-0 flex-col';
  const paperBodyStyle = {
    '--announcement-rule-gap': `${noteRuleGapPx}px`,
    '--announcement-rule-offset': `${Math.round(noteRuleGapPx * -0.24)}px`,
    '--announcement-note-font-size': `${Math.max(30, Math.min(42, Math.round(noteRuleGapPx * 0.39)))}px`,
    '--announcement-note-gutter-width': `${Math.max(42, Math.round(noteRuleGapPx * 0.5))}px`,
    '--announcement-note-number-size': `${Math.max(24, Math.min(34, Math.round(noteRuleGapPx * 0.32)))}px`,
  } as React.CSSProperties;
  const currentAnnouncementDateKey = getAnnouncementDateKey(dateText);
  const saveStateLabel =
    announcementSaveState === 'saving'
      ? '저장 중'
      : announcementSaveState === 'error'
        ? '저장 실패'
        : '저장됨';
  const announcementAuctionDayIndex = getAnnouncementAuctionDayIndex(dateText);
  const announcementDayAwardableAuctionItems = announcementAuctionDayIndex === null
    ? []
    : awardableAuctionItems.filter((item) => item.dayIndex === announcementAuctionDayIndex);
  const hasAwardableAuctionItems = announcementDayAwardableAuctionItems.length > 0;
  const announcementDayAwardedAuctionItems = announcementAuctionDayIndex === null
    ? []
    : getAuctionAwardsForDay(auctionItems, auctionAwards, announcementAuctionDayIndex);

  const focusNoteTextarea = () => {
    const textarea = noteTextareaRef.current;
    if (!textarea) return;

    textarea.focus();
    const cursorPosition = textarea.value.length;
    textarea.setSelectionRange(cursorPosition, cursorPosition);
  };

  const handleNoteTextChange = (nextText: string) => {
    hasEditedNoteTextRef.current = true;
    setPendingNoteHighlightRange(null);
    setNoteText(nextText);
  };

  const syncNoteDisplayScroll = () => {
    const textarea = noteTextareaRef.current;
    const display = noteDisplayRef.current;
    const paperBody = notePaperBodyRef.current;
    if (!textarea || !display) return;

    display.scrollTop = textarea.scrollTop;
    display.scrollLeft = textarea.scrollLeft;
    paperBody?.style.setProperty('--announcement-note-scroll-y', `${textarea.scrollTop}px`);
  };

  const getNoteHighlightPopoverPosition = (selectionEnd: number) => {
    const textarea = noteTextareaRef.current;
    const editor = noteEditorRef.current;
    if (!textarea || !editor) return { x: 16, y: 16 };

    const computedStyle = window.getComputedStyle(textarea);
    const lineHeight = Number.parseFloat(computedStyle.lineHeight) || noteRuleGapPx;
    const fontSize = Number.parseFloat(computedStyle.fontSize) || 36;
    const paddingTop = Number.parseFloat(computedStyle.paddingTop) || 0;
    const paddingLeft = Number.parseFloat(computedStyle.paddingLeft) || 0;
    const textBeforeSelection = noteText.slice(0, selectionEnd);
    const linesBeforeSelection = textBeforeSelection.split('\n');
    const lineIndex = Math.max(0, linesBeforeSelection.length - 1);
    const lineText = linesBeforeSelection[lineIndex] || '';
    const estimatedTextX = Math.min(lineText.length * fontSize * 0.52, Math.max(0, editor.clientWidth - paddingLeft - 190));
    const x = Math.max(12, Math.min(editor.clientWidth - 168, paddingLeft + estimatedTextX - textarea.scrollLeft));
    const y = Math.max(
      12,
      Math.min(
        editor.clientHeight - 64,
        paddingTop + lineIndex * lineHeight + lineHeight * 0.56 - textarea.scrollTop,
      ),
    );

    return { x, y };
  };

  const applyNoteSelectionHighlight = () => {
    const textarea = noteTextareaRef.current;
    if (!textarea) return;

    const start = Math.min(textarea.selectionStart, textarea.selectionEnd);
    const end = Math.max(textarea.selectionStart, textarea.selectionEnd);
    if (end <= start) {
      setPendingNoteHighlightRange(null);
      return;
    }

    setNoteHighlightPopoverPosition(getNoteHighlightPopoverPosition(end));
    setPendingNoteHighlightRange({ start, end, color: NOTICE_HIGHLIGHT_COLORS[0].id });
  };

  const applyPendingNoteHighlight = () => {
    if (!pendingNoteHighlightRange) return;
    const selectionEnd = pendingNoteHighlightRange.end;

    setNoteHighlightRanges((previous) =>
      normalizeNoticeHighlightRanges(
        [...previous, { ...pendingNoteHighlightRange, color: NOTICE_HIGHLIGHT_COLORS[0].id }],
        noteText,
      ),
    );
    setPendingNoteHighlightRange(null);
    const textarea = noteTextareaRef.current;
    textarea?.focus();
    textarea?.setSelectionRange(selectionEnd, selectionEnd);
  };

  const cancelPendingNoteHighlight = () => {
    const selectionEnd = pendingNoteHighlightRange?.end ?? null;
    if (pendingNoteHighlightRange) {
      setNoteHighlightRanges((previous) =>
        removeNoticeHighlightRange(previous, pendingNoteHighlightRange, noteText),
      );
    }
    setPendingNoteHighlightRange(null);
    const textarea = noteTextareaRef.current;
    textarea?.focus();
    if (selectionEnd !== null) {
      textarea?.setSelectionRange(selectionEnd, selectionEnd);
    }
  };

  const insertSafetyPhrase = () => {
    const textarea = noteTextareaRef.current;
    const selectionStart = textarea?.selectionStart ?? noteText.length;
    const selectionEnd = textarea?.selectionEnd ?? noteText.length;
    const before = noteText.slice(0, selectionStart);
    const after = noteText.slice(selectionEnd);
    const nextText = `${before}${ANNOUNCEMENT_SAFETY_PHRASE}${after}`;
    const cursorPosition = before.length + ANNOUNCEMENT_SAFETY_PHRASE.length;

    hasEditedNoteTextRef.current = true;
    setNoteText(nextText);
    void playAnnouncementSound('pop');

    window.requestAnimationFrame(() => {
      const nextTextarea = noteTextareaRef.current;
      if (!nextTextarea) return;

      nextTextarea.focus();
      nextTextarea.setSelectionRange(cursorPosition, cursorPosition);
      syncNoteDisplayScroll();
    });
  };

  const insertNoteLineBreak = () => {
    const textarea = noteTextareaRef.current;
    const selectionStart = textarea?.selectionStart ?? noteText.length;
    const selectionEnd = textarea?.selectionEnd ?? noteText.length;
    const nextText = `${noteText.slice(0, selectionStart)}\n${noteText.slice(selectionEnd)}`;
    const cursorPosition = selectionStart + 1;

    hasEditedNoteTextRef.current = true;
    setNoteText(nextText);

    window.requestAnimationFrame(() => {
      const nextTextarea = noteTextareaRef.current;
      if (!nextTextarea) return;

      nextTextarea.focus();
      nextTextarea.setSelectionRange(cursorPosition, cursorPosition);
      syncNoteDisplayScroll();
    });
  };

  const handleNoteTextareaKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;

    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      insertSafetyPhrase();
      return;
    }

    if (event.key !== 'Enter') return;

    event.preventDefault();
    insertNoteLineBreak();
  };

  const persistAnnouncementNote = (nextDate: string, nextNote: string) => {
    try {
      sessionStorage.setItem(
        ANNOUNCEMENT_STORAGE_KEY,
        JSON.stringify({
          date: nextDate,
          note: nextNote,
        }),
      );
    } catch {
      // Ignore session storage write errors.
    }
  };

  const refreshAnnouncementHistory = async () => {
    if (!isSupabaseSettingsEnabled) return;

    setIsHistoryLoading(true);
    try {
      setAnnouncementHistory(await loadAnnouncementNoteHistory());
    } catch (error) {
      console.error('Failed to load announcement note history from Supabase.', error);
    } finally {
      setIsHistoryLoading(false);
    }
  };

  const openAnnouncementHistory = () => {
    setIsHistoryOpen(true);
    setIsAwardMenuOpen(false);
    void refreshAnnouncementHistory();
    void playAnnouncementSound('pop');
  };

  const openAwardConfirmFromAnnouncement = (item: AuctionItem) => {
    setIsAwardMenuOpen(false);
    onOpenAwardConfirm(item);
  };

  const startAnnouncementDayAwards = () => {
    if (!isAwardQueueConfirmOpen) return;
    setIsAwardQueueConfirmOpen(false);
    if (announcementDayAwardableAuctionItems.length === 0) {
      setIsAwardMenuOpen(false);
      return;
    }

    setIsAwardMenuOpen(false);
    onStartAwardQueue(announcementDayAwardableAuctionItems);
  };

  const selectAnnouncementHistoryRecord = (record: AnnouncementNoteRecord) => {
    const nextDateText = normalizeAnnouncementDateText(record.date_text || record.date_key);
    hasEditedNoteTextRef.current = false;
    setDateText(nextDateText);
    setNoteText(record.note);
    setRemoteLoadedDateKey(record.date_key);
    setIsViewingHistoryRecord(true);
    setIsHistoryOpen(false);
    setAnnouncementSaveState('saved');
    void playAnnouncementSound('pop');

    window.requestAnimationFrame(() => {
      focusNoteTextarea();
      syncNoteDisplayScroll();
    });
  };

  useEffect(() => {
    if (!hasHydrated) return;
    persistAnnouncementNote(dateText, noteText);
  }, [dateText, hasHydrated, noteText]);

  useEffect(() => {
    if (!hasHydrated) return;

    try {
      const savedHighlights = localStorage.getItem(getAnnouncementNoteHighlightStorageKey(currentAnnouncementDateKey));
      setNoteHighlightRanges(normalizeNoticeHighlightRanges(JSON.parse(savedHighlights || '[]'), noteText));
    } catch {
      setNoteHighlightRanges([]);
    }
    setPendingNoteHighlightRange(null);
  }, [currentAnnouncementDateKey, hasHydrated]);

  useEffect(() => {
    setNoteHighlightRanges((previous) => {
      const normalized = normalizeNoticeHighlightRanges(previous, noteText);
      return JSON.stringify(previous) === JSON.stringify(normalized) ? previous : normalized;
    });
  }, [noteText]);

  useEffect(() => {
    if (!hasHydrated) return;

    try {
      const normalized = normalizeNoticeHighlightRanges(noteHighlightRanges, noteText);
      localStorage.setItem(
        getAnnouncementNoteHighlightStorageKey(currentAnnouncementDateKey),
        JSON.stringify(normalized),
      );
    } catch {
      // Ignore local storage write errors.
    }
  }, [currentAnnouncementDateKey, hasHydrated, noteHighlightRanges, noteText]);

  useEffect(() => {
    const updateTodayKey = () => {
      const nextTodayKey = getTodayAnnouncementDateKey();
      setTodayAnnouncementDateKey((previous) => (previous === nextTodayKey ? previous : nextTodayKey));
    };

    updateTodayKey();
    const intervalId = window.setInterval(updateTodayKey, 30000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!isOpen || isViewingHistoryRecord) return;
    if (currentAnnouncementDateKey === todayAnnouncementDateKey) return;

    setDateText(getTodayAnnouncementDateText());
    hasEditedNoteTextRef.current = false;
    setNoteText('');
    setRemoteLoadedDateKey(isSupabaseSettingsEnabled ? null : todayAnnouncementDateKey);
    setAnnouncementSaveState(isSupabaseSettingsEnabled ? 'idle' : 'saved');

    try {
      sessionStorage.removeItem(ANNOUNCEMENT_STORAGE_KEY);
    } catch {
      // Ignore session storage errors.
    }
  }, [currentAnnouncementDateKey, isOpen, isViewingHistoryRecord, todayAnnouncementDateKey]);

  useEffect(() => {
    if (!isOpen || !hasHydrated || !isSupabaseSettingsEnabled) return;

    const dateKey = getAnnouncementDateKey(dateText);
    if (remoteLoadedDateKey === dateKey) return;

    const loadToken = remoteLoadTokenRef.current + 1;
    remoteLoadTokenRef.current = loadToken;
    setAnnouncementSaveState('idle');

    void loadAnnouncementNote(dateKey)
      .then((record) => {
        if (remoteLoadTokenRef.current !== loadToken) return;

        if (record) {
          const nextDateText = normalizeAnnouncementDateText(record.date_text || record.date_key);
          setDateText(nextDateText);
          if (!hasEditedNoteTextRef.current) {
            setNoteText(record.note);
          }
        }

        setRemoteLoadedDateKey(dateKey);
        setAnnouncementSaveState('saved');
      })
      .catch((error) => {
        if (remoteLoadTokenRef.current !== loadToken) return;
        console.error('Failed to load announcement note from Supabase.', error);
        setRemoteLoadedDateKey(dateKey);
        setAnnouncementSaveState('error');
      });
  }, [dateText, hasHydrated, isOpen, remoteLoadedDateKey]);

  useEffect(() => {
    if (!hasHydrated || !isSupabaseSettingsEnabled) return;
    if (remoteLoadedDateKey !== currentAnnouncementDateKey) return;

    if (noteText.trim().length === 0) {
      setAnnouncementSaveState('saved');
      return;
    }

    if (remoteSaveTimeoutRef.current !== null) {
      window.clearTimeout(remoteSaveTimeoutRef.current);
    }

    setAnnouncementSaveState('saving');
    remoteSaveTimeoutRef.current = window.setTimeout(() => {
      remoteSaveTimeoutRef.current = null;
      void saveAnnouncementNote({
        date_key: currentAnnouncementDateKey,
        date_text: normalizeAnnouncementDateText(dateText),
        note: noteText,
      })
        .then(() => {
          setAnnouncementSaveState('saved');
          if (isHistoryOpen) {
            void refreshAnnouncementHistory();
          }
        })
        .catch((error) => {
          console.error('Failed to save announcement note to Supabase.', error);
          setAnnouncementSaveState('error');
        });
    }, 700);

    return () => {
      if (remoteSaveTimeoutRef.current !== null) {
        window.clearTimeout(remoteSaveTimeoutRef.current);
        remoteSaveTimeoutRef.current = null;
      }
    };
  }, [currentAnnouncementDateKey, dateText, hasHydrated, isHistoryOpen, noteText, remoteLoadedDateKey]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      syncNoteDisplayScroll();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, noteRuleGapPx, noteText]);

  useEffect(() => {
    if (!isOpen) return;

    const handleAnnouncementShortcuts = (event: KeyboardEvent) => {
      if (isComposingKeyboardEvent(event)) return;
      if (event.key !== 'Escape' || !isHistoryOpen) return;

      event.preventDefault();
      event.stopPropagation();
      setIsHistoryOpen(false);
      announcementHistoryTriggerRef.current?.focus({ preventScroll: true });
    };

    window.addEventListener('keydown', handleAnnouncementShortcuts);
    return () => window.removeEventListener('keydown', handleAnnouncementShortcuts);
  }, [isHistoryOpen, isOpen]);

  useEffect(() => {
    if (!isOpen || awardableAuctionItems.length === 0) {
      setIsAwardMenuOpen(false);
      setIsAwardQueueConfirmOpen(false);
    }
  }, [awardableAuctionItems.length, isOpen]);

  const handleClose = () => {
    void playAnnouncementSound('pop');
    setIsViewingHistoryRecord(false);
    setIsHistoryOpen(false);
    setIsAwardMenuOpen(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="announcement-overlay fixed inset-0 z-[60] p-2 sm:p-3 md:p-5">
      <div
        ref={announcementDialogRef}
        className="apple-material-layer announcement-shell mascot-shell app-tone-calm relative mx-auto flex h-[calc(100dvh-1.5rem)] w-full max-w-[1220px] flex-col overflow-hidden rounded-[2rem] md:rounded-[3rem]"
        role="dialog"
        aria-modal={isAwardQueueConfirmOpen ? undefined : 'true'}
        aria-label="알림장"
        tabIndex={-1}
      >
        <div aria-hidden="true" className="mascot-orb mascot-orb-one" />
        <div aria-hidden="true" className="mascot-orb mascot-orb-two" />
        <div aria-hidden="true" className="mascot-leaf mascot-leaf-one" />
        <div aria-hidden="true" className="mascot-leaf mascot-leaf-two" />

        <div className={`announcement-page flex min-h-0 flex-1 flex-col overflow-hidden ${pagePaddingClass}`}>
          <div className={`announcement-stage mx-auto flex ${stageLayoutClass}${announcementDayAwardedAuctionItems.length > 0 ? ' announcement-stage-with-awards' : ''}`}>
            <div className={`announcement-paper paper-card relative ${paperShellLayoutClass} overflow-hidden rounded-[2.6rem] border-2 border-[var(--teacher-border)] bg-[#fffcf8]`}>
              <div className="announcement-paper-top announcement-paper-top-clean shrink-0 border-b border-[#EADFD1] px-3 py-3 sm:px-5 md:px-6 md:py-4">
                <div className="announcement-date-row announcement-date-row-clean">
                  <NotebookOverlayTimerBadge liveTimer={liveTimer} />
                  <div className="announcement-date-field">
                  <input
                    value={dateText}
                    onChange={(event) => {
                      setIsViewingHistoryRecord(false);
                      setDateText(event.target.value);
                    }}
                    onBlur={() => {
                      setIsViewingHistoryRecord(false);
                      setDateText((prev) => normalizeAnnouncementDateText(prev));
                    }}
                    onKeyDown={(event) => {
                      if (isComposingKeyboardEvent(event)) return;
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        setIsViewingHistoryRecord(false);
                        setDateText((prev) => normalizeAnnouncementDateText(prev));
                        focusNoteTextarea();
                      }
                      if (event.key === 'ArrowDown') {
                        event.preventDefault();
                        focusNoteTextarea();
                      }
                    }}
                    placeholder="2026년 3월 17일"
                    className="announcement-date-input announcement-date-input-clean"
                    type="text"
                  />
                    <span
                      data-capture-exclude="true"
                      role="status"
                      aria-label={saveStateLabel}
                      title={saveStateLabel}
                      className={`announcement-save-badge rounded-full ${
                        announcementSaveState === 'error'
                          ? 'bg-[#C43832]'
                          : announcementSaveState === 'saving'
                            ? 'bg-[#C18A12]'
                            : 'bg-[#007A57]'
                      }`}
                    />
                  </div>
                  <div className="announcement-date-actions announcement-date-actions-clean" data-capture-exclude="true">
                    <button
                      ref={announcementHistoryTriggerRef}
                      onClick={openAnnouncementHistory}
                      className="announcement-date-action-history announcement-chip-button announcement-action-button inline-flex items-center justify-center rounded-full border border-[#dcc7ae] text-[var(--teacher-text-secondary)]"
                      type="button"
                      title="알림장 기록"
                      aria-label="알림장 기록"
                    >
                      <BookOpen size={18} />
                    </button>
                    <button
                      onClick={handleClose}
                      className="announcement-close-button announcement-close-button-clean"
                      type="button"
                      title="돌아가기"
                      aria-label="돌아가기"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={notePaperBodyRef}
                className={`announcement-paper-body relative ${paperBodyLayoutClass} ${paperBodyClass}`}
                style={paperBodyStyle}
              >
                <div className="announcement-hole-column absolute bottom-4 left-4 top-4 hidden flex-col justify-between sm:flex">
                  {Array.from({ length: 10 }).map((_, index) => (
                    <span key={index} className="announcement-hole h-5 w-5 rounded-full border border-[#e8e0d5] bg-[#fffdf9]" />
                  ))}
                </div>
                <div className="announcement-paper-spine absolute bottom-4 left-[2.2rem] top-4 hidden w-px bg-[#E6D5C9] sm:block" />

                <div
                  ref={noteEditorRef}
                  className="announcement-note-editor absolute inset-x-4 bottom-4 top-0 sm:bottom-5 sm:left-[4.7rem] sm:right-6"
                >
                  <div ref={noteDisplayRef} aria-hidden="true" className="announcement-note-display" lang="ko">
                    <div className="announcement-note-display-content">
                      {renderAnnouncementNoteDisplay(
                        noteText,
                        normalizeNoticeHighlightRanges(noteHighlightRanges, noteText),
                      )}
                    </div>
                  </div>
                  <textarea
                    ref={noteTextareaRef}
                    value={noteText}
                    onChange={(event) => handleNoteTextChange(event.target.value)}
                    onKeyDown={handleNoteTextareaKeyDown}
                    onKeyUp={(event) => {
                      if (!event.nativeEvent.isComposing) {
                        applyNoteSelectionHighlight();
                      }
                    }}
                    onMouseUp={applyNoteSelectionHighlight}
                    onTouchEnd={applyNoteSelectionHighlight}
                    onScroll={syncNoteDisplayScroll}
                    className="announcement-note-textarea"
                    placeholder={ANNOUNCEMENT_NOTE_PLACEHOLDER}
                    spellCheck={false}
                    lang="ko"
                  />
                  {pendingNoteHighlightRange ? (
                    <div
                      className="announcement-note-highlight-popover absolute z-[5] inline-flex items-center gap-2 rounded-full border bg-white/95 p-2 shadow-[0_12px_22px_rgba(56,37,26,0.16)] backdrop-blur"
                      style={{
                        left: noteHighlightPopoverPosition.x,
                        top: noteHighlightPopoverPosition.y,
                      }}
                      data-capture-exclude="true"
                    >
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={applyPendingNoteHighlight}
                        className="announcement-note-highlight-apply-button rounded-full px-4 py-2 text-[0.95rem] font-extrabold text-white"
                      >
                        강조
                      </button>
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={cancelPendingNoteHighlight}
                        className="rounded-full px-3 py-2 text-[0.95rem] font-extrabold text-[#3b241d] transition-colors hover:bg-[#f6eee8]"
                      >
                        취소
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
                    {announcementDayAwardedAuctionItems.length > 0 ? (
                      <div aria-label="오늘 낙찰" className="announcement-award-sidebar pointer-events-auto rounded-[1rem] border border-[var(--teacher-border)] bg-white/95 p-3 shadow-[0_8px_18px_rgba(31,24,18,0.1)]" data-capture-exclude="true">
                        <div className="announcement-award-list gap-2 overflow-y-auto" tabIndex={0} role="region" aria-label="오늘 낙찰 목록">
                          {announcementDayAwardedAuctionItems.map(({ item, award }) => (
                            <div
                              key={award.itemId}
                              className="announcement-award-row rounded-[0.65rem] bg-[#F5FAF7] font-black text-[#46534B]"
                            >
                              <span className="announcement-award-name" title={getAuctionItemDisplayName(item.name, item.dayIndex)}>{getAuctionItemDisplayName(item.name, item.dayIndex)}</span>
                              <div className="announcement-award-student">
                                <img
                                  src={getFailureProfileImage(award.winner, profileAssignments)}
                                  alt={`${award.winner}번 학생 프로필`}
                                  width={40}
                                  height={40}
                                  className="h-10 w-10 shrink-0 rounded-full bg-white object-contain"
                                  onError={(event) => {
                                    if (event.currentTarget.getAttribute('src') !== FAILURE_EMPTY_PROFILE_IMAGE) {
                                      event.currentTarget.src = FAILURE_EMPTY_PROFILE_IMAGE;
                                    }
                                  }}
                                />
                                <span className="announcement-award-result text-[var(--teacher-accent)]">
                                  <span>{award.winner}번</span>
                                  <span>{formatCurrency(award.amount)}</span>
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  <div className="announcement-note-inline-tools gap-2" data-capture-exclude="true">
                    {isAwardQueueConfirmOpen ? (
                      <div
                        className="pointer-events-auto fixed inset-0 z-[70] flex items-center justify-center bg-black/30 px-4"
                        role="presentation"
                        onClick={() => setIsAwardQueueConfirmOpen(false)}
                      >
                        <div
                          className="apple-material-layer w-full max-w-[24rem] rounded-[1.35rem] border-2 border-[var(--teacher-border-strong)] bg-white px-5 py-4 text-center shadow-[0_24px_60px_rgba(31,24,18,0.24)]"
                          ref={announcementAwardConfirmRef}
                          role="dialog"
                          aria-modal="true"
                          aria-labelledby="announcement-award-confirm-title"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <h3 id="announcement-award-confirm-title" className="section-title text-[1.35rem] font-extrabold text-[#2F241D]">
                            낙찰 처리할까요?
                          </h3>
                          <p className="mt-2 text-[0.95rem] font-extrabold leading-6 text-[var(--teacher-text-secondary)]">
                            {announcementDayAwardableAuctionItems.length}개 물품의 최고 입찰자를 확정하고 낙찰가를 차감합니다.
                          </p>
                          <div className="mt-4 grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setIsAwardQueueConfirmOpen(false)}
                              ref={announcementAwardCancelRef}
                              className="inline-flex h-11 items-center justify-center rounded-[0.85rem] border-2 border-[var(--teacher-border)] bg-white px-4 text-[0.95rem] font-extrabold text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)]"
                            >
                              취소
                            </button>
                            <button
                              type="button"
                              onClick={startAnnouncementDayAwards}
                              disabled={!hasAwardableAuctionItems}
                              className="inline-flex h-11 items-center justify-center rounded-[0.85rem] bg-[var(--teacher-accent)] px-4 text-[0.95rem] font-extrabold text-white transition-colors hover:bg-[#005336]"
                            >
                              낙찰 시작
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : null}
                    {isAwardMenuOpen ? (
                      <div
                        className="pointer-events-auto absolute bottom-[4.2rem] right-0 z-[6] w-[min(21rem,calc(100vw-2.4rem))] rounded-[1.2rem] border border-[var(--teacher-border)] bg-white/95 p-2.5 shadow-[0_18px_34px_rgba(31,24,18,0.18)] backdrop-blur"
                        role="menu"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2 px-1">
                          <span className="section-title text-[0.9rem] font-black text-[var(--teacher-accent)]">낙찰 대기</span>
                          <span className="shrink-0 rounded-full bg-[#EEF7F2] px-2 py-1 text-[0.72rem] font-black text-[#00754A]">
                            {announcementDayAwardableAuctionItems.length}개
                          </span>
                        </div>
                        <div className="custom-scrollbar grid max-h-[15rem] gap-1.5 overflow-y-auto pr-0.5">
                          {announcementDayAwardableAuctionItems.map((item) => {
                            const currentBid = auctionBids[item.id] ?? { amount: 0, bidder: null };
                            const weekdayLabel = AUCTION_WEEKDAY_LABELS[item.dayIndex] ?? `${item.dayIndex + 1}`;
                            const itemDisplayName = getAuctionItemDisplayName(item.name, item.dayIndex);

                            return (
                              <button
                                key={item.id}
                                type="button"
                                role="menuitem"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => openAwardConfirmFromAnnouncement(item)}
                                className="flex min-h-[3.75rem] w-full items-center justify-between gap-2 rounded-[0.95rem] border border-[#DCEBE4] bg-[#FCFFFC] px-3 py-2 text-left transition-colors hover:border-[var(--teacher-border-strong)] hover:bg-[#F3FAF6]"
                              >
                                <span className="min-w-0">
                                  <span className="block truncate text-[0.95rem] font-black text-[#243832]">
                                    {itemDisplayName}
                                  </span>
                                  <span className="mt-1 block text-[0.74rem] font-extrabold text-[#6E8078]">
                                    {weekdayLabel}요일
                                  </span>
                                </span>
                                <span className="flex shrink-0 items-center gap-1.5">
                                  <span
                                    className="inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-[0.74rem] font-black text-white"
                                    style={getStudentLabelStyle(currentBid.bidder ?? 0)}
                                  >
                                    {currentBid.bidder ?? '-'}번
                                  </span>
                                  <span className="rounded-full border border-[#CDE8DD] bg-white px-2.5 py-1 text-[0.78rem] font-black text-[#00754A]">
                                    {formatCurrency(currentBid.amount)}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                    <button
                      ref={announcementAwardTriggerRef}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => setIsAwardQueueConfirmOpen(true)}
                      disabled={!hasAwardableAuctionItems}
                      className={`announcement-note-inline-action announcement-chip-button inline-flex h-[3.35rem] w-[3.35rem] items-center justify-center rounded-full border ${
                        hasAwardableAuctionItems
                          ? 'border-[#00754A] bg-[#00754A] text-white'
                          : 'border-[#D9E4DE] text-[#8A7A6B]'
                      }`}
                      style={hasAwardableAuctionItems ? { background: '#00754A', borderColor: '#00754A', color: '#FFFFFF' } : undefined}
                      type="button"
                      title={hasAwardableAuctionItems ? '해당 날짜 낙찰 발표' : '해당 날짜 낙찰 대기 물품 없음'}
                      aria-label={hasAwardableAuctionItems ? '해당 날짜 낙찰 발표' : '해당 날짜 낙찰 대기 물품 없음'}
                    >
                      <Trophy size={20} aria-hidden="true" />
                    </button>
                    <button
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={insertSafetyPhrase}
                      className="announcement-note-inline-action announcement-chip-button inline-flex h-[3.35rem] w-[3.35rem] items-center justify-center rounded-full border border-[#dcc7ae] text-[var(--teacher-text-secondary)]"
                      type="button"
                      title={ANNOUNCEMENT_SAFETY_PHRASE}
                      aria-label={`${ANNOUNCEMENT_SAFETY_PHRASE} 자동 입력`}
                    >
                      <Sparkles size={18} className="text-[#A67C52]" />
                    </button>
                  </div>
          </div>
        </div>
        {isHistoryOpen ? (
          <div className="announcement-history-overlay absolute inset-0 z-40 flex justify-end bg-black/25 p-2 backdrop-blur-sm sm:p-4" data-capture-exclude="true">
            <aside className="announcement-history-panel flex h-full w-full max-w-[38rem] flex-col overflow-hidden rounded-[1.5rem] border border-[var(--teacher-border)] bg-[#FCFFFC] shadow-2xl">
              <div className="announcement-history-header flex shrink-0 items-center justify-between border-b border-[var(--teacher-border)] px-5 py-4">
                <div>
                  <h3 className="announcement-history-title section-title text-xl font-extrabold text-[var(--teacher-accent)]">알림장 기록</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsHistoryOpen(false);
                    void playAnnouncementSound('pop');
                    window.requestAnimationFrame(() => announcementHistoryTriggerRef.current?.focus({ preventScroll: true }));
                  }}
                  className="icon-button rounded-full p-2 text-[var(--teacher-text-secondary)]/70 transition-colors hover:bg-[#F7F0E7] hover:text-[var(--teacher-text-secondary)]"
                  title="기록 닫기"
                  aria-label="기록 닫기"
                >
                  <X size={22} />
                </button>
              </div>

              <div className="custom-scrollbar flex-1 overflow-y-auto p-4 sm:p-5">
                {isHistoryLoading ? (
                  <div className="flex min-h-[14rem] items-center justify-center rounded-[1.5rem] border border-dashed border-[var(--teacher-border)] bg-white/70 text-center text-sm font-extrabold text-[var(--teacher-text-secondary)]/65">
                    불러오는 중
                  </div>
                ) : announcementHistory.length > 0 ? (
                  <div className="space-y-4">
                    {announcementHistory.map((record) => {
                      const isCurrentRecord = record.date_key === currentAnnouncementDateKey;
                      const notePreview = record.note.trim();
                      const updatedAt = formatAnnouncementUpdatedAt(record.updated_at);

                      return (
                        <button
                          key={record.date_key}
                          type="button"
                          onClick={() => selectAnnouncementHistoryRecord(record)}
                          className={`announcement-history-card block w-full rounded-[1.15rem] border p-4 text-left transition-colors ${
                            isCurrentRecord
                              ? 'border-[var(--teacher-border-strong)] bg-[#F3FAF6]'
                              : 'border-[var(--teacher-border)] bg-white hover:border-[var(--teacher-border-strong)] hover:bg-[#F8FCF9]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[1.05rem] font-extrabold text-[#243832]">
                              {normalizeAnnouncementDateText(record.date_text || record.date_key)}
                            </span>
                            {updatedAt ? (
                              <span className="shrink-0 rounded-full bg-[#EDF5F0] px-2.5 py-1 text-[0.72rem] font-extrabold text-[var(--teacher-accent)]">
                                {updatedAt}
                              </span>
                            ) : null}
                          </div>
                          <div className="announcement-history-note mt-3 whitespace-pre-wrap break-keep rounded-[0.9rem] border border-[#E5EEE9] bg-[#FAFCFA] px-3.5 py-3 text-[0.95rem] font-bold leading-7 text-[#43534D]">
                            {notePreview || '내용 없음'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex min-h-[14rem] items-center justify-center rounded-[1.5rem] border border-dashed border-[var(--teacher-border)] bg-white/70 text-center text-sm font-extrabold text-[var(--teacher-text-secondary)]/65">
                    저장된 알림장이 없습니다.
                  </div>
                )}
              </div>
            </aside>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function MemoNotebookOverlay({
  isOpen,
  onClose,
  liveTimer,
}: {
  isOpen: boolean;
  onClose: () => void;
  liveTimer: AnnouncementOverlayTimerState;
}) {
  const [memoHtml, setMemoHtml] = useState(() => {
    try {
      return sanitizeMemoHtml(localStorage.getItem(MEMO_NOTE_STORAGE_KEY) || '');
    } catch {
      return '';
    }
  });
  const [memoFontScale, setMemoFontScale] = useState(MEMO_NOTE_DEFAULT_FONT_SCALE);
  const memoEditorRef = useRef<HTMLDivElement>(null);
  const memoDialogRef = useRef<HTMLDivElement>(null);
  const memoEditorStyle = {
    '--memo-note-font-size': `${getMemoFontSizeFromScale(memoFontScale)}px`,
  } as React.CSSProperties;
  const memoSliderStyle = {
    '--memo-slider-percent': `${clampMemoFontScale(memoFontScale)}%`,
  } as React.CSSProperties;
  const hasMemoContent = getPlainTextFromMemoHtml(memoHtml).length > 0;

  const focusMemoEditor = () => {
    const editor = memoEditorRef.current;
    if (!editor) return;

    editor.focus();
    const selection = window.getSelection();
    if (!selection) return;

    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  const syncMemoHtmlFromEditor = (sanitizeEditorDom = false) => {
    const editor = memoEditorRef.current;
    if (!editor) return '';

    const sanitized = sanitizeMemoHtml(editor.innerHTML);
    if (sanitizeEditorDom && editor.innerHTML !== sanitized) {
      editor.innerHTML = sanitized;
    }
    setMemoHtml(sanitized);
    return sanitized;
  };

  useEffect(() => {
    try {
      localStorage.setItem(MEMO_NOTE_STORAGE_KEY, sanitizeMemoHtml(memoHtml));
    } catch {
      // Ignore storage write errors.
    }
  }, [memoHtml]);

  useEffect(() => {
    if (!isOpen) return;

    setMemoFontScale(MEMO_NOTE_DEFAULT_FONT_SCALE);

    const frame = window.requestAnimationFrame(() => {
      const editor = memoEditorRef.current;
      if (!editor) return;

      editor.innerHTML = sanitizeMemoHtml(memoHtml);
      focusMemoEditor();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  const clearMemo = () => {
    setMemoHtml('');
    void playAnnouncementSound('pop');

    window.requestAnimationFrame(() => {
      const editor = memoEditorRef.current;
      if (!editor) return;

      editor.innerHTML = '';
      editor.scrollTop = 0;
      focusMemoEditor();
    });
  };

  const adjustMemoFontScale = (delta: number) => {
    setMemoFontScale((previous) => clampMemoFontScale(previous + delta));
  };

  const applyMemoTextColor = (colorId: MemoTextColorId) => {
    const editor = memoEditorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    const commonNode = range.commonAncestorContainer;
    if (commonNode !== editor && !editor.contains(commonNode)) return;

    const color = getMemoTextColorById(colorId);
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand('foreColor', false, color.value);
    syncMemoHtmlFromEditor(false);
    editor.focus();
  };

  const handleMemoEditorInput = () => {
    syncMemoHtmlFromEditor(false);
  };

  const handleMemoEditorBlur = () => {
    syncMemoHtmlFromEditor(true);
  };

  const handleMemoPaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    const pastedText = event.clipboardData.getData('text/plain');
    if (!pastedText) return;

    document.execCommand('insertText', false, pastedText);
    syncMemoHtmlFromEditor(false);
  };

  const handleClose = () => {
    syncMemoHtmlFromEditor(true);
    void playAnnouncementSound('pop');
    onClose();
  };

  useModalFocus({
    dialogRef: memoDialogRef,
    isOpen,
    onDismiss: handleClose,
    initialFocusRef: memoEditorRef,
  });

  if (!isOpen) return null;

  return (
    <div className="announcement-overlay fixed inset-0 z-[60] p-2 sm:p-3 md:p-5">
      <div
        ref={memoDialogRef}
        className="apple-material-layer memo-shell mascot-shell app-tone-calm relative mx-auto flex h-[calc(100dvh-1.5rem)] w-full max-w-[1220px] flex-col overflow-hidden rounded-[2rem] md:rounded-[3rem]"
        role="dialog"
        aria-modal="true"
        aria-label="메모"
        tabIndex={-1}
      >
        <div aria-hidden="true" className="mascot-orb mascot-orb-one" />
        <div aria-hidden="true" className="mascot-orb mascot-orb-two" />
        <div aria-hidden="true" className="mascot-leaf mascot-leaf-one" />
        <div aria-hidden="true" className="mascot-leaf mascot-leaf-two" />

        <div className="memo-page flex min-h-0 flex-1 flex-col overflow-hidden p-2 sm:p-3 lg:p-4 xl:p-5">
          <div className="memo-stage mx-auto flex h-full w-full max-w-[1160px] min-h-0 flex-col">
            <div className="memo-paper paper-card relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[2.6rem] border-2 border-[var(--teacher-border)] bg-[#fffcf8]">
              <div className="memo-paper-inner flex min-h-0 flex-1 flex-col p-4 sm:p-5 lg:p-6">
                <div className="memo-toolbar" data-capture-exclude="true">
                  <NotebookOverlayTimerBadge liveTimer={liveTimer} />
                  <div className="memo-controls">
                    <button
                      onClick={() => adjustMemoFontScale(-MEMO_NOTE_FONT_SCALE_STEP)}
                      className="memo-control-button memo-size-button"
                      type="button"
                      title="글자 작게"
                      aria-label="글자 작게"
                    >
                      A-
                    </button>
                    <input
                      type="range"
                      min={MEMO_NOTE_MIN_FONT_SCALE}
                      max={MEMO_NOTE_MAX_FONT_SCALE}
                      step={MEMO_NOTE_FONT_SCALE_STEP}
                      value={memoFontScale}
                      onChange={(event) => setMemoFontScale(clampMemoFontScale(event.target.value))}
                      className="memo-size-slider"
                      title="글자 크기"
                      aria-label="글자 크기"
                      style={memoSliderStyle}
                    />
                    <button
                      onClick={() => adjustMemoFontScale(MEMO_NOTE_FONT_SCALE_STEP)}
                      className="memo-control-button memo-size-button"
                      type="button"
                      title="글자 크게"
                      aria-label="글자 크게"
                    >
                      A+
                    </button>
                    <div className="memo-color-group" role="group" aria-label="글자 색상">
                      {MEMO_NOTE_TEXT_COLORS.map((color) => (
                        <button
                          key={color.id}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => applyMemoTextColor(color.id)}
                          className={`memo-control-button memo-control-icon memo-color-choice memo-color-choice-${color.id}`}
                          type="button"
                          title={`${color.label} 적용`}
                          aria-label={`${color.label} 적용`}
                        >
                          <span
                            aria-hidden="true"
                            className="memo-color-choice-swatch"
                            style={{ '--memo-color-choice': color.value } as React.CSSProperties}
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={clearMemo}
                      className="memo-control-button memo-control-icon"
                      type="button"
                      title="메모 지우기"
                      aria-label="메모 지우기"
                    >
                      <RotateCcw size={18} />
                    </button>
                  </div>
                  <button
                    onClick={handleClose}
                    className="announcement-close-button memo-close-button"
                    type="button"
                    title="돌아가기"
                    aria-label="돌아가기"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div
                  ref={memoEditorRef}
                  className="memo-note-editor custom-scrollbar flex-1"
                  contentEditable
                  suppressContentEditableWarning
                  onInput={handleMemoEditorInput}
                  onBlur={handleMemoEditorBlur}
                  onPaste={handleMemoPaste}
                  data-placeholder={MEMO_NOTE_PLACEHOLDER}
                  spellCheck={false}
                  style={memoEditorStyle}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScheduleYoutubePlayer({
  videoIds,
  shouldAutoplay,
  selectedIndex,
  selectionRequestId,
  pauseRequestId,
  onActiveIndexChange,
  onVideoMetadataChange,
}: {
  videoIds: string[];
  shouldAutoplay: boolean;
  selectedIndex: number;
  selectionRequestId: number;
  pauseRequestId: number;
  onActiveIndexChange: (index: number) => void;
  onVideoMetadataChange: (index: number, metadata: ScheduleYoutubeMetadata) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YoutubePlayerInstance | null>(null);
  const autoplayRetryRef = useRef(false);
  const shouldAutoplayRef = useRef(shouldAutoplay);
  const onActiveIndexChangeRef = useRef(onActiveIndexChange);
  const onVideoMetadataChangeRef = useRef(onVideoMetadataChange);
  const queuedVideoIdsRef = useRef(videoIds);
  const selectedIndexRef = useRef(selectedIndex);
  const activeVideoIdRef = useRef(videoIds[0] || '');
  const activeIndexRef = useRef(0);
  const hasReachedQueueEndRef = useRef(false);
  const playlistKey = videoIds.join(',');

  queuedVideoIdsRef.current = videoIds;
  shouldAutoplayRef.current = shouldAutoplay;
  onActiveIndexChangeRef.current = onActiveIndexChange;
  onVideoMetadataChangeRef.current = onVideoMetadataChange;
  selectedIndexRef.current = selectedIndex;

  const captureVideoMetadata = (player: YoutubePlayerInstance, index: number) => {
    const videoData = player.getVideoData?.();
    const title = (videoData?.title || '').trim();
    if (!title) return;

    onVideoMetadataChangeRef.current(index, {
      title,
      channelTitle: (videoData?.author || '').trim(),
      thumbnailUrl: '',
    });
  };

  const scheduleVideoMetadataCapture = (player: YoutubePlayerInstance, index: number) => {
    captureVideoMetadata(player, index);
    window.setTimeout(() => captureVideoMetadata(player, index), 600);
    window.setTimeout(() => captureVideoMetadata(player, index), 1600);
  };

  const playVideoAtIndex = (player: YoutubePlayerInstance, index: number, muted = false) => {
    const nextVideoId = queuedVideoIdsRef.current[index];
    if (!nextVideoId) return;

    activeIndexRef.current = index;
    activeVideoIdRef.current = nextVideoId;
    hasReachedQueueEndRef.current = false;
    onActiveIndexChangeRef.current(index);

    if (muted) {
      player.mute();
    } else {
      player.unMute();
    }

    player.loadVideoById(nextVideoId);
    player.playVideo();
    scheduleVideoMetadataCapture(player, index);
  };

  const cueVideoAtIndex = (player: YoutubePlayerInstance, index: number) => {
    const nextVideoId = queuedVideoIdsRef.current[index];
    if (!nextVideoId) return;

    activeIndexRef.current = index;
    activeVideoIdRef.current = nextVideoId;
    hasReachedQueueEndRef.current = false;
    onActiveIndexChangeRef.current(index);
    player.cueVideoById(nextVideoId);
    scheduleVideoMetadataCapture(player, index);
  };

  const playNextVideo = (player: YoutubePlayerInstance) => {
    const nextIndex = activeIndexRef.current + 1;
    if (nextIndex >= queuedVideoIdsRef.current.length) {
      hasReachedQueueEndRef.current = true;
      return;
    }

    autoplayRetryRef.current = false;
    playVideoAtIndex(player, nextIndex);
  };

  const isCurrentVideoNearEnd = (player: YoutubePlayerInstance) => {
    const duration = player.getDuration();
    const currentTime = player.getCurrentTime();

    return (
      Number.isFinite(duration) &&
      Number.isFinite(currentTime) &&
      duration > 0 &&
      currentTime >= duration - YOUTUBE_END_DETECTION_SECONDS
    );
  };

  useEffect(() => {
    if (videoIds.length === 0 || playerRef.current) return;

    let isCancelled = false;
    autoplayRetryRef.current = false;

    void loadYoutubeIframeApi()
      .then((YT) => {
        if (isCancelled || !containerRef.current || playerRef.current) return;

        playerRef.current = new YT.Player(containerRef.current, {
          width: '100%',
          height: '100%',
          videoId: videoIds[0],
          playerVars: {
            autoplay: shouldAutoplay ? 1 : 0,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (shouldAutoplayRef.current) {
                playVideoAtIndex(event.target, 0);
              } else {
                cueVideoAtIndex(event.target, 0);
              }
            },
            onAutoplayBlocked: (event) => {
              if (!shouldAutoplayRef.current) return;
              if (autoplayRetryRef.current) return;
              autoplayRetryRef.current = true;
              cueVideoAtIndex(event.target, activeIndexRef.current);
            },
            onStateChange: (event) => {
              scheduleVideoMetadataCapture(event.target, activeIndexRef.current);
              if (event.data !== YOUTUBE_PLAYER_STATE_ENDED) return;
              playNextVideo(event.target);
            },
          },
        });
      })
      .catch((error) => {
        console.error('Failed to initialize the schedule YouTube player.', error);
      });

    return () => {
      isCancelled = true;
    };
  }, [videoIds.length, shouldAutoplay]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || videoIds.length === 0) return;

    const currentIndex = activeVideoIdRef.current ? videoIds.indexOf(activeVideoIdRef.current) : -1;
    if (currentIndex >= 0) {
      activeIndexRef.current = currentIndex;

      if (shouldAutoplay && hasReachedQueueEndRef.current && currentIndex < videoIds.length - 1) {
        autoplayRetryRef.current = false;
        playVideoAtIndex(player, currentIndex + 1);
      }
      return;
    }

    autoplayRetryRef.current = false;
    if (shouldAutoplay) {
      playVideoAtIndex(player, 0);
    } else {
      cueVideoAtIndex(player, 0);
    }
  }, [playlistKey, shouldAutoplay]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || queuedVideoIdsRef.current.length === 0 || selectionRequestId === 0) return;

    const nextIndex = Math.max(0, Math.min(selectedIndexRef.current, queuedVideoIdsRef.current.length - 1));
    autoplayRetryRef.current = false;
    playVideoAtIndex(player, nextIndex);
  }, [selectionRequestId]);

  useEffect(() => {
    if (pauseRequestId === 0) return;
    playerRef.current?.pauseVideo();
  }, [pauseRequestId]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const player = playerRef.current;
      if (!player || hasReachedQueueEndRef.current) return;
      if (queuedVideoIdsRef.current.length <= 1) return;

      const playerState = player.getPlayerState();
      if (
        playerState === YOUTUBE_PLAYER_STATE_ENDED ||
        (playerState === YOUTUBE_PLAYER_STATE_PLAYING && isCurrentVideoNearEnd(player))
      ) {
        playNextVideo(player);
      }
    }, 800);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    return () => {
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, []);

  return <div ref={containerRef} className="h-full w-full" />;
}

const STUDENT_CHARACTER_WALK_PATHS = [
  {
    startTop: '82vh',
    midTopA: '80vh',
    midTopB: '78vh',
    endTop: '80vh',
    size: 'min(27vw, 29vh, 14rem)',
    scale: '0.94',
    bobDuration: '1720ms',
    bobLift: '-0.36rem',
    bobTilt: '0.7deg',
    easing: 'linear',
    zIndex: 27,
    depthStart: 82000,
    depthMidA: 80000,
    depthMidB: 78000,
    depthEnd: 80000,
  },
  {
    startTop: '80vh',
    midTopA: '81vh',
    midTopB: '83vh',
    endTop: '82vh',
    size: 'min(31vw, 33vh, 16rem)',
    scale: '1',
    bobDuration: '1600ms',
    bobLift: '-0.52rem',
    bobTilt: '0.45deg',
    easing: 'linear',
    zIndex: 30,
    depthStart: 80000,
    depthMidA: 81000,
    depthMidB: 83000,
    depthEnd: 82000,
  },
  {
    startTop: '81vh',
    midTopA: '78vh',
    midTopB: '80vh',
    endTop: '84vh',
    size: 'min(29vw, 31vh, 15rem)',
    scale: '0.98',
    bobDuration: '1880ms',
    bobLift: '-0.3rem',
    bobTilt: '0.9deg',
    easing: 'linear',
    zIndex: 32,
    depthStart: 81000,
    depthMidA: 78000,
    depthMidB: 80000,
    depthEnd: 84000,
  },
  {
    startTop: '78vh',
    midTopA: '80vh',
    midTopB: '82vh',
    endTop: '81vh',
    size: 'min(25vw, 28vh, 13.5rem)',
    scale: '0.9',
    bobDuration: '1660ms',
    bobLift: '-0.42rem',
    bobTilt: '0.6deg',
    easing: 'linear',
    zIndex: 24,
    depthStart: 78000,
    depthMidA: 80000,
    depthMidB: 82000,
    depthEnd: 81000,
  },
  {
    startTop: '83vh',
    midTopA: '84vh',
    midTopB: '81vh',
    endTop: '79vh',
    size: 'min(32vw, 34vh, 16.5rem)',
    scale: '1.04',
    bobDuration: '1740ms',
    bobLift: '-0.46rem',
    bobTilt: '0.5deg',
    easing: 'linear',
    zIndex: 34,
    depthStart: 83000,
    depthMidA: 84000,
    depthMidB: 81000,
    depthEnd: 79000,
  },
] as const;

interface StudentCharacterWalker {
  renderKey: string;
  lane: number;
  streamIndex: number;
  character: StudentCharacter;
  direction: 'left' | 'right';
  path: (typeof STUDENT_CHARACTER_WALK_PATHS)[number];
  animationDelaySeconds: number;
  spawnScale: number;
  shouldSpeak: boolean;
}

const STUDENT_CHARACTER_SPAWN_SCALES = [0.85, 0.9, 0.95, 0.95, 1, 1, 1, 1.05, 1.05, 1.1, 1.15] as const;

const shouldStudentCharacterSpeak = (spawnOrder: number, characterIndex: number, streamIndex: number) => {
  const seed = (spawnOrder + 7) * 37 + (characterIndex + 3) * 19 + streamIndex * 11;
  const speechChance = 0.3;
  return getStableHash(`student-speech:${seed}`) / 0x100000000 < speechChance;
};

const getStableHash = (value: string) => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const getStudentCharacterSpawnScale = (seedValue: string) =>
  STUDENT_CHARACTER_SPAWN_SCALES[getStableHash(seedValue) % STUDENT_CHARACTER_SPAWN_SCALES.length];

const getSeededRandom = (seedValue: string) => {
  let seed = getStableHash(seedValue) || 1;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
};

const getShuffledStudentCharacters = (characters: StudentCharacter[], seedValue: string) => {
  if (characters.length <= 1) return characters;

  const shuffled = [...characters];
  const random = getSeededRandom(seedValue);
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
};

function StudentCharacterShowcase({
  christmas,
  character,
  timerType,
  direction,
  path,
  animationDelaySeconds,
  spawnScale,
  shouldSpeak,
  onImageError,
  onWalkComplete,
  lane,
}: {
  christmas: boolean;
  character: StudentCharacter;
  timerType: TimerType;
  direction: 'left' | 'right';
  path: (typeof STUDENT_CHARACTER_WALK_PATHS)[number];
  animationDelaySeconds: number;
  spawnScale: number;
  shouldSpeak: boolean;
  onImageError: (characterId: string) => void;
  onWalkComplete: () => void;
  lane: number;
}) {
  const [initialAnimationDelaySeconds] = useState(animationDelaySeconds);
  const [isSpeechImageReady, setIsSpeechImageReady] = useState(false);
  const modeLabel =
    timerType === 'lunch'
      ? '점심시간'
      : timerType === 'break'
        ? '쉬는시간'
        : '일정 없음';
  const shouldUseSpeechImage = shouldSpeak && isSpeechImageReady && Boolean(character.speechImageSrc);
  const imageTransform = character.walkTransform?.[direction] || (direction === 'left' ? 'scaleX(-1)' : 'none');
  const frameStyle = {
    '--student-character-lane': lane,
    '--student-character-accent': character.themeColor || '#7AA160',
    '--student-character-walk-start-top': `calc(${path.startTop} + var(--student-character-lane-offset))`,
    '--student-character-walk-mid-top-a': `calc(${path.midTopA} + var(--student-character-lane-offset))`,
    '--student-character-walk-mid-top-b': `calc(${path.midTopB} + var(--student-character-lane-offset))`,
    '--student-character-walk-end-top': `calc(${path.endTop} + var(--student-character-lane-offset))`,
    '--student-character-route-start-top': path.startTop,
    '--student-character-route-mid-top-a': path.midTopA,
    '--student-character-route-mid-top-b': path.midTopB,
    '--student-character-route-end-top': path.endTop,
    '--student-character-walk-size': path.size,
    '--student-character-walk-scale': path.scale,
    '--student-character-walk-duration': `${character.walkSeconds ?? STUDENT_CHARACTER_WALK_SECONDS}s`,
    '--student-character-walk-delay': `${initialAnimationDelaySeconds}s`,
    '--student-character-spawn-scale': spawnScale,
    '--student-character-walk-easing': path.easing,
    '--student-character-bob-duration': path.bobDuration,
    '--student-character-bob-lift': path.bobLift,
    '--student-character-bob-tilt': path.bobTilt,
    '--student-character-depth-z': path.zIndex,
    '--student-character-depth-start': path.depthStart,
    '--student-character-depth-mid-a': path.depthMidA,
    '--student-character-depth-mid-b': path.depthMidB,
    '--student-character-depth-end': path.depthEnd,
    '--student-character-image-transform': imageTransform,
    '--student-character-speech-top': character.speechTop || '-0.65rem',
  } as React.CSSProperties;

  return (
    <div
      key={character.id}
      className={`student-character-showcase student-character-walk-${direction}`}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === 'studentCharacterWalkAcross') onWalkComplete();
        // 토네이도에 날려 화면 밖으로 사라졌으면 끝까지 걸은 것처럼 다음 캐릭터로 넘긴다.
        if (event.animationName === 'studentCharacterTornadoBlown') onWalkComplete();
        if (event.animationName === 'studentCharacterEaten' || event.animationName === 'studentCharacterEatenFade') onWalkComplete();
      }}
      data-direction={direction}
      data-character-id={character.id}
      data-fixed-facing={(christmas && character.walkTransform?.left === 'none' && character.walkTransform.right === 'none') || undefined}
      data-special-image-name={character.imageSrc.split('/').pop()}
      data-walk-style={character.walkStyle}
      data-walk-lane={lane}
      aria-label={`${modeLabel} 자캐`}
      style={frameStyle}
    >
      <div className="student-character-path">
        <div className="student-character-scale">
          <div className="student-character-spawn-scale">
            <div className="student-character-frame">
              {shouldSpeak && character.speech && !shouldUseSpeechImage ? (
                character.speechBubbles ? character.speechBubbles.map((bubble) => (
                  <div key={bubble.text} className="student-character-speech" style={{ left: bubble.left, top: bubble.top }} aria-hidden="true">
                    {bubble.text}
                  </div>
                )) : <div className="student-character-speech" aria-hidden="true">
                  {character.speech}
                </div>
              ) : null}
              <span className="student-character-greeting" aria-hidden="true">안녕!</span>
              <span className="student-character-look-question" aria-hidden="true">뭐지?</span>
              {character.walkStyle === 'tornado' ? (
                <span className="student-character-tornado-dust" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              ) : null}
              <div className="student-character-gesture">
                <div className="student-character-artwork" data-speaking={shouldUseSpeechImage || undefined}>
                  <img
                    src={getDisplayImageSrc(character.imageSrc)}
                    alt={shouldUseSpeechImage ? character.speechImageAlt ?? character.alt : character.alt}
                    className="student-character-image student-character-base-image"
                    draggable={false}
                    onError={() => onImageError(character.id)}
                  />
                  {!christmas && character.id === 'student-12-dough-eater' ? (
                    <img
                      src={getDisplayImageSrc('/student-characters/character-12-eating-wide.png')}
                      alt=""
                      aria-hidden="true"
                      className="student-character-image student-character-eating-image"
                      draggable={false}
                    />
                  ) : null}
                  <div className="student-character-pose-layer" aria-hidden="true">
                    {character.speechImageSrc ? (
                      <img
                        src={getDisplayImageSrc(character.speechImageSrc)}
                        alt=""
                        className="student-character-image student-character-speech-image"
                        draggable={false}
                        onLoad={() => setIsSpeechImageReady(true)}
                      />
                    ) : null}
                    <span className="student-character-special" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TimerPage() {
  const initialState = getInitialAppState();
  const [initialRandomDrawState] = useState(() => getInitialRandomDrawState());
  const [initialScheduleYoutubeState] = useState(() => getInitialScheduleYoutubeState());
  const [scheduleNotice, setScheduleNotice] = useState(() => localStorage.getItem('scheduleNotice') || '');
  const [scheduleNoticeHighlights, setScheduleNoticeHighlights] = useState<NoticeHighlightRange[]>(() => {
    const savedNotice = localStorage.getItem('scheduleNotice') || '';
    try {
      return normalizeNoticeHighlightRanges(
        JSON.parse(localStorage.getItem(SCHEDULE_NOTICE_HIGHLIGHTS_STORAGE_KEY) || '[]'),
        savedNotice,
      );
    } catch {
      return [];
    }
  });
  const [pendingNoticeHighlightRange, setPendingNoticeHighlightRange] = useState<NoticeHighlightRange | null>(null);
  const [isNoticeEnabled, setIsNoticeEnabled] = useState(() => {
    const saved = localStorage.getItem('scheduleNoticeEnabled');
    if (saved !== null) return saved === 'true';
    const legacy = localStorage.getItem('scheduleNoticeVisible');
    if (legacy !== null) return legacy === 'true';
    return (localStorage.getItem('scheduleNotice') || '').trim().length > 0;
  });
  const [noticeDraft, setNoticeDraft] = useState(() => localStorage.getItem('scheduleNotice') || '');
  const [isEditingNotice, setIsEditingNotice] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isMusicLoading, setIsMusicLoading] = useState(false);
  const [isMusicAvailable, setIsMusicAvailable] = useState(true);
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [isMemoOpen, setIsMemoOpen] = useState(false);
  const [isYoutubePanelOpen, setIsYoutubePanelOpen] = useState(false);
  const [isClasswordPanelOpen, setIsClasswordPanelOpen] = useState(false);
  const [isCurrencyPanelOpen, setIsCurrencyPanelOpen] = useState(false);
  const [isQuestionSubmissionPanelOpen, setIsQuestionSubmissionPanelOpen] = useState(false);
  const [selectedEmotionStudentNumber, setSelectedEmotionStudentNumber] = useState(1);
  const [emotionCalendarMonth, setEmotionCalendarMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [selectedEmotionHistoryDateKey, setSelectedEmotionHistoryDateKey] = useState('');
  const [questionSubmissionStatuses, setQuestionSubmissionStatuses] = useState<QuestionSubmissionStatus[]>([]);
  const [isQuestionSubmissionLoading, setIsQuestionSubmissionLoading] = useState(false);
  const [questionSubmissionError, setQuestionSubmissionError] = useState('');
  const isQuestionSubmissionRefreshInFlightRef = useRef(false);
  const [editingCurrencyNumber, setEditingCurrencyNumber] = useState<number | null>(null);
  const [currencyAdjustmentTarget, setCurrencyAdjustmentTarget] = useState<CurrencyAdjustmentTarget>('student');
  const [currencyAdjustmentSummary, setCurrencyAdjustmentSummary] = useState<CurrencyAdjustmentSummary | null>(null);
  const [currencyStudentNumberInput, setCurrencyStudentNumberInput] = useState('');
  const [currencyBalanceInput, setCurrencyBalanceInput] = useState('');
  const [isCurrencyDirectInputVisible, setIsCurrencyDirectInputVisible] = useState(false);
  const [isCurrencyDeductionVisible, setIsCurrencyDeductionVisible] = useState(false);
  const [currencyDeductionTier, setCurrencyDeductionTier] = useState<PenaltyTier>(1);
  const [currencyDeductionReason, setCurrencyDeductionReason] = useState('');
  const [currencyDeductionError, setCurrencyDeductionError] = useState('');
  const [isCurrencyDeductionSaving, setIsCurrencyDeductionSaving] = useState(false);
  const [pendingCurrencyCommandCount, setPendingCurrencyCommandCount] = useState(0);
  const currencyDeductionSavingRef = useRef(false);
  const [currencyGroupStudentNumbers, setCurrencyGroupStudentNumbers] = useState<number[]>([]);
  const [pendingCurrencyAdjustments, setPendingCurrencyAdjustments] = useState<PendingTeacherCurrencyAdjustment[]>([]);
  const [currencyClickBatch, setCurrencyClickBatch] = useState<TeacherCurrencyClickBatch | null>(null);
  const currencyClickBatchRef = useRef<TeacherCurrencyClickBatch | null>(null);
  const currencyClickBatchTimerRef = useRef<number | null>(null);
  const currencyGroupKey = CURRENCY_STUDENT_NUMBERS.filter(number => currencyGroupStudentNumbers.includes(number)).join(',');
  const currencyGroupKeyRef = useRef(currencyGroupKey);
  currencyGroupKeyRef.current = currencyGroupKey;
  const currencyStudentKey = editingCurrencyNumber === null ? '' : String(editingCurrencyNumber);
  const pendingCurrencyDeltaFor = (target: CurrencyAdjustmentTarget, key: string) => (
    pendingTeacherCurrencyDelta(currencyClickBatch, pendingCurrencyAdjustments, target, key)
  );
  const displayedCurrencyDeltaFor = (target: CurrencyAdjustmentTarget, key: string) => (
    (currencyAdjustmentSummary?.target === target ? currencyAdjustmentSummary.delta : 0) + pendingCurrencyDeltaFor(target, key)
  );
  const displayedGroupCurrencyDelta = displayedCurrencyDeltaFor('group', currencyGroupKey);
  const hasPendingCurrencyChange = pendingCurrencyCommandCount > 0 || (currencyClickBatch?.delta ?? 0) !== 0;
  const [currencyBalances, setCurrencyBalances] = useState<CurrencyBalances>(() => (
    isSupabaseSettingsEnabled
      ? createDefaultCurrencyBalances()
      : loadStoredStudentPetSnapshot().currencyBalances
  ));
  const [currencyHistory, setCurrencyHistory] = useState<CurrencyHistory>(() => (
    isSupabaseSettingsEnabled
      ? createDefaultCurrencyHistory()
      : loadStoredStudentPetSnapshot().currencyHistory
  ));
  const [auctionItems, setAuctionItems] = useState<AuctionItem[]>(() => (
    isSupabaseSettingsEnabled ? normalizeAuctionItems(null) : loadStoredStudentPetSnapshot().auctionItems
  ));
  const auctionItemsRef = useRef(auctionItems);
  auctionItemsRef.current = auctionItems;
  const hasUnsavedAuctionItemsRef = useRef(false);
  const auctionItemsEditVersionRef = useRef(0);
  const [auctionItemsSaveStatus, setAuctionItemsSaveStatus] = useState<'idle' | 'pending' | 'saved' | 'error'>('idle');
  const [auctionItemsSaveErrorCode, setAuctionItemsSaveErrorCode] = useState('');
  const [queuedRemoval, setQueuedRemoval] = useState<AuctionItem | null>(null);
  const [isRemovingAuctionItem, setIsRemovingAuctionItem] = useState(false);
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
  const [isClassroomRoleSaving, setIsClassroomRoleSaving] = useState(false);
  const [classroomRoleDay, setClassroomRoleDay] = useState<'today' | 'previous'>('today');
  const classroomRoleSavingRef = useRef(false);
  const [classroomRoleError, setClassroomRoleError] = useState('');
  const [classroomRoleMission, setClassroomRoleMission] = useState<ClassroomRoleMissionSettings>(
    loadStoredClassroomRoleMissionSettings,
  );
  const [studentMissionVisibility, setStudentMissionVisibility] = useState<StudentMissionVisibility>(
    loadStoredStudentMissionVisibility,
  );
  const [classDonation, setClassDonation] = useState<ClassDonationSettings>(() => (
    isSupabaseSettingsEnabled
      ? normalizeClassDonationSettings(null)
      : loadStoredClassDonationSettings(window.localStorage)
  ));
  const [studentEmotionHistory, setStudentEmotionHistory] = useState<StudentEmotionHistory>(
    loadStoredStudentEmotionHistory,
  );
  useEffect(() => {
    const latestEntry = getStudentEmotionEntries(
      studentEmotionHistory,
      selectedEmotionStudentNumber,
    )[0];
    const dateKey = latestEntry?.dateKey ?? getKoreanLocalDateKey();
    const date = getEmotionCalendarDate(dateKey);
    setEmotionCalendarMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setSelectedEmotionHistoryDateKey(dateKey);
  }, [selectedEmotionStudentNumber, studentEmotionHistory]);
  const [studentPetStates, setStudentPetStates] = useState<StudentPetStates>({});
  const [studentEconomyStates, setStudentEconomyStates] = useState<StudentEconomyStates>(() => (
    isSupabaseSettingsEnabled ? {} : loadStoredStudentPetSnapshot().studentEconomy
  ));
  const [studentShopCatalog, setStudentShopCatalog] = useState<StudentShopCatalogItem[]>(() => (
    isSupabaseSettingsEnabled ? normalizeStudentShopCatalog(undefined) : loadStoredStudentShopCatalog()
  ));
  const [studentStockMarket, setStudentStockMarket] = useState<StudentStockMarket>(() => (
    isSupabaseSettingsEnabled ? normalizeStudentStockMarket(undefined) : loadStoredStudentStockMarket()
  ));
  const [classPrepRelease, setClassPrepRelease] = useState<ClassPrepRelease | null>(() => {
    try {
      return parseClassPrepRelease(JSON.parse(localStorage.getItem(CLASS_PREP_RELEASE_STORAGE_KEY) || 'null'));
    } catch {
      return null;
    }
  });
  const [tournament, setTournament] = useState<Tournament | null>(() => (
    isSupabaseSettingsEnabled ? null : loadStoredTournament()
  ));
  const [drawSettingsTab, setDrawSettingsTab] = useState<'numbers' | 'tournament'>('numbers');
  const [stockMarketDateKey, setStockMarketDateKey] = useState(getKoreanLocalDateKey);
  const [stockMarketWeekDrafts, setStockMarketWeekDrafts] = useState<StockMarketWeekDrafts>({});
  const [stockMarketSaveStatus, setStockMarketSaveStatus] = useState('');
  const [stockSettingsTab, setStockSettingsTab] = useState<'week' | 'import' | 'rules' | 'students'>('week');
  const stockMarketWeekStartDateKey = getInvestmentWeekDateKeys(stockMarketDateKey)[0];
  useEffect(() => {
    const settings = normalizeStudentInvestmentSettings(studentStockMarket.settings);
    setStockMarketWeekDrafts(getInvestmentWeekDateKeys(stockMarketWeekStartDateKey).reduce<StockMarketWeekDrafts>((weekDrafts, dateKey) => {
      weekDrafts[dateKey] = STUDENT_STOCKS.reduce<Record<StudentStockId, StockMarketDraft>>((dayDrafts, stock) => {
        const entry = studentStockMarket[stock.id]?.find((item) => item.dateKey === dateKey);
        dayDrafts[stock.id] = {
          returnPercent: entry?.isClosed ? 'closed' : entry ? entry.returnPercent ?? investmentMultiplierToPercent(settings.multipliers[entry.stage]) : '',
          comment: entry?.comment ?? '',
        };
        return dayDrafts;
      }, {} as Record<StudentStockId, StockMarketDraft>);
      return weekDrafts;
    }, {}));
  }, [stockMarketWeekStartDateKey, studentStockMarket]);
  useEffect(() => { setStockMarketSaveStatus(''); }, [stockMarketWeekStartDateKey]);
  const [teacherShopTab, setTeacherShopTab] = useState<TeacherShopTab>('items');
  const teacherVisibleCharacterPrizes = getStudentCharacterPrizes(getStudentEconomyDateKey());
  const [studentLife, setStudentLife] = useState<StudentLifeState>(() => (
    isSupabaseSettingsEnabled ? normalizeStudentLifeState(null) : loadStoredStudentLifeState()
  ));
  const [dailyWriting, setDailyWriting] = useState<DailyWritingState>(() => (
    isSupabaseSettingsEnabled ? normalizeDailyWritingState(null) : loadStoredDailyWritingState()
  ));
  const [isWritingPublishing, setIsWritingPublishing] = useState(false);
  const [rewardingWritingStudentNumber, setRewardingWritingStudentNumber] = useState<number | null>(null);
  const [writingStatus, setWritingStatus] = useState('');
  const [bookstoreSettings, setBookstoreSettings] = useState<BookstoreSettings>(() => (
    isSupabaseSettingsEnabled ? normalizeBookstoreSettings(null) : loadStoredBookstoreSettings()
  ));
  const isEditingBookstoreRef = useRef(false);
  const [mailRecipients, setMailRecipients] = useState<readonly number[]>([1]);
  const [mailSender, setMailSender] = useState('선생님');
  const [mailTitle, setMailTitle] = useState('');
  const [mailContent, setMailContent] = useState('');
  const mailEditVersionRef = useRef(0);
  const [selectedMailStudentNumber, setSelectedMailStudentNumber] = useState(1);
  const [isStartingTeacherConversation, setIsStartingTeacherConversation] = useState(false);
  const teacherLetterReadInFlightRef = useRef<Set<string>>(new Set());
  const mailConversationEndRef = useRef<HTMLDivElement>(null);
  const [isMailSending, setIsMailSending] = useState(false);
  const [isMailDeleting, setIsMailDeleting] = useState(false);
  const [isClassDonationResetting, setIsClassDonationResetting] = useState(false);
  const [classDonationResetError, setClassDonationResetError] = useState('');
  const classDonationResettingRef = useRef(false);
  const [mailStatus, setMailStatus] = useState('');
  const [auctionItemEditCommitVersion, setAuctionItemEditCommitVersion] = useState(0);
  const isEditingAuctionItemRef = useRef(false);
  const [auctionMissions, setAuctionMissions] = useState<AuctionMission[]>(getStoredAuctionMissions);
  const [auctionMissionEditCommitVersion, setAuctionMissionEditCommitVersion] = useState(0);
  const hasBlankAuctionMissionDraftRef = useRef(false);
  const isEditingAuctionMissionRef = useRef(false);
  const lastPersistedAuctionMissionsRef = useRef<AuctionMission[]>(auctionMissions);
  const finalizedAwardPresentationKeysRef = useRef<Set<string>>(new Set());
  const [scheduleYoutubeUrls, setScheduleYoutubeUrls] = useState<string[]>(initialScheduleYoutubeState.appliedUrls);
  const [scheduleYoutubeFavorites, setScheduleYoutubeFavorites] = useState<ScheduleYoutubeFavorite[]>(() =>
    getStoredScheduleYoutubeFavorites(),
  );
  const [scheduleYoutubeMetadataMap, setScheduleYoutubeMetadataMap] = useState<Record<string, ScheduleYoutubeMetadata>>(
    () => getStoredScheduleYoutubeMetadataMap(),
  );
  const [youtubeSearchInput, setYoutubeSearchInput] = useState('');
  const [youtubeSearchResults, setYoutubeSearchResults] = useState<ScheduleYoutubeSearchResult[]>([]);
  const [isYoutubeSearching, setIsYoutubeSearching] = useState(false);
  const [youtubeSearchError, setYoutubeSearchError] = useState('');
  const [isScheduleYoutubeVisible, setIsScheduleYoutubeVisible] = useState(initialScheduleYoutubeState.isVisible);
  const [hasMountedScheduleYoutubePlayer, setHasMountedScheduleYoutubePlayer] = useState(
    () => initialScheduleYoutubeState.isVisible && initialScheduleYoutubeState.appliedUrls.length > 0,
  );
  const [shouldAutoplayScheduleYoutube, setShouldAutoplayScheduleYoutube] = useState(false);
  const [activeScheduleYoutubeIndex, setActiveScheduleYoutubeIndex] = useState(0);
  const [scheduleYoutubeSelectionRequestId, setScheduleYoutubeSelectionRequestId] = useState(0);
  const [scheduleYoutubePauseRequestId, setScheduleYoutubePauseRequestId] = useState(0);
  const [isScheduleYoutubePlaylistOpen, setIsScheduleYoutubePlaylistOpen] = useState(false);
  const [isScheduleYoutubeFavoritesEditing, setIsScheduleYoutubeFavoritesEditing] = useState(false);
  const [draggingScheduleYoutubeFavoriteId, setDraggingScheduleYoutubeFavoriteId] = useState<string | null>(null);
  const [scheduleClockOffsetSeconds, setScheduleClockOffsetSeconds] = useState(() => {
    const saved = localStorage.getItem('scheduleClockOffsetSeconds');
    return saved === null ? 0 : clampScheduleClockOffsetSeconds(saved);
  });
  const [activeDrawCaseId, setActiveDrawCaseId] = useState(initialRandomDrawState.activeCaseId);
  const [repeatPickEnabled, setRepeatPickEnabled] = useState(initialRandomDrawState.repeatPickEnabled);
  const [drawCases, setDrawCases] = useState<RandomDrawCaseState[]>(initialRandomDrawState.cases);
  const [drawSettingsCaseId, setDrawSettingsCaseId] = useState(initialRandomDrawState.activeCaseId);
  const [isDrawCaseMenuOpen, setIsDrawCaseMenuOpen] = useState(false);
  const [isDrawCaseSwitchNearby, setIsDrawCaseSwitchNearby] = useState(false);
  const [studentRosterBulkInput, setStudentRosterBulkInput] = useState('');
  const [hiddenDrawResultInput, setHiddenDrawResultInput] = useState('');
  const [isHiddenDrawSettingsVisible, setIsHiddenDrawSettingsVisible] = useState(false);
  const [rollingDrawNumber, setRollingDrawNumber] = useState<number | null>(null);
  const [isStudentDrawing, setIsStudentDrawing] = useState(false);
  const [drawOverlay, setDrawOverlay] = useState<DrawOverlayState | null>(null);
  const [isDrawOverlayDismissing, setIsDrawOverlayDismissing] = useState(false);
  const [isDrawWinVisible, setIsDrawWinVisible] = useState(false);
  const [isDrawRepeatVisible, setIsDrawRepeatVisible] = useState(false);
  const [isDrawResetVisible, setIsDrawResetVisible] = useState(false);
  const [isDrawAutoResetPending, setIsDrawAutoResetPending] = useState(false);
  const [watchFaceGlance, setWatchFaceGlance] = useState<WatchFaceGlance>('center');
  const [isWatchFaceBlinking, setIsWatchFaceBlinking] = useState(false);
  const [isWatchFaceReacting, setIsWatchFaceReacting] = useState(false);
  const [failedStudentCharacterIds, setFailedStudentCharacterIds] = useState<Set<string>>(() => new Set());
  const [studentCharacterShuffleNonce, setStudentCharacterShuffleNonce] = useState(() =>
    Math.random().toString(36).slice(2, 11),
  );

  const isEditingNoticeRef = useRef(isEditingNotice);
  const skipNextNoticeTextClickRef = useRef(false);
  useEffect(() => {
    isEditingNoticeRef.current = isEditingNotice;
  }, [isEditingNotice]);

  const refreshQuestionSubmissionStatuses = useCallback(async () => {
    if (isQuestionSubmissionRefreshInFlightRef.current) return;

    isQuestionSubmissionRefreshInFlightRef.current = true;
    setIsQuestionSubmissionLoading(true);
    setQuestionSubmissionError('');

    try {
      const records = await loadQuestionSubmissionStatuses();
      setQuestionSubmissionStatuses(records);
    } catch (error) {
      if (error instanceof Error) {
        setQuestionSubmissionError(
          error.message.startsWith('QUESTION_SUBMISSION_STATUS')
            ? '신문 질문 제출 현황을 불러오지 못했습니다.'
            : error.message,
        );
        return;
      }

      setQuestionSubmissionError('신문 질문 제출 현황을 불러오지 못했습니다.');
    } finally {
      isQuestionSubmissionRefreshInFlightRef.current = false;
      setIsQuestionSubmissionLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isQuestionSubmissionPanelOpen) return;

    void refreshQuestionSubmissionStatuses();

    const intervalId = window.setInterval(() => {
      void refreshQuestionSubmissionStatuses();
    }, QUESTION_SUBMISSION_AUTO_REFRESH_MS);

    const refreshWhenVisible = () => {
      if (document.visibilityState !== 'visible') return;
      void refreshQuestionSubmissionStatuses();
    };

    const refreshWhenFocused = () => {
      void refreshQuestionSubmissionStatuses();
    };

    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener('focus', refreshWhenFocused);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.removeEventListener('focus', refreshWhenFocused);
    };
  }, [isQuestionSubmissionPanelOpen, refreshQuestionSubmissionStatuses]);

  const prevSlotIdRef = useRef<string | null>(null);
  const prevSlotRef = useRef<ScheduleSlot | null>(null);
  const previousWatchFaceRunningRef = useRef<boolean | null>(null);
  const previousWatchFaceFinishedRef = useRef(false);
  // Manual Timer State
  const [manualTotalTime, setManualTotalTime] = useState(initialState.manual.totalTime);
  const [manualTimeLeft, setManualTimeLeft] = useState(initialState.manual.timeLeft);
  const [manualIsRunning, setManualIsRunning] = useState(initialState.manual.isRunning);
  const [manualEndTime, setManualEndTime] = useState<number | null>(initialState.manual.endTime);
  const [isExtraTimerVisible, setIsExtraTimerVisible] = useState(initialState.manual.isVisible);
  const manualTimerStateRef = useRef({
    totalTime: initialState.manual.totalTime,
    timeLeft: initialState.manual.timeLeft,
    isRunning: initialState.manual.isRunning,
  });
  manualTimerStateRef.current = {
    totalTime: manualTotalTime,
    timeLeft: manualTimeLeft,
    isRunning: manualIsRunning,
  };

  // Schedule Timer State
  const [scheduleTotalTime, setScheduleTotalTime] = useState(0);
  const [scheduleTimeLeft, setScheduleTimeLeft] = useState(0);
  const [scheduleIsRunning, setScheduleIsRunning] = useState(false);
  const [currentSlotName, setCurrentSlotName] = useState<string>('');
  const [timerType, setTimerType] = useState<TimerType>('break');
  
  const [manualMinutesInputValue, setManualMinutesInputValue] = useState('');
  const [manualSecondsInputValue, setManualSecondsInputValue] = useState('');
  const [isManualTimeEditing, setIsManualTimeEditing] = useState(false);
  const [manualEditingPart, setManualEditingPart] = useState<'minutes' | 'seconds' | null>(null);
  const skipManualTimeCommitRef = useRef(false);
  
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklySchedule>(() => {
    try {
      const saved = localStorage.getItem('weeklySchedule');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return normalizeWeeklySchedule(parsed);
        }
      }
    } catch (e) {
      console.error("Failed to parse schedule from local storage", e);
    }
    return defaultWeeklySchedule;
  });
  const [weeklySubjects, setWeeklySubjects] = useState<WeeklySubjectSchedule>(() => {
    try {
      const savedSubjects = localStorage.getItem(WEEKLY_SUBJECTS_STORAGE_KEY);
      if (savedSubjects !== null) {
        return normalizeWeeklySubjects(JSON.parse(savedSubjects));
      }
    } catch {
      // Fall through to migrate legacy slot subjects for the current week.
    }
    return buildWeeklySubjectsFromSchedule(
      weeklySchedule,
      getDefaultSubjectWeekKeyForDate(getAdjustedScheduleDate(getServerSyncedNow(), scheduleClockOffsetSeconds)),
    );
  });
  const weeklySubjectsRef = useRef(weeklySubjects);
  weeklySubjectsRef.current = weeklySubjects;
  const hasUnsavedWeeklySubjectsRef = useRef(false);
  const [subjectCatalog, setSubjectCatalog] = useState<SubjectCatalog>(() => {
    try {
      return normalizeSubjectCatalog(JSON.parse(localStorage.getItem(SUBJECT_CATALOG_STORAGE_KEY) || 'null'));
    } catch {
      return [...DEFAULT_SUBJECT_CATALOG];
    }
  });
  const subjectCatalogRef = useRef(subjectCatalog);
  subjectCatalogRef.current = subjectCatalog;
  const hasUnsavedSubjectCatalogRef = useRef(false);
  const [subjectCatalogEditCommitVersion, setSubjectCatalogEditCommitVersion] = useState(0);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [selectedSubjectWeekKey, setSelectedSubjectWeekKey] = useState(() =>
    getDefaultSubjectWeekKeyForDate(getAdjustedScheduleDate(getServerSyncedNow(), scheduleClockOffsetSeconds)),
  );
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [todayFriendPendingReviewCount, setTodayFriendPendingReviewCount] = useState(0);
  const [isSettingsMaterialMounted, setIsSettingsMaterialMounted] = useState(false);
  const isSettingsOpenRef = useRef(isSettingsOpen);
  const settingsMaterialProgress = useMotionValue(0);
  const settingsMaterialScale = useTransform(settingsMaterialProgress, [0, 1], [0.965, 1]);
  const settingsMaterialFilter = useTransform(
    settingsMaterialProgress,
    (progress) => `blur(${(1 - progress) * 10}px) saturate(${0.92 + progress * 0.08})`,
  );
  isSettingsOpenRef.current = isSettingsOpen;
  useEffect(() => {
    if (isSettingsOpen) setIsSettingsMaterialMounted(true);
  }, [isSettingsOpen]);
  useEffect(() => {
    if (!isSettingsOpen) return;
    let isCancelled = false;
    const dateKey = getTodayFriendDateKey();

    void loadTeacherTodayFriendState(dateKey).then((state) => {
      if (!isCancelled) {
        setTodayFriendPendingReviewCount(getTodayFriendPendingReviewCount(state.submissions, dateKey));
      }
    }).catch((error: unknown) => {
      if (!(error instanceof Error)) throw error;
    });

    return () => { isCancelled = true; };
  }, [isSettingsOpen]);
  const handleTodayFriendPendingReviewCountChange = useCallback((dateKey: string, count: number) => {
    if (dateKey === getTodayFriendDateKey()) setTodayFriendPendingReviewCount(count);
  }, []);
  useEffect(() => {
    if (!isSettingsMaterialMounted) return;
    const target = isSettingsOpen ? 1 : 0;
    const controls = animateMotion(settingsMaterialProgress, target, {
      duration: 0.34,
      ease: [0.2, 0.8, 0.2, 1],
      onComplete: () => {
        if (target === 0 && !isSettingsOpenRef.current) {
          setIsSettingsMaterialMounted(false);
        }
      },
    });
    return () => controls.stop();
  }, [animateMotion, isSettingsMaterialMounted, isSettingsOpen, settingsMaterialProgress]);
  const [settingsPanel, setSettingsPanel] = useState<SettingsPanel>('today');
  const isClassDonationGoalReached = classDonation.enabled && isClassDonationCompleted(classDonation);
  const currentSettingsNavigationItem = SETTINGS_NAVIGATION_ITEMS.find((item) => item.panel === settingsPanel);
  const handleSettingsNavigationKeyDown = useCallback((event: React.KeyboardEvent<HTMLElement>) => {
    const navigationButtons: HTMLButtonElement[] = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-settings-nav-item]'),
    ];
    const currentIndex = navigationButtons.findIndex((button) => button === document.activeElement);
    if (currentIndex < 0) return;

    let nextIndex = currentIndex;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % navigationButtons.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + navigationButtons.length) % navigationButtons.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = navigationButtons.length - 1;
    } else {
      return;
    }

    const nextButton = navigationButtons[nextIndex];
    const nextItem = SETTINGS_NAVIGATION_ITEMS[nextIndex];
    if (!nextButton || !nextItem) return;
    event.preventDefault();
    nextButton.focus();
    setSettingsPanel(nextItem.panel);
  }, []);
  const [editingDay, setEditingDay] = useState<number>(() => getCurrentScheduleWeekday(scheduleClockOffsetSeconds));
  const [showCopyConfirm, setShowCopyConfirm] = useState(false);
  const [copyTargetDays, setCopyTargetDays] = useState<Set<number>>(() => new Set());
  const [pendingAuctionAction, setPendingAuctionAction] = useState<AuctionManagementAction | null>(null);
  const [isWeeklyAuctionClosing, setIsWeeklyAuctionClosing] = useState(false);
  const [isWeeklyAuctionCloseSlow, setIsWeeklyAuctionCloseSlow] = useState(false);
  useEffect(() => {
    if (!isWeeklyAuctionClosing) { setIsWeeklyAuctionCloseSlow(false); return undefined; }
    const timer = window.setTimeout(() => setIsWeeklyAuctionCloseSlow(true), 4000);
    return () => window.clearTimeout(timer);
  }, [isWeeklyAuctionClosing]);
  const weeklyAuctionClosingRef = useRef(false);
  const [weeklyAuctionCloseStatus, setWeeklyAuctionCloseStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
  const [weeklyAuctionCloseMessage, setWeeklyAuctionCloseMessage] = useState('');
  const [pendingAwardItemId, setPendingAwardItemId] = useState<string | null>(null);
  const [queuedAwardItems, setQueuedAwardItems] = useState<AuctionItem[]>([]);
  const [temporaryVisibleAuctionItemIds, setTemporaryVisibleAuctionItemIds] = useState<Set<string>>(() => new Set());
  const [awardPresentation, setAwardPresentation] = useState<AuctionAwardPresentation | null>(null);
  const awardPresentationRef = useRef(awardPresentation);
  awardPresentationRef.current = awardPresentation;
  const awardQueueAdvanceRef = useRef<{ key: string; dueAt: number } | null>(null);
  const [scheduleFocusTick, setScheduleFocusTick] = useState(() => getServerSyncedNow());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);
  const settingsDialogRef = useRef<HTMLDivElement>(null);
  const awardConfirmDialogRef = useRef<HTMLDivElement>(null);
  const awardPresentationDialogRef = useRef<HTMLDivElement>(null);
  const awardReturnFocusRef = useRef<HTMLElement>(null);
  const auctionActionDialogRef = useRef<HTMLDivElement>(null);
  const auctionActionReturnFocusRef = useRef<HTMLButtonElement>(null);
  const announcementLaunchButtonRef = useRef<HTMLButtonElement>(null);
  const currencyPanelTriggerRef = useRef<HTMLButtonElement>(null);
  const youtubePanelTriggerRef = useRef<HTMLButtonElement>(null);
  const classwordPanelTriggerRef = useRef<HTMLButtonElement>(null);
  const questionPanelTriggerRef = useRef<HTMLButtonElement>(null);
  const noticeInputRef = useRef<HTMLTextAreaElement>(null);
  const backgroundMusicRef = useRef<HTMLAudioElement>(null);
  const isMusicLoadingRef = useRef(false);
  const skipNoticeAutoSaveRef = useRef(false);
  const scheduleListRef = useRef<HTMLUListElement>(null);
  const scheduleSlotRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const drawCasesRef = useRef(drawCases);
  const hasSettingsChildModal = pendingAwardItemId !== null
    || pendingAuctionAction !== null
    || awardPresentation !== null;

  useModalFocus({
    dialogRef: settingsDialogRef,
    isOpen: isSettingsMaterialMounted,
    onDismiss: () => setIsSettingsOpen(false),
    isDismissible: !hasSettingsChildModal,
    returnFocusRef: settingsTriggerRef,
  });
  useModalFocus({
    dialogRef: awardConfirmDialogRef,
    isOpen: pendingAwardItemId !== null,
    onDismiss: () => setPendingAwardItemId(null),
    returnFocusRef: awardReturnFocusRef,
  });
  useModalFocus({
    dialogRef: auctionActionDialogRef,
    isOpen: pendingAuctionAction !== null,
    onDismiss: () => setPendingAuctionAction(null),
    isDismissible: !isWeeklyAuctionClosing,
    returnFocusRef: auctionActionReturnFocusRef,
  });
  useModalFocus({
    dialogRef: awardPresentationDialogRef,
    isOpen: awardPresentation !== null,
    onDismiss: () => setAwardPresentation(null),
    isDismissible: Boolean(awardPresentation?.error) || (awardPresentation?.hasRevealed === true && queuedAwardItems.length === 0),
    returnFocusRef: awardReturnFocusRef,
  });
  const repeatPickEnabledRef = useRef(repeatPickEnabled);
  const drawRollingTimeoutRef = useRef<number | null>(null);
  const drawResolveTimeoutRef = useRef<number | null>(null);
  const drawHideTimeoutRef = useRef<number | null>(null);
  const drawLaunchTokenRef = useRef(0);
  const queuedStudentDrawAfterResetRef = useRef(false);
  const drawCaseSwitchKeyboardTimeoutRef = useRef<number | null>(null);
  const rosterInputRefs = useRef(new Map<number, HTMLInputElement>());
  const drawCaseMenuRef = useRef<HTMLDivElement>(null);
  const youtubeSearchInputRef = useRef<HTMLInputElement>(null);
  const currencyStudentNumberInputRef = useRef<HTMLInputElement>(null);
  const youtubeFavoriteLongPressTimeoutRef = useRef<number | null>(null);
  const skipNextYoutubeFavoriteClickRef = useRef(false);
  const sharedSettingsHydratedRef = useRef(!isSupabaseSettingsEnabled);
  const sharedSettingsSaveTimeoutRef = useRef<number | null>(null);
  const lastSharedSettingsUpdatedAtRef = useRef<string | null>(null);
  const knownWeeklyMissionRewardIdsRef = useRef<Set<string>>(new Set());
  const knownAuctionAwardKeysRef = useRef<Set<string>>(new Set());
  const currencyResetGenerationRef = useRef(0);
  const skipNextSharedSettingsSaveRef = useRef(false);
  const isSharedSettingsSavePendingRef = useRef(false);
  const currencyBalancesRef = useRef(currencyBalances);
  const currencyHistoryRef = useRef(currencyHistory);
  const auctionAwardsRef = useRef(auctionAwards);
  const isEditingSubjectCatalogRef = useRef(false);
  useEffect(() => {
    if (!isSettingsOpen && isEditingSubjectCatalogRef.current) {
      isEditingSubjectCatalogRef.current = false;
      setSubjectCatalogEditCommitVersion((previous) => previous + 1);
    }
  }, [isSettingsOpen]);
  useEffect(() => {
    if ((!isSettingsOpen || settingsPanel !== 'missions') && isEditingAuctionMissionRef.current) {
      isEditingAuctionMissionRef.current = false;
      setAuctionMissionEditCommitVersion(previous => previous + 1);
    }
  }, [isSettingsOpen, settingsPanel]);
  const activeDrawCase =
    drawCases.find((caseState) => caseState.id === activeDrawCaseId) ??
    drawCases[0] ??
    createDefaultCaseState(getCaseLabelByIndex(0));

  currencyBalancesRef.current = currencyBalances;
  currencyHistoryRef.current = currencyHistory;
  auctionAwardsRef.current = auctionAwards;

  useEffect(() => {
    if (!isCurrencyPanelOpen) {
      setCurrencyStudentNumberInput('');
      setCurrencyBalanceInput('');
      setIsCurrencyDirectInputVisible(false);
      setEditingCurrencyNumber(null);
      setCurrencyAdjustmentTarget('student');
      setCurrencyAdjustmentSummary(null);
      setCurrencyGroupStudentNumbers([]);
      return;
    }

    if (currencyAdjustmentTarget !== 'student') return;

    const focusTimeoutId = window.setTimeout(() => {
      currencyStudentNumberInputRef.current?.focus();
      currencyStudentNumberInputRef.current?.select();
    }, 0);
    return () => window.clearTimeout(focusTimeoutId);
  }, [currencyAdjustmentTarget, isCurrencyPanelOpen]);

  useEffect(() => {
    const audio = getSharedBackgroundMusicAudio();
    if (!audio) return;

    backgroundMusicRef.current = audio;

    const markAvailable = () => setIsMusicAvailable(true);
    const markPlaying = () => {
      isMusicLoadingRef.current = false;
      setIsMusicPlaying(true);
      setIsMusicLoading(false);
    };
    const markPaused = () => {
      isMusicLoadingRef.current = false;
      setIsMusicPlaying(false);
      setIsMusicLoading(false);
    };
    const markLoading = () => {
      if (!audio.paused) {
        setIsMusicLoading(true);
      }
    };
    const markUnavailable = () => {
      isMusicLoadingRef.current = false;
      setIsMusicAvailable(false);
      setIsMusicPlaying(false);
      setIsMusicLoading(false);
    };

    setIsMusicAvailable(!audio.error);
    setIsMusicPlaying(!audio.paused);
    setIsMusicLoading(false);

    audio.addEventListener('canplay', markAvailable);
    audio.addEventListener('play', markPlaying);
    audio.addEventListener('playing', markPlaying);
    audio.addEventListener('pause', markPaused);
    audio.addEventListener('waiting', markLoading);
    audio.addEventListener('stalled', markLoading);
    audio.addEventListener('error', markUnavailable);

    return () => {
      audio.removeEventListener('canplay', markAvailable);
      audio.removeEventListener('play', markPlaying);
      audio.removeEventListener('playing', markPlaying);
      audio.removeEventListener('pause', markPaused);
      audio.removeEventListener('waiting', markLoading);
      audio.removeEventListener('stalled', markLoading);
      audio.removeEventListener('error', markUnavailable);
      if (backgroundMusicRef.current === audio) {
        backgroundMusicRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isSettingsOpen && settingsPanel === 'auction') return;
    isEditingAuctionItemRef.current = false;
    setTemporaryVisibleAuctionItemIds((previous) => (
      previous.size > 0 ? new Set() : previous
    ));
  }, [isSettingsOpen, settingsPanel]);

  useEffect(() => {
    if (!isSettingsOpen || settingsPanel !== 'subjects') return;
    setSelectedSubjectWeekKey(
      getDefaultSubjectWeekKeyForDate(getAdjustedScheduleDate(getServerSyncedNow(), scheduleClockOffsetSeconds)),
    );
  }, [isSettingsOpen, settingsPanel, scheduleClockOffsetSeconds]);

  const resolvedActiveDrawCaseId = activeDrawCase.id;
  const selectedDrawSettingsCaseIndex = drawCases.findIndex((caseState) => caseState.id === drawSettingsCaseId);
  const selectedDrawSettingsCase =
    drawCases[selectedDrawSettingsCaseIndex] ??
    drawCases[0] ??
    createDefaultCaseState(getCaseLabelByIndex(0));
  const selectedDrawSettingsBounds = getCaseBounds(selectedDrawSettingsCase);
  const settingsStudentNumbers = Array.from(
    { length: selectedDrawSettingsBounds.totalCount },
    (_, index) => selectedDrawSettingsBounds.minNumber + index,
  );
  const assignedStudentNameCount = settingsStudentNumbers.filter(
    (studentNumber) => getStudentName(selectedDrawSettingsCase, studentNumber).length > 0,
  ).length;
  const syncedStudentRosterBulkInput = buildStudentRosterBulkInput(selectedDrawSettingsCase, settingsStudentNumbers);
  const selectedDrawSettingsCaseData = getCaseDrawData(selectedDrawSettingsCase, repeatPickEnabled);
  const selectedDrawHistoryEntries = selectedDrawSettingsCaseData.historyEntries;
  const selectedDrawHistoryDisplayEntries = getUniqueDrawHistoryEntries(selectedDrawHistoryEntries);
  const reservedDrawCount = selectedDrawSettingsCase.hiddenNumberQueue.length;
  const editingDaySchedule = weeklySchedule[editingDay] || [];
  const activeWeekdayScheduleCount = WEEKDAYS.filter((day) => (weeklySchedule[day] || []).length > 0).length;
  const subjectWeekOptions = buildSubjectWeekOptions(getAdjustedScheduleDate(getServerSyncedNow(), scheduleClockOffsetSeconds));
  const selectedSubjectWeekLabel =
    subjectWeekOptions.find((option) => option.key === selectedSubjectWeekKey)?.dateLabel ??
    getWeekOptionLabel(selectedSubjectWeekKey);
  const subjectClassSlotsByDay = WEEKDAYS.reduce<Record<number, ScheduleSlot[]>>((slotsByDay, day) => {
    slotsByDay[day] = (weeklySchedule[day] || []).filter(isSubjectEditableClassSlot);
    return slotsByDay;
  }, {});
  const subjectPeriodKeys = Array.from(
    new Set(
      WEEKDAYS.flatMap((day) => subjectClassSlotsByDay[day].map((slot) => getScheduleSubjectKey(slot))),
    ),
  ).sort((a, b) => {
    const numericA = Number(a);
    const numericB = Number(b);
    if (Number.isFinite(numericA) && Number.isFinite(numericB)) return numericA - numericB;
    return a.localeCompare(b, 'ko');
  });
  const selectedDrawSettingsCaseLabel = normalizeCaseLabel(
    selectedDrawSettingsCase.label,
    getCaseLabelByIndex(Math.max(selectedDrawSettingsCaseIndex, 0)),
  );
  const activeDrawLabel = normalizeCaseLabel(activeDrawCase.label, '학생 추첨');
  const activeDrawCaseData = getCaseDrawData(activeDrawCase, repeatPickEnabled);
  const activeQueuedDrawInstruction = getHiddenQueueInstruction(
    activeDrawCase,
    activeDrawCaseData.historyEntries[0]?.kind !== 'repeat',
  );
  const shouldTriggerImmediateDrawReset =
    activeDrawCaseData.totalCount > 0 &&
    activeDrawCaseData.availableNumbers.length === 0 &&
    activeQueuedDrawInstruction === null &&
    (activeDrawCase.currentResult !== null || activeDrawCase.historyEntries.length > 0) &&
    !isStudentDrawing &&
    !isDrawResetVisible;
  const isDrawLocked = isStudentDrawing || isDrawResetVisible || isDrawAutoResetPending;
  const scheduleYoutubeVideoIds = scheduleYoutubeUrls
    .map((url) => extractYoutubeVideoId(url))
    .filter((videoId): videoId is string => videoId !== null);
  const scheduleYoutubeCount = scheduleYoutubeUrls.length;
  const boundedActiveScheduleYoutubeIndex =
    scheduleYoutubeCount > 0
      ? Math.max(0, Math.min(activeScheduleYoutubeIndex, scheduleYoutubeCount - 1))
      : 0;
  const scheduleYoutubePlaylistItems = scheduleYoutubeUrls.map((url, index) => {
    const metadata = scheduleYoutubeMetadataMap[url];
    return {
      url,
      number: index + 1,
      title: metadata?.title || `영상 ${index + 1}`,
      channelTitle: metadata?.channelTitle || '',
      isActive: index === boundedActiveScheduleYoutubeIndex,
    };
  });
  const activeScheduleYoutubeItem = scheduleYoutubePlaylistItems[boundedActiveScheduleYoutubeIndex] ?? null;
  const hasScheduleYoutubePlaylist = scheduleYoutubeCount > 0;
  const hasScheduleYoutubeFavorites = scheduleYoutubeFavorites.length > 0;

  const getPersistableAuctionMissions = () =>
    hasBlankAuctionMissionDraft(auctionMissions)
      ? lastPersistedAuctionMissionsRef.current
      : normalizeAuctionMissions(auctionMissions);
  const todayClassroomRoleDateKey = getTodayClassroomRoleDateKey();
  const isTodayClassroomRoleSchoolDay = isClassroomRoleSchoolDay(todayClassroomRoleDateKey);
  const todayClassroomRoleAssignments = getClassroomRoleAssignments(
    { ...classroomRoleMission, enabled: true },
    todayClassroomRoleDateKey,
  );
  const previousClassroomRoleDateKey = getPreviousClassroomRoleSchoolDateKey(todayClassroomRoleDateKey);
  const activeClassroomRoleDateKey = classroomRoleDay === 'previous' ? previousClassroomRoleDateKey : todayClassroomRoleDateKey;
  const activeClassroomRoleAssignments = getClassroomRoleAssignments(
    { ...classroomRoleMission, enabled: true },
    activeClassroomRoleDateKey,
  );
  const hasUnpaidClassroomRoleReward = classroomRoleMission.enabled
    && isTodayClassroomRoleSchoolDay
    && todayClassroomRoleAssignments.some(({ studentNumber }) => (
      classroomRoleMission.results[todayClassroomRoleDateKey]?.[String(studentNumber)] === undefined
    ));

  const unpaidClassroomRoleRewardCount = hasUnpaidClassroomRoleReward
    ? todayClassroomRoleAssignments.filter(({ studentNumber }) => (
      classroomRoleMission.results[todayClassroomRoleDateKey]?.[String(studentNumber)] === undefined
    )).length
    : 0;

  const teacherSettingsBaseRef = useRef<Record<string, unknown>>({});
  const teacherSettingsPersistedBaseRef = useRef<Record<string, unknown>>({});
  const teacherCommandQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const teacherSettingsSavingRef = useRef(false);
  const initialSettingsLoadRef = useRef<InitialLoadRetryHandle | null>(null);
  const teacherSettingsErrorRef = useRef(false);
  const [teacherSettingsSaveVersion, setTeacherSettingsSaveVersion] = useState(0);
  const [teacherSettingsSaveError, setTeacherSettingsSaveError] = useState('');
  const [teacherRefreshPending, setTeacherRefreshPending] = useState(false);
  const teacherRefreshPendingRef = useRef(false);
  const executeStorageCommand = async (command: Parameters<typeof executeTeacherStorageCommand>[0], clickedAt?: number) => {
    const requestStartedAt = performance.now();
    const timing = { requestId: command.requestId, action: command.action, clickedAt: clickedAt ?? requestStartedAt, requestStartedAt };
    let saved: Awaited<ReturnType<typeof executeTeacherStorageCommand>>;
    try { saved = await executeTeacherStorageCommand(command); }
    catch (error) { recordSaveTiming({ ...timing, outcome: 'failed' }); throw error; }
    recordSaveTiming({ ...timing, outcome: 'saved' });
    if (saved.refreshPending) { teacherRefreshPendingRef.current = true; setTeacherRefreshPending(true); markSaveRefreshPending(0); }
    return saved;
  };
  const [isTeacherSettingsRetrying, setIsTeacherSettingsRetrying] = useState(false);
  const [isTeacherSettingsHydrated, setIsTeacherSettingsHydrated] = useState(!isSupabaseSettingsEnabled);
  // 불러오기 실패 후에는 기존처럼 화면을 열어 두고 오류 알림의 다시 확인으로 복구한다.
  const isTeacherSettingsLoading = !isTeacherSettingsHydrated && (!teacherSettingsSaveError || isTeacherSettingsRetrying);
  const showsSettingsPanelLoading = isTeacherSettingsLoading && !SELF_LOADING_SETTINGS_PANELS.has(settingsPanel);
  const [teacherSettingsConflict, setTeacherSettingsConflict] = useState(false);
  teacherSettingsErrorRef.current = Boolean(teacherSettingsSaveError);

  const buildSharedSettingsSnapshot = (): SharedSchoolTimerSettings => ({
    version: 1,
    weeklySchedule,
    weeklySubjects,
    subjectCatalog,
    scheduleNotice,
    scheduleNoticeHighlights,
    isNoticeEnabled,
    scheduleClockOffsetSeconds,
    scheduleYoutubeUrls,
    scheduleYoutubeFavorites,
    isScheduleYoutubeVisible,
    randomDraw: {
      activeCaseId: resolvedActiveDrawCaseId,
      repeatPickEnabled,
      cases: drawCases,
    },
    manualTimer: {
      totalTime: manualTotalTime,
      isVisible: isExtraTimerVisible,
    },
    currencyBalances,
    currencyHistory,
    auctionItems,
    auctionBids,
    auctionBidHistory,
    auctionAwards,
    auctionMissions: getPersistableAuctionMissions(),
    classroomRoleMission,
    studentMissionVisibility,
    classDonation,
    studentEmotionHistory,
    studentPets: studentPetStates,
    studentLife,
    dailyWriting,
    bookstoreSettings: normalizeBookstoreSettings(bookstoreSettings),
    studentEconomy: studentEconomyStates,
    studentShopCatalog,
    studentStockMarket,
    classPrepRelease,
    tournament,
  });

  const latestTeacherSnapshotRef = useRef<Record<string, unknown>>({});
  latestTeacherSnapshotRef.current = { ...buildSharedSettingsSnapshot() };
  const initialTeacherSnapshotRef = useRef(latestTeacherSnapshotRef.current);
  const initialTeacherStoredChangesRef = useRef<TeacherSettingChange[] | null>(null);

  const applySharedSettingsSnapshot = (
    remoteSettings: SharedSchoolTimerSettings,
    options: { applyManualTimer: boolean },
  ) => {
    teacherSettingsBaseRef.current = { ...remoteSettings };
    skipNextSharedSettingsSaveRef.current = true;
    setWeeklySchedule(remoteSettings.weeklySchedule);
    if (!hasUnsavedWeeklySubjectsRef.current) {
      const nextWeeklySubjects = normalizeWeeklySubjects(remoteSettings.weeklySubjects);
      weeklySubjectsRef.current = nextWeeklySubjects;
      setWeeklySubjects(nextWeeklySubjects);
    }
    if (!hasUnsavedSubjectCatalogRef.current && !isEditingSubjectCatalogRef.current) {
      setSubjectCatalog(normalizeSubjectCatalog(remoteSettings.subjectCatalog));
    }
    if (!isEditingNoticeRef.current) {
      setScheduleNotice(remoteSettings.scheduleNotice);
      setScheduleNoticeHighlights(remoteSettings.scheduleNoticeHighlights || []);
      setNoticeDraft(remoteSettings.scheduleNotice);
      setIsNoticeEnabled(remoteSettings.isNoticeEnabled);
    }
    setScheduleClockOffsetSeconds(remoteSettings.scheduleClockOffsetSeconds);
    setScheduleYoutubeUrls(remoteSettings.scheduleYoutubeUrls);
    setScheduleYoutubeFavorites(remoteSettings.scheduleYoutubeFavorites);
    setIsScheduleYoutubeVisible(
      remoteSettings.scheduleYoutubeUrls.length > 0 && remoteSettings.isScheduleYoutubeVisible,
    );
    setHasMountedScheduleYoutubePlayer(
      remoteSettings.scheduleYoutubeUrls.length > 0 && remoteSettings.isScheduleYoutubeVisible,
    );
    setShouldAutoplayScheduleYoutube(false);
    setActiveDrawCaseId(remoteSettings.randomDraw.activeCaseId);
    setRepeatPickEnabled(remoteSettings.randomDraw.repeatPickEnabled);
    setDrawCases(remoteSettings.randomDraw.cases);
    setDrawSettingsCaseId(remoteSettings.randomDraw.activeCaseId);
    const remoteBalances = normalizeCurrencyBalances(remoteSettings.currencyBalances);
    const remoteHistory = normalizeCurrencyHistory(remoteSettings.currencyHistory);
    knownWeeklyMissionRewardIdsRef.current = getWeeklyMissionRewardIds(remoteHistory);
    knownAuctionAwardKeysRef.current = getAuctionAwardKeys(remoteSettings.auctionAwards);
    setCurrencyBalances(remoteBalances);
    setCurrencyHistory(remoteHistory);
    if (!isEditingAuctionItemRef.current && !hasUnsavedAuctionItemsRef.current) {
      setAuctionItems(normalizeAuctionItems(remoteSettings.auctionItems));
    }
    setAuctionBids(normalizeAuctionBids(remoteSettings.auctionBids, AUCTION_ITEM_IDS));
    setAuctionBidHistory(normalizeAuctionBidHistory(remoteSettings.auctionBidHistory, AUCTION_ITEM_IDS));
    setAuctionAwards(normalizeAuctionAwards(remoteSettings.auctionAwards, AUCTION_ITEM_IDS));
    setClassroomRoleMission(normalizeClassroomRoleMissionSettings(remoteSettings.classroomRoleMission));
    setStudentMissionVisibility(normalizeStudentMissionVisibility(remoteSettings.studentMissionVisibility));
    setClassDonation(normalizeClassDonationSettings(remoteSettings.classDonation));
    setStudentEmotionHistory(normalizeStudentEmotionHistory(remoteSettings.studentEmotionHistory));
    setStudentPetStates(normalizeStudentPetStates(remoteSettings.studentPets));
    setStudentLife(normalizeCurrentStudentLifeState(remoteSettings.studentLife));
    setDailyWriting(normalizeDailyWritingState(remoteSettings.dailyWriting));
    if (!isEditingBookstoreRef.current) {
      setBookstoreSettings(normalizeBookstoreSettings(remoteSettings.bookstoreSettings));
    }
    setStudentEconomyStates(normalizeStudentEconomyStates(remoteSettings.studentEconomy));
    setStudentShopCatalog(normalizeStudentShopCatalog(remoteSettings.studentShopCatalog));
    setStudentStockMarket(normalizeStudentStockMarket(remoteSettings.studentStockMarket));
    setClassPrepRelease(remoteSettings.classPrepRelease);
    setTournament(remoteSettings.tournament);
    if (!isEditingAuctionMissionRef.current && !hasBlankAuctionMissionDraftRef.current) {
      const remoteAuctionMissions = normalizeAuctionMissions(remoteSettings.auctionMissions);
      lastPersistedAuctionMissionsRef.current = remoteAuctionMissions;
      setAuctionMissions(remoteAuctionMissions);
    }
    const canApplyManualTimer =
      options.applyManualTimer &&
      !manualTimerStateRef.current.isRunning &&
      manualTimerStateRef.current.timeLeft === manualTimerStateRef.current.totalTime;

    if (canApplyManualTimer) {
      setManualTotalTime(remoteSettings.manualTimer.totalTime);
      setManualTimeLeft(remoteSettings.manualTimer.totalTime);
      setManualIsRunning(false);
      setManualEndTime(null);
      setIsExtraTimerVisible(remoteSettings.manualTimer.isVisible);
    }
  };

  const initializeTeacherSettings = (remoteRow: Awaited<ReturnType<typeof loadSharedSettingsRow>>) => {
    if (sharedSettingsHydratedRef.current) return;
    const initialDraft = teacherStorageDrafts.load(initialTeacherSettingsEditorScope);
    let earlyChanges = mergeInitialTeacherSettingsChanges(
      initialTeacherStoredChangesRef.current ?? loadInitialTeacherSettingsChanges(),
      createTeacherSettingsChanges(initialTeacherSnapshotRef.current, latestTeacherSnapshotRef.current),
    );
    const remoteSettings = normalizeSharedSchoolTimerSettings(remoteRow?.value);
    if (!remoteSettings) throw new Error('SETTINGS_REFRESH_UNAVAILABLE');
    lastSharedSettingsUpdatedAtRef.current = remoteRow?.updated_at ?? null;
    teacherSettingsPersistedBaseRef.current = isStorageRecord(remoteRow?.value) ? remoteRow.value : {};
    setTeacherSettingsConflict(false);
    setTeacherSettingsSaveError('');
    applySharedSettingsSnapshot(remoteSettings, { applyManualTimer: true });
    const pending = teacherStorageDrafts.load(teacherCommandScope({ action: 'teacher.settings.patch', payload: {} }));
    const editorChanges = loadTeacherSettingsEditor();
    let editorNeedsSave = false;
    if (editorChanges.length > 0) {
      const restored = normalizeSharedSchoolTimerSettings(applyAcknowledgedTeacherChanges({ ...remoteSettings }, editorChanges));
      if (restored) {
        const pendingEditorFields = new Set(createTeacherSettingsChanges(remoteSettings, restored).map(change => change.field));
        editorNeedsSave = pendingEditorFields.size > 0;
        if (editorNeedsSave) {
          applySharedSettingsSnapshot(restored, { applyManualTimer: true });
          teacherSettingsBaseRef.current = { ...remoteSettings };
          teacherSettingsPersistedBaseRef.current = applyAcknowledgedTeacherChanges(teacherSettingsPersistedBaseRef.current,
            editorChanges.filter(change => pendingEditorFields.has(change.field)).map(change => ({ ...change, after: change.before })));
        } else {
          void confirmTeacherSettingsEditor(getTeacherSettingsEditorRequestId());
        }
      }
    }
    if (pending || editorNeedsSave) setTeacherSettingsSaveError(isTeacherStorageCommandPaused({ action: 'teacher.settings.patch', payload: {} })
      ? '중단된 설정 변경을 보관했습니다. 다시 저장해 주세요.' : '보관된 설정 변경이 있어요. 저장 결과를 확인해 주세요.');
    const restoredSettings = applyAcknowledgedTeacherChanges({ ...remoteSettings }, editorChanges);
    const earlyAuctionChange = earlyChanges.find(change => change.field === 'auctionItems');
    if (earlyAuctionChange) {
      const initialItems = normalizeAuctionItems(earlyAuctionChange.before);
      const editedItems = normalizeAuctionItems(earlyAuctionChange.after).filter(item => (
        JSON.stringify(item) !== JSON.stringify(initialItems.find(initial => initial.id === item.id))
      ));
      const mergedItems = normalizeAuctionItems(restoredSettings.auctionItems).map(item => (
        editedItems.find(edited => edited.id === item.id) ?? item
      ));
      earlyChanges = earlyChanges.map(change => change.field === 'auctionItems' ? {
        ...change,
        after: [...mergedItems, ...editedItems.filter(item => !mergedItems.some(merged => merged.id === item.id))],
      } : change);
    }
    const preserved = normalizeSharedSchoolTimerSettings(applyAcknowledgedTeacherChanges(restoredSettings, earlyChanges));
    if (preserved) {
      applySharedSettingsSnapshot(preserved, { applyManualTimer: true });
      if (hasUnsavedWeeklySubjectsRef.current) {
        weeklySubjectsRef.current = preserved.weeklySubjects;
        setWeeklySubjects(preserved.weeklySubjects);
      }
      if (hasUnsavedSubjectCatalogRef.current) setSubjectCatalog(preserved.subjectCatalog);
      auctionItemsRef.current = preserved.auctionItems;
      setAuctionItems(preserved.auctionItems);
      latestTeacherSnapshotRef.current = { ...preserved };
    }
    teacherSettingsBaseRef.current = { ...remoteSettings };
    if (initialDraft && preserved) {
      const migrated = saveTeacherSettingsEditor(createTeacherSettingsChanges(remoteSettings, preserved, teacherSettingsPersistedBaseRef.current));
      void teacherStorageDrafts.flush().then(async () => {
        const editor = teacherStorageDrafts.load({ studentNumber: 0, feature: 'teacher.settings.editor', entityId: 'classroom' });
        if (migrated.status !== 'invalid' && (migrated.durable || editor?.durable)) {
          const confirmed = await teacherStorageDrafts.confirmDurable(initialTeacherSettingsEditorScope, initialDraft.draft.requestId);
          if (!confirmed && teacherStorageDrafts.load(initialTeacherSettingsEditorScope)?.draft.requestId === initialDraft.draft.requestId) {
            teacherStorageDrafts.replace(initialTeacherSettingsEditorScope, { changes: [] });
          }
        }
      });
    }
    sharedSettingsHydratedRef.current = true;
    setIsTeacherSettingsHydrated(true);
    if (earlyChanges.length > 0) skipNextSharedSettingsSaveRef.current = false;
    setTeacherSettingsSaveVersion(previous => previous + 1);
  };
  const initializeTeacherSettingsRef = useRef(initializeTeacherSettings);
  initializeTeacherSettingsRef.current = initializeTeacherSettings;

  useEffect(() => {
    if (!isSupabaseSettingsEnabled) return;

    const initialLoad = startInitialLoadWithRetry({
      load: () => Promise.all([teacherStorageDrafts.ready(), loadInitialTeacherSettingsRow()]),
      isSettled: () => sharedSettingsHydratedRef.current,
      acquire: () => {
        if (teacherSettingsSavingRef.current) return false;
        teacherSettingsSavingRef.current = true;
        return true;
      },
      release: () => { teacherSettingsSavingRef.current = false; },
      onAttemptFailure: (error) => console.error('Failed to load shared settings from Supabase.', error),
      onFinalFailure: () => {
        if (!sharedSettingsHydratedRef.current) {
          setTeacherSettingsSaveError('설정을 불러오지 못했어요. 저장 다시 확인을 눌러 주세요.');
        }
      },
      onSuccess: ([, remoteRow]) => {
        initializeTeacherSettingsRef.current(remoteRow);
        const letterDraft = teacherStorageDrafts.load(teacherCommandScope({ action: 'teacher.mail.send', payload: {} }))?.draft.payload;
        if (isStorageRecord(letterDraft) && typeof letterDraft.title === 'string' && typeof letterDraft.content === 'string') {
          setMailTitle(letterDraft.title);
          setMailContent(letterDraft.content);
          if (typeof letterDraft.senderLabel === 'string' && TEACHER_MAIL_SENDERS.some((sender) => sender === letterDraft.senderLabel)) {
            setMailSender(letterDraft.senderLabel);
          }
          if (Array.isArray(letterDraft.recipients)) {
            setMailRecipients(getTeacherLetterRecipients(letterDraft.recipients));
            setIsStartingTeacherConversation(true);
          }
          setMailStatus(isTeacherStorageCommandPaused({ action: 'teacher.mail.send', payload: {} })
            ? '중단된 편지를 보관했습니다. 다시 보내 주세요.' : '이전 편지의 저장 결과를 확인하지 못했어요. 내용이 보관되어 있습니다.');
        }
      },
    });
    initialSettingsLoadRef.current = initialLoad;

    return () => {
      initialLoad.cancel();
      if (initialSettingsLoadRef.current === initialLoad) initialSettingsLoadRef.current = null;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('weeklySchedule', JSON.stringify(weeklySchedule));
  }, [weeklySchedule]);

  useEffect(() => {
    const normalizedSubjects = normalizeWeeklySubjects(weeklySubjects);
    if (Object.keys(normalizedSubjects).length > 0) {
      localStorage.setItem(WEEKLY_SUBJECTS_STORAGE_KEY, JSON.stringify(normalizedSubjects));
      return;
    }
    localStorage.removeItem(WEEKLY_SUBJECTS_STORAGE_KEY);
  }, [weeklySubjects]);

  useEffect(() => {
    localStorage.setItem(SUBJECT_CATALOG_STORAGE_KEY, JSON.stringify(normalizeSubjectCatalog(subjectCatalog, [])));
  }, [subjectCatalog]);

  useEffect(() => {
    localStorage.setItem('scheduleNotice', scheduleNotice);
  }, [scheduleNotice]);

  useEffect(() => {
    const normalizedHighlights = normalizeNoticeHighlightRanges(scheduleNoticeHighlights, scheduleNotice);
    if (normalizedHighlights.length > 0) {
      localStorage.setItem(SCHEDULE_NOTICE_HIGHLIGHTS_STORAGE_KEY, JSON.stringify(normalizedHighlights));
      return;
    }
    localStorage.removeItem(SCHEDULE_NOTICE_HIGHLIGHTS_STORAGE_KEY);
  }, [scheduleNoticeHighlights, scheduleNotice]);

  useEffect(() => {
    localStorage.setItem('scheduleNoticeEnabled', String(isNoticeEnabled));
  }, [isNoticeEnabled]);

  useEffect(() => {
    localStorage.setItem('scheduleClockOffsetSeconds', String(scheduleClockOffsetSeconds));
  }, [scheduleClockOffsetSeconds]);

  useEffect(() => {
    if (classPrepRelease) localStorage.setItem(CLASS_PREP_RELEASE_STORAGE_KEY, JSON.stringify(classPrepRelease));
    else localStorage.removeItem(CLASS_PREP_RELEASE_STORAGE_KEY);
  }, [classPrepRelease]);

  useEffect(() => {
    if (!isSupabaseSettingsEnabled) storeTournament(tournament);
  }, [tournament]);


  useEffect(() => {
    if (scheduleYoutubeUrls.length > 0) {
      localStorage.setItem(SCHEDULE_YOUTUBE_URLS_STORAGE_KEY, JSON.stringify(scheduleYoutubeUrls));
      localStorage.removeItem(SCHEDULE_YOUTUBE_LEGACY_URL_STORAGE_KEY);
      return;
    }
    localStorage.removeItem(SCHEDULE_YOUTUBE_URLS_STORAGE_KEY);
    localStorage.removeItem(SCHEDULE_YOUTUBE_LEGACY_URL_STORAGE_KEY);
  }, [scheduleYoutubeUrls]);

  useEffect(() => {
    if (scheduleYoutubeFavorites.length > 0) {
      localStorage.setItem(SCHEDULE_YOUTUBE_FAVORITES_STORAGE_KEY, JSON.stringify(scheduleYoutubeFavorites));
      return;
    }
    localStorage.removeItem(SCHEDULE_YOUTUBE_FAVORITES_STORAGE_KEY);
  }, [scheduleYoutubeFavorites]);

  useEffect(() => {
    if (Object.keys(scheduleYoutubeMetadataMap).length > 0) {
      localStorage.setItem(SCHEDULE_YOUTUBE_METADATA_STORAGE_KEY, JSON.stringify(scheduleYoutubeMetadataMap));
      return;
    }
    localStorage.removeItem(SCHEDULE_YOUTUBE_METADATA_STORAGE_KEY);
  }, [scheduleYoutubeMetadataMap]);

  useEffect(() => {
    if (scheduleYoutubeUrls.length > 0) {
      localStorage.setItem(SCHEDULE_YOUTUBE_VISIBLE_STORAGE_KEY, String(isScheduleYoutubeVisible));
      return;
    }
    localStorage.removeItem(SCHEDULE_YOUTUBE_VISIBLE_STORAGE_KEY);
  }, [isScheduleYoutubeVisible, scheduleYoutubeUrls]);

  useEffect(() => {
    storeStudentEmotionHistory(studentEmotionHistory);
  }, [studentEmotionHistory]);

  useEffect(() => {
    if (!isSupabaseSettingsEnabled) storeStudentShopCatalog(studentShopCatalog);
  }, [studentShopCatalog]);

  useEffect(() => {
    if (!isSupabaseSettingsEnabled) storeStudentStockMarket(studentStockMarket);
  }, [studentStockMarket]);

  useEffect(() => {
    if (!isSupabaseSettingsEnabled) storeBookstoreSettings(bookstoreSettings);
  }, [bookstoreSettings]);

  useEffect(() => {
    if (!isSupabaseSettingsEnabled) storeDailyWritingState(dailyWriting);
  }, [dailyWriting]);

  useEffect(() => {
    if (isSupabaseSettingsEnabled) return;
    if (!storeClassDonationSettings(window.localStorage, classDonation)) {
      reportSaveFailure('donation', 'storage');
    }
  }, [classDonation]);

  useEffect(() => {
    if (isSupabaseSettingsEnabled) return;
    const snapshot = loadStoredStudentPetSnapshot();
    const stored = storeStudentPetSnapshot({ ...snapshot, auctionItems });
    if (!hasUnsavedAuctionItemsRef.current) return;
    if (stored) {
      hasUnsavedAuctionItemsRef.current = false;
      setAuctionItemsSaveStatus('saved');
    } else {
      reportSaveFailure('settings', 'storage');
      setAuctionItemsSaveErrorCode('storage');
      setAuctionItemsSaveStatus('error');
    }
  }, [auctionItems, auctionItemEditCommitVersion]);

  useEffect(() => {
    const hasBlankDraft = hasBlankAuctionMissionDraft(auctionMissions);
    hasBlankAuctionMissionDraftRef.current = hasBlankDraft;
    if (hasBlankDraft) return;

    const normalizedMissions = normalizeAuctionMissions(auctionMissions);
    lastPersistedAuctionMissionsRef.current = normalizedMissions;
    if (normalizedMissions.length > 0) {
      localStorage.setItem(AUCTION_MISSIONS_STORAGE_KEY, JSON.stringify(normalizedMissions));
      return;
    }
    localStorage.removeItem(AUCTION_MISSIONS_STORAGE_KEY);
  }, [auctionMissions]);

  useEffect(() => {
    storeClassroomRoleMissionSettings(classroomRoleMission);
  }, [classroomRoleMission]);

  useEffect(() => {
    storeStudentMissionVisibility(studentMissionVisibility);
  }, [studentMissionVisibility]);

  useEffect(() => {
    if (scheduleYoutubeVideoIds.length === 0) {
      setHasMountedScheduleYoutubePlayer(false);
      setShouldAutoplayScheduleYoutube(false);
      return;
    }

    if (isScheduleYoutubeVisible) {
      setHasMountedScheduleYoutubePlayer(true);
    }
  }, [isScheduleYoutubeVisible, scheduleYoutubeVideoIds.length]);

  useEffect(() => {
    if (scheduleYoutubeCount === 0) {
      setActiveScheduleYoutubeIndex(0);
      setIsScheduleYoutubePlaylistOpen(false);
      return;
    }
    setActiveScheduleYoutubeIndex((previous) => Math.max(0, Math.min(previous, scheduleYoutubeCount - 1)));
  }, [scheduleYoutubeCount]);

  useEffect(() => {
    drawCasesRef.current = drawCases;
  }, [drawCases]);

  useEffect(() => {
    repeatPickEnabledRef.current = repeatPickEnabled;
  }, [repeatPickEnabled]);

  useEffect(() => {
    setStudentRosterBulkInput(syncedStudentRosterBulkInput);
  }, [selectedDrawSettingsCase.id, syncedStudentRosterBulkInput]);

  useEffect(() => {
    setHiddenDrawResultInput(buildHiddenDrawResultInput(selectedDrawSettingsCase.hiddenNumberQueue));
  }, [selectedDrawSettingsCase.id, selectedDrawSettingsCase.hiddenNumberQueue]);

  useEffect(() => {
    persistRandomDrawState({
      activeCaseId: resolvedActiveDrawCaseId,
      repeatPickEnabled,
      cases: drawCases,
    });
  }, [drawCases, repeatPickEnabled, resolvedActiveDrawCaseId]);

  useEffect(() => {
    if (!isSupabaseSettingsEnabled) return;
    if (!sharedSettingsHydratedRef.current) {
      void teacherStorageDrafts.ready().then(() => {
        if (sharedSettingsHydratedRef.current) return;
        initialTeacherStoredChangesRef.current ??= loadInitialTeacherSettingsChanges();
        const changes = mergeInitialTeacherSettingsChanges(initialTeacherStoredChangesRef.current,
          createTeacherSettingsChanges(initialTeacherSnapshotRef.current, latestTeacherSnapshotRef.current));
        if (changes.length > 0 || teacherStorageDrafts.load(initialTeacherSettingsEditorScope)) {
          teacherStorageDrafts.replace(initialTeacherSettingsEditorScope, JSON.parse(JSON.stringify({ changes })));
        }
      });
      return;
    }
    syncTeacherSettingsEditor(createTeacherSettingsChanges(teacherSettingsBaseRef.current, buildSharedSettingsSnapshot(), teacherSettingsPersistedBaseRef.current));
    if (teacherSettingsSavingRef.current || teacherSettingsSaveError) return;

    if (
      skipNextSharedSettingsSaveRef.current &&
      !hasUnsavedWeeklySubjectsRef.current &&
      !hasUnsavedSubjectCatalogRef.current &&
      !hasUnsavedAuctionItemsRef.current
    ) {
      skipNextSharedSettingsSaveRef.current = false;
      return;
    }
    skipNextSharedSettingsSaveRef.current = false;

    if (
      isEditingSubjectCatalogRef.current ||
      isEditingAuctionMissionRef.current
    ) return;

    if (sharedSettingsSaveTimeoutRef.current !== null) {
      window.clearTimeout(sharedSettingsSaveTimeoutRef.current);
    }

    isSharedSettingsSavePendingRef.current = true;
    setSaveActivityPending(TEACHER_SETTINGS_SAVE_ACTIVITY, true);
    sharedSettingsSaveTimeoutRef.current = window.setTimeout(() => {
      sharedSettingsSaveTimeoutRef.current = null;
      setSaveActivityPending(TEACHER_SETTINGS_SAVE_ACTIVITY, false);
      const snapshot = buildSharedSettingsSnapshot();
      const auctionItemsEditVersionAtSave = auctionItemsEditVersionRef.current;
      if (hasUnsavedAuctionItemsRef.current) setAuctionItemsSaveStatus('pending');
      const changes = createTeacherSettingsChanges(teacherSettingsBaseRef.current, snapshot, teacherSettingsPersistedBaseRef.current);
      if (changes.length === 0) {
        isSharedSettingsSavePendingRef.current = false;
        if (hasUnsavedAuctionItemsRef.current) {
          hasUnsavedAuctionItemsRef.current = false;
          setAuctionItemsSaveStatus('saved');
        }
        return;
      }
      teacherSettingsSavingRef.current = true;
      let saveConfirmed = false;
      const editorRequestId = getTeacherSettingsEditorRequestId();
      void executeStorageCommand({ requestId: crypto.randomUUID(), action: 'teacher.settings.patch', payload: { changes } })
        .then(({ updatedAt, value }) => {
          if (value) lastSharedSettingsUpdatedAtRef.current = updatedAt;
          teacherSettingsBaseRef.current = applyAcknowledgedTeacherChanges(teacherSettingsBaseRef.current, changes);
          teacherSettingsPersistedBaseRef.current = applyAcknowledgedTeacherChanges(teacherSettingsPersistedBaseRef.current, changes);
          saveConfirmed = true;
          void confirmTeacherSettingsEditor(editorRequestId);
          if (hasUnsavedAuctionItemsRef.current && auctionItemsEditVersionAtSave === auctionItemsEditVersionRef.current
            && JSON.stringify(snapshot.auctionItems) === JSON.stringify(auctionItemsRef.current)) {
            hasUnsavedAuctionItemsRef.current = false;
            setAuctionItemsSaveStatus('saved');
          }
          if (JSON.stringify(snapshot.weeklySubjects) === JSON.stringify(weeklySubjectsRef.current)) hasUnsavedWeeklySubjectsRef.current = false;
          if (JSON.stringify(snapshot.subjectCatalog) === JSON.stringify(subjectCatalogRef.current)) hasUnsavedSubjectCatalogRef.current = false;
        })
        .catch((error) => {
          setTeacherSettingsConflict(error instanceof StorageCommandError && error.serverCode === 'TEACHER_SETTING_CONFLICT' && !error.uncertainWrite);
          setTeacherSettingsSaveError(teacherSettingsSaveErrorMessage(error));
          console.error('Failed to save shared settings to Supabase.', error);
          if (hasUnsavedAuctionItemsRef.current && auctionItemsEditVersionAtSave === auctionItemsEditVersionRef.current) {
            setAuctionItemsSaveErrorCode(classifySaveFailure(error) ?? 'unknown');
            setAuctionItemsSaveStatus('error');
          }
        })
        .finally(() => {
          teacherSettingsSavingRef.current = false;
          isSharedSettingsSavePendingRef.current = false;
          if (saveConfirmed) setTeacherSettingsSaveVersion(previous => previous + 1);
        });
    }, 700);

    return () => {
      if (sharedSettingsSaveTimeoutRef.current !== null) {
        window.clearTimeout(sharedSettingsSaveTimeoutRef.current);
        sharedSettingsSaveTimeoutRef.current = null;
      }
      setSaveActivityPending(TEACHER_SETTINGS_SAVE_ACTIVITY, false);
      if (!teacherSettingsSavingRef.current) isSharedSettingsSavePendingRef.current = false;
    };
  }, [
    weeklySchedule,
    weeklySubjects,
    subjectCatalog,
    scheduleNotice,
    scheduleNoticeHighlights,
    isNoticeEnabled,
    scheduleClockOffsetSeconds,
    scheduleYoutubeUrls,
    scheduleYoutubeFavorites,
    isScheduleYoutubeVisible,
    drawCases,
    repeatPickEnabled,
    resolvedActiveDrawCaseId,
    manualTotalTime,
    isExtraTimerVisible,
    currencyBalances,
    currencyHistory,
    auctionItems,
    auctionBids,
    auctionBidHistory,
    auctionAwards,
    auctionMissions,
    classroomRoleMission,
    studentMissionVisibility,
    classDonation,
    studentEmotionHistory,
    studentPetStates,
    studentLife,
    dailyWriting,
    bookstoreSettings,
    studentEconomyStates,
    studentShopCatalog,
    studentStockMarket,
    classPrepRelease,
    tournament,
    subjectCatalogEditCommitVersion,
    auctionItemEditCommitVersion,
    auctionMissionEditCommitVersion,
    teacherSettingsSaveVersion,
    teacherSettingsSaveError,
  ]);

  useEffect(() => {
    if (!isSupabaseSettingsEnabled) return;

    let isCancelled = false;
    let isChecking = false;
    let readFailures = 0;
    let nextReadAt = 0;

    const syncSharedSettingsFromRemote = async () => {
      if (
        document.visibilityState !== 'visible' || !navigator.onLine || Date.now() < nextReadAt ||
        !sharedSettingsHydratedRef.current ||
        teacherSettingsErrorRef.current ||
        teacherSettingsSavingRef.current ||
        createTeacherSettingsChanges(teacherSettingsBaseRef.current, latestTeacherSnapshotRef.current).length > 0 ||
        isChecking ||
        awardPresentationRef.current !== null ||
        isSharedSettingsSavePendingRef.current ||
        hasUnsavedWeeklySubjectsRef.current ||
        hasUnsavedSubjectCatalogRef.current ||
        hasUnsavedAuctionItemsRef.current ||
        isEditingNoticeRef.current ||
        isEditingSubjectCatalogRef.current ||
        isEditingAuctionItemRef.current ||
        isEditingBookstoreRef.current
      ) return;
      isChecking = true;
      const refreshVersion = getSaveRefreshVersion(0);

      try {
        const changesAvailable = canLoadTeacherSettingsChanges();
        const remoteUpdatedAt = changesAvailable ? lastSharedSettingsUpdatedAtRef.current : await loadSharedSettingsUpdatedAt();
        if (
          isCancelled
          || !isSaveRefreshVersionCurrent(0, refreshVersion)
          || awardPresentationRef.current !== null
          || isSharedSettingsSavePendingRef.current
          || !remoteUpdatedAt
        ) return;
        if (!changesAvailable && remoteUpdatedAt === lastSharedSettingsUpdatedAtRef.current && !teacherRefreshPendingRef.current) {
          readFailures = 0;
          nextReadAt = 0;
          return;
        }

        const remoteRow = await loadSharedSettingsRow();
        if (isCancelled || !isSaveRefreshVersionCurrent(0, refreshVersion) || awardPresentationRef.current !== null || isSharedSettingsSavePendingRef.current
          || teacherSettingsSavingRef.current
          || createTeacherSettingsChanges(teacherSettingsBaseRef.current, latestTeacherSnapshotRef.current).length > 0
          || !remoteRow?.updated_at) return;

        const remoteSettings = normalizeSharedSchoolTimerSettings(remoteRow.value);
        if (!remoteSettings) return;

        lastSharedSettingsUpdatedAtRef.current = remoteRow.updated_at;
        teacherSettingsPersistedBaseRef.current = isStorageRecord(remoteRow.value) ? remoteRow.value : {};
        applySharedSettingsSnapshot(remoteSettings, { applyManualTimer: false });
        teacherRefreshPendingRef.current = false;
        setTeacherRefreshPending(false);
        markSaveRefreshComplete(0, refreshVersion);
        readFailures = 0;
        nextReadAt = 0;
      } catch (error) {
        nextReadAt = Date.now() + Math.min(60_000, 5000 * 2 ** Math.min(readFailures++, 4));
        console.error('Failed to refresh shared settings from Supabase.', error);
      } finally {
        isChecking = false;
        nextReadAt = Math.max(nextReadAt, Date.now() + 5000);
      }
    };

    const intervalId = window.setInterval(syncSharedSettingsFromRemote, 5000);
    window.addEventListener('focus', syncSharedSettingsFromRemote);
    document.addEventListener('visibilitychange', syncSharedSettingsFromRemote);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncSharedSettingsFromRemote);
      document.removeEventListener('visibilitychange', syncSharedSettingsFromRemote);
    };
  }, []);

  useEffect(() => {
    if (activeDrawCaseId === resolvedActiveDrawCaseId) return;
    setActiveDrawCaseId(resolvedActiveDrawCaseId);
  }, [activeDrawCaseId, resolvedActiveDrawCaseId]);

  useEffect(() => {
    if (drawSettingsCaseId === selectedDrawSettingsCase.id) return;
    setDrawSettingsCaseId(selectedDrawSettingsCase.id);
  }, [drawSettingsCaseId, selectedDrawSettingsCase.id]);

  useEffect(() => {
    if (!isSettingsOpen) return;
    setDrawSettingsCaseId(resolvedActiveDrawCaseId);
  }, [isSettingsOpen, resolvedActiveDrawCaseId]);

  useEffect(() => {
    if (isSettingsOpen) return;
    setIsHiddenDrawSettingsVisible(false);
  }, [isSettingsOpen]);

  useEffect(() => {
    if (!isSettingsOpen) return;
    setIsYoutubePanelOpen(false);
    setIsClasswordPanelOpen(false);
    setIsCurrencyPanelOpen(false);
  }, [isSettingsOpen]);

  useEffect(() => {
    if (!isEditingNotice) {
      setNoticeDraft(scheduleNotice);
    }
  }, [scheduleNotice, isEditingNotice]);

  useEffect(() => {
    let blinkStartTimer: number | undefined;
    let blinkEndTimer: number | undefined;

    const scheduleBlink = () => {
      const delay = 32000 + Math.random() * 30000;
      blinkStartTimer = window.setTimeout(() => {
        setIsWatchFaceBlinking(true);
        blinkEndTimer = window.setTimeout(() => {
          setIsWatchFaceBlinking(false);
          scheduleBlink();
        }, 340);
      }, delay);
    };

    scheduleBlink();

    return () => {
      window.clearTimeout(blinkStartTimer);
      window.clearTimeout(blinkEndTimer);
    };
  }, []);

  useEffect(() => {
    let glanceStartTimer: number | undefined;
    let glanceEndTimer: number | undefined;
    const glances: Exclude<WatchFaceGlance, 'center'>[] = ['left', 'right', 'up'];

    const scheduleGlance = () => {
      const delay = 26000 + Math.random() * 32000;
      glanceStartTimer = window.setTimeout(() => {
        setWatchFaceGlance(glances[Math.floor(Math.random() * glances.length)]);
        glanceEndTimer = window.setTimeout(() => {
          setWatchFaceGlance('center');
          scheduleGlance();
        }, 1200 + Math.random() * 700);
      }, delay);
    };

    scheduleGlance();

    return () => {
      window.clearTimeout(glanceStartTimer);
      window.clearTimeout(glanceEndTimer);
    };
  }, []);

  useEffect(() => {
    if (!isEditingNotice) return;
    noticeInputRef.current?.focus();
    noticeInputRef.current?.select();
  }, [isEditingNotice]);

  useEffect(() => {
    if (!isYoutubePanelOpen) return;
    youtubeSearchInputRef.current?.focus();
    youtubeSearchInputRef.current?.select();
  }, [isYoutubePanelOpen]);

  useEffect(() => {
    if (!isScheduleYoutubeFavoritesEditing) return;

    const handleYoutubeFavoritesEditKeyDown = (event: KeyboardEvent) => {
      if (isComposingKeyboardEvent(event)) return;
      if (event.key !== 'Escape') return;
      setDraggingScheduleYoutubeFavoriteId(null);
      setIsScheduleYoutubeFavoritesEditing(false);
    };

    window.addEventListener('keydown', handleYoutubeFavoritesEditKeyDown);

    return () => {
      window.removeEventListener('keydown', handleYoutubeFavoritesEditKeyDown);
    };
  }, [isScheduleYoutubeFavoritesEditing]);

  useEffect(() => {
    return () => {
      clearYoutubeFavoriteLongPress();
    };
  }, []);

  useEffect(() => {
    if (!isEditingNotice) return;
    const textarea = noticeInputRef.current;
    if (!textarea) return;
    textarea.style.height = '0px';
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [isEditingNotice, noticeDraft]);

  useEffect(() => {
    if (!isEditingNotice) return;
    const textarea = noticeInputRef.current;
    const container = textarea?.parentElement;
    if (!textarea || !container) return;
    let previousWidth = -1;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === previousWidth) return;
      previousWidth = entry.contentRect.width;
      textarea.style.height = '0px';
      textarea.style.height = `${textarea.scrollHeight}px`;
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [isEditingNotice]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setScheduleFocusTick(getServerSyncedNow());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Persist App State
  useEffect(() => {
    localStorage.setItem(TIMER_APP_STATE_STORAGE_KEY, JSON.stringify({
      manual: {
        totalTime: manualTotalTime,
        timeLeft: manualTimeLeft,
        isRunning: manualIsRunning,
        endTime: manualEndTime,
        isVisible: isExtraTimerVisible,
      },
    }));
  }, [manualTotalTime, manualTimeLeft, manualIsRunning, manualEndTime, isExtraTimerVisible]);

  // Manual Timer Logic
  useEffect(() => {
    let interval: number;
    if (manualIsRunning && manualEndTime) {
      interval = window.setInterval(() => {
        const remaining = Math.max(0, Math.floor((manualEndTime - Date.now()) / 1000));
        setManualTimeLeft(remaining);
        if (remaining === 0) {
          setManualIsRunning(false);
          setManualEndTime(null);
          playAlarm();
        }
      }, 100);
    }
    return () => clearInterval(interval);
  }, [manualIsRunning, manualEndTime]);

  // Schedule Timer Logic
  useEffect(() => {
    const checkSchedule = () => {
      const { dayOfWeek, currentMinutes, currentSeconds } = getScheduleClockParts(
        getServerSyncedNow(),
        scheduleClockOffsetSeconds,
      );

      const todaysSchedule = weeklySchedule[dayOfWeek] || [];
      const currentWeekKey = getWeekKeyForDate(getAdjustedScheduleDate(getServerSyncedNow(), scheduleClockOffsetSeconds));
      const activeSlot = todaysSchedule.find(s => currentMinutes >= s.start && currentMinutes < s.end);
      const nextSlotId = activeSlot ? activeSlot.id : null;
      const didSlotChange = prevSlotIdRef.current !== null && prevSlotIdRef.current !== nextSlotId;

      if (didSlotChange) {
        clearAndCloseNotice();
      }

      if (hasMorningActivityEnded(prevSlotRef.current, activeSlot ?? null)) {
        getSharedBackgroundMusicAudio()?.pause();
        setScheduleYoutubePauseRequestId((previous) => previous + 1);
      }

      prevSlotIdRef.current = nextSlotId;
      prevSlotRef.current = activeSlot ?? null;

      if (activeSlot) {
        const slotTotalSeconds = (activeSlot.end - activeSlot.start) * 60;
        const elapsedSeconds = (currentMinutes - activeSlot.start) * 60 + currentSeconds;
        setScheduleTotalTime(slotTotalSeconds);
        setScheduleTimeLeft(slotTotalSeconds - elapsedSeconds);
        setCurrentSlotName(
          getScheduleSlotTimerLabel(
            activeSlot,
            getWeeklySubject(weeklySubjects, currentWeekKey, dayOfWeek, activeSlot),
          ),
        );
        setTimerType(activeSlot.type as TimerType);
        setScheduleIsRunning(true);
      } else {
        setScheduleTotalTime(0);
        setScheduleTimeLeft(0);
        setCurrentSlotName('일정 없음');
        setTimerType('none');
        setScheduleIsRunning(false);
      }
    };

    checkSchedule();
    const interval = window.setInterval(checkSchedule, 250);

    return () => clearInterval(interval);
  }, [weeklySchedule, weeklySubjects, scheduleClockOffsetSeconds]);

  const setManualTimerDuration = (totalSeconds: number) => {
    if (totalSeconds < 0) return;

    setManualTotalTime(totalSeconds);
    setManualTimeLeft(totalSeconds);
    setManualIsRunning(false);
    setManualEndTime(null);
  };

  const commitManualTimeInput = (part: 'minutes' | 'seconds') => {
    if (skipManualTimeCommitRef.current) {
      skipManualTimeCommitRef.current = false;
      setIsManualTimeEditing(false);
      setManualEditingPart(null);
      setManualMinutesInputValue('');
      setManualSecondsInputValue('');
      return;
    }

    const currentMinutes = Math.floor(manualTimeLeft / 60);
    const currentSeconds = manualTimeLeft % 60;
    const inputMinutes = Number.parseInt(manualMinutesInputValue, 10);
    const inputSeconds = Number.parseInt(manualSecondsInputValue, 10);
    const minutes = part === 'minutes'
      ? (Number.isFinite(inputMinutes) ? Math.max(0, Math.min(999, inputMinutes)) : 0)
      : currentMinutes;
    const seconds = part === 'seconds'
      ? (Number.isFinite(inputSeconds) ? Math.max(0, Math.min(59, inputSeconds)) : 0)
      : currentSeconds;
    const totalSeconds = minutes * 60 + seconds;

    setIsManualTimeEditing(false);
    setManualEditingPart(null);
    setManualTimerDuration(totalSeconds);
    setIsExtraTimerVisible(true);
    setManualMinutesInputValue('');
    setManualSecondsInputValue('');
  };

  const addManualPreset = (additionalSeconds: number) => {
    if (additionalSeconds <= 0) return;

    const nextTimeLeft = manualTimeLeft + additionalSeconds;

    setManualTotalTime(nextTimeLeft);
    setManualTimeLeft(nextTimeLeft);
    setManualEndTime(manualIsRunning ? Date.now() + nextTimeLeft * 1000 : null);
    setIsExtraTimerVisible(true);
  };

  const toggleTimer = () => {
    if (manualIsRunning) {
      setManualIsRunning(false);
      setManualEndTime(null);
    } else {
      if (manualTimeLeft > 0) {
        void prepareAnnouncementAudio();
        setManualIsRunning(true);
        setManualEndTime(Date.now() + manualTimeLeft * 1000);
      }
    }
  };

  const resetTimer = () => {
    setManualTimeLeft(manualTotalTime);
    setManualIsRunning(false);
    setManualEndTime(null);
  };

  const clearManualTimer = () => {
    setManualTotalTime(0);
    setManualTimeLeft(0);
    setManualIsRunning(false);
    setManualEndTime(null);
    setManualMinutesInputValue('');
    setManualSecondsInputValue('');
    setIsManualTimeEditing(false);
    setManualEditingPart(null);
  };

  const updateDrawCaseState = (
    caseId: string,
    updater: (previousCase: RandomDrawCaseState) => RandomDrawCaseState,
  ) => {
    setDrawCases((previousCases) =>
      previousCases.map((caseState) => (caseState.id === caseId ? updater(caseState) : caseState)),
    );
  };

  const clearDrawAnimationTimers = () => {
    if (drawRollingTimeoutRef.current !== null) {
      window.clearTimeout(drawRollingTimeoutRef.current);
      drawRollingTimeoutRef.current = null;
    }

    if (drawResolveTimeoutRef.current !== null) {
      window.clearTimeout(drawResolveTimeoutRef.current);
      drawResolveTimeoutRef.current = null;
    }
  };

  const clearDrawHideTimer = () => {
    if (drawHideTimeoutRef.current !== null) {
      window.clearTimeout(drawHideTimeoutRef.current);
      drawHideTimeoutRef.current = null;
    }
  };

  const clearDrawFeedback = () => {
    clearDrawHideTimer();
    setDrawOverlay(null);
    setIsDrawOverlayDismissing(false);
    setIsDrawWinVisible(false);
    setIsDrawRepeatVisible(false);
    setIsDrawResetVisible(false);
    setIsDrawAutoResetPending(false);
  };

  const stopStudentDraw = () => {
    drawLaunchTokenRef.current += 1;
    clearDrawAnimationTimers();
    setIsStudentDrawing(false);
    setRollingDrawNumber(null);
  };

  const performDrawCaseReset = (caseId: string, animate = true) => {
    drawLaunchTokenRef.current += 1;
    clearDrawAnimationTimers();
    clearDrawHideTimer();
    setIsStudentDrawing(false);
    setRollingDrawNumber(null);
    updateDrawCaseState(caseId, (previousCase) => ({
      ...previousCase,
      currentResult: null,
      historyEntries: [],
    }));

    if (!animate) {
      setDrawOverlay(null);
      setIsDrawOverlayDismissing(false);
      setIsDrawWinVisible(false);
      setIsDrawRepeatVisible(false);
      setIsDrawResetVisible(false);
      setIsDrawAutoResetPending(false);
      return;
    }

    setDrawOverlay({
      caseId,
      displayText: DRAW_RESET_MESSAGE,
      kind: 'reset',
      number: null,
    });
    setIsDrawOverlayDismissing(false);
    setIsDrawWinVisible(false);
    setIsDrawRepeatVisible(false);
    setIsDrawResetVisible(true);
    setIsDrawAutoResetPending(false);
    void playRandomDrawSound('reset');

    drawHideTimeoutRef.current = window.setTimeout(() => {
      setIsDrawOverlayDismissing(true);
      drawHideTimeoutRef.current = window.setTimeout(() => {
        drawHideTimeoutRef.current = null;
        setDrawOverlay(null);
        setIsDrawOverlayDismissing(false);
        setIsDrawResetVisible(false);
      }, DRAW_OVERLAY_DISMISS_DURATION_MS);
    }, Math.max(0, DRAW_RESET_EFFECT_DURATION_MS - DRAW_OVERLAY_DISMISS_DURATION_MS));
  };

  const showDrawOverlayTemporarily = (
    nextOverlay: DrawOverlayState,
    options?: { autoResetCaseId?: string },
  ) => {
    clearDrawHideTimer();
    setDrawOverlay(nextOverlay);
    setIsDrawOverlayDismissing(false);
    setIsDrawWinVisible(nextOverlay.kind === 'normal');
    setIsDrawRepeatVisible(nextOverlay.kind === 'repeat');
    setIsDrawResetVisible(nextOverlay.kind === 'reset');
    setIsDrawAutoResetPending(Boolean(options?.autoResetCaseId));

    drawHideTimeoutRef.current = window.setTimeout(() => {
      setIsDrawOverlayDismissing(true);
      drawHideTimeoutRef.current = window.setTimeout(() => {
        drawHideTimeoutRef.current = null;
        if (options?.autoResetCaseId) {
          setIsDrawOverlayDismissing(false);
          performDrawCaseReset(options.autoResetCaseId, true);
          return;
        }

        setDrawOverlay(null);
        setIsDrawOverlayDismissing(false);
        setIsDrawWinVisible(false);
        setIsDrawRepeatVisible(false);
        setIsDrawResetVisible(false);
        setIsDrawAutoResetPending(false);
      }, DRAW_OVERLAY_DISMISS_DURATION_MS);
    }, Math.max(0, RANDOM_DRAW_RESULT_DISPLAY_MS - DRAW_OVERLAY_DISMISS_DURATION_MS));
  };

  const getDrawCaseSnapshot = (caseId: string) =>
    drawCasesRef.current.find((caseState) => caseState.id === caseId) ??
    createDefaultCaseState(getCaseLabelByIndex(0));

  const finalizeNormalDraw = (caseId: string, finalNumber: number, hiddenQueueIndex?: number) => {
    const caseSnapshot = getDrawCaseSnapshot(caseId);
    const nextHiddenNumberQueue =
      hiddenQueueIndex === undefined
        ? caseSnapshot.hiddenNumberQueue
        : removeHiddenNumberQueueItem(caseSnapshot.hiddenNumberQueue, hiddenQueueIndex);
    const nextHistoryEntries = [createHistoryEntry(finalNumber, 'normal'), ...caseSnapshot.historyEntries].slice(
      0,
      MAX_HISTORY_LENGTH,
    );
    const shouldAutoReset =
      getCaseDrawData(
        {
          ...caseSnapshot,
          currentResult: finalNumber,
          hiddenNumberQueue: nextHiddenNumberQueue,
          historyEntries: nextHistoryEntries,
        },
        repeatPickEnabledRef.current,
      ).availableNumbers.length === 0;
    const displayText = getStudentDisplayText(caseSnapshot, finalNumber);

    updateDrawCaseState(caseId, (previousCase) => ({
      ...previousCase,
      currentResult: finalNumber,
      hiddenNumberQueue: nextHiddenNumberQueue,
      historyEntries: nextHistoryEntries,
    }));
    setIsStudentDrawing(false);
    setRollingDrawNumber(null);
    showDrawOverlayTemporarily(
      {
        caseId,
        displayText,
        kind: 'normal',
        number: finalNumber,
      },
      shouldAutoReset ? { autoResetCaseId: caseId } : undefined,
    );
    void playRandomDrawSound('pop');
  };

  const finalizeRepeatDraw = (caseId: string, repeatedEntry: RandomDrawHistoryEntry, hiddenQueueIndex?: number) => {
    const caseSnapshot = getDrawCaseSnapshot(caseId);
    const nextHiddenNumberQueue =
      hiddenQueueIndex === undefined
        ? caseSnapshot.hiddenNumberQueue
        : removeHiddenNumberQueueItem(caseSnapshot.hiddenNumberQueue, hiddenQueueIndex);
    const nextHistoryEntries = [
      createHistoryEntry(repeatedEntry.number, 'repeat', repeatedEntry.id),
      ...caseSnapshot.historyEntries,
    ].slice(0, MAX_HISTORY_LENGTH);
    const shouldAutoReset =
      getCaseDrawData(
        {
          ...caseSnapshot,
          currentResult: repeatedEntry.number,
          hiddenNumberQueue: nextHiddenNumberQueue,
          historyEntries: nextHistoryEntries,
        },
        repeatPickEnabledRef.current,
      ).availableNumbers.length === 0;
    const displayText = getStudentDisplayText(caseSnapshot, repeatedEntry.number);

    updateDrawCaseState(caseId, (previousCase) => ({
      ...previousCase,
      currentResult: repeatedEntry.number,
      hiddenNumberQueue: nextHiddenNumberQueue,
      historyEntries: nextHistoryEntries,
    }));
    setIsStudentDrawing(false);
    setRollingDrawNumber(null);
    showDrawOverlayTemporarily(
      {
        caseId,
        displayText,
        kind: 'repeat',
        number: repeatedEntry.number,
      },
      shouldAutoReset ? { autoResetCaseId: caseId } : undefined,
    );
    void playRandomDrawSound('repeat');
  };

  const showEmptyDrawNotice = (caseId: string) => {
    stopStudentDraw();
    showDrawOverlayTemporarily({
      caseId,
      displayText: DRAW_EMPTY_MESSAGE,
      kind: 'empty',
      number: null,
    });
    void playRandomDrawSound('empty');
  };

  const startStudentDraw = () => {
    if (isDrawLocked) return;

    const targetCaseId = resolvedActiveDrawCaseId;
    const initialCase = getDrawCaseSnapshot(targetCaseId);
    const initialDrawData = getCaseDrawData(initialCase, repeatPickEnabledRef.current);
    const initialQueuedInstruction = getHiddenQueueInstruction(
      initialCase,
      initialDrawData.historyEntries[0]?.kind !== 'repeat',
    );
    const plannedRepeatEntry: RandomDrawHistoryEntry | null = null;
    const rollingPool = Array.from(
      { length: initialDrawData.totalCount },
      (_, index) => initialDrawData.minNumber + index,
    );

    if (rollingPool.length === 0) {
      showEmptyDrawNotice(targetCaseId);
      return;
    }

    if (initialDrawData.availableNumbers.length === 0 && initialQueuedInstruction === null) {
      performDrawCaseReset(targetCaseId, true);
      return;
    }

    drawLaunchTokenRef.current += 1;
    const drawLaunchToken = drawLaunchTokenRef.current;

    clearDrawAnimationTimers();
    clearDrawFeedback();
    setIsStudentDrawing(true);
    setRollingDrawNumber(null);
    const startedAt = performance.now();

    const rollStep = () => {
      if (drawLaunchTokenRef.current !== drawLaunchToken) return;

      const nextValue = sampleOne(rollingPool);
      const elapsed = performance.now() - startedAt;
      const progress = Math.min(elapsed / RANDOM_DRAW_DURATION_MS, 1);
      const nextDelay = Math.round(104 - (104 - 34) * progress);

      setRollingDrawNumber(nextValue);
      void playRandomDrawSound('tick');

      if (elapsed < RANDOM_DRAW_DURATION_MS - nextDelay) {
        drawRollingTimeoutRef.current = window.setTimeout(rollStep, nextDelay);
      }
    };

    rollStep();

    drawResolveTimeoutRef.current = window.setTimeout(() => {
      if (drawLaunchTokenRef.current !== drawLaunchToken) return;

      clearDrawAnimationTimers();
      const nextCase = getDrawCaseSnapshot(targetCaseId);
      const nextDrawData = getCaseDrawData(nextCase, repeatPickEnabledRef.current);
      const nextCanTriggerRepeatAnimation = nextDrawData.historyEntries[0]?.kind !== 'repeat';
      const queuedInstruction = getHiddenQueueInstruction(nextCase, nextCanTriggerRepeatAnimation);

      if (queuedInstruction) {
        if (queuedInstruction.kind === 'repeat' && queuedInstruction.sourceEntry) {
          finalizeRepeatDraw(targetCaseId, queuedInstruction.sourceEntry, queuedInstruction.index);
          return;
        }

        finalizeNormalDraw(targetCaseId, queuedInstruction.number, queuedInstruction.index);
        return;
      }

      const shouldRepeat =
        repeatPickEnabledRef.current &&
        nextCanTriggerRepeatAnimation &&
        nextDrawData.availableNumbers.length > 0 &&
        nextDrawData.repeatableEntries.length > 0 &&
        Math.random() < REPEAT_PICK_PROBABILITY;

      if (shouldRepeat) {
        finalizeRepeatDraw(targetCaseId, sampleOne(nextDrawData.repeatableEntries));
        return;
      }

      if (nextDrawData.availableNumbers.length === 0) {
        performDrawCaseReset(targetCaseId, true);
        return;
      }

      finalizeNormalDraw(targetCaseId, sampleOne(nextDrawData.availableNumbers));
    }, RANDOM_DRAW_DURATION_MS);
  };

  const resetActiveDrawCase = () => {
    performDrawCaseReset(resolvedActiveDrawCaseId, true);
  };

  const updateDrawCaseLabel = (caseId: string, rawValue: string) => {
    updateDrawCaseState(caseId, (previousCase) => ({
      ...previousCase,
      label: rawValue,
    }));
  };

  const updateDrawCaseRange = (
    caseId: string,
    field: 'rangeStart' | 'rangeEnd',
    rawValue: string,
    fallback: number,
  ) => {
    const nextValue = clampDrawNumberInput(rawValue, fallback);

    updateDrawCaseState(caseId, (previousCase) => {
      if (previousCase[field] === nextValue) {
        return previousCase;
      }

      const nextRangeStart = field === 'rangeStart' ? nextValue : previousCase.rangeStart;
      const nextRangeEnd = field === 'rangeEnd' ? nextValue : previousCase.rangeEnd;
      const nextMinNumber = Math.min(nextRangeStart, nextRangeEnd);
      const nextMaxNumber = Math.max(nextRangeStart, nextRangeEnd);
      const nextStudentNames = Object.fromEntries(
        Object.entries(previousCase.studentNames).filter(([key]) => {
          const studentNumber = Number(key);
          return Number.isFinite(studentNumber) && studentNumber >= nextMinNumber && studentNumber <= nextMaxNumber;
        }),
      );

      return {
        ...previousCase,
        [field]: nextValue,
        currentResult: null,
        historyEntries: [],
        studentNames: nextStudentNames,
        hiddenNumberQueue: previousCase.hiddenNumberQueue.filter(
          (number) => number >= nextMinNumber && number <= nextMaxNumber,
        ),
      };
    });

    if (caseId === resolvedActiveDrawCaseId) {
      stopStudentDraw();
      clearDrawFeedback();
    }
  };

  const updateDrawStudentName = (caseId: string, studentNumber: number, rawValue: string) => {
    const nextName = rawValue.trim();

    updateDrawCaseState(caseId, (previousCase) => {
      const currentName = getStudentName(previousCase, studentNumber);
      if (currentName === nextName) {
        return previousCase;
      }

      const nextStudentNames = {
        ...previousCase.studentNames,
      };

      if (nextName.length > 0) {
        nextStudentNames[String(studentNumber)] = nextName;
      } else {
        delete nextStudentNames[String(studentNumber)];
      }

      return {
        ...previousCase,
        studentNames: nextStudentNames,
      };
    });
  };

  const applyBulkStudentRoster = () => {
    const nextStudentNamesInRange = parseStudentRosterBulkInput(studentRosterBulkInput, settingsStudentNumbers);

    updateDrawCaseState(selectedDrawSettingsCase.id, (previousCase) => {
      const nextStudentNames = {
        ...previousCase.studentNames,
      };

      settingsStudentNumbers.forEach((studentNumber) => {
        delete nextStudentNames[String(studentNumber)];
      });

      Object.entries(nextStudentNamesInRange).forEach(([studentNumber, studentName]) => {
        nextStudentNames[studentNumber] = studentName;
      });

      return {
        ...previousCase,
        studentNames: nextStudentNames,
      };
    });
  };

  const applyHiddenDrawResult = () => {
    const nextQueue = parseHiddenDrawResultInput(
      hiddenDrawResultInput,
      selectedDrawSettingsBounds.minNumber,
      selectedDrawSettingsBounds.maxNumber,
    );

    updateDrawCaseState(selectedDrawSettingsCase.id, (previousCase) => ({
      ...previousCase,
      hiddenNumberQueue: nextQueue,
    }));
  };

  const clearHiddenDrawResult = () => {
    setHiddenDrawResultInput('');
    updateDrawCaseState(selectedDrawSettingsCase.id, (previousCase) => ({
      ...previousCase,
      hiddenNumberQueue: [],
    }));
  };

  const setRosterInputRef = (studentNumber: number, node: HTMLInputElement | null) => {
    if (node) {
      rosterInputRefs.current.set(studentNumber, node);
      return;
    }

    rosterInputRefs.current.delete(studentNumber);
  };

  const handleRosterInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, currentIndex: number) => {
    if (event.key !== 'Tab') return;

    const nextIndex = currentIndex + (event.shiftKey ? -1 : 1);
    const nextStudentNumber = settingsStudentNumbers[nextIndex];
    if (nextStudentNumber === undefined) return;

    event.preventDefault();
    const nextInput = rosterInputRefs.current.get(nextStudentNumber);
    nextInput?.focus();
    nextInput?.select();
  };

  const addDrawSettingsCase = () => {
    const nextCase = createDefaultCaseState(createUniqueCaseLabel(drawCases));

    setDrawCases((previousCases) => [...previousCases, nextCase]);
    setDrawSettingsCaseId(nextCase.id);
  };

  const removeDrawSettingsCase = (caseId: string) => {
    if (drawCases.length <= 1) return;

    const caseIndex = drawCases.findIndex((caseState) => caseState.id === caseId);
    const nextCases = drawCases.filter((caseState) => caseState.id !== caseId);
    const fallbackCase = nextCases[Math.min(caseIndex, nextCases.length - 1)] ?? nextCases[0];

    if (resolvedActiveDrawCaseId === caseId) {
      stopStudentDraw();
      clearDrawFeedback();
    }

    setDrawCases(nextCases);
    if (resolvedActiveDrawCaseId === caseId && fallbackCase) {
      setActiveDrawCaseId(fallbackCase.id);
    }
    if (drawSettingsCaseId === caseId && fallbackCase) {
      setDrawSettingsCaseId(fallbackCase.id);
    }
  };

  const selectActiveDrawCase = (caseId: string) => {
    if (resolvedActiveDrawCaseId === caseId) {
      setIsDrawCaseMenuOpen(false);
      return;
    }

    stopStudentDraw();
    clearDrawFeedback();
    setActiveDrawCaseId(caseId);
    setIsDrawCaseMenuOpen(false);
  };

  const selectAdjacentActiveDrawCase = (direction: -1 | 1) => {
    if (drawCases.length <= 1) return;

    const currentIndex = drawCases.findIndex((caseState) => caseState.id === resolvedActiveDrawCaseId);
    const safeCurrentIndex = currentIndex >= 0 ? currentIndex : 0;
    const nextIndex = (safeCurrentIndex + direction + drawCases.length) % drawCases.length;
    const nextCase = drawCases[nextIndex];

    if (nextCase) {
      selectActiveDrawCase(nextCase.id);
    }
  };

  const revealDrawCaseSwitchTemporarily = () => {
    if (drawCaseSwitchKeyboardTimeoutRef.current !== null) {
      window.clearTimeout(drawCaseSwitchKeyboardTimeoutRef.current);
    }

    setIsDrawCaseSwitchNearby(true);
    drawCaseSwitchKeyboardTimeoutRef.current = window.setTimeout(() => {
      const switchNode = drawCaseMenuRef.current;
      const isPointerClose = switchNode?.matches(':hover') ?? false;
      const isFocusInside = switchNode?.contains(document.activeElement) ?? false;

      if (!isPointerClose && !isFocusInside) {
        setIsDrawCaseSwitchNearby(false);
      }

      drawCaseSwitchKeyboardTimeoutRef.current = null;
    }, 1800);
  };

  useEffect(() => {
    const handleDrawCaseArrowShortcut = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.code !== 'ArrowLeft') return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (
        isSettingsOpen ||
        isMemoOpen ||
        isAnnouncementOpen ||
        isYoutubePanelOpen ||
        isCurrencyPanelOpen ||
        isClasswordPanelOpen ||
        isEditingNotice ||
        isEditableShortcutTarget(event.target)
      ) {
        return;
      }

      event.preventDefault();
      revealDrawCaseSwitchTemporarily();
      selectAdjacentActiveDrawCase(-1);
    };

    window.addEventListener('keydown', handleDrawCaseArrowShortcut);

    return () => {
      window.removeEventListener('keydown', handleDrawCaseArrowShortcut);
    };
  }, [
    drawCases,
    isAnnouncementOpen,
    isCurrencyPanelOpen,
    isEditingNotice,
    isClasswordPanelOpen,
    isMemoOpen,
    isSettingsOpen,
    isYoutubePanelOpen,
    resolvedActiveDrawCaseId,
  ]);

  useEffect(() => {
    return () => {
      if (drawCaseSwitchKeyboardTimeoutRef.current !== null) {
        window.clearTimeout(drawCaseSwitchKeyboardTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleStudentDrawShortcut = (event: KeyboardEvent) => {
      if (!isStudentDrawShortcutKey(event)) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (
        isSettingsOpen ||
        isMemoOpen ||
        isAnnouncementOpen ||
        isYoutubePanelOpen ||
        isCurrencyPanelOpen ||
        isClasswordPanelOpen ||
        isEditingNotice ||
        isTextEntryShortcutTarget(event.target) ||
        event.repeat
      ) {
        return;
      }

      event.preventDefault();
      if (isDrawResetVisible) {
        queuedStudentDrawAfterResetRef.current = true;
        return;
      }

      if (shouldTriggerImmediateDrawReset) {
        queuedStudentDrawAfterResetRef.current = true;
        performDrawCaseReset(resolvedActiveDrawCaseId, true);
        return;
      }

      void prepareRandomDrawAudio();
      startStudentDraw();
    };

    window.addEventListener('keydown', handleStudentDrawShortcut);

    return () => {
      window.removeEventListener('keydown', handleStudentDrawShortcut);
    };
  }, [
    isAnnouncementOpen,
    isCurrencyPanelOpen,
    isDrawResetVisible,
    isEditingNotice,
    isClasswordPanelOpen,
    isMemoOpen,
    isSettingsOpen,
    isYoutubePanelOpen,
    drawCases,
    repeatPickEnabled,
    resolvedActiveDrawCaseId,
    shouldTriggerImmediateDrawReset,
  ]);

  useEffect(() => {
    if (!isCurrencyPanelOpen && !isYoutubePanelOpen && !isClasswordPanelOpen && !isQuestionSubmissionPanelOpen) return;

    const handleUtilityPaneEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;

      const activeTrigger = isCurrencyPanelOpen
        ? currencyPanelTriggerRef.current
        : isYoutubePanelOpen
          ? youtubePanelTriggerRef.current
          : isClasswordPanelOpen
            ? classwordPanelTriggerRef.current
            : questionPanelTriggerRef.current;
      event.preventDefault();
      setIsCurrencyPanelOpen(false);
      setIsYoutubePanelOpen(false);
      setIsClasswordPanelOpen(false);
      setIsQuestionSubmissionPanelOpen(false);
      window.requestAnimationFrame(() => activeTrigger?.focus({ preventScroll: true }));
    };

    window.addEventListener('keydown', handleUtilityPaneEscape);
    return () => window.removeEventListener('keydown', handleUtilityPaneEscape);
  }, [isClasswordPanelOpen, isCurrencyPanelOpen, isQuestionSubmissionPanelOpen, isYoutubePanelOpen]);

  useEffect(() => {
    if (
      isDrawResetVisible ||
      isSettingsOpen ||
      isMemoOpen ||
      isAnnouncementOpen ||
      isYoutubePanelOpen ||
      isCurrencyPanelOpen ||
      isClasswordPanelOpen ||
      isEditingNotice
    ) {
      return;
    }
    if (!queuedStudentDrawAfterResetRef.current) return;

    queuedStudentDrawAfterResetRef.current = false;
    startStudentDraw();
  }, [
    isAnnouncementOpen,
    isCurrencyPanelOpen,
    isDrawResetVisible,
    isEditingNotice,
    isClasswordPanelOpen,
    isMemoOpen,
    isSettingsOpen,
    isYoutubePanelOpen,
    drawCases,
    repeatPickEnabled,
    resolvedActiveDrawCaseId,
  ]);

  useEffect(() => {
    return () => {
      clearDrawAnimationTimers();
      clearDrawHideTimer();
    };
  }, []);

  useEffect(() => {
    if (!isDrawCaseMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const menuNode = drawCaseMenuRef.current;
      if (!menuNode) return;
      if (menuNode.contains(event.target as Node)) return;
      setIsDrawCaseMenuOpen(false);
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsDrawCaseMenuOpen(false);
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isDrawCaseMenuOpen]);

  useEffect(() => {
    if (isDrawCaseMenuOpen) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const menuNode = drawCaseMenuRef.current;
    if (!menuNode) {
      setIsDrawCaseSwitchNearby(false);
      return;
    }

    const isPointerClose = menuNode.matches(':hover');
    const isFocusInside = menuNode.contains(document.activeElement);

    if (!isPointerClose && !isFocusInside) {
      setIsDrawCaseSwitchNearby(false);
    }
  }, [isDrawCaseMenuOpen]);

  useEffect(() => {
    if (!isSettingsOpen) return;
    setIsDrawCaseMenuOpen(false);
  }, [isSettingsOpen]);

  const updateSlot = (day: number, id: string, field: keyof ScheduleSlot, value: any) => {
    setWeeklySchedule(prev => {
      const daySchedule = [...(prev[day] || [])];
      const slotIndex = daySchedule.findIndex(s => s.id === id);
      if (slotIndex > -1) {
        const nextSlot = { ...daySchedule[slotIndex], [field]: value } as ScheduleSlot;

        const fixedScheduleName = getFixedScheduleNameByType(nextSlot.type);
        if (fixedScheduleName) {
          nextSlot.name = fixedScheduleName;
        }

        if (field === 'type' && nextSlot.type === 'class' && !getSchedulePeriodNumber(nextSlot)) {
          nextSlot.name = getNextClassPeriodName(daySchedule.filter((slot) => slot.id !== id));
        }

        if (field === 'type' || field === 'start') {
          const fixedDuration = getFixedDurationByType(nextSlot.type);
          if (fixedDuration !== null) {
            nextSlot.end = nextSlot.start + fixedDuration;
          }
        }

        if (field === 'end' && nextSlot.end <= nextSlot.start) {
          nextSlot.end = nextSlot.start + 1;
        }

        if (isMorningSlot(nextSlot)) {
          nextSlot.type = 'morning';
          nextSlot.name = MORNING_ACTIVITY_LABEL;
        }

        daySchedule[slotIndex] = nextSlot;
      }
      return { ...prev, [day]: normalizeDaySchedule(daySchedule) };
    });
  };

  const updateWeeklySubject = (weekKey: string, day: number, slot: ScheduleSlot, value: string) => {
    if (!isSubjectEditableClassSlot(slot)) return;
    const subjectKey = getScheduleSubjectKey(slot);
    const subject = normalizeAssignedSubjectName(value);
    if (!subjectKey) return;

    if (isSupabaseSettingsEnabled) {
      hasUnsavedWeeklySubjectsRef.current = true;
      if (sharedSettingsHydratedRef.current) isSharedSettingsSavePendingRef.current = true;
    }

    setWeeklySubjects((previous) => {
      const next: WeeklySubjectSchedule = { ...previous };
      const nextWeek = { ...(next[weekKey] || {}) };
      const nextDay = { ...(nextWeek[day] || {}) };

      if (subject.length > 0) {
        nextDay[subjectKey] = subject;
      } else {
        delete nextDay[subjectKey];
      }

      if (Object.keys(nextDay).length > 0) {
        nextWeek[day] = nextDay;
      } else {
        delete nextWeek[day];
      }

      if (Object.keys(nextWeek).length > 0) {
        next[weekKey] = nextWeek;
      } else {
        delete next[weekKey];
      }

      const normalizedNext = normalizeWeeklySubjects(next);
      weeklySubjectsRef.current = normalizedNext;
      return normalizedNext;
    });
  };

  const replaceWeeklySubjectName = (previousName: string, nextName: string) => {
    if (!previousName || !nextName || previousName === nextName) return;

    setWeeklySubjects((previous) => {
      let didChange = false;
      const next = Object.entries(previous).reduce<WeeklySubjectSchedule>((weeks, [weekKey, weekValue]) => {
        nextWeekLoop:
        for (const dayValue of Object.values(weekValue)) {
          if (Object.values(dayValue).includes(previousName)) {
            didChange = true;
            break nextWeekLoop;
          }
        }

        weeks[weekKey] = Object.entries(weekValue).reduce<Record<number, Record<string, string>>>(
          (days, [dayKey, dayValue]) => {
            days[Number(dayKey)] = Object.entries(dayValue).reduce<Record<string, string>>(
              (subjects, [subjectKey, subjectValue]) => {
                const subject = typeof subjectValue === 'string' ? subjectValue : '';
                subjects[subjectKey] = subject === previousName ? nextName : subject;
                return subjects;
              },
              {},
            );
            return days;
          },
          {},
        );
        return weeks;
      }, {});

      return didChange ? next : previous;
    });
  };

  const addSubjectCatalogItem = () => {
    const subject = normalizeSubjectName(newSubjectName);
    if (!subject) return;
    if (subjectCatalog.includes(subject)) return;

    if (isSupabaseSettingsEnabled) hasUnsavedSubjectCatalogRef.current = true;
    setSubjectCatalog((previous) => {
      if (previous.includes(subject)) return previous;
      return [...previous, subject];
    });
    setNewSubjectName('');
  };

  const beginSubjectCatalogEdit = () => {
    isEditingSubjectCatalogRef.current = true;
    if (sharedSettingsSaveTimeoutRef.current !== null) {
      window.clearTimeout(sharedSettingsSaveTimeoutRef.current);
      sharedSettingsSaveTimeoutRef.current = null;
      setSaveActivityPending(TEACHER_SETTINGS_SAVE_ACTIVITY, false);
    }
  };

  const endSubjectCatalogEdit = () => {
    if (!isEditingSubjectCatalogRef.current) return;
    isEditingSubjectCatalogRef.current = false;
    setSubjectCatalogEditCommitVersion((previous) => previous + 1);
  };

  const updateSubjectCatalogItem = (index: number, value: string) => {
    const nextSubject = normalizeSubjectName(value);
    const previousSubject = subjectCatalog[index];
    if (previousSubject === undefined) return;
    if (!nextSubject || subjectCatalog.some((subject, subjectIndex) => subjectIndex !== index && subject === nextSubject)) {
      return;
    }

    if (isSupabaseSettingsEnabled) hasUnsavedSubjectCatalogRef.current = true;
    const next = [...subjectCatalog];
    next[index] = nextSubject;
    setSubjectCatalog(next);
    replaceWeeklySubjectName(previousSubject, nextSubject);
  };

  const removeSubjectCatalogItem = (index: number) => {
    if (isSupabaseSettingsEnabled) hasUnsavedSubjectCatalogRef.current = true;
    setSubjectCatalog((previous) => previous.filter((_, subjectIndex) => subjectIndex !== index));
  };

  const addSlot = (day: number, afterIndex?: number) => {
    setWeeklySchedule(prev => {
      const daySchedule = [...(prev[day] || [])];
      const insertionIndex = afterIndex === undefined
        ? daySchedule.length
        : Math.max(0, Math.min(afterIndex + 1, daySchedule.length));
      const previousSlot = daySchedule[insertionIndex - 1];
      const nextSlot = daySchedule[insertionIndex];
      const start = previousSlot?.end ?? Math.max(0, (nextSlot?.start ?? 580) - CLASS_DURATION);
      const end = start + CLASS_DURATION;
      const followingShift = nextSlot ? Math.max(0, end - nextSlot.start) : 0;

      if (followingShift > 0) {
        for (let index = insertionIndex; index < daySchedule.length; index += 1) {
          daySchedule[index] = {
            ...daySchedule[index],
            start: daySchedule[index].start + followingShift,
            end: daySchedule[index].end + followingShift,
          };
        }
      }

      daySchedule.splice(insertionIndex, 0, {
        id: createSlotId(),
        name: getNextClassPeriodName(daySchedule),
        subject: '',
        type: 'class',
        start,
        end,
      });
      return { ...prev, [day]: normalizeDaySchedule(daySchedule) };
    });
  };

  const removeSlot = (day: number, id: string) => {
    setWeeklySchedule(prev => {
      const targetSlot = (prev[day] || []).find((s) => s.id === id);
      if (targetSlot && isMorningSlot(targetSlot)) {
        return prev;
      }
      const daySchedule = (prev[day] || []).filter(s => s.id !== id);
      return { ...prev, [day]: normalizeDaySchedule(daySchedule) };
    });
  };

  const closeScheduleCopy = () => {
    setShowCopyConfirm(false);
    setCopyTargetDays(new Set());
  };

  const openScheduleCopy = () => {
    setCopyTargetDays(new Set());
    setShowCopyConfirm(true);
  };

  const selectEditingDay = (day: number) => {
    closeScheduleCopy();
    setEditingDay(day);
  };

  const toggleScheduleCopyTarget = (day: number) => {
    if (day === editingDay) return;

    setCopyTargetDays((previous) => {
      const next = new Set(previous);
      if (next.has(day)) {
        next.delete(day);
      } else {
        next.add(day);
      }
      return next;
    });
  };

  const confirmScheduleCopy = () => {
    if (copyTargetDays.size === 0) return;

    setWeeklySchedule((previous) => {
      const sourceSchedule = previous[editingDay] || [];
      const nextSchedule = { ...previous };

      copyTargetDays.forEach((day) => {
        if (day === editingDay) return;
        nextSchedule[day] = normalizeDaySchedule(
          sourceSchedule.map((slot) => ({ ...slot, id: createSlotId() })),
        );
      });

      return nextSchedule;
    });
    closeScheduleCopy();
  };

  const exportSchedule = () => {
    const exportPayload = {
      weeklySchedule,
      weeklySubjects,
      subjectCatalog,
      scheduleNotice,
      scheduleNoticeHighlights,
      scheduleNoticeEnabled: isNoticeEnabled,
      scheduleYoutubeUrl: scheduleYoutubeUrls[0] || '',
      scheduleYoutubeUrls,
      scheduleYoutubeVisible: isScheduleYoutubeVisible,
      scheduleClockOffsetSeconds,
      randomDraw: {
        activeCaseId: resolvedActiveDrawCaseId,
        repeatPickEnabled,
        cases: drawCases,
      },
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportPayload));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "timer_schedule.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const importSchedule = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsed = JSON.parse(content);
        if (parsed && typeof parsed === 'object') {
          const nextSchedule = parsed.weeklySchedule && typeof parsed.weeklySchedule === 'object'
            ? parsed.weeklySchedule
            : parsed;
          const nextWeeklySubjects = normalizeWeeklySubjects(parsed.weeklySubjects);
          const nextSubjectCatalog = normalizeSubjectCatalog(parsed.subjectCatalog);
          const nextNotice = typeof parsed.scheduleNotice === 'string' ? parsed.scheduleNotice : '';
          const nextNoticeHighlights = normalizeNoticeHighlightRanges(parsed.scheduleNoticeHighlights, nextNotice);
          const nextNoticeEnabled = typeof parsed.scheduleNoticeEnabled === 'boolean'
            ? parsed.scheduleNoticeEnabled
            : nextNotice.trim().length > 0;
          const nextYoutubeUrls = normalizeScheduleYoutubeUrls(
            Array.isArray(parsed.scheduleYoutubeUrls)
              ? parsed.scheduleYoutubeUrls
              : typeof parsed.scheduleYoutubeUrl === 'string'
                ? [parsed.scheduleYoutubeUrl]
                : [],
          );
          const nextYoutubeVisible =
            typeof parsed.scheduleYoutubeVisible === 'boolean'
              ? parsed.scheduleYoutubeVisible
              : nextYoutubeUrls.length > 0;
          const nextClockOffsetSeconds = clampScheduleClockOffsetSeconds(parsed.scheduleClockOffsetSeconds);
          const nextRandomDraw =
            parsed.randomDraw && typeof parsed.randomDraw === 'object'
              ? normalizeSavedRandomDrawState(parsed.randomDraw)
              : null;
          stopStudentDraw();
          clearDrawFeedback();
          setWeeklySchedule(normalizeWeeklySchedule(nextSchedule));
          setWeeklySubjects(nextWeeklySubjects);
          setSubjectCatalog(nextSubjectCatalog);
          setScheduleNotice(nextNotice);
          setScheduleNoticeHighlights(nextNoticeHighlights);
          setIsNoticeEnabled(nextNoticeEnabled);
          setScheduleYoutubeUrls(nextYoutubeUrls);
          setIsScheduleYoutubeVisible(nextYoutubeVisible);
          setShouldAutoplayScheduleYoutube(false);
          setScheduleClockOffsetSeconds(nextClockOffsetSeconds);
          if (nextRandomDraw) {
            setDrawCases(nextRandomDraw.cases);
            setActiveDrawCaseId(nextRandomDraw.activeCaseId);
            setDrawSettingsCaseId(nextRandomDraw.activeCaseId);
            setRepeatPickEnabled(nextRandomDraw.repeatPickEnabled);
          }
          alert('시간표를 성공적으로 불러왔습니다.');
        } else {
          alert('잘못된 파일 형식입니다.');
        }
      } catch (error) {
        alert('파일을 읽는 중 오류가 발생했습니다.');
      }
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const startNoticeEdit = () => {
    skipNoticeAutoSaveRef.current = false;
    setNoticeDraft(scheduleNotice);
    setIsEditingNotice(true);
  };

  const toggleNoticeFromTimerCenter = () => {
    void playAnnouncementSound('pop');
    setIsYoutubePanelOpen(false);
    setIsClasswordPanelOpen(false);
    setIsCurrencyPanelOpen(false);
    setIsExtraTimerVisible(false);
    setIsWatchFaceReacting(true);

    if (isEditingNoticeRef.current) {
      closeNoticeEdit();
      setIsNoticeEnabled(false);
    } else if (isNoticeEnabled && hasScheduleNotice) {
      setIsNoticeEnabled(false);
    } else {
      startNoticeEdit();
    }

    window.setTimeout(() => {
      setIsWatchFaceReacting(false);
    }, 720);
  };

  const addScheduleYoutubeFavoriteToPlaylist = (favorite: ScheduleYoutubeFavorite) => {
    const nextUrls = mergeScheduleYoutubeUrls(scheduleYoutubeUrls, favorite.urls);

    if (nextUrls.length === scheduleYoutubeUrls.length) {
      setYoutubeSearchError('이미 추가된 영상입니다.');
      return;
    }

    const favoriteUrl = favorite.urls[0];
    if (favoriteUrl) {
      setScheduleYoutubeMetadataMap((previous) => ({
        ...previous,
        [favoriteUrl]: {
          title: favorite.title || favorite.name,
          channelTitle: favorite.channelTitle || '',
          thumbnailUrl: favorite.thumbnailUrl || '',
        },
      }));
    }
    setScheduleYoutubeUrls(nextUrls);
    setIsScheduleYoutubeVisible(true);
    setShouldAutoplayScheduleYoutube(true);
    setYoutubeSearchError('');
  };

  const searchScheduleYoutubeVideos = async () => {
    const query = youtubeSearchInput.trim();

    if (query.length === 0) {
      setYoutubeSearchError('검색어를 입력하세요.');
      return;
    }

    if (!YOUTUBE_SEARCH_API_KEY) {
      setYoutubeSearchError('YouTube 검색 API 키가 필요합니다. VITE_YOUTUBE_API_KEY를 설정하세요.');
      return;
    }

    try {
      setIsYoutubeSearching(true);
      setYoutubeSearchError('');

      const lyricsQuery = buildScheduleYoutubeLyricsQuery(query);
      const params = new URLSearchParams({
        part: 'snippet',
        type: 'video',
        maxResults: String(YOUTUBE_SEARCH_MAX_RESULTS),
        q: lyricsQuery,
        key: YOUTUBE_SEARCH_API_KEY,
        regionCode: 'KR',
        relevanceLanguage: 'ko',
        safeSearch: 'strict',
      });
      const response = await fetch(`${YOUTUBE_SEARCH_API_SRC}?${params.toString()}`);
      const data = (await response.json()) as YoutubeSearchApiResponse;

      if (!response.ok) {
        throw new Error(data.error?.message || 'YouTube 검색에 실패했습니다.');
      }

      const results = (data.items || []).reduce<ScheduleYoutubeSearchResult[]>((items, item) => {
        const videoId = item.id?.videoId || '';
        if (!YOUTUBE_VIDEO_ID_PATTERN.test(videoId)) return items;

        items.push({
          id: videoId,
          title: item.snippet?.title || '제목 없음',
          channelTitle: item.snippet?.channelTitle || '채널 정보 없음',
          thumbnailUrl:
            item.snippet?.thumbnails?.medium?.url ||
            item.snippet?.thumbnails?.high?.url ||
            item.snippet?.thumbnails?.default?.url ||
            '',
        });
        return items;
      }, []);

      setYoutubeSearchResults(results);
      if (results.length === 0) {
        setYoutubeSearchError('검색 결과가 없습니다.');
      }
    } catch (error) {
      console.error('YouTube search failed', error);
      setYoutubeSearchResults([]);
      setYoutubeSearchError(error instanceof Error ? error.message : 'YouTube 검색에 실패했습니다.');
    } finally {
      setIsYoutubeSearching(false);
    }
  };

  const closeScheduleYoutubeSearch = () => {
    setYoutubeSearchInput('');
    setYoutubeSearchResults([]);
    setYoutubeSearchError('');
  };

  const clearYoutubeFavoriteLongPress = () => {
    if (youtubeFavoriteLongPressTimeoutRef.current !== null) {
      window.clearTimeout(youtubeFavoriteLongPressTimeoutRef.current);
      youtubeFavoriteLongPressTimeoutRef.current = null;
    }
  };

  const startYoutubeFavoriteLongPress = () => {
    if (isScheduleYoutubeFavoritesEditing) return;

    clearYoutubeFavoriteLongPress();
    skipNextYoutubeFavoriteClickRef.current = false;
    youtubeFavoriteLongPressTimeoutRef.current = window.setTimeout(() => {
      setIsScheduleYoutubeFavoritesEditing(true);
      skipNextYoutubeFavoriteClickRef.current = true;
      youtubeFavoriteLongPressTimeoutRef.current = null;
    }, 520);
  };

  const addScheduleYoutubeSearchResult = (result: ScheduleYoutubeSearchResult) => {
    const nextUrl = buildScheduleYoutubeWatchUrl(result.id);
    const nextUrls = mergeScheduleYoutubeUrls(scheduleYoutubeUrls, [nextUrl]);

    if (nextUrls.length === scheduleYoutubeUrls.length) {
      setYoutubeSearchError('이미 추가된 영상입니다.');
      return;
    }

    setScheduleYoutubeMetadataMap((previous) => ({
      ...previous,
      [nextUrl]: {
        title: result.title,
        channelTitle: result.channelTitle,
        thumbnailUrl: result.thumbnailUrl,
      },
    }));
    setScheduleYoutubeUrls(nextUrls);
    setIsScheduleYoutubeVisible(true);
    setShouldAutoplayScheduleYoutube(true);
    setYoutubeSearchError('');
  };

  const addScheduleYoutubeSearchResultToFavorites = (result: ScheduleYoutubeSearchResult) => {
    const nextUrl = buildScheduleYoutubeWatchUrl(result.id);
    const hasSameFavorite = scheduleYoutubeFavorites.some((favorite) => favorite.urls.includes(nextUrl));

    if (hasSameFavorite) {
      setYoutubeSearchError('이미 즐겨찾기에 저장된 영상입니다.');
      return;
    }

    setScheduleYoutubeFavorites((previous) => [
      ...previous,
      {
        id: createScheduleYoutubeFavoriteId(),
        name: result.title,
        title: result.title,
        channelTitle: result.channelTitle,
        thumbnailUrl: result.thumbnailUrl,
        urls: [nextUrl],
      },
    ]);
    setYoutubeSearchError('');
  };

  const removeScheduleYoutubeFavorite = (favoriteId: string) => {
    setScheduleYoutubeFavorites((previous) => {
      const nextFavorites = previous.filter((favorite) => favorite.id !== favoriteId);
      if (nextFavorites.length === 0) {
        setIsScheduleYoutubeFavoritesEditing(false);
      }
      return nextFavorites;
    });
  };

  const reorderScheduleYoutubeFavorite = (favoriteId: string, targetIndex: number) => {
    setScheduleYoutubeFavorites((previous) => {
      const currentIndex = previous.findIndex((favorite) => favorite.id === favoriteId);

      if (currentIndex < 0 || targetIndex < 0 || targetIndex >= previous.length || currentIndex === targetIndex) {
        return previous;
      }

      const nextFavorites = [...previous];
      const [movingFavorite] = nextFavorites.splice(currentIndex, 1);
      nextFavorites.splice(targetIndex, 0, movingFavorite);
      return nextFavorites;
    });
  };

  const updateScheduleYoutubeFavoriteName = (favoriteId: string, nextName: string) => {
    setScheduleYoutubeFavorites((previous) =>
      previous.map((favorite) =>
        favorite.id === favoriteId
          ? {
              ...favorite,
              name: nextName,
            }
          : favorite,
      ),
    );
  };

  const normalizeScheduleYoutubeFavoriteName = (favoriteId: string) => {
    setScheduleYoutubeFavorites((previous) =>
      previous.map((favorite, index) => {
        if (favorite.id !== favoriteId) return favorite;
        const fallbackName = favorite.title || `즐겨찾기 ${index + 1}`;
        const nextName = favorite.name.trim() || fallbackName;
        return favorite.name === nextName ? favorite : { ...favorite, name: nextName };
      }),
    );
  };

  const playScheduleYoutubePlaylistItem = (index: number) => {
    setActiveScheduleYoutubeIndex(index);
    setShouldAutoplayScheduleYoutube(true);
    setScheduleYoutubeSelectionRequestId((previous) => previous + 1);
  };

  const updateScheduleYoutubeMetadataFromPlayer = (index: number, metadata: ScheduleYoutubeMetadata) => {
    const url = scheduleYoutubeUrls[index];
    if (!url) return;

    setScheduleYoutubeMetadataMap((previous) => {
      const previousMetadata = previous[url];
      if (
        previousMetadata?.title === metadata.title &&
        previousMetadata.channelTitle === metadata.channelTitle &&
        previousMetadata.thumbnailUrl === metadata.thumbnailUrl
      ) {
        return previous;
      }

      return {
        ...previous,
        [url]: {
          title: metadata.title,
          channelTitle: metadata.channelTitle,
          thumbnailUrl: previousMetadata?.thumbnailUrl || metadata.thumbnailUrl,
        },
      };
    });
  };

  const clearScheduleYoutubeUrl = () => {
    setScheduleYoutubeUrls([]);
    setIsScheduleYoutubeVisible(false);
    setShouldAutoplayScheduleYoutube(false);
    setIsScheduleYoutubePlaylistOpen(false);
  };

  const appendCurrencyChangesToHistory = (
    history: CurrencyHistory,
    previousBalances: CurrencyBalances,
    nextBalances: CurrencyBalances,
    reason: CurrencyHistoryReason,
    createdAt: string,
  ) =>
    CURRENCY_STUDENT_NUMBERS.reduce<CurrencyHistory>((nextHistory, studentNumber) => {
      const key = String(studentNumber);
      return appendCurrencyHistoryEntry(nextHistory, {
        studentNumber,
        before: previousBalances[key] ?? DEFAULT_CURRENCY_BALANCE,
        after: nextBalances[key] ?? DEFAULT_CURRENCY_BALANCE,
        reason,
        createdAt,
      });
    }, history);

  const recordCurrencyChanges = (
    previousBalances: CurrencyBalances,
    nextBalances: CurrencyBalances,
    reason: CurrencyHistoryReason,
  ) => {
    const createdAt = new Date().toISOString();
    const nextHistory = appendCurrencyChangesToHistory(
      currencyHistoryRef.current,
      previousBalances,
      nextBalances,
      reason,
      createdAt,
    );
    currencyHistoryRef.current = nextHistory;
    setCurrencyHistory(nextHistory);
  };

  const commitCurrencyState = (nextBalances: CurrencyBalances, nextHistory: CurrencyHistory) => {
    currencyBalancesRef.current = nextBalances;
    currencyHistoryRef.current = nextHistory;
    setCurrencyBalances(nextBalances);
    setCurrencyHistory(nextHistory);
  };

  const recordCurrencyAdjustment = (target: CurrencyAdjustmentTarget, delta: number) => {
    setCurrencyAdjustmentSummary((previousSummary) => (
      previousSummary?.target === target
        ? {
            ...previousSummary,
            delta: previousSummary.delta + delta,
          }
        : { target, delta }
    ));
  };

  const runTeacherCurrencyCommand = (action: string, payload: Record<string, unknown>, target?: CurrencyAdjustmentTarget, delta = 0, pendingKey?: string, clickedAt = performance.now()) => {
    const requestId = crypto.randomUUID();
    setPendingCurrencyCommandCount(previous => previous + 1);
    const groupKey = pendingKey ?? currencyGroupKey;
    if (target && delta !== 0) {
      setPendingCurrencyAdjustments(previous => [...previous, { requestId, target, key: target === 'group' ? groupKey : pendingKey ?? '', delta }]);
    }
    const queued = teacherCommandQueueRef.current.catch(() => undefined).then(async () => {
      isSharedSettingsSavePendingRef.current = true;
      try {
        const saved = await executeStorageCommand({ requestId, action, payload }, clickedAt);
        if (saved.value) lastSharedSettingsUpdatedAtRef.current = saved.updatedAt;
        if (saved.value) {
          commitCurrencyState(normalizeCurrencyBalances(saved.value.currencyBalances), normalizeCurrencyHistory(saved.value.currencyHistory));
          setStudentEconomyStates(normalizeStudentEconomyStates(saved.value.studentEconomy));
          setStudentLife(normalizeCurrentStudentLifeState(saved.value.studentLife));
        }
        const deferred = saved.value && Object.values(normalizeStudentEconomyStates(saved.value.studentEconomy))
          .some(state => state.pendingDeductions.some(item => item.id.startsWith(`${requestId}-`)));
        if (deferred) setCurrencyAdjustmentSummary(null);
        else if (target && (target !== 'group' || currencyGroupKeyRef.current === groupKey)) recordCurrencyAdjustment(target, delta);
        setCurrencyDeductionError('');
      } catch (error) {
        setCurrencyDeductionError(teacherCurrencySaveErrorMessage(error));
        throw error;
      } finally {
        setPendingCurrencyCommandCount(previous => previous - 1);
        if (target) setPendingCurrencyAdjustments(previous => previous.filter(entry => entry.requestId !== requestId));
        isSharedSettingsSavePendingRef.current = false;
      }
    });
    teacherCommandQueueRef.current = queued;
    void queued.catch(() => undefined);
  };

  const commitCurrencyAdjustment = (
    nextBalances: CurrencyBalances,
    nextHistory: CurrencyHistory,
    target: CurrencyAdjustmentTarget,
    delta: number,
  ) => {
    let committedBalances = nextBalances;
    let committedHistory = nextHistory;
    if (!isSupabaseSettingsEnabled) {
      const snapshot = loadStoredStudentPetSnapshot();
      const stored = storeStudentPetSnapshot({
        ...snapshot,
        currencyBalances: nextBalances,
        currencyHistory: nextHistory,
      });
      if (!stored) return;
      const committed = loadStoredStudentPetSnapshot();
      committedBalances = committed.currencyBalances;
      committedHistory = committed.currencyHistory;
      setStudentEconomyStates(committed.studentEconomy);
      setStudentLife(committed.studentLife);
    }
    currencyBalancesRef.current = committedBalances;
    currencyHistoryRef.current = committedHistory;
    if (isSupabaseSettingsEnabled && sharedSettingsHydratedRef.current) {
      isSharedSettingsSavePendingRef.current = true;
    }
    flushSync(() => {
      setCurrencyBalances(committedBalances);
      setCurrencyHistory(committedHistory);
      recordCurrencyAdjustment(target, delta);
    });
  };

  const runTeacherCurrencyCommandRef = useRef(runTeacherCurrencyCommand);
  runTeacherCurrencyCommandRef.current = runTeacherCurrencyCommand;
  const sendCurrencyClickBatch = (batch: TeacherCurrencyClickBatch) => {
    if (batch.delta === 0) return;
    runTeacherCurrencyCommandRef.current('teacher.currency.adjust', { studentNumbers: [...batch.studentNumbers], amount: batch.delta }, batch.target, batch.delta, batch.key, batch.clickedAt);
  };
  const flushCurrencyClickBatch = () => {
    if (currencyClickBatchTimerRef.current !== null) window.clearTimeout(currencyClickBatchTimerRef.current);
    currencyClickBatchTimerRef.current = null;
    const batch = currencyClickBatchRef.current;
    currencyClickBatchRef.current = null;
    setCurrencyClickBatch(null);
    if (batch) sendCurrencyClickBatch(batch);
  };
  const flushCurrencyClickBatchRef = useRef(flushCurrencyClickBatch);
  flushCurrencyClickBatchRef.current = flushCurrencyClickBatch;
  // Clicks show at once; the server receives one request after the teacher pauses.
  const queueCurrencyClick = (click: TeacherCurrencyClickBatch) => {
    const { batch, flush } = addTeacherCurrencyClick(currencyClickBatchRef.current, { ...click, clickedAt: click.clickedAt ?? performance.now() });
    if (flush) sendCurrencyClickBatch(flush);
    currencyClickBatchRef.current = batch;
    setCurrencyClickBatch(batch);
    setCurrencyDeductionError('');
    if (currencyClickBatchTimerRef.current !== null) window.clearTimeout(currencyClickBatchTimerRef.current);
    currencyClickBatchTimerRef.current = window.setTimeout(() => flushCurrencyClickBatchRef.current(), TEACHER_CURRENCY_BATCH_DELAY_MS);
  };
  useEffect(() => () => flushCurrencyClickBatchRef.current(), [currencyAdjustmentTarget, currencyGroupKey, editingCurrencyNumber, isCurrencyPanelOpen]);
  useEffect(() => {
    const flushWhenHidden = () => { if (document.visibilityState === 'hidden') flushCurrencyClickBatchRef.current(); };
    const flushOnPageHide = () => flushCurrencyClickBatchRef.current();
    document.addEventListener('visibilitychange', flushWhenHidden);
    window.addEventListener('pagehide', flushOnPageHide);
    return () => {
      document.removeEventListener('visibilitychange', flushWhenHidden);
      window.removeEventListener('pagehide', flushOnPageHide);
    };
  }, []);

  const handleCurrencyStudentNumberInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextInput = event.target.value.replace(/\D/g, '').slice(0, 2);
    setCurrencyStudentNumberInput(nextInput);
    setCurrencyAdjustmentSummary(null);
    setIsCurrencyDirectInputVisible(false);
    setIsCurrencyDeductionVisible(false);
    setCurrencyDeductionReason('');
    setCurrencyDeductionError('');

    const nextStudentNumber = Number(nextInput);
    if (CURRENCY_STUDENT_NUMBERS.includes(nextStudentNumber)) {
      setEditingCurrencyNumber(nextStudentNumber);
      setCurrencyBalanceInput(String(currencyBalancesRef.current[String(nextStudentNumber)] ?? DEFAULT_CURRENCY_BALANCE));
      return;
    }

    setCurrencyBalanceInput('');
    setEditingCurrencyNumber(null);
  };

  const setCurrencyBalanceExactly = (studentNumber: number, amount: number) => {
    const key = String(studentNumber);
    const previousBalances = normalizeCurrencyBalances(currencyBalancesRef.current);
    const before = previousBalances[key] ?? DEFAULT_CURRENCY_BALANCE;
    const after = clampCurrencyBalance(amount);
    if (after < before) {
      setCurrencyDeductionTier(1);
      setCurrencyDeductionReason('');
      setCurrencyDeductionError('');
      setIsCurrencyDeductionVisible(true);
      setIsCurrencyDirectInputVisible(false);
      return;
    }
    if (isSupabaseSettingsEnabled) {
      runTeacherCurrencyCommand('teacher.currency.set', { studentNumbers: [studentNumber], amount: after, expectedBalance: before }, 'student', after - before);
      return;
    }
    const nextBalances = { ...previousBalances, [key]: after };
    const nextHistory = appendCurrencyHistoryEntry(currencyHistoryRef.current, {
      studentNumber,
      before,
      after,
      reason: 'manual',
    });
    commitCurrencyAdjustment(nextBalances, nextHistory, 'student', after - before);
    setCurrencyBalanceInput(String(after));
  };

  const deductLocalCurrency = (studentNumbers: readonly number[], amount: number, target: CurrencyAdjustmentTarget) => {
    const snapshot = loadStoredStudentPetSnapshot();
    const requestId = crypto.randomUUID();
    const { value } = applyTeacherCurrencyDeductionsInSettings(snapshot, {
      studentNumbers, amount, teacherReason: '화폐 조정', requestId, deferIfInsufficient: true,
    });
    const stored = storeStudentPetSnapshot({
      ...snapshot,
      currencyBalances: normalizeCurrencyBalances(value.currencyBalances),
      currencyHistory: normalizeCurrencyHistory(value.currencyHistory),
      studentEconomy: normalizeStudentEconomyStates(value.studentEconomy),
      studentLife: normalizeCurrentStudentLifeState(value.studentLife),
    });
    if (!stored) {
      reportSaveFailure('settings', 'storage');
      setCurrencyDeductionError('차감을 저장하지 못했어요. 잔액을 확인하고 다시 시도해 주세요.');
      return;
    }
    const saved = loadStoredStudentPetSnapshot();
    commitCurrencyState(saved.currencyBalances, saved.currencyHistory);
    setStudentEconomyStates(saved.studentEconomy);
    setStudentLife(saved.studentLife);
    const deferred = studentNumbers.some(number => saved.studentEconomy[String(number)]?.pendingDeductions.some(item => item.id === `${requestId}-${number}`));
    if (deferred) setCurrencyAdjustmentSummary(null);
    else recordCurrencyAdjustment(target, -amount);
  };

  const increaseLocalCurrency = (studentNumbers: readonly number[], amount: number, target: CurrencyAdjustmentTarget) => {
    const snapshot = loadStoredStudentPetSnapshot();
    const value = applyTeacherCurrencyIncreaseInSettings({ ...snapshot }, studentNumbers, amount, crypto.randomUUID(), new Date().toISOString());
    const stored = storeStudentPetSnapshot({ ...snapshot,
      currencyBalances: normalizeCurrencyBalances(value.currencyBalances),
      currencyHistory: normalizeCurrencyHistory(value.currencyHistory),
      studentEconomy: normalizeStudentEconomyStates(value.studentEconomy),
    });
    if (!stored) {
      reportSaveFailure('settings', 'storage');
      setCurrencyDeductionError('고마 조정을 저장하지 못했어요. 다시 시도해 주세요.');
      return;
    }
    const saved = loadStoredStudentPetSnapshot();
    commitCurrencyState(saved.currencyBalances, saved.currencyHistory);
    setStudentEconomyStates(saved.studentEconomy);
    setStudentLife(saved.studentLife);
    recordCurrencyAdjustment(target, amount);
  };

  const adjustCurrencyBalance = (studentNumber: number, delta: number) => {
    if (isSupabaseSettingsEnabled) {
      queueCurrencyClick({ target: 'student', key: String(studentNumber), studentNumbers: [studentNumber], delta });
      return;
    }
    if (delta < 0) { deductLocalCurrency([studentNumber], -delta, 'student'); return; }
    increaseLocalCurrency([studentNumber], delta, 'student');
  };

  const submitCurrencyDeduction = async () => {
    if (currencyDeductionSavingRef.current) return;
    const studentNumbers = currencyAdjustmentTarget === 'group'
      ? CURRENCY_STUDENT_NUMBERS.filter(number => currencyGroupStudentNumbers.includes(number))
      : currencyAdjustmentTarget === 'student' && editingCurrencyNumber !== null ? [editingCurrencyNumber] : [];
    if (studentNumbers.length === 0) return;
    const target = currencyAdjustmentTarget === 'group' ? 'group' : 'student';
    const tier = currencyDeductionTier;
    const teacherReason = currencyDeductionReason.trim();
    if (teacherReason.length === 0) return;

    currencyDeductionSavingRef.current = true;
    setIsCurrencyDeductionSaving(true);
    setCurrencyDeductionError('');
    const requestId = `teacher-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const createdAt = new Date().toISOString();
    try {
      let savedValue: Record<string, unknown>;
      if (!isSupabaseSettingsEnabled) {
        const snapshot = loadStoredStudentPetSnapshot();
        savedValue = applyTeacherPenaltiesInSettings({ ...snapshot }, { studentNumbers, tier, teacherReason, requestId, createdAt });
        const stored = storeStudentPetSnapshot({
          ...snapshot,
          currencyBalances: normalizeCurrencyBalances(savedValue.currencyBalances),
          currencyHistory: normalizeCurrencyHistory(savedValue.currencyHistory),
          studentEconomy: normalizeStudentEconomyStates(savedValue.studentEconomy),
          studentLife: normalizeCurrentStudentLifeState(savedValue.studentLife),
        });
        if (!stored) {
          reportSaveFailure('settings', 'storage');
          throw new Error('LOCAL_DEDUCTION_SAVE_FAILED');
        }
        savedValue = { ...loadStoredStudentPetSnapshot() };
      } else {
        isSharedSettingsSavePendingRef.current = true;
        const saved = await executeStorageCommand({ requestId, action: 'teacher.currency.deduct', payload: { studentNumbers, tier, teacherReason } });
        if (saved.value) lastSharedSettingsUpdatedAtRef.current = saved.updatedAt;
        if (!saved.value) return;
        savedValue = saved.value;
      }

      const savedBalances = normalizeCurrencyBalances(savedValue.currencyBalances);
      const savedHistory = normalizeCurrencyHistory(savedValue.currencyHistory);
      commitCurrencyState(savedBalances, savedHistory);
      setStudentEconomyStates(normalizeStudentEconomyStates(savedValue.studentEconomy));
      setStudentLife(normalizeCurrentStudentLifeState(savedValue.studentLife));
      if (target === 'student') setCurrencyBalanceInput(String(savedBalances[String(studentNumbers[0])] ?? 0));
      const pendingEconomy = normalizeStudentEconomyStates(savedValue.studentEconomy);
      const hasDeferred = studentNumbers.some(number => pendingEconomy[String(number)]?.pendingDeductions.some(item => item.id === `${requestId}-${number}-later`));
      const penaltyPreview = currencyPenaltyPreviews[0]?.amount ?? 0;
      setCurrencyAdjustmentSummary(hasDeferred || target !== 'student' ? null : { target, delta: -penaltyPreview });
      setCurrencyDeductionReason('');
      setIsCurrencyDeductionVisible(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setCurrencyDeductionError(
        message === 'INSUFFICIENT_STUDENT_ASSETS'
          ? '선택한 학생 중 고마가 부족한 학생이 있어요. 차감하지 않았어요.'
          : '차감 저장 결과를 확인하지 못했어요. 잔액과 기록을 확인해 주세요.',
      );
    } finally {
      isSharedSettingsSavePendingRef.current = false;
      currencyDeductionSavingRef.current = false;
      setIsCurrencyDeductionSaving(false);
    }
  };

  const cancelTeacherPenalty = async (studentNumber: number, penaltyRequestId: string) => {
    if (currencyDeductionSavingRef.current || isReadOnlyDataMode) return;
    currencyDeductionSavingRef.current = true;
    setIsCurrencyDeductionSaving(true);
    setCurrencyDeductionError('');
    const requestId = `teacher-cancel-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const createdAt = new Date().toISOString();
    try {
      let savedValue: Record<string, unknown>;
      if (!isSupabaseSettingsEnabled) {
        const snapshot = loadStoredStudentPetSnapshot();
        savedValue = cancelTeacherPenaltyInSettings({ ...snapshot }, { studentNumber, penaltyRequestId, createdAt }).value;
        const stored = storeStudentPetSnapshot({
          ...snapshot,
          currencyBalances: normalizeCurrencyBalances(savedValue.currencyBalances),
          currencyHistory: normalizeCurrencyHistory(savedValue.currencyHistory),
          studentEconomy: normalizeStudentEconomyStates(savedValue.studentEconomy),
          studentLife: normalizeCurrentStudentLifeState(savedValue.studentLife),
        });
        if (!stored) {
          reportSaveFailure('settings', 'storage');
          throw new Error('LOCAL_PENALTY_CANCEL_SAVE_FAILED');
        }
        savedValue = { ...loadStoredStudentPetSnapshot() };
      } else {
        isSharedSettingsSavePendingRef.current = true;
        const saved = await executeStorageCommand({ requestId, action: 'teacher.penalty.cancel', payload: { studentNumber, penaltyRequestId } });
        if (saved.value) lastSharedSettingsUpdatedAtRef.current = saved.updatedAt;
        if (!saved.value) return;
        savedValue = saved.value;
      }
      const savedBalances = normalizeCurrencyBalances(savedValue.currencyBalances);
      commitCurrencyState(savedBalances, normalizeCurrencyHistory(savedValue.currencyHistory));
      setStudentEconomyStates(normalizeStudentEconomyStates(savedValue.studentEconomy));
      setStudentLife(normalizeCurrentStudentLifeState(savedValue.studentLife));
      setCurrencyBalanceInput(String(savedBalances[String(studentNumber)] ?? 0));
      setCurrencyAdjustmentSummary(null);
    } catch (error) {
      const code = error instanceof StorageCommandError ? error.serverCode : error instanceof Error ? error.message : '';
      setCurrencyDeductionError(
        code === 'TEACHER_PENALTY_NOT_FOUND' ? '이미 취소했거나 찾을 수 없는 벌금이에요. 기록을 확인해 주세요.'
          : code === 'CURRENCY_BALANCE_LIMIT' ? '돌려주면 고마 한도를 넘어서 취소하지 않았어요.'
            : isSupabaseSettingsEnabled ? teacherCurrencySaveErrorMessage(error)
              : '벌금 취소를 저장하지 못했어요. 잔액을 확인하고 다시 시도해 주세요.',
      );
    } finally {
      isSharedSettingsSavePendingRef.current = false;
      currencyDeductionSavingRef.current = false;
      setIsCurrencyDeductionSaving(false);
    }
  };

  const adjustAllCurrencyBalances = (delta: number) => {
    if (isSupabaseSettingsEnabled) {
      queueCurrencyClick({ target: 'all', key: 'all', studentNumbers: CURRENCY_STUDENT_NUMBERS, delta });
      return;
    }
    if (delta < 0) { deductLocalCurrency(CURRENCY_STUDENT_NUMBERS, -delta, 'all'); return; }
    increaseLocalCurrency(CURRENCY_STUDENT_NUMBERS, delta, 'all');
  };

  const toggleCurrencyGroupStudentNumber = (studentNumber: number) => {
    setCurrencyAdjustmentSummary(null);
    setCurrencyGroupStudentNumbers((previousStudentNumbers) => (
      previousStudentNumbers.includes(studentNumber)
        ? previousStudentNumbers.filter((number) => number !== studentNumber)
        : [...previousStudentNumbers, studentNumber]
    ));
  };

  const adjustGroupCurrencyBalances = (delta: number) => {
    const selectedStudentNumbers = CURRENCY_STUDENT_NUMBERS.filter((studentNumber) =>
      currencyGroupStudentNumbers.includes(studentNumber),
    );
    if (selectedStudentNumbers.length === 0) return;
    if (isSupabaseSettingsEnabled) {
      queueCurrencyClick({ target: 'group', key: selectedStudentNumbers.join(','), studentNumbers: selectedStudentNumbers, delta });
      return;
    }
    if (delta < 0) { deductLocalCurrency(selectedStudentNumbers, -delta, 'group'); return; }

    increaseLocalCurrency(selectedStudentNumbers, delta, 'group');
  };

  const resetCurrencyBalances = () => {
    if (isSupabaseSettingsEnabled) {
      runTeacherCurrencyCommand('teacher.currency.reset', {});
      return;
    }
    currencyResetGenerationRef.current += 1;
    const normalizedPrevious = normalizeCurrencyBalances(currencyBalancesRef.current);
    const nextBalances = createDefaultCurrencyBalances();
    recordCurrencyChanges(normalizedPrevious, nextBalances, 'reset');
    setCurrencyBalances(nextBalances);
    currencyBalancesRef.current = nextBalances;
    setEditingCurrencyNumber(null);
    setCurrencyStudentNumberInput('');
  };

  const isUnusedAuctionItem = (item: AuctionItem) => isUnusedAuctionItemValue(
    item,
    auctionBids,
    auctionBidHistory,
    auctionAwards,
  );

  const addAuctionItem = (dayIndex: number) => {
    const unusedItem = auctionItems.find((item) => item.dayIndex === dayIndex && isUnusedAuctionItem(item));
    if (unusedItem) {
      markAuctionItemsEdited();
      setAuctionItems((previous) => previous.map((item) => (
        item.id === unusedItem.id ? { ...item, isConfigured: true } : item
      )));
      setTemporaryVisibleAuctionItemIds((previous) => new Set(previous).add(unusedItem.id));
      return;
    }
    const normalizedItems = normalizeAuctionItems(auctionItems);
    if (normalizedItems.length >= AUCTION_MAX_ITEM_COUNT) return;
    const sameDayItemCount = normalizedItems.filter((item) => item.dayIndex === dayIndex).length;
    if (sameDayItemCount >= AUCTION_MAX_ITEMS_PER_DAY) return;

    const nextTemplate = Array.from({ length: AUCTION_MAX_ITEMS_PER_DAY }, (_, slotIndex) => createAuctionItemTemplate(dayIndex, slotIndex))
      .find((template) => !normalizedItems.some((item) => item.id === template.id));
    if (!nextTemplate) return;
    const addedItemId = nextTemplate.id;
    setTemporaryVisibleAuctionItemIds((previous) => new Set(previous).add(addedItemId));
    markAuctionItemsEdited();
    setAuctionItems(normalizeAuctionItems([...normalizedItems, { ...nextTemplate, isConfigured: true }]));
    setAuctionBids((previous) => ({
      ...previous,
      [addedItemId]: { amount: 0, bidder: null },
    }));
    setAuctionBidHistory((previous) => ({
      ...previous,
      [addedItemId]: [],
    }));
    setAuctionAwards((previous) => ({
      ...previous,
      [addedItemId]: null,
    }));
    setPendingAwardItemId((previous) => (previous === addedItemId ? null : previous));
    setAwardPresentation((previous) => (previous?.item.id === addedItemId ? null : previous));
  };

  const removeAuctionItem = (itemId: string) => {
    if (auctionItemsRef.current.length <= 1 || !auctionItemsRef.current.some((item) => item.id === itemId)) return;
    if (isSupabaseSettingsEnabled) {
      if (!sharedSettingsHydratedRef.current || teacherSettingsSavingRef.current || hasUnsavedAuctionItemsRef.current) return;
      teacherSettingsSavingRef.current = true;
      setIsRemovingAuctionItem(true);
      setAuctionItemsSaveStatus('pending');
      if (sharedSettingsSaveTimeoutRef.current !== null) {
        window.clearTimeout(sharedSettingsSaveTimeoutRef.current);
        sharedSettingsSaveTimeoutRef.current = null;
        setSaveActivityPending(TEACHER_SETTINGS_SAVE_ACTIVITY, false);
      }
      void executeStorageCommand({ requestId: crypto.randomUUID(), action: 'teacher.auction.remove', payload: { itemId } })
        .then(saved => {
          auctionItemsRef.current = auctionItemsRef.current.filter(item => item.id !== itemId);
          setAuctionItems(previous => previous.filter(item => item.id !== itemId));
          teacherSettingsBaseRef.current = { ...teacherSettingsBaseRef.current,
            auctionItems: normalizeAuctionItems(teacherSettingsBaseRef.current.auctionItems).filter(item => item.id !== itemId) };
          teacherSettingsPersistedBaseRef.current = { ...teacherSettingsPersistedBaseRef.current, auctionItems: saved.value?.auctionItems ?? teacherSettingsBaseRef.current.auctionItems };
          setAuctionItemsSaveStatus(hasUnsavedAuctionItemsRef.current ? 'pending' : 'saved');
          if (!saved.value) return;
          setAuctionBids(normalizeAuctionBids(saved.value.auctionBids, AUCTION_ITEM_IDS));
          setAuctionBidHistory(normalizeAuctionBidHistory(saved.value.auctionBidHistory, AUCTION_ITEM_IDS));
          setAuctionAwards(normalizeAuctionAwards(saved.value.auctionAwards, AUCTION_ITEM_IDS));
          commitCurrencyState(normalizeCurrencyBalances(saved.value.currencyBalances), normalizeCurrencyHistory(saved.value.currencyHistory));
          if (saved.value) lastSharedSettingsUpdatedAtRef.current = saved.updatedAt;
        }).catch(error => {
          setAuctionItemsSaveStatus('error');
          setAuctionItemsSaveErrorCode(error instanceof StorageCommandError && error.serverCode === 'AUCTION_ITEM_NOT_REMOVABLE'
            ? error.serverCode : classifySaveFailure(error) ?? 'unknown');
        }).finally(() => {
          teacherSettingsSavingRef.current = false;
          isSharedSettingsSavePendingRef.current = false;
          setIsRemovingAuctionItem(false);
          setTeacherSettingsSaveVersion(previous => previous + 1);
        });
      return;
    }
    const award = auctionAwardsRef.current[itemId];
    if (award) {
      const balances = normalizeCurrencyBalances(currencyBalancesRef.current);
      const key = String(award.winner);
      const before = balances[key];
      if (before + award.amount > CURRENCY_BALANCE_MAX) {
        setAuctionItemsSaveStatus('error');
        setAuctionItemsSaveErrorCode('CURRENCY_BALANCE_LIMIT');
        return;
      }
      balances[key] = before + award.amount;
      const history = appendCurrencyHistoryEntry(currencyHistoryRef.current, {
        id: `auction-cancel-${crypto.randomUUID()}`,
        studentNumber: award.winner,
        before,
        after: balances[key],
        reason: 'auction_award',
        createdAt: new Date().toISOString(),
      });
      commitCurrencyState(balances, history);
      auctionAwardsRef.current = { ...auctionAwardsRef.current, [itemId]: null };
    }
    markAuctionItemsEdited();
    setAuctionItems((previous) => {
      const normalizedPrevious = normalizeAuctionItems(previous);
      if (normalizedPrevious.length <= 1) return normalizedPrevious;
      return normalizeAuctionItems(normalizedPrevious.filter((item) => item.id !== itemId));
    });
    setAuctionBids((previous) => ({
      ...previous,
      [itemId]: { amount: 0, bidder: null },
    }));
    setAuctionBidHistory((previous) => ({
      ...previous,
      [itemId]: [],
    }));
    setAuctionAwards((previous) => ({
      ...previous,
      [itemId]: null,
    }));
    setTemporaryVisibleAuctionItemIds((previous) => {
      const next = new Set(previous);
      next.delete(itemId);
      return next;
    });
    setPendingAwardItemId((previous) => (previous === itemId ? null : previous));
    setAwardPresentation((previous) => (previous?.item.id === itemId ? null : previous));
  };

  const completeWeeklyAuctionCycle = async () => {
    if (weeklyAuctionClosingRef.current) return;
    weeklyAuctionClosingRef.current = true;
    setIsWeeklyAuctionClosing(true);
    setWeeklyAuctionCloseStatus('pending');
    setWeeklyAuctionCloseMessage('주간 경매 마감 중…');
    try {
      if (isSupabaseSettingsEnabled) {
        const { cycleKey } = getWeeklyAuctionCloseCycle();
        const saved = await executeStorageCommand({ requestId: crypto.randomUUID(), action: 'teacher.auction.weekly-close', payload: { cycleKey } });
        const alreadySettled = isStorageRecord(saved.result) && saved.result.settled === false;
        const message = alreadySettled ? '이 주 경매는 이미 마감되었습니다.' : '주간 경매 마감이 완료되었습니다.';
        setWeeklyAuctionCloseStatus('success');
        if (!saved.value) {
          teacherRefreshPendingRef.current = true;
          setTeacherRefreshPending(true);
          setWeeklyAuctionCloseMessage(`${message} 화면 갱신은 다시 불러오기를 눌러 주세요.`);
          return;
        }
        commitCurrencyState(normalizeCurrencyBalances(saved.value.currencyBalances), normalizeCurrencyHistory(saved.value.currencyHistory));
        setStudentEconomyStates(normalizeStudentEconomyStates(saved.value.studentEconomy));
        const items = normalizeAuctionItems(saved.value.auctionItems);
        setAuctionItems(items);
        teacherSettingsBaseRef.current = { ...teacherSettingsBaseRef.current, auctionItems: items };
        teacherSettingsPersistedBaseRef.current = { ...teacherSettingsPersistedBaseRef.current, auctionItems: saved.value.auctionItems };
        setAuctionBids(normalizeAuctionBids(saved.value.auctionBids, AUCTION_ITEM_IDS));
        setAuctionBidHistory(normalizeAuctionBidHistory(saved.value.auctionBidHistory, AUCTION_ITEM_IDS));
        setAuctionAwards(normalizeAuctionAwards(saved.value.auctionAwards, AUCTION_ITEM_IDS));
        setTemporaryVisibleAuctionItemIds(new Set());
        setPendingAwardItemId(null);
        setAwardPresentation(null);
        if (saved.value) lastSharedSettingsUpdatedAtRef.current = saved.updatedAt;
        setWeeklyAuctionCloseMessage(message);
        return;
      }
      const nextAuctionItems = normalizeAuctionItems(null);
      const emptyAuctionBids = normalizeAuctionBids(null, AUCTION_ITEM_IDS);
      const emptyAuctionBidHistory = normalizeAuctionBidHistory(null, AUCTION_ITEM_IDS);
      const emptyAuctionAwards = normalizeAuctionAwards(null, AUCTION_ITEM_IDS);
      const interestHistoryCreatedAt = new Date().toISOString();
      const taxHistoryCreatedAt = new Date().toISOString();
      const allowanceHistoryCreatedAt = new Date().toISOString();
      const snapshot = loadStoredStudentPetSnapshot();
      const currencyCycle = createWeeklyCurrencyCycle(
        {
          currencyBalances: currencyBalancesRef.current,
          currencyHistory: currencyHistoryRef.current,
          studentEconomy: studentEconomyStates,
          studentStockMarket,
        },
        interestHistoryCreatedAt,
        taxHistoryCreatedAt,
        allowanceHistoryCreatedAt,
      );
      const nextBalances = currencyCycle.balances;
      const nextHistory = currencyCycle.history;
      const taxedStudentEconomyStates = currencyCycle.economy;

      if (!storeStudentPetSnapshot({
        ...snapshot,
        currencyBalances: nextBalances,
        currencyHistory: nextHistory,
        studentEconomy: taxedStudentEconomyStates,
        auctionItems: nextAuctionItems,
        auctionBids: emptyAuctionBids,
        auctionBidHistory: emptyAuctionBidHistory,
        auctionAwards: emptyAuctionAwards,
      })) {
        reportSaveFailure('auction', 'storage');
        throw new Error('AUCTION_WEEKLY_CLOSE_LOCAL_SAVE_FAILED');
      }

      setAuctionItems(nextAuctionItems);
      setTemporaryVisibleAuctionItemIds(new Set());
      setAuctionBids(emptyAuctionBids);
      setAuctionBidHistory(emptyAuctionBidHistory);
      setAuctionAwards(emptyAuctionAwards);
      setPendingAwardItemId(null);
      setAwardPresentation(null);
      setStudentEconomyStates(taxedStudentEconomyStates);
      commitCurrencyState(nextBalances, nextHistory);

      setWeeklyAuctionCloseStatus('success');
      setWeeklyAuctionCloseMessage('주간 경매 마감이 완료되었습니다.');
    } catch (error) {
      const code = classifySaveFailure(error) ?? 'unknown';
      const status = error instanceof StorageCommandError ? ` · HTTP ${error.status}` : '';
      setWeeklyAuctionCloseStatus('error');
      setWeeklyAuctionCloseMessage(`주간 경매 마감 결과를 확인하지 못했어요 (${code}${status}). 최신 기록을 확인해 주세요.`);
    } finally {
      weeklyAuctionClosingRef.current = false;
      setIsWeeklyAuctionClosing(false);
    }
  };

  const addAuctionMission = () => {
    setAuctionMissions((previous) => {
      if (previous.length >= AUCTION_MISSION_MAX_COUNT) return previous;
      const illustrationIndex = pickAvailableAuctionMissionIllustrationIndex(previous, Math.random());
      if (illustrationIndex === null) return previous;

      return [
        ...previous,
        {
        id: `mission-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        content: `새 미션 ${previous.length + 1}`,
        rewardAmount: 0,
        illustrationIndex,
      },
      ];
    });
  };

  const beginAuctionMissionEdit = () => {
    isEditingAuctionMissionRef.current = true;
    if (sharedSettingsSaveTimeoutRef.current !== null) {
      window.clearTimeout(sharedSettingsSaveTimeoutRef.current);
      sharedSettingsSaveTimeoutRef.current = null;
      setSaveActivityPending(TEACHER_SETTINGS_SAVE_ACTIVITY, false);
    }
  };

  const endAuctionMissionEdit = () => {
    if (!isEditingAuctionMissionRef.current) return;
    isEditingAuctionMissionRef.current = false;
    setAuctionMissionEditCommitVersion((previous) => previous + 1);
  };

  const updateAuctionMissionContent = (missionId: string, nextContent: string) => {
    setAuctionMissions((previous) =>
      previous.map((mission) =>
        mission.id === missionId
          ? {
              ...mission,
              content: nextContent,
            }
          : mission,
      ),
    );
  };

  const updateAuctionMissionRewardAmount = (missionId: string, nextRewardAmount: AuctionMissionRewardAmount) => {
    setAuctionMissions((previous) =>
      previous.map((mission) =>
        mission.id === missionId
          ? {
              ...mission,
              rewardAmount: nextRewardAmount,
            }
          : mission,
      ),
    );
  };

  const removeAuctionMission = (missionId: string) => {
    setAuctionMissions((previous) => previous.filter((mission) => mission.id !== missionId));
  };

  const updateTodayClassroomRoleStart = (studentNumber: number) => {
    if (!isClassroomRoleSchoolDay(getTodayClassroomRoleDateKey()) || classroomRoleSavingRef.current) return;
    setClassroomRoleMission((previous) => setClassroomRoleMissionStartForDate(
      previous,
      studentNumber,
      getTodayClassroomRoleDateKey(),
    ));
  };

  const updateClassroomRoleMissionResult = async (
    studentNumber: number,
    result: ClassroomRoleMissionResult,
  ) => {
    const dateKey = classroomRoleDay === 'previous'
      ? getPreviousClassroomRoleSchoolDateKey(getTodayClassroomRoleDateKey())
      : getTodayClassroomRoleDateKey();
    if (classroomRoleSavingRef.current || !isClassroomRoleSchoolDay(dateKey) || isReadOnlyDataMode) return;
    const currentSettings = normalizeClassroomRoleMissionSettings(classroomRoleMission, dateKey);
    if (!currentSettings.enabled) return;
    const previousResult = currentSettings.results[dateKey]?.[String(studentNumber)];
    const nextResult = previousResult === result ? undefined : result;
    const requestId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const createdAt = new Date().toISOString();
    classroomRoleSavingRef.current = true;
    setIsClassroomRoleSaving(true);
    setClassroomRoleError('');
    try {
      const fallback = buildSharedSettingsSnapshot();
      let savedValue: Record<string, unknown> = { ...fallback };
      if (!isSupabaseSettingsEnabled) {
        const snapshot = loadStoredStudentPetSnapshot();
        savedValue = applyClassroomRoleMissionResultInSettings({ ...fallback, ...snapshot }, {
          studentNumber, nextResult, dateKey, requestId, createdAt,
        });
        const stored = storeStudentPetSnapshot({
          ...snapshot,
          classroomRoleMission: normalizeClassroomRoleMissionSettings(savedValue.classroomRoleMission),
          currencyBalances: normalizeCurrencyBalances(savedValue.currencyBalances),
          currencyHistory: normalizeCurrencyHistory(savedValue.currencyHistory),
          studentEconomy: normalizeStudentEconomyStates(savedValue.studentEconomy),
          studentLife: normalizeCurrentStudentLifeState(savedValue.studentLife),
          auctionBids: normalizeAuctionBids(savedValue.auctionBids, AUCTION_ITEM_IDS),
          auctionBidHistory: normalizeAuctionBidHistory(savedValue.auctionBidHistory, AUCTION_ITEM_IDS),
        });
        if (!stored) {
          reportSaveFailure('settings', 'storage');
          throw new Error('LOCAL_SAVE_FAILED');
        }
      } else {
        const saved = await executeStorageCommand({ requestId, action: 'teacher.role.result', payload: {
          studentNumber, nextResult: nextResult ?? null, dateKey,
        } });
        if (saved.value) lastSharedSettingsUpdatedAtRef.current = saved.updatedAt;
        if (!saved.value) return;
        savedValue = saved.value;
      }
      commitCurrencyState(
        normalizeCurrencyBalances(savedValue.currencyBalances),
        normalizeCurrencyHistory(savedValue.currencyHistory),
      );
      setStudentLife(normalizeCurrentStudentLifeState(savedValue.studentLife));
      const savedEconomy = normalizeStudentEconomyStates(savedValue.studentEconomy)[String(studentNumber)];
      if (savedEconomy) setStudentEconomyStates((previous) => ({ ...previous, [String(studentNumber)]: savedEconomy }));
      if (savedValue.auctionBids !== undefined) setAuctionBids(normalizeAuctionBids(savedValue.auctionBids, AUCTION_ITEM_IDS));
      if (savedValue.auctionBidHistory !== undefined) setAuctionBidHistory(normalizeAuctionBidHistory(savedValue.auctionBidHistory, AUCTION_ITEM_IDS));
      setClassroomRoleMission(normalizeClassroomRoleMissionSettings(savedValue.classroomRoleMission));
    } catch {
      setClassroomRoleError('저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      isSharedSettingsSavePendingRef.current = false;
      classroomRoleSavingRef.current = false;
      setIsClassroomRoleSaving(false);
    }
  };

  const getAwardSteps = (item: AuctionItem) => {
    const currentBid = auctionBids[item.id] ?? { amount: 0, bidder: null };
    const recordedSteps = (auctionBidHistory[item.id] ?? []).filter((entry) => entry.amount > 0);
    if (recordedSteps.length > 0) return recordedSteps;
    if (!currentBid.bidder || currentBid.amount <= 0) return [];
    return [{
      itemId: item.id,
      bidder: currentBid.bidder,
      amount: currentBid.amount,
      createdAt: new Date().toISOString(),
    }];
  };

  const openAwardConfirm = (item: AuctionItem, trigger?: HTMLElement) => {
    const currentBid = auctionBids[item.id] ?? { amount: 0, bidder: null };
    if (auctionAwards[item.id] || !currentBid.bidder || currentBid.amount <= 0) return;
    awardReturnFocusRef.current = trigger
      ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setQueuedAwardItems([]);
    setPendingAwardItemId(item.id);
  };

  const startAwardPresentationForItem = (item: AuctionItem) => {
    const currentBid = auctionBids[item.id] ?? { amount: 0, bidder: null };
    if (auctionAwards[item.id] || !currentBid.bidder || currentBid.amount <= 0) return false;

    const steps = getAwardSteps(item);
    const award = {
      itemId: item.id,
      winner: currentBid.bidder,
      amount: currentBid.amount,
      awardedAt: new Date().toISOString(),
    };

    setPendingAwardItemId(null);
    setAwardPresentation({
      item,
      weekdayLabel: AUCTION_WEEKDAY_LABELS[item.dayIndex] ?? String(item.dayIndex + 1),
      steps,
      award,
      currentIndex: 0,
      isComplete: false,
      hasFinalized: false,
      hasRevealed: false,
    });
    return true;
  };

  const startAwardPresentation = () => {
    if (!pendingAwardItemId) return;
    const item = auctionItems.find((auctionItem) => auctionItem.id === pendingAwardItemId);
    if (!item) {
      setPendingAwardItemId(null);
      return;
    }

    if (!startAwardPresentationForItem(item)) {
      setPendingAwardItemId(null);
    }
  };

  const startAwardPresentationQueue = (items: AuctionItem[]) => {
    const eligibleItems = items.filter((item) => {
      const currentBid = auctionBids[item.id] ?? { amount: 0, bidder: null };
      return !auctionAwards[item.id] && currentBid.bidder !== null && currentBid.amount > 0;
    });
    const [firstItem, ...remainingItems] = eligibleItems;
    if (!firstItem) return;

    awardReturnFocusRef.current = announcementLaunchButtonRef.current;
    setPendingAwardItemId(null);
    setQueuedAwardItems(remainingItems);
    startAwardPresentationForItem(firstItem);
  };

  const confirmAuctionManagementAction = async () => {
    if (weeklyAuctionClosingRef.current) return;
    if (pendingAuctionAction === 'weeklyClose') {
      await completeWeeklyAuctionCycle();
    } else if (pendingAuctionAction === 'currency') {
      resetCurrencyBalances();
    }

    setPendingAuctionAction(null);
  };

  const markAuctionItemsEdited = () => {
    hasUnsavedAuctionItemsRef.current = true;
    auctionItemsEditVersionRef.current += 1;
    setAuctionItemsSaveStatus('pending');
  };

  const beginAuctionItemEdit = () => {
    isEditingAuctionItemRef.current = true;
  };

  const endAuctionItemEdit = () => {
    if (!isEditingAuctionItemRef.current) return;
    isEditingAuctionItemRef.current = false;
    setAuctionItemEditCommitVersion((previous) => previous + 1);
  };

  const updateAuctionItem = (itemId: string, patch: Pick<AuctionItem, 'name'>) => {
    markAuctionItemsEdited();
    setAuctionItems((previous) => previous.map((item) => (
      item.id === itemId
        ? {
            ...item,
            name: patch.name.slice(0, 24),
            isConfigured: true,
          }
        : item
    )));
  };

  const completeAwardPresentation = useCallback((presentationKey: string, finalIndex: number) => {
    setAwardPresentation((previous) => {
      if (!previous || previous.award.awardedAt !== presentationKey || previous.isComplete) return previous;
      return {
        ...previous,
        currentIndex: finalIndex,
        isComplete: true,
      };
    });
  }, []);

  const revealAwardPresentation = useCallback((presentationKey: string) => {
    setAwardPresentation(previous => previous?.award.awardedAt === presentationKey && previous.hasFinalized
      ? { ...previous, hasRevealed: true }
      : previous);
  }, []);

  useEffect(() => {
    if (!awardPresentation || awardPresentation.hasFinalized || awardPresentation.error) return;
    const awardPresentationKey = `${awardPresentation.award.itemId}:${awardPresentation.award.awardedAt}`;
    if (finalizedAwardPresentationKeysRef.current.has(awardPresentationKey)) return;
    finalizedAwardPresentationKeysRef.current.add(awardPresentationKey);
    const award = awardPresentation.award;
    const applyFinalizedState = (result: ReturnType<typeof finalizeAuctionAwardInSettings>) => {
      knownAuctionAwardKeysRef.current = getAuctionAwardKeys(result.awards);
      knownWeeklyMissionRewardIdsRef.current = getWeeklyMissionRewardIds(result.history);
      setAuctionAwards((previous) => ({ ...previous, ...result.awards }));
      commitCurrencyState(result.balances, result.history);
      setAwardPresentation((previous) => (
        previous?.award.awardedAt === award.awardedAt ? {
          ...previous, award: { ...(result.awards[award.itemId] ?? award), awardedAt: award.awardedAt }, hasFinalized: true,
        } : previous
      ));
    };
    const showFinalizationError = (error: unknown) => {
      finalizedAwardPresentationKeysRef.current.delete(awardPresentationKey);
      setQueuedAwardItems([]);
      setAwardPresentation(previous => previous?.award.awardedAt === award.awardedAt
        ? { ...previous, error: getAuctionAwardErrorMessage(error) }
        : previous);
    };

    if (!isSupabaseSettingsEnabled) {
      try {
        const snapshot = loadStoredStudentPetSnapshot();
        const latestBid = normalizeAuctionBids(snapshot.auctionBids, AUCTION_ITEM_IDS)[award.itemId];
        const result = finalizeAuctionAwardInSettings(snapshot, {
          ...award, winner: latestBid?.bidder ?? award.winner, amount: latestBid?.amount ?? award.amount,
        });
        if (!storeStudentPetSnapshot({
          ...snapshot,
          currencyBalances: result.balances,
          currencyHistory: result.history,
          auctionAwards: result.awards,
        })) throw new Error('AUCTION_AWARD_LOCAL_SAVE_FAILED');
        applyFinalizedState(result);
      } catch (error) {
        console.error('Failed to finalize auction award.', error);
        showFinalizationError(error);
      }
      return;
    }

    void executeStorageCommand({ requestId: `award-${awardPresentationKey}`, action: 'teacher.auction.finalize', payload: {
      itemId: award.itemId, useLatestBid: true,
    } })
      .then(({ updatedAt, value, result }) => {
        if (value) lastSharedSettingsUpdatedAtRef.current = updatedAt;
        if (!value) {
          const confirmedAward = readConfirmedAuctionAward(result);
          if (!confirmedAward || confirmedAward.itemId !== award.itemId) {
            throw new StorageCommandError('AUCTION_RESULT_UNAVAILABLE', 502);
          }
          setAuctionAwards(previous => ({ ...previous, [award.itemId]: confirmedAward }));
          setAwardPresentation(previous => previous?.award.awardedAt === award.awardedAt
            ? { ...previous, award: { ...confirmedAward, awardedAt: award.awardedAt }, hasFinalized: true }
            : previous);
          return;
        }
        if (!normalizeAuctionAwards(value.auctionAwards, AUCTION_ITEM_IDS)[award.itemId]) {
          throw new StorageCommandError('AUCTION_RESULT_UNAVAILABLE', 502);
        }
        applyFinalizedState({ value, awarded: true, balances: normalizeCurrencyBalances(value.currencyBalances),
          history: normalizeCurrencyHistory(value.currencyHistory), awards: normalizeAuctionAwards(value.auctionAwards, AUCTION_ITEM_IDS) });
      })
      .catch((error) => {
        console.error('Failed to finalize auction award in Supabase.', error);
        showFinalizationError(error);
      });
  }, [awardPresentation]);

  useEffect(() => {
    if (!awardPresentation?.hasRevealed || !awardPresentation.hasFinalized || queuedAwardItems.length === 0) {
      awardQueueAdvanceRef.current = null;
      return;
    }
    const key = awardPresentation.award.awardedAt;
    if (awardQueueAdvanceRef.current?.key !== key) {
      awardQueueAdvanceRef.current = { key, dueAt: Date.now() + AUCTION_AWARD_QUEUE_ADVANCE_DELAY_MS };
    }

    const timeoutId = window.setTimeout(() => {
      const nextIndex = queuedAwardItems.findIndex((item) => {
        const currentBid = auctionBids[item.id] ?? { amount: 0, bidder: null };
        return !auctionAwards[item.id] && currentBid.bidder !== null && currentBid.amount > 0;
      });

      if (nextIndex < 0) {
        setQueuedAwardItems([]);
        return;
      }

      const nextItem = queuedAwardItems[nextIndex];
      if (!nextItem) {
        setQueuedAwardItems([]);
        return;
      }

      setQueuedAwardItems(queuedAwardItems.slice(nextIndex + 1));
      startAwardPresentationForItem(nextItem);
    }, Math.max(0, awardQueueAdvanceRef.current.dueAt - Date.now()));

    return () => window.clearTimeout(timeoutId);
  }, [awardPresentation, queuedAwardItems, auctionBids, auctionAwards]);

  const applyNoticeDraft = (nextValue: string) => {
    setNoticeDraft(nextValue);
    const nextNotice = nextValue;
    setScheduleNotice(nextNotice);
    setScheduleNoticeHighlights((previous) => normalizeNoticeHighlightRanges(previous, nextNotice.trim()));
    setIsNoticeEnabled(nextNotice.trim().length > 0);
  };

  const closeNoticeEdit = () => {
    const nextNotice = noticeDraft.trim();
    setNoticeDraft(nextNotice);
    setScheduleNotice(nextNotice);
    setScheduleNoticeHighlights((previous) => normalizeNoticeHighlightRanges(previous, nextNotice));
    setIsNoticeEnabled(nextNotice.length > 0);
    skipNoticeAutoSaveRef.current = true;
    setIsEditingNotice(false);
  };

  const clearAndCloseNotice = () => {
    skipNoticeAutoSaveRef.current = isEditingNoticeRef.current;
    setScheduleNotice('');
    setScheduleNoticeHighlights([]);
    setNoticeDraft('');
    setIsNoticeEnabled(false);
    setIsEditingNotice(false);
  };

  const closeMemoNotebook = () => {
    setIsMemoOpen(false);
  };

  const toggleBackgroundMusic = async (event?: React.MouseEvent<HTMLButtonElement>) => {
    event?.stopPropagation();

    const audio = backgroundMusicRef.current ?? getSharedBackgroundMusicAudio();
    if (!audio) return;

    if (!audio.paused) {
      isMusicLoadingRef.current = false;
      setIsMusicLoading(false);
      audio.pause();
      return;
    }

    if (isMusicLoadingRef.current) return;

    try {
      isMusicLoadingRef.current = true;
      setIsMusicLoading(true);
      setIsMusicAvailable(true);
      audio.volume = BACKGROUND_MUSIC_VOLUME;
      audio.loop = true;
      if (!hasBackgroundMusicSource(audio) || audio.error) {
        attachBackgroundMusicSource(audio);
      }

      await audio.play();
    } catch (error) {
      console.error('Background music playback failed', error);
      setIsMusicAvailable(false);
    } finally {
      isMusicLoadingRef.current = false;
      setIsMusicLoading(false);
    }
  };

  // Visual calculations
  const displayTotalTime = scheduleTotalTime;
  const displayTimeLeft = scheduleTimeLeft;
  const displayIsRunning = scheduleIsRunning;
  const classPrepState = getClassPrepState({
    nowMs: scheduleFocusTick,
    clockOffsetSeconds: scheduleClockOffsetSeconds,
    weeklySchedule,
    weeklySubjects,
    release: classPrepRelease,
  });
  const isScheduleIdle = displayTotalTime === 0;
  const adjustedScheduleNow = getAdjustedScheduleDate(scheduleFocusTick, scheduleClockOffsetSeconds);
  const today = adjustedScheduleNow.getDay();
  const seasonalTheme = getTeacherSeasonalTheme(adjustedScheduleNow);
  const isHalloweenTheme = seasonalTheme === 'halloween';
  const isChristmas = seasonalTheme === 'christmas';
  const isWinterTheme = seasonalTheme === 'winter';
  const scheduleMonthDayLabel = adjustedScheduleNow.toLocaleDateString('ko-KR', {
    month: 'long',
    day: 'numeric',
  });
  const scheduleWeekdayLabel = adjustedScheduleNow.toLocaleDateString('ko-KR', {
    weekday: 'long',
  });
  const currentSubjectWeekKey = getWeekKeyForDate(adjustedScheduleNow);
  const currentDaySchedule = weeklySchedule[today] || [];
  const currentScheduleSecondsOfDay =
    adjustedScheduleNow.getHours() * 3600 +
    adjustedScheduleNow.getMinutes() * 60 +
    adjustedScheduleNow.getSeconds();
  const classEndImagePeriodIndexes = today === 3 ? [1, 3] : [0, 1];
  const activeClassEndImage = currentDaySchedule
    .filter((slot) => slot.type === 'class')
    .filter((_, index) => classEndImagePeriodIndexes.includes(index))
    .map((slot, index) => ({
      secondsSinceEnd: currentScheduleSecondsOfDay - slot.end * 60,
      message: CLASS_END_IMAGE_MESSAGES[index],
    }))
    .find(
      ({ secondsSinceEnd }) =>
        secondsSinceEnd >= 0 &&
        secondsSinceEnd < CLASS_END_IMAGE_DURATION_SECONDS,
    );
  const showClassEndImage = Boolean(activeClassEndImage);
  const activeScheduleSlot = currentDaySchedule.find(
    (slot) => currentScheduleSecondsOfDay >= slot.start * 60 && currentScheduleSecondsOfDay < slot.end * 60,
  );
  const studentCharacterShuffleScope = [
    adjustedScheduleNow.getFullYear(),
    adjustedScheduleNow.getMonth(),
    adjustedScheduleNow.getDate(),
    timerType,
    activeScheduleSlot?.id ?? 'none',
    activeScheduleSlot?.type ?? 'none',
    activeScheduleSlot?.start ?? 'none',
    activeScheduleSlot?.end ?? 'none',
  ].join(':');
  useEffect(() => {
    setStudentCharacterShuffleNonce(Math.random().toString(36).slice(2, 11));
  }, [studentCharacterShuffleScope]);

  const percentage = displayTotalTime > 0 ? displayTimeLeft / displayTotalTime : 0;
  const warningThreshold = 0.5;
  const urgentThreshold = 0.2;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = -(circumference - percentage * circumference);

  let colorClass = "teacher-tone-text-accent";
  let strokeColor = "var(--teacher-accent)";
  let ringTrackColor = "var(--teacher-border)";
  let pulseClass = "";
  let bgClass = "app-tone-calm";

  let characterMessage = "";
  let showCharacter = false;
  let characterMotionStyle: React.CSSProperties = {};
  let speechBubbleSizeClass = "px-7 py-4 md:px-10 md:py-6";
  let speechTextSizeClass = "text-2xl md:text-4xl";
  const isScheduleBreak = timerType === 'break';
  const isScheduleLunch = timerType === 'lunch';
  const shouldShowMorningReading = timerType === 'morning' && !isScheduleIdle;
  const shouldShowTimedMessage = isScheduleBreak;
  const scheduleTypeLabel =
    timerType === 'class'
      ? currentSlotName || "\uC218\uC5C5\uC2DC\uAC04"
      : timerType === 'break'
        ? "\uC26C\uB294\uC2DC\uAC04"
        : timerType === 'morning'
          ? MORNING_ACTIVITY_LABEL
        : timerType === 'lunch'
          ? "\uC810\uC2EC\uC2DC\uAC04"
          : "\uC77C\uC815 \uC5C6\uC74C";
  const scheduleTypeBadgeClass =
    timerType === 'class'
      ? 'timer-status-chip--class'
      : timerType === 'break'
        ? 'timer-status-chip--break'
        : timerType === 'morning'
          ? 'timer-status-chip--morning'
          : timerType === 'lunch'
            ? 'timer-status-chip--lunch'
            : 'timer-status-chip--idle';

  const getCharacterMessage = (stage: 'warning' | 'urgent' | 'end') => {
    if (isScheduleBreak) {
      if (stage === 'warning') return "\uD654\uC7A5\uC2E4\uC740 \uBBF8\uB9AC \uB2E4\uB140\uC624\uC138\uC694.";
      if (stage === 'urgent') return "\uAD50\uACFC\uC11C\uB97C \uCC45\uC0C1 \uC704\uC5D0 \uC62C\uB824 \uB450\uC138\uC694.";
      return "\uC26C\uB294 \uC2DC\uAC04\uC774 \uB05D\uB0AC\uC5B4\uC694!";
    }

    if (isScheduleLunch) {
      if (stage === 'warning') return "\uC810\uC2EC\uC2DC\uAC04\uC774 \uB05D\uB098\uAC00\uC694.\n\uD654\uC7A5\uC2E4\uC740 \uBBF8\uB9AC \uB2E4\uB140\uC624\uC138\uC694.";
      if (stage === 'urgent') return "\uC774\uC81C \uC815\uB9AC\uD560 \uC2DC\uAC04\uC774\uC5D0\uC694.\n\uAD50\uACFC\uC11C\uB97C \uCC45\uC0C1 \uC704\uC5D0 \uC62C\uB824 \uB450\uC138\uC694.";
      return "\uC810\uC2EC\uC2DC\uAC04\uC774 \uB05D\uB0AC\uC5B4\uC694!";
    }

    return "";
  };

  if (isScheduleIdle) {
    colorClass = "teacher-tone-text-secondary";
    strokeColor = "var(--teacher-border-strong)";
    ringTrackColor = "var(--teacher-surface-muted)";
    bgClass = "app-tone-idle";
  } else if (shouldShowTimedMessage && displayTimeLeft === 0) {
    colorClass = "teacher-tone-text-urgent";
    strokeColor = "var(--teacher-urgent)";
    showCharacter = true;
    bgClass = "app-tone-finished";
    characterMessage = getCharacterMessage('end');
  } else if (shouldShowTimedMessage && percentage <= urgentThreshold) {
    colorClass = "teacher-tone-text-urgent";
    strokeColor = "var(--teacher-urgent)";
    showCharacter = true;
    bgClass = "app-tone-urgent";
    characterMessage = getCharacterMessage('urgent');
    if (displayIsRunning) {
      pulseClass = "mascot-alert-pulse";
    }
  } else if (shouldShowTimedMessage && percentage <= warningThreshold) {
    colorClass = "teacher-tone-text-warning";
    strokeColor = "var(--teacher-warning)";
    showCharacter = true;
    bgClass = "app-tone-warning";
    characterMessage = getCharacterMessage('warning');
  }

  const showTimerNotification = !isScheduleLunch && (showCharacter || showClassEndImage);
  const timerNotificationMessage = activeClassEndImage?.message ?? characterMessage;
  const timerNotificationTextColorClass = showClassEndImage ? 'teacher-tone-text-accent' : colorClass;
  const defaultNotificationImage = showClassEndImage
    ? getDisplayImageSrc('/first-break-bear.png?v=20260527')
    : getDisplayImageSrc('/character.png?v=20260301');
  const christmasNotificationImage = showClassEndImage
    ? '/teacher-christmas/milk.webp'
    : '/teacher-christmas/announcement.webp';
  const timerNotificationImageSrc = isChristmas ? christmasNotificationImage : defaultNotificationImage;

  if (showTimerNotification && displayIsRunning) {
    const bobOffset = Math.sin((displayTimeLeft || 0) * 0.8) * 10;
    const tilt = Math.sin((displayTimeLeft || 0) * 1.3) * (percentage <= urgentThreshold ? 6 : 3);
    characterMotionStyle = {
      transform: `translateY(${bobOffset}px) rotate(${tilt}deg)`,
      transition: "transform 220ms ease-out",
    };
  }

  const formatTime = (seconds: number) => {
    const safeSeconds = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
    const m = Math.floor(safeSeconds / 60);
    const s = safeSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatMinutesToTime = (mins: number) => {
    const safeMins = Number.isFinite(mins) ? Math.max(0, Math.floor(mins)) : 0;
    const h = Math.floor(safeMins / 60).toString().padStart(2, '0');
    const m = (safeMins % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  const parseTimeToMinutes = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
    return h * 60 + m;
  };

  const manualProgress = manualTotalTime > 0 ? Math.max(0, Math.min(1, manualTimeLeft / manualTotalTime)) : 0;
  const manualClockClass = 'text-[var(--teacher-accent)]';
  const drawOverlayCaseId = isStudentDrawing
    ? resolvedActiveDrawCaseId
    : drawOverlay?.caseId ?? resolvedActiveDrawCaseId;
  const drawOverlayCase =
    drawCases.find((caseState) => caseState.id === drawOverlayCaseId) ?? activeDrawCase;
  const drawOverlayNumber = isStudentDrawing ? rollingDrawNumber : drawOverlay?.number ?? null;
  const drawOverlayText =
    isStudentDrawing && rollingDrawNumber !== null
      ? getStudentDisplayText(drawOverlayCase, rollingDrawNumber)
      : drawOverlay?.displayText ?? '';
  const isDrawOverlayVisible = isStudentDrawing || drawOverlay !== null;
  const isDrawOverlayEmpty = !isStudentDrawing && drawOverlay?.kind === 'empty';
  const isDrawOverlayReset = !isStudentDrawing && drawOverlay?.kind === 'reset';
  const isDrawOverlayStudentName =
    drawOverlayNumber !== null && getStudentName(drawOverlayCase, drawOverlayNumber).length > 0;
  const drawOverlayNameLength = isDrawOverlayStudentName ? Array.from(drawOverlayText.replace(/\s/gu, '')).length : 0;
  const drawOverlayNameSizeClass =
    !isDrawOverlayStudentName
      ? ''
      : drawOverlayNameLength <= 2
        ? ' random-board-display-name-short'
        : drawOverlayNameLength <= 3
          ? ' random-board-display-name-medium'
          : drawOverlayNameLength <= 4
            ? ' random-board-display-name-long'
            : ' random-board-display-name-compact';
  const drawOverlayBoardClass = `random-board ${
    isStudentDrawing ? 'random-board-drawing' : ''
  }${isDrawOverlayEmpty ? ' random-board-empty-state' : ''}${
    isDrawWinVisible ? ' random-board-win-impact' : ''
  }${isDrawRepeatVisible ? ' random-board-repeat-impact' : ''}${
    isDrawResetVisible ? ' random-board-reset-impact' : ''
  }${isDrawOverlayDismissing ? ' random-board-overlay-dismissing' : ''
  }`;
  const drawOverlayNumberClass = `random-board-number${
    isDrawOverlayVisible ? ' random-board-number-active' : ''
  }${isDrawOverlayStudentName || isDrawOverlayReset ? ' random-board-display-name' : ''}${
    drawOverlayNameSizeClass
  }${
    isDrawOverlayReset ? ' random-board-reset-label' : ''
  }${
    isDrawOverlayEmpty ? ' random-board-empty-text' : ''
  }${isDrawRepeatVisible ? ' random-board-number-repeat-accent' : ''}${
    isDrawWinVisible ? ' random-board-number-win-punch' : ''
  }${isDrawResetVisible ? ' random-board-number-reset-accent' : ''
  }`;
  const visibleStudentCharacters = STUDENT_CHARACTERS.filter(
    (character) => !failedStudentCharacterIds.has(character.id),
  );
  const emotionTodayKey = getKoreanLocalDateKey();
  const selectedStudentEmotionEntries = getStudentEmotionEntries(
    studentEmotionHistory,
    selectedEmotionStudentNumber,
  );
  const selectedStudentEmotionByDate = new Map<string, StudentEmotionEntry>(
    selectedStudentEmotionEntries.map((entry) => [entry.dateKey, entry]),
  );
  const emotionCalendarDays = getEmotionCalendarDays(emotionCalendarMonth);
  const selectedEmotionHistoryEntry = selectedEmotionHistoryDateKey
    ? selectedStudentEmotionByDate.get(selectedEmotionHistoryDateKey) ?? null
    : null;
  const selectedEmotionHistory = getStudentEmotion(selectedEmotionHistoryEntry?.emotionId);
  const selectedEmotionMonthlyZoneCounts = STUDENT_EMOTION_ZONES.reduce<Record<StudentEmotionZoneId, number>>(
    (counts, zone) => ({ ...counts, [zone.id]: 0 }),
    {} as Record<StudentEmotionZoneId, number>,
  );
  selectedStudentEmotionEntries.forEach((entry) => {
    const entryDate = getEmotionCalendarDate(entry.dateKey);
    if (
      entryDate.getFullYear() !== emotionCalendarMonth.getFullYear()
      || entryDate.getMonth() !== emotionCalendarMonth.getMonth()
    ) return;
    const emotion = getStudentEmotion(entry.emotionId);
    if (emotion) selectedEmotionMonthlyZoneCounts[emotion.zone] += 1;
  });
  const selectedEmotionMonthlyTotal = STUDENT_EMOTION_ZONES.reduce(
    (total, zone) => total + selectedEmotionMonthlyZoneCounts[zone.id],
    0,
  );
  const studentCharacterOrderSeed = [
    studentCharacterShuffleScope,
    studentCharacterShuffleNonce,
    visibleStudentCharacters.map((character) => character.id).join(','),
  ].join(':');
  const shouldShowStudentCharacterBySchedule =
    timerType === 'none' ||
    ((timerType === 'break' || timerType === 'lunch') && activeScheduleSlot?.type === timerType);
  const canShowStudentCharacter =
    shouldShowStudentCharacterBySchedule &&
    visibleStudentCharacters.length > 0 &&
    !isAnnouncementOpen &&
    !isCurrencyPanelOpen &&
    !showTimerNotification;
  const [studentCharacterWalkCycles, setStudentCharacterWalkCycles] = useState([0, 0, 0]);
  // 모서리 빼꼼이 나와 있는 동안에는 새 걷는 캐릭터를 들여보내지 않는다(한 화면 최대 3마리).
  const isStudentCharacterPeekActiveRef = useRef(false);
  const pendingStudentCharacterWalkStreamsRef = useRef(new Set<number>());
  const advanceStudentCharacterWalkStream = (streamIndex: number) => {
    if (isStudentCharacterPeekActiveRef.current) {
      pendingStudentCharacterWalkStreamsRef.current.add(streamIndex);
      return;
    }
    setStudentCharacterWalkCycles((cycles) => cycles.map((cycle, index) => index === streamIndex ? cycle + 1 : cycle));
  };
  const handleStudentCharacterPeekActiveChange = (active: boolean) => {
    isStudentCharacterPeekActiveRef.current = active;
    if (active || pendingStudentCharacterWalkStreamsRef.current.size === 0) return;
    const pending = new Set(pendingStudentCharacterWalkStreamsRef.current);
    pendingStudentCharacterWalkStreamsRef.current.clear();
    setStudentCharacterWalkCycles((cycles) => cycles.map((cycle, index) => pending.has(index) ? cycle + 1 : cycle));
  };
  const studentCharacterWalkLocksRef = useRef(new Map<number, StudentCharacterWalkLock<StudentCharacterWalker>>());
  const specialMotionScheduleRef = useRef<SpecialMotionSchedule | null>(null);
  if (!specialMotionScheduleRef.current) specialMotionScheduleRef.current = new SpecialMotionSchedule();
  const visibleStudentCharacterIds = new Set(visibleStudentCharacters.map((character) => character.id));
  const getStudentCharacterWalker = (
    streamIndex: number,
  ): StudentCharacterWalker | null => {
    if (!canShowStudentCharacter) return null;
    if (streamIndex >= visibleStudentCharacters.length) return null;
    const walker = resolveLockedStudentCharacterWalker(
      studentCharacterWalkLocksRef.current,
      streamIndex,
      studentCharacterWalkCycles[streamIndex],
      visibleStudentCharacterIds,
      () => pickStudentCharacterWalker(streamIndex),
    );
    return walker ? { ...walker } : null;
  };
  const pickStudentCharacterWalker = (
    streamIndex: number,
  ): StudentCharacterWalker | null => {
    const walkCycle = studentCharacterWalkCycles[streamIndex];
    const spawnOrder = walkCycle * 3 + streamIndex;
    const characterRoundIndex = Math.floor(spawnOrder / visibleStudentCharacters.length);
    const characterIndex = spawnOrder % visibleStudentCharacters.length;
    const roundCharacters = getShuffledStudentCharacters(
      visibleStudentCharacters,
      `${studentCharacterOrderSeed}:round-${characterRoundIndex}`,
    );
    const character = roundCharacters[characterIndex];
    if (!character) return null;
    const lane = streamIndex === 1 ? (walkCycle % 3) - 1 : streamIndex - 1;
    const pathIndex = lane + 1;
    const shouldSpeak =
      Boolean(character.speech || character.speechImageSrc) &&
      shouldStudentCharacterSpeak(spawnOrder, characterIndex, streamIndex);

    const renderKey = `${streamIndex}-${walkCycle}-${characterIndex}-${character.id}`;
    return {
      renderKey,
      lane,
      streamIndex,
      character,
      direction: streamIndex === 1 ? 'left' : 'right',
      path: STUDENT_CHARACTER_WALK_PATHS[pathIndex],
      animationDelaySeconds: walkCycle === 0 ? streamIndex * STUDENT_CHARACTER_WALK_SECONDS / 3 : 0,
      spawnScale: getStudentCharacterSpawnScale(renderKey),
      shouldSpeak,
    };
  };
  const activeStudentCharacterWalkers = [0, 1, 2]
    .map(getStudentCharacterWalker)
    .filter((walker): walker is StudentCharacterWalker => walker !== null);
  const speakingWalkerIndex = activeStudentCharacterWalkers.findIndex((walker) => walker.shouldSpeak);
  activeStudentCharacterWalkers.forEach((walker, index) => {
    if (index !== speakingWalkerIndex) walker.shouldSpeak = false;
  });
  const markStudentCharacterFailed = (characterId: string) => {
    setFailedStudentCharacterIds((previous) => {
      if (previous.has(characterId)) return previous;
      const next = new Set(previous);
      next.add(characterId);
      return next;
    });
  };

  const currentMinsForScheduleView = adjustedScheduleNow.getHours() * 60 + adjustedScheduleNow.getMinutes();
  const activeSlotIndex = currentDaySchedule.findIndex(
    (slot) => currentMinsForScheduleView >= slot.start && currentMinsForScheduleView < slot.end
  );
  const nextSlotIndex = currentDaySchedule.findIndex((slot) => currentMinsForScheduleView < slot.start);
  const activeStatusSlot = activeSlotIndex !== -1 ? currentDaySchedule[activeSlotIndex] : null;
  const nextStatusSlot = activeSlotIndex === -1 && nextSlotIndex !== -1 ? currentDaySchedule[nextSlotIndex] : null;
  const scheduleStatusDetail = activeStatusSlot
    ? `${formatMinutesToTime(activeStatusSlot.start)} - ${formatMinutesToTime(activeStatusSlot.end)}`
    : nextStatusSlot
      ? `다음 ${getScheduleSlotDisplayTitle(
        nextStatusSlot,
        getWeeklySubject(weeklySubjects, currentSubjectWeekKey, today, nextStatusSlot),
      )} ${formatMinutesToTime(nextStatusSlot.start)}`
      : currentDaySchedule.length > 0
        ? '오늘 일정 종료'
        : '오늘 일정 없음';
  const focusSlotIndex =
    activeSlotIndex !== -1
      ? activeSlotIndex
      : nextSlotIndex !== -1
        ? nextSlotIndex
        : currentDaySchedule.length > 0 ? 0 : -1;

  useEffect(() => {
    const previousRunning = previousWatchFaceRunningRef.current;
    const isFinished = displayTotalTime > 0 && displayTimeLeft === 0;
    const didRunningChange = previousRunning !== null && previousRunning !== displayIsRunning;
    const didFinish = !previousWatchFaceFinishedRef.current && isFinished;

    previousWatchFaceRunningRef.current = displayIsRunning;
    previousWatchFaceFinishedRef.current = isFinished;

    if (!didRunningChange && !didFinish) return;

    setIsWatchFaceReacting(true);
    const timeoutId = window.setTimeout(() => {
      setIsWatchFaceReacting(false);
    }, 720);

    return () => window.clearTimeout(timeoutId);
  }, [displayIsRunning, displayTimeLeft, displayTotalTime]);

  useLayoutEffect(() => {
    if (focusSlotIndex < 0) return;
    const focusSlot = currentDaySchedule[focusSlotIndex];
    if (!focusSlot) return;
    const node = scheduleSlotRefs.current[focusSlot.id];
    const list = scheduleListRef.current;
    if (!node || !list) return;

    const nodeTop = node.offsetTop;
    const targetTop = nodeTop - (list.clientHeight - node.offsetHeight) / 2;
    const maxTop = Math.max(0, list.scrollHeight - list.clientHeight);
    const boundedTop = Math.min(Math.max(0, targetTop), maxTop);
    const paddingTop = Number.parseFloat(getComputedStyle(list).paddingTop) || 0;
    const alignedTop = Array.from(list.children).reduce((top, row) => {
      if (!(row instanceof HTMLElement)) return top;
      const rowTop = Math.max(0, row.offsetTop - paddingTop);
      return rowTop <= boundedTop ? Math.max(top, rowTop) : top;
    }, 0);
    const nextScrollTop = nodeTop + node.offsetHeight <= alignedTop + list.clientHeight ? alignedTop : boundedTop;
    if (Math.abs(list.scrollTop - nextScrollTop) < 4) return;

    list.scrollTo({
      top: nextScrollTop,
      behavior: 'smooth',
    });
  }, [today, currentSlotName, weeklySchedule, focusSlotIndex, currentDaySchedule, scheduleFocusTick]);

  const trimmedNotice = scheduleNotice.trim();
  const hasScheduleNotice = trimmedNotice.length > 0;
  const getNoticeTextClass = (text: string) => {
    const length = text.replace(/\s+/g, '').length;
    if (length <= 10) return 'text-[clamp(3rem,6.8vw,3.75rem)] leading-[1.06] tracking-[-0.024em]';
    if (length <= 18) return 'text-[clamp(2.72rem,6.05vw,3.24rem)] leading-[1.12] tracking-[-0.02em]';
    if (length <= 30) return 'text-[clamp(2.36rem,5.1vw,2.78rem)] leading-[1.18] tracking-[-0.014em]';
    if (length <= 44) return 'text-[clamp(2.04rem,4.3vw,2.38rem)] leading-[1.24] tracking-[-0.008em]';
    return 'text-[clamp(1.84rem,3.75vw,2.14rem)] leading-[1.3] tracking-[-0.004em]';
  };
  const studentNoticeTextClass = getNoticeTextClass(trimmedNotice);
  const draftNoticeTextClass = getNoticeTextClass(noticeDraft);
  const shouldShowNoticeCard = isEditingNotice || (isNoticeEnabled && hasScheduleNotice);
  const hasCurrencyStudentNumberInput = currencyStudentNumberInput.length > 0;
  const parsedCurrencyStudentNumber = Number(currencyStudentNumberInput);
  const isCurrencyStudentNumberInvalid =
    hasCurrencyStudentNumberInput && !CURRENCY_STUDENT_NUMBERS.includes(parsedCurrencyStudentNumber);
  const selectedCurrencyBalance =
    editingCurrencyNumber === null
      ? null
      : (currencyBalances[String(editingCurrencyNumber)] ?? DEFAULT_CURRENCY_BALANCE);
  const selectedCurrencyDeposit = editingCurrencyNumber === null
    ? 0
    : (studentEconomyStates[String(editingCurrencyNumber)]?.deposit ?? 0);
  const selectedCurrencyInvestment = editingCurrencyNumber === null
    ? 0
    : getStudentInvestmentBalance(studentEconomyStates[String(editingCurrencyNumber)]);
  const currencyTodayKey = getCurrencyHistoryDateKey(new Date());
  const currencyTodayStart = new Date(`${currencyTodayKey}T00:00:00+09:00`).getTime();
  const deductionStudents = currencyAdjustmentTarget === 'group'
    ? CURRENCY_STUDENT_NUMBERS.filter(number => currencyGroupStudentNumbers.includes(number))
    : editingCurrencyNumber === null ? [] : [editingCurrencyNumber];
  const currencyPenaltyPreviews = deductionStudents.map(number => {
    const economy = studentEconomyStates[String(number)];
    const totalAssets = getStudentTotalAssets(
      currencyBalances[String(number)] ?? DEFAULT_CURRENCY_BALANCE,
      { deposit: economy?.deposit ?? 0, investments: economy?.investments ?? {} },
    );
    const amount = calculatePenaltyAmount(totalAssets, currencyDeductionTier);
    return { number, amount, deferred: Math.max(0, amount - totalAssets) };
  });
  const currencyDeductionDeferredCount = currencyPenaltyPreviews.filter(preview => preview.deferred > 0).length;
  const isCurrencyDeductionInvalid = deductionStudents.length === 0 || currencyDeductionReason.trim().length === 0;
  const parsedCurrencyBalanceInput = Number(currencyBalanceInput);
  const isCurrencyBalanceInputInvalid = currencyBalanceInput.trim().length === 0
    || !Number.isInteger(parsedCurrencyBalanceInput)
    || parsedCurrencyBalanceInput < 0
    || parsedCurrencyBalanceInput > CURRENCY_BALANCE_MAX;
  const selectedCurrencyGroupCount = CURRENCY_STUDENT_NUMBERS.filter((studentNumber) =>
    currencyGroupStudentNumbers.includes(studentNumber),
  ).length;
  const cancellableCurrencyPenalties = currencyAdjustmentTarget === 'student' && editingCurrencyNumber !== null
    ? getCancellableTeacherPenalties({ currencyHistory, studentEconomy: studentEconomyStates }, editingCurrencyNumber).slice(0, 3)
    : [];
  const formatPenaltyDate = (createdAt: string) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(createdAt)).map(part => [part.type, part.value]));
    return `${parts.month}/${parts.day} ${parts.hour}:${parts.minute}`;
  };
  const currencyDeductionForm = isCurrencyDeductionVisible ? (
    <fieldset disabled={isCurrencyDeductionSaving} id="currency-deduction-setting" className="mt-1.5 rounded-[0.9rem] border border-[#E4C99F] bg-[#FFF9EE] p-2">
      {currencyAdjustmentTarget === 'group' && <p className="mb-2 text-sm font-bold">선택한 학생 {selectedCurrencyGroupCount}명에게 각각 차감</p>}
      <div className="flex items-center gap-1.5" role="radiogroup" aria-label="벌금 단계">
        {([[1, '1단계 · 1/4'], [2, '2단계 · 1/2'], [3, '3단계 · 전재산']] as const).map(([tier, label]) => (
          <button
            key={tier}
            type="button"
            role="radio"
            aria-checked={currencyDeductionTier === tier}
            onClick={() => { setCurrencyDeductionTier(tier); setCurrencyDeductionError(''); }}
            className={`min-h-11 flex-1 rounded-[0.7rem] border px-2 text-[0.8rem] font-black transition-[background-color,border-color,color] ${currencyDeductionTier === tier ? 'border-[#8B4D2D] bg-[#8B4D2D] text-white' : 'border-[var(--teacher-border)] bg-white text-[#765538] hover:bg-[#FFF3DE]'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {currencyAdjustmentTarget === 'student' && currencyPenaltyPreviews.length === 1 ? (
        <p className="mt-1.5 text-right font-mono text-[0.8rem] font-black text-[#765538]" aria-live="polite">−{formatCurrencyAmount(currencyPenaltyPreviews[0].amount)}</p>
      ) : null}
      <div className="mt-1.5 flex items-center gap-1.5">
        <input
          type="text"
          maxLength={60}
          value={currencyDeductionReason}
          onChange={(event) => {
            setCurrencyDeductionReason(event.target.value);
            setCurrencyDeductionError('');
          }}
          className="h-9 min-w-0 flex-1 rounded-[0.7rem] border border-[var(--teacher-border)] bg-white px-2.5 text-[0.8rem] font-bold text-[#4D3827] outline-none transition-colors placeholder:text-[#B6A38D] focus:border-[#9A6B35]"
          placeholder="차감 사유"
          aria-label="차감 사유"
        />
        <button
          type="button"
          disabled={isCurrencyDeductionInvalid || isCurrencyDeductionSaving}
          aria-busy={isCurrencyDeductionSaving}
          onClick={() => void submitCurrencyDeduction()}
          className="relative h-9 w-[5.6rem] shrink-0 overflow-hidden rounded-[0.7rem] bg-[#8B4D2D] px-2 font-mono text-[0.76rem] font-black text-white transition-[background-color,transform] hover:bg-[#713C22] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#C8B7AA]"
        >
          벌금 부과
          {isCurrencyDeductionSaving ? (
            <span className="currency-deduction-progress" aria-hidden="true"><span /></span>
          ) : null}
        </button>
      </div>
      {!isCurrencyDeductionInvalid && currencyDeductionDeferredCount > 0 ? <p className="mt-2 text-sm text-[var(--teacher-warning)]" role="status">
        {currencyDeductionDeferredCount}명은 고마가 모자라 다음 주급에서 차감돼요.
      </p> : null}
      {cancellableCurrencyPenalties.length > 0 && editingCurrencyNumber !== null ? (
        <ul className="mt-2 space-y-1 border-t border-[#E4C99F] pt-2" aria-label={`${editingCurrencyNumber}번 최근 벌금`}>
          {cancellableCurrencyPenalties.map(penalty => (
            <li key={penalty.penaltyRequestId} className="flex items-center gap-2 text-[0.8rem] font-bold text-[#765538]">
              <span className="min-w-0 flex-1 font-mono">
                {formatPenaltyDate(penalty.createdAt)} 벌금 −{formatCurrencyAmount(penalty.amount)}
              </span>
              <button
                type="button"
                onClick={() => void cancelTeacherPenalty(editingCurrencyNumber, penalty.penaltyRequestId)}
                className="min-h-11 shrink-0 rounded-[0.7rem] border border-[#8B4D2D] bg-white px-3 text-[0.78rem] font-black text-[#8B4D2D] transition-colors hover:bg-[#FFF3DE] disabled:cursor-not-allowed disabled:text-[#C8B7AA]"
              >
                벌금 취소
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {currencyDeductionError ? (
        <p className="mt-2 text-center text-[0.76rem] font-bold text-[#A34F45]" role="alert">{currencyDeductionError}</p>
      ) : null}
    </fieldset>
  ) : null;
  const renderNoticeTextWithHighlights = (text: string) => {
    const ranges = normalizeNoticeHighlightRanges(scheduleNoticeHighlights, text);
    if (ranges.length === 0) return text;

    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    ranges.forEach((range, index) => {
      if (range.start > cursor) {
        nodes.push(text.slice(cursor, range.start));
      }
      nodes.push(
        <span
          key={`notice-highlight-${index}`}
          className={`notice-highlight-text notice-highlight-text-${range.color || NOTICE_HIGHLIGHT_COLORS[0].id}`}
        >
          {text.slice(range.start, range.end)}
        </span>,
      );
      cursor = range.end;
    });
    if (cursor < text.length) {
      nodes.push(text.slice(cursor));
    }
    return nodes;
  };
  const applyNoticeSelectionHighlight = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    const container = document.querySelector('[data-notice-text-content="true"]');
    if (!container || !container.contains(range.commonAncestorContainer)) return;

    const beforeRange = document.createRange();
    beforeRange.selectNodeContents(container);
    beforeRange.setEnd(range.startContainer, range.startOffset);
    const start = beforeRange.toString().length;
    const selectedLength = range.toString().length;
    const end = start + selectedLength;

    if (selectedLength <= 0) return;

    skipNextNoticeTextClickRef.current = true;
    setPendingNoticeHighlightRange({ start, end, color: NOTICE_HIGHLIGHT_COLORS[0].id });
  };
  const applyNoticeDraftSelectionHighlight = () => {
    const textarea = noticeInputRef.current;
    if (!textarea) return;

    const selectionStart = Math.min(textarea.selectionStart, textarea.selectionEnd);
    const selectionEnd = Math.max(textarea.selectionStart, textarea.selectionEnd);
    if (selectionEnd <= selectionStart) {
      setPendingNoticeHighlightRange(null);
      return;
    }

    const leadingTrimLength = noticeDraft.length - noticeDraft.trimStart().length;
    const trimmedText = noticeDraft.trim();
    const start = Math.max(0, Math.min(trimmedText.length, selectionStart - leadingTrimLength));
    const end = Math.max(0, Math.min(trimmedText.length, selectionEnd - leadingTrimLength));
    if (end <= start) {
      setPendingNoticeHighlightRange(null);
      return;
    }

    setPendingNoticeHighlightRange({ start, end, color: NOTICE_HIGHLIGHT_COLORS[0].id });
  };
  const applyPendingNoticeHighlight = (color: NoticeHighlightColorId) => {
    if (!pendingNoticeHighlightRange) return;
    const nextCursorPosition =
      noticeDraft.length - noticeDraft.trimStart().length + pendingNoticeHighlightRange.end;
    setScheduleNoticeHighlights((previous) =>
      normalizeNoticeHighlightRanges(
        [...previous, { ...pendingNoticeHighlightRange, color }],
        trimmedNotice,
      ),
    );
    skipNextNoticeTextClickRef.current = false;
    setPendingNoticeHighlightRange(null);
    window.getSelection()?.removeAllRanges();
    if (isEditingNoticeRef.current) {
      noticeInputRef.current?.focus();
      noticeInputRef.current?.setSelectionRange(nextCursorPosition, nextCursorPosition);
    }
  };
  const cancelPendingNoticeHighlight = () => {
    const nextCursorPosition = pendingNoticeHighlightRange
      ? noticeDraft.length - noticeDraft.trimStart().length + pendingNoticeHighlightRange.end
      : null;
    if (pendingNoticeHighlightRange) {
      setScheduleNoticeHighlights((previous) =>
        removeNoticeHighlightRange(previous, pendingNoticeHighlightRange, trimmedNotice),
      );
    }
    skipNextNoticeTextClickRef.current = false;
    setPendingNoticeHighlightRange(null);
    window.getSelection()?.removeAllRanges();
    if (isEditingNoticeRef.current && nextCursorPosition !== null) {
      noticeInputRef.current?.focus();
      noticeInputRef.current?.setSelectionRange(nextCursorPosition, nextCursorPosition);
    }
  };
  const musicButtonLabel = isMusicPlaying ? '배경 음악 끄기' : '배경 음악 켜기';
  const noticeMemoButton = (
    <button
      type="button"
      onClick={() => {
        void playAnnouncementSound('pop');
        setIsYoutubePanelOpen(false);
        setIsClasswordPanelOpen(false);
        setIsCurrencyPanelOpen(false);
        setIsMemoOpen(true);
      }}
      className="notice-icon-button inline-flex h-11 w-11 items-center justify-center rounded-full border-0 bg-transparent p-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
      aria-label="메모장"
      title="메모장"
      data-notice-memo-button="true"
    >
      <StickyNote size={19} strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
  const dismissNotice = () => {
    if (isEditingNotice) closeNoticeEdit();
    setIsNoticeEnabled(false);
    setPendingNoticeHighlightRange(null);
  };
  const noticeActions = (
    <div className="absolute right-1 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center">
      {noticeMemoButton}
      <button
        type="button"
        onClick={dismissNotice}
        className="notice-icon-button inline-flex h-11 w-11 items-center justify-center rounded-full border-0 bg-transparent p-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        aria-label="공지 닫기"
        title="공지 닫기"
      >
        <X size={19} strokeWidth={2.2} aria-hidden="true" />
      </button>
    </div>
  );
  const noticeBanner = (
    <AnimatePresence initial={false}>
      {shouldShowNoticeCard ? (
        <motion.div
          key="schedule-notice"
          className="relative z-30 shrink-0 overflow-hidden px-4 pb-1 pt-3 sm:px-5 sm:pt-4 md:px-6 md:pt-[1.15rem] lg:px-7 xl:px-8"
          initial={{ height: 0, opacity: 0, y: -8, scale: 0.996 }}
          animate={{ height: 'auto', opacity: 1, y: 0, scale: 1 }}
          exit={{ height: 0, opacity: 0, y: -8, scale: 0.996 }}
          transition={{
            height: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
            y: { type: 'spring', stiffness: 420, damping: 40, mass: 0.78 },
            scale: { type: 'spring', stiffness: 420, damping: 40, mass: 0.78 },
            opacity: { duration: 0.16, ease: 'easeOut' },
          }}
          style={{ transformOrigin: '50% 0%', willChange: 'transform, opacity' }}
          data-notice-motion="true"
        >
      <div
        className={`notice-card relative mx-auto w-full overflow-visible rounded-[2.2rem] border-2 border-[#4F6B47] bg-[#FFFBF6] px-1 pb-1 pt-1 text-left shadow-[0_16px_30px_rgba(82,107,73,0.16)] md:px-1.5 md:pb-1.5 ${isEditingNotice ? 'notice-card-editing' : 'notice-card-reading'}`}
      >
        {isEditingNotice ? (
          <div className="notice-editor relative flex min-h-24 flex-col items-center justify-center rounded-[1.8rem] border border-[#8FA384] bg-[var(--teacher-surface)] px-12 py-1 transition-colors focus-within:border-[#5D7654] focus-within:ring-2 focus-within:ring-[#5D7654]/20 sm:px-14">
            <div className="flex w-full min-w-0 items-center">
              <textarea
                ref={noticeInputRef}
                value={noticeDraft}
                onChange={(e) => applyNoticeDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || isComposingKeyboardEvent(e) || e.nativeEvent.keyCode === 229) return;
                  e.preventDefault();
                  e.stopPropagation();
                  setPendingNoticeHighlightRange(null);
                  closeNoticeEdit();
                }}
                onKeyUp={(e) => {
                  if (!e.nativeEvent.isComposing) {
                    applyNoticeDraftSelectionHighlight();
                  }
                }}
                onMouseUp={applyNoticeDraftSelectionHighlight}
                onTouchEnd={applyNoticeDraftSelectionHighlight}
                rows={1}
                maxLength={160}
                placeholder="공지 입력"
                className={`notice-draft-body block w-full resize-none overflow-hidden bg-transparent p-0 break-keep text-center font-bold text-[#3E2D20] outline-none placeholder:text-[#6E8265]/72 ${draftNoticeTextClass}`}
              />
            </div>
            {pendingNoticeHighlightRange ? (
              <div
                className="notice-highlight-popover relative z-30 mb-1 mt-2 flex shrink-0 items-center gap-1.5 rounded-full border bg-white/95 px-2 py-1.5 shadow-[0_12px_24px_rgba(151,80,59,0.16)] backdrop-blur-sm"
                data-notice-highlight-popover="true"
              >
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyPendingNoticeHighlight('coral')}
                  className="notice-highlight-apply-button inline-flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-[0.72rem] font-extrabold text-white transition-colors"
                  title="코랄색으로 강조"
                  aria-label="코랄색으로 강조"
                >
                  강조
                </button>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={cancelPendingNoticeHighlight}
                  className="inline-flex h-11 min-w-11 items-center justify-center rounded-full px-2.5 text-[0.7rem] font-extrabold text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)]"
                >
                  취소
                </button>
              </div>
            ) : null}
            {noticeActions}
          </div>
        ) : (
          <>
            <div className="notice-content relative flex min-h-24 w-full flex-col items-center justify-center rounded-[1.8rem] border border-[#8FA384] bg-[var(--teacher-surface)] px-12 py-1 transition-colors hover:bg-white sm:px-14">
              <div
                className="flex w-full min-w-0 items-center justify-center bg-transparent text-left"
                title="드래그한 뒤 강조를 누르면 코랄색으로 표시됩니다."
                onClick={() => {
                  if (skipNextNoticeTextClickRef.current) {
                    skipNextNoticeTextClickRef.current = false;
                    return;
                  }
                  setPendingNoticeHighlightRange(null);
                  startNoticeEdit();
                }}
                onMouseUp={applyNoticeSelectionHighlight}
                onTouchEnd={applyNoticeSelectionHighlight}
              >
                <p
                  data-notice-text-content="true"
                  className={`notice-text-body notice-text-selectable w-full break-keep whitespace-pre-line text-center font-bold text-[#3E2D20] ${studentNoticeTextClass}`}
                >
                  {renderNoticeTextWithHighlights(trimmedNotice)}
                </p>
              </div>
              {noticeActions}
              {pendingNoticeHighlightRange ? (
                <div
                  className="notice-highlight-popover relative z-30 mb-1 mt-2 flex shrink-0 items-center gap-1.5 rounded-full border bg-white/95 px-2 py-1.5 shadow-[0_12px_24px_rgba(151,80,59,0.16)] backdrop-blur-sm"
                  data-notice-highlight-popover="true"
                >
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => applyPendingNoticeHighlight('coral')}
                    className="notice-highlight-apply-button inline-flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-[0.72rem] font-extrabold text-white transition-colors"
                    title="코랄색으로 강조"
                    aria-label="코랄색으로 강조"
                  >
                    강조
                  </button>
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={cancelPendingNoticeHighlight}
                    className="inline-flex h-11 min-w-11 items-center justify-center rounded-full px-2.5 text-[0.7rem] font-extrabold text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)]"
                  >
                    취소
                  </button>
                </div>
              ) : null}
            </div>
          </>
        )}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
  const scheduleSettingsDetails = (
    <>
            <div className="settings-schedule-transfer grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={exportSchedule}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[0.9rem] border border-[var(--teacher-border)] bg-white px-3 text-[length:var(--type-label)] font-extrabold text-[var(--teacher-text)] transition-colors hover:bg-[var(--teacher-surface)]"
              >
                <Download size={17} aria-hidden="true" />
                시간표 백업
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[0.9rem] border border-[var(--teacher-border)] bg-white px-3 text-[length:var(--type-label)] font-extrabold text-[var(--teacher-text)] transition-colors hover:bg-[var(--teacher-surface)]"
              >
                <Upload size={17} aria-hidden="true" />
                시간표 복구
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={importSchedule}
              />
            </div>
          <section className="settings-frame-detail-group">
            <h3 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">학교 시계 보정</h3>
            <p className="mt-1.5 text-[length:var(--type-label)] font-semibold leading-relaxed text-[var(--teacher-text-secondary)]/75">
              학교 종이보다 빠르면 +, 늦으면 −초
            </p>
            <label className="mt-3 flex items-center gap-2">
              <input
                type="number"
                min={-SCHEDULE_CLOCK_OFFSET_LIMIT_SECONDS}
                max={SCHEDULE_CLOCK_OFFSET_LIMIT_SECONDS}
                step={1}
                value={scheduleClockOffsetSeconds}
                onChange={(e) => setScheduleClockOffsetSeconds(clampScheduleClockOffsetSeconds(e.target.value))}
                className="slot-time-input w-24 rounded-xl border border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-3 py-2 text-right font-mono text-[length:var(--type-body)] font-bold text-[var(--teacher-text-secondary)] outline-none transition-colors hover:border-[var(--teacher-border-strong)]"
              />
              <span className="text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">초</span>
            </label>
          </section>
    </>
  );
  const addScheduleSlotAtEnd = () => {
    addSlot(editingDay);
    requestAnimationFrame(() => {
      document.querySelector('.settings-dialog .slot-editor-entry:last-child')?.scrollIntoView({ block: 'nearest' });
    });
  };
  const scheduleSettingsPanel = (
    <SettingsPanelFrame
      label="시간표"
      status={(
        <>
          <h3 className="section-title">{DAYS[editingDay]}요일 일정</h3>
          <SettingsStatusChip>{editingDaySchedule.length}개</SettingsStatusChip>
          <SettingsStatusChip tone="accent">{activeWeekdayScheduleCount} / {WEEKDAYS.length}일 사용</SettingsStatusChip>
        </>
      )}
      action={(
        <button type="button" className="settings-frame-primary" onClick={addScheduleSlotAtEnd}>
          <Plus size={18} aria-hidden="true" />
          일정 추가
        </button>
      )}
      details={scheduleSettingsDetails}
    >
    <div className="settings-panel-grid grid gap-4 xl:grid-cols-[minmax(15rem,0.5fr)_minmax(0,1.5fr)]">
      <aside className="flex flex-col gap-4 xl:sticky xl:top-0 xl:self-start">
        <section className="settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)] md:p-5">
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h3 className="section-title text-[length:var(--type-title)] font-extrabold text-[var(--teacher-text)]">요일 선택</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openScheduleCopy}
                className="toolbar-button toolbar-button-green inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--teacher-accent)] transition-colors"
                title="선택한 요일 일정을 평일에 복사"
                aria-label="선택한 요일 일정을 평일에 복사"
              >
                <Copy size={18} strokeWidth={2.35} />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5 xl:grid-cols-2">
            {[1, 2, 3, 4, 5].map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => selectEditingDay(day)}
                aria-pressed={editingDay === day}
                className={`settings-day-button rounded-[1.1rem] px-3 py-3 text-center text-[length:var(--type-body)] font-extrabold transition-[background-color,border-color,color,box-shadow,transform] ${
                  editingDay === day
                    ? 'settings-day-button-active bg-[var(--teacher-accent)] text-white shadow-[0_12px_20px_rgba(82,107,73,0.2)]'
                    : 'settings-day-button-idle border border-[var(--teacher-border)] bg-white text-[var(--teacher-text-secondary)] hover:border-[var(--teacher-border-strong)] hover:bg-[var(--teacher-surface)]'
                }`}
              >
                {DAYS[day]}요일
              </button>
            ))}
          </div>


        </section>


      </aside>

      <section className="flex min-h-0 flex-col gap-4">
        {showCopyConfirm && (
          <div className="confirm-box flex flex-col gap-4 rounded-xl border border-[var(--teacher-urgent)]/30 bg-[var(--teacher-urgent-soft)] p-4">
            <div>
              <p className="text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-urgent)]">
                {DAYS[editingDay]}요일 일정을 복사할 평일을 선택하세요.
              </p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="복사할 평일 선택">
                {WEEKDAYS.map((day) => {
                  const isSourceDay = day === editingDay;
                  const isSelected = copyTargetDays.has(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={isSourceDay}
                      aria-pressed={isSourceDay ? undefined : isSelected}
                      onClick={() => toggleScheduleCopyTarget(day)}
                      className={`inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-[length:var(--type-body-sm)] font-extrabold transition-[background-color,border-color,color,box-shadow,transform] ${
                        isSourceDay
                          ? 'cursor-not-allowed border-[var(--teacher-border)] bg-[var(--teacher-surface)] text-[var(--teacher-text-secondary)]'
                          : isSelected
                            ? 'border-[var(--teacher-accent)] bg-[var(--teacher-accent)] text-white shadow-[0_6px_14px_rgba(77,111,96,0.18)]'
                            : 'border-[var(--teacher-border)] bg-white text-[var(--teacher-text)] hover:border-[var(--teacher-border-strong)] hover:bg-[var(--teacher-surface-muted)]'
                      }`}
                    >
                      {DAYS[day]}요일{isSourceDay ? ' · 기준' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex shrink-0 justify-end gap-2">
              <button
                type="button"
                onClick={closeScheduleCopy}
                className="toolbar-button toolbar-button-neutral rounded-lg px-3 py-1.5 text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]"
              >
                취소
              </button>
              <button
                type="button"
                disabled={copyTargetDays.size === 0}
                onClick={confirmScheduleCopy}
                className="toolbar-button toolbar-button-danger copy-confirm-action-button rounded-lg px-3 py-1.5 text-[length:var(--type-body-sm)] font-bold text-white disabled:cursor-not-allowed disabled:bg-[var(--teacher-border-strong)]"
              >
                {copyTargetDays.size > 0 ? `${copyTargetDays.size}일에 복사` : '요일을 선택하세요'}
              </button>
            </div>
          </div>
        )}

        <div className="settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 md:p-5">
          <div className="space-y-3">
            {editingDaySchedule.length === 0 ? (
              <div className="empty-slot-state rounded-2xl border border-dashed border-[var(--teacher-border)] bg-white py-10 text-center font-medium text-[var(--teacher-text-secondary)]/60">
                일정이 없습니다.
              </div>
            ) : (
              editingDaySchedule.map((slot, index) => {
                const isMorningRow = index === 0;
                const isClassRow = slot.type === 'class';
                const isFixedDurationRow = !isMorningRow && (slot.type === 'class' || slot.type === 'break');
                const periodNumber = getSchedulePeriodNumber(slot);
                return (
                  <div key={slot.id} className="slot-editor-entry">
                    <div className="slot-card group flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--teacher-border)] bg-white p-3 shadow-sm transition-[border-color,box-shadow] hover:border-[var(--teacher-border-strong)] md:gap-3 md:p-4 lg:flex-nowrap">
                    {isClassRow ? (
                      <span className="slot-period-label -ml-2 inline-flex min-h-10 min-w-[3.4rem] flex-1 items-center rounded-xl px-3 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] md:text-[length:var(--type-heading)]">
                        {periodNumber ?? slot.name}
                      </span>
                    ) : (
                      <input
                        type="text"
                        value={slot.name}
                        readOnly={isMorningRow || slot.type === 'break' || slot.type === 'lunch'}
                        onChange={(e) => updateSlot(editingDay, slot.id, 'name', e.target.value)}
                        className="slot-name-input -ml-2 min-w-[120px] flex-1 rounded-lg border-none bg-transparent px-2 py-1 text-[length:var(--type-body)] font-bold text-[var(--teacher-text-secondary)] outline-none focus:ring-2 focus:ring-[var(--teacher-accent)]/20 md:text-[length:var(--type-heading)]"
                        placeholder="일정 이름"
                      />
                    )}
                    <div className="mt-2 flex w-full items-center justify-between gap-2 lg:mt-0 lg:w-auto lg:justify-end">
                      <select
                        value={isMorningRow ? 'morning' : slot.type}
                        disabled={isMorningRow}
                        onChange={(e) => updateSlot(editingDay, slot.id, 'type', e.target.value)}
                        className="slot-select cursor-pointer rounded-xl border-none bg-[var(--teacher-surface-muted)] px-2 py-2 text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text)] outline-none transition-colors hover:bg-[var(--teacher-surface-muted)] md:px-3 md:text-[length:var(--type-body)]"
                      >
                        {isMorningRow && <option value="morning">{MORNING_ACTIVITY_LABEL}</option>}
                        <option value="class">수업</option>
                        <option value="break">쉬는시간</option>
                        <option value="lunch">점심시간</option>
                        <option value="none">기타</option>
                      </select>
                      <div className="flex shrink-0 items-center gap-1 md:gap-2">
                        <input
                          type="time"
                          value={formatMinutesToTime(slot.start)}
                          onChange={(e) => updateSlot(editingDay, slot.id, 'start', parseTimeToMinutes(e.target.value))}
                          className="slot-time-input cursor-pointer rounded-xl border border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-2 py-2 font-mono text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] md:px-3 md:text-[length:var(--type-body)]"
                        />
                        <span className="text-[var(--teacher-text-secondary)] font-bold">-</span>
                        <input
                          type="time"
                          value={formatMinutesToTime(slot.end)}
                          disabled={isFixedDurationRow}
                          onChange={(e) => updateSlot(editingDay, slot.id, 'end', parseTimeToMinutes(e.target.value))}
                          className="slot-time-input cursor-pointer rounded-xl border border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-2 py-2 font-mono text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] md:px-3 md:text-[length:var(--type-body)]"
                        />
                      </div>
                      <button
                        disabled={isMorningRow}
                        onClick={() => removeSlot(editingDay, slot.id)}
                        className="slot-delete shrink-0 rounded-xl p-2 text-red-400 transition-colors hover:bg-red-50 hover:text-red-600 focus:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                        title="일정 삭제"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                    </div>
                    {index < editingDaySchedule.length - 1 ? (
                      <div className="slot-insert-rail">
                        <button
                          type="button"
                          onClick={() => addSlot(editingDay, index)}
                          className="slot-insert-button"
                          aria-label={`${slot.name} 다음에 일정 추가`}
                          title="이 위치에 일정 추가"
                        >
                          <span aria-hidden="true"><Plus size={16} strokeWidth={2.6} /></span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

        </div>
      </section>
    </div>
    </SettingsPanelFrame>
  );
  const subjectCatalogSettingsDetails = (
    <>
    <div className="subject-catalog-list grid gap-2">
      {subjectCatalog.length === 0 ? (
        <div className="empty-slot-state rounded-2xl border border-dashed border-[var(--teacher-border)] bg-white py-6 text-center font-medium text-[var(--teacher-text-secondary)]/60 sm:col-span-2 xl:col-span-3">
          등록된 과목이 없습니다.
        </div>
      ) : (
        subjectCatalog.map((subject, index) => (
          <div key={`subject-catalog-${index}`} className="subject-catalog-row flex min-w-0 items-center gap-2 rounded-2xl border border-[var(--teacher-border)] bg-white p-2">
            <input
              type="text"
              value={subject}
              onChange={(event) => updateSubjectCatalogItem(index, event.target.value)}
              onFocus={beginSubjectCatalogEdit}
              onBlur={endSubjectCatalogEdit}
              maxLength={MAX_SUBJECT_NAME_LENGTH}
              className="subject-catalog-input min-w-0 flex-1 rounded-xl border border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-3 py-2.5 text-[length:var(--type-body)] font-bold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] focus:border-[var(--teacher-accent)] focus:ring-2 focus:ring-[var(--teacher-accent)]/20"
              aria-label={`${index + 1}번째 과목`}
            />
            <button
              type="button"
              onClick={() => removeSubjectCatalogItem(index)}
              className="icon-button flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--teacher-border)] bg-[var(--teacher-surface)] text-[var(--teacher-urgent)] transition-colors hover:border-[var(--teacher-urgent)] hover:bg-[var(--teacher-urgent-soft)]"
              title="과목 삭제"
              aria-label={`${subject} 삭제`}
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))
      )}
    </div>

    <div className="subject-catalog-add-row mt-3 flex flex-col gap-2 sm:flex-row">
      <input
        type="text"
        value={newSubjectName}
        onChange={(event) => setNewSubjectName(event.target.value)}
        onFocus={beginSubjectCatalogEdit}
        onBlur={endSubjectCatalogEdit}
        maxLength={MAX_SUBJECT_NAME_LENGTH}
        onKeyDown={(event) => {
          if (isComposingKeyboardEvent(event) || event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            addSubjectCatalogItem();
          }
        }}
        className="subject-catalog-input min-w-0 flex-1 rounded-xl border border-[var(--teacher-border)] bg-white px-3 py-2.5 text-[length:var(--type-body)] font-bold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] focus:border-[var(--teacher-accent)] focus:ring-2 focus:ring-[var(--teacher-accent)]/20"
        placeholder="새 과목"
      />
      <button
        type="button"
        onClick={addSubjectCatalogItem}
        disabled={!normalizeSubjectName(newSubjectName) || subjectCatalog.includes(normalizeSubjectName(newSubjectName))}
        className="add-subject-button inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--teacher-accent)] bg-[var(--teacher-accent)] px-4 text-[length:var(--type-body)] font-extrabold text-white transition-colors hover:bg-[var(--teacher-accent-pressed)] disabled:cursor-not-allowed disabled:border-[var(--teacher-border)] disabled:bg-[var(--teacher-border-strong)]"
      >
        <Plus size={18} />
        과목 추가
      </button>
    </div>
    </>
  );
  const subjectWeekSlotTotals = WEEKDAYS.reduce((totals, day) => {
    for (const slot of subjectClassSlotsByDay[day]) {
      totals.total += 1;
      if (getWeeklySubject(weeklySubjects, selectedSubjectWeekKey, day, slot)) totals.filled += 1;
    }
    return totals;
  }, { filled: 0, total: 0 });
  const subjectSettingsPanel = (
    <SettingsPanelFrame
      label="과목"
      status={(
        <>
          <h3 className="section-title">{selectedSubjectWeekLabel}</h3>
          <SettingsStatusChip tone={subjectWeekSlotTotals.total > 0 && subjectWeekSlotTotals.filled === subjectWeekSlotTotals.total ? 'accent' : 'neutral'}>
            {subjectWeekSlotTotals.filled} / {subjectWeekSlotTotals.total}칸
          </SettingsStatusChip>
        </>
      )}
      action={(
        <select
          aria-label="주 선택"
          value={selectedSubjectWeekKey}
          onChange={(event) => setSelectedSubjectWeekKey(event.target.value)}
          className="subject-week-select slot-select min-h-11 w-full min-w-[18rem] cursor-pointer rounded-xl border border-[var(--teacher-border)] bg-white px-3 py-2.5 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:bg-[var(--teacher-surface-muted)]"
        >
          {subjectWeekOptions.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
      )}
      details={subjectCatalogSettingsDetails}
      detailsLabel={`과목 목록 ${subjectCatalog.length}개`}
    >
    <section className="settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 md:p-5">
      {subjectPeriodKeys.length === 0 ? (
        <div className="empty-slot-state rounded-2xl border border-dashed border-[var(--teacher-border)] bg-white py-10 text-center font-medium text-[var(--teacher-text-secondary)]/60">
          수업 일정이 없습니다.
        </div>
      ) : (
        <div className="custom-scrollbar overflow-x-auto pb-1">
          <datalist id={SUBJECT_CATALOG_DATALIST_ID}>
            {subjectCatalog.map((subject) => <option key={subject} value={subject} />)}
          </datalist>
          <table className="subject-week-table w-full min-w-[54rem] border-separate border-spacing-y-2">
            <thead>
              <tr>
                <th className="px-2 pb-2 text-left text-[length:var(--type-label)] font-extrabold text-[var(--teacher-text-secondary)]">교시</th>
                {WEEKDAYS.map((day) => (
                  <th key={day} className="px-2 pb-2 text-left text-[length:var(--type-label)] font-extrabold text-[var(--teacher-text-secondary)]">
                    {DAYS[day]}요일
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subjectPeriodKeys.map((subjectKey) => (
                <tr key={subjectKey}>
                  <th className="rounded-l-2xl border border-r-0 border-[var(--teacher-border)] bg-white px-3 py-3 text-left">
                    <span className="slot-period-label inline-flex min-h-10 min-w-[3.4rem] items-center justify-center rounded-xl bg-[var(--teacher-surface-muted)] px-3 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)]">
                      {Number.isFinite(Number(subjectKey)) ? subjectKey : subjectKey}
                    </span>
                  </th>
                  {WEEKDAYS.map((day, dayIndex) => {
                    const slot = subjectClassSlotsByDay[day].find(
                      (classSlot) => getScheduleSubjectKey(classSlot) === subjectKey,
                    );
                    const weeklySubjectValue = slot
                      ? getWeeklySubject(weeklySubjects, selectedSubjectWeekKey, day, slot)
                      : '';
                    const subjectInputState = getSubjectInputState(weeklySubjectValue);
                    const subjectStatusClass = `slot-subject-input-${subjectInputState}`;

                    return (
                      <td
                        key={`${subjectKey}-${day}`}
                        className={`border-y border-[var(--teacher-border)] bg-white px-2 py-3 ${
                          dayIndex === WEEKDAYS.length - 1 ? 'rounded-r-2xl border-r pr-3' : ''
                        }`}
                      >
                        {slot ? (
                          <div className="subject-combobox relative">
                            <input
                              type="text"
                              list={subjectCatalog.length > 0 ? SUBJECT_CATALOG_DATALIST_ID : undefined}
                              value={weeklySubjectValue}
                              onChange={(event) => updateWeeklySubject(selectedSubjectWeekKey, day, slot, event.target.value)}
                              maxLength={MAX_SUBJECT_NAME_LENGTH}
                              className={`slot-subject-input subject-combobox-input w-full min-w-0 rounded-xl border border-[var(--teacher-border)] bg-[var(--teacher-surface)] py-2.5 pl-3 pr-9 text-[length:var(--type-body)] font-bold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] focus:border-[var(--teacher-accent)] focus:ring-2 focus:ring-[var(--teacher-accent)]/20 ${subjectStatusClass}`}
                              data-subject-state={getSubjectInputState(weeklySubjectValue)}
                              placeholder="선택"
                              title="목록에서 선택하거나 직접 입력"
                              aria-label={`${DAYS[day]}요일 ${subjectKey}교시 과목 선택 또는 입력`}
                            />
                            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--teacher-text-secondary)]/70" size={16} />
                          </div>
                        ) : (
                          <span className="block rounded-xl border border-dashed border-[var(--teacher-border)] bg-[var(--teacher-surface)]/70 px-3 py-2.5 text-center text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]/70">
                            -
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
    </SettingsPanelFrame>
  );
  const drawnBallsSettingsCard = (
    <div className="settings-card random-history-panel rounded-[1.7rem] border border-[var(--teacher-border)] p-4 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="max-w-[32rem]">
          <h4 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">
            {DRAWN_BALLS_SECTION_LABEL}
          </h4>
        </div>

        <div className="settings-count-pill rounded-full border border-[var(--teacher-border)] bg-white px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-[var(--teacher-text-secondary)]">
          {selectedDrawHistoryEntries.length} / {selectedDrawSettingsCaseData.totalCount}
        </div>
      </div>

      <div className="custom-scrollbar random-history-scroll mt-4 max-h-[17rem] overflow-y-auto pr-1">
        {selectedDrawHistoryEntries.length > 0 ? (
          <div className="random-history-grid">
            {selectedDrawHistoryDisplayEntries.map((entry) => {
              const isRepeatEntry = entry.kind === 'repeat';
              const studentName = getStudentName(selectedDrawSettingsCase, entry.number);
              const chipTitle =
                studentName.length > 0
                  ? `${entry.number} ${studentName}${isRepeatEntry ? ' 재등장' : ''}`
                  : `${entry.number}${isRepeatEntry ? ' 재등장' : ''}`;

              return (
                <span
                  key={entry.id}
                  className={`random-history-chip${isRepeatEntry ? ' random-history-chip-repeat' : ''}`}
                  title={chipTitle}
                >
                  <span className="random-history-chip-number">{entry.number}</span>
                </span>
              );
            })}
          </div>
        ) : (
          <div className="empty-slot-state flex min-h-[8rem] items-center justify-center rounded-2xl border border-dashed border-[var(--teacher-border)] bg-white/60 text-center font-medium text-[var(--teacher-text-secondary)]/60">
            {DRAWN_BALLS_EMPTY_LABEL}
          </div>
        )}
      </div>
    </div>
  );
  const drawSettingsDetails = (
    <>
      <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsHiddenDrawSettingsVisible((previous) => !previous)}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 py-2 text-[length:var(--type-body-sm)] font-bold transition-colors ${
                isHiddenDrawSettingsVisible || reservedDrawCount > 0
                  ? 'border-[var(--teacher-border)] bg-[var(--teacher-surface)] text-[var(--teacher-text-secondary)] hover:border-[var(--teacher-border-strong)] hover:bg-[var(--teacher-warning-soft)]'
                  : 'border-[var(--teacher-border)] bg-white text-[var(--teacher-text-secondary)] hover:border-[var(--teacher-border-strong)] hover:bg-[var(--teacher-surface)]'
              }`}
              aria-pressed={isHiddenDrawSettingsVisible}
              aria-label={SECRET_DRAW_BUTTON_LABEL}
              title={SECRET_DRAW_BUTTON_LABEL}
            >
              <Sparkles size={15} />
              {SECRET_DRAW_BUTTON_LABEL}
            </button>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.68fr)]">
        <div className="settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)] md:p-5">
          <div className="grid gap-4">
            <label className="flex flex-col gap-2">
              <span className="section-title text-[length:var(--type-body)] font-bold text-[var(--teacher-text-secondary)]">이름</span>
              <input
                type="text"
                value={selectedDrawSettingsCase.label}
                onChange={(event) => updateDrawCaseLabel(selectedDrawSettingsCase.id, event.target.value)}
                className="rounded-[1.1rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3.5 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border)] focus:border-[var(--teacher-border-strong)]"
                placeholder={getCaseLabelByIndex(Math.max(selectedDrawSettingsCaseIndex, 0))}
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="section-title text-[length:var(--type-body)] font-bold text-[var(--teacher-text-secondary)]">시작</span>
                <input
                  type="number"
                  min={MIN_DRAW_NUMBER}
                  max={MAX_DRAW_NUMBER}
                  value={selectedDrawSettingsCase.rangeStart}
                  onChange={(event) =>
                    updateDrawCaseRange(
                      selectedDrawSettingsCase.id,
                      'rangeStart',
                      event.target.value,
                      selectedDrawSettingsCase.rangeStart,
                    )
                  }
                  className="rounded-[1.1rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3.5 text-left font-mono text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border)] focus:border-[var(--teacher-border-strong)]"
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className="section-title text-[length:var(--type-body)] font-bold text-[var(--teacher-text-secondary)]">끝</span>
                <input
                  type="number"
                  min={MIN_DRAW_NUMBER}
                  max={MAX_DRAW_NUMBER}
                  value={selectedDrawSettingsCase.rangeEnd}
                  onChange={(event) =>
                    updateDrawCaseRange(
                      selectedDrawSettingsCase.id,
                      'rangeEnd',
                      event.target.value,
                      selectedDrawSettingsCase.rangeEnd,
                    )
                  }
                  className="rounded-[1.1rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3.5 text-left font-mono text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border)] focus:border-[var(--teacher-border-strong)]"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 md:p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.82)]">
          <div className="flex items-start justify-between gap-3">
            <div className="max-w-[32rem]">
              <h4 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">재등장 연출</h4>
            </div>

            <button
              type="button"
              onClick={() => setRepeatPickEnabled((previous) => !previous)}
              className={`relative inline-flex h-11 w-20 shrink-0 rounded-full transition-colors ${
                repeatPickEnabled ? 'bg-[var(--teacher-accent)]' : 'bg-[var(--teacher-surface-muted)]'
              }`}
              aria-pressed={repeatPickEnabled}
              aria-label="재등장 연출"
            >
              <span
                className={`absolute top-1 h-9 w-9 rounded-full bg-white shadow-md transition-[left] ${
                  repeatPickEnabled ? 'left-[2.55rem]' : 'left-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      <div className="settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="max-w-[32rem]">
            <h4 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">학생 명단</h4>
          </div>

          <div className="settings-count-pill rounded-full border border-[var(--teacher-border)] bg-white px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-[var(--teacher-text-secondary)]">
            {assignedStudentNameCount} / {settingsStudentNumbers.length}
          </div>
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(15rem,18.5rem)_minmax(0,1fr)]">
          <div className="settings-subcard rounded-[1.2rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.78)]">
            <label className="flex flex-col gap-2.5">
              <span className="section-title text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">일괄 입력</span>
              <textarea
                value={studentRosterBulkInput}
                onChange={(event) => setStudentRosterBulkInput(event.target.value)}
                className="min-h-[8.5rem] resize-y rounded-[1.05rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3 text-[length:var(--type-body-sm)] font-bold leading-7 text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border)] focus:border-[var(--teacher-border-strong)]"
                placeholder={`김민서\n이서연\n3 박도윤`}
              />
            </label>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={applyBulkStudentRoster}
                className="inline-flex items-center justify-center rounded-full bg-[var(--teacher-accent)] px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-white shadow-[0_10px_18px_rgba(95,133,79,0.16)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
              >
                반영
              </button>
            </div>
          </div>

          <div className="min-h-0">
            <div className="flex items-center justify-between gap-3">
              <h5 className="section-title text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">개별 수정</h5>
            </div>

            <div className="custom-scrollbar mt-3 max-h-[22rem] overflow-y-auto pr-1">
              <div className="grid gap-2.5">
                {settingsStudentNumbers.map((studentNumber, index) => (
                  <label
                    key={studentNumber}
                    className="draw-roster-row grid grid-cols-[4.2rem_minmax(0,1fr)] items-center gap-2 rounded-[1.05rem] border border-[var(--teacher-border)] bg-white/90 px-3 py-2.5"
                  >
                    <span className="inline-flex items-center justify-center rounded-full bg-[var(--teacher-warning-soft)] px-2 py-2 text-center font-mono text-[length:var(--type-body-sm)] font-extrabold text-[var(--teacher-text-secondary)]">
                      {studentNumber}
                    </span>
                    <input
                      ref={(node) => setRosterInputRef(studentNumber, node)}
                      type="text"
                      value={selectedDrawSettingsCase.studentNames[String(studentNumber)] ?? ''}
                      onChange={(event) =>
                        updateDrawStudentName(selectedDrawSettingsCase.id, studentNumber, event.target.value)
                      }
                      onKeyDown={(event) => handleRosterInputKeyDown(event, index)}
                      className="rounded-[1.05rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border)] focus:border-[var(--teacher-border-strong)]"
                      placeholder="학생 이름"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {isHiddenDrawSettingsVisible ? (
          <div className="settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 md:p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.82)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-[32rem]">
                <h4 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">
                  {SECRET_DRAW_SECTION_LABEL}
                </h4>
              </div>

              <div className="settings-count-pill rounded-full border border-[var(--teacher-border)] bg-white px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-[var(--teacher-text-secondary)]">
                {reservedDrawCount > 0 ? `${reservedDrawCount}개 예약` : SECRET_DRAW_EMPTY_LABEL}
              </div>
            </div>

            <div className="settings-subcard mt-4 rounded-[1.2rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.78)]">
              <label className="flex flex-col gap-2.5">
                <span className="section-title text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">
                  {SECRET_DRAW_INPUT_LABEL}
                </span>
                <input
                  type="text"
                  value={hiddenDrawResultInput}
                  onChange={(event) => setHiddenDrawResultInput(event.target.value)}
                  className="rounded-[1.05rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border)] focus:border-[var(--teacher-border-strong)]"
                  placeholder="7, 12, 18"
                />
              </label>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={clearHiddenDrawResult}
                    className="inline-flex items-center justify-center rounded-full border border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-2 text-[length:var(--type-label)] font-extrabold text-[var(--teacher-text-secondary)] transition-colors hover:border-[var(--teacher-border-strong)] hover:bg-[var(--teacher-surface)]"
                  >
                    {SECRET_DRAW_CLEAR_LABEL}
                  </button>
                  <button
                    type="button"
                    onClick={applyHiddenDrawResult}
                    className="inline-flex items-center justify-center rounded-full bg-[var(--teacher-accent)] px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-white shadow-[0_10px_18px_rgba(95,133,79,0.16)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
                  >
                    {SECRET_DRAW_APPLY_LABEL}
                  </button>
                </div>
              </div>
            </div>
          </div>
      ) : null}
    </>
  );
  const drawSettingsTabs = (
    <nav className="teacher-draw-tabs" role="tablist" aria-label="추첨 방식">
      {([
        { id: 'numbers', label: '번호 뽑기' },
        { id: 'tournament', label: '토너먼트' },
      ] as const).map((tab, index, tabs) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={drawSettingsTab === tab.id}
          tabIndex={drawSettingsTab === tab.id ? 0 : -1}
          onClick={() => setDrawSettingsTab(tab.id)}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            setDrawSettingsTab(tabs[1 - index].id);
            window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.teacher-draw-tabs [aria-selected="true"]')?.focus());
          }}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
  const drawSettingsPanel = drawSettingsTab === 'tournament' ? (
    <TeacherTournamentPanel
      tabs={drawSettingsTabs}
      tournament={tournament}
      profileAssignments={studentLife.failureProfileAssignments}
      onChange={setTournament}
    />
  ) : (
    <SettingsPanelFrame
      label="추첨"
      status={(
        <>
          {drawSettingsTabs}
          <h3 className="section-title">{selectedDrawSettingsCaseLabel}</h3>
          <SettingsStatusChip>범위 {selectedDrawSettingsBounds.minNumber} - {selectedDrawSettingsBounds.maxNumber}</SettingsStatusChip>
          <SettingsStatusChip>명단 {assignedStudentNameCount} / {settingsStudentNumbers.length}</SettingsStatusChip>
          <SettingsStatusChip>{DRAW_SHORTCUT_LABEL}</SettingsStatusChip>
        </>
      )}
      action={(
        <button
          type="button"
          onClick={resetActiveDrawCase}
          disabled={isDrawLocked}
          className="settings-frame-primary"
        >
          <RotateCcw size={17} aria-hidden="true" />
          {activeDrawLabel} 초기화
        </button>
      )}
      details={drawSettingsDetails}
    >
    <div className="settings-panel-grid grid gap-4 lg:grid-cols-[minmax(15rem,0.72fr)_minmax(0,1.28fr)]">
      <section className="settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.82)] md:p-5 lg:sticky lg:top-0 lg:self-start">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">상황</h3>
          </div>
          <button
            type="button"
            onClick={addDrawSettingsCase}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--teacher-accent)] px-4 py-2.5 text-[length:var(--type-body-sm)] font-bold text-white shadow-[0_10px_18px_rgba(95,133,79,0.16)]"
          >
            <Plus size={18} />
            추가
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {drawCases.map((caseState, index) => {
            const isSelected = caseState.id === selectedDrawSettingsCase.id;
            const displayLabel = normalizeCaseLabel(caseState.label, getCaseLabelByIndex(index));

            return (
              <article
                key={caseState.id}
                className={`settings-case-card rounded-[1.45rem] border-2 p-3 transition-colors ${
                  isSelected
                    ? 'settings-case-card-active border-[var(--teacher-border-strong)] bg-white shadow-[0_10px_20px_rgba(181,131,99,0.12)]'
                    : 'settings-case-card-idle border-[var(--teacher-border)] bg-[rgba(255,252,247,0.88)]'
                }`}
              >
                <div className="draw-case-heading-row flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <input
                      type="text"
                      value={caseState.label}
                      onFocus={() => setDrawSettingsCaseId(caseState.id)}
                      onChange={(event) => updateDrawCaseLabel(caseState.id, event.target.value)}
                      className="draw-case-label-input w-full rounded-xl border px-3 py-2 text-[length:var(--type-body)] font-extrabold md:text-[length:var(--type-heading)]"
                      placeholder={getCaseLabelByIndex(index)}
                      aria-label={`${displayLabel} 이름 수정`}
                    />
                    <button
                      type="button"
                      onClick={() => setDrawSettingsCaseId(caseState.id)}
                      className="mt-1.5 block w-full text-left text-[length:var(--type-body-sm)] font-bold leading-6 text-[var(--teacher-text-secondary)]"
                    >
                      {getCaseSummaryLabel(caseState)}
                    </button>
                  </div>

                  {drawCases.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => removeDrawSettingsCase(caseState.id)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)] hover:text-[var(--teacher-text-secondary)]"
                      aria-label={`${displayLabel} 삭제`}
                      title={`${displayLabel} 삭제`}
                    >
                      <Trash2 size={16} />
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="flex min-h-0 flex-col gap-4">
        {drawnBallsSettingsCard}
      </section>
    </div>
    </SettingsPanelFrame>
  );

  const auctionVisibleDayCount = getAuctionVisibleDayCount();
  const todayAuctionDayIndex = new Date(scheduleFocusTick).getDay() - 1;
  const isTodayAuctionUnregistered = todayAuctionDayIndex >= 0 && todayAuctionDayIndex < AUCTION_WEEKDAY_LABELS.length
    && !auctionItems.some((item) => item.dayIndex === todayAuctionDayIndex && !isUnusedAuctionItem(item));
  const isTodaySubjectUnset = (subjectClassSlotsByDay[today] ?? [])
    .some((slot) => !getWeeklySubject(weeklySubjects, currentSubjectWeekKey, today, slot));
  const isAuctionScheduleClosed = auctionVisibleDayCount === 0;
  const isAuctionConfigurationExpanded =
    !isAuctionScheduleClosed || temporaryVisibleAuctionItemIds.size > 0;
  const auctionSaveBlocked = isSupabaseSettingsEnabled && hasUnsavedAuctionItemsRef.current && Boolean(teacherSettingsSaveError);
  const removalUnconfirmed = isSupabaseSettingsEnabled && auctionItemsSaveStatus === 'error' && !hasUnsavedAuctionItemsRef.current;
  const requestAuctionRemoval = (item: AuctionItem) => {
    if (isRemovingAuctionItem || queuedRemoval || auctionSaveBlocked) return;
    if (isSupabaseSettingsEnabled && (teacherSettingsSavingRef.current || hasUnsavedAuctionItemsRef.current)) {
      setQueuedRemoval(item);
      return;
    }
    removeAuctionItem(item.id);
  };

  useEffect(() => {
    if (!queuedRemoval) return;
    if (!isSettingsOpen || settingsPanel !== 'auction' || !isAuctionConfigurationExpanded
      || teacherSettingsSaveError || !auctionItems.includes(queuedRemoval)) {
      setQueuedRemoval(null);
      return;
    }
    if (teacherSettingsSavingRef.current || hasUnsavedAuctionItemsRef.current) return;
    setQueuedRemoval(null);
    removeAuctionItem(queuedRemoval.id);
  }, [queuedRemoval, isSettingsOpen, settingsPanel, isAuctionConfigurationExpanded, auctionItems,
    teacherSettingsSaveError, teacherSettingsSaveVersion, auctionItemsSaveStatus, isTeacherSettingsRetrying]);

  const awardableAuctionItems = auctionItems.filter((item) => {
    const currentBid = auctionBids[item.id] ?? { amount: 0, bidder: null };
    return item.dayIndex < auctionVisibleDayCount && !auctionAwards[item.id] && currentBid.bidder !== null && currentBid.amount > 0;
  });
  const awardPresentationCompletedItems = awardPresentation
    ? getAuctionAwardsForDay(auctionItems, auctionAwards, awardPresentation.item.dayIndex)
    : [];

  const sendTeacherLetter = async () => {
    const submittedEditVersion = mailEditVersionRef.current;
    const submittedTitle = mailTitle;
    const submittedContent = mailContent;
    const content = submittedContent.trim();
    const recipients = getTeacherLetterRecipients(mailRecipients);
    if (!content || isMailSending || recipients.length === 0) return;
    setIsMailSending(true);
    setMailStatus('');
    const batchId = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const letters = recipients.map((recipient) => ({
      id: `${mailSender === '선생님' ? '' : 'teacher-character-'}${batchId}-${recipient}`,
      recipient,
      senderLabel: mailSender,
      senderStudentNumber: null,
      title: mailTitle.trim(),
      content,
      createdAt,
    }));
    try {
      let savedState = studentLife;
      let refreshPending = false;
      if (isSupabaseSettingsEnabled) {
        const saved = await executeStorageCommand({ requestId: batchId, action: 'teacher.mail.send', payload: { recipients, senderLabel: mailSender, title: submittedTitle.trim(), content } });
        refreshPending = saved.refreshPending === true;
        if (saved.value) savedState = normalizeCurrentStudentLifeState(saved.value.studentLife);
      } else {
        savedState = createStudentLetters(loadStoredStudentLifeState(), letters);
        storeStudentLifeState(savedState);
      }
      if (!refreshPending) setStudentLife(savedState);
      const unchanged = mailEditVersionRef.current === submittedEditVersion;
      if (unchanged) { setMailTitle(''); setMailContent(''); }
      if (unchanged && recipients.length === 1) {
        setSelectedMailStudentNumber(recipients[0]);
        setIsStartingTeacherConversation(false);
      }
      setMailStatus(refreshPending ? '저장됨 · 화면 갱신 중' : recipients.length === 1
        ? `${formatStudentNumberLabel(recipients[0])}에게 보냈습니다.`
        : `${recipients.length}명에게 보냈습니다.`);
    } catch (error) {
      if (!isSupabaseSettingsEnabled) reportSaveFailure('studentLife', 'storage');
      setMailStatus(storageAvailabilityMessage(error) ?? '편지 처리 결과를 확인하지 못했습니다. 같은 요청으로 다시 시도해 주세요.');
    } finally {
      setIsMailSending(false);
    }
  };

  const deleteTeacherLetter = async (letterId: string) => {
    if (isMailDeleting || !window.confirm('이 편지를 삭제할까요? 학생 화면에서도 삭제되며 복구할 수 없습니다.')) return;
    setIsMailDeleting(true);
    setMailStatus('');
    try {
      if (isSupabaseSettingsEnabled) {
        const saved = await executeStorageCommand({ requestId: crypto.randomUUID(), action: 'teacher.mail.delete', payload: { letterId } });
        if (saved.value) setStudentLife(normalizeCurrentStudentLifeState(saved.value.studentLife));
        setMailStatus(saved.refreshPending ? '저장됨 · 화면 갱신 중' : '편지를 삭제했습니다.');
      } else {
        const current = loadStoredStudentLifeState();
        const saved = { ...current, letters: current.letters.filter(letter => letter.id !== letterId) };
        storeStudentLifeState(saved);
        setStudentLife(saved);
        setMailStatus('편지를 삭제했습니다.');
      }
    } catch {
      setMailStatus('편지 삭제 결과를 확인하지 못했습니다. 새로고침 후 확인해 주세요.');
    } finally {
      setIsMailDeleting(false);
    }
  };

  const markTeacherLettersAsRead = async (letterIds: readonly string[]) => {
    const pendingLetterIds = letterIds.filter((letterId) => !teacherLetterReadInFlightRef.current.has(letterId));
    if (pendingLetterIds.length === 0) return;
    pendingLetterIds.forEach((letterId) => teacherLetterReadInFlightRef.current.add(letterId));
    const readAt = new Date().toISOString();
    try {
      let savedState = markTeacherLettersRead(studentLife, pendingLetterIds, readAt);
      if (isSupabaseSettingsEnabled) {
        const saved = await executeStorageCommand({ requestId: crypto.randomUUID(), action: 'teacher.mail.read', payload: { letterIds: pendingLetterIds } });
        if (!saved.value) return;
        savedState = normalizeCurrentStudentLifeState(saved.value.studentLife);
      } else {
        savedState = markTeacherLettersRead(loadStoredStudentLifeState(), pendingLetterIds, readAt);
        storeStudentLifeState(savedState);
      }
      setStudentLife(savedState);
    } catch (error) {
      console.error('Failed to mark teacher letter as read.', error);
    } finally {
      pendingLetterIds.forEach((letterId) => teacherLetterReadInFlightRef.current.delete(letterId));
    }
  };

  const publishDailyWriting = async (input: {
    readonly dateKey: string;
    readonly topic: string;
    readonly requiredWord: string;
    readonly requiredWordMeaning: string;
  }): Promise<boolean> => {
    if (isWritingPublishing) return false;
    if (!isDailyWritingWeekday(input.dateKey)) {
      setWritingStatus('글쓰기 주제는 월요일부터 금요일까지만 할당할 수 있습니다.');
      return false;
    }
    const draft = {
      dateKey: input.dateKey,
      topic: input.topic.trim(),
      requiredWord: input.requiredWord.trim(),
      requiredWordMeaning: input.requiredWordMeaning.trim(),
      publishedAt: new Date().toISOString(),
    };
    setIsWritingPublishing(true);
    setWritingStatus('');
    try {
      let published = publishDailyWritingAssignment(dailyWriting, studentLife, draft);
      if (isSupabaseSettingsEnabled) {
        const saved = await executeStorageCommand({ requestId: crypto.randomUUID(), action: 'teacher.writing.publish', payload: draft });
        if (!saved.value) { setWritingStatus('저장됨 · 화면 갱신 중'); return true; }
        published = { ...published, state: normalizeDailyWritingState(saved.value.dailyWriting), studentLife: normalizeCurrentStudentLifeState(saved.value.studentLife) };
      } else {
        published = publishDailyWritingAssignment(loadStoredDailyWritingState(), loadStoredStudentLifeState(), draft);
        storeStudentLifeState(published.studentLife);
        storeDailyWritingState(published.state);
      }
      setStudentLife(published.studentLife);
      setDailyWriting(published.state);
      setWritingStatus('글밥 편지를 23명에게 보냈습니다.');
      return true;
    } catch (error) {
      console.error('Failed to publish daily writing assignment.', error);
      setWritingStatus('글밥 편지를 보내지 못했습니다.');
      return false;
    } finally {
      setIsWritingPublishing(false);
    }
  };

  const rewardDailyWritingStudent = async (studentNumber: number): Promise<boolean> => {
    const assignment = dailyWriting.assignment;
    if (!assignment || rewardingWritingStudentNumber !== null) return false;
    setRewardingWritingStudentNumber(studentNumber);
    setWritingStatus('');
    try {
      const initialReward = claimDailyWritingRewardInSettings(
        { currencyBalances: currencyBalancesRef.current, currencyHistory: currencyHistoryRef.current },
        studentNumber,
        assignment.dateKey,
      );
      let savedBalances = initialReward.balances;
      let savedHistory = initialReward.history;
      let wasAwarded = initialReward.awarded;
      let savedDailyWriting = dailyWriting;
      if (isSupabaseSettingsEnabled) {
        const saved = await executeStorageCommand({ requestId: crypto.randomUUID(), action: 'teacher.writing.reward', payload: { studentNumber, dateKey: assignment.dateKey } });
        if (!saved.value) { setWritingStatus('저장됨 · 화면 갱신 중'); return isStorageRecord(saved.result) && saved.result.awarded === true; }
        savedBalances = normalizeCurrencyBalances(saved.value.currencyBalances);
        savedHistory = normalizeCurrencyHistory(saved.value.currencyHistory);
        wasAwarded = isStorageRecord(saved.result) && saved.result.awarded === true;
        savedDailyWriting = normalizeDailyWritingState(saved.value.dailyWriting);
      } else {
        const snapshot = loadStoredStudentPetSnapshot();
        const reward = claimDailyWritingRewardInSettings(snapshot, studentNumber, assignment.dateKey);
        savedBalances = reward.balances;
        savedHistory = reward.history;
        wasAwarded = reward.awarded;
        savedDailyWriting = hasDailyWritingReward(reward.history, studentNumber, assignment.dateKey)
          ? markDailyWritingStudentRewarded(loadStoredDailyWritingState(), studentNumber, assignment.dateKey)
          : loadStoredDailyWritingState();
        if (wasAwarded) {
          const stored = storeStudentPetSnapshot({
            ...snapshot,
            currencyBalances: savedBalances,
            currencyHistory: savedHistory,
          });
          if (!stored) {
            setWritingStatus('고마를 지급하지 못했습니다.');
            return false;
          }
          storeDailyWritingState(savedDailyWriting);
        }
      }
      commitCurrencyState(savedBalances, savedHistory);
      setDailyWriting(savedDailyWriting);
      setWritingStatus(wasAwarded
        ? `${studentNumber}번에게 25고마를 지급했습니다.`
        : `${studentNumber}번은 이미 지급했거나 잔액 한도에 도달했습니다.`);
      return wasAwarded;
    } catch (error) {
      console.error('Failed to reward daily writing assignment.', error);
      setWritingStatus('고마를 지급하지 못했습니다.');
      return false;
    } finally {
      setRewardingWritingStudentNumber(null);
    }
  };

  const cancelDailyWritingStudentReward = async (studentNumber: number): Promise<boolean> => {
    const assignment = dailyWriting.assignment;
    if (!assignment || rewardingWritingStudentNumber !== null) return false;
    setRewardingWritingStudentNumber(studentNumber);
    setWritingStatus('');
    try {
      let savedBalances = currencyBalancesRef.current;
      let savedHistory = currencyHistoryRef.current;
      let savedDailyWriting = dailyWriting;
      let wasCancelled = false;
      if (isSupabaseSettingsEnabled) {
        const saved = await executeStorageCommand({ requestId: crypto.randomUUID(), action: 'teacher.writing.cancel', payload: { studentNumber, dateKey: assignment.dateKey } });
        if (!saved.value) { setWritingStatus('저장됨 · 화면 갱신 중'); return isStorageRecord(saved.result) && saved.result.cancelled === true; }
        savedBalances = normalizeCurrencyBalances(saved.value.currencyBalances);
        savedHistory = normalizeCurrencyHistory(saved.value.currencyHistory);
        wasCancelled = isStorageRecord(saved.result) && saved.result.cancelled === true;
        savedDailyWriting = normalizeDailyWritingState(saved.value.dailyWriting);
      } else {
        const snapshot = loadStoredStudentPetSnapshot();
        const cancellation = cancelDailyWritingRewardInSettings(snapshot, studentNumber, assignment.dateKey);
        savedBalances = cancellation.balances;
        savedHistory = cancellation.history;
        wasCancelled = cancellation.cancelled;
        savedDailyWriting = cancellation.cancelled
          ? unmarkDailyWritingStudentRewarded(loadStoredDailyWritingState(), studentNumber, assignment.dateKey)
          : loadStoredDailyWritingState();
        if (wasCancelled) {
          const stored = storeStudentPetSnapshot({
            ...snapshot,
            currencyBalances: savedBalances,
            currencyHistory: savedHistory,
          });
          if (!stored) {
            setWritingStatus('지급을 취소하지 못했습니다.');
            return false;
          }
          storeDailyWritingState(savedDailyWriting);
        }
      }
      commitCurrencyState(savedBalances, savedHistory);
      setDailyWriting(savedDailyWriting);
      setWritingStatus(wasCancelled
        ? `${studentNumber}번의 25고마 지급을 취소했습니다.`
        : `${studentNumber}번의 지급 기록을 찾지 못했습니다.`);
      return wasCancelled;
    } catch (error) {
      console.error('Failed to cancel daily writing reward.', error);
      setWritingStatus('지급을 취소하지 못했습니다.');
      return false;
    } finally {
      setRewardingWritingStudentNumber(null);
    }
  };

  const dailyWritingCompletedStudentNumbers = new Set<number>([
    ...dailyWriting.completedStudentNumbers,
    ...CURRENCY_STUDENT_NUMBERS.filter((studentNumber) => (
      dailyWriting.assignment
        ? hasDailyWritingReward(currencyHistory, studentNumber, dailyWriting.assignment.dateKey)
        : false
    )),
  ]);
  const dailyWritingAssignedDateKeys = [...new Set([
    ...getDailyWritingAssignedDateKeys(studentLife.letters),
    ...(dailyWriting.assignment ? [dailyWriting.assignment.dateKey] : []),
  ])].sort();

  const unreadTeacherLetterCount = getUnreadTeacherLetterCount(studentLife);
  const teacherMailConversations = TEACHER_MAIL_STUDENT_NUMBERS.map((studentNumber) => {
    const letters = getTeacherStudentConversation(studentLife, studentNumber);
    return {
      studentNumber,
      letters,
      latestLetter: letters.at(-1) ?? null,
      unreadCount: letters.filter((letter) => (
        letter.recipient === ALL_STUDENTS_LETTER_RECIPIENT && letter.readAt === null
      )).length,
    };
  });
  const teacherMailConversationsByNumber = new Map(
    teacherMailConversations.map((conversation) => [conversation.studentNumber, conversation]),
  );
  const sortedTeacherMailConversations = getTeacherConversationOrder(studentLife)
    .flatMap((studentNumber) => {
      const conversation = teacherMailConversationsByNumber.get(studentNumber);
      return conversation ? [conversation] : [];
    });
  const selectedTeacherConversation = teacherMailConversationsByNumber.get(selectedMailStudentNumber)?.letters ?? [];
  const selectedConversationUnreadIds = selectedTeacherConversation
    .filter((letter) => letter.recipient === ALL_STUDENTS_LETTER_RECIPIENT && letter.readAt === null)
    .map((letter) => letter.id);

  useEffect(() => {
    if (
      !isSettingsOpen
      || settingsPanel !== 'mail'
      || isStartingTeacherConversation
      || selectedConversationUnreadIds.length === 0
    ) return;
    void markTeacherLettersAsRead(selectedConversationUnreadIds);
  }, [isSettingsOpen, isStartingTeacherConversation, selectedConversationUnreadIds.join('|'), settingsPanel]);

  useEffect(() => {
    const firstActiveConversation = sortedTeacherMailConversations.find((conversation) => conversation.latestLetter !== null);
    if (
      !isSettingsOpen
      || settingsPanel !== 'mail'
      || isStartingTeacherConversation
      || mailEditVersionRef.current > 0
      || selectedTeacherConversation.length > 0
      || !firstActiveConversation
    ) return;
    setSelectedMailStudentNumber(firstActiveConversation.studentNumber);
    setMailRecipients([firstActiveConversation.studentNumber]);
  }, [
    sortedTeacherMailConversations[0]?.latestLetter?.id,
    isSettingsOpen,
    isStartingTeacherConversation,
    selectedTeacherConversation.length,
    settingsPanel,
  ]);

  useEffect(() => {
    if (!isSettingsOpen || settingsPanel !== 'mail' || isStartingTeacherConversation) return;
    mailConversationEndRef.current?.scrollIntoView({ block: 'end' });
  }, [isSettingsOpen, isStartingTeacherConversation, selectedMailStudentNumber, selectedTeacherConversation.length, settingsPanel]);

  const addFeaturedWriting = () => {
    const writing = createEmptyFeaturedWriting(crypto.randomUUID());
    setBookstoreSettings((current) => ({
      featuredWritings: [...current.featuredWritings, writing],
    }));
  };

  const updateFeaturedWriting = (
    writingId: string,
    change: (writing: FeaturedWriting) => FeaturedWriting,
  ) => {
    setBookstoreSettings((current) => ({
      featuredWritings: current.featuredWritings.map((writing) => (
        writing.id === writingId ? change(writing) : writing
      )),
    }));
  };

  const deleteFeaturedWriting = (writing: FeaturedWriting) => {
    const label = writing.title.trim() || '제목 없는 글';
    if (!window.confirm(`“${label}” 우수글을 삭제할까요?`)) return;
    setBookstoreSettings((current) => ({
      featuredWritings: current.featuredWritings.filter((entry) => entry.id !== writing.id),
    }));
  };

  const bookstoreSettingsPanel = (
    <SettingsPanelFrame
      label="우수글 진열대"
      status={(
        <>
          <h3 id="teacher-bookstore-title" className="section-title">우수글 진열대</h3>
          <SettingsStatusChip>{bookstoreSettings.featuredWritings.length}편</SettingsStatusChip>
        </>
      )}
      action={(
        <button type="button" className="settings-frame-primary" onClick={addFeaturedWriting}>
          <Plus size={18} aria-hidden="true" />
          우수글 추가
        </button>
      )}
    >
    <section
      className="settings-card teacher-bookstore-settings rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 md:p-5"
      aria-labelledby="teacher-bookstore-title"
      onFocusCapture={() => {
        isEditingBookstoreRef.current = true;
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          isEditingBookstoreRef.current = false;
        }
      }}
    >
      {bookstoreSettings.featuredWritings.length > 0 ? (
        <div className="teacher-featured-writing-list">
          {bookstoreSettings.featuredWritings.map((writing, index) => {
            const canPublish = writing.title.trim().length > 0 && writing.content.trim().length > 0;
            return (
              <article key={writing.id} className="teacher-featured-writing-card">
                <div className="teacher-featured-writing-toolbar">
                  <strong>진열 {index + 1}</strong>
                  <div>
                    <button
                      type="button"
                      onClick={() => setBookstoreSettings((current) => ({
                        featuredWritings: moveFeaturedWriting(current.featuredWritings, writing.id, -1),
                      }))}
                      disabled={index === 0}
                      aria-label={`${writing.title || '제목 없는 글'} 위로 이동`}
                    >
                      <ArrowUp size={17} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookstoreSettings((current) => ({
                        featuredWritings: moveFeaturedWriting(current.featuredWritings, writing.id, 1),
                      }))}
                      disabled={index === bookstoreSettings.featuredWritings.length - 1}
                      aria-label={`${writing.title || '제목 없는 글'} 아래로 이동`}
                    >
                      <ArrowDown size={17} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="teacher-featured-writing-delete"
                      onClick={() => deleteFeaturedWriting(writing)}
                      aria-label={`${writing.title || '제목 없는 글'} 삭제`}
                    >
                      <Trash2 size={17} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="teacher-featured-writing-fields">
                  <label className="teacher-featured-writing-wide">
                    <span>제목</span>
                    <input
                      value={writing.title}
                      maxLength={80}
                      onChange={(event) => updateFeaturedWriting(writing.id, (current) => ({ ...current, title: event.target.value }))}
                      placeholder="예: 우리 반의 봄"
                    />
                  </label>
                  <label className="teacher-featured-writing-wide">
                    <span>본문</span>
                    <textarea
                      value={writing.content}
                      maxLength={10_000}
                      rows={2}
                      onChange={(event) => updateFeaturedWriting(writing.id, (current) => ({ ...current, content: event.target.value }))}
                      placeholder="학생에게 보여 줄 글을 입력하세요"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  className={`teacher-featured-writing-publish${writing.isPublished ? ' is-published' : ''}`}
                  onClick={() => updateFeaturedWriting(writing.id, (current) => ({
                    ...current,
                    isPublished: !current.isPublished,
                  }))}
                  disabled={!canPublish && !writing.isPublished}
                  aria-pressed={writing.isPublished}
                >
                  <span aria-hidden="true" />
                  {writing.isPublished ? '학생에게 공개 중' : canPublish ? '비공개 · 눌러서 공개' : '제목과 본문을 입력해 주세요'}
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="teacher-bookstore-empty">
          <BookOpen aria-hidden="true" />
          <strong>등록된 우수글이 없습니다.</strong>
          <p>‘우수글 추가’를 눌러 첫 글을 진열해 보세요.</p>
        </div>
      )}
    </section>
    </SettingsPanelFrame>
  );

  const assignedStudentByProfile = new Map(
    Object.entries(studentLife.failureProfileAssignments).map(([studentNumber, profileImage]) => (
      [profileImage, Number(studentNumber)] as const
    )),
  );
  const teacherAvailableProfiles = FAILURE_PROFILE_OPTIONS.filter((profile) => (
    !assignedStudentByProfile.has(profile.imageSrc)
  ));
  const teacherUsedProfiles = FAILURE_PROFILE_OPTIONS.filter((profile) => (
    assignedStudentByProfile.has(profile.imageSrc)
  ));
  const teacherStudentCharacterRoster = getStudentCharacterRoster();

  const shopSettingsPanel = (
    <SettingsPanelFrame
      label="기타 설정"
      className="teacher-shop-hub"
      status={(
        <>
          <nav className="teacher-shop-tabs" aria-label="기타 세부 설정" role="tablist">
            <button type="button" role="tab" id="teacher-shop-tab-items" aria-controls="teacher-shop-panel-items" aria-selected={teacherShopTab === 'items'} className={teacherShopTab === 'items' ? 'is-active' : ''} onClick={() => setTeacherShopTab('items')}><Users aria-hidden="true" /><span>프로필</span></button>
            <button type="button" role="tab" id="teacher-shop-tab-skins" aria-controls="teacher-shop-panel-skins" aria-selected={teacherShopTab === 'skins'} className={teacherShopTab === 'skins' ? 'is-active' : ''} onClick={() => setTeacherShopTab('skins')}><Gamepad2 aria-hidden="true" /><span>고마 스킨 뽑기</span></button>
            <button type="button" role="tab" id="teacher-shop-tab-houses" aria-controls="teacher-shop-panel-houses" aria-selected={teacherShopTab === 'houses'} className={teacherShopTab === 'houses' ? 'is-active' : ''} onClick={() => setTeacherShopTab('houses')}><Hammer aria-hidden="true" /><span>집</span></button>
            <button type="button" role="tab" id="teacher-shop-tab-characters" aria-controls="teacher-shop-panel-characters" aria-selected={teacherShopTab === 'characters'} className={teacherShopTab === 'characters' ? 'is-active' : ''} onClick={() => setTeacherShopTab('characters')}><PersonStanding aria-hidden="true" /><span>캐릭터</span></button>
          </nav>
          <SettingsStatusChip>
            {teacherShopTab === 'items'
              ? `사용 중 ${teacherUsedProfiles.length} / ${teacherAvailableProfiles.length + teacherUsedProfiles.length}`
              : teacherShopTab === 'skins'
                ? `${teacherVisibleCharacterPrizes.length}종`
                : teacherShopTab === 'houses'
                  ? `${STUDENT_HOUSE_DESIGNS.length}채`
                  : '1~23번'}
          </SettingsStatusChip>
        </>
      )}
    >

      {teacherShopTab === 'items' ? (
        <section id="teacher-shop-panel-items" role="tabpanel" aria-labelledby="teacher-shop-tab-items" className="settings-card teacher-shop-collection teacher-shop-profiles rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 md:p-5">
          <div className="teacher-shop-profile-groups">
            <section aria-labelledby="teacher-profile-available-title">
              <header>
                <h4 id="teacher-profile-available-title">사용 가능</h4>
                <span>{teacherAvailableProfiles.length}개</span>
              </header>
              <div className="teacher-shop-profile-grid">
                {teacherAvailableProfiles.map((profile) => (
                  <article key={profile.id} data-status="available">
                    <img src={profile.imageSrc} alt="" width={192} height={192} loading="lazy" decoding="async" />
                    <div><strong>{profile.label}</strong><span>사용 가능</span></div>
                  </article>
                ))}
              </div>
            </section>
            <section aria-labelledby="teacher-profile-used-title">
              <header>
                <h4 id="teacher-profile-used-title">사용 중</h4>
                <span>{teacherUsedProfiles.length}개</span>
              </header>
              <div className="teacher-shop-profile-grid">
                {teacherUsedProfiles.map((profile) => (
                  <article key={profile.id} data-status="used">
                    <img src={profile.imageSrc} alt="" width={192} height={192} loading="lazy" decoding="async" />
                    <div><strong>{profile.label}</strong><span>{assignedStudentByProfile.get(profile.imageSrc)}번 사용 중</span></div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </section>
      ) : null}

      {teacherShopTab === 'skins' ? (
        <section id="teacher-shop-panel-skins" role="tabpanel" aria-labelledby="teacher-shop-tab-skins" className="settings-card teacher-shop-collection teacher-shop-skins rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 md:p-5">
          <div className="teacher-shop-skin-list">
            {teacherVisibleCharacterPrizes.map((character) => (
              <article key={character.id}>
                <img src={getDisplayImageSrc(character.imageSrc)} alt="" width={192} height={192} loading="lazy" />
                <span>{character.name}</span>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {teacherShopTab === 'houses' ? (
        <section id="teacher-shop-panel-houses" role="tabpanel" aria-labelledby="teacher-shop-tab-houses" className="settings-card teacher-shop-collection teacher-shop-houses rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 md:p-5">
          <div className="teacher-shop-house-list">
            {orderTeacherHouseShopCatalog().map((house) => (
              <article key={house.id}>
                {'creatorStudentNumber' in house ? <span className="teacher-house-creator-badge" aria-label={`제작자 ${house.creatorStudentNumber}번`}>{house.creatorStudentNumber}번</span> : null}
                <img src={getDisplayImageSrc(house.imageSrc)} alt="" loading="lazy" />
                <div><strong>{house.name}</strong><span>{house.price} 고마</span></div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {teacherShopTab === 'characters' ? (
        <section id="teacher-shop-panel-characters" role="tabpanel" aria-labelledby="teacher-shop-tab-characters" className="settings-card teacher-shop-collection teacher-shop-characters rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 md:p-5">
          <div className="teacher-shop-character-grid">
            {teacherStudentCharacterRoster.map(({ studentNumber, characters }) => (
              <article key={studentNumber} data-empty={characters.length === 0 ? 'true' : undefined} aria-label={`${studentNumber}번 캐릭터 ${characters.length}개`}>
                <strong>{studentNumber}번</strong>
                {(characters.length > 0 ? characters : [null]).map((character) => {
                  const speech = character?.speech ?? null;
                  return (
                    <div className="teacher-shop-character-entry" key={character?.id ?? 'empty'}>
                      <div className="teacher-shop-character-stage" data-dual-speech={character?.speechBubbles ? true : undefined}>
                        {character?.speechBubbles?.map((bubble) => (
                          <span className="teacher-shop-character-bubble" key={bubble.text} style={{ left: bubble.left, top: bubble.top }}>{bubble.text}</span>
                        ))}
                        {character
                          ? <img src={getDisplayImageSrc(!character.speech && character.speechImageSrc ? character.speechImageSrc : character.imageSrc)} alt={!character.speech && character.speechImageAlt ? character.speechImageAlt : character.alt} width={192} height={192} loading="lazy" decoding="async" />
                          : <span className="teacher-shop-character-placeholder">캐릭터 대기</span>}
                      </div>
                      {!character?.speechBubbles && (speech !== null || !character?.speechImageSrc) ? <p className="teacher-shop-character-message" data-empty={speech === null ? 'true' : undefined}>
                        {speech ? <q>{speech}</q> : <span>멘트 대기</span>}
                      </p> : null}
                    </div>
                  );
                })}
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </SettingsPanelFrame>
  );

  const investmentSettings = normalizeStudentInvestmentSettings(studentStockMarket.settings);
  const updateInvestmentSetting = (
    key: 'minimumAmount' | 'maximumAmount' | 'rounding',
    value: number | StudentInvestmentRounding,
  ) => setStudentStockMarket((current) => updateStudentInvestmentSettings(current, { ...investmentSettings, [key]: value }));
  const investmentReturnPercentOptions = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50] as const;
  const formatInvestmentPercent = (percent: number) => `${percent > 0 ? '+' : ''}${percent}%`;
  const stockMarketWeekDateKeys = getInvestmentWeekDateKeys(stockMarketDateKey);
  const selectedStockMarketWeekday = stockMarketWeekDateKeys.includes(stockMarketDateKey)
    ? stockMarketDateKey
    : stockMarketWeekDateKeys[4];
  const stockMarketWeekdayLabels = ['월', '화', '수', '목', '금'] as const;
  const stockMarketWeekLabel = getStockMarketWeekLabel(stockMarketDateKey, getKoreanLocalDateKey());
  const formatStockMarketDate = (dateKey: string) => {
    const date = new Date(`${dateKey}T12:00:00Z`);
    return `${date.getUTCMonth() + 1}.${date.getUTCDate()}`;
  };
  const shiftStockMarketWeek = (dayOffset: number) => {
    const nextDate = new Date(`${stockMarketWeekDateKeys[0]}T12:00:00Z`);
    nextDate.setUTCDate(nextDate.getUTCDate() + dayOffset);
    setStockMarketDateKey(nextDate.toISOString().slice(0, 10));
  };
  const updateStockMarketWeekDraft = (
    dateKey: string,
    stockId: StudentStockId,
    patch: Partial<StockMarketDraft>,
  ) => {
    setStockMarketSaveStatus('');
    setStockMarketWeekDrafts((current) => {
      const existingDraft = current[dateKey]?.[stockId] ?? { returnPercent: '', comment: '' };
      return {
        ...current,
        [dateKey]: {
          ...current[dateKey],
          [stockId]: { ...existingDraft, ...patch },
        },
      };
    });
  };
  const saveStockMarketWeek = () => {
    const entries = stockMarketWeekDateKeys.flatMap((dateKey) => STUDENT_STOCKS.flatMap((stock) => {
      const draft = stockMarketWeekDrafts[dateKey]?.[stock.id];
      const returnPercent = draft?.returnPercent;
      if (returnPercent === undefined || returnPercent === '') return [];
      return [{ dateKey, stockId: stock.id, draft: { ...draft, returnPercent } }];
    }));
    if (entries.length === 0) {
      setStockMarketSaveStatus('등록할 등락을 먼저 선택해 주세요.');
      return;
    }
    setStudentStockMarket((current) => entries.reduce<StudentStockMarket>((market, { dateKey, stockId, draft }) => (
      upsertStudentStockMarketEntry(market, stockId, {
        dateKey,
        ...(draft.returnPercent === 'closed'
          ? { stage: 'flat' as const, isClosed: true }
          : { stage: getInvestmentStageFromPercent(draft.returnPercent), returnPercent: draft.returnPercent }),
        comment: draft.comment,
      })
    ), current));
    setStockMarketSaveStatus(`선택한 주 등락·휴장 ${entries.length}개를 반영했습니다.`);
  };

  const stockSettingsPanel = (
    <SettingsPanelFrame
      label="증권 설정"
      className="settings-card teacher-stock-settings"
      status={(
          <nav className="teacher-stock-tabs" role="tablist" aria-label="증권 세부 설정">
            {([
              { id: 'week', label: '주간 등락' },
              { id: 'import', label: '일괄 등록' },
              { id: 'rules', label: '운영 규칙' },
              { id: 'students', label: '투자 현황' },
            ] as const).map((tab, index, tabs) => (
              <button key={tab.id} type="button" role="tab" id={`teacher-stock-tab-${tab.id}`} aria-controls={`teacher-stock-panel-${tab.id}`} aria-selected={stockSettingsTab === tab.id} tabIndex={stockSettingsTab === tab.id ? 0 : -1} onClick={() => setStockSettingsTab(tab.id)} onKeyDown={(event) => {
                const nextIndex = event.key === 'ArrowRight' ? (index + 1) % tabs.length
                  : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
                  : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
                if (nextIndex === null) return;
                event.preventDefault();
                setStockSettingsTab(tabs[nextIndex].id);
                event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`#teacher-stock-tab-${tabs[nextIndex].id}`)?.focus();
              }}>{tab.label}</button>
            ))}
          </nav>
      )}
      action={stockSettingsTab === 'week' ? (
        <button type="button" className="settings-frame-primary" title="미등록 항목을 제외한 등락·휴장·이유 저장" onClick={saveStockMarketWeek}>선택한 주 저장</button>
      ) : undefined}
    >
      <div className="teacher-stock-week">
        {stockSettingsTab === 'week' || stockSettingsTab === 'import' ? <header>
          <div>
            <h3>{stockSettingsTab === 'week' ? '주간 등락' : '주간 일괄 등록'}</h3>
            <span>{formatStockMarketDate(stockMarketWeekDateKeys[0])} ~ {formatStockMarketDate(stockMarketWeekDateKeys[4])}</span>
            {stockSettingsTab === 'week' ? <span className="teacher-stock-empty-legend">— 미등록</span> : null}
          </div>
          <div className="teacher-stock-week-actions">
            <div className="teacher-stock-week-navigation" role="group" aria-label="주 이동">
              <button type="button" onClick={() => shiftStockMarketWeek(-7)} aria-label="이전 주"><ChevronLeft size={18} /></button>
              <button type="button" aria-label={`${stockMarketWeekLabel}, 이번 주로 이동`} onClick={() => setStockMarketDateKey(getKoreanLocalDateKey())}>{stockMarketWeekLabel}</button>
              <button type="button" onClick={() => shiftStockMarketWeek(7)} aria-label="다음 주"><ChevronRight size={18} /></button>
            </div>
            <label className="teacher-stock-week-date"><span className="sr-only">포함 날짜</span><input type="date" value={stockMarketDateKey} onChange={(event) => { if (event.target.value) setStockMarketDateKey(event.target.value); }} /></label>
          </div>
        </header> : null}
        <div className="teacher-stock-tab-panel" id="teacher-stock-panel-week" role="tabpanel" aria-labelledby="teacher-stock-tab-week" hidden={stockSettingsTab !== 'week'} tabIndex={0}>
          <div className="teacher-stock-week-table" role="table" aria-label="선택한 주 종목별 등락 편집표">
            <div className="teacher-stock-week-row is-heading" role="row">
              <strong role="columnheader">종목</strong>
              {stockMarketWeekDateKeys.map((dateKey, index) => (
                <div key={dateKey} role="columnheader">
                  <button type="button" aria-pressed={dateKey === selectedStockMarketWeekday} title={`${formatStockMarketDate(dateKey)} 등락 이유 편집`} className={dateKey === selectedStockMarketWeekday ? 'is-selected' : ''} onClick={() => setStockMarketDateKey(dateKey)}>
                    <span>{stockMarketWeekdayLabels[index]}</span><b>{formatStockMarketDate(dateKey)}</b>
                  </button>
                </div>
              ))}
            </div>
            {STUDENT_STOCKS.map((stock) => (
              <div key={stock.id} className="teacher-stock-week-row" role="row">
                <div className="teacher-stock-week-name" role="rowheader"><span aria-hidden="true">{stock.emoji}</span><strong>{stock.name}</strong></div>
                {stockMarketWeekDateKeys.map((dateKey) => {
                  const draft = stockMarketWeekDrafts[dateKey]?.[stock.id];
                  const percent = draft?.returnPercent ?? '';
                  return (
                    <label key={dateKey} role="cell" className={`${percent === '' ? 'is-empty' : percent === 'closed' ? 'is-flat' : percent > 0 ? 'is-up' : percent < 0 ? 'is-down' : 'is-flat'}${dateKey === selectedStockMarketWeekday ? ' is-selected-day' : ''}`}>
                      <select aria-label={`${dateKey} ${stock.name} 수익률`} value={percent} onChange={(event) => updateStockMarketWeekDraft(dateKey, stock.id, { returnPercent: event.target.value === '' ? '' : event.target.value === 'closed' ? 'closed' : Number(event.target.value) })}>
                        <option value="" aria-label="미등록">—</option>
                        <option value="closed">휴장</option>
                        {investmentReturnPercentOptions.map((optionPercent) => <option key={optionPercent} value={optionPercent}>{formatInvestmentPercent(optionPercent)}</option>)}
                      </select>
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
          <section className="teacher-stock-comments" aria-labelledby="teacher-stock-comments-title">
            <header><h4 id="teacher-stock-comments-title">{stockMarketWeekdayLabels[stockMarketWeekDateKeys.indexOf(selectedStockMarketWeekday)]} {formatStockMarketDate(selectedStockMarketWeekday)} 등락 이유</h4><span>선택 · 120자</span></header>
            <div>
              {STUDENT_STOCKS.map((stock) => (
                <label key={stock.id}><span>{stock.emoji} {stock.name}</span><input aria-label={`${selectedStockMarketWeekday} ${stock.name} 등락 이유`} maxLength={120} value={stockMarketWeekDrafts[selectedStockMarketWeekday]?.[stock.id]?.comment ?? ''} onChange={(event) => updateStockMarketWeekDraft(selectedStockMarketWeekday, stock.id, { comment: event.target.value })} placeholder="이유 (선택)" /></label>
              ))}
            </div>
          </section>
          <p className="teacher-stock-save-status" role="status">{stockMarketSaveStatus}</p>
        </div>
        <div className="teacher-stock-tab-panel" id="teacher-stock-panel-import" role="tabpanel" aria-labelledby="teacher-stock-tab-import" hidden={stockSettingsTab !== 'import'} tabIndex={0}>
          <TeacherStockWeekImport
            dateKey={stockMarketWeekStartDateKey}
            market={studentStockMarket}
            readOnly={isReadOnlyDataMode}
            onRegister={entries => setStudentStockMarket(current => applyStockMarketWeekImport(current, entries))}
          />
        </div>
        <div className="teacher-stock-tab-panel" id="teacher-stock-panel-rules" role="tabpanel" aria-labelledby="teacher-stock-tab-rules" hidden={stockSettingsTab !== 'rules'} tabIndex={0}>
          <div className="teacher-stock-options">
            <section className="teacher-investment-controls" aria-labelledby="teacher-investment-rules-title">
              <header><h4 id="teacher-investment-rules-title">투자 운영 규칙</h4></header>
              <div className="teacher-investment-rules">
                <label><span>최소 투자</span><div><input type="number" min="1" value={investmentSettings.minimumAmount} onChange={(event) => updateInvestmentSetting('minimumAmount', Number(event.target.value))} /><b>고마</b></div></label>
                <label><span>최대 투자</span><div><input type="number" min={investmentSettings.minimumAmount} value={investmentSettings.maximumAmount} onChange={(event) => updateInvestmentSetting('maximumAmount', Number(event.target.value))} /><b>고마</b></div></label>
                <label><span>소수점 계산</span><select value={investmentSettings.rounding} onChange={(event) => updateInvestmentSetting('rounding', event.target.value as StudentInvestmentRounding)}><option value="round">반올림</option><option value="floor">버림</option><option value="ceil">올림</option></select></label>
              </div>
            </section>
            <section className="teacher-return-guide" aria-labelledby="teacher-return-guide-title">
              <header><h4 id="teacher-return-guide-title">학생에게 보이는 말</h4></header>
              <div>
                {[-40, -10, 0, 10, 40].map((percent) => {
                  const presentation = getInvestmentStagePresentation(getInvestmentStageFromPercent(percent));
                  const range = percent === -40 ? '-50% ~ -30%' : percent === -10 ? '-20% ~ -10%' : percent === 0 ? '0%' : percent === 10 ? '+10% ~ +20%' : '+30% ~ +50%';
                  return <p key={percent} className={percent > 0 ? 'is-up' : percent < 0 ? 'is-down' : 'is-flat'}><b>{range}</b><span>{presentation.symbol} {presentation.studentLabel}</span></p>;
                })}
              </div>
            </section>
          </div>
        </div>
        <div className="teacher-stock-tab-panel" id="teacher-stock-panel-students" role="tabpanel" aria-labelledby="teacher-stock-tab-students" hidden={stockSettingsTab !== 'students'} tabIndex={0}>
          <TeacherInvestmentStatus states={studentEconomyStates} market={studentStockMarket} dateKey={getKoreanLocalDateKey()} />
        </div>
      </div>
    </SettingsPanelFrame>
  );

  const mailSenderStamp = mailSender === '목수 고키리' ? HOUSE_MAIL_STAMP
    : mailSender === '은행원 돝돝' ? '/mail-bank-dol-dol.png'
    : mailSender === '아기고마' ? CLASS_DONATION_MAIL_IMAGE_SOURCE
    : mailSender === '밥집 아주머니 가히' ? DAILY_WRITING_STAMP_IMAGE_SOURCE
    : mailSender === STOCK_MAIL_SENDER ? STOCK_MAIL_STAMP
    : '/(편지용) 선생님.png';

  const mailSettingsPanel = (
    <SettingsPanelFrame
      label="편지"
      className="settings-frame-fill"
      status={(
        <>
          <h3 className="section-title">대화</h3>
          {unreadTeacherLetterCount > 0 ? <SettingsStatusChip tone="urgent">새 편지 {unreadTeacherLetterCount}개</SettingsStatusChip> : null}
        </>
      )}
      action={(
        <button type="button" className="settings-frame-primary" disabled={isMailSending} onClick={() => {
          mailEditVersionRef.current++;
          setIsStartingTeacherConversation(true);
          setMailTitle('');
          setMailContent('');
          setMailStatus('');
        }}>
          <Plus size={18} aria-hidden="true" />새 편지
        </button>
      )}
    >
    <div className="teacher-mail-settings">
      <aside className="teacher-mail-inbox">
        <nav className="teacher-mail-list" aria-label="학생별 편지 대화 목록">
          {sortedTeacherMailConversations.map(({ studentNumber, latestLetter, unreadCount }) => (
            <button
              key={studentNumber}
              type="button"
              className={`${!isStartingTeacherConversation && studentNumber === selectedMailStudentNumber ? 'is-selected' : ''}${unreadCount > 0 ? ' is-unread' : ''}`}
              aria-pressed={!isStartingTeacherConversation && studentNumber === selectedMailStudentNumber}
              aria-label={`${formatStudentNumberLabel(studentNumber)}와의 대화${unreadCount > 0 ? `, 새 편지 ${unreadCount}개` : ''}`}
              onClick={() => {
                setSelectedMailStudentNumber(studentNumber);
                mailEditVersionRef.current++;
                setMailRecipients([studentNumber]);
                setIsStartingTeacherConversation(false);
                setMailStatus('');
              }}
            >
              <span className="teacher-mail-thread-copy">
                <strong>{`${formatStudentNumberLabel(studentNumber)} 학생`}</strong>
                {latestLetter ? <span>{`${latestLetter.recipient === ALL_STUDENTS_LETTER_RECIPIENT ? '' : '나: '}${latestLetter.content}`}</span> : null}
              </span>
              <span className="teacher-mail-thread-tail">
                {latestLetter ? <time dateTime={latestLetter.createdAt}>{formatTeacherThreadDate(latestLetter.createdAt)}</time> : null}
                {unreadCount > 0 ? <span className="teacher-mail-list-new">{unreadCount}</span> : null}
              </span>
            </button>
          ))}
        </nav>
      </aside>

      <div className={`teacher-mail-chat${isStartingTeacherConversation ? ' is-composing' : ''}`}>
        <header className="teacher-mail-chat-header">
          <div><h3>{isStartingTeacherConversation ? '새 편지' : `${formatStudentNumberLabel(selectedMailStudentNumber)} 학생`}</h3></div>
          <label className="teacher-mail-new-recipient teacher-mail-sender">
            <span className="teacher-mail-sender-stamp" data-teacher={mailSender === '선생님' ? 'true' : undefined} role="img" aria-label={`${mailSender} 우표`}>
              <img src={getDisplayImageSrc(mailSenderStamp)} alt="" draggable={false} />
            </span>
            <span>보내는 사람</span>
            <select aria-label="보내는 사람" value={mailSender} disabled={isMailSending} onChange={event => { mailEditVersionRef.current++; setMailSender(event.target.value); }}>
              {TEACHER_MAIL_SENDERS.map(sender => <option key={sender} value={sender}>{sender}</option>)}
            </select>
          </label>
        </header>
        <div className={`teacher-mail-chat-log${isStartingTeacherConversation ? ' is-new' : ''}`} role="log" aria-label={isStartingTeacherConversation ? '새 편지 작성' : `${formatStudentNumberLabel(selectedMailStudentNumber)} 학생과 주고받은 편지`} aria-live="polite">
          {isStartingTeacherConversation ? (
            <TeacherMailRecipientPicker recipients={mailRecipients} isSending={isMailSending} onChange={(recipients) => {
              mailEditVersionRef.current++;
              setMailRecipients(recipients);
              setMailStatus('');
            }} />
          ) : selectedTeacherConversation.length === 0 ? (
            <div className="teacher-mail-chat-empty">
              <Mail size={30} aria-hidden="true" />
              <strong>첫 편지를 보내 보세요.</strong>
            </div>
          ) : selectedTeacherConversation.map((letter) => {
            const isIncoming = letter.recipient === ALL_STUDENTS_LETTER_RECIPIENT;
            return (
              <article key={letter.id} className={`teacher-mail-chat-message ${isIncoming ? 'is-incoming' : 'is-outgoing'}`} aria-label={isIncoming ? '학생이 보낸 편지' : '내가 보낸 편지'}>
                {!isIncoming && letter.senderLabel !== '선생님' ? <span>{letter.senderLabel}</span> : null}
                {letter.title ? <h4>{letter.title}</h4> : null}
                <p>{letter.content}</p>
                <time dateTime={letter.createdAt}>{formatTeacherLetterDate(letter.createdAt)}</time>
                <button type="button" className="teacher-mail-delete-button" title="편지 삭제" aria-label={`${letter.title || '편지'} 삭제`} disabled={isMailDeleting} onClick={() => void deleteTeacherLetter(letter.id)}>
                  <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </article>
            );
          })}
          <div ref={mailConversationEndRef} aria-hidden="true" />
        </div>

        <div className="teacher-mail-composer">
          <label className="teacher-mail-compose-subject">
            <span className="sr-only">제목</span>
            <input value={mailTitle} maxLength={40} onChange={(event) => { mailEditVersionRef.current++; setMailTitle(event.target.value); }} placeholder="제목 추가 (선택)" />
          </label>
          <label className="teacher-mail-compose-message">
            <span className="sr-only">편지 내용</span>
            <textarea value={mailContent} maxLength={300} onChange={(event) => { mailEditVersionRef.current++; setMailContent(event.target.value); }} placeholder={mailRecipients.length === 1 ? `${formatStudentNumberLabel(mailRecipients[0])} 학생에게 전할 내용` : '선택한 학생들에게 전할 내용'} />
          </label>
          <div className="teacher-mail-compose-actions">
            <span role="status">{mailStatus}</span>
            <button type="button" onClick={() => void sendTeacherLetter()} disabled={isMailSending || mailContent.trim().length === 0 || mailRecipients.length === 0}>
              <Send size={18} aria-hidden="true" /><StableLabel busy={isMailSending} busyLabel="보내는 중" label={mailRecipients.length > 1 ? `${mailRecipients.length}명에게 보내기` : '보내기'} />
            </button>
          </div>
        </div>
      </div>
    </div>
    </SettingsPanelFrame>
  );

  const writingSettingsPanel = (
    <TeacherWritingSettings
      assignment={dailyWriting.assignment}
      assignedDateKeys={dailyWritingAssignedDateKeys}
      completedStudentNumbers={dailyWritingCompletedStudentNumbers}
      isPublishing={isWritingPublishing}
      rewardingStudentNumber={rewardingWritingStudentNumber}
      status={writingStatus}
      onPublish={publishDailyWriting}
      onReward={rewardDailyWritingStudent}
      onCancelReward={cancelDailyWritingStudentReward}
    />
  );

  const todayEmotionRecordedCount = Array.from({ length: 23 }, (_, index) => index + 1)
    .filter((number) => getTodayStudentEmotionEntry(studentEmotionHistory, number)).length;
  const emotionSettingsPanel = (
    <SettingsPanelFrame
      label="감정"
      status={(
        <>
          <h3 className="section-title">오늘 감정</h3>
          <SettingsStatusChip tone={todayEmotionRecordedCount === 23 ? 'accent' : 'neutral'}>기록 {todayEmotionRecordedCount} / 23</SettingsStatusChip>
        </>
      )}
    >
    <section className="emotion-status-settings settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)] md:p-5" aria-label="학생별 오늘 감정">
      <div className="emotion-status-layout">
        <div className="emotion-status-student-grid">
          {Array.from({ length: 23 }, (_, index) => index + 1).map((number) => {
            const entry = getTodayStudentEmotionEntry(studentEmotionHistory, number);
            const emotion = getStudentEmotion(entry?.emotionId);
            return (
              <button
                key={number}
                type="button"
                className="emotion-status-student"
                aria-label={`${number}번 ${emotion?.label ?? '미기록'}`}
                aria-pressed={selectedEmotionStudentNumber === number}
                title={`${number}번 ${emotion?.label ?? '미기록'}`}
                onClick={() => {
                  const entries = getStudentEmotionEntries(studentEmotionHistory, number);
                  const dateKey = entries[0]?.dateKey ?? getKoreanLocalDateKey();
                  const date = getEmotionCalendarDate(dateKey);
                  setSelectedEmotionStudentNumber(number);
                  setEmotionCalendarMonth(new Date(date.getFullYear(), date.getMonth(), 1));
                  setSelectedEmotionHistoryDateKey(dateKey);
                }}
              >
                <strong>{number}</strong>
                {emotion ? <StudentEmotionOrbVisual emotion={emotion} compact /> : <span className="emotion-status-empty-orb" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <div className="student-emotion-calendar-layout" aria-label={`${selectedEmotionStudentNumber}번 감정 기록`}>
          <section className="student-emotion-calendar" aria-label={`${emotionCalendarMonthFormatter.format(emotionCalendarMonth)} ${selectedEmotionStudentNumber}번 감정 기록`}>
            <header className="student-emotion-calendar-header">
              <button
                type="button"
                className="student-emotion-calendar-nav"
                aria-label="이전 달"
                title="이전 달"
                onClick={() => {
                  setEmotionCalendarMonth((previous) => new Date(previous.getFullYear(), previous.getMonth() - 1, 1));
                  setSelectedEmotionHistoryDateKey('');
                }}
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <h3>{emotionCalendarMonthFormatter.format(emotionCalendarMonth)}</h3>
              <button
                type="button"
                className="student-emotion-calendar-nav"
                aria-label="다음 달"
                title="다음 달"
                onClick={() => {
                  setEmotionCalendarMonth((previous) => new Date(previous.getFullYear(), previous.getMonth() + 1, 1));
                  setSelectedEmotionHistoryDateKey('');
                }}
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </header>
            <div className="student-emotion-calendar-weekdays" aria-hidden="true">
              {EMOTION_CALENDAR_WEEKDAYS.map((weekday, index) => (
                <span key={weekday} data-weekday={index}>{weekday}</span>
              ))}
            </div>
            <div className="student-emotion-calendar-grid" role="grid" aria-label="감정 기록 날짜">
              {emotionCalendarDays.map((day) => {
                const entry = selectedStudentEmotionByDate.get(day.dateKey);
                const emotion = getStudentEmotion(entry?.emotionId);
                const isSelected = day.dateKey === selectedEmotionHistoryDateKey;
                const isToday = day.dateKey === emotionTodayKey;
                return (
                  <div
                    key={day.dateKey}
                    role="gridcell"
                    aria-selected={isSelected}
                    className={`student-emotion-calendar-cell${day.isCurrentMonth ? '' : ' is-adjacent'}${isSelected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
                    data-emotion-zone={emotion?.zone}
                    data-weekday={day.date.getDay()}
                  >
                    <button
                      type="button"
                      aria-label={`${emotionCalendarDateFormatter.format(day.date)}${emotion ? `, ${emotion.label}` : ', 기록 없음'}`}
                      onClick={() => {
                        setSelectedEmotionHistoryDateKey(day.dateKey);
                        if (!day.isCurrentMonth) {
                          setEmotionCalendarMonth(new Date(day.date.getFullYear(), day.date.getMonth(), 1));
                        }
                      }}
                    >
                      <span className="student-emotion-calendar-day-heading">
                        <span className="student-emotion-calendar-day-number">{day.date.getDate()}</span>
                        {isToday && day.isCurrentMonth ? <span className="student-emotion-calendar-today-badge">오늘</span> : null}
                      </span>
                      {emotion ? <span className="student-emotion-calendar-record">
                        <StudentEmotionOrbVisual emotion={emotion} compact />
                        <span>{emotion.label}</span>
                      </span> : null}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
          <div className="student-emotion-calendar-sidebar">
            <aside className="student-emotion-calendar-detail" data-emotion-zone={selectedEmotionHistory?.zone} aria-live="polite">
              {selectedEmotionHistoryEntry && selectedEmotionHistory ? (
                <>
                  <div className="student-emotion-calendar-detail-heading">
                    <span>{emotionCalendarDateFormatter.format(getEmotionCalendarDate(selectedEmotionHistoryEntry.dateKey))}</span>
                    <strong>{selectedEmotionStudentNumber}번 기록</strong>
                  </div>
                  <div className="student-emotion-calendar-detail-emotion">
                    <StudentEmotionOrbVisual emotion={selectedEmotionHistory} />
                    <strong>{selectedEmotionHistory.label}</strong>
                  </div>
                  <div className="student-emotion-calendar-notes">
                    <p><strong>어떤 일이 있었나요?</strong><span>{selectedEmotionHistoryEntry.comment}</span></p>
                    {selectedEmotionHistoryEntry.selfMessage ? <p><strong>나에게 해주는 한 마디</strong><span>{selectedEmotionHistoryEntry.selfMessage}</span></p> : null}
                  </div>
                </>
              ) : (
                <div className="student-emotion-calendar-detail-empty">
                  <CalendarDays size={24} aria-hidden="true" />
                  <strong>{selectedEmotionHistoryDateKey ? '이날은 기록이 없어요' : '날짜를 선택해 주세요'}</strong>
                  <span>감정을 기록한 날짜를 선택해 주세요.</span>
                </div>
              )}
            </aside>
            <section className="student-emotion-monthly-summary" aria-labelledby="emotion-monthly-summary-title">
              <header>
                <div>
                  <span>{emotionCalendarMonthFormatter.format(emotionCalendarMonth)}</span>
                  <h3 id="emotion-monthly-summary-title">월간 감정색</h3>
                </div>
                <strong>{selectedEmotionMonthlyTotal}일</strong>
              </header>
              <div className="student-emotion-monthly-bar" aria-hidden="true">
                {STUDENT_EMOTION_ZONES.map((zone) => selectedEmotionMonthlyZoneCounts[zone.id] > 0 ? (
                  <span
                    key={zone.id}
                    data-zone={zone.id}
                    style={{ flexGrow: selectedEmotionMonthlyZoneCounts[zone.id] }}
                  />
                ) : null)}
              </div>
              <ul>
                {STUDENT_EMOTION_ZONES.map((zone) => (
                  <li key={zone.id} data-zone={zone.id}>
                    <span aria-hidden="true" />
                    <strong>{zone.label.replace(' 영역', '')}</strong>
                    <b>{selectedEmotionMonthlyZoneCounts[zone.id]}</b>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </section>
    </SettingsPanelFrame>
  );

  const retryTeacherSettingsSave = async () => {
    if (teacherSettingsSavingRef.current) return;
    initialSettingsLoadRef.current?.cancel();
    teacherSettingsSavingRef.current = true;
    setIsTeacherSettingsRetrying(true);
    const scope = teacherCommandScope({ action: 'teacher.settings.patch', payload: {} });
    const pending = teacherStorageDrafts.load(scope);
    try {
      if (!sharedSettingsHydratedRef.current) {
        await teacherStorageDrafts.ready();
        initializeTeacherSettingsRef.current(await loadSharedSettingsRow());
        return;
      }
      if (pending) {
        try {
          const saved = await executeStorageCommand({ requestId: pending.draft.requestId, action: 'teacher.settings.patch', payload: pending.draft.payload });
          if (isStorageRecord(pending.draft.payload) && Array.isArray(pending.draft.payload.changes)) {
            const changes = pending.draft.payload.changes.flatMap(change => isStorageRecord(change) && typeof change.field === 'string' && 'after' in change && 'before' in change ? [{ field: change.field, before: change.before, after: change.after }] : []);
            teacherSettingsBaseRef.current = applyAcknowledgedTeacherChanges(teacherSettingsBaseRef.current, changes);
            teacherSettingsPersistedBaseRef.current = applyAcknowledgedTeacherChanges(teacherSettingsPersistedBaseRef.current, changes);
          }
          if (saved.value) lastSharedSettingsUpdatedAtRef.current = saved.updatedAt;
        } catch (error) {
          if (!teacherSettingsConflict || !(error instanceof StorageCommandError)
            || error.serverCode !== 'TEACHER_SETTING_CONFLICT' || error.uncertainWrite) throw error;
        }
      }
      const latest = await loadSharedSettingsRow();
      if (!latest || !isStorageRecord(latest.value)) throw new Error('SETTINGS_REFRESH_UNAVAILABLE');
      const submittedSnapshot = latestTeacherSnapshotRef.current;
      const changes = createTeacherSettingsChanges(teacherSettingsBaseRef.current, submittedSnapshot,
        teacherSettingsConflict ? latest.value : teacherSettingsPersistedBaseRef.current);
      const editorRequestId = getTeacherSettingsEditorRequestId();
      const saved = changes.length > 0
        ? await executeStorageCommand({ requestId: crypto.randomUUID(), action: 'teacher.settings.patch', payload: { changes } })
        : null;
      const persisted = saved?.value ?? applyAcknowledgedTeacherChanges(latest.value, changes);
      const remote = normalizeSharedSchoolTimerSettings(persisted);
      if (!remote) throw new Error('SETTINGS_REFRESH_UNAVAILABLE');
      const newerChanges = createTeacherSettingsChanges(submittedSnapshot, latestTeacherSnapshotRef.current);
      const preserved = normalizeSharedSchoolTimerSettings(applyAcknowledgedTeacherChanges({ ...remote }, newerChanges));
      if (!newerChanges.some(change => change.field === 'weeklySubjects')) hasUnsavedWeeklySubjectsRef.current = false;
      if (!newerChanges.some(change => change.field === 'subjectCatalog')) hasUnsavedSubjectCatalogRef.current = false;
      if (!newerChanges.some(change => change.field === 'auctionItems') && hasUnsavedAuctionItemsRef.current) {
        hasUnsavedAuctionItemsRef.current = false;
        setAuctionItemsSaveStatus('saved');
      }
      if (preserved) applySharedSettingsSnapshot(preserved, { applyManualTimer: false });
      teacherSettingsBaseRef.current = { ...remote };
      teacherSettingsPersistedBaseRef.current = persisted;
      lastSharedSettingsUpdatedAtRef.current = saved?.value ? saved.updatedAt : latest.updated_at;
      await confirmTeacherSettingsEditor(editorRequestId);
      setTeacherSettingsConflict(false);
      setTeacherSettingsSaveError('');
      skipNextSharedSettingsSaveRef.current = false;
      setTeacherSettingsSaveVersion(previous => previous + 1);
    } catch (error) {
      setTeacherSettingsConflict(error instanceof StorageCommandError && error.serverCode === 'TEACHER_SETTING_CONFLICT' && !error.uncertainWrite);
      setTeacherSettingsSaveError(teacherSettingsSaveErrorMessage(error));
    } finally {
      teacherSettingsSavingRef.current = false;
      setIsTeacherSettingsRetrying(false);
    }
  };

  const refreshTeacherSavedState = async () => {
    if (teacherSettingsSavingRef.current) return;
    const refreshVersion = getSaveRefreshVersion(0);
    try {
      if (!sharedSettingsHydratedRef.current) await teacherStorageDrafts.ready();
      const latest = await loadSharedSettingsRow();
      if (teacherSettingsSavingRef.current || !isSaveRefreshVersionCurrent(0, refreshVersion)) return;
      if (!sharedSettingsHydratedRef.current) {
        initializeTeacherSettingsRef.current(latest);
        teacherRefreshPendingRef.current = false;
        setTeacherRefreshPending(false);
        markSaveRefreshComplete(0, refreshVersion);
        return;
      }
      const remote = normalizeSharedSchoolTimerSettings(latest?.value);
      if (!remote) return;
      teacherSettingsPersistedBaseRef.current = isStorageRecord(latest?.value) ? latest.value : {};
      const changes = createTeacherSettingsChanges(teacherSettingsBaseRef.current, latestTeacherSnapshotRef.current);
      const preserved = normalizeSharedSchoolTimerSettings(applyAcknowledgedTeacherChanges({ ...remote }, changes));
      if (preserved) applySharedSettingsSnapshot(preserved, { applyManualTimer: false });
      teacherSettingsBaseRef.current = { ...remote };
      if (preserved && createTeacherSettingsChanges(remote, preserved).length === 0) {
        void confirmTeacherSettingsEditor(getTeacherSettingsEditorRequestId());
        setTeacherSettingsConflict(false);
        setTeacherSettingsSaveError('');
      }
      lastSharedSettingsUpdatedAtRef.current = latest?.updated_at ?? null;
      teacherRefreshPendingRef.current = false;
      setTeacherRefreshPending(false);
      markSaveRefreshComplete(0, refreshVersion);
      return Boolean(preserved);
    } catch { /* The receipt remains confirmed while a later display refresh is unavailable. */ }
  };

  const teacherRecoveryRefreshRef = useRef(refreshTeacherSavedState);
  teacherRecoveryRefreshRef.current = refreshTeacherSavedState;
  useEffect(() => {
    const refresh = (event: Event) => {
      if (event instanceof CustomEvent && event.detail?.actor === 0) void teacherRecoveryRefreshRef.current();
    };
    window.addEventListener(SAVE_RECOVERED_EVENT, refresh);
    return () => window.removeEventListener(SAVE_RECOVERED_EVENT, refresh);
  }, []);

  const resetClassDonation = async () => {
    if (!isSupabaseSettingsEnabled) {
      setClassDonation(previous => ({ ...previous, totalAmount: 0, history: [] }));
      return;
    }
    if (classDonationResettingRef.current) return;
    classDonationResettingRef.current = true;
    setIsClassDonationResetting(true);
    setClassDonationResetError('');
    try {
      const saved = await executeStorageCommand({ requestId: crypto.randomUUID(), action: 'teacher.donation.reset', payload: {} });
      if (saved.value) setClassDonation(normalizeClassDonationSettings(saved.value.classDonation));
    } catch (error) {
      setClassDonationResetError(teacherSettingsSaveErrorMessage(error));
    } finally {
      classDonationResettingRef.current = false;
      setIsClassDonationResetting(false);
    }
  };

  const todaySettingsTasks: readonly {
    readonly panel: SettingsPanel;
    readonly icon: LucideIcon;
    readonly label: string;
    readonly action: string;
  }[] = [
    ...(isTodayAuctionUnregistered ? [{ panel: 'auction' as const, icon: Coins, label: '오늘 경매 물품 미등록', action: '등록' }] : []),
    ...(unpaidClassroomRoleRewardCount > 0 ? [{ panel: 'missions' as const, icon: ClipboardCheck, label: `1인1역 보상 미지급 ${unpaidClassroomRoleRewardCount}명`, action: '지급' }] : []),
    ...(unreadTeacherLetterCount > 0 ? [{ panel: 'mail' as const, icon: Mail, label: `새 편지 ${unreadTeacherLetterCount}개`, action: '읽기' }] : []),
    ...(todayFriendPendingReviewCount > 0 ? [{ panel: 'today-friend' as const, icon: HeartHandshake, label: `오늘의 친구 승인 대기 ${todayFriendPendingReviewCount}건`, action: '검토' }] : []),
  ];

  const todaySettingsPanel = (
    <section className="settings-today" aria-labelledby="settings-today-title">
      <h3 id="settings-today-title" className="settings-today-title">
        {adjustedScheduleNow.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}
      </h3>
      {todaySettingsTasks.length > 0 ? (
        <ul className="settings-today-tasks" aria-label="처리할 일">
          {todaySettingsTasks.map((task) => {
            const TaskIcon = task.icon;
            return (
              <li key={task.panel}>
                <button type="button" className="settings-today-task" onClick={() => setSettingsPanel(task.panel)}>
                  <span className="settings-today-task-icon" aria-hidden="true"><TaskIcon size={20} /></span>
                  <span className="settings-today-task-label">{task.label}</span>
                  <span className="settings-today-task-action">
                    {task.action}
                    <ChevronRight size={16} aria-hidden="true" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="settings-today-empty" role="status">
          <CircleCheck size={22} aria-hidden="true" />
          처리할 일 없음
        </p>
      )}
    </section>
  );

  const auctionSettingsPanel = (
    <div className="settings-panel-grid grid gap-4">
      {settingsPanel === 'donation' ? (
      <SettingsPanelFrame
        label="기부"
        status={(
          <>
            <h3 className="section-title">{classDonation.itemName.trim() || '기부'}</h3>
            <SettingsStatusChip tone={classDonation.totalAmount >= classDonation.targetAmount ? 'accent' : 'neutral'}>
              {formatCurrency(classDonation.totalAmount)} / {formatCurrency(classDonation.targetAmount)}
            </SettingsStatusChip>
          </>
        )}
        action={(
            <label className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--teacher-border)] bg-white px-4 font-extrabold text-[var(--teacher-accent)]">
              <input
                type="checkbox"
                checked={classDonation.enabled}
                onChange={(event) => setClassDonation((previous) => ({ ...previous, enabled: event.target.checked }))}
                className="h-5 w-5 accent-[var(--teacher-accent)]"
              />
              사용
            </label>
        )}
        details={(
          <>
            <button
              type="button"
              onClick={() => void resetClassDonation()}
              disabled={isClassDonationResetting || (classDonation.totalAmount === 0 && classDonation.history.length === 0)}
              aria-busy={isClassDonationResetting}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-[0.85rem] border border-[var(--teacher-border)] bg-white px-4 text-[length:var(--type-label)] font-extrabold text-[var(--teacher-text)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <StableLabel busy={isClassDonationResetting} busyLabel="초기화 중…" label="새 목표로 초기화" />
            </button>
            {classDonationResetError ? <p className="mt-2 text-[length:var(--type-body-sm)] font-bold text-[#A34F45]" role="alert">{classDonationResetError}</p> : null}
          </>
        )}
        detailsLabel="목표 관리"
      >
      <section
        className="settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)] md:p-5"
      >
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem]">
          <label className="grid gap-1.5">
            <span className="section-title text-[length:var(--type-caption)] font-black text-[var(--teacher-text-secondary)]">기부 물품명</span>
            <input
              type="text"
              value={classDonation.itemName}
              onChange={(event) => setClassDonation((previous) => ({
                ...previous,
                itemName: event.target.value.slice(0, 60),
              }))}
              className="h-11 rounded-[0.85rem] border border-[var(--teacher-border)] bg-white px-3 font-extrabold text-[var(--teacher-text)] outline-none focus:border-[var(--teacher-border-strong)]"
              placeholder="교사용 물품명"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="section-title text-[length:var(--type-caption)] font-black text-[var(--teacher-text-secondary)]">목표 고마</span>
            <input
              type="number"
              min="1"
              max={CURRENCY_BALANCE_MAX}
              value={classDonation.targetAmount}
              onChange={(event) => {
                if (event.target.value === '') return;
                const targetAmount = Math.max(
                  classDonation.totalAmount,
                  Math.min(CURRENCY_BALANCE_MAX, Math.floor(Number(event.target.value) || 1)),
                );
                setClassDonation((previous) => ({
                  ...previous,
                  targetAmount,
                }));
              }}
              className="h-11 rounded-[0.85rem] border border-[var(--teacher-border)] bg-white px-3 text-right font-mono font-black text-[var(--teacher-text)] outline-none focus:border-[var(--teacher-border-strong)]"
            />
          </label>
        </div>

        <div className="mt-3 rounded-[1rem] border border-[var(--teacher-border)] bg-white px-4 py-3">
          <progress
            className="teacher-donation-progress h-2.5 w-full overflow-hidden rounded-full"
            value={classDonation.totalAmount}
            max={Math.max(classDonation.targetAmount, 1)}
            aria-label="기부 진행률"
          />
        </div>

        {classDonation.history.length > 0 ? (
          <details className="settings-disclosure mt-3 rounded-[1rem] border border-[var(--teacher-border)] bg-white">
            <summary className="min-h-11 cursor-pointer px-4 py-3 text-[length:var(--type-label)] font-extrabold text-[var(--teacher-text)]">
              기부 기록 {classDonation.history.length}건
            </summary>
            <div className="custom-scrollbar max-h-44 overflow-y-auto border-t border-[var(--teacher-border)] p-2">
              {classDonation.history.map((entry) => (
                <div key={entry.id} className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-2 border-b border-[var(--teacher-border)] px-2 py-2 last:border-b-0">
                  <span className="font-extrabold text-[var(--teacher-text)]">{entry.studentNumber}번</span>
                  <span className="text-[length:var(--type-caption)] font-bold text-[var(--teacher-text-secondary)]">{new Date(entry.createdAt).toLocaleString('ko-KR')}</span>
                  <span className="font-mono font-black text-[var(--teacher-accent)]">{formatCurrency(entry.amount)}</span>
                </div>
              ))}
            </div>
          </details>
        ) : null}

      </section>
      </SettingsPanelFrame>
      ) : null}

      {settingsPanel === 'auction' ? (
      <SettingsPanelFrame
        label="경매"
        status={(
          <>
            <h3 className="section-title">물품 설정 및 현황</h3>
            <SettingsStatusChip>등록 물품 {auctionItems.filter((item) => !isUnusedAuctionItem(item)).length}개</SettingsStatusChip>
            {isTodayAuctionUnregistered ? <SettingsStatusChip tone="urgent">오늘 미등록</SettingsStatusChip> : null}
            <div className="status-slot flex flex-wrap items-center gap-2 text-[length:var(--type-body-sm)]" role="status" aria-live="polite">{auctionSaveBlocked ? <>
              <span>물품 저장 확인 후 삭제할 수 있습니다.</span>
              <button type="button" className="min-h-11 rounded-full border px-4 font-bold" disabled={isTeacherSettingsRetrying}
                onClick={() => void retryTeacherSettingsSave()}>
                {isTeacherSettingsRetrying ? '확인 중…' : teacherSettingsConflict ? '내 변경 저장' : '저장 다시 확인'}
              </button>
            </> : queuedRemoval ? <>
              <span>저장 후 삭제 대기 중…</span>
              <button type="button" className="min-h-11 rounded-full border px-4 font-bold" onClick={() => setQueuedRemoval(null)}>삭제 취소</button>
            </> : auctionItemsSaveStatus !== 'idle' && <>
              <span>{auctionItemsSaveStatus === 'error'
                ? auctionItemsSaveErrorCode === 'AUCTION_ITEM_NOT_REMOVABLE'
                  ? '서버에 없는 물품이거나 마지막 물품이라 삭제할 수 없습니다. 물품 목록을 확인해 주세요.'
                  : removalUnconfirmed ? `삭제 확인 불가 (${auctionItemsSaveErrorCode}). 목록을 확인해 주세요.`
                  : `물품 저장 확인 불가 (${auctionItemsSaveErrorCode}). 다시 저장해 주세요.`
                : isRemovingAuctionItem ? '삭제 중…' : auctionItemsSaveStatus === 'pending' ? '저장 중…' : '저장됨'}</span>
              {auctionItemsSaveStatus === 'error' && <button type="button" className="min-h-11 rounded-full border px-4 font-bold" onClick={() => {
                if (removalUnconfirmed) {
                  void refreshTeacherSavedState().then(refreshed => {
                    if (refreshed && !hasUnsavedAuctionItemsRef.current && !isEditingAuctionItemRef.current) {
                      setAuctionItemsSaveStatus(status => status === 'error' ? 'idle' : status);
                    }
                  });
                  return;
                }
                setAuctionItemsSaveStatus('pending');
                setAuctionItemEditCommitVersion(previous => previous + 1);
              }}>{removalUnconfirmed ? '목록 확인' : '다시 저장'}</button>}
            </>}</div>
          </>
        )}
        action={(
          <button
            type="button"
            onClick={(event) => {
              auctionActionReturnFocusRef.current = event.currentTarget;
              setPendingAuctionAction('weeklyClose');
            }}
            disabled={isWeeklyAuctionClosing}
            className="settings-frame-primary"
          >
            {isWeeklyAuctionClosing ? (
              <span className="inline-flex items-center justify-center gap-2">
                <LoaderCircle size={16} aria-hidden="true" className="motion-safe:animate-spin" />
                마감 중…
              </span>
            ) : '주간 경매 마감'}
          </button>
        )}
        details={(
          <div className="settings-frame-detail-group">
            <p className="text-[length:var(--type-label)] font-bold leading-5 text-[var(--teacher-text)]">
              보유 화폐 초기화는 모든 학생의 고마를 100으로 되돌립니다.
            </p>
            <button
              type="button"
              onClick={(event) => {
                auctionActionReturnFocusRef.current = event.currentTarget;
                setPendingAuctionAction('currency');
              }}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-[0.85rem] border-2 border-[var(--teacher-border-strong)] bg-white px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-[var(--teacher-urgent)] transition-colors hover:bg-[var(--teacher-warning-soft)]"
            >
              보유 화폐 초기화
            </button>
          </div>
        )}
        detailsLabel="위험 작업"
      >
        {weeklyAuctionCloseMessage ? (
          <p
            className={`text-center text-[length:var(--type-body-sm)] font-bold leading-6 ${weeklyAuctionCloseStatus === 'error' ? 'text-[var(--teacher-urgent)]' : 'text-[var(--teacher-accent)]'}`}
            role={weeklyAuctionCloseStatus === 'error' ? 'alert' : 'status'}
          >
            {isWeeklyAuctionClosing && isWeeklyAuctionCloseSlow ? '저장 중이에요. 화면을 닫지 말고 기다려 주세요.' : weeklyAuctionCloseMessage}
          </p>
        ) : null}
        {isWeeklyAuctionClosing ? (
          <div className="mx-auto h-1.5 w-48 overflow-hidden rounded-full bg-[var(--teacher-border)]" role="progressbar" aria-label="주간 경매 마감 진행 중">
            <div className="h-full w-1/3 rounded-full bg-[var(--teacher-accent)] motion-safe:animate-[weeklyCloseSlide_1.2s_ease-in-out_infinite] motion-reduce:w-full motion-reduce:opacity-60" />
          </div>
        ) : null}
      <section
        className="settings-card rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)] md:p-5"
      >
        {isAuctionScheduleClosed ? (
          <div className="auction-settings-closed-summary">
            <div className="auction-settings-closed-copy">
              <span className="auction-settings-closed-icon" aria-hidden="true">
                <Lock size={18} />
              </span>
              <div>
                <strong>경매 일정이 열려 있지 않음</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (isAuctionConfigurationExpanded) {
                  setTemporaryVisibleAuctionItemIds(new Set());
                  return;
                }
                setTemporaryVisibleAuctionItemIds(new Set(auctionItems.map((item) => item.id)));
              }}
              className="auction-settings-closed-action"
              aria-expanded={isAuctionConfigurationExpanded}
              aria-controls="auction-settings-day-list"
            >
              {isAuctionConfigurationExpanded ? '물품 설정 닫기' : '물품 설정 열기'}
            </button>
          </div>
        ) : null}

        {isAuctionConfigurationExpanded ? (
        <div id="auction-settings-day-list" className="auction-settings-day-list grid gap-3">
          {AUCTION_WEEKDAY_LABELS.map((weekdayLabel, dayIndex) => {
            const accent = AUCTION_DAY_ACCENTS[dayIndex] ?? AUCTION_DAY_ACCENTS[0];
            const dayItems = auctionItems.filter((item) => item.dayIndex === dayIndex && !isUnusedAuctionItem(item));
            const isDayPublic = dayIndex < auctionVisibleDayCount;
            const canAddDayItem =
              auctionItems.some((item) => item.dayIndex === dayIndex && isUnusedAuctionItem(item)) ||
              (auctionItems.length < AUCTION_MAX_ITEM_COUNT && dayItems.length < AUCTION_MAX_ITEMS_PER_DAY);

            return (
              <div
                key={weekdayLabel}
                className={`auction-settings-day-row grid gap-3 rounded-[1.25rem] border p-3 shadow-[0_10px_22px_rgba(31,24,18,0.045)] lg:grid-cols-[11.5rem_minmax(0,1fr)] ${
                  isDayPublic ? 'bg-white' : 'opacity-90'
                }`}
                style={{
                  borderColor: accent.border,
                  backgroundColor: isDayPublic ? 'var(--apple-surface)' : accent.soft,
                }}
              >
                <div
                  className="auction-settings-day-head flex min-h-[3.25rem] items-center justify-between gap-3 border-b px-1 pb-3 lg:min-h-0 lg:flex-col lg:items-start lg:justify-center lg:border-b-0 lg:border-r lg:pb-0 lg:pr-3"
                  style={{ borderColor: accent.border }}
                >
                  <div className="flex min-w-0 items-center gap-2.5 lg:w-full">
                    <span
                      aria-hidden="true"
                      className="h-8 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: accent.chip }}
                    />
                    <span
                      className="section-title truncate text-[length:var(--type-heading)] font-black"
                      style={{ color: accent.chip }}
                    >
                      {weekdayLabel}요일
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => addAuctionItem(dayIndex)}
                    disabled={!canAddDayItem}
                    className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border bg-white px-3 transition-colors disabled:cursor-not-allowed disabled:border-[var(--teacher-border)] disabled:bg-[var(--teacher-surface)] disabled:text-[var(--teacher-text-secondary)] lg:w-full"
                    style={canAddDayItem ? { borderColor: accent.border, color: accent.chip } : undefined}
                    aria-label={`${weekdayLabel}요일 물품 추가`}
                    title={`${weekdayLabel}요일 물품 추가`}
                  >
                    <Plus size={17} />
                    <span className="section-title text-[length:var(--type-caption)] font-extrabold">추가</span>
                  </button>
                </div>

                <div className="auction-settings-item-grid grid gap-2">
                  {dayItems.map((item, slotIndex) => {
                    const currentBid = auctionBids[item.id] ?? { amount: 0, bidder: null };
                    const award = auctionAwards[item.id] ?? null;
                    const isPublic = item.dayIndex < auctionVisibleDayCount;
                    const isTemporarilyVisible = !isPublic && temporaryVisibleAuctionItemIds.has(item.id);
                    const isVisibleInSettings = isPublic || isTemporarilyVisible;
                    const canAward = isPublic && !award && currentBid.bidder !== null && currentBid.amount > 0;
                    const removalPending = !isTeacherSettingsHydrated || auctionSaveBlocked || isRemovingAuctionItem || queuedRemoval !== null;
                    const canRemoveItem = auctionItems.length > 1 && !removalPending;
                    const itemDisplayName = getAuctionItemDisplayName(item.name, item.dayIndex);

                    return (
                      <div
                        key={item.id}
                        onDoubleClick={() => {
                          if (isPublic) return;
                          setTemporaryVisibleAuctionItemIds((previous) => {
                            const next = new Set(previous);
                            next.add(item.id);
                            return next;
                          });
                        }}
                        className={`auction-item-card relative w-full rounded-[1rem] border p-3 shadow-[0_8px_16px_rgba(31,24,18,0.045)] ${
                          isVisibleInSettings
                            ? 'bg-white'
                            : 'auction-item-card-locked opacity-90'
                        }`}
                        style={{
                          borderColor: accent.border,
                          backgroundColor: isVisibleInSettings ? 'var(--apple-surface)' : accent.soft,
                        }}
                      >
                        {isVisibleInSettings ? (
                          <>
                            <div className="auction-item-name-row flex items-center gap-2">
                              <input
                                value={itemDisplayName}
                                onChange={(event) => updateAuctionItem(item.id, { name: event.target.value })}
                                onFocus={beginAuctionItemEdit}
                                onBlur={endAuctionItemEdit}
                                className="section-title h-11 min-w-0 flex-1 rounded-[0.85rem] border bg-[var(--teacher-surface-muted)] px-3 text-[length:var(--type-body)] font-black leading-tight text-[var(--teacher-text)] outline-none transition-colors focus:bg-white"
                                style={{ borderColor: accent.border }}
                                aria-label={`${weekdayLabel}요일 ${slotIndex + 1}번 물품 이름`}
                                placeholder="물품 이름"
                              />
                              <button
                                type="button"
                                onClick={() => requestAuctionRemoval(item)}
                                disabled={!canRemoveItem}
                                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-white text-[var(--teacher-text)] transition-colors hover:bg-white/80 disabled:cursor-not-allowed disabled:bg-white/60 disabled:text-[var(--teacher-text-secondary)]"
                                style={{ borderColor: accent.border, color: canRemoveItem ? accent.chip : 'var(--teacher-text-secondary)' }}
                                aria-label={`${weekdayLabel}요일 ${slotIndex + 1}번 물품 삭제`}
                                title={removalPending ? '저장 완료 후 삭제할 수 있습니다' : canRemoveItem ? '물품 삭제' : '마지막 물품은 삭제할 수 없습니다'}
                              >
                                <Trash2 size={14} />
                              </button>
                              {!isPublic && isTemporarilyVisible ? (
                                <span className="absolute right-3 top-[-0.55rem] rounded-full bg-white px-2 py-0.5 text-[length:var(--type-caption)] font-black text-[var(--teacher-accent)] shadow-sm">
                                  임시 공개
                                </span>
                              ) : null}
                            </div>

                            <div className="mt-2 grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-2">
                              <div
                                className="flex min-h-10 items-center justify-between gap-2 rounded-[0.85rem] border bg-[var(--teacher-surface-muted)] px-3 py-1.5"
                                style={{ borderColor: accent.border }}
                              >
                                {award ? (
                                  <span
                                    className="inline-flex h-7 shrink-0 items-center justify-center rounded-full px-2.5 font-mono text-[length:var(--type-caption)] font-black text-white"
                                    style={getStudentLabelStyle(award.winner)}
                                  >
                                    {award.winner}번
                                  </span>
                                ) : currentBid.bidder ? (
                                  <span
                                    className="inline-flex h-7 shrink-0 items-center justify-center rounded-full px-2.5 font-mono text-[length:var(--type-caption)] font-black text-white"
                                    style={getStudentLabelStyle(currentBid.bidder)}
                                  >
                                    {currentBid.bidder}번
                                  </span>
                                ) : (
                                  <span className="inline-flex h-7 shrink-0 items-center justify-center rounded-full bg-[var(--teacher-surface-muted)] px-2.5 text-[length:var(--type-caption)] font-black text-[var(--teacher-text-secondary)]">
                                    대기
                                  </span>
                                )}
                                <div
                                  className="min-w-0 flex-1 whitespace-nowrap text-right font-mono text-[length:var(--type-body)] font-black leading-none"
                                  style={{ color: accent.chip }}
                                >
                                  {award ? formatCurrency(award.amount) : formatCurrency(currentBid.amount)}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={(event) => openAwardConfirm(item, event.currentTarget)}
                                disabled={!canAward}
                                className={`inline-flex min-h-10 items-center justify-center rounded-[0.85rem] border px-2 text-[length:var(--type-label)] font-extrabold transition-colors ${
                                  award
                                    ? 'cursor-default bg-white'
                                    : canAward
                                      ? 'text-white'
                                      : 'cursor-not-allowed bg-white/72'
                                }`}
                                style={{
                                  borderColor: accent.border,
                                  backgroundColor: canAward ? accent.chip : undefined,
                                  color: canAward ? 'var(--apple-surface)' : award ? accent.chip : 'var(--teacher-text-secondary)',
                                }}
                              >
                                {award ? '완료' : canAward ? '낙찰' : '없음'}
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-start gap-2">
                            <div className="relative min-h-[4.55rem] flex-1 overflow-hidden rounded-[0.85rem] border border-[var(--teacher-border)] bg-white/72 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                              <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: accent.chip }} />
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <div className="mb-3 flex items-center gap-2">
                                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--teacher-text)] text-white shadow-[0_8px_16px_rgba(28,45,40,0.16)]">
                                      <Lock size={17} color="currentColor" strokeWidth={3.4} />
                                    </span>
                                    <span className="h-7 w-12 rounded-full border border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)]" />
                                  </div>
                                  <div className="grid gap-1.5">
                                    <span className="h-3 w-4/5 rounded-full bg-[var(--teacher-surface-muted)]" />
                                    <span className="h-3 w-3/5 rounded-full bg-[var(--teacher-surface-muted)]" />
                                  </div>
                                </div>
                                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[0.9rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] text-[var(--teacher-text-secondary)]">
                                  <Sparkles size={18} />
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => requestAuctionRemoval(item)}
                              disabled={!canRemoveItem}
                              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-white text-[var(--teacher-text)] transition-colors hover:bg-white/80 disabled:cursor-not-allowed disabled:bg-white/60 disabled:text-[var(--teacher-text-secondary)]"
                              style={{ borderColor: accent.border, color: canRemoveItem ? accent.chip : 'var(--teacher-text-secondary)' }}
                              aria-label={`${weekdayLabel}요일 ${slotIndex + 1}번 물품 삭제`}
                              title={removalPending ? '저장 완료 후 삭제할 수 있습니다' : canRemoveItem ? '물품 삭제' : '마지막 물품은 삭제할 수 없습니다'}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        ) : null}
      </section>
      </SettingsPanelFrame>
      ) : null}

      {settingsPanel === 'missions' ? (
      <SettingsPanelFrame
        label="미션"
        status={(
          <>
            <h3 className="section-title">미션</h3>
            <SettingsStatusChip>경매 미션 {auctionMissions.length} / {AUCTION_MISSION_MAX_COUNT}</SettingsStatusChip>
            {unpaidClassroomRoleRewardCount > 0 ? <SettingsStatusChip tone="urgent">1인1역 미지급 {unpaidClassroomRoleRewardCount}명</SettingsStatusChip> : null}
          </>
        )}
        action={(
          <button
            type="button"
            onClick={addAuctionMission}
            disabled={auctionMissions.length >= AUCTION_MISSION_MAX_COUNT}
            className="settings-frame-primary"
          >
            <Plus size={18} aria-hidden="true" />
            {auctionMissions.length >= AUCTION_MISSION_MAX_COUNT ? '최대 4개 등록됨' : '미션 추가'}
          </button>
        )}
        details={(
          <div className="grid gap-3 lg:grid-cols-2">
            {STUDENT_MISSION_VISIBILITY_GROUPS.map((group) => (
              <fieldset key={group.label} className="grid gap-2 rounded-[1rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] p-3">
                <legend className="section-title px-1 text-[length:var(--type-caption)] font-black text-[var(--teacher-text-secondary)]">{group.label}</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {group.items.map((mission) => (
                    <label
                      key={mission.id}
                      className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[0.8rem] border px-3 text-[length:var(--type-label)] font-extrabold transition-colors ${studentMissionVisibility[mission.id]
                        ? 'border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] text-[var(--teacher-accent)]'
                        : 'border-[var(--teacher-border)] bg-white text-[var(--teacher-text-secondary)]'}`}
                    >
                      <input
                        type="checkbox"
                        checked={studentMissionVisibility[mission.id]}
                        onChange={(event) => setStudentMissionVisibility((previous) => ({
                          ...previous,
                          [mission.id]: event.target.checked,
                        }))}
                      />
                      <span>{mission.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        )}
        detailsLabel="기존 미션 공개"
      >
      <section
        className="settings-card flex flex-col gap-4 rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.82)] md:p-5"
      >
        <div className="order-4 grid gap-3 rounded-[1.25rem] border border-[var(--teacher-border)] bg-white/85 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="section-title text-[length:var(--type-heading)] font-black text-[var(--teacher-text)]">1인 1역</h3>
              <p className="mt-1 text-[length:var(--type-label)] font-bold text-[var(--teacher-text-secondary)]">
                평일마다 담당 번호가 한 칸씩 이동합니다. 완료 +20고마, 미수행 총자산의 1/4 차감
              </p>
            </div>
            <label className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] px-4 font-extrabold text-[var(--teacher-accent)]">
              <input
                type="checkbox"
                checked={classroomRoleMission.enabled}
                disabled={isClassroomRoleSaving}
                onChange={(event) => setClassroomRoleMission((previous) => ({
                  ...previous,
                  enabled: event.target.checked,
                }))}
              />
              미션 사용
            </label>
          </div>

          <label className="grid max-w-[18rem] gap-1.5">
            <span className="section-title text-[length:var(--type-caption)] font-black text-[var(--teacher-text-secondary)]">오늘 칠판 전문가</span>
            <select
              value={todayClassroomRoleAssignments[0]?.studentNumber ?? 1}
              onChange={(event) => updateTodayClassroomRoleStart(Number(event.target.value))}
              className="section-title h-11 rounded-[0.85rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] px-3 text-[length:var(--type-body)] font-black text-[var(--teacher-text)] outline-none focus:border-[var(--teacher-border-strong)]"
              aria-label="오늘 1인 1역 시작 학생 번호"
              disabled={!isTodayClassroomRoleSchoolDay || isClassroomRoleSaving}
            >
              {CURRENCY_STUDENT_NUMBERS.map((studentNumber) => (
                <option key={studentNumber} value={studentNumber}>{studentNumber}번</option>
              ))}
            </select>
          </label>

          <div role="group" aria-label="1인 1역 날짜" className="inline-flex w-fit gap-2">
            {([['today', '오늘'], ['previous', '지난 평일']] as const).map(([day, label]) => (
              <button
                key={day}
                type="button"
                aria-pressed={classroomRoleDay === day}
                disabled={isClassroomRoleSaving}
                onClick={() => setClassroomRoleDay(day)}
                className={`min-h-11 rounded-full border border-[var(--teacher-border-strong)] px-4 text-[length:var(--type-label)] font-black text-[var(--teacher-accent)] disabled:cursor-not-allowed ${classroomRoleDay === day ? 'bg-[var(--teacher-surface-muted)]' : 'bg-white'}`}
              >
                {label}{day === 'previous' ? ` ${previousClassroomRoleDateKey.slice(5).replace('-', '/')}` : ''}
              </button>
            ))}
          </div>
          {!isTodayClassroomRoleSchoolDay && <p className="text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">주말에는 1인 1역을 쉬어요.</p>}
          {classroomRoleError && <p role="alert" className="text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-urgent)]">{classroomRoleError}</p>}
          <StatusSlot className="text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">{isClassroomRoleSaving ? '저장 중' : null}</StatusSlot>
          <div className="grid gap-2 md:grid-cols-3">
            {activeClassroomRoleAssignments.map((assignment) => {
              const result = classroomRoleMission.results[activeClassroomRoleDateKey]?.[String(assignment.studentNumber)];
              return (
                <div
                  key={`${assignment.roleName}-${assignment.studentNumber}`}
                  className="grid gap-2 rounded-[1rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[length:var(--type-body-sm)] font-black text-[var(--teacher-text)]">{assignment.roleName}</strong>
                    <span className="rounded-full bg-[var(--teacher-surface-muted)] px-2.5 py-1 text-[length:var(--type-caption)] font-black text-[var(--teacher-accent)]">
                      {assignment.studentNumber}번
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => updateClassroomRoleMissionResult(assignment.studentNumber, 'rewarded')}
                      disabled={!classroomRoleMission.enabled || !isClassroomRoleSchoolDay(activeClassroomRoleDateKey) || isClassroomRoleSaving}
                      aria-pressed={result === 'rewarded'}
                      className={`min-h-11 rounded-[0.75rem] border border-[var(--teacher-border-strong)] px-2 text-[length:var(--type-label)] font-black text-[var(--teacher-accent)] transition-colors hover:bg-[var(--teacher-surface-muted)] disabled:cursor-not-allowed disabled:text-[var(--teacher-text-secondary)] ${result === 'rewarded' ? 'bg-[var(--teacher-surface-muted)]' : 'bg-white'}`}
                    >
                      {result === 'rewarded' ? '지급 취소' : '+20 지급'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateClassroomRoleMissionResult(assignment.studentNumber, 'penalized')}
                      disabled={!classroomRoleMission.enabled || !isClassroomRoleSchoolDay(activeClassroomRoleDateKey) || isClassroomRoleSaving}
                      aria-pressed={result === 'penalized'}
                      className={`min-h-11 rounded-[0.75rem] border border-[var(--teacher-urgent)] px-2 text-[length:var(--type-label)] font-black text-[var(--teacher-urgent)] transition-colors hover:bg-[var(--teacher-urgent-soft)] disabled:cursor-not-allowed disabled:text-[var(--teacher-text-secondary)] ${result === 'penalized' ? 'bg-[var(--teacher-urgent-soft)]' : 'bg-white'}`}
                    >
                      {result === 'penalized' ? '차감 취소' : '1/4 차감'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {auctionMissions.length === 0 ? (
          <div className="order-3 rounded-[1.1rem] border border-dashed border-[var(--teacher-border)] bg-white/80 px-4 py-5 text-center text-[length:var(--type-body-sm)] font-extrabold text-[var(--teacher-text-secondary)]">
            등록된 미션 없음
          </div>
        ) : (
          <div className="order-3 grid gap-2.5">
            {auctionMissions.map((mission, index) => {
              const contentLength = Array.from(mission.content).length;
              const countId = `auction-mission-count-${index}`;
              const isWithinRecommendedLength = contentLength <= AUCTION_MISSION_RECOMMENDED_LENGTH;

              return (
                <div
                  key={mission.id}
                  className="grid gap-2 rounded-[1.15rem] border border-[var(--teacher-border)] bg-white p-3 shadow-[0_8px_16px_rgba(31,24,18,0.045)] md:grid-cols-[minmax(0,1fr)_22rem_2.75rem] md:items-end"
                >
                  <label className="grid min-w-0 gap-1.5">
                    <span className="section-title text-[length:var(--type-caption)] font-black text-[var(--teacher-text-secondary)]">
                      미션 내용 {index + 1}
                    </span>
                    <span className="relative min-w-0">
                      <input
                        type="text"
                        value={mission.content}
                        onChange={(event) => updateAuctionMissionContent(mission.id, event.target.value)}
                        onFocus={beginAuctionMissionEdit}
                        onBlur={endAuctionMissionEdit}
                        className="section-title h-11 w-full min-w-0 rounded-[0.85rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] py-2 pl-3 pr-14 text-[length:var(--type-body)] font-black leading-tight text-[var(--teacher-text)] outline-none transition-colors focus:border-[var(--teacher-border-strong)] focus:bg-white"
                        aria-label={`미션 ${index + 1} 내용`}
                        aria-describedby={countId}
                        placeholder="예: 책상 정리하기"
                      />
                      <span
                        id={countId}
                        aria-label={`${contentLength}자, 권장 ${AUCTION_MISSION_RECOMMENDED_LENGTH}자 이내`}
                        className={`pointer-events-none absolute inset-y-0 right-3 flex items-center text-[length:var(--type-caption)] font-extrabold tabular-nums ${isWithinRecommendedLength ? 'text-[var(--teacher-text-secondary)]' : 'text-[var(--teacher-urgent)]'}`}
                      >
                        {contentLength}/{AUCTION_MISSION_RECOMMENDED_LENGTH}
                      </span>
                    </span>
                  </label>

                  <MissionRewardInput
                    missionIndex={index + 1}
                    value={mission.rewardAmount}
                    onValueChange={(value) => updateAuctionMissionRewardAmount(mission.id, value)}
                    onFocus={beginAuctionMissionEdit}
                    onBlur={endAuctionMissionEdit}
                  />

                  <button
                    type="button"
                    onClick={() => removeAuctionMission(mission.id)}
                    className="inline-flex h-11 w-full items-center justify-center rounded-[0.85rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)] md:w-11"
                    aria-label={`미션 ${index + 1} 삭제`}
                    title="미션 삭제"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
      </SettingsPanelFrame>
      ) : null}
    </div>
  );

  return (
    <MotionConfig reducedMotion="never">
    <div className="mascot-app teacher-app h-[100dvh] w-full overflow-hidden" data-season={isChristmas ? 'winter' : seasonalTheme ?? undefined} data-christmas={isChristmas || undefined}>
      {teacherRefreshPending && !isSettingsOpen && <div className="fixed left-1/2 top-3 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl border bg-[var(--teacher-surface)] px-4 py-2 shadow" role="status">
        <span>저장됨 · 화면 갱신 중</span>
        <button type="button" className="min-h-11 rounded-full border px-4 font-bold" onClick={() => void refreshTeacherSavedState()}>다시 불러오기</button>
      </div>}
      <div className={`mascot-shell editorial-main-shell timer-main-shell relative flex h-full w-full max-w-none flex-col overflow-hidden rounded-none shadow-none transition-colors duration-1000 ${bgClass} ${isScheduleIdle ? 'timer-idle-state' : ''} ${isQuestionSubmissionPanelOpen ? 'question-submission-panel-open' : ''}`}>
        {(isWinterTheme || isChristmas) && <TeacherWinterScenery christmas={isChristmas} />}
        <style>{`
          @keyframes noticeFadeIn {
            0% {
              opacity: 0;
            }
            100% {
              opacity: 1;
            }
          }
          @keyframes studentNoticeWobble {
            0%, 68%, 100% {
              transform: translate3d(0, 0, 0) rotate(-0.75deg);
            }
            74%, 78% {
              transform: translate3d(1px, -0.08px, 0) rotate(0.82deg);
            }
            82%, 86% {
              transform: translate3d(-1.3px, 0.1px, 0) rotate(-1.52deg);
            }
            90%, 94% {
              transform: translate3d(0.7px, -0.04px, 0) rotate(0.42deg);
            }
          }
          @keyframes drawOverlayFloat {
            0% {
              opacity: 0;
              transform: translate(-50%, -10px) scale(0.96);
            }
            100% {
              opacity: 1;
              transform: translate(-50%, 0) scale(1);
            }
          }
          @keyframes drawOverlayPulse {
            0%, 100% {
              transform: scale(1);
            }
            50% {
              transform: scale(1.02);
            }
          }
        `}</style>
        <div aria-hidden="true" className="mascot-orb mascot-orb-one" />
        <div aria-hidden="true" className="mascot-orb mascot-orb-two" />
        <div aria-hidden="true" className="mascot-leaf mascot-leaf-one" />
        <div aria-hidden="true" className="mascot-leaf mascot-leaf-two" />
        {noticeBanner}
        <div className="editorial-home-layout flex-1 flex min-h-0 flex-col lg:grid lg:grid-cols-[minmax(0,1.36fr)_minmax(22.75rem,28rem)] xl:grid-cols-[minmax(0,1.5fr)_minmax(24rem,29.5rem)] 2xl:grid-cols-[minmax(0,1.56fr)_minmax(24.5rem,30rem)]">
          {!isSettingsOpen && !isSettingsMaterialMounted ? (
            <StudentCharacterStage specialMotionsEnabled={!isChristmas} specialSchedule={specialMotionScheduleRef.current}>
              {activeStudentCharacterWalkers.map((walker) => (
                <React.Fragment key={walker.renderKey}>
                  <StudentCharacterShowcase
                    christmas={isChristmas}
                    character={isChristmas ? getChristmasCharacter(walker.character) : walker.character}
                    lane={walker.lane}
                    timerType={timerType}
                    direction={walker.direction}
                    path={walker.path}
                    animationDelaySeconds={walker.animationDelaySeconds}
                    spawnScale={walker.spawnScale}
                    shouldSpeak={walker.shouldSpeak}
                    onImageError={markStudentCharacterFailed}
                    onWalkComplete={() => advanceStudentCharacterWalkStream(walker.streamIndex)}
                  />
                </React.Fragment>
              ))}
              <StudentCharacterPeek
                key={seasonalTheme ?? 'default'}
                characters={isChristmas ? visibleStudentCharacters.map(getChristmasCharacter) : visibleStudentCharacters}
                busyCharacterIds={activeStudentCharacterWalkers.map((walker) => walker.character.id)}
                enabled={canShowStudentCharacter}
                onActiveChange={handleStudentCharacterPeekActiveChange}
              />
            </StudentCharacterStage>
          ) : null}
          {/* Left: Timer Display */}
          <div className="timer-pane editorial-timer-pane relative flex h-full min-h-0 flex-col items-center justify-center p-4 md:p-6 lg:px-6 lg:py-7 xl:px-8 xl:py-8">
            {isHalloweenTheme ? <TeacherHalloweenScenery /> : null}
            <div className="bgm-reveal-zone absolute left-1 top-1 z-40 flex items-start p-3 sm:left-2 sm:top-2 md:left-3 md:top-3">
              <button
                onClick={toggleBackgroundMusic}
                onPointerDown={(event) => event.stopPropagation()}
                onPointerUp={(event) => event.currentTarget.blur()}
                className={`sound-toggle timer-toolbar-button inline-flex h-[3.35rem] w-[3.35rem] shrink-0 items-center justify-center rounded-[1.45rem] transition-[background-color,border-color,box-shadow,transform] sm:h-[3.55rem] sm:w-[3.55rem] sm:rounded-2xl ${
                  isMusicPlaying ? 'sound-toggle-active' : 'sound-toggle-inactive'
                } ${isMusicLoading ? 'cursor-not-allowed sound-toggle-loading' : ''}`}
                title={isMusicAvailable ? musicButtonLabel : '배경 음악 다시 시도'}
                aria-label={isMusicAvailable ? musicButtonLabel : '배경 음악 다시 시도'}
                type="button"
              >
                {isMusicPlaying ? <Volume2 size={22} /> : <VolumeX size={22} />}
              </button>
            </div>
            <div className={`timer-ring-stage editorial-ring-stage relative flex min-h-0 w-full flex-1 items-center justify-center ${pulseClass}`}>
              {isDrawOverlayVisible ? (
                <div
                  className="editorial-random-legacy-font pointer-events-none absolute inset-0 z-30"
                >
                  <div className="random-stage-shell flex h-full w-full items-center justify-center">
                    <div
                      className={`random-board-stage relative flex h-full w-full items-center justify-center${
                        isDrawOverlayEmpty ? ' random-board-stage-empty' : ''
                      }`}
                    >
                      {isDrawWinVisible ? <div aria-hidden="true" className="random-stage-win-flash" /> : null}
                      {isDrawRepeatVisible ? <div aria-hidden="true" className="random-stage-repeat-flash" /> : null}
                      {isDrawResetVisible ? <div aria-hidden="true" className="random-stage-reset-flash" /> : null}
                      <div className={drawOverlayBoardClass}>
                        {isDrawOverlayEmpty ? <div aria-hidden="true" className="random-board-empty-echo" /> : null}
                        {isDrawWinVisible ? <div aria-hidden="true" className="random-board-win-backflash" /> : null}
                        {isDrawWinVisible ? <div aria-hidden="true" className="random-board-win-glow" /> : null}
                        {isDrawWinVisible ? <div aria-hidden="true" className="random-board-win-shockwave" /> : null}
                        {isDrawWinVisible ? (
                          <div aria-hidden="true" className="random-board-win-shockwave random-board-win-shockwave-secondary" />
                        ) : null}
                        {isDrawWinVisible ? (
                          <div aria-hidden="true" className="random-board-win-shockwave random-board-win-shockwave-tertiary" />
                        ) : null}
                        {isDrawWinVisible ? (
                          <div aria-hidden="true" className="random-board-win-rays">
                            {Array.from({ length: 10 }, (_, index) => (
                              <span
                                key={`timer-draw-win-ray-${index}`}
                                className="random-board-win-ray"
                                style={{ '--win-ray-angle': `${index * 36}deg` } as React.CSSProperties}
                              />
                            ))}
                          </div>
                        ) : null}
                        {isDrawWinVisible ? (
                          <div aria-hidden="true" className="random-board-win-particles">
                            {NORMAL_WIN_PARTICLES.map((particle, index) => (
                              <span
                                key={`timer-draw-particle-${index}`}
                                className="random-board-win-particle"
                                style={
                                  {
                                    '--win-particle-angle': particle.angle,
                                    '--win-particle-distance': particle.distance,
                                    '--win-particle-size': particle.size,
                                    '--win-particle-delay': particle.delay,
                                  } as React.CSSProperties
                                }
                              />
                            ))}
                          </div>
                        ) : null}
                        {isDrawRepeatVisible ? <div aria-hidden="true" className="random-board-repeat-backflash" /> : null}
                        {isDrawRepeatVisible ? <div aria-hidden="true" className="random-board-repeat-glow" /> : null}
                        {isDrawRepeatVisible ? <div aria-hidden="true" className="random-board-shockwave" /> : null}
                        {isDrawRepeatVisible ? (
                          <div aria-hidden="true" className="random-board-shockwave random-board-shockwave-secondary" />
                        ) : null}
                        {isDrawRepeatVisible ? (
                          <div aria-hidden="true" className="random-board-shockwave random-board-shockwave-tertiary" />
                        ) : null}
                        {isDrawRepeatVisible ? <div aria-hidden="true" className="random-board-repeat-ring" /> : null}
                        {isDrawRepeatVisible ? (
                          <div aria-hidden="true" className="random-board-repeat-rays">
                            {Array.from({ length: 12 }, (_, index) => (
                              <span
                                key={`timer-draw-repeat-ray-${index}`}
                                className="random-board-repeat-ray"
                                style={{ '--repeat-ray-angle': `${index * 30}deg` } as React.CSSProperties}
                              />
                            ))}
                          </div>
                        ) : null}
                        {isDrawRepeatVisible ? (
                          <div aria-hidden="true" className="random-board-repeat-particles">
                            {NORMAL_WIN_PARTICLES.map((particle, index) => (
                              <span
                                key={`timer-draw-repeat-particle-${index}`}
                                className="random-board-repeat-particle"
                                style={
                                  {
                                    '--repeat-particle-angle': particle.angle,
                                    '--repeat-particle-distance': particle.distance,
                                    '--repeat-particle-size': particle.size,
                                    '--repeat-particle-delay': particle.delay,
                                  } as React.CSSProperties
                                }
                              />
                            ))}
                          </div>
                        ) : null}
                        {isDrawRepeatVisible ? (
                          <div aria-hidden="true" className="random-board-sparks">
                            {Array.from({ length: 8 }, (_, index) => (
                              <span
                                key={`timer-draw-spark-${index}`}
                                className="random-board-spark"
                                style={{ '--spark-angle': `${index * 45}deg` } as React.CSSProperties}
                              />
                            ))}
                          </div>
                        ) : null}
                        {isDrawResetVisible ? (
                          <div aria-hidden="true" className="random-board-reset-progress">
                            <svg viewBox="0 0 100 100" className="random-board-reset-progress-svg">
                              <circle className="random-board-reset-progress-track" cx="50" cy="50" r="46" />
                              <circle className="random-board-reset-progress-fill" cx="50" cy="50" r="46" />
                            </svg>
                          </div>
                        ) : null}
                        {isDrawResetVisible ? <div aria-hidden="true" className="random-board-reset-sweep" /> : null}
                        {isDrawResetVisible ? <div aria-hidden="true" className="random-board-reset-ring" /> : null}
                        {isDrawResetVisible ? (
                          <div aria-hidden="true" className="random-board-reset-particles">
                            {NORMAL_WIN_PARTICLES.map((particle, index) => (
                              <span
                                key={`timer-draw-reset-particle-${index}`}
                                className="random-board-reset-particle"
                                style={
                                  {
                                    '--reset-particle-angle': particle.angle,
                                    '--reset-particle-distance': particle.distance,
                                    '--reset-particle-size': particle.size,
                                    '--reset-particle-delay': particle.delay,
                                  } as React.CSSProperties
                                }
                              />
                            ))}
                          </div>
                        ) : null}
                        <span className={drawOverlayNumberClass}>
                          {drawOverlayText}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
              <svg viewBox="0 0 200 200" className="timer-ring-svg editorial-ring-svg aspect-square h-auto w-full max-h-full max-w-[45rem] -rotate-90 transform rounded-full xl:max-w-[54rem] 2xl:max-w-[58rem]">
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={ringTrackColor}
                  strokeWidth="100"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="100"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-1000 ease-linear"
                />
              </svg>
              {isHalloweenTheme ? <TeacherHalloweenPumpkin /> : null}
              {isChristmas && <ChristmasWreath />}
              {isWinterTheme ? <TeacherWinterEarmuffs /> : null}
              {shouldShowMorningReading ? (
                <button
                  type="button"
                  onClick={toggleNoticeFromTimerCenter}
                  className="morning-reading-overlay morning-reading-notice-button"
                  title={isEditingNotice || (isNoticeEnabled && hasScheduleNotice) ? '공지 닫기' : '공지 편집 열기'}
                  aria-label={isEditingNotice || (isNoticeEnabled && hasScheduleNotice) ? '공지 닫기' : '공지 편집 열기'}
                >
                  <div className="morning-reading-bubble">독서 시간입니다.</div>
                  <img
                    src={getDisplayImageSrc('/reading-bear-cutout.png?v=20260603')}
                    alt="책을 읽고 있는 곰 캐릭터"
                    className="morning-reading-image"
                    draggable={false}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={toggleNoticeFromTimerCenter}
                  data-notifying={showTimerNotification || undefined}
                  className={`timer-watch-face timer-watch-notice-button timer-watch-face-${
                    isScheduleIdle
                      ? 'idle'
                      : percentage <= urgentThreshold
                        ? 'urgent'
                        : percentage <= warningThreshold
                          ? 'warning'
                          : 'calm'
                  } timer-watch-glance-${watchFaceGlance}${
                    isWatchFaceBlinking ? ' timer-watch-face-blinking' : ''
                  }${isWatchFaceReacting ? ' timer-watch-face-reacting' : ''}`}
                  title={isEditingNotice || (isNoticeEnabled && hasScheduleNotice) ? '공지 닫기' : '공지 편집 열기'}
                  aria-label={isEditingNotice || (isNoticeEnabled && hasScheduleNotice) ? '공지 닫기' : '공지 편집 열기'}
                >
                  <span aria-hidden="true" className="timer-watch-eye timer-watch-eye-left">
                    <span className="timer-watch-pupil" />
                  </span>
                  <span aria-hidden="true" className="timer-watch-eye timer-watch-eye-right">
                    <span className="timer-watch-pupil" />
                  </span>
                  <span aria-hidden="true" className="timer-watch-nose" />
                  <span aria-hidden="true" className="timer-watch-smile" />
                </button>
              )}

              {/* Character Notification Overlay (kept within the ring stage so it does not cover the timer text) */}
              <div className={`timer-notification pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-4 transition-[opacity,transform] duration-500 ${showTimerNotification ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}>
                <div className="pointer-events-none flex h-full w-full flex-col items-center justify-center">
                  {/* Speech Bubble */}
                  {showTimerNotification ? (
                    <div className={`speech-card relative mb-4 max-w-[min(92vw,56rem)] rounded-3xl border-4 border-[var(--teacher-border)] bg-white text-center shadow-xl md:mb-6 ${speechBubbleSizeClass}`}>
                      <p className={`speech-card-text font-bold whitespace-pre-line break-keep text-center leading-[1.12] md:leading-[1.08] ${speechTextSizeClass} ${timerNotificationTextColorClass}`}>{timerNotificationMessage}</p>
                      {/* Bubble Tail (pointing down) */}
                      <div className="speech-tail-fill absolute -bottom-[14px] left-1/2 z-10 h-0 w-0 -translate-x-1/2 border-x-[12px] border-x-transparent border-t-[14px] border-t-white"></div>
                      <div className="speech-tail-outline absolute -bottom-[19px] left-1/2 h-0 w-0 -translate-x-1/2 border-x-[15px] border-x-transparent border-t-[17px] border-t-[var(--teacher-border)]"></div>
                    </div>
                  ) : null}

                  <div className="mascot-figure-stage relative min-h-0" style={characterMotionStyle}>
                    <img
                      key={timerNotificationImageSrc}
                      src={timerNotificationImageSrc}
                      alt={showClassEndImage ? '우유 상자를 든 곰' : '확성기를 든 곰'}
                      className="h-full w-full object-contain drop-shadow-xl"
                      referrerPolicy="no-referrer"
                      onError={({ currentTarget }) => {
                        if (currentTarget.getAttribute('src') !== defaultNotificationImage) {
                          currentTarget.src = defaultNotificationImage;
                        } else {
                          currentTarget.hidden = true;
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              <div
                ref={drawCaseMenuRef}
                onPointerEnter={() => setIsDrawCaseSwitchNearby(true)}
                onPointerLeave={() => {
                  if (!isDrawCaseMenuOpen) {
                    setIsDrawCaseSwitchNearby(false);
                  }
                }}
                onFocusCapture={() => setIsDrawCaseSwitchNearby(true)}
                onBlurCapture={(event) => {
                  const nextTarget = event.relatedTarget as Node | null;
                  const switchNode = drawCaseMenuRef.current;
                  if (switchNode?.contains(nextTarget)) return;
                  if (!isDrawCaseMenuOpen) {
                    setIsDrawCaseSwitchNearby(false);
                  }
                }}
                className={`timer-draw-switch absolute left-1/2 top-[7.2%] z-30 grid min-h-[3.2rem] w-[min(16.5rem,62%)] -translate-x-1/2 grid-cols-[2.35rem_minmax(0,1fr)_2.35rem] items-center gap-1 rounded-full border border-[var(--teacher-border-strong)]/80 bg-[#F7FBF8]/88 px-2 py-1 text-[var(--teacher-accent)] shadow-[0_4px_10px_rgba(0,98,65,0.12),inset_0_1px_0_rgba(255,255,255,0.86)] backdrop-blur-md transition-[opacity,transform,box-shadow] duration-200 md:min-h-[3.45rem] md:w-[min(18.75rem,52%)] ${
                  isDrawCaseSwitchNearby
                    ? 'scale-100 opacity-100 ring-2 ring-[#D4E9E2]/80'
                    : 'pointer-events-none -translate-y-2 opacity-0'
                }`}
                title="추첨 상황 선택"
                aria-label={`추첨 상황: ${activeDrawLabel}`}
              >
                <button
                  type="button"
                  onClick={() => selectAdjacentActiveDrawCase(-1)}
                  disabled={drawCases.length <= 1}
                  className="timer-draw-step-button inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--teacher-accent)] transition-colors hover:bg-[#D4E9E2] disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent md:h-10 md:w-10"
                  aria-label="이전 추첨 상황"
                  title="이전 추첨 상황"
                >
                  <ChevronLeft size={22} strokeWidth={3} />
                </button>
                <div className="inline-flex min-w-0 items-center justify-center gap-1.5 text-[clamp(0.98rem,1.95vw,1.28rem)] font-extrabold">
                  <Sparkles size={19} className="shrink-0 text-[#CBA258]" />
                  <span className="truncate">{activeDrawLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={() => selectAdjacentActiveDrawCase(1)}
                  disabled={drawCases.length <= 1}
                  className="timer-draw-step-button inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--teacher-accent)] transition-colors hover:bg-[#D4E9E2] disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent md:h-10 md:w-10"
                  aria-label="다음 추첨 상황"
                  title="다음 추첨 상황"
                >
                  <ChevronRight size={22} strokeWidth={3} />
                </button>
              </div>
            </div>
            <div className="relative z-[60] mt-2 shrink-0 md:mt-3 lg:mt-4">
              <div className={`clock-display editorial-clock-display text-[clamp(3.7rem,8.5vw,9.8rem)] leading-none font-bold tracking-tight transition-colors duration-1000 xl:text-[clamp(4.1rem,7.8vw,10.2rem)] ${colorClass}`}>
                {formatTime(displayTimeLeft)}
              </div>
            </div>
            <div className="timer-status-row relative z-[60] mt-3 flex w-full max-w-[40rem] flex-wrap items-center justify-center gap-3 md:mt-4 xl:max-w-[45rem]">
              <div className={`inline-manual-timer-shell ${isExtraTimerVisible ? 'inline-manual-timer-shell-open' : ''}`}>
                <button
                  type="button"
                  onClick={() => {
                    setIsDrawCaseMenuOpen(false);
                    setIsYoutubePanelOpen(false);
                    setIsClasswordPanelOpen(false);
                    setIsCurrencyPanelOpen(false);
                    setIsExtraTimerVisible((previous) => !previous);
                  }}
                  className={`status-medallion timer-primary-chip inline-manual-timer-button inline-flex min-h-[4.3rem] min-w-[13rem] items-center justify-center gap-3 rounded-full border-2 px-5 py-3 text-[clamp(1.2rem,2.8vw,1.85rem)] font-extrabold leading-none tracking-[-0.01em] ${scheduleTypeBadgeClass}`}
                  aria-expanded={isExtraTimerVisible}
                  aria-controls="inline-manual-timer-panel"
                  aria-label={`${scheduleTypeLabel}, ${scheduleStatusDetail}. 보조 타이머 ${isExtraTimerVisible ? '닫기' : '열기'}`}
                  title={isExtraTimerVisible ? '보조 타이머 닫기' : '보조 타이머 열기'}
                >
                  {timerType === 'break' ? <Coffee size={30} strokeWidth={2.3} /> : timerType === 'lunch' ? <Utensils size={30} strokeWidth={2.3} /> : timerType === 'class' || timerType === 'morning' ? <CalendarClock size={30} strokeWidth={2.3} /> : <Timer size={30} strokeWidth={2.3} />}
                  <span className="inline-manual-timer-label min-w-0 truncate">{scheduleTypeLabel}</span>
                </button>
                <div
                  id="inline-manual-timer-panel"
                  className="inline-manual-timer-panel"
                  aria-hidden={!isExtraTimerVisible}
                  inert={!isExtraTimerVisible}
                >
                  <div
                    className={`manual-timer-display manual-timer-display-input inline-manual-timer-display flex items-baseline font-mono font-bold leading-none tracking-tight ${manualClockClass}`}
                    aria-label="보조 타이머 시간"
                    title="보조 타이머 시간 수정"
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      value={isManualTimeEditing && manualEditingPart === 'minutes'
                        ? manualMinutesInputValue
                        : Math.floor(manualTimeLeft / 60).toString().padStart(2, '0')}
                      onFocus={(event) => {
                        setManualMinutesInputValue(Math.floor(manualTimeLeft / 60).toString().padStart(2, '0'));
                        setIsManualTimeEditing(true);
                        setManualEditingPart('minutes');
                        event.currentTarget.select();
                      }}
                      onChange={(event) => {
                        setManualMinutesInputValue(event.target.value.replace(/\D/g, '').slice(0, 3));
                      }}
                      onBlur={() => commitManualTimeInput('minutes')}
                      onKeyDown={(event) => {
                        if (isComposingKeyboardEvent(event)) return;
                        if (event.key === 'Enter') {
                          event.currentTarget.blur();
                          return;
                        }

                        if (event.key === 'Escape') {
                          skipManualTimeCommitRef.current = true;
                          event.currentTarget.blur();
                        }
                      }}
                      className="manual-timer-display-part manual-timer-display-part-minutes bg-transparent text-right outline-none"
                      aria-label="보조 타이머 분"
                    />
                    <span className="manual-timer-display-colon select-none" aria-hidden="true">:</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={isManualTimeEditing && manualEditingPart === 'seconds'
                        ? manualSecondsInputValue
                        : (manualTimeLeft % 60).toString().padStart(2, '0')}
                      onFocus={(event) => {
                        setManualSecondsInputValue((manualTimeLeft % 60).toString().padStart(2, '0'));
                        setIsManualTimeEditing(true);
                        setManualEditingPart('seconds');
                        event.currentTarget.select();
                      }}
                      onChange={(event) => {
                        setManualSecondsInputValue(event.target.value.replace(/\D/g, '').slice(0, 2));
                      }}
                      onBlur={() => commitManualTimeInput('seconds')}
                      onKeyDown={(event) => {
                        if (isComposingKeyboardEvent(event)) return;
                        if (event.key === 'Enter') {
                          event.currentTarget.blur();
                          return;
                        }

                        if (event.key === 'Escape') {
                          skipManualTimeCommitRef.current = true;
                          event.currentTarget.blur();
                        }
                      }}
                      className="manual-timer-display-part manual-timer-display-part-seconds bg-transparent text-left outline-none"
                      aria-label="보조 타이머 초"
                    />
                  </div>
                  <div className="inline-manual-timer-actions">
                    <button
                      onClick={toggleTimer}
                      className={`round-action inline-manual-action inline-flex items-center justify-center rounded-full text-white shadow-md ${
                        manualIsRunning ? 'round-action-pause' : 'round-action-play'
                      }`}
                      type="button"
                      title={manualIsRunning ? '보조 타이머 일시정지' : '보조 타이머 시작'}
                      aria-label={manualIsRunning ? '보조 타이머 일시정지' : '보조 타이머 시작'}
                    >
                      {manualIsRunning ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
                    </button>
                    <button
                      onClick={resetTimer}
                      className="round-action round-action-reset inline-manual-action inline-flex items-center justify-center rounded-full text-[var(--teacher-text-secondary)] shadow-md"
                      type="button"
                      title="보조 타이머 초기화"
                      aria-label="보조 타이머 초기화"
                    >
                      <RotateCcw size={16} />
                    </button>
                    <button
                      onClick={clearManualTimer}
                      className="round-action round-action-reset inline-manual-action inline-flex items-center justify-center rounded-full text-[var(--teacher-text-secondary)] shadow-md"
                      type="button"
                      title="보조 타이머 시간 초기화"
                      aria-label="보조 타이머 시간 초기화"
                    >
                      <Trash2 size={15} />
                    </button>
                    <button
                      onClick={() => setIsExtraTimerVisible(false)}
                      className="round-action round-action-reset inline-manual-action inline-manual-close-action inline-flex items-center justify-center rounded-full text-[var(--teacher-text-secondary)] shadow-md"
                      type="button"
                      title="보조 타이머 닫기"
                      aria-label="보조 타이머 닫기"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="inline-manual-timer-progress" aria-hidden="true">
                    <span style={{ width: `${manualProgress * 100}%` }} />
                  </div>
                  <div className="inline-manual-timer-presets">
                    {MANUAL_TIMER_PRESETS.map((preset) => (
                      <button
                        key={preset.seconds}
                        onClick={() => addManualPreset(preset.seconds)}
                        className="manual-timer-preset-button inline-manual-preset"
                        type="button"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {classPrepState.stage !== 'idle' ? (
                <button
                  type="button"
                  onClick={() => setClassPrepRelease({ dateKey: classPrepState.target.dateKey, slotId: classPrepState.target.slotId })}
                  className="timer-class-prep-release inline-flex min-h-[3rem] items-center justify-center gap-2 rounded-full border-2 border-[var(--teacher-border-strong)] bg-[var(--teacher-surface)] px-5 text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-accent)] transition-colors hover:bg-[#EDF7F1]"
                >
                  {classPrepState.stage === 'locked' ? <LockOpen size={22} strokeWidth={2.5} /> : <Lock size={22} strokeWidth={2.5} />}
                  {classPrepState.stage === 'locked' ? '학생 화면 잠금 해제' : '이번 잠금 끄기'}
                </button>
              ) : null}
            </div>
          </div>

          {/* Right: Controls & Presets */}
          <div className="control-pane editorial-control-pane relative flex min-h-0 w-full flex-col gap-4 overflow-hidden border-t border-[var(--teacher-border)]/50 p-5 sm:p-6 lg:w-auto lg:border-l lg:border-t-0 lg:px-7 lg:py-7 xl:px-8 xl:py-8">
            {isClasswordPanelOpen ? (
              <div id="timer-classword-panel" className="timer-classword-panel docked-utility-panel utility-pane-anchor pointer-events-none absolute inset-x-0 top-0 bottom-[5.65rem] z-[120] flex flex-col justify-end p-3 sm:bottom-[5.85rem] sm:p-4 lg:bottom-[5.43rem] lg:p-5">
                <section className="timer-classword-panel-card content-fit-utility-card utility-pane-card pointer-events-auto flex min-h-0 w-full flex-col overflow-hidden" aria-labelledby="teacher-classword-utility-today-title">
                  <div className="timer-classword-panel-scroll is-board-only custom-scrollbar">
                    <Suspense fallback={<TeacherPanelLoadFallback />}>
                      <TeacherClasswordPanel
                        profileAssignments={studentLife.failureProfileAssignments}
                        surface="utility"
                        onUtilityClose={() => {
                          setIsClasswordPanelOpen(false);
                          window.requestAnimationFrame(() => classwordPanelTriggerRef.current?.focus({ preventScroll: true }));
                        }}
                      />
                    </Suspense>
                  </div>
                </section>
              </div>
            ) : null}
            <div className="schedule-board schedule-board-compact editorial-schedule-board flex w-full min-h-[23rem] flex-1 flex-col rounded-[2.35rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 text-left shadow-sm sm:min-h-[27rem] sm:p-5 lg:min-h-0">
              {hasMountedScheduleYoutubePlayer && scheduleYoutubeVideoIds.length > 0 ? (
                <div
                  className={`shrink-0 overflow-hidden rounded-[1.8rem] bg-[var(--teacher-surface)] transition-[margin,max-height,border-color,opacity,box-shadow] duration-300 ${
                    isScheduleYoutubeVisible
                      ? 'mb-3 max-h-[42rem] border border-[var(--teacher-border)] opacity-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.82)]'
                      : 'pointer-events-none mt-0 max-h-0 border border-transparent opacity-0 shadow-none'
                  }`}
                  aria-hidden={!isScheduleYoutubeVisible}
                >
                  <div className="aspect-video w-full bg-[#F3E9DE]">
                    <ScheduleYoutubePlayer
                      videoIds={scheduleYoutubeVideoIds}
                      shouldAutoplay={shouldAutoplayScheduleYoutube}
                      selectedIndex={boundedActiveScheduleYoutubeIndex}
                      selectionRequestId={scheduleYoutubeSelectionRequestId}
                      pauseRequestId={scheduleYoutubePauseRequestId}
                      onActiveIndexChange={setActiveScheduleYoutubeIndex}
                      onVideoMetadataChange={updateScheduleYoutubeMetadataFromPlayer}
                    />
                  </div>
                  <div className="border-t border-[var(--teacher-border)] bg-white/92 px-3 py-2">
                    <p className="truncate text-[0.78rem] font-extrabold leading-6 text-[var(--teacher-text)]">
                      <span className="mr-1 text-[var(--teacher-accent)]">
                        {boundedActiveScheduleYoutubeIndex + 1}/{scheduleYoutubeCount}
                      </span>
                      {activeScheduleYoutubeItem?.title || '영상'}
                    </p>
                    <div
                      className={`overflow-hidden transition-[margin,max-height,opacity] duration-300 ${
                        isScheduleYoutubePlaylistOpen
                          ? 'mt-2 max-h-[12rem] opacity-100'
                          : 'mt-0 max-h-0 opacity-0'
                      }`}
                    >
                      <ol className="max-h-[11.5rem] space-y-1 overflow-y-auto pr-1">
                        {scheduleYoutubePlaylistItems.map((item) => (
                          <li key={item.url}>
                            <button
                              type="button"
                              onClick={() => playScheduleYoutubePlaylistItem(item.number - 1)}
                              className={`grid w-full grid-cols-[2rem_minmax(0,1fr)] items-center gap-2 rounded-[0.8rem] border px-2 py-1.5 text-left transition-colors hover:border-[var(--teacher-border-strong)] hover:bg-[var(--teacher-surface-muted)] ${
                                item.isActive
                                  ? 'border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] text-[var(--teacher-accent)]'
                                  : 'border-[#E9DED2] bg-[var(--teacher-surface)] text-[var(--teacher-text-secondary)]'
                              }`}
                              title={`${item.number}번 영상 재생: ${item.title}`}
                              aria-label={`${item.number}번 영상 재생: ${item.title}`}
                            >
                              <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[0.72rem] font-black ${
                                item.isActive ? 'bg-[var(--teacher-accent)] text-white' : 'bg-[#F3E9DE] text-[var(--teacher-text-secondary)]'
                              }`}>
                                {item.number}
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-[0.76rem] font-extrabold">
                                  {item.number}. {item.title}
                                </span>
                                {item.channelTitle ? (
                                  <span className="block truncate text-[0.64rem] font-bold opacity-70">{item.channelTitle}</span>
                                ) : null}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ol>
                      <div className="mt-2 flex items-center justify-end gap-2 border-t border-[#E9DED2] pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsScheduleYoutubeVisible(false);
                            setShouldAutoplayScheduleYoutube(false);
                            setIsScheduleYoutubePlaylistOpen(false);
                          }}
                          className="inline-flex h-8 items-center justify-center rounded-full px-3 text-[0.7rem] font-extrabold text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)]"
                        >
                          숨기기
                        </button>
                        <button
                          type="button"
                          onClick={clearScheduleYoutubeUrl}
                          className="inline-flex h-8 items-center justify-center rounded-full px-3 text-[0.7rem] font-extrabold text-[#B15F49] transition-colors hover:bg-[var(--teacher-surface)]"
                        >
                          목록 비우기
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="schedule-content-area relative min-h-0 flex flex-1 flex-col">
                <div className="schedule-panel-header relative z-20 flex min-h-12 min-w-0 shrink-0 items-center justify-between gap-3 border-b border-[var(--teacher-border)] pb-3">
                  <time
                    dateTime={formatDateKey(adjustedScheduleNow)}
                    className="flex min-w-0 items-baseline gap-[clamp(0.4rem,1.6cqw,0.65rem)] whitespace-nowrap text-[#1D1D1F]"
                  >
                    <span className="truncate text-[clamp(1.75rem,8cqw,2.125rem)] font-extrabold leading-none tracking-[-0.035em]">
                      {scheduleMonthDayLabel}
                    </span>
                    <span className="shrink-0 text-[clamp(1.1rem,4.5cqw,1.35rem)] font-semibold leading-none tracking-[-0.02em] text-[#77777D]">
                      {scheduleWeekdayLabel}
                    </span>
                    {isWinterTheme ? <TeacherWinterDateFlake /> : null}
                  </time>
                  <div className="schedule-panel-actions flex min-w-0 shrink-0 flex-wrap items-center justify-end gap-2">
                    {scheduleYoutubeCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setIsScheduleYoutubeVisible(true);
                          setHasMountedScheduleYoutubePlayer(true);
                          setIsScheduleYoutubePlaylistOpen((previous) => !previous);
                        }}
                        className={`inline-flex shrink-0 items-center justify-center rounded-full border px-3 py-1.5 text-[0.76rem] font-extrabold transition-colors ${
                          isScheduleYoutubePlaylistOpen
                            ? 'border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] text-[var(--teacher-accent)]'
                            : 'border-[#D9C8B6] bg-white text-[var(--teacher-text-secondary)] hover:border-[var(--teacher-border-strong)] hover:bg-[var(--teacher-surface-muted)]'
                        }`}
                        title={isScheduleYoutubePlaylistOpen ? '재생목록 닫기' : '재생목록 열기'}
                        aria-label={isScheduleYoutubePlaylistOpen ? '재생목록 닫기' : '재생목록 열기'}
                        aria-expanded={isScheduleYoutubePlaylistOpen}
                      >
                        {scheduleYoutubeCount}개 영상
                      </button>
                    ) : null}
                    <TeacherSaveFailureWarning returnFocusRef={settingsTriggerRef} />
                    <TeacherRewardAudit />
                    <StorageAvailabilityBanner actor={0} />
                    <button
                      ref={settingsTriggerRef}
                      type="button"
                      onClick={() => {
                        setIsDrawCaseMenuOpen(false);
                        setIsClasswordPanelOpen(false);
                        setIsCurrencyPanelOpen(false);
                        setIsQuestionSubmissionPanelOpen(false);
                        setEditingDay(getCurrentScheduleWeekday(scheduleClockOffsetSeconds));
                        closeScheduleCopy();
                        setIsSettingsMaterialMounted(true);
                        setIsSettingsOpen(true);
                      }}
                      className="schedule-settings-button inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--teacher-border)] bg-white text-[var(--teacher-accent)] transition-colors hover:border-[var(--teacher-border-strong)] hover:bg-[var(--teacher-surface-muted)]"
                      title="설정"
                      aria-label="설정"
                    >
                      <Settings size={19} strokeWidth={2.35} />
                    </button>
                  </div>
                </div>
                {currentDaySchedule.length === 0 ? (
                  <div className="schedule-empty-state flex min-h-[15.5rem] flex-1 flex-col items-center justify-center gap-3 rounded-[1.9rem] border border-dashed border-[#D8C7B4] bg-white/62 px-5 py-12 text-center text-[var(--teacher-text-secondary)]/74 sm:min-h-[18rem]">
                    <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#F3F8F1] text-[#6B8B63] shadow-inner shadow-[#E8F0E4]">
                      <CalendarClock size={26} />
                    </div>
                    <p className="text-[1.55rem] font-bold leading-tight text-[#B89E87] sm:text-[1.8rem]">일정이 없습니다.</p>
                  </div>
                ) : (
                  <ul ref={scheduleListRef} className="schedule-scroll schedule-scroll-stack custom-scrollbar min-h-[15rem] flex-1 overflow-y-auto pb-1 pr-2 pt-2 text-base text-[var(--teacher-text-secondary)]/90 sm:min-h-[18rem] lg:min-h-0 lg:text-lg">
                    {currentDaySchedule.map((s) => {
                      const isThisSlot = currentMinsForScheduleView >= s.start && currentMinsForScheduleView < s.end;
                      const scheduleSubject = getWeeklySubject(weeklySubjects, currentSubjectWeekKey, today, s);
                      const periodNumber = getSchedulePeriodNumber(s);
                      const shouldShowSubject = s.type === 'class' && scheduleSubject.length > 0 && periodNumber !== null;
                      const scheduleRowTitle = shouldShowSubject
                        ? `${periodNumber}. ${scheduleSubject}`
                        : periodNumber !== null
                          ? `${periodNumber}교시`
                          : getScheduleSlotDisplayTitle(s, scheduleSubject);
                      const isCompactScheduleRow = s.type === 'morning' || s.type === 'break' || s.type === 'lunch';

                      return (
                        <li
                          key={s.id}
                          ref={(el) => {
                            scheduleSlotRefs.current[s.id] = el;
                          }}
                          className={`schedule-row schedule-row-spacious ${isCompactScheduleRow ? 'schedule-row-compact' : ''} grid items-center rounded-xl transition-colors ${isThisSlot ? 'schedule-row-active font-bold text-white shadow-md' : 'schedule-row-idle'}`}
                        >
                          <span className="schedule-row-title-wrap min-w-0">
                            {shouldShowSubject ? (
                              <span className="schedule-row-subject">{scheduleRowTitle}</span>
                            ) : (
                              <span className="schedule-row-title font-semibold">
                                {scheduleRowTitle}
                              </span>
                            )}
                          </span>
                          <span className="schedule-row-time font-mono">{formatMinutesToTime(s.start)} - {formatMinutesToTime(s.end)}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <div className="schedule-quick-actions editorial-quick-actions grid w-full shrink-0 grid-cols-5 gap-3">
              <div className="relative min-w-0">
                <button
                  ref={currencyPanelTriggerRef}
                  type="button"
                  onClick={() => {
                    void playAnnouncementSound('pop');
                    setIsExtraTimerVisible(false);
                    setIsYoutubePanelOpen(false);
                    setIsClasswordPanelOpen(false);
                    setIsQuestionSubmissionPanelOpen(false);
                    setIsCurrencyPanelOpen((previous) => !previous);
                  }}
                  className={`announcement-launch-button editorial-utility-button flex min-h-[5.9rem] w-full items-center justify-center rounded-[1.65rem] px-3 py-3 text-center text-[var(--teacher-text-secondary)] ${
                    isCurrencyPanelOpen ? 'border-[#BFD4B2] bg-[var(--teacher-surface-muted)]/96 hover:bg-[var(--teacher-surface-muted)]' : ''
                  }`}
                  aria-expanded={isCurrencyPanelOpen}
                  aria-controls={isCurrencyPanelOpen ? 'timer-currency-panel' : undefined}
                  aria-label={isCurrencyPanelOpen ? '화폐 닫기' : '화폐 열기'}
                  title="화폐"
                >
                  <div className="announcement-launch-icon inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--teacher-surface)] text-[var(--teacher-accent)]">
                    <Coins size={22} />
                  </div>
                </button>
              </div>
              <div className="relative min-w-0">
                <button
                  ref={youtubePanelTriggerRef}
                  onClick={() => {
                    void playAnnouncementSound('pop');
                    setIsExtraTimerVisible(false);
                    setIsClasswordPanelOpen(false);
                    setIsCurrencyPanelOpen(false);
                    setIsQuestionSubmissionPanelOpen(false);
                    setIsYoutubePanelOpen((previous) => !previous);
                  }}
                  className={`announcement-launch-button editorial-utility-button flex min-h-[5.9rem] w-full items-center justify-center rounded-[1.65rem] px-3 py-3 text-center text-[var(--teacher-text-secondary)] ${
                    scheduleYoutubeCount > 0
                      ? 'border-[#BFD4B2] bg-[var(--teacher-surface-muted)]/96 hover:bg-[var(--teacher-surface-muted)]'
                      : ''
                  }`}
                  aria-expanded={isYoutubePanelOpen}
                  aria-controls={isYoutubePanelOpen ? 'timer-youtube-panel' : undefined}
                  aria-label="유튜브 재생목록"
                  title="유튜브 재생목록"
                  type="button"
                >
                  <div className="announcement-launch-icon inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--teacher-surface)] text-[var(--teacher-accent)]">
                    <Music size={22} />
                  </div>
                </button>
              </div>
                <button
                  ref={classwordPanelTriggerRef}
                  onClick={() => {
                  void playAnnouncementSound('pop');
                  setIsYoutubePanelOpen(false);
                  setIsExtraTimerVisible(false);
                  setIsCurrencyPanelOpen(false);
                  setIsQuestionSubmissionPanelOpen(false);
                  setIsClasswordPanelOpen((previous) => !previous);
                }}
                className={`announcement-launch-button editorial-utility-button flex min-h-[5.9rem] w-full items-center justify-center rounded-[1.65rem] px-3 py-3 text-center text-[var(--teacher-text-secondary)] ${
                  isClasswordPanelOpen ? 'border-[#BFD4B2] bg-[var(--teacher-surface-muted)]/96 hover:bg-[var(--teacher-surface-muted)]' : ''
                }`}
                aria-expanded={isClasswordPanelOpen}
                aria-controls={isClasswordPanelOpen ? 'timer-classword-panel' : undefined}
                aria-label={isClasswordPanelOpen ? '낱말판 닫기' : '낱말판 열기'}
                title="낱말판"
                type="button"
              >
                <div className="announcement-launch-icon inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--teacher-surface)] text-[var(--teacher-accent)]">
                  <LetterText size={22} />
                </div>
              </button>
              <button
                ref={questionPanelTriggerRef}
                onClick={() => {
                  void playAnnouncementSound('pop');
                  setIsYoutubePanelOpen(false);
                  setIsClasswordPanelOpen(false);
                  setIsCurrencyPanelOpen(false);
                  setIsExtraTimerVisible(false);
                  setIsQuestionSubmissionPanelOpen((previous) => !previous);
                }}
                className={`announcement-launch-button editorial-utility-button flex min-h-[5.9rem] w-full items-center justify-center rounded-[1.65rem] px-3 py-3 text-center text-[var(--teacher-text-secondary)] ${
                  isQuestionSubmissionPanelOpen ? 'border-[#BFD4B2] bg-[var(--teacher-surface-muted)]/96 hover:bg-[var(--teacher-surface-muted)]' : ''
                }`}
                aria-expanded={isQuestionSubmissionPanelOpen}
                aria-controls={isQuestionSubmissionPanelOpen ? 'timer-question-submission-panel' : undefined}
                aria-label={isQuestionSubmissionPanelOpen ? '질문 제출 현황 닫기' : '질문 제출 현황 열기'}
                title="질문 제출 현황"
                type="button"
              >
                <div className="announcement-launch-icon inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--teacher-surface)] text-[var(--teacher-accent)]">
                  <MessageCircleQuestion size={22} />
                </div>
              </button>
              <button
                ref={announcementLaunchButtonRef}
                onClick={() => {
                  void playAnnouncementSound('pop');
                  setIsYoutubePanelOpen(false);
                  setIsClasswordPanelOpen(false);
                  setIsCurrencyPanelOpen(false);
                  setIsQuestionSubmissionPanelOpen(false);
                  setIsAnnouncementOpen(true);
                }}
                className="announcement-launch-button editorial-utility-button flex min-h-[5.9rem] w-full items-center justify-center rounded-[1.65rem] px-3 py-3 text-center text-[var(--teacher-text-secondary)]"
                aria-label="알림장"
                title="알림장"
                type="button"
              >
                <div className="announcement-launch-icon inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--teacher-surface)] text-[var(--teacher-accent)]">
                  <NotebookText size={22} />
                </div>
              </button>
            </div>

            {isCurrencyPanelOpen ? (
              <div id="timer-currency-panel" className="currency-panel docked-utility-panel utility-pane-anchor pointer-events-none absolute inset-x-0 top-0 bottom-[5.65rem] z-[120] flex flex-col justify-end p-3 sm:bottom-[5.85rem] sm:p-4 lg:bottom-[5.43rem] lg:p-5">
                <div className="content-fit-utility-card utility-pane-card pointer-events-auto flex min-h-0 w-full flex-col rounded-[1.45rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)]/98 p-3 shadow-[0_22px_44px_rgba(95,71,50,0.16)] backdrop-blur-sm">
                  <div className="min-h-0 flex-1 overflow-y-auto rounded-[1.25rem] border border-[var(--teacher-border)] bg-white/92 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                    <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#E9DED2] pb-3">
                      <div className="min-w-0">
                        <h3 className="section-title text-[1.05rem] font-extrabold text-[var(--teacher-text)]">화폐</h3>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setIsCurrencyPanelOpen(false);
                            setEditingCurrencyNumber(null);
                            setIsCurrencyDeductionVisible(false);
                            setCurrencyDeductionReason('');
                            setCurrencyDeductionError('');
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)]"
                          title="화폐 닫기"
                          aria-label="화폐 닫기"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>

                    <div
                      className="mb-3 grid grid-cols-3 rounded-[1rem] border-2 border-[var(--teacher-border)] bg-[#F1F7F3] p-1"
                      role="group"
                      aria-label="화폐 조정 대상"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setCurrencyAdjustmentTarget('student');
                          setCurrencyAdjustmentSummary(null);
                        }}
                        className={`h-11 rounded-[0.75rem] text-[0.88rem] font-extrabold transition-[background-color,transform] active:scale-[0.98] ${
                          currencyAdjustmentTarget === 'student'
                            ? 'bg-white text-[var(--teacher-accent)] shadow-[0_2px_7px_rgba(48,86,68,0.12)]'
                            : 'text-[#708078] hover:bg-white/60'
                        }`}
                        aria-pressed={currencyAdjustmentTarget === 'student'}
                      >
                        개인
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrencyAdjustmentTarget('group');
                          setCurrencyAdjustmentSummary(null);
                          setCurrencyStudentNumberInput('');
                          setIsCurrencyDirectInputVisible(false);
                          setIsCurrencyDeductionVisible(false);
                          setEditingCurrencyNumber(null);
                        }}
                        className={`h-11 rounded-[0.75rem] text-[0.88rem] font-extrabold transition-[background-color,transform] active:scale-[0.98] ${
                          currencyAdjustmentTarget === 'group'
                            ? 'bg-white text-[var(--teacher-accent)] shadow-[0_2px_7px_rgba(48,86,68,0.12)]'
                            : 'text-[#708078] hover:bg-white/60'
                        }`}
                        aria-pressed={currencyAdjustmentTarget === 'group'}
                      >
                        모둠
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrencyAdjustmentTarget('all');
                          setCurrencyAdjustmentSummary(null);
                          setCurrencyStudentNumberInput('');
                          setIsCurrencyDirectInputVisible(false);
                          setIsCurrencyDeductionVisible(false);
                          setEditingCurrencyNumber(null);
                        }}
                        className={`h-11 rounded-[0.75rem] text-[0.88rem] font-extrabold transition-[background-color,transform] active:scale-[0.98] ${
                          currencyAdjustmentTarget === 'all'
                            ? 'bg-[var(--teacher-accent)] !text-white shadow-[0_3px_8px_rgba(0,98,65,0.2)]'
                            : 'text-[#708078] hover:bg-white/60'
                        }`}
                        aria-pressed={currencyAdjustmentTarget === 'all'}
                      >
                        전체
                      </button>
                    </div>

                    <div className="teacher-currency-save-progress-slot">
                      {hasPendingCurrencyChange ? (
                        <div className="teacher-currency-save-progress" role="progressbar" aria-label="고마 변경 저장 중">
                          <span />
                        </div>
                      ) : null}
                    </div>

                    {currencyDeductionError && !isCurrencyDeductionVisible ? (
                      <p className="mb-3 text-[0.76rem] font-bold text-[#A34F45]" role="alert">{currencyDeductionError}</p>
                    ) : null}

                    {CURRENCY_STUDENT_NUMBERS.some(number => (studentEconomyStates[String(number)]?.pendingDeductions.length ?? 0) > 0) ? (
                      <section className="mb-3 rounded-[var(--apple-radius-control)] bg-[var(--apple-surface-muted)] p-3" aria-label="차감 대기 내역">
                        <h3 className="mb-1 text-sm font-bold">차감 대기</h3>
                        <ul className="max-h-40 space-y-0.5 overflow-y-auto">{CURRENCY_STUDENT_NUMBERS.flatMap(number => {
                          const pending = studentEconomyStates[String(number)]?.pendingDeductions ?? [];
                          const reasons = Array.from(new Set(pending.map(item => item.teacherReason.split(' · ')[0])));
                          return pending.length > 0 ? [<li key={number} className="flex items-baseline gap-2 text-sm">
                            <strong className="shrink-0">{number}번 · {getPendingTeacherDeductionAmount(pending)}고마</strong>
                            <span className="min-w-0 truncate text-[var(--teacher-text-muted,inherit)]" title={reasons.join(', ')}>{reasons.join(', ')}</span>
                          </li>] : [];
                        })}</ul>
                      </section>
                    ) : null}

                    {currencyAdjustmentTarget === 'student' ? (
                      <div className="mb-3 rounded-[1.15rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] p-3">
                        <div className="currency-student-number-row flex items-center gap-2">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.95rem] bg-[var(--teacher-surface-muted)] text-[var(--teacher-accent)]">
                            <Search size={18} strokeWidth={2.5} />
                          </div>
                          <input
                            ref={currencyStudentNumberInputRef}
                            id="currency-student-number"
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={2}
                            value={currencyStudentNumberInput}
                            onChange={handleCurrencyStudentNumberInputChange}
                            className="h-12 min-w-0 flex-1 rounded-[0.95rem] border-2 border-[var(--teacher-border)] bg-white px-4 text-center font-mono text-[1.35rem] font-black leading-none text-[var(--teacher-accent)] outline-none transition-colors placeholder:text-[#AFC3BA] focus:border-[var(--teacher-accent)] focus:bg-[#FDFFFC]"
                            placeholder="번호"
                            aria-label="학생 번호 입력"
                            aria-invalid={isCurrencyStudentNumberInvalid}
                            aria-describedby={isCurrencyStudentNumberInvalid ? 'currency-student-number-error' : undefined}
                          />
                        </div>
                        {isCurrencyStudentNumberInvalid ? (
                          <p id="currency-student-number-error" className="mt-2 text-[0.78rem] font-bold text-[#A34F45]">
                            1~23번만 입력할 수 있어요.
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    {currencyAdjustmentTarget === 'group' ? (
                      <div className="mb-3 rounded-[1.15rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="text-[0.82rem] font-extrabold text-[#466258]" aria-live="polite">
                            {selectedCurrencyGroupCount}명 선택
                          </p>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setCurrencyGroupStudentNumbers([...CURRENCY_STUDENT_NUMBERS]);
                                setCurrencyAdjustmentSummary(null);
                              }}
                              className="h-8 rounded-[0.7rem] px-2.5 text-[0.72rem] font-extrabold text-[var(--teacher-accent)] transition-colors hover:bg-[var(--teacher-surface-muted)]"
                            >
                              전체 선택
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCurrencyGroupStudentNumbers([]);
                                setCurrencyAdjustmentSummary(null);
                              }}
                              className="h-8 rounded-[0.7rem] px-2.5 text-[0.72rem] font-extrabold text-[#708078] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-45"
                              disabled={selectedCurrencyGroupCount === 0}
                            >
                              선택 해제
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6" role="group" aria-label="모둠 학생 번호 선택">
                          {CURRENCY_STUDENT_NUMBERS.map((studentNumber) => {
                            const isSelected = currencyGroupStudentNumbers.includes(studentNumber);
                            return (
                              <button
                                key={studentNumber}
                                type="button"
                                onClick={() => toggleCurrencyGroupStudentNumber(studentNumber)}
                                className={`h-10 rounded-[0.8rem] border-2 font-mono text-[0.92rem] font-black transition-colors ${
                                  isSelected
                                    ? 'border-[var(--teacher-accent)] text-white'
                                    : 'border-[#D5E4DC] bg-white text-[#385348] hover:border-[var(--teacher-border-strong)] hover:bg-[var(--teacher-surface-muted)]'
                                }`}
                                aria-pressed={isSelected}
                                aria-label={`${studentNumber}번 ${isSelected ? '선택 해제' : '선택'}`}
                              >
                                {studentNumber}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    {currencyAdjustmentTarget === 'student' && editingCurrencyNumber !== null && selectedCurrencyBalance !== null ? (
                      <div className="mb-3 rounded-[1.15rem] border-2 border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] p-3 shadow-[0_8px_18px_rgba(0,98,65,0.06)]">
                        <div className="flex items-center gap-1.5">
                          <div className="flex h-11 w-12 shrink-0 items-center justify-center rounded-[0.9rem] bg-[var(--teacher-accent)] text-white shadow-[0_6px_12px_rgba(0,98,65,0.18)]">
                            <span className="font-mono text-[1.2rem] font-black leading-none">{editingCurrencyNumber}</span>
                          </div>
                          <div className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center justify-center gap-x-1 gap-y-1.5 rounded-[0.85rem] border-2 border-[var(--teacher-border)] bg-white px-1.5 py-2 font-mono text-[0.78rem] font-black leading-none text-[#1F2523]" aria-label={`현재 보유 ${selectedCurrencyBalance}고마, 예금 ${selectedCurrencyDeposit}고마, 증권사 ${selectedCurrencyInvestment}고마`}>
                            <span className="inline-flex items-center gap-0.5" title="보유 고마">
                              <Coins size={13} className="shrink-0 text-[#B1772B]" aria-hidden="true" />
                              <span>{formatCurrencyAmount(selectedCurrencyBalance)}</span>
                            </span>
                            <span className="text-[#A8B5AF]" aria-hidden="true">+</span>
                            <span className="inline-flex items-center gap-0.5" title="은행 예금">
                              <Landmark size={13} className="shrink-0 text-[#39735B]" aria-hidden="true" />
                              <span>{formatCurrencyAmount(selectedCurrencyDeposit)}</span>
                            </span>
                            <span className="text-[#A8B5AF]" aria-hidden="true">+</span>
                            <span className="inline-flex items-center gap-0.5" title="증권사 현재 투자금">
                              <TrendingUp size={13} className="shrink-0 text-[#39735B]" aria-hidden="true" />
                              <span>{formatCurrencyAmount(selectedCurrencyInvestment)}</span>
                            </span>
                          </div>
                          {currencyAdjustmentSummary?.target === 'student' || pendingCurrencyDeltaFor('student', currencyStudentKey) !== 0 ? (
                            <div
                              className={`inline-flex h-9 min-w-[2.75rem] shrink-0 items-center justify-center rounded-[0.75rem] px-2 font-mono text-[0.72rem] font-black leading-none ring-1 ring-inset ${
                                displayedCurrencyDeltaFor('student', currencyStudentKey) < 0
                                  ? 'bg-[#F8ECE2] text-[#8A4B2B] ring-[#E7CDB8]'
                                  : 'bg-[#DFF1E8] text-[var(--teacher-accent)] ring-[#B8DACB]'
                              }`}
                              role="status"
                              aria-live="polite"
                              aria-label={`이번 증감 ${formatCurrencyAdjustmentSummary({ target: 'student', delta: displayedCurrencyDeltaFor('student', currencyStudentKey) })}고마${pendingCurrencyDeltaFor('student', currencyStudentKey) !== 0 ? ', 저장 중' : ''}`}
                            >
                              {formatCurrencyAdjustmentSummary({ target: 'student', delta: displayedCurrencyDeltaFor('student', currencyStudentKey) })}
                            </div>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => adjustCurrencyBalance(editingCurrencyNumber, -CURRENCY_BALANCE_STEP)}
                            className="inline-flex h-11 w-12 shrink-0 items-center justify-center rounded-[0.85rem] border-2 border-[var(--teacher-border)] bg-white font-mono text-[1.15rem] font-black text-[var(--teacher-text-secondary)] transition-[background-color,transform] hover:bg-[var(--teacher-surface)] active:scale-90 active:bg-[#F4E8DC]"
                            aria-label={`${editingCurrencyNumber}번 화폐 ${CURRENCY_BALANCE_STEP} 줄이기`}
                            title={`-${CURRENCY_BALANCE_STEP}`}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustCurrencyBalance(editingCurrencyNumber, CURRENCY_BALANCE_STEP)}
                            className="inline-flex h-11 w-12 shrink-0 items-center justify-center rounded-[0.85rem] border-2 border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] font-mono text-[1.15rem] font-black text-[var(--teacher-accent)] transition-[background-color,transform] hover:bg-[#DDF0E8] active:scale-90 active:bg-[#CDE8DC]"
                            aria-label={`${editingCurrencyNumber}번 화폐 ${CURRENCY_BALANCE_STEP} 늘리기`}
                            title={`+${CURRENCY_BALANCE_STEP}`}
                          >
                            +
                          </button>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            className={`inline-flex h-9 items-center justify-center rounded-[0.75rem] border text-[0.78rem] font-extrabold transition-[background-color,border-color,color] ${
                              isCurrencyDeductionVisible
                                ? 'border-[#C99365] bg-[#FFF1DF] text-[#7A4328]'
                                : 'border-[var(--teacher-border)] bg-white text-[var(--teacher-text-secondary)] hover:bg-[var(--teacher-surface)]'
                            }`}
                            aria-expanded={isCurrencyDeductionVisible}
                            aria-controls="currency-deduction-setting"
                            onClick={() => {
                              setIsCurrencyDeductionVisible((previous) => !previous);
                              setCurrencyDeductionTier(1);
                              setCurrencyDeductionReason('');
                              setCurrencyDeductionError('');
                              setIsCurrencyDirectInputVisible(false);
                            }}
                          >
                            차감
                          </button>
                          <button
                            type="button"
                            className={`inline-flex h-9 items-center justify-center rounded-[0.75rem] border text-[0.78rem] font-extrabold transition-[background-color,border-color,color] ${
                              isCurrencyDirectInputVisible
                                ? 'border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] text-[var(--teacher-accent)]'
                                : 'border-[var(--teacher-border)] bg-white text-[#466258] hover:bg-[#F7FBF9]'
                            }`}
                            aria-expanded={isCurrencyDirectInputVisible}
                            aria-controls="currency-direct-setting"
                            onClick={() => {
                              setIsCurrencyDirectInputVisible((previous) => !previous);
                              setIsCurrencyDeductionVisible(false);
                              setCurrencyDeductionError('');
                            }}
                          >
                            직접 설정
                          </button>
                        </div>
                        {currencyDeductionForm}
                        {isCurrencyDirectInputVisible ? (
                          <div id="currency-direct-setting" className="mt-2 flex items-center gap-2">
                            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-[0.85rem] border border-[var(--teacher-border)] bg-white px-3">
                              <input
                                type="number"
                                min={0}
                                max={CURRENCY_BALANCE_MAX}
                                step={1}
                                value={currencyBalanceInput}
                                onChange={(event) => setCurrencyBalanceInput(event.target.value)}
                                className="h-10 min-w-0 flex-1 bg-transparent text-right font-mono text-[1rem] font-black text-[#1F2523] outline-none"
                                aria-label={`${editingCurrencyNumber}번 화폐 직접 설정`}
                                autoFocus
                              />
                              <span className="shrink-0 text-[0.76rem] font-extrabold text-[#466258]">고마</span>
                            </label>
                            <button
                              type="button"
                              disabled={isCurrencyBalanceInputInvalid}
                              onClick={() => setCurrencyBalanceExactly(editingCurrencyNumber, parsedCurrencyBalanceInput)}
                              className="h-10 shrink-0 rounded-[0.85rem] bg-[var(--teacher-accent)] px-4 text-[0.82rem] font-extrabold text-white transition-colors hover:bg-[#004f35] disabled:cursor-not-allowed disabled:bg-[#9FB8AD]"
                            >
                              적용
                            </button>
                          </div>
                        ) : null}
                      </div>
                    ) : currencyAdjustmentTarget === 'group' ? (
                      <div className="mb-3 rounded-[1.15rem] border-2 border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] p-3 shadow-[0_8px_18px_rgba(0,98,65,0.06)]">
                        <div className="currency-all-action-row flex items-center gap-2.5">
                          <div
                            className="flex h-11 w-24 shrink-0 items-center justify-center rounded-[0.9rem] bg-[var(--teacher-accent)] px-1 text-white shadow-[0_6px_12px_rgba(0,98,65,0.18)]"
                            role="status"
                            aria-live="polite"
                          >
                            <span className="whitespace-nowrap text-[0.78rem] font-black leading-none">{selectedCurrencyGroupCount}명</span>
                          </div>
                          <output
                            className="min-w-0 flex-1 text-center font-mono text-sm font-black text-[var(--teacher-accent)]"
                            aria-label="선택한 학생 1명당 누적 증감"
                            aria-live="polite"
                          >
                            각 {formatCurrencyAdjustmentSummary({ target: 'group', delta: displayedGroupCurrencyDelta })}
                          </output>
                          <button
                            type="button"
                            onClick={() => adjustGroupCurrencyBalances(-CURRENCY_BALANCE_STEP)}
                            className="inline-flex h-11 w-12 shrink-0 items-center justify-center rounded-[0.85rem] border-2 border-[var(--teacher-border)] bg-white font-mono text-[1.15rem] font-black text-[var(--teacher-text-secondary)] transition-[background-color,transform] hover:bg-[var(--teacher-surface)] active:scale-90 active:bg-[#F4E8DC] disabled:cursor-not-allowed disabled:opacity-45"
                            aria-label={`선택한 학생 화폐 ${CURRENCY_BALANCE_STEP} 줄이기`}
                            title={`선택한 학생 -${CURRENCY_BALANCE_STEP}`}
                            disabled={selectedCurrencyGroupCount === 0}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustGroupCurrencyBalances(CURRENCY_BALANCE_STEP)}
                            className="inline-flex h-11 w-12 shrink-0 items-center justify-center rounded-[0.85rem] border-2 border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] font-mono text-[1.15rem] font-black text-[var(--teacher-accent)] transition-[background-color,transform] hover:bg-[#DDF0E8] active:scale-90 active:bg-[#CDE8DC] disabled:cursor-not-allowed disabled:opacity-45"
                            aria-label={`선택한 학생 화폐 ${CURRENCY_BALANCE_STEP} 늘리기`}
                            title={`선택한 학생 +${CURRENCY_BALANCE_STEP}`}
                            disabled={selectedCurrencyGroupCount === 0}
                          >
                            +
                          </button>
                        </div>
                        <button type="button" className="mt-2 min-h-11 w-full rounded-[0.75rem] border border-[var(--teacher-border)] bg-white text-sm font-bold text-[var(--teacher-text-secondary)]" disabled={selectedCurrencyGroupCount === 0 || isCurrencyDeductionSaving}
                          aria-expanded={isCurrencyDeductionVisible} aria-controls="currency-deduction-setting"
                          onClick={() => {
                            setIsCurrencyDeductionVisible(previous => !previous);
                            setCurrencyDeductionTier(1);
                            setCurrencyDeductionReason('');
                            setCurrencyDeductionError('');
                          }}>차감</button>
                        {currencyDeductionForm}
                      </div>
                    ) : currencyAdjustmentTarget === 'all' ? (
                      <div className="mb-3 rounded-[1.15rem] border-2 border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] p-3 shadow-[0_8px_18px_rgba(0,98,65,0.06)]">
                        <div className="currency-all-action-row flex items-center gap-2.5">
                          <div
                            className="flex h-11 w-24 shrink-0 items-center justify-center rounded-[0.9rem] bg-[var(--teacher-accent)] px-1 text-white shadow-[0_6px_12px_rgba(0,98,65,0.18)]"
                            role="status"
                            aria-live="polite"
                          >
                            {currencyAdjustmentSummary?.target === 'all' || pendingCurrencyDeltaFor('all', 'all') !== 0 ? (
                              <span
                                className="whitespace-nowrap text-[0.72rem] font-black leading-none text-white"
                                aria-label={`이번 증감 ${formatCurrencyAdjustmentSummary({ target: 'all', delta: displayedCurrencyDeltaFor('all', 'all') })}고마${pendingCurrencyDeltaFor('all', 'all') !== 0 ? ', 저장 중' : ''}`}
                              >
                                {formatCurrencyAdjustmentSummary({ target: 'all', delta: displayedCurrencyDeltaFor('all', 'all') })}
                              </span>
                            ) : (
                              <motion.span
                                key="currency-range"
                                initial={{ opacity: 0.45 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.12, ease: 'easeOut' }}
                                className="text-[0.88rem] font-black leading-none"
                              >
                                1–23
                              </motion.span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1" aria-hidden="true" />
                          <button
                            type="button"
                            onClick={() => adjustAllCurrencyBalances(-CURRENCY_BALANCE_STEP)}
                            className="inline-flex h-11 w-12 shrink-0 items-center justify-center rounded-[0.85rem] border-2 border-[var(--teacher-border)] bg-white font-mono text-[1.15rem] font-black text-[var(--teacher-text-secondary)] transition-[background-color,transform] hover:bg-[var(--teacher-surface)] active:scale-90 active:bg-[#F4E8DC]"
                            aria-label={`전체 화폐 ${CURRENCY_BALANCE_STEP} 줄이기`}
                            title={`전체 -${CURRENCY_BALANCE_STEP}`}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustAllCurrencyBalances(CURRENCY_BALANCE_STEP)}
                            className="inline-flex h-11 w-12 shrink-0 items-center justify-center rounded-[0.85rem] border-2 border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] font-mono text-[1.15rem] font-black text-[var(--teacher-accent)] transition-[background-color,transform] hover:bg-[#DDF0E8] active:scale-90 active:bg-[#CDE8DC]"
                            aria-label={`전체 화폐 ${CURRENCY_BALANCE_STEP} 늘리기`}
                            title={`전체 +${CURRENCY_BALANCE_STEP}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ) : null}

                  </div>
                </div>
              </div>
            ) : null}

            {isQuestionSubmissionPanelOpen ? (
              <div id="timer-question-submission-panel" className="question-submission-panel docked-utility-panel utility-pane-anchor pointer-events-none absolute inset-x-0 top-0 bottom-[5.65rem] z-[150] flex flex-col justify-end p-3 sm:bottom-[5.85rem] sm:p-4 lg:bottom-[5.43rem] lg:p-5">
                <div className="content-fit-utility-card question-submission-panel-card utility-pane-card pointer-events-auto flex min-h-0 w-full flex-col rounded-[1.45rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-3 shadow-[0_22px_44px_rgba(95,71,50,0.16)]">
                  <div className="question-submission-panel-scroll min-h-0 flex-1 overflow-y-auto rounded-[1.25rem] border border-[var(--teacher-border)] bg-white p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4EDE7] pb-3">
                      <div className="flex items-center gap-2 rounded-full bg-[var(--teacher-surface-muted)] px-3 py-1.5 text-[0.76rem] font-extrabold text-[var(--teacher-text)]">
                        <span className="sr-only">질문 제출 현황</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden="true" className="h-3 w-3 rounded-full bg-[#168657]" />
                          개인
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden="true" className="h-3 w-3 rounded-full bg-[#347FC4]" />
                          주제
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void refreshQuestionSubmissionStatuses()}
                          disabled={isQuestionSubmissionLoading}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#BFD8CB] bg-[var(--teacher-surface-muted)] text-[var(--teacher-accent)] transition-colors hover:bg-[#E6F4ED] disabled:cursor-not-allowed disabled:opacity-60"
                          title="제출 현황 새로고침"
                          aria-label="제출 현황 새로고침"
                        >
                          <RotateCcw size={14} className={isQuestionSubmissionLoading ? 'animate-spin' : ''} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsQuestionSubmissionPanelOpen(false)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)]"
                          title="질문 제출 현황 닫기"
                          aria-label="질문 제출 현황 닫기"
                        >
                          <X size={17} />
                        </button>
                      </div>
                    </div>

                    {questionSubmissionError ? (
                      <div className="mb-3 rounded-[1rem] border border-[#E4C5B9] bg-[var(--teacher-surface)] px-3 py-2.5 text-[0.78rem] font-bold leading-5 text-[#A34F45]">
                        {questionSubmissionError}
                      </div>
                    ) : null}

                    {questionSubmissionStatuses.length > 0 ? (
                      <TeacherQuestionSubmissionGrid statuses={questionSubmissionStatuses} />
                    ) : (
                      <div className="rounded-[1rem] border border-dashed border-[#CFE3D8] bg-[var(--teacher-surface-muted)] px-4 py-5 text-center text-[0.82rem] font-extrabold text-[#6F7D70]">
                        {isQuestionSubmissionLoading ? '제출 현황을 확인하고 있습니다.' : '새로고침을 눌러 제출 현황을 확인하세요.'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            {isYoutubePanelOpen ? (
              <div id="timer-youtube-panel" className="youtube-panel docked-utility-panel utility-pane-anchor pointer-events-none absolute inset-x-0 top-0 bottom-[5.65rem] z-[70] flex flex-col justify-end p-3 sm:bottom-[5.85rem] sm:p-4 lg:bottom-[5.43rem] lg:p-5">
                <div
                  className="content-fit-utility-card utility-pane-card pointer-events-auto flex min-h-0 w-full flex-col rounded-[1.45rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)]/98 p-3 shadow-[0_22px_44px_rgba(95,71,50,0.16)] backdrop-blur-sm"
                >
                  <div className="min-h-0 flex-1 overflow-y-auto rounded-[1.25rem] border border-[var(--teacher-border)] bg-white/92 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                    {hasScheduleYoutubeFavorites ? (
                      <div className="mb-3">
                        <div
                          className="grid max-h-[5.5rem] grid-cols-3 gap-2 overflow-y-auto px-1 py-1"
                          onDragOver={(event) => {
                            if (!isScheduleYoutubeFavoritesEditing) return;
                            event.preventDefault();
                          }}
                          onDrop={() => setDraggingScheduleYoutubeFavoriteId(null)}
                        >
                          {scheduleYoutubeFavorites.map((favorite, index) => (
                            <div
                              key={favorite.id}
                              className={`youtube-favorite-chip group flex min-w-0 items-center gap-1 rounded-full border border-[var(--teacher-border)] bg-[var(--teacher-surface)] transition-[border-color,background-color,box-shadow] ${
                                isScheduleYoutubeFavoritesEditing ? 'h-8 px-1.5' : 'h-8 px-2'
                              } ${
                                draggingScheduleYoutubeFavoriteId === favorite.id
                                  ? 'border-[var(--teacher-border-strong)] bg-[var(--teacher-surface-muted)] opacity-70'
                                  : ''
                              }`}
                              onDragEnter={(event) => {
                                if (!isScheduleYoutubeFavoritesEditing) return;
                                event.preventDefault();
                                const draggingFavoriteId =
                                  draggingScheduleYoutubeFavoriteId || event.dataTransfer.getData('text/plain');
                                if (!draggingFavoriteId || draggingFavoriteId === favorite.id) return;
                                reorderScheduleYoutubeFavorite(draggingFavoriteId, index);
                              }}
                              onDragOver={(event) => {
                                if (!isScheduleYoutubeFavoritesEditing) return;
                                event.preventDefault();
                                event.dataTransfer.dropEffect = 'move';
                              }}
                              onDragEnd={() => setDraggingScheduleYoutubeFavoriteId(null)}
                            >
                              {isScheduleYoutubeFavoritesEditing ? (
                                <>
                                  <span
                                    draggable
                                    onDragStart={(event) => {
                                      setDraggingScheduleYoutubeFavoriteId(favorite.id);
                                      event.dataTransfer.effectAllowed = 'move';
                                      event.dataTransfer.setData('text/plain', favorite.id);
                                    }}
                                    className="inline-flex h-6 w-5 shrink-0 cursor-grab items-center justify-center rounded-full text-[#A98261] transition-colors hover:bg-[var(--teacher-surface)] active:cursor-grabbing"
                                    title={`${favorite.name} 순서 이동`}
                                    aria-label={`${favorite.name} 순서 이동`}
                                  >
                                    <GripVertical size={13} />
                                  </span>
                                  <input
                                    type="text"
                                    value={favorite.name}
                                    onChange={(event) => updateScheduleYoutubeFavoriteName(favorite.id, event.target.value)}
                                    onBlur={() => normalizeScheduleYoutubeFavoriteName(favorite.id)}
                                    onFocus={(event) => event.currentTarget.select()}
                                    onKeyDown={(event) => {
                                      if (isComposingKeyboardEvent(event)) return;
                                      if (event.key !== 'Enter') return;
                                      event.preventDefault();
                                      normalizeScheduleYoutubeFavoriteName(favorite.id);
                                      event.currentTarget.blur();
                                    }}
                                    className="min-w-0 flex-1 bg-transparent text-[0.68rem] font-extrabold text-[var(--teacher-text-secondary)] outline-none placeholder:text-[#A98261]/70"
                                    placeholder="이름"
                                    aria-label={`${favorite.name || '즐겨찾기'} 이름 수정`}
                                    title="즐겨찾기 이름 수정"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => removeScheduleYoutubeFavorite(favorite.id)}
                                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#A98261] transition-colors hover:bg-[var(--teacher-surface)] hover:text-[#C7684A]"
                                    title={`${favorite.name} 삭제`}
                                    aria-label={`${favorite.name} 삭제`}
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onPointerDown={startYoutubeFavoriteLongPress}
                                  onPointerUp={clearYoutubeFavoriteLongPress}
                                  onPointerCancel={clearYoutubeFavoriteLongPress}
                                  onPointerLeave={clearYoutubeFavoriteLongPress}
                                  onClick={() => {
                                    if (skipNextYoutubeFavoriteClickRef.current) {
                                      skipNextYoutubeFavoriteClickRef.current = false;
                                      return;
                                    }

                                    addScheduleYoutubeFavoriteToPlaylist(favorite);
                                  }}
                                  className="h-full min-h-0 min-w-0 flex-1 truncate px-1 text-left text-[0.68rem] font-extrabold text-[var(--teacher-text-secondary)] transition-colors group-hover:text-[var(--teacher-accent)]"
                                  aria-label={`${favorite.name} 재생목록 추가`}
                                >
                                  {favorite.name || '이름 없음'}
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    <div
                      className="mb-3 rounded-[1rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface-muted)] p-2.5"
                      onPointerDown={() => {
                        if (!isScheduleYoutubeFavoritesEditing) return;
                        setDraggingScheduleYoutubeFavoriteId(null);
                        setIsScheduleYoutubeFavoritesEditing(false);
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div className="relative min-w-0 flex-1">
                          <Search
                            size={15}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7A9B87]"
                          />
                          <input
                            ref={youtubeSearchInputRef}
                            type="text"
                            value={youtubeSearchInput}
                            onChange={(event) => {
                              setYoutubeSearchInput(event.target.value);
                              if (youtubeSearchError) {
                                setYoutubeSearchError('');
                              }
                            }}
                            onKeyDown={(event) => {
                              if (isComposingKeyboardEvent(event)) return;
                              if (event.key !== 'Enter') return;
                              event.preventDefault();
                              void searchScheduleYoutubeVideos();
                            }}
                            className="time-input w-full rounded-[0.85rem] border border-[var(--teacher-border)] bg-white py-2 pl-8 pr-9 text-[0.82rem] font-bold text-[var(--teacher-text)] outline-none transition-colors focus:border-[var(--teacher-border-strong)]"
                            placeholder="YouTube 검색"
                            aria-label="YouTube 검색어"
                          />
                          {youtubeSearchInput || youtubeSearchResults.length > 0 || youtubeSearchError ? (
                            <button
                              type="button"
                              onClick={closeScheduleYoutubeSearch}
                              className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)] hover:text-[#C7684A]"
                              title="검색 닫기"
                              aria-label="검색 닫기"
                            >
                              <X size={13} />
                            </button>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => void searchScheduleYoutubeVideos()}
                          disabled={isYoutubeSearching}
                          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-[0.85rem] bg-[#8DBEA8] px-3 text-[0.78rem] font-extrabold text-white transition-colors hover:bg-[#7AAD96] disabled:cursor-not-allowed disabled:opacity-55"
                        >
                          {isYoutubeSearching ? '검색 중' : '검색'}
                        </button>
                      </div>

                      {youtubeSearchResults.length > 0 ? (
                        <div className="mt-2 max-h-[13.5rem] space-y-1.5 overflow-y-auto pr-1">
                          {youtubeSearchResults.map((result) => (
                            <div
                              key={result.id}
                              className="grid grid-cols-[4.6rem_minmax(0,1fr)_2.3rem_3.1rem] items-center gap-2 rounded-[0.85rem] border border-[#E1E9DD] bg-white p-1.5"
                            >
                              <div className="aspect-video overflow-hidden rounded-[0.65rem] bg-[#EFE5D9]">
                                {result.thumbnailUrl ? (
                                  <img
                                    src={result.thumbnailUrl}
                                    alt=""
                                    className="h-full w-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : null}
                              </div>
                              <div className="min-w-0">
                                <p className="line-clamp-2 text-[0.72rem] font-extrabold leading-4 text-[var(--teacher-text)]">
                                  {result.title}
                                </p>
                                <p className="mt-0.5 truncate text-[0.65rem] font-bold text-[var(--teacher-text-secondary)]/75">
                                  {result.channelTitle}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => addScheduleYoutubeSearchResultToFavorites(result)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-[0.7rem] bg-[var(--teacher-surface)] text-[#C99245] transition-colors hover:bg-[#FFF0DE]"
                                title="즐겨찾기 저장"
                                aria-label={`${result.title} 즐겨찾기 저장`}
                              >
                                <Star size={15} className="fill-current" />
                              </button>
                              <button
                                type="button"
                                onClick={() => addScheduleYoutubeSearchResult(result)}
                                className="inline-flex min-h-8 items-center justify-center rounded-[0.7rem] bg-[var(--teacher-surface)] text-[0.68rem] font-extrabold text-[var(--teacher-text-secondary)] transition-colors hover:bg-[#FFF0DE]"
                              >
                                추가
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      {youtubeSearchError ? (
                        <p className="mt-2 text-[0.72rem] font-bold leading-5 text-[#C7684A]">
                          {youtubeSearchError}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      {isSettingsMaterialMounted && (
        <motion.div
          key="timer-settings-material"
          className="settings-backdrop teacher-settings-theme fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm md:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: isSettingsOpen ? 1 : 0, pointerEvents: isSettingsOpen ? 'auto' : 'none' }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          <motion.div
            ref={settingsDialogRef}
            className="apple-material-layer settings-dialog editorial-settings-dialog app-settings-modal flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] border-4 border-[var(--teacher-border)] bg-[var(--teacher-surface)] shadow-2xl"
            role={!hasSettingsChildModal ? 'dialog' : undefined}
            aria-modal={!hasSettingsChildModal ? 'true' : undefined}
            aria-labelledby="timer-settings-title"
            tabIndex={-1}
            style={{ opacity: settingsMaterialProgress, scale: settingsMaterialScale, filter: settingsMaterialFilter }}
          >
            <div
              className="settings-parent-content flex min-h-0 flex-1 flex-col"
              aria-hidden={hasSettingsChildModal ? 'true' : undefined}
            >
            {teacherRefreshPending && <div className="teacher-settings-save-status flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-5 py-2" role="status">
              <span>저장됨 · 화면 갱신 중</span>
              <button type="button" className="min-h-11 rounded-full border px-4 font-bold" onClick={() => void refreshTeacherSavedState()}>다시 불러오기</button>
            </div>}
            {teacherSettingsSaveError && <div className="teacher-settings-save-status flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-5 py-2" role="status">
              <span>{teacherSettingsSaveError}</span>
              <button type="button" className="min-h-11 rounded-full border px-4 font-bold disabled:cursor-wait disabled:opacity-60" disabled={isTeacherSettingsRetrying} onClick={() => void retryTeacherSettingsSave()}><StableLabel busy={isTeacherSettingsRetrying} busyLabel="저장 확인 중…" label={teacherSettingsConflict ? '내 변경 저장' : '저장 다시 확인'} /></button>
            </div>}
            <div className="settings-header flex shrink-0 items-center justify-between border-b border-[var(--teacher-border)] bg-white p-5 md:p-6">
              <h2 id="timer-settings-title" className="section-title flex items-center gap-2 text-[length:var(--type-title)] font-bold text-[var(--teacher-text-secondary)] md:text-[length:var(--type-title)]">
                <Settings size={24} className="md:w-7 md:h-7" />
                설정
              </h2>
              <div className="flex items-center">
                <StorageAvailabilityBanner actor={0} compact teacherStatus={{
                  saveError: Boolean(teacherSettingsSaveError),
                  refreshPending: teacherRefreshPending,
                  loading: isTeacherSettingsLoading,
                  sharedBackend: isSupabaseSettingsEnabled,
                }} onSettingsConflict={error => {
                  setTeacherSettingsConflict(true);
                  setTeacherSettingsSaveError(teacherSettingsSaveErrorMessage(error));
                }} />
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="icon-button rounded-full p-2 text-[var(--teacher-text-secondary)]/60 transition-colors hover:bg-[var(--teacher-surface)] hover:text-[var(--teacher-text-secondary)]"
                  aria-label="설정 닫기"
                  title="설정 닫기"
                >
                  <X size={24} className="md:w-7 md:h-7" />
                </button>
              </div>
            </div>
            {isTeacherSettingsLoading ? <TeacherLoadingBar label="학급 설정 불러오는 중" /> : null}

            <div className="settings-workspace min-h-0 flex-1">
              <nav
                className="settings-navigation custom-scrollbar"
                aria-label="설정 기능"
                onKeyDown={handleSettingsNavigationKeyDown}
              >
                {SETTINGS_NAVIGATION_GROUPS.map((group) => (
                  <section key={group.label} className="settings-navigation-group" aria-label={group.label}>
                    {group.showHeading !== false ? (
                      <h3 className="settings-navigation-label">{group.label}</h3>
                    ) : null}
                    <div className="settings-navigation-items">
                      {group.items.map((item) => {
                        const ItemIcon = item.icon;
                        const isActive = settingsPanel === item.panel;
                        return (
                          <button
                            key={item.panel}
                            type="button"
                            data-settings-nav-item
                            onClick={() => setSettingsPanel(item.panel)}
                            className="settings-navigation-item"
                            aria-current={isActive ? 'page' : undefined}
                            tabIndex={isActive ? 0 : -1}
                          >
                            <ItemIcon size={19} aria-hidden="true" />
                            <span>{item.label}</span>
                            {!isTeacherSettingsLoading && item.panel === 'auction' && isTodayAuctionUnregistered ? (
                              <span
                                className="settings-navigation-new-badge"
                                aria-label="오늘 경매 물품 미등록"
                              >
                                미등록
                              </span>
                            ) : null}
                            {!isTeacherSettingsLoading && item.panel === 'subjects' && isTodaySubjectUnset ? (
                              <span
                                className="settings-navigation-new-badge"
                                aria-label="오늘 과목 미설정"
                              >
                                미설정
                              </span>
                            ) : null}
                            {!isTeacherSettingsLoading && item.panel === 'missions' && hasUnpaidClassroomRoleReward ? (
                              <span
                                className="settings-navigation-new-badge"
                                aria-label="오늘 1인1역 보상 미지급"
                              >
                                미지급
                              </span>
                            ) : null}
                            {!isTeacherSettingsLoading && item.panel === 'mail' && unreadTeacherLetterCount > 0 ? (
                              <span
                                className="settings-navigation-new-badge"
                                aria-label={`새로 받은 편지 ${unreadTeacherLetterCount}개`}
                              >
                                New
                              </span>
                            ) : null}
                            {!isTeacherSettingsLoading && item.panel === 'donation' && isClassDonationGoalReached ? (
                              <span
                                className="settings-navigation-new-badge settings-navigation-new-badge--done"
                                aria-label="기부 목표 달성"
                              >
                                달성
                              </span>
                            ) : null}
                            {item.panel === 'today-friend' && todayFriendPendingReviewCount > 0 ? (
                              <span
                                className="settings-navigation-new-badge"
                                aria-label={`오늘의 친구 승인 대기 ${todayFriendPendingReviewCount}건`}
                              >
                                승인
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </nav>

              <section
                className="settings-content"
                aria-label={`${currentSettingsNavigationItem?.label ?? '설정'} 설정`}
              >
                <div key={settingsPanel} className={`settings-body custom-scrollbar overflow-y-auto bg-[var(--teacher-surface)] p-4 md:p-6${settingsPanel === 'stocks' && stockSettingsTab === 'students' ? ' teacher-stock-investments-body' : ''}`}>
                  <Suspense fallback={<TeacherPanelLoadFallback />}>
                    {showsSettingsPanelLoading
                      ? <TeacherLoadingState label={`${currentSettingsNavigationItem?.label ?? '설정'} 불러오는 중`} />
                      : settingsPanel === 'today'
                      ? todaySettingsPanel
                      : settingsPanel === 'schedule'
                      ? scheduleSettingsPanel
                      : settingsPanel === 'subjects'
                        ? subjectSettingsPanel
                        : settingsPanel === 'draw'
                          ? drawSettingsPanel
                          : settingsPanel === 'shop'
                            ? shopSettingsPanel
                          : settingsPanel === 'stocks'
                            ? stockSettingsPanel
                          : settingsPanel === 'emotion'
                              ? emotionSettingsPanel
                              : settingsPanel === 'mail'
                                ? mailSettingsPanel
                                : settingsPanel === 'writing'
                                  ? writingSettingsPanel
                                : settingsPanel === 'newspaper'
                                  ? <TeacherNewspaperPanel />
                                : settingsPanel === 'classword'
                                ? <TeacherClasswordPanel profileAssignments={studentLife.failureProfileAssignments} />
                                : settingsPanel === 'today-friend'
                                  ? <TeacherTodayFriendPanel onPendingReviewCountChange={handleTodayFriendPendingReviewCountChange} />
                                : settingsPanel === 'library-competition'
                                  ? <TeacherLibraryCompetitionPanel />
                                : settingsPanel === 'bookstore'
                                  ? bookstoreSettingsPanel
                                  : settingsPanel === 'currency-history'
                                    ? <TeacherCurrencyHistoryPanel history={currencyHistory} balances={currencyBalances} economyStates={studentEconomyStates} dayStart={currencyTodayStart} />
                                  : settingsPanel === 'loan-history'
                                    ? <TeacherLoanHistoryPanel states={studentEconomyStates} />
                                  : settingsPanel === 'auction' || settingsPanel === 'donation' || settingsPanel === 'missions'
                                    ? auctionSettingsPanel
                                    : null}
                  </Suspense>
                </div>
              </section>
            </div>
            </div>

            {pendingAwardItemId ? (() => {
              const item = auctionItems.find((auctionItem) => auctionItem.id === pendingAwardItemId);
              const currentBid = item ? auctionBids[item.id] ?? { amount: 0, bidder: null } : null;
              const awardItemName = item ? getAuctionItemDisplayName(item.name, item.dayIndex) : '선택한 물품';
              const lastAwardItemChar = awardItemName.trim().slice(-1);
              const awardItemParticle = lastAwardItemChar && (lastAwardItemChar.charCodeAt(0) - 0xac00) % 28 > 0
                ? '을'
                : '를';

              return (
                <div
                  className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 px-4"
                  role="presentation"
                  onClick={() => setPendingAwardItemId(null)}
                >
                  <div
                    ref={awardConfirmDialogRef}
                    className="apple-material-layer w-full max-w-[24rem] rounded-[1.35rem] border-2 border-[var(--teacher-border-strong)] bg-white px-5 py-4 text-center shadow-[0_24px_60px_rgba(31,24,18,0.24)]"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="auction-award-confirm-title"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <h3 id="auction-award-confirm-title" className="section-title text-[length:var(--type-title)] font-extrabold text-[#2F241D]">
                      낙찰 처리할까요?
                    </h3>
                    <p className="mt-2 text-[length:var(--type-heading)] font-black leading-7 text-[var(--teacher-accent)]">
                      {awardItemName}{awardItemParticle} {currentBid?.bidder ?? '-'}번 학생에게
                      <br />
                      {formatCurrency(currentBid?.amount ?? 0)}에 낙찰합니다.
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingAwardItemId(null)}
                        className="inline-flex h-11 items-center justify-center rounded-[0.85rem] border-2 border-[var(--teacher-border)] bg-white px-4 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)]"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={startAwardPresentation}
                        className="inline-flex h-11 items-center justify-center rounded-[0.85rem] bg-[var(--teacher-accent)] px-4 text-[length:var(--type-body)] font-extrabold text-white transition-colors hover:bg-[#005336]"
                      >
                        낙찰
                      </button>
                    </div>
                  </div>
                </div>
              );
            })() : null}


            {pendingAuctionAction ? (() => {
              const actionCopy = {
                weeklyClose: {
                  title: `${getWeeklyAuctionCloseCycle().label} 경매를 마감할까요?`,
                  body: '물품·입찰가 초기화 → 예금 원금·이자 지급 → 보유 주식 전량 매각 → 세금 징수 → 주급 지급',
                  action: '주간 마감',
                },
                currency: {
                  title: '보유 화폐를 정말 초기화할까요?',
                  body: '모든 학생의 보유 고마가 100으로 돌아갑니다. 주간 마감에는 사용하지 않는 별도 위험 작업입니다.',
                  action: '보유 화폐 초기화',
                },
              }[pendingAuctionAction];

              return (
                <div
                  className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 px-4"
                  role="presentation"
                  onClick={() => { if (!weeklyAuctionClosingRef.current) setPendingAuctionAction(null); }}
                >
                  <div
                    ref={auctionActionDialogRef}
                    className="apple-material-layer w-full max-w-[24rem] rounded-[1.35rem] border-2 border-[var(--teacher-border-strong)] bg-white px-5 py-4 text-center shadow-[0_24px_60px_rgba(31,24,18,0.24)]"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="auction-reset-confirm-title"
                    aria-busy={isWeeklyAuctionClosing}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <h3 id="auction-reset-confirm-title" className="section-title text-[length:var(--type-title)] font-extrabold text-[#2F241D]">
                      {actionCopy.title}
                    </h3>
                    <p className="mt-2 text-[length:var(--type-body)] font-extrabold leading-6 text-[var(--teacher-text-secondary)]">
                      {actionCopy.body}
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingAuctionAction(null)}
                        disabled={isWeeklyAuctionClosing}
                        className="inline-flex h-11 items-center justify-center rounded-[0.85rem] border-2 border-[var(--teacher-border)] bg-white px-4 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text-secondary)] transition-colors hover:bg-[var(--teacher-surface)]"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={confirmAuctionManagementAction}
                        disabled={isWeeklyAuctionClosing}
                        className="inline-flex h-11 items-center justify-center rounded-[0.85rem] bg-[var(--teacher-accent)] px-4 text-[length:var(--type-body)] font-extrabold text-white transition-colors hover:bg-[#005336]"
                      >
                        {isWeeklyAuctionClosing ? (
                          <span className="inline-flex items-center justify-center gap-2">
                            <LoaderCircle size={16} aria-hidden="true" className="motion-safe:animate-spin" />
                            마감 중…
                          </span>
                        ) : actionCopy.action}
                      </button>
                    </div>
                    {isWeeklyAuctionClosing && isWeeklyAuctionCloseSlow ? (
                      <p className="mt-3 text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-accent)]" role="status">
                        저장 중이에요. 화면을 닫지 말고 기다려 주세요.
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })() : null}
             
            {false && (
              <>
                <div className="tab-strip custom-scrollbar flex shrink-0 overflow-x-auto border-b border-[var(--teacher-border)] bg-white">
              {[1, 2, 3, 4, 5].map(day => (
                <button
                  key={day}
                  onClick={() => setEditingDay(day)}
                  className={`day-tab min-w-[80px] flex-1 py-3 text-[length:var(--type-body)] font-bold transition-colors md:py-4 md:text-[length:var(--type-heading)] ${
                    editingDay === day ? 'day-tab-active text-white' : 'day-tab-inactive text-[var(--teacher-text-secondary)]'
                  }`}
                >
                  {DAYS[day]}요일
                </button>
              ))}
            </div>

            <div className="settings-body custom-scrollbar flex-1 overflow-y-auto bg-[var(--teacher-surface)] p-4 md:p-6">
              <div className="mb-5 rounded-2xl border border-[var(--teacher-border)] bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="section-title text-[length:var(--type-heading)] font-bold text-[var(--teacher-text-secondary)]">학교 시계 보정</h3>
                    <p className="mt-1 text-[length:var(--type-body-sm)] text-[var(--teacher-text-secondary)]/70">
                      학교 종이 빠르면 +, 웹이 빠르면 -
                    </p>
                  </div>
                  <label className="flex items-center gap-2 self-start md:self-auto">
                    <input
                      type="number"
                      min={-SCHEDULE_CLOCK_OFFSET_LIMIT_SECONDS}
                      max={SCHEDULE_CLOCK_OFFSET_LIMIT_SECONDS}
                      step={1}
                      value={scheduleClockOffsetSeconds}
                      onChange={(e) => setScheduleClockOffsetSeconds(clampScheduleClockOffsetSeconds(e.target.value))}
                      className="slot-time-input w-24 rounded-xl border border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-3 py-2 text-right font-mono text-[length:var(--type-body)] font-bold text-[var(--teacher-text-secondary)] outline-none transition-colors hover:border-[var(--teacher-border-strong)]"
                    />
                    <span className="text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">초</span>
                  </label>
                </div>
                <p className="mt-3 text-[length:var(--type-body-sm)] text-[#5C7A4B]">
                  예: 학교 종이 10초 빠르면 <span className="font-mono font-bold">10</span>
                </p>
              </div>

              <div className="flex justify-between items-center mb-4">
                <h3 className="section-title text-[length:var(--type-heading)] font-bold text-[var(--teacher-text-secondary)]">{DAYS[editingDay]}요일 일정</h3>
                <button 
                  onClick={() => setShowCopyConfirm(true)}
                  className="toolbar-button toolbar-button-green inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--teacher-accent)] transition-colors"
                  title="선택한 요일 일정을 평일에 복사"
                  aria-label="선택한 요일 일정을 평일에 복사"
                >
                  <Copy size={18} strokeWidth={2.35} />
                </button>
              </div>

              {showCopyConfirm && (
                <div className="confirm-box mb-4 flex flex-col items-center justify-between gap-4 rounded-xl border border-[#C65D47]/30 bg-[#FFF5F3] p-4 sm:flex-row">
                  <span className="text-[#C65D47] font-bold text-[length:var(--type-body-sm)]">
                    현재 요일의 일정을 다른 모든 평일(월~금)에 덮어쓰시겠습니까?
                  </span>
                  <div className="flex gap-2 shrink-0">
                    <button 
                      onClick={() => setShowCopyConfirm(false)}
                      className="toolbar-button toolbar-button-neutral rounded-lg px-3 py-1.5 text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]"
                    >
                      취소
                    </button>
              <button
                onClick={() => {
                        setWeeklySchedule(prev => {
                          const current = prev[editingDay] || [];
                          const createCopy = () => normalizeDaySchedule(current.map(slot => ({ ...slot, id: createSlotId() })));
                          return {
                            ...prev,
                            1: editingDay === 1 ? current : createCopy(),
                            2: editingDay === 2 ? current : createCopy(),
                            3: editingDay === 3 ? current : createCopy(),
                            4: editingDay === 4 ? current : createCopy(),
                            5: editingDay === 5 ? current : createCopy(),
                          };
                        });
                        setShowCopyConfirm(false);
                      }}
                      className="toolbar-button toolbar-button-danger copy-confirm-action-button rounded-lg px-3 py-1.5 text-[length:var(--type-body-sm)] font-bold text-white"
                    >
                      복사하기
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {(weeklySchedule[editingDay] || []).length === 0 ? (
                  <div className="empty-slot-state rounded-2xl border border-dashed border-[var(--teacher-border)] bg-white py-10 text-center font-medium text-[var(--teacher-text-secondary)]/60">
                    일정이 없습니다.
                  </div>
                ) : (
                  (weeklySchedule[editingDay] || []).map((slot, index) => {
                    const isMorningRow = index === 0;
                    const isFixedDurationRow = !isMorningRow && (slot.type === 'class' || slot.type === 'break');
                    return (
                    <div key={slot.id} className="slot-card group flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--teacher-border)] bg-white p-3 shadow-sm transition-[border-color,box-shadow] hover:border-[var(--teacher-border-strong)] md:gap-3 md:p-4 lg:flex-nowrap">
                      <input
                        type="text"
                        value={slot.name}
                        readOnly={isMorningRow}
                        onChange={(e) => updateSlot(editingDay, slot.id, 'name', e.target.value)}
                        className="slot-name-input -ml-2 min-w-[120px] flex-1 rounded-lg border-none bg-transparent px-2 py-1 text-[length:var(--type-body)] font-bold text-[var(--teacher-text-secondary)] outline-none focus:ring-2 focus:ring-[var(--teacher-accent)]/20 md:text-[length:var(--type-heading)]"
                        placeholder="일정 이름"
                      />
                      <div className="flex items-center gap-2 w-full lg:w-auto justify-between lg:justify-end mt-2 lg:mt-0">
                        <select
                          value={isMorningRow ? 'morning' : slot.type}
                          disabled={isMorningRow}
                          onChange={(e) => updateSlot(editingDay, slot.id, 'type', e.target.value)}
                          className="slot-select cursor-pointer rounded-xl border-none bg-[#F0F5F0] px-2 py-2 text-[length:var(--type-body-sm)] font-bold text-[#3A5A3B] outline-none transition-colors hover:bg-[#E2EFE2] md:px-3 md:text-[length:var(--type-body)]"
                        >
                          {isMorningRow && <option value="morning">{MORNING_ACTIVITY_LABEL}</option>}
                          <option value="class">수업</option>
                          <option value="break">쉬는시간</option>
                          <option value="lunch">점심시간</option>
                          <option value="none">기타</option>
                        </select>
                        <div className="flex items-center gap-1 md:gap-2 shrink-0">
                          <input
                            type="time"
                            value={formatMinutesToTime(slot.start)}
                            onChange={(e) => updateSlot(editingDay, slot.id, 'start', parseTimeToMinutes(e.target.value))}
                            className="slot-time-input cursor-pointer rounded-xl border border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-2 py-2 font-mono text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] md:px-3 md:text-[length:var(--type-body)]"
                          />
                          <span className="text-[var(--teacher-text-secondary)] font-bold">-</span>
                          <input
                            type="time"
                            value={formatMinutesToTime(slot.end)}
                            disabled={isFixedDurationRow}
                            onChange={(e) => updateSlot(editingDay, slot.id, 'end', parseTimeToMinutes(e.target.value))}
                            className="slot-time-input cursor-pointer rounded-xl border border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-2 py-2 font-mono text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] md:px-3 md:text-[length:var(--type-body)]"
                          />
                        </div>
                        <button
                          disabled={isMorningRow}
                          onClick={() => removeSlot(editingDay, slot.id)}
                          className="slot-delete shrink-0 rounded-xl p-2 text-red-400 transition-colors hover:bg-red-50 hover:text-red-600 focus:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                          title="일정 삭제"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                  )})
                )}
              </div>
              
              <button
                onClick={() => addSlot(editingDay)}
                className="add-slot-button mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--teacher-accent)] py-4 text-[length:var(--type-heading)] font-bold text-[var(--teacher-accent)] transition-[background-color,border-color,box-shadow,color] hover:bg-[var(--teacher-accent)] hover:text-white"
              >
                <Plus size={24} />
                일정 추가
              </button>

              <div className="mt-8 border-t border-[var(--teacher-border)] pt-6">
                <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="section-title text-[length:var(--type-title)] font-bold text-[var(--teacher-text-secondary)]">추첨 설정</h3>
                    <p className="mt-1 text-[length:var(--type-body-sm)] text-[var(--teacher-text-secondary)]/70">
                      상황, 범위, 명단
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={resetActiveDrawCase}
                      disabled={isDrawLocked}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#DCCBB8] bg-white px-4 py-2 text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)] transition-colors hover:border-[#CBB39D] hover:bg-[#FFF9F2] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw size={15} />
                      {activeDrawLabel} 초기화
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsHiddenDrawSettingsVisible((previous) => !previous)}
                      className={`inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-[length:var(--type-body-sm)] font-bold transition-colors ${
                        isHiddenDrawSettingsVisible || reservedDrawCount > 0
                          ? 'border-[#D5C0AB] bg-[#FFF3E5] text-[var(--teacher-text-secondary)] hover:border-[#C4AB93] hover:bg-[#FFECD7]'
                          : 'border-[#DCCBB8] bg-white text-[var(--teacher-text-secondary)] hover:border-[#CBB39D] hover:bg-[#FFF9F2]'
                      }`}
                      aria-pressed={isHiddenDrawSettingsVisible}
                      aria-label={SECRET_DRAW_BUTTON_LABEL}
                      title={SECRET_DRAW_BUTTON_LABEL}
                    >
                      <Sparkles size={15} />
                      {SECRET_DRAW_BUTTON_LABEL}
                    </button>
                    <div className="inline-flex items-center justify-center rounded-full border border-[#DCCBB8] bg-white px-4 py-2 text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">
                      {DRAW_SHORTCUT_LABEL}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-[minmax(15rem,0.72fr)_minmax(0,1.28fr)]">
                  <section className="rounded-[1.7rem] border border-[var(--teacher-border)] bg-[#FAF5EE] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.82)] md:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <h4 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">상황</h4>
                      <button
                        type="button"
                        onClick={addDrawSettingsCase}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#6F8A65] px-4 py-2.5 text-[length:var(--type-body-sm)] font-bold text-white shadow-[0_10px_18px_rgba(95,133,79,0.16)]"
                      >
                        <Plus size={18} />
                        추가
                      </button>
                    </div>

                    <div className="mt-4 space-y-3">
                      {drawCases.map((caseState, index) => {
                        const isSelected = caseState.id === selectedDrawSettingsCase.id;
                        const displayLabel = normalizeCaseLabel(caseState.label, getCaseLabelByIndex(index));

                        return (
                          <article
                            key={caseState.id}
                            className={`rounded-[1.45rem] border-2 p-3 transition-colors ${
                              isSelected
                                ? 'border-[var(--teacher-border-strong)] bg-white shadow-[0_10px_20px_rgba(181,131,99,0.12)]'
                                : 'border-[#E8DCCD] bg-[rgba(255,252,247,0.88)]'
                            }`}
                          >
                            <div className="draw-case-heading-row flex items-start gap-3">
                              <div className="min-w-0 flex-1">
                                <input
                                  type="text"
                                  value={caseState.label}
                                  onFocus={() => setDrawSettingsCaseId(caseState.id)}
                                  onChange={(event) => updateDrawCaseLabel(caseState.id, event.target.value)}
                                  className="draw-case-label-input w-full rounded-xl border px-3 py-2 text-[length:var(--type-body)] font-extrabold md:text-[length:var(--type-heading)]"
                                  placeholder={getCaseLabelByIndex(index)}
                                  aria-label={`${displayLabel} 이름 수정`}
                                />
                                <button
                                  type="button"
                                  onClick={() => setDrawSettingsCaseId(caseState.id)}
                                  className="mt-1.5 block w-full text-left text-[length:var(--type-body-sm)] font-bold leading-6 text-[var(--teacher-text-secondary)]"
                                >
                                  {getCaseSummaryLabel(caseState)}
                                </button>
                              </div>

                              {drawCases.length > 1 ? (
                                <button
                                  type="button"
                                  onClick={() => removeDrawSettingsCase(caseState.id)}
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--teacher-text-secondary)] transition-colors hover:bg-[#FFF6ED] hover:text-[var(--teacher-text-secondary)]"
                                  aria-label={`${displayLabel} 삭제`}
                                  title={`${displayLabel} 삭제`}
                                >
                                  <Trash2 size={16} />
                                </button>
                              ) : null}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>

                  <section className="flex flex-col gap-4">
                    <div className="rounded-[1.7rem] border border-[var(--teacher-border)] bg-[var(--teacher-surface)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)] md:p-5">
                      <div className="grid gap-4">
                        <label className="flex flex-col gap-2">
                          <span className="section-title text-[length:var(--type-body)] font-bold text-[var(--teacher-text-secondary)]">이름</span>
                          <input
                            type="text"
                            value={selectedDrawSettingsCase.label}
                            onChange={(event) => updateDrawCaseLabel(selectedDrawSettingsCase.id, event.target.value)}
                            className="rounded-[1.1rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3.5 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] focus:border-[var(--teacher-border-strong)]"
                            placeholder={getCaseLabelByIndex(Math.max(selectedDrawSettingsCaseIndex, 0))}
                          />
                        </label>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="flex flex-col gap-2">
                            <span className="section-title text-[length:var(--type-body)] font-bold text-[var(--teacher-text-secondary)]">시작</span>
                            <input
                              type="number"
                              min={MIN_DRAW_NUMBER}
                              max={MAX_DRAW_NUMBER}
                              value={selectedDrawSettingsCase.rangeStart}
                              onChange={(event) =>
                                updateDrawCaseRange(
                                  selectedDrawSettingsCase.id,
                                  'rangeStart',
                                  event.target.value,
                                  selectedDrawSettingsCase.rangeStart,
                                )
                              }
                              className="rounded-[1.1rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3.5 text-left font-mono text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] focus:border-[var(--teacher-border-strong)]"
                            />
                          </label>

                          <label className="flex flex-col gap-2">
                            <span className="section-title text-[length:var(--type-body)] font-bold text-[var(--teacher-text-secondary)]">끝</span>
                            <input
                              type="number"
                              min={MIN_DRAW_NUMBER}
                              max={MAX_DRAW_NUMBER}
                              value={selectedDrawSettingsCase.rangeEnd}
                              onChange={(event) =>
                                updateDrawCaseRange(
                                  selectedDrawSettingsCase.id,
                                  'rangeEnd',
                                  event.target.value,
                                  selectedDrawSettingsCase.rangeEnd,
                                )
                              }
                              className="rounded-[1.1rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3.5 text-left font-mono text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] focus:border-[var(--teacher-border-strong)]"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-[1.7rem] border border-[var(--teacher-border)] bg-[#FBF6EF] p-4 md:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2.5">
                        <div className="max-w-[32rem]">
                          <h4 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">학생 명단</h4>
                          <p className="mt-2 text-[length:var(--type-body-sm)] font-bold leading-6 text-[var(--teacher-text-secondary)]">
                            줄바꿈 또는 번호 이름
                          </p>
                        </div>

                        <div className="rounded-full border border-[var(--teacher-border)] bg-white px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-[var(--teacher-text-secondary)]">
                          {assignedStudentNameCount} / {settingsStudentNumbers.length}
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(15rem,18.5rem)_minmax(0,1fr)]">
                        <div className="rounded-[1.2rem] border border-[#E7DACB] bg-[#FFF9F1] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.78)]">
                          <label className="flex flex-col gap-2.5">
                            <span className="section-title text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">일괄 입력</span>
                            <textarea
                              value={studentRosterBulkInput}
                              onChange={(event) => setStudentRosterBulkInput(event.target.value)}
                              className="min-h-[8.5rem] resize-y rounded-[1.05rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3 text-[length:var(--type-body-sm)] font-bold leading-7 text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] focus:border-[var(--teacher-border-strong)]"
                              placeholder={`김민서\n이서연\n3 박도윤`}
                            />
                          </label>
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5">
                            <p className="text-[length:var(--type-label)] font-bold leading-6 text-[var(--teacher-text-secondary)]/80">
                              범위 밖 번호 제외
                            </p>
                            <button
                              type="button"
                              onClick={applyBulkStudentRoster}
                              className="inline-flex items-center justify-center rounded-full bg-[#6F8A65] px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-white shadow-[0_10px_18px_rgba(95,133,79,0.16)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
                            >
                              반영
                            </button>
                          </div>
                        </div>

                        <div className="min-h-0">
                          <div className="flex items-center justify-between gap-3">
                            <h5 className="section-title text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">개별 수정</h5>
                            <span className="text-[length:var(--type-caption)] font-bold text-[var(--teacher-text-secondary)]/70">Tab</span>
                          </div>

                          <div className="custom-scrollbar mt-3 max-h-[22rem] overflow-y-auto pr-1">
                            <div className="grid gap-2.5">
                              {settingsStudentNumbers.map((studentNumber, index) => (
                                <label
                                  key={studentNumber}
                                  className="draw-roster-row grid grid-cols-[4.2rem_minmax(0,1fr)] items-center gap-2 rounded-[1.05rem] border border-[var(--teacher-border)] bg-white/90 px-3 py-2.5"
                                >
                                  <span className="inline-flex items-center justify-center rounded-full bg-[#F7E8D7] px-2 py-2 text-center font-mono text-[length:var(--type-body-sm)] font-extrabold text-[var(--teacher-text-secondary)]">
                                    {studentNumber}
                                  </span>
                                  <input
                                    ref={(node) => setRosterInputRef(studentNumber, node)}
                                    type="text"
                                    value={selectedDrawSettingsCase.studentNames[String(studentNumber)] ?? ''}
                                    onChange={(event) =>
                                      updateDrawStudentName(selectedDrawSettingsCase.id, studentNumber, event.target.value)
                                    }
                                    onKeyDown={(event) => handleRosterInputKeyDown(event, index)}
                                    className="rounded-[1.05rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] focus:border-[var(--teacher-border-strong)]"
                                    placeholder="학생 이름"
                                  />
                                </label>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="random-history-panel rounded-[1.7rem] border border-[var(--teacher-border)] p-4 md:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2.5">
                        <div className="max-w-[32rem]">
                          <h4 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">
                            {DRAWN_BALLS_SECTION_LABEL}
                          </h4>
                          <p className="mt-2 text-[length:var(--type-body-sm)] font-bold leading-6 text-[var(--teacher-text-secondary)]">
                            {DRAWN_BALLS_SECTION_DESCRIPTION}
                          </p>
                        </div>

                        <div className="rounded-full border border-[var(--teacher-border)] bg-white px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-[var(--teacher-text-secondary)]">
                          {selectedDrawHistoryEntries.length} / {selectedDrawSettingsCaseData.totalCount}
                        </div>
                      </div>

                      <div className="custom-scrollbar random-history-scroll mt-4 max-h-[17rem] overflow-y-auto pr-1">
                        {selectedDrawHistoryEntries.length > 0 ? (
                          <div className="random-history-grid">
                            {selectedDrawHistoryDisplayEntries.map((entry) => {
                              const isRepeatEntry = entry.kind === 'repeat';
                              const studentName = getStudentName(selectedDrawSettingsCase, entry.number);
                              const chipTitle =
                                studentName.length > 0
                                  ? `${entry.number} ${studentName}${isRepeatEntry ? ' 재등장' : ''}`
                                  : `${entry.number}${isRepeatEntry ? ' 재등장' : ''}`;

                              return (
                                <span
                                  key={entry.id}
                                  className={`random-history-chip${isRepeatEntry ? ' random-history-chip-repeat' : ''}`}
                                  title={chipTitle}
                                >
                                  <span className="random-history-chip-number">{entry.number}</span>
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="empty-slot-state flex min-h-[8rem] items-center justify-center rounded-2xl border border-dashed border-[var(--teacher-border)] bg-white/60 text-center font-medium text-[var(--teacher-text-secondary)]/60">
                            {DRAWN_BALLS_EMPTY_LABEL}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-[1.7rem] border border-[var(--teacher-border)] bg-[#FAF4EC] p-4 md:p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.82)]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="max-w-[32rem]">
                          <h4 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">재등장</h4>
                          <p className="mt-2 text-[length:var(--type-body-sm)] font-bold leading-7 text-[var(--teacher-text-secondary)]">
                            이미 뽑힌 번호 1회 재등장
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setRepeatPickEnabled((previous) => !previous)}
                          className={`relative inline-flex h-11 w-20 shrink-0 rounded-full transition-colors ${
                            repeatPickEnabled ? 'bg-[#6F9A58]' : 'bg-[#E6D5C9]'
                          }`}
                          aria-pressed={repeatPickEnabled}
                          aria-label="재등장 연출"
                        >
                          <span
                            className={`absolute top-1 h-9 w-9 rounded-full bg-white shadow-md transition-[left] ${
                              repeatPickEnabled ? 'left-[2.55rem]' : 'left-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {isHiddenDrawSettingsVisible ? (
                      <div className="rounded-[1.7rem] border border-[#E6D8C9] bg-[#FBF2E9] p-4 md:p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.82)]">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="max-w-[32rem]">
                            <h4 className="section-title text-[length:var(--type-heading)] font-extrabold text-[var(--teacher-text)]">
                              {SECRET_DRAW_SECTION_LABEL}
                            </h4>
                            <p className="mt-2 text-[length:var(--type-body-sm)] font-bold leading-7 text-[var(--teacher-text-secondary)]">
                              {SECRET_DRAW_SECTION_DESCRIPTION}
                            </p>
                          </div>

                          <div className="rounded-full border border-[var(--teacher-border)] bg-white px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-[var(--teacher-text-secondary)]">
                            {reservedDrawCount > 0 ? `${reservedDrawCount}개 예약` : SECRET_DRAW_EMPTY_LABEL}
                          </div>
                        </div>

                        <div className="mt-4 rounded-[1.2rem] border border-[#E7DACB] bg-[#FFF9F1] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.78)]">
                          <label className="flex flex-col gap-2.5">
                            <span className="section-title text-[length:var(--type-body-sm)] font-bold text-[var(--teacher-text-secondary)]">
                              {SECRET_DRAW_INPUT_LABEL}
                            </span>
                            <input
                              type="text"
                              value={hiddenDrawResultInput}
                              onChange={(event) => setHiddenDrawResultInput(event.target.value)}
                              className="rounded-[1.05rem] border-2 border-[var(--teacher-border)] bg-[var(--teacher-surface)] px-4 py-3 text-[length:var(--type-body)] font-extrabold text-[var(--teacher-text)] outline-none transition-colors hover:border-[var(--teacher-border-strong)] focus:border-[var(--teacher-border-strong)]"
                              placeholder="7, 12, 18"
                            />
                          </label>

                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5">
                            <p className="text-[length:var(--type-label)] font-bold leading-6 text-[var(--teacher-text-secondary)]/80">
                              {SECRET_DRAW_HINT}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={clearHiddenDrawResult}
                                className="inline-flex items-center justify-center rounded-full border border-[#D9C8B6] bg-[var(--teacher-surface)] px-4 py-2 text-[length:var(--type-label)] font-extrabold text-[var(--teacher-text-secondary)] transition-colors hover:border-[#C9B19A] hover:bg-[var(--teacher-surface)]"
                              >
                                {SECRET_DRAW_CLEAR_LABEL}
                              </button>
                              <button
                                type="button"
                                onClick={applyHiddenDrawResult}
                                className="inline-flex items-center justify-center rounded-full bg-[#6F8A65] px-4 py-2 text-[length:var(--type-body-sm)] font-extrabold text-white shadow-[0_10px_18px_rgba(95,133,79,0.16)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
                              >
                                {SECRET_DRAW_APPLY_LABEL}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </section>
                </div>
              </div>

                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
      {awardPresentation ? (
        <AuctionAwardPresentationDialog
          key={awardPresentation.award.awardedAt}
          presentation={awardPresentation}
          profileAssignments={studentLife.failureProfileAssignments}
          completedItems={awardPresentationCompletedItems}
          hasQueuedPresentations={queuedAwardItems.length > 0}
          dialogRef={awardPresentationDialogRef}
          onComplete={completeAwardPresentation}
          onRevealComplete={revealAwardPresentation}
          onDismiss={() => {
            if (awardPresentation.error || (awardPresentation.hasRevealed && queuedAwardItems.length === 0)) {
              setAwardPresentation(null);
            }
          }}
        />
      ) : null}
      <AnnouncementNotebookOverlay
        isOpen={isAnnouncementOpen}
        onClose={() => setIsAnnouncementOpen(false)}
        liveTimer={{
          isVisible: true,
          timeText: formatTime(displayTimeLeft),
          progress: displayTotalTime > 0 ? displayTimeLeft / displayTotalTime : 0,
          timerType,
          timerTypeLabel: scheduleTypeLabel,
          currentSlotName,
        }}
        auctionItems={auctionItems}
        auctionAwards={auctionAwards}
        profileAssignments={studentLife.failureProfileAssignments}
        awardableAuctionItems={awardableAuctionItems}
        auctionBids={auctionBids}
        onOpenAwardConfirm={openAwardConfirm}
        onStartAwardQueue={startAwardPresentationQueue}
      />
      <MemoNotebookOverlay
        isOpen={isMemoOpen}
        onClose={closeMemoNotebook}
        liveTimer={{
          isVisible: true,
          timeText: formatTime(displayTimeLeft),
          progress: displayTotalTime > 0 ? displayTimeLeft / displayTotalTime : 0,
          timerType,
          timerTypeLabel: scheduleTypeLabel,
          currentSlotName,
        }}
      />
    </div>
    </MotionConfig>
  );
}
