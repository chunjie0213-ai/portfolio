/**
 * Route parsing (pure). URL scheme is frozen for compatibility with the live site:
 * `/`, `/projects` (+ `/archive` alias), `/about`, `/work/:slug`, anything else → 404.
 */

export type Route =
  | { kind: 'home' }
  | { kind: 'projects' }
  | { kind: 'about' }
  | { kind: 'case'; slug: string }
  | { kind: 'notfound' };

export function normalizePath(path: string): string {
  const clean = path.split('#')[0].split('?')[0] || '/';
  if (clean.length > 1 && clean.endsWith('/')) return clean.slice(0, -1);
  return clean;
}

export function parseRoute(pathname: string, slugs: readonly string[]): Route {
  const p = normalizePath(pathname);
  if (p === '/') return { kind: 'home' };
  if (p === '/projects' || p === '/archive') return { kind: 'projects' };
  if (p === '/about') return { kind: 'about' };
  if (p.startsWith('/work/')) {
    const slug = p.slice('/work/'.length);
    if (slugs.includes(slug)) return { kind: 'case', slug };
  }
  return { kind: 'notfound' };
}

/** Section the avatar should react to when a route is entered (before scroll refines it). */
export function routeSection(route: Route): 'lobby' | 'projects' | 'about' | 'case' | 'notfound' {
  switch (route.kind) {
    case 'home':
      return 'lobby';
    case 'projects':
      return 'projects';
    case 'about':
      return 'about';
    case 'case':
      return 'case';
    case 'notfound':
      return 'notfound';
  }
}
