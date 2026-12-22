# `MILESTONES-QA-ROADMAP.md` — Bảng Theo Dõi Tiến Độ & Jira Mapping (QA / Banking Roadmap)

> **Quy tắc cho mọi Agent & User:** Mỗi khi hoàn thành một hạng mục (và đã verify bằng test/build xanh), đánh dấu `[x]`, ghi rõ commit/PR và ngày hoàn thành. Không được tự ý bỏ qua bước verify.
> **Jira Cloud Free Project Key gợi ý:** `FINQA` (khi tạo branch/PR gắn mã ticket, ví dụ `feat/FINQA-10-api-tests`, để GitHub tự link sang Jira và Discord CI hiển thị mã ticket).

---

## Tổng Quan Trạng Thái

| Milestone / Sprint | Phạm vi chính | Trạng thái | Tỷ lệ |
|---|---|---|---|
| **M1 — Foundation & Infra (Sprint 12–13)** | VPS `sqld` + Turso Warm-Backup, Spec-Kit, Local Finance MCP, VIB Max `2026-12` fix, Repo Hygiene | ✅ **Done** | `5/5` |
| **M2 — FinLedger UI & Playwright BDD (Sprint 14)** | Stitch Web UI (`apps/web/`), Playwright BDD + POM (`e2e/`), Zero-to-Hero Guide, Blueprint, QA CI → Discord | ✅ **Done** | `6/6` |
| **M3 — Public Portfolio & Local Fullstack + SQL Lab (Sprint 15)** | Export `finledger-qa-sandbox` (Public), `docker-compose.yml` (Local API + `sqld`), trang `/transfers`, Lab SQL Banking | ⏳ **Planned** | `0/5` |
| **M4 — API/BE Testing & Jira Free Integration (Sprint 16)** | Playwright `APIRequestContext` + Postman Collection, Idempotency `409` / Lock `423` / Fault `503`, Link Jira Cloud Free | ⏳ **Planned** | `0/5` |
| **M5 — Performance (`k6`) & Monitoring (`Grafana`) (Sprint 17)** | `k6` Load + Double-Spend Stress scripts, Prometheus + Grafana Dashboard, Performance Report | ⏳ **Planned** | `0/4` |
| **M6 — AI Test Harness & Interview Ready (Sprint 18)** | `@playwright/mcp` TC Generator, Self-Healing Triage script, CV & Mock Interview Package | ⏳ **Planned** | `0/4` |

---

## Chi Tiết Checklist Từng Milestone

### ✅ M1 — Foundation, VPS `sqld` & Anti-Drift Governance (Sprint 12–13)
- [x] `FINQA-01` Migrate Production DB sang VPS `sqld` (`db.reiwarden.io.vn`, `0.54ms`, 0 billing) + Cron backup sang Turso Warm-Standby (`main` `9603253`, 2026-12-22)
- [x] `FINQA-02` Tích hợp Spec-Kit skill (`skills/_meta/spec-driven/SKILL.md`) & cập nhật `README.md` / `INDEX.md` / `AGENTS.md` (`9603253`)
- [x] `FINQA-03` Fix `Vib Max` & 7 thẻ mất cashback kỳ `2026-12` + deploy Worker `/api/tg-app/cashback-explain` + SQLite indexes (`feat/sprint-13-cashback-hygiene-mcp`)
- [x] `FINQA-04` Dọn rác repo: `.geminiignore`, `.cursorignore`, `plans/_archive/`, `scripts/cleanup_merged_branches.sh` (`ab56ab9`)
- [x] `FINQA-05` Tạo Local Finance MCP Server (`scripts/local_finance_mcp.py`, 6 tool JSON, chặn SQL ghi) (`f72b3a8`)

### ✅ M2 — FinLedger Web UI (Stitch) + Playwright BDD + CI/CD Discord (Sprint 14)
- [x] `FINQA-06` Kéo thiết kế Stitch (`projects/6618041682750710106`) & viết `plans/sprint-14-web-ui-playwright/SPEC.md` (`3271ec9`)
- [x] `FINQA-07` Build Web App `apps/web/` (Desktop 1440px Master-Detail + Cashback Tab + Mobile 390px Bottom Sheet, Lucide icons, `vercel.json`) (`826f650`)
- [x] `FINQA-08` Dựng bộ test Playwright BDD + POM (`e2e/`, 6/6 pass Desktop & Mobile + `page.route` API mocking) (`edd22bf`)
- [x] `FINQA-09` Viết sách hướng dẫn từ số 0 `docs/PLAYWRIGHT-ZERO-TO-HERO-GUIDE.md` + cấu hình `@playwright/mcp` + mẫu CV (`2f9f8a9`)
- [x] `FINQA-10` Hoàn thiện `ARCHITECTURE_BLUEPRINT.md` (phân định 2 Repo, SQL Lab, API/BE Testing, POM 3 lớp, Jira + CI/CD)
- [x] `FINQA-11` Tạo GitHub Actions CI `.github/workflows/qa-playwright-ci.yml` chạy Playwright tự động & bắn Pass/Fail về Discord

### ⏳ M3 — Public Portfolio Repo, Local Docker Fullstack & SQL Lab (Sprint 15)
- [ ] `FINQA-12` Export `apps/web/`, `e2e/`, `docs/`, `ARCHITECTURE_BLUEPRINT.md` sang repo Public **`finledger-qa-sandbox`** (100% synthetic data, 0% dữ liệu cá nhân)
- [ ] `FINQA-13` Dựng `docker-compose.yml` chạy 100% Local (`apps/web` + `apps/api` Node/Hono + `sqld` local seed 500 txns)
- [ ] `FINQA-14` Thêm điều hướng đa trang trên `apps/web/`: `/cards`, `/transfers` (Chuyển khoản 2 chiều), `/accounts`, `/debts` (đủ `data-testid`)
- [ ] `FINQA-15` Viết `docs/API-AND-SQL-QA-PLAYBOOK.md` kèm 6 bài lab SQL Banking (Ledger sum, Running balance, Double-spend audit, `EXPLAIN QUERY PLAN`)
- [ ] `FINQA-16` Deploy **Private Vercel** (nối Worker thật cho cá nhân) & **Public Demo Vercel** (chạy `?mock=1` cho CV)

### ⏳ M4 — API/BE Testing (Chưa Cần FE) & Jira Cloud Free (Sprint 16)
- [ ] `FINQA-17` Tạo bộ API Test bằng Playwright `APIRequestContext` (`e2e/tests/api/*.spec.ts`) kiểm chứng Status, JSON Schema, Auth (`401`/`403`) & DB Assertion trực tiếp
- [ ] `FINQA-18` Xuất OpenAPI spec + Postman Collection cho bài tập Manual API Testing khi chưa có FE
- [ ] `FINQA-19` Cài đặt Banking Edge Cases trên `apps/api`: Idempotency (`409`), Insufficient Balance (`422`), Reconciliation Lock (`423`), Fault Injection (`503` / delay)
- [ ] `FINQA-20` Tạo **Jira Cloud Free** project `FINQA` + cài app miễn phí **GitHub for Jira** + gắn `DISCORD_QA_WEBHOOK_URL` vào GitHub Secrets
- [ ] `FINQA-21` Chạy thử luồng End-to-End chuẩn doanh nghiệp: Jira Ticket → Branch `feat/FINQA-21-...` → PR → CI chạy Playwright/API → Bắn kết quả Pass/Fail về Discord

### ⏳ M5 — Performance Testing (`k6`) & Observability (`Prometheus + Grafana`) (Sprint 17)
- [ ] `FINQA-22` Thêm `prometheus` & `grafana` vào `docker-compose.yml` + expose `/metrics` trên `apps/api`
- [ ] `FINQA-23` Viết `perf/load-balance-check.js` (Grafana k6, 20–50 VUs, ngưỡng `p(95) < 300ms`, `error_rate < 1%`)
- [ ] `FINQA-24` Viết `perf/stress-double-spend.js` (Concurrency test bắn trùng `idempotency_key` đồng thời)
- [ ] `FINQA-25` Viết `docs/K6-GRAFANA-LAB.md` + mẫu Performance Test Report đính kèm screenshot Grafana cho CV

### ⏳ M6 — AI Test Harness & Phỏng Vấn Banking QA (Sprint 18)
- [ ] `FINQA-26` Kết nối `@playwright/mcp` vào IDE và sinh thêm 15+ regression & edge-case test cases từ `specs/`
- [ ] `FINQA-27` Viết `harness/scripts/triage_failures.py` phân loại lỗi tự động (App Bug vs Locator Drift)
- [ ] `FINQA-28` Tích hợp `k6` smoke test vào GitHub Actions CI
- [ ] `FINQA-29` Hoàn thiện README Portfolio + Bộ câu hỏi/trả lời phỏng vấn Banking QA (Manual 70% + Auto 30%)
