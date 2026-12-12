# PROJECT STATE — single source of current truth

> Read this file at the START of every session. Update it at the END of any session that changed code, content, decisions, or deployment. Append one entry to `context/LOG.md` per session. Rules for maintaining this file are in CLAUDE.md → "Session protocol".

Last updated: 2026-12-12 (email open pixel)

## Where the project stands

**v1 is LIVE:** https://piyushtater.com (also https://portfolio-rho-wheat-94.vercel.app)
Repo: https://github.com/piyushtater158-cpu/portfolio (public, branch protection on `main`, PR + Vercel check required)
Stack: Astro 7 + bun + TypeScript, three.js/d3-force-3d hero island, Vercel deploys.

All five build sessions in TODOS.md are complete. QA health 100 (was 97), design review A− (was B+). Lighthouse mobile: 0.99 auto path / LCP 1.72s; reduced-motion path 1.0 / LCP 1.19s; CLS 0.001; poster `<img>` is the LCP element on both paths — every performance contract from the design docs is met.

Since then: node-card pipeline merged (#12); Ledger Lens + other real projects live with beta-access application flow; mascot chatbot shipped (#16); card polish (CTA glow, beta-access modal, stack icon chips). **Dunnly** merged (#27) — paused / ON ICE, demo video + logo + beta access, live at https://dunnly.piyushtater.com.

**October projects (2026-11-12):** On-Brand, Marketplace Listing Audit, Brand Deal Inbox Triage, Post-Live Watch added as `paused` (hiring proof-of-work, sample data) with generated cyan logos — merged via PR #30 after user review of the Vercel preview. On-Brand demo video added 2026-11-22: https://youtu.be/EB35o_WIwq8.

**Weekend Enquiry Desk (2026-11-22):** Added as `live` with YouTube https://youtu.be/6vJJIkliQcA, public demo https://weekend-enquiry-desk.vercel.app, and the GitHub repo. Hiring proof-of-work (synthetic guests, public sunkssd.io copy only). Cover logo is the cyan speech-bubble + gate mark, wordmark `weekend`. Site now has 12 real projects. Shipped via PR #31.

**SEO / GEO (2026-09-21):** Live via PR #29. Homepage + per-project meta titles/descriptions; optional `seo_title` / `seo_description`; sitemap with `tmp-*` filter + `lastmod`; `public/llms.txt`; Person + WebSite + SoftwareApplication JSON-LD. **Google Search Console:** property verified (HTML file `googled121980685bac5cf.html`); sitemap `https://piyushtater.com/sitemap-index.xml` submitted. Indexing is Google’s queue from here.

**Email open pixel (2026-12-12):** `GET /api/o/<id>.gif`, `GET /api/o/<id>`, and `GET /api/o?id=<id>` return a 42-byte transparent GIF89a and log one `email_open` JSON line (Vercel runtime logs). `HEAD` returns the same headers and does not log. Optional `OPEN_WEBHOOK_URL` is unset — opens stay in logs until that env var is set on the Vercel project and the site is redeployed. Pages and `/api/chat` are unchanged.

## Blocked on the user (nothing else blocks launch-completeness)

1. **Live phone test** — verify file create / folder trick / image upload per GitHub mobile surface, THEN write the README phone-workflow section (docs/design/02, Next Step 2). A failed test is an immediate trigger for the upgrade path.
2. **LinkedIn URL** — set in `src/config.ts` (footer CTA); currently populated. Dunnly LinkedIn post still TBD (skip for now).

## Deferred (known, deliberate)

- `THREE.Clock` → `THREE.Timer` in `src/scripts/hero-sim.ts` (deprecation, low; breaks on a future three.js major).
- ISSUE-002 from QA (same THREE.Clock item).
- Post-v1 triggers (do NOT build until a trigger fires — docs/design/02): agent-drafting workflow (project unwritten >2 weeks); Sveltia/Pages CMS (>2 frontmatter-typo PR failures/month). v2 backlog: semantic query layer (beyond shipped `llms.txt`), ElevenLabs narration, multi-scene camera.

## Key map

| What | Where |
|---|---|
| Build contract + hard rules | `CLAUDE.md` |
| Design system (aesthetic source of truth) | `DESIGN.md` |
| Approved architecture design doc | `docs/design/01-living-system-architecture.md` |
| Approved update-workflow design doc | `docs/design/02-update-surface-github-as-panel.md` |
| Build checklist w/ per-session status | `TODOS.md` |
| Graph compiler (runs before astro build) | `scripts/build-graph.ts` |
| Hero sim | `src/scripts/hero-sim.ts` |
| Content schema + entries | `src/content/projects/` |
| Poster | `public/constellation.svg` (generated) |
| GEO brief for AI crawlers | `public/llms.txt` |
| GSC verification token | `src/config.ts` → `googleSiteVerification` |
| Email open pixel | `api/o.ts`, `api/o/[id].ts`, `src/lib/email-open.ts`, `vercel.json` rewrites |
| Session history | `context/LOG.md` |

## Decision provenance (why things are the way they are)

- Living System direction, proof-of-pipeline scope, files-not-database, poster-first paint, device gates, public repo: all decided in the two approved design docs (session records inside them). The user deliberately rejected a CMS/admin panel (chose GitHub-as-panel) and overrode a B+C recommendation to do it — do not re-propose a CMS; the upgrade triggers are data-driven and written down.
- Concept videos (Veo 3.1, moodboard + LinkedIn teaser, NOT a site asset): OneDrive `...\Claude\Projects\Portfolio\Video references\edit\` (master_16x9.mp4, vertical_9x16.mp4).
- OpenRouter + ElevenLabs keys: OneDrive `...\Claude\Projects\Portfolio\.env.txt` (rename to `.env` if ever moved; never commit).
- Dunnly (2026-09-09): system works but deliberately ON ICE (`status: paused`); live URL `https://dunnly.piyushtater.com`; no LinkedIn post yet; standard beta-access mailto pattern.
- SEO/GEO (2026-09-21): user asked to register Search Console + optimize for SEO and GEO; `llms.txt` promoted from v2 backlog for that request only. Verified via HTML file (not meta tag); sitemap submitted by user.
- October projects (2026-11-12): all four set `paused` by the user (proof-of-work, not maintained); no beta-access block since they are public sample-data demos. `public/llms.txt` project list is hand-maintained — add a line whenever a project is added. Google Flow (account tooncreatives158@gmail.com) rejects automated clicks; generate logos with Cursor's image tool, Dunnly logo as style reference.
- Weekend Enquiry Desk (2026-11-22): `live` because the public demo is open and the user asked to put the video on the portfolio now. Same sample-data pattern as the October builds, but not marked ON ICE unless they say so. Cover logo generated in the Dunnly house style (cyan line icon, monospace wordmark, block cursor) after the user asked for one; the repo itself has no logo.
- Email open pixel (2026-12-12): log-only unless `OPEN_WEBHOOK_URL` is set. No database. `HEAD` is silent so link scanners are not opens. Ids are sanitized to `[a-zA-Z0-9_-]` and capped at 64 characters. Edge runtime matches `api/chat.ts`.

## Next actions (in order)

1. User runs the phone test → write README phone workflow from what actually worked.
2. Optional: add Dunnly LinkedIn post URL when published.
3. Post the vertical concept video + live URL on LinkedIn (launch moment) if not done.
4. Optional: check GSC Performance / Pages in a few days for indexing status.
