import { useState } from 'react';
import { motion } from 'framer-motion';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { SPRING_HEAVY } from '../../lib/motion';
import { Curtain } from '../Curtain';
import { ProjectVideo } from '../ProjectVideo';
import { SceneStage } from '../SceneStage';
import { WideScene } from './WideScene';

const VIEWS = ['Walkthrough', 'Energy', 'Security'];
type Fix = 'idle' | 'waiting' | 'approved';

export function MonitorScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion } = useMotionPreference();
  const [view, setView] = useState(0);
  const [offDuty, setOffDuty] = useState(false);
  const [fix, setFix] = useState<Fix>('idle');

  const pictures = [project.images[0], project.images[0], project.images[1]];
  const caption = view ? pictures[view].caption : 'From energy to security (mock data)';

  return (
    <SceneStage project={project} index={index}>
      {({ isInView, hasArrived, viewTransitionName, copyColumn }) => (
        <WideScene
          hasArrived={hasArrived}
          viewTransitionName={viewTransitionName}
          copy={
            <div className="flex flex-col gap-8 lg:gap-10">
              {copyColumn}
              <div className="max-w-[420px]">
                <div className="flex items-center justify-between gap-4">
                  <p id="duty-label" className="text-[17px]">
                    Is anyone on duty?
                  </p>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!offDuty}
                    aria-labelledby="duty-label"
                    onClick={() => setOffDuty((v) => !v)}
                    className={`relative h-11 w-[104px] shrink-0 cursor-pointer rounded-full text-[15px] font-medium transition-colors duration-500 ${
                      offDuty ? 'bg-[#FF8A4C] text-[#0B1B36]' : 'bg-[#34D399] text-[#06241B]'
                    }`}
                  >
                    <motion.span
                      aria-hidden="true"
                      className="absolute top-1 left-1 h-9 w-9 rounded-full bg-[#0B1B36]"
                      initial={false}
                      animate={{ x: offDuty ? 60 : 0 }}
                      transition={reducedMotion ? { duration: 0 } : SPRING_HEAVY}
                    />
                    <span className={`block ${offDuty ? 'pr-9' : 'pl-9'}`}>{offDuty ? 'No' : 'Yes'}</span>
                  </button>
                </div>
                <div className="mt-5 h-3 overflow-hidden rounded-full bg-[#EEF4FF]/14" aria-hidden="true">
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
                <p className="mt-3 min-h-[3em] text-[16px] leading-[1.5] text-[#EEF4FF]/85" aria-live="polite">
                  {offDuty
                    ? 'Same problem, higher risk. Nobody is there to stop it.'
                    : 'A problem now gets its normal score.'}
                </p>
                <div className="mt-3 flex min-h-[44px] flex-wrap items-center gap-2" aria-live="polite">
                  {fix === 'idle' && (
                    <button
                      type="button"
                      onClick={() => setFix('waiting')}
                      className="press-tactile min-h-[44px] cursor-pointer rounded-full border border-[#EEF4FF]/35 px-4 text-[15px] hover:border-[#FF8A4C]"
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
                        className="press-tactile min-h-[44px] cursor-pointer rounded-full bg-[#EEF4FF] px-4 text-[15px] font-medium text-[#0B1B36]"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setFix('idle')}
                        className="press-tactile min-h-[44px] cursor-pointer rounded-full border border-[#EEF4FF]/35 px-4 text-[15px]"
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
                        className="press-tactile min-h-[44px] cursor-pointer rounded-full border border-[#EEF4FF]/35 px-4 text-[15px]"
                      >
                        Reset
                      </button>
                    </>
                  )}
                </div>
                <p className="mt-3 text-[14px] text-[#EEF4FF]/75">A small demo of the rules, not live data.</p>
              </div>
            </div>
          }
          screen={
            <Curtain
              active={view}
              className="h-full w-full"
              render={(i, onTop) =>
                i === 0 && project.video ? (
                  <ProjectVideo {...project.video} active={isInView && onTop} className="h-full w-full" />
                ) : (
                  <img
                    src={pictures[i].src}
                    alt={pictures[i].alt}
                    width={pictures[i].width}
                    height={pictures[i].height}
                    decoding="sync"
                    draggable={false}
                    className="block h-full w-full object-cover object-left-top"
                  />
                )
              }
            />
          }
          below={
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pr-5 sm:pr-8 lg:pr-12">
              <p className="text-[15px] text-[#EEF4FF]/85">{caption}</p>
              <div className="flex gap-1" role="group" aria-label="ConstructGuard screens">
                {VIEWS.map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={i === view}
                    onClick={() => setView(i)}
                    className={`press-tactile min-h-[44px] cursor-pointer rounded-full px-4 text-[15px] ${
                      i === view ? 'bg-[#EEF4FF] text-[#0B1B36]' : 'text-[#EEF4FF]/85 hover:bg-[#EEF4FF]/12'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          }
        />
      )}
    </SceneStage>
  );
}
