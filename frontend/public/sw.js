// YatraSetu Safe Service Worker
// Caches ONLY static shell assets and explicitly whitelisted PUBLIC GET endpoints.
// NEVER caches authenticated, group-private, user-profile, or admin API responses.

const STATIC_CACHE = 'yatrasetu-static-v1';
const PUBLIC_DATA_CACHE = 'yatrasetu-public-data-v1';

const PRECACHE_URLS = [
  '/',
  '/offline.html',
  '/manifest.webmanifest',
  '/icons/yatrasetu-icon.svg',
  '/icons/icon-192.png',
];

const PUBLIC_CACHEABLE_API_PREFIXES = [
  '/api/v1/meta/status',
  '/api/v1/events',
  '/api/v1/destinations',
  '/api/v1/facilities',
  '/api/v1/announcements',
  '/api/v1/faqs',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== STATIC_CACHE && k !== PUBLIC_DATA_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  // Never cache any request carrying an Authorization header or targeting private APIs
  if (request.headers.get('Authorization')) {
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    const isWhitelistedPublic = PUBLIC_CACHEABLE_API_PREFIXES.some((prefix) => url.pathname.startsWith(prefix));
    if (!isWhitelistedPublic) {
      return;
    }
    // Network-first with public read-only fallback for low-connectivity zones
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(PUBLIC_DATA_CACHE).then((cache) => cache.put(request, clone));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Navigation requests: network-first, fallback to cached SPA index or offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put('/', clone));
          return res;
        })
        .catch(async () => {
          const cachedShell = await caches.match('/');
          return cachedShell || caches.match('/offline.html');
        })
    );
    return;
  }

  // Static JS/CSS/icons: stale-while-revalidate
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
