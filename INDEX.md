# `INDEX.md` — FinLedger QA Sandbox Navigation Map

> **Single-Entry Bootstrap** for humans and AI agents working in `finledger-qa-sandbox`.

---

## 1. Core Specs & Architecture

| Document | Purpose |
|---|---|
| [README.md](README.md) | Project overview, quick start, demo credentials, and QA highlights |
| [ARCHITECTURE_BLUEPRINT.md](ARCHITECTURE_BLUEPRINT.md) | 2-repo topology, Spec-Kit guardrails, 3-layer POM & CI architecture |
| [MILESTONES-QA-ROADMAP.md](MILESTONES-QA-ROADMAP.md) | Sprint roadmap & Jira milestone checklist (`FINQA-01` .. `FINQA-29`) |
| [specs/jira-tickets/FINQA-101-login-auth.md](specs/jira-tickets/FINQA-101-login-auth.md) | Jira Story `FINQA-101` — Login Gate & Auth ACs (`AC-101-01`..`06`) |
| [specs/jira-tickets/FINQA-102-fund-transfer.md](specs/jira-tickets/FINQA-102-fund-transfer.md) | Jira Story `FINQA-102` — 2-Leg Transfer & Idempotency ACs (`AC-102-01`..`05`) |

---

## 2. Applications & Automation Suite

| Directory / File | Description |
|---|---|
| `apps/web/` | FinLedger Banking Web App (React + Vite + Tailwind + Lucide) |
| `apps/api/` | Synthetic Banking REST API (Express + `sql.js` SQLite + `/metrics`) |
| `docker-compose.yml` | Runs `web` (`4173`) and `api` (`4000`) locally |
| [e2e/playwright.config.ts](e2e/playwright.config.ts) | Desktop (`1440x900`) & Mobile (`390x844`) Playwright config |
| `e2e/pages/` | 3-Layer POMs: `CardDetailPage.ts`, `LoginPage.ts`, `TransferPage.ts` |
| `e2e/features/` | Gherkin BDD specs (`vib_max_card.feature`, `FINQA-101-login.feature`, `FINQA-102-transfer.feature`) |
| `e2e/tests/` | Playwright specs `01`..`07` (Summary, Transactions, Cashback, Mobile, API Mock, Login, Transfers) |
| [e2e/scripts/ac_coverage.py](e2e/scripts/ac_coverage.py) | Automated Jira AC Coverage & RTM Reporter (`cd e2e && npm run ac:coverage`) |

---

## 3. Learning Guides & Obsidian Study Vault

| Path | Description |
|---|---|
| [learning/PLAYWRIGHT-ZERO-TO-HERO-GUIDE.md](learning/PLAYWRIGHT-ZERO-TO-HERO-GUIDE.md) | Playwright BDD + POM guide from zero to CV-ready |
| [learning/JIRA-CI-DISCORD-SETUP-GUIDE.md](learning/JIRA-CI-DISCORD-SETUP-GUIDE.md) | Free Jira Cloud (`FINQA`) + GitHub Actions CI + Discord Webhook + AC Coverage interview answer |
| [learning/API-AND-SQL-QA-PLAYBOOK.md](learning/API-AND-SQL-QA-PLAYBOOK.md) | 6 Banking SQL queries on `banking.sqlite` + API Testing checklist without FE |
| [obsidian-vault/00-QA-Study-Home.md](obsidian-vault/00-QA-Study-Home.md) | Standalone Obsidian Vault home (open `obsidian-vault/` cleanly in Obsidian) |
| [obsidian-vault/01-Banking-Domain-Notes.md](obsidian-vault/01-Banking-Domain-Notes.md) | Banking QA domain notes, HTTP error matrix, Idempotency & flashcards |
