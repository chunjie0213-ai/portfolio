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
 * Avatar material (v2): RGBA cut-out poses on a subdivided plane.
 * - Vertex: a soft depth dome (per pose) pushes the toy forward, so yaw/parallax reads as a
 *   solid figure, plus a bobble-head sway that only bends the upper body.
 * - Pose change: noise dissolve with an accent edge on the figure only.
 * - The Seam: the wireframe pose shows in UV x ∈ [0.5, uLine] (wire art exists on the right
 *   half only), with an accent hairline and a small chromatic split.
 */
export const AVATAR_VERT = /* glsl */ `
uniform sampler2D uDepthA;
uniform sampler2D uDepthB;
uniform float uMix;
uniform float uDepth;
uniform float uSway;
uniform float uSquash;
varying vec2 vUv;
void main() {
  vUv = uv;
  float d = mix(texture2D(uDepthA, uv).r, texture2D(uDepthB, uv).r, uMix);
  vec3 p = position;
  p.z += d * uDepth;
  float upper = smoothstep(0.5, 0.92, uv.y);
  p.x += uSway * upper * (uv.y - 0.5) * 0.9;
  p.z += abs(uSway) * upper * 0.05;
  // squash & stretch around the pedestal (bottom) so the feet stay planted
  float fromBase = uv.y - 0.06;
  p.y += fromBase * 2.0 * (uSquash * -0.10);
  p.x *= 1.0 + uSquash * 0.06 * smoothstep(0.1, 0.6, uv.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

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
uniform float uGlint;
uniform vec3 uAccent;
varying vec2 vUv;
${NOISE}

void main() {
  vec2 uv = vUv;
  vec4 a = texture2D(uPoseA, uv);
  vec4 b = texture2D(uPoseB, uv);

  // Pose swap: premultiplied crossfade (never punches holes where the two silhouettes differ).
  // It is short and paired with a squash-and-stretch on the mesh, so it reads as a toy "pop".
  float t = smoothstep(0.0, 1.0, uMix);
  float al = a.a * (1.0 - t) + b.a * t;
  vec3 pre = a.rgb * a.a * (1.0 - t) + b.rgb * b.a * t;
  vec4 col = vec4(al > 0.0001 ? pre / al : vec3(0.0), al);

  float inWire = uHasWire * step(0.506, uLine) * step(0.5, uv.x) * (1.0 - smoothstep(uLine - 0.004, uLine, uv.x));
  if (inWire > 0.0) {
    vec4 w = texture2D(uWire, uv);
    float band = exp(-pow((uv.y - uScanY) * 9.0, 2.0)) * uScan;
    w.rgb += vec3(0.25, 0.65, 0.75) * band * 0.4 * w.a;
    col = mix(col, w, inWire);
  }
  float dLine = abs(uv.x - uLine);
  // The hairline fades in with the seam's opening, so a nearly closed seam never leaves a
  // stray line down the middle of the figure.
  float lineOn = uHasWire * smoothstep(0.505, 0.54, uLine) * step(uLine, 0.995);
  float hair = smoothstep(0.004, 0.0, dLine) * lineOn;
  float halo = exp(-dLine * 70.0) * 0.4 * lineOn;
  if (hair + halo > 0.001) {
    float split = 0.007 * (hair + halo);
    float r = texture2D(uPoseA, uv + vec2(split, 0.0)).r;
    float bl = texture2D(uPoseA, uv - vec2(split, 0.0)).b;
    col.rgb = mix(col.rgb, vec3(r, col.g, bl), clamp(halo * 2.0, 0.0, 1.0) * col.a);
    float line = hair * smoothstep(0.02, 0.06, uv.y) * smoothstep(0.995, 0.95, uv.y);
    col.rgb = mix(col.rgb, uAccent, line);
    col.a = max(col.a, line);
  }
  // Reaction flash: a short brightening of the figure itself (adding a hue would stain dark
  // parts such as the pedestal).
  col.rgb = mix(col.rgb, min(col.rgb * 1.35 + 0.06, vec3(1.0)), uFlash * 0.55 * col.a);
  // Glasses glint: a thin diagonal light band sweeps across the lens zone once.
  float lens = smoothstep(0.66, 0.70, uv.y) * smoothstep(0.80, 0.76, uv.y) * smoothstep(0.36, 0.40, uv.x) * smoothstep(0.64, 0.60, uv.x);
  float band = exp(-pow(((uv.x + (uv.y - 0.73) * 0.8) - mix(0.30, 0.72, uGlint)) * 38.0, 2.0));
  col.rgb += vec3(1.0) * band * lens * step(0.001, uGlint) * step(uGlint, 0.999) * 0.55 * col.a;
  if (col.a < 0.003) discard;
  gl_FragColor = col;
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
