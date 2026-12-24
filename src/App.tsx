import { useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import {
  FEATURED_PROJECTS,
  OTHER_PROJECTS,
  findFeatured,
  type FeaturedProject,
} from './data/portfolio.config';
import { MotionPreferenceProvider, useMotionPreference } from './hooks/useReducedMotionPreference';
import { useDesktopSceneSnap } from './hooks/useDesktopSceneSnap';
import { RouterProvider, useRouter } from './hooks/useRouter';
import { TopBar, type TopBarTone } from './components/TopBar';
import { OpeningHero } from './components/OpeningHero';
import { PostcardsScene } from './components/scenes/PostcardsScene';
import { PhoneScene } from './components/scenes/PhoneScene';
import { BoardScene } from './components/scenes/BoardScene';
import { MonitorScene } from './components/scenes/MonitorScene';
import { ChatScene } from './components/scenes/ChatScene';
import { SkillsSection } from './components/SkillsSection';
import { AlsoBuilt } from './components/AlsoBuilt';
import { ContactSection } from './components/ContactSection';
import { WorkPage } from './components/WorkPage';
import { AboutPage } from './components/AboutPage';
import { NotFoundPage } from './components/NotFoundPage';

const shouldEnableAnalytics =
  typeof window !== 'undefined' &&
  !['localhost', '127.0.0.1', ''].includes(window.location.hostname);

const LIGHT_TONE: TopBarTone = {
  ink: '#1D1D1F',
  field: '#F5F5F7',
  isDark: false,
  transparent: true,
};

function renderScene(project: FeaturedProject, index: number) {
  switch (project.scene) {
    case 'postcards':
      return <PostcardsScene key={project.slug} project={project} index={index} />;
    case 'phone':
      return <PhoneScene key={project.slug} project={project} index={index} />;
    case 'board':
      return <BoardScene key={project.slug} project={project} index={index} />;
    case 'monitor':
      return <MonitorScene key={project.slug} project={project} index={index} />;
    case 'chat':
      return <ChatScene key={project.slug} project={project} index={index} />;
  }
}

function PortfolioApp() {
  const { pathname, hash, isPopNavigation } = useRouter();
  const { reducedMotion } = useMotionPreference();
  const [topBarTone, setTopBarTone] = useState<TopBarTone>(LIGHT_TONE);

  const workSlug = pathname.startsWith('/work/') ? pathname.slice('/work/'.length) : null;
  const featuredWork = workSlug ? findFeatured(workSlug) : undefined;
  const isOtherWorkUrl = Boolean(
    workSlug && OTHER_PROJECTS.some((project) => project.slug === workSlug)
  );
  const isLegacyMoreRoute =
    pathname === '/projects' || pathname === '/archive' || isOtherWorkUrl;
  const isAbout = pathname === '/about';
  const isHome = pathname === '/' || isLegacyMoreRoute;

  // Enable gentle CSS proximity snap + single-flick desktop glider on the Home route
  useEffect(() => {
    document.documentElement.classList.toggle('home-snap', isHome);
    return () => {
      document.documentElement.classList.remove('home-snap');
    };
  }, [isHome]);

  useDesktopSceneSnap(isHome && !reducedMotion);

  // Scroll cleanly to #more when visiting legacy public URLs (/projects, /archive, /work/<other>)
  useEffect(() => {
    if (!isLegacyMoreRoute) return;
    const id = window.requestAnimationFrame(() => {
      const moreEl = document.getElementById('more');
      if (moreEl) {
        moreEl.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [isLegacyMoreRoute, pathname]);

  // Handle initial/forward load with hash on home route (never override popstate scroll restoration!)
  useEffect(() => {
    if (!isHome || !hash || isLegacyMoreRoute || isPopNavigation) return;
    const id = window.requestAnimationFrame(() => {
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [isHome, hash, isLegacyMoreRoute, isPopNavigation]);

  // Keep browser tab title accurate (no em dashes)
  useEffect(() => {
    if (featuredWork) {
      document.title = `${featuredWork.title}, Tan Chun Jie`;
    } else if (isAbout) {
      document.title = 'About, Tan Chun Jie';
    } else if (isHome) {
      document.title = 'Tan Chun Jie, software engineering student';
    } else {
      document.title = 'Page not found, Tan Chun Jie';
    }
  }, [featuredWork, isAbout, isHome]);

  // Adapt TopBar ink and subtle backdrop gradient to whichever scene currently sits under y = 32px
  useEffect(() => {
    if (featuredWork) {
      setTopBarTone({
        ink: featuredWork.color.ink,
        field: featuredWork.color.field,
        isDark: !featuredWork.color.light,
      });
      return;
    }
    if (!isHome) {
      setTopBarTone(LIGHT_TONE);
      return;
    }

    let rafId = 0;

    const sampleTone = () => {
      rafId = 0;
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>('[data-topbar-theme]')
      );
      let active: HTMLElement | null = null;
      // Pick the topmost stacked section overlapping y = 32px
      for (const node of nodes) {
        const rect = node.getBoundingClientRect();
        if (rect.top <= 36 && rect.bottom > 36) {
          active = node;
        }
      }
      if (!active) {
        setTopBarTone(LIGHT_TONE);
        return;
      }
      const field = active.dataset.topbarField || '#F5F5F7';
      const ink = active.dataset.topbarInk || '#1D1D1F';
      const isDark = active.dataset.topbarTheme === 'dark';
      const transparent = active.dataset.topbarTransparent === 'true';
      setTopBarTone((prev) =>
        prev.field === field &&
        prev.ink === ink &&
        prev.isDark === isDark &&
        prev.transparent === transparent
          ? prev
          : { field, ink, isDark, transparent }
      );
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(sampleTone);
    };

    sampleTone();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [featuredWork, isHome, pathname]);

  return (
    <div className="relative min-h-[100svh] bg-[#F5F5F7] text-[#1D1D1F]">
      <TopBar tone={topBarTone} />

      {featuredWork ? (
        <WorkPage project={featuredWork} />
      ) : isAbout ? (
        <AboutPage />
      ) : isHome ? (
        <>
          <main>
            <OpeningHero />
            <div className="relative">
              {FEATURED_PROJECTS.map((project, index) => renderScene(project, index))}
            </div>
            <AlsoBuilt />
            {/* Skills sums up all nine projects, so it comes after them */}
            <SkillsSection />
          </main>
          <ContactSection />
        </>
      ) : (
        <NotFoundPage />
      )}

      {shouldEnableAnalytics && <Analytics />}
    </div>
  );
}

export default function App() {
  return (
    <MotionPreferenceProvider>
      <RouterProvider>
        <PortfolioApp />
      </RouterProvider>
    </MotionPreferenceProvider>
  );
}
