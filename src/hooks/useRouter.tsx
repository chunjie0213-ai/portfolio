import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { FEATURED_PROJECTS, OTHER_PROJECTS } from '../data/portfolio.config';
import { glideTo, glideToId, stopGlide } from '../lib/glide';
import { useMotionPreference } from './useReducedMotionPreference';

interface NavigateOptions {
  hash?: string;
  viewTransitionSlug?: string;
}

interface RouterContextValue {
  pathname: string;
  hash: string;
  isPopNavigation: boolean;
  activeTransitionSlug: string | null;
  navigate: (to: string, options?: NavigateOptions) => void;
}

const RouterContext = createContext<RouterContextValue>({
  pathname: '/',
  hash: '',
  isPopNavigation: false,
  activeTransitionSlug: null,
  navigate: () => {},
});

function normalizePath(path: string): string {
  const clean = path.split('#')[0].split('?')[0] || '/';
  if (clean.length > 1 && clean.endsWith('/')) return clean.slice(0, -1);
  return clean;
}

function normalizeHash(rawHash: string): string {
  return rawHash.replace(/^#/, '');
}

let keyCounter = 1;
function makeScrollKey(): string {
  return `k_${Date.now()}_${keyCounter++}`;
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const { reducedMotion } = useMotionPreference();

  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  );
  const [hash, setHash] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizeHash(window.location.hash) : ''
  );
  const [isPopNavigation, setIsPopNavigation] = useState(false);
  const [activeTransitionSlug, setActiveTransitionSlug] = useState<string | null>(null);

  const scrollPositionsRef = useRef<Map<string, number>>(new Map());
  const currentKeyRef = useRef<string>('');

  // Initialize manual scroll restoration and initial history state key
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    const existingKey = window.history.state?.scrollKey as string | undefined;
    const key = existingKey || makeScrollKey();
    currentKeyRef.current = key;
    if (!existingKey) {
      window.history.replaceState({ ...(window.history.state || {}), scrollKey: key }, '', window.location.href);
    }

    const saveCurrentScroll = () => {
      if (currentKeyRef.current) {
        scrollPositionsRef.current.set(currentKeyRef.current, window.scrollY);
      }
    };

    window.addEventListener('scroll', saveCurrentScroll, { passive: true });
    return () => window.removeEventListener('scroll', saveCurrentScroll);
  }, []);

  // The address says #skills only while Skills is on screen, so a refresh or a shared link never lies
  const dropHash = useCallback(() => {
    if (!window.location.hash) return;
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    setHash('');
  }, []);

  useEffect(() => {
    let timer = 0;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const target = document.getElementById(normalizeHash(window.location.hash));
        if (target && Math.abs(target.getBoundingClientRect().top) > window.innerHeight / 2) dropHash();
      }, 250);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [dropHash]);

  // Warm image cache gently after initial paint
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const urls = new Set<string>(['/projects/hripcb-pcb-raw.webp']);
      FEATURED_PROJECTS.forEach((p) => {
        urls.add(p.cover);
        p.images.forEach((img) => urls.add(img.src));
      });
      OTHER_PROJECTS.forEach((p) => urls.add(p.image));
      urls.forEach((src) => {
        const img = new window.Image();
        img.decoding = 'async';
        img.src = src;
      });
    }, 500);
    return () => window.clearTimeout(timer);
  }, []);

  // Temporarily pause CSS scroll-snap during exact programmatic restoration so snap never nudges savedY
  const restoreScrollTo = useCallback((y: number) => {
    const html = document.documentElement;
    html.style.scrollSnapType = 'none';
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: y, left: 0, behavior: 'auto' });
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: y, left: 0, behavior: 'auto' });
        window.setTimeout(() => {
          html.style.scrollSnapType = '';
        }, 80);
      });
    });
  }, []);

  const scrollToHash = useCallback(
    (targetHash: string, instant = false) => {
      window.requestAnimationFrame(() => {
        glideToId(targetHash, instant || reducedMotion);
      });
    },
    [reducedMotion]
  );

  // Browser back / forward handler with exact scroll restoration
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      stopGlide();
      if (currentKeyRef.current) {
        scrollPositionsRef.current.set(currentKeyRef.current, window.scrollY);
      }

      const nextPath = normalizePath(window.location.pathname);
      const nextHash = normalizeHash(window.location.hash);
      const nextKey = (event.state?.scrollKey as string | undefined) || makeScrollKey();
      currentKeyRef.current = nextKey;

      const savedY = scrollPositionsRef.current.get(nextKey);

      setIsPopNavigation(true);
      setPathname(nextPath);
      setHash(nextHash);

      if (savedY !== undefined) {
        restoreScrollTo(savedY);
      } else if (nextHash) {
        scrollToHash(nextHash, true);
      } else {
        restoreScrollTo(0);
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [restoreScrollTo, scrollToHash]);

  const navigate = useCallback(
    (to: string, options?: NavigateOptions) => {
      const targetPath = normalizePath(to);
      const targetHash = options?.hash ? normalizeHash(options.hash) : '';

      // Same-route navigation
      if (targetPath === pathname) {
        if (targetHash) {
          const nextUrl = `${targetPath}#${targetHash}`;
          if (window.location.hash !== `#${targetHash}`) {
            if (currentKeyRef.current) {
              scrollPositionsRef.current.set(currentKeyRef.current, window.scrollY);
            }
            const nextKey = makeScrollKey();
            currentKeyRef.current = nextKey;
            window.history.pushState({ scrollKey: nextKey }, '', nextUrl);
            setHash(targetHash);
          }
          scrollToHash(targetHash);
        } else {
          dropHash();
          glideTo(0, reducedMotion);
        }
        return;
      }

      if (currentKeyRef.current) {
        scrollPositionsRef.current.set(currentKeyRef.current, window.scrollY);
      }

      const nextKey = makeScrollKey();
      const fullUrl = targetHash ? `${targetPath}#${targetHash}` : targetPath;
      window.history.pushState({ scrollKey: nextKey }, '', fullUrl);
      currentKeyRef.current = nextKey;

      const commitUpdate = () => {
        stopGlide();
        setIsPopNavigation(false);
        setPathname(targetPath);
        setHash(targetHash);
        if (!targetHash) {
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        }
      };

      const slug = options?.viewTransitionSlug ?? null;
      const canUseViewTransition =
        !reducedMotion &&
        typeof document !== 'undefined' &&
        typeof document.startViewTransition === 'function';

      if (canUseViewTransition && slug) {
        flushSync(() => {
          setActiveTransitionSlug(slug);
        });
        const transition = document.startViewTransition(() => {
          flushSync(() => {
            commitUpdate();
          });
        });
        transition.finished.finally(() => {
          setActiveTransitionSlug(null);
          if (targetHash) {
            scrollToHash(targetHash, true);
          }
        });
      } else {
        commitUpdate();
        if (targetHash) {
          scrollToHash(targetHash, true);
        }
      }
    },
    [pathname, reducedMotion, scrollToHash, dropHash]
  );

  return (
    <RouterContext.Provider value={{ pathname, hash, isPopNavigation, activeTransitionSlug, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}
