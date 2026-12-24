import { useCallback, useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, type PanInfo } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { SPRING_FOLLOW, SPRING_HEAVY, useTabVisible } from '../../lib/motion';
import { Magnetic } from '../MotionPrimitives';
import { ProjectVideo } from '../ProjectVideo';
import { SceneStage } from '../SceneStage';

interface PostcardItem {
  id: string;
  kind: 'video' | 'image';
  src: string;
  poster?: string;
  alt: string;
  width: number;
  height: number;
}

const REST_SLOTS = [
  { rotate: -1.8, x: 0, y: 0, scale: 1 },
  { rotate: 5.2, x: 24, y: 14, scale: 0.95 },
  { rotate: -5.8, x: -22, y: 22, scale: 0.9 },
  { rotate: 3.2, x: 14, y: 30, scale: 0.86 },
];

export function PostcardsScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion, isTouchDevice } = useMotionPreference();
  const tabVisible = useTabVisible();

  const initialCards: PostcardItem[] = [
    ...(project.video
      ? [
          {
            id: 'video',
            kind: 'video' as const,
            src: project.video.src,
            poster: project.video.poster,
            alt: project.video.alt,
            width: 2000,
            height: 1250,
          },
        ]
      : []),
    ...project.images
      .filter((img) => img.src !== project.cover)
      .slice(0, 4)
      .map((img) => ({
        id: img.src,
        kind: 'image' as const,
        src: img.src,
        alt: img.alt,
        width: img.width,
        height: img.height,
      })),
  ];

  const [order, setOrder] = useState<string[]>(() => initialCards.map((c) => c.id));
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [slidingOutId, setSlidingOutId] = useState<string | null>(null);
  const [deckHovered, setDeckHovered] = useState(false);
  const [deckFocused, setDeckFocused] = useState(false);

  // Pointer-driven deck tilt & lantern street depth parallax (MotionValues + springs, zero re-renders)
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const rawBgX = useMotionValue(0);
  const rawBgY = useMotionValue(0);

  const deckRotateX = useSpring(rawTiltX, SPRING_FOLLOW);
  const deckRotateY = useSpring(rawTiltY, SPRING_FOLLOW);
  const bgX = useSpring(rawBgX, SPRING_FOLLOW);
  const bgY = useSpring(rawBgY, SPRING_FOLLOW);

  const cycleNext = useCallback(() => {
    setOrder((prev) => [...prev.slice(1), prev[0]]);
  }, []);

  const cyclePrev = useCallback(() => {
    setOrder((prev) => [prev[prev.length - 1], ...prev.slice(0, -1)]);
  }, []);

  const bringToFront = useCallback((id: string) => {
    setOrder((prev) => {
      const idx = prev.indexOf(id);
      if (idx <= 0) return prev;
      return [...prev.slice(idx), ...prev.slice(0, idx)];
    });
  }, []);

  // Choreographed tuck-behind slide transition for the automatic 4s shuffle
  const shuffleFrontBehind = useCallback(() => {
    setOrder((prev) => {
      const frontId = prev[0];
      if (!frontId) return prev;
      setSlidingOutId(frontId);
      window.setTimeout(() => {
        setOrder((curr) => (curr[0] === frontId ? [...curr.slice(1), curr[0]] : curr));
        setSlidingOutId(null);
      }, 360);
      return prev;
    });
  }, []);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      setDraggingId(null);
      const distance = Math.hypot(info.offset.x, info.offset.y);
      const velocity = Math.hypot(info.velocity.x, info.velocity.y);
      if (distance > 100 || velocity > 460) {
        cycleNext();
      }
    },
    [cycleNext]
  );

  const handleScenePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawTiltY.set(nx * 7.5);
    rawTiltX.set(-ny * 5.5);
    rawBgX.set(-nx * 18);
    rawBgY.set(-ny * 10);
  };

  const handleScenePointerLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
    rawBgX.set(0);
    rawBgY.set(0);
  };

  const handleDeckKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      cycleNext();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      cyclePrev();
    }
  };

  const cardById = new Map(initialCards.map((c) => [c.id, c]));

  return (
    <SceneStage project={project} index={index}>
      {({ isInView, hasArrived, viewTransitionName, copyColumn }) => (
        <PostcardsInner
          project={project}
          isInView={isInView}
          hasArrived={hasArrived}
          tabVisible={tabVisible}
          reducedMotion={reducedMotion}
          isTouchDevice={isTouchDevice}
          deckHovered={deckHovered}
          deckFocused={deckFocused}
          draggingId={draggingId}
          slidingOutId={slidingOutId}
          order={order}
          cardById={cardById}
          deckRotateX={deckRotateX}
          deckRotateY={deckRotateY}
          bgX={bgX}
          bgY={bgY}
          viewTransitionName={viewTransitionName}
          copyColumn={copyColumn}
          onShuffle={shuffleFrontBehind}
          onCycleNext={cycleNext}
          onCyclePrev={cyclePrev}
          onBringToFront={bringToFront}
          onDragStart={setDraggingId}
          onDragEnd={handleDragEnd}
          onDeckHover={setDeckHovered}
          onDeckFocus={setDeckFocused}
          onDeckKeyDown={handleDeckKeyDown}
          onPointerMove={handleScenePointerMove}
          onPointerLeave={handleScenePointerLeave}
        />
      )}
    </SceneStage>
  );
}

interface PostcardsInnerProps {
  project: FeaturedProject;
  isInView: boolean;
  hasArrived: boolean;
  tabVisible: boolean;
  reducedMotion: boolean;
  isTouchDevice: boolean;
  deckHovered: boolean;
  deckFocused: boolean;
  draggingId: string | null;
  slidingOutId: string | null;
  order: string[];
  cardById: Map<string, PostcardItem>;
  deckRotateX: ReturnType<typeof useSpring>;
  deckRotateY: ReturnType<typeof useSpring>;
  bgX: ReturnType<typeof useSpring>;
  bgY: ReturnType<typeof useSpring>;
  viewTransitionName?: string;
  copyColumn: React.ReactNode;
  onShuffle: () => void;
  onCycleNext: () => void;
  onCyclePrev: () => void;
  onBringToFront: (id: string) => void;
  onDragStart: (id: string) => void;
  onDragEnd: (e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
  onDeckHover: (v: boolean) => void;
  onDeckFocus: (v: boolean) => void;
  onDeckKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerLeave: () => void;
}

function PostcardsInner({
  project,
  isInView,
  hasArrived,
  tabVisible,
  reducedMotion,
  isTouchDevice,
  deckHovered,
  deckFocused,
  draggingId,
  slidingOutId,
  order,
  cardById,
  deckRotateX,
  deckRotateY,
  bgX,
  bgY,
  viewTransitionName,
  copyColumn,
  onShuffle,
  onCycleNext,
  onCyclePrev,
  onBringToFront,
  onDragStart,
  onDragEnd,
  onDeckHover,
  onDeckFocus,
  onDeckKeyDown,
  onPointerMove,
  onPointerLeave,
}: PostcardsInnerProps) {
  // Auto-shuffle every 4s ONLY while scene is on screen, tab is visible, and user is not hovering/focusing/dragging
  useEffect(() => {
    if (reducedMotion || !isInView || !tabVisible || deckHovered || deckFocused || draggingId) {
      return;
    }
    const id = window.setInterval(onShuffle, 4000);
    return () => window.clearInterval(id);
  }, [reducedMotion, isInView, tabVisible, deckHovered, deckFocused, draggingId, onShuffle]);

  return (
    <div
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-x-clip px-5 pt-20 pb-8 sm:px-8 lg:h-[100svh] lg:px-12 lg:py-16"
    >
      {/* Full-bleed lantern night-market street with subtle pointer parallax depth */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.img
          src="/projects/mylawatan-market.webp"
          alt=""
          width={1660}
          height={830}
          style={{
            x: reducedMotion ? 0 : bgX,
            y: reducedMotion ? 0 : bgY,
          }}
          className="h-full w-full scale-[1.06] object-cover object-[62%_50%] will-change-transform"
        />
      </div>

      {/* Darker behind the words, lighter where the lanterns are */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(102deg, rgba(43,23,12,0.94) 0%, rgba(43,23,12,0.78) 38%, rgba(43,23,12,0.18) 74%, rgba(43,23,12,0.3) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(43,23,12,0.82) 0%, rgba(43,23,12,0) 20%, rgba(43,23,12,0) 76%, rgba(43,23,12,0.84) 100%)',
        }}
      />

      <div className="relative z-10 mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
        {/* Editorial Copy */}
        <div className="lg:col-span-5 lg:pr-4">{copyColumn}</div>

        {/* Dealt & Pointer-Tilted Postcard Deck */}
        <div
          className="flex flex-col items-center lg:col-span-7"
          style={{ perspective: '1300px' }}
        >
          <motion.div
            tabIndex={0}
            role="region"
            aria-label="MYLawatan postcards. Hover pauses shuffle; drag or use arrow keys to cycle."
            onKeyDown={onDeckKeyDown}
            onPointerEnter={() => onDeckHover(true)}
            onPointerLeave={() => onDeckHover(false)}
            onFocus={() => onDeckFocus(true)}
            onBlur={() => onDeckFocus(false)}
            style={{
              viewTransitionName,
              rotateX: reducedMotion ? 0 : deckRotateX,
              rotateY: reducedMotion ? 0 : deckRotateY,
              transformStyle: 'preserve-3d',
            }}
            className="relative aspect-[16/10] w-full max-w-[660px] select-none rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#FFC629]"
          >
            {order
              .slice()
              .reverse()
              .map((id) => {
                const card = cardById.get(id);
                if (!card) return null;
                const stackPos = order.indexOf(id); // 0 = front
                const isFront = stackPos === 0;
                const isSlidingOut = slidingOutId === card.id;
                const slot = REST_SLOTS[Math.min(stackPos, REST_SLOTS.length - 1)];

                // Dealt onto the table one after another on arrival (back card first -> front card last)
                const dealOrder = order.length - 1 - stackPos;
                const dealtTarget = isSlidingOut
                  ? {
                      x: 195,
                      y: -26,
                      rotate: 12,
                      scale: 0.94,
                      opacity: 0.85,
                    }
                  : {
                      rotate: reducedMotion ? 0 : slot.rotate,
                      x: reducedMotion ? stackPos * 6 : slot.x,
                      y: reducedMotion ? stackPos * 6 : slot.y,
                      scale: slot.scale,
                      opacity: isFront ? 1 : 0.94 - stackPos * 0.08,
                    };

                return (
                  <motion.div
                    key={card.id}
                    drag={isFront && !reducedMotion ? (isTouchDevice ? 'x' : true) : false}
                    dragSnapToOrigin
                    dragElastic={0.42}
                    dragMomentum={false}
                    onDragStart={() => onDragStart(card.id)}
                    onDragEnd={onDragEnd}
                    onClick={() => {
                      if (!isFront) onBringToFront(card.id);
                    }}
                    initial={
                      reducedMotion
                        ? false
                        : {
                            opacity: 0,
                            x: 130 + dealOrder * 20,
                            y: -75 - dealOrder * 12,
                            rotate: 16 - dealOrder * 4,
                            scale: 0.88,
                          }
                    }
                    animate={
                      hasArrived
                        ? dealtTarget
                        : {
                            opacity: 0,
                            x: 130,
                            y: -75,
                            rotate: 14,
                            scale: 0.88,
                          }
                    }
                    whileHover={
                      isFront && !reducedMotion
                        ? { scale: 1.015, rotate: slot.rotate * 0.45 }
                        : undefined
                    }
                    whileDrag={{ scale: 1.035, cursor: 'grabbing' }}
                    transition={
                      reducedMotion
                        ? { duration: 0.14 }
                        : {
                            ...SPRING_HEAVY,
                            delay: isSlidingOut || draggingId ? 0 : dealOrder * 0.09,
                          }
                    }
                    style={{
                      zIndex: order.length - stackPos,
                      touchAction: 'pan-y',
                    }}
                    className={`absolute inset-0 overflow-hidden rounded-[14px] bg-[#FFF4E3] p-2 shadow-[0_30px_68px_-18px_rgba(10,5,1,0.78)] sm:p-3 ${
                      isFront ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                    }`}
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[8px] bg-[#2B170C]">
                      {card.kind === 'video' ? (
                        <ProjectVideo
                          src={card.src}
                          poster={card.poster ?? project.cover}
                          alt={card.alt}
                          active={isFront && draggingId !== card.id}
                          className="h-full w-full"
                        />
                      ) : (
                        <img
                          src={card.src}
                          alt={card.alt}
                          width={card.width}
                          height={card.height}
                          draggable={false}
                          style={{
                            objectPosition:
                              card.width / card.height > 1.7 ? 'left top' : 'center top',
                          }}
                          className={`pointer-events-none block h-full w-full object-cover ${
                            card.width / card.height > 1.7 ? 'object-left-top' : 'object-top'
                          }`}
                        />
                      )}
                    </div>
                  </motion.div>
                );
              })}
          </motion.div>

          {/* Quiet keyboard & touch controls (icon-only, >= 48x48px) */}
          <div className="mt-8 flex items-center gap-3">
            <Magnetic strength={0.2}>
              <button
                type="button"
                onClick={onCyclePrev}
                aria-label="Previous postcard"
                className="press-tactile inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#FFF4E3]/40 bg-[#2B170C]/80 text-[#FFF4E3] transition-colors duration-150 hover:border-[#FFC629]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            </Magnetic>
            <Magnetic strength={0.2}>
              <button
                type="button"
                onClick={onCycleNext}
                aria-label="Next postcard"
                className="press-tactile inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#FFF4E3]/40 bg-[#2B170C]/80 text-[#FFF4E3] transition-colors duration-150 hover:border-[#FFC629]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </Magnetic>
          </div>
        </div>
      </div>
    </div>
  );
}
