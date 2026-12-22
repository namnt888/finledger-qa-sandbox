# FinLedger QA Sandbox — Banking QA & Playwright BDD Automation Portfolio

> **100% Synthetic Banking Data · Zero Production Secrets · Spec-Driven QA Engineering Lab**

`finledger-qa-sandbox` is a full-stack **Banking QA Portfolio & Automation Lab** designed for demonstrating real-world **Manual Domain QA (70%) + Automation & Engineering (30%)** workflows:
- **Frontend (`apps/web/`):** React + TypeScript + Tailwind + Lucide FinLedger Portal (Login Gate, VIB Max Credit Card Ledger, Cashback Rules, 2-Leg Atomic Fund Transfers, Desktop 1440px & Mobile 390px).
- **Backend (`apps/api/`):** Express + `sql.js` (pure WASM SQLite persisted to `apps/api/data/banking.sqlite`) with Authentication (`401`/`423`), 2-Leg Atomic Transfers (`400`/`422`/`409` Idempotency), Fault Injection (`?fail=503&delay=ms`), and Prometheus `/metrics`.
- **E2E Automation (`e2e/`):** Playwright + Gherkin BDD (`.feature`) + 3-Layer Page Object Model (POM) + Automated **Jira AC Coverage & Requirement Traceability Matrix (RTM)** (`npm run ac:coverage`).
- **Separated Learning & Study Vault:** `learning/` (step-by-step guides & SQL/API playbook) and `obsidian-vault/` (clean standalone Obsidian folder).

---

## Quick Start

### 1. Run Playwright E2E Suite & AC Coverage Report
```bash
# Install dependencies (once)
cd apps/web && npm install && cd ../../e2e && npm install

# Verify 100% Jira Acceptance Criteria coverage (RTM)
npm run ac:coverage

# Run all Playwright BDD tests (Desktop + Mobile)
npm test

# Open interactive HTML report
npm run report
```

### 2. Run Full Local Stack with Docker (`web` + `api` + SQLite)
```bash
docker compose up --build
# Web UI:  http://localhost:4173
# API:     http://localhost:4000/health
# Metrics: http://localhost:4000/metrics
```

### 3. Synthetic Demo Credentials (`FINQA-101`)
| Account | Username | Password | Expected Behavior |
|---|---|---|---|
| Valid QA User | `qa_banking` | `FinLedger@2026` | Authenticates (`200`) → Card Dashboard |
| Locked Account | `locked_user` | `FinLedger@2026` | Blocked (`423 Locked`) → Security Alert |
| Isolated Widget Bypass | — | — | Visit `/?mock=1` for deterministic mock mode |

---

## Repository Map

```text
finledger-qa-sandbox/
├── apps/
│   ├── web/                     # FinLedger React + TS + Tailwind Banking UI
│   └── api/                     # Synthetic Banking REST API + SQLite (sql.js) + /metrics
├── specs/
│   └── jira-tickets/            # Contract-first Jira Stories & AC IDs (FINQA-101, FINQA-102)
├── e2e/
│   ├── features/                # Gherkin BDD specs tagged with @FINQA-XXX & @AC-XXX-YY
│   ├── pages/                   # 3-Layer Page Object Models (CardDetailPage, LoginPage, TransferPage)
│   ├── tests/                   # Playwright E2E specs (Desktop, Mobile, API Mocking, Auth, Transfers)
│   └── scripts/ac_coverage.py   # Zero-dep Python RTM & Jira AC Coverage Reporter
├── learning/                    # Playwright Guide, Jira+CI+Discord Setup, SQL & API Playbook
├── obsidian-vault/              # Standalone Obsidian study notes (open directly in Obsidian)
├── docker-compose.yml           # Local full-stack container setup
├── ARCHITECTURE_BLUEPRINT.md    # System & 2-Repo QA architecture
├── MILESTONES-QA-ROADMAP.md     # Sprint & Jira milestone tracker
└── INDEX.md                     # Single-entry navigation index
```

---

## Key QA Highlights

- **Automated Jira AC Traceability (`npm run ac:coverage`):** Cross-references `specs/jira-tickets/*.md` against `e2e/features/*.feature` and `e2e/tests/*.spec.ts` to guarantee 100% Requirement Coverage (`--fail-under 100` CI gate).
- **Banking Domain Edge Cases:** Covers Login Gate (`FINQA-101`), Locked Account (`423`), 2-Leg Atomic Fund Transfer (`FINQA-102`), Overdraft Boundary (`422`), Invalid/Same Account (`400`), Idempotency / Double-Spend Guard (`409`), and Network Fault Injection (`503`).
- **SQL & API Lab Without Frontend:** Includes 6 real Banking SQL audit queries runnable on `apps/api/data/banking.sqlite` plus Postman/`curl` & Playwright `APIRequestContext` examples in [`learning/API-AND-SQL-QA-PLAYBOOK.md`](learning/API-AND-SQL-QA-PLAYBOOK.md).
