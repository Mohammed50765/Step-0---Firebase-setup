import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VAPID_PUBLIC_KEY,
  FIRESTORE_NOTIF_PREFIX,
  PLATFORM_PUSH_ADMIN_EMAIL,
  isVerifiedPlatformPushAdmin,
  urlBase64ToUint8Array,
  buildPushSubscriptionDocId,
  validatePushSubscriptionPayload,
  validateAdminBroadcastInput,
  sortNotificationsNewestFirst,
  countUnreadFirestoreNotifications,
  formatNotificationRelativeTime,
} from './pushNotifications';
import {
  FIREBASE_JWKS_URL,
  FIREBASE_PROJECT_ID,
  base64UrlDecode,
  base64UrlEncode,
  buildVapidAuthHeader,
  clearFirebaseJwksCache,
  concatBytes,
  encryptWebPushPayload,
  isAllowedPushEndpoint,
  onRequestOptions,
  onRequestPost,
  timingSafeEqualStrings,
  verifyFirebaseAdminIdToken,
} from '../functions/api/send-push.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function hmacSha256(keyBytes: Uint8Array, dataBytes: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', keyBytes as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, dataBytes as BufferSource));
}

async function generateVapidPair(): Promise<{ publicKey: string; privateKey: string; publicKeyCrypto: CryptoKey }> {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const jwkPriv = await crypto.subtle.exportKey('jwk', kp.privateKey);
  return {
    publicKey: base64UrlEncode(rawPub),
    privateKey: String(jwkPriv.d || ''),
    publicKeyCrypto: kp.publicKey,
  };
}

test('VAPID_PUBLIC_KEY decodes to a valid 65-byte uncompressed P-256 EC public key', () => {
  const bytes = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
  assert.equal(bytes.length, 65);
  assert.equal(bytes[0], 0x04);
});

test('buildPushSubscriptionDocId generates deterministic, Firestore-safe IDs per user and device', () => {
  const id1 = buildPushSubscriptionDocId('uid_abc_123', 'https://fcm.googleapis.com/fcm/send/deviceA');
  const id2 = buildPushSubscriptionDocId('uid_abc_123', 'https://fcm.googleapis.com/fcm/send/deviceA');
  const id3 = buildPushSubscriptionDocId('uid_abc_123', 'https://web.push.apple.com/deviceB');

  assert.equal(id1, id2);
  assert.notEqual(id1, id3);
  assert.match(id1, /^[a-zA-Z0-9_-]{1,128}$/);
  assert.match(id3, /^[a-zA-Z0-9_-]{1,128}$/);
});

test('validatePushSubscriptionPayload and validateAdminBroadcastInput enforce strict bounds', () => {
  const validSub = validatePushSubscriptionPayload({
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc1234567890',
    keys: {
      p256dh: 'B'.repeat(87),
      auth: 'A'.repeat(22),
    },
  });
  assert.equal(validSub.valid, true);

  assert.equal(
    validatePushSubscriptionPayload({
      endpoint: 'http://insecure.example.com/push',
      keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) },
    }).valid,
    false
  );

  assert.equal(
    validateAdminBroadcastInput({ title: '   ', body: 'Msg' }).errorKey,
    'missing_title'
  );
  assert.equal(
    validateAdminBroadcastInput({ title: 'Hi', body: '' }).errorKey,
    'missing_body'
  );
  assert.equal(
    validateAdminBroadcastInput({ title: 'Hi', body: 'Msg', url: 'javascript:alert(1)' }).errorKey,
    'invalid_url'
  );
  assert.equal(
    validateAdminBroadcastInput({ title: 'Match Tonight', body: 'Kickoff at 20:00' }).valid,
    true
  );

  // Strict verified admin email gating
  assert.equal(
    isVerifiedPlatformPushAdmin({ email: PLATFORM_PUSH_ADMIN_EMAIL, emailVerified: true }),
    true
  );
  assert.equal(
    isVerifiedPlatformPushAdmin({ email: 'AmmarFara210@gmail.com', emailVerified: true }),
    true
  );
  assert.equal(
    isVerifiedPlatformPushAdmin({ email: PLATFORM_PUSH_ADMIN_EMAIL, emailVerified: false }),
    false
  );
  assert.equal(
    isVerifiedPlatformPushAdmin({ email: 'other@example.com', emailVerified: true }),
    false
  );
  assert.equal(isVerifiedPlatformPushAdmin(null), false);
});

test('sortNotificationsNewestFirst, countUnreadFirestoreNotifications, and formatNotificationRelativeTime work accurately', () => {
  const sorted = sortNotificationsNewestFirst([
    { id: 'n1', createdAtMs: 1700000001000 },
    { id: 'n3', createdAtMs: 1700000009000 },
    { id: 'n2', createdAtMs: 1700000005000 },
  ]);
  assert.deepEqual(
    sorted.map((x) => x.id),
    ['n3', 'n2', 'n1']
  );

  assert.equal(countUnreadFirestoreNotifications(sorted, []), 3);
  assert.equal(countUnreadFirestoreNotifications(sorted, [`${FIRESTORE_NOTIF_PREFIX}n3`]), 2);
  assert.equal(
    countUnreadFirestoreNotifications(sorted, [
      `${FIRESTORE_NOTIF_PREFIX}n1`,
      `${FIRESTORE_NOTIF_PREFIX}n2`,
      `${FIRESTORE_NOTIF_PREFIX}n3`,
    ]),
    0
  );

  const now = 1_750_000_000_000;
  assert.equal(formatNotificationRelativeTime(now - 20_000, 'ar', now), 'الآن');
  assert.equal(formatNotificationRelativeTime(now - 20_000, 'en', now), 'Just now');
  assert.equal(formatNotificationRelativeTime(now - 5 * 60_000, 'ar', now), 'منذ 5 د');
  assert.equal(formatNotificationRelativeTime(now - 2 * 3600_000, 'en', now), '2h ago');
});

test('RFC 8292 VAPID ES256 JWT header verifies cryptographically with Web Crypto', async () => {
  const vapid = await generateVapidPair();
  const authHeader = await buildVapidAuthHeader({
    endpoint: 'https://web.push.apple.com/QH1234567890',
    vapidPublicKey: vapid.publicKey,
    vapidPrivateKey: vapid.privateKey,
  });

  assert.ok(authHeader.startsWith('vapid t='));
  const match = authHeader.match(/^vapid t=([^,]+), k=(.+)$/);
  assert.ok(match);
  const [, jwt, keyParam] = match;
  assert.equal(keyParam, vapid.publicKey);

  const [headerB64, claimsB64, sigB64] = jwt.split('.');
  const claims = JSON.parse(decoder.decode(base64UrlDecode(claimsB64)));
  assert.equal(claims.aud, 'https://web.push.apple.com');

  const sigBytes = base64UrlDecode(sigB64);
  assert.equal(sigBytes.length, 64);

  const valid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    vapid.publicKeyCrypto,
    sigBytes as BufferSource,
    encoder.encode(`${headerB64}.${claimsB64}`)
  );
  assert.equal(valid, true);
});

test('RFC 8291 aes128gcm encrypted push payload decrypts cleanly with subscriber private key', async () => {
  const uaPair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const uaPubRaw = new Uint8Array(await crypto.subtle.exportKey('raw', uaPair.publicKey));
  const authSecret = new Uint8Array(16);
  crypto.getRandomValues(authSecret);

  const original = JSON.stringify({ title: 'ميدان 6v6', body: 'تذكير مباراة الليلة ⚽', url: '/' });
  const encrypted = await encryptWebPushPayload({
    payloadBytes: encoder.encode(original),
    p256dh: base64UrlEncode(uaPubRaw),
    auth: base64UrlEncode(authSecret),
  });

  // Parse RFC 8188 header: salt(16) || rs(4) || idlen(1) || asPub(65) || ciphertext
  const salt = encrypted.slice(0, 16);
  const rs = new DataView(encrypted.buffer, encrypted.byteOffset + 16, 4).getUint32(0, false);
  const idLen = encrypted[20];
  assert.equal(rs, 4096);
  assert.equal(idLen, 65);
  const asPubRaw = encrypted.slice(21, 21 + idLen);
  const ciphertext = encrypted.slice(21 + idLen);

  // Subscriber derives shared secret + IKM + CEK + Nonce and decrypts
  const asPubKey = await crypto.subtle.importKey('raw', asPubRaw as BufferSource, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asPubKey }, uaPair.privateKey, 256));
  const prkKey = await hmacSha256(authSecret, shared);
  const ikm = await hmacSha256(
    prkKey,
    concatBytes(encoder.encode('WebPush: info\0'), uaPubRaw, asPubRaw, new Uint8Array([0x01]))
  );
  const prk = await hmacSha256(salt, ikm);
  const cek = (await hmacSha256(prk, concatBytes(encoder.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([0x01])))).slice(0, 16);
  const nonce = (await hmacSha256(prk, concatBytes(encoder.encode('Content-Encoding: nonce\0'), new Uint8Array([0x01])))).slice(0, 12);

  const aesKey = await crypto.subtle.importKey('raw', cek as BufferSource, { name: 'AES-GCM' }, false, ['decrypt']);
  const decryptedPadded = new Uint8Array(
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce as BufferSource, tagLength: 128 }, aesKey, ciphertext as BufferSource)
  );
  // Strip RFC 8188 trailing 0x02 delimiter
  assert.equal(decryptedPadded[decryptedPadded.length - 1], 0x02);
  const decoded = decoder.decode(decryptedPadded.slice(0, -1));
  assert.equal(decoded, original);
});

async function createMockFirebaseJwtSigner() {
  const kp = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const pubJwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
  const kid = 'test-firebase-kid-1';
  const jwksPayload = {
    keys: [{ ...pubJwk, kid, alg: 'RS256', use: 'sig' }],
  };

  async function signJwt(
    claims: Record<string, unknown>,
    headerOverrides: Record<string, unknown> = {}
  ): Promise<string> {
    const header = { alg: 'RS256', typ: 'JWT', kid, ...headerOverrides };
    const headerB64 = base64UrlEncode(encoder.encode(JSON.stringify(header)));
    const payloadB64 = base64UrlEncode(encoder.encode(JSON.stringify(claims)));
    const sigBuf = await crypto.subtle.sign(
      { name: 'RSASSA-PKCS1-v1_5' },
      kp.privateKey,
      encoder.encode(`${headerB64}.${payloadB64}`)
    );
    return `${headerB64}.${payloadB64}.${base64UrlEncode(new Uint8Array(sigBuf))}`;
  }

  return { jwksPayload, signJwt };
}

test('Cloudflare Function onRequestPost verifies Firebase RS256 Admin ID Token, blocks SSRF (incl. non-FCM googleapis), and reports delivery/expired subscriptions', async () => {
  clearFirebaseJwksCache();
  const vapid = await generateVapidPair();
  const signer = await createMockFirebaseJwtSigner();
  const env = {
    FIREBASE_PROJECT_ID,
    VAPID_PUBLIC_KEY: vapid.publicKey,
    VAPID_PRIVATE_KEY: vapid.privateKey,
  };

  assert.equal(await timingSafeEqualStrings('abc', 'abc'), true);
  assert.equal(await timingSafeEqualStrings('abc', 'abd'), false);

  // CORS preflight allows Authorization header
  const optsRes = await onRequestOptions({
    request: new Request('https://maydan-6v6.pages.dev/api/send-push', {
      method: 'OPTIONS',
      headers: { Origin: 'https://maydan-6v6.pages.dev' },
    }),
    env,
  });
  assert.equal(optsRes.status, 204);
  assert.ok((optsRes.headers.get('Access-Control-Allow-Headers') || '').includes('Authorization'));

  // Tightened SSRF allowlist checks (non-FCM googleapis.com MUST be rejected)
  assert.equal(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/abc123456'), true);
  assert.equal(isAllowedPushEndpoint('https://web.push.apple.com/Q1234567890'), true);
  assert.equal(isAllowedPushEndpoint('https://storage.googleapis.com/private-bucket/object'), false);
  assert.equal(isAllowedPushEndpoint('https://www.googleapis.com/oauth2/v3/certs'), false);
  assert.equal(isAllowedPushEndpoint('http://127.0.0.1:8080/push'), false);
  assert.equal(isAllowedPushEndpoint('https://169.254.169.254/latest/meta-data'), false);
  assert.equal(isAllowedPushEndpoint('https://evil.example.com/steal'), false);

  const nowSec = Math.floor(Date.now() / 1000);
  const baseValidClaims = {
    aud: FIREBASE_PROJECT_ID,
    iss: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
    sub: 'admin_uid_1',
    user_id: 'admin_uid_1',
    iat: nowSec - 30,
    exp: nowSec + 3600,
    email: PLATFORM_PUSH_ADMIN_EMAIL,
    email_verified: true,
  };

  const validAdminToken = await signer.signJwt(baseValidClaims);
  const nonAdminToken = await signer.signJwt({ ...baseValidClaims, email: 'player@example.com' });
  const unverifiedAdminToken = await signer.signJwt({ ...baseValidClaims, email_verified: false });
  const expiredToken = await signer.signJwt({ ...baseValidClaims, exp: nowSec - 120 });
  const tamperedToken = `${validAdminToken.slice(0, -4)}AAAA`;

  const jwksOnlyFetch = async (url: string) => {
    if (url === FIREBASE_JWKS_URL) {
      return new Response(JSON.stringify(signer.jwksPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
      });
    }
    return new Response('Not Found', { status: 404 });
  };

  // Direct verifier checks
  const vOk = await verifyFirebaseAdminIdToken(`Bearer ${validAdminToken}`, {
    fetchImpl: jwksOnlyFetch,
    useCache: false,
  });
  assert.equal(vOk.ok, true);
  assert.equal(vOk.email, PLATFORM_PUSH_ADMIN_EMAIL);

  const vExpired = await verifyFirebaseAdminIdToken(`Bearer ${expiredToken}`, {
    fetchImpl: jwksOnlyFetch,
    useCache: false,
  });
  assert.equal(vExpired.ok, false);
  assert.equal(vExpired.status, 401);

  const vTampered = await verifyFirebaseAdminIdToken(`Bearer ${tamperedToken}`, {
    fetchImpl: jwksOnlyFetch,
    useCache: false,
  });
  assert.equal(vTampered.ok, false);
  assert.equal(vTampered.status, 401);

  // 1. Missing Authorization header -> 401
  const missingAuthRes = await onRequestPost({
    request: new Request('https://maydan-6v6.pages.dev/api/send-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Hi', body: 'Test', subscriptions: [] }),
    }),
    env,
    fetchImpl: jwksOnlyFetch,
  });
  assert.equal(missingAuthRes.status, 401);

  // 2. Valid token from non-admin user -> 403
  const nonAdminRes = await onRequestPost({
    request: new Request('https://maydan-6v6.pages.dev/api/send-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${nonAdminToken}`,
      },
      body: JSON.stringify({ title: 'Hi', body: 'Test', subscriptions: [] }),
    }),
    env,
    fetchImpl: jwksOnlyFetch,
  });
  assert.equal(nonAdminRes.status, 403);

  // 3. Unverified admin email -> 403
  const unverifiedRes = await onRequestPost({
    request: new Request('https://maydan-6v6.pages.dev/api/send-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${unverifiedAdminToken}`,
      },
      body: JSON.stringify({ title: 'Hi', body: 'Test', subscriptions: [] }),
    }),
    env,
    fetchImpl: jwksOnlyFetch,
  });
  assert.equal(unverifiedRes.status, 403);

  // 4. Verified admin Bearer token with 1 valid FCM, 1 expired Apple (410), and 2 blocked SSRF endpoints
  const uaPair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const uaPub = base64UrlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', uaPair.publicKey)));
  const uaAuth = base64UrlEncode(crypto.getRandomValues(new Uint8Array(16)));

  const pushFetchedUrls: string[] = [];
  const mockFetch = async (url: string, init?: RequestInit) => {
    if (url === FIREBASE_JWKS_URL) {
      return new Response(JSON.stringify(signer.jwksPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    pushFetchedUrls.push(url);
    const headers = (init?.headers || {}) as Record<string, string>;
    assert.ok(headers.Authorization.startsWith('vapid t='));
    assert.equal(headers['Content-Encoding'], 'aes128gcm');
    if (url.includes('apple.com')) {
      return new Response('Gone', { status: 410 });
    }
    return new Response('', { status: 201 });
  };

  const okRes = await onRequestPost({
    request: new Request('https://maydan-6v6.pages.dev/api/send-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://maydan-6v6.pages.dev',
        Authorization: `Bearer ${validAdminToken}`,
      },
      body: JSON.stringify({
        title: 'موعد المباراة',
        body: 'التجمع الساعة 8 مساءً',
        subscriptions: [
          { id: 'sub_fcm_1', endpoint: 'https://fcm.googleapis.com/fcm/send/token123', keys: { p256dh: uaPub, auth: uaAuth } },
          { id: 'sub_apple_2', endpoint: 'https://web.push.apple.com/tokenExpired', keys: { p256dh: uaPub, auth: uaAuth } },
          { id: 'sub_ssrf_3', endpoint: 'https://169.254.169.254/latest/meta-data', keys: { p256dh: uaPub, auth: uaAuth } },
          { id: 'sub_ssrf_4', endpoint: 'https://storage.googleapis.com/private/leak', keys: { p256dh: uaPub, auth: uaAuth } },
        ],
      }),
    }),
    env,
    fetchImpl: mockFetch,
  });

  assert.equal(okRes.status, 200);
  const json = (await okRes.json()) as Record<string, unknown>;
  assert.equal(json.ok, true);
  assert.equal(json.sent, 1);
  assert.equal(json.failed, 1);
  assert.equal(json.skipped, 2);
  assert.deepEqual(json.expiredIds, ['sub_apple_2']);
  assert.equal(pushFetchedUrls.length, 2);
});

