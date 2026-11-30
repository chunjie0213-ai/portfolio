# Agent 3 — 3D Graphics, Audio & Performance Architecture Spec (Phase 1)

Repo: `chunjie-portfolio` @ `feat/threejs-redesign` (HEAD `01c9fd9`, only `public/avatar/` untracked). Read-only review, single agent. Versions verified with `npm view` on 2026-11-30. Items marked **[verify]** are assumptions that need a spike or build to confirm; bundle numbers marked **est.** are estimates, not measurements.

---

## 0. Findings that change the brief

1. **A luma key will cut out the hair.** I sampled the JPEGs. The background is a dark navy gradient, not black: RGB ≈ (9–13, 22, 38) at the top to (20–22, 37–39, 55–57) at the bottom, luma 0.08–0.15. The black hair goes down to luma ≈ 0.00, which is darker than the background. A "dark → transparent" key would delete the hair, glasses frames, watch and pedestal shadow. Chroma does separate them, but only a little (background Cb ≈ +0.042 / Cr ≈ −0.028; hair Cb ≈ +0.012 / Cr ≈ −0.008, a distance of about 0.036, close to JPEG noise). **Decision:** match the scene background to the image background and feather the plane edges with an SDF (zero risk). A proper alpha matte is an optional upgrade: masks generated offline once, about 15 KB each. Keep the chroma-distance key behind a flag for experiments only.
2. The glowing cubes and particles are **baked into every pose**, and their positions are consistent between `idle` and `wireframe`. The scene should not add 3D cubes in the same positions, or they will double up.
3. All 10 poses are **1024×1024**, 99–182 KB (1.33 MB total). Each one costs **4 MB of VRAM without mipmaps, ~5.3 MB with**, so having all 10 resident would use about 53 MB, which is too much for iOS. Use an LRU cache of 4.
4. The current initial JS is already **~257 KB gzip** (measured from `dist/`: react-vendor 64.9, motion-vendor 97.5 [gsap + lenis + framer-motion], lottie-vendor 46.8, index 42.6, icons 5.6; CSS 13.5). Adding three.js eagerly would roughly double it, so the 3D code has to sit behind a dynamic import.
5. `@react-three/fiber@9.8.2` peer range is **`react >=19 <19.4`**. The installed React is 19.3.1, so this works today, but a routine `npm update` to React 19.4 would break the peer constraint. Pin exact versions.
6. `postprocessing@6.39.6` peer range is **`three >=0.168 <0.188`**, so it allows three 0.187.0 but not 0.188. Pin three exactly.
7. In `vercel.json`, the rewrite regex excludes `assets|demos|projects|_vercel|…` but **not `avatar/`** (or any future `audio/`/`textures/`). Vercel serves filesystem matches first, so it will probably work [verify on a preview deploy]. Still, add `avatar/` to the exclusion and give it a cache header to be consistent. `public/_redirects` is a Netlify file and does nothing on Vercel.
8. Node is **v26.4.0**, which runs TypeScript natively (type stripping). `node --test` can therefore import pure `.ts` modules (FSM, i18n, tier detection, config) directly, as long as they use erasable syntax only: no `enum` and no `namespace`. Add `"erasableSyntaxOnly": true` [verify that TS 7 accepts the flag].
9. There are no other WebGL contexts in the app today (only `<video>` and one 2D `AmbientCanvas`), so a single persistent R3F Canvas is the only context.

---

## 1. Dependencies (exact pins, verified)

| Package | Pin | Published | Peer deps (verified) | Notes |
|---|---|---|---|---|
| `three` | **0.187.0** | 2026-10-30 | — | Must stay `<0.188` because of postprocessing. |
| `@types/three` | **0.187.0** (dev) | 2026-10-30 | — | Match the three version exactly. |
| `@react-three/fiber` | **9.8.2** | 2026-10-14 | react/react-dom `>=19 <19.4`, three `>=0.156` | Pulls zustand ^5.0.3 and scheduler ^0.28 (dedupes with react-dom's scheduler 0.28.0, so no duplicate). |
| `@react-three/drei` | **10.7.9** | 2026-09-25 | react `^19`, fiber `^9.0.0`, three `>=0.159` | `sideEffects:false`. Import only `PerformanceMonitor`, `Preload`, and optionally `StatsGl` (dev only). Avoid `useDetectGPU` because detect-gpu fetches benchmark data from a CDN at runtime. |
| `@react-three/postprocessing` | **3.2.2** | 2026-10-21 | react `^19`, fiber `>=9.7.0`, postprocessing `^6.36.0`, three `>=0.156` | Depends on n8ao (tree-shaken if SSAO isn't imported) [verify chunk]. |
| `postprocessing` | **6.39.6** | 2026-11-01 | three `>=0.168 <0.188` | |
| `maath` | **0.10.8** | 2024-07-07 | three `>=0.134`, @types/three `>=0.134` | Already a transitive dependency of drei and r3f-postprocessing. Use `easing.damp3`, `dampE`, `damp`. |
| `zustand` | **5.1.0** | 2026-11-06 | react `>=18` | Already pulled in by R3F. Used for the DOM↔Canvas store (transient reads in `useFrame`). |
| `@playwright/test` | **1.65.1** (dev) | — | — | Same version as the existing `playwright` lib. |

**i18n:** no library. Use a zero-dep typed dictionary plus a React context (about 1 KB).
**Not adopting:** `detect-gpu` (network call, stale data), `r3f-perf` (last published 2024, depends on drei 9 and zustand 4, so it conflicts), `camera-controls` (we use a rail, not orbit controls), KTX2/Basis (the transcoder WASM and setup aren't worth it for 10 images; see §2.5).

All pinned versions are more than 2 weeks old. Install command for later (not run): `npm i -E three@0.187.0 @react-three/fiber@9.8.2 @react-three/drei@10.7.9 @react-three/postprocessing@3.2.2 postprocessing@6.39.6 maath@0.10.8 zustand@5.1.0 && npm i -D -E @types/three@0.187.0 @playwright/test@1.65.1`, and also change `react`/`react-dom` from `^19.3.1` to exact `19.3.1`.

**Vite 8 / TS 7 concerns**
- Vite 8 bundles with Rolldown. The existing `build.rollupOptions.output.manualChunks` still produces chunks (seen in `dist/`), but in Vite 8 it is a compatibility path [verify whether it should move to `rolldownOptions`/advanced chunking]. **Do not add three/R3F to a manualChunks group that the entry imports eagerly.** Return `undefined` for them, or name a `three-vendor` group that only the lazy `Experience` chunk reaches. Turn on `build.manifest: true` so the budget test can read chunk graphs.
- Shaders: import with `?raw` (types come from `vite/client`, which `vite-env.d.ts` already references) or use plain template strings. No GLSL plugin is needed.
- R3F v9 provides `ThreeElements` JSX augmentation for React 19's `React.JSX`. Under tsgo (TS 7) this should resolve with `moduleResolution: bundler` [verify with a 1-file spike running `tsc --noEmit`].
- `@vitejs/plugin-react@6.3.0` peer range is `vite ^8`: OK.

**Keep or drop the existing motion libraries** (they make up the 97 KB gz motion-vendor chunk):

| Lib | Usage today | Recommendation | Est. saving (gz) |
|---|---|---|---|
| `lenis` | App.tsx smooth wheel | **Drop.** Native scroll is required for the progress source and for iOS. Smooth scrolling on top of camera damping would double the smoothing. | ~5 KB |
| `gsap` + `@gsap/react` (+ScrollTrigger) | Hero intro timeline, ScrollTrigger refresh | **Drop.** Camera motion uses `maath` damping, and the Hero intro can be moved to framer-motion or CSS. | ~40–45 KB est. |
| `framer-motion` | 13 files (palette, AnimatePresence routes, UI) | **Keep** for DOM UI motion. One DOM animation library is enough. | — |
| `lottie-web` | 4 icons via `LocalLottieIcon` | **Drop** (replace with CSS/SVG or in-scene motion). If any icon must stay, lazy-load it. | ~47 KB |

Net effect: the initial chunk goes from ~257 KB to roughly **~165 KB gz est.**, even with i18n, the store and the audio stub added.

**Code-splitting plan**
- `main.tsx` → DOM shell (router, TopBar, all sections as semantic HTML, palette, i18n, sound toggle, `<img>` avatar). This renders instantly and works fully without WebGL.
- `src/three/` is the only folder that may import `three`/R3F (value imports). DOM code may use `import type` only. Enforce this with a node test that greps `src/` outside `src/three/` for `from 'three'|'@react-three` without `type`.
- `const Experience = lazy(() => import('./three/Experience'))`, mounted after first paint (`requestIdleCallback`, with a `setTimeout(…, 1)` fallback for Safari) **and** only if `tier !== 'static'`.
- Lazy 3D chunk, est.: three ~170–185 KB + R3F ~40–50 + drei (2–3 helpers) ~10–20 + postprocessing ~40–60 + scene/shaders ~20–30 ≈ **300–340 KB gz**. Measure it with the budget script; don't trust these numbers.

---

## 2. Scene tree

### 2.1 Canvas setup (one persistent Canvas at app root, outside `AnimatePresence`)

```tsx
<Canvas
  // replaces AmbientCanvas; fixed full-bleed layer behind DOM
  style={{ position:'fixed', inset:0, height:'100lvh', zIndex:0, background:'#0D1627' }}
  eventSource={document.getElementById('root')!}  // DOM overlay keeps native scroll and clicks
  eventPrefix="client"
  dpr={tierDpr}                 // high [1,2] · medium [1,1.5] · low 1 (touch devices max 1.5 even on high)
  gl={{ antialias:false, alpha:false, stencil:false, depth:true,
        powerPreference: tier==='low' ? 'default' : 'high-performance',
        preserveDrawingBuffer:false }}
  flat={false} linear={false}    // sRGB output; textures tagged SRGBColorSpace
  frameloop={frameloopMode}      // see below
  resize={{ scroll:false, debounce:{ scroll:50, resize:200 } }}  // iOS URL-bar resize thrash
  camera={{ fov:35, near:0.1, far:120, position:[0,1.4,9] }}
  onCreated={({ gl }) => installContextGuards(gl)}
>
```
- **No `shadows` prop.** R3F's default shadow type may trigger three r18x deprecation warnings, and we don't need shadows [verify the console stays clean].
- **Clear colour = scene background = sampled image navy** (`#0D1627` at the top, with a fog gradient down to `#152539`). The canvas CSS background is the same colour, and `<body>` is already `#090A0D`, so no frame ever shows white or black.
- **The canvas fades in after the first rendered frame** (`opacity 0→1`). Until then the DOM `<img>` avatar sits at the same screen rect, which makes the handoff seamless.
- **`frameloop` strategy** (a zustand-derived value):
  - `'always'` when the tab is visible, tier ≥ low, motion is not reduced, and no full-screen overlay is open.
  - `'demand'` for reduced motion. Call `invalidate()` on FSM/route/resize changes only.
  - `'never'` when `document.hidden`, quick-view mode is on, or the palette or mobile menu covers the viewport.
  - Clamp `delta` to `≤ 1/30` in every `useFrame`, so returning from a hidden tab doesn't produce a jump.

### 2.2 World layout: stations along one rail (z-forward corridor, ~60 units)

| Station id | DOM anchor / route | Content | Avatar base pose |
|---|---|---|---|
| `lobby` | `/` hero | Avatar billboard + particle halo + grid floor | welcome → idle |
| `works` | `/#work` | 4 selected project stages in an arc | presenting |
| `stack` | `/#stack` (capabilities) | 4 strata pillars (frontend / fullstack / data-infra / applied-ai) | coding |
| `archive` | `/projects`, `/archive` | Orbit overview of all 9 project cards | thinking |
| `about` | `/about` | Close-up avatar + wireframe reveal | idle (+wireframe) |
| `contact` | footer | Avatar faces camera, CTA glow | celebrate (on copy/click) |
| `work:<slug>` | `/work/:slug` | Off-rail pose in front of that project's stage | presenting / coding |

**Per-project stages are lazily mounted sub-scenes, typed by the existing `ProjectFormFactor`.** That means 6 stage components, not 9: `yolo-hud`, `iphone-3d`, `web-portal`, `ai-chat`, `ml-predictor`, `cli-terminal`. Mount a stage when its station is within ±1 of the current one, and unmount and dispose it when it is more than 2 away. Each stage is a screen plane showing `previewImage` with the screen shader plus 1–3 low-poly props.

### 2.3 Shared pools
- `geometries.ts`: one `PlaneGeometry(1,1)`, one `BoxGeometry`, one low-segment `CylinderGeometry` (pedestal ring), shared by every mesh. Never create geometry inside render.
- `uniforms.ts`: shared uniform objects `{ uTime }`, `{ uPointer }` and `{ uScroll }`, referenced (not copied) by every material. A single `useFrame` updates them.
- Materials: one `ShaderMaterial` instance per material type. Stage materials clone uniforms but share the program, so three caches the program.

### 2.4 Texture loading
- **Avatar:** a custom `AvatarTextureCache` (LRU, capacity 4: current, next, wireframe, plus one prefetch). Load with `ImageLoader`/`TextureLoader`, then:

  ```ts
  colorSpace = SRGBColorSpace
  generateMipmaps = false
  minFilter = magFilter = LinearFilter
  anisotropy = 1
  ```

  After load, call `gl.initTexture(tex)` during idle time, so the GPU upload hitch (5–15 ms on mobile) doesn't land on a crossfade frame. Evicting a texture calls `tex.dispose()`. Don't use drei `useTexture` here: its global suspend cache never disposes.
- **Projects:** `previewImage` is already `.webp` and goes through the same cache class (capacity 6).
- **KTX2: no for Phase 1.** Optional build step: convert the avatar JPEGs to WebP q80 and also make 640 px variants for touch/low tier (expect ~35–45% smaller files) [needs a tool such as `cwebp` or `sharp`; ask before adding it].

### 2.5 Disposal and context loss
- R3F auto-disposes unmounted objects. Textures in the cache are disposed by the cache. The composer is disposed by `@react-three/postprocessing` on unmount.
- `installContextGuards(gl)`:

  ```ts
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    store.setWebgl('lost')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    store.bumpCanvasKey()
    store.setWebgl('ready')
  })
  document.documentElement.dataset.webglGuard = 'on'
  ```

  On restore, re-key (remount) the whole `<Experience>`. That's simpler and safer than relying on three's partial restore of composer targets.
- While the state is `lost`, the canvas is hidden and the DOM `<img>` avatar plus CSS background are visible, so the page never goes blank. A second loss within 60 s forces `tier='static'` for the session.
- **Never unmount the Canvas on route change.** R3F calls `forceContextLoss()` on unmount, and three logs "Context Lost". React StrictMode double-mounting in **dev** will trigger this, so e2e must run against `vite preview` (prod).

---

## 3. Camera rail

- **Native scroll is the source of truth.** No hijacking, no Lenis. One passive `scroll` listener writes `scrollY` into a zustand ref (no React re-render). `useFrame` reads it with `getState()`.
- **Anchors:** a `ResizeObserver` and the language-switch event re-measure each station's DOM section (`offsetTop`, `offsetHeight`). That gives an array `anchors = [{ y, u }]` mapping scroll positions to rail parameters `u ∈ [0,1]`. Piecewise-linear interpolation keeps 3D in sync with DOM even when ZH text changes section heights or the viewport changes.
- **Rail:** `CatmullRomCurve3(stationPositions, false, 'centripetal')` for the eye, plus a second curve for the look-at target. Sample with `getPointAt(u)` (arc-length). Precompute 512 samples into a `Float32Array` LUT, so nothing allocates per frame.
- **Damping:** `easing.damp3(camera.position, eyeTarget, 0.35, dt)` and `easing.damp3(lookAt, lookTarget, 0.3, dt)`. Pointer parallax is ±0.15 units (mouse only, off on touch).
- **Routes:** `/work/:slug` → the target becomes that stage's off-rail pose (smoothTime 0.6 gives a flight of about 1 s). Back navigation returns to the rail at the restored scroll `u`. On a **cold deep link**, the camera is placed at the target directly (no flight on first frame). DOM content is visible immediately.
- **Reduced motion:** no flights. Set the camera directly and cover the cut with a 150 ms opacity veil (DOM), with `frameloop='demand'`. The particles are static.
- **Quick-view mode** (`?view=quick` or the palette command "Quick view"): unmounts `<Experience>` and shows a dense DOM list of projects, stack and contact. The setting persists in localStorage.

---

## 4. Shader pipeline

| # | Shader | Purpose | Key uniforms | Cost tier |
|---|---|---|---|---|
| S1 | `AvatarMaterial` (billboard plane) | Pose crossfade by noise dissolve with a cyan edge; wireframe reveal around the pointer plus a scanline sweep; SDF edge feather into the background colour; optional mask | `uPoseA, uPoseB, uWire, uMaskA?, uMix, uReveal, uPointer, uTime, uBg, uFeather, uEdgeColor, uUseMask` | Cheap: 3–4 fetches + value noise. All tiers. |
| S2 | `ParticleMaterial` (Points) | GPU-only halo/dust. Dissolve and reassemble on transitions (scatter ↔ ring/target), curl-ish drift | `uTime, uAssemble, uPointer, uSize, uPixelRatio, uColor` | Fill-rate bound. Counts: high 12k / med 4k / low 1k / static 0. |
| S3 | `GridFloorMaterial` | Analytic infinite grid (fwidth AA) lit by pointer proximity, continuing the existing AmbientCanvas look; fog to `uBg` | `uPointer, uBg, uLineColor, uFadeDist` | Cheap |
| S4 | `ScreenMaterial` (project stages) | Webp screenshot + subtle scanline + hover RGB split + reveal wipe tinted by `ambientGlow` | `uMap, uHover, uReveal, uTime, uAccent` | Cheap |
| S5 | `GlitchTransitionEffect` (custom `postprocessing.Effect`) | Route transition: block displacement + RGB split for 280 ms | `uStrength, uSeed, uTime` | One fullscreen pass merged into the EffectPass. high/medium; low uses the DOM veil. |
| PP | Bloom (`mipmapBlur`, `luminanceThreshold 0.85`) | "Selective" bloom by giving emissive materials `toneMapped={false}` and values >1. **No `SelectiveBloom`** (it needs an extra pass and layers). | — | high full-res; medium `resolutionScale 0.5` |
| PP | ChromaticAberration (radial modulation, offset 0.0008) | Lens edge feel | — | high only |
| PP | Vignette + Noise | Merged in the same EffectPass, almost free | — | high, medium |

**Avatar material sketch (GLSL ES 3.0 via ShaderMaterial, `glslVersion: THREE.GLSL3`):**

```glsl
// vertex
out vec2 vUv;
uniform float uTime;
void main(){
  vUv = uv;
  vec3 p = position;
  p.y *= 1.0 + 0.004 * sin(uTime * 1.6);           // breathing; tilt is done on the mesh in JS
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}

// fragment
in vec2 vUv; out vec4 fragColor;
uniform sampler2D uPoseA, uPoseB, uWire, uMaskA;
uniform float uMix, uReveal, uTime, uFeather, uUseMask;
uniform vec2  uPointer;          // avatar-plane UV of the pointer (or auto sweep on touch)
uniform vec3  uBg, uEdgeColor;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+1.),f.x), f.y); }
float sdRoundBox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }

void main(){
  vec3 a = texture(uPoseA, vUv).rgb;
  vec3 b = texture(uPoseB, vUv).rgb;

  // 1. noise-threshold dissolve (no ghosting between differing silhouettes)
  float n = vnoise(vUv * 18.0) * 0.7 + vnoise(vUv * 64.0) * 0.3;
  float edge = 0.04;
  float t = smoothstep(uMix - edge, uMix + edge, n);          // 1 = still A
  vec3 col = mix(b, a, t);
  float rim = (1.0 - abs(t * 2.0 - 1.0)) * step(0.001, uMix) * step(uMix, 0.999);
  col += uEdgeColor * rim * 1.6;                              // >1 → picked up by bloom

  // 2. wireframe reveal: radial lens around pointer + horizontal scanline
  //    (only meaningful while the current pose is idle — guarded by the FSM)
  vec3 w = texture(uWire, vUv).rgb;
  float lens = 1.0 - smoothstep(0.10, 0.18, distance(vUv, uPointer));
  float scanY = fract(uTime * 0.12);
  float scan  = smoothstep(0.012, 0.0, abs(vUv.y - scanY));
  float r = clamp(uReveal * (lens + scan * 0.6), 0.0, 1.0);
  col = mix(col, w, r);
  col += uEdgeColor * scan * uReveal * 0.35;

  // 3. alpha: SDF edge feather (default) × optional precomputed matte
  float d = sdRoundBox(vUv - 0.5, vec2(0.5 - uFeather), 0.08);
  float alpha = 1.0 - smoothstep(-uFeather, 0.0, d);
  if (uUseMask > 0.5) alpha *= texture(uMaskA, vUv).r;
  col = mix(uBg, col, alpha);       // premultiply toward bg → no dark fringe

  fragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
```
Material flags: `transparent: true`, `depthWrite: false`, `toneMapped: false` (the pose JPEGs are already graded and must not be re-tonemapped). Textures use `SRGBColorSpace`, so they are sampled as linear and `colorspace_fragment` re-encodes them.

**Quality tiers**

| | high | medium | low | static |
|---|---|---|---|---|
| Canvas | yes | yes | yes | **none** (DOM `<img>` + CSS) |
| DPR | [1, 2] (touch ≤1.5) | [1, 1.5] | 1 | — |
| Composer | Bloom + CA + Vignette/Noise + Glitch, MSAA 4 | Bloom ½-res + Vignette + Glitch, MSAA 0 | **off** (glow faked in shader) | — |
| Particles | 12k | 4k | 1k | 0 |
| Stages mounted | ±1 station | ±1 | current only | — |
| Avatar LRU | 4 @1024 | 4 @1024 | 3 @640 (if variants exist) | `<img>` |
| Pointer parallax / lens | yes | yes | lens auto-sweep only | CSS crossfade |
| Target frame time | 16.7 ms | 16.7 ms | 16.7 ms (accepts 30 fps) | n/a |

**Initial detection** is a pure function `detectTier(inputs)`, so it can be unit-tested:
- → `static` if any of: no WebGL2, `saveData`, quick-view on, the renderer string matches `/SwiftShader|llvmpipe|Software/` (except when `?forceWebgl=1`, used by e2e), or a previous session context loss is flagged.
- → `low` if touch && (`deviceMemory ≤ 4` || `hardwareConcurrency ≤ 4`), or on an unknown touch device (iOS doesn't expose `deviceMemory`).
- → `high` if desktop && `hardwareConcurrency ≥ 8` && (`deviceMemory` undefined or ≥ 8).
- else `medium`.
- **Reduced motion is not a tier.** It sets `frameloop='demand'`, uses cuts, and keeps particles static.

At runtime, `<PerformanceMonitor flipflops={3} onDecline={stepDown} onIncline={stepUp} onFallback={() => setTier('low')}>`. Step-downs happen at most once per 4 s. If low still declines, go to `static`.

---

## 5. Avatar FSM (pure TS, `src/state/avatarMachine.ts`, no imports)

```ts
export type Pose = 'idle'|'welcome'|'coding'|'thinking'|'surprised'|'presenting'|'celebrate'|'coffee'|'headphones';
export type Section = 'lobby'|'works'|'stack'|'archive'|'about'|'contact'|'work';
export type AvatarEvent =
  | { type:'BOOT' } | { type:'SECTION'; section:Section } | { type:'PROJECT_OPEN'; slug:string }
  | { type:'PALETTE_OPEN' } | { type:'AVATAR_CLICK' } | { type:'CONTACT_ACTION' }
  | { type:'SOUND'; on:boolean } | { type:'ACTIVITY' } | { type:'TICK' };
export interface AvatarState {
  pose: Pose;            // what is shown
  base: Pose;            // what to return to after a reaction
  lockedUntil: number;   // reactions hold for a minimum time
  lastActivity: number;  // for idle → coffee
  clicks: number[];      // timestamps, sliding 1.5 s window
  sound: boolean;
  wireframe: boolean;    // reveal allowed only when pose === 'idle'
}
export function transition(s: AvatarState, e: AvatarEvent, now: number): AvatarState
export const TIMING = { welcomeHold: 2200, reactionHold: 1600, celebrateHold: 2400,
                        idleToCoffee: 25_000, clickWindow: 1500, clickStreak: 4 } as const;
```

**Rules** (in priority order; reactions do not interrupt each other until `lockedUntil`):
- `BOOT` → pose `welcome`, lock 2.2 s, then return to `base` (`idle`).
- `SECTION(s)` → `base` = map[s] (works→`presenting`, stack→`coding`, archive→`thinking`, about→`idle`, lobby→`idle`, contact→`idle`). If not locked, pose = base.
- `PROJECT_OPEN` → base `presenting`. `PALETTE_OPEN` → `thinking` (transient).
- `AVATAR_CLICK` pushes a timestamp. If 4 clicks land within 1.5 s → `surprised` (lock 1.6 s) and the click list is cleared.
- `CONTACT_ACTION` (copy email, mailto, LinkedIn) → `celebrate` (lock 2.4 s).
- `SOUND{on:true}` → base becomes `headphones` while sound is on, but section bases take precedence on `works`/`stack`. `SOUND{on:false}` → recompute base.
- `TICK`: if unlocked and `now - lastActivity > 25 s` and base ∈ {idle, headphones} → `coffee`. `ACTIVITY` resets `lastActivity`, and coffee returns to base.
- **Guard:** `wireframe = (pose === 'idle')`, because the wireframe image is pixel-aligned with idle only.

**Driving the shader:** a `useAvatarDriver()` hook in the Canvas watches `pose`. On change it calls `cache.ensure(next)` and waits for decode and `initTexture`, then sets `uPoseB = next`, animates `uMix` 0→1 (0.45 s, maath `damp`), and finally swaps A ← B and resets `uMix` to 0. If the texture isn't ready within 300 ms, it skips the animation and swaps when ready (no blank frame). `uReveal` damps toward `wireframe && pointerOverAvatar ? 1 : 0`. On touch it runs a slow auto-sweep.

**Timers:** a single 1 s `TICK` interval runs in the DOM layer (paused when hidden). There are no per-state `setTimeout`s, so the logic is deterministic and testable with a fake `now`, and Playwright `page.clock` can fast-forward it.

**Preloading:**
1. `idle` gets `<link rel="preload" as="image" fetchpriority="high">` because it is the LCP candidate.
2. After idle callback: `welcome` and `wireframe`.
3. Section-driven prefetch of the next base pose.
4. Leftovers load on `requestIdleCallback` but are only *decoded*, not uploaded, so the LRU stays at 4 GPU-resident.

**A11y mirror:** the DOM `<img id="avatar-mirror" alt={t('avatar.alt.'+pose)} data-avatar-state={pose}>` lives in the hero. It is visible when tier=static or before the canvas is ready, otherwise visually hidden (keeping its rect for the handoff). Do **not** use aria-live for pose changes (that would be noise). The canvas is `aria-hidden="true"`.

---

## 6. Web Audio synth (`src/audio/synth.ts`, lazily imported on first toggle)

- **Default muted.** No `AudioContext` exists until the user clicks the sound toggle. Creating one earlier causes a Chrome autoplay console warning and an iOS lock.
- **Unlock inside the click handler** (synchronously):

  ```ts
  ctx = new AudioContext({ latencyHint: 'interactive' })
  ctx.resume()
  // play a 1-sample silent buffer (iOS unlock)
  ```

  Listen to `ctx.onstatechange`. On iOS `'interrupted'`/`'suspended'`, resume on the next `pointerdown`. Suspend on `visibilitychange` hidden and resume on visible if enabled. Don't set `navigator.audioSession.type='playback'`, so the iOS silent switch is respected ('ambient' behaviour).
- **Graph:** voices → `master` GainNode (0.0 ↔ 0.5 via `setTargetAtTime(…, 0.03)`, no clicks) → `DynamicsCompressorNode` (threshold −18 dB, ratio 12, which acts as a limiter) → destination.
- **Patches:**

  | Patch | Synthesis | Gain | Throttle |
  |---|---|---|---|
  | `tick` (hover) | triangle 2.4 kHz, ±30 cents random detune, exp decay 25 ms | 0.03 | 1 per 60 ms, max 6 live voices |
  | `thump` (click) | sine 120 → 55 Hz pitch drop over 80 ms + 15 ms noise burst through lowpass 900 Hz | 0.12 | 1 per 90 ms |
  | `swell` (scene/route transition) | 2 detuned saws (±7 cents) → lowpass sweep 200 → 1200 Hz over 1.1 s, envelope 0 → 0.06 → 0 | 0.06 | 1 at a time; a new swell cancels the old one |
  | `chime` (celebrate, optional) | 2 sines in a fifth, 600 ms decay | 0.05 | — |

  Use one shared noise `AudioBuffer`. Stop and disconnect nodes on `ended` so nothing leaks.
- **Toggle UI:** an obvious button in TopBar with `aria-pressed`, a visible label ("Sound off" / "声音 关"), and the shortcut `M`. Sending `SOUND{on}` to the FSM gives the headphones pose.
- **Persistence:** `localStorage['cj-sound']='on'|'off'`. Even with a stored `'on'`, a new visit stays silent until the first user gesture, which then resumes audio. The button shows "On · tap to resume". Wrap storage access in try/catch, following the existing pattern.

---

## 7. i18n

- **Files:** `src/i18n/en.ts` (`export const en = {...} as const`) and `src/i18n/zh.ts` typed as `Dict<typeof en>`, where `type Dict<T> = { [K in keyof T]: T[K] extends string ? string : Dict<T[K]> }`. A missing or extra key is a **compile error**. `t()` keys are typed as `Path<typeof en>`.
- **Provider:** `LangProvider` (React context, ~60 LOC) holds `lang`, `setLang` and `t`. Initial value: `?lang=zh` query → `localStorage['cj-lang']` → `'en'` (EN default; don't auto-switch on `navigator.language`). On change: `document.documentElement.lang = lang==='zh' ? 'zh-Hans' : 'en'`, update `document.title` and the meta description, and fire a `langchange` event so camera anchors are re-measured. Switching is live, with no reload.
- **Project data without duplicating facts:** `src/data/portfolio.zh.ts` exports `Record<slug, ProjectZh>`. `ProjectZh` holds **only prose fields**: `shortLine, domain, role, caseStudy.{overview, challenge, tradeoffs, ownership}, architecturePoints[].{title, detail}, metricAnchor.label, slides[].caption`, plus `CAPABILITY_STRATA` titles/descriptions. Numbers, metric values, stacks, URLs, years and media paths are never present in the ZH file. `localizeProject(p, lang)` merges at read time, and EN is the fallback for any missing field. Facts remain single-sourced in `portfolio.config.ts`.
- **CJK fonts (no FOUT):** don't use a CJK webfont (Noto SC is MBs, and the sliced subsets stream in visibly). Instead:

  ```css
  :lang(zh-Hans) {
    --font-body: 'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei',
                 'Noto Sans CJK SC', 'Source Han Sans SC', sans-serif;
  }
  ```

  Do the same for display. Latin glyphs keep Inter / Plus Jakarta, and CJK uses system fonts that are already installed. Add `:lang(zh-Hans) h1,h2 { letter-spacing: 0 }` (negative tracking hurts CJK), `line-height` +0.1, and `line-break: strict`.
- **Palette search** matches both EN and ZH fields.

---

## 8. Routing, SEO, a11y

- **Keep the URL scheme exactly:** `/`, `/projects`, `/archive`, `/about`, `/work/:slug`, plus 404, using the existing `useRouter`. Each route maps to a camera station (`routeToStation(pathname)`, a pure function that gets unit-tested).
- **DOM overlay is the content:** every heading, paragraph, link, metric and contact item is semantic HTML. The canvas shows no text that isn't also in the DOM (with `aria-hidden`). Sections are `<section aria-labelledby>`, case studies use `<article>`, there's one `<h1>` per route, and a skip link is added.
- **Keyboard:** the existing ⌘K palette stays (it already has `role="dialog"`, `listbox`, `aria-selected` and arrow keys). Add commands: Quick view, Language, Sound, Reduced motion, Jump to section, Copy email. Tab order follows DOM order. On route change, focus moves to the route `<h1>` (`tabIndex=-1`). The palette keeps its focus trap and returns focus to the trigger. 3D hover affordances have DOM equivalents (cards are real links).
- **SEO/OG:** keep the existing `index.html` OG/Twitter tags, update `document.title` per route and language (already done per route), and refresh `og-cover.png` with the new avatar look. Don't add hreflang, because there are no separate ZH URLs. Vercel: add `avatar/` to the rewrite exclusion and set `Cache-Control: public, max-age=604800` (rename files on change if you want `immutable`).

---

## 9. Performance budget

| Metric | Budget | How it's measured |
|---|---|---|
| Initial JS (gz) | **≤ 170 KB** (today ~257) | `scripts/check-budget.mjs` reads `dist/.vite/manifest.json`, gzips the entry and its static imports, and compares against `budget.json`. Fails the gate. |
| Lazy 3D chunk (gz) | ≤ 350 KB | same script (dynamic-import subgraph) |
| CSS (gz) | ≤ 20 KB | same |
| Avatar download, first view | idle ≤ 100 KB (preloaded); first 3 poses ≤ 400 KB | e2e network log (sum of `/avatar/*`) |
| GPU textures resident | high ≤ 48 MB, mobile ≤ 24 MB | `renderer.info.memory.textures` × known sizes, exposed on `window.__perf` under `?debug` |
| Draw calls | high ≤ 60, medium ≤ 40, low ≤ 25 | `renderer.info.render.calls` (deterministic, so it can be asserted in headless e2e) |
| Triangles | ≤ 150k high, ≤ 60k low | `renderer.info.render.triangles` |
| Frame time | p95 ≤ 16.7 ms on high/med desktop; ≤ 16.7 ms target, ≤ 33 ms floor on low/mobile | `StatsGl` + PerformanceMonitor on real devices (MacBook Air M4, a real iPhone). **Not** in CI. |
| LCP | ≤ 2.0 s desktop, ≤ 2.5 s mobile (Lighthouse mobile throttling) | `PerformanceObserver('largest-contentful-paint')` in Playwright with CDP CPU 4× throttle, plus manual Lighthouse |
| CLS / INP | < 0.05 / < 200 ms | web-vitals observers in e2e (no dependency) |
| WebGL contexts | exactly 1; 0 "Context Lost" logs | e2e console scan |

---

## 10. Test strategy (fits the gate: typecheck → unit → build → e2e)

**1. `npm run typecheck`** (tsc 7 `--noEmit`). This is also where i18n key parity is enforced at compile time.

**2. `node --test scripts/*.test.mjs`** (Node 26 imports the `.ts` files directly):
- `portfolio-config.test.mjs` (existing, keep). It can now `import` the config instead of regex-reading it.
- `avatar-fsm.test.mjs`: BOOT → welcome → idle after 2.2 s; SECTION mapping; 4 clicks in 1.5 s → surprised, 3 clicks → no change; sound on → headphones; 25 s idle → coffee, activity → back; reactions not interrupted while locked; `wireframe` only when idle.
- `i18n.test.mjs`: key parity both directions; no empty strings; ZH ≠ EN except an allowlist (names, tech terms); every slug in `portfolio.zh.ts` exists in the config; array lengths match (`architecturePoints`, `slides`); **digit-parity heuristic** (every number in ZH prose also appears in the EN prose of the same field), which guards against fact drift.
- `quality-tier.test.mjs`: `detectTier()` truth table (saveData → static, SwiftShader → static, iOS-like → low, 8-core desktop → high).
- `route-station.test.mjs`: every route and slug maps to a station; unknown → 404 station.
- `import-boundary.test.mjs`: no value import of `three`/`@react-three` outside `src/three/`.
- `check-budget.mjs` (runs after build).

**3. `npm run build`.**

**4. Playwright e2e** (`@playwright/test@1.65.1`, `webServer: npm run build && vite preview --port 4173 --strictPort`; never against dev, because of the StrictMode remount):
- **Projects:**
  - `desktop` (Chromium 1440×900): `launchOptions.args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']`, URL `?forceWebgl=1` so SwiftShader isn't demoted to static.
  - `mobile` (Chromium 390×844, `isMobile`, `hasTouch`).
  - `no-webgl` (Chromium `--disable-3d-apis`): asserts the static fallback.
  - Optional `webkit-iphone`: needs `npx playwright install webkit` (a download, so ask first; only Chromium is cached locally).
- **Specs:**
  - Console/pageerror collector fails on any `error`, and on any message containing `Context Lost`. `response.status() >= 400` for same-origin requests fails the test (404s).
  - Every route: `/`, `/projects`, `/archive`, `/about`, every `/work/<slug>` (slugs imported from the config), and an unknown path → `<h1>` visible, title set, no errors.
  - No horizontal overflow: `documentElement.scrollWidth <= innerWidth` on every route at both widths.
  - i18n: click toggle → `html[lang="zh-Hans"]`, a known string changes, reload persists, toggle back.
  - Audio: an `addInitScript` wraps `window.AudioContext` with a counter. Assert `0` constructions after load, scroll and hover; assert toggle `aria-pressed=false`. Click → 1 context, `state==='running'`; the avatar mirror shows `data-avatar-state="headphones"`.
  - FSM: scroll to `#work` → `presenting`; `page.clock.install()` + `fastForward(26_000)` → `coffee`; 4 fast clicks on the avatar hit-area → `surprised`; copy email → `celebrate`.
  - ⌘K: `ControlOrMeta+K` → dialog; type "lawatan", Enter → URL `/work/mylawatan`, `<h1>` focused. "Copy email" is reachable in ≤ 3 keystrokes after opening.
  - Context loss: wait for `data-webgl="ready"`, then `canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()` → `data-webgl="lost"`, the mirror `<img>` is visible, and a body pixel is not white. Then `restoreContext()` → `ready`. Also assert `html[data-webgl-guard="on"]`. (Only in this spec is the "Context Lost" console line expected and allowlisted.)
  - Perf counters: under `?debug`, `__perf.calls <= tier budget` and `__perf.textures <= 6`.
  - Screenshots: 1440×900 and 390×844 per route with `animations:'disabled'` and `mask:[canvas]`. The canvas under SwiftShader is not pixel-stable, so these are saved as artefacts for review plus DOM-only baselines.
- **Headless WebGL limits:** Chrome no longer falls back to SwiftShader silently, so `--enable-unsafe-swiftshader` is required, together with `--use-angle=swiftshader`. Rendering runs on the CPU (expect roughly 5–15 fps at 1440×900 with postprocessing), so there are **no frame-time assertions in CI**. Wait on `data-*` state attributes, not frames. Float or half-float render targets may differ from real GPUs. None of this reproduces iOS Safari memory limits or the URL-bar resize, so do a manual check on a real iPhone before calling it done. Locally on the Mac, `headless:false` or `--use-angle=metal` uses the real GPU for spot perf checks.

---

## 11. Top technical risks

| # | Risk | Mitigation |
|---|---|---|
| 1 | **Luma key deletes black hair** (measured: hair luma 0.00 vs background 0.08–0.15) | Match the scene background to the image navy and use an SDF feather. Optional offline alpha masks. No luma key. |
| 2 | **iOS memory / context loss** (10 × 5.3 MB textures + composer targets at DPR 3) | LRU of 4 without mipmaps; DPR ≤ 1.5 on touch; low tier on iOS by default (no composer); 640 px variants; a 2nd loss forces static. |
| 3 | **three leaks into the initial chunk** (a stray value import or a manualChunks grouping) | `src/three/` boundary test, a single `lazy()` boundary, and a budget script on the manifest that fails the gate. |
| 4 | **Peer drift breaks installs** (R3F needs react <19.4; postprocessing needs three <0.188) | Exact pins (`-E`) for react, react-dom, three, @types/three, R3F, drei, r3f-pp, postprocessing. Upgrade as one set. |
| 5 | **Dev StrictMode / route remount triggers forceContextLoss** ("Context Lost" logs) | One persistent Canvas outside AnimatePresence; e2e on `vite preview`; restore by re-keying only after real loss. |
| 6 | **Scroll ↔ camera desync, iOS URL-bar resize thrash** | Native scroll; anchors re-measured on resize and language change; R3F resize debounce with `scroll:false`; `100lvh` canvas; dt clamp. |
| 7 | **Removing gsap/lenis/lottie regresses existing UI** (Hero timeline, ScrollTrigger refreshes, 4 Lottie icons) | Migrate each in its own commit with screenshots before and after; delete `ScrollTrigger.refresh` calls along with Lenis. |
| 8 | **Headless WebGL flakiness and slowness** | State-attribute assertions, a masked canvas, a separate no-WebGL project, generous timeouts, perf checked on real devices only. |
| 9 | **ZH translation alters facts** | Prose-only overlay; numbers live only in EN config; digit-parity test; human review of ZH copy by the owner. |
| 10 | **Audio/console noise** (autoplay warning, iOS interrupted state, stuck voices) | Create the context only in the toggle click; handle statechange; voice cap and throttles; stop and disconnect on `ended`; default muted, asserted in e2e. |

Also watch three r18x deprecation **warnings** (e.g. shadow-map type, Clock/Timer) that appear through R3F. They aren't errors, but check the console in the spike [verify].

**Suggested Phase-1 spike before building:** a single page with Canvas, the avatar material on `idle`/`wireframe`, and the LRU cache, plus `tsc` and `vite build`, measuring the lazy chunk size, console cleanliness, and iPhone memory. This answers every [verify] item above in about half a day.
