# Tally Form Quick-Paste Notes

Use these concise summaries when filling out `https://tally.so/r/KplXXz` (Section 5 of the brief):

### 1. Your database and founder-email approach
> Curated a verified database of **24 Indian startups and their founders** across AI/Agents, Developer Tools, Fintech, SaaS, HealthTech, Consumer, and SpaceTech/EV (spanning Bengaluru, Mumbai, and Chennai; Seed to Growth). Sourced manually from public Peak XV Surge 12 announcements, Y Combinator India alumni, SaaSBoomi/Chennai SaaS directories, and IIT Madras Incubation Cell records—never scraping against site terms.
>
> **Founder email finding & verification:** Generates ranked corporate permutations (`first@domain`, `first.last@domain`, `flast@domain`) and runs live zero-cost DNS checks (`MX`, `SPF`, `DMARC`) to confirm active mail hosting (Google Workspace, M365, Zoho). In production, adding SMTP `RCPT TO` / catch-all verification costs **~\$0–\$5 per 1,000 founders** (DIY VPS) or **\$1.50–\$5 per 1,000** via bulk verification APIs. Assignment Safe Mode blocks emailing real founder domains and supports safe test-sending to your own email via Ethereal Email / custom SMTP.

### 2. Optional: beyond the product
> Beyond Mapped: (1) **"Why Now" trigger ingestion** (fresh seed rounds, Product Hunt launches, engineering blogs) to time outreach when founders actively hire; (2) **Proof-of-Work builder attachments** (3-bullet product teardown or prototype link); (3) **Community bounce/reply feedback loop** where verified working founder patterns automatically update pattern confidence for the Proofr community; and (4) **Hybrid Postgres + pgvector matching** with Gmail/Outlook OAuth and auto-canceling follow-up sequences.
