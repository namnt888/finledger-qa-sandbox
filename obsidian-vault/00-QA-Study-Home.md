# FinLedger QA Study Vault (Home)

> Mở thư mục `obsidian-vault/` này trực tiếp bằng **Obsidian** để học tập, ghi chú domain Banking QA và ôn phỏng vấn tách biệt hoàn toàn khỏi source code (`apps/`, `e2e/`).

## Map of Content (MOC)

- [[01-Banking-Domain-Notes]] — Kiến thức nghiệp vụ Banking QA, 2-Leg Ledger, Idempotency `409`, Overdraft `422`, RTM & Flashcards phỏng vấn.

## Tài Liệu Thực Hành Trong Repo (`learning/`)

| Tài liệu | Nội dung chính |
|---|---|
| `learning/PLAYWRIGHT-ZERO-TO-HERO-GUIDE.md` | Lộ trình học Playwright BDD + 3-Layer POM từ con số 0 |
| `learning/JIRA-CI-DISCORD-SETUP-GUIDE.md` | Cài đặt Jira Cloud Free (`FINQA`) + GitHub CI + Discord Webhook + Trả lời phỏng vấn AC Coverage |
| `learning/API-AND-SQL-QA-PLAYBOOK.md` | 6 bài lab SQL Banking trên `banking.sqlite` + API Testing không cần FE |

## Checklist Ôn Tập Hàng Tuần

- [ ] Chạy `cd e2e && npm run ac:coverage` và đọc hiểu bảng Requirement Traceability Matrix (RTM).
- [ ] Chạy toàn bộ Playwright suite (`cd e2e && npm test`) và mở `npm run report` xem Trace Viewer.
- [ ] Mở `apps/api/data/banking.sqlite` bằng `sqlite3` / DBeaver và tự gõ lại 6 câu SQL Banking.
- [ ] Luyện trả lời thành tiếng câu hỏi: *"Làm sao biết bộ test case cover bao nhiêu % AC của Jira ticket?"*
- [ ] Luyện trả lời câu hỏi: *"BE xong API nhưng FE chưa có thì QA test những gì?"*

## Lệnh Chạy Nhanh (Quick Commands)

```bash
# Kiểm tra độ phủ AC so với Jira Tickets
cd e2e && npm run ac:coverage

# Chạy Playwright E2E Desktop + Mobile
cd e2e && npm test

# Chạy toàn bộ stack Local (Web + API + SQLite)
docker compose up --build
```
