import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PROFILE_CONFIG, RECOGNITION_ITEMS } from '../data/portfolio.config';

export function AboutPage() {
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <main
      data-topbar-field="#F6F3EE"
      data-topbar-ink="#161513"
      data-topbar-theme="light"
      data-topbar-transparent="true"
      className="flex min-h-[100svh] flex-col justify-between bg-[#F6F3EE] px-5 pt-20 pb-8 text-[#161513] sm:px-8 sm:pt-24 lg:px-12"
      style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto my-auto flex w-full max-w-[1120px] flex-col gap-9 py-2 lg:gap-11">
        <div className="max-w-[820px]">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.13] font-semibold tracking-[-0.03em] text-[#161513] focus:outline-none"
          >
            {PROFILE_CONFIG.bio}
          </h1>
          <p className="mt-4 text-[16px] text-[#57534E] sm:text-[17px]">
            {PROFILE_CONFIG.internshipLine}
          </p>
        </div>

        <ul className="border-t border-[#161513]/14">
          {RECOGNITION_ITEMS.map((item) => (
            <li
              key={item.title}
              className="grid grid-cols-1 gap-1 border-b border-[#161513]/14 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-6 sm:py-5"
            >
              <span className="tabular-nums text-[15px] text-[#57534E] sm:col-span-3">
                {item.year}
              </span>
              <span className="font-display text-[18px] font-semibold tracking-[-0.015em] text-[#161513] sm:col-span-5 sm:text-[20px]">
                {item.title}
              </span>
              <span className="text-[15px] text-[#57534E] sm:col-span-4 sm:text-right">
                {item.note}
              </span>
            </li>
          ))}
        </ul>

        <nav aria-label="Contact links" className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <a
            href={`mailto:${PROFILE_CONFIG.email}`}
            className="group inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#161513] transition-opacity duration-200 hover:opacity-65 sm:text-[17px]"
          >
            <span>{PROFILE_CONFIG.email}</span>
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
    </main>
  );
}
