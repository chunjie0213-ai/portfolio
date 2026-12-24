import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { CHAT_REPLAY, type FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { SPRING_FOLLOW, SPRING_TACTILE } from '../../lib/motion';
import { Magnetic } from '../MotionPrimitives';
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
  return (
    <SceneStage project={project} index={index} isLightField>
      {({ isInView, hasArrived, viewTransitionName, copyColumn }) => (
        <ChatInner
          isInView={isInView}
          hasArrived={hasArrived}
          viewTransitionName={viewTransitionName}
          copyColumn={copyColumn}
        />
      )}
    </SceneStage>
  );
}

interface ChatInnerProps {
  isInView: boolean;
  hasArrived: boolean;
  viewTransitionName?: string;
  copyColumn: React.ReactNode;
}

function ChatInner({
  isInView,
  hasArrived,
  viewTransitionName,
  copyColumn,
}: ChatInnerProps) {
  const { reducedMotion } = useMotionPreference();
  const isInViewRef = useRef(isInView);
  isInViewRef.current = isInView;

  const [runId, setRunId] = useState(0);
  const [completedCount, setCompletedCount] = useState<number>(() =>
    reducedMotion ? STEPS.length : 0
  );
  const [activeCharCount, setActiveCharCount] = useState<number>(0);
  const [isThinking, setIsThinking] = useState(false);

  // Subtle spatial depth toward pointer (MotionValues + springs, zero per-frame setState)
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, SPRING_FOLLOW);
  const smoothY = useSpring(rawY, SPRING_FOLLOW);

  const userX = useTransform(smoothX, (v) => v * 1.15);
  const userY = useTransform(smoothY, (v) => v * 1.15);
  const botX = useTransform(smoothX, (v) => v * 0.65);
  const botY = useTransform(smoothY, (v) => v * 0.65);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawX.set(nx * 9);
    rawY.set(ny * 6);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  // Run honest replay once when scene arrives (or when Replay clicked), pausing automatically if tab hides
  useEffect(() => {
    if (reducedMotion) {
      setCompletedCount(STEPS.length);
      setActiveCharCount(0);
      setIsThinking(false);
      return;
    }

    if (!hasArrived && runId === 0) return;

    let cancelled = false;
    const timers: number[] = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const tick = () => {
          if (cancelled) return resolve();
          if (document.visibilityState !== 'visible' || !isInViewRef.current) {
            const retry = window.setTimeout(tick, 220);
            timers.push(retry);
            return;
          }
          resolve();
        };
        const id = window.setTimeout(tick, ms);
        timers.push(id);
      });

    const runSequence = async () => {
      setCompletedCount(0);
      setActiveCharCount(0);
      setIsThinking(false);

      for (let i = 0; i < STEPS.length; i++) {
        if (cancelled) return;
        const step = STEPS[i];

        if (step.role === 'bot') {
          setIsThinking(true);
          await wait(460);
          if (cancelled) return;
          setIsThinking(false);
        } else {
          await wait(i === 0 ? 180 : 420);
          if (cancelled) return;
        }

        const chunk = step.role === 'user' ? 2 : 5;
        const tickMs = step.role === 'user' ? 26 : 18;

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
  }, [hasArrived, runId, reducedMotion]);

  const handleReplay = useCallback(() => {
    setRunId((n) => n + 1);
  }, []);

  const activeStepIndex = completedCount < STEPS.length ? completedCount : -1;

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex min-h-[100svh] w-full items-center px-5 py-20 sm:px-8 lg:h-[100svh] lg:px-12 lg:py-16"
    >
      <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Editorial Copy */}
        <div className="lg:col-span-5 lg:pr-4">{copyColumn}</div>

        {/* Large Honest Chat Replay with directional pop-in & subtle pointer depth */}
        <div className="flex flex-col gap-5 lg:col-span-7" style={{ viewTransitionName }}>
          <div
            aria-live="off"
            className="flex min-h-[300px] flex-col justify-start gap-4 sm:gap-5 lg:min-h-[430px] lg:justify-center"
          >
            {STEPS.map((step, i) => {
              const isDone = i < completedCount;
              const isCurrent =
                i === activeStepIndex &&
                (activeCharCount > 0 || (isThinking && step.role === 'bot'));
              if (!isDone && !isCurrent) return null;

              const visibleText = isDone
                ? step.fullText
                : step.fullText.slice(0, activeCharCount);
              const isUser = step.role === 'user';

              return (
                <motion.div
                  key={`${runId}-${i}`}
                  style={{
                    x: reducedMotion ? 0 : isUser ? userX : botX,
                    y: reducedMotion ? 0 : isUser ? userY : botY,
                  }}
                  className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <motion.div
                    initial={
                      reducedMotion
                        ? false
                        : {
                            opacity: 0,
                            x: isUser ? 26 : -26,
                            y: 12,
                            scale: 0.91,
                          }
                    }
                    animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                    transition={reducedMotion ? { duration: 0.1 } : SPRING_TACTILE}
                    className={`max-w-[90%] rounded-[24px] px-5 py-4 sm:max-w-[82%] sm:px-6 sm:py-5 ${
                      isUser
                        ? 'origin-bottom-right rounded-br-[6px] bg-[#17171A] text-[#F6F3EE] shadow-[0_18px_36px_-18px_rgba(23,23,26,0.34)]'
                        : 'origin-bottom-left rounded-bl-[6px] border border-[#17171A]/10 bg-white text-[#17171A] shadow-[0_18px_40px_-18px_rgba(23,23,26,0.18)]'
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
                  </motion.div>
                </motion.div>
              );
            })}
          </div>

          {/* Honest Replay button */}
          <div className="flex items-center justify-start">
            <Magnetic strength={0.2}>
              <button
                type="button"
                onClick={handleReplay}
                className="press-tactile inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#17171A]/20 bg-white px-5 py-2.5 text-[15px] font-medium text-[#17171A] transition-colors duration-200 hover:border-[#17171A] hover:bg-[#17171A] hover:text-[#F6F3EE]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Replay</span>
              </button>
            </Magnetic>
          </div>
        </div>
      </div>
    </div>
  );
}
