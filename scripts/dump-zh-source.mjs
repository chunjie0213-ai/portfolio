// Dev helper: prints the English prose (after claim patches) that portfolio.zh.ts must translate.
import { getPatchedSource } from '../src/data/projects.ts';
import { ENGINEERING_NOTES } from '../src/data/engineering-notes.ts';
const out = {};
for (const p of getPatchedSource()) {
  const cs = p.caseStudy;
  out[p.slug] = {
    shortLine: p.shortLine, domain: p.domain, role: p.role, highlightMetric: p.highlightMetric,
    metricLabel: cs.metricAnchor.label, overview: cs.overview, challenge: cs.challenge,
    tradeoffs: cs.tradeoffs, ownership: cs.ownership,
    architecturePoints: cs.architecturePoints, architectureFlow: cs.architectureFlow,
    slideCaptions: p.slides.map((s) => s.caption),
    notes: (ENGINEERING_NOTES[p.slug] ?? []).map((n) => n.text),
  };
}
console.log(JSON.stringify(out, null, 2));
