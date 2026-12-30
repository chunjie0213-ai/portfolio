import { useEffect, type RefObject } from 'react';

/** Pictures below the fold switch on like a screen when they come into view */
export function useReveal(root: RefObject<HTMLElement | null>, again: unknown) {
  useEffect(() => {
    if (!root.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver((list) => list.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.removeAttribute('data-wait');
      io.unobserve(e.target);
      // Anything above it was scrolled past quickly
      root.current?.querySelectorAll('[data-wait]').forEach((el) => { if (el.getBoundingClientRect().top < 0) { el.removeAttribute('data-wait'); io.unobserve(el); } });
    }), { rootMargin: '0px 0px -12% 0px' });
    root.current.querySelectorAll('figure, .fact, .facts li, .board').forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.setAttribute('data-wait', '');
      io.observe(el);
    });
    return () => { io.disconnect(); root.current?.querySelectorAll('[data-wait]').forEach((el) => el.removeAttribute('data-wait')); };
  }, [root, again]);
}
