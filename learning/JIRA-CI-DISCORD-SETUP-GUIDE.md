# Hướng Dẫn Cài Đặt Jira Cloud Free + GitHub Actions CI + Discord Webhook & Đo % AC Coverage

> **Chi phí thực hiện:** **0 VNĐ (100% Free Tier)** — chạy thật chuẩn quy trình doanh nghiệp cho portfolio `finledger-qa-sandbox`.

---

## Phần 1: Cài Đặt Jira Cloud Free (Project Key `FINQA`)

1. Truy cập [atlassian.com/software/jira/free](https://www.atlassian.com/software/jira/free) và đăng ký bằng tài khoản Google/GitHub (miễn phí tới 10 users).
2. Tạo Project mới:
   - **Template:** `Scrum` (hoặc `Kanban`) → chọn **Team-managed**.
   - **Project Name:** `FinLedger QA Sandbox`
   - **Project Key:** `FINQA` *(khớp 100% với `specs/jira-tickets/FINQA-101-*.md` và `FINQA-102-*.md`)*.
3. Tạo 2 Story mẫu khớp repo:
   - **`FINQA-101`**: *Authentication & Login Gate for FinLedger Banking Portal* — copy 6 AC (`AC-101-01` → `AC-101-06`) từ `specs/jira-tickets/FINQA-101-login-auth.md`.
   - **`FINQA-102`**: *2-Leg Atomic Fund Transfer & Idempotency Guard* — copy 5 AC (`AC-102-01` → `AC-102-05`) từ `specs/jira-tickets/FINQA-102-fund-transfer.md`.

---

## Phần 2: Kết Nối GitHub for Jira (Miễn Phí)

1. Trong Jira Cloud, vào **Apps → Explore more apps** → tìm **GitHub for Jira** (chính chủ Atlassian, Free) → bấm **Get app**.
2. Bấm **Configure → Connect GitHub organization** → chọn tài khoản GitHub cá nhân → chỉ cấp quyền cho repo `finledger-qa-sandbox`.
3. **Quy ước đặt tên để Jira tự động link Branch, Commit & PR:**
   - **Branch:** `feat/FINQA-101-login-auth` hoặc `test/FINQA-102-transfer-e2e`
   - **Commit:** `test(FINQA-102): add Playwright BDD coverage for AC-102-01..05`
   - **Pull Request Title:** `[FINQA-102] Add 2-Leg Transfer E2E & AC Coverage Gate`
4. Mở lại ticket `FINQA-102` trên Jira → mục **Development** bên phải sẽ tự động hiển thị số Branch, Commit, PR và trạng thái **Build Passing / Failing** từ GitHub Actions!

---

## Phần 3: Gắn Discord Webhook (`DISCORD_QA_WEBHOOK_URL`) Vào GitHub Actions CI

### Bước 1: Tạo Webhook trên Discord (30 giây)
1. Mở Discord Server cá nhân → tạo kênh text `#qa-reports`.
2. Bấm biểu tượng bánh răng (**Edit Channel**) → **Integrations → Webhooks → New Webhook**.
3. Đặt tên `FinLedger QA Bot` → bấm **Copy Webhook URL** (dạng `https://discord.com/api/webhooks/...`).
   > ⚠️ **Bảo mật:** Tuyệt đối không dán Webhook URL vào code hay commit lên GitHub!

### Bước 2: Lưu Secret trên GitHub
1. Vào GitHub repo `finledger-qa-sandbox` → **Settings → Secrets and variables → Actions**.
2. Bấm **New repository secret**:
   - **Name:** `DISCORD_QA_WEBHOOK_URL`
   - **Secret:** dán URL vừa copy → bấm **Add secret**.

### Bước 3: Kiểm chứng luồng End-to-End
1. Tạo nhánh mới `test/FINQA-102-verify-ci`, đẩy 1 commit lên và mở Pull Request vào `main`.
2. GitHub Actions tự động chạy Playwright E2E + AC Coverage Gate.
3. Kênh `#qa-reports` trên Discord nhận ngay thẻ thông báo **✅ PASS / ❌ FAIL** kèm tên branch, mã ticket `FINQA-102` và link xem Playwright HTML Report / Trace.

---

## Phần 4: Câu Hỏi Tủ Phỏng Vấn — *"Làm Sao Biết Bộ Test Case Cover Bao Nhiêu % AC Của Jira Ticket?"*

Đây là câu hỏi phân biệt **Manual Tester bình thường** với **Senior / Banking QA Engineer**. Đừng trả lời chung chung *"em đọc kỹ ticket rồi tự đếm bằng tay trên Excel"* — hãy trả lời theo **4 bước có bằng chứng tự động (Automated RTM)** ngay trong repo này:

### Khung Trả Lời Chuẩn 60 Giây (STAR + Demo Thực Tế)

1. **Chuẩn hóa mã AC ngay từ Spec/Jira (Contract-First):**
   - Mỗi Acceptance Criterion trong Jira ticket được gán 1 mã duy nhất, bất biến: `AC-101-01` .. `AC-101-06` (`FINQA-101`) và `AC-102-01` .. `AC-102-05` (`FINQA-102`).
2. **Gắn Tag 2 Chiều (BDD Spec + Automation Code):**
   - Trong Gherkin (`e2e/features/FINQA-101-login.feature`): gắn tag `@FINQA-101 @AC-101-01` trên từng Scenario.
   - Trong Playwright (`e2e/tests/06-login-auth.spec.ts`): gắn tag `[@FINQA-101 @AC-101-01]` vào tiêu đề `test(...)`.
3. **Sinh Requirement Traceability Matrix (RTM) Tự Động Bằng CLI:**
   - Chạy đúng 1 lệnh:
     ```bash
     cd e2e && npm run ac:coverage
     ```
   - Script `e2e/scripts/ac_coverage.py` tự quét `specs/jira-tickets/*.md`, đối chiếu chéo với `e2e/features/*.feature` và `e2e/tests/*.spec.ts`, xuất bảng **RTM** với tỷ lệ % chính xác theo từng Jira ticket và tổng thể (ví dụ `11/11 = 100.0%`), đồng thời chỉ rõ AC nào đang **⚠️ Partial** (mới viết BDD chưa có code) hoặc **❌ Uncovered**.
4. **Biến Coverage Thành Quality Gate Trên CI:**
   - Chạy `python3 e2e/scripts/ac_coverage.py --fail-under 100` trong GitHub Actions: nếu có AC mới trên Jira mà chưa có test case tương ứng, CI tự động báo đỏ trước khi merge PR!

### Điểm Cộng Nâng Cao (Khi Interviewer Hỏi Sâu Hơn)
- **Phân biệt Requirement Coverage vs Code Coverage:**
  - *Code Coverage* (Istanbul/c8) chỉ cho biết dòng code dev viết đã được chạy qua, **không** đảm bảo đúng nghiệp vụ (dev quên code check số dư `422` thì code coverage vẫn có thể 100%).
  - *AC Coverage (RTM)* đo trực tiếp **tỷ lệ yêu cầu nghiệp vụ của BA/PO đã được kiểm chứng** — đây mới là thước đo sống còn của QA trong dự án Banking.
