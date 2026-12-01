/**
 * Avatar finite state machine (pure, no imports, no timers).
 *
 * The character is the site's feedback voice: app events go in, one pose comes out.
 * Time is always passed in (`now`), so the machine is deterministic and unit-testable.
 * A single 1 s TICK from the DOM layer drives time-based rules (AFK, lock expiry).
 */

export type Pose =
  | 'idle'
  | 'welcome'
  | 'thinking'
  | 'presenting'
  | 'celebrate'
  | 'headphones'
  | 'coffee';

export type Section =
  | 'lobby'
  | 'work'
  | 'stack'
  | 'contact'
  | 'projects'
  | 'about'
  | 'case'
  | 'notfound';

export type AvatarEvent =
  | { type: 'BOOT' }
  | { type: 'SECTION'; section: Section }
  | { type: 'HOVER_PROJECT'; active: boolean }
  | { type: 'PALETTE'; open: boolean }
  | { type: 'AVATAR_CLICK' }
  | { type: 'CONTACT_ACTION' }
  | { type: 'SOUND'; on: boolean }
  | { type: 'ACTIVITY' }
  | { type: 'TICK' };

export interface AvatarState {
  section: Section;
  sound: boolean;
  palette: boolean;
  hover: boolean;
  afk: boolean;
  lastActivity: number;
  clicks: number[];
  lock: { pose: Pose; until: number } | null;
  /** Easter-egg counter: bumps on every click streak (the 3D layer bursts the cubes). */
  eggs: number;
}

export const TIMING = {
  welcomeHold: 2200,
  eggHold: 1600,
  celebrateHold: 2400,
  idleToCoffee: 25_000,
  clickWindow: 1500,
  clickStreak: 4,
} as const;

const SECTION_BASE: Record<Section, Pose> = {
  lobby: 'idle',
  work: 'presenting',
  stack: 'thinking',
  contact: 'idle',
  projects: 'thinking',
  about: 'idle',
  case: 'presenting',
  notfound: 'thinking',
};

/** Sections where "sound on" swaps the resting pose to headphones. */
const SOUND_SECTIONS: ReadonlySet<Section> = new Set(['lobby', 'contact', 'about']);

export function createAvatarState(now: number, section: Section = 'lobby'): AvatarState {
  return {
    section,
    sound: false,
    palette: false,
    hover: false,
    afk: false,
    lastActivity: now,
    clicks: [],
    lock: null,
    eggs: 0,
  };
}

function basePose(s: AvatarState): Pose {
  if (s.sound && SOUND_SECTIONS.has(s.section)) return 'headphones';
  return SECTION_BASE[s.section];
}

/** The pose that should be visible at time `now`. Priority: lock > palette > AFK > hover > section. */
export function poseOf(s: AvatarState, now: number): Pose {
  if (s.lock && s.lock.until > now) return s.lock.pose;
  if (s.palette) return 'thinking';
  if (s.afk) return 'coffee';
  if (s.hover) return 'presenting';
  return basePose(s);
}

/** The wireframe "Seam" layer is pixel-aligned with the idle pose only. */
export function wireframeAllowed(s: AvatarState, now: number): boolean {
  return poseOf(s, now) === 'idle';
}

function lockActive(s: AvatarState, now: number): boolean {
  return s.lock !== null && s.lock.until > now;
}

function touch(s: AvatarState, now: number): AvatarState {
  return { ...s, lastActivity: now, afk: false };
}

export function transition(s: AvatarState, e: AvatarEvent, now: number): AvatarState {
  switch (e.type) {
    case 'BOOT':
      return { ...touch(s, now), lock: { pose: 'welcome', until: now + TIMING.welcomeHold } };

    case 'SECTION':
      if (s.section === e.section) return s;
      return { ...touch(s, now), section: e.section, hover: false };

    case 'HOVER_PROJECT':
      if (s.hover === e.active) return touch(s, now);
      return { ...touch(s, now), hover: e.active };

    case 'PALETTE':
      return { ...touch(s, now), palette: e.open };

    case 'SOUND':
      return { ...touch(s, now), sound: e.on };

    case 'CONTACT_ACTION':
      return { ...touch(s, now), lock: { pose: 'celebrate', until: now + TIMING.celebrateHold } };

    case 'AVATAR_CLICK': {
      const recent = [...s.clicks.filter((t) => now - t <= TIMING.clickWindow), now];
      if (recent.length >= TIMING.clickStreak && !lockActive(s, now)) {
        return {
          ...touch(s, now),
          clicks: [],
          eggs: s.eggs + 1,
          lock: { pose: 'celebrate', until: now + TIMING.eggHold },
        };
      }
      return { ...touch(s, now), clicks: recent };
    }

    case 'ACTIVITY':
      if (!s.afk && now - s.lastActivity < 1000) return s;
      return touch(s, now);

    case 'TICK': {
      let next = s;
      if (s.lock && s.lock.until <= now) next = { ...next, lock: null };
      if (!next.afk && !next.palette && !lockActive(next, now) && now - next.lastActivity >= TIMING.idleToCoffee) {
        next = { ...next, afk: true };
      }
      return next;
    }
  }
}
