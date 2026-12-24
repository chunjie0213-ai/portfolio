import { ArrowLeft } from 'lucide-react';
import { useRouter } from '../hooks/useRouter';

export function NotFoundPage() {
  const { navigate } = useRouter();

  return (
    <main
      data-topbar-field="#F5F5F7"
      data-topbar-ink="#1D1D1F"
      data-topbar-theme="light"
      className="pb-safe page-edge-left page-edge-right flex min-h-[100svh] flex-col items-start justify-center bg-[#F5F5F7] pt-24 text-[#1D1D1F]"
    >
      <div className="w-full max-w-[1120px]">
        <h1 className="font-display text-[clamp(2.4rem,6vw,5rem)] leading-[1.04] font-light ">
          Page not found.
        </h1>
        <div className="mt-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="inline-flex min-h-[44px] items-center gap-2 border-b-[1.5px] border-[#1D1D1F] pb-0.5 text-[17px] font-medium text-[#1D1D1F] transition-opacity duration-200 hover:opacity-70"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back home</span>
          </a>
        </div>
      </div>
    </main>
  );
}
