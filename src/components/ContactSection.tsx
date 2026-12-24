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
      data-topbar-field="#151412"
      data-topbar-ink="#F5F5F3"
      data-topbar-theme="dark"
      className="snap-section-start pb-safe page-edge-left page-edge-right relative z-20 bg-[#151412] flex flex-col pt-24 text-[#F5F5F3] lg:min-h-[100svh] lg:pt-28"
    >
      <div className="flex w-full flex-1 flex-col">
        {/* Top architectural availability & local time strip */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#34D399]" />
            <span className="text-[16px]">{PROFILE_CONFIG.internshipLine}</span>
          </div>
          <span className="text-[16px] text-[#C6C0B6] tabular-nums">
            {klTime} in Kuala Lumpur
          </span>
        </div>

        {/* Center hero email bookend */}
        <div className="my-auto py-20">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Email address copied' : `Copy ${PROFILE_CONFIG.email}`}
            className="group press-tactile flex max-w-full cursor-pointer flex-col items-start gap-4 text-left"
          >
            <span className="font-display link-draw-always break-all pb-1 text-[clamp(1.65rem,5.7vw,5.75rem)] leading-[1.06] font-light text-[#F5F5F3] sm:break-normal">
              {PROFILE_CONFIG.email}
            </span>

            <span
              aria-live="polite"
              className="inline-flex min-h-[36px] items-center gap-2 rounded-full border px-4 py-1.5 text-[14px] font-medium transition-colors duration-200"
              style={{
                borderColor: copied ? '#34D399' : 'rgba(245,241,234,0.22)',
                backgroundColor: copied ? 'rgba(52,211,153,0.14)' : 'transparent',
                color: copied ? '#6EE7B7' : '#F5F5F3',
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
            </span>
          </button>
        </div>

        {/* Links + back-to-top bar */}
        <div className="flex flex-wrap items-center justify-between gap-6 border-t border-[#F5F5F3]/14 pt-6">
          <nav aria-label="Contact links" className="flex flex-wrap items-center gap-x-7 gap-y-2">
              <a
                href={`mailto:${PROFILE_CONFIG.email}`}
                className="group press-tactile inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#F5F5F3]"
              >
                <span className="link-draw pb-0.5">Email</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
              <a
                href={PROFILE_CONFIG.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group press-tactile inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#F5F5F3]"
              >
                <span className="link-draw pb-0.5">LinkedIn</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
              <a
                href={PROFILE_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group press-tactile inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#F5F5F3]"
              >
                <span className="link-draw pb-0.5">GitHub</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
          </nav>

          <button
            type="button"
            onClick={() => glideTo(0, reducedMotion)}
            className="group press-tactile inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[#F5F5F3]/20 px-4 text-[14px] font-medium text-[#F5F5F3] transition-colors hover:border-[#F5F5F3] hover:bg-[#F5F5F3] hover:text-[#151412]"
          >
            <span>Back to top</span>
            <ArrowUp
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Truthful mock-data disclosure */}
        <p className="mt-8 text-[13px] leading-relaxed text-[#C6C0B6]">
          {PROFILE_CONFIG.demoNote}
        </p>
      </div>
    </footer>
  );
}
