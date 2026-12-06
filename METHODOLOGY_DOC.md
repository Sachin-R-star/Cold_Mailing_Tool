# Methodology Doc — FounderReach India (Proofr Assignment)

*(Ready to copy/paste into a Google Doc open to anyone with the link. Headings below match Section 4 of the assignment brief in exact order.)*

---

## Approach

Mapped (`mpped.com`) solves a clear high-leverage problem for candidates: cold outreach fails when it is generic, untargeted, and ungrounded, while personalizing 20+ emails by hand takes hours. Instead of writing "AI slop" templates, Mapped extracts real facts from a user's background, finds people who share verifiable common ground, explains *why* each person is relevant, drafts a tight email anchored in shared facts, and tracks follow-ups.

For this assignment, I adapted that exact 5-screen workflow for **early- and growth-stage startups in India**—resulting in **FounderReach India**:
1. **Add your background:** Upload a PDF/TXT/Markdown CV or answer short profile prompts. The tool extracts structured facts (`education`, `pastCompanies`, `skills`, `interests`, `cities`) and lets the user inspect/edit them.
2. **Find the right people:** Ranks a curated database of Indian startup founders against the user's background with transparent, weighted score breakdowns and explicit commonality pills.
3. **Profile view:** Displays the founder's background, startup context, why it is a great place to work, side-by-side shared traits, and live DNS MX/SPF/DMARC email-pattern verification.
4. **Review and send emails:** Generates a < 120-word personalized cold email across 3 angles (*Builder / Stack Fit*, *Shared Roots / Alumni*, *Ultra-Short Direct*) with a **Fact-Grounding Proof** panel showing which verified user + founder fact powers each sentence, plus a Day-4 follow-up draft and safe test-sending to the user's own inbox.
5. **Track outreach:** A lightweight CRM tracking `Drafted`, `Test Sent`, `Sent`, `Replied`, `Coffee Chat Scheduled`, and `No Response`, with editable notes, follow-up due dates, and Ethereal preview links.

My guiding engineering principle was **simplicity, zero external API keys, and high code clarity**: every feature is isolated in its own module with shared TypeScript contracts so any engineer can understand the whole system in minutes and extend it cleanly.

---

## Data sourcing

Rather than scraping third-party sites against their Terms of Service, I manually curated and cross-checked a **24-startup / 24-founder Indian database** (`server/src/data/indianStartups.json`) from public venture portfolio announcements and Indian tech ecosystem directories:
- **Public VC & Accelerator Cohorts:** Peak XV Surge 12 public announcements (Alma, August AI, Kello, hiloop), Y Combinator India alumni (Razorpay, Zepto), Accel / Lightspeed / Blume public portfolios (Composio, Sprinto, Ultrahuman).
- **City & Sector Ecosystems:** SaaSBoomi & Chennai SaaS leaders (Rocketlane, SuperOps), IIT Madras Incubation Cell deep-tech/EV spinouts (Ather Energy, Agnikul Cosmos), Mumbai infrastructure/devtools (BrowserStack, Neysa), and Bengaluru AI/DevTools/Fintech leaders (Sarvam AI, Portkey, Appsmith, Hasura, Setu, Smallcase, Groww, Pixxel).

**How I chose startups I would actually want to work at:**
1. **High-craft engineering & product culture:** Teams solving hard technical or distribution problems (e.g., open-source devtools like Composio, Portkey, Appsmith, Hasura; sovereign AI like Sarvam AI; deep-tech like Pixxel and Agnikul) rather than copycat wrappers.
2. **Operator-led founding teams:** Repeat founders or high-agency researchers/engineers with clear domain authority.
3. **Geographic & stage diversity:** Spanning Seed, Series A, Series B, and Growth across Bengaluru, Mumbai, and Chennai so candidates can filter by risk appetite and city.

---

## Email-finding method

Startup founders rarely publish direct email addresses publicly, yet their corporate domains follow predictable naming conventions. My email-finding pipeline works in three stages:

1. **Domain & Permutation Generation (`emailPatterns.ts`):**  
   From the founder's full name and verified company domain, generate ranked patterns based on Indian startup prevalence:
   - `first@domain` (High confidence — used by ~75–85% of seed/Series A startups on Google Workspace)
   - `first.last@domain` (Medium — common at larger Series B+/Growth startups)
   - `flast@domain` and `firstl@domain` (Medium/Low fallbacks)

2. **Free DNS Verification (`dnsVerifier.ts`):**  
   Using Node's built-in `dns/promises` (zero cost, zero API keys), the tool resolves `MX`, `TXT (SPF)`, and `_dmarc` records live for the startup's domain to confirm the domain actively accepts email and identify the mail provider (Google Workspace, Microsoft 365, Zoho Mail, etc.).

3. **Production Verification & Cost per 1,000 Founders:**  
   In production, after MX validation, you verify the top candidate via a non-intrusive **SMTP handshake (`RCPT TO` probe without sending DATA)** from a clean warmed IP or a lightweight verification API, handling catch-all domains (common in Google Workspace) via confidence tagging.
   - **DIY / Open-Source Cost per 1,000 Founders:** **~\$0 to \$5 / 1,000 founders**. DNS MX/SPF lookups are completely free; a tiny \$5/month VPS (or residential proxy rotation only for strict port-25 SMTP `RCPT TO` checks) handles thousands of checks.
   - **Managed API Cost (if bought at scale):** Bulk email-verifier APIs (e.g., MillionVerifier / NeverBounce / BounceBan for catch-alls) cost **\$1.50 – \$5.00 per 1,000 verifications**; enrichment databases like Apollo/Hunter cost ~\$49–\$99/mo if sourcing contacts externally, whereas domain-pattern + DNS/SMTP verification keeps marginal cost near zero.

---

## Matching and personalisation

**Matching & Ranking (`matching.service.ts` + `matching.config.ts`):**  
Founders are scored out of 100 using an explicit, inspectable rule engine rather than an opaque black box:
- **Education / Alma Mater (up to 28 pts):** Exact shared college (e.g., both IIT Madras or BITS Pilani = 28 pts) or shared institutional network (e.g., IIT alumni network = 14 pts).
- **Technical & Domain Skills (up to 28 pts):** 7 pts per exact skill/focus overlap (e.g., `TypeScript`, `LLMs`, `APIs`, `Open Source`), capped at 28 pts.
- **Sector Fit (20 pts):** Startup sector matches the user's preferred or CV-extracted interests.
- **Company & Ecosystem Overlap (up to 14 pts):** Same prior company (14 pts) or adjacent operator circle (8 pts, e.g., Freshworks/Zoho SaaS cluster or Flipkart/Razorpay fintech cluster).
- **City & Stage Fit (up to 10 pts):** Same city hub (6 pts) + preferred funding stage (4 pts).

Every match returns human-readable `commonalities` explaining *why* that founder ranked where they did.

**Keeping Each Email True and Personal (`emailWriter.service.ts`):**  
Hallucinated compliments ("loved your recent Series C" when they're Seed) destroy cold email reply rates. To prevent this:
- The email composer **only** inserts facts present in the verified `UserProfile` and `StartupFounderRecord`.
- It produces a **Fact-Grounding Proof** list (`userFact` + `founderFact` -> exact sentence generated) right beside the editor.
- Emails are kept tight (~70–110 words), avoid buzzwords, offer 3 distinct angles, and include a non-pushy Day-4 follow-up draft.

---

## Tools and AI used

- **AI Coding Assistant:** Used an agentic AI coding assistant (Antigravity / Gemini) to rapidly scaffold the monorepo workspaces, TypeScript shared contracts, React UI components, unit tests, and documentation while reviewing and verifying every file.
- **Runtime Models / Zero-API-Key Design:** Per the brief ("No API keys needed. Use open-source models or free tools only"), the core app runs **100% deterministically with zero paid LLM APIs**. CV parsing uses open-source `pdf-parse`; fact extraction, matching, and grounded email composition use clean TypeScript NLP/rule engines; test email delivery uses open-source `nodemailer` + free **Ethereal Email** disposable SMTP. The pure function boundaries (`factExtractor.ts`, `emailWriter.service.ts`) are structured so a local open-weight model (like Llama 3 via Ollama) can be dropped in later with one function edit.

---

## Tech stack and architecture

- **Frontend:** React 19 + TypeScript + Vite + `lucide-react` icons + clean CSS design tokens.
- **Backend:** Node.js + Express + TypeScript (`tsx` for fast dev & testing) + `multer` + `pdf-parse` + `nodemailer`.
- **Shared Contracts:** `@proofr/shared` npm workspace containing all TypeScript domain types shared between frontend and backend.
- **Persistence:** Encapsulated JSON-file store (`server/src/data/store.ts`) with zero native binary dependencies (works reliably across Windows/macOS/Linux without C++ build tools) and easily swappable for SQLite or PostgreSQL.

**Why this stack:** Clean separation between UI (`client/src/pages/`), typed API client (`client/src/api/`), pure domain logic (`server/src/modules/`), and data (`store.ts` + `indianStartups.json`). Any new engineer can trace an endpoint from click to database in seconds.

---

## Costs

- **Current Assignment Cost:** **\$0.00 / month** to develop and run locally (zero API keys, zero paid databases, free DNS lookups, free Ethereal test SMTP).
- **Hosting Cost for Demo:** **\$0.00 / month** on free tiers (e.g., Vercel/Netlify for static Vite frontend + Render/Railway/Fly.io free/hobby tier for Express API).
- **At Scale (10,000 active candidates, 100,000 outreach emails/month):**
  - Compute + Managed Postgres (e.g., Supabase/Neon + Fly/Render): **~\$25–\$60/month**.
  - Optional open-weight LLM inference (e.g., Groq/Together/self-hosted Llama-3-8B for deeper CV nuances & bespoke hooks): **~\$15–\$40/month** for 100k short generations.
  - Email Sending: Using the **user's own Gmail/Outlook OAuth** (like Mapped does) keeps platform email-delivery infrastructure costs at **\$0** and improves inbox placement over shared bulk IPs.
  - Email Verification (100k founder checks/year amortized): **~\$150–\$300/year** via DNS + catch-all-aware verification.

---

## Limitations and trade-offs

1. **Deterministic CV extraction vs. LLM extraction:** Regex + curated dictionaries handle Indian colleges (IITs, BITS, NITs, IIITs, IIMs, VIT, SASTRA, etc.), top startups, and standard tech stacks accurately with zero latency and zero cost, but can miss niche/unlisted startups or non-standard phrasing. *Mitigation:* All extracted tags are editable directly on Screen 1.
2. **Curated 24-startup sample vs. 5,000+ startup database:** Prioritized verified, accurate founder/education/domain data on a real sample (per the brief: *"A working approach on a real sample matters more than a big database"*).
3. **DNS MX check vs. full SMTP `RCPT TO` + Catch-All probing:** Many corporate ISPs block outbound port 25 on residential/local networks, and Google Workspace often hides mailbox validity on catch-all domains. Live MX/SPF/DMARC verification runs reliably everywhere, while full SMTP probing belongs on a dedicated cloud worker.
4. **No Gmail OAuth send in assignment build:** Intentionally omitted real-recipient sending and OAuth tokens to obey the safety rule (*"Do not email real founders from your tool during the assignment"*).

---

## Beyond the product

If I were the founder or product owner taking this beyond Mapped:

1. **Live Signal Triggers ("Why Now" Engine):** Cold emails convert 3–5x better when timed to a real trigger—e.g., startup just raised Seed/Series A, launched on Product Hunt, merged a major open-source release, or posted a specific engineering blog. Adding a weekly RSS/announcement ingestion pipeline would rank startups not just by *who you share roots with*, but *who needs you this week*.
2. **1-Click "Proof of Work" Mini-Attachment:** Instead of generic "attached is my resume", let candidates attach a startup-specific 3-bullet teardown or GitHub prototype link tailored to the founder's product inside Screen 4.
3. **Gmail/Outlook OAuth + Automated Reply Detection & Threading:** Connect the user's own mailbox via OAuth with per-day rate limits (e.g., max 10–15 warm-paced emails/day), automatic Day-4 / Day-10 follow-ups that cancel immediately when a reply lands in the inbox.
4. **Crowdsourced Warm-Intro & Verification Loop:** Allow users who get replies or bounce notifications to anonymously confirm which email pattern worked (`first@domain` vs `first.last@domain`), turning every user's send into a self-healing verification flywheel for the community (a natural fit for Proofr's distribution-first community!).
5. **Scaling Architecture:** Move `indianStartups.json` to PostgreSQL with `pgvector` embeddings for semantic skill/bio matching (hybrid score = structured commonality rules + embedding cosine similarity), and run background enrichment + scheduled follow-up jobs via BullMQ/Redis workers.
