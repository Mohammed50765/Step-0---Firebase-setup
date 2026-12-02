import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type CollectionReference,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  applyAuthPersistencePreference,
  auth,
  db,
  deleteUser,
  diagnoseConnection,
  disableTrustedDeviceCacheSafely,
  FIREBASE_AUTH_DOMAIN,
  getAppCheckStatus,
  getAuthPersistenceMode,
  getLastAuthPersistenceResult,
  getLocalCacheMode,
  googleProvider,
  handleFirestoreError,
  isAuthPersistenceSettled,
  isTrustedDeviceAuthEnabled,
  isTrustedDeviceCacheEnabled,
  OperationType,
  setTrustedDeviceCachePreference,
  waitForAuthPersistence,
} from './firebase';
import {
  classifyAccountCleanupError,
  collectAccountDeletionTeamCandidates,
  formatFirestoreUserError,
  planTeamAccountCleanup,
  purgePersistentTeamSnapshots,
  resolveSnapshotCacheTarget,
  scrubAllAccountLocalCaches,
  shouldAllowAuthAccountDeletion,
  shouldScrubAccountCaches,
  type AccountCleanupFailure,
  type AccountDeletionTeamSnapshot,
  type AppCheckStatus,
  type AuthPersistenceApplyResult,
  type AuthPersistenceMode,
} from './localCachePrivacy';
import { pushNotificationsService } from './pushNotifications';
import {
  confirmMatchSession as computeConfirmMatchSession,
  type MatchSessionDoc,
} from './votingEngine';
import './teamMultiplayer';
import {
  applyReportConfirmation,
  evaluateReportSubmissionGuard,
  MAX_ASSISTS_PER_MATCH,
  MAX_CONCEDED_PER_MATCH,
  MAX_GOALS_PER_MATCH,
  normalizeAttendanceStatus,
  REPORT_COOLDOWN_MS,
} from './teamMultiplayer';
import {
  EVO_SCHEMA_VERSION,
  applyRevocationToProfile,
  buildEvolutionLedgerId,
  canRespecEvolution,
  computeDeterministicEvoScoreAndXp,
  createZeroGrowthStats,
  normalizeEvolutionProfile,
  validateEvolutionAllocation,
  type EvolutionLedgerEntry,
  type EvolutionProfile,
} from './evolutionEngine';
import { STAT6_KEYS, type Stats6 } from './ratingEngine';
import {
  clampNum,
  clampStr,
  computePeerAggregate,
  escapeHtml,
  generateSecureInviteCode,
  MAX_PENDING_JOIN_REQUESTS,
  ROYAL_PRIMARY,
  ROYAL_SECONDARY,
  sanitizeBackupImport,
  sanitizeDateStr,
  sanitizeFoot,
  sanitizeFormation,
  sanitizeHexColor,
  sanitizeImageDataUrl,
  sanitizeInviteCode,
  sanitizeMatchResult,
  sanitizePitchMode,
  sanitizePosition6v6,
  sanitizePrimaryPos,
  sanitizeRoleAtMatch,
  sanitizeRoleOverride,
  sanitizeSecondaryPos,
  sanitizeTacticalRoleId,
  sanitizeSkills,
  sanitizeStarId,
  sanitizeStats6,
  stats6ToLegacySkills,
  TEAM_ID,
} from './security';
import {
  computeInviteStatus,
  createSmartInvitationRecord,
  normalizeInviteRecord,
  sanitizeReferralCode,
  validateInviteForJoin,
  type SmartInviteRecord,
} from './invitations';
import { getLang } from './i18n';
import {
  isQuotaExceededError,
  QUOTA_EXCEEDED_ARABIC_MSG,
  QUOTA_EXCEEDED_EN_MSG,
  quotaMonitor,
} from './quotaMonitor';
import {
  AUTH_PERSISTENCE_TIMEOUT_MS,
  AUTH_SUBMIT_TIMEOUT_MS,
  executeGoogleSignInFlow,
  formatFirebaseAuthError,
  resolveEffectivePlayerName,
  sanitizePlayerDisplayName,
  withAuthTimeout,
} from './authFlow';
import {
  buildAttendanceMatchKey,
  buildDefaultTeamCreatePayload,
  buildPrivacyNoticeAcceptedPayload,
  checkTeamQuotaEligibility,
  chunkItemsForBatch,
  DEFAULT_MAX_MEMBERS_PER_TEAM,
  findForbiddenPublicHealthFields,
  flattenConsolidatedAttendanceDocs,
  generateMultiTeamId,
  groupLegacyAttendanceByMatchKey,
  hasAcceptedCurrentPrivacyNotice,
  loadMigrationCheckpoint,
  markPrivacyNoticeAcceptedLocally,
  MAX_JOINED_TEAMS,
  MAX_OWNED_TEAMS,
  MIGRATION_BATCH_WRITE_LIMIT,
  normalizeAppAvailableStatus,
  normalizePublicAvailableStatus,
  PRIVACY_NOTICE_VERSION,
  sanitizeJoinMode,
  sanitizeLineupPublishMode,
  sanitizeTeamId,
  sanitizeTeamLogo50Kb,
  saveMigrationCheckpoint,
  sortActiveTeamsList,
  splitPlayerPublicAndPrivate,
  verifyMigrationCountReport,
  type MigrationCheckpoint,
  type MigrationCountRow,
  type MultiTeamMeta,
} from './multiTeamEngine';
import { collectAllPages } from './pagination';

const TEAM_CACHE_KEY = 'maydan_team_cache_v1';
const PAGE_SIZE_LIST = 20;

export interface TacticsSnapshotRecord {
  formation: string;
  slots: Record<string, string>;
  publishedByUid?: string;
  publishedByName?: string;
  publishedAtMs?: number;
}

export interface BackendState {
  settings: Record<string, unknown>;
  players: Array<Record<string, unknown>>;
  pendingPlayers: Array<Record<string, unknown>>;
  inviteCodes?: Array<Record<string, unknown>>;
  matches: Array<Record<string, unknown>>;
  reports: Array<Record<string, unknown>>;
  readiness: Array<Record<string, unknown>>;
  attendance: Array<Record<string, unknown>>;
  injuries: Array<Record<string, unknown>>;
  peerRatingStats: Record<string, { count: number; totalScore: number }>;
  peerRatings: Array<Record<string, unknown>>;
  adminRatings: Array<Record<string, unknown>>;
  tactics: TacticsSnapshotRecord & {
    previousSnapshot?: TacticsSnapshotRecord | null;
  };
  lineupVotes?: Record<string, string>;
  suggestions: Array<Record<string, unknown>>;
  pitchSession?: Record<string, unknown>;
  pitchPayments?: Array<Record<string, unknown>>;
  matchSessions?: Array<Record<string, unknown>>;
  matchVoteTallies?: Array<Record<string, unknown>>;
  missionClaims?: Array<Record<string, unknown>>;
  footballLibrary?: Array<Record<string, unknown>>;
  evolutionProfiles?: Record<string, EvolutionProfile>;
  evolutionLedger?: EvolutionLedgerEntry[];
}

function sanitizeTimeStr(raw: unknown, fallback = '20:30'): string {
  const s = String(raw || '').trim();
  return /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(s) ? s : fallback;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function stripForbiddenHealthFields<T extends Record<string, unknown>>(obj: T): T {
  const leaked = findForbiddenPublicHealthFields(obj);
  if (!leaked.length) return obj;
  const copy = { ...obj };
  for (const k of leaked) delete copy[k];
  return copy;
}

function normalizeTeamDocToSettings(teamId: string, d: Record<string, unknown>): Record<string, unknown> {
  const en = getLang() === 'en';
  const defaultAppName = en ? 'MAYDAN 6v6' : 'ميدان 6v6';
  const defaultTeamName = en ? '6-a-Side Squad' : 'فريق السداسي';
  const defaultCurrency = en ? 'SAR' : 'ريال';
  const joinMode = sanitizeJoinMode(d.joinMode ?? (d.requireApproval === false ? 'instant' : 'approval'));
  const lineupPublishMode = sanitizeLineupPublishMode(d.lineupPublishMode ?? d.lineupPermission);
  const founderUid = String(d.founderUid || d.creatorUid || '');
  return {
    ...d,
    id: teamId,
    teamId,
    appName: clampStr(d.appName || defaultAppName, 60) || defaultAppName,
    teamName: clampStr(d.teamName || defaultTeamName, 80) || defaultTeamName,
    primaryColor: sanitizeHexColor(d.primaryColor, ROYAL_PRIMARY),
    secondaryColor: sanitizeHexColor(d.secondaryColor, ROYAL_SECONDARY),
    logo: typeof d.logo === 'string' ? d.logo : '',
    founderUid,
    creatorUid: founderUid,
    organizerUids: Array.isArray(d.organizerUids) ? d.organizerUids : [],
    joinMode,
    requireApproval: joinMode === 'approval',
    lineupPublishMode,
    lineupPermission: lineupPublishMode,
    defaultCurrency: clampStr(d.defaultCurrency || defaultCurrency, 20) || defaultCurrency,
    defaultPitchCost: Math.max(0, Number(d.defaultPitchCost || 0)),
    maxMembersPerTeam: Math.max(6, Math.min(100, Number(d.maxMembersPerTeam || DEFAULT_MAX_MEMBERS_PER_TEAM))),
    memberCount: Math.max(0, Number(d.memberCount || 0)),
    lockSkills: Boolean(d.lockSkills),
    storageMode: 'multi',
  };
}

class MaydanBackendService {
  private coreUnsubs: Unsubscribe[] = [];
  private tabUnsubs: Unsubscribe[] = [];
  private activeUid: string | null = null;
  private activeIsCaptain = false;
  private activeTab: string | null = null;
  private activeState: BackendState | null = null;
  private activeOnUpdate: (() => void) | null = null;
  private activeOnError: ((msg: string) => void) | null = null;
  private photosMap: Record<string, { dataUrl: string; photoZoom: number; photoY: number }> = {};

  // Phase 6 Dual-Mode & Multi-Team runtime state
  activeStorageMode: 'single' | 'multi' | 'none' = 'none';
  activeTeamId: string = TEAM_ID;
  activeTeams: MultiTeamMeta[] = [];
  isPlatformOwner = false;
  platformConfig: { allowNewTeams: boolean } = { allowNewTeams: true };
  userDoc: Record<string, unknown> | null = null;
  reportsLastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
  reportsHasMore = false;
  matchesLastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
  matchesHasMore = false;
  evolutionLedgerLastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
  evolutionLedgerHasMore = false;
  matchSessionsLastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
  matchSessionsHasMore = false;
  private tabReadyPromises: Record<string, Promise<void>> = {};
  private homeContextCache: { teamId: string; uid: string; loadedAtMs: number } | null = null;
  private readTtlCache = new Map<string, number>();
  private lastResolvedUid: string | null = null;
  private static readonly READ_TTL_MS = 30_000;

  private static isNetworkOrOfflineError(err: unknown): boolean {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code || '').toLowerCase()
        : '';
    const msg =
      err instanceof Error
        ? err.message.toLowerCase()
        : String(err ?? '').toLowerCase();
    return (
      code === 'unavailable' ||
      code === 'firestore/unavailable' ||
      code === 'deadline-exceeded' ||
      code === 'firestore/deadline-exceeded' ||
      code === 'auth/network-request-failed' ||
      msg.includes('client is offline') ||
      msg.includes('offline') ||
      msg.includes('network') ||
      msg.includes('failed to fetch') ||
      msg.includes('load failed')
    );
  }

  private static getLastSessionMetaKey(uid: string): string {
    const safe = String(uid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    return `maydan_last_session_meta_${safe}`;
  }

  private saveLastSessionMeta(
    uid: string,
    meta: {
      status: 'ready' | 'pending' | 'rejected' | 'needs_join';
      mode: 'single' | 'multi' | 'none';
      isCaptain: boolean;
      isPlatformOwner: boolean;
      teams: MultiTeamMeta[];
      activeTeamId: string;
      canMigrateLegacyTeam: boolean;
      needsPrivacyNotice: boolean;
    }
  ): void {
    try {
      if (typeof localStorage === 'undefined' || !uid) return;
      localStorage.setItem(
        MaydanBackendService.getLastSessionMetaKey(uid),
        JSON.stringify({ ...meta, updatedAtMs: Date.now() })
      );
      localStorage.setItem('maydan_last_uid', uid);
    } catch {
      // ignore storage write failures
    }
  }

  private loadLastSessionMeta(uid: string): {
    status: 'ready' | 'pending' | 'rejected' | 'needs_join';
    mode: 'single' | 'multi' | 'none';
    isCaptain: boolean;
    isPlatformOwner: boolean;
    teams: MultiTeamMeta[];
    activeTeamId: string;
    canMigrateLegacyTeam: boolean;
    needsPrivacyNotice: boolean;
    updatedAtMs: number;
  } | null {
    try {
      if (typeof localStorage === 'undefined' || !uid) return null;
      const raw = localStorage.getItem(MaydanBackendService.getLastSessionMetaKey(uid));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') return null;
      const status =
        parsed.status === 'ready' ||
        parsed.status === 'pending' ||
        parsed.status === 'rejected' ||
        parsed.status === 'needs_join'
          ? parsed.status
          : 'ready';
      const mode =
        parsed.mode === 'multi' || parsed.mode === 'single' || parsed.mode === 'none'
          ? parsed.mode
          : 'none';
      return {
        status,
        mode,
        isCaptain: Boolean(parsed.isCaptain),
        isPlatformOwner: Boolean(parsed.isPlatformOwner),
        teams: Array.isArray(parsed.teams) ? (parsed.teams as MultiTeamMeta[]) : [],
        activeTeamId: String(parsed.activeTeamId || ''),
        canMigrateLegacyTeam: Boolean(parsed.canMigrateLegacyTeam),
        needsPrivacyNotice: Boolean(parsed.needsPrivacyNotice),
        updatedAtMs: Number(parsed.updatedAtMs || 0),
      };
    } catch {
      return null;
    }
  }

  private isReadCacheFresh(key: string): boolean {
    const ts = this.readTtlCache.get(key);
    return typeof ts === 'number' && Date.now() - ts < MaydanBackendService.READ_TTL_MS;
  }

  private markReadCacheFresh(key: string): void {
    this.readTtlCache.set(key, Date.now());
  }

  private invalidateReadCache(prefix?: string): void {
    if (!prefix) {
      this.readTtlCache.clear();
      return;
    }
    for (const k of Array.from(this.readTtlCache.keys())) {
      if (k.startsWith(prefix)) this.readTtlCache.delete(k);
    }
  }

  /**
   * Cursor-based paginated reader using documentId() ordering (requires zero composite indexes
   * even when combined with equality filters such as where('teamId', '==', ...)).
   * Eliminates silent truncation at 200/500 documents during export, migration, verification, and cleanup.
   */
  private async fetchAllDocsPaginated(
    colRef: CollectionReference<DocumentData>,
    filters: QueryConstraint[] = [],
    pageSize = 400
  ): Promise<{
    docs: QueryDocumentSnapshot<DocumentData>[];
    pagesFetched: number;
    truncated: boolean;
  }> {
    const res = await collectAllPages<
      QueryDocumentSnapshot<DocumentData>,
      QueryDocumentSnapshot<DocumentData>
    >(
      async (cursor, size) => {
        const q = cursor
          ? query(colRef, ...filters, orderBy(documentId()), startAfter(cursor), limit(size))
          : query(colRef, ...filters, orderBy(documentId()), limit(size));
        const snap = await getDocs(q);
        quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
        return {
          items: snap.docs,
          nextCursor: snap.docs.length ? snap.docs[snap.docs.length - 1] : null,
          hasMore: snap.docs.length === size,
        };
      },
      {
        pageSize,
        getId: (d) => d.id,
      }
    );
    return {
      docs: res.items,
      pagesFetched: res.pagesFetched,
      truncated: res.truncated,
    };
  }

  init(): void {
    // No automatic probe reads on startup; Firestore connects lazily on real user queries.
  }

  formatError(err: unknown, lang?: 'ar' | 'en'): string {
    return formatFirestoreUserError(err, lang || getLang());
  }

  isMultiMode(): boolean {
    return this.activeStorageMode === 'multi' && Boolean(this.activeTeamId && this.activeTeamId !== TEAM_ID);
  }

  private getSnapshotCacheKey(uid: string, teamId: string): string {
    if (teamId && teamId !== TEAM_ID) {
      return `${TEAM_CACHE_KEY}__${uid}__${teamId}`;
    }
    return TEAM_CACHE_KEY;
  }

  private isTeamOrganizer(uid: string): boolean {
    const s = (this.activeState?.settings || {}) as Record<string, unknown>;
    const orgs = Array.isArray(s.organizerUids) ? (s.organizerUids as string[]) : [];
    return this.activeIsCaptain || orgs.includes(uid);
  }

  getCurrentAuthUser(): User | null {
    return auth.currentUser ?? null;
  }

  onAuthChange(cb: (fbUser: User | null) => void): Unsubscribe {
    return onAuthStateChanged(auth, cb);
  }

  getAuthDomain(): string {
    return auth.config.authDomain || FIREBASE_AUTH_DOMAIN;
  }

  private redirectResultPromise: Promise<{
    user: User | null;
    errorAr?: string;
    errorCode?: string;
    rawMessage?: string;
  }> | null = null;

  private wrapFirebaseAuthError(err: unknown, contextLabel: string): Error & { code?: string; rawMessage?: string } {
    const formatted = formatFirebaseAuthError(err, getLang());
    console.error(`${contextLabel}:`, formatted.code, formatted.rawMessage, err);
    const wrapped = new Error(formatted.message) as Error & { code?: string; rawMessage?: string };
    wrapped.code = formatted.code;
    wrapped.rawMessage = formatted.rawMessage;
    return wrapped;
  }

  private async ensureAuthPersistenceReady(): Promise<void> {
    if (!isAuthPersistenceSettled()) {
      try {
        await withAuthTimeout(waitForAuthPersistence(), AUTH_PERSISTENCE_TIMEOUT_MS);
      } catch (persistErr) {
        console.warn('Auth persistence wait warning before auth action:', persistErr);
      }
    }
  }

  async consumeRedirectResult(): Promise<{
    user: User | null;
    errorAr?: string;
    errorCode?: string;
    rawMessage?: string;
  }> {
    if (!this.redirectResultPromise) {
      this.redirectResultPromise = (async () => {
        try {
          await this.ensureAuthPersistenceReady();
          const res = await withAuthTimeout(getRedirectResult(auth), AUTH_SUBMIT_TIMEOUT_MS);
          return { user: res?.user ?? null };
        } catch (err: unknown) {
          const formatted = formatFirebaseAuthError(err, getLang());
          console.warn('Google Sign-In redirect result error:', formatted.code, formatted.rawMessage, err);
          return {
            user: null,
            errorAr: formatted.message,
            errorCode: formatted.code,
            rawMessage: formatted.rawMessage,
          };
        }
      })();
    }
    return this.redirectResultPromise;
  }

  /**
   * Popup-first Google Sign-In on ALL devices (Desktop, Mobile, PWA, Android APK/TWA).
   * CRITICAL: Calls `signInWithPopup(auth, googleProvider)` synchronously on the very first line
   * (zero `await` / `setPersistence` before it) so mobile browsers preserve the user-gesture
   * activation and never block the popup. Falls back to `signInWithRedirect` ONLY when
   * `signInWithPopup` throws `auth/popup-blocked` or `auth/operation-not-supported-in-this-environment`.
   */
  signInWithGoogle(options?: {
    onBeforeRedirect?: () => void;
  }): Promise<{ method: 'popup' | 'redirect'; user: User | null }> {
    return executeGoogleSignInFlow<User>({
      signInWithPopup: () => signInWithPopup(auth, googleProvider),
      signInWithRedirect: () => signInWithRedirect(auth, googleProvider),
      onBeforeRedirect: options?.onBeforeRedirect,
    }).catch((err: unknown) => {
      throw this.wrapFirebaseAuthError(err, 'Google Sign-In error');
    });
  }

  async signInWithEmail(email: string, password: string): Promise<User> {
    try {
      await this.ensureAuthPersistenceReady();
      const cred = await withAuthTimeout(
        signInWithEmailAndPassword(auth, String(email || '').trim(), String(password || '')),
        AUTH_SUBMIT_TIMEOUT_MS
      );
      if (!cred || !cred.user) {
        throw { code: 'auth/internal-error', message: 'Empty email sign-in credential returned.' };
      }
      return cred.user;
    } catch (err: unknown) {
      throw this.wrapFirebaseAuthError(err, 'Email Sign-In error');
    }
  }

  async signUpWithEmail(email: string, password: string): Promise<User> {
    try {
      await this.ensureAuthPersistenceReady();
      const cred = await withAuthTimeout(
        createUserWithEmailAndPassword(auth, String(email || '').trim(), String(password || '')),
        AUTH_SUBMIT_TIMEOUT_MS
      );
      if (!cred || !cred.user) {
        throw { code: 'auth/internal-error', message: 'Empty email sign-up credential returned.' };
      }
      return cred.user;
    } catch (err: unknown) {
      throw this.wrapFirebaseAuthError(err, 'Email Sign-Up error');
    }
  }

  async resetPasswordWithEmail(email: string): Promise<void> {
    try {
      await this.ensureAuthPersistenceReady();
      await withAuthTimeout(sendPasswordResetEmail(auth, String(email || '').trim()), AUTH_SUBMIT_TIMEOUT_MS);
    } catch (err: unknown) {
      throw this.wrapFirebaseAuthError(err, 'Password reset error');
    }
  }

  async signOut(): Promise<void> {
    const signingOutUid = this.activeUid || auth.currentUser?.uid || null;
    this.clearSessionData({ scrubStorage: true, onlyForUid: signingOutUid });
    this.lastResolvedUid = null;
    try {
      await signOut(auth);
    } finally {
      this.clearSessionData({ scrubStorage: true, onlyForUid: signingOutUid });
    }
  }

  getLocalCacheMode(): 'memory' | 'persistent' {
    return getLocalCacheMode();
  }

  getAuthPersistenceMode(): AuthPersistenceMode {
    return getAuthPersistenceMode();
  }

  getLastAuthPersistenceResult(): AuthPersistenceApplyResult | null {
    return getLastAuthPersistenceResult();
  }

  isTrustedDeviceAuthEnabled(): boolean {
    return isTrustedDeviceAuthEnabled();
  }

  async applyAuthPersistencePreference(
    rememberOnTrustedDevice: boolean
  ): Promise<AuthPersistenceApplyResult> {
    return applyAuthPersistencePreference(rememberOnTrustedDevice);
  }

  isTrustedDeviceCacheEnabled(): boolean {
    return isTrustedDeviceCacheEnabled();
  }

  setTrustedDeviceCachePreference(enabled: boolean): { enabled: boolean; requiresReload: boolean } {
    if (!enabled) {
      purgePersistentTeamSnapshots();
    }
    return setTrustedDeviceCachePreference(enabled);
  }

  async disableTrustedDeviceCacheSafely(): Promise<{
    enabled: false;
    indexedDbAttempted: boolean;
    indexedDbCleared: boolean;
    requiresReload: boolean;
    errorCode?: string;
    messageAr: string;
  }> {
    this.stopListeners();
    return disableTrustedDeviceCacheSafely();
  }

  getAppCheckStatus(): AppCheckStatus {
    return getAppCheckStatus();
  }

  async diagnoseConnection() {
    return diagnoseConnection();
  }

  clearSessionData(options?: {
    scrubStorage?: boolean;
    includeLocalWorkspace?: boolean;
    onlyForUid?: string | null;
  }): void {
    this.stopListeners();
    pushNotificationsService.deactivate();
    this.activeUid = null;
    this.activeIsCaptain = false;
    this.activeTab = null;
    this.activeState = null;
    this.activeOnUpdate = null;
    this.activeOnError = null;
    this.photosMap = {};
    this.activeStorageMode = 'none';
    this.activeTeamId = TEAM_ID;
    this.activeTeams = [];
    this.isPlatformOwner = false;
    this.userDoc = null;
    this.reportsLastDoc = null;
    this.reportsHasMore = false;
    this.matchesLastDoc = null;
    this.matchesHasMore = false;
    this.evolutionLedgerLastDoc = null;
    this.evolutionLedgerHasMore = false;
    this.matchSessionsLastDoc = null;
    this.matchSessionsHasMore = false;
    this.tabReadyPromises = {};
    this.homeContextCache = null;
    this.readTtlCache.clear();
    if (options?.scrubStorage === true) {
      scrubAllAccountLocalCaches(undefined, undefined, {
        includeLocalWorkspace: Boolean(options?.includeLocalWorkspace),
        onlyForUid: options?.onlyForUid ?? undefined,
      });
    }
  }

  private stopTabListeners(): void {
    for (const u of this.tabUnsubs) {
      try {
        u();
      } catch {
        // ignore unsubscribe cleanup errors
      }
    }
    this.tabUnsubs = [];
    this.activeTab = null;
    quotaMonitor.setActiveListeners(this.getActiveListenerCount());
  }

  stopListeners(): void {
    this.stopTabListeners();
    for (const u of this.coreUnsubs) {
      try {
        u();
      } catch {
        // ignore unsubscribe cleanup errors
      }
    }
    this.coreUnsubs = [];
    quotaMonitor.setActiveListeners(0);
  }

  getActiveListenerCount(): number {
    return this.coreUnsubs.length + this.tabUnsubs.length;
  }

  private saveTeamSnapshotCache(state: BackendState): void {
    try {
      if (!this.activeUid) return;
      const target = resolveSnapshotCacheTarget();
      const store =
        target === 'local'
          ? typeof localStorage !== 'undefined'
            ? localStorage
            : null
          : typeof sessionStorage !== 'undefined'
            ? sessionStorage
            : null;

      // In shared-device safe mode ('session'), actively ensure zero team snapshots linger in localStorage.
      if (target === 'session') {
        purgePersistentTeamSnapshots();
      }
      if (!store) return;

      const leanPlayers = (state.players || []).map((p) => {
        const copy = { ...p };
        delete copy.photo;
        return copy;
      });
      const safeSettings = { ...(state.settings || {}) };
      delete safeSettings.inviteCode;
      const key = this.getSnapshotCacheKey(this.activeUid, this.activeTeamId);
      store.setItem(
        key,
        JSON.stringify({
          ownerUid: this.activeUid,
          teamId: this.activeTeamId,
          settings: safeSettings,
          players: leanPlayers,
          pitchSession: state.pitchSession || null,
          cachedAt: Date.now(),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  loadTeamSnapshotCache(expectedUid?: string, teamId?: string): {
    ownerUid?: string;
    teamId?: string;
    settings?: Record<string, unknown>;
    players?: Array<Record<string, unknown>>;
    pitchSession?: Record<string, unknown> | null;
    cachedAt?: number;
  } | null {
    try {
      const target = resolveSnapshotCacheTarget();
      if (target === 'session') {
        purgePersistentTeamSnapshots();
      }
      const store =
        target === 'local'
          ? typeof localStorage !== 'undefined'
            ? localStorage
            : null
          : typeof sessionStorage !== 'undefined'
            ? sessionStorage
            : null;
      if (!store) return null;
      const uid = expectedUid || this.activeUid || '';
      const tid = teamId || this.activeTeamId || TEAM_ID;
      const key = this.getSnapshotCacheKey(uid, tid);
      const raw = store.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (expectedUid && parsed?.ownerUid !== expectedUid) {
        store.removeItem(key);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private handleListenerError(
    err: unknown,
    op: OperationType,
    path: string,
    onError: (msg: string) => void
  ): void {
    if (isQuotaExceededError(err)) {
      quotaMonitor.markQuotaExceeded(true);
      onError(getLang() === 'en' ? QUOTA_EXCEEDED_EN_MSG : QUOTA_EXCEEDED_ARABIC_MSG);
      return;
    }
    onError(getLang() === 'en' ? 'Could not refresh some data from the server.' : 'تعذّر تحديث بعض البيانات من الخادم.');
    try {
      handleFirestoreError(err, op, path);
    } catch {
      // Logged by handleFirestoreError
    }
  }

  private handleWriteError(err: unknown, op: OperationType, path: string): never {
    if (isQuotaExceededError(err)) {
      quotaMonitor.markQuotaExceeded(true);
      throw new Error(getLang() === 'en' ? QUOTA_EXCEEDED_EN_MSG : QUOTA_EXCEEDED_ARABIC_MSG);
    }
    handleFirestoreError(err, op, path);
  }

  private async fetchPlatformConfig(force = false): Promise<{ allowNewTeams: boolean }> {
    const cacheKey = 'platform:config';
    if (!force && this.isReadCacheFresh(cacheKey)) {
      return this.platformConfig;
    }
    try {
      const snap = await getDoc(doc(db, 'platform', 'config'));
      quotaMonitor.recordReads('session', 1);
      if (snap.exists()) {
        const allow = snap.data().allowNewTeams !== false;
        this.platformConfig = { allowNewTeams: allow };
        this.markReadCacheFresh(cacheKey);
        return this.platformConfig;
      }
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
      } else {
        console.warn('platform/config read notice:', err instanceof Error ? err.message : String(err));
      }
    }
    this.platformConfig = { allowNewTeams: true };
    this.markReadCacheFresh(cacheKey);
    return this.platformConfig;
  }

  private buildPersonalCardDocument(
    uid: string,
    payload: Record<string, unknown>,
    base: Record<string, unknown> = {}
  ): Record<string, unknown> {
    const lang = getLang();
    const en = lang === 'en';
    const nameCheck = sanitizePlayerDisplayName(payload.name ?? base.name, lang);
    const safeName = nameCheck.valid
      ? nameCheck.name
      : clampStr(payload.name ?? base.name, 80) || (en ? 'Player' : 'لاعب');
    const cleanPhoto =
      'photo' in payload
        ? sanitizeImageDataUrl(payload.photo, 250000)
        : sanitizeImageDataUrl(base.photo, 250000);
    const cleanStats6 = sanitizeStats6(payload.stats6 ?? base.stats6);
    const skillsSource =
      payload.skills && typeof payload.skills === 'object'
        ? (payload.skills as Record<string, unknown>)
        : base.skills && typeof base.skills === 'object'
          ? (base.skills as Record<string, unknown>)
          : {
              speed: 7,
              shooting: 6,
              passing: 7,
              dribbling: 6,
              defending: 6,
              stamina: 7,
              vision: 6,
              teamwork: 7,
              control: 7,
              positioning: 6,
            };
    const docData: Record<string, unknown> = {
      id: uid,
      ownerUid: uid,
      name: safeName,
      jersey: Math.round(clampNum(payload.jersey ?? base.jersey, 0, 99, 10)),
      age: Math.round(clampNum(payload.age ?? base.age, 10, 70, 18)),
      height: Math.round(clampNum(payload.height ?? base.height, 100, 230, 175)),
      weight: Math.round(clampNum(payload.weight ?? base.weight, 30, 160, 70)),
      foot: sanitizeFoot(payload.foot ?? base.foot),
      primaryPos: sanitizePrimaryPos(payload.primaryPos ?? base.primaryPos),
      secondaryPos: sanitizeSecondaryPos(payload.secondaryPos ?? base.secondaryPos),
      photo: cleanPhoto,
      hasPhoto: Boolean(cleanPhoto),
      photoZoom: Math.round(clampNum(payload.photoZoom ?? base.photoZoom, 90, 160, 105)),
      photoY: Math.round(clampNum(payload.photoY ?? base.photoY, 0, 60, 18)),
      skills: cleanStats6 && !('skills' in payload) ? stats6ToLegacySkills(cleanStats6) : sanitizeSkills(skillsSource, 10),
      top3Strengths: clampStr(payload.top3Strengths ?? base.top3Strengths, 200),
      weak3Points: clampStr(payload.weak3Points ?? base.weak3Points, 200),
      seasonGoal: clampStr(payload.seasonGoal ?? base.seasonGoal, 200),
      availability: clampStr(payload.availability ?? base.availability, 120),
      availableStatus: normalizeAppAvailableStatus(payload.availableStatus ?? base.availableStatus),
      roleModelStarId: sanitizeStarId(payload.roleModelStarId ?? base.roleModelStarId),
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    };
    if (cleanStats6) docData.stats6 = cleanStats6;
    const roleOv = sanitizeRoleOverride('roleOverride' in payload ? payload.roleOverride : base.roleOverride);
    if (roleOv) docData.roleOverride = roleOv;
    const pos6 = sanitizePosition6v6('position6v6' in payload ? payload.position6v6 : base.position6v6);
    if (pos6) docData.position6v6 = pos6;
    const tacRole = sanitizeTacticalRoleId('tacticalRoleId' in payload ? payload.tacticalRoleId : base.tacticalRoleId);
    if (tacRole) docData.tacticalRoleId = tacRole;
    return stripForbiddenHealthFields(docData);
  }

  /**
   * Direct UID Personal Card loader for «بطاقتي» (works even when the user hasn't created or joined a team yet).
   * Reads `/users/{uid}/personalCard/profile` directly from the named Firestore DB and auto-creates a default card if missing.
   */
  async loadOrCreatePersonalCard(fbUser: User): Promise<Record<string, unknown>> {
    const uid = fbUser?.uid || auth.currentUser?.uid;
    const lang = getLang();
    const en = lang === 'en';
    if (!uid) {
      throw new Error(en ? 'Please sign in first' : 'يرجى تسجيل الدخول أولاً');
    }
    const cardPath = `users/${uid}/personalCard/profile`;
    const cardRef = doc(db, 'users', uid, 'personalCard', 'profile');
    try {
      const snap = await getDoc(cardRef);
      quotaMonitor.recordReads('session', 1);
      if (snap.exists()) {
        const raw: Record<string, unknown> = stripForbiddenHealthFields({ id: uid, ownerUid: uid, ...snap.data() });
        raw.availableStatus = normalizeAppAvailableStatus(raw.availableStatus);
        return raw;
      }

      const { name: defaultName } = resolveEffectivePlayerName(
        {
          savedName: String(this.userDoc?.displayName || ''),
          googleDisplayName: fbUser.displayName,
          email: fbUser.email,
          fallback: en ? 'Player' : 'لاعب',
        },
        lang
      );
      const createDoc = {
        ...this.buildPersonalCardDocument(uid, { name: defaultName }),
        createdAt: serverTimestamp(),
      };
      await setDoc(cardRef, createDoc);
      const result: Record<string, unknown> = {
        ...createDoc,
        role: 'player',
        teamId: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      return result;
    } catch (err) {
      this.handleWriteError(err, OperationType.WRITE, cardPath);
    }
  }

  async savePersonalCard(
    uid: string,
    payload: Record<string, unknown>,
    currentUser: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const cleanUid = uid || auth.currentUser?.uid;
    const en = getLang() === 'en';
    if (!cleanUid) {
      throw new Error(en ? 'Please sign in first' : 'يرجى تسجيل الدخول أولاً');
    }
    const cardPath = `users/${cleanUid}/personalCard/profile`;
    const cardRef = doc(db, 'users', cleanUid, 'personalCard', 'profile');
    const cardData = this.buildPersonalCardDocument(cleanUid, payload, currentUser);
    try {
      const existingSnap = await getDoc(cardRef);
      quotaMonitor.recordReads('oneShot', 1);
      if (existingSnap.exists()) {
        const existingData = existingSnap.data();
        const mergedWrite: Record<string, unknown> = { ...cardData };
        if (existingData.createdAt) {
          mergedWrite.createdAt = existingData.createdAt;
        }
        await setDoc(cardRef, mergedWrite);
      } else {
        await setDoc(cardRef, {
          ...cardData,
          createdAt: serverTimestamp(),
        });
      }
      return {
        ...cardData,
        updatedAt: Date.now(),
      };
    } catch (err) {
      this.handleWriteError(err, OperationType.WRITE, cardPath);
    }
  }

  private async mirrorPersonalCardBestEffort(
    uid: string,
    payload: Record<string, unknown>,
    currentUser: Record<string, unknown>
  ): Promise<void> {
    try {
      await this.savePersonalCard(uid, payload, currentUser);
    } catch {
      // Non-blocking mirror to /users/{uid}/personalCard/profile when inside a team
    }
  }

  private async loadUserMultiTeams(uid: string, userDocData: Record<string, unknown> | null): Promise<MultiTeamMeta[]> {
    const rawIds = Array.isArray(userDocData?.teamIds)
      ? (userDocData!.teamIds as unknown[]).map((x) => sanitizeTeamId(x)).filter(Boolean)
      : [];
    const candidateIds = Array.from(new Set(rawIds)).slice(0, MAX_JOINED_TEAMS);
    if (!candidateIds.length) return [];

    const results = await Promise.all(
      candidateIds.map(async (tid) => {
        try {
          const [tSnap, mSnap] = await Promise.all([
            getDoc(doc(db, 'teams', tid)),
            getDoc(doc(db, 'teams', tid, 'members', uid)),
          ]);
          quotaMonitor.recordReads('session', 2);
          if (!tSnap.exists() || !mSnap.exists()) return null;
          const td = tSnap.data();
          if (td.deletedAt) return null;
          const norm = normalizeTeamDocToSettings(tid, td);
          return norm as unknown as MultiTeamMeta;
        } catch (err) {
          if (isQuotaExceededError(err)) {
            quotaMonitor.markQuotaExceeded(true);
          }
          return null;
        }
      })
    );
    return results.filter((t): t is MultiTeamMeta => Boolean(t));
  }

  async resolveSession(fbUser: User): Promise<{
    status: 'ready' | 'pending' | 'rejected' | 'needs_join';
    mode: 'single' | 'multi' | 'none';
    isCaptain: boolean;
    isPlatformOwner: boolean;
    teams: MultiTeamMeta[];
    activeTeamId: string;
    platformConfig: { allowNewTeams: boolean };
    userDoc: Record<string, unknown> | null;
    canMigrateLegacyTeam: boolean;
    needsPrivacyNotice: boolean;
    offlineFallback?: boolean;
    captainDiagnostic: {
      code: 'verified' | 'not_found' | 'email_unverified' | 'error';
      detail?: string;
    };
    branding?: Record<string, unknown>;
    joinRequest?: Record<string, unknown>;
  }> {
    let prevUid = this.lastResolvedUid;
    if (!prevUid) {
      try {
        prevUid = typeof localStorage !== 'undefined' ? localStorage.getItem('maydan_last_uid') : null;
      } catch {
        prevUid = null;
      }
    }
    const isGenuineAccountSwitch = shouldScrubAccountCaches('account_switch', prevUid, fbUser.uid);
    this.clearSessionData({
      scrubStorage: isGenuineAccountSwitch,
      onlyForUid: isGenuineAccountSwitch ? prevUid : undefined,
    });
    this.activeUid = fbUser.uid;
    this.lastResolvedUid = fbUser.uid;
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem('maydan_last_uid', fbUser.uid);
    } catch {
      // ignore storage write failures
    }

    const cachedMeta = this.loadLastSessionMeta(fbUser.uid);
    const buildOfflinePreservedResult = (
      diag: { code: 'verified' | 'not_found' | 'email_unverified' | 'error'; detail?: string },
      platformCfg: { allowNewTeams: boolean }
    ) => {
      if (cachedMeta) {
        this.activeStorageMode = cachedMeta.mode;
        this.activeTeamId = cachedMeta.activeTeamId || TEAM_ID;
        this.activeTeams = cachedMeta.teams || [];
        this.activeIsCaptain = cachedMeta.isCaptain;
        this.isPlatformOwner = cachedMeta.isPlatformOwner;
        return {
          status: cachedMeta.status,
          mode: cachedMeta.mode,
          isCaptain: cachedMeta.isCaptain,
          isPlatformOwner: cachedMeta.isPlatformOwner,
          teams: cachedMeta.teams || [],
          activeTeamId: cachedMeta.activeTeamId || '',
          platformConfig: platformCfg,
          userDoc: this.userDoc,
          canMigrateLegacyTeam: cachedMeta.canMigrateLegacyTeam,
          needsPrivacyNotice: cachedMeta.needsPrivacyNotice,
          offlineFallback: true,
          captainDiagnostic: diag,
        };
      }
      return null;
    };

    let isPlatformOwner = false;
    let networkErrorOccurred = false;
    let captainDiagnostic: {
      code: 'verified' | 'not_found' | 'email_unverified' | 'error';
      detail?: string;
    } = { code: 'not_found' };

    const en = getLang() === 'en';
    const quotaMsg = en ? QUOTA_EXCEEDED_EN_MSG : QUOTA_EXCEEDED_ARABIC_MSG;
    if (!fbUser.emailVerified) {
      captainDiagnostic = {
        code: 'email_unverified',
        detail: en
          ? 'Account email is not verified (emailVerified=false), so rules block reading admins/{uid}.'
          : 'البريد الإلكتروني للحساب غير موثّق (emailVerified=false)، فتمنع القواعد قراءة admins/{uid}.',
      };
    } else {
      try {
        const admSnap = await getDoc(doc(db, 'admins', fbUser.uid));
        quotaMonitor.recordReads('session', 1);
        isPlatformOwner = admSnap.exists();
        captainDiagnostic = { code: isPlatformOwner ? 'verified' : 'not_found' };
      } catch (err) {
        if (isQuotaExceededError(err)) {
          quotaMonitor.markQuotaExceeded(true);
          throw new Error(quotaMsg);
        }
        const errMsg = err instanceof Error ? err.message : String(err);
        if (MaydanBackendService.isNetworkOrOfflineError(err)) {
          networkErrorOccurred = true;
          isPlatformOwner = Boolean(cachedMeta?.isPlatformOwner);
        } else {
          isPlatformOwner = false;
        }
        console.warn('Captain admins/{uid} verification error:', errMsg);
        captainDiagnostic = {
          code: 'error',
          detail: errMsg,
        };
      }
    }
    this.isPlatformOwner = isPlatformOwner;

    const platformConfig = await this.fetchPlatformConfig();

    // Load or initialize user registry doc users/{uid}
    let userDoc: Record<string, unknown> | null = null;
    try {
      const uSnap = await getDoc(doc(db, 'users', fbUser.uid));
      quotaMonitor.recordReads('session', 1);
      if (uSnap.exists()) {
        userDoc = { uid: fbUser.uid, ...uSnap.data() };
      }
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        throw new Error(quotaMsg);
      }
      if (MaydanBackendService.isNetworkOrOfflineError(err)) {
        networkErrorOccurred = true;
      }
      console.warn('users/{uid} read notice:', err instanceof Error ? err.message : String(err));
    }
    this.userDoc = userDoc;

    // If offline/network error prevented verifying admins/{uid} or users/{uid},
    // preserve the user's last locally saved role & team snapshot rather than downgrading to needs_join.
    if (networkErrorOccurred && !userDoc) {
      const preserved = buildOfflinePreservedResult(captainDiagnostic, platformConfig);
      if (preserved) {
        return preserved;
      }
    }

    // 0) Auto-promote approved pendingJoinTeamId into userDoc.teamIds cleanly without cross-user write
    const pendingJoinTid = sanitizeTeamId(userDoc?.pendingJoinTeamId);
    if (pendingJoinTid && pendingJoinTid !== TEAM_ID) {
      const existingIds = Array.isArray(userDoc?.teamIds)
        ? (userDoc!.teamIds as unknown[]).map((x) => sanitizeTeamId(x)).filter(Boolean)
        : [];
      if (!existingIds.includes(pendingJoinTid)) {
        try {
          const [jrCheck, memCheck] = await Promise.all([
            getDoc(doc(db, 'teams', pendingJoinTid, 'joinRequests', fbUser.uid)),
            getDoc(doc(db, 'teams', pendingJoinTid, 'members', fbUser.uid)),
          ]);
          quotaMonitor.recordReads('session', 2);
          if (jrCheck.exists() && jrCheck.data().status === 'approved' && memCheck.exists()) {
            const nextTeamIds = Array.from(new Set([...existingIds, pendingJoinTid])).slice(0, MAX_JOINED_TEAMS);
            await setDoc(
              doc(db, 'users', fbUser.uid),
              {
                uid: fbUser.uid,
                teamIds: nextTeamIds,
                activeTeamId: pendingJoinTid,
                pendingJoinTeamId: '',
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
            userDoc = { ...(userDoc || { uid: fbUser.uid }), teamIds: nextTeamIds, activeTeamId: pendingJoinTid, pendingJoinTeamId: '' };
            this.userDoc = userDoc;
          }
        } catch {
          // ignore non-fatal promotion check
        }
      }
    }

    // 1) Multi-Team Mode resolution first if user belongs to >= 1 active isolated team
    const activeMultiTeams = await this.loadUserMultiTeams(fbUser.uid, userDoc);
    if (activeMultiTeams.length > 0) {
      const preferredTid = sanitizeTeamId(userDoc?.activeTeamId);
      const chosen =
        activeMultiTeams.find((t) => t.id === preferredTid) || activeMultiTeams[0];
      const sortedTeams = sortActiveTeamsList(activeMultiTeams, chosen.id, getLang());
      this.activeStorageMode = 'multi';
      this.activeTeamId = chosen.id;
      this.activeTeams = sortedTeams;
      const isFounder = chosen.founderUid === fbUser.uid;
      this.activeIsCaptain = isFounder;

      // Sync ownedTeamIds cleanly in case founder leadership was transferred to this UID
      try {
        const actualOwned = sortedTeams.filter((t) => t.founderUid === fbUser.uid).map((t) => t.id);
        const storedOwned = Array.isArray(userDoc?.ownedTeamIds)
          ? (userDoc!.ownedTeamIds as string[])
          : [];
        const mismatch =
          actualOwned.length !== storedOwned.length ||
          actualOwned.some((id) => !storedOwned.includes(id));
        if (mismatch && userDoc) {
          await setDoc(
            doc(db, 'users', fbUser.uid),
            {
              uid: fbUser.uid,
              ownedTeamIds: actualOwned,
              teamIds: sortedTeams.map((t) => t.id),
              activeTeamId: chosen.id,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          userDoc.ownedTeamIds = actualOwned;
        }
      } catch {
        // non-blocking sync
      }

      const needsPrivacyNotice = !hasAcceptedCurrentPrivacyNotice(userDoc, fbUser.uid);
      const canMigrateLegacyTeam = Boolean(isPlatformOwner && !userDoc?.migratedToTeamId);
      this.saveLastSessionMeta(fbUser.uid, {
        status: 'ready',
        mode: 'multi',
        isCaptain: isFounder,
        isPlatformOwner,
        teams: sortedTeams,
        activeTeamId: chosen.id,
        canMigrateLegacyTeam,
        needsPrivacyNotice,
      });
      pushNotificationsService.activateForCloudSession(fbUser, { online: true });
      return {
        status: 'ready',
        mode: 'multi',
        isCaptain: isFounder,
        isPlatformOwner,
        teams: sortedTeams,
        activeTeamId: chosen.id,
        platformConfig,
        userDoc,
        canMigrateLegacyTeam,
        needsPrivacyNotice,
        captainDiagnostic,
      };
    }

    // If user previously belonged to multi-team(s) and we are currently offline, preserve cached team instead of downgrading.
    if (networkErrorOccurred && cachedMeta && cachedMeta.status === 'ready') {
      const preserved = buildOfflinePreservedResult(captainDiagnostic, platformConfig);
      if (preserved) return preserved;
    }

    // 2) Single-Team Legacy Fallback (keeps original team 100% operational pre-migration)
    const migratedTid = sanitizeTeamId(userDoc?.migratedToTeamId);
    if (!migratedTid) {
      if (isPlatformOwner) {
        await this.bootstrapCaptainWorkspace(fbUser);
        this.activeStorageMode = 'single';
        this.activeTeamId = TEAM_ID;
        this.activeIsCaptain = true;
        const needsPrivacyNotice = !hasAcceptedCurrentPrivacyNotice(userDoc, fbUser.uid);
        this.saveLastSessionMeta(fbUser.uid, {
          status: 'ready',
          mode: 'single',
          isCaptain: true,
          isPlatformOwner: true,
          teams: [],
          activeTeamId: TEAM_ID,
          canMigrateLegacyTeam: true,
          needsPrivacyNotice,
        });
        pushNotificationsService.activateForCloudSession(fbUser, { online: true });
        return {
          status: 'ready',
          mode: 'single',
          isCaptain: true,
          isPlatformOwner: true,
          teams: [],
          activeTeamId: TEAM_ID,
          platformConfig,
          userDoc,
          canMigrateLegacyTeam: true,
          needsPrivacyNotice,
          captainDiagnostic,
        };
      }

      let playerSnap;
      try {
        playerSnap = await getDoc(doc(db, 'players', fbUser.uid));
        quotaMonitor.recordReads('session', 1);
      } catch (err) {
        if (MaydanBackendService.isNetworkOrOfflineError(err)) {
          const preserved = buildOfflinePreservedResult(captainDiagnostic, platformConfig);
          if (preserved) return preserved;
        }
        this.handleWriteError(err, OperationType.GET, `players/${fbUser.uid}`);
      }

      if (playerSnap.exists()) {
        this.activeStorageMode = 'single';
        this.activeTeamId = TEAM_ID;
        this.activeIsCaptain = false;
        const needsPrivacyNotice = !hasAcceptedCurrentPrivacyNotice(userDoc, fbUser.uid);
        this.saveLastSessionMeta(fbUser.uid, {
          status: 'ready',
          mode: 'single',
          isCaptain: false,
          isPlatformOwner: false,
          teams: [],
          activeTeamId: TEAM_ID,
          canMigrateLegacyTeam: false,
          needsPrivacyNotice,
        });
        pushNotificationsService.activateForCloudSession(fbUser, { online: true });
        return {
          status: 'ready',
          mode: 'single',
          isCaptain: false,
          isPlatformOwner: false,
          teams: [],
          activeTeamId: TEAM_ID,
          platformConfig,
          userDoc,
          canMigrateLegacyTeam: false,
          needsPrivacyNotice,
          captainDiagnostic,
        };
      }
    }

    // 3) Check pending Multi-Team join request (if stored in users/{uid}.pendingJoinTeamId)
    const pendingTeamId = sanitizeTeamId(userDoc?.pendingJoinTeamId);
    if (pendingTeamId && pendingTeamId !== TEAM_ID) {
      try {
        const jrSnap = await getDoc(doc(db, 'teams', pendingTeamId, 'joinRequests', fbUser.uid));
        quotaMonitor.recordReads('session', 1);
        if (jrSnap.exists()) {
          const jr = jrSnap.data();
          let tData: Record<string, unknown> = {};
          try {
            const tSnap = await getDoc(doc(db, 'teams', pendingTeamId));
            quotaMonitor.recordReads('session', 1);
            if (tSnap.exists()) tData = tSnap.data();
          } catch {
            // fallback to invite/default metadata if team doc is unavailable
          }
          const teamBrand = {
            teamName: tData.teamName || (en ? '6-a-Side Squad' : 'فريق السداسي'),
            appName: tData.appName || (en ? 'MAYDAN 6v6' : 'ميدان 6v6'),
            primaryColor: tData.primaryColor || ROYAL_PRIMARY,
            secondaryColor: tData.secondaryColor || ROYAL_SECONDARY,
            logo: tData.logo || '',
          };
          if (jr.status === 'pending') {
            pushNotificationsService.activateForCloudSession(fbUser, { online: true });
            return {
              status: 'pending',
              mode: 'none',
              isCaptain: false,
              isPlatformOwner,
              teams: [],
              activeTeamId: pendingTeamId,
              platformConfig,
              userDoc,
              canMigrateLegacyTeam: false,
              needsPrivacyNotice: !hasAcceptedCurrentPrivacyNotice(userDoc, fbUser.uid),
              captainDiagnostic,
              branding: teamBrand,
              joinRequest: { ...jr, teamName: teamBrand.teamName },
            };
          }
          if (jr.status === 'rejected') {
            pushNotificationsService.activateForCloudSession(fbUser, { online: true });
            return {
              status: 'rejected',
              mode: 'none',
              isCaptain: false,
              isPlatformOwner,
              teams: [],
              activeTeamId: pendingTeamId,
              platformConfig,
              userDoc,
              canMigrateLegacyTeam: false,
              needsPrivacyNotice: !hasAcceptedCurrentPrivacyNotice(userDoc, fbUser.uid),
              captainDiagnostic,
              branding: teamBrand,
              joinRequest: { ...jr, teamName: teamBrand.teamName },
            };
          }
        }
      } catch (err) {
        console.warn('Multi-team pending request check notice:', err instanceof Error ? err.message : String(err));
      }
    }

    // 4) Legacy Single-Team pending/rejected check + public branding
    let branding: Record<string, unknown> | undefined;
    try {
      const bSnap = await getDoc(doc(db, 'publicMeta', 'branding'));
      quotaMonitor.recordReads('session', 1);
      if (bSnap.exists()) branding = bSnap.data();
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
      } else {
        console.warn('publicMeta/branding read notice:', err instanceof Error ? err.message : String(err));
      }
    }

    try {
      const jrSnap = await getDoc(doc(db, 'joinRequests', fbUser.uid));
      quotaMonitor.recordReads('session', 1);
      if (jrSnap.exists()) {
        const jr = jrSnap.data();
        if (jr.status === 'pending') {
          pushNotificationsService.activateForCloudSession(fbUser, { online: true });
          return {
            status: 'pending',
            mode: 'none',
            isCaptain: false,
            isPlatformOwner,
            teams: [],
            activeTeamId: TEAM_ID,
            platformConfig,
            userDoc,
            canMigrateLegacyTeam: false,
            needsPrivacyNotice: !hasAcceptedCurrentPrivacyNotice(userDoc, fbUser.uid),
            captainDiagnostic,
            branding,
            joinRequest: jr,
          };
        }
        if (jr.status === 'rejected') {
          pushNotificationsService.activateForCloudSession(fbUser, { online: true });
          return {
            status: 'rejected',
            mode: 'none',
            isCaptain: false,
            isPlatformOwner,
            teams: [],
            activeTeamId: TEAM_ID,
            platformConfig,
            userDoc,
            canMigrateLegacyTeam: false,
            needsPrivacyNotice: !hasAcceptedCurrentPrivacyNotice(userDoc, fbUser.uid),
            captainDiagnostic,
            branding,
            joinRequest: jr,
          };
        }
      }
    } catch (err) {
      if (MaydanBackendService.isNetworkOrOfflineError(err)) {
        const preserved = buildOfflinePreservedResult(captainDiagnostic, platformConfig);
        if (preserved) return preserved;
      } else {
        handleFirestoreError(err, OperationType.GET, `joinRequests/${fbUser.uid}`);
      }
    }

    this.activeStorageMode = 'none';
    const needsPrivacyNotice = !hasAcceptedCurrentPrivacyNotice(userDoc, fbUser.uid);
    const canMigrateLegacyTeam = Boolean(isPlatformOwner && !migratedTid);
    if (!networkErrorOccurred) {
      this.saveLastSessionMeta(fbUser.uid, {
        status: 'needs_join',
        mode: 'none',
        isCaptain: false,
        isPlatformOwner,
        teams: [],
        activeTeamId: '',
        canMigrateLegacyTeam,
        needsPrivacyNotice,
      });
      pushNotificationsService.activateForCloudSession(fbUser, { online: true });
    }
    return {
      status: 'needs_join',
      mode: 'none',
      isCaptain: false,
      isPlatformOwner,
      teams: [],
      activeTeamId: '',
      platformConfig,
      userDoc,
      canMigrateLegacyTeam,
      needsPrivacyNotice,
      offlineFallback: networkErrorOccurred || undefined,
      captainDiagnostic,
      branding,
    };
  }

  /**
   * Reads the remote timestamp (`publishedAtMs` / `updatedAtMs`) for conflict detection
   * before applying queued Local-First mutations on `tactics` or `profile`.
   */
  async getRemoteUpdatedAtMs(
    kind: 'tactics' | 'profile',
    opts?: { teamId?: string; uid?: string }
  ): Promise<{ updatedAtMs: number; remoteData?: Record<string, unknown> } | null> {
    const uid = opts?.uid || this.activeUid || auth.currentUser?.uid || '';
    const tid = opts?.teamId || this.activeTeamId || TEAM_ID;
    const isMulti = this.activeStorageMode === 'multi' && Boolean(tid && tid !== TEAM_ID);
    try {
      if (kind === 'tactics') {
        const ref = isMulti ? doc(db, 'teams', tid, 'tactics', 'current') : doc(db, 'tactics', 'current');
        const snap = await getDoc(ref);
        if (!snap.exists()) return { updatedAtMs: 0 };
        const d = snap.data() as Record<string, unknown>;
        const tsObj = d.updatedAt as { toMillis?: () => number } | undefined;
        const ms = Math.max(
          Number(d.publishedAtMs || 0),
          Number(d.updatedAtMs || 0),
          tsObj && typeof tsObj.toMillis === 'function' ? tsObj.toMillis() : 0
        );
        return { updatedAtMs: ms, remoteData: d };
      }
      if (!uid) return null;
      const ref =
        this.activeStorageMode === 'none'
          ? doc(db, 'users', uid, 'personalCard', 'profile')
          : isMulti
            ? doc(db, 'teams', tid, 'members', uid)
            : doc(db, 'players', uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) return { updatedAtMs: 0 };
      const d = snap.data() as Record<string, unknown>;
      const tsObj = d.updatedAt as { toMillis?: () => number } | undefined;
      const ms = Math.max(
        Number(d.updatedAtMs || 0),
        tsObj && typeof tsObj.toMillis === 'function' ? tsObj.toMillis() : 0
      );
      return { updatedAtMs: ms, remoteData: d };
    } catch {
      return null;
    }
  }

  private async bootstrapCaptainWorkspace(fbUser: User): Promise<void> {
    const settingsRef = doc(db, 'settings', 'team');
    let settingsSnap;
    try {
      settingsSnap = await getDoc(settingsRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'settings/team');
    }

    if (!settingsSnap.exists()) {
      const authCtx = { isFirebaseMode: true, isCaptainSession: true };
      const initialRec = createSmartInvitationRecord(
        {
          teamName: 'فريق السداسي',
          appName: 'ميدان 6v6',
          primaryColor: ROYAL_PRIMARY,
          requireApproval: true,
          isMemberShareCode: false,
          usageType: 'single',
          maxUses: 1,
          durationDays: 7,
        },
        authCtx
      );
      const memberShareRec = createSmartInvitationRecord(
        {
          teamName: 'فريق السداسي',
          appName: 'ميدان 6v6',
          primaryColor: ROYAL_PRIMARY,
          requireApproval: true,
          isMemberShareCode: true,
          usageType: 'multi',
          maxUses: 100,
          durationDays: 90,
        },
        authCtx
      );
      const initialCode = initialRec.code;
      const memberShareCode = memberShareRec.code;
      const batch = writeBatch(db);
      batch.set(settingsRef, {
        teamId: TEAM_ID,
        appName: 'ميدان 6v6',
        teamName: 'فريق السداسي',
        primaryColor: ROYAL_PRIMARY,
        secondaryColor: ROYAL_SECONDARY,
        logo: '',
        inviteCode: initialCode,
        memberShareCode,
        requireApproval: true,
        lockSkills: false,
        themeVersion: 'royal_v2',
        creatorUid: fbUser.uid,
        organizerUids: [fbUser.uid],
        lineupPermission: 'all',
        defaultCurrency: 'ريال',
        defaultPitchCost: 0,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'publicMeta', 'branding'), {
        appName: 'ميدان 6v6',
        teamName: 'فريق السداسي',
        primaryColor: ROYAL_PRIMARY,
        secondaryColor: ROYAL_SECONDARY,
        logo: '',
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'inviteCodes', initialCode), {
        code: initialCode,
        active: true,
        requireApproval: true,
        isMemberShareCode: false,
        teamId: TEAM_ID,
        teamName: 'فريق السداسي',
        appName: 'ميدان 6v6',
        primaryColor: ROYAL_PRIMARY,
        usageType: initialRec.usageType,
        maxUses: initialRec.maxUses,
        usedCount: 0,
        durationDays: initialRec.durationDays,
        createdAtMs: initialRec.createdAtMs,
        expiresAtMs: initialRec.expiresAtMs,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'inviteAdminLogs', initialCode), {
        code: initialCode,
        createdBy: fbUser.uid,
        createdAtMs: initialRec.createdAtMs,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'inviteCodes', memberShareCode), {
        code: memberShareCode,
        active: true,
        requireApproval: true,
        isMemberShareCode: true,
        teamId: TEAM_ID,
        teamName: 'فريق السداسي',
        appName: 'ميدان 6v6',
        primaryColor: ROYAL_PRIMARY,
        usageType: memberShareRec.usageType,
        maxUses: memberShareRec.maxUses,
        usedCount: 0,
        durationDays: memberShareRec.durationDays,
        createdAtMs: memberShareRec.createdAtMs,
        expiresAtMs: memberShareRec.expiresAtMs,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'inviteAdminLogs', memberShareCode), {
        code: memberShareCode,
        createdBy: fbUser.uid,
        createdAtMs: memberShareRec.createdAtMs,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'tactics', 'current'), {
        teamId: TEAM_ID,
        formation: '2-2-1',
        slots: {},
        updatedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'settings/team');
      }
    }

    const captainPlayerRef = doc(db, 'players', fbUser.uid);
    let capSnap;
    try {
      capSnap = await getDoc(captainPlayerRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `players/${fbUser.uid}`);
    }

    if (!capSnap.exists()) {
      const { name: displayName } = resolveEffectivePlayerName({
        savedName: '',
        googleDisplayName: fbUser.displayName,
        email: fbUser.email,
        fallback: 'الكابتن',
      });
      try {
        await setDoc(captainPlayerRef, {
          id: fbUser.uid,
          teamId: TEAM_ID,
          ownerUid: fbUser.uid,
          name: displayName,
          role: 'admin',
          jersey: 10,
          age: 20,
          height: 176,
          weight: 70,
          foot: 'يمين',
          primaryPos: 'لاعب وسط',
          secondaryPos: 'جناح',
          photoZoom: 105,
          photoY: 18,
          hasPhoto: false,
          skills: sanitizeSkills({
            speed: 7,
            shooting: 7,
            passing: 8,
            dribbling: 7,
            defending: 5,
            stamina: 7,
            vision: 8,
            teamwork: 7,
            control: 7,
            positioning: 6,
          }),
          top3Strengths: '',
          weak3Points: '',
          seasonGoal: '',
          availability: '',
          availableStatus: 'available',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `players/${fbUser.uid}`);
      }
    }
  }

  /**
   * Look up a single invitation document by exact CSPRNG code to preview
   * Team Name, Identity, Join Mode, and Remaining Quota before confirming join.
   */
  async inspectInviteCode(rawCode: string): Promise<{
    exists: boolean;
    valid: boolean;
    errorAr?: string;
    record?: SmartInviteRecord;
    statusInfo?: ReturnType<typeof computeInviteStatus>;
  }> {
    const lang = getLang();
    const en = lang === 'en';
    const code = sanitizeInviteCode(rawCode);
    if (!code) {
      return {
        exists: false,
        valid: false,
        errorAr: en
          ? 'Invalid invite code (must follow format MDN-XXXX-XXXX)'
          : 'كود الدعوة غير صالح (يجب أن يكون بالصيغة MDN-XXXX-XXXX)',
      };
    }

    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) {
      return {
        exists: false,
        valid: false,
        errorAr: en
          ? 'Please sign in with Google first to verify the invite code'
          : 'يرجى تسجيل الدخول بحساب Google أولاً للتحقق من كود الدعوة',
      };
    }

    try {
      const snap = await getDoc(doc(db, 'inviteCodes', code));
      quotaMonitor.recordReads('oneShot', 1);
      if (!snap.exists()) {
        return {
          exists: false,
          valid: false,
          errorAr: en ? 'Invite code is invalid or not found' : 'كود الدعوة غير صحيح أو غير موجود',
        };
      }
      const record = normalizeInviteRecord({ code, ...snap.data() });
      if (!record) {
        return {
          exists: false,
          valid: false,
          errorAr: en ? 'Invalid invite code' : 'كود الدعوة غير صالح',
        };
      }
      const statusInfo = computeInviteStatus(record, Date.now(), lang);
      return {
        exists: true,
        valid: statusInfo.status === 'active',
        errorAr: statusInfo.status === 'active' ? undefined : statusInfo.reasonAr,
        record,
        statusInfo,
      };
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        return {
          exists: false,
          valid: false,
          errorAr: en ? QUOTA_EXCEEDED_EN_MSG : QUOTA_EXCEEDED_ARABIC_MSG,
        };
      }
      console.warn('inspectInviteCode error:', err instanceof Error ? err.message : String(err));
      return {
        exists: false,
        valid: false,
        errorAr: en
          ? 'Could not verify the invite code right now — check your network and try again.'
          : 'تعذّر التحقق من كود الدعوة حالياً — تحقق من الشبكة وأعد المحاولة.',
      };
    }
  }

  async submitJoinWithCode(input: {
    inviteCode: string;
    name: string;
    jersey: number;
    primaryPos: string;
    stats6?: Record<string, unknown>;
    roleOverride?: string;
    referredBy?: string;
    hasExistingPersonalTeam?: boolean;
    confirmedTeamSwitch?: boolean;
  }): Promise<{ joinedDirectly: boolean; teamName?: string; teamId?: string }> {
    const lang = getLang();
    const en = lang === 'en';
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) {
      throw new Error(en ? 'Please sign in with Google first' : 'يرجى تسجيل الدخول بحساب Google أولاً');
    }

    const code = sanitizeInviteCode(input.inviteCode);
    if (!code) {
      throw new Error(
        en
          ? 'Invalid invite code (must be at least 8 characters)'
          : 'كود الدعوة غير صالح (يجب أن يكون 8 خانات على الأقل)'
      );
    }

    const defaultNewPlayer = en ? 'New Player' : 'لاعب جديد';
    const cleanName = clampStr(input.name || fbUser.displayName || defaultNewPlayer, 80) || defaultNewPlayer;
    const cleanJersey = Math.round(clampNum(input.jersey, 1, 99, 7));
    const cleanPos = sanitizePrimaryPos(input.primaryPos);
    const cleanStats6 = sanitizeStats6(input.stats6);
    const cleanRoleOverride = sanitizeRoleOverride(input.roleOverride);
    const cleanReferredBy = sanitizeReferralCode(input.referredBy);

    // Pre-inspect invite target teamId so we can dispatch to Multi-Team or legacy Single-Team
    let preInviteSnap;
    try {
      preInviteSnap = await getDoc(doc(db, 'inviteCodes', code));
      quotaMonitor.recordReads('oneShot', 1);
    } catch (err) {
      this.handleWriteError(err, OperationType.GET, `inviteCodes/${code}`);
    }
    if (!preInviteSnap.exists()) {
      throw new Error(en ? 'Invite code is invalid or not found' : 'كود الدعوة غير صحيح أو غير موجود');
    }
    const targetTeamId = sanitizeTeamId(preInviteSnap.data().teamId) || TEAM_ID;

    // ===== Multi-Team Join Path (`teams/{teamId}`) =====
    if (targetTeamId !== TEAM_ID) {
      const joinedTeamIds = Array.isArray(this.userDoc?.teamIds)
        ? (this.userDoc!.teamIds as string[])
        : this.activeTeams.map((t) => t.id);
      try {
        return await runTransaction(db, async (tx) => {
          const inviteRef = doc(db, 'inviteCodes', code);
          const teamRef = doc(db, 'teams', targetTeamId);
          const memberRef = doc(db, 'teams', targetTeamId, 'members', fbUser.uid);
          const jrRef = doc(db, 'teams', targetTeamId, 'joinRequests', fbUser.uid);
          const userRef = doc(db, 'users', fbUser.uid);

          const [inviteSnap, memberSnap, jrSnap, userSnap] = await Promise.all([
            tx.get(inviteRef),
            tx.get(memberRef),
            tx.get(jrRef),
            tx.get(userRef),
          ]);

          const uData = userSnap.exists() ? userSnap.data() : {};
          const currentJoined = Array.isArray(uData.teamIds) ? (uData.teamIds as string[]) : joinedTeamIds;

          const quotaCheck = checkTeamQuotaEligibility(
            {
              action: 'join',
              joinedTeamIds: currentJoined,
              targetTeamId,
              maxMembersPerTeam: DEFAULT_MAX_MEMBERS_PER_TEAM,
              currentMemberCount: 0,
            },
            lang
          );
          if (!quotaCheck.allowed) {
            throw new Error(
              quotaCheck.errorAr || (en ? 'Cannot join this team right now.' : 'لا يمكن الانضمام لهذا الفريق حالياً.')
            );
          }

          const rawInvite = inviteSnap.exists() ? { code, ...inviteSnap.data() } : null;
          const hasPendingRequest = jrSnap.exists() && jrSnap.data().status === 'pending';

          const validation = validateInviteForJoin(
            {
              invite: rawInvite,
              applicantUid: fbUser.uid,
              existingPlayers: memberSnap.exists() ? [{ id: fbUser.uid, ownerUid: fbUser.uid }] : [],
              existingJoinRequestStatus: hasPendingRequest ? 'pending' : null,
              hasExistingPersonalTeam: Boolean(input.hasExistingPersonalTeam),
              confirmedTeamSwitch: Boolean(input.confirmedTeamSwitch),
            },
            lang
          );
          if (!validation.valid || !validation.normalizedInvite) {
            throw new Error(
              validation.errorMessageAr ||
                (en ? 'Invite code is invalid or expired' : 'كود الدعوة غير صالح أو منتهي الصلاحية')
            );
          }

          const inviteData = inviteSnap.data() || {};
          const isMemberShareCode = inviteData.isMemberShareCode === true;
          const requireApproval = isMemberShareCode
            ? true
            : inviteData.joinMode === 'instant' || inviteData.requireApproval === false
              ? false
              : inviteData.requireApproval !== false;
          const fallbackTeam = en ? '6-a-Side Squad' : 'فريق السداسي';
          const teamName = clampStr(inviteData.teamName || fallbackTeam, 80) || fallbackTeam;

          if ('maxUses' in inviteData && 'usedCount' in inviteData) {
            const maxUses = Math.max(1, Number(inviteData.maxUses || 1));
            const nextUsedCount = Math.max(0, Number(inviteData.usedCount || 0)) + 1;
            tx.update(inviteRef, {
              usedCount: nextUsedCount,
              active: nextUsedCount < maxUses,
              status: nextUsedCount >= maxUses ? 'completed' : 'active',
              updatedAt: serverTimestamp(),
            });
          }

          if (requireApproval) {
            const jrDoc: Record<string, unknown> = {
              uid: fbUser.uid,
              teamId: targetTeamId,
              name: cleanName,
              jersey: cleanJersey,
              primaryPos: cleanPos,
              inviteCode: code,
              status: 'pending',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            if (cleanStats6) jrDoc.stats6 = cleanStats6;
            if (cleanRoleOverride) jrDoc.roleOverride = cleanRoleOverride;
            if (cleanReferredBy) jrDoc.referredBy = cleanReferredBy;
            tx.set(jrRef, jrDoc);
            tx.set(
              userRef,
              {
                uid: fbUser.uid,
                pendingJoinTeamId: targetTeamId,
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
            return { joinedDirectly: false, teamName, teamId: targetTeamId };
          }

          const jrApprovedDoc: Record<string, unknown> = {
            uid: fbUser.uid,
            teamId: targetTeamId,
            name: cleanName,
            jersey: cleanJersey,
            primaryPos: cleanPos,
            inviteCode: code,
            status: 'approved',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (cleanStats6) jrApprovedDoc.stats6 = cleanStats6;
          if (cleanRoleOverride) jrApprovedDoc.roleOverride = cleanRoleOverride;
          if (cleanReferredBy) jrApprovedDoc.referredBy = cleanReferredBy;
          tx.set(jrRef, jrApprovedDoc);

          const memberDoc: Record<string, unknown> = {
            id: fbUser.uid,
            uid: fbUser.uid,
            ownerUid: fbUser.uid,
            teamId: targetTeamId,
            name: cleanName,
            role: 'member',
            isOrganizer: false,
            jersey: cleanJersey,
            age: 18,
            height: 175,
            weight: 70,
            foot: 'يمين',
            primaryPos: cleanPos,
            secondaryPos: 'لا يوجد',
            photo: '',
            hasPhoto: false,
            photoZoom: 105,
            photoY: 18,
            skills: cleanStats6
              ? stats6ToLegacySkills(cleanStats6)
              : sanitizeSkills({
                  speed: 7,
                  shooting: 6,
                  passing: 7,
                  dribbling: 6,
                  defending: 6,
                  stamina: 7,
                  vision: 6,
                  teamwork: 7,
                  control: 7,
                  positioning: 6,
                }),
            top3Strengths: '',
            weak3Points: '',
            seasonGoal: '',
            availableStatus: 'available',
            roleModelStarId: '',
            joinedAtMs: Date.now(),
            updatedAtMs: Date.now(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (cleanStats6) memberDoc.stats6 = cleanStats6;
          if (cleanRoleOverride) memberDoc.roleOverride = cleanRoleOverride;
          tx.set(memberRef, memberDoc);
          tx.update(teamRef, {
            memberCount: increment(1),
            updatedAt: serverTimestamp(),
          });
          tx.set(
            userRef,
            {
              uid: fbUser.uid,
              displayName: cleanName,
              teamIds: arrayUnion(targetTeamId),
              activeTeamId: targetTeamId,
              pendingJoinTeamId: '',
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          return { joinedDirectly: true, teamName, teamId: targetTeamId };
        });
      } catch (err) {
        if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
          throw err;
        }
        this.handleWriteError(err, OperationType.WRITE, `teams/${targetTeamId}/joinRequests/${fbUser.uid}`);
      }
    }

    // ===== Legacy Single-Team Join Path (`teamId == 'main'`) =====
    try {
      return await runTransaction(db, async (tx) => {
        const inviteRef = doc(db, 'inviteCodes', code);
        const playerRef = doc(db, 'players', fbUser.uid);
        const jrRef = doc(db, 'joinRequests', fbUser.uid);

        const [inviteSnap, playerSnap, jrSnap] = await Promise.all([
          tx.get(inviteRef),
          tx.get(playerRef),
          tx.get(jrRef),
        ]);

        const rawInvite = inviteSnap.exists() ? { code, ...inviteSnap.data() } : null;
        const hasPendingRequest = jrSnap.exists() && jrSnap.data().status === 'pending';

        const validation = validateInviteForJoin(
          {
            invite: rawInvite,
            applicantUid: fbUser.uid,
            existingPlayers: playerSnap.exists() ? [{ id: fbUser.uid, ownerUid: fbUser.uid }] : [],
            existingJoinRequestStatus: hasPendingRequest ? 'pending' : null,
            hasExistingPersonalTeam: Boolean(input.hasExistingPersonalTeam),
            confirmedTeamSwitch: Boolean(input.confirmedTeamSwitch),
          },
          lang
        );

        if (!validation.valid || !validation.normalizedInvite) {
          throw new Error(
            validation.errorMessageAr ||
              (en ? 'Invite code is invalid or expired' : 'كود الدعوة غير صالح أو منتهي الصلاحية')
          );
        }

        const inviteData = inviteSnap.data() || {};
        const isMemberShareCode = inviteData.isMemberShareCode === true;
        const requireApproval = isMemberShareCode ? true : Boolean(inviteData.requireApproval);
        const fallbackTeam = en ? '6-a-Side Squad' : 'فريق السداسي';
        const teamName = clampStr(inviteData.teamName || fallbackTeam, 80) || fallbackTeam;

        if ('maxUses' in inviteData && 'usedCount' in inviteData) {
          const maxUses = Math.max(1, Number(inviteData.maxUses || 1));
          const nextUsedCount = Math.max(0, Number(inviteData.usedCount || 0)) + 1;
          const nextActive = nextUsedCount < maxUses;
          const nextStatus = nextUsedCount >= maxUses ? 'completed' : 'active';
          tx.update(inviteRef, {
            usedCount: nextUsedCount,
            active: nextActive,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        }

        if (requireApproval) {
          const jrDoc: Record<string, unknown> = {
            uid: fbUser.uid,
            name: cleanName,
            jersey: cleanJersey,
            primaryPos: cleanPos,
            inviteCode: code,
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (cleanStats6) jrDoc.stats6 = cleanStats6;
          if (cleanRoleOverride) jrDoc.roleOverride = cleanRoleOverride;
          if (cleanReferredBy) jrDoc.referredBy = cleanReferredBy;
          tx.set(jrRef, jrDoc);
          return { joinedDirectly: false, teamName, teamId: TEAM_ID };
        }

        const jrApprovedDoc: Record<string, unknown> = {
          uid: fbUser.uid,
          name: cleanName,
          jersey: cleanJersey,
          primaryPos: cleanPos,
          inviteCode: code,
          status: 'approved',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (cleanStats6) jrApprovedDoc.stats6 = cleanStats6;
        if (cleanRoleOverride) jrApprovedDoc.roleOverride = cleanRoleOverride;
        if (cleanReferredBy) jrApprovedDoc.referredBy = cleanReferredBy;
        tx.set(jrRef, jrApprovedDoc);

        const playerDoc: Record<string, unknown> = {
          id: fbUser.uid,
          teamId: TEAM_ID,
          ownerUid: fbUser.uid,
          name: cleanName,
          role: 'player',
          jersey: cleanJersey,
          age: 18,
          height: 175,
          weight: 70,
          foot: 'يمين',
          primaryPos: cleanPos,
          secondaryPos: 'لا يوجد',
          photoZoom: 105,
          photoY: 18,
          hasPhoto: false,
          skills: cleanStats6
            ? stats6ToLegacySkills(cleanStats6)
            : sanitizeSkills({
                speed: 7,
                shooting: 6,
                passing: 7,
                dribbling: 6,
                defending: 6,
                stamina: 7,
                vision: 6,
                teamwork: 7,
                control: 7,
                positioning: 6,
              }),
          top3Strengths: '',
          weak3Points: '',
          seasonGoal: '',
          availability: '',
          availableStatus: 'available',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (cleanStats6) playerDoc.stats6 = cleanStats6;
        if (cleanRoleOverride) playerDoc.roleOverride = cleanRoleOverride;
        if (cleanReferredBy) playerDoc.referredBy = cleanReferredBy;
        tx.set(playerRef, playerDoc);

        return { joinedDirectly: true, teamName, teamId: TEAM_ID };
      });
    } catch (err) {
      if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
        throw err;
      }
      this.handleWriteError(err, OperationType.WRITE, `joinRequests/${fbUser.uid}`);
    }
  }

  private mergePhotosIntoPlayers(state: BackendState): void {
    state.players.forEach((p) => {
      const pid = String(p.id || '');
      const ph = this.photosMap[pid];
      if (ph) {
        p.photo = ph.dataUrl;
        p.photoZoom = ph.photoZoom;
        p.photoY = ph.photoY;
      } else if (!p.hasPhoto) {
        p.photo = '';
      }
    });
  }

  async refreshMultiMembers(state?: BackendState, force = false): Promise<void> {
    const targetState = state || this.activeState;
    if (!targetState || !this.isMultiMode()) return;
    const tid = this.activeTeamId;
    const cacheKey = `multi:members:${tid}`;
    if (!force && this.isReadCacheFresh(cacheKey) && Array.isArray(targetState.players) && targetState.players.length > 0) {
      return;
    }
    try {
      const snap = await getDocs(
        query(collection(db, 'teams', tid, 'members'), where('teamId', '==', tid), limit(100))
      );
      quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
      targetState.players = snap.docs.map((d) => {
        const clean: Record<string, unknown> = stripForbiddenHealthFields({ id: d.id, ...d.data() });
        clean.availableStatus = normalizeAppAvailableStatus(clean.availableStatus);
        return clean;
      });
      this.markReadCacheFresh(cacheKey);
      this.saveTeamSnapshotCache(targetState);
      if (this.activeOnUpdate) this.activeOnUpdate();
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        if (this.activeOnError) this.activeOnError(QUOTA_EXCEEDED_ARABIC_MSG);
        return;
      }
      console.warn('refreshMultiMembers error:', err instanceof Error ? err.message : String(err));
    }
  }

  async refreshMyPrivateRecords(state?: BackendState, force = false): Promise<void> {
    const targetState = state || this.activeState;
    const uid = this.activeUid;
    if (!targetState || !uid || !this.isMultiMode()) return;
    const tid = this.activeTeamId;
    const cacheKey = `multi:private:${tid}:${uid}`;
    if (!force && this.isReadCacheFresh(cacheKey)) {
      return;
    }
    try {
      const snap = await getDocs(query(collection(db, 'teams', tid, 'members', uid, 'private'), limit(60)));
      quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
      const rd: Array<Record<string, unknown>> = [];
      const inj: Array<Record<string, unknown>> = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        if (data.kind === 'readiness') rd.push({ id: d.id, playerId: uid, ownerUid: uid, ...data });
        else if (data.kind === 'injury') inj.push({ id: d.id, playerId: uid, ownerUid: uid, ...data });
      });
      targetState.readiness = rd;
      targetState.injuries = inj;
      this.markReadCacheFresh(cacheKey);
      if (this.activeOnUpdate) this.activeOnUpdate();
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        if (this.activeOnError) this.activeOnError(QUOTA_EXCEEDED_ARABIC_MSG);
        return;
      }
      console.warn('refreshMyPrivateRecords error:', err instanceof Error ? err.message : String(err));
    }
  }

  async refreshReportsPage(state?: BackendState, append = false): Promise<{ hasMore: boolean }> {
    const targetState = state || this.activeState;
    if (!targetState) return { hasMore: false };
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;
    try {
      const colRef = isMulti
        ? collection(db, 'teams', tid, 'reports')
        : collection(db, 'reports');
      const teamFilterVal = isMulti ? tid : TEAM_ID;
      const baseFilters = [where('teamId', '==', teamFilterVal)];
      const q = append && this.reportsLastDoc
        ? query(colRef, ...baseFilters, orderBy('createdAt', 'desc'), startAfter(this.reportsLastDoc), limit(PAGE_SIZE_LIST))
        : query(colRef, ...baseFilters, orderBy('createdAt', 'desc'), limit(PAGE_SIZE_LIST));
      const snap = await getDocs(q);
      quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (append) {
        const seen = new Set(targetState.reports.map((r) => String(r.id || '')));
        for (const row of rows) {
          if (!seen.has(String(row.id || ''))) targetState.reports.push(row);
        }
      } else {
        targetState.reports = rows;
      }
      this.reportsLastDoc = snap.docs.length ? snap.docs[snap.docs.length - 1] : this.reportsLastDoc;
      this.reportsHasMore = snap.docs.length === PAGE_SIZE_LIST;
      if (this.activeOnUpdate) this.activeOnUpdate();
      return { hasMore: this.reportsHasMore };
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        if (this.activeOnError) this.activeOnError(QUOTA_EXCEEDED_ARABIC_MSG);
        return { hasMore: false };
      }
      const code = String((err as { code?: string })?.code || '');
      if (code === 'failed-precondition') {
        try {
          const fallbackCol = isMulti
            ? collection(db, 'teams', tid, 'reports')
            : collection(db, 'reports');
          const snap = await getDocs(
            query(fallbackCol, where('teamId', '==', isMulti ? tid : TEAM_ID), limit(100))
          );
          quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
          targetState.reports = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => Number((b as Record<string, unknown>).createdAtMs || 0) - Number((a as Record<string, unknown>).createdAtMs || 0));
          this.reportsHasMore = snap.docs.length === 100;
          if (this.activeOnUpdate) this.activeOnUpdate();
        } catch {
          // ignore secondary failure
        }
        return { hasMore: this.reportsHasMore };
      }
      console.warn('refreshReportsPage error:', err instanceof Error ? err.message : String(err));
      return { hasMore: false };
    }
  }

  async loadMoreReports(): Promise<{ hasMore: boolean }> {
    return this.refreshReportsPage(this.activeState || undefined, true);
  }

  async refreshMatchesPage(state?: BackendState, append = false): Promise<{ hasMore: boolean }> {
    const targetState = state || this.activeState;
    if (!targetState) return { hasMore: false };
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;
    try {
      const colRef = isMulti
        ? collection(db, 'teams', tid, 'matches')
        : collection(db, 'matches');
      const teamFilterVal = isMulti ? tid : TEAM_ID;
      const baseFilters = [where('teamId', '==', teamFilterVal)];
      const q = append && this.matchesLastDoc
        ? query(colRef, ...baseFilters, orderBy('createdAt', 'desc'), startAfter(this.matchesLastDoc), limit(PAGE_SIZE_LIST))
        : query(colRef, ...baseFilters, orderBy('createdAt', 'desc'), limit(PAGE_SIZE_LIST));
      const snap = await getDocs(q);
      quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (append) {
        const seen = new Set(targetState.matches.map((m) => String(m.id || '')));
        for (const row of rows) {
          if (!seen.has(String(row.id || ''))) targetState.matches.push(row);
        }
      } else {
        targetState.matches = rows;
      }
      this.matchesLastDoc = snap.docs.length ? snap.docs[snap.docs.length - 1] : this.matchesLastDoc;
      this.matchesHasMore = snap.docs.length === PAGE_SIZE_LIST;
      if (this.activeOnUpdate) this.activeOnUpdate();
      return { hasMore: this.matchesHasMore };
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        if (this.activeOnError) this.activeOnError(QUOTA_EXCEEDED_ARABIC_MSG);
        return { hasMore: false };
      }
      const code = String((err as { code?: string })?.code || '');
      if (code === 'failed-precondition') {
        try {
          const fallbackCol = isMulti
            ? collection(db, 'teams', tid, 'matches')
            : collection(db, 'matches');
          const snap = await getDocs(
            query(fallbackCol, where('teamId', '==', isMulti ? tid : TEAM_ID), limit(100))
          );
          quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
          targetState.matches = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => String((b as Record<string, unknown>).date || '').localeCompare(String((a as Record<string, unknown>).date || '')));
          this.matchesHasMore = snap.docs.length === 100;
          if (this.activeOnUpdate) this.activeOnUpdate();
        } catch {
          // ignore secondary failure
        }
        return { hasMore: this.matchesHasMore };
      }
      console.warn('refreshMatchesPage error:', err instanceof Error ? err.message : String(err));
      return { hasMore: false };
    }
  }

  async loadMoreMatches(): Promise<{ hasMore: boolean }> {
    return this.refreshMatchesPage(this.activeState || undefined, true);
  }

  /**
   * Non-realtime one-shot fetch of aggregated peer rating stats (count >= 3).
   */
  async refreshPeerRatingStats(
    state?: BackendState
  ): Promise<Record<string, { count: number; totalScore: number }>> {
    const targetState = state || this.activeState;
    if (!targetState) return {};
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;
    try {
      const q = isMulti
        ? query(
            collection(db, 'teams', tid, 'peerRatingStats'),
            where('teamId', '==', tid),
            where('count', '>=', 3),
            limit(100)
          )
        : query(
            collection(db, 'peerRatingStats'),
            where('teamId', '==', TEAM_ID),
            where('count', '>=', 3),
            limit(100)
          );
      const snap = await getDocs(q);
      quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
      const statsMap: Record<string, { count: number; totalScore: number }> = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        const cnt = Number(data.count || 0);
        if (cnt >= 3) {
          statsMap[d.id] = {
            count: cnt,
            totalScore: Number(data.totalScore || 0),
          };
        }
      });
      targetState.peerRatingStats = statsMap;
      if (this.activeOnUpdate) this.activeOnUpdate();
      return statsMap;
    } catch (err) {
      if (this.activeOnError) {
        this.handleListenerError(err, OperationType.LIST, 'peerRatingStats', this.activeOnError);
      }
      return targetState.peerRatingStats || {};
    }
  }

  /**
   * One-shot non-realtime fetch of materialized Player Evolution profiles (Spark-free, limit 100).
   */
  async refreshEvolutionProfiles(
    state?: BackendState
  ): Promise<Record<string, EvolutionProfile>> {
    const targetState = state || this.activeState;
    if (!targetState) return {};
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;
    try {
      const q = isMulti
        ? query(collection(db, 'teams', tid, 'evolutionProfiles'), where('teamId', '==', tid), limit(100))
        : query(collection(db, 'evolutionProfiles'), where('teamId', '==', TEAM_ID), limit(100));
      const snap = await getDocs(q);
      quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
      const map: Record<string, EvolutionProfile> = {};
      snap.docs.forEach((d) => {
        const raw = d.data();
        map[d.id] = normalizeEvolutionProfile(raw as Partial<EvolutionProfile>, d.id);
      });
      targetState.evolutionProfiles = map;
      if (this.activeOnUpdate) this.activeOnUpdate();
      return map;
    } catch (err) {
      if (isQuotaExceededError(err)) quotaMonitor.markQuotaExceeded(true);
      return targetState.evolutionProfiles || {};
    }
  }

  /**
   * One-shot paginated fetch of the signed-in player's immutable Evolution XP ledger (50 per page).
   */
  async refreshMyEvolutionLedger(state?: BackendState, append = false): Promise<EvolutionLedgerEntry[]> {
    const targetState = state || this.activeState;
    const uid = this.activeUid || auth.currentUser?.uid;
    if (!targetState || !uid) return [];
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;
    const teamFilterVal = isMulti ? tid : TEAM_ID;
    const colRef = isMulti
      ? collection(db, 'teams', tid, 'evolutionLedger')
      : collection(db, 'evolutionLedger');
    const PAGE = 50;

    const mapDoc = (d: QueryDocumentSnapshot<DocumentData>): EvolutionLedgerEntry => {
      const raw = d.data();
      return {
        id: d.id,
        playerId: String(raw.playerId || uid),
        ownerUid: String(raw.ownerUid || uid),
        teamId: String(raw.teamId || teamFilterVal),
        matchSessionId: String(raw.matchSessionId || ''),
        reportId: String(raw.reportId || d.id),
        roleAtMatch: (raw.roleAtMatch || 'CM') as EvolutionLedgerEntry['roleAtMatch'],
        pitchMode: sanitizePitchMode(raw.pitchMode),
        matchResult: sanitizeMatchResult(raw.matchResult),
        scoreTenths: Number(raw.scoreTenths || 600),
        matchScore: Number(raw.matchScore || Number(raw.scoreTenths || 600) / 10),
        xpAwarded: Number(raw.xpAwarded || 40),
        status: raw.status === 'revoked' ? 'revoked' : 'active',
        createdAtMs: typeof raw.createdAtMs === 'number' ? raw.createdAtMs : null,
      };
    };

    try {
      const q = append && this.evolutionLedgerLastDoc
        ? query(
            colRef,
            where('teamId', '==', teamFilterVal),
            where('ownerUid', '==', uid),
            orderBy('createdAt', 'desc'),
            startAfter(this.evolutionLedgerLastDoc),
            limit(PAGE)
          )
        : query(
            colRef,
            where('teamId', '==', teamFilterVal),
            where('ownerUid', '==', uid),
            orderBy('createdAt', 'desc'),
            limit(PAGE)
          );
      const snap = await getDocs(q);
      quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
      const rows = snap.docs.map(mapDoc);
      if (append) {
        const existing = Array.isArray(targetState.evolutionLedger) ? targetState.evolutionLedger : [];
        const seen = new Set(existing.map((e) => e.id));
        const merged = [...existing];
        for (const r of rows) {
          if (!seen.has(r.id)) merged.push(r);
        }
        targetState.evolutionLedger = merged;
      } else {
        targetState.evolutionLedger = rows;
      }
      this.evolutionLedgerLastDoc = snap.docs.length ? snap.docs[snap.docs.length - 1] : this.evolutionLedgerLastDoc;
      this.evolutionLedgerHasMore = snap.docs.length === PAGE;
      if (this.activeOnUpdate) this.activeOnUpdate();
      return targetState.evolutionLedger || [];
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        return targetState.evolutionLedger || [];
      }
      const code = String((err as { code?: string })?.code || '');
      if (code === 'failed-precondition') {
        try {
          const snap = await getDocs(
            query(
              colRef,
              where('teamId', '==', teamFilterVal),
              where('ownerUid', '==', uid),
              limit(200)
            )
          );
          quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
          const list = snap.docs
            .map(mapDoc)
            .sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
          targetState.evolutionLedger = list;
          this.evolutionLedgerHasMore = snap.docs.length === 200;
          if (this.activeOnUpdate) this.activeOnUpdate();
          return list;
        } catch {
          // ignore secondary failure
        }
      }
      return targetState.evolutionLedger || [];
    }
  }

  async loadMoreEvolutionLedger(): Promise<{ hasMore: boolean }> {
    await this.refreshMyEvolutionLedger(this.activeState || undefined, true);
    return { hasMore: this.evolutionLedgerHasMore };
  }

  /**
   * One-shot paginated fetch of matchSessions (20 per page) with teamId isolation.
   */
  async refreshMatchSessionsPage(state?: BackendState, append = false): Promise<{ hasMore: boolean }> {
    const targetState = state || this.activeState;
    if (!targetState) return { hasMore: false };
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;
    const teamFilterVal = isMulti ? tid : TEAM_ID;
    const colRef = isMulti
      ? collection(db, 'teams', tid, 'matchSessions')
      : collection(db, 'matchSessions');
    try {
      const q = append && this.matchSessionsLastDoc
        ? query(
            colRef,
            where('teamId', '==', teamFilterVal),
            orderBy('createdAt', 'desc'),
            startAfter(this.matchSessionsLastDoc),
            limit(PAGE_SIZE_LIST)
          )
        : query(
            colRef,
            where('teamId', '==', teamFilterVal),
            orderBy('createdAt', 'desc'),
            limit(PAGE_SIZE_LIST)
          );
      const snap = await getDocs(q);
      quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (append) {
        const existing = Array.isArray(targetState.matchSessions) ? targetState.matchSessions : [];
        const seen = new Set(existing.map((s) => String(s.id || '')));
        const merged = [...existing];
        for (const r of rows) {
          if (!seen.has(String(r.id || ''))) merged.push(r);
        }
        targetState.matchSessions = merged;
      } else {
        targetState.matchSessions = rows;
      }
      this.matchSessionsLastDoc = snap.docs.length ? snap.docs[snap.docs.length - 1] : this.matchSessionsLastDoc;
      this.matchSessionsHasMore = snap.docs.length === PAGE_SIZE_LIST;
      if (this.activeOnUpdate) this.activeOnUpdate();
      await this.refreshMatchVoteTallies(targetState);
      return { hasMore: this.matchSessionsHasMore };
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        return { hasMore: false };
      }
      const code = String((err as { code?: string })?.code || '');
      if (code === 'failed-precondition') {
        try {
          const snap = await getDocs(
            query(colRef, where('teamId', '==', teamFilterVal), limit(60))
          );
          quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
          targetState.matchSessions = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => String((b as Record<string, unknown>).date || '').localeCompare(String((a as Record<string, unknown>).date || '')));
          this.matchSessionsHasMore = snap.docs.length === 60;
          if (this.activeOnUpdate) this.activeOnUpdate();
          await this.refreshMatchVoteTallies(targetState);
        } catch {
          // ignore secondary failure
        }
        return { hasMore: this.matchSessionsHasMore };
      }
      console.warn('refreshMatchSessionsPage error:', err instanceof Error ? err.message : String(err));
      return { hasMore: false };
    }
  }

  async loadMoreMatchSessions(): Promise<{ hasMore: boolean }> {
    return this.refreshMatchSessionsPage(this.activeState || undefined, true);
  }

  /**
   * One-shot non-realtime fetch of attendance records.
   */
  async refreshAttendance(state?: BackendState): Promise<void> {
    const targetState = state || this.activeState;
    if (!targetState) return;
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;
    try {
      if (isMulti) {
        const snap = await getDocs(
          query(collection(db, 'teams', tid, 'attendance'), where('teamId', '==', tid), limit(15))
        );
        quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
        targetState.attendance = flattenConsolidatedAttendanceDocs(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        );
      } else {
        const snap = await getDocs(query(collection(db, 'attendance'), where('teamId', '==', TEAM_ID), limit(100)));
        quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
        targetState.attendance = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      if (this.activeOnUpdate) this.activeOnUpdate();
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        if (this.activeOnError) this.activeOnError(QUOTA_EXCEEDED_ARABIC_MSG);
        return;
      }
      console.warn('refreshAttendance error:', err instanceof Error ? err.message : String(err));
    }
  }

  /**
   * One-shot non-realtime fetch of Captain/Founder official ratings (adminRatings).
   */
  async refreshAdminRatings(state?: BackendState): Promise<void> {
    const targetState = state || this.activeState;
    if (!targetState) return;
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;
    try {
      const snap = isMulti
        ? await getDocs(query(collection(db, 'teams', tid, 'adminRatings'), where('teamId', '==', tid), limit(100)))
        : await getDocs(query(collection(db, 'adminRatings'), where('teamId', '==', TEAM_ID), limit(100)));
      quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
      targetState.adminRatings = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (this.activeOnUpdate) this.activeOnUpdate();
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        if (this.activeOnError) this.activeOnError(QUOTA_EXCEEDED_ARABIC_MSG);
        return;
      }
      console.warn('refreshAdminRatings error:', err instanceof Error ? err.message : String(err));
    }
  }

  /**
   * One-shot fetch of unlocked matchVoteTallies (only for verified sessions that reached >= 50% participation).
   */
  async refreshMatchVoteTallies(state?: BackendState): Promise<void> {
    const targetState = state || this.activeState;
    if (!targetState) return;
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;
    const sessions = Array.isArray(targetState.matchSessions) ? targetState.matchSessions : [];
    const unlockedSessions = sessions.filter((s) => {
      const parts = Array.isArray(s.participantIds) ? s.participantIds : [];
      const voters = Array.isArray(s.voterUids) ? s.voterUids : [];
      return s.status === 'verified' && parts.length >= 2 && voters.length * 2 >= parts.length;
    });
    if (!unlockedSessions.length) {
      targetState.matchVoteTallies = [];
      return;
    }

    const tallies: Array<Record<string, unknown>> = [];
    for (const sess of unlockedSessions.slice(0, 6)) {
      const sid = String(sess.id || '');
      const parts = (Array.isArray(sess.participantIds) ? sess.participantIds : []) as string[];
      const fetches = parts.map(async (pid) => {
        try {
          const docRef = isMulti
            ? doc(db, 'teams', tid, 'matchVoteTallies', `${sid}__${pid}`)
            : doc(db, 'matchVoteTallies', `${sid}__${pid}`);
          const snap = await getDoc(docRef);
          quotaMonitor.recordReads('oneShot', 1);
          if (snap.exists()) {
            tallies.push({ id: snap.id, ...snap.data() });
          }
        } catch (err) {
          if (isQuotaExceededError(err)) {
            quotaMonitor.markQuotaExceeded(true);
            return;
          }
          const msg = err instanceof Error ? err.message : String(err);
          if (!msg.includes('Missing or insufficient permissions')) {
            console.warn('refreshMatchVoteTallies error:', msg);
          }
        }
      });
      await Promise.all(fetches);
    }
    targetState.matchVoteTallies = tallies;
    if (this.activeOnUpdate) this.activeOnUpdate();
  }

  /**
   * One-shot non-realtime fetch of Global Football Library articles (0 permanent listeners).
   */
  async refreshFootballLibrary(state?: BackendState): Promise<void> {
    const targetState = state || this.activeState;
    if (!targetState) return;
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;
    try {
      const q = isMulti
        ? this.activeIsCaptain
          ? query(collection(db, 'teams', tid, 'footballLibrary'), where('teamId', '==', tid), limit(60))
          : query(
              collection(db, 'teams', tid, 'footballLibrary'),
              where('teamId', '==', tid),
              where('published', '==', true),
              limit(60)
            )
        : this.activeIsCaptain
          ? query(collection(db, 'footballLibrary'), where('teamId', '==', TEAM_ID), limit(60))
          : query(
              collection(db, 'footballLibrary'),
              where('teamId', '==', TEAM_ID),
              where('published', '==', true),
              limit(60)
            );
      const snap = await getDocs(q);
      quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
      targetState.footballLibrary = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (this.activeOnUpdate) this.activeOnUpdate();
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaMonitor.markQuotaExceeded(true);
        if (this.activeOnError) this.activeOnError(QUOTA_EXCEEDED_ARABIC_MSG);
        return;
      }
      console.warn('refreshFootballLibrary error:', err instanceof Error ? err.message : String(err));
    }
  }

  subscribeTeamData(
    uid: string,
    isCaptain: boolean,
    state: BackendState,
    onUpdate: () => void,
    onError: (msg: string) => void,
    initialTab = 'fifa'
  ): void {
    this.stopListeners();
    this.activeUid = uid;
    this.activeIsCaptain = isCaptain;
    this.activeState = state;
    this.activeOnUpdate = onUpdate;
    this.activeOnError = onError;
    this.photosMap = {};
    this.reportsLastDoc = null;
    this.reportsHasMore = false;
    this.matchesLastDoc = null;
    this.matchesHasMore = false;
    this.evolutionLedgerLastDoc = null;
    this.evolutionLedgerHasMore = false;
    this.matchSessionsLastDoc = null;
    this.matchSessionsHasMore = false;
    this.readTtlCache.clear();

    const handleErr = (op: OperationType, path: string) => (err: unknown) => {
      this.handleListenerError(err, op, path, onError);
    };

    // Hydrate non-sensitive local cache ONLY if it belongs to the exact same UID & teamId
    const cached = this.loadTeamSnapshotCache(uid, this.activeTeamId);
    if (cached && cached.ownerUid === uid) {
      if (cached.settings && Object.keys(cached.settings).length && !Object.keys(state.settings || {}).length) {
        state.settings = { ...cached.settings };
      }
      if (Array.isArray(cached.players) && cached.players.length && !state.players.length) {
        state.players = cached.players;
      }
      if (cached.pitchSession && !state.pitchSession) {
        state.pitchSession = cached.pitchSession;
      }
    }

    if (this.isMultiMode()) {
      const tid = this.activeTeamId;
      // Multi-Team Core: ONLY 1 live listener (teams/{teamId}) + one-shot initial members & own private records
      this.coreUnsubs.push(
        onSnapshot(
          doc(db, 'teams', tid),
          (snap) => {
            quotaMonitor.recordReads('core', 1);
            quotaMonitor.markQuotaExceeded(false);
            if (snap.exists()) {
              const raw = snap.data();
              this.activeIsCaptain = String(raw.founderUid || '') === uid;
              const nextSettings = normalizeTeamDocToSettings(tid, raw);
              if (!this.activeIsCaptain) {
                delete nextSettings.inviteCode;
              }
              state.settings = nextSettings;
              // Sync activeTeams list entry
              this.activeTeams = this.activeTeams.map((t) =>
                t.id === tid ? ({ ...t, ...nextSettings } as unknown as MultiTeamMeta) : t
              );
              this.saveTeamSnapshotCache(state);
              onUpdate();
            }
          },
          handleErr(OperationType.GET, `teams/${tid}`)
        )
      );

      void this.refreshMultiMembers(state);
      void this.refreshMyPrivateRecords(state);
      this.setActiveTab(initialTab);
      return;
    }

    // ==================== SINGLE-TEAM LEGACY CORE LISTENERS ====================
    this.coreUnsubs.push(
      onSnapshot(
        doc(db, 'settings', 'team'),
        (snap) => {
          quotaMonitor.recordReads('core', 1);
          quotaMonitor.markQuotaExceeded(false);
          if (snap.exists()) {
            const nextSettings: Record<string, unknown> = { ...snap.data(), storageMode: 'single' };
            if (!this.activeIsCaptain) {
              delete nextSettings.inviteCode;
            }
            state.settings = nextSettings;
            this.saveTeamSnapshotCache(state);
            onUpdate();
          }
        },
        handleErr(OperationType.GET, 'settings/team')
      )
    );

    this.coreUnsubs.push(
      onSnapshot(
        query(collection(db, 'players'), where('teamId', '==', TEAM_ID), limit(100)),
        (snap) => {
          quotaMonitor.recordReads('core', Math.max(1, snap.docChanges().length || snap.size));
          quotaMonitor.markQuotaExceeded(false);
          state.players = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          this.mergePhotosIntoPlayers(state);
          this.saveTeamSnapshotCache(state);
          onUpdate();
        },
        handleErr(OperationType.LIST, 'players')
      )
    );

    this.coreUnsubs.push(
      onSnapshot(
        doc(db, 'playerPhotos', uid),
        (snap) => {
          quotaMonitor.recordReads('core', 1);
          if (snap.exists()) {
            const data = snap.data();
            this.photosMap[uid] = {
              dataUrl: sanitizeImageDataUrl(data.dataUrl, 250000),
              photoZoom: Number(data.photoZoom || 105),
              photoY: typeof data.photoY === 'number' ? data.photoY : 18,
            };
          } else {
            delete this.photosMap[uid];
          }
          this.mergePhotosIntoPlayers(state);
          onUpdate();
        },
        handleErr(OperationType.GET, `playerPhotos/${uid}`)
      )
    );

    this.setActiveTab(initialTab);
  }

  /**
   * Bounded, cost-safe one-shot loader for Home (#tab-team) action context.
   * Reuses existing paginated team-scoped queries (zero extra permanent onSnapshot listeners)
   * with a short per-(uid, teamId) cooldown so repeated tab switches don't waste Spark reads.
   */
  private async loadHomeActionContext(state: BackendState, force = false): Promise<void> {
    const uid = this.activeUid;
    const tid = this.isMultiMode() ? this.activeTeamId : TEAM_ID;
    if (!uid) return;
    const now = Date.now();
    const isFresh =
      !force &&
      this.homeContextCache &&
      this.homeContextCache.uid === uid &&
      this.homeContextCache.teamId === tid &&
      now - this.homeContextCache.loadedAtMs < 15000 &&
      Array.isArray(state.matchSessions) &&
      Array.isArray(state.reports);
    if (isFresh) return;

    this.homeContextCache = { teamId: tid, uid, loadedAtMs: now };
    const tasks: Array<Promise<unknown>> = [
      this.refreshMatchSessionsPage(state, false),
      this.refreshReportsPage(state, false),
    ];
    if (this.isMultiMode()) {
      tasks.push(this.refreshMyPrivateRecords(state));
    } else {
      const readinessQ = this.activeIsCaptain
        ? query(collection(db, 'readiness'), where('teamId', '==', TEAM_ID), limit(30))
        : query(collection(db, 'readiness'), where('ownerUid', '==', uid), limit(15));
      tasks.push(
        getDocs(readinessQ)
          .then((snap) => {
            quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
            state.readiness = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            if (this.activeOnUpdate) this.activeOnUpdate();
          })
          .catch((err) => {
            if (isQuotaExceededError(err)) quotaMonitor.markQuotaExceeded(true);
          })
      );
    }
    await Promise.allSettled(tasks);
  }

  /**
   * Deterministically waits for a tab's async data load (used by Home & Notification deep-links).
   */
  async ensureTabDataLoaded(tabId: string, timeoutMs = 4500): Promise<void> {
    const pending = this.tabReadyPromises[tabId];
    if (!pending) return;
    await Promise.race([
      pending.catch(() => undefined),
      new Promise<void>((resolve) => {
        setTimeout(resolve, timeoutMs);
      }),
    ]);
  }

  /**
   * Lazy Per-Tab Listener Manager:
   * In Multi-Team mode keeps permanent/live tab listeners strictly <= 3 total across the app
   * (live ONLY on team/tactics/ready attendance & tactics; everything else uses limit(20) one-shot pagination).
   */
  setActiveTab(tabId: string): void {
    const uid = this.activeUid;
    const state = this.activeState;
    const onUpdate = this.activeOnUpdate;
    const onError = this.activeOnError;
    if (!uid || !state || !onUpdate || !onError) return;
    if (this.activeTab === tabId && (this.tabUnsubs.length > 0 || this.isMultiMode())) return;

    this.stopTabListeners();
    this.activeTab = tabId;

    const isCaptain = this.activeIsCaptain;
    const handleErr = (op: OperationType, path: string) => (err: unknown) => {
      this.handleListenerError(err, op, path, onError);
    };

    if (this.isMultiMode()) {
      const tid = this.activeTeamId;

      const subMultiAttendanceAndPitch = (includeJoinRequests: boolean) => {
        this.tabUnsubs.push(
          onSnapshot(
            query(collection(db, 'teams', tid, 'attendance'), where('teamId', '==', tid), limit(15)),
            (snap) => {
              quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
              state.attendance = flattenConsolidatedAttendanceDocs(
                snap.docs.map((d) => ({ id: d.id, ...d.data() }))
              );
              onUpdate();
            },
            handleErr(OperationType.LIST, `teams/${tid}/attendance`)
          )
        );
        this.tabUnsubs.push(
          onSnapshot(
            doc(db, 'teams', tid, 'pitchSessions', 'current'),
            (snap) => {
              quotaMonitor.recordReads('tab', 1);
              if (snap.exists()) {
                state.pitchSession = { ...snap.data() };
                this.saveTeamSnapshotCache(state);
                onUpdate();
              }
            },
            handleErr(OperationType.GET, `teams/${tid}/pitchSessions/current`)
          )
        );
        if (includeJoinRequests && isCaptain && this.tabUnsubs.length < 3) {
          this.tabUnsubs.push(
            onSnapshot(
              query(collection(db, 'teams', tid, 'joinRequests'), where('status', '==', 'pending'), limit(20)),
              (snap) => {
                quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
                state.pendingPlayers = snap.docs.slice(0, MAX_PENDING_JOIN_REQUESTS).map((d) => ({ id: d.id, ...d.data() }));
                onUpdate();
              },
              handleErr(OperationType.LIST, `teams/${tid}/joinRequests`)
            )
          );
        }
      };

      const loadOneShotPitchPayments = async () => {
        try {
          const payQ = this.isTeamOrganizer(uid)
            ? query(collection(db, 'teams', tid, 'pitchPayments'), where('teamId', '==', tid), limit(40))
            : query(
                collection(db, 'teams', tid, 'pitchPayments'),
                where('teamId', '==', tid),
                where('ownerUid', '==', uid),
                limit(10)
              );
          const snap = await getDocs(payQ);
          quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
          state.pitchPayments = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          onUpdate();
        } catch (err) {
          if (isQuotaExceededError(err)) quotaMonitor.markQuotaExceeded(true);
        }
      };

      const loadOneShotSuggestionsAndMissions = async () => {
        const fetchWithFallback = async (colName: 'suggestions' | 'missionClaims') => {
          const colRef = collection(db, 'teams', tid, colName);
          try {
            return await getDocs(
              query(colRef, where('teamId', '==', tid), orderBy('createdAt', 'desc'), limit(PAGE_SIZE_LIST))
            );
          } catch (err) {
            if (String((err as { code?: string })?.code || '') === 'failed-precondition') {
              return await getDocs(query(colRef, where('teamId', '==', tid), limit(50)));
            }
            throw err;
          }
        };
        try {
          const [sSnap, mSnap] = await Promise.all([
            fetchWithFallback('suggestions'),
            fetchWithFallback('missionClaims'),
          ]);
          quotaMonitor.recordReads('oneShot', Math.max(1, sSnap.size) + Math.max(1, mSnap.size));
          state.suggestions = sSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
          state.missionClaims = mSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
          onUpdate();
        } catch (err) {
          if (isQuotaExceededError(err)) quotaMonitor.markQuotaExceeded(true);
        }
      };

      const loadOneShotMatchSessions = async () => {
        await this.refreshMatchSessionsPage(state, false);
      };

      const loadOneShotAdminData = async () => {
        try {
          if (isCaptain) {
            const [jrSnap, invSnap] = await Promise.all([
              getDocs(query(collection(db, 'teams', tid, 'joinRequests'), where('status', '==', 'pending'), limit(20))),
              getDocs(query(collection(db, 'inviteCodes'), where('teamId', '==', tid), limit(10))),
            ]);
            quotaMonitor.recordReads('oneShot', Math.max(1, jrSnap.size) + Math.max(1, invSnap.size));
            state.pendingPlayers = jrSnap.docs.slice(0, MAX_PENDING_JOIN_REQUESTS).map((d) => ({ id: d.id, ...d.data() }));
            state.inviteCodes = invSnap.docs
              .map((d) => ({ code: d.id, ...d.data() }))
              .sort((a, b) => Number((b as Record<string, unknown>).createdAtMs || 0) - Number((a as Record<string, unknown>).createdAtMs || 0));
            onUpdate();
          }
          await this.refreshMatchesPage(state, false);
          await this.refreshAdminRatings(state);
        } catch (err) {
          if (isQuotaExceededError(err)) quotaMonitor.markQuotaExceeded(true);
        }
      };

      switch (tabId) {
        case 'team': {
          subMultiAttendanceAndPitch(true);
          this.tabReadyPromises.team = Promise.allSettled([
            loadOneShotPitchPayments(),
            this.refreshMultiMembers(state),
            this.refreshEvolutionProfiles(state),
            this.loadHomeActionContext(state, false),
          ]).then(() => undefined);
          break;
        }
        case 'fifa': {
          this.tabReadyPromises.fifa = Promise.allSettled([
            this.refreshReportsPage(state, false),
            this.refreshPeerRatingStats(state),
            this.refreshAttendance(state),
            this.refreshAdminRatings(state),
            this.refreshMyPrivateRecords(state),
            loadOneShotMatchSessions(),
            this.refreshEvolutionProfiles(state),
            this.refreshMyEvolutionLedger(state),
          ]).then(() => undefined);
          break;
        }
        case 'live': {
          this.tabReadyPromises.live = Promise.allSettled([
            this.refreshReportsPage(state, false),
            loadOneShotMatchSessions(),
          ]).then(() => undefined);
          break;
        }
        case 'tactics': {
          this.tabUnsubs.push(
            onSnapshot(
              doc(db, 'teams', tid, 'tactics', 'current'),
              (snap) => {
                quotaMonitor.recordReads('tab', 1);
                if (snap.exists()) {
                  const d = snap.data();
                  state.tactics = {
                    formation: sanitizeFormation(d.formation),
                    slots: (d.slots && typeof d.slots === 'object' ? d.slots : {}) as Record<string, string>,
                    ...(d.publishedByUid ? { publishedByUid: String(d.publishedByUid) } : {}),
                    ...(d.publishedByName ? { publishedByName: String(d.publishedByName) } : {}),
                    ...(typeof d.publishedAtMs === 'number' ? { publishedAtMs: d.publishedAtMs } : {}),
                    ...(d.previousSnapshot && typeof d.previousSnapshot === 'object'
                      ? { previousSnapshot: d.previousSnapshot as TacticsSnapshotRecord }
                      : { previousSnapshot: null }),
                  };
                  onUpdate();
                }
              },
              handleErr(OperationType.GET, `teams/${tid}/tactics/current`)
            )
          );
          this.tabUnsubs.push(
            onSnapshot(
              query(collection(db, 'teams', tid, 'lineupVotes'), where('teamId', '==', tid), limit(100)),
              (snap) => {
                quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
                const votes: Record<string, string> = {};
                snap.docs.forEach((d) => {
                  const data = d.data();
                  if (data.vote === 'approve' || data.vote === 'swap') votes[d.id] = data.vote;
                });
                state.lineupVotes = votes;
                onUpdate();
              },
              handleErr(OperationType.LIST, `teams/${tid}/lineupVotes`)
            )
          );
          if (!state.players.length) void this.refreshMultiMembers(state);
          void this.refreshEvolutionProfiles(state);
          break;
        }
        case 'ready': {
          subMultiAttendanceAndPitch(false);
          this.tabReadyPromises.ready = Promise.allSettled([
            loadOneShotPitchPayments(),
            this.refreshMyPrivateRecords(state),
            this.refreshReportsPage(state, false),
          ]).then(() => undefined);
          break;
        }
        case 'stats': {
          void this.refreshMatchesPage(state, false);
          void this.refreshReportsPage(state, false);
          void this.refreshAdminRatings(state);
          void this.refreshPeerRatingStats(state);
          void this.refreshEvolutionProfiles(state);
          break;
        }
        case 'injuries': {
          void this.refreshMyPrivateRecords(state);
          break;
        }
        case 'social': {
          void loadOneShotSuggestionsAndMissions();
          break;
        }
        case 'library': {
          void this.refreshFootballLibrary(state);
          break;
        }
        case 'admin': {
          void loadOneShotAdminData();
          void loadOneShotSuggestionsAndMissions();
          break;
        }
        default:
          break;
      }

      quotaMonitor.setActiveListeners(this.getActiveListenerCount());
      return;
    }

    // ==================== SINGLE-TEAM LEGACY PER-TAB LISTENERS ====================
    const subReports = () => {
      this.tabUnsubs.push(
        onSnapshot(
          query(collection(db, 'reports'), where('teamId', '==', TEAM_ID), limit(100)),
          (snap) => {
            quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
            state.reports = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            onUpdate();
          },
          handleErr(OperationType.LIST, 'reports')
        )
      );
    };

    const subMatches = () => {
      this.tabUnsubs.push(
        onSnapshot(
          query(collection(db, 'matches'), where('teamId', '==', TEAM_ID), limit(60)),
          (snap) => {
            quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
            state.matches = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            onUpdate();
          },
          handleErr(OperationType.LIST, 'matches')
        )
      );
    };

    const subAdminRatings = () => {
      this.tabUnsubs.push(
        onSnapshot(
          query(collection(db, 'adminRatings'), where('teamId', '==', TEAM_ID), limit(100)),
          (snap) => {
            quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
            state.adminRatings = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            onUpdate();
          },
          handleErr(OperationType.LIST, 'adminRatings')
        )
      );
    };

    const subReadiness = () => {
      const readinessQuery = isCaptain
        ? query(collection(db, 'readiness'), where('teamId', '==', TEAM_ID), limit(100))
        : query(collection(db, 'readiness'), where('ownerUid', '==', uid), limit(100));
      this.tabUnsubs.push(
        onSnapshot(
          readinessQuery,
          (snap) => {
            quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
            state.readiness = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            onUpdate();
          },
          handleErr(OperationType.LIST, 'readiness')
        )
      );
    };

    const subInjuries = () => {
      const injuriesQuery = isCaptain
        ? query(collection(db, 'injuries'), where('teamId', '==', TEAM_ID), limit(100))
        : query(collection(db, 'injuries'), where('ownerUid', '==', uid), limit(100));
      this.tabUnsubs.push(
        onSnapshot(
          injuriesQuery,
          (snap) => {
            quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
            state.injuries = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            onUpdate();
          },
          handleErr(OperationType.LIST, 'injuries')
        )
      );
    };

    const subSuggestions = () => {
      this.tabUnsubs.push(
        onSnapshot(
          query(collection(db, 'suggestions'), where('teamId', '==', TEAM_ID), limit(60)),
          (snap) => {
            quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
            state.suggestions = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            onUpdate();
          },
          handleErr(OperationType.LIST, 'suggestions')
        )
      );
    };

    const subPitchHub = () => {
      this.tabUnsubs.push(
        onSnapshot(
          doc(db, 'pitchSessions', 'current'),
          (snap) => {
            quotaMonitor.recordReads('tab', 1);
            if (snap.exists()) {
              state.pitchSession = { ...snap.data() };
              this.saveTeamSnapshotCache(state);
              onUpdate();
            }
          },
          handleErr(OperationType.GET, 'pitchSessions/current')
        )
      );
      const payQuery = isCaptain
        ? query(collection(db, 'pitchPayments'), where('teamId', '==', TEAM_ID), limit(100))
        : query(collection(db, 'pitchPayments'), where('ownerUid', '==', uid), limit(100));
      void getDocs(payQuery)
        .then((snap) => {
          quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
          state.pitchPayments = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          onUpdate();
        })
        .catch(handleErr(OperationType.LIST, 'pitchPayments'));
    };

    const subMatchSessions = () => {
      this.tabUnsubs.push(
        onSnapshot(
          query(collection(db, 'matchSessions'), where('teamId', '==', TEAM_ID), limit(40)),
          (snap) => {
            quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
            state.matchSessions = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            onUpdate();
            void this.refreshMatchVoteTallies(state);
          },
          handleErr(OperationType.LIST, 'matchSessions')
        )
      );
    };

    const subMissionClaims = () => {
      this.tabUnsubs.push(
        onSnapshot(
          query(collection(db, 'missionClaims'), where('teamId', '==', TEAM_ID), limit(60)),
          (snap) => {
            quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
            state.missionClaims = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            onUpdate();
          },
          handleErr(OperationType.LIST, 'missionClaims')
        )
      );
    };

    const subAttendance = () => {
      this.tabUnsubs.push(
        onSnapshot(
          query(collection(db, 'attendance'), where('teamId', '==', TEAM_ID), limit(100)),
          (snap) => {
            quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
            state.attendance = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            onUpdate();
          },
          handleErr(OperationType.LIST, 'attendance')
        )
      );
    };

    const subPlayerPhotosTeam = () => {
      void getDocs(query(collection(db, 'playerPhotos'), where('teamId', '==', TEAM_ID), limit(100)))
        .then((snap) => {
          quotaMonitor.recordReads('oneShot', Math.max(1, snap.size));
          const nextMap: Record<string, { dataUrl: string; photoZoom: number; photoY: number }> = {
            ...this.photosMap,
          };
          snap.docs.forEach((d) => {
            const data = d.data();
            nextMap[d.id] = {
              dataUrl: sanitizeImageDataUrl(data.dataUrl, 250000),
              photoZoom: Number(data.photoZoom || 105),
              photoY: typeof data.photoY === 'number' ? data.photoY : 18,
            };
          });
          this.photosMap = nextMap;
          this.mergePhotosIntoPlayers(state);
          onUpdate();
        })
        .catch(handleErr(OperationType.LIST, 'playerPhotos'));
    };

    const subPendingJoinRequests = () => {
      if (!isCaptain) return;
      this.tabUnsubs.push(
        onSnapshot(
          query(collection(db, 'joinRequests'), where('status', '==', 'pending'), limit(MAX_PENDING_JOIN_REQUESTS)),
          (snap) => {
            quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
            state.pendingPlayers = snap.docs
              .slice(0, MAX_PENDING_JOIN_REQUESTS)
              .map((d) => ({ id: d.id, ...d.data() }));
            onUpdate();
          },
          handleErr(OperationType.LIST, 'joinRequests')
        )
      );
    };

    switch (tabId) {
      case 'team': {
        subAttendance();
        subPitchHub();
        subPlayerPhotosTeam();
        subPendingJoinRequests();
        this.tabReadyPromises.team = Promise.allSettled([
          this.refreshEvolutionProfiles(state),
          this.loadHomeActionContext(state, false),
        ]).then(() => undefined);
        break;
      }
      case 'fifa': {
        subReports();
        subMatchSessions();
        this.tabReadyPromises.fifa = Promise.allSettled([
          this.refreshPeerRatingStats(state),
          this.refreshAttendance(state),
          this.refreshAdminRatings(state),
          this.refreshEvolutionProfiles(state),
          this.refreshMyEvolutionLedger(state),
        ]).then(() => undefined);
        break;
      }
      case 'live': {
        subReports();
        subMatchSessions();
        this.tabReadyPromises.live = Promise.allSettled([
          this.refreshReportsPage(state, false),
          this.refreshMatchSessionsPage(state, false),
        ]).then(() => undefined);
        break;
      }
      case 'tactics': {
        this.tabUnsubs.push(
          onSnapshot(
            doc(db, 'tactics', 'current'),
            (snap) => {
              quotaMonitor.recordReads('tab', 1);
              if (snap.exists()) {
                const d = snap.data();
                state.tactics = {
                  formation: sanitizeFormation(d.formation),
                  slots: (d.slots && typeof d.slots === 'object' ? d.slots : {}) as Record<string, string>,
                  ...(d.publishedByUid ? { publishedByUid: String(d.publishedByUid) } : {}),
                  ...(d.publishedByName ? { publishedByName: String(d.publishedByName) } : {}),
                  ...(typeof d.publishedAtMs === 'number' ? { publishedAtMs: d.publishedAtMs } : {}),
                  ...(d.previousSnapshot && typeof d.previousSnapshot === 'object'
                    ? { previousSnapshot: d.previousSnapshot as TacticsSnapshotRecord }
                    : { previousSnapshot: null }),
                };
                onUpdate();
              }
            },
            handleErr(OperationType.GET, 'tactics/current')
          )
        );
        this.tabUnsubs.push(
          onSnapshot(
            query(collection(db, 'lineupVotes'), where('teamId', '==', TEAM_ID), limit(100)),
            (snap) => {
              quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
              const votes: Record<string, string> = {};
              snap.docs.forEach((d) => {
                const data = d.data();
                if (data.vote === 'approve' || data.vote === 'swap') {
                  votes[d.id] = data.vote;
                }
              });
              state.lineupVotes = votes;
              onUpdate();
            },
            handleErr(OperationType.LIST, 'lineupVotes')
          )
        );
        subPlayerPhotosTeam();
        break;
      }
      case 'ready': {
        subAttendance();
        subReadiness();
        subReports();
        subPitchHub();
        break;
      }
      case 'stats': {
        subMatches();
        subReports();
        subAdminRatings();
        void this.refreshPeerRatingStats(state);
        break;
      }
      case 'injuries': {
        subInjuries();
        break;
      }
      case 'social': {
        subSuggestions();
        subMissionClaims();
        break;
      }
      case 'library': {
        void this.refreshFootballLibrary(state);
        break;
      }
      case 'admin': {
        if (isCaptain) {
          this.tabUnsubs.push(
            onSnapshot(
              query(collection(db, 'joinRequests'), where('status', '==', 'pending'), limit(MAX_PENDING_JOIN_REQUESTS)),
              (snap) => {
                quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
                state.pendingPlayers = snap.docs
                  .slice(0, MAX_PENDING_JOIN_REQUESTS)
                  .map((d) => ({ id: d.id, ...d.data() }));
                onUpdate();
              },
              handleErr(OperationType.LIST, 'joinRequests')
            )
          );
          this.tabUnsubs.push(
            onSnapshot(
              query(collection(db, 'inviteCodes'), limit(50)),
              (snap) => {
                quotaMonitor.recordReads('tab', Math.max(1, snap.docChanges().length || snap.size));
                state.inviteCodes = snap.docs
                  .map((d) => ({ code: d.id, ...d.data() }))
                  .sort((a, b) => Number((b as Record<string, unknown>).createdAtMs || 0) - Number((a as Record<string, unknown>).createdAtMs || 0));
                onUpdate();
              },
              handleErr(OperationType.LIST, 'inviteCodes')
            )
          );
          subMatches();
          subReadiness();
          subInjuries();
          subAdminRatings();
          subSuggestions();
        }
        break;
      }
      default:
        break;
    }

    quotaMonitor.setActiveListeners(this.getActiveListenerCount());
  }

  async dispatchAction(
    action: string,
    payload: Record<string, unknown>,
    currentUser: Record<string, unknown>
  ): Promise<Record<string, unknown> | void> {
    const lang = getLang();
    const en = lang === 'en';
    const uid = this.activeUid || auth.currentUser?.uid;
    if (!uid) throw new Error(en ? 'Please sign in first' : 'يرجى تسجيل الدخول أولاً');
    const isMulti = this.isMultiMode();
    const tid = this.activeTeamId;

    switch (action) {
      case 'displayName': {
        const playerId = String(currentUser.id || uid);
        const check = sanitizePlayerDisplayName(payload.name, lang);
        if (!check.valid) {
          throw new Error(
            check.errorAr ||
              (en ? 'Enter your pitch display name (at least 2 characters)' : 'أدخل الاسم الظاهر في الملعب (حرفان على الأقل)')
          );
        }
        if (this.activeStorageMode === 'none') {
          await this.savePersonalCard(uid, { name: check.name }, currentUser);
          return { name: check.name };
        }
        try {
          if (isMulti) {
            await updateDoc(doc(db, 'teams', tid, 'members', playerId), {
              name: check.name,
              updatedAtMs: Date.now(),
              updatedAt: serverTimestamp(),
            });
            await this.refreshMultiMembers(undefined, true);
          } else {
            await updateDoc(doc(db, 'players', playerId), {
              name: check.name,
              updatedAt: serverTimestamp(),
            });
          }
          if (playerId === uid) {
            void this.mirrorPersonalCardBestEffort(uid, { name: check.name }, currentUser);
          }
        } catch (err) {
          this.handleWriteError(err, OperationType.UPDATE, isMulti ? `teams/${tid}/members/${playerId}` : `players/${playerId}`);
        }
        return { name: check.name };
      }

      case 'profile': {
        const playerId = String(currentUser.id || uid);
        const nameCheck = sanitizePlayerDisplayName(payload.name ?? currentUser.name, lang);
        const safeName = nameCheck.valid
          ? nameCheck.name
          : clampStr(currentUser.name, 80) || (en ? 'Player' : 'لاعب');

        // Direct UID personal card save when signed in without an active team
        if (this.activeStorageMode === 'none') {
          return await this.savePersonalCard(uid, { ...payload, name: safeName }, currentUser);
        }

        if (isMulti) {
          const cleanPhoto = 'photo' in payload
            ? sanitizeImageDataUrl(payload.photo, 250000)
            : sanitizeImageDataUrl(currentUser.photo, 250000);
          const updateData: Record<string, unknown> = {
            name: safeName,
            jersey: Math.round(clampNum(payload.jersey ?? currentUser.jersey, 0, 99, 10)),
            age: Math.round(clampNum(payload.age ?? currentUser.age, 10, 70, 18)),
            height: Math.round(clampNum(payload.height ?? currentUser.height, 100, 230, 175)),
            weight: Math.round(clampNum(payload.weight ?? currentUser.weight, 30, 160, 70)),
            foot: sanitizeFoot(payload.foot ?? currentUser.foot),
            primaryPos: sanitizePrimaryPos(payload.primaryPos ?? currentUser.primaryPos),
            secondaryPos: sanitizeSecondaryPos(payload.secondaryPos ?? currentUser.secondaryPos),
            photo: cleanPhoto,
            hasPhoto: Boolean(cleanPhoto),
            photoZoom: Math.round(clampNum(payload.photoZoom ?? currentUser.photoZoom, 90, 160, 105)),
            photoY: Math.round(clampNum(payload.photoY ?? currentUser.photoY, 0, 60, 18)),
            top3Strengths: clampStr(payload.top3Strengths ?? currentUser.top3Strengths, 200),
            weak3Points: clampStr(payload.weak3Points ?? currentUser.weak3Points, 200),
            seasonGoal: clampStr(payload.seasonGoal ?? currentUser.seasonGoal, 200),
            availableStatus: normalizeAppAvailableStatus(payload.availableStatus ?? currentUser.availableStatus),
            roleModelStarId: sanitizeStarId(payload.roleModelStarId ?? currentUser.roleModelStarId),
            updatedAtMs: Date.now(),
            updatedAt: serverTimestamp(),
          };
          if (payload.skills && typeof payload.skills === 'object') {
            updateData.skills = sanitizeSkills(payload.skills as Record<string, unknown>, 10);
          }
          const cleanStats6 = sanitizeStats6(payload.stats6);
          if (cleanStats6) updateData.stats6 = cleanStats6;
          if ('roleOverride' in payload) updateData.roleOverride = sanitizeRoleOverride(payload.roleOverride);
          if ('position6v6' in payload) updateData.position6v6 = sanitizePosition6v6(payload.position6v6);
          if ('tacticalRoleId' in payload) updateData.tacticalRoleId = sanitizeTacticalRoleId(payload.tacticalRoleId);

          const memberRef = doc(db, 'teams', tid, 'members', playerId);
          const evoRef = doc(db, 'teams', tid, 'evolutionProfiles', playerId);
          try {
            if (cleanStats6) {
              await runTransaction(db, async (tx) => {
                const [memSnap, evoSnap] = await Promise.all([tx.get(memberRef), tx.get(evoRef)]);
                const prevStats = memSnap.exists() ? (memSnap.data().stats6 as Record<string, unknown> | undefined) : undefined;
                const statsChanged =
                  !prevStats || STAT6_KEYS.some((k) => Number(prevStats[k]) !== cleanStats6[k]);
                tx.update(memberRef, stripForbiddenHealthFields(updateData));
                if (statsChanged && evoSnap.exists() && Number(evoSnap.data().spentAp || 0) > 0) {
                  tx.update(evoRef, {
                    spentAp: 0,
                    growthStats: createZeroGrowthStats(),
                    updatedAtMs: Date.now(),
                    updatedAt: serverTimestamp(),
                  });
                }
              });
              await this.refreshEvolutionProfiles();
            } else {
              await updateDoc(memberRef, stripForbiddenHealthFields(updateData));
            }
            await this.refreshMultiMembers(undefined, true);
            if (playerId === uid) {
              void this.mirrorPersonalCardBestEffort(uid, { ...payload, name: safeName }, currentUser);
            }
          } catch (err) {
            this.handleWriteError(err, OperationType.UPDATE, `teams/${tid}/members/${playerId}`);
          }
          return;
        }

        const ref = doc(db, 'players', playerId);
        const evoRef = doc(db, 'evolutionProfiles', playerId);
        const updateData: Record<string, unknown> = {
          name: safeName,
          jersey: Math.round(clampNum(payload.jersey ?? currentUser.jersey, 0, 99, 10)),
          age: Math.round(clampNum(payload.age ?? currentUser.age, 10, 70, 18)),
          height: Math.round(clampNum(payload.height ?? currentUser.height, 100, 230, 175)),
          weight: Math.round(clampNum(payload.weight ?? currentUser.weight, 30, 160, 70)),
          foot: sanitizeFoot(payload.foot ?? currentUser.foot),
          primaryPos: sanitizePrimaryPos(payload.primaryPos ?? currentUser.primaryPos),
          secondaryPos: sanitizeSecondaryPos(payload.secondaryPos ?? currentUser.secondaryPos),
          photoZoom: Math.round(clampNum(payload.photoZoom ?? currentUser.photoZoom, 90, 160, 105)),
          photoY: Math.round(clampNum(payload.photoY ?? currentUser.photoY, 0, 60, 18)),
          top3Strengths: clampStr(payload.top3Strengths ?? currentUser.top3Strengths, 200),
          weak3Points: clampStr(payload.weak3Points ?? currentUser.weak3Points, 200),
          seasonGoal: clampStr(payload.seasonGoal ?? currentUser.seasonGoal, 200),
          availability: clampStr(payload.availability ?? currentUser.availability, 120),
          availableStatus: normalizeAppAvailableStatus(payload.availableStatus ?? currentUser.availableStatus),
          roleModelStarId: sanitizeStarId(payload.roleModelStarId ?? currentUser.roleModelStarId),
          updatedAt: serverTimestamp(),
        };
        if (payload.skills && typeof payload.skills === 'object') {
          updateData.skills = sanitizeSkills(payload.skills as Record<string, unknown>, 10);
        }
        const cleanStats6 = sanitizeStats6(payload.stats6);
        if (cleanStats6) {
          updateData.stats6 = cleanStats6;
        }
        if ('roleOverride' in payload) {
          updateData.roleOverride = sanitizeRoleOverride(payload.roleOverride);
        }
        if ('position6v6' in payload) {
          updateData.position6v6 = sanitizePosition6v6(payload.position6v6);
        }
        if ('tacticalRoleId' in payload) {
          updateData.tacticalRoleId = sanitizeTacticalRoleId(payload.tacticalRoleId);
        }
        if ('photo' in payload) {
          const cleanPhoto = sanitizeImageDataUrl(payload.photo, 250000);
          updateData.hasPhoto = Boolean(cleanPhoto);
          const photoRef = doc(db, 'playerPhotos', playerId);
          try {
            await setDoc(photoRef, {
              teamId: TEAM_ID,
              playerId,
              ownerUid: String(currentUser.ownerUid || uid),
              dataUrl: cleanPhoto,
              photoZoom: updateData.photoZoom,
              photoY: updateData.photoY,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            this.handleWriteError(err, OperationType.WRITE, `playerPhotos/${playerId}`);
          }
        }
        try {
          if (cleanStats6) {
            await runTransaction(db, async (tx) => {
              const [pSnap, evoSnap] = await Promise.all([tx.get(ref), tx.get(evoRef)]);
              const prevStats = pSnap.exists() ? (pSnap.data().stats6 as Record<string, unknown> | undefined) : undefined;
              const statsChanged =
                !prevStats || STAT6_KEYS.some((k) => Number(prevStats[k]) !== cleanStats6[k]);
              tx.update(ref, updateData);
              if (statsChanged && evoSnap.exists() && Number(evoSnap.data().spentAp || 0) > 0) {
                tx.update(evoRef, {
                  spentAp: 0,
                  growthStats: createZeroGrowthStats(),
                  updatedAtMs: Date.now(),
                  updatedAt: serverTimestamp(),
                });
              }
            });
            await this.refreshEvolutionProfiles();
          } else {
            await updateDoc(ref, updateData);
          }
          if (playerId === uid) {
            void this.mirrorPersonalCardBestEffort(uid, { ...payload, name: safeName }, currentUser);
          }
        } catch (err) {
          this.handleWriteError(err, OperationType.UPDATE, `players/${playerId}`);
        }
        return;
      }

      case 'photo': {
        const playerId = String(currentUser.id || uid);
        const cleanPhoto = sanitizeImageDataUrl(payload.photo, 250000);
        const zoom = Math.round(clampNum(payload.photoZoom ?? currentUser.photoZoom, 90, 160, 105));
        const y = Math.round(clampNum(payload.photoY ?? currentUser.photoY, 0, 60, 18));
        if (this.activeStorageMode === 'none') {
          await this.savePersonalCard(uid, { photo: cleanPhoto, photoZoom: zoom, photoY: y }, currentUser);
          return;
        }
        if (isMulti) {
          try {
            await updateDoc(doc(db, 'teams', tid, 'members', playerId), {
              photo: cleanPhoto,
              hasPhoto: Boolean(cleanPhoto),
              photoZoom: zoom,
              photoY: y,
              updatedAtMs: Date.now(),
              updatedAt: serverTimestamp(),
            });
            await this.refreshMultiMembers();
          } catch (err) {
            this.handleWriteError(err, OperationType.UPDATE, `teams/${tid}/members/${playerId}`);
          }
          return;
        }
        const batch = writeBatch(db);
        batch.set(doc(db, 'playerPhotos', playerId), {
          teamId: TEAM_ID,
          playerId,
          ownerUid: String(currentUser.ownerUid || uid),
          dataUrl: cleanPhoto,
          photoZoom: zoom,
          photoY: y,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'players', playerId), {
          hasPhoto: Boolean(cleanPhoto),
          photoZoom: zoom,
          photoY: y,
          updatedAt: serverTimestamp(),
        });
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `playerPhotos/${playerId}`);
        }
        return;
      }

      case 'roleModel': {
        const playerId = String(currentUser.id || uid);
        const roleModelStarId = sanitizeStarId(payload.roleModelStarId);
        try {
          if (isMulti) {
            await updateDoc(doc(db, 'teams', tid, 'members', playerId), {
              roleModelStarId,
              updatedAtMs: Date.now(),
              updatedAt: serverTimestamp(),
            });
            await this.refreshMultiMembers();
          } else {
            await updateDoc(doc(db, 'players', playerId), {
              roleModelStarId,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, isMulti ? `teams/${tid}/members/${playerId}` : `players/${playerId}`);
        }
        return;
      }

      case 'addPlayer': {
        if (!this.activeIsCaptain) {
          throw new Error(en ? 'Adding roster players is restricted to the Captain' : 'إضافة لاعب للقائمة متاحة للكابتن فقط');
        }
        const id = String(payload.id || makeId('p')).replace(/[^a-zA-Z0-9_-]/g, '');
        if (isMulti) {
          const teamMeta = (this.activeState?.settings || {}) as Record<string, unknown>;
          const maxM = Math.max(6, Math.min(100, Number(teamMeta.maxMembersPerTeam || DEFAULT_MAX_MEMBERS_PER_TEAM)));
          const curM = Math.max(this.activeState?.players?.length || 0, Number(teamMeta.memberCount || 0));
          if (curM >= maxM) {
            throw new Error(
              en
                ? `This team is currently full (max ${maxM} players).`
                : `اكتمل عدد أعضاء الفريق حالياً (الحد الأقصى ${maxM} لاعباً).`
            );
          }
          const batch = writeBatch(db);
          batch.set(doc(db, 'teams', tid, 'members', id), {
            id,
            uid: id,
            ownerUid: '',
            teamId: tid,
            name: clampStr(payload.name, 80) || (en ? 'Player' : 'لاعب'),
            role: 'member',
            isOrganizer: false,
            jersey: Math.round(clampNum(payload.jersey, 0, 99, 7)),
            age: Math.round(clampNum(payload.age, 10, 70, 18)),
            height: 175,
            weight: 70,
            foot: sanitizeFoot(payload.foot),
            primaryPos: sanitizePrimaryPos(payload.primaryPos),
            secondaryPos: 'لا يوجد',
            photo: '',
            hasPhoto: false,
            photoZoom: 105,
            photoY: 18,
            skills: sanitizeSkills(payload.skills as Record<string, unknown> | undefined, 10),
            top3Strengths: '',
            weak3Points: '',
            seasonGoal: '',
            availableStatus: 'متاح',
            roleModelStarId: '',
            joinedAtMs: Date.now(),
            updatedAtMs: Date.now(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'teams', tid), {
            memberCount: increment(1),
            updatedAt: serverTimestamp(),
          });
          try {
            await batch.commit();
            await this.refreshMultiMembers();
          } catch (err) {
            this.handleWriteError(err, OperationType.CREATE, `teams/${tid}/members/${id}`);
          }
          return;
        }
        try {
          await setDoc(doc(db, 'players', id), {
            id,
            teamId: TEAM_ID,
            ownerUid: '',
            name: clampStr(payload.name, 80) || (en ? 'Player' : 'لاعب'),
            role: 'player',
            jersey: Math.round(clampNum(payload.jersey, 0, 99, 7)),
            age: Math.round(clampNum(payload.age, 10, 70, 18)),
            height: 175,
            weight: 70,
            foot: sanitizeFoot(payload.foot),
            primaryPos: sanitizePrimaryPos(payload.primaryPos),
            secondaryPos: 'لا يوجد',
            photoZoom: 105,
            photoY: 18,
            hasPhoto: false,
            skills: sanitizeSkills(payload.skills as Record<string, unknown> | undefined, 10),
            top3Strengths: '',
            weak3Points: '',
            seasonGoal: '',
            availability: '',
            availableStatus: 'available',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          this.handleWriteError(err, OperationType.CREATE, `players/${id}`);
        }
        return;
      }

      case 'approvePlayer': {
        if (!this.activeIsCaptain) {
          throw new Error(en ? 'Approving join requests is restricted to the Captain' : 'قبول طلبات الانضمام متاح للكابتن فقط');
        }
        const applicantUid = String(payload.uid || payload.id || '');
        if (!applicantUid) throw new Error(en ? 'Invalid request ID' : 'معرّف الطلب غير صالح');
        const cleanStats6 = sanitizeStats6(payload.stats6);
        const cleanRoleOverride = sanitizeRoleOverride(payload.roleOverride);
        const cleanReferredBy = sanitizeReferralCode(payload.referredBy);

        if (isMulti) {
          const teamMeta = (this.activeState?.settings || {}) as Record<string, unknown>;
          const maxM = Math.max(6, Math.min(100, Number(teamMeta.maxMembersPerTeam || DEFAULT_MAX_MEMBERS_PER_TEAM)));
          const curM = Math.max(this.activeState?.players?.length || 0, Number(teamMeta.memberCount || 0));
          if (curM >= maxM) {
            throw new Error(
              en
                ? `This team is currently full (max ${maxM} players).`
                : `اكتمل عدد أعضاء الفريق حالياً (الحد الأقصى ${maxM} لاعباً).`
            );
          }
          const batch = writeBatch(db);
          batch.update(doc(db, 'teams', tid, 'joinRequests', applicantUid), {
            status: 'approved',
            updatedAt: serverTimestamp(),
          });
          const newMemberDoc: Record<string, unknown> = {
            id: applicantUid,
            uid: applicantUid,
            ownerUid: applicantUid,
            teamId: tid,
            name: clampStr(payload.name, 80) || 'لاعب',
            role: 'member',
            isOrganizer: false,
            jersey: Math.round(clampNum(payload.jersey, 1, 99, 7)),
            age: 18,
            height: 175,
            weight: 70,
            foot: 'يمين',
            primaryPos: sanitizePrimaryPos(payload.primaryPos),
            secondaryPos: 'لا يوجد',
            photo: '',
            hasPhoto: false,
            photoZoom: 105,
            photoY: 18,
            skills: cleanStats6
              ? stats6ToLegacySkills(cleanStats6)
              : sanitizeSkills({
                  speed: 7,
                  shooting: 6,
                  passing: 7,
                  dribbling: 6,
                  defending: 6,
                  stamina: 7,
                  vision: 6,
                  teamwork: 7,
                  control: 7,
                  positioning: 6,
                }),
            top3Strengths: '',
            weak3Points: '',
            seasonGoal: '',
            availableStatus: 'متاح',
            roleModelStarId: '',
            joinedAtMs: Date.now(),
            updatedAtMs: Date.now(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (cleanStats6) newMemberDoc.stats6 = cleanStats6;
          if (cleanRoleOverride) newMemberDoc.roleOverride = cleanRoleOverride;
          batch.set(doc(db, 'teams', tid, 'members', applicantUid), newMemberDoc);
          batch.update(doc(db, 'teams', tid), {
            memberCount: increment(1),
            updatedAt: serverTimestamp(),
          });
          try {
            await batch.commit();
            await this.refreshMultiMembers();
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `teams/${tid}/joinRequests/${applicantUid}`);
          }
          return;
        }

        const batch = writeBatch(db);
        batch.update(doc(db, 'joinRequests', applicantUid), {
          status: 'approved',
          updatedAt: serverTimestamp(),
        });
        const newPlayerDoc: Record<string, unknown> = {
          id: applicantUid,
          teamId: TEAM_ID,
          ownerUid: applicantUid,
          name: clampStr(payload.name, 80) || 'لاعب',
          role: 'player',
          jersey: Math.round(clampNum(payload.jersey, 1, 99, 7)),
          age: 18,
          height: 175,
          weight: 70,
          foot: 'يمين',
          primaryPos: sanitizePrimaryPos(payload.primaryPos),
          secondaryPos: 'لا يوجد',
          photoZoom: 105,
          photoY: 18,
          hasPhoto: false,
          skills: cleanStats6
            ? stats6ToLegacySkills(cleanStats6)
            : sanitizeSkills({
                speed: 7,
                shooting: 6,
                passing: 7,
                dribbling: 6,
                defending: 6,
                stamina: 7,
                vision: 6,
                teamwork: 7,
                control: 7,
                positioning: 6,
              }),
          top3Strengths: '',
          weak3Points: '',
          seasonGoal: '',
          availability: '',
          availableStatus: 'available',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (cleanStats6) newPlayerDoc.stats6 = cleanStats6;
        if (cleanRoleOverride) newPlayerDoc.roleOverride = cleanRoleOverride;
        if (cleanReferredBy) newPlayerDoc.referredBy = cleanReferredBy;
        batch.set(doc(db, 'players', applicantUid), newPlayerDoc);
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `joinRequests/${applicantUid}`);
        }
        return;
      }

      case 'rejectPlayer': {
        if (!this.activeIsCaptain) {
          throw new Error(en ? 'Rejecting join requests is restricted to the Captain' : 'رفض طلبات الانضمام متاح للكابتن فقط');
        }
        const applicantUid = String(payload.id || payload.uid || '');
        if (!applicantUid) return;
        try {
          if (isMulti) {
            await updateDoc(doc(db, 'teams', tid, 'joinRequests', applicantUid), {
              status: 'rejected',
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(doc(db, 'joinRequests', applicantUid), {
              status: 'rejected',
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          this.handleWriteError(err, OperationType.UPDATE, isMulti ? `teams/${tid}/joinRequests/${applicantUid}` : `joinRequests/${applicantUid}`);
        }
        return;
      }

      case 'attendance': {
        const playerId = String(currentUser.id || uid).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100) || uid;
        const dateStr = sanitizeDateStr(payload.date);
        const typeStr = clampStr(payload.type || 'مباراة', 40) || 'مباراة';
        const status = normalizeAttendanceStatus(payload.status);
        const cleanPlayerName = clampStr(payload.playerName || currentUser.name, 80) || 'لاعب';

        if (isMulti) {
          const matchKey = buildAttendanceMatchKey(dateStr, typeStr);
          const attDocRef = doc(db, 'teams', tid, 'attendance', matchKey);
          try {
            await runTransaction(db, async (tx) => {
              const snap = await tx.get(attDocRef);
              const prevData = snap.exists() ? snap.data() : {};
              const prevResponses =
                prevData.responses && typeof prevData.responses === 'object'
                  ? { ...(prevData.responses as Record<string, unknown>) }
                  : {};
              prevResponses[playerId] = {
                uid: playerId,
                playerName: cleanPlayerName,
                status,
                updatedAtMs: Date.now(),
              };
              tx.set(attDocRef, {
                matchKey,
                teamId: tid,
                date: dateStr,
                type: typeStr,
                responses: prevResponses,
                updatedAtMs: Date.now(),
                updatedAt: serverTimestamp(),
              });
            });
          } catch (err) {
            this.handleWriteError(err, OperationType.WRITE, `teams/${tid}/attendance/${matchKey}`);
          }
          return;
        }

        const id = `${dateStr}__${playerId}`;
        const attRef = doc(db, 'attendance', id);
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(attRef);
            const createdAtVal = snap.exists() && snap.data().createdAt
              ? snap.data().createdAt
              : serverTimestamp();
            tx.set(attRef, {
              teamId: TEAM_ID,
              playerId,
              ownerUid: uid,
              playerName: cleanPlayerName,
              date: dateStr,
              type: typeStr,
              status,
              createdAt: createdAtVal,
              updatedAt: serverTimestamp(),
            });
          });
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, `attendance/${id}`);
        }
        return;
      }

      case 'readiness': {
        const rawClientId = String(payload.clientId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        const id = rawClientId || makeId('rd');
        try {
          if (isMulti) {
            await setDoc(doc(db, 'teams', tid, 'members', uid, 'private', id), {
              kind: 'readiness',
              uid,
              teamId: tid,
              date: sanitizeDateStr(payload.date),
              sleep: Math.round(clampNum(payload.sleep, 1, 10, 8)),
              fatigue: Math.round(clampNum(payload.fatigue, 1, 10, 8)),
              mood: Math.round(clampNum(payload.mood, 1, 10, 8)),
              updatedAtMs: Date.now(),
              createdAt: serverTimestamp(),
            });
            await this.refreshMyPrivateRecords();
          } else {
            await setDoc(doc(db, 'readiness', id), {
              teamId: TEAM_ID,
              playerId: String(currentUser.id || uid),
              ownerUid: uid,
              date: sanitizeDateStr(payload.date),
              sleep: Math.round(clampNum(payload.sleep, 1, 10, 8)),
              fatigue: Math.round(clampNum(payload.fatigue, 1, 10, 8)),
              mood: Math.round(clampNum(payload.mood, 1, 10, 8)),
              createdAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, isMulti ? `teams/${tid}/members/${uid}/private/${id}` : `readiness/${id}`);
        }
        return;
      }

      case 'injury': {
        const rawClientId = String(payload.clientId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        const id = rawClientId || makeId('inj');
        const severity =
          payload.severity === 'متوسطة' || payload.severity === 'شديدة'
            ? payload.severity
            : 'خفيفة';
        if (isMulti) {
          const batch = writeBatch(db);
          batch.set(doc(db, 'teams', tid, 'members', uid, 'private', id), {
            kind: 'injury',
            uid,
            teamId: tid,
            type: clampStr(payload.type, 80) || 'التواء الكاحل',
            location: clampStr(payload.location, 100) || 'القدم',
            severity,
            date: sanitizeDateStr(payload.date),
            expectedReturn: sanitizeDateStr(payload.expectedReturn),
            updatedAtMs: Date.now(),
            createdAt: serverTimestamp(),
          });
          batch.update(doc(db, 'teams', tid, 'members', String(currentUser.id || uid)), {
            availableStatus: 'غير متاح',
            updatedAtMs: Date.now(),
            updatedAt: serverTimestamp(),
          });
          try {
            await batch.commit();
            await this.refreshMyPrivateRecords();
            await this.refreshMultiMembers();
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `teams/${tid}/members/${uid}/private/${id}`);
          }
          return;
        }
        const batch = writeBatch(db);
        batch.set(doc(db, 'injuries', id), {
          teamId: TEAM_ID,
          playerId: String(currentUser.id || uid),
          ownerUid: uid,
          type: clampStr(payload.type, 80) || 'التواء الكاحل',
          location: clampStr(payload.location, 100) || 'القدم',
          severity,
          date: sanitizeDateStr(payload.date),
          expectedReturn: sanitizeDateStr(payload.expectedReturn),
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'players', String(currentUser.id || uid)), {
          availableStatus: 'unavailable',
          updatedAt: serverTimestamp(),
        });
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `injuries/${id}`);
        }
        return;
      }

      case 'recoverAvailable': {
        const playerId = String(currentUser.id || uid);
        try {
          if (isMulti) {
            await updateDoc(doc(db, 'teams', tid, 'members', playerId), {
              availableStatus: 'متاح',
              updatedAtMs: Date.now(),
              updatedAt: serverTimestamp(),
            });
            await this.refreshMultiMembers();
          } else {
            await updateDoc(doc(db, 'players', playerId), {
              availableStatus: 'available',
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          this.handleWriteError(err, OperationType.UPDATE, isMulti ? `teams/${tid}/members/${playerId}` : `players/${playerId}`);
        }
        return;
      }

      case 'match': {
        if (!this.isTeamOrganizer(uid)) {
          throw new Error(
            en
              ? 'Recording official match results is restricted to the Founder and organizers'
              : 'تسجيل نتيجة المباراة الرسمية متاح لمؤسس الفريق والمنظّمين فقط'
          );
        }
        const rawMatchClientId = String(payload.clientId || payload.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        const id = rawMatchClientId || makeId('m');
        const ourScore = Math.round(clampNum(payload.ourScore, 0, 99, 0));
        const oppScore = Math.round(clampNum(payload.oppScore, 0, 99, 0));
        const matchRef = isMulti ? doc(db, 'teams', tid, 'matches', id) : doc(db, 'matches', id);
        try {
          await setDoc(matchRef, {
            teamId: tid,
            date: sanitizeDateStr(payload.date),
            opponent: clampStr(payload.opponent, 80) || (en ? 'Opponent' : 'خصم'),
            ourScore,
            oppScore,
            result: ourScore > oppScore ? 'فوز' : ourScore < oppScore ? 'خسارة' : 'تعادل',
            createdBy: uid,
            createdAt: serverTimestamp(),
          });
          if (isMulti) await this.refreshMatchesPage(undefined, false);
        } catch (err) {
          this.handleWriteError(err, OperationType.CREATE, isMulti ? `teams/${tid}/matches/${id}` : `matches/${id}`);
        }
        return;
      }

      case 'report': {
        const nowMs = Date.now();
        const playerId = String(currentUser.id || uid).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || uid;
        const playerName = clampStr(payload.playerName || currentUser.name, 80) || (en ? 'Player' : 'لاعب');
        const opponent = clampStr(payload.opponent, 80) || (en ? 'Opponent' : 'خصم');
        const goalsNum = Number(payload.goals ?? 0);
        const assistsNum = Number(payload.assists ?? 0);
        const minutesNum = Number(payload.minutes ?? 50);

        const initialCheck = evaluateReportSubmissionGuard(
          {
            goals: goalsNum,
            assists: assistsNum,
            minutes: minutesNum,
            goalsConceded: payload.goalsConceded,
            nowMs,
          },
          lang
        );
        if (!initialCheck.allowed) {
          throw new Error(initialCheck.errorAr || (en ? 'Invalid report data' : 'بيانات التقرير غير صالحة'));
        }

        const sid = String(payload.matchSessionId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        const rawReportClientId = String(payload.clientId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        const id = sid ? buildEvolutionLedgerId(sid, playerId) : (rawReportClientId || makeId('rep'));
        const throttleRef = isMulti ? doc(db, 'teams', tid, 'reportThrottle', uid) : doc(db, 'reportThrottle', uid);
        const reportRef = isMulti ? doc(db, 'teams', tid, 'reports', id) : doc(db, 'reports', id);
        const sessionRef = sid
          ? isMulti
            ? doc(db, 'teams', tid, 'matchSessions', sid)
            : doc(db, 'matchSessions', sid)
          : null;
        const roleAtMatch = sanitizeRoleAtMatch(
          payload.roleAtMatch || currentUser.position6v6 || currentUser.primaryPos
        );

        try {
          await runTransaction(db, async (tx) => {
            const thSnap = await tx.get(throttleRef);
            const existingRepSnap = sid ? await tx.get(reportRef) : null;
            const sessSnap = sessionRef ? await tx.get(sessionRef) : null;

            if (sid && existingRepSnap?.exists()) {
              throw new Error(
                en
                  ? 'You have already submitted a report for this official match.'
                  : 'لقد قمت بتسجيل تقرير لهذه المباراة الرسمية مسبقاً.'
              );
            }

            let linkedSession: Record<string, unknown> | null = null;
            if (sid) {
              if (!sessSnap || !sessSnap.exists()) {
                throw new Error(
                  en ? 'The selected match session was not found.' : 'جلسة المباراة المختارة غير موجودة.'
                );
              }
              linkedSession = sessSnap.data() as Record<string, unknown>;
              if (String(linkedSession.status || '') !== 'verified') {
                throw new Error(
                  en
                    ? 'The match session must be verified before linking a report to it.'
                    : 'يجب أن تكون جلسة المباراة موثّقة قبل ربط التقرير بها.'
                );
              }
              const participants = Array.isArray(linkedSession.participantIds)
                ? (linkedSession.participantIds as unknown[]).map((x) => String(x))
                : [];
              if (!participants.includes(playerId)) {
                throw new Error(
                  en
                    ? 'Your name is not listed among participants in this official match.'
                    : 'اسمك غير مدرج ضمن المشاركين في هذه المباراة الرسمية.'
                );
              }
            }

            let lastMs = 0;
            if (thSnap.exists()) {
              const d = thSnap.data();
              const tsMillis =
                d.updatedAt && typeof d.updatedAt.toMillis === 'function'
                  ? Number(d.updatedAt.toMillis())
                  : Number(d.lastReportAtMs || 0);
              lastMs = Math.max(tsMillis, Number(d.lastReportAtMs || 0));
            }
            const txCheck = evaluateReportSubmissionGuard(
              {
                goals: goalsNum,
                assists: assistsNum,
                minutes: minutesNum,
                goalsConceded: linkedSession ? linkedSession.oppScore : payload.goalsConceded,
                lastReportAtMs: lastMs,
                nowMs,
              },
              lang
            );
            if (!txCheck.allowed) {
              const mins = Math.ceil(REPORT_COOLDOWN_MS / 60000);
              throw new Error(
                txCheck.errorAr ||
                  (en
                    ? `XP Protection: wait ${mins} minutes between reports.`
                    : `حماية نقاط الخبرة: انتظر ${mins} دقيقة بين التقارير.`)
              );
            }

            const finalGoals = Math.min(MAX_GOALS_PER_MATCH, txCheck.sanitized.goals);
            const finalAssists = Math.min(MAX_ASSISTS_PER_MATCH, txCheck.sanitized.assists);
            if (linkedSession) {
              const ourScore = Math.max(0, Math.floor(Number(linkedSession.ourScore || 0)));
              if (finalGoals > ourScore) {
                throw new Error(
                  en
                    ? `Your goals (${finalGoals}) cannot exceed team goals (${ourScore}) in this match.`
                    : `عدد أهدافك (${finalGoals}) لا يمكن أن يتجاوز أهداف الفريق (${ourScore}) في هذه المباراة.`
                );
              }
              if (finalAssists > ourScore) {
                throw new Error(
                  en
                    ? `Your assists (${finalAssists}) cannot exceed team goals (${ourScore}).`
                    : `عدد تمريراتك الحاسمة (${finalAssists}) لا يمكن أن يتجاوز أهداف الفريق (${ourScore}).`
                );
              }
            }

            const reportDoc: Record<string, unknown> = {
              teamId: tid,
              playerId,
              ownerUid: uid,
              playerName,
              opponent: linkedSession ? clampStr(linkedSession.opponent || opponent, 80) || opponent : opponent,
              goals: finalGoals,
              assists: finalAssists,
              minutes: txCheck.sanitized.minutes,
              interceptions: Math.round(clampNum(payload.interceptions, 0, 60, 0)),
              turnovers: Math.round(clampNum(payload.turnovers, 0, 60, 0)),
              rating: Math.round(clampNum(payload.rating, 1, 10, 8)),
              rpe: Math.round(clampNum(payload.rpe, 1, 10, 7)),
              bestMoment: clampStr(payload.bestMoment, 200),
              worstMoment: clampStr(payload.worstMoment, 200),
              motmVote: clampStr(payload.motmVote, 128),
              pitchMode: sanitizePitchMode(linkedSession ? linkedSession.pitchMode : payload.pitchMode),
              matchResult: sanitizeMatchResult(linkedSession ? linkedSession.result : payload.matchResult),
              goalsConceded: linkedSession
                ? Math.min(MAX_CONCEDED_PER_MATCH, Math.max(0, Math.floor(Number(linkedSession.oppScore || 0))))
                : Math.min(MAX_CONCEDED_PER_MATCH, txCheck.sanitized.goalsConceded),
              confirmedByUids: [],
              verified: false,
              createdAtMs: nowMs,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            if (sid) reportDoc.matchSessionId = sid;
            if (roleAtMatch) reportDoc.roleAtMatch = roleAtMatch;

            tx.set(throttleRef, {
              uid,
              teamId: tid,
              lastReportAtMs: nowMs,
              updatedAt: serverTimestamp(),
            });
            tx.set(reportRef, reportDoc);
          });
          this.homeContextCache = null;
          if (isMulti) await this.refreshReportsPage(undefined, false);
        } catch (err) {
          if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
            throw err;
          }
          this.handleWriteError(err, OperationType.CREATE, isMulti ? `teams/${tid}/reports/${id}` : `reports/${id}`);
        }
        return;
      }

      case 'confirmReport': {
        const reportId = String(payload.reportId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        if (!reportId) throw new Error(en ? 'Invalid report ID' : 'معرّف التقرير غير صالح');
        const repRef = isMulti ? doc(db, 'teams', tid, 'reports', reportId) : doc(db, 'reports', reportId);
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(repRef);
            if (!snap.exists()) {
              throw new Error(en ? 'Report not found' : 'لم يتم العثور على التقرير');
            }
            const data = snap.data();
            const check = applyReportConfirmation(
              {
                ownerUid: String(data.ownerUid || ''),
                playerId: String(data.playerId || ''),
                confirmedByUids: Array.isArray(data.confirmedByUids) ? (data.confirmedByUids as string[]) : [],
              },
              uid,
              lang
            );
            if (!check.ok) {
              throw new Error(check.errorAr || (en ? 'Cannot verify this report' : 'لا يمكنك توثيق هذا التقرير'));
            }
            if (check.alreadyConfirmed) return;
            tx.update(repRef, {
              confirmedByUids: check.confirmedByUids,
              verified: true,
              updatedAt: serverTimestamp(),
            });
          });
          this.homeContextCache = null;
          if (isMulti) await this.refreshReportsPage(undefined, false);
        } catch (err) {
          if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
            throw err;
          }
          this.handleWriteError(err, OperationType.UPDATE, isMulti ? `teams/${tid}/reports/${reportId}` : `reports/${reportId}`);
        }
        return;
      }

      case 'deleteReport': {
        const reportId = String(payload.reportId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 160);
        if (!reportId) throw new Error(en ? 'Invalid report ID' : 'معرّف التقرير غير صالح');
        const repRef = isMulti ? doc(db, 'teams', tid, 'reports', reportId) : doc(db, 'reports', reportId);
        const nowMs = Date.now();
        try {
          await runTransaction(db, async (tx) => {
            const repSnap = await tx.get(repRef);
            if (!repSnap.exists()) throw new Error(en ? 'Report not found' : 'التقرير غير موجود');
            const rep = repSnap.data();
            const sid = String(rep.matchSessionId || '').trim();
            const pid = String(rep.playerId || '').trim();
            if (sid && pid) {
              const ledgerId = buildEvolutionLedgerId(sid, pid);
              const ledgerRef = isMulti
                ? doc(db, 'teams', tid, 'evolutionLedger', ledgerId)
                : doc(db, 'evolutionLedger', ledgerId);
              const evoRef = isMulti
                ? doc(db, 'teams', tid, 'evolutionProfiles', pid)
                : doc(db, 'evolutionProfiles', pid);
              const memberRef = isMulti ? doc(db, 'teams', tid, 'members', pid) : doc(db, 'players', pid);
              const [ledgerSnap, evoSnap, memberSnap] = await Promise.all([
                tx.get(ledgerRef),
                tx.get(evoRef),
                tx.get(memberRef),
              ]);
              if (ledgerSnap.exists() && ledgerSnap.data().status === 'active') {
                const revokedXp = Math.max(0, Math.floor(Number(ledgerSnap.data().xpAwarded || 0)));
                tx.update(ledgerRef, { status: 'revoked', updatedAt: serverTimestamp() });
                if (evoSnap.exists()) {
                  const baseStats6: Stats6 =
                    (memberSnap.exists() && sanitizeStats6(memberSnap.data().stats6)) || {
                      PAC: 60, SHO: 60, PAS: 60, DRI: 60, DEF: 60, PHY: 60,
                    };
                  const currentEvo = normalizeEvolutionProfile(evoSnap.data() as Partial<EvolutionProfile>, pid);
                  const { nextProfile } = applyRevocationToProfile(currentEvo, baseStats6, revokedXp, nowMs);
                  tx.update(evoRef, {
                    xpRevoked: nextProfile.xpRevoked,
                    spentAp: nextProfile.spentAp,
                    growthStats: nextProfile.growthStats,
                    verifiedMatchesCount: nextProfile.verifiedMatchesCount,
                    lastRevokedLedgerId: ledgerId,
                    updatedAtMs: nowMs,
                    updatedAt: serverTimestamp(),
                  });
                }
              }
            }
            tx.delete(repRef);
          });
          if (isMulti) await this.refreshReportsPage(undefined, false);
          await this.refreshEvolutionProfiles();
          await this.refreshMyEvolutionLedger();
        } catch (err) {
          if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
            throw err;
          }
          this.handleWriteError(err, OperationType.DELETE, isMulti ? `teams/${tid}/reports/${reportId}` : `reports/${reportId}`);
        }
        return;
      }

      case 'claimEvolutionXp': {
        const matchSessionId = String(payload.matchSessionId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        if (!matchSessionId) throw new Error(en ? 'Invalid match session ID' : 'معرّف جلسة المباراة غير صالح');
        const playerId = String(currentUser.id || uid);
        if (playerId !== uid) {
          throw new Error(
            en
              ? 'Players can only claim evolution XP for their own account.'
              : 'يمكن للاعب استلام نقاط التطور لحسابه الشخصي فقط.'
          );
        }
        const ledgerId = buildEvolutionLedgerId(matchSessionId, playerId);
        const nowMs = Date.now();

        const reportRef = isMulti ? doc(db, 'teams', tid, 'reports', ledgerId) : doc(db, 'reports', ledgerId);
        const sessionRef = isMulti
          ? doc(db, 'teams', tid, 'matchSessions', matchSessionId)
          : doc(db, 'matchSessions', matchSessionId);
        const memberRef = isMulti ? doc(db, 'teams', tid, 'members', playerId) : doc(db, 'players', playerId);
        const evoRef = isMulti
          ? doc(db, 'teams', tid, 'evolutionProfiles', playerId)
          : doc(db, 'evolutionProfiles', playerId);
        const ledgerRef = isMulti
          ? doc(db, 'teams', tid, 'evolutionLedger', ledgerId)
          : doc(db, 'evolutionLedger', ledgerId);

        let awarded = 0;
        try {
          await runTransaction(db, async (tx) => {
            const [repSnap, sessSnap, memSnap, evoSnap, ledSnap] = await Promise.all([
              tx.get(reportRef),
              tx.get(sessionRef),
              tx.get(memberRef),
              tx.get(evoRef),
              tx.get(ledgerRef),
            ]);
            if (ledSnap.exists()) {
              throw new Error(
                en ? 'XP has already been claimed for this match.' : 'تم استلام XP لهذه المباراة مسبقاً.'
              );
            }
            if (!repSnap.exists() || repSnap.data().verified !== true) {
              throw new Error(
                en ? 'The match report must be verified first.' : 'يجب أن يكون تقرير المباراة موثّقاً أولاً.'
              );
            }
            if (!sessSnap.exists() || sessSnap.data().status !== 'verified') {
              throw new Error(
                en ? 'The linked match session is not verified.' : 'جلسة المباراة المرتبطة غير موثّقة.'
              );
            }
            const rep = repSnap.data();
            const sess = sessSnap.data();
            const mem = memSnap.exists() ? memSnap.data() : currentUser;
            const calc = computeDeterministicEvoScoreAndXp({
              roleAtMatch: String(rep.roleAtMatch || ''),
              primaryPos: String(mem.primaryPos || currentUser.primaryPos || ''),
              position6v6: String(mem.position6v6 || ''),
              pitchMode: String(sess.pitchMode || '6v6'),
              matchResult: String(sess.result || 'تعادل'),
              goals: Number(rep.goals || 0),
              assists: Number(rep.assists || 0),
              interceptions: Number(rep.interceptions || 0),
              turnovers: Number(rep.turnovers || 0),
              minutes: Number(rep.minutes || 50),
              goalsConceded: Number(sess.oppScore || 0),
            });
            awarded = calc.xpAwarded;

            tx.set(ledgerRef, {
              id: ledgerId,
              playerId,
              ownerUid: uid,
              teamId: tid,
              matchSessionId,
              reportId: ledgerId,
              roleAtMatch: calc.roleEvaluated,
              pitchMode: calc.pitchMode,
              matchResult: calc.matchResult,
              scoreTenths: calc.scoreTenths,
              matchScore: calc.matchScore,
              xpAwarded: calc.xpAwarded,
              status: 'active',
              createdAtMs: nowMs,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            if (!evoSnap.exists()) {
              tx.set(evoRef, {
                playerId,
                ownerUid: uid,
                teamId: tid,
                schemaVersion: EVO_SCHEMA_VERSION,
                xpEarned: calc.xpAwarded,
                xpRevoked: 0,
                spentAp: 0,
                growthStats: createZeroGrowthStats(),
                respecCount: 0,
                lastRespecAt: null,
                lastClaimAt: serverTimestamp(),
                lastRespecAtMs: null,
                lastClaimAtMs: nowMs,
                lastClaimLedgerId: ledgerId,
                verifiedMatchesCount: 1,
                updatedAtMs: nowMs,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } else {
              const prev = normalizeEvolutionProfile(evoSnap.data() as Partial<EvolutionProfile>, playerId);
              tx.update(evoRef, {
                xpEarned: prev.xpEarned + calc.xpAwarded,
                verifiedMatchesCount: prev.verifiedMatchesCount + 1,
                lastClaimAt: serverTimestamp(),
                lastClaimAtMs: nowMs,
                lastClaimLedgerId: ledgerId,
                updatedAtMs: nowMs,
                updatedAt: serverTimestamp(),
              });
            }
          });
          await this.refreshEvolutionProfiles();
          await this.refreshMyEvolutionLedger();
        } catch (err) {
          if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
            throw err;
          }
          this.handleWriteError(err, OperationType.WRITE, isMulti ? `teams/${tid}/evolutionLedger/${ledgerId}` : `evolutionLedger/${ledgerId}`);
        }
        return { xpAwarded: awarded, ledgerId };
      }

      case 'saveEvolutionGrowth': {
        const playerId = String(currentUser.id || uid);
        if (playerId !== uid) {
          throw new Error(
            en
              ? 'Players can only upgrade their own card.'
              : 'يمكن للاعب تطوير بطاقته الشخصية فقط.'
          );
        }
        const proposed = payload.growthStats as Partial<Stats6> | undefined;
        const memberRef = isMulti ? doc(db, 'teams', tid, 'members', playerId) : doc(db, 'players', playerId);
        const evoRef = isMulti
          ? doc(db, 'teams', tid, 'evolutionProfiles', playerId)
          : doc(db, 'evolutionProfiles', playerId);
        const nowMs = Date.now();

        try {
          await runTransaction(db, async (tx) => {
            const [memSnap, evoSnap] = await Promise.all([tx.get(memberRef), tx.get(evoRef)]);
            if (!memSnap.exists()) throw new Error(en ? 'Player profile not found.' : 'ملف اللاعب غير موجود.');
            const baseStats6 = sanitizeStats6(memSnap.data().stats6);
            if (!baseStats6) {
              throw new Error(
                en
                  ? 'Save your base card (360 pts) first before spending AP.'
                  : 'احفظ بطاقتك الأساسية (360 نقطة) أولاً قبل صرف نقاط التطور.'
              );
            }
            if (!evoSnap.exists()) {
              throw new Error(en ? 'You have not earned any AP yet.' : 'لم تكسب نقاط تطور (AP) بعد.');
            }
            const prev = normalizeEvolutionProfile(evoSnap.data() as Partial<EvolutionProfile>, playerId);
            const check = validateEvolutionAllocation(baseStats6, proposed, prev.xpEarned, prev.xpRevoked, lang);
            if (!check.valid) {
              throw new Error(check.errors[0] || (en ? 'Invalid AP allocation.' : 'توزيع نقاط التطور غير صالح.'));
            }
            for (const k of STAT6_KEYS) {
              if (check.sanitizedGrowth[k] < prev.growthStats[k]) {
                throw new Error(
                  en
                    ? 'To lower a saved attribute, use the Respec button.'
                    : 'لخفض مهارة تم حفظها مسبقاً، استخدم زر إعادة التوزيع (Respec).'
                );
              }
            }
            tx.update(evoRef, {
              spentAp: check.requiredAp,
              growthStats: check.sanitizedGrowth,
              updatedAtMs: nowMs,
              updatedAt: serverTimestamp(),
            });
          });
          await this.refreshEvolutionProfiles();
        } catch (err) {
          if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
            throw err;
          }
          this.handleWriteError(err, OperationType.UPDATE, isMulti ? `teams/${tid}/evolutionProfiles/${playerId}` : `evolutionProfiles/${playerId}`);
        }
        return;
      }

      case 'respecEvolution': {
        const playerId = String(currentUser.id || uid);
        if (playerId !== uid) {
          throw new Error(
            en ? 'Players can only respec their own points.' : 'يمكن للاعب إعادة توزيع نقاطه الشخصية فقط.'
          );
        }
        const evoRef = isMulti
          ? doc(db, 'teams', tid, 'evolutionProfiles', playerId)
          : doc(db, 'evolutionProfiles', playerId);
        const nowMs = Date.now();
        try {
          await runTransaction(db, async (tx) => {
            const evoSnap = await tx.get(evoRef);
            if (!evoSnap.exists()) {
              throw new Error(
                en ? 'No evolution points to respec.' : 'لا توجد نقاط تطور لإعادة توزيعها.'
              );
            }
            const prev = normalizeEvolutionProfile(evoSnap.data() as Partial<EvolutionProfile>, playerId);
            const check = canRespecEvolution(prev, nowMs, lang);
            if (!check.allowed) throw new Error(check.reasonAr);
            tx.update(evoRef, {
              spentAp: 0,
              growthStats: createZeroGrowthStats(),
              respecCount: prev.respecCount + 1,
              lastRespecAt: serverTimestamp(),
              lastRespecAtMs: nowMs,
              updatedAtMs: nowMs,
              updatedAt: serverTimestamp(),
            });
          });
          await this.refreshEvolutionProfiles();
        } catch (err) {
          if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
            throw err;
          }
          this.handleWriteError(err, OperationType.UPDATE, isMulti ? `teams/${tid}/evolutionProfiles/${playerId}` : `evolutionProfiles/${playerId}`);
        }
        return;
      }

      case 'peerRating': {
        const targetId = String(payload.targetId || '').replace(/[^a-zA-Z0-9_-]/g, '');
        const score = Math.round(clampNum(payload.score, 1, 10, 7));
        if (!targetId) throw new Error(en ? 'Select a player to rate' : 'اختر لاعباً للتقييم');
        if (targetId === uid || targetId === String(currentUser.id || '')) {
          throw new Error(en ? 'You cannot rate yourself' : 'لا يمكنك تقييم نفسك');
        }
        const ballotId = `${targetId}__${uid}`;
        const ballotRef = isMulti ? doc(db, 'teams', tid, 'peerRatings', ballotId) : doc(db, 'peerRatings', ballotId);
        const statRef = isMulti ? doc(db, 'teams', tid, 'peerRatingStats', targetId) : doc(db, 'peerRatingStats', targetId);

        let existingBallot;
        try {
          existingBallot = await getDoc(ballotRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, isMulti ? `teams/${tid}/peerRatings/${ballotId}` : `peerRatings/${ballotId}`);
        }

        const batch = writeBatch(db);
        if (!existingBallot.exists()) {
          batch.set(ballotRef, {
            targetId,
            raterUid: uid,
            score,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(
            statRef,
            {
              teamId: tid,
              targetId,
              count: increment(1),
              totalScore: increment(score),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } else {
          const oldScore = Number(existingBallot.data().score || 0);
          const delta = score - oldScore;
          batch.update(ballotRef, {
            score,
            updatedAt: serverTimestamp(),
          });
          batch.update(statRef, {
            totalScore: increment(delta),
            updatedAt: serverTimestamp(),
          });
        }

        try {
          await batch.commit();
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, isMulti ? `teams/${tid}/peerRatings/${ballotId}` : `peerRatings/${ballotId}`);
        }
        return;
      }

      case 'adminRating': {
        if (!this.activeIsCaptain) {
          throw new Error(
            en ? 'Official Captain rating is restricted to the team founder' : 'تقييم الكابتن الرسمي متاح لمؤسس الفريق فقط'
          );
        }
        const targetId = String(payload.targetId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        const score = Math.round(clampNum(payload.score, 1, 10, 7));
        if (!targetId) {
          throw new Error(en ? 'Select a player to record Captain rating' : 'اختر لاعباً لتسجيل تقييم الكابتن');
        }
        const arRef = isMulti ? doc(db, 'teams', tid, 'adminRatings', targetId) : doc(db, 'adminRatings', targetId);
        try {
          await setDoc(arRef, {
            teamId: tid,
            targetId,
            score,
            updatedAt: serverTimestamp(),
          });
          if (isMulti) await this.refreshAdminRatings();
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, isMulti ? `teams/${tid}/adminRatings/${targetId}` : `adminRatings/${targetId}`);
        }
        return;
      }

      case 'suggestion': {
        const text = clampStr(payload.text, 500);
        if (!text) return;
        const id = makeId('sugg');
        const suggRef = isMulti ? doc(db, 'teams', tid, 'suggestions', id) : doc(db, 'suggestions', id);
        try {
          await setDoc(suggRef, {
            teamId: tid,
            text,
            createdAt: serverTimestamp(),
          });
          if (isMulti && this.activeState) {
            this.activeState.suggestions.unshift({ id, teamId: tid, text, createdAtMs: Date.now() });
            if (this.activeOnUpdate) this.activeOnUpdate();
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, isMulti ? `teams/${tid}/suggestions/${id}` : `suggestions/${id}`);
        }
        return;
      }

      case 'tactics': {
        const curSettings = (this.activeState?.settings || {}) as Record<string, unknown>;
        const orgUids = Array.isArray(curSettings.organizerUids)
          ? (curSettings.organizerUids as string[])
          : [];
        const lineupPerm =
          curSettings.lineupPublishMode === 'organizers' || curSettings.lineupPermission === 'organizers'
            ? 'organizers'
            : 'all';
        const canPublish =
          this.activeIsCaptain ||
          lineupPerm === 'all' ||
          orgUids.includes(uid);
        if (!canPublish) {
          throw new Error(
            en
              ? 'Publishing the official lineup is currently restricted to the founder and organizers'
              : 'نشر التشكيلة الرسمية مقتصر حالياً على منشئ الفريق ومنظّمي التشكيلة'
          );
        }
        const rawSlots = (payload.slots && typeof payload.slots === 'object'
          ? payload.slots
          : {}) as Record<string, unknown>;
        const slots: Record<string, string> = {};
        for (const [k, v] of Object.entries(rawSlots).slice(0, 20)) {
          if (typeof v === 'string' && v.trim()) {
            slots[k.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)] = v
              .replace(/[^a-zA-Z0-9_-]/g, '')
              .slice(0, 128);
          }
        }
        const nextFormation = sanitizeFormation(payload.formation);
        const pubByName = clampStr(payload.publishedByName || currentUser.name || (en ? 'Player' : 'لاعب'), 80) || (en ? 'Player' : 'لاعب');
        const pubAtMs = Date.now();
        const tacticsRef = isMulti ? doc(db, 'teams', tid, 'tactics', 'current') : doc(db, 'tactics', 'current');
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(tacticsRef);
            let prevSnapshot: TacticsSnapshotRecord | null = null;
            if (snap.exists()) {
              const cur = snap.data();
              prevSnapshot = {
                formation: sanitizeFormation(cur.formation),
                slots: (cur.slots && typeof cur.slots === 'object' ? cur.slots : {}) as Record<string, string>,
                ...(cur.publishedByUid ? { publishedByUid: String(cur.publishedByUid) } : {}),
                ...(cur.publishedByName ? { publishedByName: String(cur.publishedByName) } : {}),
                ...(typeof cur.publishedAtMs === 'number' ? { publishedAtMs: cur.publishedAtMs } : {}),
              };
            }
            tx.set(tacticsRef, {
              teamId: tid,
              formation: nextFormation,
              slots,
              publishedByUid: uid,
              publishedByName: pubByName,
              publishedAtMs: pubAtMs,
              ...(prevSnapshot ? { previousSnapshot: prevSnapshot } : {}),
              updatedAt: serverTimestamp(),
            });
          });
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, isMulti ? `teams/${tid}/tactics/current` : 'tactics/current');
        }
        return;
      }

      case 'undoTactics': {
        const curSettings = (this.activeState?.settings || {}) as Record<string, unknown>;
        const orgUids = Array.isArray(curSettings.organizerUids)
          ? (curSettings.organizerUids as string[])
          : [];
        const lineupPerm =
          curSettings.lineupPublishMode === 'organizers' || curSettings.lineupPermission === 'organizers'
            ? 'organizers'
            : 'all';
        const canPublish =
          this.activeIsCaptain ||
          lineupPerm === 'all' ||
          orgUids.includes(uid);
        if (!canPublish) {
          throw new Error(
            en
              ? 'Undoing lineup publish is restricted to the founder and organizers'
              : 'التراجع عن نشر التشكيلة متاح لمنشئ الفريق والمنظّمين فقط'
          );
        }
        const tacticsRef = isMulti ? doc(db, 'teams', tid, 'tactics', 'current') : doc(db, 'tactics', 'current');
        try {
          let restored: TacticsSnapshotRecord | null = null;
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(tacticsRef);
            if (!snap.exists()) {
              throw new Error(en ? 'No previous lineup found to restore' : 'لا توجد تشكيلة سابقة للتراجع إليها');
            }
            const prev = snap.data().previousSnapshot as TacticsSnapshotRecord | undefined;
            if (!prev || typeof prev !== 'object') {
              throw new Error(en ? 'No saved previous snapshot to undo' : 'لا توجد نسخة سابقة محفوظة للتراجع');
            }
            restored = {
              formation: sanitizeFormation(prev.formation),
              slots: (prev.slots && typeof prev.slots === 'object' ? prev.slots : {}) as Record<string, string>,
              ...(prev.publishedByUid ? { publishedByUid: String(prev.publishedByUid) } : {}),
              ...(prev.publishedByName ? { publishedByName: String(prev.publishedByName) } : {}),
              ...(typeof prev.publishedAtMs === 'number' ? { publishedAtMs: prev.publishedAtMs } : {}),
            };
            tx.set(tacticsRef, {
              teamId: tid,
              ...restored,
              previousSnapshot: null,
              updatedAt: serverTimestamp(),
            });
          });
          return restored ? { tactics: restored } : undefined;
        } catch (err) {
          if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
            throw err;
          }
          this.handleWriteError(err, OperationType.WRITE, isMulti ? `teams/${tid}/tactics/current` : 'tactics/current');
        }
        return;
      }

      case 'voteLineup': {
        const vote = payload.vote === 'swap' ? 'swap' : 'approve';
        const voteRef = isMulti ? doc(db, 'teams', tid, 'lineupVotes', uid) : doc(db, 'lineupVotes', uid);
        try {
          await setDoc(voteRef, {
            teamId: tid,
            uid,
            vote,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, isMulti ? `teams/${tid}/lineupVotes/${uid}` : `lineupVotes/${uid}`);
        }
        return;
      }

      case 'leaveTeam': {
        if (this.activeIsCaptain) {
          throw new Error(
            en
              ? 'The team founder cannot leave directly — transfer leadership to another member first or delete the team.'
              : 'منشئ الفريق لا يمكنه المغادرة مباشرة — انقل القيادة لعضو آخر أولاً أو استخدم حذف الفريق.'
          );
        }
        if (isMulti) {
          const remainingIds = this.activeTeams.map((t) => t.id).filter((id) => id !== tid);
          const batch = writeBatch(db);
          batch.delete(doc(db, 'teams', tid, 'members', uid));
          batch.delete(doc(db, 'teams', tid, 'joinRequests', uid));
          batch.update(doc(db, 'teams', tid), {
            memberCount: increment(-1),
            organizerUids: arrayRemove(uid),
            updatedAt: serverTimestamp(),
          });
          batch.set(
            doc(db, 'users', uid),
            {
              uid,
              teamIds: arrayRemove(tid),
              activeTeamId: remainingIds[0] || '',
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          try {
            await batch.commit();
            this.activeTeams = this.activeTeams.filter((t) => t.id !== tid);
          } catch (err) {
            this.handleWriteError(err, OperationType.DELETE, `teams/${tid}/members/${uid}`);
          }
          return;
        }
        const batch = writeBatch(db);
        batch.delete(doc(db, 'players', uid));
        batch.delete(doc(db, 'playerPhotos', uid));
        batch.delete(doc(db, 'joinRequests', uid));
        try {
          await batch.commit();
        } catch (err) {
          this.handleWriteError(err, OperationType.DELETE, `players/${uid}`);
        }
        return;
      }

      case 'settings': {
        const curSettings = (this.activeState?.settings || {}) as Record<string, unknown>;
        const orgUids = Array.isArray(curSettings.organizerUids)
          ? (curSettings.organizerUids as string[])
          : [];
        const isDesignatedOrganizer = !this.activeIsCaptain && orgUids.includes(uid);

        if (!this.activeIsCaptain && !isDesignatedOrganizer) {
          throw new Error(
            en
              ? 'Editing team settings and identity is restricted to the Founder and organizers'
              : 'تعديل إعدادات وهوية الفريق متاح لمؤسس الفريق والمنظّمين فقط'
          );
        }

        const fallbackTeam = en ? '6-a-Side Squad' : 'فريق السداسي';
        const fallbackCurr = en ? 'SAR' : 'ريال';
        const teamName = clampStr(payload.teamName || curSettings.teamName || fallbackTeam, 80) || fallbackTeam;
        const lineupPublishMode = sanitizeLineupPublishMode(payload.lineupPublishMode ?? payload.lineupPermission);
        const defaultCurrency = clampStr(payload.defaultCurrency || curSettings.defaultCurrency || fallbackCurr, 20) || fallbackCurr;
        const defaultPitchCost = Math.round(clampNum(payload.defaultPitchCost ?? curSettings.defaultPitchCost, 0, 100000, 0) * 10) / 10;

        if (isMulti) {
          const logoCheck = sanitizeTeamLogo50Kb(payload.logo !== undefined ? payload.logo : curSettings.logo, lang);
          if (!logoCheck.ok) {
            throw new Error(logoCheck.errorAr || (en ? 'Team logo exceeds 50 KB' : 'حجم شعار الفريق يتجاوز 50 كيلوبايت'));
          }
          const logo = logoCheck.dataUrl;

          if (isDesignatedOrganizer) {
            try {
              await updateDoc(doc(db, 'teams', tid), {
                teamName,
                logo,
                defaultCurrency,
                defaultPitchCost,
                lineupPublishMode,
                updatedAtMs: Date.now(),
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              this.handleWriteError(err, OperationType.UPDATE, `teams/${tid}`);
            }
            return;
          }

          const appName = clampStr(payload.appName || curSettings.appName || 'ميدان 6v6', 60) || 'ميدان 6v6';
          const primaryColor = sanitizeHexColor(payload.primaryColor || curSettings.primaryColor, ROYAL_PRIMARY);
          const secondaryColor = sanitizeHexColor(payload.secondaryColor || curSettings.secondaryColor, ROYAL_SECONDARY);
          const inviteCode =
            sanitizeInviteCode(payload.inviteCode || curSettings.inviteCode) || generateSecureInviteCode(12);
          const memberShareCode =
            sanitizeInviteCode(payload.memberShareCode || curSettings.memberShareCode) ||
            generateSecureInviteCode(12);
          const joinMode = sanitizeJoinMode(
            payload.joinMode !== undefined
              ? payload.joinMode
              : payload.requireApproval === false
                ? 'instant'
                : 'approval'
          );
          const requireApproval = joinMode === 'approval';
          const lockSkills = Boolean(payload.lockSkills);
          const maxMembersPerTeam = Math.round(
            clampNum(payload.maxMembersPerTeam ?? curSettings.maxMembersPerTeam, 6, 100, DEFAULT_MAX_MEMBERS_PER_TEAM)
          );
          const founderUid = String(curSettings.founderUid || curSettings.creatorUid || uid).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || uid;
          const rawOrgUids = Array.isArray(payload.organizerUids) ? payload.organizerUids : orgUids;
          const cleanOrgUids = Array.from(
            new Set(
              [...rawOrgUids.map((x) => String(x || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128))]
                .filter((x) => Boolean(x) && x !== founderUid)
            )
          ).slice(0, 30);

          const authCtx = { isFirebaseMode: true, isCaptainSession: true };
          const mainInvRec = createSmartInvitationRecord(
            {
              teamId: tid,
              customCode: inviteCode,
              teamName,
              appName,
              primaryColor,
              joinMode,
              requireApproval,
              isMemberShareCode: false,
              usageType: 'multi',
              maxUses: 20,
              durationDays: 7,
            },
            authCtx
          );
          const shareInvRec = createSmartInvitationRecord(
            {
              teamId: tid,
              customCode: memberShareCode,
              teamName,
              appName,
              primaryColor,
              joinMode: 'approval',
              requireApproval: true,
              isMemberShareCode: true,
              usageType: 'multi',
              maxUses: 100,
              durationDays: 90,
            },
            authCtx
          );

          const batch = writeBatch(db);
          batch.update(doc(db, 'teams', tid), {
            appName,
            teamName,
            primaryColor,
            secondaryColor,
            logo,
            inviteCode,
            memberShareCode,
            joinMode,
            lineupPublishMode,
            lockSkills,
            maxMembersPerTeam,
            organizerUids: cleanOrgUids,
            defaultCurrency,
            defaultPitchCost,
            updatedAtMs: Date.now(),
            updatedAt: serverTimestamp(),
          });
          batch.set(
            doc(db, 'inviteCodes', inviteCode),
            {
              code: inviteCode,
              active: true,
              joinMode,
              requireApproval,
              isMemberShareCode: false,
              teamId: tid,
              teamName,
              appName,
              primaryColor,
              usageType: mainInvRec.usageType,
              maxUses: mainInvRec.maxUses,
              usedCount: 0,
              durationDays: mainInvRec.durationDays,
              createdAtMs: mainInvRec.createdAtMs,
              expiresAtMs: mainInvRec.expiresAtMs,
              status: 'active',
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          batch.set(
            doc(db, 'inviteCodes', memberShareCode),
            {
              code: memberShareCode,
              active: true,
              joinMode: 'approval',
              requireApproval: true,
              isMemberShareCode: true,
              teamId: tid,
              teamName,
              appName,
              primaryColor,
              usageType: shareInvRec.usageType,
              maxUses: shareInvRec.maxUses,
              usedCount: 0,
              durationDays: shareInvRec.durationDays,
              createdAtMs: shareInvRec.createdAtMs,
              expiresAtMs: shareInvRec.expiresAtMs,
              status: 'active',
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          try {
            await batch.commit();
          } catch (err) {
            this.handleWriteError(err, OperationType.WRITE, `teams/${tid}`);
          }
          return;
        }

        // Single-Team Legacy Settings
        const logo = sanitizeImageDataUrl(payload.logo !== undefined ? payload.logo : curSettings.logo, 180000);
        if (isDesignatedOrganizer) {
          try {
            await updateDoc(doc(db, 'settings', 'team'), {
              teamName,
              logo,
              defaultCurrency,
              defaultPitchCost,
              lineupPermission: lineupPublishMode,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            this.handleWriteError(err, OperationType.UPDATE, 'settings/team');
          }
          return;
        }

        const appName = clampStr(payload.appName || curSettings.appName || 'ميدان 6v6', 60) || 'ميدان 6v6';
        const primaryColor = sanitizeHexColor(payload.primaryColor || curSettings.primaryColor, ROYAL_PRIMARY);
        const secondaryColor = sanitizeHexColor(payload.secondaryColor || curSettings.secondaryColor, ROYAL_SECONDARY);
        const inviteCode =
          sanitizeInviteCode(payload.inviteCode || curSettings.inviteCode) || generateSecureInviteCode(12);
        const memberShareCode =
          sanitizeInviteCode(payload.memberShareCode || curSettings.memberShareCode) ||
          generateSecureInviteCode(12);
        const requireApproval = payload.requireApproval !== false;
        const lockSkills = Boolean(payload.lockSkills);
        const creatorUid = String(curSettings.creatorUid || uid).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || uid;
        const rawOrgUids = Array.isArray(payload.organizerUids) ? payload.organizerUids : orgUids;
        const cleanOrgUids = Array.from(
          new Set(
            [creatorUid, ...rawOrgUids.map((x) => String(x || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128))]
              .filter(Boolean)
          )
        ).slice(0, 30);

        const authCtx = { isFirebaseMode: true, isCaptainSession: true };
        const mainInvRec = createSmartInvitationRecord(
          {
            customCode: inviteCode,
            teamName,
            appName,
            primaryColor,
            requireApproval,
            isMemberShareCode: false,
            usageType: 'multi',
            maxUses: 20,
            durationDays: 7,
          },
          authCtx
        );
        const shareInvRec = createSmartInvitationRecord(
          {
            customCode: memberShareCode,
            teamName,
            appName,
            primaryColor,
            requireApproval: true,
            isMemberShareCode: true,
            usageType: 'multi',
            maxUses: 100,
            durationDays: 90,
          },
          authCtx
        );

        const batch = writeBatch(db);
        batch.set(doc(db, 'settings', 'team'), {
          teamId: TEAM_ID,
          appName,
          teamName,
          primaryColor,
          secondaryColor,
          logo,
          inviteCode,
          memberShareCode,
          requireApproval,
          lockSkills,
          themeVersion: 'royal_v2',
          creatorUid,
          organizerUids: cleanOrgUids,
          lineupPermission: lineupPublishMode,
          defaultCurrency,
          defaultPitchCost,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'publicMeta', 'branding'), {
          appName,
          teamName,
          primaryColor,
          secondaryColor,
          logo,
          updatedAt: serverTimestamp(),
        });
        batch.set(
          doc(db, 'inviteCodes', inviteCode),
          {
            code: inviteCode,
            active: true,
            requireApproval,
            isMemberShareCode: false,
            teamId: TEAM_ID,
            teamName,
            appName,
            primaryColor,
            usageType: mainInvRec.usageType,
            maxUses: mainInvRec.maxUses,
            usedCount: 0,
            durationDays: mainInvRec.durationDays,
            createdAtMs: mainInvRec.createdAtMs,
            expiresAtMs: mainInvRec.expiresAtMs,
            status: 'active',
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        batch.set(
          doc(db, 'inviteCodes', memberShareCode),
          {
            code: memberShareCode,
            active: true,
            requireApproval: true,
            isMemberShareCode: true,
            teamId: TEAM_ID,
            teamName,
            appName,
            primaryColor,
            usageType: shareInvRec.usageType,
            maxUses: shareInvRec.maxUses,
            usedCount: 0,
            durationDays: shareInvRec.durationDays,
            createdAtMs: shareInvRec.createdAtMs,
            expiresAtMs: shareInvRec.expiresAtMs,
            status: 'active',
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        try {
          await batch.commit();
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, 'settings/team');
        }
        return;
      }

      case 'createSmartInvite':
      case 'rotateInviteCode': {
        if (!this.activeIsCaptain) {
          throw new Error(
            en
              ? 'Creating and rotating team invites is restricted to the team founder'
              : 'إنشاء وتدوير دعوات الفريق متاح لمؤسس الفريق فقط'
          );
        }
        const currSettings = (this.activeState?.settings || {}) as Record<string, unknown>;
        const isMemberShareCode = payload.isMemberShareCode === true;
        const teamJoinMode = sanitizeJoinMode(
          currSettings.joinMode ?? (currSettings.requireApproval === false ? 'instant' : 'approval')
        );
        const requireApproval = isMemberShareCode
          ? true
          : typeof payload.requireApproval === 'boolean'
            ? payload.requireApproval
            : teamJoinMode === 'approval';
        const joinMode = requireApproval ? 'approval' : 'instant';
        const fallbackTeam = en ? '6-a-Side Squad' : 'فريق السداسي';
        const fallbackApp = en ? 'MAYDAN 6v6' : 'ميدان 6v6';
        const teamName = clampStr(payload.teamName || currSettings.teamName || fallbackTeam, 80) || fallbackTeam;
        const appName = clampStr(payload.appName || currSettings.appName || fallbackApp, 60) || fallbackApp;
        const primaryColor = sanitizeHexColor(payload.primaryColor || currSettings.primaryColor, ROYAL_PRIMARY);

        const smartRec = createSmartInvitationRecord(
          {
            teamId: tid,
            teamName,
            appName,
            primaryColor,
            joinMode,
            requireApproval,
            isMemberShareCode,
            usageType: typeof payload.usageType === 'string' ? payload.usageType : undefined,
            maxUses:
              typeof payload.maxUses === 'number' || typeof payload.maxUses === 'string'
                ? payload.maxUses
                : undefined,
            durationDays:
              typeof payload.durationDays === 'number' || typeof payload.durationDays === 'string'
                ? payload.durationDays
                : undefined,
          },
          { isFirebaseMode: true, isCaptainSession: this.activeIsCaptain },
          lang
        );

        const newCode = smartRec.code;
        const prevCode =
          payload.revokePrevious && payload.prevInviteCode
            ? sanitizeInviteCode(payload.prevInviteCode)
            : '';

        const batch = writeBatch(db);
        const teamMetaRef = isMulti ? doc(db, 'teams', tid) : doc(db, 'settings', 'team');
        if (isMemberShareCode) {
          batch.update(teamMetaRef, {
            memberShareCode: newCode,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.update(teamMetaRef, {
            inviteCode: newCode,
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(db, 'inviteCodes', newCode), {
          code: newCode,
          active: true,
          joinMode,
          requireApproval: smartRec.requireApproval,
          isMemberShareCode: Boolean(smartRec.isMemberShareCode),
          teamId: tid,
          teamName: smartRec.teamName,
          appName: smartRec.appName,
          primaryColor: smartRec.primaryColor,
          usageType: smartRec.usageType,
          maxUses: smartRec.maxUses,
          usedCount: 0,
          durationDays: smartRec.durationDays,
          createdAtMs: smartRec.createdAtMs,
          expiresAtMs: smartRec.expiresAtMs,
          status: 'active',
          updatedAt: serverTimestamp(),
        });
        const adminLogRef = isMulti
          ? doc(db, 'teams', tid, 'inviteAdminLogs', newCode)
          : doc(db, 'inviteAdminLogs', newCode);
        batch.set(adminLogRef, {
          code: newCode,
          createdBy: uid,
          createdAtMs: smartRec.createdAtMs,
          updatedAt: serverTimestamp(),
        });
        if (prevCode && prevCode !== newCode) {
          batch.update(doc(db, 'inviteCodes', prevCode), {
            active: false,
            status: 'revoked',
            updatedAt: serverTimestamp(),
          });
        }
        try {
          await batch.commit();
          if (isMulti && this.activeState) {
            this.activeState.inviteCodes = [
              { ...smartRec, code: newCode },
              ...(this.activeState.inviteCodes || []).filter((x) => x.code !== prevCode),
            ];
            if (this.activeOnUpdate) this.activeOnUpdate();
          }
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, `inviteCodes/${newCode}`);
        }
        return { inviteCode: newCode, invite: smartRec, record: smartRec };
      }

      case 'revokeSmartInvite': {
        if (!this.activeIsCaptain) {
          throw new Error(
            en
              ? 'Revoking team invites is restricted to the team founder'
              : 'إلغاء دعوات الفريق متاح لمؤسس الفريق فقط'
          );
        }
        const targetCode = sanitizeInviteCode(payload.code || payload.inviteCode);
        if (!targetCode) throw new Error(en ? 'Invalid invite code' : 'كود الدعوة غير صالح');
        const batch = writeBatch(db);
        batch.update(doc(db, 'inviteCodes', targetCode), {
          active: false,
          status: 'revoked',
          updatedAt: serverTimestamp(),
        });
        const adminLogRef = isMulti
          ? doc(db, 'teams', tid, 'inviteAdminLogs', targetCode)
          : doc(db, 'inviteAdminLogs', targetCode);
        batch.set(
          adminLogRef,
          {
            code: targetCode,
            revokedBy: uid,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        try {
          await batch.commit();
        } catch (err) {
          this.handleWriteError(err, OperationType.UPDATE, `inviteCodes/${targetCode}`);
        }
        return { revokedCode: targetCode };
      }

      case 'updateRole': {
        if (!this.activeIsCaptain) {
          throw new Error(
            en
              ? 'Changing player roles is restricted to the team founder'
              : 'تغيير صلاحيات اللاعبين متاح لمؤسس الفريق فقط'
          );
        }
        const targetId = String(payload.id || '');
        const ownerUid = String(payload.ownerUid || '');
        const newRole = payload.role === 'admin' || payload.role === 'organizer' ? payload.role : 'player';
        if (!targetId) return;

        if (isMulti) {
          const isOrg = newRole === 'admin' || newRole === 'organizer';
          const batch = writeBatch(db);
          batch.update(doc(db, 'teams', tid, 'members', targetId), {
            role: isOrg ? 'organizer' : 'member',
            isOrganizer: isOrg,
            updatedAtMs: Date.now(),
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'teams', tid), {
            organizerUids: isOrg ? arrayUnion(targetId) : arrayRemove(targetId),
            updatedAt: serverTimestamp(),
          });
          try {
            await batch.commit();
            await this.refreshMultiMembers();
          } catch (err) {
            this.handleWriteError(err, OperationType.WRITE, `teams/${tid}/members/${targetId}`);
          }
          return;
        }

        const batch = writeBatch(db);
        batch.update(doc(db, 'players', targetId), {
          role: newRole === 'admin' ? 'admin' : 'player',
          updatedAt: serverTimestamp(),
        });
        if (ownerUid && ownerUid !== uid) {
          if (newRole === 'admin') {
            batch.set(doc(db, 'admins', ownerUid), {
              uid: ownerUid,
              promotedBy: uid,
              createdAt: serverTimestamp(),
            });
          } else {
            batch.delete(doc(db, 'admins', ownerUid));
          }
        }
        try {
          await batch.commit();
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, `players/${targetId}`);
        }
        return;
      }

      case 'pitchSession': {
        if (!this.isTeamOrganizer(uid)) {
          throw new Error(
            en
              ? 'Updating match schedule and pitch split is restricted to the Founder and organizers'
              : 'تعديل موعد المباراة والقَطّة متاح لمؤسس الفريق والمنظّمين فقط'
          );
        }
        const fallbackTitle = en ? 'Weekly 6v6 Match' : 'مباراة السداسي الأسبوعية';
        const fallbackVenue = en ? '6v6 Pitch' : 'ملعب السداسي';
        const fallbackCurr = en ? 'SAR' : 'ريال';
        const sessionDoc = {
          teamId: tid,
          title: clampStr(payload.title || fallbackTitle, 80) || fallbackTitle,
          matchDate: sanitizeDateStr(payload.matchDate),
          matchTime: sanitizeTimeStr(payload.matchTime, '20:30'),
          venue: clampStr(payload.venue || fallbackVenue, 80) || fallbackVenue,
          totalCost: Math.round(clampNum(payload.totalCost, 0, 100000, 0) * 10) / 10,
          currency: clampStr(payload.currency || fallbackCurr, 20) || fallbackCurr,
          confirmedCount: Math.round(clampNum(payload.confirmedCount, 0, 100, 0)),
          paidCount: Math.round(clampNum(payload.paidCount, 0, 100, 0)),
          paidTotal: Math.round(clampNum(payload.paidTotal, 0, 100000, 0) * 10) / 10,
          updatedAt: serverTimestamp(),
        };
        const psRef = isMulti
          ? doc(db, 'teams', tid, 'pitchSessions', 'current')
          : doc(db, 'pitchSessions', 'current');
        try {
          await setDoc(psRef, sessionDoc);
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, isMulti ? `teams/${tid}/pitchSessions/current` : 'pitchSessions/current');
        }
        return;
      }

      case 'pitchPayment': {
        if (!this.isTeamOrganizer(uid)) {
          throw new Error(
            en
              ? 'Updating pitch payment status is restricted to the Founder and organizers'
              : 'تحديث حالة دفع القَطّة متاح لمؤسس الفريق والمنظّمين فقط'
          );
        }
        const pay = (payload.payment || {}) as Record<string, unknown>;
        const sess = (payload.session || {}) as Record<string, unknown>;
        const playerId = String(pay.playerId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        if (!playerId) throw new Error(en ? 'Invalid player ID' : 'معرّف اللاعب غير صالح');
        const paymentId = `current__${playerId}`;
        const fallbackTitle = en ? 'Weekly 6v6 Match' : 'مباراة السداسي الأسبوعية';
        const fallbackVenue = en ? '6v6 Pitch' : 'ملعب السداسي';
        const fallbackCurr = en ? 'SAR' : 'ريال';

        const batch = writeBatch(db);
        const payRef = isMulti
          ? doc(db, 'teams', tid, 'pitchPayments', paymentId)
          : doc(db, 'pitchPayments', paymentId);
        const sessRef = isMulti
          ? doc(db, 'teams', tid, 'pitchSessions', 'current')
          : doc(db, 'pitchSessions', 'current');

        batch.set(payRef, {
          teamId: tid,
          sessionId: 'current',
          playerId,
          ownerUid: String(pay.ownerUid || playerId).slice(0, 128),
          playerName: clampStr(pay.playerName || (en ? 'Player' : 'لاعب'), 80) || (en ? 'Player' : 'لاعب'),
          amount: Math.round(clampNum(pay.amount, 0, 10000, 0) * 10) / 10,
          paid: Boolean(pay.paid),
          updatedAt: serverTimestamp(),
        });
        batch.set(sessRef, {
          teamId: tid,
          title: clampStr(sess.title || fallbackTitle, 80) || fallbackTitle,
          matchDate: sanitizeDateStr(sess.matchDate),
          matchTime: sanitizeTimeStr(sess.matchTime, '20:30'),
          venue: clampStr(sess.venue || fallbackVenue, 80) || fallbackVenue,
          totalCost: Math.round(clampNum(sess.totalCost, 0, 100000, 0) * 10) / 10,
          currency: clampStr(sess.currency || fallbackCurr, 20) || fallbackCurr,
          confirmedCount: Math.round(clampNum(sess.confirmedCount, 0, 100, 0)),
          paidCount: Math.round(clampNum(sess.paidCount, 0, 100, 0)),
          paidTotal: Math.round(clampNum(sess.paidTotal, 0, 100000, 0) * 10) / 10,
          updatedAt: serverTimestamp(),
        });
        try {
          await batch.commit();
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, isMulti ? `teams/${tid}/pitchPayments/${paymentId}` : `pitchPayments/${paymentId}`);
        }
        return;
      }

      case 'importBackup': {
        if (!this.activeIsCaptain) {
          throw new Error(en ? 'Importing backups is restricted to the Captain' : 'استيراد النسخة الاحتياطية متاح للكابتن فقط');
        }
        if (isMulti) {
          throw new Error(
            en
              ? 'Full backup import is available from the upgrade wizard or single-team mode.'
              : 'استيراد النسخ الكاملة متاح من معالج الترقية أو وضع الفريق الواحد.'
          );
        }
        const clean = sanitizeBackupImport(payload.raw, lang);
        await this.importCleanBackupToFirestore(clean, uid);
        return;
      }

      case 'createMatchSession': {
        const id = String(payload.id || makeId('ms')).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        const rawParts = Array.isArray(payload.participantIds) ? payload.participantIds : [];
        const participantIds = Array.from(
          new Set([uid, ...rawParts.map((x) => String(x || '').replace(/[^a-zA-Z0-9_-]/g, ''))])
        )
          .filter(Boolean)
          .slice(0, 22);
        const ourScore = Math.round(clampNum(payload.ourScore, 0, 99, 0));
        const oppScore = Math.round(clampNum(payload.oppScore, 0, 99, 0));
        const result = ourScore > oppScore ? 'فوز' : ourScore < oppScore ? 'خسارة' : 'تعادل';
        const msRef = isMulti ? doc(db, 'teams', tid, 'matchSessions', id) : doc(db, 'matchSessions', id);
        const msDoc = {
          id,
          teamId: tid,
          date: sanitizeDateStr(payload.date),
          opponent: clampStr(payload.opponent, 80) || (en ? 'Opponent' : 'خصم'),
          pitchMode: sanitizePitchMode(payload.pitchMode),
          ourScore,
          oppScore,
          result,
          createdBy: uid,
          participantIds,
          confirmers: [uid],
          status: 'draft',
          votingOpen: false,
          voterUids: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(msRef, msDoc);
          if (isMulti && this.activeState) {
            this.activeState.matchSessions = [msDoc, ...(this.activeState.matchSessions || [])];
            if (this.activeOnUpdate) this.activeOnUpdate();
          }
        } catch (err) {
          this.handleWriteError(err, OperationType.CREATE, isMulti ? `teams/${tid}/matchSessions/${id}` : `matchSessions/${id}`);
        }
        return;
      }

      case 'confirmMatchSession': {
        const sessionId = String(payload.sessionId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        if (!sessionId) throw new Error(en ? 'Invalid match ID' : 'معرّف المباراة غير صالح');
        const msRef = isMulti ? doc(db, 'teams', tid, 'matchSessions', sessionId) : doc(db, 'matchSessions', sessionId);
        try {
          let updatedSess: MatchSessionDoc | null = null;
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(msRef);
            if (!snap.exists()) {
              throw new Error(en ? 'Match session not found.' : 'جلسة المباراة غير موجودة.');
            }
            const raw = { id: snap.id, ...snap.data() } as unknown as MatchSessionDoc;
            const check = computeConfirmMatchSession(raw, uid, lang);
            if (!check.ok) {
              throw new Error(check.error || (en ? 'Cannot verify this match.' : 'تعذّر تأكيد هذه المباراة.'));
            }
            updatedSess = check.session;
            tx.update(msRef, {
              confirmers: check.session.confirmers,
              status: check.session.status,
              votingOpen: check.session.votingOpen,
              updatedAt: serverTimestamp(),
            });
          });
          this.homeContextCache = null;
          if (updatedSess && this.activeState) {
            const committed: MatchSessionDoc = updatedSess;
            this.activeState.matchSessions = (this.activeState.matchSessions || []).map((s) =>
              s.id === sessionId
                ? {
                    ...s,
                    confirmers: committed.confirmers,
                    status: committed.status,
                    votingOpen: committed.votingOpen,
                  }
                : s
            );
            if (this.activeOnUpdate) this.activeOnUpdate();
          }
          return updatedSess ? (updatedSess as unknown as Record<string, unknown>) : undefined;
        } catch (err) {
          if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
            throw err;
          }
          this.handleWriteError(err, OperationType.UPDATE, isMulti ? `teams/${tid}/matchSessions/${sessionId}` : `matchSessions/${sessionId}`);
        }
        return;
      }

      case 'cancelMatchSession': {
        if (!this.activeIsCaptain) {
          throw new Error(
            en
              ? 'Cancelling a verified match session is restricted to the Captain or Founder.'
              : 'إلغاء جلسة المباراة الموثّقة متاح للكابتن أو المؤسس فقط.'
          );
        }
        const sessionId = String(payload.sessionId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        if (!sessionId) throw new Error(en ? 'Invalid match ID' : 'معرّف المباراة غير صالح');
        const msRef = isMulti ? doc(db, 'teams', tid, 'matchSessions', sessionId) : doc(db, 'matchSessions', sessionId);
        try {
          await updateDoc(msRef, {
            status: 'cancelled',
            votingOpen: false,
            updatedAt: serverTimestamp(),
          });
          if (this.activeState) {
            this.activeState.matchSessions = (this.activeState.matchSessions || []).map((s) =>
              s.id === sessionId ? { ...s, status: 'cancelled', votingOpen: false } : s
            );
            if (this.activeOnUpdate) this.activeOnUpdate();
          }
        } catch (err) {
          this.handleWriteError(err, OperationType.UPDATE, isMulti ? `teams/${tid}/matchSessions/${sessionId}` : `matchSessions/${sessionId}`);
        }
        return;
      }

      case 'submitSecretMatchVotes': {
        const sessionId = String(payload.sessionId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        const eligibleCount = Math.round(clampNum(payload.eligibleCount, 2, 22, 6));
        const rawBallots = Array.isArray(payload.ballots)
          ? (payload.ballots as Array<{ targetId?: unknown; score?: unknown }>)
          : [];
        const validBallots: Array<{ targetId: string; score: number }> = [];
        const seenTargets = new Set<string>();
        for (const b of rawBallots) {
          const targetId = String(b.targetId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
          if (!targetId || targetId === uid || seenTargets.has(targetId)) continue;
          seenTargets.add(targetId);
          validBallots.push({ targetId, score: Math.round(clampNum(b.score, 1, 10, 7)) });
        }
        if (!sessionId || !validBallots.length) return;

        // Single atomic writeBatch for all ballots + tallies + voterUids to prevent partial recording on disconnect
        try {
          const batch = writeBatch(db);
          for (const { targetId, score } of validBallots) {
            const ballotId = `${sessionId}__${targetId}__${uid}`;
            const tallyId = `${sessionId}__${targetId}`;
            const bRef = isMulti ? doc(db, 'teams', tid, 'matchVoteBallots', ballotId) : doc(db, 'matchVoteBallots', ballotId);
            const tRef = isMulti ? doc(db, 'teams', tid, 'matchVoteTallies', tallyId) : doc(db, 'matchVoteTallies', tallyId);

            batch.set(bRef, {
              sessionId,
              targetId,
              voterUid: uid,
              score,
              createdAt: serverTimestamp(),
            });
            batch.set(
              tRef,
              {
                teamId: tid,
                sessionId,
                targetId,
                eligibleCount,
                count: increment(1),
                totalScore: increment(score),
                h1: increment(score === 1 ? 1 : 0),
                h2: increment(score === 2 ? 1 : 0),
                h3: increment(score === 3 ? 1 : 0),
                h4: increment(score === 4 ? 1 : 0),
                h5: increment(score === 5 ? 1 : 0),
                h6: increment(score === 6 ? 1 : 0),
                h7: increment(score === 7 ? 1 : 0),
                h8: increment(score === 8 ? 1 : 0),
                h9: increment(score === 9 ? 1 : 0),
                h10: increment(score === 10 ? 1 : 0),
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
          const msRef = isMulti ? doc(db, 'teams', tid, 'matchSessions', sessionId) : doc(db, 'matchSessions', sessionId);
          batch.update(msRef, {
            voterUids: arrayUnion(uid),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          this.homeContextCache = null;
          if (this.activeState) {
            this.activeState.matchSessions = (this.activeState.matchSessions || []).map((s) => {
              if (s.id !== sessionId) return s;
              const prevVoters = Array.isArray(s.voterUids) ? (s.voterUids as string[]) : [];
              const nextVoters = prevVoters.includes(uid) ? prevVoters : [...prevVoters, uid];
              return { ...s, voterUids: nextVoters };
            });
            if (isMulti) {
              await this.refreshMatchVoteTallies(this.activeState);
            }
            if (this.activeOnUpdate) this.activeOnUpdate();
          }
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, isMulti ? `teams/${tid}/matchVoteBallots/${sessionId}` : `matchVoteBallots/${sessionId}`);
        }
        return;
      }

      case 'createMissionClaim': {
        const id = String(payload.id || makeId('mc')).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        const verifierUids = Array.isArray(payload.verifierUids)
          ? payload.verifierUids.map((x) => String(x || '').replace(/[^a-zA-Z0-9_-]/g, '')).slice(0, 2)
          : [];
        if (verifierUids.length !== 2 || verifierUids[0] === verifierUids[1] || verifierUids.includes(uid)) {
          throw new Error(
            en
              ? 'You must select two different teammates (other than yourself) to verify the mission'
              : 'يجب اختيار زميلين مختلفين غيرك للتحقق من المهمة'
          );
        }
        const mcRef = isMulti ? doc(db, 'teams', tid, 'missionClaims', id) : doc(db, 'missionClaims', id);
        const mcDoc = {
          id,
          teamId: tid,
          missionId: String(payload.missionId || 'clean_sheet'),
          missionTitle: clampStr(payload.missionTitle, 80) || (en ? 'Team Mission' : 'مهمة الفريق'),
          xpReward: Math.round(clampNum(payload.xpReward, 10, 100, 30)),
          claimantUid: uid,
          claimantName: clampStr(payload.claimantName || currentUser.name, 80) || (en ? 'Player' : 'لاعب'),
          note: clampStr(payload.note, 200),
          verifierUids,
          approverUids: [],
          rejectorUids: [],
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(mcRef, mcDoc);
          if (isMulti && this.activeState) {
            this.activeState.missionClaims = [mcDoc, ...(this.activeState.missionClaims || [])];
            if (this.activeOnUpdate) this.activeOnUpdate();
          }
        } catch (err) {
          this.handleWriteError(err, OperationType.CREATE, isMulti ? `teams/${tid}/missionClaims/${id}` : `missionClaims/${id}`);
        }
        return;
      }

      case 'verifyMissionClaim': {
        const claimId = String(payload.claimId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        if (!claimId) throw new Error(en ? 'Invalid mission ID' : 'معرّف المهمة غير صالح');
        const approverUids = Array.isArray(payload.approverUids)
          ? payload.approverUids.map((x) => String(x || ''))
          : [];
        const rejectorUids = Array.isArray(payload.rejectorUids)
          ? payload.rejectorUids.map((x) => String(x || ''))
          : [];
        const status =
          payload.status === 'verified' || payload.status === 'rejected' ? payload.status : 'pending';
        const mcRef = isMulti ? doc(db, 'teams', tid, 'missionClaims', claimId) : doc(db, 'missionClaims', claimId);
        try {
          await updateDoc(mcRef, {
            approverUids,
            rejectorUids,
            status,
            updatedAt: serverTimestamp(),
          });
          if (isMulti && this.activeState) {
            this.activeState.missionClaims = (this.activeState.missionClaims || []).map((c) =>
              c.id === claimId ? { ...c, approverUids, rejectorUids, status } : c
            );
            if (this.activeOnUpdate) this.activeOnUpdate();
          }
        } catch (err) {
          this.handleWriteError(err, OperationType.UPDATE, isMulti ? `teams/${tid}/missionClaims/${claimId}` : `missionClaims/${claimId}`);
        }
        return;
      }

      case 'saveLibraryArticle': {
        if (!this.activeIsCaptain) {
          throw new Error(
            en ? 'Managing the Football Library is restricted to the Captain' : 'إدارة المكتبة الكروية العالمية متاحة للكابتن فقط'
          );
        }
        const artId = String(payload.id || makeId('lib')).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
        if (!artId) throw new Error(en ? 'Invalid article ID' : 'معرّف المقال غير صالح');
        const rawUrl = String(payload.sourceUrl || '').trim();
        if (!/^https:\/\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]+$/.test(rawUrl) || rawUrl.length > 300) {
          throw new Error(
            en
              ? 'Source URL must be valid and start with https://'
              : 'رابط المصدر يجب أن يبدأ بـ https:// ويكون صالحاً'
          );
        }
        const allowedCategories = new Set([
          'التكتيكات والخطط',
          'أساسيات المراكز والأدوار',
          'مهارات المراوغة والتحكم',
          'التمرير وصناعة اللعب',
          'التسديد والإنهاء',
          'التحركات بدون كرة',
          'الضغط الجماعي',
          'التدريب الفردي',
          'اللياقة والتحمل',
          'الإحماء والتعافي',
          'تطوير الحراس',
          'القواعد الكروية',
          'الوقاية من الإصابات والإسعافات',
        ]);
        const category = allowedCategories.has(String(payload.category || ''))
          ? String(payload.category)
          : 'التكتيكات والخطط';
        const level =
          payload.level === 'مبتدئ' || payload.level === 'متقدم' ? String(payload.level) : 'متوسط';
        const keyTakeawaysAr = Array.isArray(payload.keyTakeawaysAr)
          ? payload.keyTakeawaysAr
              .map((t) => clampStr(t, 200))
              .filter(Boolean)
              .slice(0, 6)
          : [];
        const terms = Array.isArray(payload.terms)
          ? payload.terms
              .slice(0, 8)
              .map((t) => {
                const obj = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
                return {
                  en: clampStr(obj.en, 50),
                  ar: clampStr(obj.ar, 60),
                };
              })
              .filter((t) => t.en.length > 0 && t.ar.length > 0)
          : [];
        const docRef = isMulti ? doc(db, 'teams', tid, 'footballLibrary', artId) : doc(db, 'footballLibrary', artId);
        try {
          const existingSnap = await getDoc(docRef);
          const createdAtVal = existingSnap.exists()
            ? existingSnap.data().createdAt || serverTimestamp()
            : serverTimestamp();
          await setDoc(docRef, {
            id: artId,
            teamId: tid,
            titleAr: clampStr(payload.titleAr, 140) || 'ملخص كروي تعليمي',
            originalLang: clampStr(payload.originalLang, 40) || 'الإنجليزية',
            publisher: clampStr(payload.publisher, 100) || 'مصدر كروي دولي',
            sourceUrl: rawUrl,
            publishedAt: sanitizeDateStr(payload.publishedAt),
            lastReviewed: sanitizeDateStr(payload.lastReviewed),
            category,
            level,
            summaryAr: clampStr(payload.summaryAr, 1200) || 'ملخص تعليمي',
            keyTakeawaysAr: keyTakeawaysAr.length ? keyTakeawaysAr : ['تطبيق عملي داخل الملعب.'],
            terms: terms.length ? terms : [{ en: 'Tactics', ar: 'التكتيك' }],
            originalExcerpt: clampStr(payload.originalExcerpt, 350),
            published: payload.published !== false,
            isCustom: Boolean(payload.isCustom),
            updatedBy: uid,
            createdAt: createdAtVal,
            updatedAt: serverTimestamp(),
          });
          await this.refreshFootballLibrary();
        } catch (err) {
          this.handleWriteError(err, OperationType.WRITE, isMulti ? `teams/${tid}/footballLibrary/${artId}` : `footballLibrary/${artId}`);
        }
        return;
      }

      case 'deleteLibraryArticle': {
        if (!this.activeIsCaptain) {
          throw new Error(en ? 'Deleting articles is restricted to the Captain' : 'حذف المقالات متاح للكابتن فقط');
        }
        const artId = String(payload.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
        if (!artId) throw new Error(en ? 'Invalid article ID' : 'معرّف المقال غير صالح');
        const docRef = isMulti ? doc(db, 'teams', tid, 'footballLibrary', artId) : doc(db, 'footballLibrary', artId);
        try {
          await deleteDoc(docRef);
          await this.refreshFootballLibrary();
        } catch (err) {
          this.handleWriteError(err, OperationType.DELETE, isMulti ? `teams/${tid}/footballLibrary/${artId}` : `footballLibrary/${artId}`);
        }
        return;
      }

      case 'wipeReset': {
        if (!this.activeIsCaptain) {
          throw new Error(en ? 'Wiping data is restricted to the Captain' : 'مسح البيانات متاح للكابتن فقط');
        }
        if (isMulti) {
          await this.softDeleteMultiTeam(tid);
        } else {
          await this.wipeTeamCollections(uid);
        }
        return;
      }

      default:
        console.warn('Unknown backend action:', action);
    }
  }

  // ==================== PHASE 6: MULTI-TEAM & MIGRATION ENGINE ====================

  async acceptPrivacyNotice(fbUser?: User | null): Promise<void> {
    const u = fbUser || auth.currentUser;
    const uid = u?.uid || this.activeUid;
    if (!uid) return;
    markPrivacyNoticeAcceptedLocally(uid);
    const payload = buildPrivacyNoticeAcceptedPayload(uid);
    try {
      await setDoc(
        doc(db, 'users', uid),
        {
          uid,
          displayName: clampStr(u?.displayName || 'لاعب', 80) || 'لاعب',
          privacyAcceptedAt: payload.privacyAcceptedAt,
          privacyNoticeVersion: payload.privacyNoticeVersion,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      this.userDoc = { ...(this.userDoc || { uid }), ...payload };
    } catch (err) {
      if (isQuotaExceededError(err)) quotaMonitor.markQuotaExceeded(true);
      console.warn('acceptPrivacyNotice remote sync notice:', err instanceof Error ? err.message : String(err));
    }
  }

  async setAllowNewTeams(allow: boolean): Promise<void> {
    if (!this.isPlatformOwner) {
      throw new Error(
        getLang() === 'en' ? 'This setting is restricted to the platform owner' : 'هذا الإعداد متاح لمالك المنصة فقط'
      );
    }
    try {
      await setDoc(
        doc(db, 'platform', 'config'),
        {
          allowNewTeams: Boolean(allow),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      this.platformConfig = { allowNewTeams: Boolean(allow) };
    } catch (err) {
      this.handleWriteError(err, OperationType.WRITE, 'platform/config');
    }
  }

  async createMultiTeam(input: {
    teamName: string;
    primaryColor?: string;
    secondaryColor?: string;
    logo?: string;
    joinMode?: 'approval' | 'instant';
    lineupPublishMode?: 'organizers' | 'all';
    defaultCurrency?: string;
    defaultPitchCost?: number;
    playerName?: string;
    jersey?: number;
    primaryPos?: string;
  }): Promise<{ teamId: string; team: MultiTeamMeta }> {
    const lang = getLang();
    const en = lang === 'en';
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) {
      throw new Error(
        en
          ? 'Please sign in with Google first to create a team'
          : 'يرجى تسجيل الدخول بحساب Google أولاً لإنشاء فريق'
      );
    }
    const uid = fbUser.uid;
    const cfg = await this.fetchPlatformConfig();
    const uSnap = await getDoc(doc(db, 'users', uid));
    quotaMonitor.recordReads('oneShot', 1);
    const uData = uSnap.exists() ? uSnap.data() : {};
    const ownedIds = Array.isArray(uData.ownedTeamIds) ? (uData.ownedTeamIds as string[]) : [];
    const joinedIds = Array.isArray(uData.teamIds) ? (uData.teamIds as string[]) : [];

    const elig = checkTeamQuotaEligibility(
      {
        action: 'create',
        ownedTeamIds: ownedIds,
        joinedTeamIds: joinedIds,
        allowNewTeams: cfg.allowNewTeams,
      },
      lang
    );
    if (!elig.allowed) {
      throw new Error(
        elig.errorAr || (en ? 'Cannot create a new team right now' : 'لا يمكن إنشاء فريق جديد حالياً')
      );
    }

    const teamId = generateMultiTeamId(lang);
    const joinMode = sanitizeJoinMode(input.joinMode);
    const requireApproval = joinMode === 'approval';
    const lineupPublishMode = sanitizeLineupPublishMode(input.lineupPublishMode);
    const fallbackTeam = en ? '6-a-Side Squad' : 'فريق السداسي';
    const fallbackApp = en ? 'MAYDAN 6v6' : 'ميدان 6v6';
    const teamName = clampStr(input.teamName || fallbackTeam, 40) || fallbackTeam;
    const primaryColor = sanitizeHexColor(input.primaryColor, ROYAL_PRIMARY);
    const secondaryColor = sanitizeHexColor(input.secondaryColor, ROYAL_SECONDARY);
    const logoCheck = sanitizeTeamLogo50Kb(input.logo || '', lang);
    if (!logoCheck.ok) {
      throw new Error(logoCheck.errorAr || (en ? 'Team logo exceeds 50 KB' : 'حجم الشعار يتجاوز 50 كيلوبايت'));
    }

    const authCtx = { isFirebaseMode: true, isCaptainSession: true };
    const mainInvite = createSmartInvitationRecord(
      {
        teamId,
        teamName,
        appName: fallbackApp,
        primaryColor,
        joinMode,
        requireApproval,
        isMemberShareCode: false,
        usageType: 'multi',
        maxUses: 25,
        durationDays: 14,
      },
      authCtx,
      lang
    );
    const memberShareInvite = createSmartInvitationRecord(
      {
        teamId,
        teamName,
        appName: fallbackApp,
        primaryColor,
        joinMode: 'approval',
        requireApproval: true,
        isMemberShareCode: true,
        usageType: 'multi',
        maxUses: 100,
        durationDays: 90,
      },
      authCtx,
      lang
    );

    const payload = buildDefaultTeamCreatePayload(
      {
        teamId,
        teamName,
        founderUid: uid,
        defaultCurrency: input.defaultCurrency,
        defaultPitchCost: input.defaultPitchCost,
        primaryColor,
        secondaryColor,
        logo: logoCheck.dataUrl,
        joinMode,
        lineupPublishMode,
        inviteCode: mainInvite.code,
        memberShareCode: memberShareInvite.code,
      },
      lang
    );

    const { name: creatorDisplayName } = resolveEffectivePlayerName(
      {
        savedName: input.playerName || '',
        googleDisplayName: fbUser.displayName,
        email: fbUser.email,
        fallback: en ? 'Team Founder' : 'مؤسس الفريق',
      },
      lang
    );

    let personalSeed: Record<string, unknown> = {};
    try {
      const pCardSnap = await getDoc(doc(db, 'users', uid, 'personalCard', 'profile'));
      if (pCardSnap.exists()) {
        personalSeed = stripForbiddenHealthFields(pCardSnap.data());
      }
    } catch {
      // Optional personal card seed
    }

    const founderPhoto = sanitizeImageDataUrl(personalSeed.photo, 250000);
    const founderMemberDoc: Record<string, unknown> = {
      id: uid,
      uid,
      ownerUid: uid,
      teamId,
      name: creatorDisplayName,
      role: 'founder',
      isOrganizer: true,
      jersey: Math.round(clampNum(input.jersey ?? personalSeed.jersey, 1, 99, 10)),
      age: Math.round(clampNum(personalSeed.age, 10, 70, 20)),
      height: Math.round(clampNum(personalSeed.height, 100, 230, 176)),
      weight: Math.round(clampNum(personalSeed.weight, 30, 160, 70)),
      foot: sanitizeFoot(personalSeed.foot || 'يمين'),
      primaryPos: sanitizePrimaryPos(input.primaryPos || personalSeed.primaryPos || 'لاعب وسط'),
      secondaryPos: sanitizeSecondaryPos(personalSeed.secondaryPos || 'جناح'),
      photo: founderPhoto,
      hasPhoto: Boolean(founderPhoto),
      photoZoom: Math.round(clampNum(personalSeed.photoZoom, 90, 160, 105)),
      photoY: Math.round(clampNum(personalSeed.photoY, 0, 60, 18)),
      skills:
        personalSeed.skills && typeof personalSeed.skills === 'object'
          ? sanitizeSkills(personalSeed.skills as Record<string, unknown>, 10)
          : sanitizeSkills({
              speed: 7,
              shooting: 7,
              passing: 8,
              dribbling: 7,
              defending: 6,
              stamina: 7,
              vision: 8,
              teamwork: 7,
              control: 7,
              positioning: 6,
            }),
      top3Strengths: clampStr(personalSeed.top3Strengths, 200),
      weak3Points: clampStr(personalSeed.weak3Points, 200),
      seasonGoal: clampStr(personalSeed.seasonGoal, 200),
      availableStatus: normalizeAppAvailableStatus(personalSeed.availableStatus),
      roleModelStarId: sanitizeStarId(personalSeed.roleModelStarId),
      joinedAtMs: Date.now(),
      updatedAtMs: Date.now(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const founderStats6 = sanitizeStats6(personalSeed.stats6);
    if (founderStats6) founderMemberDoc.stats6 = founderStats6;
    const founderRoleOv = sanitizeRoleOverride(personalSeed.roleOverride);
    if (founderRoleOv) founderMemberDoc.roleOverride = founderRoleOv;

    const batch = writeBatch(db);
    batch.set(doc(db, 'teams', teamId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'teams', teamId, 'members', uid), founderMemberDoc);
    batch.set(doc(db, 'teams', teamId, 'tactics', 'current'), {
      teamId,
      formation: '2-2-1',
      slots: {},
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'inviteCodes', mainInvite.code), {
      code: mainInvite.code,
      active: true,
      joinMode,
      requireApproval,
      isMemberShareCode: false,
      teamId,
      teamName,
      appName: 'ميدان 6v6',
      primaryColor,
      usageType: mainInvite.usageType,
      maxUses: mainInvite.maxUses,
      usedCount: 0,
      durationDays: mainInvite.durationDays,
      createdAtMs: mainInvite.createdAtMs,
      expiresAtMs: mainInvite.expiresAtMs,
      status: 'active',
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'teams', teamId, 'inviteAdminLogs', mainInvite.code), {
      code: mainInvite.code,
      createdBy: uid,
      createdAtMs: mainInvite.createdAtMs,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'inviteCodes', memberShareInvite.code), {
      code: memberShareInvite.code,
      active: true,
      joinMode: 'approval',
      requireApproval: true,
      isMemberShareCode: true,
      teamId,
      teamName,
      appName: 'ميدان 6v6',
      primaryColor,
      usageType: memberShareInvite.usageType,
      maxUses: memberShareInvite.maxUses,
      usedCount: 0,
      durationDays: memberShareInvite.durationDays,
      createdAtMs: memberShareInvite.createdAtMs,
      expiresAtMs: memberShareInvite.expiresAtMs,
      status: 'active',
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'teams', teamId, 'inviteAdminLogs', memberShareInvite.code), {
      code: memberShareInvite.code,
      createdBy: uid,
      createdAtMs: memberShareInvite.createdAtMs,
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'users', uid),
      {
        uid,
        displayName: creatorDisplayName,
        teamIds: arrayUnion(teamId),
        ownedTeamIds: arrayUnion(teamId),
        activeTeamId: teamId,
        privacyAcceptedAt: Number(uData.privacyAcceptedAt || Date.now()),
        privacyNoticeVersion: String(uData.privacyNoticeVersion || PRIVACY_NOTICE_VERSION),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    try {
      await batch.commit();
      markPrivacyNoticeAcceptedLocally(uid);
      this.activeStorageMode = 'multi';
      this.activeTeamId = teamId;
      this.activeIsCaptain = true;
      this.activeTeams = sortActiveTeamsList([...this.activeTeams, payload], teamId, lang);
      return { teamId, team: payload };
    } catch (err) {
      this.handleWriteError(err, OperationType.WRITE, `teams/${teamId}`);
    }
  }

  async switchActiveTeam(teamId: string): Promise<{ teamId: string; isCaptain: boolean }> {
    const en = getLang() === 'en';
    const uid = this.activeUid || auth.currentUser?.uid;
    const cleanId = sanitizeTeamId(teamId);
    if (!uid || !cleanId) throw new Error(en ? 'Invalid team ID' : 'معرّف الفريق غير صالح');
    const target = this.activeTeams.find((t) => t.id === cleanId && !t.deletedAt);
    if (!target) {
      throw new Error(
        en ? 'You are not a member of this team or it has been deleted' : 'لست عضواً في هذا الفريق أو تم حذفه'
      );
    }
    this.stopListeners();
    this.readTtlCache.clear();
    try {
      await setDoc(
        doc(db, 'users', uid),
        {
          uid,
          activeTeamId: cleanId,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      if (this.userDoc) this.userDoc.activeTeamId = cleanId;
      this.activeStorageMode = 'multi';
      this.activeTeamId = cleanId;
      this.activeIsCaptain = target.founderUid === uid;
      return { teamId: cleanId, isCaptain: this.activeIsCaptain };
    } catch (err) {
      this.handleWriteError(err, OperationType.UPDATE, `users/${uid}`);
    }
  }

  async transferTeamFounder(newFounderUid: string): Promise<void> {
    const en = getLang() === 'en';
    const uid = this.activeUid || auth.currentUser?.uid;
    if (!uid || !this.isMultiMode() || !this.activeIsCaptain) {
      throw new Error(
        en
          ? 'Transferring team leadership is restricted to the current Founder'
          : 'نقل قيادة الفريق متاح للمؤسس الحالي فقط'
      );
    }
    const targetUid = String(newFounderUid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    if (!targetUid || targetUid === uid) {
      throw new Error(
        en
          ? 'Select another team member to transfer leadership to'
          : 'اختر عضواً آخر من الفريق لنقل القيادة إليه'
      );
    }
    const tid = this.activeTeamId;
    const targetSnap = await getDoc(doc(db, 'teams', tid, 'members', targetUid));
    if (!targetSnap.exists()) {
      throw new Error(en ? 'Selected member was not found in the team' : 'العضو المختار غير موجود في الفريق');
    }

    const batch = writeBatch(db);
    batch.update(doc(db, 'teams', tid), {
      founderUid: targetUid,
      organizerUids: arrayUnion(uid),
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'teams', tid, 'members', targetUid), {
      role: 'founder',
      isOrganizer: true,
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'teams', tid, 'members', uid), {
      role: 'organizer',
      isOrganizer: true,
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'users', uid),
      {
        uid,
        ownedTeamIds: arrayRemove(tid),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    try {
      await batch.commit();
      this.activeIsCaptain = false;
      this.activeTeams = this.activeTeams.map((t) =>
        t.id === tid ? { ...t, founderUid: targetUid } : t
      );
      await this.refreshMultiMembers();
    } catch (err) {
      this.handleWriteError(err, OperationType.WRITE, `teams/${tid}`);
    }
  }

  async softDeleteMultiTeam(teamId?: string): Promise<void> {
    const en = getLang() === 'en';
    const uid = this.activeUid || auth.currentUser?.uid;
    const tid = sanitizeTeamId(teamId || this.activeTeamId);
    if (!uid || !tid || tid === TEAM_ID) {
      throw new Error(en ? 'Invalid team ID for deletion' : 'معرّف الفريق غير صالح للحذف');
    }
    const remainingIds = this.activeTeams.map((t) => t.id).filter((id) => id !== tid);
    const batch = writeBatch(db);
    batch.update(doc(db, 'teams', tid), {
      deletedAt: serverTimestamp(),
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'users', uid),
      {
        uid,
        teamIds: arrayRemove(tid),
        ownedTeamIds: arrayRemove(tid),
        activeTeamId: remainingIds[0] || '',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    try {
      await batch.commit();
      this.activeTeams = this.activeTeams.filter((t) => t.id !== tid);
    } catch (err) {
      this.handleWriteError(err, OperationType.UPDATE, `teams/${tid}`);
    }
  }

  async deleteMyPrivateTeamData(teamId?: string): Promise<number> {
    const en = getLang() === 'en';
    const uid = this.activeUid || auth.currentUser?.uid;
    const tid = sanitizeTeamId(teamId || this.activeTeamId);
    if (!uid || !tid || tid === TEAM_ID) {
      throw new Error(
        en
          ? 'Deleting private data from this path is only available for platform teams'
          : 'حذف البيانات الخاصة من هذا المسار متاح لفرق المنصة'
      );
    }
    const privRes = await this.fetchAllDocsPaginated(
      collection(db, 'teams', tid, 'members', uid, 'private'),
      [],
      400
    );
    let deletedCount = 0;
    for (const chunk of chunkItemsForBatch(privRes.docs, 400)) {
      const batch = writeBatch(db);
      chunk.forEach((d) => {
        batch.delete(d.ref);
        deletedCount++;
      });
      await batch.commit();
    }
    if (this.activeState) {
      this.activeState.readiness = [];
      this.activeState.injuries = [];
      if (this.activeOnUpdate) this.activeOnUpdate();
    }
    return deletedCount;
  }

  private async deleteDocIfExistsStrict(
    ref: ReturnType<typeof doc>,
    step: string,
    path: string,
    failures: AccountCleanupFailure[]
  ): Promise<boolean> {
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) return false;
      await deleteDoc(ref);
      return true;
    } catch (err: unknown) {
      const classified = classifyAccountCleanupError(err);
      if (classified.ignorableForOptionalDoc) return false;
      failures.push({
        step,
        path,
        kind: classified.kind,
        code: classified.code,
        message: classified.message,
      });
      return false;
    }
  }

  /**
   * Real Account & Personal Data Deletion (Strict Verification):
   * - Guards founders of active multi-member teams (must transfer leadership or delete team first).
   * - Distinguishes missing optional documents (`not-found`) from real permission/network failures.
   * - NEVER ignores real cleanup failures and NEVER deletes Firebase Auth until all required
   *   Firestore cleanup steps succeed. Returns an accurate partial-failure report with safe retry.
   */
  async deleteMyAccountAndData(): Promise<{
    firestoreCleaned: boolean;
    partialFailure: boolean;
    canRetryCleanup: boolean;
    authDeleted: boolean;
    requiresRecentLogin: boolean;
    teamsLeft: number;
    privateRecordsDeleted: number;
    failedSteps: AccountCleanupFailure[];
    messageAr: string;
  }> {
    const en = getLang() === 'en';
    const fbUser = auth.currentUser;
    const uid = fbUser?.uid || this.activeUid;
    if (!fbUser || !uid) {
      throw new Error(en ? 'Please sign in first to delete your account.' : 'يرجى تسجيل الدخول أولاً لحذف الحساب.');
    }

    let teamsLeft = 0;
    let privateRecordsDeleted = 0;
    const failedSteps: AccountCleanupFailure[] = [];

    const recordError = (step: string, path: string, err: unknown, ignorableIfMissing = false) => {
      const classified = classifyAccountCleanupError(err);
      if (ignorableIfMissing && classified.ignorableForOptionalDoc) return;
      failedSteps.push({
        step,
        path,
        kind: classified.kind,
        code: classified.code,
        message: classified.message,
      });
    };

    // 1. Discover ALL candidate Multi-Teams from both in-memory cache and fresh /users/{uid}
    //    (covers active, solo-owned, soft-deleted, and pending join-request teams).
    let freshUserDoc: Record<string, unknown> | null = null;
    try {
      const uSnap = await getDoc(doc(db, 'users', uid));
      if (uSnap.exists()) {
        freshUserDoc = uSnap.data() as Record<string, unknown>;
      }
    } catch (err: unknown) {
      const classified = classifyAccountCleanupError(err);
      if (!classified.ignorableForOptionalDoc) {
        recordError('read_user_registry', `users/${uid}`, err, false);
      }
    }

    const candidateTeamIds = collectAccountDeletionTeamCandidates({
      activeTeamIds: this.activeTeams.map((t) => t.id),
      userRegistryDoc: freshUserDoc as {
        teamIds?: unknown;
        ownedTeamIds?: unknown;
        pendingJoinTeamId?: unknown;
        activeTeamId?: unknown;
      } | null,
    });

    const teamPlans: Array<{
      tid: string;
      snapshot: AccountDeletionTeamSnapshot | null;
      action: ReturnType<typeof planTeamAccountCleanup>;
    }> = [];

    for (const tid of candidateTeamIds) {
      let snapshot: AccountDeletionTeamSnapshot | null = null;
      const cachedTeam = this.activeTeams.find((t) => t.id === tid);
      try {
        const tSnap = await getDoc(doc(db, 'teams', tid));
        if (tSnap.exists()) {
          const td = tSnap.data() as Record<string, unknown>;
          snapshot = {
            id: tid,
            teamName: String(td.teamName || cachedTeam?.teamName || tid),
            founderUid: String(td.founderUid || ''),
            memberCount: Number(td.memberCount ?? 1),
            deletedAt: td.deletedAt ?? null,
          };
        }
      } catch (err: unknown) {
        const classified = classifyAccountCleanupError(err);
        if (classified.kind === 'network') {
          recordError('read_team_meta', `teams/${tid}`, err, false);
        } else if (cachedTeam) {
          snapshot = {
            id: tid,
            teamName: cachedTeam.teamName,
            founderUid: cachedTeam.founderUid,
            memberCount: cachedTeam.memberCount,
            deletedAt: cachedTeam.deletedAt,
          };
        }
      }
      teamPlans.push({
        tid,
        snapshot,
        action: planTeamAccountCleanup(snapshot, uid),
      });
    }

    // 2. Guard: if founder of any active multi-member team, require explicit transfer/soft-delete first
    const blockingOwned = teamPlans.filter((p) => p.action === 'block_active_founder_with_members');
    if (blockingOwned.length > 0) {
      const names = blockingOwned.map((p) => p.snapshot?.teamName || p.tid).join(en ? ', ' : '، ');
      throw new Error(
        en
          ? `You are the founder of (${names}) which still has other members. Please transfer leadership or delete the team from the Founder panel before deleting your account.`
          : `أنت مؤسس الفريق (${names}) وبه أعضاء آخرون. يرجى نقل القيادة لعضو آخر أو حذف الفريق من لوحة المؤسس قبل حذف حسابك.`
      );
    }

    const cleanTeamPersonalSubdocs = async (tid: string) => {
      try {
        const privRes = await this.fetchAllDocsPaginated(
          collection(db, 'teams', tid, 'members', uid, 'private'),
          [],
          400
        );
        for (const chunk of chunkItemsForBatch(privRes.docs, 400)) {
          const b = writeBatch(db);
          chunk.forEach((d) => {
            b.delete(d.ref);
            privateRecordsDeleted++;
          });
          await b.commit();
        }
      } catch (err: unknown) {
        recordError('delete_team_private', `teams/${tid}/members/${uid}/private`, err, true);
      }

      // lineupVotes/{uid} allows direct self-delete even for non-members/pending users
      try {
        await deleteDoc(doc(db, 'teams', tid, 'lineupVotes', uid));
      } catch (err: unknown) {
        recordError('delete_team_lineup_vote', `teams/${tid}/lineupVotes/${uid}`, err, true);
      }

      await this.deleteDocIfExistsStrict(
        doc(db, 'teams', tid, 'joinRequests', uid),
        'delete_team_join_request',
        `teams/${tid}/joinRequests/${uid}`,
        failedSteps
      );
    };

    // 3. Execute rules-safe cleanup across solo-owned, active member, soft-deleted, and pending teams
    for (const plan of teamPlans) {
      const { tid, action } = plan;

      if (action === 'soft_delete_solo_owned') {
        await cleanTeamPersonalSubdocs(tid);
        try {
          await this.softDeleteMultiTeam(tid);
          teamsLeft++;
        } catch (err: unknown) {
          recordError('soft_delete_solo_team', `teams/${tid}`, err, false);
        }
        continue;
      }

      if (action === 'leave_active_member') {
        await cleanTeamPersonalSubdocs(tid);
        try {
          const memberRef = doc(db, 'teams', tid, 'members', uid);
          const memberSnap = await getDoc(memberRef);
          if (memberSnap.exists()) {
            const leaveBatch = writeBatch(db);
            leaveBatch.delete(memberRef);
            leaveBatch.update(doc(db, 'teams', tid), {
              memberCount: increment(-1),
              organizerUids: arrayRemove(uid),
              updatedAt: serverTimestamp(),
            });
            await leaveBatch.commit();
            teamsLeft++;
          }
        } catch (err: unknown) {
          recordError('leave_team_member', `teams/${tid}/members/${uid}`, err, true);
        }
        continue;
      }

      if (action === 'cleanup_soft_deleted_member') {
        await cleanTeamPersonalSubdocs(tid);
        try {
          const memberRef = doc(db, 'teams', tid, 'members', uid);
          const memberSnap = await getDoc(memberRef);
          if (memberSnap.exists()) {
            // Soft-deleted teams lock updates on teams/{tid}; delete own member doc directly.
            await deleteDoc(memberRef);
            teamsLeft++;
          }
        } catch (err: unknown) {
          recordError('delete_soft_deleted_member', `teams/${tid}/members/${uid}`, err, true);
        }
        continue;
      }

      // 'cleanup_soft_deleted_founder' | 'cleanup_orphan_refs'
      await cleanTeamPersonalSubdocs(tid);
    }

    // 4. Clean legacy single-team personal records (including orphaned legacy joinRequests)
    if (!this.isPlatformOwner) {
      let hasLegacyPlayer = false;
      try {
        const legacyPlayerSnap = await getDoc(doc(db, 'players', uid));
        hasLegacyPlayer = legacyPlayerSnap.exists();
      } catch (err: unknown) {
        const classified = classifyAccountCleanupError(err);
        // Non-legacy Multi-Team users are expected to get permission-denied on legacy /players/{uid};
        // only treat network errors as real cleanup failures here.
        if (classified.kind === 'network') {
          recordError('check_legacy_player', `players/${uid}`, err, false);
        }
      }

      if (hasLegacyPlayer) {
        const legacyOwnerCollections = ['readiness', 'injuries'] as const;
        for (const colName of legacyOwnerCollections) {
          try {
            const res = await this.fetchAllDocsPaginated(
              collection(db, colName),
              [where('ownerUid', '==', uid)],
              400
            );
            for (const chunk of chunkItemsForBatch(res.docs, 400)) {
              const b = writeBatch(db);
              chunk.forEach((d) => {
                b.delete(d.ref);
                privateRecordsDeleted++;
              });
              await b.commit();
            }
          } catch (err: unknown) {
            recordError(`delete_legacy_${colName}`, `${colName}?ownerUid=${uid}`, err, true);
          }
        }
        for (const [colName, docId] of [
          ['playerPhotos', uid],
          ['lineupVotes', uid],
          ['joinRequests', uid],
          ['players', uid],
        ] as const) {
          await this.deleteDocIfExistsStrict(
            doc(db, colName, docId),
            `delete_legacy_${colName}`,
            `${colName}/${docId}`,
            failedSteps
          );
        }
      } else {
        await this.deleteDocIfExistsStrict(
          doc(db, 'joinRequests', uid),
          'delete_legacy_joinRequests',
          `joinRequests/${uid}`,
          failedSteps
        );
      }
    }

    // 5. Delete /users/{uid}/personalCard/profile and /users/{uid} registry doc ONLY if earlier team/private steps succeeded
    if (shouldAllowAuthAccountDeletion(failedSteps)) {
      await this.deleteDocIfExistsStrict(
        doc(db, 'users', uid, 'personalCard', 'profile'),
        'delete_personal_card',
        `users/${uid}/personalCard/profile`,
        failedSteps
      );
      await this.deleteDocIfExistsStrict(
        doc(db, 'users', uid),
        'delete_user_registry',
        `users/${uid}`,
        failedSteps
      );
    }

    // 6. Strict gate: NEVER delete Firebase Auth account if any real Firestore cleanup failed
    if (!shouldAllowAuthAccountDeletion(failedSteps)) {
      const summary = failedSteps
        .slice(0, 3)
        .map((f) => `${f.path} (${f.code})`)
        .join(en ? ', ' : '، ');
      return {
        firestoreCleaned: false,
        partialFailure: true,
        canRetryCleanup: true,
        authDeleted: false,
        requiresRecentLogin: false,
        teamsLeft,
        privateRecordsDeleted,
        failedSteps,
        messageAr: en
          ? `Could not finish cleaning some cloud data (${failedSteps.length} step(s): ${summary}), so account deletion was paused so cleanup can complete safely. Check your connection and retry.`
          : `تعذّر إتمام تنظيف بعض البيانات السحابية (${failedSteps.length} خطوات: ${summary})، لذلك تم إيقاف حذف حساب الدخول حفاظاً على إمكانية استكمال التنظيف. تحقّق من الاتصال وأعد المحاولة بأمان.`,
      };
    }

    // 7. Stop listeners & scrub all local caches only after verified cloud cleanup
    this.clearSessionData();

    // 8. Delete Firebase Authentication account
    try {
      await deleteUser(fbUser);
      return {
        firestoreCleaned: true,
        partialFailure: false,
        canRetryCleanup: false,
        authDeleted: true,
        requiresRecentLogin: false,
        teamsLeft,
        privateRecordsDeleted,
        failedSteps: [],
        messageAr: en
          ? 'Your cloud data, private records, and sign-in account were permanently deleted ✓'
          : 'تم التحقق من حذف بياناتك السحابية وسجلاتك الخاصة وحساب الدخول نهائياً ✓',
      };
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/requires-recent-login') {
        await signOut(auth).catch(() => {});
        return {
          firestoreCleaned: true,
          partialFailure: false,
          canRetryCleanup: false,
          authDeleted: false,
          requiresRecentLogin: true,
          teamsLeft,
          privateRecordsDeleted,
          failedSteps: [],
          messageAr: en
            ? 'Your database records were deleted successfully. To permanently delete your sign-in account, sign in once more and tap "Delete Account" again (Google/Firebase security requirement).'
            : 'تم حذف بياناتك وسجلاتك الخاصة من قاعدة البيانات بنجاح. لإكمال إزالة حساب الدخول نهائياً، سجّل الدخول مجدداً ثم اضغط «حذف الحساب» مرة أخيرة (متطلب أمني من Google/Firebase).',
        };
      }
      return {
        firestoreCleaned: true,
        partialFailure: true,
        canRetryCleanup: true,
        authDeleted: false,
        requiresRecentLogin: false,
        teamsLeft,
        privateRecordsDeleted,
        failedSteps: [
          {
            step: 'delete_firebase_auth',
            path: `auth/${uid}`,
            kind: classifyAccountCleanupError(err).kind,
            code: code || 'auth-delete-failed',
            message: err instanceof Error ? err.message : String(err),
          },
        ],
        messageAr: en
          ? 'Your database records were cleaned up, but your sign-in account could not be removed right now. Sign in again and retry to finish removal.'
          : 'تم تنظيف بياناتك من قاعدة البيانات، لكن تعذّر حذف حساب المصادقة حالياً. أعد تسجيل الدخول وحاول مجدداً لإكمال الإزالة.',
      };
    }
  }

  async exportLegacyTeamBackupJson(): Promise<Record<string, unknown>> {
    if (!this.isPlatformOwner) {
      throw new Error(
        getLang() === 'en'
          ? 'Exporting the single-team backup is restricted to the platform founder'
          : 'تصدير نسخة الفريق الواحد متاح لمؤسس المنصة فقط'
      );
    }
    const teamFilter = [where('teamId', '==', TEAM_ID)];
    const [
      settingsSnap,
      playersRes,
      matchesRes,
      reportsRes,
      attRes,
      rdRes,
      injRes,
      tacticsSnap,
      suggRes,
      admRatingsRes,
      psSnap,
      ppRes,
      msRes,
      mcRes,
      evoProfRes,
      evoLedRes,
    ] = await Promise.all([
      getDoc(doc(db, 'settings', 'team')),
      this.fetchAllDocsPaginated(collection(db, 'players'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'matches'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'reports'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'attendance'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'readiness'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'injuries'), teamFilter),
      getDoc(doc(db, 'tactics', 'current')),
      this.fetchAllDocsPaginated(collection(db, 'suggestions'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'adminRatings'), teamFilter),
      getDoc(doc(db, 'pitchSessions', 'current')),
      this.fetchAllDocsPaginated(collection(db, 'pitchPayments'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'matchSessions'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'missionClaims'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'evolutionProfiles'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'evolutionLedger'), teamFilter),
    ]);

    const paginatedEntries: Array<[string, { docs: QueryDocumentSnapshot<DocumentData>[]; truncated: boolean }]> = [
      ['players', playersRes],
      ['matches', matchesRes],
      ['reports', reportsRes],
      ['attendance', attRes],
      ['readiness', rdRes],
      ['injuries', injRes],
      ['suggestions', suggRes],
      ['adminRatings', admRatingsRes],
      ['pitchPayments', ppRes],
      ['matchSessions', msRes],
      ['missionClaims', mcRes],
      ['evolutionProfiles', evoProfRes],
      ['evolutionLedger', evoLedRes],
    ];
    const truncatedCollections = paginatedEntries.filter(([, r]) => r.truncated).map(([k]) => k);

    return {
      version: 7,
      exportedAt: new Date().toISOString(),
      sourceTeamId: TEAM_ID,
      exportMeta: {
        paginated: true,
        truncated: truncatedCollections.length > 0,
        truncatedCollections,
        counts: Object.fromEntries(paginatedEntries.map(([k, r]) => [k, r.docs.length])),
      },
      settings: settingsSnap.exists() ? settingsSnap.data() : {},
      players: playersRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      matches: matchesRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      reports: reportsRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      attendance: attRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      readiness: rdRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      injuries: injRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      tactics: tacticsSnap.exists() ? tacticsSnap.data() : { formation: '2-2-1', slots: {} },
      suggestions: suggRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      adminRatings: admRatingsRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      pitchSession: psSnap.exists() ? psSnap.data() : null,
      pitchPayments: ppRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      matchSessions: msRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      missionClaims: mcRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      evolutionProfiles: evoProfRes.docs.map((d) => ({ id: d.id, ...d.data() })),
      evolutionLedger: evoLedRes.docs.map((d) => ({ id: d.id, ...d.data() })),
    };
  }

  async runLegacyToMultiMigration(input: {
    backupConfirmedAtMs: number;
    onProgress?: (msg: string, pct: number) => void;
  }): Promise<{
    targetTeamId: string;
    checkpoint: MigrationCheckpoint;
    logoAdjusted: boolean;
  }> {
    const lang = getLang();
    const en = lang === 'en';
    if (!this.isPlatformOwner) {
      throw new Error(
        en
          ? 'The upgrade wizard is restricted to the primary team owner'
          : 'معالج الترقية متاح لمالك الفريق الأساسي فقط'
      );
    }
    const uid = this.activeUid || auth.currentUser?.uid;
    if (!uid) throw new Error(en ? 'Please sign in first' : 'يرجى تسجيل الدخول أولاً');
    if (!input.backupConfirmedAtMs) {
      throw new Error(
        en
          ? 'Step 1 required: save a JSON backup before copying.'
          : 'الخطوة 1 مطلوبة: احفظ النسخة الاحتياطية JSON أولاً قبل النسخ.'
      );
    }

    const reportProgress = input.onProgress || (() => {});
    const existingCkpt = loadMigrationCheckpoint();
    const targetTeamId = sanitizeTeamId(existingCkpt?.targetTeamId) || generateMultiTeamId(lang);
    const ckpt: MigrationCheckpoint = existingCkpt && existingCkpt.targetTeamId === targetTeamId
      ? existingCkpt
      : {
          sourceTeamId: TEAM_ID,
          targetTeamId,
          backupConfirmedAtMs: input.backupConfirmedAtMs,
          copiedSections: [],
        };
    saveMigrationCheckpoint(ckpt);

    reportProgress(
      en
        ? 'Reading all current team data (without truncation)...'
        : 'جاري قراءة جميع بيانات الفريق الحالي (دون اقتطاع)...',
      10
    );
    const teamFilter = [where('teamId', '==', TEAM_ID)];
    const [
      settingsSnap,
      playersRes,
      matchesRes,
      reportsRes,
      attRes,
      rdRes,
      injRes,
      tacticsSnap,
      suggRes,
      admRatingsRes,
      psSnap,
      ppRes,
      msRes,
      mcRes,
      evoProfRes,
      evoLedRes,
    ] = await Promise.all([
      getDoc(doc(db, 'settings', 'team')),
      this.fetchAllDocsPaginated(collection(db, 'players'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'matches'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'reports'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'attendance'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'readiness'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'injuries'), teamFilter),
      getDoc(doc(db, 'tactics', 'current')),
      this.fetchAllDocsPaginated(collection(db, 'suggestions'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'adminRatings'), teamFilter),
      getDoc(doc(db, 'pitchSessions', 'current')),
      this.fetchAllDocsPaginated(collection(db, 'pitchPayments'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'matchSessions'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'missionClaims'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'evolutionProfiles'), teamFilter),
      this.fetchAllDocsPaginated(collection(db, 'evolutionLedger'), teamFilter),
    ]);

    const anyTruncated = [
      playersRes,
      matchesRes,
      reportsRes,
      attRes,
      rdRes,
      injRes,
      suggRes,
      admRatingsRes,
      ppRes,
      msRes,
      mcRes,
      evoProfRes,
      evoLedRes,
    ].some((r) => r.truncated);
    if (anyTruncated) {
      throw new Error(
        en
          ? 'Team data exceeded the safe migration limit; please contact the admin.'
          : 'تجاوزت بيانات الفريق الحد الأقصى للترحيل الآمن؛ يرجى مراجعة المشرف.'
      );
    }

    const legSettings = settingsSnap.exists() ? settingsSnap.data() : {};
    const logoCheck = sanitizeTeamLogo50Kb(legSettings.logo || '');
    const logoAdjusted = !logoCheck.ok;
    const safeLogo = logoCheck.ok ? logoCheck.dataUrl : '';
    const founderUid = String(legSettings.creatorUid || uid);
    const organizerUids = Array.isArray(legSettings.organizerUids)
      ? (legSettings.organizerUids as string[]).filter((x) => x !== founderUid)
      : [];
    const joinMode = legSettings.requireApproval === false ? 'instant' : 'approval';
    const lineupPublishMode = legSettings.lineupPermission === 'organizers' ? 'organizers' : 'all';

    // Helper: read existing destination doc IDs so retrying a partial migration never triggers
    // forbidden `update` writes on create-only collections (matches, reports, suggestions, private, evolutionLedger, etc.)
    const getExistingIds = async (
      colRef: CollectionReference<DocumentData>,
      filters: QueryConstraint[] = []
    ): Promise<Set<string>> => {
      try {
        const res = await this.fetchAllDocsPaginated(colRef, filters, 400);
        return new Set(res.docs.map((d) => d.id));
      } catch {
        return new Set();
      }
    };

    // Section 1: team header doc
    if (!ckpt.copiedSections.includes('team')) {
      reportProgress(
        en ? 'Copying team settings & identity...' : 'نسخ إعدادات وهوية الفريق...',
        20
      );
      const teamPayload = buildDefaultTeamCreatePayload(
        {
          teamId: targetTeamId,
          teamName: String(legSettings.teamName || (en ? '6-a-Side Squad' : 'فريق السداسي')),
          founderUid,
          defaultCurrency: String(legSettings.defaultCurrency || (en ? 'SAR' : 'ريال')),
          defaultPitchCost: Number(legSettings.defaultPitchCost || 0),
          primaryColor: String(legSettings.primaryColor || ROYAL_PRIMARY),
          secondaryColor: String(legSettings.secondaryColor || ROYAL_SECONDARY),
          logo: safeLogo,
          joinMode,
          lineupPublishMode,
          inviteCode: String(legSettings.inviteCode || generateSecureInviteCode(12, lang)),
          memberShareCode: String(legSettings.memberShareCode || generateSecureInviteCode(12, lang)),
        },
        lang
      );
      teamPayload.organizerUids = organizerUids;
      teamPayload.maxMembersPerTeam = Math.max(DEFAULT_MAX_MEMBERS_PER_TEAM, Math.min(100, playersRes.docs.length));
      teamPayload.memberCount = Math.max(1, Math.min(teamPayload.maxMembersPerTeam, playersRes.docs.length));
      await setDoc(doc(db, 'teams', targetTeamId), {
        ...teamPayload,
        migratedFrom: TEAM_ID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      ckpt.copiedSections.push('team');
      saveMigrationCheckpoint(ckpt);
    }

    // Section 2: Members + Private Split (idempotent on private subdocs)
    if (!ckpt.copiedSections.includes('members')) {
      reportProgress(
        en ? 'Copying members & separating private records...' : 'نسخ الأعضاء وفصل السجلات الخاصة...',
        38
      );
      const rdAll = rdRes.docs.map((d) => ({ id: d.id, ...d.data() }));
      const injAll = injRes.docs.map((d) => ({ id: d.id, ...d.data() }));
      const writeOps: Array<(b: ReturnType<typeof writeBatch>) => void> = [];
      for (const pDoc of playersRes.docs) {
        const split = splitPlayerPublicAndPrivate({
          teamId: targetTeamId,
          rawPlayer: { id: pDoc.id, ...pDoc.data() },
          founderUid,
          organizerUids,
          readinessRecords: rdAll,
          injuryRecords: injAll,
        });
        writeOps.push((b) => {
          b.set(doc(db, 'teams', targetTeamId, 'members', split.publicMember.uid), {
            ...split.publicMember,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        const existingPrivIds = await getExistingIds(
          collection(db, 'teams', targetTeamId, 'members', split.publicMember.uid, 'private')
        );
        for (const priv of split.privateRecords) {
          if (existingPrivIds.has(priv.id)) continue;
          writeOps.push((b) => {
            b.set(
              doc(db, 'teams', targetTeamId, 'members', split.publicMember.uid, 'private', priv.id),
              {
                ...priv.data,
                createdAt: serverTimestamp(),
              }
            );
          });
        }
      }
      for (const chunk of chunkItemsForBatch(writeOps, MIGRATION_BATCH_WRITE_LIMIT)) {
        const batch = writeBatch(db);
        chunk.forEach((fn) => fn(batch));
        await batch.commit();
      }
      ckpt.copiedSections.push('members');
      saveMigrationCheckpoint(ckpt);
    }

    // Section 3: Attendance consolidated docs + Tactics + Pitch
    if (!ckpt.copiedSections.includes('tactics_attendance')) {
      reportProgress(
        en ? 'Copying attendance, lineup & pitch split...' : 'نسخ الحضور المجمّع والتشكيلة والقَطّة...',
        55
      );
      const consolidatedAtt = groupLegacyAttendanceByMatchKey(
        attRes.docs.map((d) => ({ id: d.id, ...d.data() }))
      );
      const writeOps: Array<(b: ReturnType<typeof writeBatch>) => void> = [];
      for (const aDoc of consolidatedAtt) {
        writeOps.push((b) => {
          b.set(doc(db, 'teams', targetTeamId, 'attendance', aDoc.matchKey), {
            ...aDoc,
            teamId: targetTeamId,
            updatedAt: serverTimestamp(),
          });
        });
      }
      const tac = tacticsSnap.exists() ? tacticsSnap.data() : { formation: '2-2-1', slots: {} };
      writeOps.push((b) => {
        b.set(doc(db, 'teams', targetTeamId, 'tactics', 'current'), {
          ...tac,
          teamId: targetTeamId,
          updatedAt: serverTimestamp(),
        });
      });
      if (psSnap.exists()) {
        writeOps.push((b) => {
          b.set(doc(db, 'teams', targetTeamId, 'pitchSessions', 'current'), {
            ...psSnap.data(),
            teamId: targetTeamId,
            updatedAt: serverTimestamp(),
          });
        });
      }
      for (const pp of ppRes.docs) {
        writeOps.push((b) => {
          b.set(doc(db, 'teams', targetTeamId, 'pitchPayments', pp.id), {
            ...pp.data(),
            teamId: targetTeamId,
            updatedAt: serverTimestamp(),
          });
        });
      }
      for (const chunk of chunkItemsForBatch(writeOps, MIGRATION_BATCH_WRITE_LIMIT)) {
        const batch = writeBatch(db);
        chunk.forEach((fn) => fn(batch));
        await batch.commit();
      }
      ckpt.copiedSections.push('tactics_attendance');
      saveMigrationCheckpoint(ckpt);
    }

    // Section 4: Matches + Reports + Suggestions + AdminRatings (idempotent create-only copies)
    if (!ckpt.copiedSections.includes('history')) {
      reportProgress(
        en ? 'Copying match history, reports & ratings...' : 'نسخ سجل المباريات والتقارير والتقييمات...',
        72
      );
      const dstTeamFilter = [where('teamId', '==', targetTeamId)];
      const [existingMatchIds, existingReportIds, existingSuggIds] = await Promise.all([
        getExistingIds(collection(db, 'teams', targetTeamId, 'matches'), dstTeamFilter),
        getExistingIds(collection(db, 'teams', targetTeamId, 'reports'), dstTeamFilter),
        getExistingIds(collection(db, 'teams', targetTeamId, 'suggestions'), dstTeamFilter),
      ]);
      const writeOps: Array<(b: ReturnType<typeof writeBatch>) => void> = [];
      matchesRes.docs.forEach((d) => {
        if (existingMatchIds.has(d.id)) return;
        writeOps.push((b) =>
          b.set(doc(db, 'teams', targetTeamId, 'matches', d.id), { ...d.data(), teamId: targetTeamId })
        );
      });
      reportsRes.docs.forEach((d) => {
        if (existingReportIds.has(d.id)) return;
        writeOps.push((b) =>
          b.set(doc(db, 'teams', targetTeamId, 'reports', d.id), {
            ...d.data(),
            teamId: targetTeamId,
            updatedAt: serverTimestamp(),
          })
        );
      });
      suggRes.docs.forEach((d) => {
        if (existingSuggIds.has(d.id)) return;
        writeOps.push((b) =>
          b.set(doc(db, 'teams', targetTeamId, 'suggestions', d.id), { ...d.data(), teamId: targetTeamId })
        );
      });
      admRatingsRes.docs.forEach((d) => {
        writeOps.push((b) =>
          b.set(doc(db, 'teams', targetTeamId, 'adminRatings', d.id), {
            ...d.data(),
            teamId: targetTeamId,
            updatedAt: serverTimestamp(),
          })
        );
      });
      for (const chunk of chunkItemsForBatch(writeOps, MIGRATION_BATCH_WRITE_LIMIT)) {
        const batch = writeBatch(db);
        chunk.forEach((fn) => fn(batch));
        await batch.commit();
      }
      ckpt.copiedSections.push('history');
      saveMigrationCheckpoint(ckpt);
    }

    // Section 5: Verified Match Sessions + Mission Claims + Evolution Profiles & Ledger
    if (!ckpt.copiedSections.includes('verified_systems')) {
      reportProgress(
        en ? 'Copying match sessions, missions & XP ledger...' : 'نسخ جلسات المباريات والمهام وسجل التطور...',
        88
      );
      const dstTeamFilter = [where('teamId', '==', targetTeamId)];
      const [existingMsIds, existingMcIds, existingEvoProfIds, existingEvoLedIds] = await Promise.all([
        getExistingIds(collection(db, 'teams', targetTeamId, 'matchSessions'), dstTeamFilter),
        getExistingIds(collection(db, 'teams', targetTeamId, 'missionClaims'), dstTeamFilter),
        getExistingIds(collection(db, 'teams', targetTeamId, 'evolutionProfiles'), dstTeamFilter),
        getExistingIds(collection(db, 'teams', targetTeamId, 'evolutionLedger'), dstTeamFilter),
      ]);
      const writeOps: Array<(b: ReturnType<typeof writeBatch>) => void> = [];
      msRes.docs.forEach((d) => {
        if (existingMsIds.has(d.id)) return;
        writeOps.push((b) =>
          b.set(doc(db, 'teams', targetTeamId, 'matchSessions', d.id), {
            ...d.data(),
            teamId: targetTeamId,
            updatedAt: serverTimestamp(),
          })
        );
      });
      mcRes.docs.forEach((d) => {
        if (existingMcIds.has(d.id)) return;
        writeOps.push((b) =>
          b.set(doc(db, 'teams', targetTeamId, 'missionClaims', d.id), {
            ...d.data(),
            teamId: targetTeamId,
          })
        );
      });
      evoProfRes.docs.forEach((d) => {
        if (existingEvoProfIds.has(d.id)) return;
        writeOps.push((b) =>
          b.set(doc(db, 'teams', targetTeamId, 'evolutionProfiles', d.id), {
            ...d.data(),
            teamId: targetTeamId,
            updatedAt: serverTimestamp(),
          })
        );
      });
      evoLedRes.docs.forEach((d) => {
        if (existingEvoLedIds.has(d.id)) return;
        writeOps.push((b) =>
          b.set(doc(db, 'teams', targetTeamId, 'evolutionLedger', d.id), {
            ...d.data(),
            teamId: targetTeamId,
            updatedAt: serverTimestamp(),
          })
        );
      });
      for (const chunk of chunkItemsForBatch(writeOps, MIGRATION_BATCH_WRITE_LIMIT)) {
        const batch = writeBatch(db);
        chunk.forEach((fn) => fn(batch));
        await batch.commit();
      }
      ckpt.copiedSections.push('verified_systems');
      ckpt.completedAtMs = Date.now();
      saveMigrationCheckpoint(ckpt);
    }

    reportProgress(
      en ? 'Copy completed safely — ready for verification!' : 'اكتمل النسخ بأمان — جاهز لمرحلة التحقق!',
      100
    );
    return { targetTeamId, checkpoint: ckpt, logoAdjusted };
  }

  async verifyLegacyToMultiMigration(targetTeamId: string): Promise<{
    ok: boolean;
    rows: MigrationCountRow[];
    mismatches: string[];
  }> {
    const lang = getLang();
    const en = lang === 'en';
    if (!this.isPlatformOwner) {
      throw new Error(
        en ? 'Migration verification is restricted to the team owner' : 'التحقق من الهجرة متاح لمالك الفريق فقط'
      );
    }
    const cleanTarget = sanitizeTeamId(targetTeamId);
    if (!cleanTarget) throw new Error(en ? 'Invalid target ID' : 'معرّف الوجهة غير صالح');

    const srcFilter = [where('teamId', '==', TEAM_ID)];
    const dstFilter = [where('teamId', '==', cleanTarget)];

    const [
      srcPlayers,
      srcRd,
      srcInj,
      srcMatches,
      srcReports,
      srcAtt,
      srcSugg,
      srcMs,
      srcMc,
      srcEvoProf,
      srcEvoLed,
      dstMembers,
      dstMatches,
      dstReports,
      dstAtt,
      dstTac,
      dstSugg,
      dstMs,
      dstMc,
      dstEvoProf,
      dstEvoLed,
    ] = await Promise.all([
      this.fetchAllDocsPaginated(collection(db, 'players'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'readiness'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'injuries'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'matches'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'reports'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'attendance'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'suggestions'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'matchSessions'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'missionClaims'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'evolutionProfiles'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'evolutionLedger'), srcFilter),
      this.fetchAllDocsPaginated(collection(db, 'teams', cleanTarget, 'members'), dstFilter),
      this.fetchAllDocsPaginated(collection(db, 'teams', cleanTarget, 'matches'), dstFilter),
      this.fetchAllDocsPaginated(collection(db, 'teams', cleanTarget, 'reports'), dstFilter),
      this.fetchAllDocsPaginated(collection(db, 'teams', cleanTarget, 'attendance'), dstFilter),
      getDoc(doc(db, 'teams', cleanTarget, 'tactics', 'current')),
      this.fetchAllDocsPaginated(collection(db, 'teams', cleanTarget, 'suggestions'), dstFilter),
      this.fetchAllDocsPaginated(collection(db, 'teams', cleanTarget, 'matchSessions'), dstFilter),
      this.fetchAllDocsPaginated(collection(db, 'teams', cleanTarget, 'missionClaims'), dstFilter),
      this.fetchAllDocsPaginated(collection(db, 'teams', cleanTarget, 'evolutionProfiles'), dstFilter),
      this.fetchAllDocsPaginated(collection(db, 'teams', cleanTarget, 'evolutionLedger'), dstFilter),
    ]);

    let dstPrivateCount = 0;
    for (const mDoc of dstMembers.docs) {
      const pRes = await this.fetchAllDocsPaginated(
        collection(db, 'teams', cleanTarget, 'members', mDoc.id, 'private')
      );
      dstPrivateCount += pRes.docs.length;
    }

    const groupedAtt = groupLegacyAttendanceByMatchKey(srcAtt.docs.map((d) => ({ id: d.id, ...d.data() })));
    const report = verifyMigrationCountReport(
      {
        members: srcPlayers.docs.length,
        privateRecords: srcRd.docs.length + srcInj.docs.length,
        matches: srcMatches.docs.length,
        reports: srcReports.docs.length,
        attendanceDocs: groupedAtt.length,
        tactics: 1,
        suggestions: srcSugg.docs.length,
        matchSessions: srcMs.docs.length,
        missionClaims: srcMc.docs.length,
        evolutionProfiles: srcEvoProf.docs.length,
        evolutionLedger: srcEvoLed.docs.length,
      },
      {
        members: dstMembers.docs.length,
        privateRecords: dstPrivateCount,
        matches: dstMatches.docs.length,
        reports: dstReports.docs.length,
        attendanceDocs: dstAtt.docs.length,
        tactics: dstTac.exists() ? 1 : 0,
        suggestions: dstSugg.docs.length,
        matchSessions: dstMs.docs.length,
        missionClaims: dstMc.docs.length,
        evolutionProfiles: dstEvoProf.docs.length,
        evolutionLedger: dstEvoLed.docs.length,
      },
      lang
    );

    const ckpt = loadMigrationCheckpoint();
    if (ckpt) {
      ckpt.verifiedOk = report.ok;
      saveMigrationCheckpoint(ckpt);
    }
    return report;
  }

  async confirmSwitchToMigratedTeam(targetTeamId: string): Promise<void> {
    const en = getLang() === 'en';
    if (!this.isPlatformOwner) {
      throw new Error(en ? 'This action is restricted to the team owner' : 'هذا الإجراء متاح لمالك الفريق فقط');
    }
    const uid = this.activeUid || auth.currentUser?.uid;
    const cleanTarget = sanitizeTeamId(targetTeamId);
    if (!uid || !cleanTarget) throw new Error(en ? 'Invalid team ID' : 'معرّف الفريق غير صالح');

    await setDoc(
      doc(db, 'users', uid),
      {
        uid,
        teamIds: arrayUnion(cleanTarget),
        ownedTeamIds: arrayUnion(cleanTarget),
        activeTeamId: cleanTarget,
        migratedToTeamId: cleanTarget,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    saveMigrationCheckpoint(null);
    this.activeStorageMode = 'multi';
    this.activeTeamId = cleanTarget;
  }

  private async importCleanBackupToFirestore(
    clean: ReturnType<typeof sanitizeBackupImport>,
    captainUid: string
  ): Promise<void> {
    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

    const backupShareCode = generateSecureInviteCode(12);
    const authCtx = { isFirebaseMode: true, isCaptainSession: true };
    const mainRec = createSmartInvitationRecord(
      {
        customCode: clean.settings.inviteCode,
        teamName: clean.settings.teamName,
        appName: clean.settings.appName,
        primaryColor: clean.settings.primaryColor,
        requireApproval: clean.settings.requireApproval,
        isMemberShareCode: false,
        usageType: 'multi',
        maxUses: 20,
        durationDays: 7,
      },
      authCtx
    );
    const shareRec = createSmartInvitationRecord(
      {
        customCode: backupShareCode,
        teamName: clean.settings.teamName,
        appName: clean.settings.appName,
        primaryColor: clean.settings.primaryColor,
        requireApproval: true,
        isMemberShareCode: true,
        usageType: 'multi',
        maxUses: 100,
        durationDays: 90,
      },
      authCtx
    );

    ops.push((b) => {
      b.set(doc(db, 'settings', 'team'), {
        teamId: TEAM_ID,
        ...clean.settings,
        memberShareCode: backupShareCode,
        creatorUid: captainUid,
        organizerUids: [captainUid],
        lineupPermission: 'all',
        defaultCurrency: 'ريال',
        defaultPitchCost: 0,
        updatedAt: serverTimestamp(),
      });
      b.set(doc(db, 'publicMeta', 'branding'), {
        appName: clean.settings.appName,
        teamName: clean.settings.teamName,
        primaryColor: clean.settings.primaryColor,
        secondaryColor: clean.settings.secondaryColor,
        logo: clean.settings.logo,
        updatedAt: serverTimestamp(),
      });
      b.set(doc(db, 'inviteCodes', clean.settings.inviteCode), {
        code: clean.settings.inviteCode,
        active: true,
        requireApproval: clean.settings.requireApproval,
        isMemberShareCode: false,
        teamId: TEAM_ID,
        teamName: clean.settings.teamName,
        appName: clean.settings.appName,
        primaryColor: clean.settings.primaryColor,
        usageType: mainRec.usageType,
        maxUses: mainRec.maxUses,
        usedCount: 0,
        durationDays: mainRec.durationDays,
        createdAtMs: mainRec.createdAtMs,
        expiresAtMs: mainRec.expiresAtMs,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      b.set(doc(db, 'inviteCodes', backupShareCode), {
        code: backupShareCode,
        active: true,
        requireApproval: true,
        isMemberShareCode: true,
        teamId: TEAM_ID,
        teamName: clean.settings.teamName,
        appName: clean.settings.appName,
        primaryColor: clean.settings.primaryColor,
        usageType: shareRec.usageType,
        maxUses: shareRec.maxUses,
        usedCount: 0,
        durationDays: shareRec.durationDays,
        createdAtMs: shareRec.createdAtMs,
        expiresAtMs: shareRec.expiresAtMs,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      b.set(doc(db, 'tactics', 'current'), {
        teamId: TEAM_ID,
        formation: clean.tactics.formation,
        slots: clean.tactics.slots,
        updatedAt: serverTimestamp(),
      });
    });

    for (const p of clean.players) {
      const pid = String(p.id);
      const photo = sanitizeImageDataUrl(p.photo, 250000);
      ops.push((b) => {
        b.set(doc(db, 'players', pid), {
          id: pid,
          teamId: TEAM_ID,
          ownerUid: String(p.ownerUid || ''),
          name: p.name,
          role: p.role,
          jersey: p.jersey,
          age: p.age,
          height: p.height,
          weight: p.weight,
          foot: p.foot,
          primaryPos: p.primaryPos,
          secondaryPos: p.secondaryPos,
          photoZoom: p.photoZoom,
          photoY: p.photoY,
          hasPhoto: Boolean(photo),
          skills: p.skills,
          ...(sanitizeStats6(p.stats6) ? { stats6: sanitizeStats6(p.stats6) } : {}),
          roleOverride: sanitizeRoleOverride(p.roleOverride),
          top3Strengths: p.top3Strengths,
          weak3Points: p.weak3Points,
          seasonGoal: p.seasonGoal,
          availability: p.availability,
          availableStatus: p.availableStatus,
          roleModelStarId: sanitizeStarId(p.roleModelStarId),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (photo) {
          b.set(doc(db, 'playerPhotos', pid), {
            teamId: TEAM_ID,
            playerId: pid,
            ownerUid: String(p.ownerUid || ''),
            dataUrl: photo,
            photoZoom: p.photoZoom,
            photoY: p.photoY,
            updatedAt: serverTimestamp(),
          });
        }
      });
    }

    for (const m of clean.matches) {
      ops.push((b) => {
        b.set(doc(db, 'matches', String(m.id)), {
          teamId: TEAM_ID,
          date: m.date,
          opponent: m.opponent,
          ourScore: m.ourScore,
          oppScore: m.oppScore,
          result: m.result,
          createdBy: captainUid,
          createdAt: serverTimestamp(),
        });
      });
    }

    const playerNameMap = new Map(clean.players.map((p) => [String(p.id), String(p.name || 'لاعب')]));
    for (const r of clean.reports) {
      ops.push((b) => {
        b.set(doc(db, 'reports', String(r.id)), {
          teamId: TEAM_ID,
          playerId: r.playerId,
          ownerUid: String(r.ownerUid || captainUid),
          playerName: playerNameMap.get(String(r.playerId)) || 'لاعب',
          opponent: r.opponent,
          goals: Math.min(MAX_GOALS_PER_MATCH, Number(r.goals || 0)),
          assists: Math.min(MAX_ASSISTS_PER_MATCH, Number(r.assists || 0)),
          minutes: r.minutes,
          interceptions: r.interceptions,
          turnovers: r.turnovers,
          rating: r.rating,
          rpe: r.rpe,
          bestMoment: r.bestMoment,
          worstMoment: r.worstMoment,
          motmVote: r.motmVote,
          pitchMode: sanitizePitchMode(r.pitchMode),
          matchResult: sanitizeMatchResult(r.matchResult),
          goalsConceded: Math.round(clampNum(r.goalsConceded, 0, MAX_CONCEDED_PER_MATCH, 0)),
          confirmedByUids: [],
          verified: false,
          createdAtMs: Date.now(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    for (const a of clean.attendance) {
      ops.push((b) => {
        b.set(doc(db, 'attendance', String(a.id)), {
          teamId: TEAM_ID,
          playerId: a.playerId,
          ownerUid: String(a.ownerUid || captainUid),
          playerName: a.playerName,
          date: a.date,
          type: a.type,
          status: normalizeAttendanceStatus(a.status),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    for (const rd of clean.readiness) {
      ops.push((b) => {
        b.set(doc(db, 'readiness', String(rd.id)), {
          teamId: TEAM_ID,
          playerId: rd.playerId,
          ownerUid: String(rd.ownerUid || captainUid),
          date: rd.date,
          sleep: rd.sleep,
          fatigue: rd.fatigue,
          mood: rd.mood,
          createdAt: serverTimestamp(),
        });
      });
    }

    for (const inj of clean.injuries) {
      ops.push((b) => {
        b.set(doc(db, 'injuries', String(inj.id)), {
          teamId: TEAM_ID,
          playerId: inj.playerId,
          ownerUid: String(inj.ownerUid || captainUid),
          type: inj.type,
          location: inj.location,
          severity: inj.severity,
          date: inj.date,
          expectedReturn: inj.expectedReturn,
          createdAt: serverTimestamp(),
        });
      });
    }

    for (const s of clean.suggestions) {
      ops.push((b) => {
        b.set(doc(db, 'suggestions', String(s.id || makeId('sugg'))), {
          teamId: TEAM_ID,
          text: s.text,
          createdAt: serverTimestamp(),
        });
      });
    }

    for (const ar of clean.adminRatings) {
      ops.push((b) => {
        b.set(doc(db, 'adminRatings', String(ar.targetId)), {
          teamId: TEAM_ID,
          targetId: ar.targetId,
          score: ar.score,
          updatedAt: serverTimestamp(),
        });
      });
    }

    for (let i = 0; i < ops.length; i += 180) {
      const batch = writeBatch(db);
      for (const fn of ops.slice(i, i + 180)) fn(batch);
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'importBackup');
      }
    }
  }

  private async wipeTeamCollections(captainUid: string): Promise<void> {
    const colNames = [
      'matches',
      'reports',
      'attendance',
      'readiness',
      'injuries',
      'suggestions',
      'adminRatings',
      'peerRatingStats',
      'pitchPayments',
      'matchSessions',
      'missionClaims',
      'lineupVotes',
    ];
    for (const colName of colNames) {
      const res = await this.fetchAllDocsPaginated(
        collection(db, colName),
        [where('teamId', '==', TEAM_ID)],
        400
      );
      for (const chunk of chunkItemsForBatch(res.docs, 400)) {
        const batch = writeBatch(db);
        let opsInBatch = 0;
        chunk.forEach((d) => {
          if (colName === 'matchSessions') {
            const st = String(d.data().status || 'draft');
            if (st === 'draft') {
              batch.delete(d.ref);
              opsInBatch++;
            } else if (st === 'verified') {
              // Hardened rules forbid deleting verified matchSessions; safely cancel instead.
              batch.update(d.ref, {
                status: 'cancelled',
                votingOpen: false,
                updatedAt: serverTimestamp(),
              });
              opsInBatch++;
            }
            return;
          }
          batch.delete(d.ref);
          opsInBatch++;
        });
        if (!opsInBatch) continue;
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, colName);
        }
      }
    }

    const pRes = await this.fetchAllDocsPaginated(
      collection(db, 'players'),
      [where('teamId', '==', TEAM_ID)],
      400
    );
    const otherPlayers = pRes.docs.filter((d) => d.id !== captainUid);
    for (const chunk of chunkItemsForBatch(otherPlayers, 200)) {
      const batch = writeBatch(db);
      chunk.forEach((d) => {
        batch.delete(d.ref);
        batch.delete(doc(db, 'playerPhotos', d.id));
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, 'players');
      }
    }
    try {
      await setDoc(doc(db, 'tactics', 'current'), {
        teamId: TEAM_ID,
        formation: '2-2-1',
        slots: {},
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'tactics/current');
    }
  }
}

export const backend = new MaydanBackendService();

declare global {
  interface Window {
    MaydanBackend?: MaydanBackendService;
    MaydanSecurity?: {
      escapeHtml: typeof import('./security').escapeHtml;
      sanitizeImageDataUrl: typeof import('./security').sanitizeImageDataUrl;
      sanitizeBackupImport: typeof import('./security').sanitizeBackupImport;
      computePeerAggregate: typeof import('./security').computePeerAggregate;
      generateSecureInviteCode: typeof import('./security').generateSecureInviteCode;
      sanitizeInviteCode: typeof import('./security').sanitizeInviteCode;
    };
  }
}

window.MaydanBackend = backend;
window.MaydanSecurity = {
  escapeHtml,
  sanitizeImageDataUrl,
  sanitizeBackupImport,
  computePeerAggregate,
  generateSecureInviteCode,
  sanitizeInviteCode,
};

backend.init();
