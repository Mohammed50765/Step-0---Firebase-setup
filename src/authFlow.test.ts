import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDefaultGooglePlayerProfile,
  buildFirebaseAppConfig,
  buildGoogleLocalStorageKey,
  createCleanSessionFlags,
  evaluateWipeGuard,
  FIREBASE_AUTH_DOMAIN,
  formatGoogleAuthError,
  isCaptainAuthorized,
  isFriendsModeEnabled,
  isIosStandalonePwa,
  resolveEffectivePlayerName,
  resolveInitialBootMode,
  resolveLivePlayerName,
  resolvePostAuthRoute,
  sanitizePersonalTeamInput,
  sanitizePlayerDisplayName,
  shouldFallbackToRedirectAuth,
  switchTabGuard,
} from './authFlow';
import { validateCardCreationBudget } from './ratingEngine';

test('Captain session enters full cloud captain mode with admin role', () => {
  const route = resolvePostAuthRoute({
    status: 'ready',
    isCaptain: true,
    loginAuthTab: 'signin',
  });
  assert.equal(route.mode, 'cloud_captain');
  assert.equal(route.enterAppImmediately, true);
  assert.equal(route.attachCloudListeners, true);
  assert.equal(route.isCaptainSession, true);
  assert.equal(route.role, 'admin');
  assert.equal(route.openJoinModal, false);
  assert.equal(route.showTeamOptionsBar, false);
});

test('Existing cloud team member enters full cloud member mode with player role', () => {
  const route = resolvePostAuthRoute({
    status: 'ready',
    isCaptain: false,
    loginAuthTab: 'signin',
  });
  assert.equal(route.mode, 'cloud_member');
  assert.equal(route.enterAppImmediately, true);
  assert.equal(route.attachCloudListeners, true);
  assert.equal(route.isCaptainSession, false);
  assert.equal(route.role, 'player');
  assert.equal(route.openJoinModal, false);
  assert.equal(route.showTeamOptionsBar, false);
});

test('New Google user without invite code enters app directly as standard player (never blocked)', () => {
  const route = resolvePostAuthRoute({
    status: 'needs_join',
    isCaptain: false,
    loginAuthTab: 'signin',
  });
  assert.equal(route.mode, 'google_standard');
  assert.equal(route.enterAppImmediately, true);
  assert.equal(route.attachCloudListeners, false);
  assert.equal(route.isCaptainSession, false);
  assert.equal(route.role, 'player');
  assert.equal(route.openJoinModal, false);
  assert.equal(route.showTeamOptionsBar, true);
  assert.equal(route.googleJoinStatus, 'needs_join');
});

test('New Google user from signup tab without invite code enters app directly with team bar visible', () => {
  const route = resolvePostAuthRoute({
    status: 'needs_join',
    isCaptain: false,
    loginAuthTab: 'signup',
  });
  assert.equal(route.mode, 'google_standard');
  assert.equal(route.enterAppImmediately, true);
  assert.equal(route.attachCloudListeners, false);
  assert.equal(route.role, 'player');
  assert.equal(route.openJoinModal, false);
  assert.equal(route.showTeamOptionsBar, true);
});

test('New Google user with valid ?join=CODE enters app immediately and opens optional join modal', () => {
  const route = resolvePostAuthRoute({
    status: 'needs_join',
    isCaptain: false,
    loginAuthTab: 'signup',
    urlInviteCode: 'ABCD-1234-EFGH',
  });
  assert.equal(route.mode, 'google_standard');
  assert.equal(route.enterAppImmediately, true);
  assert.equal(route.attachCloudListeners, false);
  assert.equal(route.role, 'player');
  assert.equal(route.openJoinModal, true);
  assert.equal(route.prefillInviteCode, 'ABCD-1234-EFGH');
  assert.equal(route.showTeamOptionsBar, true);
});

test('Pending and rejected Google users enter app immediately without lockout or admin privileges', () => {
  const pendingRoute = resolvePostAuthRoute({
    status: 'pending',
    isCaptain: true, // even if mistakenly passed, non-ready status must NEVER grant captain
    loginAuthTab: 'signin',
    urlInviteCode: 'ABCD-1234-EFGH',
  });
  assert.equal(pendingRoute.mode, 'google_standard');
  assert.equal(pendingRoute.enterAppImmediately, true);
  assert.equal(pendingRoute.isCaptainSession, false);
  assert.equal(pendingRoute.role, 'player');
  assert.equal(pendingRoute.attachCloudListeners, false);
  assert.equal(pendingRoute.googleJoinStatus, 'pending');
  assert.equal(pendingRoute.openJoinModal, false);

  const rejectedRoute = resolvePostAuthRoute({
    status: 'rejected',
    isCaptain: false,
    loginAuthTab: 'signin',
  });
  assert.equal(rejectedRoute.mode, 'google_standard');
  assert.equal(rejectedRoute.enterAppImmediately, true);
  assert.equal(rejectedRoute.role, 'player');
  assert.equal(rejectedRoute.googleJoinStatus, 'rejected');
  assert.equal(rejectedRoute.showTeamOptionsBar, true);
});

test('buildDefaultGooglePlayerProfile creates safe standard player with valid 360-pt budget', () => {
  const p = buildDefaultGooglePlayerProfile({
    uid: 'uid_abc123',
    displayName: '  أحمد السالم  ',
    email: 'ahmed@example.com',
  });
  assert.equal(p.id, 'uid_abc123');
  assert.equal(p.ownerUid, 'uid_abc123');
  assert.equal(p.role, 'player');
  assert.equal(p.name, 'أحمد السالم');
  const budget = validateCardCreationBudget(p.stats6);
  assert.equal(budget.valid, true);
  assert.equal(budget.total, 360);

  const fallback = buildDefaultGooglePlayerProfile({
    uid: 'uid_empty',
    displayName: '',
    email: 'player99@gmail.com',
  });
  assert.equal(fallback.name, 'player99');
  assert.equal(fallback.role, 'player');
});

test('buildGoogleLocalStorageKey isolates per-UID storage safely', () => {
  assert.equal(buildGoogleLocalStorageKey('u123_ABC-9'), 'maydan_google_player_u123_ABC-9');
  assert.equal(buildGoogleLocalStorageKey('../hack/uid!'), 'maydan_google_player_hackuid');
  assert.equal(buildGoogleLocalStorageKey(''), 'six_aside_demo_local_v3');
});

test('sanitizePersonalTeamInput validates team name, formation, and color', () => {
  const bad = sanitizePersonalTeamInput({ teamName: 'ا' });
  assert.equal(bad.valid, false);

  const ok = sanitizePersonalTeamInput({
    teamName: '  نجوم الميدان 6v6  ',
    formation: '1-2-2',
    primaryColor: '#22c55e',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.teamName, 'نجوم الميدان 6v6');
  assert.equal(ok.formation, '1-2-2');
  assert.equal(ok.primaryColor, '#22c55e');

  const fallback = sanitizePersonalTeamInput({
    teamName: 'فريق الأبطال',
    formation: '9-9-9',
    primaryColor: 'javascript:alert(1)',
  });
  assert.equal(fallback.valid, true);
  assert.equal(fallback.formation, '2-2-1');
  assert.equal(fallback.primaryColor, '#FACC15');
});

test('isCaptainAuthorized ignores local user.role and trusts only Firebase isCaptainSession', () => {
  assert.equal(
    isCaptainAuthorized({ isFirebaseMode: false, isCaptainSession: false, localPlayerRole: 'admin' }),
    false
  );
  assert.equal(
    isCaptainAuthorized({ isFirebaseMode: false, isCaptainSession: true, localPlayerRole: 'admin' }),
    false
  );
  assert.equal(
    isCaptainAuthorized({ isFirebaseMode: true, isCaptainSession: false, localPlayerRole: 'admin' }),
    false
  );
  assert.equal(
    isCaptainAuthorized({ isFirebaseMode: true, isCaptainSession: true, localPlayerRole: 'player' }),
    true
  );
});

test('Sequential same-page transition (Captain -> Sign-out -> Player) clears all Captain flags and never leaks privileges', () => {
  // 1. Account A: Verified Captain logs in via resolveSession (admins/{uid} exists)
  const capRoute = resolvePostAuthRoute({
    status: 'ready',
    isCaptain: true,
    loginAuthTab: 'signin',
  });
  assert.equal(
    isCaptainAuthorized({
      isFirebaseMode: capRoute.attachCloudListeners,
      isCaptainSession: capRoute.isCaptainSession,
      localPlayerRole: 'admin',
    }),
    true
  );

  // 2. Sign out / Auth state becomes null
  const resetState = createCleanSessionFlags();
  assert.deepEqual(resetState, {
    isFirebaseMode: false,
    isGoogleStandardMode: false,
    googleJoinStatus: 'none',
    isCaptainSession: false,
    appStarted: false,
    db: null,
    user: null,
  });
  assert.equal(
    isCaptainAuthorized({
      isFirebaseMode: resetState.isFirebaseMode,
      isCaptainSession: resetState.isCaptainSession,
      localPlayerRole: 'admin',
    }),
    false
  );

  // 3. Account B: Non-captain team member logs in on the same page (even if player doc carried role: 'admin')
  const playerRoute = resolvePostAuthRoute({
    status: 'ready',
    isCaptain: false,
    loginAuthTab: 'signin',
  });
  assert.equal(playerRoute.isCaptainSession, false);
  assert.equal(
    isCaptainAuthorized({
      isFirebaseMode: playerRoute.attachCloudListeners,
      isCaptainSession: playerRoute.isCaptainSession,
      localPlayerRole: 'admin',
    }),
    false
  );

  // 4. Account C: New standard Google user without invite code on the same page
  const stdRoute = resolvePostAuthRoute({
    status: 'needs_join',
    isCaptain: false,
    loginAuthTab: 'signin',
  });
  assert.equal(stdRoute.isCaptainSession, false);
  assert.equal(
    isCaptainAuthorized({
      isFirebaseMode: stdRoute.attachCloudListeners,
      isCaptainSession: stdRoute.isCaptainSession,
      localPlayerRole: 'admin',
    }),
    false
  );
});

test('isFriendsModeEnabled defaults to true unless explicitly disabled', () => {
  assert.equal(isFriendsModeEnabled(null), true);
  assert.equal(isFriendsModeEnabled(undefined), true);
  assert.equal(isFriendsModeEnabled({}), true);
  assert.equal(isFriendsModeEnabled({ friendsMode: true }), true);
  assert.equal(isFriendsModeEnabled({ friendsMode: false }), false);
});

test('switchTabGuard redirects admin tab to fifa when session is not verified Captain', () => {
  const blockedLocal = switchTabGuard('admin', {
    isFirebaseMode: false,
    isCaptainSession: false,
    localPlayerRole: 'admin',
  });
  assert.deepEqual(blockedLocal, { tab: 'fifa', blockedAdmin: true });

  const blockedCloudPlayer = switchTabGuard('admin', {
    isFirebaseMode: true,
    isCaptainSession: false,
    localPlayerRole: 'admin',
  });
  assert.deepEqual(blockedCloudPlayer, { tab: 'fifa', blockedAdmin: true });

  const allowedCaptain = switchTabGuard('admin', {
    isFirebaseMode: true,
    isCaptainSession: true,
    localPlayerRole: 'player',
  });
  assert.deepEqual(allowedCaptain, { tab: 'admin', blockedAdmin: false });

  const allowedStats = switchTabGuard('stats', {
    isFirebaseMode: false,
    isCaptainSession: false,
  });
  assert.deepEqual(allowedStats, { tab: 'stats', blockedAdmin: false });
});

test('evaluateWipeGuard enforces verified Captain, session backup download, double-confirm checkbox, and word حذف', () => {
  assert.equal(
    evaluateWipeGuard({
      isFirebaseMode: true,
      isCaptainSession: false,
      localPlayerRole: 'admin',
      backupDownloaded: true,
      secondConfirmed: true,
      confirmText: 'حذف',
    }).missingStep,
    'unauthorized'
  );

  assert.equal(
    evaluateWipeGuard({
      isFirebaseMode: true,
      isCaptainSession: true,
      backupDownloaded: false,
      secondConfirmed: true,
      confirmText: 'حذف',
    }).missingStep,
    'backup'
  );

  assert.equal(
    evaluateWipeGuard({
      isFirebaseMode: true,
      isCaptainSession: true,
      backupDownloaded: true,
      secondConfirmed: false,
      confirmText: 'حذف',
    }).missingStep,
    'double_confirm'
  );

  assert.equal(
    evaluateWipeGuard({
      isFirebaseMode: true,
      isCaptainSession: true,
      backupDownloaded: true,
      secondConfirmed: true,
      confirmText: 'delete',
    }).missingStep,
    'confirm_word'
  );

  const ok = evaluateWipeGuard({
    isFirebaseMode: true,
    isCaptainSession: true,
    backupDownloaded: true,
    secondConfirmed: true,
    confirmText: ' حذف ',
  });
  assert.deepEqual(ok, { canWipe: true, missingStep: null, missingStepAr: '' });
});

test('sanitizePlayerDisplayName validates, trims, collapses whitespace, and clamps length', () => {
  assert.equal(sanitizePlayerDisplayName('').valid, false);
  assert.equal(sanitizePlayerDisplayName('   ').valid, false);
  assert.equal(sanitizePlayerDisplayName('أ').valid, false);

  const ok = sanitizePlayerDisplayName('  أبو   فهد  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.name, 'أبو فهد');

  const long = sanitizePlayerDisplayName('أ'.repeat(70));
  assert.equal(long.valid, true);
  assert.equal(long.name.length, 40);
});

test('resolveEffectivePlayerName uses Google displayName ONLY on first login and NEVER overwrites a custom saved pitch name', () => {
  // First login: no saved name -> uses Google displayName
  const firstLogin = resolveEffectivePlayerName({
    savedName: '',
    googleDisplayName: 'Ammar Faraj',
    email: 'ammar@example.com',
  });
  assert.deepEqual(firstLogin, { name: 'Ammar Faraj', usedGoogleDefault: true });

  // Subsequent login: player customized pitch nickname -> MUST NOT be replaced by Google displayName
  const subsequentLogin = resolveEffectivePlayerName({
    savedName: 'أبو فهد',
    googleDisplayName: 'Ammar Faraj',
    email: 'ammar@example.com',
  });
  assert.deepEqual(subsequentLogin, { name: 'أبو فهد', usedGoogleDefault: false });

  // First login with blank Google displayName -> falls back to email prefix, then fallback
  const emailFallback = resolveEffectivePlayerName({
    savedName: '   ',
    googleDisplayName: '',
    email: 'striker9@gmail.com',
  });
  assert.deepEqual(emailFallback, { name: 'striker9', usedGoogleDefault: true });

  const defaultFallback = resolveEffectivePlayerName({
    savedName: null,
    googleDisplayName: null,
    email: null,
    fallback: 'الكابتن',
  });
  assert.deepEqual(defaultFallback, { name: 'الكابتن', usedGoogleDefault: false });
});

test('resolveLivePlayerName resolves updated pitch name by id or ownerUid for attendance and voting views', () => {
  const roster = [
    { id: 'uid_1', ownerUid: 'uid_1', name: 'أبو فهد' },
    { id: 'p_2', ownerUid: 'uid_2', name: 'الصقر' },
  ];
  assert.equal(resolveLivePlayerName(roster, 'uid_1', 'uid_1', 'الاسم القديم'), 'أبو فهد');
  assert.equal(resolveLivePlayerName(roster, 'legacy_id', 'uid_2', 'كريم'), 'الصقر');
  assert.equal(resolveLivePlayerName(roster, 'removed_id', '', 'لاعب سابق'), 'لاعب سابق');
});

test('buildFirebaseAppConfig sets authDomain to chromatic-instrument-dpz3c.firebaseapp.com without mutating source config', () => {
  assert.equal(FIREBASE_AUTH_DOMAIN, 'chromatic-instrument-dpz3c.firebaseapp.com');
  const source = {
    projectId: 'chromatic-instrument-dpz3c',
    apiKey: 'AIzaTestKey',
    authDomain: 'maydan-6v6.pages.dev',
    firestoreDatabaseId: 'ai-studio-maydan6v6',
  };
  const resolved = buildFirebaseAppConfig(source);
  assert.equal(resolved.authDomain, 'chromatic-instrument-dpz3c.firebaseapp.com');
  assert.equal(resolved.projectId, source.projectId);
  assert.equal(resolved.apiKey, source.apiKey);
  assert.equal(resolved.firestoreDatabaseId, source.firestoreDatabaseId);
  assert.equal(source.authDomain, 'maydan-6v6.pages.dev');
});

test('formatGoogleAuthError always includes real error.code and error.message in Arabic and English', () => {
  const popupBlockedAr = formatGoogleAuthError(
    { code: 'auth/popup-blocked', message: 'Firebase: Error (auth/popup-blocked).' },
    'ar'
  );
  assert.equal(popupBlockedAr.code, 'auth/popup-blocked');
  assert.equal(popupBlockedAr.rawMessage, 'Firebase: Error (auth/popup-blocked).');
  assert.equal(popupBlockedAr.isPopupBlocked, true);
  assert.equal(popupBlockedAr.isUserCancelled, false);
  assert.match(popupBlockedAr.message, /النافذة المنبثقة/);
  assert.match(popupBlockedAr.message, /auth\/popup-blocked/);
  assert.match(popupBlockedAr.message, /Firebase: Error \(auth\/popup-blocked\)\./);

  const popupBlockedEn = formatGoogleAuthError(
    { code: 'auth/popup-blocked', message: 'Popup was blocked' },
    'en'
  );
  assert.equal(popupBlockedEn.isPopupBlocked, true);
  assert.match(popupBlockedEn.message, /pop-ups/i);
  assert.match(popupBlockedEn.message, /auth\/popup-blocked: Popup was blocked/);

  const closedByUserAr = formatGoogleAuthError(
    { code: 'auth/popup-closed-by-user', message: 'Firebase: Error (auth/popup-closed-by-user).' },
    'ar'
  );
  assert.equal(closedByUserAr.isUserCancelled, true);
  assert.match(closedByUserAr.message, /auth\/popup-closed-by-user/);

  const unauthDomainAr = formatGoogleAuthError(
    { code: 'auth/unauthorized-domain', message: 'Firebase: Error (auth/unauthorized-domain).' },
    'ar'
  );
  assert.match(unauthDomainAr.message, /chromatic-instrument-dpz3c\.firebaseapp\.com/);
  assert.match(unauthDomainAr.message, /auth\/unauthorized-domain/);

  const networkEn = formatGoogleAuthError(
    { code: 'auth/network-request-failed', message: 'Network failed' },
    'en'
  );
  assert.match(networkEn.message, /auth\/network-request-failed: Network failed/);

  const fallbackAr = formatGoogleAuthError(new Error('unexpected crash'), 'ar');
  assert.equal(fallbackAr.code, 'auth/unknown');
  assert.equal(fallbackAr.rawMessage, 'unexpected crash');
  assert.match(fallbackAr.message, /auth\/unknown: unexpected crash/);
});

test('isIosStandalonePwa detects iPhone/iPad standalone mode accurately', () => {
  assert.equal(
    isIosStandalonePwa('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15', true, false),
    true
  );
  assert.equal(
    isIosStandalonePwa('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15', false, true),
    true
  );
  assert.equal(
    isIosStandalonePwa('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15', false, false),
    false
  );
  assert.equal(
    isIosStandalonePwa('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36', true, true),
    false
  );
});

test('shouldFallbackToRedirectAuth triggers on popup-blocked, unsupported env, or iOS standalone PWA, never on user cancel', () => {
  assert.equal(shouldFallbackToRedirectAuth('auth/popup-blocked'), true);
  assert.equal(shouldFallbackToRedirectAuth('auth/operation-not-supported-in-this-environment'), true);
  assert.equal(shouldFallbackToRedirectAuth('auth/popup-closed-by-user'), false);
  assert.equal(shouldFallbackToRedirectAuth('auth/cancelled-popup-request'), false);
  assert.equal(shouldFallbackToRedirectAuth('auth/network-request-failed'), false);
  assert.equal(shouldFallbackToRedirectAuth('auth/unknown', { isIosStandalone: true }), true);
});

test('resolveInitialBootMode always opens appShell immediately without blocking loader or forced login screen', () => {
  const localGuest = resolveInitialBootMode({
    hasCachedCloudSnapshot: false,
    hasLastUid: false,
  });
  assert.equal(localGuest.openAppShellImmediately, true);
  assert.equal(localGuest.blockOnLoginScreen, false);
  assert.equal(localGuest.mode, 'local_workspace_shell');

  const cloudCached = resolveInitialBootMode({
    hasCachedCloudSnapshot: true,
    hasLastUid: true,
  });
  assert.equal(cloudCached.openAppShellImmediately, true);
  assert.equal(cloudCached.blockOnLoginScreen, false);
  assert.equal(cloudCached.mode, 'cached_cloud_shell');
});


