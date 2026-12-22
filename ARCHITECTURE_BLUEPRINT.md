# `ARCHITECTURE_BLUEPRINT.md` — FinLedger Banking QA, 2-Repo Topology & AI Test Harness Blueprint

> **Vai trò tài liệu:** Bản thiết kế tổng thể (*Big Picture*) chuẩn **Spec-Driven Development (Spec-Kit)** cho hành trình nâng cấp từ **Manual QC → Automation & Banking QA Engineer** (định hướng **70% Manual / Domain / Process · 30% AI-Driven Automation**).
> Mọi Agent đời sau (Antigravity, Claude Code, Cursor, Swarm workers) **BẮT BUỘC** đọc file này cùng [INDEX.md](INDEX.md), [AGENTS.md](AGENTS.md) và [MILESTONES-QA-ROADMAP.md](MILESTONES-QA-ROADMAP.md) trước khi sửa UI, API, Test Suite hoặc tài liệu học tập.

---

## 1. Ma Trận Phân Định 2 Repo (Không Bao Giờ Lộ DB · Không Rối Agent)

> **Giải đáp dứt điểm câu hỏi: "Cái nào chạy repo nào, deploy UI ở đâu, Agent Local / Discord hỏi repo nào?"**

| Chức năng / Điểm chạm | Repo 1: `finance-manage-ag` (**PRIVATE** — Đang dùng) | Repo 2: `finledger-qa-sandbox` (**PUBLIC** — Tách từ Sprint 15) |
|---|---|---|
| **Mục đích chính** | **Personal Finance OS thật** của bạn (hàng ngày) | **Public CV Portfolio & Banking QA Lab** cho nhà tuyển dụng xem |
| **Database** | **VPS `sqld` thật** (`db.reiwarden.io.vn`) + Turso Warm-Backup | **100% Synthetic Data** (local `sqld`/SQLite trong Docker — **0% dữ liệu thật**) |
| **Web UI (Vercel)** | Deploy **Private Vercel** (nối Worker Bridge thật bằng `BRIDGE_API_TOKEN`) để bạn xem sổ sách trên Mac/iPad/Mobile | Deploy **Public Demo Vercel** (chạy `?mock=1` tĩnh — không cần token, không lộ DB) |
| **Agent Local / Discord / Telegram** | **Dùng 100% repo này!** (Cloudflare Worker + Discord 7 kênh + Telegram 3 bots + `local_finance_mcp.py` + `neon_cli.py`) | Không nối Discord/Telegram cá nhân; chỉ gắn **Discord Webhook `#qa-reports`** nhận kết quả CI Pass/Fail |
| **Playwright / API Test / SQL / k6 / Grafana** | Chạy smoke/mock test trên `apps/web/?mock=1` (cấm bắn load test vào VPS thật!) | **Full QA Lab:** Playwright BDD + API Testing + SQL DB Assertions + `k6` Load Test + Prometheus/Grafana + Jira Free + CI/CD |
| **Chống nặng / nhầm code cho Agent** | Đã có `.geminiignore` + `plans/_archive/` + `local_finance_mcp.py` (gọi 2 giây, không đọc `neon_cli.py`) | Codebase cực gọn sạch (`apps/`, `specs/`, `e2e/`, `perf/`, `monitoring/`, `harness/`) |

> **Nguyên tắc đồng bộ UI giữa 2 repo:** Cùng dùng codebase `apps/web/` (React + TypeScript + Tailwind + Lucide). Ở **Private Repo**, `VITE_BRIDGE_URL` trỏ về Cloudflare Worker thật; ở **Public Portfolio Repo**, mặc định chạy `?mock=1` hoặc Local Docker API synthetic → **tuyệt đối không thể lộ DB thật**.

---

## 2. Spec-Driven Development (Spec-Kit) & Anti-Hallucination Guardrails

### 2.1 Constitution (5 Luật Bất Biến — Chống Agent Ảo Giác / Code Mỗi Phiên 1 Kiểu)
1. **Single Entry Bootstrap:** Mọi phiên Agent mới chỉ đọc đúng 3 file trước khi hành động: [INDEX.md](INDEX.md) → [ARCHITECTURE_BLUEPRINT.md](ARCHITECTURE_BLUEPRINT.md) → [MILESTONES-QA-ROADMAP.md](MILESTONES-QA-ROADMAP.md).
2. **Zero Live-DB Mutation in Tests:** Mọi Playwright, API Test và `k6` chỉ chạy trên `?mock=1`, `page.route()`, hoặc Docker DB local synthetic.
3. **Contract-First (`data-testid` + OpenAPI):** Không sửa/thêm UI component mà không khai báo `data-testid` trong `specs/` và cập nhật Page Object Model (`e2e/pages/`).
4. **Deterministic Ledger Math:** Kiểm chứng số dư (`available_balance`), chuyển khoản 2 chiều, hoàn tiền, idempotency luôn đối chiếu **UI ↔ Network Payload ↔ SQL DB**.
5. **Auto-Doc-Sync & Milestone Tracking:** Mọi PR hoàn thành bắt buộc đánh dấu `[x]` vào [MILESTONES-QA-ROADMAP.md](MILESTONES-QA-ROADMAP.md) và cập nhật [docs/PLAYWRIGHT-ZERO-TO-HERO-GUIDE.md](docs/PLAYWRIGHT-ZERO-TO-HERO-GUIDE.md) nếu đổi locator/UI.

---

## 3. Học Thực Chiến Theo Repo: Database (SQL), API/BE Testing, POM & `data-testid`

### 3.1 Học Database (SQL Banking) — "Learn by Repo"
- **Pull DB về local query an toàn (Read-Only):**
  - Trên **Private Repo**: copy 1 bản snapshot SQLite read-only từ backup (`/var/backups/sqld/*.sqlite.gz` giải nén thành `/tmp/study_readonly.db`) rồi mở bằng `sqlite3` hoặc **DBeaver / TablePlus** để luyện SQL thật mà **0% rủi ro sửa nhầm Live DB**.
  - Trên **Public QA Lab**: `docker compose up` tự seed sẵn 500 giao dịch Banking giả lập.
- **6 bài thực hành SQL tủ khi phỏng vấn Banking QA:**
  1. **Ledger Balance Reconciliation:** So sánh `SUM(income) - SUM(expense)` trên bảng `transactions` với `available_balance` trên `v_account_available_balance`.
  2. **Window Functions & Running Balance:** Dùng `SUM(amount) OVER (PARTITION BY account_id ORDER BY occurred_at)` đối chiếu sao kê từng dòng.
  3. **Duplicate / Double-Spend Audit:** Dùng `GROUP BY idempotency_key HAVING COUNT(*) > 1` tìm giao dịch trùng.
  4. **Orphan & Integrity Check:** `LEFT JOIN` tìm giao dịch mất `account_id`, sai `persisted_cycle_tag`, hoặc `final_price != amount - cashback_share`.
  5. **Index & Performance (`EXPLAIN QUERY PLAN`):** Kiểm chứng query có dùng `idx_txn_account_status_occurred` thay vì `SCAN transactions`.
  6. **State Transition Audit:** Kiểm tra không có giao dịch `recon_status = 'locked'` bị chỉnh sửa sau `checkpoint_at`.

### 3.2 Học API Testing & Test Backend Khi Chưa Có Frontend (Câu Hỏi Tủ Phỏng Vấn!)
Khi BE xong API nhưng FE chưa code xong, QA chuyên nghiệp thiết kế bộ **API Test Suite** theo 5 tầng (thực hành bằng **Postman/Insomnia** cho Manual + **Playwright `APIRequestContext`** cho Auto):
1. **Contract & Schema Validation:** Đúng HTTP status (`200/201/400/401/403/404/409/422/423`), đúng kiểu dữ liệu JSON (số tiền phải là `number`, không trả `NaN`/`null` sai spec, header `Content-Type`, `Cache-Control: no-store`).
2. **Positive / Business Logic:** Tạo giao dịch / chuyển khoản 2 chiều → gọi lại `GET /balances` + query SQLite DB kiểm chứng tiền nguồn trừ, tiền đích cộng khớp từng đồng.
3. **Negative & Boundary Values:** Số tiền `= 0`, âm (`-1000`), vượt hạn mức (`> available_balance`), thiếu trường bắt buộc (`category_name`), định dạng ngày sai (`2026-13-45`).
4. **Concurrency & Idempotency (Đặc sản Banking):** Gửi 2 request `POST /transactions` trùng `idempotency_key` song song (`Promise.all`) → xác minh chỉ tạo 1 bản ghi trong DB, request thứ 2 trả `409` hoặc nguyên UUID cũ.
5. **Security & Authorization:** Thiếu token (`401`), sai token (`401`), token read-only cố gọi write (`403`), thử sửa giao dịch đã khóa đối soát (`423 Locked` nếu không có `override_lock`).

### 3.3 Chuẩn Page Object Model (POM 3 Lớp) & Quy Ước Đặt `data-testid`
- **Quy ước đặt `data-testid` bắt buộc:** `<module>-<element>-<action_or_id>` (lowercase, kebab-case, ổn định — không gắn theo CSS class hay text tiếng Việt dễ đổi):
  - Ví dụ: `kpi-available`, `tab-cashback`, `txn-search-input`, `txn-row-<id>`, `receipt-panel`, `receipt-timeline`, `transfer-amount-input`, `transfer-submit-btn`.
- **Kiến trúc POM 3 lớp chuẩn phỏng vấn:**
  1. **Lớp 1 — Locators (`readonly` properties trong `pages/*.ts`):** Khai báo toàn bộ locator bằng `page.getByTestId(...)` / `page.getByRole(...)` tại 1 chỗ duy nhất. Đổi UI chỉ sửa 1 dòng ở POM!
  2. **Lớp 2 — Atomic Actions & Business Flows (methods trong `pages/*.ts`):** Ví dụ `openCardMock()`, `filterByTab('lent')`, `selectTransactionByIndex(0)`, `submitTransfer({ from, to, amount })`.
  3. **Lớp 3 — BDD Assertions (chỉ nằm trong `tests/*.spec.ts`):** Dùng `test.step('Given / When / Then')` + web-first assertions (`await expect(...).toBeVisible()`). **Không giấu `expect()` nghiệp vụ sâu trong POM** để test case đọc như tài liệu đặc tả sống!

---

## 4. Kiến Trúc CI/CD + Jira Cloud Free + Discord QA Report (100% Miễn Phí)

```mermaid
flowchart LR
  JIRA["Jira Cloud Free\n(Ticket: FINQA-12)"] <-->|"GitHub for Jira (Free)\nBranch: feat/FINQA-12-..."| PR["GitHub Pull Request\n& Merge to main"]
  PR -->|"Trigger tự động"| CI["GitHub Actions CI (Free)\n1. Build apps/web\n2. API & SQL Tests\n3. Playwright BDD (Desktop + Mobile)\n4. Upload HTML Report & Trace"]
  CI -->|"Webhook JSON (Free)"| DISCORD["Discord #qa-reports\n✅ PASS / ❌ FAIL\nLink PR · Jira Ticket · Report"]
```

- **Chi phí:** **0 VNĐ** (Jira Cloud Free hỗ trợ tới 10 users; GitHub for Jira miễn phí; GitHub Actions miễn phí 2.000 phút/tháng cho Private và không giới hạn cho Public repo; Discord Webhook miễn phí).
- **Workflow đã tạo sẵn trong repo:** [.github/workflows/qa-playwright-ci.yml](.github/workflows/qa-playwright-ci.yml) — tự động chạy khi mở PR hoặc merge vào `main`, và tự gửi thẻ kết quả Pass/Fail kèm mã ticket Jira (tự tách từ tên branch/PR) về Discord nếu bạn thêm secret `DISCORD_QA_WEBHOOK_URL` trên GitHub.

---

## 5. Codebase Map (Bản Đồ Mã Nguồn Chuẩn Tương Lai)

```text
finledger-qa-sandbox/ (Public Portfolio) — kế thừa từ apps/web & e2e của finance-manage-ag
├── ARCHITECTURE_BLUEPRINT.md        # Tài liệu Big Picture này
├── MILESTONES-QA-ROADMAP.md         # Bảng tracking tiến độ Done [x] / Todo [ ] & Jira IDs
├── README.md                        # Tổng quan + Quick Start + CI Badge
├── INDEX.md                         # Điểm vào duy nhất cho mọi AI Agent
├── docker-compose.yml               # 100% Local: web + api + sqld + prometheus + grafana
├── .github/workflows/
│   └── qa-playwright-ci.yml         # CI/CD chạy Playwright + API test -> bắn Discord
├── apps/
│   ├── web/                         # React + TS + Tailwind + Lucide (Multi-page)
│   └── api/                         # Local Banking REST API + OpenAPI + /metrics
├── specs/                           # Spec-Kit: 01-card-ledger, 02-transfer-idempotency...
├── skills/                          # Agent skills (_meta/spec-driven, qa-triage, REA)
├── e2e/                             # Playwright BDD + POM + APIRequestContext + SQL Assertions
│   ├── features/                    # Gherkin .feature (Given / When / Then)
│   ├── pages/                       # Page Object Models (CardDetailPage, TransferPage...)
│   ├── fixtures/                    # Mock payloads, synthetic test data builders
│   └── tests/                       # UI E2E + API Tests + DB Integrity Tests
├── perf/                            # Grafana k6 (load-balance-check.js, stress-double-spend.js)
├── monitoring/                      # Prometheus config + Grafana Banking Dashboard JSON
├── harness/                         # AI Test Harness (Generator, Triage/Self-Healing prompts)
└── docs/
    ├── PLAYWRIGHT-ZERO-TO-HERO-GUIDE.md
    ├── API-AND-SQL-QA-PLAYBOOK.md
    └── K6-GRAFANA-LAB.md
```

---

## 6. Cơ Chế Pull Skill Ngoài & AI Test Harness

| Nhu cầu | Skill / MCP đề xuất | Cách dùng an toàn |
|---|---|---|
| Chống drift giữa các Agent | **Spec-Kit** ([skills/_meta/spec-driven/SKILL.md](skills/_meta/spec-driven/SKILL.md)) | Bắt buộc có `SPEC.md` + tick [MILESTONES-QA-ROADMAP.md](MILESTONES-QA-ROADMAP.md). |
| Sinh test tự động từ UI live | **Playwright MCP** (`@playwright/mcp`) | Chỉ trỏ vào `http://127.0.0.1:4173/?mock=1`, không trỏ prod. |
| Agent Local hỏi DB trong 2s | **Local Finance MCP** (`scripts/local_finance_mcp.py`) | Đã cài sẵn ở Sprint 13 — cấm agent ngồi grep `neon_cli.py`. |
| Phân tích luồng từ app mẫu | **REA (Reverse Engineer Anything)** | Chỉ trích xuất luồng & contract thành `specs/*.md`, không copy code rác. |
| Self-healing khi UI đổi | `harness/scripts/triage_failures.py` (Sprint 18) | Phân loại **App Bug** (tạo Jira ticket) vs **Locator Drift** (mở PR sửa POM). |

---

## 7. Lộ Trình Học Tập & Thực Hành Theo Sprint (Chi Tiết Tracking tại `MILESTONES-QA-ROADMAP.md`)

- **Sprint 14 (Done ✅):** FinLedger Web UI (Stitch) + Playwright BDD/POM (6/6 pass) + Guide từ số 0 + GitHub Actions CI (`qa-playwright-ci.yml`) + Blueprint & Milestone Tracker.
- **Sprint 15:** Tách repo Public `finledger-qa-sandbox` + `docker-compose.yml` (Web + Local API + Local `sqld`) + trang Chuyển khoản (`/transfers`) + Học **DevTools Network Tab** & **SQL Banking Queries**.
- **Sprint 16:** Bộ **API Testing (Playwright `APIRequestContext` + Postman)** khi chưa có FE + Banking Edge Cases (`409 Idempotency`, `422 Insufficient Balance`, `423 Locked`, `503 Fault Injection`) + kết nối **Jira Cloud Free** thật.
- **Sprint 17:** **Grafana k6** (Load & Concurrency Double-Spend Test) + **Prometheus + Grafana Dashboard** (P95/P99 Latency, RPS, Error Rate).
- **Sprint 18:** **AI Test Harness** (`@playwright/mcp` Generator + Self-Healing Triage Agent) + hoàn thiện CV & Mock Interview Banking QA.
