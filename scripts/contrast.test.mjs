import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// WCAG 2.x contrast for every text token on its own theme side (read from index.css).
const css = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'src', 'index.css'), 'utf8');

function block(selector) {
  const i = css.indexOf(selector + ' {');
  assert.ok(i >= 0, `missing ${selector}`);
  return css.slice(i, css.indexOf('}', i));
}
const token = (b, name) => {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(b);
  assert.ok(m, `missing --${name}`);
  return m[1];
};
function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

for (const [side, sel] of [['toy', "html[data-side='toy']"], ['engine', "html[data-side='engine']"], ['signal', "html[data-side='signal']"]]) {
  test(`contrast ≥ 4.5:1 for text tokens on the ${side} side`, () => {
    const b = side === 'toy' ? block(":root,\nhtml[data-side='toy']") : block(sel);
    const bg = token(b, 'bg');
    const surface = token(b, 'surface');
    for (const name of ['ink', 'ink-2', 'muted', 'accent-text']) {
      const fg = token(b, name);
      assert.ok(ratio(fg, bg) >= 4.5, `${side} --${name} on bg = ${ratio(fg, bg).toFixed(2)}`);
      assert.ok(ratio(fg, surface) >= 4.5, `${side} --${name} on surface = ${ratio(fg, surface).toFixed(2)}`);
    }
    assert.ok(ratio(token(b, 'accent-ink'), token(b, 'accent')) >= 4.5, `${side} button text on accent`);
  });
}

test('accent used as text goes through --accent-text, never raw --accent', () => {
  const offenders = [...css.matchAll(/(^|\n)([^{}\n]+)\{[^}]*?\n\s*color:\s*var\(--accent\);/g)].map((m) => m[2].trim());
  assert.deepEqual(offenders.filter((s) => !s.includes('topbar__dot')), []);
});
