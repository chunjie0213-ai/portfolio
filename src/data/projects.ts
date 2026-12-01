/**
 * View-model layer: config facts → claim policy → language overlay.
 * Facts (numbers, stacks, URLs, media) only ever come from `portfolio.config.ts`.
 */
import {
  resolvePortfolioProjects,
  type ArchitecturePoint,
  type ProjectFormFactor,
  type ProjectMediaSlide,
  type ProjectRecord,
} from './portfolio.config.ts';
import { CLAIM_PATCHES, METRIC_TIER, type ClaimTier } from './claims.ts';
import { ENGINEERING_NOTES } from './engineering-notes.ts';
import { PROJECTS_ZH } from './portfolio.zh.ts';
import contributorsJson from './contributors.json' with { type: 'json' };

export type Lang = 'en' | 'zh';

export interface Contributor {
  login: string;
  role?: string;
  isOwner?: boolean;
  avatarUrl: string;
  htmlUrl: string;
}

export interface TeamInfo {
  isSolo: boolean;
  badge?: string;
  contributors: Contributor[];
}

export interface ViewMetric {
  tier: ClaimTier;
  value: number;
  decimals: number;
  prefix: string;
  suffix: string;
  label: string;
}

export interface ViewProject {
  index: number;
  slug: string;
  title: string;
  repoUrl: string;
  year: string;
  tier: 1 | 2;
  formFactor: ProjectFormFactor;
  primaryStack: string[];
  previewImage: string;
  secondaryImage?: string;
  demoVideoPath?: string;
  shortLine: string;
  domain: string;
  role: string;
  highlightMetric: string;
  metric: ViewMetric;
  overview: string;
  challenge: string;
  tradeoffs: string;
  ownership: string;
  points: ArchitecturePoint[];
  flow: string[];
  slides: ProjectMediaSlide[];
  notes: string[];
  team: TeamInfo | null;
}

const TEAM = contributorsJson as unknown as Record<string, TeamInfo>;

function applyPatch(p: ProjectRecord): ProjectRecord {
  const entry = CLAIM_PATCHES[p.slug];
  if (!entry) return p;
  const { patch } = entry;
  const cs = p.caseStudy;
  return {
    ...p,
    shortLine: patch.shortLine ?? p.shortLine,
    highlightMetric: patch.highlightMetric ?? p.highlightMetric,
    slides: p.slides.map((s, i) => (patch.slideCaptions?.[i] ? { ...s, caption: patch.slideCaptions[i] } : s)),
    caseStudy: {
      ...cs,
      ...(patch.caseStudy ?? {}),
      metricAnchor: { ...cs.metricAnchor, label: patch.metricLabel ?? cs.metricAnchor.label },
      architecturePoints: cs.architecturePoints.map((pt, i) => ({ ...pt, ...(patch.architecturePoints?.[i] ?? {}) })),
      architectureFlow: cs.architectureFlow.map((node, i) => patch.architectureFlow?.[i] ?? node),
    },
  };
}

function toView(p: ProjectRecord, index: number, lang: Lang): ViewProject {
  const cs = p.caseStudy;
  const zh = lang === 'zh' ? PROJECTS_ZH[p.slug] : undefined;
  const pick = <T,>(zhValue: T | undefined, enValue: T): T => (zhValue !== undefined && zhValue !== '' ? zhValue : enValue);
  return {
    index,
    slug: p.slug,
    title: p.title,
    repoUrl: p.repoUrl,
    year: p.year,
    tier: p.tier,
    formFactor: p.formFactor,
    primaryStack: p.primaryStack,
    previewImage: p.previewImage,
    secondaryImage: p.secondaryImage,
    demoVideoPath: p.demoVideoPath,
    shortLine: pick(zh?.shortLine, p.shortLine),
    domain: pick(zh?.domain, p.domain),
    role: pick(zh?.role, p.role),
    highlightMetric: pick(zh?.highlightMetric, p.highlightMetric),
    metric: {
      tier: METRIC_TIER[p.slug] ?? 'B',
      value: cs.metricAnchor.value,
      decimals: cs.metricAnchor.decimals ?? 0,
      prefix: cs.metricAnchor.prefix ?? '',
      suffix: cs.metricAnchor.suffix,
      label: pick(zh?.metricLabel, cs.metricAnchor.label),
    },
    overview: pick(zh?.overview, cs.overview),
    challenge: pick(zh?.challenge, cs.challenge),
    tradeoffs: pick(zh?.tradeoffs, cs.tradeoffs),
    ownership: pick(zh?.ownership, cs.ownership),
    points: cs.architecturePoints.map((pt, i) => ({
      title: pick(zh?.architecturePoints[i]?.title, pt.title),
      detail: pick(zh?.architecturePoints[i]?.detail, pt.detail),
    })),
    flow: cs.architectureFlow.map((node, i) => pick(zh?.architectureFlow[i], node)),
    slides: p.slides.map((s, i) => ({ ...s, caption: pick(zh?.slideCaptions[i], s.caption) })),
    notes: (ENGINEERING_NOTES[p.slug] ?? []).map((note, i) => pick(zh?.notes[i], note.text)),
    team: TEAM[p.slug] ?? null,
  };
}

const RESOLVED = resolvePortfolioProjects().allProjects.map(applyPatch);

export const PROJECT_SLUGS: readonly string[] = RESOLVED.map((p) => p.slug);

const cache = new Map<Lang, ViewProject[]>();

export function getProjects(lang: Lang): ViewProject[] {
  let list = cache.get(lang);
  if (!list) {
    list = RESOLVED.map((p, i) => toView(p, i, lang));
    cache.set(lang, list);
  }
  return list;
}

/** English source after claim patches: the reference the ZH overlay must translate. */
export function getPatchedSource(): ProjectRecord[] {
  return RESOLVED;
}

export function formatMetric(m: ViewMetric): string {
  return `${m.prefix}${m.value.toFixed(m.decimals)}${m.suffix}`;
}

/* ------------------------------------------------------------------ */
/* Stack map, derived from each project's primaryStack (no cross-links) */
/* ------------------------------------------------------------------ */

export type StackGroup = 'languages' | 'web' | 'apps' | 'data' | 'ai' | 'quality';

const STACK_GROUP: Record<string, StackGroup> = {
  TypeScript: 'languages',
  Python: 'languages',
  Dart: 'languages',
  JavaScript: 'languages',
  'Java 17': 'languages',
  'PHP 8': 'languages',
  'Next.js': 'web',
  React: 'web',
  'Node.js / Express': 'web',
  FastAPI: 'web',
  'Tailwind CSS': 'web',
  ApexCharts: 'web',
  Stripe: 'web',
  PHPMailer: 'web',
  Streamlit: 'web',
  Tkinter: 'apps',
  Flutter: 'apps',
  Supabase: 'data',
  PostGIS: 'data',
  'Edge Functions': 'data',
  'MySQL PDO': 'data',
  'Google Maps': 'data',
  'Custom HashMap': 'data',
  'LinkedList ADT': 'data',
  'Flat-File DAO': 'data',
  OpenCV: 'ai',
  YOLOv8s: 'ai',
  PyTorch: 'ai',
  Groq: 'ai',
  TensorFlow: 'ai',
  Keras: 'ai',
  'TF-IDF': 'ai',
  'Random Forest': 'ai',
  LightGBM: 'ai',
  XGBoost: 'ai',
  Playwright: 'quality',
};

export interface StackEntry {
  name: string;
  group: StackGroup;
  slugs: string[];
}

/**
 * Config stack labels → canonical tool names, so one tool is counted once
 * ("Supabase PostGIS" is Supabase + PostGIS; "Groq LLM" is Groq).
 */
const STACK_ALIASES: Record<string, string[]> = {
  'Supabase PostGIS': ['Supabase', 'PostGIS'],
  'Groq LLM': ['Groq'],
};

export function canonicalTools(label: string): string[] {
  return STACK_ALIASES[label] ?? [label];
}

export function getStackMap(): StackEntry[] {
  const map = new Map<string, StackEntry>();
  for (const p of RESOLVED) {
    for (const name of p.primaryStack.flatMap(canonicalTools)) {
      const entry = map.get(name) ?? { name, group: STACK_GROUP[name] ?? 'web', slugs: [] };
      if (!entry.slugs.includes(p.slug)) entry.slugs.push(p.slug);
      map.set(name, entry);
    }
  }
  const order: StackGroup[] = ['languages', 'web', 'apps', 'data', 'ai', 'quality'];
  return [...map.values()].sort(
    (a, b) => order.indexOf(a.group) - order.indexOf(b.group) || b.slugs.length - a.slugs.length || a.name.localeCompare(b.name)
  );
}
