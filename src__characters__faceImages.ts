import { staticFile } from 'remotion';

// Exact AltiWyre face decals, composited from AltiWyre's Face Pack layers.
// One PNG per expression, black line art on a transparent background.
const EXPRESSIONS = [
  'smile',
  'shocked',
  'sleeping',
  'panic',
  'angry',
  'cool',
  'laugh',
  'deadpan',
] as const;

const images: Record<string, HTMLImageElement> = {};
let loadPromise: Promise<void> | null = null;

/** Load every AltiWyre face image once and cache the decoded bitmaps. */
export function preloadFaceImages(): Promise<void> {
  if (loadPromise) return loadPromise;
  loadPromise = Promise.all(
    EXPRESSIONS.map(
      (name) =>
        new Promise<void>((resolve) => {
          if (typeof Image === 'undefined') {
            resolve();
            return;
          }
          const img = new Image();
          img.onload = () => {
            images[name] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = staticFile(`faces/${name}.png`);
        })
    )
  ).then(() => undefined);
  return loadPromise;
}

/** Return the loaded AltiWyre face image for an expression, or null. */
export function getFaceImage(expression: string): HTMLImageElement | null {
  return images[expression] ?? null;
}
