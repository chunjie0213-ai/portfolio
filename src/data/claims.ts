/**
 * Claim policy overlay (honesty layer).
 *
 * `portfolio.config.ts` stays the single source of facts and is NOT edited here.
 * This file only (a) tiers each headline metric by evidence and (b) rewords a few
 * phrases that the Phase-1 audit found inconsistent with the project's own screenshots
 * or trade-offs. Every patch states its reason so the owner can review or revert it.
 *
 * Tier A — evidenced (visible in a screenshot or verified by a test): may be shown large.
 * Tier B — owner-stated, no public source: shown in body text only.
 * Tier C — label and number disagree: hidden until the owner fixes it.
 */
import type { ArchitecturePoint } from './portfolio.config.ts';

export type ClaimTier = 'A' | 'B' | 'C';

export const METRIC_TIER: Record<string, ClaimTier> = {
  mylawatan: 'C', // "16 States" labelled as RBAC coverage (audit flag 1)
  'hripcb-lab': 'B',
  mysumber: 'C', // "14 States" labelled as zero client keys (audit flag 1)
  'ecosec-constructguard': 'A', // 48.6 visible in constructguard-dashboard.webp
  truebites: 'A', // 602 visible in truebites-admin.webp
  'tarumt-chatbot': 'B',
  'obesity-prediction': 'A', // verified against app.py by portfolio-config test
  'tarumt-library': 'B',
  'homez-ecommerce': 'B',
};

export interface ProjectTextPatch {
  shortLine?: string;
  highlightMetric?: string;
  metricLabel?: string;
  caseStudy?: Partial<Record<'overview' | 'challenge' | 'tradeoffs' | 'ownership', string>>;
  architecturePoints?: Record<number, Partial<ArchitecturePoint>>;
  architectureFlow?: Record<number, string>;
  slideCaptions?: Record<number, string>;
}

export const CLAIM_PATCHES: Record<string, { reason: string; patch: ProjectTextPatch }> = {
  'hripcb-lab': {
    reason: 'The 179 runs are a team-wide count (Streamlit screenshot shows 4 modules); owner scope is Gaussian + BBHE.',
    patch: {
      shortLine: 'PCB defect detection benchmark comparing preprocessing filters on one frozen YOLOv8s detector.',
      metricLabel: 'Validation F1 after Gaussian (k=5, σ=1.0); 179 runs across the 4-member team',
      caseStudy: {
        challenge:
          'Retraining a detector per image filter mixes training variance with preprocessing quality across 179 team-wide parameter sweeps.',
        tradeoffs:
          'Kept YOLOv8s weights frozen across all 179 team runs instead of retraining per filter, isolating true preprocessing impact.',
      },
      slideCaptions: { 1: 'Streamlit Parameter & Batch Lab · 179 Team-Wide Runs' },
    },
  },
  'ecosec-constructguard': {
    reason: 'Stated trade-off says state is hydrated from scenario JSON, so "Live" overstates the data source.',
    patch: {
      shortLine: 'Cloud security and carbon command center linking misconfigurations to scenario-driven energy waste.',
      highlightMetric: 'URES Engine · HILTI Track',
      metricLabel: 'Unified Risk-Energy Score (0.6 Security + 0.4 Carbon Waste) on scenario data',
      slideCaptions: {
        0: 'URES Scoring & Attack Simulation Walkthrough',
        1: 'Energy & Carbon Monitoring · Scenario-Driven Cloud Waste Telemetry',
      },
    },
  },
  'obesity-prediction': {
    reason: 'The input form includes gender, age and family history, which are not modifiable habits; "~99%" has no source.',
    patch: {
      architecturePoints: {
        0: {
          detail: 'Dropped Height, Weight, and SMOKE so splits rely on the 13 remaining survey features, not the BMI formula.',
        },
      },
      architectureFlow: { 0: '13 Survey Inputs' },
      caseStudy: {
        tradeoffs:
          'Gave up near-perfect BMI formula reconstruction so predictions reflect dietary, activity, and lifestyle signals.',
      },
    },
  },
  'tarumt-library': {
    reason: 'Average-case O(1) is a property of hashing; the project did not "prove" it.',
    patch: {
      shortLine: 'Java 17 library engine built from scratch on custom HashMap and LinkedList ADTs.',
      caseStudy: {
        tradeoffs:
          'Writing custom hash-bucket chaining required strict hashCode/equals invariants in exchange for average-case O(1) lookups over linear list scans.',
      },
    },
  },
};
