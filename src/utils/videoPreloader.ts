import {
  EXERCISE_VIDEO_IDS,
  getExerciseVideoUrl,
} from '../data/exerciseVideos';

const VIDEO_CACHE_NAME = 'apex-fit-videos-v2';
const VIDEO_CACHE_PREFIX = 'apex-fit-videos-';
const BATCH_SIZE = 4;

/** In-memory map from remote MP4 URL -> ready blob: object URL for 0ms rendering. */
const blobUrlMap = new Map<string, string>();

/** Track active fetches so we never download the same clip twice concurrently. */
const inFlightUrls = new Set<string>();

/** Optional listeners notified as soon as a video finishes caching in memory. */
const listeners = new Map<string, Set<(blobUrl: string) => void>>();

function notifyCached(url: string, blobUrl: string): void {
  const subs = listeners.get(url);
  if (!subs) return;
  subs.forEach((cb) => {
    try {
      cb(blobUrl);
    } catch {
      // ignore subscriber errors
    }
  });
}

/**
 * Returns an instant blob: URL if the MP4 has already been preloaded into memory.
 */
export function getCachedVideoUrl(url: string): string | null {
  if (!url) return null;
  return blobUrlMap.get(url) ?? null;
}

/**
 * Subscribes to be notified when a remote MP4 URL becomes available as a cached blob: URL.
 */
export function subscribeCachedVideoUrl(
  url: string,
  callback: (blobUrl: string) => void
): () => void {
  if (!url) return () => {};
  const existing = blobUrlMap.get(url);
  if (existing) {
    callback(existing);
    return () => {};
  }
  let set = listeners.get(url);
  if (!set) {
    set = new Set();
    listeners.set(url, set);
  }
  set.add(callback);
  return () => {
    set?.delete(callback);
    if (set && set.size === 0) {
      listeners.delete(url);
    }
  };
}

let oldCachesCleaned = false;

async function openVideoCache(): Promise<Cache | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    if (!oldCachesCleaned) {
      oldCachesCleaned = true;
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(VIDEO_CACHE_PREFIX) && key !== VIDEO_CACHE_NAME)
          .map((key) => window.caches.delete(key))
      );
    }
    return await window.caches.open(VIDEO_CACHE_NAME);
  } catch {
    return null;
  }
}

async function fetchAndCacheSingleVideo(url: string, cache: Cache | null): Promise<void> {
  if (!url || blobUrlMap.has(url) || inFlightUrls.has(url)) return;
  inFlightUrls.add(url);

  try {
    // 1. Read from persistent browser Cache first for ~0ms repeat opens / offline support
    let response: Response | undefined;
    if (cache) {
      try {
        response = await cache.match(url);
      } catch {
        response = undefined;
      }
    }

    // 2. Otherwise fetch from CDN with CORS and persist to Cache API
    if (!response) {
      const fetched = await fetch(url, { mode: 'cors' });
      if (!fetched.ok) return;
      if (cache) {
        try {
          await cache.put(url, fetched.clone());
        } catch {
          // Quota or opaque storage error — still use the blob in memory
        }
      }
      response = fetched;
    }

    const blob = await response.blob();
    if (!blob || blob.size === 0) return;

    // Guard against double-creation in rare race conditions
    if (!blobUrlMap.has(url)) {
      const blobUrl = URL.createObjectURL(blob);
      blobUrlMap.set(url, blobUrl);
      notifyCached(url, blobUrl);
    }
  } catch {
    // Swallow individual video failure so remaining clips keep preloading
  } finally {
    inFlightUrls.delete(url);
  }
}

/**
 * Preloads today's priority exercise MP4s FIRST, then silently caches all remaining
 * 38 hosted exercise videos in small parallel batches of 4.
 */
export async function preloadExerciseVideos(priorityIds: string[] = []): Promise<void> {
  if (typeof window === 'undefined') return;

  const orderedUrls: string[] = [];
  const seen = new Set<string>();

  const pushUrl = (url: string | null) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    orderedUrls.push(url);
  };

  // Priority queue: active / today's Master Plan exercises first
  for (const id of priorityIds) {
    pushUrl(getExerciseVideoUrl(id));
  }

  // Remaining hosted MP4 videos across all 38 exercises (with ?v=2 cache-busting)
  EXERCISE_VIDEO_IDS.forEach((id) => {
    pushUrl(getExerciseVideoUrl(id));
  });

  const cache = await openVideoCache();

  for (let i = 0; i < orderedUrls.length; i += BATCH_SIZE) {
    const batch = orderedUrls.slice(i, i + BATCH_SIZE);
    await Promise.all(batch.map((url) => fetchAndCacheSingleVideo(url, cache)));
  }
}
