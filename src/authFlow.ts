import {
  clampStr,
  ROYAL_PRIMARY,
  sanitizeFormation,
  sanitizeHexColor,
  sanitizeInviteCode,
  stats6ToLegacySkills,
} from './security';
import type { AppLang } from './i18n';
import { getPresetStats6ForPosition, type Stats6 } from './ratingEngine';

export type BackendSessionStatus = 'ready' | 'pending' | 'rejected' | 'needs_join';
export type LoginTabMode = 'signin' | 'signup';
export type PostAuthMode = 'cloud_captain' | 'cloud_member' | 'google_standard';
export type GoogleJoinStatus = 'none' | 'needs_join' | 'pending' | 'rejected';

export interface PostAuthRouteInput {
  status: BackendSessionStatus;
  isCaptain: boolean;
  loginAuthTab: LoginTabMode;
  urlInviteCode?: string;
}

export interface PostAuthRouteDecision {
  mode: PostAuthMode;
  enterAppImmediately: boolean;
  attachCloudListeners: boolean;
  isCaptainSession: boolean;
  role: 'admin' | 'player';
  googleJoinStatus: GoogleJoinStatus;
  openJoinModal: boolean;
  showTeamOptionsBar: boolean;
  prefillInviteCode: string;
}

/**
 * Pure routing decision executed right after Google authentication resolves.
 * Guarantees:
 * - Captains (verified via Firestore admins/{uid}) enter full cloud captain mode.
 * - Existing team members (verified via Firestore players/{uid}) enter full cloud member mode.
 * - Any other Google user enters immediately as a safe standard player (`role: 'player'`),
 *   never blocked on an invite-code gate and never granted admin privileges or unauthorized listeners.
 * - If an invite link (`?join=CODE`) was opened, the join modal opens optionally on top of the app.
 */
export function resolvePostAuthRoute(input: PostAuthRouteInput): PostAuthRouteDecision {
  const cleanCode = sanitizeInviteCode(input.urlInviteCode || '');

  if (input.status === 'ready') {
    const isCap = Boolean(input.isCaptain);
    return {
      mode: isCap ? 'cloud_captain' : 'cloud_member',
      enterAppImmediately: true,
      attachCloudListeners: true,
      isCaptainSession: isCap,
      role: isCap ? 'admin' : 'player',
      googleJoinStatus: 'none',
      openJoinModal: false,
      showTeamOptionsBar: false,
      prefillInviteCode: '',
    };
  }

  const joinStatus: GoogleJoinStatus =
    input.status === 'pending'
      ? 'pending'
      : input.status === 'rejected'
        ? 'rejected'
        : 'needs_join';

  return {
    mode: 'google_standard',
    enterAppImmediately: true,
    attachCloudListeners: false,
    isCaptainSession: false,
    role: 'player',
    googleJoinStatus: joinStatus,
    openJoinModal: joinStatus === 'needs_join' && Boolean(cleanCode),
    showTeamOptionsBar: true,
    prefillInviteCode: cleanCode,
  };
}

/**
 * Builds an isolated per-UID localStorage key for standard Google player mode.
 */
export function buildGoogleLocalStorageKey(uid: string): string {
  const safeUid = String(uid || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  return safeUid ? `maydan_google_player_${safeUid}` : 'six_aside_demo_local_v3';
}

export interface DefaultGooglePlayerProfile {
  id: string;
  ownerUid: string;
  name: string;
  role: 'player';
  jersey: number;
  age: number;
  height: number;
  weight: number;
  foot: string;
  primaryPos: string;
  secondaryPos: string;
  photo: string;
  photoZoom: number;
  photoY: number;
  availableStatus: 'available';
  stats6: Stats6;
  roleOverride: 'CM';
  skills: ReturnType<typeof stats6ToLegacySkills>;
  top3Strengths: string;
  weak3Points: string;
  seasonGoal: string;
  availability: string;
}

export const DISPLAY_NAME_MIN_LEN = 2;
export const DISPLAY_NAME_MAX_LEN = 40;

export interface SanitizedDisplayNameResult {
  valid: boolean;
  name: string;
  errorAr?: string;
}

/**
 * Normalizes and validates a player's pitch display name ("الاسم الظاهر في الملعب").
 * Enforces 2..40 chars (well within Firestore players/{uid}.name limit of 1..80).
 */
export function sanitizePlayerDisplayName(
  raw: unknown,
  lang: AppLang = 'ar'
): SanitizedDisplayNameResult {
  const collapsed = String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  const clamped = clampStr(collapsed, DISPLAY_NAME_MAX_LEN);
  if (clamped.length < DISPLAY_NAME_MIN_LEN) {
    return {
      valid: false,
      name: '',
      errorAr:
        lang === 'en'
          ? 'Enter your pitch display name (at least 2 characters)'
          : 'أدخل الاسم الظاهر في الملعب (حرفان على الأقل)',
    };
  }
  return {
    valid: true,
    name: clamped,
  };
}

/**
 * Resolves the effective display name for a player on Google Sign-In.
 * - If the player already has a saved custom name, ALWAYS preserves it (never overwritten by Google displayName).
 * - Uses `googleDisplayName` ONLY on first sign-in when no saved name exists.
 */
export function resolveEffectivePlayerName(
  input: {
    savedName?: string | null;
    googleDisplayName?: string | null;
    email?: string | null;
    fallback?: string;
  },
  lang: AppLang = 'ar'
): { name: string; usedGoogleDefault: boolean } {
  const existing = clampStr(String(input?.savedName ?? '').replace(/\s+/g, ' ').trim(), 80);
  if (existing) {
    return { name: existing, usedGoogleDefault: false };
  }
  const rawDisplay = clampStr(String(input?.googleDisplayName ?? '').replace(/\s+/g, ' ').trim(), DISPLAY_NAME_MAX_LEN);
  if (rawDisplay) {
    return { name: rawDisplay, usedGoogleDefault: true };
  }
  const emailLocal = input?.email
    ? clampStr(String(input.email).split('@')[0] || '', DISPLAY_NAME_MAX_LEN)
    : '';
  if (emailLocal) {
    return { name: emailLocal, usedGoogleDefault: true };
  }
  const defaultFallback = lang === 'en' ? 'Maydan Player' : 'لاعب ميدان';
  return {
    name: clampStr(input?.fallback || defaultFallback, 80) || defaultFallback,
    usedGoogleDefault: false,
  };
}

/**
 * Looks up a player's live current display name from the roster by `playerId` or `ownerUid`,
 * falling back to the historical snapshot name only if the player is no longer in the roster.
 */
export function resolveLivePlayerName(
  players: Array<{ id?: unknown; ownerUid?: unknown; name?: unknown }> | null | undefined,
  playerId?: unknown,
  ownerUid?: unknown,
  fallbackName?: unknown,
  lang: AppLang = 'ar'
): string {
  const pid = String(playerId ?? '').trim();
  const ouid = String(ownerUid ?? '').trim();
  if (Array.isArray(players)) {
    const found = players.find((p) => {
      if (!p) return false;
      const pId = String(p.id ?? '').trim();
      const pOwner = String(p.ownerUid ?? '').trim();
      return (pid && pId === pid) || (ouid && (pOwner === ouid || pId === ouid));
    });
    const liveName = found ? String(found.name ?? '').trim() : '';
    if (liveName) return liveName;
  }
  return String(fallbackName ?? '').trim() || (lang === 'en' ? 'Player' : 'لاعب');
}

/**
 * Creates a safe default player profile for any authenticated Google user entering directly.
 * Role is strictly hardcoded to 'player' (never 'admin').
 */
export function buildDefaultGooglePlayerProfile(
  fbUser: {
    uid?: string | null;
    displayName?: string | null;
    email?: string | null;
  },
  lang: AppLang = 'ar'
): DefaultGooglePlayerProfile {
  const en = lang === 'en';
  const uid = String(fbUser?.uid || '').trim() || `g_${Date.now()}`;
  const { name } = resolveEffectivePlayerName(
    {
      savedName: '',
      googleDisplayName: fbUser?.displayName,
      email: fbUser?.email,
      fallback: en ? 'Maydan Player' : 'لاعب ميدان',
    },
    lang
  );
  const stats6 = getPresetStats6ForPosition('لاعب وسط', 'CM');
  return {
    id: uid,
    ownerUid: uid,
    name,
    role: 'player',
    jersey: 10,
    age: 20,
    height: 175,
    weight: 70,
    foot: 'يمين',
    primaryPos: 'لاعب وسط',
    secondaryPos: 'جناح',
    photo: '',
    photoZoom: 105,
    photoY: 18,
    availableStatus: 'available',
    stats6,
    roleOverride: 'CM',
    skills: stats6ToLegacySkills(stats6),
    top3Strengths: en ? 'Teamwork, Passing' : 'اللعب الجماعي، التمرير',
    weak3Points: '',
    seasonGoal: en ? 'Improve performance and enjoy the game' : 'تطوير الأداء والاستمتاع باللعب',
    availability: en ? 'Available' : 'متاح',
  };
}

export interface PersonalTeamInput {
  teamName: string;
  formation?: string;
  primaryColor?: string;
}

export interface SanitizedPersonalTeamResult {
  valid: boolean;
  error?: string;
  teamName: string;
  formation: string;
  primaryColor: string;
}

/**
 * Validates and sanitizes inputs for the optional in-app "إنشاء فريق" flow.
 */
export function sanitizePersonalTeamInput(
  input: PersonalTeamInput,
  lang: AppLang = 'ar'
): SanitizedPersonalTeamResult {
  const teamName = clampStr(input?.teamName || '', 40);
  if (teamName.length < 2) {
    return {
      valid: false,
      error: lang === 'en' ? 'Enter team name (at least 2 characters)' : 'أدخل اسم الفريق (حرفان على الأقل)',
      teamName: '',
      formation: '2-2-1',
      primaryColor: ROYAL_PRIMARY,
    };
  }
  const formation = sanitizeFormation(input?.formation || '2-2-1');
  const primaryColor = sanitizeHexColor(input?.primaryColor || ROYAL_PRIMARY, ROYAL_PRIMARY);
  return {
    valid: true,
    teamName,
    formation,
    primaryColor,
  };
}

export interface CleanSessionFlags {
  isFirebaseMode: false;
  isGoogleStandardMode: false;
  googleJoinStatus: 'none';
  isCaptainSession: false;
  appStarted: false;
  db: null;
  user: null;
}

/**
 * Single source of truth for Captain UI and Captain action authorization.
 * Local player `role` ('admin' or 'player') MUST NEVER grant Captain privileges;
 * authorization comes exclusively from `isCaptainSession` resolved via Firestore `admins/{uid}`.
 */
export function isCaptainAuthorized(input: {
  isFirebaseMode: boolean;
  isCaptainSession: boolean;
  localPlayerRole?: unknown;
}): boolean {
  void input?.localPlayerRole;
  return Boolean(input?.isFirebaseMode && input?.isCaptainSession);
}

/**
 * Produces a zeroed session-state object used on sign-out, auth-null, and account change.
 */
export function createCleanSessionFlags(): CleanSessionFlags {
  return {
    isFirebaseMode: false,
    isGoogleStandardMode: false,
    googleJoinStatus: 'none',
    isCaptainSession: false,
    appStarted: false,
    db: null,
    user: null,
  };
}

export const FRIENDS_MODE_DEFAULT = true;

/**
 * Friends Mode is enabled by default for casual 6v6 friend squads.
 * Stored as an explicit opt-out check (`!== false`) so Firestore settings/team
 * remains strictly compliant with existing security rules.
 */
export function isFriendsModeEnabled(settings?: { friendsMode?: unknown } | null): boolean {
  return settings?.friendsMode !== false;
}

/**
 * Centralized tab navigation guard: blocks direct or programmatic navigation
 * to 'admin' unless the session is strictly verified via Firestore admins/{uid}.
 */
export function switchTabGuard(
  targetTab: string,
  authCtx: {
    isFirebaseMode: boolean;
    isCaptainSession: boolean;
    localPlayerRole?: unknown;
  }
): { tab: string; blockedAdmin: boolean } {
  const cleanTab = String(targetTab || '').trim() || 'fifa';
  if (cleanTab === 'admin' && !isCaptainAuthorized(authCtx)) {
    return { tab: 'fifa', blockedAdmin: true };
  }
  return { tab: cleanTab, blockedAdmin: false };
}

export interface WipeGuardInput {
  isFirebaseMode: boolean;
  isCaptainSession: boolean;
  localPlayerRole?: unknown;
  backupDownloaded: boolean;
  secondConfirmed: boolean;
  confirmText: string;
}

export interface WipeGuardResult {
  canWipe: boolean;
  missingStep: 'unauthorized' | 'backup' | 'double_confirm' | 'confirm_word' | null;
  missingStepAr: string;
}

/**
 * Enforces Captain-only authorization, mandatory session backup download,
 * checkbox acknowledgement, and typing "حذف" before wiping team data.
 */
export function evaluateWipeGuard(input: WipeGuardInput, lang: AppLang = 'ar'): WipeGuardResult {
  const en = lang === 'en';
  if (
    !isCaptainAuthorized({
      isFirebaseMode: input.isFirebaseMode,
      isCaptainSession: input.isCaptainSession,
      localPlayerRole: input.localPlayerRole,
    })
  ) {
    return {
      canWipe: false,
      missingStep: 'unauthorized',
      missingStepAr: en
        ? 'Wiping team data is available to verified Captains only'
        : 'مسح بيانات الفريق متاح للكابتن المعتمد فقط',
    };
  }
  if (!input.backupDownloaded) {
    return {
      canWipe: false,
      missingStep: 'backup',
      missingStepAr: en
        ? 'Download a JSON backup in this session before wiping'
        : 'حمّل نسخة احتياطية JSON في هذه الجلسة أولاً قبل المسح',
    };
  }
  if (!input.secondConfirmed) {
    return {
      canWipe: false,
      missingStep: 'double_confirm',
      missingStepAr: en
        ? 'Check the double-confirmation box acknowledging your backup first'
        : 'فعّل خانة التأكيد المزدوج بأنك حفظت النسخة الاحتياطية أولاً',
    };
  }
  const typed = String(input.confirmText || '').trim();
  const confirmed = en
    ? typed.toUpperCase() === 'DELETE' || typed === 'حذف'
    : typed === 'حذف' || typed === 'DELETE';
  if (!confirmed) {
    return {
      canWipe: false,
      missingStep: 'confirm_word',
      missingStepAr: en
        ? 'Type "DELETE" to confirm permanently'
        : 'اكتب كلمة "حذف" للتأكيد النهائي',
    };
  }
  return {
    canWipe: true,
    missingStep: null,
    missingStepAr: '',
  };
}

export const FIREBASE_AUTH_DOMAIN = 'chromatic-instrument-dpz3c.firebaseapp.com';

/**
 * Produces the Firebase initialization config with the configured authDomain
 * without mutating the source config object.
 */
export function buildFirebaseAppConfig<T extends Record<string, unknown>>(
  baseConfig: T
): T & { authDomain: string } {
  return {
    ...baseConfig,
    authDomain: FIREBASE_AUTH_DOMAIN,
  };
}

export interface GoogleAuthErrorResult {
  code: string;
  rawMessage: string;
  message: string;
  isPopupBlocked: boolean;
  isUserCancelled: boolean;
}

export interface EmailValidationResult {
  valid: boolean;
  email: string;
  error?: string;
}

export interface EmailAuthValidationResult {
  valid: boolean;
  email: string;
  password: string;
  error?: string;
  field?: 'email' | 'password';
}

const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validates an email address for sign-in, sign-up, or password reset ("نسيت كلمة المرور").
 */
export function validateEmailAddress(
  rawEmail: unknown,
  lang: AppLang = 'ar'
): EmailValidationResult {
  const en = lang === 'en';
  const email = String(rawEmail ?? '').trim();
  if (!email) {
    return {
      valid: false,
      email: '',
      error: en
        ? 'Please enter your email address first.'
        : 'يرجى إدخال بريدك الإلكتروني أولاً.',
    };
  }
  if (!SIMPLE_EMAIL_RE.test(email)) {
    return {
      valid: false,
      email,
      error: en
        ? 'Please enter a valid email address (e.g. name@example.com).'
        : 'يرجى إدخال بريد إلكتروني صحيح (مثل name@example.com).',
    };
  }
  return { valid: true, email };
}

/**
 * Validates Email/Password credentials for Sign-In and Sign-Up modes.
 */
export function validateEmailAuthInput(
  input: {
    email: unknown;
    password: unknown;
    mode: LoginTabMode;
  },
  lang: AppLang = 'ar'
): EmailAuthValidationResult {
  const en = lang === 'en';
  const emailCheck = validateEmailAddress(input?.email, lang);
  const password = String(input?.password ?? '');
  if (!emailCheck.valid) {
    return {
      valid: false,
      email: emailCheck.email,
      password,
      error: emailCheck.error,
      field: 'email',
    };
  }
  if (!password) {
    return {
      valid: false,
      email: emailCheck.email,
      password: '',
      error: en
        ? 'Please enter your password.'
        : 'يرجى إدخال كلمة المرور.',
      field: 'password',
    };
  }
  if (input?.mode === 'signup' && password.length < 6) {
    return {
      valid: false,
      email: emailCheck.email,
      password,
      error: en
        ? 'Password must be at least 6 characters long.'
        : 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
      field: 'password',
    };
  }
  return {
    valid: true,
    email: emailCheck.email,
    password,
  };
}

/**
 * Translates Firebase Auth errors (Google Redirect, Email/Password, Password Reset)
 * into clear Arabic/English messages while ALWAYS preserving and displaying
 * the real error.code and error.message.
 */
export function formatGoogleAuthError(
  error: unknown,
  lang: AppLang = 'ar'
): GoogleAuthErrorResult {
  const en = lang === 'en';
  const rawCode =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code || '').trim()
      : '';
  const rawMessage =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message?: unknown }).message || '').trim()
      : typeof error === 'string'
        ? error.trim()
        : '';
  const code = rawCode || 'auth/unknown';
  const detailLine = rawMessage ? `${code}: ${rawMessage}` : code;

  const withDetails = (friendly: string): string => `${friendly}\n(${detailLine})`;

  switch (code) {
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'Please enter a valid email address.'
            : 'البريد الإلكتروني غير صالح. يرجى التحقق من كتابته بشكل صحيح.'
        ),
      };
    case 'auth/missing-password':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'Please enter your password.'
            : 'يرجى إدخال كلمة المرور للمتابعة.'
        ),
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'Incorrect email or password. Check your details or use "Forgot password?".'
            : 'البريد الإلكتروني أو كلمة المرور غير صحيحة. تأكد من البيانات أو استخدم «نسيت كلمة المرور؟».'
        ),
      };
    case 'auth/email-already-in-use':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'This email is already registered. Switch to "Sign In" or use "Forgot password?".'
            : 'هذا البريد الإلكتروني مسجّل بالفعل. انتقل إلى «تسجيل الدخول» أو استخدم «نسيت كلمة المرور؟».'
        ),
      };
    case 'auth/weak-password':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'Password is too weak. Use at least 6 characters.'
            : 'كلمة المرور ضعيفة جداً. يجب أن تتكون من 6 أحرف على الأقل.'
        ),
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'This sign-in method is not enabled yet in Firebase Authentication settings. You can use Google Sign-In or Local Demo Mode.'
            : 'طريقة الدخول هذه غير مفعّلة حالياً في إعدادات Firebase Authentication. يمكنك استخدام الدخول بحساب Google أو الوضع التجريبي المحلي.'
        ),
      };
    case 'auth/popup-blocked':
      return {
        code,
        rawMessage,
        isPopupBlocked: true,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'The Google sign-in popup was blocked by your browser. Please allow pop-ups for this site and try again.'
            : 'تم حظر النافذة المنبثقة لتسجيل الدخول بواسطة المتصفح. الرجاء السماح بالنوافذ المنبثقة (Pop-ups) ثم المحاولة مجدداً.'
        ),
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: true,
        message: withDetails(
          en
            ? 'The Google sign-in window was closed before completion. Try again or sign in with Email & Password.'
            : 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية. حاول مجدداً أو استخدم الدخول بالبريد وكلمة المرور.'
        ),
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: true,
        message: withDetails(
          en
            ? 'Another sign-in request was already in progress. Wait a moment and try again.'
            : 'تم إلغاء طلب تسجيل الدخول السابق لوجود عملية أخرى قيد التنفيذ. انتظر لحظة ثم حاول مجدداً.'
        ),
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? `Sign-in failed: this domain is not authorized in Firebase Auth (Authorized domains). Add the current domain, open via ${FIREBASE_AUTH_DOMAIN}, or use Email & Password / Local Demo Mode.`
            : `تعذّر تسجيل الدخول: النطاق الحالي غير مصرّح به في إعدادات Firebase Auth (Authorized domains). أضف النطاق الحالي أو افتح التطبيق عبر ${FIREBASE_AUTH_DOMAIN}، ويمكنك أيضاً استخدام البريد وكلمة المرور أو الوضع التجريبي المحلي.`
        ),
      };
    case 'auth/network-request-failed':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'Could not reach authentication servers on this network. You can retry, sign in with Email & Password, or continue in Local Demo Mode without VPN.'
            : 'تعذّر الاتصال بخوادم المصادقة عبر شبكتك الحالية. يمكنك إعادة المحاولة، أو الدخول بالبريد وكلمة المرور، أو المتابعة في الوضع التجريبي المحلي بدون VPN.'
        ),
      };
    case 'auth/operation-not-supported-in-this-environment':
      return {
        code,
        rawMessage,
        isPopupBlocked: true,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'This browser environment restricts redirect/popup sign-in. Open in Safari or Chrome, or use Email & Password / Local Demo Mode.'
            : 'بيئة المتصفح الحالية تقيّد تسجيل الدخول عبر Google. افتح التطبيق في Safari أو Chrome، أو استخدم البريد وكلمة المرور أو الوضع التجريبي المحلي.'
        ),
      };
    case 'auth/user-disabled':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'This account has been disabled. Please contact your team administrator.'
            : 'تم تعطيل هذا الحساب. يرجى التواصل مع إدارة الفريق.'
        ),
      };
    case 'auth/too-many-requests':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'Too many attempts in a short time. Please wait a moment and try again.'
            : 'محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم أعد المحاولة.'
        ),
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'An account already exists with the same email using a different sign-in method.'
            : 'يوجد حساب مرتبط بنفس البريد الإلكتروني بطريقة تسجيل دخول مختلفة.'
        ),
      };
    case 'auth/internal-error':
    case 'auth/web-storage-unsupported':
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'Browser storage/cookies or an internal auth error interrupted sign-in. Enable cookies and retry, or use Local Demo Mode.'
            : 'تعذّر إتمام تسجيل الدخول بسبب قيود ملفات تعريف الارتباط (Cookies) أو خطأ مؤقت. فعّل ملفات تعريف الارتباط وأعد المحاولة، أو استخدم الوضع التجريبي المحلي.'
        ),
      };
    default:
      return {
        code,
        rawMessage,
        isPopupBlocked: false,
        isUserCancelled: false,
        message: withDetails(
          en
            ? 'Could not complete authentication. Please check your details/connection or continue in Local Demo Mode.'
            : 'تعذّر إتمام المصادقة. تأكد من بياناتك واتصال الإنترنت أو تابع عبر الوضع التجريبي المحلي.'
        ),
      };
  }
}

export const formatFirebaseAuthError = formatGoogleAuthError;

/**
 * Detects whether the app is running inside an iOS Home Screen Standalone PWA,
 * where signInWithPopup is frequently restricted by WebKit.
 */
export function isIosStandalonePwa(
  ua?: string,
  standalone?: boolean,
  displayModeStandalone?: boolean
): boolean {
  const agent =
    ua !== undefined
      ? String(ua || '')
      : typeof navigator !== 'undefined'
        ? String(navigator.userAgent || '')
        : '';
  const maxTouch =
    ua === undefined && typeof navigator !== 'undefined'
      ? Number((navigator as Navigator & { maxTouchPoints?: number }).maxTouchPoints || 0)
      : 0;
  const isIos = /iphone|ipad|ipod/i.test(agent) || (/macintosh/i.test(agent) && maxTouch > 1);
  if (!isIos) return false;
  const navStandalone =
    standalone !== undefined
      ? Boolean(standalone)
      : typeof navigator !== 'undefined' &&
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const mediaStandalone =
    displayModeStandalone !== undefined
      ? Boolean(displayModeStandalone)
      : typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(display-mode: standalone)').matches;
  return navStandalone || mediaStandalone;
}

/**
 * Decides whether Google Sign-In should automatically fall back from signInWithPopup
 * to signInWithRedirect.
 */
export function shouldFallbackToRedirectAuth(
  errorCode: string,
  env?: { isIosStandalone?: boolean }
): boolean {
  if (env?.isIosStandalone) return true;
  const code = String(errorCode || '').trim().toLowerCase();
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment'
  );
}

export const EXPLICIT_TRIAL_MODE_KEY = 'maydan_explicit_trial_mode_v1';
export const OAUTH_REDIRECT_PENDING_KEY = 'maydan_oauth_redirect_pending_v1';

export type InitialBootMode =
  | 'explicit_login_screen'
  | 'await_authenticated_session'
  | 'explicit_local_trial';

export interface InitialBootDecision {
  mode: InitialBootMode;
  showLoginScreenImmediately: boolean;
  enterTrialModeImmediately: boolean;
  showBootLoaderWhileResolvingAuth: boolean;
}

export function readExplicitTrialChoice(storage?: Pick<Storage, 'getItem'> | null): boolean {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return false;
    return store.getItem(EXPLICIT_TRIAL_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeExplicitTrialChoice(
  enabled: boolean,
  storage?: Pick<Storage, 'setItem' | 'removeItem'> | null
): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return;
    if (enabled) {
      store.setItem(EXPLICIT_TRIAL_MODE_KEY, '1');
    } else {
      store.removeItem(EXPLICIT_TRIAL_MODE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export function hasPersistedFirebaseAuthHint(
  storage?: Pick<Storage, 'getItem' | 'key' | 'length'> | null
): boolean {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return false;
    const lastUid = String(store.getItem('maydan_last_uid') || '').trim();
    if (lastUid.length > 0) return true;
    const len = Number(store.length || 0);
    for (let i = 0; i < len; i++) {
      const k = store.key(i);
      if (k && k.startsWith('firebase:authUser:')) {
        const val = String(store.getItem(k) || '').trim();
        if (val && val !== 'null' && val !== '{}') {
          return true;
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return false;
}

/**
 * Explicit startup entry decision:
 * - Never silently auto-enters local trial mode on fresh launch when no authenticated session exists.
 * - Shows #loginScreen immediately by default so the user explicitly chooses Email/Password, Google, or Local Trial.
 * - Only enters local trial mode automatically when the user previously explicitly chose it (and no invite/auth redirect is pending).
 * - Shows a brief boot loader while resolving a persisted Firebase session or an in-flight OAuth redirect.
 */
export function resolveInitialBootMode(input: {
  hasAuthenticatedSessionHint?: boolean;
  hasExplicitTrialChoice?: boolean;
  hasInviteCode?: boolean;
  hasRedirectPending?: boolean;
}): InitialBootDecision {
  if (input.hasAuthenticatedSessionHint || input.hasRedirectPending) {
    return {
      mode: 'await_authenticated_session',
      showLoginScreenImmediately: false,
      enterTrialModeImmediately: false,
      showBootLoaderWhileResolvingAuth: true,
    };
  }
  if (input.hasExplicitTrialChoice && !input.hasInviteCode) {
    return {
      mode: 'explicit_local_trial',
      showLoginScreenImmediately: false,
      enterTrialModeImmediately: true,
      showBootLoaderWhileResolvingAuth: false,
    };
  }
  return {
    mode: 'explicit_login_screen',
    showLoginScreenImmediately: true,
    enterTrialModeImmediately: false,
    showBootLoaderWhileResolvingAuth: false,
  };
}

declare global {
  interface Window {
    MaydanAuthFlow?: {
      FIREBASE_AUTH_DOMAIN: string;
      EXPLICIT_TRIAL_MODE_KEY: string;
      OAUTH_REDIRECT_PENDING_KEY: string;
      buildFirebaseAppConfig: typeof buildFirebaseAppConfig;
      formatGoogleAuthError: typeof formatGoogleAuthError;
      formatFirebaseAuthError: typeof formatFirebaseAuthError;
      validateEmailAddress: typeof validateEmailAddress;
      validateEmailAuthInput: typeof validateEmailAuthInput;
      resolvePostAuthRoute: typeof resolvePostAuthRoute;
      buildGoogleLocalStorageKey: typeof buildGoogleLocalStorageKey;
      buildDefaultGooglePlayerProfile: typeof buildDefaultGooglePlayerProfile;
      sanitizePlayerDisplayName: typeof sanitizePlayerDisplayName;
      resolveEffectivePlayerName: typeof resolveEffectivePlayerName;
      resolveLivePlayerName: typeof resolveLivePlayerName;
      sanitizePersonalTeamInput: typeof sanitizePersonalTeamInput;
      isCaptainAuthorized: typeof isCaptainAuthorized;
      createCleanSessionFlags: typeof createCleanSessionFlags;
      isFriendsModeEnabled: typeof isFriendsModeEnabled;
      switchTabGuard: typeof switchTabGuard;
      evaluateWipeGuard: typeof evaluateWipeGuard;
      isIosStandalonePwa: typeof isIosStandalonePwa;
      shouldFallbackToRedirectAuth: typeof shouldFallbackToRedirectAuth;
      readExplicitTrialChoice: typeof readExplicitTrialChoice;
      writeExplicitTrialChoice: typeof writeExplicitTrialChoice;
      hasPersistedFirebaseAuthHint: typeof hasPersistedFirebaseAuthHint;
      resolveInitialBootMode: typeof resolveInitialBootMode;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanAuthFlow = {
    FIREBASE_AUTH_DOMAIN,
    EXPLICIT_TRIAL_MODE_KEY,
    OAUTH_REDIRECT_PENDING_KEY,
    buildFirebaseAppConfig,
    formatGoogleAuthError,
    formatFirebaseAuthError,
    validateEmailAddress,
    validateEmailAuthInput,
    resolvePostAuthRoute,
    buildGoogleLocalStorageKey,
    buildDefaultGooglePlayerProfile,
    sanitizePlayerDisplayName,
    resolveEffectivePlayerName,
    resolveLivePlayerName,
    sanitizePersonalTeamInput,
    isCaptainAuthorized,
    createCleanSessionFlags,
    isFriendsModeEnabled,
    switchTabGuard,
    evaluateWipeGuard,
    isIosStandalonePwa,
    shouldFallbackToRedirectAuth,
    readExplicitTrialChoice,
    writeExplicitTrialChoice,
    hasPersistedFirebaseAuthHint,
    resolveInitialBootMode,
  };
}
