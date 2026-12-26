import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useMotionPreference } from '../hooks/useReducedMotionPreference';
import { useScrolling } from '../lib/motion';

interface ProjectVideoProps {
  src: string;
  poster: string;
  alt: string;
  className?: string;
  active?: boolean;
  /** When set, the parent owns play/pause and shows its own button */
  playing?: boolean;
}

export function ProjectVideo({
  src,
  poster,
  alt,
  className = '',
  active = true,
  playing,
}: ProjectVideoProps) {
  const { reducedMotion } = useMotionPreference();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scrolling = useScrolling();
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
        const entry = entries[entries.length - 1];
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

    const wantsPlay = playing ?? (!userPaused && !reducedMotion);
    const shouldPlay = active && inView && !scrolling && wantsPlay;
    if (shouldPlay) {
      const promise = video.play();
      if (promise) {
        promise.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [active, inView, scrolling, playing, userPaused, reducedMotion]);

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
    <div className={`group/video relative overflow-hidden ${className}`}>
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
      {playing === undefined && (
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause video' : 'Play video'}
        className="glass-control glass-dark press-tactile absolute right-3 bottom-3 z-20 inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-[#F5F5F7] transition-opacity duration-300 ease-out focus-visible:opacity-100 group-hover/video:opacity-100 [@media(hover:hover)]:opacity-0"
      >
        {isPlaying ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />}
      </button>
      )}
    </div>
  );
}
