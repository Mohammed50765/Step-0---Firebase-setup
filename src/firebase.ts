import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  setPersistence,
} from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { getLang, type AppLang } from './i18n';
import {
  bootAuthPersistence,
  classifyConnectionError,
  isTrustedDeviceAuthEnabled,
  isTrustedDeviceCacheEnabled,
  isValidRecaptchaSiteKey,
  orchestrateAuthPersistencePreference,
  purgePersistentTeamSnapshots,
  resolveAuthPersistenceMode,
  resolveFirestoreCacheMode,
  setTrustedDeviceAuthPreference,
  setTrustedDeviceCachePreference,
  type AppCheckLifecycleState,
  type AppCheckStatus,
  type AuthPersistenceApplyResult,
  type AuthPersistenceLayer,
  type AuthPersistenceMode,
  type ConnectionDiagnosticResult,
  type FirestoreCacheMode,
} from './localCachePrivacy';

import { buildFirebaseAppConfig, FIREBASE_AUTH_DOMAIN } from './authFlow';

const resolvedFirebaseConfig = buildFirebaseAppConfig(firebaseConfig);
const app = initializeApp(resolvedFirebaseConfig);

export { FIREBASE_AUTH_DOMAIN };

export const ACTIVE_FIRESTORE_CACHE_MODE: FirestoreCacheMode = resolveFirestoreCacheMode();

function initPrivacySafeDb(mode: FirestoreCacheMode): Firestore {
  if (mode === 'persistent') {
    try {
      return initializeFirestore(
        app,
        {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          }),
        },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      try {
        return initializeFirestore(
          app,
          {
            localCache: persistentLocalCache({}),
          },
          firebaseConfig.firestoreDatabaseId
        );
      } catch {
        try {
          return initializeFirestore(
            app,
            {
              localCache: memoryLocalCache(),
            },
            firebaseConfig.firestoreDatabaseId
          );
        } catch {
          return getFirestore(app, firebaseConfig.firestoreDatabaseId);
        }
      }
    }
  }

  try {
    return initializeFirestore(
      app,
      {
        localCache: memoryLocalCache(),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db: Firestore = initPrivacySafeDb(ACTIVE_FIRESTORE_CACHE_MODE);
export const auth = getAuth(app);

export function getLocalCacheMode(): FirestoreCacheMode {
  return ACTIVE_FIRESTORE_CACHE_MODE;
}

export {
  isTrustedDeviceAuthEnabled,
  isTrustedDeviceCacheEnabled,
  setTrustedDeviceAuthPreference,
  setTrustedDeviceCachePreference,
};

/**
 * Safely disables persistent caching and, when currently running in persistent mode,
 * follows Firebase's strict `terminate(db)` -> `clearIndexedDbPersistence(db)` sequence.
 * Never claims IndexedDB was cleared unless both APIs resolve without error.
 */
export async function disableTrustedDeviceCacheSafely(lang: AppLang = getLang()): Promise<{
  enabled: false;
  indexedDbAttempted: boolean;
  indexedDbCleared: boolean;
  requiresReload: boolean;
  errorCode?: string;
  messageAr: string;
}> {
  const en = lang === 'en';
  setTrustedDeviceCachePreference(false);
  purgePersistentTeamSnapshots();

  if (ACTIVE_FIRESTORE_CACHE_MODE !== 'persistent') {
    return {
      enabled: false,
      indexedDbAttempted: false,
      indexedDbCleared: false,
      requiresReload: false,
      messageAr: en
        ? 'Safe temporary mode is already active and team snapshots were removed from localStorage.'
        : 'الوضع المؤقت الآمن نشط بالفعل وتم التأكد من إزالة لقطات الفريق من localStorage.',
    };
  }

  try {
    await terminate(db);
    await clearIndexedDbPersistence(db);
    return {
      enabled: false,
      indexedDbAttempted: true,
      indexedDbCleared: true,
      requiresReload: true,
      messageAr: en
        ? 'Persistent cache disabled and old IndexedDB data cleared — reload now to start in safe memory-only mode ✓'
        : 'تم إيقاف التخزين الدائم ومسح بيانات IndexedDB القديمة بنجاح — أعد التحميل الآن لبدء الجلسة بوضع الذاكرة المؤقتة الآمن ✓',
    };
  } catch (err: unknown) {
    const errorCode =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code || 'unknown')
        : 'unknown';
    return {
      enabled: false,
      indexedDbAttempted: true,
      indexedDbCleared: false,
      requiresReload: true,
      errorCode,
      messageAr: en
        ? 'Persistent cache has been disabled for future sessions, but old IndexedDB data could not be cleared right now (close other tabs of the app or clear site data, then reload).'
        : 'تم تعطيل التخزين الدائم للجلسات القادمة، لكن تعذّر مسح بيانات IndexedDB القديمة الآن (تأكّد من إغلاق باقي تبويبات التطبيق أو امسح بيانات الموقع من المتصفح، ثم أعد التحميل).',
    };
  }
}

// Optional Firebase App Check (Web - reCAPTCHA v3).
// Strictly separates 'unconfigured' | 'initializing' | 'active' | 'failed'.
// Never marks active before initializeAppCheck succeeds; never uses hardcoded secrets/debug tokens.
let appCheckInstance: AppCheck | null = null;
let appCheckState: AppCheckLifecycleState = 'unconfigured';
let appCheckErrorMessage: string | undefined;

function initOptionalAppCheck(): void {
  if (typeof window === 'undefined') {
    appCheckState = 'unconfigured';
    return;
  }
  const envKey =
    typeof import.meta !== 'undefined' && import.meta.env
      ? String(import.meta.env.VITE_RECAPTCHA_SITE_KEY || '').trim()
      : '';
  const configKey = String(
    (firebaseConfig as { recaptchaSiteKey?: string }).recaptchaSiteKey || ''
  ).trim();
  const rawKey = envKey || configKey;
  if (!isValidRecaptchaSiteKey(rawKey)) {
    appCheckState = 'unconfigured';
    appCheckInstance = null;
    appCheckErrorMessage = undefined;
    return;
  }
  appCheckState = 'initializing';
  try {
    const instance = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(rawKey),
      isTokenAutoRefreshEnabled: true,
    });
    appCheckInstance = instance;
    appCheckState = 'active';
    appCheckErrorMessage = undefined;
  } catch (err) {
    appCheckInstance = null;
    appCheckState = 'failed';
    appCheckErrorMessage = err instanceof Error ? err.message : String(err);
    console.warn('App Check initialization failed:', appCheckErrorMessage);
  }
}

initOptionalAppCheck();

export function getAppCheckStatus(): AppCheckStatus {
  const isActive = appCheckState === 'active' && appCheckInstance !== null;
  return {
    state: appCheckState,
    configured: appCheckState !== 'unconfigured',
    active: isActive,
    mode: isActive ? 'recaptcha-v3' : 'not-configured',
    ...(appCheckErrorMessage ? { errorMessage: appCheckErrorMessage } : {}),
  };
}

let activeAuthPersistenceMode: AuthPersistenceMode = resolveAuthPersistenceMode();
let lastAuthPersistenceResult: AuthPersistenceApplyResult | null = null;

export function getAuthPersistenceMode(): AuthPersistenceMode {
  return activeAuthPersistenceMode;
}

export function getLastAuthPersistenceResult(): AuthPersistenceApplyResult | null {
  return lastAuthPersistenceResult;
}

function applyFirebaseAuthLayer(layer: AuthPersistenceLayer): Promise<void> {
  if (layer === 'browserLocal') return setPersistence(auth, browserLocalPersistence);
  if (layer === 'indexedDBLocal') return setPersistence(auth, indexedDBLocalPersistence);
  return setPersistence(auth, browserSessionPersistence);
}

let authPersistenceSettled = false;

// Configure browserLocalPersistence ONCE at app startup (never inside click handlers)
// so signInWithPopup remains synchronous in the user-gesture call stack across Desktop, Mobile, PWA, and Android APK.
const initialAuthPersistencePromise: Promise<void> = bootAuthPersistence(applyFirebaseAuthLayer)
  .then((res) => {
    activeAuthPersistenceMode = res.mode;
    lastAuthPersistenceResult = res;
    if (!res.applied || res.fellBackToSession) {
      console.warn('Firebase Auth persistence fallback/notice:', res.errorCode || res.mode);
    }
  })
  .catch((err) => {
    console.warn('Firebase Auth initial persistence setup failed:', err instanceof Error ? err.message : String(err));
  })
  .finally(() => {
    authPersistenceSettled = true;
  });

let authPersistenceChain: Promise<void> = initialAuthPersistencePromise;

export const authPersistenceReady: Promise<void> = initialAuthPersistencePromise;

export function isAuthPersistenceSettled(): boolean {
  return authPersistenceSettled;
}

export function waitForAuthPersistence(): Promise<void> {
  return authPersistenceChain;
}

export async function applyAuthPersistencePreference(
  rememberOnTrustedDevice: boolean
): Promise<AuthPersistenceApplyResult> {
  const run = async (): Promise<AuthPersistenceApplyResult> => {
    const res = await orchestrateAuthPersistencePreference(
      rememberOnTrustedDevice,
      applyFirebaseAuthLayer
    );
    activeAuthPersistenceMode = res.mode;
    lastAuthPersistenceResult = res;
    if (!res.applied || res.fellBackToSession) {
      console.warn('Firebase Auth persistence warning:', res.errorCode || res.mode);
    }
    return res;
  };
  const nextPromise = authPersistenceChain.then(run, run);
  authPersistenceChain = nextPromise.then(
    () => undefined,
    () => undefined
  );
  return nextPromise;
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export { deleteUser };

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  code?: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function extractFirestoreErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof (error as { code?: unknown }).code === 'string') {
    const raw = String((error as { code: string }).code).trim();
    if (raw) return raw;
  }
  const msg = error instanceof Error ? error.message : String(error ?? '');
  const lower = msg.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'permission-denied';
  }
  if (lower.includes('unavailable') || lower.includes('offline') || lower.includes('failed to fetch')) {
    return 'unavailable';
  }
  if (lower.includes('failed-precondition') || lower.includes('requires an index')) {
    return 'failed-precondition';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'resource-exhausted';
  }
  if (lower.includes('unauthenticated')) {
    return 'unauthenticated';
  }
  if (lower.includes('not-found') || lower.includes('no document to update')) {
    return 'not-found';
  }
  if (lower.includes('invalid-argument')) {
    return 'invalid-argument';
  }
  return 'unknown';
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const code = extractFirestoreErrorCode(error);
  const rawMessage = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: rawMessage,
    code,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  const wrapped = new Error(JSON.stringify(errInfo)) as Error & {
    code?: string;
    operationType?: OperationType;
    path?: string | null;
    rawMessage?: string;
  };
  wrapped.code = code;
  wrapped.operationType = operationType;
  wrapped.path = path;
  wrapped.rawMessage = rawMessage;
  throw wrapped;
}

export async function diagnoseConnection(): Promise<ConnectionDiagnosticResult> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      reachable: true,
      status: 'connected',
      code: 'ok',
      message: 'Connected to Firestore backend.',
    };
  } catch (error) {
    const diag = classifyConnectionError(error);
    if (!diag.reachable) {
      console.warn(`Firestore connection diagnostic [${diag.status}]:`, diag.code, diag.message);
    }
    return diag;
  }
}

export async function testConnection(): Promise<boolean> {
  const diag = await diagnoseConnection();
  return diag.reachable;
}
