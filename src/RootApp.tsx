import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { StudentRapidClickGuard } from './components/student/StudentRapidClickGuard';
import { StudentProfanityGuard } from './components/student/StudentProfanityGuard';
import { AppLoadingScreen, AppRecoveryScreen, AppReady } from './components/AppRecovery';
import { NetworkStatusBanner } from './components/NetworkStatusBanner';
import { StorageAvailabilityBanner } from './components/StorageAvailabilityBanner';
import { startSaveFailureReporting } from './lib/saveFailureClient';
import {
  clearDeviceSession,
  DEVICE_SESSION_REJECTED_EVENT,
  deviceSessionMatchesEntry,
  loadDeviceSession,
  registerDeviceSession,
  type BrowserDeviceSession,
} from './lib/deviceSessionClient';
import { appDataMode, canReadSharedBackend } from './lib/dataMode';
import { getServerSyncedNow, startServerClockSync } from './lib/serverClock';
import { CLASS_SHOP_CASHIERS, isClassShopCashier, isClassShopOpen } from './lib/classShopConfig';
import { detectEntryResetPlatform, isEntryResetShortcut } from './lib/entryResetShortcut';
import { isSupabaseSettingsEnabled } from './lib/supabaseConfig';
import { captureStorageResponseContext } from './lib/storageResponseOrder';
import { startSaveRecovery } from './lib/saveRecovery';
import { retainStorageResponseActor } from './lib/storageResponseOrder';
import { canReloadWithDrafts } from './lib/draftReloadSafety';
import { GOMA_LOADING_PRELOAD_SRCS } from './lib/gomaLoadingArt';
import { TEST_STUDENT_NUMBER } from './lib/studentIdentity';
import EntrySelectPage from './pages/EntrySelectPage';

const AuctionPage = lazy(() => import('./pages/AuctionPage'));
const TimerPage = lazy(() => import('./pages/TimerPage'));
const ClassShopPage = lazy(() => import('./pages/ClassShopPage'));

const STUDENT_HOME_SCENE_SRC = '/student-home-mail.webp';

const preloadStudentHomeScene = () => {
  if (typeof document === 'undefined') return;
  if (document.head.querySelector('link[data-preload="student-home-scene"]')) return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = STUDENT_HOME_SCENE_SRC;
  link.fetchPriority = 'high';
  link.dataset.preload = 'student-home-scene';
  document.head.appendChild(link);
};

const preloadGomaLoadingArt = () => {
  if (typeof document === 'undefined') return;
  for (const href of GOMA_LOADING_PRELOAD_SRCS) {
    if (document.head.querySelector(`link[data-preload="goma-loading"][href="${href}"]`)) continue;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = href;
    link.fetchPriority = 'low';
    link.dataset.preload = 'goma-loading';
    document.head.appendChild(link);
  }
};

// 기기 확인·교사 화면 코드와 병렬로 첫 설정 조회를 출발시킨다. 정적 import는 번호 선택 화면 번들을 키운다.
const prefetchTeacherSettings = () => {
  if (!isSupabaseSettingsEnabled) return;
  void import('./lib/supabaseSettings').then(({ prefetchTeacherSettingsRow }) => prefetchTeacherSettingsRow()).catch(() => undefined);
};

const preloadEntryPage = (entryNumber: number | null) => {
  if (entryNumber === 0) {
    preloadGomaLoadingArt();
    prefetchTeacherSettings();
    return import('./pages/TimerPage');
  }
  if (entryNumber !== null) {
    preloadStudentHomeScene();
    preloadGomaLoadingArt();
    return import('./pages/AuctionPage');
  }
  return null;
};

const SELECTED_ENTRY_NUMBER_STORAGE_KEY = 'school-timer-entry-number-v1';
const TEACHER_ENTRY_VISIBLE_STORAGE_KEY = 'school-timer-teacher-entry-visible-v1';
const CLASS_SHOP_STORAGE_KEY = 'school-timer-class-shop-open-v1';
const STUDENT_HOME_HASH = '#student-overview';

const PageLoadFallback = () => <AppLoadingScreen />;

const getPlatformText = () => {
  if (typeof window === 'undefined') return '';

  const navigatorWithUserAgentData = window.navigator as Navigator & {
    userAgentData?: {
      platform?: string;
    };
  };

  return [
    window.navigator.userAgent,
    window.navigator.platform,
    navigatorWithUserAgentData.userAgentData?.platform,
  ]
    .filter(Boolean)
    .join(' ');
};

const requiresDeviceRegistration = isSupabaseSettingsEnabled;

const getStoredEntryNumber = () => {
  if (typeof window === 'undefined') return null;
  let savedValue: string | null;
  try {
    savedValue = window.localStorage.getItem(SELECTED_ENTRY_NUMBER_STORAGE_KEY);
  } catch (error) {
    if (error instanceof Error) return null;
    throw error;
  }
  if (savedValue === null) return null;
  const parsedValue = Number.parseInt(savedValue, 10);
  return Number.isInteger(parsedValue) && parsedValue >= 0 && parsedValue <= 24
    ? parsedValue
    : null;
};

const storeEntryNumber = (studentNumber: number) => {
  try {
    window.localStorage.setItem(SELECTED_ENTRY_NUMBER_STORAGE_KEY, String(studentNumber));
    captureStorageResponseContext();
  } catch (error) {
    if (error instanceof Error) return;
    throw error;
  }
};

const clearStoredEntryNumber = () => {
  try {
    window.localStorage.removeItem(SELECTED_ENTRY_NUMBER_STORAGE_KEY);
    captureStorageResponseContext();
  } catch (error) {
    if (error instanceof Error) return;
    throw error;
  }
};

const canUseClassShop = (session: BrowserDeviceSession | null) => (
  session?.role === 'teacher' || (session?.role === 'student' && isClassShopCashier(session.studentNumber))
);

const getStoredClassShop = () => {
  if (typeof window === 'undefined' || !isClassShopOpen(getServerSyncedNow())) return false;
  try {
    return window.localStorage.getItem(CLASS_SHOP_STORAGE_KEY) === 'true';
  } catch (error) {
    if (error instanceof Error) return false;
    throw error;
  }
};

const storeClassShop = (isOpen: boolean) => {
  try {
    if (isOpen) window.localStorage.setItem(CLASS_SHOP_STORAGE_KEY, 'true');
    else window.localStorage.removeItem(CLASS_SHOP_STORAGE_KEY);
  } catch (error) {
    if (error instanceof Error) return;
    throw error;
  }
};

const getStoredTeacherEntryVisible = () => {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TEACHER_ENTRY_VISIBLE_STORAGE_KEY) === 'true';
  } catch (error) {
    if (error instanceof Error) return false;
    throw error;
  }
};

const storeTeacherEntryVisible = () => {
  try {
    window.localStorage.setItem(TEACHER_ENTRY_VISIBLE_STORAGE_KEY, 'true');
  } catch (error) {
    if (error instanceof Error) return;
    throw error;
  }
};

export default function RootApp() {
  const [sessionLoadFailed, setSessionLoadFailed] = useState(false);
  const [entryStartedAt, setEntryStartedAt] = useState(() => Date.now());
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [selectedEntryNumber, setSelectedEntryNumber] = useState<number | null>(() => getStoredEntryNumber());
  const [isClassShopActive, setIsClassShopActive] = useState(() => getStoredEntryNumber() === null && getStoredClassShop());
  const [deviceSession, setDeviceSession] = useState<BrowserDeviceSession | null>(null);
  const [isDeviceSessionReady, setIsDeviceSessionReady] = useState(!requiresDeviceRegistration);
  const [teacherEntryVisible, setTeacherEntryVisible] = useState(() => getStoredTeacherEntryVisible());
  useLayoutEffect(() => {
    if (selectedEntryNumber === 0) document.documentElement.dataset.teacherMotion = 'full';
    else delete document.documentElement.dataset.teacherMotion;
    return () => { delete document.documentElement.dataset.teacherMotion; };
  }, [selectedEntryNumber]);
  useEffect(() => { retainStorageResponseActor(selectedEntryNumber); }, [selectedEntryNumber]);
  useEffect(() => {
    if (selectedEntryNumber === null) return;
    if (selectedEntryNumber > 0) preloadStudentHomeScene();
    preloadGomaLoadingArt();
  }, [selectedEntryNumber]);

  useEffect(() => startSaveFailureReporting(), [selectedEntryNumber]);
  useEffect(() => (canReadSharedBackend(appDataMode) ? startServerClockSync() : undefined), []);
  useEffect(() => {
    if (!isDeviceSessionReady || selectedEntryNumber === null) return;
    if (requiresDeviceRegistration && !deviceSessionMatchesEntry(deviceSession, selectedEntryNumber)) return;
    return startSaveRecovery(selectedEntryNumber);
  }, [isDeviceSessionReady, selectedEntryNumber, deviceSession]);

  const selectEntryNumber = async (studentNumber: number, registrationKey?: string) => {
    if (selectedEntryNumber !== null && selectedEntryNumber !== studentNumber && !canReloadWithDrafts(selectedEntryNumber)) return;
    setEntryStartedAt(Date.now());
    void preloadEntryPage(studentNumber)?.catch(() => undefined);
    if (requiresDeviceRegistration) {
      const canUseExistingSession = deviceSessionMatchesEntry(deviceSession, studentNumber);
      if (!canUseExistingSession) {
        if (studentNumber === 0 && !registrationKey) throw new Error('DEVICE_REGISTRATION_KEY_REQUIRED');
        const nextSession = await registerDeviceSession(studentNumber, registrationKey);
        if (!nextSession) throw new Error('DEVICE_REGISTRATION_FAILED');
        setDeviceSession(nextSession);
      }
    }
    if (studentNumber === 0 || studentNumber === TEST_STUDENT_NUMBER) {
      storeTeacherEntryVisible();
      setTeacherEntryVisible(true);
    }
    window.history.replaceState(
      null,
      '',
      studentNumber === 0
        ? `${window.location.pathname}${window.location.search}`
        : STUDENT_HOME_HASH,
    );
    storeEntryNumber(studentNumber);
    if (studentNumber === 0) prefetchTeacherSettings();
    setSelectedEntryNumber(studentNumber);
  };

  const openClassShop = async (registrationKey?: string) => {
    if (requiresDeviceRegistration && !canUseClassShop(deviceSession)) {
      const nextSession = await registerDeviceSession(CLASS_SHOP_CASHIERS[0], registrationKey);
      if (!nextSession) throw new Error('DEVICE_REGISTRATION_FAILED');
      setDeviceSession(nextSession);
    }
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    storeClassShop(true);
    setIsClassShopActive(true);
  };

  const changeEntryNumber = async () => {
    if (selectedEntryNumber !== null && !canReloadWithDrafts(selectedEntryNumber)) return;
    if (requiresDeviceRegistration && deviceSession?.role === 'student') {
      await clearDeviceSession();
      setDeviceSession(null);
    }
    clearStoredEntryNumber();
    setSelectedEntryNumber(null);
    storeClassShop(false);
    setIsClassShopActive(false);
  };

  useEffect(() => {
    if (!requiresDeviceRegistration) return;

    let cancelled = false;
    const controller = new AbortController();
    void preloadEntryPage(selectedEntryNumber)?.catch(() => undefined);
    void loadDeviceSession(controller.signal)
      .then((session) => {
        if (cancelled) return;
        setDeviceSession(session);
        setIsDeviceSessionReady(true);
        const storedNumber = getStoredEntryNumber();
        const canUseStoredNumber = storedNumber !== null && deviceSessionMatchesEntry(session, storedNumber);
        if (!canUseStoredNumber) {
          clearStoredEntryNumber();
          setSelectedEntryNumber(null);
        }
        if (!canUseClassShop(session)) {
          storeClassShop(false);
          setIsClassShopActive(false);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setSessionLoadFailed(true);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [sessionAttempt]);

  useEffect(() => {
    if (!requiresDeviceRegistration || !isDeviceSessionReady || selectedEntryNumber === null) return;
    let checking = false;
    let cancelled = false;
    const controller = new AbortController();
    // Long-open tabs can outlive their cookie; return to registration instead of failing every save.
    const recheckSession = () => {
      if (checking) return;
      checking = true;
      void loadDeviceSession(controller.signal)
        .then((session) => {
          if (cancelled || deviceSessionMatchesEntry(session, selectedEntryNumber)) return;
          if (!canReloadWithDrafts(selectedEntryNumber)) return;
          setDeviceSession(session);
          clearStoredEntryNumber();
          setSelectedEntryNumber(null);
        })
        .catch(() => undefined)
        .finally(() => { checking = false; });
    };
    window.addEventListener(DEVICE_SESSION_REJECTED_EVENT, recheckSession);
    return () => {
      cancelled = true;
      controller.abort();
      window.removeEventListener(DEVICE_SESSION_REJECTED_EVENT, recheckSession);
    };
  }, [isDeviceSessionReady, selectedEntryNumber]);

  useEffect(() => {
    const handleEntryResetShortcut = (event: KeyboardEvent) => {
      if (!isEntryResetShortcut(event, detectEntryResetPlatform(getPlatformText()))) return;

      const target = event.target;
      if (
        target instanceof HTMLElement
        && (
          target.isContentEditable
          || target.matches('input, textarea, select, [role="textbox"]')
        )
      ) {
        return;
      }

      event.preventDefault();
      void changeEntryNumber().catch((error: unknown) => {
        console.error('Failed to reset the registered entry number.', error);
      });
    };

    window.addEventListener('keydown', handleEntryResetShortcut);
    return () => window.removeEventListener('keydown', handleEntryResetShortcut);
  }, [deviceSession, selectedEntryNumber]);

  if (!isDeviceSessionReady) {
    return (
      <>
        <NetworkStatusBanner />
        {sessionLoadFailed ? (
          <AppRecoveryScreen
            title="기기 등록을 확인하지 못했어요"
            description="연결을 확인하고 다시 시도해 주세요."
            actionLabel="다시 시도"
            onRetry={() => {
              setSessionLoadFailed(false);
              setEntryStartedAt(Date.now());
              setSessionAttempt((attempt) => attempt + 1);
            }}
          />
        ) : <AppLoadingScreen label="기기 등록 확인 중" />}
      </>
    );
  }

  let activePage;

  if (selectedEntryNumber === null && isClassShopActive) {
    activePage = <ClassShopPage />;
  } else if (selectedEntryNumber === null) {
    activePage = (
      <EntrySelectPage
        onSelectNumber={selectEntryNumber}
        requiresRegistration={requiresDeviceRegistration}
        deviceSession={deviceSession}
        teacherEntryVisible={teacherEntryVisible || deviceSession?.role === 'teacher'}
        onOpenClassShop={isClassShopOpen(getServerSyncedNow()) ? openClassShop : undefined}
      />
    );
  } else if (selectedEntryNumber === 0) {
    activePage = <TimerPage />;
  } else {
    activePage = (
      <StudentProfanityGuard>
        <StudentRapidClickGuard>
          <AuctionPage key={selectedEntryNumber} studentNumber={selectedEntryNumber} entryStartedAt={entryStartedAt} />
        </StudentRapidClickGuard>
      </StudentProfanityGuard>
    );
  }

  return (
    <>
      {appDataMode !== 'production' ? (
        <aside className={`data-mode-banner data-mode-banner-${appDataMode}`} role="status">
          <strong>{appDataMode === 'readonly' ? '실제 데이터 보기 전용' : '연습 모드'}</strong>
          <span>
            {appDataMode === 'readonly'
              ? '저장과 거래는 실제 데이터에 반영되지 않아요.'
              : '실제 학생 고마에는 반영되지 않아요.'}
          </span>
        </aside>
      ) : null}
      <NetworkStatusBanner />
      <Suspense fallback={<PageLoadFallback />}>
        <AppReady>{activePage}</AppReady>
      </Suspense>
      {selectedEntryNumber !== 0 ? <StorageAvailabilityBanner key={selectedEntryNumber} actor={selectedEntryNumber} /> : null}
    </>
  );
}
