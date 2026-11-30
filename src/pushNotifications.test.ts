import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VAPID_PUBLIC_KEY,
  FIRESTORE_NOTIF_PREFIX,
  urlBase64ToUint8Array,
  buildPushSubscriptionDocId,
  validatePushSubscriptionPayload,
  validateAdminBroadcastInput,
  sortNotificationsNewestFirst,
  countUnreadFirestoreNotifications,
  formatNotificationRelativeTime,
} from './pushNotifications';
import {
  base64UrlDecode,
  base64UrlEncode,
  buildVapidAuthHeader,
  concatBytes,
  encryptWebPushPayload,
  isAllowedPushEndpoint,
  onRequestPost,
  timingSafeEqualStrings,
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
    validateAdminBroadcastInput({ secret: '', title: 'Hi', body: 'Msg' }).errorKey,
    'missing_secret'
  );
  assert.equal(
    validateAdminBroadcastInput({ secret: 'topsecret', title: '   ', body: 'Msg' }).errorKey,
    'missing_title'
  );
  assert.equal(
    validateAdminBroadcastInput({ secret: 'topsecret', title: 'Hi', body: '' }).errorKey,
    'missing_body'
  );
  assert.equal(
    validateAdminBroadcastInput({ secret: 'topsecret', title: 'Hi', body: 'Msg', url: 'javascript:alert(1)' }).errorKey,
    'invalid_url'
  );
  assert.equal(
    validateAdminBroadcastInput({ secret: 'topsecret', title: 'Match Tonight', body: 'Kickoff at 20:00' }).valid,
    true
  );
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

test('Cloudflare Function onRequestPost enforces ADMIN_PUSH_SECRET, blocks SSRF, and reports delivery/expired subscriptions', async () => {
  const vapid = await generateVapidPair();
  const env = {
    ADMIN_PUSH_SECRET: 'MaydanSuperSecret_2026!',
    VAPID_PUBLIC_KEY: vapid.publicKey,
    VAPID_PRIVATE_KEY: vapid.privateKey,
  };

  assert.equal(await timingSafeEqualStrings('abc', 'abc'), true);
  assert.equal(await timingSafeEqualStrings('abc', 'abd'), false);

  // SSRF protection checks
  assert.equal(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/abc123456'), true);
  assert.equal(isAllowedPushEndpoint('https://web.push.apple.com/Q1234567890'), true);
  assert.equal(isAllowedPushEndpoint('http://127.0.0.1:8080/push'), false);
  assert.equal(isAllowedPushEndpoint('https://169.254.169.254/latest/meta-data'), false);
  assert.equal(isAllowedPushEndpoint('https://evil.example.com/steal'), false);

  // 1. Unauthorized request (401)
  const badRes = await onRequestPost({
    request: new Request('https://maydan-6v6.pages.dev/api/send-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: 'wrong-secret', title: 'Hi', body: 'Test', subscriptions: [] }),
    }),
    env,
  });
  assert.equal(badRes.status, 401);

  // 2. Authorized request with 1 valid FCM, 1 expired Apple (410), and 1 blocked SSRF endpoint
  const uaPair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const uaPub = base64UrlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', uaPair.publicKey)));
  const uaAuth = base64UrlEncode(crypto.getRandomValues(new Uint8Array(16)));

  const fetchedUrls: string[] = [];
  const mockFetch = async (url: string, init: RequestInit) => {
    fetchedUrls.push(url);
    const headers = init.headers as Record<string, string>;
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
      headers: { 'Content-Type': 'application/json', Origin: 'https://maydan-6v6.pages.dev' },
      body: JSON.stringify({
        secret: env.ADMIN_PUSH_SECRET,
        title: 'موعد المباراة',
        body: 'التجمع الساعة 8 مساءً',
        subscriptions: [
          { id: 'sub_fcm_1', endpoint: 'https://fcm.googleapis.com/fcm/send/token123', keys: { p256dh: uaPub, auth: uaAuth } },
          { id: 'sub_apple_2', endpoint: 'https://web.push.apple.com/tokenExpired', keys: { p256dh: uaPub, auth: uaAuth } },
          { id: 'sub_ssrf_3', endpoint: 'https://169.254.169.254/latest/meta-data', keys: { p256dh: uaPub, auth: uaAuth } },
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
  assert.equal(json.skipped, 1);
  assert.deepEqual(json.expiredIds, ['sub_apple_2']);
  assert.equal(fetchedUrls.length, 2);
});
