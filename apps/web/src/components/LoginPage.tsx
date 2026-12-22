import { AlertCircle, KeyRound, Layers, Lock, ShieldCheck, Sparkles, User } from 'lucide-react';
import { type FormEvent, useState } from 'react';

export interface AuthUser {
  username: string;
  displayName: string;
  role: string;
}

export const AUTH_USER_KEY = 'finledger_auth_user';
export const AUTH_TOKEN_KEY = 'finledger_auth_token';

const API_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export function getStoredAuthSession(): { user: AuthUser; token: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const rawUser = window.localStorage.getItem(AUTH_USER_KEY);
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
    if (!rawUser || !token) return null;
    const user = JSON.parse(rawUser) as AuthUser;
    if (!user?.username) return null;
    return { user, token };
  } catch {
    return null;
  }
}

export function saveAuthSession(user: AuthUser, token: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  window.localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(AUTH_USER_KEY);
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
}

interface LoginPageProps {
  onLoginSuccess: (user: AuthUser, token: string) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDemoFill = () => {
    setUsername('qa_banking');
    setPassword('FinLedger@2026');
    setErrorMessage(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedUsername = username.trim();
    const trimmedPassword = password.trim();

    if (!trimmedUsername || !trimmedPassword) {
      setErrorMessage('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu');
      return;
    }

    setIsSubmitting(true);
    try {
      if (API_BASE) {
        const response = await fetch(`${API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: trimmedUsername,
            password,
            remember: rememberMe,
          }),
        });

        const payload = await response.json().catch(() => ({}));

        if (response.status === 423) {
          setErrorMessage(payload?.message || payload?.error || 'Tài khoản đang bị tạm khóa');
          return;
        }
        if (response.status === 401) {
          setErrorMessage(
            payload?.message || payload?.error || 'Sai tên đăng nhập hoặc mật khẩu'
          );
          return;
        }
        if (response.status === 400) {
          setErrorMessage(
            payload?.message || payload?.error || 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu'
          );
          return;
        }
        if (!response.ok) {
          setErrorMessage(
            payload?.message || payload?.error || `Đăng nhập thất bại (HTTP ${response.status})`
          );
          return;
        }

        const user: AuthUser = {
          username: payload?.user?.username || trimmedUsername,
          displayName: payload?.user?.displayName || payload?.user?.name || 'QA Banking',
          role: payload?.user?.role || 'QA Engineer',
        };
        const token: string = payload?.token || `finledger-jwt-${Date.now()}`;
        saveAuthSession(user, token);
        onLoginSuccess(user, token);
        return;
      }

      // Deterministic local auth fallback (matches FINQA-101 when VITE_API_URL is unset)
      if (trimmedUsername === 'locked_user') {
        setErrorMessage('Tài khoản đang bị tạm khóa');
        return;
      }

      if (trimmedUsername === 'qa_banking' && password === 'FinLedger@2026') {
        const user: AuthUser = {
          username: 'qa_banking',
          displayName: 'QA Banking',
          role: 'QA Engineer',
        };
        const token = `finledger-local-token-${Date.now()}`;
        saveAuthSession(user, token);
        onLoginSuccess(user, token);
        return;
      }

      setErrorMessage('Sai tên đăng nhập hoặc mật khẩu');
    } catch {
      setErrorMessage('Không thể kết nối máy chủ xác thực. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-background text-light-on-background flex items-center justify-center p-gutter-lg">
      <div className="w-full max-w-[420px] flex flex-col gap-gutter-lg">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-gutter-sm">
          <div className="w-12 h-12 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shadow-sm">
            <Layers className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              FinLedger Banking Portal
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
              Đăng nhập để quản lý thẻ tín dụng, hoàn tiền & chuyển khoản 2-leg
            </p>
          </div>
        </div>

        {/* Login Card */}
        <div className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl shadow-sm">
          <form
            data-testid="login-form"
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-gutter-lg"
          >
            {errorMessage && (
              <div
                data-testid="login-error-banner"
                role="alert"
                className="flex items-start gap-gutter-sm p-gutter-md rounded bg-light-error-container text-light-on-error-container border border-light-error/20"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="font-label text-label-md">{errorMessage}</span>
              </div>
            )}

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="login-username"
                className="font-label text-label-md text-light-on-surface"
              >
                Tên đăng nhập
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-username"
                  data-testid="login-username-input"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="qa_banking"
                  className="w-full pl-9 pr-3 py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant text-body-md font-body text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:outline-none focus:border-light-primary focus:bg-light-surface transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="login-password"
                className="font-label text-label-md text-light-on-surface"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  data-testid="login-password-input"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-3 py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant text-body-md font-body text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:outline-none focus:border-light-primary focus:bg-light-surface transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer select-none">
                <input
                  data-testid="login-remember-checkbox"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-light-outline-variant text-light-primary focus:ring-0"
                />
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Ghi nhớ phiên đăng nhập
                </span>
              </label>

              <button
                type="button"
                data-testid="login-demo-fill-btn"
                onClick={handleDemoFill}
                className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-tertiary hover:underline"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Điền QA Demo
              </button>
            </div>

            <button
              type="submit"
              data-testid="login-submit-btn"
              disabled={isSubmitting}
              className="w-full py-gutter-sm px-gutter-lg rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors flex items-center justify-center gap-gutter-sm"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>{isSubmitting ? 'Đang xác thực...' : 'Đăng nhập'}</span>
            </button>
          </form>

          {/* Demo credentials hint */}
          <div className="mt-gutter-lg pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-xs text-light-on-surface-variant">
              <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">
                Tài khoản QA Sandbox ({API_BASE ? 'Live API' : 'Static Demo'})
              </span>
            </div>
            <p className="font-mono text-mono-sm text-light-on-surface-variant">
              Valid: <span className="text-light-on-surface">qa_banking</span> /{' '}
              <span className="text-light-on-surface">FinLedger@2026</span>
            </p>
            <p className="font-mono text-mono-sm text-light-on-surface-variant">
              Locked: <span className="text-light-on-surface">locked_user</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
