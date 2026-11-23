import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

interface RouterContextValue {
  pathname: string;
  isTransitioning: boolean;
  navigate: (to: string, options?: { hash?: string }) => void;
}

const RouterContext = createContext<RouterContextValue>({
  pathname: '/',
  isTransitioning: false,
  navigate: () => {},
});

function normalizePath(path: string): string {
  const clean = path.split('#')[0].split('?')[0] || '/';
  if (clean.length > 1 && clean.endsWith('/')) return clean.slice(0, -1);
  return clean;
}

const PREFETCH_IMAGES = [
  '/projects/mylawatan-landing.webp',
  '/projects/mylawatan-events-live.webp',
  '/projects/mylawatan-vendor-overview.webp',
  '/projects/mylawatan-vendor-scanner.webp',
  '/projects/hripcb-pcb-raw.webp',
  '/projects/hripcb-streamlit.webp',
  '/projects/mysumber-customer.webp',
  '/projects/mysumber-usage.webp',
  '/projects/mysumber-admin.webp',
  '/projects/mysumber-inventory.webp',
  '/projects/constructguard-dashboard.webp',
  '/projects/constructguard-view2.webp',
  '/projects/truebites-discovery.webp',
  '/projects/truebites-map.webp',
  '/projects/truebites-admin.webp',
  '/projects/chatbot-desktop-ui.webp',
  '/projects/obesity-lumina-ui.webp',
  '/projects/obesity-results-live.webp',
  '/projects/library-cli-real.webp',
  '/projects/library-borrows-real.webp',
  '/projects/homez-storefront.webp',
  '/projects/homez-home.webp',
];

/**
 * Clean client-side router synchronized with AnimatePresence exit-before-scroll-reset:
 * - Never calls synchronous `window.scrollTo(0, 0)` before exiting transitions settle
 * - Prefetches active real project screenshots on idle mount for zero-flicker navigation
 */
export function RouterProvider({
  children,
  onAfterRouteChange,
}: {
  children: ReactNode;
  onAfterRouteChange?: (hash?: string) => void;
}) {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      PREFETCH_IMAGES.forEach((src) => {
        const img = new window.Image();
        img.decoding = 'async';
        img.src = src;
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePath(window.location.pathname));
      onAfterRouteChange?.(window.location.hash.replace(/^#/, '') || undefined);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [onAfterRouteChange]);

  const navigate = useCallback(
    (to: string, options?: { hash?: string }) => {
      const targetPath = normalizePath(to);
      const targetHash = options?.hash;

      if (targetPath === pathname) {
        onAfterRouteChange?.(targetHash);
        return;
      }

      const fullUrl = targetHash ? `${targetPath}#${targetHash}` : targetPath;
      window.history.pushState({}, '', fullUrl);
      setPathname(targetPath);
      window.requestAnimationFrame(() => onAfterRouteChange?.(targetHash));
    },
    [pathname, onAfterRouteChange]
  );

  return (
    <RouterContext.Provider value={{ pathname, isTransitioning: false, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}
