# Cẩm Nang Vận Hành CI/CD, Jira BDD & Bảo Mật API cho Banking QA

> Tài liệu thực chiến dành cho `finledger-qa-sandbox` — áp dụng trực tiếp vào quy trình làm việc hàng ngày và trả lời phỏng vấn Senior/Banking QA.

---

## Phần 1 — Mô Hình Nhánh `feat/FINQA-XX` → `dev` → `main`

### 1.1. Khi nào nên tách `dev` và `main`?

| Mô hình | Phù hợp khi | Rủi ro nếu chọn sai |
|---|---|---|
| **Trunk-based (`feat/*` → `main`)** | Team nhỏ (1–3 người), deploy nhanh liên tục, có Feature Flag | Không phù hợp khi cần UAT/Staging riêng trước ngày go-live |
| **GitFlow gọn (`feat/FINQA-XX` → `dev` → `main`)** | Dự án Banking/Fintech có môi trường **Staging (`dev`)** và **Production (`main`)** tách biệt, cần QA Regression trước khi Release | Giữ `dev` quá lâu không merge lên `main` sẽ gây merge conflict lớn |

**Quy tắc vàng trong `finledger-qa-sandbox`:**
- **Không bao giờ** commit/push trực tiếp lên `main` hay `dev` (bật Branch Protection Rule).
- Mỗi Jira ticket tạo đúng 1 nhánh từ `dev` (hoặc `main` khi hotfix):
  - Tính năng mới: `feat/FINQA-102-fund-transfer`
  - Viết/sửa test automation: `test/FINQA-102-transfer-e2e`
  - Sửa lỗi: `fix/FINQA-105-balance-rounding`

### 1.2. Luồng Trigger CI trên Pull Request và CD khi Merge

```mermaid
flowchart LR
    F["feat/FINQA-XX\n(Dev + QA code)"] -->|Open PR| PR1["PR vào dev\nTrigger CI Gate"]
    PR1 -->|AC 100% + Playwright Xanh| DEV["dev branch\n(CD → Staging/UAT)"]
    DEV -->|Release PR| PR2["PR dev → main\nFull Regression CI"]
    PR2 -->|Sign-off + CI Xanh| MAIN["main branch\n(CD → Production)"]
```

Trong `.github/workflows/qa-playwright-ci.yml`, workflow được cấu hình trigger trên cả `pull_request` và `push` vào `[main, dev]` khi có thay đổi tại `apps/**`, `e2e/**`, `specs/**`, hoặc chính file workflow:

1. **Khi mở PR (`feat/FINQA-XX` → `dev`):**
   - **CI (Continuous Integration)** chạy tự động: cài deps (`apps/api`, `apps/web`, `e2e`) → build Web → chạy **AC Coverage Gate (`--fail-under 100`)** → chạy **Full Playwright Suite (UI BDD + API Contract)**.
   - Nếu **Đỏ**: chặn nút Merge, upload HTML Report + Trace, bắn cảnh báo đỏ vào Discord `#qa-reports`.
   - Nếu **Xanh**: cho phép Reviewer approve và merge vào `dev`.
2. **Khi Merge vào `dev` (`push` to `dev`):**
   - **CI** chạy lại trên trạng thái code đã gộp (tránh lỗi tích hợp giữa 2 PR song song).
   - **CD (Continuous Deployment)** tự động deploy bản build mới lên môi trường **Staging/UAT** để BA/PO kiểm thử nghiệp vụ.
3. **Khi mở PR Release (`dev` → `main`) & Merge:**
   - Chạy full Regression Gate lần cuối → merge vào `main` → **CD** deploy lên **Production** kèm tag version (ví dụ `v1.16.0`).

---

## Phần 2 — Quy Trình Jira + `.feature` BDD + Test Execution (Free 100%)

### 2.1. Tại sao lưu `.feature` trong Git thay vì mua Xray/Zephyr?

Nhiều công ty Banking trả hàng trăm USD/tháng cho plugin **Xray** hoặc **Zephyr** chỉ để quản lý Test Case trên Jira. Với mô hình **Docs-as-Code / Spec-as-Code** (chi phí **0 VNĐ**):

| Tiêu chí | Plugin Xray / Zephyr (Trả phí) | Git `.feature` + Automated RTM (Free 100%) |
|---|---|---|
| **Source of Truth** | Test case nằm trên Jira UI, dễ lệch với code thật | `.feature` nằm chung repo Git với code — PR sửa nghiệp vụ phải sửa `.feature` trong cùng 1 commit |
| **Review & Versioning** | Khó diff từng dòng thay đổi giữa các Sprint | `git diff` rõ từng dòng Given/When/Then, review ngay trên GitHub PR |
| **Đo % AC Coverage** | Phải link tay từng Test Case vào Story | Script `e2e/scripts/ac_coverage.py` quét tự động 100%, sai lệch là CI fail ngay |
| **Báo cáo lên Jira & Team** | Phụ thuộc license plugin | **GitHub for Jira (Free)** tự hiện trạng thái Build Pass/Fail ngay trong ticket + **Discord Webhook** báo realtime |

### 2.2. Chuỗi truy vết 3 lớp (End-to-End Traceability)

1. **Lớp 1 — Jira Ticket Spec (`specs/jira-tickets/FINQA-102-fund-transfer.md`):**
   - Định nghĩa mã AC bất biến: `AC-102-01` → `AC-102-05`.
2. **Lớp 2 — BDD Gherkin (`e2e/features/FINQA-102-transfer.feature`):**
   - Gắn tag `@FINQA-102 @AC-102-01` trên từng Scenario để BA/PO/Dev đọc hiểu nghiệp vụ bằng ngôn ngữ tự nhiên.
3. **Lớp 3 — Playwright Automation (`e2e/tests/07-fund-transfer.spec.ts` & `08-api-banking-contract.spec.ts`):**
   - Gắn tag `[@FINQA-102 @AC-102-01]` vào tên test case.
   - CI chạy `python3 e2e/scripts/ac_coverage.py --fail-under 100 --write-md e2e/RTM-REPORT.md` để xuất bảng **Requirement Traceability Matrix (RTM)** đính kèm vào GitHub Step Summary, Artifact và thẻ Discord Embed.

> **Điểm ăn tiền khi phỏng vấn:** *"Em không dùng Excel đếm tay hay phụ thuộc tool trả phí. Repo của em gắn tag `@FINQA-XX @AC-XX-YY` xuyên suốt từ Jira Spec → `.feature` → Playwright test, CI tự chặn merge nếu AC Coverage dưới 100% và bắn Pass/Fail + Coverage % + link HTML Report thẳng về Discord & Jira."*

---

## Phần 3 — Cách Maintain CI/CD Khi UI Hoặc API Thay Đổi

Khi Dev đổi UI (sửa text nút, đổi layout) hoặc đổi API contract (đổi field JSON, thêm status code), CI sẽ báo đỏ. Dưới đây là **quy trình 5 bước chuẩn** để xử lý nhanh trong 5–10 phút mà không phá vỡ kỷ luật chất lượng:

### Bước 1: Mở Discord / GitHub Actions lấy bằng chứng lỗi
- Bấm link **CI Run & HTML Report** trong thông báo Discord.
- Kiểm tra xem bước nào fail:
  - Fail ở `Run Jira AC Coverage Gate`: có AC mới chưa viết `.feature` hoặc `.spec.ts`.
  - Fail ở `Run Full Playwright Suite`: tải artifact `playwright-report-<run_number>` về máy, giải nén và mở:
    ```bash
    cd e2e
    npx playwright show-report playwright-report
    ```

### Bước 2: Mở Playwright Trace Viewer để soi từng mili-giây
- Với mỗi test fail, mở file `trace.zip` (hoặc bấm biểu tượng Trace ngay trong HTML Report):
  - Xem **Action Timeline & DOM Snapshot** trước/sau khi click.
  - Xem tab **Network** (API trả `200`, `422`, hay `500`?) và tab **Console** (có lỗi JS/CORS không?).

### Bước 3: Phân loại chính xác nguyên nhân (Triage)

| Loại lỗi | Dấu hiệu nhận biết trong Trace | Hành động đúng |
|---|---|---|
| **1. Flaky Test** | Chạy local xanh, CI lúc xanh lúc đỏ; lỗi timeout do chờ animation hoặc chưa đợi API response | Tuyệt đối **không** dùng `waitForTimeout(3000)`. Thay bằng `expect(locator).toBeVisible()` hoặc `page.waitForResponse(...)`. |
| **2. Locator Drift (UI đổi có chủ đích)** | `Locator not found` vì Dev đổi label/class/cấu trúc DOM theo thiết kế mới | Cập nhật **duy nhất 1 chỗ** trong Page Object Model (`e2e/pages/*.ts`), ưu tiên dùng `data-testid` ổn định. |
| **3. API Contract Change** | Schema đổi tên field hoặc status code đổi theo spec mới | Cập nhật Spec + test trong `08-api-banking-contract.spec.ts` và Postman collection `specs/postman/`. |
| **4. App Bug thật** | App tính sai số dư, cho chuyển tiền vượt hạn mức, hoặc trả `500` không rõ lý do | **KHÔNG sửa test để ép xanh!** Log Bug trên Jira đính kèm `trace.zip` + cURL reproduce, gửi Dev fix. |

### Bước 4: Sửa code & chạy verify tại local trước khi push
```bash
# 1. Verify AC Coverage đạt 100%
python3 e2e/scripts/ac_coverage.py --fail-under 100

# 2. Chạy riêng file spec vừa sửa để kiểm tra nhanh
cd e2e && npx playwright test tests/07-fund-transfer.spec.ts

# 3. Chạy lại toàn bộ suite (UI + API) trước khi push
npx playwright test
```

### Bước 5: Push commit sửa lên PR & chỉ Merge khi CI xanh 100%
- Push commit lên nhánh hiện tại (ví dụ `test(FINQA-102): update transfer submit locator in TransferPage POM`).
- Chờ GitHub Actions chạy lại, xác nhận thẻ Discord báo **✅ PASS** + **AC Coverage 100.0%**, sau đó mới bấm Merge.

---

## Phần 4 — Bảo Mật API & URL (`UUID` vs `name`, IDOR, Auth, Rate Limit)

Trong phỏng vấn **Banking QA**, câu hỏi về bảo mật API xuất hiện gần như 100%. Nắm vững 4 trụ cột dưới đây giúp bạn trả lời sắc bén như một Senior QA:

### 4.1. Tại sao dùng `UUID` trên URL thay vì `id` tự tăng (`1, 2, 3`) hoặc `name`?

- **URL rủi ro (Sequential ID / Predictable Name):**
  - `GET /api/accounts/101` hoặc `GET /api/accounts/vpbank-main`
  - Kẻ tấn công dễ dàng viết script quét tuần tự (`101 → 102 → 103...`) để thu thập dữ liệu khách hàng khác (**Enumeration Attack**), đồng thời làm lộ quy mô dữ liệu kinh doanh (tổng số tài khoản/giao dịch).
- **URL an toàn (UUID v4):**
  - `GET /api/accounts/9f8c2a1b-4d3e-4b7a-9c12-7e6f5a4b3c2d`
  - Không thể đoán mò được ID của người khác nhờ không gian $2^{122}$ giá trị ngẫu nhiên.

> ⚠️ **Lưu ý sống còn:** Dùng UUID chỉ giúp **khó đoán URL**, **KHÔNG đủ** để chặn hoàn toàn IDOR nếu kẻ tấn công lộ được UUID (qua log, referer, hoặc chia sẻ màn hình). Lớp bảo vệ quyết định luôn nằm ở **Authorization ở Backend**!

### 4.2. IDOR (Insecure Direct Object Reference) & Cách Test

- **Bản chất:** User A đăng nhập hợp lệ (có token hợp lệ của User A), nhưng gọi API với `account_id` hoặc `transaction_id` thuộc về User B và Backend vẫn trả `200 OK` (hoặc cho phép chuyển tiền từ ví User B).
- **Cách Backend phải chống:** Mọi query DB phải kiểm tra quyền sở hữu:
  ```sql
  SELECT * FROM accounts WHERE id = ? AND owner_user_id = ?;
  ```
- **Test case IDOR mẫu (dùng Playwright `APIRequestContext` hoặc Postman):**
  1. Đăng nhập lấy token của **User A** (`tokenA`) và **User B** (`tokenB`), lấy `accountIdB`.
  2. Gửi `GET /api/accounts/{accountIdB}` kèm header `Authorization: Bearer <tokenA>`.
  3. **Expected:** Backend phải trả **`403 Forbidden`** (hoặc `404 Not Found` để không lộ sự tồn tại của resource), tuyệt đối **không** trả `200 OK`.
  4. Thử tương tự với `POST /api/transfers` đặt `source_account_id = accountIdB` bằng `tokenA` → phải trả **`403 Forbidden`**, số dư User B không đổi.

### 4.3. Authentication vs Authorization (401 vs 403 vs 423)

| Tình huống test | Expected HTTP Status | Mục đích kiểm chứng |
|---|---|---|
| Không gửi header `Authorization` hoặc token hết hạn/giả mạo | `401 Unauthorized` | Kiểm tra **Authentication** (chưa xác thực danh tính) |
| Token hợp lệ nhưng gọi API của user khác / role Admin | `403 Forbidden` | Kiểm tra **Authorization** (đã xác thực nhưng không đủ quyền) |
| Đăng nhập tài khoản bị khóa (`locked_user`) | `423 Locked` | Ngăn tài khoản bị khóa/đóng băng thực hiện giao dịch |
| Sửa payload JWT (đổi `role: "user"` → `"admin"`) không ký lại | `401 Unauthorized` | Backend bắt buộc verify chữ ký JWT, không tin payload thô |

### 4.4. Rate Limiting, Idempotency & Chống Double-Spend trong Banking

1. **Rate Limit (`429 Too Many Requests`):**
   - Test brute-force `POST /api/auth/login` sai mật khẩu liên tiếp (ví dụ 5–10 lần/phút): hệ thống phải trả `429 Too Many Requests` kèm header `Retry-After`, hoặc tự động khóa tạm thời (`423 Locked`).
2. **Idempotency Key (`409 Conflict`):**
   - Trong chuyển khoản ngân hàng, user bấm nút "Chuyển tiền" 2 lần liên tiếp hoặc mạng chập chờn retry request cũ: gửi cùng `idempotency_key` lần 2 phải bị chặn (`409 Conflict` hoặc trả lại đúng kết quả giao dịch cũ), **tuyệt đối không trừ tiền 2 lần**.
3. **Negative & Boundary Payload:**
   - Gửi `amount: -500000`, `amount: 0`, `amount: 999999999999`, hoặc `source_account_id === target_account_id`: phải bị chặn ở **Backend (`400 Bad Request` / `422 Unprocessable Entity`)**, không bao giờ chỉ validate ở Frontend (vì hacker dùng `curl`/Postman bỏ qua UI hoàn toàn).

---

### Checklist Tóm Tắt Trước Khi Đóng PR (QA Sign-Off)

- [ ] Nhánh đặt đúng chuẩn `feat/FINQA-XX-*` hoặc `test/FINQA-XX-*`.
- [ ] `python3 e2e/scripts/ac_coverage.py --fail-under 100` đạt **100.0%**.
- [ ] Full Playwright suite (Desktop + Mobile + API Contract) **PASS** trên GitHub Actions.
- [ ] Thẻ Discord `#qa-reports` hiển thị **✅ PASS**, đúng `FINQA-XX` và `AC Coverage 100.0%`.
- [ ] Đã kiểm tra các case negative/security cơ bản (`400`, `401`, `403`/`423`, `409`, `422`).
