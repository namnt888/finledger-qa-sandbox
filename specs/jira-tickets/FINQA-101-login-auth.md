# [FINQA-101] Authentication & Login Gate for FinLedger Banking Portal

- **Type:** Story | **Priority:** P0 | **Sprint:** Sprint 15
- **Component:** `apps/web` (`/login`) · `apps/api` (`POST /api/auth/login`)
- **Demo Credentials (Synthetic):**
  - Valid QA User: `qa_banking` / `FinLedger@2026`
  - Locked Account: `locked_user` / `FinLedger@2026`

## Acceptance Criteria (AC)

- **AC-101-01 (Login Gate):** Unauthenticated users visiting `/` or `/cards` MUST see the Login Gate (`data-testid="login-form"`) and cannot view card balances or transactions until authenticated (unless `?mock=1` bypass is explicitly passed for isolated widget tests).
- **AC-101-02 (Validation — Empty Fields):** Submitting the login form with empty username or password MUST block submission and show an inline validation message (`data-testid="login-error-banner"`).
- **AC-101-03 (Invalid Credentials):** Submitting wrong username or password MUST display an error banner (`Sai tên đăng nhập hoặc mật khẩu`) and keep the user on `/login` (API returns HTTP `401`).
- **AC-101-04 (Locked Account Security):** Submitting `locked_user` MUST display a locked-account security alert (`Tài khoản đang bị tạm khóa`) and block login (API returns HTTP `423`).
- **AC-101-05 (Successful Login & Session):** Submitting valid credentials (`qa_banking` / `FinLedger@2026`) MUST authenticate, persist session token in `localStorage`, and redirect to the FinLedger Card Dashboard (`data-testid="card-header-title"`).
- **AC-101-06 (Logout & Route Protection):** Clicking Logout (`data-testid="nav-logout-btn"`) MUST clear session storage and immediately return the user to the Login Gate.

## Data-TestID Contract
`login-form`, `login-username-input`, `login-password-input`, `login-remember-checkbox`, `login-submit-btn`, `login-error-banner`, `login-demo-fill-btn`, `nav-logout-btn`, `nav-user-badge`
