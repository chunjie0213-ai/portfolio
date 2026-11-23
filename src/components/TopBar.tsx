import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Command, Mail, Phone, Search } from 'lucide-react';
import { PROFILE_CONFIG } from '../data/portfolio.config';
import { useRouter } from '../hooks/useRouter';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { TACTILE_SPRING, TactileButton } from './TactileButton';

interface TopBarProps {
  onOpenPalette: () => void;
  onJumpContact: () => void;
  mobileMenuOpen: boolean;
  onMobileMenuChange: (open: boolean) => void;
  projectCount?: number;
}

const NAV_ITEMS = [
  { path: '/', label: 'Home', index: '01' },
  { path: '/projects', label: 'Projects', index: '02' },
  { path: '/about', label: 'About', index: '03' },
];

const DRAWER_EASE = [0.23, 1, 0.32, 1] as const;

/**
 * Responsive Navigation Bar + Animated Mobile Frosted Drawer:
 * - Desktop (`md+`): Home · Projects · About · Contact + `⌘ K` button
 * - Mobile (`< md`): Brand Logo + 44×44 Search icon button (no keyboard hints) + 44×44 morphing hamburger menu
 */
export function TopBar({
  onOpenPalette,
  onJumpContact,
  mobileMenuOpen,
  onMobileMenuChange,
  projectCount = 9,
}: TopBarProps) {
  const { pathname, navigate } = useRouter();
  const { reducedMotion } = useMotionPreference();

  const isRouteActive = (target: string) => {
    if (target === '/') return pathname === '/';
    if (target === '/projects') {
      return (
        pathname === '/projects' ||
        pathname === '/archive' ||
        pathname.startsWith('/work/')
      );
    }
    return pathname === target;
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onMobileMenuChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, onMobileMenuChange]);

  const handleNavigate = (path: string) => {
    onMobileMenuChange(false);
    navigate(path);
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#090A0D]/78 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-5 md:px-10">
          {/* Left: Clean Brand Name (44px vertical touch target) */}
          <motion.a
            href="/"
            whileTap={reducedMotion ? undefined : { scale: 0.96 }}
            transition={TACTILE_SPRING}
            onClick={(e) => {
              e.preventDefault();
              handleNavigate('/');
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-md px-1 font-display text-[15px] font-semibold tracking-[-0.005em] text-[#F3F4F6] transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40 sm:text-[16px]"
          >
            {PROFILE_CONFIG.name}
          </motion.a>

          {/* Desktop Navigation (`md+`) */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex lg:gap-8"
          >
            <ul className="flex items-center gap-5 lg:gap-7">
              {NAV_ITEMS.map((item) => {
                const active = isRouteActive(item.path);
                return (
                  <li key={item.path}>
                    <motion.a
                      href={item.path}
                      whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                      transition={TACTILE_SPRING}
                      onClick={(e) => {
                        e.preventDefault();
                        (e.currentTarget as HTMLAnchorElement).blur();
                        navigate(item.path);
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`relative inline-flex min-h-[44px] items-center rounded-md py-2 text-[14px] font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40 ${
                        active
                          ? 'text-[#F3F4F6]'
                          : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && (
                        <motion.span
                          layoutId="topbar-nav-underline"
                          transition={TACTILE_SPRING}
                          aria-hidden="true"
                          className="absolute bottom-1.5 left-0 h-[2px] w-full rounded-full bg-[#FF5500]"
                        />
                      )}
                    </motion.a>
                  </li>
                );
              })}
              <li>
                <motion.button
                  type="button"
                  whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onJumpContact();
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-md py-2 text-[14px] font-medium text-[#9CA3AF] transition-colors duration-200 hover:text-[#F3F4F6] focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
                >
                  Contact
                </motion.button>
              </li>
            </ul>

            <TactileButton
              onClick={onOpenPalette}
              ariaLabel="Open command palette (Command+K)"
              variant="secondary"
              size="sm"
              className="h-9 rounded-lg px-3 font-mono-meta text-[13px] focus:outline-none"
            >
              <Command className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
              <span>K</span>
            </TactileButton>
          </nav>

          {/* Mobile Controls (`< md`): Search Icon + Morphing Hamburger Button */}
          <div className="flex items-center gap-2 md:hidden">
            <motion.button
              type="button"
              onClick={onOpenPalette}
              aria-label="Search projects and actions"
              whileTap={reducedMotion ? undefined : { scale: 0.96 }}
              transition={TACTILE_SPRING}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-white/[0.035] text-[#E5E7EB] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors hover:border-white/25 hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
            >
              <Search className="h-[18px] w-[18px] stroke-[1.85]" aria-hidden="true" />
            </motion.button>

            <motion.button
              type="button"
              onClick={() => onMobileMenuChange(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              whileTap={reducedMotion ? undefined : { scale: 0.96 }}
              transition={TACTILE_SPRING}
              className={`relative inline-flex h-11 w-11 flex-col items-center justify-center rounded-xl border transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] ${
                mobileMenuOpen
                  ? 'border-[#FF5500]/55 bg-[#FF5500]/12 text-[#F3F4F6]'
                  : 'border-white/12 bg-white/[0.035] text-[#E5E7EB] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
              }`}
            >
              <motion.span
                aria-hidden="true"
                animate={
                  mobileMenuOpen
                    ? { y: 4, rotate: 45 }
                    : { y: 0, rotate: 0 }
                }
                transition={reducedMotion ? { duration: 0.1 } : TACTILE_SPRING}
                className="block h-[1.75px] w-5 rounded-full bg-current"
              />
              <motion.span
                aria-hidden="true"
                animate={
                  mobileMenuOpen
                    ? { y: -4, rotate: -45 }
                    : { y: 0, rotate: 0 }
                }
                transition={reducedMotion ? { duration: 0.1 } : TACTILE_SPRING}
                className="mt-1.5 block h-[1.75px] w-5 rounded-full bg-current"
              />
            </motion.button>
          </div>
        </div>
      </header>

      {/* Mobile Frosted Navigation Drawer (`< md`) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            data-lenis-prevent
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reducedMotion ? 0.1 : 0.22, ease: DRAWER_EASE }}
            className="fixed inset-x-0 top-16 bottom-0 z-40 flex flex-col justify-between overflow-y-auto bg-[#090A0D]/96 px-5 pt-6 pb-[calc(2rem+env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden"
          >
            <div>
              <div className="mb-3 font-mono-meta text-[12px] tracking-wider text-[#9CA3AF] uppercase">
                Navigation
              </div>

              <nav aria-label="Mobile menu links" className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                {NAV_ITEMS.map((item, idx) => {
                  const active = isRouteActive(item.path);
                  return (
                    <motion.a
                      key={item.path}
                      href={item.path}
                      initial={reducedMotion ? undefined : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: reducedMotion ? 0 : 0.22,
                        delay: reducedMotion ? 0 : idx * 0.035,
                        ease: DRAWER_EASE,
                      }}
                      whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNavigate(item.path);
                      }}
                      aria-current={active ? 'page' : undefined}
                      className="flex min-h-[56px] items-center justify-between gap-4 py-3 text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`font-mono-meta text-[12px] ${
                            active ? 'font-semibold text-[#FF5500]' : 'text-[#9CA3AF]'
                          }`}
                        >
                          {item.index}
                        </span>
                        <span
                          className={`font-display text-[22px] font-semibold tracking-[-0.01em] ${
                            active ? 'text-[#F3F4F6]' : 'text-[#D1D5DB]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {item.path === '/projects' && (
                          <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 font-mono-meta text-[12px] text-[#D1D5DB] tabular-nums">
                            {projectCount}
                          </span>
                        )}
                        {active && (
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full bg-[#FF5500] shadow-[0_0_10px_rgba(255,85,0,0.8)]"
                          />
                        )}
                      </div>
                    </motion.a>
                  );
                })}

                <motion.button
                  type="button"
                  initial={reducedMotion ? undefined : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.22,
                    delay: reducedMotion ? 0 : NAV_ITEMS.length * 0.035,
                    ease: DRAWER_EASE,
                  }}
                  whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                  onClick={() => {
                    onMobileMenuChange(false);
                    onJumpContact();
                  }}
                  className="flex min-h-[56px] w-full items-center justify-between gap-4 py-3 text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="font-mono-meta text-[12px] text-[#9CA3AF]">
                      04
                    </span>
                    <span className="font-display text-[22px] font-semibold tracking-[-0.01em] text-[#D1D5DB]">
                      Contact
                    </span>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-[#9CA3AF]" aria-hidden="true" />
                </motion.button>
              </nav>
            </div>

            {/* Bottom Quick Contact Hub inside Drawer */}
            <motion.div
              initial={reducedMotion ? undefined : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.24,
                delay: reducedMotion ? 0 : 0.14,
                ease: DRAWER_EASE,
              }}
              className="mt-8 border-t border-white/10 pt-5"
            >
              <div className="mb-3 font-mono-meta text-[12px] tracking-wider text-[#9CA3AF] uppercase">
                Quick Contact · {PROFILE_CONFIG.internshipWindowShort}
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <a
                  href={`mailto:${PROFILE_CONFIG.email}`}
                  onClick={() => onMobileMenuChange(false)}
                  className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.035] px-4 py-2.5 text-[14px] font-medium text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-[#FF5500]" aria-hidden="true" />
                    <span className="truncate">{PROFILE_CONFIG.email}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
                </a>

                <a
                  href={PROFILE_CONFIG.phoneHref}
                  onClick={() => onMobileMenuChange(false)}
                  className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.035] px-4 py-2.5 text-[14px] font-medium text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                >
                  <span className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-[#FF5500]" aria-hidden="true" />
                    <span className="tabular-nums">{PROFILE_CONFIG.phoneDisplay}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
                </a>

                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={PROFILE_CONFIG.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onMobileMenuChange(false)}
                    className="flex min-h-[44px] items-center justify-between rounded-xl border border-white/12 bg-white/[0.035] px-4 py-2.5 text-[14px] font-medium text-[#F3F4F6]"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
                  </a>
                  <a
                    href={PROFILE_CONFIG.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onMobileMenuChange(false)}
                    className="flex min-h-[44px] items-center justify-between rounded-xl border border-white/12 bg-white/[0.035] px-4 py-2.5 text-[14px] font-medium text-[#F3F4F6]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
