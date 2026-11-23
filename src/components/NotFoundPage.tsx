import { useRouter } from '../hooks/useRouter';
import { ArrowLeft } from 'lucide-react';
import { KineticArrowUpRight, TactileButton } from './TactileButton';

interface NotFoundPageProps {
  pathname: string;
}

/**
 * Unified 404 Route Fallback:
 * Transparent background inherits the global AmbientCanvas micro-grid, mouse-tracking
 * spotlight, and film grain while guiding visitors cleanly back to valid routes.
 */
export function NotFoundPage({ pathname }: NotFoundPageProps) {
  const { navigate } = useRouter();

  return (
    <section
      aria-label="404 Not Found"
      className="flex min-h-[76svh] items-center bg-transparent pt-24 pb-20 md:pt-40 md:pb-32"
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 md:px-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-3.5 py-1.5 font-mono-meta text-[12px] text-[#D1D5DB] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
          <span className="h-2 w-2 rounded-full bg-[#FF5500]" aria-hidden="true" />
          <span className="font-semibold text-[#FF5500]">404</span>
          <span>·</span>
          <span>Route Not Found</span>
        </div>

        <h1 className="mt-5 font-display text-[clamp(2.25rem,5vw,4.25rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#F3F4F6]">
          Page not found
        </h1>

        <p className="mt-4 max-w-xl text-[16px] leading-[1.65] text-[#D1D5DB] md:text-[18px]">
          No page exists at{' '}
          <code className="break-all rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono-meta text-[14px] text-[#F3F4F6]">
            {pathname}
          </code>
          . Head back to the home overview or browse all nine projects.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          <TactileButton
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            variant="primary"
            size="lg"
            className="w-full sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4 stroke-[1.9]" aria-hidden="true" />
            <span>Back to Home</span>
          </TactileButton>

          <TactileButton
            href="/projects"
            onClick={(e) => {
              e.preventDefault();
              navigate('/projects');
            }}
            variant="secondary"
            size="lg"
            className="w-full sm:w-auto"
          >
            <span>All Projects (9)</span>
            <KineticArrowUpRight className="h-4 w-4" />
          </TactileButton>
        </div>
      </div>
    </section>
  );
}
