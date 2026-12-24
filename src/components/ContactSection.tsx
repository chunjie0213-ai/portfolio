import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { PROFILE_CONFIG } from '../data/portfolio.config';

export function ContactSection() {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE_CONFIG.email);
    } catch {
      // Fallback copy for restricted contexts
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
    timerRef.current = window.setTimeout(() => setCopied(false), 2400);
  };

  return (
    <footer
      id="contact"
      data-topbar-field="#F6F3EE"
      data-topbar-ink="#161513"
      data-topbar-theme="light"
      className="pb-safe relative z-20 bg-[#F6F3EE] px-5 pt-20 text-[#161513] sm:px-8 lg:px-12 lg:pt-28"
    >
      <div className="mx-auto max-w-[1360px] border-t border-[#161513]/14 pt-14 lg:pt-20">
        <div className="flex flex-col items-start gap-8">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Email address copied' : `Copy ${PROFILE_CONFIG.email}`}
            className="group flex max-w-full flex-col items-start gap-3 text-left transition-opacity duration-200 hover:opacity-80"
          >
            <span className="font-display break-all text-[clamp(1.6rem,6.4vw,5.4rem)] leading-[1.02] font-bold tracking-[-0.035em] text-[#161513] sm:break-normal">
              {PROFILE_CONFIG.email}
            </span>
            <span
              aria-live="polite"
              className="inline-flex min-h-[28px] items-center gap-2 text-[15px] font-medium transition-colors duration-200"
              style={{ color: copied ? '#1E6B45' : '#57534E' }}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Click to copy</span>
                </>
              )}
            </span>
          </button>

          <nav aria-label="Contact links" className="flex flex-wrap items-center gap-x-8 gap-y-2 pt-2">
            <a
              href={`mailto:${PROFILE_CONFIG.email}`}
              className="group inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#161513] transition-opacity duration-200 hover:opacity-65 sm:text-[17px]"
            >
              <span>Email</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
            <a
              href={PROFILE_CONFIG.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#161513] transition-opacity duration-200 hover:opacity-65 sm:text-[17px]"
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
              className="group inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#161513] transition-opacity duration-200 hover:opacity-65 sm:text-[17px]"
            >
              <span>GitHub</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
