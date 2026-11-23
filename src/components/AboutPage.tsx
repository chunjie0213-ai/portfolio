import {
  PROFILE_CONFIG,
  RECOGNITION_ITEMS,
} from '../data/portfolio.config';
import { ContactActionHub } from './ContactActionHub';
import { SpotlightCapabilities } from './SpotlightCapabilities';

/**
 * About, Recognition & Capabilities (/about):
 * - Above the fold: Personal Background + Contact Hub + Verified Recognition
 * - Below: Interactive 3D Engineering Stack Deck
 */
export function AboutPage() {
  return (
    <div id="about-top" className="min-h-[88svh] bg-transparent pt-24 pb-20 md:pt-32 md:pb-32">
      <div className="mx-auto w-full max-w-[1280px] px-5 md:px-10">
        {/* Above-the-Fold 12-Column Split: Personal Background (Left 7 cols) + Recognition & Education (Right 5 cols) */}
        <section
          aria-label="Personal Background and Recognition"
          className="grid grid-cols-1 items-start gap-10 pb-14 lg:grid-cols-12 md:pb-20"
        >
          {/* Left 7 Cols: Personal Background */}
          <div className="lg:col-span-7">
            <div className="mb-4 inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-1.5 font-mono-meta text-[12px] text-[#D1D5DB] sm:rounded-full sm:py-1">
              <span className="h-2 w-2 rounded-full bg-[#FF5500]" aria-hidden="true" />
              <span>{PROFILE_CONFIG.locationLabel} · {PROFILE_CONFIG.internshipDuration}</span>
            </div>

            <h1 className="font-display text-[clamp(2.5rem,4.8vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#F3F4F6]">
              About &amp; Recognition
            </h1>

            <p className="mt-5 text-[17px] leading-[1.72] text-[#D1D5DB] md:text-[19px]">
              {PROFILE_CONFIG.aboutBio}
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="font-mono-meta text-[12px] text-[#9CA3AF]">
                  COMPETITION
                </div>
                <div className="mt-1 font-display text-[17px] font-semibold tracking-[-0.005em] text-[#F3F4F6]">
                  Campus Champion
                </div>
                <div className="mt-0.5 text-[13px] text-[#D1D5DB]">
                  Top Coders Malaysia 2026
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="font-mono-meta text-[12px] text-[#9CA3AF]">
                  HACKATHON
                </div>
                <div className="mt-1 font-display text-[17px] font-semibold tracking-[-0.005em] text-[#F3F4F6]">
                  HILTI Track
                </div>
                <div className="mt-0.5 text-[13px] text-[#D1D5DB]">
                  ImagineHack 2026
                </div>
              </div>

              <div className="col-span-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:col-span-1">
                <div className="font-mono-meta text-[12px] text-[#9CA3AF]">
                  AVAILABILITY
                </div>
                <div className="mt-1 font-display text-[17px] font-semibold tracking-[-0.005em] text-[#FF5500]">
                  {PROFILE_CONFIG.internshipWindowShort}
                </div>
                <div className="mt-0.5 text-[13px] text-[#D1D5DB]">
                  5-Month SWE / AI Intern
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-white/10 pt-6">
              <div className="mb-3 font-mono-meta text-[12px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
                Direct Contact &amp; Profiles
              </div>
              <ContactActionHub compact />
            </div>
          </div>

          {/* Right 5 Cols: Verified Recognition & Education Ledger */}
          <div className="rounded-2xl border border-white/12 bg-[#0E1118] p-6 lg:col-span-5">
            <div className="font-mono-meta text-[12px] font-semibold tracking-wider text-[#FF5500] uppercase">
              Honors &amp; Academic Foundation
            </div>

            <div className="mt-4 divide-y divide-white/10">
              {RECOGNITION_ITEMS.map((item) => (
                <div key={item.title} className="py-4 first:pt-1 last:pb-1">
                  <div className="font-mono-meta text-[12px] font-semibold text-[#FF5500] tabular-nums">
                    {item.year}
                  </div>
                  <h2 className="mt-1 font-display text-[17px] font-semibold leading-snug tracking-[-0.005em] text-[#F3F4F6]">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-[14px] leading-[1.55] text-[#D1D5DB]">
                    {item.organization}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 2. Interactive 3D Engineering Stack Deck */}
      <SpotlightCapabilities showHeading />
    </div>
  );
}
