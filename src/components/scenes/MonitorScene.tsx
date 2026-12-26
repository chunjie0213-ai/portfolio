import { useState } from 'react';
import { motion } from 'framer-motion';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { EASE_OUT, SPRING_HEAVY } from '../../lib/motion';
import { Curtain } from '../Curtain';
import { GlassSegmented } from '../GlassSegmented';
import { SceneStage } from '../SceneStage';
import { SiteWorld } from '../worlds/SiteWorld';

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
      {({ isInView, hasArrived, viewTransitionName, copyColumn }) => (
        <div className="relative [--clear:100%] [--shot:50svh] lg:[--clear:calc(48.5vw-max(3rem,(100vw-1560px)/2))] short:[--shot:46svh] page-edge-left page-edge-right grid min-h-[100svh] w-full grid-cols-1 content-center items-center gap-8 pt-24 pb-[62vw] sm:pb-[52vw] lg:h-[100svh] lg:grid-cols-[minmax(0,4.5fr)_minmax(0,7.5fr)] lg:gap-12 lg:pt-22 lg:pb-[13vw]">
          {/* Nobody on duty: dusk falls and the lights stay on, which is the wasted energy */}
          <SiteWorld active={isInView} still={reducedMotion} offDuty={offDuty} />
          {/* Left column on shared baseline grid: situation (duty) -> result (risk) -> action (fix) -> decision (approve) */}
          <div className="flex flex-col gap-6 short:gap-3">
            {copyColumn}

            <div className="glass-panel max-w-[440px] rounded-[22px] p-5 short:px-5 short:py-3">
              {/* 1. Situation: duty switch */}
              <div className="flex items-center justify-between gap-4">
                <p id="duty-label" className="text-[16px] font-medium">
                  Is anyone on duty?
                </p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!offDuty}
                  aria-labelledby="duty-label"
                  onClick={toggleDuty}
                  className="press-tactile inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px] text-[#515154]"
                >
                  <span>{offDuty ? 'No' : 'Yes'}</span>
                  <span
                    aria-hidden="true"
                    className={`relative h-[31px] w-[51px] rounded-full transition-colors duration-300 ${
                      offDuty ? 'bg-[#D8D8DD]' : 'bg-[#34B65A]'
                    }`}
                  >
                    <motion.span
                      className="absolute top-[2px] left-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.16)]"
                      initial={false}
                      animate={{ x: offDuty ? 0 : 20 }}
                      transition={reducedMotion ? { duration: 0 } : SPRING_HEAVY}
                    />
                  </span>
                </button>
              </div>

              {/* 2. Result: risk bar & plain explanation */}
              <div className="mt-4 h-2 short:mt-2 overflow-hidden rounded-full bg-[#1D1D1F]/8" aria-hidden="true">
                <motion.div
                  className="h-full w-full origin-left rounded-full"
                  initial={false}
                  animate={{
                    scaleX: offDuty ? 0.92 : 0.42,
                    backgroundColor: offDuty ? '#D9682B' : '#34B65A',
                  }}
                  transition={reducedMotion ? { duration: 0 } : SPRING_HEAVY}
                />
              </div>
              <p className="mt-2.5 min-h-[3em] short:mt-2 short:min-h-0 text-[15px] leading-[1.48] text-[#515154]" aria-live="polite">
                {offDuty
                  ? 'Same problem, higher risk. Nobody is there to stop it.'
                  : 'A problem now gets its normal score.'}
              </p>

              {/* 3 & 4. Action (fix) -> Decision (approve / stop) */}
              <div className="mt-3 short:mt-2 flex min-h-[44px] flex-wrap items-center gap-2" aria-live="polite">
                {fix === 'idle' && (
                  <button
                    type="button"
                    onClick={startFix}
                    className="glass-inset press-tactile min-h-[44px] cursor-pointer rounded-full px-4 text-[15px] font-medium text-[#1D1D1F] lg:min-h-[40px]"
                  >
                    Run a risky fix
                  </button>
                )}
                {fix === 'waiting' && (
                  <>
                    <span className="mr-1 text-[15px] text-[#B04A12]">It waits for you.</span>
                    <button
                      type="button"
                      onClick={() => setFix('approved')}
                      className="press-tactile min-h-[44px] cursor-pointer rounded-full bg-[#1D1D1F] px-4 text-[15px] font-medium text-white lg:min-h-[40px]"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setFix('idle')}
                      className="glass-inset press-tactile min-h-[44px] cursor-pointer rounded-full px-4 text-[15px] text-[#1D1D1F] lg:min-h-[40px]"
                    >
                      Stop it
                    </button>
                  </>
                )}
                {fix === 'approved' && (
                  <>
                    <span className="mr-1 text-[15px] text-[#1E7A48]">Approved by a person.</span>
                    <button
                      type="button"
                      onClick={() => setFix('idle')}
                      className="glass-inset press-tactile min-h-[44px] cursor-pointer rounded-full px-4 text-[15px] text-[#1D1D1F] lg:min-h-[40px]"
                    >
                      Reset
                    </button>
                  </>
                )}
              </div>

              <p className="mt-3 text-[13px] short:mt-2 text-[#515154]">
                A small demo of the rules, not live data.
              </p>
            </div>
          </div>

          {/* The picture stops short of the crane (--clear), so the crane is always seen whole */}
          {/* Right column: whole 16:10 screenshot + glass Energy/Security segmented control flush to right margin */}
          <motion.div
            initial={reducedMotion ? false : { y: 20 }}
            animate={hasArrived || reducedMotion ? { y: 0 } : { y: 20 }}
            transition={{ duration: 0.68, ease: EASE_OUT }}
            className="flex w-full flex-col items-end"
          >
            <div
              style={{ viewTransitionName }}
              className="relative aspect-[16/10] w-full max-w-[min(100%,calc(var(--shot)*1.6),var(--clear))] overflow-hidden rounded-[20px] bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_16px_40px_-28px_rgba(0,0,0,0.22)]"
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
                      className="block h-full w-full object-contain object-center"
                    />
                  );
                }}
              />
            </div>

            <div className="mt-4 flex w-full max-w-[min(100%,calc(var(--shot)*1.6),var(--clear))] flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <p className="text-[15px] text-[#515154]">{activeScreen.image.caption}</p>
              <GlassSegmented
                id="constructguard-screens"
                label="ConstructGuard screens"
                options={screens.map((s) => s.label)}
                activeIndex={view}
                onChange={setView}
              />
            </div>
          </motion.div>
        </div>
      )}
    </SceneStage>
  );
}
