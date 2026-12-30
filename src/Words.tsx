import type { CSSProperties } from 'react';
import { PROFILE, PROJECTS, SKILLS, SMALL } from './data';

const CELLS = 12;
const skills = SKILLS.flatMap(group => group.skills);
const normalize = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
const projects = [...PROJECTS, ...SMALL];
const shortNames: Record<string, string> = {
  'ecosec-constructguard': 'construct', 'hripcb-lab': 'pcb', 'tarumt-chatbot': 'chatbot',
  'obesity-prediction': 'obesity', 'tarumt-library': 'library',
};

export function lookup(text: string) {
  const word = normalize(text);
  const candidates = word.length < 3 ? [] : projects.filter(p =>
    [p.title, p.slug, shortNames[p.slug]].some(name => name && normalize(name) === word) ||
    normalize(p.title).startsWith(word));
  const skill = skills.find(s => normalize(s.name) === word || (word === 'TAILWIND' && s.name === 'Tailwind CSS'));
  return { project: candidates.length === 1 ? candidates[0] : null, skill, hello: word === 'HELLO' || word === 'HI' };
}

export function skillsFor(slug: string) {
  return skills.filter(s => s.projects.includes(slug)).map(s => s.name);
}

// The strip contains the real blue and white caps, both up and depressed.
// Replacing only changed glyphs keeps consecutive keystrokes independent.
interface Props {
  text: string;
  typing: boolean;
  lift: number;
  eye: number;
}

export function Words({ text, typing, lift, eye }: Props) {
  if (!text) return null;
  const word = text.toUpperCase().slice(-CELLS);
  const letters = word.padStart(typing ? 0 : Math.floor((CELLS + word.length) / 2)).padEnd(CELLS);
  const style = {
    '--x': 14 - 6 * lift,
    '--y': 9 - (eye + (1 - eye) * lift),
    '--s': lift,
  } as CSSProperties;
  return (
    <span className="words" aria-hidden="true" style={style} data-typing={typing || undefined}>
      {[...letters].map((c, i) => (
        <span key={i + c} data-blank={c === ' ' || undefined}
          style={{ '--i': i, '--col': i, '--line': 0 } as CSSProperties}>
          <i>{c}</i>
        </span>
      ))}
    </span>
  );
}

export const greeting = `Hi, I’m ${PROFILE.name}. Try typing a project name.`;
