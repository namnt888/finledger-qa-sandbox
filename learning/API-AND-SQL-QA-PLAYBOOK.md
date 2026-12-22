# API Testing & SQL Banking QA Playbook (Thực Chiến Trên `finledger-qa-sandbox`)

> Tài liệu học & thực hành 2 kỹ năng phỏng vấn **Banking QA** quan trọng nhất:
> 1. **6 truy vấn SQL Banking thật** chạy trực tiếp trên `apps/api/data/banking.sqlite`.
> 2. **Checklist & Code mẫu API Testing khi chưa có Frontend** (Postman/`curl` + Playwright `APIRequestContext`).

---

## Phần 1: 6 Bài Lab SQL Banking Thực Chiến (`apps/api/data/banking.sqlite`)

### Cách mở Database Local an toàn
```bash
# Cách 1: Chạy trực tiếp bằng CLI (macOS có sẵn sqlite3)
sqlite3 -header -column apps/api/data/banking.sqlite

# Cách 2: Mở bằng GUI miễn phí
# DBeaver / TablePlus -> New SQLite Connection -> chọn file apps/api/data/banking.sqlite
```

### Query 1 — Ledger Balance & Credit Limit Snapshot (Đối soát số dư & hạn mức)
Kiểm tra toàn bộ tài khoản ngân hàng và thẻ tín dụng có hợp lệ về số dư khả dụng, không âm bất thường:
```sql
SELECT
  id,
  name,
  type,
  balance,
  credit_limit,
  CASE
    WHEN type = 'credit_card' AND balance > credit_limit THEN 'ANOMALY_OVER_LIMIT'
    WHEN balance < 0 THEN 'ANOMALY_NEGATIVE_BALANCE'
    ELSE 'OK'
  END AS audit_status
FROM accounts
ORDER BY type, name;
```

### Query 2 — Running Balance Với Window Function (Đối chiếu sao kê từng dòng)
Kiểm chứng lịch sử chuyển khoản theo thứ tự thời gian bằng SQLite Window Function (`SUM() OVER`):
```sql
SELECT
  id AS transfer_id,
  created_at,
  from_account_id,
  to_account_id,
  amount,
  SUM(amount) OVER (
    PARTITION BY from_account_id
    ORDER BY created_at ASC, id ASC
  ) AS cumulative_outflow
FROM transfers
ORDER BY from_account_id, created_at ASC;
```

### Query 3 — Duplicate / Double-Spend Audit (`idempotency_key`)
Đảm bảo không có bất kỳ `idempotency_key` nào bị xử lý 2 lần (kiểm chứng trực tiếp **AC-102-05** ở tầng DB):
```sql
SELECT
  idempotency_key,
  COUNT(*) AS duplicate_count,
  SUM(amount) AS total_amount_moved
FROM transfers
GROUP BY idempotency_key
HAVING COUNT(*) > 1;
-- Kỳ vọng: 0 rows (trống hoàn toàn)
```

### Query 4 — Orphan Record, Same-Account & Invalid Amount Integrity Check
Phát hiện giao dịch trỏ tới tài khoản không tồn tại (`LEFT JOIN`), tự chuyển cho chính mình, hoặc số tiền `<= 0`:
```sql
SELECT
  t.id,
  t.from_account_id,
  t.to_account_id,
  t.amount,
  CASE
    WHEN a_from.id IS NULL THEN 'ORPHAN_FROM_ACCOUNT'
    WHEN a_to.id IS NULL THEN 'ORPHAN_TO_ACCOUNT'
    WHEN t.from_account_id = t.to_account_id THEN 'SAME_ACCOUNT_TRANSFER'
    WHEN t.amount <= 0 THEN 'INVALID_NON_POSITIVE_AMOUNT'
    ELSE 'VALID'
  END AS integrity_check
FROM transfers t
LEFT JOIN accounts a_from ON a_from.id = t.from_account_id
LEFT JOIN accounts a_to   ON a_to.id   = t.to_account_id
WHERE a_from.id IS NULL
   OR a_to.id IS NULL
   OR t.from_account_id = t.to_account_id
   OR t.amount <= 0;
-- Kỳ vọng: 0 rows
```

### Query 5 — Index & Performance Inspection (`EXPLAIN QUERY PLAN`)
Kiểm tra truy vấn tra cứu `idempotency_key` có dùng Index (Unique Index) hay đang bị Full Table Scan (`SCAN transfers`):
```sql
EXPLAIN QUERY PLAN
SELECT * FROM transfers WHERE idempotency_key = 'idem-demo-001';
-- Kỳ vọng thấy: SEARCH transfers USING INDEX sqlite_autoindex_transfers_...
```

### Query 6 — Locked Account & Security State Audit (`FINQA-101`)
Xác minh danh sách user synthetic và trạng thái khóa tài khoản trong bảng `users`:
```sql
SELECT
  username,
  role,
  status,
  CASE
    WHEN username = 'locked_user' AND status != 'locked' THEN 'SECURITY_FAIL'
    WHEN username = 'qa_banking'  AND status != 'active' THEN 'CONFIG_FAIL'
    ELSE 'PASS'
  END AS security_check
FROM users;
```

---

## Phần 2: Checklist API Testing Khi Chưa Có Frontend (5 Tầng Chuẩn Banking QA)

Khi Backend vừa xong API `http://localhost:4000` mà Frontend chưa làm xong, QA test ngay theo 5 tầng sau:

| Tầng Test | Mục tiêu kiểm chứng | HTTP Status chuẩn | Ví dụ trên FinLedger API |
|---|---|---|---|
| **1. Contract & Schema** | Đúng status, JSON fields, kiểu dữ liệu `number`/`string`, header `Content-Type` | `200`, `201` | `GET /health`, `GET /api/accounts` trả số dư là `number` |
| **2. Positive Business Logic** | Gọi API → kiểm chứng response + đối chiếu lại DB (UI ↔ API ↔ SQL) | `200`, `201` | `POST /api/transfers` 500k → `GET /api/accounts` nguồn giảm 500k, đích tăng 500k |
| **3. Negative & Boundary** | Giá trị biên `0`, `-1`, vượt số dư, thiếu field, trùng tài khoản nguồn/đích | `400`, `422` | `amount = 0` → `400`; `amount > balance` → `422` |
| **4. Idempotency & Concurrency** | Chống double-spend khi mạng lag / user bấm nút 2 lần | `409` | Gửi 2 request cùng `idempotency_key` → request 2 trả `409 Conflict` |
| **5. Security & Fault Injection** | Sai mật khẩu, tài khoản bị khóa, lỗi hệ thống hạ tầng giả lập | `401`, `423`, `503` | `locked_user` → `423`; `?fail=503` → `503 Service Unavailable` |

---

## Phần 3: Thực Hành Nhanh Với `curl` / Postman

```bash
# 1. Health Check
curl -s http://localhost:4000/health | jq

# 2. Login hợp lệ (200)
curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"qa_banking","password":"FinLedger@2026"}' | jq

# 3. Login tài khoản bị khóa (423 Locked)
curl -i -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"locked_user","password":"FinLedger@2026"}'

# 4. Chuyển khoản vượt số dư (422 Unprocessable Entity)
curl -i -X POST http://localhost:4000/api/transfers \
  -H "Content-Type: application/json" \
  -d '{"fromAccountId":"acc-vpb-main","toAccountId":"acc-vib-max","amount":999999999999,"note":"Overdraft","idempotencyKey":"idem-curl-422"}'

# 5. Fault Injection (503 + delay 500ms)
curl -i "http://localhost:4000/api/transfers?fail=503&delay=500" \
  -X POST -H "Content-Type: application/json" -d '{}'
```

---

## Phần 4: Mẫu Automation API Test Với Playwright `APIRequestContext`

Không cần mở trình duyệt, Playwright gọi thẳng API siêu nhanh (< 50ms/test) và kiểm chứng concurrency:

```ts
import { expect, test } from '@playwright/test';

const API_BASE = process.env.API_BASE_URL ?? 'http://127.0.0.1:4000';

test('[@FINQA-102 @AC-102-05] API Concurrency: duplicate idempotency_key returns 409', async ({ request }) => {
  const accountsRes = await request.get(`${API_BASE}/api/accounts`);
  expect(accountsRes.status()).toBe(200);
  const { accounts } = await accountsRes.json();

  const from = accounts.find((a: { name: string }) => a.name.includes('VPBank'));
  const to = accounts.find((a: { name: string }) => a.name.includes('VIB Max'));
  const idemKey = `api-idem-${Date.now()}`;

  const payload = {
    fromAccountId: from.id,
    toAccountId: to.id,
    amount: 100_000,
    note: 'Playwright APIRequestContext idempotency test',
    idempotencyKey: idemKey,
  };

  const first = await request.post(`${API_BASE}/api/transfers`, { data: payload });
  expect(first.status()).toBe(201);

  const duplicate = await request.post(`${API_BASE}/api/transfers`, { data: payload });
  expect(duplicate.status()).toBe(409);
});
```
