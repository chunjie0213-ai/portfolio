export type ProjectTier = 1 | 2;

export type CapabilityStratumId =
  | 'frontend'
  | 'fullstack'
  | 'data-infra'
  | 'applied-ai';

export type ProjectFormFactor =
  | 'yolo-hud'
  | 'iphone-3d'
  | 'web-portal'
  | 'ai-chat'
  | 'ml-predictor'
  | 'cli-terminal';

export interface ArchitecturePoint {
  /** Short bold title (<= 6 words) */
  title: string;
  /** Single factual sentence (<= 15 words) */
  detail: string;
}

export interface ProjectMetricAnchor {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix: string;
  label: string;
}

export interface ProjectCaseStudy {
  overview: string;
  challenge: string;
  metricAnchor: ProjectMetricAnchor;
  architecturePoints: ArchitecturePoint[];
  architectureFlow: string[];
  tradeoffs: string;
  ownership: string;
}

export type ProjectMediaSlide =
  | {
      kind: 'video';
      src: string;
      poster: string;
      caption: string;
    }
  | {
      kind: 'image';
      src: string;
      caption: string;
    }
  | {
      kind: 'yolo-hud';
      caption: string;
    }
  | {
      kind: 'iphone-3d';
      caption: string;
    }
  | {
      kind: 'mobile-pair';
      images: [string, string];
      labels: [string, string];
      caption: string;
    };

export interface ProjectRecord {
  repoName: string;
  slug: string;
  title: string;
  /** Concise 1-sentence factual summary (<= 18 words, zero AI cliches) */
  shortLine: string;
  tier: ProjectTier;
  year: string;
  domain: string;
  role: string;
  highlightMetric: string;
  formFactor: ProjectFormFactor;
  /** Project-adaptive ambient glow color (CSS radial-gradient color) */
  ambientGlow: string;
  /** Top 3 core tags shown on Selected Work cards; full list shown in Case Study */
  primaryStack: string[];
  strata: CapabilityStratumId[];
  /** Primary real product screenshot (.webp) */
  previewImage: string;
  /** Secondary real product screenshot (.webp) */
  secondaryImage?: string;
  /** Silent looping real demo video (.mp4) in public/demos/ */
  demoVideoPath?: string;
  /** Curated real media slides rendered in the unified Case Study <ProjectMediaSlider /> */
  slides: ProjectMediaSlide[];
  repoUrl: string;
  liveUrl?: string;
  sandboxUrl?: string;
  caseStudy: ProjectCaseStudy;
}

export interface ProjectOverride {
  tierOverride?: ProjectTier;
  previewImage?: string;
  demoVideoPath?: string;
  liveUrl?: string;
  sandboxUrl?: string;
  repoUrl?: string;
  highlightMetric?: string;
}

export interface PortfolioOverrides {
  pinnedOrder: string[];
  hiddenRepos: string[];
  projects: Record<string, ProjectOverride>;
}

export interface CapabilityTechItem {
  name: string;
  /** Project slugs that use this technology in production */
  projectSlugs: string[];
}

export interface CapabilityStratum {
  id: CapabilityStratumId;
  index: string;
  title: string;
  /** Concise single sentence (<= 12 words) */
  description: string;
  accentColor: string;
  /** Curated 2-3 verified project slugs pinned at bottom of the vertical pillar */
  featuredProjectSlugs: string[];
  technologies: CapabilityTechItem[];
}

export interface RecognitionItem {
  year: string;
  title: string;
  organization: string;
}

export interface ClassifiedActionLink {
  url: string;
  label: string;
  isSandbox: boolean;
  caption?: string;
}

export const PROFILE_CONFIG = {
  name: 'Tan Chun Jie',
  headline: 'Full-Stack & Applied AI Engineer',
  internshipWindow: 'Jun to Nov 2027',
  internshipWindowShort: 'Jun - Nov 2027',
  internshipDuration: '5-Month Internship (Jun to Nov 2027)',
  targetRoles: 'Software Engineering, Full-Stack, Backend, or Applied AI',
  heroSummary:
    'Final-year Software Engineering (Honours) student at TAR UMT, Malaysia. I build Next.js and Supabase web platforms, Flutter apps, and YOLOv8 pipelines, and I am seeking a 5-month Software Engineering or Applied AI internship from June to November 2027.',
  footerCta:
    "Looking for a 5-month Software Engineering or Applied AI internship (Jun to Nov 2027). Let's talk.",
  aboutBio:
    'Final-year Software Engineering (Honours) student at TAR UMT in Kuala Lumpur, graduating November 2027. I focus on multi-role web backends, Flutter mobile apps, and reproducible computer vision benchmarks, and I am looking for a 5-month internship from June to November 2027.',
  locationLabel: 'Kuala Lumpur, Malaysia',
  timezone: 'Asia/Kuala_Lumpur',
  gmtLabel: 'GMT+8',
  email: 'chunjie0213@gmail.com',
  phoneDisplay: '+60 14-388 2368',
  phoneHref: 'tel:+60143882368',
  phoneCopyValue: '+60 14-388 2368',
  githubUrl: 'https://github.com/chunjie0213-ai',
  githubHandle: 'chunjie0213-ai',
  linkedinUrl: 'https://www.linkedin.com/in/tanchunjie-profile',
} as const;

export const PORTFOLIO_OVERRIDES: PortfolioOverrides = {
  pinnedOrder: [
    'MyWisata-Malaysia-Tourism-Portal',
    'HRIPCB-Preprocessing-Lab',
    'mySumber',
    'EcoSec-ConstructGuard',
    'TrueBites',
    'tarumt-ai-chatbot',
    'obesity-level-prediction',
    'TARUMT-Library-System',
    'homez-ecommerce',
  ],
  hiddenRepos: [
    'chunjie0213-ai',
    'tarumt-timetable-privacy',
  ],
  projects: {},
};

export function isSandboxHost(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    return (
      host.endsWith('.streamlit.app') ||
      host === 'share.streamlit.io' ||
      (host.includes('huggingface.co') && path.startsWith('/spaces/'))
    );
  } catch {
    return false;
  }
}

export function getPrimaryExternalAction(project: ProjectRecord): ClassifiedActionLink | null {
  const candidate = project.liveUrl || project.sandboxUrl;
  if (!candidate) return null;

  const sandbox = isSandboxHost(candidate) || (!project.liveUrl && Boolean(project.sandboxUrl));
  if (sandbox) {
    return {
      url: candidate,
      label: 'Launch Interactive Sandbox',
      isSandbox: true,
      caption: 'Cloud sandbox: may take a few seconds to wake on first load',
    };
  }

  return {
    url: candidate,
    label: 'Visit Live Site',
    isSandbox: false,
  };
}

const DISCOVERED_PROJECTS: ProjectRecord[] = [
  {
    repoName: 'MyWisata-Malaysia-Tourism-Portal',
    slug: 'mylawatan',
    title: 'MYLawatan',
    shortLine: 'Multi-role Malaysia tourism commerce portal with stall-scoped QR pass verification.',
    tier: 1,
    year: '2026',
    domain: 'Full-Stack Commerce & RBAC',
    role: 'Team Lead · Vendor & Outlet Module Owner',
    highlightMetric: 'Server-side RBAC · Stripe Webhooks',
    formFactor: 'web-portal',
    ambientGlow: 'rgba(16, 185, 129, 0.25)',
    primaryStack: ['Next.js', 'TypeScript', 'Supabase', 'Stripe', 'Playwright'],
    strata: ['frontend', 'fullstack', 'data-infra'],
    previewImage: '/projects/mylawatan-landing.webp',
    secondaryImage: '/projects/mylawatan-vendor-overview.webp',
    demoVideoPath: '/demos/mylawatan.mp4',
    slides: [
      {
        kind: 'image',
        src: '/projects/mylawatan-landing.webp',
        caption: 'Customer Discovery Portal · State Destination Rail',
      },
      {
        kind: 'image',
        src: '/projects/mylawatan-events-live.webp',
        caption: 'Pop-Up Events Directory · Live Stall Pre-Orders',
      },
      {
        kind: 'image',
        src: '/projects/mylawatan-vendor-overview.webp',
        caption: 'Vendor Portal Overview · 30-Day Revenue & Sales Analytics',
      },
      {
        kind: 'image',
        src: '/projects/mylawatan-vendor-scanner.webp',
        caption: 'Redemption Desk · Stall-Scoped QR & Code 128 Verification',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/MyWisata-Malaysia-Tourism-Portal',
    caseStudy: {
      overview:
        'Multi-role Malaysia tourism discovery, pre-order, and pop-up event platform built on Next.js App Router, Supabase (PostgreSQL + RLS), and Stripe.',
      challenge:
        'Pop-up event staff must verify and redeem QR passes quickly without accessing vendor payouts or neighboring stalls, while blocking duplicate redemptions.',
      metricAnchor: {
        value: 16,
        decimals: 0,
        suffix: ' States',
        label: 'Multi-role Customer, Vendor & Event Staff RBAC coverage',
      },
      architecturePoints: [
        {
          title: 'Stall-Scoped Event Staff RBAC',
          detail: 'Owner-approved invite tokens grant scan and redeem access only to the assigned event stall.',
        },
        {
          title: 'Idempotent QR & Webhook Locks',
          detail: 'PostgreSQL row locks and Stripe webhook idempotency prevent replay and double redemptions.',
        },
        {
          title: 'Vendor & Multi-Outlet Studio',
          detail: 'Manages outlet profiles, 30-day revenue analytics, promotion refunds, and media reference checks.',
        },
        {
          title: 'Playwright & Vitest QA Contracts',
          detail: 'Automated suites verify role isolation, localization, and disposable-database migration safety.',
        },
      ],
      architectureFlow: [
        'Customer Pre-Order',
        'Signed Stall QR Pass',
        'Staff @zxing Scanner',
        'Supabase RLS Lock',
        'Vendor Wallet Credit',
      ],
      tradeoffs:
        'Chose server-validated PostgreSQL RLS over optimistic client caching, trading ~40ms round-trip latency for zero double-redemption risk.',
      ownership: 'Team Lead and Vendor & Outlet Management Module Owner (4-member FYP team).',
    },
  },
  {
    repoName: 'HRIPCB-Preprocessing-Lab',
    slug: 'hripcb-lab',
    title: 'HRIPCB Vision Lab',
    shortLine: 'PCB defect detection benchmark running 179 filter sweeps on a frozen YOLOv8s detector.',
    tier: 1,
    year: '2026',
    domain: 'Computer Vision & YOLOv8',
    role: 'CV Pipeline Owner · Streamlit App',
    highlightMetric: '0.9666 F1 · 179 Controlled Runs',
    formFactor: 'yolo-hud',
    ambientGlow: 'rgba(16, 185, 129, 0.26)',
    primaryStack: ['Python', 'OpenCV', 'YOLOv8s', 'PyTorch', 'Streamlit'],
    strata: ['applied-ai', 'data-infra'],
    previewImage: '/projects/hripcb-pcb-yolo-real.webp',
    secondaryImage: '/projects/hripcb-streamlit.webp',
    demoVideoPath: '/demos/hripcb-lab.mp4',
    slides: [
      {
        kind: 'yolo-hud',
        caption: 'YOLOv8s Live Laser Scan · 5 Real Spurious Copper Detections',
      },
      {
        kind: 'video',
        src: '/demos/hripcb-lab.mp4',
        poster: '/projects/hripcb-streamlit.webp',
        caption: 'Streamlit Parameter & Batch Lab · 179 Controlled Runs',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/HRIPCB-Preprocessing-Lab',
    caseStudy: {
      overview:
        'Controlled computer vision study benchmarking classical denoising and contrast filters across six PCB defect classes against one frozen YOLOv8s detector at 1024px.',
      challenge:
        'Retraining a detector per image filter mixes training variance with preprocessing quality across 179 parameter sweeps.',
      metricAnchor: {
        value: 96.66,
        decimals: 2,
        suffix: '% F1',
        label: 'Validation F1 after Gaussian (k=5, σ=1.0) across 179 controlled runs',
      },
      architecturePoints: [
        {
          title: 'Frozen YOLOv8s Evaluation Protocol',
          detail: 'Fixed imgsz=1024, conf=0.25, IoU=0.70, and seed=42 with test split held untouched.',
        },
        {
          title: 'Gaussian & BBHE Filter Sweeps',
          detail: 'Benchmarked Gaussian denoising (k in 5,7,9) paired with Bi-Histogram Equalization.',
        },
        {
          title: 'Signal-to-Noise Quality Lift',
          detail: 'Gaussian k=5, σ=1.0 lifted F1 to 0.9666 and mAP@50-95 to 0.5235 at 55.54 dB PSNR.',
        },
        {
          title: 'Streamlit Batch Inspection App',
          detail: 'Supports single PCB images, batch ZIP archives, side-by-side diffs, and JSON telemetry.',
        },
      ],
      architectureFlow: [
        '1024px Raw HRIPCB',
        'Gaussian (k=5, σ=1.0)',
        'Frozen YOLOv8s Model',
        '6-Class Defect Boxes',
        'PSNR / mAP Ledger',
      ],
      tradeoffs:
        'Kept YOLOv8s weights frozen across all 179 runs instead of retraining per filter, isolating true preprocessing impact.',
      ownership: 'Owned Member 1 Gaussian + BBHE pipeline and built the Streamlit evaluation app.',
    },
  },
  {
    repoName: 'mySumber',
    slug: 'mysumber',
    title: 'mySumber',
    shortLine: 'Three-role Flutter utility and water-leak monitoring app with Supabase Edge Function AI.',
    tier: 1,
    year: '2026',
    domain: 'Flutter Mobile & Edge AI',
    role: 'Dataset, Admin & Edge AI Owner',
    highlightMetric: '3-Role Flutter · Zero Client Keys',
    formFactor: 'iphone-3d',
    ambientGlow: 'rgba(15, 118, 110, 0.28)',
    primaryStack: ['Flutter', 'Dart', 'Supabase', 'Edge Functions', 'Groq'],
    strata: ['fullstack', 'data-infra', 'applied-ai'],
    previewImage: '/projects/mysumber-admin.webp',
    secondaryImage: '/projects/mysumber-inventory.webp',
    demoVideoPath: '/demos/mysumber.mp4',
    slides: [
      {
        kind: 'iphone-3d',
        caption: '3-Role Flutter Showcase · Live Mobile Demo',
      },
      {
        kind: 'mobile-pair',
        images: ['/projects/mysumber-customer.webp', '/projects/mysumber-usage.webp'],
        labels: ['Customer Home', 'Monthly Water Usage'],
        caption: 'Customer Telemetry & National Baseline Comparison (m³ / kWh)',
      },
      {
        kind: 'mobile-pair',
        images: ['/projects/mysumber-admin.webp', '/projects/mysumber-inventory.webp'],
        labels: ['Admin Command', 'Smart Meter Inventory'],
        caption: 'Admin Leak Anomaly Command & CSV Inventory Importer',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/mySumber',
    caseStudy: {
      overview:
        'Three-role Flutter mobile app (Admin, Worker, Customer) for Malaysian utility usage comparison, water-leak anomaly alerts, and equipment inventory.',
      challenge:
        'Calling LLM APIs from a mobile binary leaks provider keys, while unvalidated CSV uploads corrupt facility inventory records.',
      metricAnchor: {
        value: 14,
        decimals: 0,
        suffix: ' States',
        label: 'Malaysian utility baseline datasets with zero client LLM keys',
      },
      architecturePoints: [
        {
          title: 'Server-Side Edge Function AI',
          detail: 'Flutter sends only alert_id; Supabase Edge Function verifies admin role and invokes Groq.',
        },
        {
          title: 'Preview-Before-Write CSV Importer',
          detail: 'Validates asset_tag uniqueness, foreign keys, and Static IPv4/IPv6 rules before database commit.',
        },
        {
          title: 'National Baseline Variance Tracker',
          detail: 'Compares household water (m³) and electricity (kWh) usage against Malaysian government CSVs.',
        },
        {
          title: 'Role-Isolated Flutter Shell',
          detail: 'Separates Admin, Worker, and Customer navigation verified by widget and security regression tests.',
        },
      ],
      architectureFlow: [
        'Smart Meter Telemetry',
        'Variance Detector',
        'Supabase Edge Function',
        'Groq Root-Cause AI',
        '3-Role Mobile Alert',
      ],
      tradeoffs:
        'Bundled government reference CSVs read-only on device for instant baseline charts while isolating all writes behind Supabase Edge Functions.',
      ownership: 'Built equipment dataset & CSV importer, baseline comparison, admin dashboard, and Edge Function AI.',
    },
  },
  {
    repoName: 'EcoSec-ConstructGuard',
    slug: 'ecosec-constructguard',
    title: 'ConstructGuard',
    shortLine: 'Cloud security and carbon command center linking misconfigurations to live energy waste.',
    tier: 1,
    year: '2026',
    domain: 'Cloud Security & Sustainability',
    role: 'Full-Stack Architect · ImagineHack 2026',
    highlightMetric: 'Live URES Engine · HILTI Track',
    formFactor: 'web-portal',
    ambientGlow: 'rgba(255, 85, 0, 0.24)',
    primaryStack: ['React', 'FastAPI', 'Python', 'Tailwind CSS', 'ApexCharts'],
    strata: ['frontend', 'fullstack', 'data-infra'],
    previewImage: '/projects/constructguard-dashboard.webp',
    secondaryImage: '/projects/constructguard-view2.webp',
    demoVideoPath: '/demos/ecosec-constructguard.mp4',
    slides: [
      {
        kind: 'video',
        src: '/demos/ecosec-constructguard.mp4',
        poster: '/projects/constructguard-dashboard.webp',
        caption: 'Live URES Scoring & Attack Simulation Walkthrough',
      },
      {
        kind: 'image',
        src: '/projects/constructguard-view2.webp',
        caption: 'Energy & Carbon Monitoring · Live Cloud Waste Telemetry',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/EcoSec-ConstructGuard',
    caseStudy: {
      overview:
        'Cloud security and energy command center built for ImagineHack 2026 (HILTI Track) uniting security findings and avoidable CO₂ waste into one Unified Risk-Energy Score (URES).',
      challenge:
        'Cloud misconfigurations and idle GPU nodes burn energy after hours, yet blind auto-remediation during working hours disrupts construction site workloads.',
      metricAnchor: {
        value: 48.6,
        decimals: 1,
        suffix: ' URES',
        label: 'Live Unified Risk-Energy Score (0.6 Security + 0.4 Carbon Waste)',
      },
      architecturePoints: [
        {
          title: 'Unified Risk-Energy Score (URES)',
          detail: 'Combines 0.6 Security and 0.4 Energy weights with Singapore grid carbon multipliers.',
        },
        {
          title: 'Duty / Off-Duty Context Engine',
          detail: 'Scales penalties from 0.8×/0.5× on duty to 1.5×/2.0× off duty to flag nocturnal waste.',
        },
        {
          title: 'Three-Tier Remediation Gate',
          detail: 'Separates AUTO_EXECUTE, PENDING_APPROVAL (mobile Face ID), and NEVER_AUTO incidents.',
        },
        {
          title: 'FastAPI Live Flood Middleware',
          detail: 'Detects and throttles >150 req/10s HTTP floods against a 300-thread attack simulator.',
        },
      ],
      architectureFlow: [
        'Cloud & Flood Sensors',
        'Duty Mode Multiplier',
        'URES Scoring Engine',
        '3-Tier Policy Gate',
        'React Command Center',
      ],
      tradeoffs:
        'Used an in-memory state graph hydrated from scenario JSON and live FastAPI middleware for deterministic sub-50ms attack updates.',
      ownership: 'Co-architected URES scoring, Duty-Mode engine, FastAPI attack middleware, and React dashboard.',
    },
  },
  {
    repoName: 'TrueBites',
    slug: 'truebites',
    title: 'TrueBites',
    shortLine: 'Melaka food discovery and route planner with human-reviewed AI video extraction.',
    tier: 2,
    year: '2026',
    domain: 'Applied AI & Geospatial Web',
    role: 'AI Content Pipeline Owner',
    highlightMetric: 'Whisper + Groq · PostGIS Map',
    formFactor: 'web-portal',
    ambientGlow: 'rgba(16, 185, 129, 0.24)',
    primaryStack: ['React', 'Node.js / Express', 'Supabase PostGIS', 'Groq LLM', 'Google Maps'],
    strata: ['frontend', 'fullstack', 'data-infra', 'applied-ai'],
    previewImage: '/projects/truebites-discovery.webp',
    secondaryImage: '/projects/truebites-admin.webp',
    demoVideoPath: '/demos/truebites.mp4',
    slides: [
      {
        kind: 'image',
        src: '/projects/truebites-discovery.webp',
        caption: 'Melaka Food Discovery Feed · Curated Local Venues',
      },
      {
        kind: 'image',
        src: '/projects/truebites-map.webp',
        caption: 'PostGIS & Haversine Route Planner · Road ETA View',
      },
      {
        kind: 'image',
        src: '/projects/truebites-admin.webp',
        caption: 'Human-in-the-Loop AI Moderation Queue · Vendor Review',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/TrueBites',
    caseStudy: {
      overview:
        'Melaka food discovery and route planner combining PostGIS spatial queries, Haversine distance sorting, Google Directions, and an AI video-to-vendor ingestion pipeline.',
      challenge:
        'TikTok and YouTube food vlogs contain casual slang and partial addresses; auto-publishing LLM outputs corrupts map coordinates.',
      metricAnchor: {
        value: 602,
        decimals: 0,
        suffix: ' Videos',
        label: 'TikTok & YouTube food vlogs processed through human-gated AI queue',
      },
      architecturePoints: [
        {
          title: 'yt-dlp + Whisper + Groq Worker',
          detail: 'Extracts audio from TikTok/YouTube URLs and parses structured vendor drafts via Groq.',
        },
        {
          title: 'Human-in-the-Loop Moderation Queue',
          detail: 'Holds AI vendor drafts in pending_review until an admin verifies coordinates and approves.',
        },
        {
          title: 'PostGIS & Haversine Route Planner',
          detail: 'Sorts 302 Melaka venues by Haversine proximity and computes live Google Directions road ETA.',
        },
        {
          title: 'Secret-Free GitHub Actions CI',
          detail: 'Runs backend and frontend unit test suites and build validation on every pull request.',
        },
      ],
      architectureFlow: [
        'TikTok / YouTube URL',
        'yt-dlp + ffmpeg Audio',
        'Whisper + Groq JSON',
        'Admin Review Queue',
        'PostGIS Route Map',
      ],
      tradeoffs:
        'Disallowed automatic map publishing regardless of LLM confidence, trading brief admin review latency for verified coordinates.',
      ownership: 'Owned AI Content Processing pipeline, Community Suggestions, and Admin batch moderation (6-member team).',
    },
  },
  {
    repoName: 'tarumt-ai-chatbot',
    slug: 'tarumt-chatbot',
    title: 'TAR UMT AI Chatbot',
    shortLine: 'Offline Keras neural network campus assistant with fuzzy typo recovery across 50 intents.',
    tier: 2,
    year: '2026',
    domain: 'NLP & Deep Learning',
    role: 'Sole ML & Desktop Engineer',
    highlightMetric: '93.10% 5-Fold CV Accuracy',
    formFactor: 'ai-chat',
    ambientGlow: 'rgba(16, 163, 127, 0.24)',
    primaryStack: ['Python', 'TensorFlow', 'Keras', 'TF-IDF', 'Tkinter'],
    strata: ['applied-ai'],
    previewImage: '/projects/chatbot-desktop-ui.webp',
    slides: [
      {
        kind: 'image',
        src: '/projects/chatbot-desktop-ui.webp',
        caption: 'Multi-Turn Campus Q&A · difflib Typo Recovery + Keras DNN',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/tarumt-ai-chatbot',
    caseStudy: {
      overview:
        'Offline desktop campus assistant for TAR UMT Kuala Lumpur powered by TF-IDF vectorization, a tuned Keras Deep Neural Network across 50 facility intents, and fuzzy typo recovery.',
      challenge:
        'Students type short, typo-heavy queries about campus facilities, while synchronous model inference freezes desktop UI threads.',
      metricAnchor: {
        value: 93.1,
        decimals: 2,
        suffix: '% CV',
        label: '5-Fold cross-validation accuracy across 50 TAR UMT facility intents',
      },
      architecturePoints: [
        {
          title: 'Tuned [256→128→64] Keras DNN',
          detail: 'Dropout [0.5/0.4/0.3] and label smoothing 0.1 outperformed SVM and Naive Bayes at 93.10% CV.',
        },
        {
          title: 'difflib Fuzzy Typo Recovery',
          detail: 'Repairs misspelled campus facility names before TF-IDF vectorization.',
        },
        {
          title: '50 Verified TAR UMT Intents',
          detail: 'Covers TAR UMT Arena, rooftop FIFA pitch, Clubhouse Olympic pool, CITC labs, and 24/7 security.',
        },
        {
          title: 'Non-Blocking Worker Threads',
          detail: 'Runs TensorFlow inference off the main Tkinter event loop for sub-15ms desktop responsiveness.',
        },
      ],
      architectureFlow: [
        'Student Query Input',
        'difflib Typo Recovery',
        'TF-IDF N-Gram Vector',
        'Keras DNN Softmax',
        'Desktop UI Response',
      ],
      tradeoffs:
        'Chose TF-IDF + compact MLP over multi-gigabyte local LLMs for instant offline CPU execution on student laptops.',
      ownership: 'Sole engineer: curated the 50-intent TAR UMT dataset, ran 5-fold benchmarks, and built the desktop app.',
    },
  },
  {
    repoName: 'obesity-level-prediction',
    slug: 'obesity-prediction',
    title: 'Obesity Risk Benchmark',
    shortLine: 'Lumina Health interactive risk predictor comparing four tree models without BMI leakage.',
    tier: 2,
    year: '2026',
    domain: 'Applied Machine Learning',
    role: 'ML Modeling & Streamlit App',
    highlightMetric: '87.23% RF · 86.52% LightGBM',
    formFactor: 'ml-predictor',
    ambientGlow: 'rgba(109, 179, 63, 0.24)',
    primaryStack: ['Python', 'Random Forest', 'LightGBM', 'XGBoost', 'Streamlit'],
    strata: ['applied-ai', 'data-infra'],
    previewImage: '/projects/obesity-lumina-ui.webp',
    secondaryImage: '/projects/obesity-results-live.webp',
    demoVideoPath: '/demos/obesity-prediction.mp4',
    slides: [
      {
        kind: 'video',
        src: '/demos/obesity-prediction.mp4',
        poster: '/projects/obesity-lumina-ui.webp',
        caption: 'Lumina Health Live Demo · 4-Model Risk Prediction',
      },
      {
        kind: 'image',
        src: '/projects/obesity-results-live.webp',
        caption: 'All-Model Comparison · Random Forest (87.23%), LightGBM, XGBoost & DT',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/obesity-level-prediction',
    caseStudy: {
      overview:
        'Interactive health risk assessment portal (Lumina Health Analytics) comparing Decision Tree, Random Forest, XGBoost, and LightGBM across 2,111 lifestyle records.',
      challenge:
        'Keeping Height and Weight lets tree models memorize the BMI arithmetic formula instead of learning modifiable behavioral habits.',
      metricAnchor: {
        value: 87.23,
        decimals: 2,
        suffix: '% RF',
        label: 'Leakage-free Random Forest test accuracy across 7 WHO obesity classes',
      },
      architecturePoints: [
        {
          title: 'Strict BMI Leakage Removal',
          detail: 'Dropped Height, Weight, and SMOKE so splits rely purely on 13 modifiable dietary and activity habits.',
        },
        {
          title: 'Four-Model Tree Benchmark',
          detail: 'Compared Random Forest (87.23%), LightGBM (86.52%), XGBoost (84.16%), and Decision Tree (73.52%).',
        },
        {
          title: 'Serialized Encoder Pipeline',
          detail: 'Packaged ordinal/label encoders and model metadata JSON into the Lumina Health Streamlit app.',
        },
      ],
      architectureFlow: [
        '13 Lifestyle Inputs',
        'Ordinal Encoders',
        '4-Model Tree Ensemble',
        '7-Class Probabilities',
        'Habit Action Plan',
      ],
      tradeoffs:
        'Gave up trivial ~99% BMI formula reconstruction so predictions reflect actionable dietary and exercise habits.',
      ownership: 'Feature leakage audit, model serialization, and Lumina Health Streamlit interface (4-member team).',
    },
  },
  {
    repoName: 'TARUMT-Library-System',
    slug: 'tarumt-library',
    title: 'TAR UMT Library Engine',
    shortLine: 'Java 17 library engine built from scratch on custom O(1) HashMap and LinkedList ADTs.',
    tier: 2,
    year: '2026',
    domain: 'Data Structures & OOP',
    role: 'Borrowing & Booking Owner',
    highlightMetric: 'Custom HashMap & LinkedList ADTs',
    formFactor: 'cli-terminal',
    ambientGlow: 'rgba(56, 189, 248, 0.22)',
    primaryStack: ['Java 17', 'Custom HashMap', 'LinkedList ADT', 'Flat-File DAO'],
    strata: ['fullstack', 'data-infra'],
    previewImage: '/projects/library-cli-real.webp',
    secondaryImage: '/projects/library-borrows-real.webp',
    slides: [
      {
        kind: 'image',
        src: '/projects/library-cli-real.webp',
        caption: 'Borrow & Return Management · Custom HashMap & Top 5 Popular Books',
      },
      {
        kind: 'image',
        src: '/projects/library-borrows-real.webp',
        caption: 'Active Borrowings & Overdue Fine Ledger · LinkedList ADT DAO',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/TARUMT-Library-System',
    caseStudy: {
      overview:
        'Role-based Java 17 library management console application running entirely on hand-written HashMap, LinkedHashMap, and doubly LinkedList ADTs persisted to .dat files.',
      challenge:
        'Delivering O(1) average book, user, and loan lookups across thousands of records without importing java.util collections.',
      metricAnchor: {
        value: 1,
        decimals: 0,
        prefix: 'O(',
        suffix: ') ADT',
        label: 'Average hash-bucket lookup complexity with zero java.util imports',
      },
      architecturePoints: [
        {
          title: 'Hand-Rolled Generic ADTs',
          detail: 'Implemented ADTInterface, LinkedList, Node, HashMap, and LinkedHashMap with separate chaining.',
        },
        {
          title: 'Boundary / Controller / DAO Layers',
          detail: 'Decoupled CLI menus from business rules and flat-file .dat persistence with auto-seed fallback.',
        },
        {
          title: 'Borrowing & Overdue Fine Engine',
          detail: 'Built BorrowBookUI, ReturnBookUI, and SearchBorrowUI handling stock, 14-day due dates, and fines.',
        },
      ],
      architectureFlow: [
        'BorrowBookUI CLI',
        'BorrowingController',
        'Custom HashMap<K,V>',
        'Doubly LinkedList<T>',
        'Binary .dat DAO',
      ],
      tradeoffs:
        'Writing custom hash-bucket chaining required strict hashCode/equals invariants but proved O(1) lookup speed over linear list scans.',
      ownership: 'Owned the Borrowing & Booking subsystem across UI, controller, custom ADT queries, and DAO persistence.',
    },
  },
  {
    repoName: 'homez-ecommerce',
    slug: 'homez-ecommerce',
    title: 'HomeZ Storefront',
    shortLine: 'PHP 8 and MySQL appliance store with role-separated auth and Stripe checkout.',
    tier: 2,
    year: '2026',
    domain: 'Full-Stack E-Commerce',
    role: 'User Management Owner',
    highlightMetric: 'PHP 8 PDO · PHPMailer · Stripe',
    formFactor: 'web-portal',
    ambientGlow: 'rgba(99, 102, 241, 0.22)',
    primaryStack: ['PHP 8', 'MySQL PDO', 'JavaScript', 'Stripe', 'PHPMailer'],
    strata: ['fullstack', 'data-infra'],
    previewImage: '/projects/homez-storefront.webp',
    secondaryImage: '/projects/homez-home.webp',
    demoVideoPath: '/demos/homez-ecommerce.mp4',
    slides: [
      {
        kind: 'video',
        src: '/demos/homez-ecommerce.mp4',
        poster: '/projects/homez-storefront.webp',
        caption: 'Storefront Catalog Walkthrough · PHP 8 + MySQL PDO',
      },
      {
        kind: 'image',
        src: '/projects/homez-home.webp',
        caption: 'Appliance Product Detail & Stock Guard · PHP 8 + MySQL PDO',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/homez-ecommerce',
    caseStudy: {
      overview:
        'Home appliance e-commerce storefront and multi-role admin panel built on PHP 8, MySQL PDO, Stripe Embedded Checkout, and Google reCAPTCHA.',
      challenge:
        'Engineering clean session authentication, SMTP password recovery, and role separation without a framework.',
      metricAnchor: {
        value: 19,
        decimals: 0,
        suffix: ' Tables',
        label: 'Normalized MySQL PDO relational schema with role-isolated sessions',
      },
      architecturePoints: [
        {
          title: 'Parameterized MySQL PDO Queries',
          detail: 'Enforced prepared statements across registration, login, catalog filtering, and profile updates.',
        },
        {
          title: 'PHPMailer Tokenized Recovery',
          detail: 'Dispatches time-bound SMTP password reset links with Google reCAPTCHA verification.',
        },
        {
          title: 'Three-Role Session Guards',
          detail: 'Isolates Customer shopping carts from Product Manager inventory and Super Admin governance.',
        },
      ],
      architectureFlow: [
        'Auth + reCAPTCHA',
        'PHP 8 Role Guard',
        'MySQL PDO Queries',
        'PHPMailer Reset Flow',
        'Stripe Checkout',
      ],
      tradeoffs:
        'Kept modular native PHP 8 + PDO without heavy ORM dependencies for zero-config LAMP deployment.',
      ownership: 'Owned the User Management & Authentication module across customer and admin roles (5-member team).',
    },
  },
];

export const CAPABILITY_STRATA: CapabilityStratum[] = [
  {
    id: 'frontend',
    index: '01',
    title: 'Frontend & Interaction',
    description: 'Responsive web interfaces, design systems, and crisp micro-interactions.',
    accentColor: '#FF5500',
    featuredProjectSlugs: ['mylawatan', 'ecosec-constructguard', 'truebites'],
    technologies: [
      { name: 'React / Next.js', projectSlugs: ['mylawatan', 'ecosec-constructguard', 'truebites'] },
      { name: 'TypeScript', projectSlugs: ['mylawatan'] },
      { name: 'Tailwind CSS', projectSlugs: ['mylawatan', 'ecosec-constructguard', 'truebites'] },
      { name: 'Framer Motion', projectSlugs: ['mylawatan', 'ecosec-constructguard'] },
      { name: 'Playwright QA', projectSlugs: ['mylawatan', 'truebites'] },
    ],
  },
  {
    id: 'fullstack',
    index: '02',
    title: 'Full-Stack & Mobile',
    description: 'Role-isolated APIs, Stripe webhooks, and cross-platform Flutter apps.',
    accentColor: '#3B82F6',
    featuredProjectSlugs: ['mysumber', 'mylawatan', 'homez-ecommerce'],
    technologies: [
      { name: 'Flutter / Dart', projectSlugs: ['mysumber'] },
      { name: 'FastAPI (Python)', projectSlugs: ['ecosec-constructguard'] },
      { name: 'Node.js / Express', projectSlugs: ['truebites'] },
      { name: 'Stripe Webhooks', projectSlugs: ['mylawatan', 'homez-ecommerce'] },
      { name: 'Java 17 & PHP 8', projectSlugs: ['tarumt-library', 'homez-ecommerce'] },
    ],
  },
  {
    id: 'data-infra',
    index: '03',
    title: 'Data & Cloud Security',
    description: 'PostgreSQL row-level security, PostGIS queries, and Edge Functions.',
    accentColor: '#10B981',
    featuredProjectSlugs: ['ecosec-constructguard', 'mylawatan', 'tarumt-library'],
    technologies: [
      { name: 'Supabase / Postgres', projectSlugs: ['mylawatan', 'mysumber', 'truebites'] },
      { name: 'Row-Level Security', projectSlugs: ['mylawatan', 'mysumber', 'truebites'] },
      { name: 'PostGIS & Maps', projectSlugs: ['truebites', 'mylawatan'] },
      { name: 'Edge Functions', projectSlugs: ['mysumber', 'mylawatan'] },
      { name: 'Custom HashMap / DAO', projectSlugs: ['tarumt-library', 'homez-ecommerce'] },
    ],
  },
  {
    id: 'applied-ai',
    index: '04',
    title: 'Applied AI & Computer Vision',
    description: 'YOLOv8s defect detection, reviewed LLM pipelines, and neural models.',
    accentColor: '#A855F7',
    featuredProjectSlugs: ['hripcb-lab', 'tarumt-chatbot', 'obesity-prediction'],
    technologies: [
      { name: 'YOLOv8s & OpenCV', projectSlugs: ['hripcb-lab'] },
      { name: 'TensorFlow / Keras', projectSlugs: ['tarumt-chatbot'] },
      { name: 'Groq LLM & Whisper', projectSlugs: ['truebites', 'mysumber'] },
      { name: 'LightGBM & RF', projectSlugs: ['obesity-prediction'] },
      { name: 'Streamlit Labs', projectSlugs: ['hripcb-lab', 'obesity-prediction'] },
    ],
  },
];

export const RECOGNITION_ITEMS: RecognitionItem[] = [
  {
    year: '2026',
    title: 'Top Coders Malaysia 2026 · TAR UMT Campus Champion',
    organization: '1st Place Campus Programming Champion · Advancing to National Grand Finals',
  },
  {
    year: '2026',
    title: 'ImagineHack 2026 · HILTI Track',
    organization: 'Cloud Security & Carbon-Waste Command Center (ConstructGuard)',
  },
  {
    year: '2024 - 2027',
    title: 'Bachelor of Software Engineering (Honours)',
    organization: 'Tunku Abdul Rahman University of Management and Technology (TAR UMT), Kuala Lumpur',
  },
];

export function resolvePortfolioProjects(): {
  selectedWorks: ProjectRecord[];
  archiveProjects: ProjectRecord[];
  allProjects: ProjectRecord[];
} {
  const hiddenSet = new Set(PORTFOLIO_OVERRIDES.hiddenRepos);
  const pinnedMap = new Map(
    PORTFOLIO_OVERRIDES.pinnedOrder.map((name, idx) => [name, idx])
  );

  const merged = DISCOVERED_PROJECTS.filter((p) => !hiddenSet.has(p.repoName)).map((p) => {
    const ov = PORTFOLIO_OVERRIDES.projects[p.repoName];
    if (!ov) return p;
    return {
      ...p,
      tier: ov.tierOverride ?? p.tier,
      previewImage: ov.previewImage ?? p.previewImage,
      demoVideoPath: ov.demoVideoPath ?? p.demoVideoPath,
      liveUrl: ov.liveUrl ?? p.liveUrl,
      sandboxUrl: ov.sandboxUrl ?? p.sandboxUrl,
      repoUrl: ov.repoUrl ?? p.repoUrl,
      highlightMetric: ov.highlightMetric ?? p.highlightMetric,
    };
  });

  const sortByPinned = (a: ProjectRecord, b: ProjectRecord) => {
    const pa = pinnedMap.has(a.repoName) ? pinnedMap.get(a.repoName)! : 999;
    const pb = pinnedMap.has(b.repoName) ? pinnedMap.get(b.repoName)! : 999;
    if (pa !== pb) return pa - pb;
    return Number(b.year) - Number(a.year);
  };

  const selectedWorks = merged.filter((p) => p.tier === 1).sort(sortByPinned).slice(0, 4);
  const archiveProjects = merged.filter((p) => p.tier === 2).sort(sortByPinned);

  return {
    selectedWorks,
    archiveProjects,
    allProjects: [...selectedWorks, ...archiveProjects].sort(sortByPinned),
  };
}
