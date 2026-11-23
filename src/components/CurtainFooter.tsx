import { useEffect, useState } from 'react';
import { PROFILE_CONFIG } from '../data/portfolio.config';
import { ContactActionHub } from './ContactActionHub';
import { TactileButton } from './TactileButton';

interface CurtainFooterProps {
  onBackToTop: () => void;
}

function formatMalaysiaClock(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: PROFILE_CONFIG.timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/**
 * Footer:
 * - Direct internship CTA paired with the unified Pro Contact Hub (Email Split Pill,
 *   Phone Split Pill, LinkedIn, GitHub)
 * - Live Malaysia local time in colophon
 */
export function CurtainFooter({ onBackToTop }: CurtainFooterProps) {
  const [clock, setClock] = useState<string>(() => formatMalaysiaClock(new Date()));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(formatMalaysiaClock(new Date()));
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <footer
      id="contact"
      aria-label="Contact"
      className="relative z-10 border-t border-white/10 bg-[#0B0D12]/80 text-[#F3F4F6] backdrop-blur-md"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col justify-between px-5 pt-16 pb-[calc(3rem+env(safe-area-inset-bottom))] md:px-10 md:pt-28 md:pb-12">
        <div className="py-6">
          <div className="mb-4 inline-flex items-center gap-2 font-mono-meta text-[13px] text-[#9CA3AF]">
            <span className="h-2 w-2 rounded-full bg-[#FF5500]" aria-hidden="true" />
            <span>{PROFILE_CONFIG.internshipDuration}</span>
          </div>

          <h2 className="max-w-4xl font-display text-[clamp(2rem,4.4vw,3.75rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-[#F3F4F6]">
            {PROFILE_CONFIG.footerCta}
          </h2>

          <p className="mt-4 max-w-2xl text-[16px] leading-[1.65] text-[#D1D5DB] md:text-[18px]">
            Available for {PROFILE_CONFIG.targetRoles} internship roles in Kuala Lumpur or hybrid.
          </p>

          <ContactActionHub className="mt-9" />
        </div>

        {/* Colophon with relocated local clock */}
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 font-mono-meta text-[13px] text-[#9CA3AF]">
          <div className="flex flex-wrap items-center gap-4">
            <span>© 2026 {PROFILE_CONFIG.name}</span>
            <span>·</span>
            <span>
              {PROFILE_CONFIG.locationLabel} ({clock} {PROFILE_CONFIG.gmtLabel})
            </span>
          </div>
          <TactileButton
            onClick={onBackToTop}
            variant="secondary"
            size="sm"
            className="font-mono-meta text-[12px]"
          >
            <span>Back to top ↑</span>
          </TactileButton>
        </div>
      </div>
    </footer>
  );
}
