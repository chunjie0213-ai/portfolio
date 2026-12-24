import { useCallback, useState } from 'react';
import { motion, type PanInfo } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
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
  restRotate: number;
  restX: number;
  restY: number;
}

const REST_SLOTS = [
  { rotate: -1.8, x: 0, y: 0, scale: 1 },
  { rotate: 5.5, x: 26, y: 14, scale: 0.95 },
  { rotate: -6.2, x: -24, y: 20, scale: 0.9 },
  { rotate: 3.4, x: 14, y: 30, scale: 0.86 },
];

export function PostcardsScene({ project, index }: { project: FeaturedProject; index: number }) {
  const { reducedMotion, isTouchDevice } = useMotionPreference();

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
            restRotate: -1.8,
            restX: 0,
            restY: 0,
          },
        ]
      : []),
    ...project.images.slice(1).map((img, i) => ({
      id: img.src,
      kind: 'image' as const,
      src: img.src,
      alt: img.alt,
      width: img.width,
      height: img.height,
      restRotate: REST_SLOTS[(i + 1) % REST_SLOTS.length].rotate,
      restX: REST_SLOTS[(i + 1) % REST_SLOTS.length].x,
      restY: REST_SLOTS[(i + 1) % REST_SLOTS.length].y,
    })),
  ];

  const [order, setOrder] = useState<string[]>(() => initialCards.map((c) => c.id));
  const [draggingId, setDraggingId] = useState<string | null>(null);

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

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      setDraggingId(null);
      const distance = Math.hypot(info.offset.x, info.offset.y);
      const velocity = Math.hypot(info.velocity.x, info.velocity.y);
      if (distance > 105 || velocity > 480) {
        cycleNext();
      }
    },
    [cycleNext]
  );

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
      {({ viewTransitionName, lookCloserLink, titleElement }) => (
        <div className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-x-clip px-5 pt-24 pb-10 sm:px-8 lg:px-12 lg:py-24">
          {/* Full-bleed night market backdrop, clipped cleanly inside scene bounds */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <img
              src="/projects/mylawatan-market.webp"
              alt=""
              width={1660}
              height={830}
              className="h-full w-full object-cover object-[62%_50%]"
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
            {/* Editorial Title + Line + Look closer */}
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

            {/* Draggable Postcard Deck */}
            <div className="flex flex-col items-center lg:col-span-7">
              <div
                tabIndex={0}
                role="region"
                aria-label="MYLawatan postcards. Drag or use arrow keys to cycle."
                onKeyDown={handleDeckKeyDown}
                style={{ viewTransitionName }}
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
                    const slot = REST_SLOTS[Math.min(stackPos, REST_SLOTS.length - 1)];

                    return (
                      <motion.div
                        key={card.id}
                        layout={!reducedMotion}
                        drag={isFront && !reducedMotion ? (isTouchDevice ? 'x' : true) : false}
                        dragSnapToOrigin
                        dragElastic={0.45}
                        dragMomentum={false}
                        onDragStart={() => setDraggingId(card.id)}
                        onDragEnd={handleDragEnd}
                        onClick={() => {
                          if (!isFront) bringToFront(card.id);
                        }}
                        animate={{
                          rotate: reducedMotion ? 0 : slot.rotate,
                          x: reducedMotion ? stackPos * 6 : slot.x,
                          y: reducedMotion ? stackPos * 6 : slot.y,
                          scale: slot.scale,
                          opacity: isFront ? 1 : 0.94 - stackPos * 0.08,
                        }}
                        whileHover={
                          isFront && !reducedMotion
                            ? { scale: 1.015, rotate: slot.rotate * 0.5 }
                            : undefined
                        }
                        whileDrag={{ scale: 1.04, cursor: 'grabbing' }}
                        transition={
                          reducedMotion
                            ? { duration: 0.15 }
                            : { type: 'spring', stiffness: 330, damping: 26 }
                        }
                        style={{
                          zIndex: order.length - stackPos,
                          touchAction: 'pan-y',
                        }}
                        className={`absolute inset-0 overflow-hidden rounded-[14px] bg-[#FFF4E3] p-2 shadow-[0_28px_60px_-18px_rgba(12,6,2,0.72)] sm:p-3 ${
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
                              className="pointer-events-none block h-full w-full object-cover"
                            />
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
              </div>

              {/* Quiet keyboard & touch controls (icon-only, >= 48x48px) */}
              <div className="mt-8 flex items-center gap-3">
                <button
                  type="button"
                  onClick={cyclePrev}
                  aria-label="Previous postcard"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#FFF4E3]/40 bg-[#2B170C]/80 text-[#FFF4E3] transition-transform duration-150 hover:scale-105 hover:border-[#FFC629] active:scale-95"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={cycleNext}
                  aria-label="Next postcard"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#FFF4E3]/40 bg-[#2B170C]/80 text-[#FFF4E3] transition-transform duration-150 hover:scale-105 hover:border-[#FFC629] active:scale-95"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </SceneStage>
  );
}
