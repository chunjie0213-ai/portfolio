# Agent 2: Code asset and project audit (read-only)

Repo: `/Users/chunjietan/Development/Active-Projects/portfolio/chunjie-portfolio`. Branch `feat/threejs-redesign`, a single commit `01c9fd9`. The only working-tree change is untracked `public/avatar/`, and it is not git-ignored.
I edited no repo files and did not open `.env.local`. All paths below are relative to the repo root. `cfg` = `src/data/portfolio.config.ts`.

Commands I ran (read-only):
- `npm test`: **15/15 pass**.
- `sips` and `mdls` to get media dimensions.
- Python + PIL on the avatar JPEGs. Scripts are in the scratchpad: `avdiff.py`, `avbg.py`, `sheet.py`, `crops.py`.

---

## 1. Schema, routes, existing features

### Data schema (cfg)
- **`ProjectRecord`** (cfg:69-98):
  - Identity and copy: `repoName`, `slug`, `title`, `shortLine`, `tier (1|2)`, `year`, `domain`, `role`, `highlightMetric`.
  - Presentation: `formFactor` (`yolo-hud|iphone-3d|web-portal|ai-chat|ml-predictor|cli-terminal`, cfg:9-15) and `ambientGlow`.
  - Stack: `primaryStack[]`, `strata[]`.
  - Media: `previewImage`, `secondaryImage?`, `demoVideoPath?`, `slides[]`.
  - Links: `repoUrl`, `liveUrl?`, `sandboxUrl?`.
  - Case study: `caseStudy`.
- **`ProjectCaseStudy`** (cfg:32-40): `overview`, `challenge`, `metricAnchor{value,decimals,prefix,suffix,label}`, `architecturePoints[{title,detail}]`, `architectureFlow[]` (5 nodes each), `tradeoffs` (a single string), `ownership`.
- **`ProjectMediaSlide`** union (cfg:42-67): `video{src,poster,caption}`, `image{src,caption}`, `yolo-hud{caption}`, `iphone-3d{caption}`, `mobile-pair{images[2],labels[2],caption}`.
- **Overrides** (cfg:100-114, 172-189):
  - `pinnedOrder` holds the 9 repo names.
  - `hiddenRepos` = `chunjie0213-ai`, `tarumt-timetable-privacy`.
  - `projects: {}`, so no overrides are active.
- **`resolvePortfolioProjects()`** (cfg:956-996):
  - Hides repos and merges overrides.
  - Sorts by pinned order.
  - `selectedWorks` = tier 1, sliced to 4. `archiveProjects` = tier 2.
- **Other exports:**
  - `CAPABILITY_STRATA` (cfg:875-936): 4 pillars, each with `technologies[{name, projectSlugs}]`.
  - `RECOGNITION_ITEMS` (cfg:938-954).
  - `isSandboxHost` / `getPrimaryExternalAction` (cfg:191-226).
- **`contributors.json`**: one entry per slug with `{repo, isSolo, badge?, mode: github-api|verified-team|snapshot-repo, contributors[{login, role?, isOwner?, avatarUrl, htmlUrl}]}`. The owner is always listed first, and there are no commit counts (the test enforces both).
- `src/data/README.md` **does not exist**; the root `README.md` is the only data doc.

### Routes (must stay compatible)
Defined in `src/App.tsx:182-195, 265-282` and `src/hooks/useRouter.tsx`.

| Path | Renders |
|---|---|
| `/` | Home |
| `/projects` and `/archive` (alias) | Project archive |
| `/about` | About page |
| `/work/:slug` | Case study for that slug |
| anything else | Client-side 404 |

**The 9 slugs, frozen by URL:** `mylawatan`, `hripcb-lab`, `mysumber`, `ecosec-constructguard`, `truebites`, `tarumt-chatbot`, `obesity-prediction`, `tarumt-library`, `homez-ecommerce`.

How routing works:
- `normalizePath` (useRouter.tsx:22-26) strips query strings, hashes and trailing slashes.
- Navigation uses `history.pushState` + `popstate`, with the hash passed to an after-route callback.
- "Next project" wraps around through `allProjects` (App.tsx:187-190).
- The tab title is set per route (App.tsx:197-209).
- SPA fallback:
  - `vercel.json` rewrites everything except `assets/ demos/ projects/ _vercel/ og-cover.png favicon.svg _redirects`.
  - `public/_redirects` = `/* /index.html 200`.
  - **`avatar/` is not in the rewrite exclusion and has no cache header.** Vercel normally serves real files before rewrites, but I could not confirm that here. Add `avatar/` and any future `models/`, `textures/`, `draco/` or `basis/` folders to both the negative lookahead and the immutable-cache headers.

### i18n
None. `index.html:2` sets `lang="en"`, and the codebase has no locale or translation code.

### Contact and profile fields (cfg:147-170)

| Field | Value |
|---|---|
| `name` | Tan Chun Jie |
| `headline` | Full-Stack & Applied AI Engineer |
| `internshipWindow` | 'Jun to Nov 2027' |
| `internshipWindowShort` | 'Jun - Nov 2027' |
| `internshipDuration` | '5-Month Internship (Jun to Nov 2027)' |
| `targetRoles` | 'Software Engineering, Full-Stack, Backend, or Applied AI' |
| `heroSummary`, `footerCta`, `aboutBio` | long copy |
| `locationLabel` | Kuala Lumpur, Malaysia |
| `timezone` / `gmtLabel` | Asia/Kuala_Lumpur / GMT+8 |
| `email` | chunjie0213@gmail.com |
| `phoneDisplay` / `phoneHref` / `phoneCopyValue` | +60 14-388 2368 |
| `githubUrl` / `githubHandle` | chunjie0213-ai |
| `linkedinUrl` | https://www.linkedin.com/in/tanchunjie-profile |

- There is no résumé link; the test (test.mjs:196-201) deliberately enforces its removal.
- **Recognition** (cfg:938-954):
  - Top Coders Malaysia 2026, TAR UMT Campus Champion: "1st Place … Advancing to National Grand Finals".
  - ImagineHack 2026 HILTI Track (ConstructGuard). No placement is stated.
  - BSE (Hons), TAR UMT, 2024-2027.

### Media referencing
- Absolute public paths are used throughout: `/projects/*.webp` and `/demos/*.mp4`.
- **Hard-coded outside the config:**
  - `HripcbYoloHud.tsx:109` (`hripcb-pcb-raw.webp`).
  - `MySumberIphoneShowcase.tsx:83-184`.
  - `CommandPalette.tsx:36-40, 244`.
  - `EngineeringArchive.tsx:35-37, 173`.
  - `useRouter.tsx:28-51`, a prefetch list that **omits `hripcb-pcb-yolo-real.webp`**.
- `RealScreenshotTabShowcase.tsx:20,45` plays `demoVideoPath` on cards.

### Features worth keeping (logic only)
| Feature | Location | Note |
|---|---|---|
| `@vercel/analytics` | App.tsx:3, 28-30, 294 | Off on localhost; `_vercel/` excluded from the rewrite (test.mjs:328) |
| Reduced-motion and touch detection | `hooks/useReducedMotionPreference.tsx:15-82` | OS media query + manual override saved as `localStorage 'cj-reduced-motion'` + touch detection + `html.reduced-motion` class. Ideal gate for the R3F `frameloop`, DPR and post-processing |
| Cmd/Ctrl+K palette | App.tsx:145-154; CommandPalette.tsx:58-124 | Search over title, repoName, domain, shortLine and stack; strata filter; arrow/Enter navigation; copy email or phone; mail, LinkedIn and GitHub actions; reduced-motion toggle; `role="dialog" aria-modal` (CommandPalette.tsx:145-147) |
| Lenis ↔ GSAP ticker sync and pause while overlays are open | App.tsx:82-142 | Only needed if DOM scroll stays |
| Canvas performance pattern | AmbientCanvas.tsx:36, 99, 133 | DPR capped at 2, pauses on `visibilitychange`, reduced-motion branch |
| SEO | index.html:6-34 | Title, description, canonical `https://tanchunjie.vercel.app/`, OG and Twitter 1200×630 `og-cover.png`. The OG card is a screenshot of the **old UI** and must be recaptured with `scripts/record-demos.mjs --og-url` |
| Mobile hardening | index.html:5; tested | `viewport-fit=cover`, `webkit-playsinline`, safe-area padding |
| `rel="noopener noreferrer"` release gate | test.mjs:286-308 | Applies to any `.tsx` |

---

## 2. Data inventory

### Media on disk vs references
Every referenced file exists; `npm test` passes and I checked each file by hand.

**Screenshots: 23 `.webp` files in `public/projects/`.**
- 1440×900: everything not listed below.
- 2880×1800: `homez-storefront.webp`.
- 780×1688: the four `mysumber-*` files.
- File sizes range from 51 KB to 232 KB.

**Demo videos: 7 `.mp4` files in `public/demos/`.**

| File | Resolution | Length | Size |
|---|---|---|---|
| `ecosec-constructguard.mp4` | 1440×900 | 5.5 s | 857 KB |
| `homez-ecommerce.mp4` | 1440×900 | 6.4 s | 1.09 MB |
| `hripcb-lab.mp4` | 1440×900 | 5.4 s | 302 KB |
| `mylawatan.mp4` | 1440×900 | 7.7 s | 1.75 MB |
| `mysumber.mp4` | 390×844 | 7.0 s | 93 KB |
| `obesity-prediction.mp4` | 1440×900 | 5.8 s | 462 KB |
| `truebites.mp4` | 1440×900 | 5.9 s | 392 KB |

**Other assets:**
- `og-cover.png`: 1200×630, 187 KB.
- `favicon.svg`.

**Referenced but missing:** none.

**On disk but referenced in a non-obvious way:**
- `hripcb-pcb-raw.webp` appears only in the HUD component and the prefetch list, not in cfg.
- `mylawatan.mp4` and `truebites.mp4` are used only through `demoVideoPath` (card hover) and are absent from `slides`.
- **None of the `public/avatar/*.jpeg` files are referenced anywhere in `src/`**, and the folder is untracked.

**No live or sandbox URL on any project.** As a result `getPrimaryExternalAction` (CaseStudyPage.tsx:416) always returns null, and only GitHub repo links ever show.

### Projects

All 9 have year `'2026'`, use `repoUrl = https://github.com/chunjie0213-ai/<repoName>`, and have no `liveUrl` or `sandboxUrl`.

| # | slug / repoName | Title | Tier | Role (cfg) | Stack (primaryStack) | Headline metric(s) and source text | Media |
|---|---|---|---|---|---|---|---|
| 1 | `mylawatan` / MyWisata-Malaysia-Tourism-Portal | MYLawatan | 1 | Team Lead · Vendor & Outlet Module Owner (cfg:237) | Next.js, TS, Supabase, Stripe, Playwright | "16 States" label "Multi-role Customer, Vendor & Event Staff RBAC coverage" (cfg:274-279); "~40ms round-trip latency" (cfg:306) | landing, events-live, vendor-overview, vendor-scanner webp; mylawatan.mp4 |
| 2 | `hripcb-lab` / HRIPCB-Preprocessing-Lab | HRIPCB Vision Lab | 1 | CV Pipeline Owner · Streamlit App (cfg:318) | Python, OpenCV, YOLOv8s, PyTorch, Streamlit | 0.9666 F1, 179 runs (cfg:319, 345-349); mAP@50-95 0.5235, PSNR 55.54 dB (cfg:362); imgsz 1024, conf .25, IoU .70, seed 42 (cfg:354) | pcb-raw (HUD), pcb-yolo-real (preview), streamlit; hripcb-lab.mp4; 5 real boxes at HripcbYoloHud.tsx:5-64 |
| 3 | `mysumber` / mySumber | mySumber | 1 | Dataset, Admin & Edge AI Owner (cfg:389) | Flutter, Dart, Supabase, Edge Functions, Groq | "14 States" label "Malaysian utility baseline datasets with zero client LLM keys" (cfg:422-427) | customer, usage, admin, inventory (mobile 780×1688); mysumber.mp4 (390×844) |
| 4 | `ecosec-constructguard` / EcoSec-ConstructGuard | ConstructGuard | 1 | Full-Stack Architect · ImagineHack 2026 (cfg:466) | React, FastAPI, Python, Tailwind, ApexCharts | URES 48.6, 0.6 Security / 0.4 Carbon (cfg:494-499; 48.6 is visible in the dashboard screenshot); 0.8×/0.5× vs 1.5×/2.0× multipliers (cfg:507); >150 req/10s, 300 threads (cfg:515); sub-50ms (cfg:526) | dashboard, view2; ecosec-constructguard.mp4 |
| 5 | `truebites` / TrueBites | TrueBites | 2 | AI Content Pipeline Owner (cfg:538) | React, Node/Express, Supabase PostGIS, Groq, Google Maps | **602 videos** (cfg:571; "Batch Results 602 videos processed" is visible in truebites-admin.webp); **302 venues** (cfg:587; "302 places waiting to be discovered" is visible in truebites-discovery.webp) | discovery, map, admin; truebites.mp4 |
| 6 | `tarumt-chatbot` / tarumt-ai-chatbot | TAR UMT AI Chatbot | 2 | Sole ML & Desktop Engineer (cfg:614) | Python, TF, Keras, TF-IDF, Tkinter | 93.10% 5-fold CV, 50 intents (cfg:615, 634-638); [256→128→64], dropout .5/.4/.3, label smoothing .1 (cfg:642-643); "sub-15ms" (cfg:655) | chatbot-desktop-ui only; **no video** |
| 7 | `obesity-prediction` / obesity-level-prediction | Obesity Risk Benchmark | 2 | ML Modeling & Streamlit App (cfg:678) | Python, RF, LightGBM, XGBoost, Streamlit | RF 87.23 / LGBM 86.52 / XGB 84.16 / DT 73.52 (cfg:719; test.mjs:258-267 says these are verified against app.py); 2,111 records (cfg:703); "~99%" (cfg:734) | lumina-ui, results-live; obesity-prediction.mp4 |
| 8 | `tarumt-library` / TARUMT-Library-System | TAR UMT Library Engine | 2 | Borrowing & Booking Owner (cfg:746) | Java 17, custom HashMap, LinkedList ADT, flat-file DAO | "O(1) ADT" (cfg:772-778); "thousands of records" (cfg:771); 14-day due date (cfg:790) | library-cli-real, library-borrows-real; **no video** |
| 9 | `homez-ecommerce` / homez-ecommerce | HomeZ Storefront | 2 | User Management Owner (cfg:813) | PHP 8, MySQL PDO, JS, Stripe, PHPMailer | "19 Tables" (cfg:842-846); reCAPTCHA, Stripe Embedded Checkout (cfg:838) | storefront (2880×1800), home; homez-ecommerce.mp4 |

Team sizes:
- From `ownership` text:
  - MYLawatan: 4-member FYP team.
  - TrueBites: 6-member team.
  - Obesity: 4-member team.
  - HomeZ: 5-member team.
  - Chatbot: solo.
- From `contributors.json` badges:
  - HRIPCB: 4 contributors.
  - mySumber: 4 contributors.
  - Library: 4-Member Team (`verified-team`).
  - ConstructGuard: "Team Repo", but only the owner is listed.

### Claims to flag
I am flagging these, not calling any of them fake. Each one needs the owner to confirm.

1. **Metric labels that don't match their numbers:**
   - MYLawatan "16 States" is labelled as "RBAC coverage" (cfg:276-278).
   - mySumber "14 States" is labelled as "… with zero client LLM keys" (cfg:425-426).
   - In both cases the number counts geographic states but the label describes an RBAC or security property. Split them into two facts.
2. **HRIPCB attribution:**
   - The `hripcb-streamlit.webp` dashboard shows "Total runs 179 · Combined runs 102 · Modules 4 · Best mAP50-95 **0.5239**". Its "Best combined result" is **TV + Top-hat + Black-hat by Module "Ng Chi Hao"**, i.e. a teammate.
   - cfg presents "0.9666 F1 · 179 Controlled Runs" as the headline (cfg:319, 349), while ownership is "Member 1 Gaussian + BBHE" (cfg:378).
   - The 179 runs are a team-wide count, and the owner's Gaussian mAP 0.5235 is below the team best of 0.5239. The numbers are internally consistent, but the redesign should credit the 179 runs to the team.
3. **HRIPCB PSNR:** 55.54 dB (cfg:362) means the Gaussian output is nearly identical to the raw image. A single seed of 42 (cfg:354) gives no variance estimate, so the F1 lift may be within run-to-run noise. This is my inference.
4. **Obesity "13 modifiable … habits"** (cfg:715): the `obesity-lumina-ui.webp` form shows Gender, Age and "Family history of overweight", which are not modifiable. Change the wording to "13 non-anthropometric features".
   - External knowledge to verify: the public UCI obesity dataset of 2,111 rows is reported to be about 77% SMOTE-synthetic.
5. **Unsourced performance numbers:**
   - MYLawatan "~40ms" (cfg:306).
   - ConstructGuard "sub-50ms" and "300-thread" (cfg:515, 526).
   - Chatbot "sub-15ms" (cfg:655).
   - Library "thousands of records" and "proved O(1)" (cfg:771, 801). Average-case O(1) is a property of hashing, not something the project proved.
   - Obesity "~99%" (cfg:734).
   - HomeZ "19 Tables" (cfg:845).
   - None of these is visible in a screenshot or test.
6. **"Live" wording for ConstructGuard** (cfg:468, 480, 485, 498): the stated trade-off says its state is "hydrated from scenario JSON" (cfg:526), which means simulated data.
7. **`CAPABILITY_STRATA` cross-links that the project records don't support.** The type comment claims "use this technology in production" (cfg:118). Mismatches:
   - Framer Motion → mylawatan, ecosec (cfg:887).
   - Tailwind → mylawatan, truebites (cfg:886).
   - Playwright → truebites (cfg:888).
   - RLS → mysumber, truebites (cfg:915).
   - PostGIS → mylawatan (cfg:916).
   - Edge Functions → mylawatan (cfg:917).
   - Custom HashMap/DAO → homez (cfg:918).
   - Whisper → mysumber (cfg:931).
8. **Profile vs the owner's stated goals:**
   - cfg says Jun-Nov 2027 (cfg:150-152). The owner's context says June to October 2027.
   - `targetRoles` excludes QA (cfg:153), and the test *forbids* "QA Automation" (test.mjs:209). Yet the brief says the owner is seeking QA internships. This is a deliberate past decision; confirm it.
9. **Naming:** the repo is `MyWisata-…` but the title is "MYLawatan".
   - TrueBites (React/Express/PostGIS, Melaka) and MYLawatan (Next.js) are separate records.
   - The owner's context says "TrueBites" was an earlier proposal name for the FYP, and the owner's MYLawatan "AI Content Processing" role matches TrueBites' role. Confirm the two are genuinely separate projects.
10. **Time-sensitive claim:** "Advancing to National Grand Finals" (cfg:942).
11. **HUD distortion:**
    - The source image is 2759×2154 (aspect ratio 1.28) according to HripcbYoloHud.tsx:6.
    - `hripcb-pcb-raw.webp` is 1440×900 (1.6) and is drawn with `object-fill`, which stretches it.
    - The comment at HripcbYoloHud.tsx:73-76 says the "exact 2759/2154 aspect" is kept, but the code doesn't do that.
    - The box percentages (e.g. cx 31.81) do not equal the YOLO values (0.3295), so the boxes were remapped. Re-verify box alignment against `hripcb-pcb-yolo-real.webp` before reusing them in 3D.
    - The HUD comment (HripcbYoloHud.tsx:5) says "predictions & ground-truth labels", which is ambiguous.
12. **Missing views:**
    - mySumber has no Worker-role screenshot, even though it is a "3-role" app.
    - HomeZ has no screenshot of the owner's module (auth / user management); both images show catalog or product pages.

---

## 3. 3D stage proposals per project
"Stated" = trade-off or limitation written in cfg. "Inferred" = my own engineering critique, not in the repo.

### 1. MYLawatan: the redemption gate
- **Core idea:** least-privilege, replay-proof QR redemption for pop-up event staff (cfg:272-273, 282-288).
- **Stage:**
  - A row of pop-up stalls under warm market lights. Real screenshots go on the stall screens: events-live, vendor-scanner, vendor-overview.
  - A signed QR pass travels the 5-node flow (cfg:298-304): Pre-Order → Signed Pass → @zxing Scanner → RLS Lock → Wallet Credit.
  - At the lock node a clamp closes. A second, identical pass (a replay) bounces off with a red shake.
  - The staff badge projects a light cone that lights **only its assigned stall**; neighbouring stalls stay dark.
  - Materials: matte timber, paper signage, emissive QR.
- **Strengths (cfg):** stall-scoped invite-token RBAC; PostgreSQL row locks + Stripe webhook idempotency; multi-outlet studio with 30-day analytics; Playwright/Vitest role-isolation and migration tests (cfg:282-296). Team lead of 4 (cfg:307).
- **Trade-offs, stated:** server-validated RLS over optimistic caching, accepting ~40ms for zero double-redemption (cfg:306).
- **Trade-offs, inferred:**
  - Row locks serialize gate traffic during rush peaks (hot-row contention).
  - Server-only validation needs connectivity at outdoor venues; there is no offline mode.
  - Invite-token expiry and revocation are not described.
  - Stripe webhooks can arrive out of order.
  - "Zero risk" is an absolute claim that depends on the lock scope being correct.
- **Content sufficiency:** rich.

### 2. HRIPCB Vision Lab: the frozen-detector bench
- **Core idea:** a controlled experiment. Freezing the detector isolates preprocessing as the only variable (cfg:343-344, 376-377).
- **Stage:**
  - A PCB slab textured with `hripcb-pcb-raw.webp`, with a luminance-derived normal map for raised copper.
  - A laser plane sweeps across it, reusing the cosine sweep at HripcbYoloHud.tsx:91-96, and reveals the **5 real Spurious_copper boxes** (conf 0.73-0.82, HripcbYoloHud.tsx:7-11).
  - The YOLOv8s "core" sits encased in ice or glass to show it is frozen, while filter plates (Gaussian k=5 σ=1.0) slide in front of the lens.
  - A ledger readout shows F1 0.9666 / mAP 0.5235 / PSNR 55.54 dB.
- **Strengths (cfg):** fixed protocol (imgsz 1024, conf .25, IoU .70, seed 42, untouched test split); Gaussian and BBHE sweeps; Streamlit app with batch ZIP, diffs and JSON telemetry (cfg:351-368).
- **Trade-offs, stated:** frozen weights instead of retraining per filter (cfg:376-377).
- **Trade-offs, inferred:**
  - The detector was trained on one image distribution, so filters that barely change the image (55.54 dB PSNR) are favoured.
  - With a single seed there are no confidence intervals.
  - Picking the best of 179 runs on validation data risks selection bias, unless the test split was reported once.
  - It covers a single dataset domain.
  - 179 is the team's run count.
- **Content sufficiency:** rich, but **no Gaussian-filtered output image exists on disk**, so don't show a fake "after" image.

### 3. mySumber: the key vault
- **Core idea:** keep LLM keys server-side; validate data before writing; three isolated roles (cfg:420-445).
- **Stage:**
  - A 3D phone using the 4 real 780×1688 screens and `mysumber.mp4`.
  - The phone sends out only an `alert_id` packet (cfg:431). The packet crosses a glass wall into a sealed Edge Function vault, where the Groq "key" stays locked.
  - A water-ripple shader on meter tiles marks leak anomalies.
  - CSV rows drop through a validation sieve: asset_tag uniqueness, foreign keys, IPv4/IPv6 checks (cfg:435). Bad rows bounce off.
- **Strengths (cfg):** server-side role check before the AI call; preview-before-write importer; national baseline variance (m³/kWh); role-isolated shell with widget and security regression tests.
- **Trade-offs, stated:** reference CSVs bundled read-only on the device; all writes go through Edge Functions (cfg:453-454).
- **Trade-offs, inferred:**
  - Bundled CSVs go stale and need an app release to update.
  - Groq rate limits, availability and cost.
  - An LLM "root cause" must stay advisory because it can hallucinate.
  - Edge Function cold starts.
  - "Smart Meter Telemetry" (cfg:447) is not shown to be real meter data rather than seeded data.
- **Content sufficiency:** good, but there is no Worker screen.

### 4. ConstructGuard: the night-shift site
- **Core idea:** one score that combines security risk with energy waste, plus remediation gated by context (cfg:491-517).
- **Stage:**
  - A construction-site server yard in hi-vis orange (matching the glow at cfg:469) with concrete and steel.
  - A day/night cycle drives the duty multipliers (0.8/0.5 → 1.5/2.0). Idle GPU nodes glow hotter at night.
  - A URES gauge at 48.6 is split 0.6 / 0.4.
  - Three physical gates: AUTO_EXECUTE (open), PENDING_APPROVAL (needs a Face ID tap), NEVER_AUTO (welded shut).
  - An HTTP flood appears as a particle storm throttled at >150 req/10s.
  - Real video and screenshot go on a site-office monitor.
- **Strengths (cfg):** URES weighting with grid carbon multipliers; duty-mode engine; 3-tier gate; FastAPI flood middleware.
- **Trade-offs, stated:** an in-memory state graph hydrated from scenario JSON for deterministic updates (cfg:525-526).
- **Trade-offs, inferred:**
  - The data is simulated, not from live cloud APIs.
  - In-memory state is lost on restart.
  - A per-process rate limiter breaks with multiple workers.
  - The 0.6/0.4 weights are hand-set, not calibrated.
  - The Face ID approval is likely mocked (hackathon scope).
  - Credit: cfg:527 says "Co-architected".
- **Content sufficiency:** good.

### 5. TrueBites: ghost pins that never land unreviewed
- **Core idea:** human-in-the-loop AI ingestion. LLM output never auto-publishes to the map (cfg:582-583, 601-602).
- **Stage:**
  - A Melaka relief map using the `truebites-map.webp` look.
  - A conveyor runs: video reel → waveform (Whisper) → JSON card (Groq) → admin stamp → pin.
  - Unreviewed drafts hover as translucent ghost pins and drop into place only after approval.
  - Counters show 602 processed and 302 venues; both numbers are visible in screenshots.
- **Strengths (cfg):** yt-dlp + Whisper + Groq worker; `pending_review` queue; PostGIS + Haversine + Directions ETA; secret-free CI (cfg:576-593).
- **Trade-offs, stated:** review latency accepted in exchange for verified coordinates.
- **Trade-offs, inferred:**
  - A single admin queue is a bottleneck.
  - yt-dlp breaks when platforms change, and downloading platform content raises terms-of-service questions.
  - Whisper accuracy on Manglish or Malay slang.
  - Haversine distance differs from road distance.
  - Google API quota and cost, and the need for key restrictions.
- **Content sufficiency:** rich.

### 6. TAR UMT AI Chatbot: the typo sieve and the 256→128→64 lattice
- **Core idea:** a small, offline, responsive intent classifier with typo repair (cfg:631-666).
- **Stage:**
  - A typed query (only the real Q&A from `chatbot-desktop-ui.webp`) passes through a difflib "sieve" that fixes the letters.
  - It shatters into n-gram shards (TF-IDF) and flows through a literal 3-layer neuron lattice (256/128/64) into 50 intent lockers, with softmax shown as bar heights.
  - A side panel shows the inference running off the UI thread.
- **Strengths (cfg):** model selection beat SVM and NB at 93.10% CV; regularization details; worker-thread inference; sole engineer.
- **Trade-offs, stated:** TF-IDF + MLP chosen over local LLMs for CPU-only offline use (cfg:665-666).
- **Trade-offs, inferred:**
  - Closed-world: no out-of-scope or confidence-threshold fallback is described.
  - Campus facts are hard-coded and go stale.
  - On a small hand-curated set, CV can be optimistic if paraphrases of the same template land in different folds.
  - Tkinter limits distribution.
- **Content sufficiency:** **thin.** One screenshot, no video, and no in-browser model, so do not simulate live answers.

### 7. Obesity Risk Benchmark: the honest tower
- **Core idea:** removing feature leakage, giving up vanity accuracy for actionable signal (cfg:705, 714-715, 733-734).
- **Stage:**
  - A translucent "~99% BMI" ghost tower dissolves away.
  - Four literal trees stand at heights of 87.23 / 86.52 / 84.16 / 73.52 (cfg:719).
  - An input console mirrors the Lumina form and shows real results through the recorded video only.
- **Strengths (cfg):** dropped Height, Weight and SMOKE; 4-model benchmark; serialized encoders and metadata in Streamlit.
- **Trade-offs, stated:** gave up the trivial ~99% (cfg:734).
- **Trade-offs, inferred:**
  - "Modifiable" is overstated (see flag 4).
  - The dataset may be largely synthetic.
  - Low-confidence outputs, e.g. "Confidence 51.2%" visible in `obesity-results-live.webp`, need clear messaging.
  - It needs a health disclaimer.
  - Contributor data lists only the owner for a 4-person team.
- **Content sufficiency:** adequate.

### 8. TAR UMT Library Engine: the hash shelf
- **Core idea:** data structures built from scratch, with layered boundary / controller / DAO (cfg:769-802).
- **Stage:**
  - A CRT terminal (the real CLI screenshots) in front of a literal bucket array of shelves.
  - Books hash into buckets; collisions hang as doubly-linked chains.
  - "Borrow" walks the chain and stamps a 14-day due date; overdue fines tick up.
- **Strengths (cfg):** generic ADTs with separate chaining; layered architecture; borrowing and fine engine.
- **Trade-offs, stated:** strict `hashCode`/`equals` invariants required (cfg:800-801).
- **Trade-offs, inferred:**
  - Binary `.dat` files: no concurrency or transactions, corruption risk, and serialization version drift.
  - Worst case is O(n) with poor hashes.
  - Load factor and resizing are not mentioned.
  - The scale claim is unverified.
- **Content sufficiency:** moderate. Two screenshots, no video.

### 9. HomeZ Storefront: three doors, one key each
- **Core idea:** secure authentication without a framework: prepared statements, tokenized password reset, 3-role session guards (cfg:840-859).
- **Stage:**
  - An appliance-store façade with three doors: Customer, Product Manager, Super Admin.
  - Each role key opens only its own door.
  - A reset-link envelope burns down on a timer to show the time-bound token.
  - A sealed SQL "mold" rejects an injection string.
  - The storefront video plays in the shop window.
- **Strengths (cfg):** PDO prepared statements everywhere listed; PHPMailer reset + reCAPTCHA; role isolation; 5-member team, owner of User Management.
- **Trade-offs, stated:** native PHP with no ORM, for zero-config LAMP deployment (cfg:868-869).
- **Trade-offs, inferred:** none of these is mentioned:
  - CSRF tokens.
  - `session_regenerate_id` on login.
  - Login and reset rate limiting.
  - Hashing of the reset token.
  - `password_hash`.

  There is also no live deployment.
- **Content sufficiency:** media exists, but **none of it shows the owner's own module.**

---

## 4. Avatar assets (`public/avatar/`, untracked)

The owner's brief calls the default image `image.jpeg`, but **on disk it is `avatar-idle.jpeg`**; there is no `image.jpeg`.

All 10 files are **1024×1024 JPEG**, 100-182 KB each. They share one figure: a chibi 3D character with glasses, a sage tee, white cargo shorts and a dark disc pedestal.

### Background
- From the top down to about y≈830 the background is a near-solid navy, **#0E1728** (14,23,40). In idle the red channel is about 14; in the other 9 frames it is about 9-10.
  - That gap is small, but a full-frame crossfade to or from idle would show a slight colour shift. Normalise the frames, or mask their edges.
- Below y≈830 a floor gradient brightens toward **#15273D** (21,39,61) at the bottom edge.
- **It is not cleanly keyable:**
  - Hair (37,39,45) sits within about 25 luma of the background.
  - The pedestal side (10,14,23) is *darker* than the background.
  - The glow cubes and particles are baked into the background.
- Options:
  - (a) Show each frame as a square plane, with a radial alpha falloff into a scene clear colour that matches the background. Recommended.
  - (b) Cut out alpha mattes offline with a segmentation tool (the glyphs will be lost or partly kept).

### Framing
- The pedestal is **never cut off**: its rim ends at y≈947-990, leaving 34-77 px of margin.
- The pedestal is centred at x≈511. The head top is at y≈76.

### Alignment
I measured it rather than guessing. Using PIL, I searched integer shifts of ±12 px over the pedestal and legs region. **Every frame's best shift is (0,0)**, so the pedestal and base are pixel-locked across all 10.

Mean absolute difference vs idle (0-255):
- Pedestal: about 2.5-3.1 for 7 frames. Surprised is 10.8 and wireframe is 10.7.
- Legs: about 3-5. Surprised is 37.5 because the character is jumping.
- **Idle vs wireframe, left (un-wired) half of the body: 4.3**, i.e. effectively identical. The right half is the wire mesh (face diff 28.3).
- So idle and wireframe **are pixel-aligned**, and a left→right mask sweep that reveals the wireframe will look seamless.

### Per frame
| File | Content | Quality and issues | Best FSM role |
|---|---|---|---|
| avatar-idle | Arms crossed, calm smile | Clean; the master frame | **IDLE** (default) |
| avatar-wireframe | Same pose, right half a cyan wire mesh dissolving into particles | Strong; aligned to idle | **BOOT / "engineering reveal"**; also hover over code-heavy content |
| avatar-welcome | Waving, open smile, gold and cyan stars | Good; gold glyphs | **GREET** (first visit, hero) |
| avatar-thinking | Hand on chin, wire "?" | Good | **THINK** (palette open / search typing / trade-off hover) |
| avatar-presenting | Open palm under a holographic dashboard card | Good; the hand is near the right edge of the glyph zone | **PRESENT** (project stage open) |
| avatar-celebrate | Peace sign, eyes closed laughing, confetti | Good | **CELEBRATE** (copy email / contact success) |
| avatar-coding | Holographic keyboard + code rings orbiting the body | Busy: rings overlap the torso, bbox x138-881. The fake code text is AI-garbled up close | **CODE** (skills / stack section). Optional |
| avatar-coffee | Holding a mug with glowing steam | Clean, calm | **AFK** (idle timeout) |
| avatar-headphones | Headphones, eyes closed, sound rings, notes | Good, **but the repo has no audio feature** (no audio or sound code in `src`) | **SOUND_ON**, only if sound is added; otherwise drop |
| avatar-surprised | Mid-jump, "O" mouth, sparkles | Feet off the pedestal and the shadow differs, so a crossfade ghosts the legs | **SURPRISED** easter egg (click streak), using a hard cut |

**Curated subset:**
- Core 6: idle, wireframe, welcome, thinking, presenting, celebrate.
- Optional 2: coffee (AFK) and surprised (easter egg).
- Drop: headphones unless audio ships; coding (noisy, and garbled text up close), or keep it for one section only.

### State machine
Priority, highest first: ROUTE (project) > OVERLAY (palette) > TRANSIENT (celebrate, surprised) > SECTION > AFK > IDLE.

Shared timing rules:
- Minimum dwell 400 ms.
- Hover debounce 300 ms.
- Transient states return to the previous persistent state.

| State | Enter trigger | Exit | Transition shader |
|---|---|---|---|
| BOOT | Scene assets ready (first load) | Auto after about 1.2 s → GREET or IDLE | wireframe → idle: left-to-right mask sweep with a cyan emissive edge and noise dissolve (uses the alignment) |
| GREET | First visit to `/` this session (sessionStorage) | 2.5 s → IDLE | Upper-body masked dissolve (y < 770), with the pedestal held static |
| IDLE | Default | — | — |
| THINK | Palette opens / search input focused | Palette closes | Upper-body dither dissolve, 200 ms |
| PRESENT | `/work/:slug` entered, or project card hover ≥ 600 ms | Route leaves / hover ends | Holographic scanline wipe, top → bottom |
| CODE | Skills / capabilities section enters the viewport | Section leaves | Same as PRESENT |
| CELEBRATE | Copy-email or copy-phone success; contact link click | 2 s → previous state | Quick 150 ms dissolve + confetti particles in 3D |
| SURPRISED | ≥5 clicks on the avatar within 2 s (10 s cooldown) | 1.2 s → CELEBRATE or IDLE | Hard cut + squash-and-stretch of the plane (avoids ghosting the legs) |
| AFK | 30-45 s with no input while the tab is visible | Any pointer, key or scroll input | Slow 600 ms crossfade |
| SOUND_ON (optional) | Sound toggle on | Toggle off | Ring-pulse radial wipe |

- **Reduced motion:** skip BOOT and every shader. Swap frames with a ≤120 ms opacity fade, or a static idle.
- **Memory:** load lazily. Ten 1024² RGBA textures are about 40 MB of VRAM uncompressed, so convert to WebP/AVIF for the network and KTX2 for the GPU, and preload only idle + wireframe.

---

## 5. Logic worth reusing (not UI)

1. **`portfolio.config.ts` in full.**
   - Types, data, `resolvePortfolioProjects`, `isSandboxHost`, `getPrimaryExternalAction`.
   - Keep the file path and its formatting: the tests parse the source text, for example splitting on `\n  {\n    repoName:` at test.mjs:172.
2. **`contributors.json`.**
3. **Router** (`useRouter.tsx`).
   - Keep: `normalizePath`, pushState/popstate, hash callback, and the `/archive` alias plus the 404 fallback from App.tsx.
   - Change: derive the prefetch list from config instead of the hard-coded array, which is already missing a file.
   - Possible next step: per-route meta or prerendering for per-project OG tags, which the SPA can't do today.
4. **`useReducedMotionPreference.tsx`.** Use it as the single source of truth for R3F `frameloop`, `dpr` and effects.
5. **Command palette.** Reuse the filter, keyboard model and contact actions (CommandPalette.tsx:58-139), and the Cmd+K binding (App.tsx:145-154).
6. **Analytics gate** (App.tsx:28-30) **and the tab-title sync** (App.tsx:197-209).
7. **Canvas performance patterns** from AmbientCanvas: DPR cap 2, visibility pause.
8. **HUD sweep maths and the real YOLO box data** (HripcbYoloHud.tsx:5-64, 91-96). Re-verify the boxes first.
9. **SEO head** (index.html) and `scripts/record-demos.mjs`, the Playwright OG capture to rerun after the redesign.
10. **Test harness** (`node:test`, no extra deps).
    - Data and deploy tests to keep: lines 34-40, 79-111, 113-134, 136-169, 171-193, 195-215 (data part), 223-246 (data part), 258-267, 286-308, 310-339.
    - **These will break when the old UI is deleted, because they read component files:**
      - 8-16, 42-77 (`combinedSource` includes the HUD and iPhone files).
      - 217-220 (CurtainFooter, CommandPalette).
      - 225-227 (ContributorsBadge).
      - 248-256 (Lottie JSON).
      - 269-284 (three video components).
    - Rewrite these against the new components rather than deleting the checks.

**Discard:** Lottie assets, the Framer page veil, the Lenis setup (unless DOM scroll remains), and all of `components/*`.
