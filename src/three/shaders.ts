/**
 * GLSL for the HALF-RENDERED world. All "post" effects (chromatic split, glitch, glow)
 * live inside materials: no EffectComposer, no extra full-screen passes.
 */

export const VERT_UV = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const NOISE = /* glsl */ `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
`;

/**
 * Avatar "vitrine" material.
 * - Pose change: noise-threshold dissolve with an amber edge (no double-exposure ghosting).
 * - The Seam: wireframe pose shows in UV x ∈ [0.5, uLine] only (the wire art exists only
 *   on the right half). An amber hairline with an RGB split marks uLine.
 * - Edge feather into transparency so the plate melts into the matching page background.
 */
export const AVATAR_FRAG = /* glsl */ `
uniform sampler2D uPoseA;
uniform sampler2D uPoseB;
uniform sampler2D uWire;
uniform float uMix;
uniform float uLine;
uniform float uScanY;
uniform float uScan;
uniform float uTime;
uniform float uHasWire;
uniform float uFlash;
uniform vec3 uAccent;
uniform vec3 uBgLin;
varying vec2 vUv;
${NOISE}

void main() {
  vec2 uv = vUv;
  vec3 a = texture2D(uPoseA, uv).rgb;
  vec3 b = texture2D(uPoseB, uv).rgb;

  // 1. Pose dissolve. The amber edge only lives on the figure (not the plate background),
  //    so a pose change reads as the toy re-rendering, not as noise on the backdrop.
  float n = vnoise(uv * 22.0) * 0.65 + vnoise(uv * 70.0) * 0.35;
  float edgeW = 0.03;
  float keepA = smoothstep(uMix - edgeW, uMix + edgeW, n);
  vec3 col = mix(b, a, keepA);
  float dissolving = step(0.001, uMix) * step(uMix, 0.999);
  float figure = max(smoothstep(0.025, 0.09, distance(a, uBgLin)), smoothstep(0.025, 0.09, distance(b, uBgLin)));
  float rim = (1.0 - abs(keepA * 2.0 - 1.0));
  rim = rim * rim * dissolving * figure;
  col += uAccent * rim * 0.55;

  // 2. The Seam (wireframe half, right side only)
  float inWire = uHasWire * step(0.5, uv.x) * (1.0 - smoothstep(uLine - 0.004, uLine, uv.x));
  if (inWire > 0.0) {
    vec3 w = texture2D(uWire, uv).rgb;
    float band = exp(-pow((uv.y - uScanY) * 9.0, 2.0)) * uScan;
    w += vec3(0.20, 0.55, 0.65) * band * 0.35;
    col = mix(col, w, inWire);
  }
  float dLine = abs(uv.x - uLine);
  float lineOn = uHasWire * step(0.5005, uLine) * step(uLine, 0.995);
  float hair = smoothstep(0.0035, 0.0, dLine) * lineOn;
  float halo = exp(-dLine * 90.0) * 0.35 * lineOn;
  if (hair + halo > 0.001) {
    float split = 0.006 * (hair + halo);
    float r = texture2D(uPoseA, uv + vec2(split, 0.0)).r;
    float bl = texture2D(uPoseA, uv - vec2(split, 0.0)).b;
    col = mix(col, vec3(r, col.g, bl), clamp(halo * 2.0, 0.0, 1.0));
    col += uAccent * (hair * 1.1 + halo);
  }

  // 3. Reaction flash (surprised / celebrate)
  float onFigure = smoothstep(0.025, 0.09, distance(col, uBgLin));
  col += uAccent * uFlash * 0.12 * onFigure * (0.6 + 0.4 * vnoise(uv * 8.0 + uTime));

  // 4. Edge feather (soft rounded square)
  vec2 q = abs(uv - 0.5) * 2.0;
  float d = max(q.x, q.y);
  float alpha = 1.0 - smoothstep(0.86, 0.995, d);
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`;

/**
 * Project screen: real screenshot, revealed once by a short block glitch with an RGB split,
 * then completely clean (screenshots are evidence; no permanent scanlines).
 * Optional second texture + vertical sweep (used by the HRIPCB bench: raw → real YOLO output).
 */
export const SCREEN_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform sampler2D uMapB;
uniform float uHasB;
uniform float uSweep;
uniform float uReveal;
uniform float uTime;
uniform float uHover;
uniform vec3 uAccent;
varying vec2 vUv;
${NOISE}

void main() {
  vec2 uv = vUv;
  float glitch = (1.0 - uReveal);
  float rowId = floor(uv.y * 24.0);
  float jitter = (hash(vec2(rowId, floor(uTime * 30.0))) - 0.5) * 0.08 * glitch * step(0.55, hash(vec2(rowId, 3.0)));
  vec2 g = vec2(uv.x + jitter, uv.y);
  float split = 0.012 * glitch + 0.0025 * uHover;
  vec3 col;
  col.r = texture2D(uMap, g + vec2(split, 0.0)).r;
  col.g = texture2D(uMap, g).g;
  col.b = texture2D(uMap, g - vec2(split, 0.0)).b;

  if (uHasB > 0.5) {
    vec3 b = texture2D(uMapB, g).rgb;
    float m = step(uv.x, uSweep);
    col = mix(col, b, m);
    float laser = smoothstep(0.004, 0.0, abs(uv.x - uSweep)) * step(0.001, uSweep) * step(uSweep, 0.999);
    col += uAccent * laser * 1.2;
  }

  float shown = step(hash(vec2(rowId, 7.0)) * 0.9, uReveal);
  col *= mix(0.0, 1.0, shown);
  col += uAccent * (1.0 - shown) * 0.06;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

/** Guard-moment flash: an additive amber pulse that fades with distance from the centre. */
export const FLASH_FRAG = /* glsl */ `
uniform float uAmount;
uniform vec3 uAccent;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float ring = smoothstep(1.0, 0.6, d) * smoothstep(0.2, 0.55, d);
  gl_FragColor = vec4(uAccent * ring * uAmount, ring * uAmount);
}
`;
