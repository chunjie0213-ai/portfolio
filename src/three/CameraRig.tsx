import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { easing } from 'maath';
import { useApp, selectReducedMotion, type Station } from '../state/store.ts';
import { slotPointer } from '../state/pointer.ts';
import { world, anchorY, stopIndex, type WorldStop } from '../state/world.ts';
import { FRAME, fitDistance, onRail, stationAngle, RAIL_RADIUS } from './stations.ts';

type Pose = { eye: THREE.Vector3; look: THREE.Vector3 };

/**
 * Two camera modes:
 * - world (home): native scroll → float stop index → a point on ONE centripetal CatmullRom
 *   spline through every stop (hero, nine stages, aerial overview, contact). Damped, never
 *   hijacks scroll, fully interruptible.
 * - slot (case page, about, 404): held shots joined by short spline flights.
 */
export function CameraRig({ slugs, parallax }: { slugs: readonly string[]; parallax: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const reduced = useApp(selectReducedMotion);

  const tmp = useMemo(
    () => ({ eye: new THREE.Vector3(), look: new THREE.Vector3(), mid: new THREE.Vector3(), out: new THREE.Vector3(), side: new THREE.Vector3() }),
    []
  );
  const lookNow = useRef(new THREE.Vector3(0, 0, 0));

  /** Pose for one stop at the current aspect. `compact` = portrait / phone layout. */
  function poseFor(stop: WorldStop | Station, aspect: number, worldMode: boolean): Pose {
    const fov = camera.fov;
    const compact = aspect < 0.9;
    if (stop.kind === 'avatar') {
      const f = FRAME.avatar;
      if (worldMode) {
        // Hero: the figure stands BELOW the name masthead (top ~24% of the screen), feet near
        // the bottom edge on desktop, above the action buttons on phones. Values solve
        //   head (y=0.86) at ~27% from top, pedestal (y=-0.94) at ~97% (desktop) / ~75% (phone).
        const halfH = compact ? 1.84 : 1.29;
        const d = fitDistance(compact ? 0.9 : f.w, halfH, fov, aspect, 1);
        const y = compact ? -0.02 : 0.27;
        return { eye: onRail(0, RAIL_RADIUS + d, y), look: onRail(0, RAIL_RADIUS, y) };
      }
      const d = fitDistance(f.w, f.h, fov, aspect);
      return { eye: onRail(0, RAIL_RADIUS + d, f.lookY), look: onRail(0, RAIL_RADIUS, f.lookY) };
    }
    if (stop.kind === 'intro') {
      // Pure typography over the cobalt sky: the camera hovers above the first stage and
      // looks up, so the stage descends into frame as the scroll reaches it.
      const first = poseFor({ kind: 'project', slug: slugs[0] }, aspect, true);
      return {
        eye: first.eye.clone().add(new THREE.Vector3(0, 5.5, 0)),
        look: first.look.clone().add(new THREE.Vector3(0, 11, 0)),
      };
    }
    if (stop.kind === 'contact' || stop.kind === 'companion') {
      // Seen a little from the side; the figure sits right, clear of the text (upper-right at contact).
      const a = -0.42;
      const d = fitDistance(1.0, stop.kind === 'contact' ? 1.75 : 1.45, fov, aspect);
      const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      tmp.side.set(Math.cos(a), 0, -Math.sin(a));
      const target = new THREE.Vector3(0, 0.05, 0);
      const eye = target.clone().addScaledVector(dir, d).add(new THREE.Vector3(0, 0.35, 0));
      const lift = stop.kind === 'companion' ? -0.05 : -0.2;
      const look = target.clone().add(new THREE.Vector3(0, compact ? -0.2 : lift, 0));
      // Desktop: upper-right of the email. Phone: peeking in from the right edge.
      // Phones: at contact the figure peeks in from the right edge; over the stack list it
      // steps out of frame entirely (the list needs the full width).
      const phone = aspect < 0.75 && window.innerWidth < 600;
      // Phones have no free column next to the stack list or the contact details.
      const shift = phone ? -3.4 : stop.kind === 'companion' ? (compact ? -0.72 : -1.05) : compact ? -1.0 : -1.45;
      look.addScaledVector(tmp.side, shift);
      if (compact) eye.addScaledVector(dir, d * 0.25);
      return { eye, look };
    }
    const angle = stationAngle({ kind: 'project', slug: stop.slug }, slugs);
    const f = FRAME.stage;
    const d = fitDistance(f.w, f.h, fov, aspect) * (worldMode && !compact ? 1.08 : 1);
    const eye = onRail(angle, RAIL_RADIUS + d, f.lookY + 1.45);
    const look = onRail(angle, RAIL_RADIUS, f.lookY);
    if (worldMode) {
      // Leave room for the DOM text: stage sits right on desktop, higher on phones.
      tmp.side.set(Math.cos(angle), 0, -Math.sin(angle));
      if (compact) {
        look.y -= 0.55;
        eye.y -= 0.35;
      } else {
        look.addScaledVector(tmp.side, -1.0);
        eye.addScaledVector(tmp.side, -1.0);
      }
    }
    return { eye, look };
  }

  // Slot-mode flight state
  const flight = useRef({
    key: '',
    spring: { v: 1 },
    curve: null as THREE.CatmullRomCurve3 | null,
    fromLook: new THREE.Vector3(),
    angle: 0,
    first: true,
  });
  // World-mode spline cache
  const spline = useRef({ sig: '', eyes: null as THREE.CatmullRomCurve3 | null, looks: null as THREE.CatmullRomCurve3 | null, n: 0, first: true });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const app = useApp.getState();
    const aspect = camera.aspect;

    if (app.slotKind === 'world' && world.entries.length > 0) {
      // ---- World mode: scroll → spline ------------------------------------
      const entries = world.entries;
      const sig = `${entries.length}|${aspect.toFixed(3)}|${entries.map((e) => (e.stop.kind === 'project' ? e.stop.slug : e.stop.kind)).join(',')}`;
      const sp = spline.current;
      if (sig !== sp.sig) {
        const poses = entries.map((e) => poseFor(e.stop, aspect, true));
        const eyes = poses.map((p) => p.eye);
        const looks = poses.map((p) => p.look);
        if (eyes.length === 1) {
          eyes.push(eyes[0].clone());
          looks.push(looks[0].clone());
        }
        sp.eyes = new THREE.CatmullRomCurve3(eyes, false, 'centripetal');
        sp.looks = new THREE.CatmullRomCurve3(looks, false, 'centripetal');
        sp.n = entries.length;
        sp.sig = sig;
      }
      const scrollY = window.scrollY;
      const viewH = window.innerHeight;
      const anchors = entries.map((e, i) => anchorY(e.el, i, scrollY, viewH));
      const f = stopIndex(anchors, scrollY);
      world.f = f;
      const u = sp.n > 1 ? f / (sp.n - 1) : 0;
      sp.eyes!.getPoint(u, tmp.eye);
      sp.looks!.getPoint(u, tmp.look);

      // Pointer parallax in the hero only.
      if (parallax && !reduced && f < 0.6) {
        tmp.eye.x += (slotPointer.x - 0.5) * 0.18 * (1 - f);
        tmp.eye.y += (0.5 - slotPointer.y) * 0.1 * (1 - f);
      }
      if (reduced || sp.first) {
        camera.position.copy(tmp.eye);
        lookNow.current.copy(tmp.look);
        sp.first = false;
      } else {
        easing.damp3(camera.position, tmp.eye, 0.16, dt);
        easing.damp3(lookNow.current, tmp.look, 0.16, dt);
      }
      camera.lookAt(lookNow.current);
      flight.current.first = true; // next slot visit starts cold
      return;
    }
    spline.current.first = true;

    // ---- Slot mode: held shots joined by flights ----------------------------
    const fl = flight.current;
    const station = app.station;
    const key = station.kind === 'avatar' ? 'avatar' : `p:${station.slug}`;
    const target = poseFor(station, aspect, false);
    const angle = station.kind === 'avatar' ? 0 : stationAngle(station, slugs);

    if (key !== fl.key) {
      const cold = fl.first || reduced;
      fl.key = key;
      fl.first = false;
      if (cold) {
        fl.curve = null;
        camera.position.copy(target.eye);
        lookNow.current.copy(target.look);
      } else {
        const midAngle = (fl.angle + angle) / 2;
        const span = Math.abs(angle - fl.angle);
        const d = camera.position.distanceTo(lookNow.current);
        onRail(midAngle, RAIL_RADIUS + d + 1.2 + span * 1.5, 0.6 + span * 0.4, tmp.mid);
        fl.curve = new THREE.CatmullRomCurve3([camera.position.clone(), tmp.mid.clone(), target.eye.clone()], false, 'centripetal');
        fl.fromLook.copy(lookNow.current);
        fl.spring = { v: 0 };
      }
      fl.angle = angle;
    }

    if (fl.curve) {
      fl.curve.points[2].copy(target.eye);
      easing.damp(fl.spring, 'v', 1.02, 0.28, dt);
      const p = Math.min(1, fl.spring.v);
      fl.curve.getPoint(p, tmp.out);
      camera.position.copy(tmp.out);
      lookNow.current.lerpVectors(fl.fromLook, target.look, p);
      if (p >= 1) fl.curve = null;
    } else {
      const px = parallax && !reduced && slotPointer.inside ? (slotPointer.x - 0.5) * 0.22 : 0;
      const py = parallax && !reduced && slotPointer.inside ? (0.5 - slotPointer.y) * 0.14 : 0;
      target.eye.x += Math.cos(angle) * px;
      target.eye.z -= Math.sin(angle) * px;
      target.eye.y += py;
      if (reduced) camera.position.copy(target.eye);
      else easing.damp3(camera.position, target.eye, 0.25, dt);
      lookNow.current.copy(target.look);
    }
    camera.lookAt(lookNow.current);
  });

  return null;
}
