import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  History,
  Key,
  RefreshCw,
  Send,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { formatVnd } from '../utils/format';
import { AUTH_TOKEN_KEY } from './LoginPage';

interface AccountItem {
  id: string;
  name: string;
  type: 'bank' | 'credit_card';
  available_balance: number;
  credit_limit?: number | null;
}

interface TransferRecord {
  id: string;
  from_account: string;
  to_account: string;
  amount: number;
  note: string;
  idempotency_key: string;
  created_at: string;
  status: string;
}

interface TransferBannerState {
  tone: 'success' | 'error';
  httpStatus: number;
  message: string;
  transactionId?: string;
}

const API_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

const INITIAL_ACCOUNTS: AccountItem[] = [
  {
    id: 'acc-vpbank-main',
    name: 'VPBank Main',
    type: 'bank',
    available_balance: 45_000_000,
    credit_limit: null,
  },
  {
    id: 'acc-tcb-reserve',
    name: 'Techcombank Reserve',
    type: 'bank',
    available_balance: 82_000_000,
    credit_limit: null,
  },
  {
    id: 'acc-vib-max',
    name: 'VIB Max',
    type: 'credit_card',
    available_balance: 176_414_646,
    credit_limit: 400_000_000,
  },
];

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function generateIdempotencyKey(): string {
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeAccount(raw: Record<string, unknown>, idx: number): AccountItem {
  const rawType = String(raw.type || 'bank').toLowerCase();
  return {
    id: String(raw.id || `acc-${idx}`),
    name: String(raw.name || `Account ${idx + 1}`),
    type: rawType === 'credit_card' ? 'credit_card' : 'bank',
    available_balance: Number(raw.available_balance ?? raw.balance ?? 0),
    credit_limit: raw.credit_limit != null ? Number(raw.credit_limit) : null,
  };
}

function normalizeTransfer(raw: Record<string, unknown>, idx: number): TransferRecord {
  return {
    id: String(raw.id || raw.transaction_id || `tx-${idx}`),
    from_account: String(raw.from_account || raw.from_account_name || raw.from_account_id || ''),
    to_account: String(raw.to_account || raw.to_account_name || raw.to_account_id || ''),
    amount: Number(raw.amount ?? 0),
    note: String(raw.note || ''),
    idempotency_key: String(raw.idempotency_key || ''),
    created_at: String(raw.created_at || new Date().toISOString()),
    status: String(raw.status || 'posted'),
  };
}

export function TransfersPage() {
  const [accounts, setAccounts] = useState<AccountItem[]>(INITIAL_ACCOUNTS);
  const [fromAccount, setFromAccount] = useState<string>('VPBank Main');
  const [toAccount, setToAccount] = useState<string>('VIB Max');
  const [amountInput, setAmountInput] = useState<string>('');
  const [noteInput, setNoteInput] = useState<string>('');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey());
  const [usedKeys, setUsedKeys] = useState<Set<string>>(() => new Set());
  const [history, setHistory] = useState<TransferRecord[]>([]);
  const [banner, setBanner] = useState<TransferBannerState | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadFromApi = useCallback(async () => {
    if (!API_BASE) return;
    try {
      const token =
        typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_TOKEN_KEY) : null;
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      const [accRes, txRes] = await Promise.all([
        fetch(`${API_BASE}/api/accounts`, { headers }),
        fetch(`${API_BASE}/api/transfers`, { headers }),
      ]);

      if (accRes.ok) {
        const accJson = await accRes.json();
        const rawList = Array.isArray(accJson)
          ? accJson
          : Array.isArray(accJson?.accounts)
            ? accJson.accounts
            : [];
        if (rawList.length > 0) {
          const normalized = rawList.map((item: Record<string, unknown>, i: number) =>
            normalizeAccount(item, i)
          );
          setAccounts(normalized);
        }
      }

      if (txRes.ok) {
        const txJson = await txRes.json();
        const rawList = Array.isArray(txJson)
          ? txJson
          : Array.isArray(txJson?.transfers)
            ? txJson.transfers
            : [];
        setHistory(
          rawList.map((item: Record<string, unknown>, i: number) => normalizeTransfer(item, i))
        );
      }
    } catch {
      // Keep synthetic defaults if API is unreachable
    }
  }, []);

  useEffect(() => {
    void loadFromApi();
  }, [loadFromApi]);

  const selectedSourceAccount = useMemo(
    () => accounts.find((a) => a.name === fromAccount) ?? null,
    [accounts, fromAccount]
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBanner(null);

    const parsedAmount = Number(amountInput);
    const trimmedKey = idempotencyKey.trim() || generateIdempotencyKey();

    // AC-102-04: Same account / invalid amount (400)
    if (!fromAccount || !toAccount || fromAccount === toAccount) {
      setBanner({
        tone: 'error',
        httpStatus: 400,
        message: 'Tài khoản nguồn và tài khoản đích không được trùng nhau (400 Bad Request)',
      });
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setBanner({
        tone: 'error',
        httpStatus: 400,
        message: 'Số tiền chuyển phải lớn hơn 0 ₫ (400 Bad Request)',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      if (API_BASE) {
        const sourceAcc = accounts.find((a) => a.name === fromAccount);
        const targetAcc = accounts.find((a) => a.name === toAccount);
        const token =
          typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_TOKEN_KEY) : null;

        const response = await fetch(`${API_BASE}/api/transfers`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            from_account: fromAccount,
            to_account: toAccount,
            from_account_id: sourceAcc?.id,
            to_account_id: targetAcc?.id,
            amount: parsedAmount,
            note: noteInput.trim(),
            idempotency_key: trimmedKey,
          }),
        });

        const payload = await response.json().catch(() => ({}));

        if (response.status === 422) {
          setBanner({
            tone: 'error',
            httpStatus: 422,
            message: payload?.message || payload?.error || 'Số dư khả dụng không đủ',
          });
          return;
        }
        if (response.status === 409) {
          setBanner({
            tone: 'error',
            httpStatus: 409,
            message:
              payload?.message || payload?.error || 'Giao dịch trùng lặp (409 Conflict)',
          });
          return;
        }
        if (response.status === 400) {
          setBanner({
            tone: 'error',
            httpStatus: 400,
            message: payload?.message || payload?.error || 'Yêu cầu chuyển khoản không hợp lệ',
          });
          return;
        }
        if (!response.ok) {
          setBanner({
            tone: 'error',
            httpStatus: response.status,
            message:
              payload?.message ||
              payload?.error ||
              `Chuyển khoản thất bại (HTTP ${response.status})`,
          });
          return;
        }

        const txId = String(
          payload?.id || payload?.transaction_id || payload?.transfer?.id || generateUuid()
        );
        setBanner({
          tone: 'success',
          httpStatus: response.status,
          transactionId: txId,
          message: `Chuyển khoản thành công ${formatVnd(parsedAmount)} từ ${fromAccount} → ${toAccount} (UUID: ${txId})`,
        });

        await loadFromApi();
        return;
      }

      // Deterministic in-memory 2-leg transfer engine (FINQA-102)
      if (usedKeys.has(trimmedKey)) {
        setBanner({
          tone: 'error',
          httpStatus: 409,
          message: 'Giao dịch trùng lặp (409 Conflict)',
        });
        return;
      }

      const sourceAcc = accounts.find((a) => a.name === fromAccount);
      const targetAcc = accounts.find((a) => a.name === toAccount);

      if (!sourceAcc || !targetAcc) {
        setBanner({
          tone: 'error',
          httpStatus: 400,
          message: 'Không tìm thấy tài khoản nguồn hoặc tài khoản đích',
        });
        return;
      }

      // AC-102-03: Insufficient balance (422)
      if (parsedAmount > sourceAcc.available_balance) {
        setBanner({
          tone: 'error',
          httpStatus: 422,
          message: 'Số dư khả dụng không đủ',
        });
        return;
      }

      // AC-102-02: Atomic 2-leg balance update (201)
      const txId = generateUuid();
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.name === fromAccount) {
            return { ...acc, available_balance: acc.available_balance - parsedAmount };
          }
          if (acc.name === toAccount) {
            return { ...acc, available_balance: acc.available_balance + parsedAmount };
          }
          return acc;
        })
      );

      setUsedKeys((prev) => {
        const next = new Set(prev);
        next.add(trimmedKey);
        return next;
      });

      const newRecord: TransferRecord = {
        id: txId,
        from_account: fromAccount,
        to_account: toAccount,
        amount: parsedAmount,
        note: noteInput.trim() || 'Chuyển khoản 2-leg nội bộ',
        idempotency_key: trimmedKey,
        created_at: new Date().toISOString(),
        status: 'posted',
      };

      setHistory((prev) => [newRecord, ...prev]);
      setBanner({
        tone: 'success',
        httpStatus: 201,
        transactionId: txId,
        message: `Chuyển khoản thành công ${formatVnd(parsedAmount)} từ ${fromAccount} → ${toAccount} (UUID: ${txId})`,
      });
    } catch {
      setBanner({
        tone: 'error',
        httpStatus: 503,
        message: 'Không thể kết nối dịch vụ chuyển khoản. Vui lòng thử lại.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 min-w-0 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
      {/* Page Header */}
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <ArrowLeftRight className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Chuyển khoản 2-Leg (Fund Transfer)
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Hạch toán nguyên tử 2 chiều kèm cơ chế chống trùng lặp Idempotency Key
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant">
          {API_BASE ? 'Live API Mode' : 'Deterministic Local Mode'}
        </span>
      </header>

      {/* Account Balance Cards */}
      <section aria-label="Số dư tài khoản" className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        {accounts.map((acc) => {
          const isCredit = acc.type === 'credit_card';
          return (
            <div
              key={acc.id}
              data-testid={`transfer-account-card-${acc.id}`}
              className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span className="w-8 h-8 rounded bg-light-surface-container flex items-center justify-center shrink-0 text-light-on-surface">
                    {isCredit ? (
                      <CreditCard className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Building2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </span>
                  <span className="font-title text-title-sm text-light-on-surface truncate">
                    {acc.name}
                  </span>
                </div>
                <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant">
                  {isCredit ? 'Thẻ tín dụng' : 'Tài khoản NH'}
                </span>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  Số dư khả dụng
                </p>
                <p className="font-headline text-headline-md text-on-success-container tabular-nums">
                  {formatVnd(acc.available_balance)}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Grid: Form + History */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,480px)_1fr] gap-gutter-xl items-start">
        {/* Transfer Form */}
        <section className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl">
          <h2 className="font-title text-title-md text-light-on-surface mb-gutter-lg">
            Tạo lệnh chuyển khoản
          </h2>

          <form
            data-testid="transfer-form"
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-gutter-md"
          >
            {banner && (
              <div
                data-testid="transfer-result-banner"
                role={banner.tone === 'error' ? 'alert' : 'status'}
                className={`flex items-start gap-gutter-sm p-gutter-md rounded border ${
                  banner.tone === 'success'
                    ? 'bg-success-container text-on-success-container border-success/20'
                    : 'bg-light-error-container text-light-on-error-container border-light-error/20'
                }`}
              >
                {banner.tone === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-label text-label-md break-words">{banner.message}</p>
                  {banner.transactionId && (
                    <p className="font-mono text-mono-sm mt-gutter-xs opacity-90 break-all">
                      HTTP {banner.httpStatus} • {banner.transactionId}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="transfer-from"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Tài khoản nguồn
                </label>
                <select
                  id="transfer-from"
                  data-testid="transfer-from-select"
                  value={fromAccount}
                  onChange={(e) => setFromAccount(e.target.value)}
                  className="w-full px-3 py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant text-body-md font-body text-light-on-surface focus:outline-none focus:border-light-primary"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.name}>
                      {acc.name}
                    </option>
                  ))}
                </select>
                {selectedSourceAccount && (
                  <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                    Khả dụng: {formatVnd(selectedSourceAccount.available_balance)}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="transfer-to"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Tài khoản đích
                </label>
                <select
                  id="transfer-to"
                  data-testid="transfer-to-select"
                  value={toAccount}
                  onChange={(e) => setToAccount(e.target.value)}
                  className="w-full px-3 py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant text-body-md font-body text-light-on-surface focus:outline-none focus:border-light-primary"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.name}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="transfer-amount"
                className="font-label text-label-md text-light-on-surface"
              >
                Số tiền (VND)
              </label>
              <input
                id="transfer-amount"
                data-testid="transfer-amount-input"
                type="number"
                min={0}
                step={1000}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="500000"
                className="w-full px-3 py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant text-body-md font-body text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="transfer-note"
                className="font-label text-label-md text-light-on-surface"
              >
                Nội dung chuyển khoản
              </label>
              <input
                id="transfer-note"
                data-testid="transfer-note-input"
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Thanh toán dư nợ thẻ VIB Max"
                className="w-full px-3 py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant text-body-md font-body text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <label
                  htmlFor="transfer-idempotency"
                  className="font-label text-label-md text-light-on-surface inline-flex items-center gap-gutter-xs"
                >
                  <Key className="w-3.5 h-3.5 text-light-on-surface-variant" aria-hidden="true" />
                  Idempotency Key
                </label>
                <button
                  type="button"
                  onClick={() => setIdempotencyKey(generateIdempotencyKey())}
                  className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-tertiary hover:underline"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  Tạo mã mới
                </button>
              </div>
              <input
                id="transfer-idempotency"
                data-testid="transfer-idempotency-input"
                type="text"
                value={idempotencyKey}
                onChange={(e) => setIdempotencyKey(e.target.value)}
                placeholder="idem-transfer-001"
                className="w-full px-3 py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant text-mono-sm font-mono text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>

            <button
              type="submit"
              data-testid="transfer-submit-btn"
              disabled={isSubmitting}
              className="mt-gutter-xs w-full py-gutter-sm px-gutter-lg rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors flex items-center justify-center gap-gutter-sm"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{isSubmitting ? 'Đang xử lý...' : 'Thực hiện chuyển khoản'}</span>
            </button>
          </form>
        </section>

        {/* Transfer History */}
        <section className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <History className="w-4 h-4 text-light-on-surface-variant" aria-hidden="true" />
              <h2 className="font-title text-title-md text-light-on-surface">
                Lịch sử chuyển khoản gần đây
              </h2>
            </div>
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              {history.length} giao dịch
            </span>
          </div>

          <div data-testid="transfer-history-list" className="flex flex-col gap-gutter-sm">
            {history.length === 0 ? (
              <div className="rounded bg-light-surface-container-low border border-dashed border-light-outline-variant p-gutter-xl text-center">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Chưa có giao dịch chuyển khoản nào trong phiên này.
                </p>
              </div>
            ) : (
              history.map((item) => (
                <article
                  key={item.id}
                  className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-xs font-title text-title-sm text-light-on-surface min-w-0">
                      <span className="truncate">{item.from_account}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-light-on-surface-variant shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.to_account}</span>
                    </div>
                    <span className="font-title text-title-sm text-on-success-container tabular-nums shrink-0">
                      {formatVnd(item.amount)}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {item.note}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant/60">
                    <code className="font-mono text-mono-sm text-light-on-surface-variant">
                      {item.id}
                    </code>
                    <code className="font-mono text-mono-sm text-light-on-surface-variant">
                      key: {item.idempotency_key}
                    </code>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
