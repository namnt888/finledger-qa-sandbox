# [FINQA-102] 2-Leg Atomic Fund Transfer & Idempotency Guard

- **Type:** Story | **Priority:** P0 | **Sprint:** Sprint 15
- **Component:** `apps/web` (`/transfers`) · `apps/api` (`POST /api/transfers`)

## Acceptance Criteria (AC)

- **AC-102-01 (Navigation & Form Render):** Authenticated users can switch to the Transfers page (`data-testid="nav-transfers"`) and see source account selector, target account selector, amount input, note input, idempotency key field, and submit button.
- **AC-102-02 (Valid 2-Leg Transfer):** Submitting a valid transfer (e.g., `500.000 ₫` from `VPBank Main` to `VIB Max`) MUST return HTTP `201` with a transaction UUID, deduct source balance, credit target balance, and show a success banner (`data-testid="transfer-result-banner"`).
- **AC-102-03 (Insufficient Balance — Boundary 422):** Submitting an amount greater than the source account's `available_balance` MUST be rejected with HTTP `422` (`Số dư khả dụng không đủ`) and leave both balances unchanged.
- **AC-102-04 (Same Account / Invalid Amount — 400):** Submitting amount `<= 0` or selecting the same source and target account MUST show validation error and block submission.
- **AC-102-05 (Idempotency / Double-Spend Guard — 409):** Submitting two transfer requests with the same `idempotency_key` MUST process only once; the duplicate request MUST return HTTP `409 Conflict` without deducting balance a second time.

## Data-TestID Contract
`nav-cards`, `nav-transfers`, `transfer-form`, `transfer-from-select`, `transfer-to-select`, `transfer-amount-input`, `transfer-note-input`, `transfer-idempotency-input`, `transfer-submit-btn`, `transfer-result-banner`, `transfer-history-list`
