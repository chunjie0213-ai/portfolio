import { useEffect, useRef } from 'react';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';

interface AmbientCanvasProps {
  active: boolean;
}

/**
 * Global Persistent Ambient Layer (Section 1.1):
 * - Mounted once in AppLayout (`fixed inset-0 z-0`) across EVERY route (/, /projects, /about, /work/:slug)
 * - Ultra-fine architectural grid illuminated by pointer proximity + smooth mouse-tracking radial ambient spotlight
 * - Pauses automatically when the tab is hidden; renders a calm static frame under prefers-reduced-motion
 */
export function AmbientCanvas({ active }: AmbientCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reducedMotion } = useMotionPreference();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isTabVisible = !document.hidden;

    const pointer = { x: 0.56, y: 0.34, tx: 0.56, ty: 0.34 };
    let time = 0;

    const resize = () => {
      width = Math.max(window.innerWidth, 320);
      height = Math.max(window.innerHeight, 320);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;

      const px = pointer.x * width;
      const py = pointer.y * height;

      // 1. Primary mouse-tracking warm ambient spotlight
      const radius = Math.max(width, height) * 0.54;
      const primaryGlow = ctx.createRadialGradient(px, py, 0, px, py, radius);
      primaryGlow.addColorStop(0, 'rgba(255, 98, 36, 0.085)');
      primaryGlow.addColorStop(0.34, 'rgba(255, 255, 255, 0.036)');
      primaryGlow.addColorStop(0.68, 'rgba(148, 163, 184, 0.014)');
      primaryGlow.addColorStop(1, 'rgba(9, 10, 13, 0)');
      ctx.fillStyle = primaryGlow;
      ctx.fillRect(0, 0, width, height);

      // 2. Secondary slow ambient counter-glow for subtle depth
      const sx = width * (0.22 + Math.sin(time * 0.22) * 0.07);
      const sy = height * (0.64 + Math.cos(time * 0.18) * 0.06);
      const secGlow = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius * 0.68);
      secGlow.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
      secGlow.addColorStop(0.5, 'rgba(255, 85, 0, 0.018)');
      secGlow.addColorStop(1, 'rgba(9, 10, 13, 0)');
      ctx.fillStyle = secGlow;
      ctx.fillRect(0, 0, width, height);

      // 3. Subtle architectural micro-grid illuminated by pointer proximity
      const step = width < 768 ? 56 : 72;
      ctx.lineWidth = 1;

      for (let x = 0; x <= width; x += step) {
        const dist = Math.abs(x - px);
        const alpha = Math.max(0.015, 0.056 - (dist / width) * 0.052);
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      for (let y = 0; y <= height; y += step) {
        const dist = Math.abs(y - py);
        const alpha = Math.max(0.014, 0.048 - (dist / height) * 0.044);
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    };

    resize();
    drawFrame();

    if (reducedMotion) {
      const onResize = () => {
        resize();
        drawFrame();
      };
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }

    let lastNow = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      if (isTabVisible && active) {
        time += dt;
        drawFrame();
      }
      rafId = requestAnimationFrame(loop);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (width <= 0 || height <= 0) return;
      pointer.tx = Math.min(Math.max(e.clientX / width, 0), 1);
      pointer.ty = Math.min(Math.max(e.clientY / height, 0), 1);
    };

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      lastNow = performance.now();
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reducedMotion, active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
