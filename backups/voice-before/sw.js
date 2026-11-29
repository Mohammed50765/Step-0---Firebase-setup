/**
 * ميدان 6v6 — Service Worker آمن وخفيف للإطلاق التجاري (Static Shell Only)
 * - يخزن الأصول الثابتة الآمنة فقط (الأيقونات والشعار والأصول المجمّعة).
 * - لا يخزن أبداً طلبات Firestore أو Google Auth أو App Check أو روابط الدعوة أو أي بيانات خاصة.
 * - يستخدم Network-First لـ index.html و manifest.webmanifest حتى لا يُحبس المستخدم على نسخة قديمة.
 * - يدعم التحديث الفوري ومسح الكاش الكامل عند تسجيل الخروج أو حذف الحساب.
 */
const CACHE_VERSION = 'maydan-static-v4';
const NARRATION_AUDIO_CACHE = 'maydan-narration-audio-v1';
const MAX_CACHED_NARRATION_CLIPS = 40;
const STATIC_ASSETS = [
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/favicon-32x32.png',
  '/assets/midan-crest.webp'
];

const NEVER_CACHE_PATTERNS = [
  'firestore.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firebaseappcheck.googleapis.com',
  'googleapis.com',
  'accounts.google.com',
  'apis.google.com',
  'gstatic.com/recaptcha',
  'recaptcha.net',
  'firebaseinstallations',
  'firebaseio.com',
  '/__/',
  '/api/'
];

function isSensitiveOrDynamicRequest(request) {
  if (!request || request.method !== 'GET') return true;
  try {
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return true;
    const full = url.href.toLowerCase();
    for (let i = 0; i < NEVER_CACHE_PATTERNS.length; i++) {
      if (full.indexOf(NEVER_CACHE_PATTERNS[i]) !== -1) return true;
    }
    const q = url.search.toLowerCase();
    if (
      q &&
      (q.indexOf('join=') !== -1 ||
        q.indexOf('code=') !== -1 ||
        q.indexOf('invite=') !== -1 ||
        q.indexOf('token=') !== -1)
    ) {
      return true;
    }
    return false;
  } catch (_) {
    return true;
  }
}

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const excess = keys.length - maxEntries;
    for (let i = 0; i < excess; i++) {
      await cache.delete(keys[i]);
    }
  } catch (_) {
    // Ignore storage quota / trim errors
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([CACHE_VERSION, NARRATION_AUDIO_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.map((key) => (!validCaches.has(key) ? caches.delete(key) : Promise.resolve(false)))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event && event.data ? event.data : {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'CLEAR_ALL_CACHES') {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (isSensitiveOrDynamicRequest(request)) {
    return;
  }

  const url = new URL(request.url);

  // Navigation & HTML shell: strictly Network-First so updates deploy immediately
  if (request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(request, { cache: 'no-cache' }).catch(() => new Response(
        '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ميدان 6v6 — بدون اتصال</title><body style="background:#08090c;color:#f8fafc;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:24px;"><div><h1 style="color:#FACC15;">📡 لا يوجد اتصال بالإنترنت</h1><p>تحقّق من الاتصال ثم أعد تحميل الصفحة للمتابعة في ميدان 6v6.</p></div></body></html>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    return;
  }

  // Manifests (PWA + Narration Audio Manifest): Network-First with cache fallback
  if (
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/assets/audio/narration/manifest.json'
  ) {
    const targetCache =
      url.pathname === '/assets/audio/narration/manifest.json'
        ? NARRATION_AUDIO_CACHE
        : CACHE_VERSION;
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(targetCache).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Recorded Arabic Narration MP3 clips: On-demand Cache-First (never precached during install)
  if (
    url.pathname.startsWith('/assets/audio/narration/') &&
    /\.mp3$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(NARRATION_AUDIO_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((response) => {
            // Cache complete HTTP 200 basic responses only (skip 206 partial range responses)
            if (response && response.status === 200 && response.type === 'basic') {
              const copy = response.clone();
              cache
                .put(request, copy)
                .then(() => trimCache(NARRATION_AUDIO_CACHE, MAX_CACHED_NARRATION_CLIPS))
                .catch(() => {});
            }
            return response;
          });
        })
      )
    );
    return;
  }

  // Immutable hashed Vite bundles & static media icons/fonts
  const isStaticFile = /\.(?:png|webp|svg|ico|css|js|woff2?)$/i.test(url.pathname);
  if (!isStaticFile) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
