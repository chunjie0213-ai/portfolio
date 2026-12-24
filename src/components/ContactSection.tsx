import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react';
import { PROFILE_CONFIG } from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { glideTo } from '../lib/glide';
import { SPRING_TACTILE } from '../lib/motion';

function formatKlTime(): string {
  try {
    return new Intl.DateTimeFormat('en-MY', {
      timeZone: PROFILE_CONFIG.timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch {
    return 'MYT';
  }
}

export function ContactSection() {
  const { reducedMotion } = useMotionPreference();
  const [copied, setCopied] = useState(false);
  const [klTime, setKlTime] = useState<string>(() => formatKlTime());
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setKlTime(formatKlTime()), 30000);
    return () => {
      window.clearInterval(id);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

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
      data-topbar-field="#000000"
      data-topbar-ink="#F5F5F7"
      data-topbar-theme="dark"
      data-glass="dark"
      className="snap-section-start pb-safe page-edge-left page-edge-right relative z-20 flex flex-col overflow-x-clip bg-black pt-24 text-[#F5F5F7] lg:min-h-[100svh] lg:pt-28"
    >

      <div className="relative z-10 flex w-full flex-1 flex-col">
        {/* 1. When I am free + local time */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#34D399]" />
            <span className="text-[16px]">
              {PROFILE_CONFIG.internshipLine.replace('Jun to Nov 2027.', 'Jun\u00A0to\u00A0Nov\u00A02027.')}
            </span>
          </div>
          <span className="text-[16px] text-[#A1A1A6] tabular-nums">
            {klTime} in Kuala Lumpur
          </span>
        </div>

        {/* 2. How to reach me: clickable email address + glass Copy button */}
        <div className="my-auto py-16 lg:py-20">
          <div className="flex flex-col items-start gap-5">
            <a
              href={`mailto:${PROFILE_CONFIG.email}`}
              className="font-display link-draw-always press-tactile break-all pt-2.5 pb-2 lg:pt-0 lg:pb-1 text-[clamp(1.65rem,5.4vw,5.4rem)] leading-[1.06] font-light text-[#F5F5F7] sm:break-normal"
            >
              {PROFILE_CONFIG.email}
            </a>

            <button
              type="button"
              onClick={handleCopy}
              aria-label={copied ? 'Email address copied' : `Copy ${PROFILE_CONFIG.email}`}
              aria-live="polite"
              className="glass-control glass-dark press-tactile inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-5 text-[14px] font-medium transition-colors duration-200"
              style={{
                borderColor: copied ? '#34D399' : undefined,
                color: copied ? '#6EE7B7' : '#F5F5F7',
              }}
            >
              {copied ? (
                <motion.span
                  key="copied"
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={reducedMotion ? { duration: 0.1 } : SPRING_TACTILE}
                  className="inline-flex items-center gap-2"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Copied</span>
                </motion.span>
              ) : (
                <span className="inline-flex items-center gap-2">
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy email</span>
                </span>
              )}
            </button>
          </div>
        </div>

        {/* 3. Where to read more: LinkedIn (HR), GitHub (engineers) + Back to top */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F5F5F7]/14 pt-6">
          <nav aria-label="Contact links" className="flex flex-wrap items-center gap-3">
            <a
              href={PROFILE_CONFIG.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-control glass-dark press-tactile group inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 text-[15px] font-medium text-[#F5F5F7]"
            >
              <span>LinkedIn</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
            <a
              href={PROFILE_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-control glass-dark press-tactile group inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 text-[15px] font-medium text-[#F5F5F7]"
            >
              <span>GitHub</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </nav>

          <button
            type="button"
            onClick={() => glideTo(0, reducedMotion)}
            className="glass-control glass-dark press-tactile group inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-5 text-[14px] font-medium text-[#F5F5F7]"
          >
            <span>Back to top</span>
            <ArrowUp
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Truthful mock-data disclosure */}
        <p className="mt-8 text-[13px] leading-relaxed text-[#A1A1A6]">
          {PROFILE_CONFIG.demoNote}
        </p>
      </div>
    </footer>
  );
}
