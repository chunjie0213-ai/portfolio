import { useState } from 'react';
import { motion } from 'framer-motion';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { EASE_OUT, SPRING_HEAVY } from '../../lib/motion';
import { Curtain } from '../Curtain';
import { GlassSegmented } from '../GlassSegmented';
import { SceneStage } from '../SceneStage';

/** Energy (where duty multipliers live), then Security (where pending approvals live). */
const VIEWS = [
  { file: 'constructguard-energy.webp', label: 'Energy' },
  { file: 'constructguard-security.webp', label: 'Security' },
];
type Fix = 'idle' | 'waiting' | 'approved';

export function MonitorScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion } = useMotionPreference();
  const [view, setView] = useState(0);
  const [offDuty, setOffDuty] = useState(false);
  const [fix, setFix] = useState<Fix>('idle');

  const screens = VIEWS.map((v) => ({
    ...v,
    image: project.images.find((img) => img.src.endsWith(v.file)) ?? project.images[0],
  }));
  const activeScreen = screens[view] ?? screens[0];

  // Duty switch shows Energy (where on-duty/off-duty multipliers live)
  const toggleDuty = () => {
    setOffDuty((v) => !v);
    setView(0);
  };

  // Running a risky fix shows Security (where items say "Pending approval")
  const startFix = () => {
    setFix('waiting');
    setView(1);
  };

  return (
    <SceneStage project={project} index={index}>
      {({ hasArrived, viewTransitionName, copyColumn }) => (
        <div className="page-edge-left page-edge-right grid min-h-[100svh] w-full grid-cols-1 content-center items-center gap-8 pt-24 pb-10 lg:h-[100svh] lg:grid-cols-[minmax(0,4.5fr)_minmax(0,7.5fr)] lg:gap-12 lg:pt-22 lg:pb-8">
          {/* Left column on shared baseline grid: situation (duty) -> result (risk) -> action (fix) -> decision (approve) */}
          <div className="flex flex-col gap-7 lg:gap-8">
            {copyColumn}

            <div className="glass-panel glass-dark max-w-[440px] rounded-[22px] p-5">
              {/* 1. Situation: duty switch */}
              <div className="flex items-center justify-between gap-4">
                <p id="duty-label" className="text-[16px] font-medium text-[#F5F5F7]">
                  Is anyone on duty?
                </p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!offDuty}
                  aria-labelledby="duty-label"
                  onClick={toggleDuty}
                  className={`press-tactile relative h-11 w-[104px] shrink-0 cursor-pointer rounded-full border border-white/20 text-[15px] font-medium transition-colors duration-300 ${
                    offDuty ? 'bg-[#FF8A4C] text-[#1D1D1F]' : 'bg-[#34D399] text-[#06241B]'
                  }`}
                >
                  <motion.span
                    aria-hidden="true"
                    className="absolute top-1 left-1 h-9 w-9 rounded-full bg-[#1D1D1F] shadow-[0_3px_10px_rgba(0,0,0,0.35)]"
                    initial={false}
                    animate={{ x: offDuty ? 58 : 0 }}
                    transition={reducedMotion ? { duration: 0 } : SPRING_HEAVY}
                  />
                  <span className={`block ${offDuty ? 'pr-9' : 'pl-9'}`}>
                    {offDuty ? 'No' : 'Yes'}
                  </span>
                </button>
              </div>

              {/* 2. Result: risk bar & plain explanation */}
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#F5F5F7]/14" aria-hidden="true">
                <motion.div
                  className="h-full w-full origin-left rounded-full"
                  initial={false}
                  animate={{
                    scaleX: offDuty ? 0.92 : 0.42,
                    backgroundColor: offDuty ? '#FF8A4C' : '#34D399',
                  }}
                  transition={reducedMotion ? { duration: 0 } : SPRING_HEAVY}
                />
              </div>
              <p className="mt-3 min-h-[3em] text-[15px] leading-[1.48] text-[#F5F5F7]/90" aria-live="polite">
                {offDuty
                  ? 'Same problem, higher risk. Nobody is there to stop it.'
                  : 'A problem now gets its normal score.'}
              </p>

              {/* 3 & 4. Action (fix) -> Decision (approve / stop) */}
              <div className="mt-3 flex min-h-[44px] flex-wrap items-center gap-2" aria-live="polite">
                {fix === 'idle' && (
                  <button
                    type="button"
                    onClick={startFix}
                    className="glass-inset press-tactile min-h-[44px] cursor-pointer rounded-full px-4 text-[15px] font-medium text-[#F5F5F7] lg:min-h-[40px]"
                  >
                    Run a risky fix
                  </button>
                )}
                {fix === 'waiting' && (
                  <>
                    <span className="mr-1 text-[15px] text-[#FF8A4C]">It waits for you.</span>
                    <button
                      type="button"
                      onClick={() => setFix('approved')}
                      className="press-tactile min-h-[44px] cursor-pointer rounded-full bg-[#F5F5F7] px-4 text-[15px] font-medium text-[#1D1D1F] lg:min-h-[40px]"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setFix('idle')}
                      className="glass-inset press-tactile min-h-[44px] cursor-pointer rounded-full px-4 text-[15px] text-[#F5F5F7] lg:min-h-[40px]"
                    >
                      Stop it
                    </button>
                  </>
                )}
                {fix === 'approved' && (
                  <>
                    <span className="mr-1 text-[15px] text-[#6EE7B7]">Approved by a person.</span>
                    <button
                      type="button"
                      onClick={() => setFix('idle')}
                      className="glass-inset press-tactile min-h-[44px] cursor-pointer rounded-full px-4 text-[15px] text-[#F5F5F7] lg:min-h-[40px]"
                    >
                      Reset
                    </button>
                  </>
                )}
              </div>

              <p className="mt-3 text-[13px] text-[#F5F5F7]/78">
                A small demo of the rules, not live data.
              </p>
            </div>
          </div>

          {/* Right column: whole 16:10 screenshot + glass Energy/Security segmented control flush to right margin */}
          <motion.div
            initial={reducedMotion ? false : { y: 20 }}
            animate={hasArrived || reducedMotion ? { y: 0 } : { y: 20 }}
            transition={{ duration: 0.68, ease: EASE_OUT }}
            className="flex w-full flex-col items-end"
          >
            <div
              style={{ viewTransitionName }}
              className="relative aspect-[16/10] w-full max-w-[min(100%,calc(62svh*1.6))] overflow-hidden rounded-[20px] bg-[#1D1D1F] shadow-[0_38px_80px_-30px_rgba(0,0,0,0.78)]"
            >
              <Curtain
                active={view}
                axis="x"
                className="h-full w-full"
                render={(i) => {
                  const s = screens[i] ?? screens[0];
                  return (
                    <img
                      src={s.image.src}
                      alt={s.image.alt}
                      width={s.image.width}
                      height={s.image.height}
                      decoding="sync"
                      draggable={false}
                      className="block h-full w-full object-contain object-center bg-[#1D1D1F]"
                    />
                  );
                }}
              />
            </div>

            <div className="mt-4 flex w-full max-w-[min(100%,calc(62svh*1.6))] flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <p className="text-[15px] text-[#F5F5F7]/88">{activeScreen.image.caption}</p>
              <GlassSegmented
                id="constructguard-screens"
                label="ConstructGuard screens"
                options={screens.map((s) => s.label)}
                activeIndex={view}
                onChange={setView}
                dark
                activeTextColor="#1D1D1F"
                inactiveTextColor="#F5F5F7"
              />
            </div>
          </motion.div>
        </div>
      )}
    </SceneStage>
  );
}
