import ExerciseFigure, { EXERCISES } from '../components/ExerciseFigure';

export { ExerciseFigure };

/**
 * Legacy helper retained for API compatibility.
 * Exercise animations now render live at 60fps as crisp flat-vector SVGs in the DOM
 * rather than pre-encoding canvas frames into GIFs.
 */
export function getCachedExerciseGifUrl(_id: string): string | undefined {
  return undefined;
}

export async function generateExerciseGifUrl(_id: string): Promise<string> {
  return '';
}

/**
 * Exports a clean standalone SVG card of the exercise demonstration from the rendered DOM
 * (or falls back gracefully if no SVG element is currently mounted).
 */
export async function downloadExerciseGif(id: string, filenamePrefix = 'apex-fit'): Promise<void> {
  const ex = EXERCISES.find((e) => e.id === id) ?? EXERCISES[0];
  const wrapper = document.querySelector(`[data-exercise-id="${ex.id}"] svg`);
  if (!wrapper) return;

  try {
    const clone = wrapper.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '480');
    clone.setAttribute('height', '480');
    clone.style.background = '#121417';
    clone.style.borderRadius = '24px';

    const serialized = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenamePrefix}-${ex.id}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch {
    // Ignore export failure on unsupported browsers
  }
}
