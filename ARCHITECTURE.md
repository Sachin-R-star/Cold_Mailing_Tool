# Architecture & Extension Guide

This codebase is intentionally organized around **vertical feature modules** and **pure domain functions** so any engineer can read the entire architecture in a few minutes and safely modify one part without breaking others.

---

## High-Level Data Flow

```text
  [ React UI (5 Screens) ]
            │  (typed calls in client/src/api/client.ts)
            ▼
  [ Express API (server/src/index.ts) ]
     ├── /api/profile      ──► cvParser.ts + factExtractor.ts ──► store.ts
     ├── /api/startups     ──► startups.service.ts ─────────────► indianStartups.json
     ├── /api/matches      ──► matching.service.ts (+ matching.config.ts)
     ├── /api/email-finder ──► emailPatterns.ts + dnsVerifier.ts (Node dns/promises)
     ├── /api/email-writer ──► emailWriter.service.ts (strict fact citations)
     └── /api/outreach     ──► emailSender.ts (Safe Mode guard) + store.ts
```

---

## Design Principles Used

1. **Shared Contracts (`shared/src/types.ts`)**  
   Every core entity (`UserProfile`, `StartupFounderRecord`, `FounderMatch`, `EmailVerificationResult`, `GeneratedEmailDraft`, `OutreachRecord`) lives in one file imported by both `client/` and `server/`. Renaming or adding a field immediately typechecks end-to-end.

2. **1-to-1 Screen-to-Module Mapping**  
   | Mapped Screen | Frontend Page | Backend Module |
   |---|---|---|
   | 1. Add your background | `BackgroundPage.tsx` | `modules/profile/` |
   | 2. Find the right people | `MatchesPage.tsx` | `modules/startups/` + `modules/matching/` |
   | 3. Profile view | `FounderProfilePage.tsx` | `modules/matching/` + `modules/emailFinder/` |
   | 4. Review & send emails | `ReviewSendPage.tsx` | `modules/emailWriter/` + `modules/outreach/` |
   | 5. Track outreach | `OutreachTrackerPage.tsx` | `modules/outreach/` |

3. **Pure Logic Separated from HTTP & Storage**  
   - `factExtractor.ts`, `matching.service.ts`, `emailPatterns.ts`, and `emailWriter.service.ts` are pure functions with zero Express/filesystem imports.
   - `store.ts` isolates persistence behind 6 small async functions (`getSavedProfile`, `saveProfile`, `listOutreachRecords`, `saveOutreachRecord`, `updateOutreachRecord`, `deleteOutreachRecord`).

---

## How to Make Common Changes in the Future

- **Add more Indian startups & founders:**  
  Append entries matching `StartupFounderRecord` to `server/src/data/indianStartups.json`. No code changes needed; filters and matching update automatically.

- **Tune how founders are ranked:**  
  Edit the numeric constants in `server/src/modules/matching/matching.config.ts` (`MATCHING_WEIGHTS` and `COMPANY_ECOSYSTEMS`).

- **Add new college/skill/company recognizers to CV extraction:**  
  Add patterns or keywords to `EDUCATION_PATTERNS`, `COMPANY_LIST`, or `SKILL_KEYWORDS` in `server/src/modules/profile/factExtractor.ts`.

- **Upgrade CV extraction or Email Writing to a local LLM (e.g., Ollama) or cloud LLM:**  
  Replace or augment `extractFactsFromInput()` in `factExtractor.ts` and `generatePersonalizedDraft()` in `emailWriter.service.ts`. Because both return fixed TypeScript interfaces (`ExtractedFacts` and `GeneratedEmailDraft`), routes and UI components require zero edits.

- **Switch from JSON persistence to SQLite or PostgreSQL:**  
  Keep the exported function signatures in `server/src/data/store.ts` identical and swap the internal `readState`/`writeState` calls for SQL queries.
