import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { CHAT_REPLAY, type FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { SceneStage } from '../SceneStage';

interface ReplayStep {
  pairIndex: number;
  role: 'user' | 'bot';
  fullText: string;
  confidence?: number;
}

const STEPS: ReplayStep[] = CHAT_REPLAY.flatMap((pair, pairIndex) => [
  { pairIndex, role: 'user', fullText: pair.question },
  { pairIndex, role: 'bot', fullText: pair.answer, confidence: pair.confidence },
]);

export function ChatScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion } = useMotionPreference();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [runId, setRunId] = useState(0);

  // Number of fully visible messages + character count in the active message
  const [completedCount, setCompletedCount] = useState<number>(() =>
    reducedMotion ? STEPS.length : 0
  );
  const [activeCharCount, setActiveCharCount] = useState<number>(0);
  const [isThinking, setIsThinking] = useState(false);

  // Start replay automatically once when the scene scrolls into view
  useEffect(() => {
    if (reducedMotion) {
      setCompletedCount(STEPS.length);
      setActiveCharCount(0);
      setIsThinking(false);
      return;
    }

    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  // Honest step-by-step replay sequencer
  useEffect(() => {
    if (!hasEntered && runId === 0) return;

    let cancelled = false;
    const timers: number[] = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const runSequence = async () => {
      if (reducedMotion) {
        setCompletedCount(STEPS.length);
        setActiveCharCount(0);
        setIsThinking(false);
        return;
      }

      setCompletedCount(0);
      setActiveCharCount(0);
      setIsThinking(false);

      for (let i = 0; i < STEPS.length; i++) {
        if (cancelled) return;
        const step = STEPS[i];

        if (step.role === 'bot') {
          setIsThinking(true);
          await wait(520);
          if (cancelled) return;
          setIsThinking(false);
        } else {
          await wait(i === 0 ? 220 : 480);
          if (cancelled) return;
        }

        // Type out in crisp readable chunks so a full 2-turn conversation plays in ~6s
        const chunk = step.role === 'user' ? 2 : 4;
        const tickMs = step.role === 'user' ? 30 : 22;

        for (let c = chunk; c <= step.fullText.length + chunk; c += chunk) {
          if (cancelled) return;
          setActiveCharCount(Math.min(c, step.fullText.length));
          await wait(tickMs);
        }

        if (cancelled) return;
        setCompletedCount(i + 1);
        setActiveCharCount(0);
      }
    };

    runSequence();

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [hasEntered, runId, reducedMotion]);

  const handleReplay = useCallback(() => {
    setHasEntered(true);
    setRunId((n) => n + 1);
  }, []);

  const activeStepIndex = completedCount < STEPS.length ? completedCount : -1;

  return (
    <SceneStage project={project} index={index} isLightField>
      {({ viewTransitionName, lookCloserLink, titleElement }) => (
        <div
          ref={stageRef}
          className="relative flex min-h-[100svh] w-full items-center px-5 py-24 sm:px-8 lg:px-12"
        >
          <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Editorial Copy */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              {titleElement}
              <p
                className="max-w-[34ch] text-[18px] leading-[1.45] sm:text-[21px]"
                style={{ color: project.color.ink }}
              >
                {project.line}
              </p>
              <div className="pt-1">{lookCloserLink}</div>
            </div>

            {/* Large Honest Chat Replay Stage */}
            <div className="flex flex-col gap-5 lg:col-span-7" style={{ viewTransitionName }}>
              <div
                aria-live="off"
                className="flex min-h-[300px] flex-col justify-start gap-4 sm:gap-5 lg:min-h-[430px] lg:justify-center"
              >
                {STEPS.map((step, i) => {
                  const isDone = i < completedCount;
                  const isCurrent = i === activeStepIndex && (activeCharCount > 0 || (isThinking && step.role === 'bot'));
                  if (!isDone && !isCurrent) return null;

                  const visibleText = isDone ? step.fullText : step.fullText.slice(0, activeCharCount);
                  const isUser = step.role === 'user';

                  return (
                    <motion.div
                      key={`${runId}-${i}`}
                      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reducedMotion
                          ? { duration: 0.1 }
                          : { type: 'spring', stiffness: 360, damping: 28 }
                      }
                      className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[90%] rounded-[24px] px-5 py-4 sm:max-w-[82%] sm:px-6 sm:py-5 ${
                          isUser
                            ? 'rounded-br-[6px] bg-[#17171A] text-[#F6F3EE]'
                            : 'rounded-bl-[6px] border border-[#17171A]/10 bg-white text-[#17171A] shadow-[0_16px_38px_-18px_rgba(23,23,26,0.16)]'
                        }`}
                      >
                        {isCurrent && isThinking && step.role === 'bot' ? (
                          <div className="flex h-7 items-center gap-1.5 px-1" aria-label="Typing">
                            <span className="chat-dot h-2 w-2 rounded-full bg-[#2F7D55]" />
                            <span className="chat-dot chat-dot-2 h-2 w-2 rounded-full bg-[#2F7D55]" />
                            <span className="chat-dot chat-dot-3 h-2 w-2 rounded-full bg-[#2F7D55]" />
                          </div>
                        ) : (
                          <>
                            <p className="text-[16px] leading-[1.52] sm:text-[18px]">
                              {visibleText}
                            </p>
                            {isDone && step.confidence !== undefined && (
                              <p className="tabular-nums mt-2.5 text-[13px] font-medium text-[#2F7D55]">
                                {step.confidence}% confident
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Honest Replay button — never pretends to be a live model */}
              <div className="flex items-center justify-start">
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#17171A]/20 bg-white px-5 py-2.5 text-[15px] font-medium text-[#17171A] transition-colors duration-150 hover:border-[#17171A] hover:bg-[#17171A] hover:text-[#F6F3EE] active:scale-[0.98]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Replay</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </SceneStage>
  );
}
