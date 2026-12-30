/** Everything the site says. Facts come from the owner's own list, nothing is added here. */

export interface Shot {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export interface Project {
  slug: string;
  title: string;
  line: string;
  year: string;
  team: string;
  myPart: string;
  facts: string[];
  stack: string[];
  /** Page colours, taken from the project itself */
  ground: string;
  ink: string;
  video?: { src: string; poster: string; alt: string; caption: string };
  images: Shot[];
  link: { url: string; label: string };
}

export interface SmallProject {
  slug: string;
  title: string;
  line: string;
  stack: string;
  image: Shot;
  url: string;
}

export const PROFILE = {
  name: 'Tan Chun Jie',
  intro: 'I’m a software engineering student at TAR UMT in Kuala Lumpur.',
  study: 'I expect to graduate in November 2027. I built these projects in teams, and each one says which part was mine.',
  ask: 'I’m looking for an internship from June to October 2027. Email is the easiest way to reach me.',
  email: 'chunjie0213@gmail.com',
  github: 'https://github.com/chunjie0213-ai',
  linkedin: 'https://www.linkedin.com/in/tanchunjie-profile',
  note: 'These are student projects. Any customers, sales or incidents on the screens are mock data. Brand names belong to their owners, who are not involved.',
} as const;

const shot = (file: string, alt: string, caption: string, width = 2000, height = 1250): Shot => ({
  src: `/shots/${file}.webp`,
  alt,
  caption,
  width,
  height,
});

/** In the order of the five screen keys */
export const PROJECTS: Project[] = [
  {
    slug: 'mylawatan',
    title: 'MYLawatan',
    line: 'A travel site for Malaysia where you can find pop-up markets and order before you go.',
    year: '2026',
    team: 'Team of 4, final-year project',
    myPart:
      'I lead the team. I also built the whole vendor portal, both the screens and the backend, so vendors can manage their outlets, products, orders, vouchers, refunds and settlement.',
    facts: [
      'An outlet manager can only open the outlets assigned to them.',
      'If an order is refunded, the handover is paused and the stock goes back.',
      'The server checks every pass, so you can’t use it twice.',
    ],
    stack: ['Next.js', 'Supabase', 'Stripe'],
    ground: '#e1a67e',
    ink: '#4a160c',
    video: {
      src: '/demos/mylawatan.mp4',
      poster: '/shots/mylawatan-map.webp',
      alt: 'The Explore page: the Penang postcard opens from the map and flips over',
      caption: 'The map page, with a postcard for every state (mock data)',
    },
    images: [
      // The order a visitor meets them. The vendor side, which they never see, comes last.
      shot('mylawatan-home', 'MYLawatan home page with a night market photo', 'Home page (mock data)'),
      shot('mylawatan-event', 'Pop-up Fiesta event page with its tour stops and dates', 'An event page (mock data)'),
      shot('mylawatan-outlet', 'Forest Canopy KL outlet page with its location, contact and buttons for experiences, directions and chat', 'An outlet page (mock data)'),
      shot('mylawatan-vendor-portal', 'Vendor portal dashboard with orders to fulfil, revenue and a sales chart', 'The vendor portal I built (mock data)', 1900, 1188),
    ],
    link: { url: 'https://mylawatan.my', label: 'Visit mylawatan.my' },
  },
  {
    slug: 'mysumber',
    title: 'mySumber',
    line: 'An app that showed your water and electricity use, and gave staff an alert when something looked unusual.',
    year: '2026',
    team: 'Team of 4',
    myPart:
      'I did the admin dashboard, the equipment import, the usage comparison and the AI function on the server.',
    facts: [
      'Customers, workers and admins all logged in to the same app.',
      'You could compare your usage with the government figures for your state.',
      'We kept the AI key on the server, not in the app.',
    ],
    stack: ['Flutter', 'Supabase', 'Groq'],
    ground: '#0b5778',
    ink: '#ffffff',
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
    line: 'A dashboard that puts cloud security risk and wasted energy into one score.',
    year: '2026',
    team: 'Our team at ImagineHack 2026, Hilti track',
    myPart: 'I worked on the scoring, the API and the dashboard. The scoring has different rules for on-duty and off-duty hours.',
    facts: [
      'The same problem gets a worse score if nobody is on duty.',
      'Someone has to approve a risky fix before it runs.',
      'We made this for a hackathon, so all the data is simulated.',
    ],
    stack: ['React', 'FastAPI', 'Python'],
    ground: '#c0c3c9',
    ink: '#0f172b',
    video: {
      src: '/demos/ecosec-constructguard.mp4',
      poster: '/shots/constructguard-energy.webp',
      alt: 'Moving from the energy page to the security page in ConstructGuard',
      caption: 'The energy page, then the security page (mock data)',
    },
    images: [
      shot('constructguard-security', 'ConstructGuard security page with simulated incidents', 'The security page (mock data)'),
    ],
    link: { url: 'https://github.com/chunjie0213-ai/EcoSec-ConstructGuard', label: 'See the code' },
  },
  {
    slug: 'hripcb-lab',
    title: 'HRIPCB Vision Lab',
    line: 'A tool that looks at photos of circuit boards and marks the faults.',
    year: '2026',
    team: 'Team of 4',
    myPart: 'I tested the Gaussian and BBHE filters and built the Streamlit app.',
    facts: [
      'When I blurred the photos slightly, the F1 score went up from 95.77% to 96.66% in validation.',
      'Adding contrast made my results worse. I put that in the report too.',
    ],
    stack: ['Python', 'YOLOv8', 'OpenCV'],
    ground: '#133d1b',
    ink: '#ffffff',
    images: [
      shot('hripcb-detection', 'Detection results in the HRIPCB Lab app', 'A real run that found five faults in four seconds'),
      shot('hripcb-dashboard', 'HRIPCB Lab dashboard', 'The dashboard with all 179 results from our team'),
    ],
    link: { url: 'https://github.com/chunjie0213-ai/HRIPCB-Preprocessing-Lab', label: 'See the code' },
  },
  {
    slug: 'tarumt-chatbot',
    title: 'TAR UMT Chatbot',
    line: 'A chatbot we made to answer questions about campus. It ran on a laptop without internet.',
    year: '2026',
    team: 'Team of 3',
    myPart:
      'There were three of us and we each trained a different algorithm. My neural network got the best score, so that’s the one we used in the app.',
    facts: [
      'It covered 50 campus topics.',
      'It got 93.1% accuracy in 5‑fold cross-validation, on our own question set.',
      'If it wasn’t sure what you meant, it asked you to rephrase.',
    ],
    stack: ['Python', 'TensorFlow', 'Tkinter'],
    ground: '#c8bad5',
    ink: '#2b1a4d',
    images: [
      shot('chatbot-desktop-ui', 'The chatbot window answering two campus questions', 'The desktop app', 1324, 900),
    ],
    link: { url: 'https://github.com/chunjie0213-ai/tarumt-ai-chatbot', label: 'See the code' },
  },
];

/** The four small keys beside the space bar */
export const SMALL: SmallProject[] = [
  {
    slug: 'truebites',
    title: 'TrueBites',
    line: 'A food map of Melaka that used details from food videos. I built the part that turned a video into a draft entry. I no longer maintain it.',
    stack: 'React, Whisper',
    image: shot('truebites-discovery', 'TrueBites list of places to eat in Melaka', 'Places to eat (mock data)'),
    url: 'https://github.com/chunjie0213-ai/TrueBites',
  },
  {
    slug: 'homez-ecommerce',
    title: 'HomeZ',
    line: 'An online shop for home appliances. I did the accounts and login.',
    stack: 'PHP, MySQL',
    image: shot('homez-storefront', 'HomeZ shop front with four product groups', 'The shop front (mock data)'),
    url: 'https://github.com/chunjie0213-ai/homez-ecommerce',
  },
  {
    slug: 'obesity-prediction',
    title: 'Obesity Level Prediction',
    line: 'We compared four models on one dataset. Mine was the decision tree.',
    stack: 'scikit-learn',
    image: shot('obesity-lumina-ui', 'The form that asks about habits before it predicts a level', 'The app that compares the four models'),
    url: 'https://github.com/chunjie0213-ai/obesity-level-prediction',
  },
  {
    slug: 'tarumt-library',
    title: 'TAR UMT Library',
    line: 'A library system that runs in the console. We wrote the data structures ourselves, and I built borrowing and booking.',
    stack: 'Java',
    image: shot('library-cli-real', 'Console menu and a table of the most borrowed books', 'The five most borrowed books (mock data)'),
    url: 'https://github.com/chunjie0213-ai/TARUMT-Library-System',
  },
];

/**
 * Real YOLOv8s detections on one HRIPCB test image. Centre and size are percentages
 * of /shots/hripcb-pcb-raw.webp (1440 x 900).
 */
export const BOARD_FAULTS = [
  { cx: 31.81, cy: 60.28, w: 3.82, h: 3.71, score: 0.73 },
  { cx: 59.36, cy: 58.06, w: 2.55, h: 7.16, score: 0.73 },
  { cx: 77.08, cy: 50.91, w: 2.65, h: 5.7, score: 0.78 },
  { cx: 85.82, cy: 50.38, w: 2.44, h: 6.23, score: 0.78 },
  { cx: 91.15, cy: 63.71, w: 3.29, h: 3.98, score: 0.82 },
] as const;

/** The three questions to try */
export const QUESTIONS = [
  'how to book discusion room',
  'how to rent badminton raket',
  'Tell me about CITC computer labs',
] as const;

/** In the order a product is built. Each skill lists the projects whose code uses it. */
export const SKILLS: { title: string; skills: { name: string; projects: string[] }[] }[] = [
  {
    title: 'Web',
    skills: [
      { name: 'React', projects: ['mylawatan', 'ecosec-constructguard', 'truebites'] },
      { name: 'Tailwind CSS', projects: ['mylawatan', 'ecosec-constructguard', 'truebites'] },
      { name: 'Next.js', projects: ['mylawatan'] },
      { name: 'TypeScript', projects: ['mylawatan'] },
    ],
  },
  { title: 'Mobile', skills: [{ name: 'Flutter', projects: ['mysumber'] }] },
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

export const AWARDS = [
  { title: 'First place in TAR UMT Top Coder 2026', note: 'After that I took part in the national finals.' },
  { title: 'ImagineHack 2026, Hilti track', note: 'This is where we built ConstructGuard.' },
] as const;

export const titleOf = (slug: string) =>
  PROJECTS.find((p) => p.slug === slug)?.title ?? SMALL.find((p) => p.slug === slug)?.title ?? slug;
