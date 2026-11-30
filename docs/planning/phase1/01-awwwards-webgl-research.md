# Agent 1 — Frontier WebGL portfolio research (Phase 1, read-only)

Scope: 2024–2026 award / showcase 3D portfolios, engineering practice for a 2D-pose avatar inside an R3F scene, anti-patterns, and 5 signature-move proposals.
Method: WebSearch + WebFetch of Awwwards site pages, the three.js forum, official docs, and `curl` of each live site's HTML (checked 2026-11-30) to see what a crawler or screen reader actually receives.
Honesty notes:
- Codrops (tympanus.net) returned HTTP 403 (Cloudflare) to both WebFetch and curl, so I **could not read** its case studies (for example Bruno Simon's "Self Doubt…" article). Nothing below is sourced from Codrops.
- The three.js docs pages are JS-rendered and came back empty. Where I give `CatmullRomCurve3` or maath details, they are **from my own knowledge and marked as such**.
- I did not run any site in a browser or measure FPS. "Observable handling" means what the Awwwards page or the served HTML shows.

---

## 1. Current award / showcase sites (10, plus 1 older reference)

The Awwwards scores come from each `awwwards.com/sites/...` page. The pattern across them is the most useful data point: **Accessibility is the lowest or joint-lowest Dev Award sub-score on almost every 3D site** (6.2–7.6), while Animations and WPO sit at 8–9.6.

| # | Site | Award (verified on Awwwards page) | Core 3D idea | One principle worth stealing | Observable perf / a11y handling |
|---|---|---|---|---|---|
| 1 | **Bruno Simon** — https://bruno-simon.com ([award page](https://www.awwwards.com/sites/brunos-portfolio), [case study](https://www.awwwards.com/brunos-portfolio-case-study.html), [repo](https://github.com/brunosimon/folio-2025)) | SOTD 21 Jan 2026, 8.11. Dev 7.65 (A11y 6.6, WPO 8.2). The listing page also shows "SOTM Jan 2026" (not confirmed on the site page) | Drivable toy island, Three.js + TSL (WebGL/WebGPU), Rapier physics, Howler audio | **The control panel is part of the experience**: an Options panel with Audio, Quality "Low", a Renderer switch ("WebGPU" / "Best for performance"), "I'm stuck! → Respawn", and a control map per input device (mouse, keyboard, touch, gamepad). | The UI is real DOM text (about 3.1 KB of readable text in the HTML), not canvas text. Mobile gets an automatic lower preset: no water blur or DOF, smaller shadow map. KTX2 ETC1S/UASTC textures and Draco geometry. One click sound played at varied playback rates. No `<h1>`, no reduced-motion handling in the HTML. |
| 2 | **Messenger (abeto)** — https://messenger.abeto.co ([award page](https://www.awwwards.com/sites/messenger)) | SOTD 10 Nov 2025, 7.92. Dev **8.21** (Animations 9.0, WPO 8.8, A11y 7.6, Responsive 8.4) | Tiny-planet character game: you are a little courier with NPCs and a character configurator | **The character is the navigation.** Awwwards lists "Character Navigation", "NPCs" and "Character Configuration" as its elements. The mascot is not decoration; moving it is how you get around. | `<body>` is **empty** in the served HTML (only meta/OG tags and a module script), so there is zero crawlable content. Fine for a game, wrong for a job-hunting portfolio. |
| 3 | **Igloo Inc (abeto + Bureaux)** — https://www.igloo.inc ([award page](https://www.awwwards.com/sites/igloo-inc), [case study](https://awwwards.com/igloo-inc-case-study.html)) | SOTD 23 Jul 2024, 7.92. Dev 7.66 (Animations **9.6**, A11y 6.6, Semantics 6.6). Jury coverage calls it 2024 Site of the Year and Developer SOTY (from search results; the annual-awards page returned 404 to me) | Ice-encased procedural 3D objects per project, VDB volume particles, an in-engine intro | **The UI lives in the engine, with one transition vocabulary**: text scramble done by shifting offsets in an SDF texture (no DOM reflow), plus scene transitions built from chromatic aberration, "tech displacement" and frost. | Shaders compiled and textures uploaded during the load and in the background. Volume data compressed "smaller than a typical web image". Performance measured continuously for low-end devices. Empty `<body>` in the HTML. |
| 4 | **Killian Herzer** — https://killianherzer.com + https://3d.killianherzer.com ([award page](https://www.awwwards.com/sites/killian-herzer)) | Honorable Mention 11 Apr 2026. A **fullstack developer looking for an end-of-studies role**, which is the closest persona to this owner | Two experiences: a cinematic "Archive" web site and a separate 3D simulation (interactive CV, phone-based contact, project inspection) | **Dual track, with the fast path as the default.** The main site is server-rendered (about 20 KB of readable text, `<noscript>`, `<h1>`, aria attributes) and links out with an "ENTER_3D" badge. It also has a custom context menu with "CV download" and multi-cursor over WebSockets. | The 3D subdomain ships an empty `#root`. SEO and recruiter speed come from the 2D site. |
| 5 | **Pacôme Pertant** — https://pacomepertant.com ([award page](https://www.awwwards.com/sites/pacome-pertant-portfolio)) | SOTD 9 Jun 2026, 7.76. Dev 7.62 (A11y 7.0, WPO 8.0) | Three.js + Nuxt project spiral | **"Spiral View ↔ List View" as one toggle**, with an animated "Spiral to List" transition between them. This is the clearest proof that a non-linear 3D gallery and a flat index can be the same data in two layouts. | An explicit **"enter with sound / enter without sound"** gate. Only 356 characters of server text (no `<h1>`). |
| 6 | **Mathis Biabiany** — https://www.mathis-biabiany.fr ([forum post, Aug 2026](https://discourse.threejs.org/t/mathis-biabiany-new-portfolio/93340)) | three.js forum showcase (no award checked) | One art direction per scene (cel-shaded, Moebius tribute). WebGPU + TSL, Nuxt 4 static generation, Prismic CMS | **A GPU-tier check at startup picks the asset tier**, and text is MSDF inside WebGL so it stays sharp under motion. | The best a11y hygiene of the WebGL sites I checked: a "Skip to content" link, `<main id="main-content">`, 22 aria attributes, `<h1>`, real project links, and several `prefers-reduced-motion` blocks (including the sound control and the orientation nudge). |
| 7 | **futamura.dev** — https://futamura.dev ([forum post, Aug 2026](https://discourse.threejs.org/t/futamura-dev-personal-portfolio-where-every-page-is-a-different-webgl-experiment/93642)) | Forum showcase | Product designer and engineer. Every page is a separate WebGL pipeline. R3F 9 + three 0.183 + Next.js | **The home hero is a GPGPU point-cloud portrait that scatters while the mouse is held.** It is the nearest existing precedent for "avatar dissolves into particles", built in the same R3F stack. Also: barycentric wireframe via `fwidth`, and CSS perspective matched to the camera FOV. | Pages render real `<h1>` and text. One page runs 7 render targets plus a 6-pass blur (an expensive budget). Mobile, reduced motion and fallback are not described. |
| 8 | **Phantom.Land** — https://www.phantom.land ([award page](https://www.awwwards.com/sites/phantom-land)) | SOTD 2 Jun 2025, 7.61. Dev 7.64 (A11y 6.8) | Agency. A 3D, gesture-driven "Work Grid" | **Make the 3D grid gesture-driven, with the content still server-rendered**: about 52 KB of SSR text and 95 links in the HTML. | Good for SEO. No reduced-motion handling and no aria attributes in the HTML. |
| 9 | **Jesper Landberg** — http://jesperlandberg.com ([award page](https://www.awwwards.com/sites/jesper-landberg-4)) | SOTD 29 Sep 2026, 7.73. Dev **8.17** (Animations 9.0, WPO 8.6, Markup 8.0) | Three.js + Nuxt, infinite scroll | **Continuous transitions** (home→project, project→project, home→profile) where one object carries through each transition instead of a page cut. | High WPO and markup scores show WebGL can coexist with good markup. |
| 10 | **Antoine Wodniack** — https://wodniack.dev ([award page](https://www.awwwards.com/sites/aw-portfolio)) | SOTD 12 Dec 2024, 7.56. Dev 7.58 (Animations 8.4, **A11y 6.2**) | Developer portfolio. A two-colour (#f40c3f / #160000) retro look with a 3D image gallery | **An owned accent colour plus near-black, nothing else.** It shows that a single colour can carry a whole identity. | Its lowest score is accessibility, the same pattern as the others. |
| — | **Lusion v3** — https://lusion.co ([search result](https://www.awwwards.com/sites/lusion-v3)) | SOTD 2 Oct 2023, Site of the Year and Developer SOTY 2023 (search-result text; *older than the 2024 window*) | Studio site, 3 canvases | A reference for the craft ceiling only. | Has an `<h1>` and SSR nav text. |

Not used: Elliott Mangham (SOTD Dec 2025) is GSAP-only, with no 3D on its Awwwards page. Clay Boan is tagged "3D mascot" in search snippets, but the page shows no description, so it is unverified. **I found no verified 2024–2026 award winner whose protagonist is a 2D pre-rendered self-avatar.** That is an open niche, and Messenger plus futamura are the nearest precedents.

Sources for the listings: [Awwwards portfolio winners](https://www.awwwards.com/inspiration_search/winner_category_portfolio/).

---

## 2. Engineering best practice

### 2a. Making 2D pre-rendered poses feel 3D

Assets: 10 JPEG poses on a dark studio base. The wireframe/hologram pose is pixel-aligned with idle; the others are not aligned with each other.

1. **Do the alpha offline. Do not luma-key at runtime.** *(My engineering judgement; no single source.)* A dark-background luma key fails in exactly the places a cartoon toy has dark values: hair, pupils, shoes and the contact shadow. Those become holes or halos. Instead:
   - Matte each pose once in a build step (rembg / SAM / manual).
   - Ship a colour texture (AVIF/WebP, or KTX2 ETC1S for GPU memory) plus an alpha mask, either packed into one texture or as a separate R8 texture.
   - Keep the **contact shadow as its own layer** (multiplied onto the floor), so the toy can float or tilt without dragging a black rectangle with it.
2. **Precompute an SDF of the alpha mask offline** (the Jump Flooding Algorithm, also used on futamura.dev; or a blurred alpha). One texture fetch then gives you:
   - a fake **rim light**: `smoothstep` on the distance to the silhouette edge, tinted with the accent colour and modulated by cursor direction;
   - a **dissolve edge band**, used for pose transitions;
   - a **hit-test mask**, so hover is pixel-accurate rather than the plane's bounding box.
   This is cheaper than a fresnel effect and works on a flat plane, where fresnel is impossible.
3. **2.5D depth parallax**:
   - Generate a depth map per pose with **Depth Anything V2 Small**: 24.8M parameters, and the *Small* checkpoint is **Apache-2.0**, while Base/Large are CC-BY-NC ([repo](https://github.com/DepthAnything/Depth-Anything-V2)). It outputs *relative* depth.
   - In the fragment shader, offset the UV by `(depth − focus) * pointerOffset`. This is the "fake 3D image" pattern, as in [akella/fake3d](https://github.com/akella/fake3d) ("plain WebGL"; I could not read the shader itself, so the mechanism here is from my knowledge).
   - Clamp the offset to about 1–2% of the UV, or the silhouette tears.
   - Alternatively, displace a subdivided plane (around 128×128) in the vertex shader for true parallax with a small camera orbit (±6–8°).
4. **Billboard plane in a real 3D set.** The toy stays camera-facing (drei `<Billboard>` wraps children in a group that faces the camera, with lock-axis props; [docs](https://drei.docs.pmnd.rs/abstractions/billboard)), while real geometry (floor, hologram UI, particles, project objects) carries the parallax and depth around it. The brain accepts a flat sprite when its *surroundings* are truly 3D and it receives a matching shadow and rim light.
5. **Switching poses with a noise-threshold dissolve, not an alpha crossfade.** Poses are not aligned, so a 50/50 blend shows two ghost bodies. Instead, run a noise (or SDF-distance) threshold that sweeps across, with an emissive edge band in the accent colour, over about 250–400 ms. The exception is idle ↔ wireframe: that pair is pixel-aligned, so a **spatial mask reveal** works perfectly there (see signature move 1).
6. **Transparency cost.** Use one transparent quad with `depthWrite=false`. Keep transparent layers "few and large", and prefer `alphaTest` or `alphaHash` for hard cutouts ([utsubo 100 tips](https://www.utsubo.com/blog/threejs-best-practices-100-tips)).

### 2b. GLSL effect patterns: cheap vs expensive on mobile

Rule of thumb: mobile tile-based GPUs "don't really like running several render passes" that read back previous results, and blur (inside bloom) is the most expensive step ([Arm](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/post-processing-effects-on-mobile-optimization-and-alternatives)). Fill rate, not particle count, is what kills performance ([three.js forum, Sep 2026](https://discourse.threejs.org/t/why-a-heavy-three-js-scene-tanks-pagespeed-and-it-is-not-your-javascript/94734)).

| Effect | How | Mobile cost |
|---|---|---|
| Hologram scanline reveal | In-material: stripes from `fract(worldPos.y * k - time)`, plus fresnel or SDF-rim alpha. The Three.js Journey "Hologram" lesson adds a vertex glitch ([lesson](https://threejs-journey.com/lessons/hologram-shader)) | **Cheap.** Runs inside the object's own fragment shader, no extra pass |
| Pose dissolve / reveal mask | Noise or SDF threshold in the avatar shader | **Cheap** |
| Particle dissolve / reassemble from an image | Sample the pose texture into points (one per N px, alpha > 0.5). CPU/vertex-shader version: lerp between the image grid and a scatter target by a uniform. GPGPU version (futamura's held-mouse portrait) for curl-noise flow | Vertex-shader lerp with about 20–60k points is **moderate**. GPGPU with FBO ping-pong is **expensive** and should be desktop-only |
| Chromatic aberration | Screen pass, 3 texture fetches. In pmndrs/postprocessing it sits under Glitch ([repo](https://github.com/pmndrs/postprocessing)) | Moderate *if it is merged into the same EffectPass*. Use it only during transitions (Igloo's approach) |
| Glitch transition | Postprocessing Glitch, or a custom UV-block offset with noise | Moderate. Limit it to transitions under 400 ms |
| Bloom / "selective" bloom | Merged EffectPass. Selectivity comes from a luminance threshold of 0.8–1.0 and only accent emissive values above 1.0 (utsubo) | **Expensive** (blur). Render it at half resolution, or replace it on mobile with a baked glow sprite or a texture-based "bloom" that costs under 1 ms (Arm) |
| DOF / multi-target blur | — | **Expensive.** Bruno disables DOF and water blur on mobile |

Pipeline rules (from [utsubo](https://www.utsubo.com/blog/threejs-best-practices-100-tips), [R3F scaling-performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance) and [postprocessing](https://github.com/pmndrs/postprocessing)):
- `antialias:false` plus SMAA/FXAA as the last pass.
- Merge all effects into one EffectPass (it "automatically organizes and merges" them).
- Cap DPR at 2 (1.5 on low tiers).
- Keep draw calls under about 100 on mobile, and keep the canvas "no more than 1000 [meshes] as the very maximum".
- `await renderer.compileAsync(scene, camera)` behind the loader.
- Use `PerformanceMonitor` with `onDecline` and `flipflops` to step down a tier once, rather than oscillating. A forum user found DPR-by-FPS loops "stuck" between sharp and blurry.
- Use `frameloop="demand"` and stop rendering when the hero is offscreen or the tab is hidden.

### 2c. Scroll-driven camera rails

- **Recommendation: Lenis (native scroll) → normalised progress → curve sample → damped camera**, not drei `ScrollControls`.
  - `ScrollControls` "create[s] an HTML scroll container in front of the canvas" with its own `pages` and `damping` ([docs](https://drei.docs.pmnd.rs/controls/scroll-controls)). That is a second scroll system competing with the DOM index and Lenis, and it says nothing about keyboard or assistive-technology use.
  - Lenis "wraps the browser's own scroll, so position: sticky, anchor links, and accessibility keep working". `respectReducedMotion` defaults to true. Drive it from the GSAP ticker: `gsap.ticker.add(t => lenis.raf(t*1000))` plus `lagSmoothing(0)` ([repo](https://github.com/darkroomengineering/lenis)).
- Rail:
  - `new CatmullRomCurve3(points, false, 'centripetal')`. Centripetal parameterisation avoids cusps. Use `getPointAt(u)` and `getTangentAt(u)`, which are arc-length uniform, so speed stays constant. *(API from my knowledge; the docs page did not render.)*
  - Use a **second curve for the look-at target** rather than the tangent, so the protagonist stays framed.
  - Damp position and target toward the sampled values with frame-rate-independent damping (`maath`'s `easing.damp3`; maath's API.md lists critically-damped `spring.damp(state, target, smoothTime, delta)`. *I could not confirm the exact `easing.damp3` signature from the page I fetched*).
- Motion-sickness guard: no camera roll, an orbit under about 10°, no FOV zoom on scroll, and under `prefers-reduced-motion` snap to keyframed shots (cut, don't fly). WCAG 2.3.3 names parallax as typically non-essential motion and names `prefers-reduced-motion` (C39) as the technique ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)).
- Keep rail sections short and keep the direction vertical. NN/g found lengthy scrolljacks "severely exacerbated" disorientation, and switching direction confused users ([NN/g](https://www.nngroup.com/articles/scrolljacking-101/)).

### 2d. A non-linear gallery that still has a fast flat index

- **One data source, two layouts, one toggle**: Pacôme Pertant's Spiral ↔ List, with a visible "spiral / list" control in the header.
- The **List is the semantic DOM** (`<ol>` of `<a href>` rows with title, stack and year). The 3D layout is a visual projection of the same array, with items keyed by slug.
- Morph between the two with a FLIP-style tween of each card's world position to its row's screen position. This works because the camera FOV is matched to CSS perspective (the futamura technique).
- Defaults: **List by default on mobile, for keyboard users and under reduced motion.** Remember the choice.
- Hover a row → the 3D item lights up (lumos-style sticky preview, baseline), so the index never loses the "wow".

### 2e. Procedural UI sound (muted by default)

- Browsers block audible playback before user activation. Web Audio `start()` outside a user-input handler "is subject to autoplay rules". Check `navigator.getAutoplayPolicy("audiocontext")` on load and provide a visible control ([MDN](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay)).
- Taste references:
  - **Bruno: one click sample with varied playback rate.** Variation without asset bloat.
  - **Pacôme: an explicit "enter with / without sound" choice.**
  - Mathis: the sound control honours reduced motion.
- Recipe *(engineering judgement)*: one `AudioContext` created on the first sound-toggle click.
  - Short oscillator or noise blips through a `GainNode` with a 5–10 ms attack and 60–120 ms exponential release. Pitch is mapped to the index row (a pentatonic scale, so rapid hovers never clash).
  - A low-pass filter on everything.
  - A master gain of about −18 dB.
  - Throttle hover sounds to one per 80 ms.
  - Never loop ambience by default.
  - Sound on → the avatar switches to the **headphones** pose, which is a cute, honest state indicator.

### 2f. Accessibility, SEO and DOM mirroring

- Evidence that this is the industry gap: A11y is the lowest Dev sub-score on Bruno (6.6), Igloo (6.6), Wodniack (6.2) and Phantom (6.8). Messenger, Igloo and Killian's 3D version ship an **empty `<body>` or `#root`** (curl, 2026-11-30).
- Google: render content in HTML (SSR/pre-render), use real `<a href>`, unique titles and meta descriptions; "not all bots can run JavaScript" ([Google Search Central](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)). For Vite + React that means **prerendering the DOM layer** (for example a static prerender of the routes) so projects, stack and contact exist without WebGL.
- **DOM-first architecture**: every piece of text, every link and the index are DOM. The canvas is `aria-hidden` decoration, with a short text alternative. Interactive 3D items mirror a DOM control. `@react-three/a11y` offers `<A11y role="button|link|togglebutton">`, `A11ySection` and `A11yAnnouncer` ([repo](https://github.com/pmndrs/react-three-a11y)), but **I could not confirm R3F 9 / React 19 compatibility**. Safer: hidden-but-focusable DOM buttons that drive the scene.
- Keyboard: Tab order through the DOM index, a focus ring mirrored onto the 3D item, arrow keys to step projects, and Esc to exit a 3D detail view. Add a "Skip to content" link (Mathis).
- Reduced motion: no rail flight, no particles, no glitch or CA. Pose changes become a 150 ms opacity cut, and the cursor reveal becomes a static split. Use Lenis's built-in mode.
- No-WebGL / low tier: detect `UNMASKED_RENDERER_WEBGL`. With SwiftShader or software rendering (which includes Lighthouse/PSI), or with no WebGL2, serve the static pose JPEG (AVIF) as the hero, so the LCP is an **image**. Canvas is not in web.dev's LCP candidate list; LCP must be ≤ 2.5 s at p75 ([web.dev](https://web.dev/articles/lcp)).

---

## 3. Anti-patterns that fail recruiters (with evidence)

1. **Time-to-content.** Recruiters' initial résumé screen averaged **7.4 s** in Ladders' 2018 eye-tracking study ([HR Dive](https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/); the methodology is criticised and the sample size is undisclosed). It is a résumé study, not a portfolio study, but it supports the "<10 s to any project / stack / contact" requirement. *Failure mode:* a blocking loader or an intro before names and links appear.
2. **A first frame that freezes the main thread.** Shader compile plus driver waits made one 656 ms task, a Lighthouse score of 73, and TBT of 700 ms. After `compileAsync`, a fence, warm-up and split startup: 97 and 140 ms ([three.js forum](https://discourse.threejs.org/t/why-a-heavy-three-js-scene-tanks-pagespeed-and-it-is-not-your-javascript/94734)).
3. **Scroll hijack.** Most participants were "at least mildly disoriented", task-oriented users "did not have nearly as much patience", text inside a scrolljack is worst, and NN/g advises avoiding it on mobile ([NN/g](https://www.nngroup.com/articles/scrolljacking-101/)). Recruiters are the definition of task-oriented users.
4. **Motion sickness.** Parallax and non-essential interaction motion cause "dizziness, nausea, and headaches" for people with vestibular disorders. Honour `prefers-reduced-motion` ([WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)).
5. **Content locked in canvas or JS.** An empty `<body>` means no SEO, no copy and paste, no find-in-page, and no screen reader. Google recommends SSR/pre-render and real links ([Google](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)). The highest-scoring WebGL sites on markup (Jesper 8.0) keep content in HTML.
6. **Fill-rate effects on phones.** Full-resolution bloom or DOF plus DPR 3 means 9× the pixels (utsubo). Bloom blur is the dominant cost on tile GPUs (Arm).
7. **A game as the only path.** Bruno's drive-to-learn model works for a famous creative developer. For an intern, it hides the CV. Killian Herzer, also job-seeking, keeps the 3D behind an "ENTER_3D" opt-in.

---

## 4. Ranked signature-move proposals for THIS portfolio

Theme: **"Designer toy on the outside, render engine on the inside."** Each move makes that contrast tangible. Shared prerequisite (not a signature, but non-negotiable): a **DOM-first, prerendered index layer** (name, role, 3–5 projects, stack, contact, CV), interactive within about 1 s, with the canvas as an enhancement.

### #1 — "X-ray scanner": the cursor reveals the engine inside the toy
- **Borrowed principle:**
  - cursor = light/reveal: joshw.io, baseline;
  - in-engine shader transitions with an owned vocabulary: Igloo ([case study](https://awwwards.com/igloo-inc-case-study.html));
  - Killian's cursor "flashlight" hero ([Awwwards](https://www.awwwards.com/sites/killian-herzer)).
- **Mechanic:**
  - The idle pose and the **pixel-aligned wireframe/hologram pose** sit in one shader. A soft circular mask around the pointer (SDF-rim edge, scanline band, accent-colour edge) shows the wireframe layer.
  - Hovering a project row sweeps the mask across the whole body; leaving reverses it. It is interruptible because the mask radius is a damped uniform.
  - A small DOM label follows: `render: wireframe · 2 draw calls · 60 fps`.
- **Why it fits:** It uses the one asset that is uniquely aligned. It *is* the toy × engine contrast in a single gesture. One protagonist, no decoration: it is also the hover feedback for projects.
- **Cost:** GPU very low (one quad, 2–3 texture fetches, no extra pass). Dev 2–3 days, including the offline alpha/SDF bake.
- **Mobile fallback:** No hover, so the reveal sweeps on scroll position or on tap and hold. Under reduced motion it becomes a static 50/50 split with a draggable divider (keyboard: arrow keys).

### #2 — Pose state machine as the site's feedback voice
- **Borrowed principle:**
  - Messenger: the character as the navigation (Dev 8.21, [Awwwards](https://www.awwwards.com/sites/messenger));
  - string-tune's guide character, baseline.
- **Mechanic:** a small finite-state machine maps app state to a pose. Transitions use a noise-dissolve with an accent edge (about 300 ms) and are interruptible, debounced and queued so it never flickers.

  | App state | Pose |
  |---|---|
  | First paint | welcome wave |
  | Projects | coding with hologram |
  | Case-study hover | thinking |
  | Stack | presenting hologram UI |
  | Copy-email or CV download | celebrate |
  | 404 / error | surprised |
  | 45 s idle | coffee/AFK |
  | Sound toggle on | headphones |

- **Why it fits:** It turns 10 static renders into a personality and makes UI state legible. Recruiters get feedback (email copied ✓) from a character instead of a toast. That is purposeful motion, not decoration.
- **Cost:** GPU low (texture swaps). Memory: preload the next likely pose only, and use KTX2 or AVIF at around 1024–1536 px. Dev 2–3 days, including the FSM tests (good QA-portfolio evidence).
- **Mobile fallback:** Same FSM with a plain 150 ms crossfade, or a direct cut under reduced motion. Also lower-resolution textures.

### #3 — Live "engine HUD" plus a quality and renderer switch
- **Borrowed principle:**
  - Bruno's Options panel with Quality "Low", a Renderer switch and a "Respawn" escape hatch (live HTML of bruno-simon.com);
  - yinger.dev's FPS telemetry, baseline;
  - Mathis's GPU-tier startup check ([forum](https://discourse.threejs.org/t/mathis-biabiany-new-portfolio/93340)).
- **Mechanic:** a monospace DOM HUD in one corner shows `fps · draw calls (renderer.info) · DPR · tier · WebGL2/WebGPU`, plus toggles for `quality: auto/high/low`, `motion: on/reduced`, `sound: off/on`. A `PerformanceMonitor` drives "auto", with `flipflops` so it settles on a tier and stops changing.
- **Why it fits:** Technical interviewers *see* performance engineering and graceful degradation. It is the "hardcore engine" half of the identity, and it doubles as the accessibility and performance control surface. It looks like real software, not a trailer.
- **Cost:** GPU negligible; DOM text updated at 4 Hz. Dev 1–2 days.
- **Mobile fallback:** Collapsed to a single chip (`60fps · low`) that expands on tap.

### #4 — Spiral ↔ Index: one project dataset, two layouts
- **Borrowed principle:**
  - Pacôme Pertant's "Spiral View / List View" with an animated "Spiral to List" transition (SOTD Jun 2026, [Awwwards](https://www.awwwards.com/sites/pacome-pertant-portfolio));
  - lumos-style index rows with a sticky preview, baseline.
- **Mechanic:** the DOM `<ol>` index is the default and canonical view. "Orbit" mode lays the same project cards on a shallow helix around the toy, which sits at the centre as the protagonist. The toggle FLIP-morphs cards between the row rects and the helix slots.
- **Why it fits:** It delivers the <10 s requirement and the "wow" without a bento grid or "3 cards". The non-linear layout is opt-in, never a trap.
- **Cost:** GPU low to medium (5–8 textured planes, one draw call each, or instanced). Dev 3–4 days, mostly the FLIP sync between camera and CSS.
- **Mobile fallback:** List only. Orbit is hidden below 768 px, or shown as a horizontal snap carousel without 3D.

### #5 — Particle "decompile" transition into a project (budget-gated)
- **Borrowed principle:**
  - futamura.dev's held-mouse GPGPU point-cloud portrait (R3F 9, [forum](https://discourse.threejs.org/t/futamura-dev-personal-portfolio-where-every-page-is-a-different-webgl-experiment/93642));
  - yinger.dev's disassemble/reassemble, baseline;
  - Igloo's speed-coloured morphing particles.
- **Mechanic:** opening a case study samples the current pose into about 30k points, which scatter along curl noise and **reassemble as the project's key visual or stack logo**. Closing reverses it back into the toy. Hold-to-scatter on the hero is an easter egg.
- **Why it fits:** It is the most literal "toy decompiled by an engine" moment, and it reserves the expensive effect for one meaningful event (opening work).
- **Cost:** GPU medium (vertex-shader lerp) to high (GPGPU FBO). Dev 4–6 days. It is the riskiest of the five, so **build it last, behind the tier flag**.
- **Mobile / low tier / reduced motion:** Replace it with the #2 noise-dissolve (the pose dissolves, then the project image dissolves in). No particle system is created at all.

### Explicitly not recommended
- A drivable or game world (Bruno, Messenger): it hides the CV.
- A long scroll-hijacked camera flight: NN/g's evidence is against it.
- Full-screen bloom "glow everywhere": expensive on mobile and against the owner's taste.
- drei `ScrollControls` as the page scroll: a second scroll system.

---

## Sources actually opened
- https://www.awwwards.com/inspiration_search/winner_category_portfolio/
- https://www.awwwards.com/sites/brunos-portfolio · https://www.awwwards.com/brunos-portfolio-case-study.html · https://github.com/brunosimon/folio-2025 · https://bruno-simon.com (HTML)
- https://www.awwwards.com/sites/messenger · https://messenger.abeto.co (HTML)
- https://www.awwwards.com/sites/igloo-inc · https://awwwards.com/igloo-inc-case-study.html · https://www.igloo.inc (HTML)
- https://www.awwwards.com/sites/killian-herzer · https://killianherzer.com · https://3d.killianherzer.com (HTML)
- https://www.awwwards.com/sites/pacome-pertant-portfolio · https://pacomepertant.com (HTML)
- https://discourse.threejs.org/t/mathis-biabiany-new-portfolio/93340 · https://www.mathis-biabiany.fr (HTML)
- https://discourse.threejs.org/t/futamura-dev-personal-portfolio-where-every-page-is-a-different-webgl-experiment/93642 · https://futamura.dev (HTML)
- https://www.awwwards.com/sites/phantom-land · https://www.phantom.land (HTML)
- https://www.awwwards.com/sites/jesper-landberg-4 · https://www.awwwards.com/sites/aw-portfolio · https://www.awwwards.com/sites/elliott-mangham · https://www.awwwards.com/sites/studio-null · https://lusion.co (HTML)
- https://r3f.docs.pmnd.rs/advanced/scaling-performance · https://github.com/pmndrs/postprocessing · https://drei.docs.pmnd.rs/controls/scroll-controls · https://drei.docs.pmnd.rs/abstractions/billboard · https://github.com/pmndrs/maath (and API.md) · https://github.com/darkroomengineering/lenis · https://github.com/pmndrs/react-three-a11y
- https://github.com/akella/fake3d · https://github.com/DepthAnything/Depth-Anything-V2
- https://www.utsubo.com/blog/threejs-best-practices-100-tips · https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/post-processing-effects-on-mobile-optimization-and-alternatives · https://discourse.threejs.org/t/why-a-heavy-three-js-scene-tanks-pagespeed-and-it-is-not-your-javascript/94734
- https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay · https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html · https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics · https://web.dev/articles/lcp · https://www.nngroup.com/articles/scrolljacking-101/ · https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/
- Search-result only (not opened): threejs-journey hologram lesson page, Lusion v3 award listing, Igloo SOTY 2024 (the annual-awards page returned 404).
- Blocked: tympanus.net/codrops (HTTP 403).
