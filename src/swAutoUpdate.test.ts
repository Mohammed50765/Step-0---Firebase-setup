import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SW_BUILD_ID_PLACEHOLDER,
  injectSwBuildId,
  resolveSwBuildId,
} from '../vite.config';

const ROOT = process.cwd();

function deriveSwCacheName(cacheVersion: string): string {
  return cacheVersion.startsWith('__')
    ? 'maydan-static-v11'
    : 'maydan-static-' + cacheVersion;
}

test('public/_headers enforces exact Cloudflare cache rules while keeping all security headers intact', () => {
  const headersPath = path.join(ROOT, 'public', '_headers');
  const raw = fs.readFileSync(headersPath, 'utf8');

  // All mandatory security headers preserved verbatim
  assert.match(raw, /Strict-Transport-Security:\s*max-age=31536000;\s*includeSubDomains/);
  assert.match(raw, /Content-Security-Policy:\s*default-src 'self'/);
  assert.match(raw, /X-Content-Type-Options:\s*nosniff/);
  assert.match(raw, /X-Frame-Options:\s*DENY/);
  assert.match(raw, /Referrer-Policy:\s*strict-origin-when-cross-origin/);
  assert.match(raw, /Cross-Origin-Opener-Policy:\s*same-origin-allow-popups/);
  assert.match(raw, /Permissions-Policy:\s*camera=\(self\), microphone=\(\)/);

  // Exact Cache-Control rules for PWA auto-updates
  assert.match(raw, /^\/\s*\n\s+Cache-Control:\s*no-cache, no-store, must-revalidate/m);
  assert.match(raw, /^\/index\.html\s*\n\s+Cache-Control:\s*no-cache, no-store, must-revalidate/m);
  assert.match(raw, /^\/sw\.js\s*\n\s+Cache-Control:\s*no-cache, no-store, must-revalidate/m);
  assert.match(raw, /^\/manifest\.webmanifest\s*\n\s+Cache-Control:\s*no-cache, must-revalidate/m);
  assert.match(raw, /^\/assets\/\*\s*\n\s+Cache-Control:\s*public, max-age=31536000, immutable/m);
});

test('index.html registers /sw.js with updateViaCache none, 3 update triggers, and triple infinite-reload guard', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  assert.ok(html.includes("navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })"));
  assert.ok(html.includes('const hadControllerAtBoot = Boolean(navigator.serviceWorker.controller);'));
  assert.ok(html.includes('let swReloadTriggered = false;'));
  assert.ok(html.includes("const SW_LAST_RELOAD_KEY = 'maydan_sw_last_reload_ms';"));
  assert.ok(html.includes('SW_UPDATE_THROTTLE_MS = 60 * 1000'));
  assert.ok(html.includes('SW_RELOAD_GUARD_MS = 15 * 1000'));
  assert.ok(html.includes("document.addEventListener('visibilitychange'"));
  assert.ok(html.includes("window.addEventListener('online'"));
  assert.ok(html.includes('يتوفر تحديث جديد لميدان — اضغط للتحديث'));
  assert.ok(!html.includes('CLEAR_ALL_CACHES'));
});

test('public/sw.js keeps placeholder untouched, derives fallback/prod CACHE_NAME cleanly, and enforces safe caching strategies', () => {
  const swSource = fs.readFileSync(path.join(ROOT, 'public', 'sw.js'), 'utf8');

  assert.ok(swSource.includes(`const CACHE_VERSION = '${SW_BUILD_ID_PLACEHOLDER}';`));
  assert.ok(swSource.includes("? 'maydan-static-v11'"));
  assert.ok(swSource.includes("'maydan-static-' + CACHE_VERSION"));
  assert.ok(swSource.includes('self.skipWaiting()'));
  assert.ok(swSource.includes('self.clients.claim()'));
  assert.ok(swSource.includes("key.startsWith('maydan-static-') && key !== CACHE_NAME"));
  assert.ok(swSource.includes("fetch(request, { cache: 'no-store' })"));
  assert.ok(swSource.includes("url.pathname.startsWith('/assets/')"));
  assert.ok(!swSource.includes('CLEAR_ALL_CACHES'));

  // Dev fallback vs production build ID derivation
  assert.equal(deriveSwCacheName(SW_BUILD_ID_PLACEHOLDER), 'maydan-static-v11');

  const shaId = resolveSwBuildId({ CF_PAGES_COMMIT_SHA: 'abcdef1234567890' }, 1_700_000_000_000);
  assert.match(shaId, /^abcdef12-[a-z0-9]+$/);
  assert.equal(deriveSwCacheName(shaId), `maydan-static-${shaId}`);

  const fallbackId = resolveSwBuildId({}, 1_700_000_000_000);
  assert.match(fallbackId, /^[a-z0-9]+$/);
  const injected = injectSwBuildId(swSource, shaId);
  assert.ok(!injected.includes(SW_BUILD_ID_PLACEHOLDER));
  assert.ok(injected.includes(`const CACHE_VERSION = '${shaId}';`));
});

test('dist/sw.js has __MAYDAN_BUILD_ID__ replaced when build output exists while public/sw.js stays clean', () => {
  const publicSw = fs.readFileSync(path.join(ROOT, 'public', 'sw.js'), 'utf8');
  assert.ok(publicSw.includes(SW_BUILD_ID_PLACEHOLDER));

  const distSwPath = path.join(ROOT, 'dist', 'sw.js');
  if (fs.existsSync(distSwPath)) {
    const distSw = fs.readFileSync(distSwPath, 'utf8');
    assert.ok(!distSw.includes(SW_BUILD_ID_PLACEHOLDER), 'dist/sw.js must not contain raw placeholder');
    const match = distSw.match(/const CACHE_VERSION = '([a-zA-Z0-9_-]+)';/);
    assert.ok(match && match[1], 'dist/sw.js must contain injected CACHE_VERSION build ID');
    const resolvedCacheName = deriveSwCacheName(match[1]);
    assert.match(resolvedCacheName, /^maydan-static-[a-zA-Z0-9_-]+$/);
    assert.notEqual(resolvedCacheName, 'maydan-static-v11');
  }
});
