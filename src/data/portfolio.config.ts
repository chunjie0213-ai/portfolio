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
  /** Omitted when the source is not public */
  repoUrl?: string;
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
  /** Project slugs whose code uses this technology */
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
  githubUrl: 'https://github.com/chunjie0213-ai',
  githubHandle: 'chunjie0213-ai',
  linkedinUrl: 'https://www.linkedin.com/in/tanchunjie-profile',
} as const;

export const PORTFOLIO_OVERRIDES: PortfolioOverrides = {
  pinnedOrder: [
    'MYLawatan',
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

/** Public source when there is one, otherwise the live site */
export function getProjectLink(project: ProjectRecord): { url: string; isSource: boolean } {
  return project.repoUrl
    ? { url: project.repoUrl, isSource: true }
    : { url: project.liveUrl ?? `/work/${project.slug}`, isSource: false };
}

const DISCOVERED_PROJECTS: ProjectRecord[] = [
  {
    repoName: 'MYLawatan',
    slug: 'mylawatan',
    title: 'MYLawatan',
    shortLine: 'Malaysia tourism portal for places, vendor orders and pop-up events. Team final-year project, in development.',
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
        caption: 'Pop-Up Events Directory · Demo Data',
      },
      {
        kind: 'image',
        src: '/projects/mylawatan-vendor-overview.webp',
        caption: 'Vendor Portal Overview · 30-Day Sales View with Demo Data',
      },
      {
        kind: 'image',
        src: '/projects/mylawatan-vendor-scanner.webp',
        caption: 'Redemption Desk · QR & Code 128 Scanning with Demo Data',
      },
    ],
    liveUrl: 'https://mylawatan.my',
    caseStudy: {
      overview:
        'Multi-role Malaysia tourism discovery, pre-order, and pop-up event platform built on Next.js App Router, Supabase (PostgreSQL + RLS), and Stripe.',
      challenge:
        'Pop-up event staff must verify and redeem QR passes quickly without accessing vendor payouts or neighboring stalls, while blocking duplicate redemptions.',
      metricAnchor: {
        value: 16,
        decimals: 0,
        suffix: ' Regions',
        label: 'All 13 Malaysian states and 3 federal territories covered by the discovery map',
      },
      architecturePoints: [
        {
          title: 'Stall-Scoped Event Staff RBAC',
          detail: 'Vendor-approved invitations let staff scan and redeem passes only for their assigned event.',
        },
        {
          title: 'Duplicate Redemption Protection',
          detail: 'Server-side checks and PostgreSQL row locks guard against redeeming the same pass twice.',
        },
        {
          title: 'Vendor & Multi-Outlet Studio',
          detail: 'Covers vendor workspaces, outlet profiles, orders, sales analytics, and promotions.',
        },
        {
          title: 'Vitest & Playwright Tests',
          detail: 'Contract tests and browser tests cover permissions, translations, and key customer flows.',
        },
      ],
      architectureFlow: [
        'Customer Pre-Order',
        'QR Event Pass',
        'Staff Scanner',
        'Server Permission Check',
        'Locked Redemption',
      ],
      tradeoffs:
        'Every redemption is checked on the server instead of trusted from the device, so scanning needs a connection but a copied pass is much harder to reuse.',
      ownership: 'Team Lead and Vendor & Outlet Management Module Owner (4-member FYP team).',
    },
  },
  {
    repoName: 'HRIPCB-Preprocessing-Lab',
    slug: 'hripcb-lab',
    title: 'HRIPCB Vision Lab',
    shortLine: 'Tests whether image clean-up helps one fixed YOLOv8s model find circuit board faults.',
    tier: 1,
    year: '2026',
    domain: 'Computer Vision & YOLOv8',
    role: 'CV Pipeline Owner · Streamlit App',
    highlightMetric: 'Gaussian mAP50-95 0.5235 vs 0.5151 Baseline',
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
        caption: 'YOLOv8s Detections on a Test Image · 5 Spurious Copper Faults',
      },
      {
        kind: 'video',
        src: '/demos/hripcb-lab.mp4',
        poster: '/projects/hripcb-streamlit.webp',
        caption: 'Streamlit Comparison App · 179 Team Result Records',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/HRIPCB-Preprocessing-Lab',
    caseStudy: {
      overview:
        'Team study comparing classical denoising and contrast filters across six PCB defect classes, using one fixed YOLOv8s model at 1024px. Light denoising helped a little; adding contrast enhancement usually made detection worse.',
      challenge:
        'Retraining a detector for every filter would mix training variance with the effect of the filter itself.',
      metricAnchor: {
        value: 96.66,
        decimals: 2,
        suffix: '% F1',
        label: 'Validation F1 with Gaussian filtering alone (k=5, σ=1.0). Baseline: 95.77%',
      },
      architecturePoints: [
        {
          title: 'One Fixed Model for Every Run',
          detail: 'Same weights, image size 1024, confidence 0.25, and IoU 0.70 for each comparison.',
        },
        {
          title: 'My Part: Gaussian and BBHE',
          detail: 'Ran 20 of the 179 records; the best Gaussian + BBHE mix scored 0.5109, below baseline.',
        },
        {
          title: 'Small Gain from Gaussian Alone',
          detail: 'mAP50-95 rose from 0.5151 to 0.5235 on the validation images used for tuning.',
        },
        {
          title: 'Streamlit Batch Inspection App',
          detail: 'Accepts single images, ZIP batches, and video, with before-and-after views and ranking.',
        },
      ],
      architectureFlow: [
        '1024px Raw HRIPCB',
        'Preprocessing Filter',
        'Fixed YOLOv8s Model',
        '6-Class Defect Boxes',
        'mAP / F1 / PSNR Report',
      ],
      tradeoffs:
        'Keeping one model fixed isolates the filter effect, but the scores are validation results. Only the baseline was run on the separate test set (mAP50-95 0.4890).',
      ownership: 'Built the Gaussian and BBHE experiments and the Streamlit app (4-member team).',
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
    highlightMetric: '3-Role Flutter · Server-Side AI Key',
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
        caption: 'Three-Role Flutter App · Recorded Demo',
      },
      {
        kind: 'mobile-pair',
        images: ['/projects/mysumber-customer.webp', '/projects/mysumber-usage.webp'],
        labels: ['Customer Home', 'Monthly Water Usage'],
        caption: 'Customer Usage & National Baseline Comparison (m³ / kWh)',
      },
      {
        kind: 'mobile-pair',
        images: ['/projects/mysumber-admin.webp', '/projects/mysumber-inventory.webp'],
        labels: ['Admin Dashboard', 'Equipment Inventory'],
        caption: 'Admin Dashboard & Equipment Inventory with CSV Import',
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
        label: 'State and territory electricity rows in the bundled government reference data',
      },
      architecturePoints: [
        {
          title: 'Server-Side Edge Function AI',
          detail: 'The Edge Function accepts active admins or the database trigger, then calls Groq.',
        },
        {
          title: 'Preview-Before-Write CSV Importer',
          detail: 'Checks asset tags and IP addresses, then shows new, changed, and skipped rows.',
        },
        {
          title: 'National Baseline Variance Tracker',
          detail: 'Compares water (m³) and electricity (kWh) usage with Malaysian government reference data.',
        },
        {
          title: 'Role-Isolated Flutter Shell',
          detail: 'Separates Admin, Worker, and Customer navigation, covered by automated Flutter tests.',
        },
      ],
      architectureFlow: [
        'Usage Records',
        'Baseline Comparison',
        'Alert for Review',
        'Edge Function + Groq',
        'Admin & Worker Follow-Up',
      ],
      tradeoffs:
        'Government reference CSVs ship inside the app, so baseline charts work offline but only update with a new release. AI text is advisory and never changes an alert status or severity.',
      ownership: 'Built equipment dataset & CSV importer, baseline comparison, admin dashboard, and Edge Function AI (4-member team).',
    },
  },
  {
    repoName: 'EcoSec-ConstructGuard',
    slug: 'ecosec-constructguard',
    title: 'ConstructGuard',
    shortLine: 'Hackathon prototype scoring cloud security findings and wasted energy together, using simulated data.',
    tier: 1,
    year: '2026',
    domain: 'Cloud Security & Sustainability',
    role: 'Full-Stack Architect · ImagineHack 2026',
    highlightMetric: 'Simulated Data · HILTI Track',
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
        caption: 'URES Dashboard Walkthrough · Simulated Data',
      },
      {
        kind: 'image',
        src: '/projects/constructguard-view2.webp',
        caption: 'Energy & Carbon View · Simulated Incidents',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/EcoSec-ConstructGuard',
    caseStudy: {
      overview:
        'Prototype built for ImagineHack 2026 (HILTI Track) that puts security findings and avoidable CO₂ into one Unified Risk-Energy Score (URES). All incidents, resources, and savings are simulated; it does not connect to a real cloud account.',
      challenge:
        'Cloud misconfigurations and idle GPU nodes burn energy after hours, yet blind auto-remediation during working hours disrupts construction site workloads.',
      metricAnchor: {
        value: 48.6,
        decimals: 1,
        suffix: ' URES',
        label: 'Starting demo score out of 100 (0.6 Security + 0.4 Energy), simulated data',
      },
      architecturePoints: [
        {
          title: 'Unified Risk-Energy Score (URES)',
          detail: 'Combines 0.6 Security and 0.4 Energy weights with assumed carbon multipliers.',
        },
        {
          title: 'Duty / Off-Duty Context Engine',
          detail: 'Scales penalties from 0.8×/0.5× on duty to 1.5×/2.0× off duty to flag after-hours waste.',
        },
        {
          title: 'Three-Tier Remediation Gate',
          detail: 'Separates AUTO_EXECUTE, PENDING_APPROVAL (approved by phone), and NEVER_AUTO incidents.',
        },
        {
          title: 'FastAPI Flood Detection',
          detail: 'Raises an incident above 150 requests in 10 seconds; it detects but does not block.',
        },
      ],
      architectureFlow: [
        'Simulated Incidents',
        'Duty Mode Multiplier',
        'URES Scoring Engine',
        '3-Tier Policy Gate',
        'React Command Center',
      ],
      tradeoffs:
        'State lives in memory and loads from scenario JSON, which keeps the demo repeatable but resets it whenever the server restarts.',
      ownership: 'Co-architected URES scoring, Duty-Mode engine, FastAPI flood detection, and React dashboard.',
    },
  },
  {
    repoName: 'TrueBites',
    slug: 'truebites',
    title: 'TrueBites',
    shortLine: 'Melaka food discovery and route planner with human-reviewed AI video extraction.',
    tier: 2,
    year: '2026',
    domain: 'Applied AI & Maps',
    role: 'AI Content Pipeline Owner',
    highlightMetric: 'Whisper + Groq · Admin-Reviewed',
    formFactor: 'web-portal',
    ambientGlow: 'rgba(16, 185, 129, 0.24)',
    primaryStack: ['React', 'Node.js / Express', 'Supabase', 'Groq LLM', 'Google Maps'],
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
        caption: 'Map & Trip Planner · Haversine Distance Sorting',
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
        'Melaka food discovery and route planner combining Haversine distance sorting, Google Directions, and an AI video-to-vendor ingestion pipeline.',
      challenge:
        'TikTok and YouTube food vlogs contain casual slang and partial addresses; publishing LLM output unchecked could put wrong places on the map.',
      metricAnchor: {
        value: 602,
        decimals: 0,
        suffix: ' Videos',
        label: 'Shown as processed in the admin AI queue when the screenshot was taken (Nov 2026)',
      },
      architecturePoints: [
        {
          title: 'yt-dlp + Whisper + Groq Worker',
          detail: 'Extracts audio from TikTok/YouTube URLs and parses structured vendor drafts via Groq.',
        },
        {
          title: 'Human-in-the-Loop Moderation Queue',
          detail: 'Keeps every AI vendor draft pending until an admin reviews and approves it.',
        },
        {
          title: 'Distance Sorting & Route Planner',
          detail: 'Sorts Melaka venues by Haversine distance and gets road travel time from Google Maps.',
        },
        {
          title: 'GitHub Actions CI',
          detail: 'The team repository runs its test jobs on every push and pull request.',
        },
      ],
      architectureFlow: [
        'TikTok / YouTube URL',
        'yt-dlp + ffmpeg Audio',
        'Whisper + Groq JSON',
        'Admin Review Queue',
        'Map & Trip Planner',
      ],
      tradeoffs:
        'Nothing is published automatically, however confident the model is. New places appear more slowly, but an admin has checked each one.',
      ownership: 'Owned AI Content Processing pipeline, Community Suggestions, and Admin batch moderation (6-member team).',
    },
  },
  {
    repoName: 'tarumt-ai-chatbot',
    slug: 'tarumt-chatbot',
    title: 'TAR UMT AI Chatbot',
    shortLine: 'Offline Keras campus assistant that sorts questions into 50 topics and corrects simple typos.',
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
        caption: 'Desktop App Window · Campus Q&A with Confidence and Intent',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/tarumt-ai-chatbot',
    caseStudy: {
      overview:
        'Offline desktop campus assistant for TAR UMT Kuala Lumpur powered by TF-IDF vectorization, a Keras neural network across 50 facility intents, and simple typo correction.',
      challenge:
        'Students type short, typo-heavy queries about campus facilities, and running the model on the UI thread would freeze the window.',
      metricAnchor: {
        value: 93.1,
        decimals: 2,
        suffix: '% CV',
        label: '5-fold cross-validation accuracy (±0.59) on the project’s own example questions',
      },
      architecturePoints: [
        {
          title: '[256→128→64] Keras Network',
          detail: 'Scored 90.9% in a separate model comparison, against SVM 88.9% and Naive Bayes 86.9%.',
        },
        {
          title: 'difflib Fuzzy Typo Recovery',
          detail: 'Swaps unknown words for the closest known word; short or heavily misspelled questions can still fail.',
        },
        {
          title: '50 Campus Topics',
          detail: 'Covers the library, CITC labs, sports complex, clubhouse, Arena, and more.',
        },
        {
          title: 'Non-Blocking Worker Threads',
          detail: 'Loads the model and predicts in background threads so the Tkinter window stays responsive.',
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
        'A small TF-IDF network runs offline on a normal laptop, but it only returns prepared answers and asks users to rephrase below 55% confidence.',
      ownership: 'Sole engineer: curated the 50-intent TAR UMT dataset, ran 5-fold benchmarks, and built the desktop app.',
    },
  },
  {
    repoName: 'obesity-level-prediction',
    slug: 'obesity-prediction',
    title: 'Obesity Risk Benchmark',
    shortLine: 'Learning project comparing four tree models that predict obesity level from lifestyle answers.',
    tier: 2,
    year: '2026',
    domain: 'Applied Machine Learning',
    role: 'Decision Tree Model',
    highlightMetric: 'My Decision Tree: 73.52%',
    formFactor: 'ml-predictor',
    ambientGlow: 'rgba(109, 179, 63, 0.24)',
    primaryStack: ['Python', 'Random Forest', 'LightGBM', 'scikit-learn', 'Streamlit'],
    strata: ['applied-ai', 'data-infra'],
    previewImage: '/projects/obesity-lumina-ui.webp',
    secondaryImage: '/projects/obesity-results-live.webp',
    demoVideoPath: '/demos/obesity-prediction.mp4',
    slides: [
      {
        kind: 'video',
        src: '/demos/obesity-prediction.mp4',
        poster: '/projects/obesity-lumina-ui.webp',
        caption: 'Lumina Health App · Recorded Demo',
      },
      {
        kind: 'image',
        src: '/projects/obesity-results-live.webp',
        caption: 'All-Model Comparison · The App Labels Gradient Boosting as “XGBoost”',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/obesity-level-prediction',
    caseStudy: {
      overview:
        'Streamlit app comparing Decision Tree, Random Forest, Gradient Boosting, and LightGBM on a public dataset of 2,111 records, most of them synthetic. It is for learning only and does not give medical advice.',
      challenge:
        'Obesity level is normally calculated from height and weight, so keeping them as inputs would give the answer away.',
      metricAnchor: {
        value: 73.52,
        decimals: 2,
        suffix: '%',
        label: 'My Decision Tree on 423 held-out records. The team’s best model, Random Forest, reached 87.23%',
      },
      architecturePoints: [
        {
          title: 'Height and Weight Left Out',
          detail: 'Uses 13 other answers, such as age, family history, eating habits, and exercise.',
        },
        {
          title: 'Four-Model Tree Benchmark',
          detail: 'Random Forest 87.23%, LightGBM 86.52%, Gradient Boosting 84.16%, Decision Tree 73.52% as reported.',
        },
        {
          title: 'Saved Models and Encoders',
          detail: 'The Streamlit app loads the trained models, label encoders, and metadata from files.',
        },
      ],
      architectureFlow: [
        '13 Lifestyle Inputs',
        'Label Encoders',
        '4 Separate Tree Models',
        '7-Class Probabilities',
        'General Suggestion',
      ],
      tradeoffs:
        'Leaving out height and weight lowers accuracy but makes the task meaningful. All four models score much higher on training data, so they overfit to some degree.',
      ownership: 'I built the Decision Tree model. Teammates built the other models and the rest of the project (4-member team).',
    },
  },
  {
    repoName: 'TARUMT-Library-System',
    slug: 'tarumt-library',
    title: 'TAR UMT Library System',
    shortLine: 'Java console library system storing its records in hand-written HashMap and LinkedList classes.',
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
        caption: 'Program Output · Borrow & Return Menu and Top 5 Books',
      },
      {
        kind: 'image',
        src: '/projects/library-borrows-real.webp',
        caption: 'Program Output · Active Borrowings Report with Sample Data',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/TARUMT-Library-System',
    caseStudy: {
      overview:
        'Role-based Java console application for a Data Structures and Algorithms assignment. Main records live in hand-written HashMap, LinkedHashMap, and doubly linked list classes and are saved to text files.',
      challenge:
        'Finding books, users, and loans quickly by ID without using Java’s built-in maps.',
      metricAnchor: {
        value: 1,
        decimals: 0,
        prefix: 'O(',
        suffix: ') ADT',
        label: 'Average lookup by key in the hand-written, chained HashMap',
      },
      architecturePoints: [
        {
          title: 'Hand-Written Generic ADTs',
          detail: 'Implemented ADTInterface, LinkedList, Node, HashMap, and LinkedHashMap with separate chaining.',
        },
        {
          title: 'Boundary / Controller / DAO Layers',
          detail: 'Decoupled CLI menus from business rules and text-file persistence.',
        },
        {
          title: 'Borrowing & Overdue Fine Engine',
          detail: 'Built BorrowBookUI, ReturnBookUI, and SearchBorrowUI with 14-day loans and overdue fines.',
        },
      ],
      architectureFlow: [
        'BorrowBookUI CLI',
        'BorrowingController',
        'Custom HashMap<K,V>',
        'Doubly LinkedList<T>',
        'Text File DAO',
      ],
      tradeoffs:
        'Writing the collections by hand took longer than using java.util, but it was the point of the assignment. Text files are simple to inspect but do not support several users at once.',
      ownership: 'Owned the Borrowing & Booking subsystem across UI, controller, ADT queries, and DAO persistence (4-member team).',
    },
  },
  {
    repoName: 'homez-ecommerce',
    slug: 'homez-ecommerce',
    title: 'HomeZ Storefront',
    shortLine: 'PHP and MySQL appliance store with customer and admin roles and Stripe checkout. Coursework.',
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
        caption: 'Product Detail Page with Stock Level',
      },
    ],
    repoUrl: 'https://github.com/chunjie0213-ai/homez-ecommerce',
    caseStudy: {
      overview:
        'Home appliance e-commerce storefront and multi-role admin panel built on PHP 8, MySQL PDO, Stripe Embedded Checkout, and Google reCAPTCHA.',
      challenge:
        'Building session login, e-mail password reset, and role checks without a framework.',
      metricAnchor: {
        value: 19,
        decimals: 0,
        suffix: ' Tables',
        label: 'In the MySQL database, from products and orders to reviews and vouchers',
      },
      architecturePoints: [
        {
          title: 'MySQL Through PDO',
          detail: 'Uses prepared statements for registration, login, and profile updates.',
        },
        {
          title: 'Password Reset by E-mail',
          detail: 'Sends a random reset link that expires in 15 minutes and stores only its hash.',
        },
        {
          title: 'Three Roles',
          detail: 'Separates customers, product admins, and super admins with session checks.',
        },
      ],
      architectureFlow: [
        'Register / Log In',
        'PHP Session & Role Check',
        'MySQL PDO Queries',
        'Cart & Orders',
        'Stripe Checkout',
      ],
      tradeoffs:
        'Plain PHP kept every step visible for coursework. Some passwords still use unsalted SHA-1, which I would replace with password_hash() before any real use.',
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
      { name: 'Maps (MapLibre, Google)', projectSlugs: ['mylawatan', 'truebites'] },
      { name: 'Playwright QA', projectSlugs: ['mylawatan', 'truebites'] },
    ],
  },
  {
    id: 'fullstack',
    index: '02',
    title: 'Full-Stack & Mobile',
    description: 'Role-based APIs, Stripe payments, and cross-platform Flutter apps.',
    accentColor: '#3B82F6',
    featuredProjectSlugs: ['mysumber', 'mylawatan', 'homez-ecommerce'],
    technologies: [
      { name: 'Flutter / Dart', projectSlugs: ['mysumber'] },
      { name: 'FastAPI (Python)', projectSlugs: ['ecosec-constructguard'] },
      { name: 'Node.js / Express', projectSlugs: ['truebites'] },
      { name: 'Stripe Payments', projectSlugs: ['mylawatan', 'homez-ecommerce'] },
      { name: 'Java 17 & PHP 8', projectSlugs: ['tarumt-library', 'homez-ecommerce'] },
    ],
  },
  {
    id: 'data-infra',
    index: '03',
    title: 'Data & Cloud Security',
    description: 'PostgreSQL row-level security, access rules, and Edge Functions.',
    accentColor: '#10B981',
    featuredProjectSlugs: ['ecosec-constructguard', 'mylawatan', 'tarumt-library'],
    technologies: [
      { name: 'Supabase / Postgres', projectSlugs: ['mylawatan', 'mysumber', 'truebites'] },
      { name: 'Row-Level Security', projectSlugs: ['mylawatan', 'mysumber', 'truebites'] },
      { name: 'MySQL (PDO)', projectSlugs: ['homez-ecommerce'] },
      { name: 'Edge Functions', projectSlugs: ['mysumber'] },
      { name: 'Custom HashMap / DAO', projectSlugs: ['tarumt-library'] },
    ],
  },
  {
    id: 'applied-ai',
    index: '04',
    title: 'Applied AI & Computer Vision',
    description: 'YOLOv8s defect detection, human-reviewed LLM pipelines, and neural models.',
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
    organization: 'First place on campus. Took part in the national finals.',
  },
  {
    year: '2026',
    title: 'ImagineHack 2026 · HILTI Track',
    organization: 'ConstructGuard, a cloud security and energy-waste prototype with simulated data',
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
