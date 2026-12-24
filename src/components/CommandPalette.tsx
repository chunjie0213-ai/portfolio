import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Mail,
  Phone,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CAPABILITY_STRATA,
  PROFILE_CONFIG,
  type CapabilityStratumId,
  type ProjectRecord,
} from '../data/portfolio.config';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useRouter } from '../hooks/useRouter';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  projects: ProjectRecord[];
}

const FILTER_LABELS: Record<CapabilityStratumId, string> = {
  frontend: 'Frontend',
  fullstack: 'Full-Stack',
  'data-infra': 'Data & Security',
  'applied-ai': 'Applied AI',
};

const MYSUMBER_SCREENS = [
  '/projects/mysumber-customer.webp',
  '/projects/mysumber-admin.webp',
  '/projects/mysumber-inventory.webp',
];

/**
 * Evolved Cmd+K Command Palette:
 * - Direct Contact Hub actions: Open Mail, Copy email, Copy phone, LinkedIn, GitHub
 * - Enter navigates to the active project ONLY when focus is in the search input
 *   or project listbox, so Tab-focused Quick Actions activate cleanly on Enter.
 */
export function CommandPalette({ open, onClose, projects }: CommandPaletteProps) {
  const { navigate } = useRouter();
  const { reducedMotion, toggleReducedMotion, isTouchDevice } = useMotionPreference();
  const [query, setQuery] = useState('');
  const [stackFilter, setStackFilter] = useState<CapabilityStratumId | 'all'>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesFilter = stackFilter === 'all' || p.strata.includes(stackFilter);
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.repoName.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.shortLine.toLowerCase().includes(q) ||
        p.primaryStack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, query, stackFilter]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, stackFilter]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex, filteredProjects.length]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setStackFilter('all');
      setActiveIndex(0);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filteredProjects.length > 0 ? (prev + 1) % filteredProjects.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filteredProjects.length > 0
            ? (prev - 1 + filteredProjects.length) % filteredProjects.length
            : 0
        );
      } else if (e.key === 'Enter' && filteredProjects[activeIndex]) {
        const activeEl = document.activeElement as HTMLElement | null;
        const focusInInputOrList =
          activeEl === inputRef.current ||
          Boolean(activeEl?.closest('[data-palette-project-list]'));
        if (!focusInInputOrList) return;

        e.preventDefault();
        const target = filteredProjects[activeIndex];
        onClose();
        navigate(`/work/${target.slug}`);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, filteredProjects, activeIndex, navigate]);

  const highlightedProject =
    filteredProjects.length > 0
      ? (filteredProjects[activeIndex] ?? filteredProjects[0])
      : null;

  const handleCopy = async (field: 'email' | 'phone', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          className="fixed inset-0 z-[110] flex items-start justify-center px-3 pt-3 sm:px-4 sm:pt-[9vh]"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.14 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#090A0D]/80 backdrop-blur-sm"
          />

          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.15, ease: [0.23, 1, 0.32, 1] }}
            data-lenis-prevent
            className="relative z-10 flex max-h-[86dvh] w-full max-w-[880px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#111318] shadow-2xl sm:max-h-[82vh]"
          >
            {/* Top Search Bar */}
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3 sm:px-5 sm:py-4">
              <Search className="h-4 w-4 shrink-0 stroke-[1.75] text-[#9CA3AF]" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 9 projects, stacks (YOLOv8, Flutter, Supabase, Next.js)..."
                aria-label="Search projects and commands"
                className="min-w-0 flex-1 bg-transparent text-[15px] text-[#F3F4F6] placeholder:text-[#9CA3AF] focus:outline-none"
              />
              <span className="hidden shrink-0 whitespace-nowrap rounded border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono-meta text-[12px] text-[#9CA3AF] sm:inline-flex">
                ↑↓ Enter
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command palette"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#9CA3AF] hover:bg-white/[0.06] hover:text-[#F3F4F6] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
              >
                <X className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
              </button>
            </div>

            {/* Domain Filter Strip (single-row horizontal scroll on mobile, wraps on desktop) */}
            <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto border-b border-white/10 px-4 py-2.5 sm:flex-wrap sm:px-5">
              <button
                type="button"
                onClick={() => setStackFilter('all')}
                className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[34px] ${
                  stackFilter === 'all'
                    ? 'bg-[#F3F4F6] font-semibold text-[#090A0D]'
                    : 'text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F3F4F6]'
                }`}
              >
                All ({projects.length})
              </button>
              {CAPABILITY_STRATA.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStackFilter(s.id)}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[34px] ${
                    stackFilter === s.id
                      ? 'bg-[#F3F4F6] font-semibold text-[#090A0D]'
                      : 'text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F3F4F6]'
                  }`}
                >
                  {FILTER_LABELS[s.id]}
                </button>
              ))}
            </div>

            {/* Split Body: Left Results & Persistent Quick Actions + Right 16:10 Project Preview (md+ only) */}
            <div className="grid grid-cols-1 divide-y divide-white/10 overflow-y-auto md:grid-cols-12 md:divide-x md:divide-y-0">
              {/* Left 7 Cols */}
              <div className="divide-y divide-white/10 md:col-span-7">
                <div className="px-4 py-3.5 sm:px-5">
                  <div className="mb-2 font-mono-meta text-[12px] text-[#9CA3AF]">
                    Projects ({filteredProjects.length})
                  </div>
                  {filteredProjects.length === 0 ? (
                    <div className="py-6 text-[14px] text-[#9CA3AF]">
                      No matching repositories.
                    </div>
                  ) : (
                    <div
                      role="listbox"
                      aria-label="Matching projects"
                      data-palette-project-list
                      className="max-h-[260px] space-y-1 overflow-y-auto pr-1"
                    >
                      {filteredProjects.map((project, idx) => {
                        const active = idx === activeIndex;
                        const mobileThumb =
                          project.formFactor === 'iphone-3d'
                            ? '/projects/mysumber-admin.webp'
                            : project.previewImage;
                        return (
                          <button
                            key={project.repoName}
                            ref={(el) => {
                              itemRefs.current[idx] = el;
                            }}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onMouseEnter={() => {
                              if (!isTouchDevice) setActiveIndex(idx);
                            }}
                            onFocus={() => setActiveIndex(idx)}
                            onClick={() => {
                              onClose();
                              navigate(`/work/${project.slug}`);
                            }}
                            className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[44px] ${
                              active
                                ? 'bg-[#FF5500] text-[#090A0D]'
                                : 'text-[#F3F4F6] hover:bg-white/[0.05]'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {/* Compact mobile 16:10 thumbnail (`< md`, hidden on md+ where sticky right preview shows) */}
                              <div className="relative aspect-[16/10] w-12 shrink-0 overflow-hidden rounded-md border border-white/15 bg-[#080A0F] md:hidden">
                                {project.formFactor === 'iphone-3d' ? (
                                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#081214] to-[#090A0D] py-0.5">
                                    <img
                                      src={mobileThumb}
                                      alt=""
                                      className="h-full aspect-[390/844] rounded-[2px] object-cover object-top"
                                    />
                                  </div>
                                ) : (
                                  <img
                                    src={mobileThumb}
                                    alt=""
                                    className="h-full w-full object-cover object-top"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-[14px] font-semibold">
                                  {project.title}
                                </div>
                                <div
                                  className={`truncate font-mono-meta text-[12px] ${
                                    active ? 'text-white/85' : 'text-[#9CA3AF]'
                                  }`}
                                >
                                  {project.primaryStack.slice(0, 3).join(' · ')}
                                </div>
                              </div>
                            </div>
                            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Quick Actions (Always visible below the scrollable project list) */}
                <div className="px-4 py-3.5 sm:px-5">
                  <div className="mb-2 font-mono-meta text-[12px] text-[#9CA3AF]">
                    Quick Actions
                  </div>
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-1.5">
                    {[
                      { label: 'Home', path: '/' },
                      { label: 'All Projects', path: '/projects' },
                      { label: 'About & Stack', path: '/about' },
                    ].map((nav) => (
                      <button
                        key={nav.path}
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate(nav.path);
                        }}
                        className="flex min-h-[48px] items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F3F4F6] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[40px]"
                      >
                        <span>{nav.label}</span>
                        <span className="font-mono-meta text-[12px] text-[#9CA3AF]">
                          {nav.path}
                        </span>
                      </button>
                    ))}

                    <a
                      href={`mailto:${PROFILE_CONFIG.email}`}
                      onClick={onClose}
                      className="flex min-h-[48px] items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F3F4F6] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[40px]"
                    >
                      <Mail className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
                      <span>Open Mail</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopy('email', PROFILE_CONFIG.email)}
                      className="flex min-h-[48px] items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F3F4F6] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[40px]"
                    >
                      <span className="flex items-center gap-2">
                        {copiedField === 'email' ? (
                          <Check className="h-4 w-4 text-[#FF5500]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
                        )}
                        {copiedField === 'email' ? 'Copied email' : 'Copy email'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy('phone', PROFILE_CONFIG.phoneCopyValue)}
                      className="flex min-h-[48px] items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F3F4F6] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[40px]"
                    >
                      <span className="flex items-center gap-2">
                        {copiedField === 'phone' ? (
                          <Check className="h-4 w-4 text-[#FF5500]" aria-hidden="true" />
                        ) : (
                          <Phone className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
                        )}
                        {copiedField === 'phone' ? 'Copied phone' : 'Copy phone'}
                      </span>
                    </button>

                    <a
                      href={PROFILE_CONFIG.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onClose}
                      className="flex min-h-[48px] items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F3F4F6] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[40px]"
                    >
                      <span>LinkedIn</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
                    </a>

                    <a
                      href={PROFILE_CONFIG.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onClose}
                      className="flex min-h-[48px] items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F3F4F6] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[40px]"
                    >
                      <span>GitHub</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={toggleReducedMotion}
                      className="flex min-h-[48px] items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F3F4F6] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500] sm:min-h-[40px]"
                    >
                      <span className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
                        Reduced motion
                      </span>
                      <span className="font-mono-meta text-[12px] text-[#FF5500]">
                        {reducedMotion ? 'On' : 'Off'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right 5 Cols: Unified 16:10 Dark-Glass Live Preview or Clean Empty State */}
              <div className="hidden flex-col justify-between bg-[#0C0E13] p-5 md:col-span-5 md:flex">
                {highlightedProject ? (
                  <>
                    <div>
                      <div className="flex items-center justify-between font-mono-meta text-[12px] text-[#FF5500]">
                        <span>{highlightedProject.domain}</span>
                        <span>{highlightedProject.year}</span>
                      </div>

                      <h3 className="mt-1 font-display text-[20px] font-semibold tracking-[-0.005em] text-[#F3F4F6]">
                        {highlightedProject.title}
                      </h3>

                      <p className="mt-1.5 text-[13px] leading-relaxed text-[#D1D5DB]">
                        {highlightedProject.shortLine}
                      </p>

                      {/* Unified 16:10 Dark-Glass Inner Viewport (Zero Black Sidebars) */}
                      <div className="mt-3.5 relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#080A0F] ring-1 ring-inset ring-white/10">
                        {highlightedProject.formFactor === 'iphone-3d' ? (
                          <div className="flex h-full w-full items-center justify-center gap-2.5 bg-gradient-to-b from-[#081214] to-[#090A0D] px-4 py-2.5">
                            {MYSUMBER_SCREENS.map((src, idx) => (
                              <div
                                key={src}
                                className={`h-full aspect-[390/844] overflow-hidden rounded-[12px] border bg-[#12141A] p-0.5 shadow-lg ${
                                  idx === 1
                                    ? 'z-10 scale-105 border-teal-300/60'
                                    : 'scale-95 border-white/20 opacity-90'
                                }`}
                              >
                                <img
                                  src={src}
                                  alt={`${highlightedProject.title} mobile screen ${idx + 1}`}
                                  className="h-full w-full rounded-[9px] object-cover object-top"
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <img
                            src={highlightedProject.previewImage}
                            alt={highlightedProject.title}
                            className="h-full w-full object-cover object-top"
                          />
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {highlightedProject.primaryStack.map((t) => (
                          <span
                            key={t}
                            className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono-meta text-[12px] text-[#D1D5DB]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                      <a
                        href={highlightedProject.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono-meta text-[12px] text-[#9CA3AF] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
                      >
                        <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>GitHub Repo</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate(`/work/${highlightedProject.slug}`);
                        }}
                        className="inline-flex items-center gap-1 font-mono-meta text-[12px] font-semibold text-[#FF5500] hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5500]"
                      >
                        <span>Open Case Study</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 p-6 text-center">
                    <div className="font-mono-meta text-[12px] text-[#9CA3AF]">
                      NO MATCHING PROJECTS
                    </div>
                    <p className="mt-2 text-[14px] text-[#D1D5DB]">
                      Try clearing the filter or searching by tech stack.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
