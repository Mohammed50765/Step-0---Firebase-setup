/**
 * MAYDAN 6V6 — Cloudflare Pages Function: Web Push Broadcast Sender
 * Path: /api/send-push (functions/api/send-push.js)
 *
 * 100% Cloudflare Edge / Web Crypto API compliant (zero Node.js dependencies):
 * - Authenticates admin requests via Firebase Auth ID Token (`Authorization: Bearer <token>`)
 *   verified cryptographically (RS256) against Google Secure Token JWKS, enforcing
 *   `aud`, `iss`, `exp`, `email_verified === true`, and `email === 'ammarfara210@gmail.com'`.
 * - Enforces a strict HTTPS push-service hostname allowlist to prevent SSRF.
 * - Signs RFC 8292 VAPID ES256 JWTs using env.VAPID_PUBLIC_KEY & env.VAPID_PRIVATE_KEY.
 * - Encrypts notification JSON payloads using RFC 8291 (aes128gcm) so Apple APNs (iOS Safari PWA),
 *   Google FCM (Android/Chrome), Mozilla Autopush (Firefox), and Edge WNS all display title + body.
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export const FIREBASE_PROJECT_ID = 'chromatic-instrument-dpz3c';
export const PLATFORM_PUSH_ADMIN_EMAIL = 'ammarfara210@gmail.com';
export const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

const ALLOWED_PUSH_HOST_SUFFIXES = [
  '.push.apple.com',
  '.fcm.googleapis.com',
  '.push.services.mozilla.com',
  '.notify.windows.com',
  '.push.samsungosp.com',
];

const ALLOWED_PUSH_EXACT_HOSTS = new Set([
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'web.push.apple.com',
]);

let cachedJwks = null;
let cachedJwksExpiresAtMs = 0;

export function clearFirebaseJwksCache() {
  cachedJwks = null;
  cachedJwksExpiresAtMs = 0;
}

export function base64UrlEncode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlDecode(str) {
  const clean = String(str || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4));
  const binary = atob(clean + pad);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function concatBytes(...chunks) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export function isAllowedPushEndpoint(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.length < 16 || endpoint.length > 1024) {
    return false;
  }
  let parsed;
  try {
    parsed = new URL(endpoint);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || /^[0-9.]+$/.test(host) || host.includes(':')) {
    return false;
  }
  if (ALLOWED_PUSH_EXACT_HOSTS.has(host)) return true;
  return ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

export async function timingSafeEqualStrings(a, b) {
  const left = textEncoder.encode(String(a || ''));
  const right = textEncoder.encode(String(b || ''));
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', left),
    crypto.subtle.digest('SHA-256', right),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = left.length ^ right.length;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

async function fetchFirebaseJwks(fetchImpl, forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedJwks && now < cachedJwksExpiresAtMs) {
    return cachedJwks;
  }
  const res = await fetchImpl(FIREBASE_JWKS_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!res || !res.ok) {
    throw new Error(`Failed to fetch Firebase public keys (HTTP ${res?.status || 0})`);
  }
  const body = await res.json();
  const keys = Array.isArray(body?.keys) ? body.keys : [];
  if (keys.length === 0) {
    throw new Error('Firebase JWKS response contained no signing keys');
  }
  let ttlMs = 300_000;
  const cc = typeof res.headers?.get === 'function' ? String(res.headers.get('cache-control') || '') : '';
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  if (maxAgeMatch) {
    const secs = Number(maxAgeMatch[1]);
    if (Number.isFinite(secs) && secs >= 60) {
      ttlMs = Math.min(3600_000, secs * 1000);
    }
  }
  cachedJwks = keys;
  cachedJwksExpiresAtMs = now + ttlMs;
  return keys;
}

/**
 * Cryptographically verifies a Firebase Auth ID Token (RS256) using Google Secure Token JWKS
 * and enforces strictly verified platform push admin email (`ammarfara210@gmail.com`).
 */
export async function verifyFirebaseAdminIdToken(
  authorizationHeader,
  options = {}
) {
  const projectId = String(options.projectId || FIREBASE_PROJECT_ID).trim();
  const adminEmail = String(options.adminEmail || PLATFORM_PUSH_ADMIN_EMAIL).trim().toLowerCase();
  const fetchImpl = typeof options.fetchImpl === 'function' ? options.fetchImpl : fetch;
  const nowSec = typeof options.nowSec === 'number' ? options.nowSec : Math.floor(Date.now() / 1000);
  const useCache = options.useCache !== false;

  const authVal = String(authorizationHeader || '').trim();
  const bearerMatch = authVal.match(/^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i);
  if (!bearerMatch) {
    return { ok: false, status: 401, error: 'Missing or malformed Authorization Bearer token.' };
  }

  const token = bearerMatch[1];
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Malformed JWT token.' };
  }

  let header;
  let payload;
  try {
    header = JSON.parse(textDecoder.decode(base64UrlDecode(parts[0])));
    payload = JSON.parse(textDecoder.decode(base64UrlDecode(parts[1])));
  } catch {
    return { ok: false, status: 401, error: 'Unable to decode Firebase ID Token.' };
  }

  if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return { ok: false, status: 401, error: 'Invalid Firebase ID Token header.' };
  }

  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  if (!payload || typeof payload !== 'object') {
    return { ok: false, status: 401, error: 'Invalid Firebase ID Token payload.' };
  }
  if (payload.aud !== projectId) {
    return { ok: false, status: 401, error: 'Invalid token audience.' };
  }
  if (payload.iss !== expectedIssuer) {
    return { ok: false, status: 401, error: 'Invalid token issuer.' };
  }
  if (typeof payload.sub !== 'string' || !payload.sub.trim() || payload.sub.length > 128) {
    return { ok: false, status: 401, error: 'Invalid token subject.' };
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return { ok: false, status: 401, error: 'Firebase ID Token has expired.' };
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    return { ok: false, status: 401, error: 'Invalid token issued-at timestamp.' };
  }

  let jwk = null;
  try {
    let keys = await fetchFirebaseJwks(fetchImpl, !useCache);
    jwk = keys.find((k) => k && k.kid === header.kid);
    if (!jwk && useCache) {
      keys = await fetchFirebaseJwks(fetchImpl, true);
      jwk = keys.find((k) => k && k.kid === header.kid);
    }
  } catch (err) {
    return {
      ok: false,
      status: 500,
      error: err instanceof Error ? err.message : 'Unable to fetch Google signing keys.',
    };
  }

  if (!jwk) {
    return { ok: false, status: 401, error: 'Unknown Firebase signing key ID (kid).' };
  }

  try {
    const publicKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigBytes = base64UrlDecode(parts[2]);
    const signingInput = textEncoder.encode(`${parts[0]}.${parts[1]}`);
    const sigValid = await crypto.subtle.verify(
      { name: 'RSASSA-PKCS1-v1_5' },
      publicKey,
      sigBytes,
      signingInput
    );
    if (!sigValid) {
      return { ok: false, status: 401, error: 'Invalid Firebase ID Token signature.' };
    }
  } catch {
    return { ok: false, status: 401, error: 'Signature verification failed.' };
  }

  if (payload.email_verified !== true) {
    return { ok: false, status: 403, error: 'Forbidden: administrator email is not verified.' };
  }
  const tokenEmail = String(payload.email || '').trim().toLowerCase();
  if (tokenEmail !== adminEmail) {
    return { ok: false, status: 403, error: 'Forbidden: account is not the authorized platform push admin.' };
  }

  return {
    ok: true,
    status: 200,
    uid: payload.sub,
    email: tokenEmail,
  };
}

async function hmacSha256(keyBytes, dataBytes) {
  const hmacKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', hmacKey, dataBytes);
  return new Uint8Array(sig);
}

/**
 * Signs an RFC 8292 VAPID ES256 JWT for a given push endpoint origin.
 */
export async function buildVapidAuthHeader({
  endpoint,
  vapidPublicKey,
  vapidPrivateKey,
  subject = 'mailto:admin@maydan-6v6.pages.dev',
  ttlSeconds = 12 * 3600,
}) {
  const pubBytes = base64UrlDecode(vapidPublicKey);
  const privBytes = base64UrlDecode(vapidPrivateKey);

  if (pubBytes.length !== 65 || pubBytes[0] !== 0x04) {
    throw new Error('Invalid VAPID_PUBLIC_KEY (expected 65-byte uncompressed P-256 point)');
  }
  if (privBytes.length !== 32) {
    throw new Error('Invalid VAPID_PRIVATE_KEY (expected 32-byte P-256 scalar)');
  }

  const jwk = {
    kty: 'EC',
    crv: 'P-256',
    x: base64UrlEncode(pubBytes.slice(1, 33)),
    y: base64UrlEncode(pubBytes.slice(33, 65)),
    d: base64UrlEncode(privBytes),
  };

  const signingKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const audience = new URL(endpoint).origin;
  const exp = Math.floor(Date.now() / 1000) + Math.min(24 * 3600, Math.max(60, ttlSeconds));

  const headerB64 = base64UrlEncode(textEncoder.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claimsB64 = base64UrlEncode(textEncoder.encode(JSON.stringify({ aud: audience, exp, sub: subject })));
  const signingInput = `${headerB64}.${claimsB64}`;

  const rawSig = new Uint8Array(
    await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      signingKey,
      textEncoder.encode(signingInput)
    )
  );

  const jwt = `${signingInput}.${base64UrlEncode(rawSig)}`;
  return `vapid t=${jwt}, k=${vapidPublicKey}`;
}

/**
 * Encrypts a UTF-8 JSON payload per RFC 8291 (aes128gcm) + RFC 8188.
 */
export async function encryptWebPushPayload({ payloadBytes, p256dh, auth }) {
  const uaPublicBytes = base64UrlDecode(p256dh);
  const authSecretBytes = base64UrlDecode(auth);

  if (uaPublicBytes.length !== 65 || uaPublicBytes[0] !== 0x04) {
    throw new Error('Invalid subscription p256dh key');
  }
  if (authSecretBytes.length !== 16) {
    throw new Error('Invalid subscription auth secret');
  }

  const uaPublicKey = await crypto.subtle.importKey(
    'raw',
    uaPublicBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  const asKeyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );

  const asPublicBytes = new Uint8Array(await crypto.subtle.exportKey('raw', asKeyPair.publicKey));
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'ECDH', public: uaPublicKey },
      asKeyPair.privateKey,
      256
    )
  );

  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);

  // RFC 8291 Section 3.3: IKM derivation
  const prkKey = await hmacSha256(authSecretBytes, ecdhSecret);
  const keyInfo = concatBytes(
    textEncoder.encode('WebPush: info\0'),
    uaPublicBytes,
    asPublicBytes,
    new Uint8Array([0x01])
  );
  const ikm = await hmacSha256(prkKey, keyInfo);

  // RFC 8291 Section 3.4 / RFC 8188: CEK (16 bytes) and Nonce (12 bytes)
  const prk = await hmacSha256(salt, ikm);
  const cekInfo = concatBytes(textEncoder.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([0x01]));
  const nonceInfo = concatBytes(textEncoder.encode('Content-Encoding: nonce\0'), new Uint8Array([0x01]));
  const cek = (await hmacSha256(prk, cekInfo)).slice(0, 16);
  const nonce = (await hmacSha256(prk, nonceInfo)).slice(0, 12);

  // RFC 8188 final record delimiter 0x02 appended to plaintext
  const paddedPlaintext = concatBytes(payloadBytes, new Uint8Array([0x02]));
  const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, tagLength: 128 }, aesKey, paddedPlaintext)
  );

  // RFC 8188 header: salt(16) || rs(4, big-endian 4096) || idlen(1, 65) || keyid(65)
  const rsBytes = new Uint8Array(4);
  new DataView(rsBytes.buffer).setUint32(0, 4096, false);
  const header = concatBytes(salt, rsBytes, new Uint8Array([asPublicBytes.length]), asPublicBytes);

  return concatBytes(header, ciphertext);
}

function jsonResponse(payload, status = 200, requestOrigin = '') {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (requestOrigin) {
    headers['Access-Control-Allow-Origin'] = requestOrigin;
    headers['Vary'] = 'Origin';
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

function resolveAllowedOrigin(request) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return '';
  try {
    const reqUrl = new URL(request.url);
    const origUrl = new URL(origin);
    if (origUrl.origin === reqUrl.origin) return origin;
  } catch {
    return '';
  }
  return '';
}

export async function onRequestOptions(context) {
  const allowedOrigin = resolveAllowedOrigin(context.request);
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
    headers['Vary'] = 'Origin';
  }
  return new Response(null, { status: 204, headers });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const fetchImpl = typeof context.fetchImpl === 'function' ? context.fetchImpl : fetch;
  const allowedOrigin = resolveAllowedOrigin(request);

  const vapidPublicKey = String(env?.VAPID_PUBLIC_KEY || '').trim();
  const vapidPrivateKey = String(env?.VAPID_PRIVATE_KEY || '').trim();
  const vapidSubject = String(env?.VAPID_SUBJECT || 'mailto:admin@maydan-6v6.pages.dev').trim();
  const projectId = String(env?.FIREBASE_PROJECT_ID || FIREBASE_PROJECT_ID).trim();

  if (!vapidPublicKey || !vapidPrivateKey) {
    return jsonResponse(
      { ok: false, error: 'Push server VAPID environment variables are not configured.' },
      500,
      allowedOrigin
    );
  }

  const authCheck = await verifyFirebaseAdminIdToken(request.headers.get('Authorization') || '', {
    projectId,
    adminEmail: PLATFORM_PUSH_ADMIN_EMAIL,
    fetchImpl,
    useCache: typeof context.fetchImpl !== 'function',
  });
  if (!authCheck.ok) {
    return jsonResponse(
      { ok: false, error: authCheck.error || 'Unauthorized.' },
      authCheck.status || 401,
      allowedOrigin
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400, allowedOrigin);
  }

  const title = String(body?.title || '').trim().slice(0, 120);
  const messageBody = String(body?.body || '').trim().slice(0, 600);
  const rawUrl = String(body?.url || '/').trim().slice(0, 200);
  const safeUrl = /^\/[^\s]*$/.test(rawUrl) ? rawUrl : '/';

  if (!title || !messageBody) {
    return jsonResponse({ ok: false, error: 'Title and body are required.' }, 400, allowedOrigin);
  }

  const rawSubs = Array.isArray(body?.subscriptions) ? body.subscriptions.slice(0, 500) : [];
  if (rawSubs.length === 0) {
    return jsonResponse(
      { ok: true, total: 0, sent: 0, failed: 0, expiredIds: [], expiredEndpoints: [] },
      200,
      allowedOrigin
    );
  }

  const notificationPayload = textEncoder.encode(
    JSON.stringify({
      title,
      body: messageBody,
      url: safeUrl,
      icon: '/pwa-192x192.png?v=2',
      badge: '/pwa-192x192.png?v=2',
      tag: `maydan-push-${Date.now()}`,
    })
  );

  let sent = 0;
  let failed = 0;
  let skipped = 0;
  const expiredIds = [];
  const expiredEndpoints = [];

  const sendOne = async (sub) => {
    const endpoint = String(sub?.endpoint || '').trim();
    const p256dh = String(sub?.keys?.p256dh || '').trim();
    const auth = String(sub?.keys?.auth || '').trim();
    const subId = typeof sub?.id === 'string' ? sub.id : '';

    if (!isAllowedPushEndpoint(endpoint) || !p256dh || !auth) {
      skipped += 1;
      return;
    }

    try {
      const [authorization, encryptedBody] = await Promise.all([
        buildVapidAuthHeader({
          endpoint,
          vapidPublicKey,
          vapidPrivateKey,
          subject: vapidSubject,
        }),
        encryptWebPushPayload({
          payloadBytes: notificationPayload,
          p256dh,
          auth,
        }),
      ]);

      const res = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          Authorization: authorization,
          'Content-Encoding': 'aes128gcm',
          'Content-Type': 'application/octet-stream',
          TTL: '86400',
          Urgency: 'high',
        },
        body: encryptedBody,
      });

      if (res.status >= 200 && res.status < 300) {
        sent += 1;
      } else if (res.status === 404 || res.status === 410) {
        failed += 1;
        expiredEndpoints.push(endpoint);
        if (subId) expiredIds.push(subId);
      } else {
        failed += 1;
      }
    } catch {
      failed += 1;
    }
  };

  // Process in bounded batches of 20 to stay well within Cloudflare Worker concurrency limits
  const BATCH_SIZE = 20;
  for (let i = 0; i < rawSubs.length; i += BATCH_SIZE) {
    await Promise.all(rawSubs.slice(i, i + BATCH_SIZE).map(sendOne));
  }

  return jsonResponse(
    {
      ok: true,
      total: rawSubs.length,
      sent,
      failed,
      skipped,
      expiredIds,
      expiredEndpoints,
    },
    200,
    allowedOrigin
  );
}
