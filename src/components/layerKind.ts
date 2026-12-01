import {
  AudioWaveform,
  BrainCircuit,
  ChartColumn,
  Cog,
  CreditCard,
  Database,
  ListChecks,
  Mail,
  Map as MapIcon,
  Monitor,
  MousePointerClick,
  Radio,
  ScanLine,
  ServerCog,
  ShieldCheck,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';

/**
 * Picks a decorative icon + texture for one architecture step, from the words in its real name.
 * Purely visual: it never adds a claim, only illustrates the step that is already written there.
 */
export type LayerKind = 'signal' | 'scan' | 'lock' | 'server' | 'db' | 'ai' | 'mobile' | 'screen' | 'input' | 'pay' | 'mail' | 'map' | 'chart' | 'list' | 'audio' | 'process';

const RULES: [LayerKind, RegExp][] = [
  ['lock', /\b(rls|lock|guard|policy|auth|recaptcha)\b/i],
  ['scan', /\b(qr|scanner|zxing|boxes)\b/i],
  ['server', /edge function|controller/i],
  ['pay', /wallet|stripe|checkout|credit/i],
  ['mail', /mail/i],
  ['chart', /ledger|psnr|probabilit|scoring/i],
  ['map', /\b(Map|route)\b/],
  ['list', /plan|queue/i],
  ['audio', /audio/i],
  ['ai', /\b(ai|groq|whisper|keras|yolo\w*|model|dnn|tf-idf|vector|ensemble|softmax|detector)\b/i],
  ['signal', /sensor|telemetry|meter/i],
  ['db', /supabase|mysql|pdo|dao|\.dat|postgis|hashmap|linkedlist/i],
  ['mobile', /mobile/i],
  ['screen', /\b(ui|react|cli|desktop|dashboard|command center)\b/i],
  ['input', /url|input|pre-order|query|raw/i],
];

export function layerKind(step: string): LayerKind {
  for (const [kind, re] of RULES) if (re.test(step)) return kind;
  return 'process';
}

export const LAYER_ICON: Record<LayerKind, LucideIcon> = {
  signal: Radio,
  scan: ScanLine,
  lock: ShieldCheck,
  server: ServerCog,
  db: Database,
  ai: BrainCircuit,
  mobile: Smartphone,
  screen: Monitor,
  input: MousePointerClick,
  pay: CreditCard,
  mail: Mail,
  map: MapIcon,
  chart: ChartColumn,
  list: ListChecks,
  audio: AudioWaveform,
  process: Cog,
};
