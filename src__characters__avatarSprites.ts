import { staticFile } from 'remotion';
import { MAIN_AVATAR_ID, RANDOM_AVATAR_IDS } from './avatarImages';

// Real Roblox avatar images (full body, transparent PNG) fetched by
// scripts/fetch_avatar.py. The hero uses the user's own account; every other
// actor gets a real random user's avatar.
const images: Record<number, HTMLImageElement> = {};
let loadPromise: Promise<void> | null = null;

function loadOne(id: number): Promise<void> {
  return new Promise<void>((resolve) => {
    if (typeof Image === 'undefined') {
      resolve();
      return;
    }
    const img = new Image();
    img.onload = () => {
      images[id] = img;
      resolve();
    };
    img.onerror = () => resolve();
    img.src = staticFile(`avatars/${id}.png`);
  });
}

/** Decode every avatar PNG once, before the first frame renders. */
export function preloadAvatarImages(): Promise<void> {
  if (loadPromise) return loadPromise;
  const ids = [MAIN_AVATAR_ID, ...RANDOM_AVATAR_IDS];
  loadPromise = Promise.all(ids.map(loadOne)).then(() => undefined);
  return loadPromise;
}

export function getAvatarImage(id: number): HTMLImageElement | null {
  return images[id] ?? images[MAIN_AVATAR_ID] ?? null;
}

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** The hero is the user's own avatar; other actors pick a real random user. */
export function avatarIdForActor(actorId: string): number {
  if (actorId === 'hero' || actorId === 'me') return MAIN_AVATAR_ID;
  if (!RANDOM_AVATAR_IDS.length) return MAIN_AVATAR_ID;
  return RANDOM_AVATAR_IDS[hashStr(actorId) % RANDOM_AVATAR_IDS.length];
}
