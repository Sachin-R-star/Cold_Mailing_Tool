# FounderReach India — Cold Outreach Tool for Indian Startups

A clean, modular, zero-API-key cold-emailing tool inspired by [Mapped](https://mpped.com) and built specifically for **reaching founders at startups in India**.

> **Assignment Safety Guarantee:** Runs with `ASSIGNMENT_SAFE_MODE=true` by default. Real founder email addresses are **never emailed**—test sends only deliver to your own test address (via free Ethereal Email preview links, optional personal SMTP in `.env`, or a local outbox log). Zero API keys are required or stored in this repository.

---

## 5-Screen Product Flow

1. **Add your background** — Upload a CV (`PDF` / `TXT` / `MD`) or fill out quick answers (or click **Load Sample Candidate**). Extracts `education`, `pastCompanies`, `skills`, `interests`, and `cities` into editable tags.
2. **Find the right people** — Ranks 24 curated Indian startups and founders by shared alma mater, overlapping skills, prior company ecosystem, sector, stage, and city, with transparent per-category score breakdowns.
3. **Profile view** — Shows founder bio, startup details, why work here, side-by-side commonalities, and a **live DNS MX / SPF / DMARC email-pattern verifier**.
4. **Review and send emails** — Generates a concise, grounded cold email across 3 angles (*Builder / Stack Fit*, *Shared Roots / Alumni*, *Ultra-Short Direct*) with **Fact-Grounding Proof** citations and a Day-4 follow-up draft, plus safe test-sending to yourself.
5. **Track outreach** — Lightweight CRM tracking `Drafted`, `Test Sent`, `Sent`, `Replied`, `Coffee Chat Scheduled`, and `No Response`, with editable notes, Ethereal preview links, and follow-up dates.

---

## Quick Start (Zero API Keys Needed)

### Prerequisites
- Node.js `>= 20` (tested on Node `26.5.1`) and `npm`

### 1. Install dependencies
```bash
npm install
```

### 2. Run locally (API + Web UI together)
```bash
npm run dev
```
- **Web App:** `http://localhost:5173`
- **API Server:** `http://localhost:4000` (`GET /api/health`)

*(Optional)* Copy `.env.example` to `.env` if you want to customize `PORT` or plug in your own personal SMTP credentials for test sends. Without `.env`, test sends automatically use free [Ethereal Email](https://ethereal.email/) test accounts and return a clickable browser preview link (falling back to `server/runtime-data/outbox-log.jsonl` if offline).

### 3. Verify tests, types, and production build
```bash
npm test
npm run typecheck
npm run build
```

---

## Deploy to Vercel (Multi-Service Project)

This repository includes a multi-service [vercel.json](./vercel.json) defining two services:
- `client` (`root: "client"`, `framework: "vite"`) — public on `/(.*)`
- `server` (`root: "server"`, `framework: "express"`, `entrypoint: "src/index.ts"`) — public on `/api/(.*)`

1. Import `https://github.com/Sachin-R-star/Cold_Mailing_Tool.git` in Vercel.
2. Deploy — no API keys or external databases are required (`ASSIGNMENT_SAFE_MODE` defaults to `true`, and browser `localStorage` keeps profile/outreach state resilient across serverless cold starts).
3. Test multi-service routing locally anytime with `vercel dev`.
4. *(Optional)* Add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` in Vercel Environment Variables if you want test sends delivered to a real Gmail/SMTP inbox instead of Ethereal preview links.

---

## Repository Structure (Easy to Read & Extend)

```text
Proofr_Assignment/
├── shared/src/types.ts              # Shared TypeScript contracts (single source of truth)
├── server/src/
│   ├── config.ts                    # Environment config + Safe Mode flag
│   ├── index.ts                     # Express app wiring the 6 feature routers
│   ├── data/
│   │   ├── indianStartups.json      # Curated dataset of 24 Indian startups & founders
│   │   └── store.ts                 # Encapsulated JSON-file persistence adapter
│   ├── modules/
│   │   ├── profile/                 # CV PDF/TXT parsing + deterministic fact extraction
│   │   ├── startups/                # Startup catalog queries & metadata
│   │   ├── matching/                # Config-driven weighted scoring & commonality engine
│   │   ├── emailFinder/             # Corporate email permutations + live DNS MX/SPF/DMARC check
│   │   ├── emailWriter/             # Grounded multi-angle email composer + citations
│   │   └── outreach/                # Safe test-send adapter + outreach CRM CRUD
│   └── tests/                       # Unit tests using Node's native test runner
└── client/src/
    ├── api/client.ts                # Typed API wrapper (all backend calls in one place)
    ├── components/                  # Layout stepper, ScoreBadge, CommonalityList
    └── pages/                       # 1-to-1 pages for the 5 Mapped screens
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for a visual diagram and a step-by-step guide on how to modify or extend any part of the system.
See [METHODOLOGY_DOC.md](./METHODOLOGY_DOC.md) for the assignment write-up.
