/** Links shared before the keyboard version: /work/mysumber is now /#/mysumber, and /about is part of the home page. */
export function fromOldLink(path: string, slugs: string[]): string | null {
  const clean = path.replace(/\/+$/, '');
  if (!clean) return null;
  const slug = clean.match(/^\/work\/([\w-]+)$/)?.[1];
  if (slug && slugs.includes(slug)) return `/#/${slug}`;
  if (clean === '/about') return '/#about';
  if (clean === '/projects' || clean === '/archive' || clean.startsWith('/work')) return '/#projects';
  return '/';
}
