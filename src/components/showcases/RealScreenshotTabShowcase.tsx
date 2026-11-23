import { useEffect, useRef, useState } from 'react';
import type { ProjectRecord } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';

interface RealScreenshotTabShowcaseProps {
  project: ProjectRecord;
}

/**
 * Pure 16:10 Real System Live-Loop Video / Screenshot Inner Viewport:
 * Designed to sit directly inside the unified dark-glass stage container
 * (`ProjectMediaFrame`) with zero double-bezel nesting and zero extra controls.
 */
export function RealScreenshotTabShowcase({ project }: RealScreenshotTabShowcaseProps) {
  const { reducedMotion } = useMotionPreference();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  const shouldPlayVideo =
    Boolean(project.demoVideoPath) && !videoFailed && !reducedMotion;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldPlayVideo) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [shouldPlayVideo]);

  if (shouldPlayVideo) {
    return (
      <video
        ref={videoRef}
        src={project.demoVideoPath}
        poster={project.previewImage}
        autoPlay
        loop
        muted
        playsInline
        {...({ 'webkit-playsinline': 'true' } as Record<string, string>)}
        preload="metadata"
        onError={() => setVideoFailed(true)}
        className="h-full w-full object-cover object-top select-none"
      />
    );
  }

  return (
    <img
      src={project.previewImage}
      alt={`${project.title} real interface`}
      loading="eager"
      decoding="sync"
      className="h-full w-full object-cover object-top select-none"
    />
  );
}
