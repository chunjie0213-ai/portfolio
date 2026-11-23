import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Analytics } from '@vercel/analytics/react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { resolvePortfolioProjects } from './data/portfolio.config';
import {
  MotionPreferenceProvider,
  useMotionPreference,
} from './hooks/useReducedMotionPreference';
import { RouterProvider, useRouter } from './hooks/useRouter';
import { AmbientCanvas } from './components/AmbientCanvas';
import { Preloader } from './components/Preloader';
import { TopBar } from './components/TopBar';
import { Hero } from './components/Hero';
import { SelectedWorks } from './components/SelectedWorks';
import { SpotlightCapabilities } from './components/SpotlightCapabilities';
import { EngineeringArchive } from './components/EngineeringArchive';
import { AboutPage } from './components/AboutPage';
import { CaseStudyPage } from './components/CaseStudyPage';
import { CurtainFooter } from './components/CurtainFooter';
import { CommandPalette } from './components/CommandPalette';
import { NotFoundPage } from './components/NotFoundPage';

gsap.registerPlugin(ScrollTrigger);

const shouldEnableAnalytics =
  typeof window !== 'undefined' &&
  !['localhost', '127.0.0.1', ''].includes(window.location.hostname);

/**
 * Brief frosted veil that sweeps gently across the viewport during route handoffs
 * (0.38s total, never blocks interaction via pointer-events-none).
 */
function RouteTransitionVeil({ routeKey, reducedMotion }: { routeKey: string; reducedMotion: boolean }) {
  const isFirstMount = useRef(true);
  const [pulseId, setPulseId] = useState(0);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setPulseId((prev) => prev + 1);
  }, [routeKey]);

  if (reducedMotion || pulseId === 0) return null;

  return (
    <motion.div
      key={pulseId}
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 0.24, 0] }}
      transition={{ duration: 0.26, times: [0, 0.4, 1], ease: [0.23, 1, 0.32, 1] }}
      className="pointer-events-none fixed inset-0 z-40 bg-[#090A0D]/55 backdrop-blur-[3px]"
    />
  );
}

function PortfolioShell() {
  const { reducedMotion } = useMotionPreference();
  const { pathname } = useRouter();
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  const { selectedWorks, allProjects } = useMemo(() => resolvePortfolioProjects(), []);

  // Warm browser image cache for all 9 project previews so route jumps never flash blank
  useEffect(() => {
    allProjects.forEach((p) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = p.previewImage;
    });
  }, [allProjects]);

  // Sync Lenis smooth scroll with GSAP ticker & ScrollTrigger
  useEffect(() => {
    if (reducedMotion) {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      touchMultiplier: 1.3,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  // Reset scroll smoothly at the transition midpoint when exiting page completes
  const handleExitComplete = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
    window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, []);

  // Fallback immediate scroll reset when reducedMotion skips exit transitions
  useEffect(() => {
    if (!reducedMotion) return;
    window.scrollTo(0, 0);
    const id = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(id);
  }, [pathname, reducedMotion]);

  // Auto-close mobile navigation drawer whenever route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Pause Lenis while Command Palette or Mobile Menu Drawer is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (paletteOpen || mobileMenuOpen) lenis.stop();
    else lenis.start();
  }, [paletteOpen, mobileMenuOpen]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const scrollToElement = useCallback(
    (id: string) => {
      if (id === 'top') {
        if (lenisRef.current) lenisRef.current.scrollTo(0);
        else window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        return;
      }
      if (id === 'contact') {
        const bottom = document.documentElement.scrollHeight;
        if (lenisRef.current) lenisRef.current.scrollTo(bottom);
        else window.scrollTo({ top: bottom, behavior: reducedMotion ? 'auto' : 'smooth' });
        return;
      }
      const el = document.getElementById(id);
      if (!el) return;
      if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: -32 });
      else el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    },
    [reducedMotion]
  );

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderDone(true);
    window.requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  const workMatch = pathname.startsWith('/work/') ? pathname.slice('/work/'.length) : null;
  const activeWorkIndex = workMatch
    ? allProjects.findIndex((p) => p.slug === workMatch)
    : -1;
  const activeWorkProject = activeWorkIndex >= 0 ? allProjects[activeWorkIndex] : null;
  const nextWorkProject =
    activeWorkIndex >= 0
      ? allProjects[(activeWorkIndex + 1) % allProjects.length]
      : allProjects[0];

  const isProjectsIndex = pathname === '/projects' || pathname === '/archive';
  const isAbout = pathname === '/about';
  const isHome = pathname === '/';

  // Sync browser tab title per active route
  useEffect(() => {
    if (isProjectsIndex) {
      document.title = `All Projects (${allProjects.length}) — Tan Chun Jie`;
    } else if (isAbout) {
      document.title = 'About & Recognition — Tan Chun Jie';
    } else if (activeWorkProject) {
      document.title = `${activeWorkProject.title} — Tan Chun Jie`;
    } else if (isHome) {
      document.title = 'Tan Chun Jie — Software Engineering & Applied AI Portfolio';
    } else {
      document.title = '404 Not Found — Tan Chun Jie';
    }
  }, [isHome, isProjectsIndex, isAbout, activeWorkProject, allProjects.length]);

  return (
    <div className="relative min-h-screen bg-[#090A0D] text-[#D1D5DB]">
      {/* Section 1.1: Global Persistent Ambient Layer across EVERY route */}
      <AmbientCanvas active={preloaderDone} />
      <div className="film-grain" aria-hidden="true" />
      <Preloader onComplete={handlePreloaderComplete} />

      <TopBar
        onOpenPalette={() => {
          setMobileMenuOpen(false);
          setPaletteOpen(true);
        }}
        onJumpContact={() => {
          setMobileMenuOpen(false);
          scrollToElement('contact');
        }}
        mobileMenuOpen={mobileMenuOpen}
        onMobileMenuChange={setMobileMenuOpen}
        projectCount={allProjects.length}
      />

      {/* Section 1.2: Subtle frosted veil sweep during route handoffs */}
      <RouteTransitionVeil routeKey={pathname} reducedMotion={reducedMotion} />

      <main className="relative z-10 bg-transparent">
        <AnimatePresence mode="wait" onExitComplete={handleExitComplete}>
          <motion.div
            key={pathname}
            initial={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, filter: 'blur(4px)' }
            }
            animate={
              reducedMotion
                ? { opacity: 1 }
                : {
                    opacity: 1,
                    y: 0,
                    filter: 'blur(0px)',
                    transition: { duration: 0.24, ease: [0.23, 1, 0.32, 1] },
                  }
            }
            exit={
              reducedMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    y: -10,
                    scale: 0.992,
                    transition: { duration: 0.11, ease: [0.23, 1, 0.32, 1] },
                  }
            }
          >
            {isProjectsIndex ? (
              <EngineeringArchive projects={allProjects} />
            ) : isAbout ? (
              <AboutPage />
            ) : activeWorkProject ? (
              <CaseStudyPage project={activeWorkProject} nextProject={nextWorkProject} />
            ) : isHome ? (
              <>
                <Hero
                  ready={preloaderDone}
                  onExploreWork={() => scrollToElement('work')}
                />
                <SelectedWorks projects={selectedWorks} totalCount={allProjects.length} />
                <SpotlightCapabilities showHeading />
              </>
            ) : (
              <NotFoundPage pathname={pathname} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <CurtainFooter onBackToTop={() => scrollToElement('top')} />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        projects={allProjects}
      />
      {shouldEnableAnalytics && <Analytics />}
    </div>
  );
}

export default function App() {
  return (
    <MotionPreferenceProvider>
      <RouterProvider>
        <PortfolioShell />
      </RouterProvider>
    </MotionPreferenceProvider>
  );
}
