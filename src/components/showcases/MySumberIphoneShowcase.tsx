import { useEffect, useRef } from 'react';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';

interface MySumberIphoneShowcaseProps {
  /** Controls active video playback when mounted inside the unified Case Study slider */
  isActive?: boolean;
}

const WEBKIT_PLAYSINLINE = { 'webkit-playsinline': 'true' } as Record<string, string>;

/**
 * Unified 16:10 mySumber 3D Floating iPhone Stage:
 * - Desktop (`sm+`): 3-phone 3D perspective showcase with live center Flutter video
 *   flanked by Customer Home and Smart Meter Inventory iPhones.
 * - Mobile (`< sm`): Dedicated crisp single centered hero iPhone playing the live Flutter
 *   demo video so controls and typography remain legible on narrow screens.
 */
export function MySumberIphoneShowcase({ isActive = true }: MySumberIphoneShowcaseProps) {
  const { reducedMotion } = useMotionPreference();
  const desktopVideoRef = useRef<HTMLVideoElement | null>(null);
  const mobileVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const videos = [desktopVideoRef.current, mobileVideoRef.current].filter(
      (v): v is HTMLVideoElement => Boolean(v)
    );
    if (videos.length === 0 || reducedMotion) return;

    if (!isActive) {
      videos.forEach((v) => v.pause());
      return;
    }

    videos.forEach((v) => {
      v.currentTime = 0;
    });

    const observers = videos.map((video) => {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        },
        { threshold: 0.2 }
      );
      obs.observe(video);
      return obs;
    });

    return () => {
      observers.forEach((obs) => obs.disconnect());
    };
  }, [reducedMotion, isActive]);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#081214] via-[#090D12] to-[#07090D] px-4 py-3 sm:px-8 sm:py-7">
      {/* Subtle overhead ambient stage spotlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[520px] -translate-x-1/2 rounded-full bg-teal-500/14 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-80 rounded-full bg-indigo-500/14 blur-3xl"
      />

      {/* MOBILE (`< sm`): Single high-clarity centered hero iPhone with authentic proportions */}
      <div className="relative z-10 flex h-full w-full items-center justify-center sm:hidden">
        <div className="relative flex h-[90%] aspect-[390/844] shrink-0 rounded-[16px] border-[2px] border-teal-300/60 bg-[#12141A] p-[4px] shadow-[0_20px_52px_rgba(20,184,166,0.34)]">
          <div className="relative h-full w-full overflow-hidden rounded-[12px] bg-[#F3F4F6]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1 left-1/2 z-20 flex h-2 w-8 -translate-x-1/2 items-center justify-end rounded-full bg-black/90 px-1"
            >
              <span className="h-[3px] w-[3px] rounded-full bg-teal-400/80" />
            </div>
            {!reducedMotion ? (
              <video
                ref={mobileVideoRef}
                src="/demos/mysumber.mp4"
                poster="/projects/mysumber-admin.webp"
                autoPlay
                loop
                muted
                playsInline
                {...WEBKIT_PLAYSINLINE}
                preload="metadata"
                className="h-full w-full object-cover object-top select-none"
              />
            ) : (
              <img
                src="/projects/mysumber-admin.webp"
                alt="mySumber Flutter Admin Dashboard Screen"
                className="h-full w-full object-cover object-top select-none"
              />
            )}
          </div>
        </div>
      </div>

      {/* DESKTOP (`sm+`): Strictly height-locked 3D iPhone trio inside 16:10 stage */}
      <div
        className="relative z-10 hidden h-full w-full max-w-[960px] items-center justify-center gap-7 sm:flex md:gap-10"
        style={{ perspective: '1400px' }}
      >
        {/* Left iPhone: Real Flutter Customer Home */}
        <div
          className="h-[78%] shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: 'rotateY(12deg) translateY(8px)' }}
        >
          <div className="h-full aspect-[390/844] rounded-[34px] border-[2.5px] border-white/22 bg-[#12141A] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
            <div className="relative h-full w-full overflow-hidden rounded-[26px] bg-[#F3F4F6]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-1/2 z-20 flex h-3.5 w-16 -translate-x-1/2 items-center justify-end rounded-full bg-black/90 px-1.5"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400/80" />
              </div>
              <img
                src="/projects/mysumber-customer.webp"
                alt="mySumber Flutter Customer Home Screen"
                loading="eager"
                decoding="sync"
                className="h-full w-full object-cover object-top select-none"
              />
            </div>
          </div>
        </div>

        {/* Center Hero iPhone: Auto-Playing Real Flutter App Demo Video */}
        <div
          className="z-30 h-[88%] shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: 'translateY(-4px)' }}
        >
          <div className="h-full aspect-[390/844] rounded-[38px] border-[2.5px] border-teal-300/55 bg-[#12141A] p-2 shadow-[0_28px_72px_rgba(20,184,166,0.34)]">
            <div className="relative h-full w-full overflow-hidden rounded-[30px] bg-[#F3F4F6]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-1/2 z-20 flex h-3.5 w-18 -translate-x-1/2 items-center justify-end rounded-full bg-black/90 px-1.5"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400/80" />
              </div>
              {!reducedMotion ? (
                <video
                  ref={desktopVideoRef}
                  src="/demos/mysumber.mp4"
                  poster="/projects/mysumber-admin.webp"
                  autoPlay
                  loop
                  muted
                  playsInline
                  {...WEBKIT_PLAYSINLINE}
                  preload="metadata"
                  className="h-full w-full object-cover object-top select-none"
                />
              ) : (
                <img
                  src="/projects/mysumber-admin.webp"
                  alt="mySumber Flutter Admin Dashboard Screen"
                  className="h-full w-full object-cover object-top select-none"
                />
              )}
            </div>
          </div>
        </div>

        {/* Right iPhone: Real Flutter Smart Meter Inventory */}
        <div
          className="h-[78%] shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: 'rotateY(-12deg) translateY(8px)' }}
        >
          <div className="h-full aspect-[390/844] rounded-[34px] border-[2.5px] border-white/22 bg-[#12141A] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
            <div className="relative h-full w-full overflow-hidden rounded-[26px] bg-[#F3F4F6]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-1/2 z-20 flex h-3.5 w-16 -translate-x-1/2 items-center justify-end rounded-full bg-black/90 px-1.5"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400/80" />
              </div>
              <img
                src="/projects/mysumber-inventory.webp"
                alt="mySumber Flutter Admin Inventory Screen"
                loading="eager"
                decoding="sync"
                className="h-full w-full object-cover object-top select-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
