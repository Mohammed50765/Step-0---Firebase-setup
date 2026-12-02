/**
 * ميدان 6v6 — Local Cache, Automatic Auth Persistence, App Check & Account Cleanup Helpers
 *
 * Persistence & Offline-First Policy:
 * - Automatic Auth persistence defaults to `browserLocalPersistence` (with `indexedDBLocalPersistence`
 *   fallback, and `browserSessionPersistence` fallback only if local storage is blocked) so users stay
 *   signed in seamlessly across app restarts without any manual toggle.
 * - Default Firestore local cache mode is `persistentLocalCache` (multi-tab IndexedDB) and team
 *   snapshots use `localStorage` for instant offline-capable loads and minimal Firestore reads,
 *   unless explicitly switched to memory-only mode (`'false'`).
 * - On sign-out or account switch, `scrubAllAccountLocalCaches()` performs targeted cleanup
 *   of sensitive user/team keys while keeping non-sensitive display/UI preferences intact.
 */

export const TRUSTED_DEVICE_CACHE_PREF_KEY = 'maydan_trusted_device_cache_v1';
export const TRUSTED_DEVICE_AUTH_PREF_KEY = 'maydan_trusted_device_auth_v1';

export const USER_SCOPED_STORAGE_PREFIXES = [
  'maydan_team_cache_v1',
  'maydan_google_player_',
  'maydan_privacy_ok_',
  'maydan_m6_migration_ckpt',
  'maydan_onboard_draft',
  'maydan_active_team_',
  'maydan_last_uid',
  'maydan_last_session_meta_',
  'maydan_read_notifs_',
  'maydan_rating_meta_v1',
  'maydan_local_tab_badges_v1',
  'maydan_football_library_',
  'maydan_tunnel_entrance_played_',
  'maydan_firestore_quota_',
] as const;

/**
 * Standalone local workspace & offline utility keys that MUST persist across reloads,
 * local-first boot, login, and sign-out unless the user explicitly clicks
 * "مسح بيانات هذا الجهاز" (Clear This Device's Data).
 */
export const LOCAL_WORKSPACE_STORAGE_PREFIXES = [
  'six_aside_demo_local_',
  'maydan_tactics_studio_v1',
  'maydan_pending_join_code',
  'maydan_dual_match_timer_v1',
  'maydan_live_match_hud_v1',
  'maydan_gto_duel_history_v1',
  'maydan_scout_draft_progress_v1_',
] as const;

export type AccountCacheScrubReason =
  | 'boot'
  | 'auth_null'
  | 'reload_same_user'
  | 'enter_local'
  | 'explicit_sign_out'
  | 'account_switch';

/**
 * Strict lifecycle guard for scrubbing account-scoped local caches.
 * Permitted ONLY on:
 *  (a) explicit user sign-out (`explicit_sign_out`), or
 *  (b) genuine account switch (`prevUid && nextUid && prevUid !== nextUid`).
 * NEVER on boot, auth-null, same-user reload, or entering local mode.
 */
export function shouldScrubAccountCaches(
  reason: AccountCacheScrubReason,
  prevUid?: string | null,
  nextUid?: string | null
): boolean {
  if (reason === 'explicit_sign_out') return true;
  if (reason === 'account_switch') {
    const a = String(prevUid ?? '').trim();
    const b = String(nextUid ?? '').trim();
    return Boolean(a && b && a !== b);
  }
  return false;
}

export const PRESERVED_DEVICE_PREF_KEYS = new Set<string>([
  TRUSTED_DEVICE_CACHE_PREF_KEY,
  TRUSTED_DEVICE_AUTH_PREF_KEY,
  'maydan_data_saver',
  'maydan_tactics_muted',
  'maydan_lang',
  'maydan_font_scale',
  'maydan_welcome_guide_seen_v1',
  'maydan_tunnel_sound_pref_v1',
  'maydan_ios_install_dismissed_v1',
]);

/**
 * Explicit Section 7 classification of all browser storage keys across Categories A, B, C, and D.
 */
export const STORAGE_POLICY_CLASSIFICATION = {
  categoryA_devicePrefs: [
    'maydan_lang',
    'maydan_font_scale',
    'maydan_data_saver',
    'maydan_tactics_muted',
    'maydan_welcome_guide_seen_v1',
    'maydan_tunnel_sound_pref_v1',
    'maydan_ios_install_dismissed_v1',
    TRUSTED_DEVICE_CACHE_PREF_KEY,
    TRUSTED_DEVICE_AUTH_PREF_KEY,
  ],
  categoryB_userPrivate: [
    'maydan_last_uid',
    'maydan_last_session_meta_',
    'maydan_active_team_',
    'maydan_google_player_',
    'maydan_privacy_ok_',
    'maydan_onboard_draft',
    'maydan_m6_migration_ckpt',
    'maydan_read_notifs_',
    'maydan_local_tab_badges_v1',
    'maydan_football_library_',
  ],
  categoryC_teamScoped: [
    'maydan_team_cache_v1',
    'maydan_rating_meta_v1',
  ],
  categoryD_localWorkspace: [
    'six_aside_demo_local_',
    'maydan_tactics_studio_v1',
    'maydan_pending_join_code',
    'maydan_dual_match_timer_v1',
    'maydan_live_match_hud_v1',
    'maydan_gto_duel_history_v1',
    'maydan_scout_draft_progress_v1_',
  ],
  categoryE_tempSessionOnly: [
    'maydan_tunnel_entrance_played_',
  ],
} as const;

/**
 * Resolves an account/team-scoped storage key so shared devices never leak state across
 * different accounts or teams. Falls back to baseKey when no uid/teamId is active (e.g. local mode),
 * and any account-scoped key in USER_SCOPED_STORAGE_PREFIXES is scrubbed on explicit sign-out or account switch.
 */
export function resolveScopedStorageKey(
  baseKey: string,
  uid?: string | null,
  teamId?: string | null
): string {
  const cleanBase = String(baseKey || '').trim();
  const cleanUid = String(uid ?? '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const cleanTeam = String(teamId ?? '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleanUid && cleanTeam) {
    return `${cleanBase}__${cleanUid}__${cleanTeam}`;
  }
  if (cleanUid) {
    return `${cleanBase}__${cleanUid}`;
  }
  if (cleanTeam && cleanTeam !== 'main') {
    return `${cleanBase}__team_${cleanTeam}`;
  }
  return cleanBase;
}

export type FirestoreCacheMode = 'memory' | 'persistent';
export type AuthPersistenceMode = 'session' | 'local';
export type SnapshotCacheTarget = 'session' | 'local';
export type AppCheckLifecycleState = 'unconfigured' | 'initializing' | 'active' | 'failed';

export interface AppCheckStatus {
  state: AppCheckLifecycleState;
  configured: boolean;
  active: boolean;
  mode: 'recaptcha-v3' | 'not-configured';
  errorMessage?: string;
}

export type AccountCleanupErrorKind =
  | 'not_found'
  | 'permission_denied'
  | 'network'
  | 'precondition'
  | 'unknown';

export interface AccountCleanupFailure {
  step: string;
  path: string;
  kind: AccountCleanupErrorKind;
  code: string;
  message: string;
}

export type ConnectionDiagnosticStatus =
  | 'connected'
  | 'permission_denied_reachable'
  | 'offline'
  | 'quota_exceeded'
  | 'config_error'
  | 'internal_error';

export interface ConnectionDiagnosticResult {
  reachable: boolean;
  status: ConnectionDiagnosticStatus;
  code: string;
  message: string;
}

export interface StorageLikeReader {
  getItem(key: string): string | null;
}

export interface StorageLikeWriter {
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StorageLikeFull extends StorageLikeReader, StorageLikeWriter {
  readonly length: number;
  key(index: number): string | null;
  clear?: () => void;
}

function getDefaultLocalStorage(): StorageLikeFull | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Restricted storage environment (e.g. private browsing / sandboxed iframe)
  }
  return null;
}

function getDefaultSessionStorage(): StorageLikeFull | null {
  try {
    if (typeof globalThis !== 'undefined' && 'sessionStorage' in globalThis && globalThis.sessionStorage) {
      return globalThis.sessionStorage;
    }
  } catch {
    // Restricted storage environment
  }
  return null;
}

/**
 * Returns true by default (persistent multi-tab IndexedDB cache enabled) unless the user
 * explicitly opted out (`'false'`) or storage is unavailable.
 */
export function isTrustedDeviceCacheEnabled(storage?: StorageLikeReader | null): boolean {
  const store = storage === undefined ? getDefaultLocalStorage() : storage;
  if (!store) return true;
  try {
    return store.getItem(TRUSTED_DEVICE_CACHE_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

/**
 * Decides the Firestore localCache mode BEFORE initializeFirestore() is called.
 * Defaults to `'persistent'` (persistentLocalCache with persistentMultipleTabManager)
 * unless explicitly disabled (`'false'`).
 */
export function resolveFirestoreCacheMode(storage?: StorageLikeReader | null): FirestoreCacheMode {
  return isTrustedDeviceCacheEnabled(storage) ? 'persistent' : 'memory';
}

/**
 * Decides where team snapshot caches are stored:
 * - `'local'` (localStorage) by default for fast offline-ready hydration.
 * - `'session'` (sessionStorage) only when persistent caching is explicitly disabled.
 */
export function resolveSnapshotCacheTarget(storage?: StorageLikeReader | null): SnapshotCacheTarget {
  return isTrustedDeviceCacheEnabled(storage) ? 'local' : 'session';
}

/**
 * Automatic session persistence is enabled by default across reloads (`browserLocalPersistence`
 * with `indexedDBLocalPersistence` fallback). Returns false only if explicitly set to `'false'`.
 */
export function isTrustedDeviceAuthEnabled(storage?: StorageLikeReader | null): boolean {
  const store = storage === undefined ? getDefaultLocalStorage() : storage;
  if (!store) return true;
  try {
    return store.getItem(TRUSTED_DEVICE_AUTH_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function resolveAuthPersistenceMode(storage?: StorageLikeReader | null): AuthPersistenceMode {
  return isTrustedDeviceAuthEnabled(storage) ? 'local' : 'session';
}

export interface TrustedDeviceAuthPreferenceResult {
  enabled: boolean;
  mode: AuthPersistenceMode;
  persisted: boolean;
  storageError?: string;
}

export type AuthPersistenceLayer = 'browserLocal' | 'indexedDBLocal' | 'browserSession';

export interface AuthPersistenceApplyResult {
  enabled: boolean;
  mode: AuthPersistenceMode;
  requestedMode: AuthPersistenceMode;
  persisted: boolean;
  applied: boolean;
  fellBackToSession: boolean;
  layer?: AuthPersistenceLayer;
  errorCode?: string;
  warningMessageAr?: string;
  warningMessageEn?: string;
}

export function setTrustedDeviceAuthPreference(
  enabled: boolean,
  storage?: (StorageLikeWriter & Partial<StorageLikeReader>) | null
): TrustedDeviceAuthPreferenceResult {
  const wantEnabled = Boolean(enabled);
  const store = storage === undefined ? getDefaultLocalStorage() : storage;
  if (!store) {
    return {
      enabled: false,
      mode: 'session',
      persisted: false,
      storageError: 'storage_unavailable',
    };
  }
  try {
    if (wantEnabled) {
      store.setItem(TRUSTED_DEVICE_AUTH_PREF_KEY, 'true');
      if (typeof store.getItem === 'function') {
        const verified = store.getItem(TRUSTED_DEVICE_AUTH_PREF_KEY) === 'true';
        if (!verified) {
          return {
            enabled: false,
            mode: 'session',
            persisted: false,
            storageError: 'storage_write_unverified',
          };
        }
      }
      return { enabled: true, mode: 'local', persisted: true };
    } else {
      store.setItem(TRUSTED_DEVICE_AUTH_PREF_KEY, 'false');
      if (typeof store.getItem === 'function') {
        const verifiedOff = store.getItem(TRUSTED_DEVICE_AUTH_PREF_KEY) === 'false';
        if (!verifiedOff) {
          return {
            enabled: true,
            mode: 'local',
            persisted: false,
            storageError: 'storage_write_unverified',
          };
        }
      }
      return { enabled: false, mode: 'session', persisted: true };
    }
  } catch (err: unknown) {
    const errMsg =
      err && typeof err === 'object' && 'name' in err
        ? String((err as { name?: unknown }).name || 'storage_error')
        : err instanceof Error
          ? err.message
          : 'storage_error';
    return {
      enabled: false,
      mode: 'session',
      persisted: false,
      storageError: errMsg || 'storage_error',
    };
  }
}

function extractPersistenceErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
    return (err as { code: string }).code;
  }
  if (err instanceof Error && err.message) return err.message;
  return 'persistence_error';
}

/**
 * Pure, dependency-injected orchestrator for Firebase Auth persistence.
 * Ensures the persisted preference in localStorage NEVER contradicts the active Firebase Auth mode,
 * and never reports success when local persistence fails or falls back to temporary session mode.
 * Completely independent from Firestore persistentLocalCache() (`TRUSTED_DEVICE_CACHE_PREF_KEY`).
 */
export async function orchestrateAuthPersistencePreference(
  rememberOnTrustedDevice: boolean,
  applyLayer: (layer: AuthPersistenceLayer) => Promise<void>,
  storage?: (StorageLikeWriter & Partial<StorageLikeReader>) | null
): Promise<AuthPersistenceApplyResult> {
  const wantLocal = Boolean(rememberOnTrustedDevice);
  const requestedMode: AuthPersistenceMode = wantLocal ? 'local' : 'session';

  if (wantLocal) {
    const pref = setTrustedDeviceAuthPreference(true, storage);
    if (!pref.persisted) {
      let sessionApplied = false;
      try {
        await applyLayer('browserSession');
        sessionApplied = true;
      } catch {
        sessionApplied = false;
      }
      return {
        enabled: false,
        mode: 'session',
        requestedMode: 'local',
        persisted: false,
        applied: sessionApplied,
        fellBackToSession: true,
        ...(sessionApplied ? { layer: 'browserSession' as const } : {}),
        errorCode: pref.storageError || 'storage_unavailable',
        warningMessageAr:
          'تعذّر حفظ خيار تذكّر الدخول على هذا المتصفح (قد يكون التخزين المحلي مقيداً أو الوضع الخاص مفعّلاً). سيستمر الدخول مؤقتاً لهذه الجلسة فقط.',
        warningMessageEn:
          'Could not save "Remember Me" in this browser (storage may be restricted or Private Mode enabled). Sign-in will stay temporary for this session only.',
      };
    }

    let lastErrCode = '';
    for (const layer of ['browserLocal', 'indexedDBLocal'] as const) {
      try {
        await applyLayer(layer);
        return {
          enabled: true,
          mode: 'local',
          requestedMode: 'local',
          persisted: true,
          applied: true,
          fellBackToSession: false,
          layer,
        };
      } catch (err) {
        lastErrCode = extractPersistenceErrorCode(err);
      }
    }

    // Local persistence failed across both local layers -> fall back to session and reconcile preference
    setTrustedDeviceAuthPreference(false, storage);
    let sessionApplied = false;
    try {
      await applyLayer('browserSession');
      sessionApplied = true;
    } catch (err) {
      lastErrCode = lastErrCode || extractPersistenceErrorCode(err);
    }
    return {
      enabled: false,
      mode: 'session',
      requestedMode: 'local',
      persisted: false,
      applied: sessionApplied,
      fellBackToSession: true,
      ...(sessionApplied ? { layer: 'browserSession' as const } : {}),
      errorCode: lastErrCode || 'persistence_local_unavailable',
      warningMessageAr:
        'تعذّر تفعيل بقاء تسجيل الدخول الدائم في هذا المتصفح، لذا تم التحويل تلقائياً إلى وضع الجلسة المؤقتة الآمن (ينتهي الدخول بإغلاق المتصفح).',
      warningMessageEn:
        'Persistent sign-in could not be enabled in this browser, so it automatically fell back to temporary session mode.',
    };
  }

  // Requested temporary session mode (default shared-device privacy mode)
  const pref = setTrustedDeviceAuthPreference(false, storage);
  let lastErrCode = pref.storageError || '';
  try {
    await applyLayer('browserSession');
    return {
      enabled: false,
      mode: 'session',
      requestedMode: 'session',
      persisted: pref.persisted,
      applied: true,
      fellBackToSession: false,
      layer: 'browserSession',
      ...(pref.storageError ? { errorCode: pref.storageError } : {}),
    };
  } catch (err) {
    lastErrCode = extractPersistenceErrorCode(err);
  }

  // Extreme browser restriction where sessionStorage persistence is unavailable
  try {
    await applyLayer('browserLocal');
    return {
      enabled: false,
      mode: 'local',
      requestedMode: 'session',
      persisted: pref.persisted,
      applied: true,
      fellBackToSession: false,
      layer: 'browserLocal',
      errorCode: lastErrCode || 'persistence_session_unavailable',
      warningMessageAr:
        'لم يدعم هذا المتصفح وضع الجلسة المؤقتة؛ تذكّر تسجيل الخروج يدوياً عند الانتهاء على الأجهزة المشتركة.',
      warningMessageEn:
        'This browser does not support temporary session persistence; remember to sign out manually on shared devices.',
    };
  } catch (err) {
    return {
      enabled: false,
      mode: 'session',
      requestedMode: 'session',
      persisted: pref.persisted,
      applied: false,
      fellBackToSession: false,
      errorCode: lastErrCode || extractPersistenceErrorCode(err),
      warningMessageAr: 'تعذّر ضبط وضع استمرارية الجلسة في المتصفح؛ سيتم استخدام الوضع الافتراضي الآمن.',
      warningMessageEn: 'Could not configure browser session persistence; using safe default.',
    };
  }
}

export async function bootAuthPersistence(
  applyLayer: (layer: AuthPersistenceLayer) => Promise<void>,
  storage?: (StorageLikeWriter & Partial<StorageLikeReader>) | null
): Promise<AuthPersistenceApplyResult> {
  let lastErrCode = '';
  for (const layer of ['browserLocal', 'indexedDBLocal'] as const) {
    try {
      await applyLayer(layer);
      setTrustedDeviceAuthPreference(true, storage);
      return {
        enabled: true,
        mode: 'local',
        requestedMode: 'local',
        persisted: true,
        applied: true,
        fellBackToSession: false,
        layer,
      };
    } catch (err) {
      lastErrCode = extractPersistenceErrorCode(err);
    }
  }

  setTrustedDeviceAuthPreference(false, storage);
  let sessionApplied = false;
  try {
    await applyLayer('browserSession');
    sessionApplied = true;
  } catch (err) {
    lastErrCode = lastErrCode || extractPersistenceErrorCode(err);
  }
  return {
    enabled: false,
    mode: 'session',
    requestedMode: 'local',
    persisted: false,
    applied: sessionApplied,
    fellBackToSession: true,
    ...(sessionApplied ? { layer: 'browserSession' as const } : {}),
    errorCode: lastErrCode || 'persistence_local_unavailable',
    warningMessageAr:
      'تعذّر تفعيل استمرارية الجلسة المحلية في هذا المتصفح، لذا تم التحويل تلقائياً إلى وضع الجلسة المؤقتة.',
    warningMessageEn:
      'Local session persistence is unavailable in this browser, so temporary session persistence was used.',
  };
}

/**
 * Saves the persistent Firestore cache preference (`'true'` or explicit `'false'`).
 * Note: Changing Firestore's localCache mode requires a clean reload.
 */
export function setTrustedDeviceCachePreference(
  enabled: boolean,
  storage?: StorageLikeWriter | null
): { enabled: boolean; requiresReload: boolean } {
  const wantEnabled = Boolean(enabled);
  const store = storage === undefined ? getDefaultLocalStorage() : storage;
  if (store) {
    try {
      store.setItem(TRUSTED_DEVICE_CACHE_PREF_KEY, wantEnabled ? 'true' : 'false');
    } catch {
      // Ignore storage write errors in restricted contexts
    }
  }
  return { enabled: wantEnabled, requiresReload: true };
}

/**
 * Removes ONLY persisted team snapshot keys (`maydan_team_cache_v1*`) from localStorage
 * without disturbing display preferences, auth preferences, or join drafts.
 */
export function purgePersistentTeamSnapshots(localStore?: StorageLikeFull | null): string[] {
  const ls = localStore === undefined ? getDefaultLocalStorage() : localStore;
  if (!ls) return [];
  const removed: string[] = [];
  try {
    const keys: string[] = [];
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (k && k.startsWith('maydan_team_cache_v1')) {
        keys.push(k);
      }
    }
    for (const k of keys) {
      try {
        ls.removeItem(k);
        removed.push(k);
      } catch {
        // Ignore single-key removal failure
      }
    }
  } catch {
    // Ignore storage enumeration errors
  }
  return removed;
}

export interface ScrubStorageOptions {
  preservePendingJoinDraft?: boolean;
  includeLocalWorkspace?: boolean;
  onlyForUid?: string | null;
}

/**
 * Collects account/team-scoped keys currently stored in localStorage.
 * NEVER includes `firebase:authUser:*` (Firebase Auth manages its own persistence).
 * Standalone local workspace keys (`LOCAL_WORKSPACE_STORAGE_PREFIXES`) are excluded
 * by default unless `includeLocalWorkspace: true` is explicitly requested (e.g.
 * "مسح بيانات هذا الجهاز" / Clear This Device Data).
 */
export function collectSensitiveStorageKeys(
  storage: Pick<StorageLikeFull, 'length' | 'key'> | null,
  options?: ScrubStorageOptions
): string[] {
  if (!storage) return [];
  const preserveJoin = Boolean(options?.preservePendingJoinDraft);
  const includeLocalWorkspace = Boolean(options?.includeLocalWorkspace);
  const onlyForUid = String(options?.onlyForUid ?? '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const prefixes: readonly string[] = includeLocalWorkspace
    ? [...USER_SCOPED_STORAGE_PREFIXES, ...LOCAL_WORKSPACE_STORAGE_PREFIXES]
    : USER_SCOPED_STORAGE_PREFIXES;
  const matches: string[] = [];
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (!k || PRESERVED_DEVICE_PREF_KEYS.has(k)) continue;
      if (k.startsWith('firebase:authUser:')) continue;
      if (preserveJoin && k.startsWith('maydan_pending_join_code')) continue;
      if (!prefixes.some((prefix) => k.startsWith(prefix))) continue;
      if (onlyForUid) {
        const matchesUid =
          k.includes(`__${onlyForUid}`) ||
          k.endsWith(`_${onlyForUid}`) ||
          k === 'maydan_last_uid' ||
          k === 'maydan_team_cache_v1' ||
          k === 'maydan_rating_meta_v1' ||
          k === 'maydan_local_tab_badges_v1' ||
          k === 'maydan_onboard_draft' ||
          k === 'maydan_m6_migration_ckpt';
        if (!matchesUid) continue;
      }
      matches.push(k);
    }
  } catch {
    // Ignore storage enumeration errors
  }
  return matches;
}

/**
 * Purges account/team-scoped keys from localStorage & sessionStorage.
 * NEVER touches `firebase:authUser:*`, non-sensitive device display preferences,
 * or standalone local workspace keys (unless `includeLocalWorkspace: true` is passed).
 */
export function scrubAllAccountLocalCaches(
  localStore?: StorageLikeFull | null,
  sessionStore?: StorageLikeFull | null,
  options?: ScrubStorageOptions
): { removedLocalKeys: string[]; clearedSession: boolean } {
  const ls = localStore === undefined ? getDefaultLocalStorage() : localStore;
  const ss = sessionStore === undefined ? getDefaultSessionStorage() : sessionStore;
  const removedLocalKeys: string[] = [];
  let clearedSession = false;

  if (ls) {
    const keysToRemove = collectSensitiveStorageKeys(ls, options);
    for (const k of keysToRemove) {
      try {
        ls.removeItem(k);
        removedLocalKeys.push(k);
      } catch {
        // Ignore single-key removal failure
      }
    }
  }

  if (ss) {
    try {
      if (typeof ss.clear === 'function') {
        ss.clear();
        clearedSession = true;
      } else {
        const sKeys: string[] = [];
        for (let i = 0; i < ss.length; i++) {
          const k = ss.key(i);
          if (k) sKeys.push(k);
        }
        for (const k of sKeys) ss.removeItem(k);
        clearedSession = true;
      }
    } catch {
      // Ignore sessionStorage clear errors
    }
  }

  return { removedLocalKeys, clearedSession };
}

/**
 * Validates that a reCAPTCHA v3 site key is genuinely configured (not empty or a placeholder).
 */
export function isValidRecaptchaSiteKey(rawKey: unknown): boolean {
  const key = String(rawKey ?? '').trim();
  if (key.length < 16) return false;
  if (/^(your_|placeholder|changeme|example|dummy|test_key|replace_me)/i.test(key)) {
    return false;
  }
  return true;
}

/**
 * Classifies Firestore errors during account/data deletion so missing optional documents
 * (`not-found`) are cleanly distinguished from real permission/network failures that MUST
 * halt Firebase Auth deletion and report a partial cleanup state.
 */
export function classifyAccountCleanupError(err: unknown): {
  kind: AccountCleanupErrorKind;
  code: string;
  message: string;
  ignorableForOptionalDoc: boolean;
} {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code || '').toLowerCase()
      : '';
  const message =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message || '')
        : String(err ?? '');
  const lower = message.toLowerCase();

  if (
    code === 'not-found' ||
    code === 'firestore/not-found' ||
    lower.includes('no document to update') ||
    lower.includes('not found')
  ) {
    return { kind: 'not_found', code: code || 'not-found', message, ignorableForOptionalDoc: true };
  }

  if (
    code === 'permission-denied' ||
    code === 'firestore/permission-denied' ||
    lower.includes('missing or insufficient permissions')
  ) {
    return {
      kind: 'permission_denied',
      code: code || 'permission-denied',
      message,
      ignorableForOptionalDoc: false,
    };
  }

  if (
    code === 'unavailable' ||
    code === 'firestore/unavailable' ||
    code === 'deadline-exceeded' ||
    lower.includes('offline') ||
    lower.includes('network') ||
    lower.includes('failed to fetch')
  ) {
    return { kind: 'network', code: code || 'unavailable', message, ignorableForOptionalDoc: false };
  }

  if (code === 'failed-precondition' || code === 'firestore/failed-precondition') {
    return {
      kind: 'precondition',
      code: code || 'failed-precondition',
      message,
      ignorableForOptionalDoc: false,
    };
  }

  return { kind: 'unknown', code: code || 'unknown', message, ignorableForOptionalDoc: false };
}

/**
 * Auth account deletion may proceed ONLY when zero real Firestore cleanup failures occurred.
 */
export function shouldAllowAuthAccountDeletion(failures: AccountCleanupFailure[]): boolean {
  return Array.isArray(failures) && failures.length === 0;
}

/**
 * Accurately classifies Firestore connectivity probe errors instead of masking
 * quota/config/internal failures as healthy connections.
 */
export function classifyConnectionError(err: unknown): ConnectionDiagnosticResult {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code || '').toLowerCase()
      : '';
  const message =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message || '')
        : String(err ?? '');
  const lower = message.toLowerCase();

  if (
    code === 'permission-denied' ||
    code === 'firestore/permission-denied' ||
    lower.includes('missing or insufficient permissions')
  ) {
    return {
      reachable: true,
      status: 'permission_denied_reachable',
      code: code || 'permission-denied',
      message,
    };
  }

  if (
    code === 'unavailable' ||
    code === 'firestore/unavailable' ||
    lower.includes('client is offline') ||
    lower.includes('network') ||
    lower.includes('failed to fetch')
  ) {
    return {
      reachable: false,
      status: 'offline',
      code: code || 'unavailable',
      message,
    };
  }

  if (
    code === 'resource-exhausted' ||
    code === 'firestore/resource-exhausted' ||
    lower.includes('quota') ||
    lower.includes('resource exhausted')
  ) {
    return {
      reachable: false,
      status: 'quota_exceeded',
      code: code || 'resource-exhausted',
      message,
    };
  }

  if (
    code === 'invalid-argument' ||
    code === 'not-found' ||
    code === 'failed-precondition' ||
    code === 'unauthenticated' ||
    lower.includes('api key') ||
    lower.includes('project') ||
    lower.includes('database')
  ) {
    return {
      reachable: false,
      status: 'config_error',
      code: code || 'config-error',
      message,
    };
  }

  return {
    reachable: false,
    status: 'internal_error',
    code: code || 'internal',
    message,
  };
}

export interface AccountDeletionTeamSnapshot {
  id: string;
  teamName?: string;
  founderUid?: string;
  memberCount?: number;
  deletedAt?: unknown;
}

export type TeamAccountCleanupAction =
  | 'block_active_founder_with_members'
  | 'soft_delete_solo_owned'
  | 'leave_active_member'
  | 'cleanup_soft_deleted_member'
  | 'cleanup_soft_deleted_founder'
  | 'cleanup_orphan_refs';

/**
 * Deduplicates and collects every candidate Multi-Team ID associated with a user from both
 * the in-memory session cache and the fresh `/users/{uid}` Firestore registry (including
 * soft-deleted teams and pending join requests) so account deletion leaves zero orphan PII.
 */
export function collectAccountDeletionTeamCandidates(input: {
  activeTeamIds?: Array<string | null | undefined>;
  userRegistryDoc?: {
    teamIds?: unknown;
    ownedTeamIds?: unknown;
    pendingJoinTeamId?: unknown;
    activeTeamId?: unknown;
  } | null;
}): string[] {
  const seen = new Set<string>();
  const addId = (raw: unknown) => {
    const id = String(raw ?? '').trim();
    if (!id || id === 'main') return;
    if (!/^[a-zA-Z0-9_-]{2,64}$/.test(id)) return;
    seen.add(id);
  };

  if (Array.isArray(input.activeTeamIds)) {
    input.activeTeamIds.forEach(addId);
  }
  const uDoc = input.userRegistryDoc;
  if (uDoc && typeof uDoc === 'object') {
    if (Array.isArray(uDoc.teamIds)) uDoc.teamIds.forEach(addId);
    if (Array.isArray(uDoc.ownedTeamIds)) uDoc.ownedTeamIds.forEach(addId);
    addId(uDoc.pendingJoinTeamId);
    addId(uDoc.activeTeamId);
  }
  return Array.from(seen);
}

/**
 * Determines the exact Firestore-rules-compliant cleanup strategy for a single team during
 * account deletion:
 * - Active founder with >1 members => blocks deletion until leadership transfer or team deletion.
 * - Active solo founder (<=1 member) => clean private/vote/joinRequest docs + soft-delete team.
 * - Active non-founder member => clean private/vote/joinRequest docs + atomic leave batch.
 * - Soft-deleted team (deletedAt != null) => NEVER update locked teams/{tid} doc; clean
 *   private/vote/joinRequest docs and (for non-founders) delete members/{uid} directly.
 * - Missing/deleted team doc => clean residual private/vote/joinRequest docs safely.
 */
export function planTeamAccountCleanup(
  team: AccountDeletionTeamSnapshot | null | undefined,
  uid: string
): TeamAccountCleanupAction {
  if (!team || !team.id) return 'cleanup_orphan_refs';
  const isFounder = Boolean(uid && team.founderUid === uid);
  const isSoftDeleted = team.deletedAt !== null && team.deletedAt !== undefined;

  if (isSoftDeleted) {
    return isFounder ? 'cleanup_soft_deleted_founder' : 'cleanup_soft_deleted_member';
  }
  if (isFounder) {
    return Number(team.memberCount ?? 1) > 1
      ? 'block_active_founder_with_members'
      : 'soft_delete_solo_owned';
  }
  return 'leave_active_member';
}

/**
 * Converts a Firestore/network/validation error (including JSON payloads thrown by
 * `handleFirestoreError`) into a clear, actionable user-facing message that preserves the
 * root cause instead of masking it with a generic "try again" string.
 */
export function formatFirestoreUserError(err: unknown, lang: 'ar' | 'en' = 'ar'): string {
  const isEn = lang === 'en';
  let code = '';
  let rawMessage = '';
  let path = '';

  if (err && typeof err === 'object') {
    const obj = err as { code?: unknown; message?: unknown; rawMessage?: unknown; path?: unknown };
    if (typeof obj.code === 'string') code = obj.code.trim().toLowerCase();
    if (typeof obj.rawMessage === 'string') rawMessage = obj.rawMessage.trim();
    if (typeof obj.path === 'string') path = obj.path.trim();
    if (!rawMessage && typeof obj.message === 'string') rawMessage = obj.message.trim();
  } else if (typeof err === 'string') {
    rawMessage = err.trim();
  }

  // Unwrap JSON error envelopes produced by handleFirestoreError()
  if (rawMessage.startsWith('{') && rawMessage.endsWith('}')) {
    try {
      const parsed = JSON.parse(rawMessage) as {
        error?: unknown;
        code?: unknown;
        path?: unknown;
      };
      if (typeof parsed.code === 'string' && !code) {
        code = parsed.code.trim().toLowerCase();
      }
      if (typeof parsed.path === 'string' && !path) {
        path = parsed.path.trim();
      }
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        rawMessage = parsed.error.trim();
      }
    } catch {
      // Keep original rawMessage if not valid JSON
    }
  }

  const normalizedCode = code.replace(/^firestore\//, '');
  const lower = rawMessage.toLowerCase();
  const pathSuffix = path ? ` (${path})` : '';

  if (
    normalizedCode === 'permission-denied' ||
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission_denied')
  ) {
    return isEn
      ? `Cloud access denied (permission-denied)${pathSuffix}. Please verify your signed-in account and permissions.`
      : `تم رفض الصلاحية في السحابة (permission-denied)${pathSuffix}. تحقق من حسابك المسجّل وصلاحيات الوصول.`;
  }

  if (
    normalizedCode === 'unauthenticated' ||
    lower.includes('unauthenticated') ||
    lower.includes('auth/user-token-expired')
  ) {
    return isEn
      ? 'Your sign-in session expired (unauthenticated). Please sign in again with Google.'
      : 'انتهت صلاحية جلسة الدخول (unauthenticated). يرجى تسجيل الدخول بحساب جوجل مرة أخرى.';
  }

  if (
    normalizedCode === 'unavailable' ||
    normalizedCode === 'deadline-exceeded' ||
    lower.includes('client is offline') ||
    lower.includes('failed to fetch') ||
    lower.includes('network')
  ) {
    return isEn
      ? 'Unable to reach the cloud database (unavailable / offline). Check your internet connection and retry.'
      : 'تعذّر الاتصال بقاعدة البيانات السحابية (unavailable / غير متصل). تحقق من الإنترنت وأعد المحاولة.';
  }

  if (
    normalizedCode === 'failed-precondition' ||
    lower.includes('requires an index') ||
    lower.includes('failed-precondition')
  ) {
    return isEn
      ? `Database precondition or index required (failed-precondition)${pathSuffix}. Please retry shortly.`
      : `يتطلب الاستعلام شرطاً أو فهرساً في قاعدة البيانات (failed-precondition)${pathSuffix}. يرجى المحاولة بعد قليل.`;
  }

  if (
    normalizedCode === 'resource-exhausted' ||
    lower.includes('quota') ||
    lower.includes('resource exhausted')
  ) {
    return isEn
      ? 'Cloud database daily quota exceeded (resource-exhausted). Please try again later.'
      : 'تم تجاوز الحصة اليومية لقاعدة البيانات السحابية (resource-exhausted). يرجى المحاولة لاحقاً.';
  }

  if (normalizedCode === 'invalid-argument' || lower.includes('invalid-argument')) {
    return isEn
      ? `Invalid data sent to the cloud (invalid-argument)${pathSuffix}. Check your input values and retry.`
      : `البيانات المرسلة غير صالحة (invalid-argument)${pathSuffix}. راجع الحقول المدخلة وحاول مجدداً.`;
  }

  if (normalizedCode === 'not-found' || lower.includes('no document to update')) {
    return isEn
      ? `Requested cloud record was not found (not-found)${pathSuffix}. Reload and try again.`
      : `لم يتم العثور على السجل المطلوب في السحابة (not-found)${pathSuffix}. حدّث الصفحة وحاول مجدداً.`;
  }

  if (rawMessage) {
    const codeTag = normalizedCode ? ` (${normalizedCode})` : '';
    return isEn
      ? `Cloud operation failed${codeTag}: ${rawMessage}`
      : `فشلت العملية السحابية${codeTag}: ${rawMessage}`;
  }

  return isEn
    ? 'Unexpected cloud error occurred. Please check your connection and retry.'
    : 'حدث خطأ غير متوقع في الاتصال بالسحابة. تحقق من الاتصال وأعد المحاولة.';
}


