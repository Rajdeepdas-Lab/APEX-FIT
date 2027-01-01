// APEX FIT — Offline-safe PWA Service Worker
// Strictly leaves 'apex-fit-videos-v3' (managed by src/utils/videoPreloader.ts)
// and all cross-origin Firebase / CDN / API requests untouched.

const SHELL_CACHE_PREFIX = 'apex-fit-shell-';
const SHELL_CACHE = 'apex-fit-shell-v1';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/discover/hero-chest-hiit.png',
  '/discover/promo-stay-active.png',
  '/discover/equipment-banner.png',
  '/discover/focus-chest.png',
  '/discover/focus-arms.png',
  '/discover/focus-legs.png',
  '/discover/focus-abs.png',
];

const STATIC_ASSET_EXT =
  /\.(?:js|mjs|css|png|jpg|jpeg|webp|svg|ico|woff|woff2|ttf|json|webmanifest)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith(SHELL_CACHE_PREFIX) && key !== SHELL_CACHE
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept cross-origin requests (Firebase Auth/Firestore,
  // cdn.jsdelivr.net MP4s managed by videoPreloader.ts, APIs, fonts, YouTube).
  if (url.origin !== self.location.origin) return;

  // Never intercept server API routes or the service worker script itself.
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return;

  const isNavigation =
    request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');

  // 1. Network-first for navigation / HTML documents
  if (isNavigation) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => {
              cache.put(request, copy).catch(() => undefined);
            });
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return (
            (await caches.match('/index.html')) ||
            (await caches.match('/')) ||
            new Response('Offline — please reconnect to load APEX FIT.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          );
        })
    );
    return;
  }

  // 2. Cache-first for same-origin static assets (/discover/*.png, icons, JS/CSS)
  if (
    url.pathname.startsWith('/discover/') ||
    url.pathname.startsWith('/assets/') ||
    STATIC_ASSET_EXT.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => {
              cache.put(request, copy).catch(() => undefined);
            });
          }
          return response;
        });
      })
    );
  }
});
