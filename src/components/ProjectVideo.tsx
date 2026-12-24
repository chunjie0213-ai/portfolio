import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';

interface ProjectVideoProps {
  src: string;
  poster: string;
  alt: string;
  className?: string;
  active?: boolean;
}

export function ProjectVideo({
  src,
  poster,
  alt,
  className = '',
  active = true,
}: ProjectVideoProps) {
  const { reducedMotion } = useMotionPreference();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  // Set webkit-playsinline attribute directly for older iOS Safari compatibility
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.setAttribute('webkit-playsinline', 'true');
  }, []);

  // Track viewport visibility so video only plays while on screen
  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setInView(Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.3));
      },
      { threshold: [0, 0.3, 0.6] }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  // Respect prefers-reduced-motion: never autoplay automatically when reducedMotion is on
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const shouldPlay = active && inView && !userPaused && !reducedMotion;
    if (shouldPlay) {
      const promise = video.play();
      if (promise) {
        promise.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [active, inView, userPaused, reducedMotion]);

  const togglePlay = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      setUserPaused(true);
      video.pause();
      setIsPlaying(false);
    } else {
      setUserPaused(false);
      const promise = video.play();
      if (promise) {
        promise.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    }
  };

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={alt}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className="block h-full w-full object-cover"
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause video' : 'Play video'}
        className="absolute right-3 bottom-3 z-20 inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#161513]/85 text-[#F6F3EE] transition-transform duration-150 ease-out hover:scale-105 active:scale-95"
      >
        {isPlaying ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />}
      </button>
    </div>
  );
}
