export type SceneKind = 'postcards' | 'phone' | 'board' | 'monitor' | 'chat';

export interface ProjectImage {
  src: string;
  alt: string;
  /** Shown next to the picture on the work page (<= 9 words) */
  caption: string;
  width: number;
  height: number;
}

export interface FeaturedProject {
  slug: string;
  title: string;
  /** What it is, in plain words (<= 12 words) */
  line: string;
  /** The words that stand for this project in the opening sentence */
  heroPhrase: string;
  scene: SceneKind;
  year: string;
  team: string;
  /** What I did myself (<= 25 words) */
  myPart: string;
  /** Three things worth knowing (<= 16 words each) */
  facts: [string, string, string];
  stack: string[];
  /**
   * Flat page colour, as on apple.com: black for photos that glow, white for everyday apps.
   * Colour itself comes from the product picture; `tile` is the small card behind it.
   */
  color: { field: string; ink: string; accent: string; tile: string; light?: boolean };
  cover: string;
  video?: { src: string; poster: string; alt: string };
  images: ProjectImage[];
  link: { url: string; label: string };
}

export interface OtherProject {
  slug: string;
  title: string;
  line: string;
  stack: string;
  image: string;
  url: string;
}

export const PROFILE_CONFIG = {
  name: 'Tan Chun Jie',
  internshipWindow: 'Jun to Nov 2027',
  internshipLine: 'Looking for a 5-month software internship, Jun to Nov 2027.',
  bio: 'I like turning ideas into something people can click.',
  studyLine: 'Software Engineering at TAR UMT, Kuala Lumpur. Graduating November 2027.',
  locationLabel: 'Kuala Lumpur, Malaysia',
  timezone: 'Asia/Kuala_Lumpur',
  email: 'chunjie0213@gmail.com',
  githubUrl: 'https://github.com/chunjie0213-ai',
  linkedinUrl: 'https://www.linkedin.com/in/tanchunjie-profile',
  /** Shown at the bottom of the home page and on every work page */
  demoNote:
    'Student projects. Screens show mock data, not real customers, sales or incidents. Any brand names belong to their owners, who are not involved.',
} as const;

const shot = (
  file: string,
  alt: string,
  caption: string,
  width = 2000,
  height = 1250
): ProjectImage => ({ src: `/projects/${file}.webp`, alt, caption, width, height });

/** Things people use first (a site, a phone app, a dashboard), then the AI work */
export const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    slug: 'mylawatan',
    title: 'MYLawatan',
    line: 'Find a pop-up market in Malaysia and order before you go.',
    heroPhrase: 'a travel site',
    scene: 'postcards',
    year: '2026',
    team: 'Team of 4, final-year project',
    myPart: 'I lead the team and built the vendor portal, screens and backend: outlets, products, orders, vouchers, refunds and settlement.',
    facts: [
      'Outlet managers only reach the outlets they are assigned to.',
      'A refund pauses the handover and puts the stock back.',
      'The server blocks a pass from being used twice.',
    ],
    stack: ['Next.js', 'Supabase', 'Stripe'],
    color: { field: '#000000', ink: '#F5F5F7', accent: '#FFC629', tile: '#000000' },
    cover: '/projects/mylawatan-home.webp',
    video: {
      src: '/demos/mylawatan.mp4',
      poster: '/projects/mylawatan-map.webp',
      alt: 'The Explore page: the Penang postcard opens from the map and flips over',
    },
    images: [
      // In the order a visitor meets them. The vendor side, which they never see, comes last.
      shot('mylawatan-home', 'MYLawatan home page with a night market photo', 'Home, with today’s event up front'),
      shot('mylawatan-map', 'Map of Malaysia with a postcard for every state', 'Every state has a postcard'),
      shot('mylawatan-event', 'Pop-up Fiesta event page with its tour stops and dates', 'One event, five stops (mock data)'),
      shot('mylawatan-outlet', 'Forest Canopy KL outlet page with its location, contact and booking buttons', 'An outlet page, run by its vendor (mock data)'),
      shot('mylawatan-vendor-portal', 'Vendor portal dashboard with orders to fulfil, revenue and a sales chart', 'The vendor portal I built (mock data)', 1900, 1188),
    ],
    link: { url: 'https://mylawatan.my', label: 'Visit mylawatan.my' },
  },
  {
    slug: 'mysumber',
    title: 'mySumber',
    line: 'See your water and power use, and catch odd readings.',
    heroPhrase: 'a water app',
    scene: 'phone',
    year: '2026',
    team: 'Team of 4',
    myPart: 'I built the admin dashboard, the equipment import, the usage comparison and the AI function on the server.',
    facts: [
      'One app for customers, workers and admins.',
      'Your usage sits next to government figures for your state.',
      'The AI key stays on the server, never in the app.',
    ],
    stack: ['Flutter', 'Supabase', 'Groq'],
    color: { field: '#FFFFFF', ink: '#1D1D1F', accent: '#0F766E', tile: '#D7EFEB', light: true },
    cover: '/projects/mysumber-home.webp',
    images: [
      shot('mysumber-home', 'mySumber customer home with a water trend chart', 'Customer home (mock data)', 900, 1948),
      shot('mysumber-water-usage', 'mySumber monthly water usage', 'Monthly water use (mock data)', 900, 1948),
      shot('mysumber-admin-home', 'mySumber admin dashboard', 'Admin dashboard (mock data)', 900, 1948),
    ],
    link: { url: 'https://github.com/chunjie0213-ai/mySumber', label: 'See the code' },
  },
  {
    slug: 'ecosec-constructguard',
    title: 'ConstructGuard',
    line: 'One score for cloud security risk and wasted energy.',
    heroPhrase: 'a security dashboard',
    scene: 'monitor',
    year: '2026',
    team: 'ImagineHack 2026, Hilti track',
    myPart: 'I worked on the scoring, the on-duty and off-duty rules, the API and the dashboard.',
    facts: [
      'The same problem scores worse when nobody is on duty.',
      'Risky fixes wait for a person to approve them.',
      'A hackathon prototype. All the data is simulated.',
    ],
    stack: ['React', 'FastAPI', 'Python'],
    color: { field: '#1D1D1F', ink: '#F5F5F7', accent: '#FF8A4C', tile: '#1D1D1F' },
    cover: '/projects/constructguard-energy.webp',
    video: {
      src: '/demos/ecosec-constructguard.mp4',
      poster: '/projects/constructguard-energy.webp',
      alt: 'Moving from the energy page to the security page in ConstructGuard',
    },
    images: [
      shot('constructguard-energy', 'ConstructGuard energy page with simulated data', 'Where the energy goes (mock data)'),
      shot('constructguard-security', 'ConstructGuard security page with simulated incidents', 'What needs fixing first (mock data)'),
    ],
    link: { url: 'https://github.com/chunjie0213-ai/EcoSec-ConstructGuard', label: 'See the code' },
  },
  {
    slug: 'hripcb-lab',
    title: 'HRIPCB Vision Lab',
    line: 'Finds faults on circuit boards that are easy to miss.',
    heroPhrase: 'a circuit board inspector',
    scene: 'board',
    year: '2026',
    team: 'Team of 4',
    myPart: 'I ran the Gaussian and BBHE filter tests and built the Streamlit app.',
    facts: [
      'It found five copper faults on this test board.',
      'A light blur raised F1 from 95.77% to 96.66% in validation.',
      'Extra contrast made my results worse, so I reported that too.',
    ],
    stack: ['Python', 'YOLOv8', 'OpenCV'],
    color: { field: '#000000', ink: '#F5F5F7', accent: '#19F59B', tile: '#000000' },
    cover: '/projects/hripcb-pcb-yolo-real.webp',
    images: [
      shot('hripcb-detection', 'Detection results in the HRIPCB Lab app', 'A real run: five faults in four seconds'),
      shot('hripcb-dashboard', 'HRIPCB Lab dashboard', 'All 179 team results in one place'),
    ],
    link: { url: 'https://github.com/chunjie0213-ai/HRIPCB-Preprocessing-Lab', label: 'See the code' },
  },
  {
    slug: 'tarumt-chatbot',
    title: 'TAR UMT Chatbot',
    line: 'Answers campus questions on your laptop, with no internet.',
    heroPhrase: 'a campus chatbot',
    scene: 'chat',
    year: '2026',
    team: 'Coursework',
    myPart: 'I built the question set, the model, the tests and the desktop app.',
    facts: [
      'It knows 50 campus topics.',
      '93.1% accuracy in 5-fold cross-validation on my own question set.',
      'When it is unsure, it asks you to rephrase.',
    ],
    stack: ['Python', 'TensorFlow', 'Tkinter'],
    color: { field: '#F5F5F7', ink: '#1D1D1F', accent: '#2F7D55', tile: '#E8E8ED', light: true },
    cover: '/projects/chatbot-desktop-ui.webp',
    images: [
      shot('chatbot-desktop-ui', 'The chatbot window answering two campus questions', 'The desktop app', 1324, 900),
    ],
    link: { url: 'https://github.com/chunjie0213-ai/tarumt-ai-chatbot', label: 'See the code' },
  },
];

/** Real answers from the app, copied from the screenshot in public/projects/chatbot-desktop-ui.webp */
export const CHAT_REPLAY = [
  {
    question: 'where is the swiming pool',
    answer:
      'The Sports Complex is located in the West Campus area. You can book facilities like Badminton courts, Gym 3, Tennis courts, and Pickleball courts here via the Student Intranet.',
    confidence: 93,
  },
  {
    question: 'Tell me about CITC computer labs',
    answer:
      'CITC (Centre for Information Technology Centre) is located behind Block M. This is where you can find computer labs, printing services, and the ICT Helpdesk for WiFi or email issues.',
    confidence: 91,
  },
] as const;

/** The first exchange in the chatbot scene, as the model answers it in the browser */
export const CHAT_OPENING = {
  question: 'how to book discusion room',
  answer:
    'The following rooms MUST be booked in advance: Discussion Room, Discussion Room with PC, Individual Study Room, and Presentation Room. Please note: most discussion rooms have a strictly enforced MINIMUM head count (usually 3 or 4 people) to prevent single-person hogging!',
  note: 'Fixed "discusion" to "discussion". 96% sure.',
} as const;

/**
 * Real YOLOv8s detections on one HRIPCB test image. Centre and size are percentages
 * of public/projects/hripcb-pcb-raw.webp (1440 x 900).
 */
export const BOARD_FAULTS = [
  { cx: 31.81, cy: 60.28, w: 3.82, h: 3.71, score: 0.73 },
  { cx: 59.36, cy: 58.06, w: 2.55, h: 7.16, score: 0.73 },
  { cx: 77.08, cy: 50.91, w: 2.65, h: 5.7, score: 0.78 },
  { cx: 85.82, cy: 50.38, w: 2.44, h: 6.23, score: 0.78 },
  { cx: 91.15, cy: 63.71, w: 3.29, h: 3.98, score: 0.82 },
] as const;

/** Same rule: web, then AI, then a console program */
export const OTHER_PROJECTS: OtherProject[] = [
  {
    slug: 'truebites',
    title: 'TrueBites',
    line: 'Melaka food map fed by food videos. No longer maintained.',
    stack: 'React, Whisper',
    image: '/projects/truebites-discovery.webp',
    url: 'https://github.com/chunjie0213-ai/TrueBites',
  },
  {
    slug: 'homez-ecommerce',
    title: 'HomeZ',
    line: 'An appliance shop. I built accounts and login.',
    stack: 'PHP, MySQL',
    image: '/projects/homez-storefront.webp',
    url: 'https://github.com/chunjie0213-ai/homez-ecommerce',
  },
  {
    slug: 'obesity-prediction',
    title: 'Obesity Level Prediction',
    line: 'Four models, one dataset. I built the decision tree.',
    stack: 'scikit-learn',
    image: '/projects/obesity-lumina-ui.webp',
    url: 'https://github.com/chunjie0213-ai/obesity-level-prediction',
  },
  {
    slug: 'tarumt-library',
    title: 'TAR UMT Library',
    line: 'A console library system on hand-written data structures.',
    stack: 'Java',
    image: '/projects/library-cli-real.webp',
    url: 'https://github.com/chunjie0213-ai/TARUMT-Library-System',
  },
];

export interface SkillGroup {
  title: string;
  /** Each skill lists the projects whose code uses it */
  skills: { name: string; projects: string[] }[];
}

/** In the order a product is built. Inside a group, the most used skill comes first. */
export const SKILL_GROUPS: SkillGroup[] = [
  {
    title: 'Web',
    skills: [
      { name: 'React', projects: ['mylawatan', 'ecosec-constructguard', 'truebites'] },
      { name: 'Tailwind CSS', projects: ['mylawatan', 'ecosec-constructguard', 'truebites'] },
      { name: 'Next.js', projects: ['mylawatan'] },
      { name: 'TypeScript', projects: ['mylawatan'] },
    ],
  },
  {
    title: 'Mobile',
    skills: [{ name: 'Flutter', projects: ['mysumber'] }],
  },
  {
    title: 'Backend',
    skills: [
      { name: 'Supabase', projects: ['mylawatan', 'mysumber', 'truebites'] },
      { name: 'PostgreSQL', projects: ['mylawatan', 'mysumber', 'truebites'] },
      { name: 'Stripe', projects: ['mylawatan', 'homez-ecommerce'] },
      { name: 'Node.js', projects: ['truebites'] },
      { name: 'FastAPI', projects: ['ecosec-constructguard'] },
      { name: 'PHP', projects: ['homez-ecommerce'] },
      { name: 'Java', projects: ['tarumt-library'] },
    ],
  },
  {
    title: 'AI',
    skills: [
      { name: 'Python', projects: ['hripcb-lab', 'tarumt-chatbot', 'ecosec-constructguard', 'obesity-prediction'] },
      { name: 'YOLOv8', projects: ['hripcb-lab'] },
      { name: 'OpenCV', projects: ['hripcb-lab'] },
      { name: 'TensorFlow', projects: ['tarumt-chatbot'] },
      { name: 'scikit-learn', projects: ['obesity-prediction'] },
    ],
  },
  {
    title: 'Testing',
    skills: [
      { name: 'Playwright', projects: ['mylawatan', 'truebites'] },
      { name: 'Vitest', projects: ['mylawatan'] },
    ],
  },
];

export const RECOGNITION_ITEMS = [
  { year: '2026', title: 'First place, TAR UMT Top Coder', note: 'Then took part in the national finals.' },
  { year: '2026', title: 'ImagineHack, Hilti track', note: 'Built ConstructGuard.' },
] as const;

export function findFeatured(slug: string): FeaturedProject | undefined {
  return FEATURED_PROJECTS.find((p) => p.slug === slug);
}

export function nextFeatured(slug: string): FeaturedProject {
  const index = FEATURED_PROJECTS.findIndex((p) => p.slug === slug);
  return FEATURED_PROJECTS[(index + 1) % FEATURED_PROJECTS.length];
}
