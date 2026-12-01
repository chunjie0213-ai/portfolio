import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAvatarState,
  transition,
  poseOf,
  wireframeAllowed,
  TIMING,
} from '../src/state/avatarMachine.ts';
import { detectTier, stepTier } from '../src/state/quality.ts';
import { parseRoute, normalizePath } from '../src/state/routes.ts';

const run = (s, events, t) => events.reduce((acc, e) => transition(acc, e, t), s);

test('FSM: BOOT shows welcome, then returns to idle after the hold', () => {
  let s = createAvatarState(0);
  s = transition(s, { type: 'BOOT' }, 0);
  assert.equal(poseOf(s, 100), 'welcome');
  s = transition(s, { type: 'TICK' }, TIMING.welcomeHold + 1);
  assert.equal(poseOf(s, TIMING.welcomeHold + 1), 'idle');
});

test('FSM: section mapping drives the resting pose', () => {
  const s0 = createAvatarState(0);
  const cases = [
    ['work', 'presenting'],
    ['stack', 'thinking'],
    ['contact', 'idle'],
    ['projects', 'thinking'],
    ['case', 'presenting'],
    ['notfound', 'thinking'],
  ];
  for (const [section, pose] of cases) {
    const s = transition(s0, { type: 'SECTION', section }, 10);
    assert.equal(poseOf(s, 10), pose, `section ${section}`);
  }
});

test('FSM: 4 clicks inside 1.5 s → easter egg (celebrate + egg counter); 3 clicks → no change', () => {
  let s = createAvatarState(0);
  s = run(s, [{ type: 'AVATAR_CLICK' }], 100);
  s = run(s, [{ type: 'AVATAR_CLICK' }], 300);
  s = run(s, [{ type: 'AVATAR_CLICK' }], 500);
  assert.equal(poseOf(s, 500), 'idle');
  s = run(s, [{ type: 'AVATAR_CLICK' }], 700);
  assert.equal(poseOf(s, 700), 'celebrate');
  assert.equal(s.eggs, 1);
  assert.equal(poseOf(s, 700 + TIMING.eggHold + 1), 'idle');

  let slow = createAvatarState(0);
  for (const t of [0, 1000, 2000, 3000]) slow = transition(slow, { type: 'AVATAR_CLICK' }, t);
  assert.equal(poseOf(slow, 3000), 'idle', 'spread-out clicks must not trigger');
});

test('FSM: sound on → headphones in lobby, but work section keeps presenting', () => {
  let s = createAvatarState(0);
  s = transition(s, { type: 'SOUND', on: true }, 10);
  assert.equal(poseOf(s, 10), 'headphones');
  s = transition(s, { type: 'SECTION', section: 'work' }, 20);
  assert.equal(poseOf(s, 20), 'presenting');
  s = transition(s, { type: 'SECTION', section: 'contact' }, 30);
  assert.equal(poseOf(s, 30), 'headphones');
  s = transition(s, { type: 'SOUND', on: false }, 40);
  assert.equal(poseOf(s, 40), 'idle');
});

test('FSM: 25 s inactivity → coffee; activity returns to base', () => {
  let s = createAvatarState(0);
  s = transition(s, { type: 'TICK' }, TIMING.idleToCoffee - 1);
  assert.equal(poseOf(s, TIMING.idleToCoffee - 1), 'idle');
  s = transition(s, { type: 'TICK' }, TIMING.idleToCoffee + 1);
  assert.equal(poseOf(s, TIMING.idleToCoffee + 1), 'coffee');
  s = transition(s, { type: 'ACTIVITY' }, TIMING.idleToCoffee + 2000);
  assert.equal(poseOf(s, TIMING.idleToCoffee + 2000), 'idle');
});

test('FSM: palette open → thinking and blocks AFK; contact action → celebrate lock', () => {
  let s = createAvatarState(0);
  s = transition(s, { type: 'PALETTE', open: true }, 10);
  assert.equal(poseOf(s, 10), 'thinking');
  s = transition(s, { type: 'TICK' }, 60_000);
  assert.equal(poseOf(s, 60_000), 'thinking', 'no coffee while palette open');
  s = transition(s, { type: 'PALETTE', open: false }, 60_001);
  s = transition(s, { type: 'CONTACT_ACTION' }, 60_002);
  assert.equal(poseOf(s, 60_003), 'celebrate');
  s = transition(s, { type: 'PALETTE', open: true }, 60_004);
  assert.equal(poseOf(s, 60_005), 'celebrate', 'locked reactions are not interrupted');
});

test('FSM: hover on a project row → presenting; wireframe only allowed in idle', () => {
  let s = createAvatarState(0);
  assert.equal(wireframeAllowed(s, 0), true);
  s = transition(s, { type: 'HOVER_PROJECT', active: true }, 5);
  assert.equal(poseOf(s, 5), 'presenting');
  assert.equal(wireframeAllowed(s, 5), false);
  s = transition(s, { type: 'HOVER_PROJECT', active: false }, 6);
  assert.equal(poseOf(s, 6), 'idle');
});

const baseTier = {
  webgl2: true,
  renderer: 'ANGLE (Apple, ANGLE Metal Renderer: Apple M4, Unspecified Version)',
  touch: false,
  deviceMemory: 8,
  hardwareConcurrency: 10,
  saveData: false,
  quickView: false,
  priorContextLoss: false,
  forceWebgl: false,
  userOverride: 'auto',
};

test('quality tiers: truth table', () => {
  assert.equal(detectTier(baseTier), 'high');
  assert.equal(detectTier({ ...baseTier, webgl2: false }), 'static');
  assert.equal(detectTier({ ...baseTier, saveData: true }), 'static');
  assert.equal(detectTier({ ...baseTier, quickView: true }), 'static');
  assert.equal(detectTier({ ...baseTier, priorContextLoss: true }), 'static');
  assert.equal(detectTier({ ...baseTier, renderer: 'ANGLE (Google, SwiftShader Device)' }), 'static');
  assert.equal(
    detectTier({ ...baseTier, renderer: 'ANGLE (Google, SwiftShader Device)', forceWebgl: true }),
    'low'
  );
  assert.equal(detectTier({ ...baseTier, touch: true, deviceMemory: undefined }), 'low', 'unknown iOS-like touch');
  assert.equal(detectTier({ ...baseTier, touch: true, deviceMemory: 8, hardwareConcurrency: 8 }), 'medium');
  assert.equal(detectTier({ ...baseTier, hardwareConcurrency: 4 }), 'medium');
  assert.equal(detectTier({ ...baseTier, userOverride: 'low' }), 'low');
  assert.equal(stepTier('high', -1), 'medium');
  assert.equal(stepTier('static', -1), 'static');
});

test('routes: frozen URL scheme incl. /archive alias, trailing slash and 404', () => {
  const slugs = ['mylawatan', 'hripcb-lab'];
  assert.deepEqual(parseRoute('/', slugs), { kind: 'home' });
  assert.deepEqual(parseRoute('/projects', slugs), { kind: 'projects' });
  assert.deepEqual(parseRoute('/archive/', slugs), { kind: 'projects' });
  assert.deepEqual(parseRoute('/about?x=1', slugs), { kind: 'about' });
  assert.deepEqual(parseRoute('/work/mylawatan', slugs), { kind: 'case', slug: 'mylawatan' });
  assert.deepEqual(parseRoute('/work/unknown', slugs), { kind: 'notfound' });
  assert.deepEqual(parseRoute('/nope', slugs), { kind: 'notfound' });
  assert.equal(normalizePath('/work/x/#y'), '/work/x');
});

import { stopIndex } from '../src/state/world.ts';

test('world: scroll → float stop index is piecewise linear and clamped', () => {
  const anchors = [0, 1000, 1500, 3000];
  assert.equal(stopIndex(anchors, -50), 0);
  assert.equal(stopIndex(anchors, 0), 0);
  assert.equal(stopIndex(anchors, 500), 0.5);
  assert.equal(stopIndex(anchors, 1250), 1.5);
  assert.equal(stopIndex(anchors, 2250), 2.5);
  assert.equal(stopIndex(anchors, 9999), 3);
  assert.equal(stopIndex([], 100), 0);
});
