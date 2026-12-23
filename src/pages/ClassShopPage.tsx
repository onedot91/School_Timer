import { useCallback, useEffect, useRef, useState } from 'react';
import { Delete } from 'lucide-react';
import '../classShop.css';
import StableLabel from '../components/StableLabel';
import StudentConfirmDialog from '../components/student/StudentConfirmDialog';
import { ClassShopRejection, getClassShopTotal, type ClassShopRejectionCode, type ClassShopSale } from '../lib/classShop';
import {
  ClassShopRequestError, createClassShopRequest, loadClassShopSales, loadPendingClassShopRequest, submitClassShopRequest,
  type ClassShopRequest,
} from '../lib/classShopClient';
import { CLASS_SHOP_CASHIERS, isClassShopCashier, type ClassShopCashier } from '../lib/classShopConfig';
import { CURRENCY_STUDENT_NUMBERS, formatCurrencyAmount } from '../lib/currency';

const CASHIER_STORAGE_KEY = 'school-timer-class-shop-cashier-v1';
const REFRESH_INTERVAL_MS = 30_000;
const MAX_AMOUNT_DIGITS = 4;
const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const timeFormat = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });

type Notice = { readonly tone: 'done' | 'error'; readonly text: string };

const loadCashier = (): ClassShopCashier => {
  try {
    const saved = Number(window.localStorage.getItem(CASHIER_STORAGE_KEY));
    if (isClassShopCashier(saved)) return saved;
  } catch { /* 저장 공간이 막히면 첫 번째 주인으로 시작한다. */ }
  return CLASS_SHOP_CASHIERS[0];
};

const describeRejection = (code: ClassShopRejectionCode, buyer: number) => {
  if (code === 'CLASS_SHOP_INSUFFICIENT_CURRENCY') return `${buyer}번 학생은 고마가 모자라요.`;
  if (code === 'CLASS_SHOP_ALREADY_CANCELED') return '이미 취소한 영수증이에요.';
  if (code === 'CLASS_SHOP_SALE_NOT_FOUND') return '영수증을 찾지 못했어요.';
  return '오늘 상점이 끝났어요.';
};

export default function ClassShopPage() {
  const [sales, setSales] = useState<ClassShopSale[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [cashier, setCashier] = useState(loadCashier);
  const [buyer, setBuyer] = useState<number | null>(null);
  const [amount, setAmount] = useState('');
  const [pending, setPending] = useState(loadPendingClassShopRequest);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [cancelTarget, setCancelTarget] = useState<ClassShopSale | null>(null);
  const isSavingRef = useRef(false);
  // 저장보다 먼저 출발한 조회가 새 영수증을 지우지 못하게 한다.
  const saveCountRef = useRef(0);

  const refresh = useCallback(async () => {
    const startedAt = saveCountRef.current;
    try {
      const next = await loadClassShopSales();
      if (startedAt !== saveCountRef.current || isSavingRef.current) return;
      setSales(next);
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, []);

  const submit = useCallback(async (request: ClassShopRequest) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    saveCountRef.current += 1;
    setIsSaving(true);
    setPending(request);
    setNotice(null);
    const { command } = request;
    try {
      setSales(await submitClassShopRequest(request));
      setLoadFailed(false);
      setPending(null);
      setBuyer(null);
      setAmount('');
      setNotice({ tone: 'done', text: command.type === 'sell'
        ? `${command.buyer}번 학생이 ${formatCurrencyAmount(command.amount)}고마를 썼어요.`
        : `${command.buyer}번 학생에게 고마를 돌려줬어요.` });
    } catch (error) {
      if (error instanceof ClassShopRejection) {
        setPending(null);
        setNotice({ tone: 'error', text: describeRejection(error.code, command.buyer) });
      } else {
        const isDisconnected = error instanceof ClassShopRequestError && (error.status === 401 || error.status === 403);
        setNotice({ tone: 'error', text: isDisconnected
          ? '계산대 연결이 끊겼어요. 새로고침해 주세요.'
          : '저장됐는지 아직 몰라요. 다시 확인을 눌러요.' });
      }
    } finally {
      isSavingRef.current = false;
      saveCountRef.current += 1;
      setIsSaving(false);
      setCancelTarget(null);
    }
  }, []);

  useEffect(() => {
    const unconfirmed = loadPendingClassShopRequest();
    if (unconfirmed) void submit(unconfirmed);
    void refresh();
    const refreshWhenVisible = () => { if (document.visibilityState === 'visible') void refresh(); };
    const timer = window.setInterval(refreshWhenVisible, REFRESH_INTERVAL_MS);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [refresh, submit]);

  const isLocked = isSaving || pending !== null;
  const price = Number(amount);
  const canSell = !isLocked && buyer !== null && price > 0;

  const pressDigit = useCallback((digit: string) => {
    setNotice(null);
    setAmount((current) => (current.length >= MAX_AMOUNT_DIGITS ? current : `${current}${digit}`.replace(/^0+/, '')));
  }, []);
  const eraseDigit = useCallback(() => setAmount((current) => current.slice(0, -1)), []);

  useEffect(() => {
    if (isLocked || cancelTarget) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (/^[0-9]$/.test(event.key)) pressDigit(event.key);
      else if (event.key === 'Backspace') eraseDigit();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cancelTarget, eraseDigit, isLocked, pressDigit]);

  const chooseCashier = (next: ClassShopCashier) => {
    setCashier(next);
    try { window.localStorage.setItem(CASHIER_STORAGE_KEY, String(next)); } catch { /* 이번 화면에서만 유지한다. */ }
  };

  return (
    <div className="class-shop-page">
      <main className="class-shop-register">
        <header className="class-shop-header">
          <h1>계산대</h1>
          <div className="class-shop-cashiers" role="group" aria-label="지금 주인">
            <span aria-hidden="true">주인</span>
            {CLASS_SHOP_CASHIERS.map((number) => (
              <button key={number} type="button" aria-pressed={cashier === number} disabled={isLocked} onClick={() => chooseCashier(number)}>
                {number}번
              </button>
            ))}
          </div>
        </header>

        <section aria-labelledby="class-shop-buyer-title">
          <h2 id="class-shop-buyer-title">누가 샀나요?</h2>
          <div className="class-shop-buyers">
            {CURRENCY_STUDENT_NUMBERS.map((number) => (
              <button
                key={number}
                type="button"
                aria-label={`${number}번 학생`}
                aria-pressed={buyer === number}
                disabled={isLocked}
                onClick={() => { setNotice(null); setBuyer(number); }}
              >
                {number}
              </button>
            ))}
          </div>
        </section>

        <section className="class-shop-payment" aria-labelledby="class-shop-amount-title">
          <div className="class-shop-amount">
            <h2 id="class-shop-amount-title">얼마인가요?</h2>
            <output aria-label="금액"><strong>{formatCurrencyAmount(price)}</strong>고마</output>
            <p className="class-shop-notice" data-tone={notice?.tone} role={notice?.tone === 'error' ? 'alert' : 'status'}>{notice?.text}</p>
            {pending && !isSaving ? (
              <button type="button" className="class-shop-submit" onClick={() => void submit(pending)}>다시 확인</button>
            ) : (
              <button
                type="button"
                className="class-shop-submit"
                disabled={!canSell}
                onClick={() => {
                  if (buyer !== null) void submit(createClassShopRequest({ type: 'sell', buyer, amount: price, cashier }));
                }}
              >
                <StableLabel busy={isSaving} busyLabel="저장 중…"
                  label={buyer !== null && price > 0 ? `${buyer}번 ${formatCurrencyAmount(price)}고마 계산` : '계산'} />
              </button>
            )}
          </div>
          <div className="class-shop-keypad">
            {DIGITS.map((digit) => (
              <button key={digit} type="button" disabled={isLocked} onClick={() => pressDigit(digit)}>{digit}</button>
            ))}
            <button type="button" disabled={isLocked || !amount} onClick={() => setAmount('')}>다 지움</button>
            <button type="button" disabled={isLocked} onClick={() => pressDigit('0')}>0</button>
            <button type="button" aria-label="한 글자 지움" disabled={isLocked || !amount} onClick={eraseDigit}><Delete aria-hidden="true" /></button>
          </div>
        </section>
      </main>

      <aside className="class-shop-receipts" aria-labelledby="class-shop-receipts-title">
        <header>
          <h2 id="class-shop-receipts-title">영수증</h2>
          {sales ? <p>오늘 매출 <strong>{formatCurrencyAmount(getClassShopTotal(sales))}고마</strong></p> : null}
        </header>
        {loadFailed ? (
          <p className="class-shop-load-error" role="alert">
            영수증을 새로 불러오지 못했어요.
            <button type="button" onClick={() => void refresh()}>다시 불러오기</button>
          </p>
        ) : null}
        {sales === null && !loadFailed ? <p className="class-shop-empty" role="status">불러오는 중…</p> : null}
        {sales?.length === 0 ? <p className="class-shop-empty">아직 없어요.</p> : null}
        {sales?.length ? (
          <ol>
            {sales.map((sale) => (
              <li key={sale.id} data-canceled={sale.canceledAt ? 'true' : undefined}>
                <div>
                  <strong>{sale.buyer}번 · {formatCurrencyAmount(sale.amount)}고마</strong>
                  <span><time dateTime={sale.soldAt}>{timeFormat.format(new Date(sale.soldAt))}</time> · 주인 {sale.cashier}번</span>
                </div>
                {sale.canceledAt ? <em>취소됨</em> : (
                  <button type="button" aria-label={`${sale.buyer}번 ${sale.amount}고마 취소`} disabled={isLocked} onClick={() => setCancelTarget(sale)}>취소</button>
                )}
              </li>
            ))}
          </ol>
        ) : null}
      </aside>

      <StudentConfirmDialog
        isOpen={cancelTarget !== null}
        showCloseButton={false}
        title={cancelTarget ? `${cancelTarget.buyer}번에게 ${formatCurrencyAmount(cancelTarget.amount)}고마를 돌려줄까요?` : ''}
        className="class-shop-cancel-dialog"
        cancelLabel="아니요"
        confirmLabel="돌려주기"
        isPending={isSaving}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) void submit(createClassShopRequest({ type: 'cancel', buyer: cancelTarget.buyer, saleId: cancelTarget.id, cashier }));
        }}
      />
    </div>
  );
}
