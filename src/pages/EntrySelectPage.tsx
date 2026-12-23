import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Calculator, Clock, Store } from 'lucide-react';
import { DeviceSessionRequestError, deviceSessionMatchesEntry, type BrowserDeviceSession } from '../lib/deviceSessionClient';
import { TEST_STUDENT_NUMBER, formatStudentNumberLabel } from '../lib/studentIdentity';
import StableLabel from '../components/StableLabel';

interface EntrySelectPageProps {
  readonly onSelectNumber: (studentNumber: number, registrationKey?: string) => Promise<void>;
  readonly requiresRegistration: boolean;
  readonly deviceSession: BrowserDeviceSession | null;
  readonly teacherEntryVisible: boolean;
  /** 상점을 여는 날에만 전달한다. */
  readonly onOpenClassShop?: (registrationKey?: string) => Promise<void>;
}

const ENTRY_NUMBERS = Array.from({ length: 25 }, (_, index) => index);

const getErrorCode = (error: unknown) => (error instanceof DeviceSessionRequestError ? error.code : null);

const describeRegistrationError = (error: unknown) => {
  const code = getErrorCode(error);
  if (code === 'CLASS_CODE_DENIED') return '학급 코드가 올바르지 않습니다.';
  if (code === 'DEVICE_REGISTRATION_DENIED') return '승인 키가 올바르지 않습니다. 교사에게 확인해 주세요.';
  if (code === 'TOO_MANY_REQUESTS') return '시도가 너무 많습니다. 1분 뒤 다시 입력해 주세요.';
  if (code === 'DEVICE_SECURITY_NOT_CONFIGURED') return '기기 보안 설정이 필요합니다. 교사에게 알려 주세요.';
  const status = error instanceof DeviceSessionRequestError ? ` (HTTP ${error.status})` : '';
  return `등록하지 못했습니다. 다시 시도해 주세요.${status}`;
};

export default function EntrySelectPage({
  onSelectNumber,
  requiresRegistration,
  deviceSession,
  teacherEntryVisible,
  onOpenClassShop,
}: EntrySelectPageProps) {
  const [zeroUnlockClickCount, setZeroUnlockClickCount] = useState(0);
  const [isZeroVisible, setIsZeroVisible] = useState(teacherEntryVisible);
  const [pendingEntryNumber, setPendingEntryNumber] = useState<number | null>(null);
  const [isClassShopPending, setIsClassShopPending] = useState(false);
  const [registrationKey, setRegistrationKey] = useState('');
  const [registrationError, setRegistrationError] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const revealButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const registrationInputRef = useRef<HTMLInputElement>(null);
  const entryTriggerRef = useRef<HTMLButtonElement>(null);
  const isRegistrationOpen = pendingEntryNumber !== null || isClassShopPending;
  const isTeacherRegistration = pendingEntryNumber === 0;
  const visibleEntryNumbers = isZeroVisible
    ? ENTRY_NUMBERS
    : ENTRY_NUMBERS.filter((studentNumber) => studentNumber !== 0 && studentNumber !== TEST_STUDENT_NUMBER);

  const dismissRegistration = useCallback(() => {
    if (isRegistering) return;
    setPendingEntryNumber(null);
    setIsClassShopPending(false);
    setRegistrationError('');
    requestAnimationFrame(() => entryTriggerRef.current?.focus());
  }, [isRegistering]);

  useEffect(() => {
    if (!isRegistrationOpen) return;

    if (mainRef.current) mainRef.current.inert = true;
    if (revealButtonRef.current) revealButtonRef.current.inert = true;
    registrationInputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dismissRegistration();
        return;
      }
      if (event.key !== 'Tab') return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusableElements = Array.from<HTMLElement>(dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      )).filter((element) => element.getClientRects().length > 0);
      if (focusableElements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (mainRef.current) mainRef.current.inert = false;
      if (revealButtonRef.current) revealButtonRef.current.inert = false;
    };
  }, [dismissRegistration, isRegistrationOpen]);

  const handleZeroUnlockClick = () => {
    if (isZeroVisible) return;

    setZeroUnlockClickCount((previous) => {
      const nextCount = previous + 1;
      if (nextCount >= 5) {
        setIsZeroVisible(true);
        return 0;
      }

      return nextCount;
    });
  };

  const selectNumber = (studentNumber: number) => {
    const canUseExistingSession = deviceSessionMatchesEntry(deviceSession, studentNumber);
    if (!requiresRegistration || canUseExistingSession || studentNumber > 0) {
      if (isRegistering) return;
      setIsRegistering(true);
      setRegistrationError('');
      void onSelectNumber(studentNumber)
        .catch((error: unknown) => {
          if (getErrorCode(error) === 'CLASS_CODE_REQUIRED') {
            setPendingEntryNumber(studentNumber);
            setRegistrationKey('');
            return;
          }
          setRegistrationError(getErrorCode(error) === null
            ? '입장 처리에 실패했습니다. 다시 눌러 주세요.'
            : describeRegistrationError(error));
        })
        .finally(() => setIsRegistering(false));
      return;
    }
    setPendingEntryNumber(studentNumber);
    setRegistrationKey('');
    setRegistrationError('');
  };

  const openClassShop = () => {
    if (!onOpenClassShop || isRegistering) return;
    setIsRegistering(true);
    setRegistrationError('');
    void onOpenClassShop()
      .catch((error: unknown) => {
        if (getErrorCode(error) === 'CLASS_CODE_REQUIRED') {
          setIsClassShopPending(true);
          setRegistrationKey('');
          return;
        }
        setRegistrationError(getErrorCode(error) === null ? '계산대를 열지 못했어요. 다시 눌러 주세요.' : describeRegistrationError(error));
      })
      .finally(() => setIsRegistering(false));
  };

  const registerNumber = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isRegistrationOpen || registrationKey.length === 0 || isRegistering) return;
    setIsRegistering(true);
    setRegistrationError('');
    try {
      if (pendingEntryNumber !== null) await onSelectNumber(pendingEntryNumber, registrationKey);
      else await onOpenClassShop?.(registrationKey);
    } catch (error) {
      setRegistrationError(describeRegistrationError(error));
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="entry-select-page entry-select-page-with-24">
      {!isZeroVisible ? (
        <button
          ref={revealButtonRef}
          type="button"
          onClick={handleZeroUnlockClick}
          className="entry-admin-reveal"
          aria-label="0번 표시 잠금 해제"
        />
      ) : null}
      <main ref={mainRef} className="entry-select-main">
        <section className="entry-select-surface">
          <div className="entry-select-header">
            <h1 className="entry-select-title">번호 선택</h1>
            {onOpenClassShop ? (
              <button
                type="button"
                className="entry-class-shop-button"
                disabled={isRegistering}
                onClick={(event) => {
                  entryTriggerRef.current = event.currentTarget;
                  openClassShop();
                }}
              >
                <Calculator size={20} aria-hidden="true" />
                계산대
              </button>
            ) : null}
          </div>

          <div className="entry-number-grid" aria-busy={isRegistering}>
            {visibleEntryNumbers.map((studentNumber) => {
              const isClockEntry = studentNumber === 0;
              const isTestEntry = studentNumber === TEST_STUDENT_NUMBER;
              return (
                <button
                  key={studentNumber}
                  type="button"
                  onClick={(event) => {
                    entryTriggerRef.current = event.currentTarget;
                    selectNumber(studentNumber);
                  }}
                  className={`entry-number-button${isClockEntry ? ' entry-number-button-admin' : ''}${isTestEntry ? ' entry-number-button-test' : ''}`}
                  aria-label={isClockEntry ? '0번 학급 시계 선택' : isTestEntry ? '테스트 입장 선택' : `${studentNumber}번 경매장 선택`}
                  disabled={isRegistering}
                >
                  <span className="entry-number-icon" aria-hidden="true">
                    {isClockEntry ? <Clock size={20} /> : <Store size={20} />}
                  </span>
                  <span className="entry-number-value">{isTestEntry ? '테스트' : studentNumber}</span>
                </button>
              );
            })}
          </div>
          {!isRegistrationOpen && registrationError ? (
            <p className="entry-registration-error" role="alert">{registrationError}</p>
          ) : null}
        </section>
      </main>
      {isRegistrationOpen ? (
        <div className="entry-registration-backdrop" role="presentation">
          <section
            ref={dialogRef}
            className="entry-registration-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="entry-registration-title"
            aria-describedby={isTeacherRegistration ? 'entry-registration-description' : undefined}
            tabIndex={-1}
          >
            <form onSubmit={registerNumber}>
              <h2 id="entry-registration-title" className="entry-registration-title">
                {pendingEntryNumber === null ? '계산대' : formatStudentNumberLabel(pendingEntryNumber)} 기기 등록
              </h2>
              {isTeacherRegistration ? (
                <p id="entry-registration-description" className="entry-registration-description">
                  교사가 이 기기를 확인한 뒤 승인 키를 입력해 주세요.
                </p>
              ) : null}
              <label className="entry-registration-label" htmlFor="device-registration-key">
                {isTeacherRegistration ? '교사 승인 키' : '학급 코드'}
              </label>
              <input
                ref={registrationInputRef}
                id="device-registration-key"
                type="password"
                value={registrationKey}
                onChange={(event) => setRegistrationKey(event.target.value)}
                className="entry-registration-input"
                autoComplete="off"
                autoFocus
                disabled={isRegistering}
              />
              {registrationError ? <p className="entry-registration-error" role="alert">{registrationError}</p> : null}
              <div className="entry-registration-actions">
                <button
                  type="button"
                  className="entry-registration-cancel"
                  onClick={dismissRegistration}
                  disabled={isRegistering}
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="entry-registration-submit"
                  disabled={registrationKey.length === 0 || isRegistering}
                >
                  <StableLabel busy={isRegistering} busyLabel="확인 중…" label={'등록'} />
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  );
}
