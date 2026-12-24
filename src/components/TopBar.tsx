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

  const handleAbout = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate('/about');
  };

  const handleContact = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate('/', { hash: 'contact' });
  };

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 transition-colors duration-300 ease-out"
      style={{
        color: tone.ink,
        background: tone.transparent
          ? 'transparent'
          : `linear-gradient(to bottom, ${tone.field} 0%, ${tone.field}F2 62%, ${tone.field}00 100%)`,
      }}
    >
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12"
      >
        <a
          href="/"
          onClick={handleHome}
          className="font-display inline-flex min-h-[44px] items-center text-[15px] font-semibold tracking-[-0.015em] transition-opacity duration-200 hover:opacity-70 sm:text-base"
        >
          {PROFILE_CONFIG.name}
        </a>

        <div className="flex items-center gap-5 sm:gap-8">
          <a
            href="/about"
            onClick={handleAbout}
            aria-current={pathname === '/about' ? 'page' : undefined}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[15px] font-medium transition-opacity duration-200 hover:opacity-70"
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
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[15px] font-medium transition-opacity duration-200 hover:opacity-70"
          >
            Contact
          </a>
        </div>
      </nav>
    </header>
  );
}
