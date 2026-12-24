import { PROFILE_CONFIG } from '../data/portfolio.config';
import { useRouter } from '../hooks/useRouter';
import { Magnetic } from './MotionPrimitives';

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
        className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8 lg:px-12"
      >
        <Magnetic strength={0.18}>
          <a
            href="/"
            onClick={handleHome}
            className="font-display press-tactile link-draw inline-flex min-h-[44px] items-center whitespace-nowrap text-[14px] font-semibold tracking-[-0.015em] sm:text-base"
          >
            {PROFILE_CONFIG.name}
          </a>
        </Magnetic>

        <div className="flex items-center gap-3 sm:gap-7">
          <Magnetic strength={0.2}>
            <a
              href="/#skills"
              onClick={handleSkills}
              className="press-tactile link-draw inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[14px] font-medium sm:text-[15px]"
            >
              Skills
            </a>
          </Magnetic>
          <Magnetic strength={0.2}>
            <a
              href="/about"
              onClick={handleAbout}
              aria-current={pathname === '/about' ? 'page' : undefined}
              className="press-tactile link-draw inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[14px] font-medium sm:text-[15px]"
              style={{
                textDecorationLine: pathname === '/about' ? 'underline' : 'none',
                textUnderlineOffset: '6px',
                textDecorationThickness: '1.5px',
              }}
            >
              About
            </a>
          </Magnetic>
          <Magnetic strength={0.2}>
            <a
              href="/#contact"
              onClick={handleContact}
              className="press-tactile link-draw inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[14px] font-medium sm:text-[15px]"
            >
              Contact
            </a>
          </Magnetic>
        </div>
      </nav>
    </header>
  );
}
