# Banking QA Domain Notes & Interview Flashcards

> Quay lại: [[00-QA-Study-Home]]

---

## 1. Kiến Trúc Ledger 2 Chiều (2-Leg Atomic Fund Transfer)

- Mọi giao dịch chuyển khoản nội bộ (ví dụ: `VPBank Main` → `VIB Max`) phải đảm bảo **tính nguyên tử (Atomicity)**:
  - **Leg 1 (Debit):** Trừ tiền tài khoản nguồn (`from_account`).
  - **Leg 2 (Credit):** Cộng đúng số tiền đó vào tài khoản đích (`to_account`).
- **Quy tắc bất biến (Invariant):** Tổng tiền toàn hệ thống trước và sau chuyển khoản nội bộ phải bằng nhau (`ΔTotal = 0`). Không bao giờ xảy ra tình trạng trừ tiền nguồn nhưng không cộng tiền đích.

## 2. Các Mã Lỗi HTTP Kinh Điển Trong Banking QA

| HTTP Status | Ý nghĩa nghiệp vụ | Ví dụ trong FinLedger (`FINQA-101`, `FINQA-102`) |
|---|---|---|
| `200 OK` / `201 Created` | Đăng nhập thành công / Tạo giao dịch thành công kèm UUID | `qa_banking` login, chuyển `500.000 ₫` hợp lệ |
| `400 Bad Request` | Dữ liệu đầu vào sai định dạng / rule cơ bản | Để trống user/pass, `amount <= 0`, nguồn trùng đích |
| `401 Unauthorized` | Sai thông tin xác thực hoặc thiếu token | Sai mật khẩu (`Sai tên đăng nhập hoặc mật khẩu`) |
| `403 Forbidden` | Đã đăng nhập nhưng không đủ quyền | User read-only cố gọi API chuyển khoản |
| `409 Conflict` | **Double-Spend / Duplicate Idempotency Key** | Gửi trùng `idempotency_key` — chặn trừ tiền 2 lần |
| `422 Unprocessable Entity` | Hợp lệ cú pháp nhưng vi phạm rule nghiệp vụ | Số tiền vượt `available_balance` (`Số dư khả dụng không đủ`) |
| `423 Locked` | Tài khoản hoặc bản ghi đang bị khóa bảo mật | `locked_user` (`Tài khoản đang bị tạm khóa`) |
| `503 Service Unavailable` | Hệ thống downstream tạm thời quá tải | Fault injection `?fail=503` kiểm chứng UI resilience |

## 3. Idempotency Key Là Gì? (Câu Hỏi Rất Hay Gặp)

- **Vấn đề thực tế:** Khách hàng bấm nút "Chuyển tiền" khi mạng 4G chập chờn → app retry gửi request lần 2. Nếu server không kiểm tra idempotency, khách sẽ bị **trừ tiền 2 lần (double-spend)**.
- **Giải pháp:** Client gửi kèm 1 khóa duy nhất `idempotency_key` cho mỗi thao tác chuyển tiền. Database đặt ràng buộc `UNIQUE(idempotency_key)` trên bảng `transfers`.
- **Cách QA test:**
  1. Gửi request lần 1 với `idem-key-001` → kỳ vọng `201 Created`, số dư giảm đúng 1 lần.
  2. Gửi request lần 2 trùng `idem-key-001` → kỳ vọng `409 Conflict`, số dư **không đổi**.
  3. Kiểm chứng tầng SQL: `SELECT idempotency_key, COUNT(*) FROM transfers GROUP BY idempotency_key HAVING COUNT(*) > 1` phải trả `0 rows`.

## 4. Requirement Traceability Matrix (RTM) & AC Coverage

- **RTM** là bảng ánh xạ 1-n giữa **Jira Acceptance Criteria (`AC-101-01`..`AC-102-05`)** ↔ **BDD Feature (`*.feature`)** ↔ **Automated Test (`*.spec.ts`)**.
- Trong repo `finledger-qa-sandbox`, lệnh `cd e2e && npm run ac:coverage` tự động quét và xuất tỷ lệ phủ % chính xác — loại bỏ hoàn toàn việc đếm thủ công dễ sót test case khi Jira thay đổi.

## 5. Flashcards Tự Kiểm Tra Nhanh

- **Q:** *Khác nhau giữa `400` và `422` khi test chuyển khoản?*
  - **A:** `400` dùng cho lỗi đầu vào cơ bản (thiếu field, số tiền `<= 0`, chuyển cùng 1 tài khoản). `422` dùng khi payload đúng định dạng nhưng vi phạm trạng thái nghiệp vụ hiện tại (số dư khả dụng không đủ).
- **Q:** *Tại sao tách POM thành 3 lớp?*
  - **A:** Lớp 1 giữ Locator (`data-testid`), Lớp 2 giữ Action/Flow, Lớp 3 giữ BDD Assertion trong `.spec.ts`. Khi FE đổi cấu trúc DOM, QA chỉ sửa 1 chỗ ở Lớp 1 mà không vỡ hàng chục file test.
- **Q:** *Test dữ liệu tài chính thì đối chiếu những tầng nào?*
  - **A:** Luôn đối chiếu đủ **3 tầng (3-way check)**: **UI** (hiển thị đúng số tiền & thông báo) ↔ **Network API** (status code & JSON payload) ↔ **SQL Database** (số dư thực tế & tính toàn vẹn bảng).
