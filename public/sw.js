/**
 * ميدان 6v6 — Service Worker آمن وخفيف مع تحديث تلقائي مضمون (Static Shell Only)
 * - يخزن الأصول الثابتة وحزم Vite المجزّأة للعمل الكامل دون إنترنت (Offline Boot).
 * - لا يخزن أبداً طلبات Firestore أو Google Auth أو App Check أو `/api/*` أو روابط الدعوة.
 * - يستخدم Network-First مع `cache: 'no-store'` لـ `/` و`/index.html` و`/manifest.webmanifest` لضمان وصول التحديثات فوراً.
 * - يستخدم Cache-First لحزم `/assets/*` المجزّأة مع التخزين التلقائي عند أول جلب.
 * - يُحقن معرّف البناء تلقائياً في `dist/sw.js` عند البناء دون تعديل الملف المصدري.
 */
const CACHE_VERSION = '__MAYDAN_BUILD_ID__';
const CACHE_NAME = CACHE_VERSION.startsWith('__')
  ? 'maydan-static-v11'
  : 'maydan-static-' + CACHE_VERSION;

const STATIC_ASSETS = [
  '/favicon.ico?v=2',
  '/favicon-32x32.png?v=2',
  '/apple-touch-icon.png?v=2',
  '/pwa-192x192.png?v=2',
  '/pwa-512x512.png?v=2',
  '/pwa-maskable-512x512.png?v=2',
  '/assets/maydan-logo.png',
  '/assets/lineup-poster/stadium-backdrop.jpg',
  '/assets/lineup-poster/jersey-outfield.jpg',
  '/assets/lineup-poster/jersey-gk.jpg'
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

const AUDIO_FILE_RE = /\.(?:mp3|wav|ogg|m4a|aac|flac)$/i;

function isAudioOrRangeRequest(request, url) {
  if (!request) return false;
  if (request.destination === 'audio') return true;
  if (request.headers && request.headers.has('range')) return true;
  if (url && AUDIO_FILE_RE.test(url.pathname)) return true;
  return false;
}

function isSensitiveOrDynamicRequest(request) {
  if (!request || request.method !== 'GET') return true;
  try {
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return true;
    if (url.pathname === '/sw.js') return true;
    if (isAudioOrRangeRequest(request, url)) return true;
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

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.map((key) => (
          key.startsWith('maydan-static-') && key !== CACHE_NAME
            ? caches.delete(key)
            : Promise.resolve(false)
        ))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event && event.data ? event.data : {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (isSensitiveOrDynamicRequest(request)) {
    return;
  }

  const url = new URL(request.url);

  // Never intercept any audio files (e.g. /tactics-voice.mp3) so native Range requests work cleanly
  if (isAudioOrRangeRequest(request, url)) {
    return;
  }

  // Navigation & HTML shell: Network-First with `cache: 'no-store'` + Cache Fallback for Offline Boot
  if (request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok && response.status === 200 && response.type === 'basic') {
            const copyReq = response.clone();
            const copyRoot = response.clone();
            const copyIndex = response.clone();
            caches.open(CACHE_NAME)
              .then((cache) => Promise.all([
                cache.put(request, copyReq),
                cache.put('/', copyRoot),
                cache.put('/index.html', copyIndex),
              ]))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match(request)) ||
            (await caches.match('/')) ||
            (await caches.match('/index.html'));
          if (cached) return cached;
          return new Response(
            '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ميدان 6v6 — بدون اتصال</title><body style="background:#08090c;color:#f8fafc;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:24px;"><div><h1 style="color:#FACC15;">📡 لا يوجد اتصال بالإنترنت</h1><p>تحقّق من الاتصال ثم أعد تحميل الصفحة للمتابعة في ميدان 6v6.</p></div></body></html>',
            { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        })
    );
    return;
  }

  // PWA Manifest: Network-First with `cache: 'no-store'` and cache fallback
  if (url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Hashed Vite bundles (`/assets/*`): pure Cache-First with automatic cache population on first fetch
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        });
      })
    );
    return;
  }

  // Other static media/icons/fonts
  const isStaticFile = /\.(?:png|webp|svg|ico|css|js|woff2?)$/i.test(url.pathname);
  if (!isStaticFile) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      });
    })
  );
});

// ==================== WEB PUSH NOTIFICATIONS (RFC 8291 / SAFARI / FCM) ====================
self.addEventListener('push', (event) => {
  let payload = {
    title: 'ميدان 6v6',
    body: '',
    icon: '/pwa-192x192.png?v=2',
    badge: '/pwa-192x192.png?v=2',
    url: '/',
    tag: 'maydan-push',
  };

  if (event && event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.title === 'string' && parsed.title.trim()) {
          payload.title = parsed.title.trim().slice(0, 120);
        }
        if (typeof parsed.body === 'string') {
          payload.body = parsed.body.trim().slice(0, 600);
        }
        if (typeof parsed.icon === 'string' && parsed.icon.startsWith('/')) {
          payload.icon = parsed.icon;
        }
        if (typeof parsed.badge === 'string' && parsed.badge.startsWith('/')) {
          payload.badge = parsed.badge;
        }
        if (typeof parsed.url === 'string' && /^\/[^\s]*$/.test(parsed.url)) {
          payload.url = parsed.url;
        }
        if (typeof parsed.tag === 'string' && parsed.tag.trim()) {
          payload.tag = parsed.tag.trim().slice(0, 64);
        }
      }
    } catch (_) {
      try {
        const text = event.data.text();
        if (text) payload.body = String(text).slice(0, 600);
      } catch (__) {
        // Use fallback payload
      }
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon,
      badge: payload.badge,
      tag: payload.tag,
      renotify: true,
      dir: 'auto',
      data: { url: payload.url },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawUrl =
    event.notification && event.notification.data && typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/';
  const safePath = /^\/[^\s]*$/.test(rawUrl) ? rawUrl : '/';
  const targetUrl = new URL(safePath, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url && client.url.startsWith(self.location.origin) && 'focus' in client) {
          if (typeof client.navigate === 'function' && client.url !== targetUrl) {
            return client.navigate(targetUrl).then((c) => (c ? c.focus() : client.focus())).catch(() => client.focus());
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
