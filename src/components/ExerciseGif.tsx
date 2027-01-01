import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { matchWarmupCooldownAnimationId } from '../data/exerciseCatalog';
import { getExerciseVideoUrl } from '../data/exerciseVideos';
import { getCachedVideoUrl, subscribeCachedVideoUrl } from '../utils/videoPreloader';

/**
 * Optional registry retained for API compatibility.
 */
export const EXERCISE_LOTTIE_REGISTRY: Record<string, string> = {};

/** Cache URLs that fail to load (e.g. 404 or offline) until the user taps Retry. */
const failedVideoUrls = new Set<string>();

interface ExerciseGifProps {
  id: string;
  className?: string;
  showBadge?: boolean;
  /** Optional override prop retained for API compatibility */
  lottieSrc?: string;
}

/**
 * Hosted 720x720 HD looping MP4 exercise player.
 * Checks the persistent/in-memory blob cache synchronously on mount for instant playback,
 * shows a clean dark pulse skeleton while buffering, and a minimal Retry card on error.
 * Never renders the legacy <ExerciseFigure /> SVG.
 */
export const ExerciseGif: React.FC<ExerciseGifProps> = ({
  id,
  className,
  showBadge = false,
}) => {
  const clean = (id || '').trim().toLowerCase();
  const directUrl = getExerciseVideoUrl(clean);
  const matchedSlug = directUrl ? null : matchWarmupCooldownAnimationId(clean);
  const videoUrl = directUrl || (matchedSlug ? getExerciseVideoUrl(matchedSlug) : null);

  const initialCachedUrl = videoUrl ? getCachedVideoUrl(videoUrl) : null;

  const containerRef = useRef<HTMLDivElement>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [cachedSrc, setCachedSrc] = useState<string | null>(initialCachedUrl);
  const [inView, setInView] = useState<boolean>(() => Boolean(initialCachedUrl));
  const [videoReady, setVideoReady] = useState<boolean>(() => Boolean(initialCachedUrl));
  const [videoFailed, setVideoFailed] = useState<boolean>(
    () => (videoUrl ? !initialCachedUrl && failedVideoUrls.has(videoUrl) : true)
  );

  // Sync cache & load state whenever the exercise URL or retry counter changes
  useEffect(() => {
    const syncCached = videoUrl ? getCachedVideoUrl(videoUrl) : null;
    setCachedSrc(syncCached);
    setVideoReady(Boolean(syncCached));
    setInView((prev) => prev || Boolean(syncCached));
    setVideoFailed(videoUrl ? !syncCached && failedVideoUrls.has(videoUrl) : true);

    if (!videoUrl || syncCached) return;
    return subscribeCachedVideoUrl(videoUrl, (blobUrl) => {
      setCachedSrc(blobUrl);
      setVideoFailed(false);
      setInView(true);
    });
  }, [videoUrl, retryCount]);

  // Lazy-activate uncached MP4 playback when visible in the viewport
  useEffect(() => {
    if (!videoUrl || cachedSrc || videoFailed || inView) return;
    const node = containerRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [videoUrl, cachedSrc, videoFailed, inView]);

  const handleRetry = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!videoUrl) return;
    failedVideoUrls.delete(videoUrl);
    setVideoFailed(false);
    setVideoReady(false);
    setInView(true);
    setRetryCount((n) => n + 1);
  };

  const effectiveSrc = cachedSrc || (retryCount > 0 && videoUrl ? `${videoUrl}&r=${retryCount}` : videoUrl);
  const shouldRenderVideo = Boolean(effectiveSrc && !videoFailed && (cachedSrc || inView));

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden bg-[#22222A] p-0 ${className || ''}`}
      data-exercise-id={clean}
      data-video-src={videoUrl || undefined}
    >
      {/* Clean pulse skeleton matching the 720x720 video background while buffering */}
      {!videoReady && !videoFailed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#22222A] animate-pulse"
        />
      )}

      {/* Hosted 720x720 HD MP4 video */}
      {shouldRenderVideo && effectiveSrc && (
        <video
          key={effectiveSrc}
          src={effectiveSrc}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onLoadedData={() => setVideoReady(true)}
          onCanPlay={() => setVideoReady(true)}
          onError={() => {
            if (cachedSrc) {
              setCachedSrc(null);
              return;
            }
            if (videoUrl) {
              failedVideoUrls.add(videoUrl);
            }
            setVideoFailed(true);
            setVideoReady(false);
          }}
          className={`w-full h-full object-contain object-center transition-opacity duration-200 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Minimal error card with Retry button */}
      {videoFailed && (
        <div className="absolute inset-0 bg-[#22222A] flex flex-col items-center justify-center p-2 text-center">
          <button
            type="button"
            onClick={handleRetry}
            aria-label="Retry loading exercise video"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1A1E24] border border-white/10 text-[11px] font-bold text-white hover:border-[#22C55E]/60 active:scale-95 transition-all"
          >
            <RotateCcw className="w-3 h-3 text-[#22C55E]" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {showBadge && videoReady && (
        <span className="pointer-events-none absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/75 border border-white/10 text-[10px] font-bold tracking-wide text-[#22C55E]">
          HD
        </span>
      )}
    </div>
  );
};
