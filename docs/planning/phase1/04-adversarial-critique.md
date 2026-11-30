# Agent 4: Creative Director and red-team critique (Phase 1, read-only)

Single-agent review. Inputs: agent1-research.md, agent2-audit.md and agent3-architecture.md, all read in full. I also viewed 5 poses myself (idle, wireframe, headphones, coding, presenting), grepped the current font stack (Inter + Plus Jakarta Sans + JetBrains Mono, loaded from Google Fonts in index.html) and read the 9 `ambientGlow` values in the config. I edited no repo files and did not open `.env.local`.

What I saw in the assets, which drives most of the decisions below:
- **Cyan glow is baked into every pose**: wire cubes, dots and hologram UI. Bloom, a particle halo or 3D cubes on top would double it, giving "glow everywhere" by construction.
- **The coding pose contains AI-garbled pseudo-code** that is readable at 1024 px ("private void battlsomtse.programin…"). A technical interviewer who zooms in sees an AI tell straight away.
- **The wireframe pose is a fixed half-and-half composition.** The seam runs down the face centreline. The right half is wire, plus debris out to x≈780 px. The left half matches idle (diff 4.3).
- The `ambientGlow` values are emerald ×6, orange, sky and indigo: a rainbow of project tints that works against the idea of one owned accent.

---

## 1. Kill list (one line each)

### Agent 3 (architecture)
| Proposal | Verdict | Why |
|---|---|---|
| Postprocessing composer: Bloom + ChromaticAberration + Vignette/Noise + Glitch | **KILL** | The glow is already baked into the JPEGs, so bloom blows out the cyan and breaks the "no glow everywhere" rule. Dropping it removes `postprocessing` + `@react-three/postprocessing` (~40–60 KB gz est.) and the `three <0.188` peer-pin trap, and it frees iOS render-target memory. |
| S2 particle halo, 12k/4k/1k points | **KILL** | It doubles the baked particles, it is decorative motion, and it is fill-rate bound on phones. |
| S3 infinite grid floor | **KILL** | It is the Tron-grid cliché, and it seams against the baked floor gradient below y≈830 in every pose. |
| S4 screen shader: scanlines + hover RGB split on real screenshots | **KILL** | It degrades the only evidence we have (real screenshots). Evidence is shown clean, always. |
| S5 glitch route transition | **KILL** | It is a second transition vocabulary. Keep one: the seam/dissolve. |
| 60-unit corridor with continuous scroll-coupled camera (anchor LUT + CatmullRom eye and look curves) | **REDUCE** | A camera moving behind text while you read is "3D wallpaper" and vestibular motion. Replace it with held shots: an IntersectionObserver picks the station, and a damped move happens between sections. Less code, and no LUT or anchor re-measure on language switch. |
| `archive` station, orbit of all 9 cards | **KILL** | It is a card carousel in 3D. The DOM index is faster and is already the canonical view. |
| `swell` patch (1.1 s detuned saws) on every route change | **REDUCE** | It becomes tiring by the third navigation. Keep tick, thump and chime; swell only on opening a project. |
| `coding` as the base pose for `stack` | **KILL** | It shows garbled AI code to technical interviewers. |
| Per-project `ambientGlow` tints | **KILL in UI** | One accent only. Leave the config field in place (the tests parse it) but do not render it. |

### Agent 1 (research)
| Proposal | Verdict | Why |
|---|---|---|
| #5 particle "decompile" into a project | **KILL** | 4–6 days of work. It needs an alpha matte, otherwise the navy background pixels scatter too. It is an effect for its own sake, and the riskiest item for iOS stability. |
| #4 Spiral/helix ↔ index with FLIP camera–CSS sync | **KILL** | 3–4 days to produce "cards in a circle". The fast index already meets the 10 s rule; hovering a row should change the *stage*, not move cards around. |
| #3 always-visible live FPS / draw-call HUD | **REDUCE** | "fps 31" on a recruiter's 2019 laptop advertises the weak spot. Make engine stats an opt-in ⌘K toggle (off by default). The quality, motion and sound controls stay. |
| Cursor-following label "render: wireframe · 2 draw calls · 60 fps" | **KILL** unless the values come live from `renderer.info` | A hard-coded "60 fps" is a fabricated metric. |
| Depth Anything V2 depth maps + UV parallax | **KILL** | It warps the baked cubes and particles, the 1–2 % clamp buys almost nothing, and it adds Python ML tooling and generated assets that need owner consent. |
| JFA SDF of the alpha mask; separate contact-shadow layer | **KILL (moot)** | Both need a matte that we are not making in the MVP, and the pedestal shadow is already baked. |
| "Enter with sound / without sound" gate | **KILL** | Any gate costs time against the 10 s rule. The muted toggle in the top bar is enough. |
| Lenis | **KILL** | See conflict (a). |
| `@react-three/a11y` | **KILL** | R3F 9 compatibility is unverified (agent 1 says so). Use DOM mirrors instead. |

### Agent 2 (stage concepts): every stage cut to ONE bespoke event
- **MYLawatan**: the row of market stalls under warm lights plus a light cone per badge becomes 3 sub-scenes. Keep only the replay-bounce at the lock.
- **mySumber**: the CSV sieve + water-ripple shader + vault is three ideas. Keep the vault.
- **ConstructGuard**: the day/night cycle + HTTP particle storm + 3 gates + gauge is too much. Keep the 3 gates plus the evidenced 48.6.
- **Chatbot**: n-gram "shatter" + lattice + 50 lockers + thread panel. Keep a 3-bar lattice into one slot.
- **TrueBites**: the Melaka relief map with a conveyor. Keep ghost pins on a flat map plane.
- **HomeZ**: the burning envelope + SQL "mold" + doors. Keep the doors.
- **HRIPCB**: drop the Igloo "ice-encased core" homage. A glass case labelled *frozen weights* says the same thing.
- **SURPRISED** (5-click easter egg) and the **AFK coffee** pose: stretch only.

### Recruiter-speed risks (apply everywhere)
- No boot sequence may delay the name, project index, stack or contact. Content never waits on WebGL.
- On a route change, the DOM content renders at once and the camera catches up.
- No count-up numbers. Animating 0 → 87.23 is a cliché and briefly shows false values.

---

## 2. Conflicts settled

**(a) Lenis vs native scroll → native scroll; drop Lenis, gsap and lottie.**
- Camera smoothing already comes from `maath` damping, so Lenis would add a second smoothing layer and make input feel laggy.
- iOS momentum and the URL-bar behaviour stay correct with native scroll.
- Removing them saves about 90 KB gz combined (agent 3's estimate), which is what makes the ≤170 KB initial budget reachable.
- Lenis's a11y argument ("it wraps native scroll") does not apply when we do not need smooth scroll at all.
- Keep `framer-motion` only for DOM UI (palette, route presence).

**(b) 9 bespoke stages vs 6 form-factor components → one Stage Kit plus one signature prop per project.**
- The kit, shared by all 9:
  - a plinth;
  - a clean screen plane for the real `previewImage`/video at the correct aspect;
  - the **flow rail**, built from `architectureFlow`. Every project has exactly 5 nodes, so this is free, data-driven and unique per project.
- On top of the kit, each project gets one bespoke "guard moment" prop or event, built from **primitives only** (boxes, planes, lines, text sprites rendered from DOM strings). No GLTF, no Blender, no generated models.
- `formFactor` only picks the screen frame: phone, browser, terminal or HUD.
- Cost per signature prop is about 0.5–1 day. Tier 1 (4 projects) gets its prop in the MVP. Tier 2 (5 projects) ships kit-only first and gets its prop as stretch.
- "One project, one world" comes from *the flow plus the one thing that can go wrong in it*. Unique set dressing is not needed.

**(c) Offline alpha matte + depth maps vs a background-matched plane → background-matched plane, for good.**
- Make the plane diegetic: the avatar lives in a **vitrine**, a lit display case whose back wall *is* the navy of the JPEG.
- The feather edge becomes the glass edge, and the scene clear colour plus a vertical fog gradient match the measured #0E1728 → #15273D.
- The design consequence is a hard rule: **no 3D geometry passes in front of or behind the avatar plane**. Stages sit beside the vitrine, never around it.
- Normalise idle's red channel (14) toward the other frames' (9–10) in the shader by a constant offset. This is a uniform tweak, not a new asset.
- Mattes and depth maps are out of scope. Mattes come back only if the owner consents to the tooling and the derived assets, and only for a concrete need, which nothing in the locked direction has.

**(d) Poses: keep 7 in the MVP.**
- **MVP 7:**
  - `idle` (master);
  - `wireframe` (seam);
  - `welcome` (first visit);
  - `presenting` (project focus);
  - `thinking` (palette open / search);
  - `celebrate` (copy email or phone, contact click);
  - `headphones` (sound on). The owner asked for this link, and it is an honest state indicator, so it stays.
- **Stretch:** `coffee` (AFK at 30 s) and `surprised` (hard cut, because the legs leave the pedestal).
- **Drop:** `coding`, for the garbled code text.
- Sound-on priority: headphones replace the base pose only while the lobby or contact is the station. `presenting` wins on a project. The FSM guard `wireframe ⇔ pose==='idle'` stays.

**(e) Making the X-ray convincing when only the right half is wired → "The Seam", not a cursor lens.**
- A free radial lens is broken over the left half (it reveals nothing), so it would read as a bug.
- Instead, use the asset's own composition, a seam down the face centreline:
  - **Boot:** the first canvas frame shows the wireframe pose (half rendered). Over about 900 ms an amber hairline sweeps from the centreline to the right edge (UV x 0.5 → 0.78, past the debris) and leaves idle behind it. This is "render complete". It never blocks the DOM.
  - **Hover intent** (pointer over the vitrine, or over any project row) reopens the seam. Revealed width = damped uniform, from 0.5 to `0.5 + 0.28·intent`. Pointer **Y** moves a thin scan band *within* the revealed area. It is interruptible because it is a damped value.
  - **The mask is clamped to x ≥ 0.5 in the shader**, so nothing can be "revealed" where the art is identical.
  - **Touch:** press and hold the vitrine. **Reduced motion:** show the wireframe frame statically on About (the image is already a split), and no sweep anywhere.
- The amber beam is the visitor's attention; the cyan wire is the engine. That split gives the accent its meaning (see §4).

**(f) DOM-first vs canvas-first → DOM-first.**
- The LCP element is the DOM `<h1>` or the preloaded idle `<img>`, never the canvas.
- The canvas mounts on idle callback for non-static tiers and fades in over the `<img>` at the same rect.
- Static tier, no-WebGL and context-lost states all show the same page minus the vitrine motion.
- Prerendering through `react-dom/server` (already a dependency, so no new tooling) is Phase 4. The MVP keeps the SPA plus a meaningful `<noscript>` block with name, role, email and GitHub.

---

## 3. Honesty policy for shaky claims

Three tiers decide *where* a claim may appear. Giant type and 3D are reserved for evidence.

| Tier | Rule | Claims |
|---|---|---|
| **A: evidenced** (visible in a screenshot or test-verified) | May be giant / in 3D | TrueBites **602** videos and **302** venues (screenshots); ConstructGuard URES **48.6** (screenshot); Obesity **87.23 / 86.52 / 84.16 / 73.52** (test vs app.py); HRIPCB the 5 real boxes (after re-verifying alignment and fixing the 1.28 aspect stretch) |
| **B: owner-stated, unsourced** | DOM body text only, never on a stage, and only after the owner confirms | HRIPCB F1 0.9666 (whose run?) and 179 runs (shown as "team: 179 runs"); Chatbot 93.10 % CV; MYLawatan ~40 ms; ConstructGuard sub-50 ms / 300 threads / >150 req/10 s; Chatbot sub-15 ms; HomeZ 19 tables; Library "thousands of records" → reword to "average-case O(1) lookups (separate chaining)" |
| **C: inconsistent or contradicted** | **Hidden** until fixed | "16 States" / "14 States" labelled as RBAC or keys (split them into two facts, or drop); Obesity "13 modifiable habits" (→ "13 non-anthropometric features"); ConstructGuard "Live" (→ "scenario-driven"; no LIVE pulse anywhere); the Obesity "~99 %" ghost tower appears only as "leaky BMI baseline", with no number unless confirmed |

Structural fixes that need no owner input:
- Derive the stack map from each project's `primaryStack` rather than the hand-written `CAPABILITY_STRATA` cross-links. That removes all 8 mismatches by construction.
- Stop rendering `ambientGlow`.

Needs the owner:
- the internship window (cfg says Jun–Nov, context says Jun–Oct);
- QA Automation, which the test forbids but the context lists as a target role;
- whether MYLawatan and TrueBites are genuinely separate projects;
- the current status of "Advancing to National Grand Finals" (today is 2026-11-30).

Editing the config text has to respect the tests that parse it.

---

## 4. Locked direction: **HALF-RENDERED** (半渲染)

**Narrative.**
- **First 10 seconds:** the page arrives as text. "Tan Chun Jie" sits in very large type, with the role line, a numbered index of 9 projects, the stack and the email, all real DOM from frame 1. On the right, in a lit vitrine, the figure stands *half-rendered*: one side toy, one side wire. A single amber seam sweeps across him and the render completes. That is the only motion that plays unasked.
- **While exploring:** scrolling is native. Each section is a held shot with one protagonist: the figure for the lobby, the project index type for Work, the stack table for Stack, the email address for Contact. Hovering a project row reopens the seam, so the engine shows through the toy, and his pose turns to *presenting*.
- **Opening a project:** the DOM case study appears instantly. Over about 700 ms the camera leaves the vitrine, which now sits small at the edge (extreme scale contrast). It settles on that project's stage: a plinth, the real screenshot, and the 5-node flow rail with the one guard moment that the project exists to prevent. That moment plays once, then holds.

**Accent: Solder Amber `#FF8A3D`.**
- Its hue (~24°) is the complement of the navy base (~219°).
- Contrast on #0E1728 is **7.6 : 1**, which passes AA for body text and AAA for large text.
- It echoes the gold stars in `welcome`.
- It deliberately avoids the navy + cyan "AI hologram" cliché and any purple/blue gradient.
- **Colour roles:**
  - Amber = the visitor's attention: seam, focus ring, active row, links, the guard-moment flash.
  - Cyan exists **only inside the avatar art and the revealed wire**, never in DOM chrome.
  - Text #E8ECF2 on navy. Secondary text #8A96AB (≈6.0 : 1).
  - No gradients other than the measured background fog.

**Typography.**
- **Mona Sans** (variable wdth 75–125, wght 200–900, OFL) for display and body. Use the wide/heavy cut for the giant name and metrics and the normal width for body.
  - [verify Google Fonts availability; otherwise self-host the woff2 from the official release, which needs a download and therefore consent].
  - Fallback if rejected: **Inter Tight** for display + Inter for body.
- **JetBrains Mono** (already loaded) for flow nodes, stack tags and metadata.
- This drops Plus Jakarta Sans, going from 3 families to 2.
- Tabular figures for metrics.
- **CJK:** system stack `PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans CJK SC, Source Han Sans SC`. Weight 600 for display (no synthetic bold), `letter-spacing: 0`, line-height +0.1, `line-break: strict`. No CJK webfont.

**Signature moves that survive (4).**
1. **The Seam**: the boot render plus the hover X-ray (see §2e).
2. **Pose FSM as feedback voice**, with 7 poses. `celebrate` is the "email copied" confirmation and `thinking` mirrors ⌘K.
3. **Guard-moment stages**: Stage Kit + flow rail + one bespoke event per project.
4. **Control surface**: ⌘K with Quick view (unmounts the 3D), Language EN/中文, Sound (→ headphones), Reduced motion, Quality auto/high/low, Copy email, and optionally engine stats (off by default).

**Motion grammar.**
- **Durations:**
  - press/hover 120 ms;
  - UI enter 220 ms, exits at 0.7× duration;
  - pose dissolve 450 ms;
  - seam boot 900 ms, seam hover damp ~350 ms;
  - camera ≤ 700 ms perceived (maath smoothTime ≈ 0.25–0.3);
  - guard moment ≤ 1.6 s, plays once.
- **Easing:**
  - DOM enter `cubic-bezier(0.22,1,0.36,1)`, exit `cubic-bezier(0.4,0,1,1)`.
  - All 3D values use critically damped `damp`, so every animation is interruptible mid-flight.
- **Never animates:**
  - body copy, project titles, metric values (no count-ups), the email address and nav;
  - scroll position (no smooth scroll or hijack);
  - content reveals: nothing is scroll-revealed; everything is present on load;
  - layout (CLS 0);
  - no infinite loops except a ≤0.4 % "breathing" on the figure, lobby only, paused offscreen.
- **Reduced motion:** every move becomes a ≤150 ms opacity cut, the seam is a static split, and `frameloop='demand'`.

**Per-project stage briefs.** All use the kit: plinth + clean screen + 5-node flow rail from `architectureFlow`. All props are primitives.

| # | Project | Brief |
|---|---|---|
| 1 | MYLawatan | **The Gate.** A QR pass rides the rail to the RLS-lock node; an identical replayed pass bounces off with an amber flash. Screen: vendor-scanner. |
| 2 | HRIPCB | **The Bench.** The raw PCB slab at its true 2759:2154 aspect; a sweep line reveals the 5 real boxes; the detector sits in a glass case labelled *frozen weights*. No fake "after" image. |
| 3 | mySumber | **The Vault.** A phone (real 780×1688 screens) sends only an `alert_id` token through a glass wall into a sealed function box; the key never moves. |
| 4 | ConstructGuard | **Three Gates.** Auto (open), Approval (ajar), Never-auto (welded shut); the screenshot's 48.6 on a dial; a small "scenario data" tag. |
| 5 | TrueBites | **Ghost Pins.** Translucent pins hover over a flat map plane and drop only when an "approved" stamp lands; 602 / 302 counters from the screenshots. |
| 6 | TAR UMT Chatbot | **The Sieve.** The real query from the screenshot passes three bars (256 / 128 / 64) into one of 50 slots; no simulated live answers. |
| 7 | Obesity | **Honest Tower.** A ghost "leaky BMI baseline" tower dissolves, leaving four bars at 87.23 / 86.52 / 84.16 / 73.52. |
| 8 | Library | **Hash Shelf.** A row of bucket shelves, one collision chain, a 14-day stamp; the CRT frame holds the real CLI screenshot. |
| 9 | HomeZ | **Three Doors.** Three doors (Customer / Product Manager / Super Admin), one key each; the storefront video in the window. Flag: no screenshot of the owner's own module exists. |

---

## 5. Phased roadmap. Every phase is shippable and passes typecheck → unit → build → e2e.

| Phase | Ships | Cut line / exit |
|---|---|---|
| **0. Spike** (0.5–1 day) | Agent 3's spike *without* postprocessing: Canvas + avatar material (dissolve + seam) + LRU + `tsc` + `vite build` | Go/no-go: lazy chunk ≤ 300 KB gz, clean console, iPhone memory OK. If no-go, Phase 1 still ships as a complete site. |
| **1. MVP-A: DOM shell** | New information architecture and type, Solder Amber tokens, honesty pass (tiers A/B/C), stack map derived from `primaryStack`, EN/ZH i18n, ⌘K + Quick view, sound toggle + synth (tick/thump/chime), `<img>` pose FSM with CSS crossfades (7 poses), lenis/gsap/lottie removed, tests rewritten, `vercel.json` `avatar/` exclusion + cache header | **A complete, shippable portfolio with zero WebGL.** Initial JS ≤ 170 KB. |
| **2. MVP-B: The Seam** | Persistent canvas, vitrine plane, avatar shader (dissolve + seam + feather + red-channel normalise), tier detection, PerformanceMonitor, context-loss guards, boot sweep, hover seam, held-shot camera (lobby, work, contact) | No composer and no particles. Context-loss e2e passes. |
| **3. Stages** | Stage Kit + flow rail for all 9; signature props for the 4 tier-1 projects; route camera moves; mount ±1 and dispose | Tier-2 projects are kit-only. This is the **MVP finish line.** |
| **4. Stretch** | Tier-2 signature props; `coffee` and `surprised`; prerender with `react-dom/server`; per-route OG; OG recapture; engine-stats toggle; WebP/640 px variants (with consent) | Any subset can be dropped. |
| **Never** | Bloom/CA/glitch composer, particle decompile, depth parallax, helix/orbit, grid floor, particle halo, Lenis, a sound gate | — |

---

## 6. Owner decisions needed before coding (5)

1. **Internship window and roles:** Jun–Nov 2027 (config) or Jun–Oct 2027 (your context)? Should "QA Automation" be added to the target roles? The current test forbids it.
2. **Shaky claims:** approve the A/B/C policy. Then, per item: confirm or fix "16/14 States"; say whose F1 0.9666 is (and credit the 179 runs to the team); keep the ~40 ms / sub-50 ms / sub-15 ms / 300-thread / 19-table numbers with a source, or remove them; confirm ConstructGuard "Live" → "scenario-driven".
3. **Direction:** approve HALF-RENDERED with Solder Amber #FF8A3D, or keep cyan as the accent. Cyan matches the baked art but reads as the generic "AI hologram" look.
4. **Tooling and asset consent:** may we (a) self-host Mona Sans woff2 if it is not on Google Fonts, and (b) generate WebP/640 px pose variants with `sharp`/`cwebp`? Alpha mattes and depth maps are dropped unless you want them.
5. **Content facts:** Are MYLawatan and TrueBites genuinely separate projects? What is the current status of "Advancing to National Grand Finals"? Should a CV download return? The test currently enforces its removal, and recruiters expect one.
