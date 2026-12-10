import * as THREE from 'three';
import { staticFile } from 'remotion';

// Pool of real Roblox user ids whose avatars are used for random characters.
// Must match scripts/fetch_avatar_assets.py.
export const AVATAR_POOL_UIDS = [
  1, 156, 1234, 2032622, 4504233, 8751769, 11500664, 32380558, 55338095, 100000000,
];

const images: Record<string, HTMLImageElement> = {};
let loadPromise: Promise<void> | null = null;

function candidatePaths(): string[] {
  const paths: string[] = [];
  paths.push('avatars/hero/shirt.png');
  paths.push('avatars/hero/pants.png');
  paths.push('avatars/hero/face.png');
  for (const uid of AVATAR_POOL_UIDS) {
    paths.push(`avatars/${uid}/shirt.png`);
    paths.push(`avatars/${uid}/pants.png`);
    paths.push(`avatars/${uid}/face.png`);
  }
  return paths;
}

export function preloadAvatarTextures(): Promise<void> {
  if (loadPromise) return loadPromise;
  loadPromise = Promise.all(
    candidatePaths().map(
      (p) =>
        new Promise<void>((resolve) => {
          if (typeof Image === 'undefined') {
            resolve();
            return;
          }
          const img = new Image();
          img.onload = () => {
            images[p] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = staticFile(p);
        })
    )
  ).then(() => undefined);
  return loadPromise;
}

export function getAvatarImage(path: string | undefined): HTMLImageElement | null {
  if (!path) return null;
  return images[path] ?? null;
}

interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

const regionCache = new Map<string, THREE.CanvasTexture | null>();

/** Crop one region of a downloaded shirt/pants template PNG into a texture. */
export function getRegionTexture(path: string | undefined, region: Region): THREE.CanvasTexture | null {
  if (!path) return null;
  const img = getAvatarImage(path);
  if (!img) return null;
  const key = `${path}:${region.x},${region.y},${region.w},${region.h}`;
  if (regionCache.has(key)) return regionCache.get(key) ?? null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = region.w;
    canvas.height = region.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      regionCache.set(key, null);
      return null;
    }
    ctx.drawImage(img, region.x, region.y, region.w, region.h, 0, 0, region.w, region.h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    regionCache.set(key, tex);
    return tex;
  } catch {
    regionCache.set(key, null);
    return null;
  }
}

// Shirt (torso) template regions on the 585x559 canvas.
export const SHIRT_REGIONS = {
  front: { x: 231, y: 74, w: 128, h: 128 },
  back: { x: 427, y: 74, w: 128, h: 128 },
  left: { x: 165, y: 74, w: 64, h: 128 },
  right: { x: 361, y: 74, w: 64, h: 128 },
  top: { x: 231, y: 8, w: 128, h: 64 },
  bottom: { x: 231, y: 204, w: 128, h: 64 },
};

// Pants (leg) template front region on the 585x559 canvas.
export const PANTS_FRONT_REGION = { x: 217, y: 355, w: 64, h: 128 };
export const PANTS_LEFT_FRONT_REGION = { x: 308, y: 355, w: 64, h: 128 };
