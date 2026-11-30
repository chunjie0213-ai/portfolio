import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { normalizePath, parseRoute, type Route } from '../state/routes.ts';
import { PROJECT_SLUGS } from '../data/projects.ts';

interface RouterValue {
  pathname: string;
  route: Route;
  navigate: (to: string, options?: { hash?: string }) => void;
}

const RouterContext = createContext<RouterValue>({
  pathname: '/',
  route: { kind: 'home' },
  navigate: () => {},
});

function scrollToHash(hash?: string) {
  if (!hash) {
    window.scrollTo(0, 0);
    return;
  }
  window.requestAnimationFrame(() => {
    const el = document.getElementById(hash);
    if (el) el.scrollIntoView({ block: 'start' });
  });
}

/** Moves focus to the new page's <h1> so keyboard and screen-reader users land on content. */
function focusHeading() {
  window.requestAnimationFrame(() => {
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (h1) {
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  });
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [pathname, setPathname] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const onPop = () => {
      setPathname(normalizePath(window.location.pathname));
      scrollToHash(window.location.hash.replace(/^#/, '') || undefined);
    };
    window.addEventListener('popstate', onPop);
    // Cold deep link with a hash (e.g. /#work)
    if (window.location.hash) scrollToHash(window.location.hash.slice(1));
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback(
    (to: string, options?: { hash?: string }) => {
      const target = normalizePath(to);
      const hash = options?.hash;
      const url = hash ? `${target}#${hash}` : target;
      if (target !== pathname || hash !== undefined) window.history.pushState({}, '', url);
      if (target !== pathname) {
        setPathname(target);
        window.requestAnimationFrame(() => {
          scrollToHash(hash);
          focusHeading();
        });
      } else {
        scrollToHash(hash);
      }
    },
    [pathname]
  );

  const route = useMemo(() => parseRoute(pathname, PROJECT_SLUGS), [pathname]);
  const value = useMemo(() => ({ pathname, route, navigate }), [pathname, route, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter() {
  return useContext(RouterContext);
}

/** Internal link that uses client-side navigation but stays a real <a href>. */
export function useLinkHandler() {
  const { navigate } = useRouter();
  return useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.currentTarget;
      if (a.target === '_blank' || a.origin !== window.location.origin) return;
      e.preventDefault();
      const hash = a.hash ? a.hash.slice(1) : undefined;
      navigate(a.pathname, { hash });
    },
    [navigate]
  );
}
