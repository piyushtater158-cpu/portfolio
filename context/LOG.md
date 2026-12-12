# Session log — append-only

One entry per working session, newest last. Format: date, what changed, decisions, surprises. Keep entries to 3–6 lines; STATE.md holds the current view, this file holds the trail.

## 2026-07-04 — Design (office hours ×2, OneDrive folder)
Living System design approved (particle node-graph pipeline, Astro, files-as-CMS) after 3 adversarial review rounds, 29 fixes. Update-surface design approved: GitHub-as-panel, zero new infrastructure, upgrade triggers written. User overrode CMS+agent recommendation for the leaner option. Veo 3.1 concept clips generated in Google Flow; assembled master_16x9 (28.2s) + vertical_9x16 (13.2s) cuts in OneDrive `Video references/edit/`.

## 2026-07-04 — Build sessions 1–4 (this repo)
Scaffolded Astro 7 + bun (PRs #1–#3), content system + schema + feed + case pages (#4), malformed-frontmatter build check verified (#5), graph compiler + constellation poster (#6), hero island with gates/dolly/magnetism/blooms/tap-to-run (#7). Wordmark set to PIYUSH TATER (#3). Pipeline dry-run: template → push → green preview ~20s.

## 2026-07-05 — Session 5: verify + ship
QA 97→100 (fixed tap-button visibility, #8); design review B+→A− (touch targets, case-page site ID, duplicate CTA, #9); Lighthouse mobile 0.99/1.0, LCP 1.72s/1.19s, CLS 0.001; reduced-motion + no-JS paths verified on production. Shipped v1: https://portfolio-rho-wheat-94.vercel.app (#10). Deferred: THREE.Clock deprecation. Blocked on user: 3 real projects, phone test, LinkedIn URL.

## 2026-07-05 — Context system created (this session)
Created `context/` (STATE.md + LOG.md) and wired the session protocol into CLAUDE.md so every new session auto-loads the current state and must update it before ending.

## 2026-07-08 — Node card + pulsing graph + card data pipeline (feat/node-card-pipeline)
User requested (pre-content) the project-card pipeline: HUD-layout popup (logo top-left, info rows top-right, platform links bottom-left, YouTube auto-thumbnail → new tab, case-study CTA) opening on graph-node click and feed click (progressive enhancement), plus continuous heartbeat pulsing on all nodes. Schema +`cover_logo`/`links.x`/`links.other`; graph compiler bakes a `card` payload per node and copies logos to generated `public/graph-cards/`; shared `src/lib/youtube.ts` parser. Bug caught in verification: author `display:grid` beat the UA `[hidden]` rule, so the closed card layer blocked all page clicks — fixed with an explicit `[hidden]{display:none}`. Verified with throwaway content (deleted before PR): desktop node click, feed click, Escape/backdrop/focus restore, no-video collapse, 390px bottom sheet. Gotcha: deleting a content folder mid-dev-daemon leaves a stale content-layer cache — clear `node_modules/.astro` + `.astro`.

## 2026-07-11 — Mascot chatbot widget (feat/mascot-chat)
User supplied a robot mascot image (Downloads JPEG) + his n8n Chat Trigger webhook; asked for a fixed bottom-left mascot that waves and opens a compact chat window. Built `src/scripts/mascot-chat.ts` (node-card conventions: singleton factory, injected CSS, esc(), 44px targets), circular avatar `public/mascot.webp` (sharp crop of the JPEG head, 6.9KB — source image stays out of the repo), webhook URL in `src/config.ts`, lazy post-load mount in `Base.astro`. Webhook streams NDJSON (begin/item/end) — client renders chunks progressively; verified parser against the live endpoint. Verified in browser: idle bob + wave, panel open/Escape/focus, history persists across pages (sessionStorage), 390px bottom sheet. **Surprise/blocker: the Chat Trigger's Allowed Origins is locked to `https://pustarter.com`** — browser calls from localhost/vercel.app are CORS-blocked until the user widens it in n8n.

## 2026-07-11 — Mascot chat shipped to production (#16)
Finished and merged the mascot chatbot. Added `api/chat.ts` (Vercel Edge proxy to the n8n webhook — bypasses CORS without n8n config changes), upgraded to full-body robot assets (`mascot-full.webp`, `mascot-hand.webp`) with separate hand wave animation, bottom-right placement. Fixed Edge runtime config after initial 500 (`FUNCTION_INVOCATION_FAILED`). Preview + production verified: `/api/chat` 200 with streaming NDJSON, mascot visible on home + case pages, end-to-end chat reply on https://portfolio-rho-wheat-94.vercel.app. `/api/chat` not served by `astro dev` — use preview deploy or `vercel dev`.

## 2026-07-23 — CTA glow + beta-access instructions modal + brand-color stack chips (feat/card-polish)
User asked for: attention glow on the node-card "open case study →" CTA, a reusable "Request beta access" instructions window (declare org, position, evaluation details, target Google email, destination address), and icon-based stack display + docs. Shipped: cyan `nc-cta-pulse` (2.4s, offset from card breathe; static glow under reduced motion); `src/scripts/beta-access-modal.ts` singleton (z-30 above node card, capture-phase Escape/Tab so the card stays open; label-keyed via `src/lib/beta-access.ts`; mailto href untouched = no-JS fallback); `src/lib/stack-icons.ts` brand-colored chips (simple-icons CC0 paths, aliases, unknown slugs → escaped text chips) rendered on case page + node card. Decisions: user explicitly overrode DESIGN.md monochrome rule for brand-color icons; modal is a sibling of node-card, not a generalization; slugify unified into stack-icons (graph.json byte-identical). Cherry-picked `chore/beta-access-norm` docs; ledger-lens mailto/MDX wording aligned with the modal list. Verified in browser: pulse, chips, modal-over-card stacking, two-stage Escape, focus restore, 390px bottom sheet, fallback/escaping.

## 2026-09-09 � Add Dunnly project (add-project-dunnly / PR #27)
User supplied Dunnly repo, YouTube demo, and cyan-on-black logo. Drafted case study already existed locally; filled YouTube + repo + cover logo. Status set to `paused` (ON ICE) with live URL https://dunnly.piyushtater.com and standard Request beta access mailto � system works but deliberately gated. No LinkedIn post yet. Outcome / body kept as written. Content-only under `src/content/projects/dunnly/`.

## 2026-09-09 � Merged Dunnly (#27)
Merged PR #27 to main (delete branch). Dunnly live on portfolio as paused/beta with logo, YouTube, repo, and https://dunnly.piyushtater.com.

## 2026-09-21 � SEO / GEO / Search Console prep (seo/gsc-geo-meta)
Shipped meta titles/descriptions (home + seven projects via optional `seo_title`/`seo_description`), sitemap `tmp-*` filter + project `lastmod`, `public/llms.txt`, Person+WebSite+SoftwareApplication JSON-LD, and empty `googleSiteVerification` hook in config. Build verified: sitemap lists `/` + 7 real projects only. Blocked on user: create GSC property, paste HTML-tag token, verify, submit `sitemap-index.xml`.

## 2026-09-21 � GSC HTML verification file
User chose HTML-file verification (not meta tag). Added `public/googled121980685bac5cf.html` from their Downloads file. Needs merge to main before Verify succeeds on piyushtater.com.

## 2026-09-21 — GSC verified + sitemap submitted
User confirmed Google Search Console ownership verified and sitemap submitted. SEO/GEO loop closed; indexing is on Google's timeline. Next user blockers remain phone test + LinkedIn launch items.

## 2026-11-12 — Four October projects added (content/october-projects)
User asked for new GitHub repos to add. Found four public repos created after the last site update (all Oct 2026 hiring proof-of-work builds): On-Brand, marketplace-listing-audit, brand-deal-inbox-triage, post-live-watch. Added all four as `status: paused` (user's call — not maintained), case studies drafted from each README, plus `public/llms.txt` lines. New shared tags: `rules-engine` (3 projects), `influencer-marketing` (2), `marketing` (2). Logos: Google Flow ignored automated clicks (no request ever left the page), so they were generated with Cursor's image tool using the Dunnly logo as style reference; saved as `assets/logo.jpg`. Build + graph pass; no new single-use tag warnings. Also committed project docs/memory notes; gitignored `tmp-*` placeholders, `Video references/`, `Project Logo/` (user's call). User reviewed preview and approved; merged as PR #30.

## 2026-11-22 — Weekend Enquiry Desk + demo video
User sent https://youtu.be/6vJJIkliQcA for the weekend project. Matched it to `weekend-enquiry-desk` (created 2026-11-20; oEmbed title "Weekend Enquiry Desk"). Added the case study as `status: live` with that YouTube URL, https://weekend-enquiry-desk.vercel.app (HTTP 200), and the GitHub repo. Reused tags `automation`, `agents`, `rules-engine`. No logo in the repo, so no cover image. `public/llms.txt` updated. Local Astro build is blocked by Windows Application Control on the compiler binding; Vercel check on PR #31 succeeded. Preview is behind Vercel login.

## 2026-11-22 — Weekend Enquiry Desk cover logo
User asked for a logo. Generated a cyan-on-black mark in the Dunnly/On-Brand house style (speech bubble with a gate, wordmark `weekend` plus block cursor) and set `cover_logo`. Repo still has no logo of its own.

## 2026-11-22 — On-Brand demo video
User sent https://youtu.be/EB35o_WIwq8 for On-Brand. Added `links.youtube` on the existing paused case study. No other content change.

## 2026-12-12 — Email open-tracking pixel
Added `GET /api/o/<id>.gif` plus `/api/o/<id>` and `/api/o?id=` as an Edge function in the same style as `api/chat.ts`. GET logs one `email_open` JSON line (sanitized id, UTC + IST, ua, ip, referer, country, Gmail/Yahoo/Apple 17/8 proxy hint) and returns a 42-byte transparent GIF89a with no-store headers. HEAD returns those headers and does not log. Optional `OPEN_WEBHOOK_URL` POSTs the event (~800ms) and errors are swallowed; unset by default. Pages and `/api/chat` unchanged. `bun test` and `bun run build` passed locally.
