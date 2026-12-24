import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { PROFILE_CONFIG } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { SPRING_TACTILE } from '../lib/motion';
import { Magnetic } from './MotionPrimitives';

export function ContactSection() {
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const rafRef = useRef<number>(0);
  const pointerXRef = useRef<number | null>(null);

  const emailChars = Array.from(PROFILE_CONFIG.email);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Apply gentle Gaussian wave lift across email letters via direct transform (zero React state per frame)
  const applyLetterWave = () => {
    rafRef.current = 0;
    const px = pointerXRef.current;

    letterRefs.current.forEach((span) => {
      if (!span) return;
      if (px === null) {
        span.style.transform = 'translate3d(0, 0px, 0)';
        return;
      }
      const rect = span.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const dist = Math.abs(px - center);
      const sigma = 74;
      const lift = Math.exp(-(dist * dist) / (2 * sigma * sigma)) * 11;
      span.style.transform =
        lift > 0.2 ? `translate3d(0, ${(-lift).toFixed(2)}px, 0)` : 'translate3d(0, 0px, 0)';
    });
  };

  const handleEmailPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion || isTouchDevice || e.pointerType !== 'mouse') return;
    pointerXRef.current = e.clientX;
    if (!rafRef.current) {
      rafRef.current = window.requestAnimationFrame(applyLetterWave);
    }
  };

  const handleEmailPointerLeave = () => {
    if (reducedMotion || isTouchDevice) return;
    pointerXRef.current = null;
    if (!rafRef.current) {
      rafRef.current = window.requestAnimationFrame(applyLetterWave);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE_CONFIG.email);
    } catch {
      const area = document.createElement('textarea');
      area.value = PROFILE_CONFIG.email;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopied(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 2600);
  };

  return (
    <footer
      id="contact"
      data-topbar-field="#F6F3EE"
      data-topbar-ink="#161513"
      data-topbar-theme="light"
      className="snap-section-end pb-safe relative z-20 bg-[#F6F3EE] px-5 pt-20 text-[#161513] sm:px-8 lg:px-12 lg:pt-28"
    >
      <div className="mx-auto max-w-[1360px] border-t border-[#161513]/14 pt-14 lg:pt-20">
        <div className="flex flex-col items-start gap-8">
          <button
            type="button"
            onClick={handleCopy}
            onPointerMove={handleEmailPointerMove}
            onPointerLeave={handleEmailPointerLeave}
            aria-label={copied ? 'Email address copied' : `Copy ${PROFILE_CONFIG.email}`}
            className="group press-tactile flex max-w-full cursor-pointer flex-col items-start gap-3 text-left"
          >
            <span
              aria-hidden="true"
              className="font-display break-all text-[clamp(1.6rem,6.4vw,5.4rem)] leading-[1.06] font-bold tracking-[-0.035em] text-[#161513] sm:break-normal"
            >
              {emailChars.map((ch, idx) => (
                <span
                  key={idx}
                  ref={(el) => {
                    letterRefs.current[idx] = el;
                  }}
                  style={{
                    transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                  className="inline-block will-change-transform"
                >
                  {ch}
                </span>
              ))}
            </span>

            <span
              aria-live="polite"
              className="inline-flex min-h-[32px] items-center gap-2 text-[15px] font-medium transition-colors duration-200"
              style={{ color: copied ? '#1B6540' : '#57534E' }}
            >
              {copied ? (
                <motion.span
                  key="copied"
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.85, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={reducedMotion ? { duration: 0.1 } : SPRING_TACTILE}
                  className="inline-flex items-center gap-2 font-semibold"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Copied</span>
                </motion.span>
              ) : (
                <span className="inline-flex items-center gap-2">
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Click to copy</span>
                </span>
              )}
            </span>
          </button>

          <nav aria-label="Contact links" className="flex flex-wrap items-center gap-x-8 gap-y-2 pt-2">
            <Magnetic strength={0.2}>
              <a
                href={`mailto:${PROFILE_CONFIG.email}`}
                className="group press-tactile inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#161513] sm:text-[17px]"
              >
                <span className="link-draw pb-0.5">Email</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
            </Magnetic>
            <Magnetic strength={0.2}>
              <a
                href={PROFILE_CONFIG.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group press-tactile inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#161513] sm:text-[17px]"
              >
                <span className="link-draw pb-0.5">LinkedIn</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
            </Magnetic>
            <Magnetic strength={0.2}>
              <a
                href={PROFILE_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group press-tactile inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#161513] sm:text-[17px]"
              >
                <span className="link-draw pb-0.5">GitHub</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
            </Magnetic>
          </nav>

          <p className="pt-8 text-[13px] leading-relaxed text-[#57534E]">
            {PROFILE_CONFIG.demoNote}
          </p>
        </div>
      </div>
    </footer>
  );
}
