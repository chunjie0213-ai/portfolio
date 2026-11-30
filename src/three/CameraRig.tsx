import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { easing } from 'maath';
import { useApp, selectReducedMotion, type Station } from '../state/store.ts';
import { slotPointer } from '../state/pointer.ts';
import { FRAME, fitDistance, onRail, stationAngle, RAIL_RADIUS } from './stations.ts';

/**
 * Held shots joined by spline flights. The camera never follows scroll continuously:
 * a station change builds a centripetal CatmullRom curve (pulled back off the rail mid-way)
 * and a critically damped progress value carries the camera along it. Interruptible:
 * a new station starts a new curve from wherever the camera is.
 */
export function CameraRig({ slugs, parallax }: { slugs: readonly string[]; parallax: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const reduced = useApp(selectReducedMotion);

  const flight = useRef({
    key: '',
    progress: 1,
    /** Persistent: maath stores spring velocity on this object between frames. */
    spring: { v: 1 },
    curve: null as THREE.CatmullRomCurve3 | null,
    fromLook: new THREE.Vector3(),
    look: new THREE.Vector3(0, 0, 0),
    angle: 0,
    first: true,
  });
  const tmp = useMemo(
    () => ({ eye: new THREE.Vector3(), look: new THREE.Vector3(), mid: new THREE.Vector3(), out: new THREE.Vector3() }),
    []
  );

  const keyOf = (s: Station) => (s.kind === 'avatar' ? 'avatar' : `p:${s.slug}`);

  function targetPose(station: Station, eye: THREE.Vector3, look: THREE.Vector3) {
    const angle = stationAngle(station, slugs);
    const f = station.kind === 'avatar' ? FRAME.avatar : FRAME.stage;
    const d = fitDistance(f.w, f.h, camera.fov, camera.aspect);
    const lift = station.kind === 'avatar' ? 0 : 1.45;
    onRail(angle, RAIL_RADIUS + d, f.lookY + lift, eye);
    onRail(angle, RAIL_RADIUS, f.lookY, look);
    return angle;
  }

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const fl = flight.current;
    const station = useApp.getState().station;
    const key = keyOf(station);
    const angle = targetPose(station, tmp.eye, tmp.look);

    if (key !== fl.key) {
      const cold = fl.first || reduced;
      fl.key = key;
      fl.first = false;
      if (cold) {
        fl.curve = null;
        fl.progress = 1;
        camera.position.copy(tmp.eye);
        fl.look.copy(tmp.look);
      } else {
        const midAngle = (fl.angle + angle) / 2;
        const span = Math.abs(angle - fl.angle);
        const d = camera.position.distanceTo(fl.look);
        onRail(midAngle, RAIL_RADIUS + d + 1.2 + span * 1.5, 0.6 + span * 0.4, tmp.mid);
        fl.curve = new THREE.CatmullRomCurve3([camera.position.clone(), tmp.mid.clone(), tmp.eye.clone()], false, 'centripetal');
        fl.fromLook.copy(fl.look);
        fl.progress = 0;
        fl.spring = { v: 0 };
      }
      fl.angle = angle;
    }

    if (fl.curve && fl.progress < 1) {
      // Keep the endpoint live (aspect can change mid-flight).
      fl.curve.points[2].copy(tmp.eye);
      easing.damp(fl.spring, 'v', 1.02, 0.28, dt);
      fl.progress = Math.min(1, fl.spring.v);
      fl.curve.getPoint(fl.progress, tmp.out);
      camera.position.copy(tmp.out);
      fl.look.lerpVectors(fl.fromLook, tmp.look, fl.progress);
      if (fl.progress >= 1) fl.curve = null;
    } else {
      // Settled: track the (possibly resized) target and add a little pointer parallax.
      const px = parallax && !reduced && slotPointer.inside ? (slotPointer.x - 0.5) * 0.22 : 0;
      const py = parallax && !reduced && slotPointer.inside ? (0.5 - slotPointer.y) * 0.14 : 0;
      tmp.eye.x += Math.cos(angle) * px;
      tmp.eye.z -= Math.sin(angle) * px;
      tmp.eye.y += py;
      if (reduced) camera.position.copy(tmp.eye);
      else easing.damp3(camera.position, tmp.eye, 0.25, dt);
      fl.look.copy(tmp.look);
    }
    camera.lookAt(fl.look);
  });

  return null;
}
