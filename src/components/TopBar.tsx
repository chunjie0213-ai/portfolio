import { PROFILE_CONFIG } from '../data/portfolio.config';
import { useRouter } from '../hooks/useRouter';

export interface TopBarTone {
  ink: string;
  field: string;
  isDark: boolean;
  transparent?: boolean;
}

interface TopBarProps {
  tone: TopBarTone;
}

export function TopBar({ tone }: TopBarProps) {
  const { pathname, navigate } = useRouter();

  const handleHome = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate('/');
  };

  const handleSkills = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate('/', { hash: 'skills' });
  };

  const handleAbout = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate('/about');
  };

  const handleContact = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate('/', { hash: 'contact' });
  };

  const useSplitPill = Boolean(tone.transparent);

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-50 transition-colors duration-300 ease-out"
      style={{
        color: tone.ink,
        background: tone.transparent
          ? 'transparent'
          : `linear-gradient(to bottom, ${tone.field} 0%, ${tone.field}E8 58%, ${tone.field}00 100%)`,
      }}
    >
      <nav
        aria-label="Primary"
        className="page-edge-left page-edge-right flex h-16 w-full items-center justify-between lg:h-[72px]"
      >
          <a
            href="/"
            onClick={handleHome}
            className="font-display pointer-events-auto press-tactile link-draw inline-flex min-h-[44px] items-center whitespace-nowrap text-[14px] font-semibold tracking-[-0.02em] sm:text-[15px]"
          >
            {PROFILE_CONFIG.name}
          </a>

        <div
          className={`pointer-events-auto flex items-center gap-1 sm:gap-2 ${
            useSplitPill
              ? 'rounded-full border border-[#151412]/10 bg-[#F5F5F3]/92 px-2 py-0.5 text-[#151412] shadow-[0_8px_24px_-16px_rgba(21,20,18,0.35)] backdrop-blur-md sm:px-3'
              : 'gap-2 sm:gap-6'
          }`}
        >
            <a
              href="/#skills"
              onClick={handleSkills}
              className="press-tactile link-draw inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 text-[14px] font-medium lg:min-h-[38px] sm:px-2.5 sm:text-[14px]"
            >
              Skills
            </a>
            <a
              href="/about"
              onClick={handleAbout}
              aria-current={pathname === '/about' ? 'page' : undefined}
              className="press-tactile link-draw inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 text-[14px] font-medium lg:min-h-[38px] sm:px-2.5 sm:text-[14px]"
              style={{
                textDecorationLine: pathname === '/about' ? 'underline' : 'none',
                textUnderlineOffset: '6px',
                textDecorationThickness: '1.5px',
              }}
            >
              About
            </a>
            <a
              href="/#contact"
              onClick={handleContact}
              className="press-tactile link-draw inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 text-[14px] font-medium lg:min-h-[38px] sm:px-2.5 sm:text-[14px]"
            >
              Contact
            </a>
        </div>
      </nav>
    </header>
  );
}
