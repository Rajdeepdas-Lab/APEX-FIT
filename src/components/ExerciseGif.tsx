import React, { useEffect, useState } from 'react';
import ExerciseFigure, { EXERCISES } from './ExerciseFigure';
import { generateExerciseGifUrl, getCachedExerciseGifUrl } from '../utils/exerciseGif';

interface ExerciseGifProps {
  id: string;
  className?: string;
  showBadge?: boolean;
}

/**
 * Renders a real infinitely-looping animated GIF (<img>) using the exact same
 * figure design and pose math as ExerciseFigure. Falls back cleanly to
 * <ExerciseFigure /> during the brief initial encode (~25ms).
 */
export const ExerciseGif: React.FC<ExerciseGifProps> = ({
  id,
  className,
  showBadge = false,
}) => {
  const ex = EXERCISES.find((e) => e.id === id) ?? EXERCISES[0];
  const [gifUrl, setGifUrl] = useState<string | undefined>(() =>
    getCachedExerciseGifUrl(ex.id)
  );

  useEffect(() => {
    let active = true;
    const existing = getCachedExerciseGifUrl(ex.id);
    if (existing) {
      setGifUrl(existing);
      return;
    }
    setGifUrl(undefined);
    generateExerciseGifUrl(ex.id)
      .then((url) => {
        if (active) setGifUrl(url);
      })
      .catch(() => {
        // Fallback stays on ExerciseFigure SVG cleanly
      });
    return () => {
      active = false;
    };
  }, [ex.id]);

  return (
    <div className={`relative w-full ${className || ''}`}>
      {gifUrl ? (
        <img
          src={gifUrl}
          alt={`${ex.name} repeating animation`}
          className="w-full h-auto block rounded-[20px] bg-[#eef1f5]"
        />
      ) : (
        <ExerciseFigure id={ex.id} />
      )}
      {showBadge && (
        <span className="pointer-events-none absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/70 text-[10px] font-bold tracking-wide text-[#22C55E]">
          GIF
        </span>
      )}
    </div>
  );
};
