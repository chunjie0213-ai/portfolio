import { ArrowLeft } from 'lucide-react';
import { useRouter } from '../hooks/useRouter';

export function NotFoundPage() {
  const { navigate } = useRouter();

  return (
    <main
      data-topbar-field="#F6F3EE"
      data-topbar-ink="#161513"
      data-topbar-theme="light"
      className="pb-safe flex min-h-[100svh] flex-col items-start justify-center bg-[#F6F3EE] px-5 pt-24 text-[#161513] sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-[1120px]">
        <h1 className="font-display text-[clamp(2.4rem,6vw,5rem)] leading-[1.04] font-bold tracking-[-0.03em]">
          Page not found.
        </h1>
        <div className="mt-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="inline-flex min-h-[44px] items-center gap-2 border-b-[1.5px] border-[#161513] pb-0.5 text-[17px] font-medium text-[#161513] transition-opacity duration-200 hover:opacity-70"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back home</span>
          </a>
        </div>
      </div>
    </main>
  );
}
