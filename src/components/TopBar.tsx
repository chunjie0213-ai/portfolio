import { useEffect, useRef } from 'react';
import { PROFILE_CONFIG } from '../data/portfolio.config';
import { useRouter } from '../hooks/useRouter';

/**
 * Constant floating Apple-glass navigation on every screen:
 * same height, padding, radius, and horizontal position everywhere, never flipping
 * between bare text and a pill. Left & right pill edges sit cleanly on the page margin.
 */
export function TopBar() {
  const { pathname, navigate } = useRouter();
  const barRef = useRef<HTMLElement | null>(null);

  // Which surface is behind the menu: a project's coloured wall, or a white page?
  useEffect(() => {
    let timer = 0;
    const look = () => {
      timer = 0;
      // At the page's edge, where the menu itself is never in the way
      const behind = document.elementFromPoint(4, 38);
      if (barRef.current) {
        barRef.current.dataset.on = behind?.closest('[data-wall]') ? 'wall' : 'page';
      }
    };
    const schedule = () => {
      if (!timer) timer = window.setTimeout(look, 90);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [pathname]);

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
    <header ref={barRef} className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <nav
        aria-label="Primary"
        className="page-edge-left page-edge-right flex h-16 w-full items-center justify-between lg:h-[76px]"
      >
        <a
          href="/"
          onClick={handleHome}
          className={`glass-bar press-tactile pointer-events-auto inline-flex h-[52px] items-center rounded-full px-4 max-[359px]:px-3 font-display whitespace-nowrap text-[14px] font-semibold tracking-[-0.02em] text-[#1D1D1F] sm:px-5 sm:text-[15px] lg:h-11`}
        >
          {PROFILE_CONFIG.name}
        </a>

        <div
          className={`glass-bar pointer-events-auto flex h-[52px] items-center gap-0.5 rounded-full p-1 max-[359px]:gap-0 text-[#1D1D1F] sm:gap-1 sm:px-1.5 lg:h-11`}
        >
          <a
            href="/#skills"
            onClick={handleSkills}
            className="press-tactile inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 max-[359px]:px-1 text-[14px] font-medium transition-colors duration-200 hover:bg-current/8 lg:min-h-[34px] sm:px-3.5"
          >
            Skills
          </a>
          <a
            href="/about"
            onClick={handleAbout}
            aria-current={pathname === '/about' ? 'page' : undefined}
            className="aria-[current=page]:bg-white/80 press-tactile inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 max-[359px]:px-1 text-[14px] font-medium transition-colors duration-200 hover:bg-current/8 lg:min-h-[34px] sm:px-3.5"
          >
            About
          </a>
          <a
            href="/#contact"
            onClick={handleContact}
            className="press-tactile inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 max-[359px]:px-1 text-[14px] font-medium transition-colors duration-200 hover:bg-current/8 lg:min-h-[34px] sm:px-3.5"
          >
            Contact
          </a>
        </div>
      </nav>
    </header>
  );
}
