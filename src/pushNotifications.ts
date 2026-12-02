/**
 * MAYDAN 6V6 — Firestore Broadcast Notifications + Web Push Subscription & Admin Sender
 *
 * - Subscribes live to Firestore `/notifications` (orderBy createdAtMs desc, limit 15) for the existing header bell.
 * - Activates Web Push notifications via Service Worker using the configured VAPID public key
 *   and saves subscriptions to Firestore `/push_subscriptions`.
 * - Provides Admin Broadcast flow restricted strictly to verified platform push admin
 *   (`ammarfara210@gmail.com`), authenticated via Firebase ID Token (`Authorization: Bearer <token>`)
 *   verified server-side by Cloudflare Pages Function `/api/send-push`.
 */

import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { getLang, type AppLang } from './i18n';

export const VAPID_PUBLIC_KEY =
  'BEMkTOGMLVV6hrh-p5awbuJ4RVNiGeBL1S9XtokN2siE-5CJBJKbPWC0_Z-FtRIWMfcPYH11QopYNJK9mU5f3Dc';

export const PLATFORM_PUSH_ADMIN_EMAIL = 'ammarfara210@gmail.com';
export const FIRESTORE_NOTIF_PREFIX = 'fs_notif_';
export const NOTIFICATIONS_QUERY_LIMIT = 15;

export function isVerifiedPlatformPushAdmin(
  user?: { email?: string | null; emailVerified?: boolean | null } | null
): boolean {
  if (!user || user.emailVerified !== true) return false;
  return String(user.email || '').trim().toLowerCase() === PLATFORM_PUSH_ADMIN_EMAIL;
}

export interface FirestoreNotificationRecord {
  id: string;
  audience: 'all';
  title: string;
  body: string;
  url: string;
  senderUid: string;
  senderName: string;
  createdAtMs: number;
}

export interface SerializedPushSubscription {
  id?: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushCapabilityStatus {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
  needsIosHomeScreen: boolean;
}

export interface EnablePushResult {
  ok: boolean;
  status: 'subscribed' | 'denied' | 'unsupported' | 'ios_home_screen_required' | 'auth_required' | 'error';
  message: string;
  subscriptionId?: string;
}

export interface AdminBroadcastResult {
  ok: boolean;
  savedToFirestore: boolean;
  pushAttempted: boolean;
  pushOk: boolean;
  pushHttpStatus?: number;
  totalSubscriptions: number;
  sentCount: number;
  failedCount: number;
  expiredCleaned: number;
  notificationId?: string;
  message: string;
}

/**
 * Pure Base64URL -> Uint8Array converter for PushManager.subscribe({ applicationServerKey }).
 */
export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const clean = String(base64String || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  const padding = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4));
  const base64 = clean + padding;
  const rawData =
    typeof atob === 'function'
      ? atob(base64)
      : Buffer.from(base64, 'base64').toString('binary');
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Deterministic safe Firestore document ID (^[a-zA-Z0-9_-]{1,128}$) keyed by uid + endpoint hash,
 * allowing one user to subscribe on multiple devices without collisions.
 */
export function buildPushSubscriptionDocId(uid: string, endpoint: string): string {
  const safeUid = String(uid || 'anon')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 48) || 'user';
  const ep = String(endpoint || '');
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < ep.length; i++) {
    const ch = ep.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + ((i & 0xff) << 3);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const hashHex = `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
  return `${safeUid}__${hashHex}`.slice(0, 128);
}

export function isSafeInternalUrl(rawUrl: unknown): boolean {
  const s = String(rawUrl ?? '').trim();
  if (!s) return true;
  return s.length <= 200 && /^\/[^\s]*$/.test(s);
}

export function validatePushSubscriptionPayload(sub: unknown): {
  valid: boolean;
  reason?: string;
  normalized?: SerializedPushSubscription;
} {
  if (!sub || typeof sub !== 'object') {
    return { valid: false, reason: 'invalid_object' };
  }
  const obj = sub as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const endpoint = String(obj.endpoint || '').trim();
  const p256dh = String(obj.keys?.p256dh || '').trim();
  const authKey = String(obj.keys?.auth || '').trim();

  if (!endpoint.startsWith('https://') || endpoint.length < 16 || endpoint.length > 1024) {
    return { valid: false, reason: 'invalid_endpoint' };
  }
  if (p256dh.length < 20 || p256dh.length > 200) {
    return { valid: false, reason: 'invalid_p256dh' };
  }
  if (authKey.length < 10 || authKey.length > 100) {
    return { valid: false, reason: 'invalid_auth' };
  }
  return {
    valid: true,
    normalized: {
      endpoint,
      keys: { p256dh, auth: authKey },
    },
  };
}

export function validateAdminBroadcastInput(input: {
  title: string;
  body: string;
  url?: string;
}): {
  valid: boolean;
  errorKey?: 'missing_title' | 'missing_body' | 'invalid_url';
  title: string;
  body: string;
  url: string;
} {
  const title = String(input.title || '').trim().slice(0, 120);
  const body = String(input.body || '').trim().slice(0, 600);
  const rawUrl = String(input.url ?? '/').trim().slice(0, 200);
  const url = rawUrl || '/';

  if (!title) return { valid: false, errorKey: 'missing_title', title, body, url };
  if (!body) return { valid: false, errorKey: 'missing_body', title, body, url };
  if (!isSafeInternalUrl(url)) return { valid: false, errorKey: 'invalid_url', title, body, url };
  return { valid: true, title, body, url };
}

export function sortNotificationsNewestFirst<T extends { createdAtMs?: number; id?: string }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    const diff = Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0);
    if (diff !== 0) return diff;
    return String(b.id || '').localeCompare(String(a.id || ''));
  });
}

export function countUnreadFirestoreNotifications(
  items: Array<{ id: string }>,
  readIds: string[]
): number {
  const readSet = new Set(readIds);
  let unread = 0;
  for (const item of items) {
    if (!readSet.has(`${FIRESTORE_NOTIF_PREFIX}${item.id}`) && !readSet.has(item.id)) {
      unread += 1;
    }
  }
  return unread;
}

export function formatNotificationRelativeTime(
  createdAtMs: number,
  lang: AppLang = 'ar',
  nowMs: number = Date.now()
): string {
  const ts = Number(createdAtMs || 0);
  if (!Number.isFinite(ts) || ts <= 0) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  const en = lang === 'en';
  if (diffSec < 60) return en ? 'Just now' : 'الآن';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return en ? `${diffMin}m ago` : `منذ ${diffMin} د`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return en ? `${diffHr}h ago` : `منذ ${diffHr} س`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return en ? `${diffDay}d ago` : `منذ ${diffDay} ي`;
  try {
    return new Date(ts).toLocaleDateString(en ? 'en-US' : 'ar-SA', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

function generateNotifDocId(): string {
  const ts = Date.now().toString(36);
  let rand = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(6);
    crypto.getRandomValues(buf);
    rand = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
  } else {
    rand = Math.random().toString(36).slice(2, 10);
  }
  return `notif_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function isIosSafariNotStandalone(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos =
    /iphone|ipad|ipod/i.test(ua) ||
    (/macintosh/i.test(ua) && (navigator.maxTouchPoints ?? 0) > 1);
  if (!isIos) return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  const standalone =
    nav.standalone === true ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches);
  return !standalone;
}

class MaydanPushNotificationsService {
  private notifications: FirestoreNotificationRecord[] = [];
  private listeners = new Set<() => void>();
  private unsubFirestore: Unsubscribe | null = null;
  private initialized = false;
  private currentUid: string | null = null;

  /**
   * Local-First compliance: init() no longer attaches a standalone onAuthStateChanged
   * listener or Firestore onSnapshot on boot. Notifications are explicitly activated
   * only by MaydanBackendService once an active online cloud session is established.
   */
  init(): void {
    this.initialized = true;
  }

  /**
   * Explicitly binds the Firestore `/notifications` listener to an active online cloud session.
   */
  activateForCloudSession(user: User | null, options?: { online?: boolean }): void {
    const isOnline =
      options?.online !== undefined
        ? Boolean(options.online)
        : typeof navigator === 'undefined' || navigator.onLine !== false;
    const nextUid = user && user.emailVerified ? user.uid : null;
    if (!nextUid || !isOnline) {
      if (!nextUid) {
        this.deactivate();
      } else {
        this.stopListener();
        this.emitChange();
      }
      return;
    }
    if (nextUid === this.currentUid && this.unsubFirestore) {
      this.emitChange();
      return;
    }
    this.currentUid = nextUid;
    this.startListener();
    this.emitChange();
  }

  /**
   * Detaches the Firestore `/notifications` listener and clears cached broadcast records.
   */
  deactivate(): void {
    this.currentUid = null;
    this.stopListener();
    this.notifications = [];
    this.emitChange();
  }

  isCurrentUserPushAdmin(): boolean {
    return isVerifiedPlatformPushAdmin(auth.currentUser);
  }

  stopListener(): void {
    if (this.unsubFirestore) {
      try {
        this.unsubFirestore();
      } catch {
        // ignore unsubscribe error
      }
      this.unsubFirestore = null;
    }
  }

  private mapSnapToRecords(snap: { forEach: (cb: (docSnap: { id: string; data: () => unknown }) => void) => void }): FirestoreNotificationRecord[] {
    const rows: FirestoreNotificationRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      const createdAtObj = d.createdAt as { toMillis?: () => number } | undefined;
      const createdAtMs =
        typeof d.createdAtMs === 'number' && Number.isFinite(d.createdAtMs)
          ? d.createdAtMs
          : createdAtObj && typeof createdAtObj.toMillis === 'function'
            ? createdAtObj.toMillis()
            : 0;
      rows.push({
        id: String(d.id || docSnap.id),
        audience: 'all',
        title: String(d.title || ''),
        body: String(d.body || ''),
        url: typeof d.url === 'string' && isSafeInternalUrl(d.url) ? d.url : '/',
        senderUid: String(d.senderUid || ''),
        senderName: String(d.senderName || ''),
        createdAtMs,
      });
    });
    return sortNotificationsNewestFirst(rows).slice(0, NOTIFICATIONS_QUERY_LIMIT);
  }

  private startListener(useFallbackUnordered = false): void {
    this.stopListener();
    try {
      const q = useFallbackUnordered
        ? query(
            collection(db, 'notifications'),
            where('audience', '==', 'all'),
            limit(NOTIFICATIONS_QUERY_LIMIT)
          )
        : query(
            collection(db, 'notifications'),
            where('audience', '==', 'all'),
            orderBy('createdAtMs', 'desc'),
            limit(NOTIFICATIONS_QUERY_LIMIT)
          );
      this.unsubFirestore = onSnapshot(
        q,
        (snap) => {
          this.notifications = this.mapSnapToRecords(snap);
          this.emitChange();
        },
        (err) => {
          const code = String((err as { code?: string })?.code || '');
          if (!useFallbackUnordered && code === 'failed-precondition') {
            this.startListener(true);
            return;
          }
          console.warn('Firestore notifications listener error:', err?.message || err);
        }
      );
    } catch (err) {
      console.warn('Could not attach notifications listener:', err);
    }
  }

  getNotifications(): FirestoreNotificationRecord[] {
    return this.notifications;
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private emitChange(): void {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // ignore listener failure
      }
    });
  }

  async getPushCapabilityStatus(): Promise<PushCapabilityStatus> {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return { supported: false, permission: 'unsupported', subscribed: false, needsIosHomeScreen: false };
    }
    const needsIosHomeScreen = isIosSafariNotStandalone();
    const supported =
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window;
    if (!supported) {
      return {
        supported: false,
        permission: 'unsupported',
        subscribed: false,
        needsIosHomeScreen,
      };
    }

    const permission = Notification.permission;
    let subscribed = false;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.pushManager) {
        const existing = await reg.pushManager.getSubscription();
        subscribed = Boolean(existing && existing.endpoint);
      }
    } catch {
      subscribed = false;
    }

    return {
      supported: true,
      permission,
      subscribed,
      needsIosHomeScreen,
    };
  }

  async enableMobilePush(): Promise<EnablePushResult> {
    const lang = getLang();
    const en = lang === 'en';

    if (isIosSafariNotStandalone()) {
      return {
        ok: false,
        status: 'ios_home_screen_required',
        message: en
          ? 'On iPhone/iPad, tap Share → "Add to Home Screen" first, then open Maydan from your Home Screen to enable mobile push notifications.'
          : 'على أجهزة iPhone وiPad، أضف تطبيق ميدان إلى الشاشة الرئيسية أولاً عبر زر المشاركة ثم افتحه من الشاشة الرئيسية لتفعيل إشعارات الجوال.',
      };
    }

    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window) ||
      !('Notification' in window)
    ) {
      return {
        ok: false,
        status: 'unsupported',
        message: en
          ? 'This browser does not support Web Push notifications.'
          : 'هذا المتصفح لا يدعم إشعارات الجوال (Web Push).',
      };
    }

    const user = auth.currentUser;
    if (!user || !user.emailVerified) {
      return {
        ok: false,
        status: 'auth_required',
        message: en
          ? 'Please sign in with your Google account first to activate mobile push notifications.'
          : 'يرجى تسجيل الدخول بحساب Google أولاً لتفعيل وحفظ اشتراك إشعارات الجوال.',
      };
    }

    try {
      const permission =
        Notification.permission === 'granted'
          ? 'granted'
          : await Notification.requestPermission();

      if (permission !== 'granted') {
        return {
          ok: false,
          status: 'denied',
          message: en
            ? 'Notification permission was blocked. Please allow notifications from your browser/device settings.'
            : 'تم رفض إذن الإشعارات. يمكنك تفعيل الإذن من إعدادات المتصفح أو الجوال.',
        };
      }

      let registration = await navigator.serviceWorker.getRegistration();
      if (!registration) {
        registration = await navigator.serviceWorker.register('/sw.js');
      }
      const readyReg = await navigator.serviceWorker.ready;
      const activeReg = readyReg || registration;

      let subscription = await activeReg.pushManager.getSubscription();
      if (!subscription) {
        const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
        subscription = await activeReg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey as unknown as BufferSource,
        });
      }

      const jsonSub = subscription.toJSON();
      const validated = validatePushSubscriptionPayload(jsonSub);
      if (!validated.valid || !validated.normalized) {
        return {
          ok: false,
          status: 'error',
          message: en
            ? 'Browser returned an incomplete push subscription.'
            : 'تعذّر قراءة مفاتيح اشتراك الإشعارات من المتصفح.',
        };
      }

      const subId = buildPushSubscriptionDocId(user.uid, validated.normalized.endpoint);
      const subRef = doc(db, 'push_subscriptions', subId);
      const nowMs = Date.now();
      const ua = String(navigator.userAgent || '').slice(0, 240);

      let exists = false;
      try {
        const existingSnap = await getDoc(subRef);
        exists = existingSnap.exists();
      } catch {
        exists = false;
      }

      try {
        if (exists) {
          await updateDoc(subRef, {
            endpoint: validated.normalized.endpoint,
            keys: validated.normalized.keys,
            userAgent: ua,
            lang,
            active: true,
            updatedAtMs: nowMs,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(subRef, {
            id: subId,
            uid: user.uid,
            endpoint: validated.normalized.endpoint,
            keys: validated.normalized.keys,
            userAgent: ua,
            lang,
            active: true,
            createdAtMs: nowMs,
            updatedAtMs: nowMs,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (fsErr) {
        handleFirestoreError(fsErr, exists ? OperationType.UPDATE : OperationType.CREATE, `push_subscriptions/${subId}`);
      }

      this.emitChange();
      return {
        ok: true,
        status: 'subscribed',
        subscriptionId: subId,
        message: en
          ? 'Mobile notifications enabled successfully ✓'
          : 'تم تفعيل إشعارات الجوال بنجاح ✓',
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        status: 'error',
        message: en
          ? `Could not enable mobile notifications: ${msg}`
          : `تعذّر تفعيل إشعارات الجوال: ${msg}`,
      };
    }
  }

  async sendAdminBroadcast(input: {
    title: string;
    body: string;
    url?: string;
  }): Promise<AdminBroadcastResult> {
    const lang = getLang();
    const en = lang === 'en';
    const check = validateAdminBroadcastInput(input);
    if (!check.valid) {
      const errMap: Record<NonNullable<typeof check.errorKey>, { ar: string; en: string }> = {
        missing_title: {
          ar: 'أدخل عنوان الإشعار.',
          en: 'Please enter a notification title.',
        },
        missing_body: {
          ar: 'أدخل نص الإشعار.',
          en: 'Please enter the notification message.',
        },
        invalid_url: {
          ar: 'الرابط غير صالح.',
          en: 'Invalid target URL.',
        },
      };
      const pair = check.errorKey ? errMap[check.errorKey] : errMap.missing_title;
      return {
        ok: false,
        savedToFirestore: false,
        pushAttempted: false,
        pushOk: false,
        totalSubscriptions: 0,
        sentCount: 0,
        failedCount: 0,
        expiredCleaned: 0,
        message: en ? pair.en : pair.ar,
      };
    }

    const user = auth.currentUser;
    if (!isVerifiedPlatformPushAdmin(user) || !user) {
      return {
        ok: false,
        savedToFirestore: false,
        pushAttempted: false,
        pushOk: false,
        totalSubscriptions: 0,
        sentCount: 0,
        failedCount: 0,
        expiredCleaned: 0,
        message: en
          ? 'Access denied: only the verified platform administrator can broadcast notifications.'
          : 'غير مصرح: إرسال الإشعارات الجماعية متاح لحساب المدير الموثّق فقط.',
      };
    }

    let idToken = '';
    try {
      idToken = await user.getIdToken();
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        savedToFirestore: false,
        pushAttempted: false,
        pushOk: false,
        totalSubscriptions: 0,
        sentCount: 0,
        failedCount: 0,
        expiredCleaned: 0,
        message: en
          ? `Could not acquire Firebase ID Token: ${raw}`
          : `تعذّر جلب رمز التوثيق (Firebase ID Token): ${raw}`,
      };
    }

    // Step 1: Collect active subscriptions from Firestore `push_subscriptions`
    const subscriptions: SerializedPushSubscription[] = [];
    try {
      const subSnap = await getDocs(collection(db, 'push_subscriptions'));
      subSnap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        if (d.active === false) return;
        const v = validatePushSubscriptionPayload(d);
        if (v.valid && v.normalized) {
          subscriptions.push({ ...v.normalized, id: docSnap.id });
        }
      });
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      const isPerm = /permission-denied|insufficient permissions/i.test(raw);
      return {
        ok: false,
        savedToFirestore: false,
        pushAttempted: false,
        pushOk: false,
        totalSubscriptions: 0,
        sentCount: 0,
        failedCount: 0,
        expiredCleaned: 0,
        message: isPerm
          ? en
            ? 'Access denied: only the verified platform administrator can read push subscriptions.'
            : 'غير مصرح: قراءة قائمة اشتراكات الجوال متاحة لحساب المدير الموثّق فقط.'
          : en
            ? `Could not read push subscriptions: ${raw}`
            : `تعذّر قراءة قائمة اشتراكات الجوال: ${raw}`,
      };
    }

    // Step 2: Save notification to Firestore `/notifications/{notifId}` so it appears in the bell immediately
    const notifId = generateNotifDocId();
    const nowMs = Date.now();
    try {
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        audience: 'all',
        title: check.title,
        body: check.body,
        url: check.url,
        senderUid: user.uid,
        senderName: String(user.displayName || 'Admin').slice(0, 80),
        createdAtMs: nowMs,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      const isPerm = /permission-denied|insufficient permissions/i.test(raw);
      return {
        ok: false,
        savedToFirestore: false,
        pushAttempted: false,
        pushOk: false,
        totalSubscriptions: subscriptions.length,
        sentCount: 0,
        failedCount: 0,
        expiredCleaned: 0,
        message: isPerm
          ? en
            ? 'Access denied: your account does not have admin permission to publish notifications.'
            : 'غير مصرح: حسابك لا يملك صلاحية المدير لنشر الإشعارات.'
          : en
            ? `Failed to save notification to Firestore: ${raw}`
            : `تعذّر حفظ الإشعار في قاعدة البيانات: ${raw}`,
      };
    }

    // Step 3: Dispatch Web Push via Cloudflare Pages Function POST /api/send-push with Firebase ID Token
    try {
      const res = await fetch('/api/send-push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          title: check.title,
          body: check.body,
          url: check.url,
          subscriptions,
        }),
      });

      let data: Record<string, unknown> = {};
      try {
        data = (await res.json()) as Record<string, unknown>;
      } catch {
        data = {};
      }

      if (!res.ok) {
        const is401Or403 = res.status === 401 || res.status === 403;
        const is404 = res.status === 404;
        return {
          ok: false,
          savedToFirestore: true,
          pushAttempted: true,
          pushOk: false,
          pushHttpStatus: res.status,
          totalSubscriptions: subscriptions.length,
          sentCount: 0,
          failedCount: subscriptions.length,
          expiredCleaned: 0,
          notificationId: notifId,
          message: is401Or403
            ? en
              ? 'Saved to the in-app bell ✓, but mobile push rejected the Firebase ID Token (unauthorized admin).'
              : 'تم حفظ الإشعار في جرس التطبيق ✓، لكن خادم إشعارات الجوال رفض رمز التوثيق (حساب غير مصرح له).'
            : is404
              ? en
                ? 'Saved to the in-app bell ✓. Mobile push endpoint (/api/send-push) becomes active once deployed to Cloudflare Pages.'
                : 'تم حفظ الإشعار في جرس التطبيق ✓. إرسال إشعارات الجوال (/api/send-push) يعمل تلقائياً بعد النشر على Cloudflare Pages.'
              : en
                ? `Saved to in-app bell ✓, but mobile push returned HTTP ${res.status}: ${String(data.error || '')}`
                : `تم حفظ الإشعار في جرس التطبيق ✓، لكن خادم إشعارات الجوال أعاد خطأ ${res.status}.`,
        };
      }

      const sentCount = Number(data.sent || 0);
      const failedCount = Number(data.failed || 0);
      const expiredIds = Array.isArray(data.expiredIds) ? data.expiredIds.map(String) : [];

      let expiredCleaned = 0;
      for (const expId of expiredIds) {
        if (/^[a-zA-Z0-9_-]{1,128}$/.test(expId)) {
          try {
            await deleteDoc(doc(db, 'push_subscriptions', expId));
            expiredCleaned += 1;
          } catch {
            // ignore cleanup errors
          }
        }
      }

      return {
        ok: true,
        savedToFirestore: true,
        pushAttempted: true,
        pushOk: true,
        pushHttpStatus: res.status,
        totalSubscriptions: subscriptions.length,
        sentCount,
        failedCount,
        expiredCleaned,
        notificationId: notifId,
        message:
          subscriptions.length === 0
            ? en
              ? 'Notification published to the in-app bell ✓ (No mobile push devices subscribed yet).'
              : 'تم نشر الإشعار في جرس التطبيق بنجاح ✓ (لا توجد أجهزة مشتركة في إشعارات الجوال بعد).'
            : en
              ? `Published to in-app bell & pushed to ${sentCount}/${subscriptions.length} mobile device(s) ✓`
              : `تم النشر في جرس التطبيق وإرسال إشعار الجوال إلى ${sentCount} من ${subscriptions.length} جهاز ✓`,
      };
    } catch {
      return {
        ok: false,
        savedToFirestore: true,
        pushAttempted: true,
        pushOk: false,
        totalSubscriptions: subscriptions.length,
        sentCount: 0,
        failedCount: subscriptions.length,
        expiredCleaned: 0,
        notificationId: notifId,
        message: en
          ? 'Saved to in-app bell ✓, but could not reach /api/send-push right now.'
          : 'تم حفظ الإشعار في جرس التطبيق ✓، لكن تعذّر الاتصال بـ /api/send-push حالياً.',
      };
    }
  }
}

export const pushNotificationsService = new MaydanPushNotificationsService();
