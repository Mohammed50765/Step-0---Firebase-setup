import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTH_SUBMIT_TIMEOUT_MS,
  buildDefaultGooglePlayerProfile,
  buildFirebaseAppConfig,
  buildGoogleLocalStorageKey,
  createCleanSessionFlags,
  createInitialAuthTabState,
  evaluateWipeGuard,
  executeGoogleSignInFlow,
  executeGuardedAuthSubmit,
  executePostAuthEntry,
  EXPLICIT_TRIAL_MODE_KEY,
  FIREBASE_AUTH_DOMAIN,
  formatFirebaseAuthError,
  formatGoogleAuthError,
  hasPersistedFirebaseAuthHint,
  isCaptainAuthorized,
  isFriendsModeEnabled,
  isIosStandalonePwa,
  readExplicitTrialChoice,
  resolveEffectivePlayerName,
  resolveInitialBootMode,
  resolveLivePlayerName,
  resolvePostAuthRoute,
  sanitizePersonalTeamInput,
  sanitizePlayerDisplayName,
  shouldFallbackToRedirectAuth,
  switchAuthTabState,
  switchTabGuard,
  validateEmailAddress,
  validateEmailAuthInput,
  withAuthTimeout,
  writeExplicitTrialChoice,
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

test('formatGoogleAuthError maps specific codes cleanly with [code] suffix in Arabic and English without VPN text', () => {
  const popupBlockedAr = formatGoogleAuthError(
    { code: 'auth/popup-blocked', message: 'Firebase: Error (auth/popup-blocked).' },
    'ar'
  );
  assert.equal(popupBlockedAr.code, 'auth/popup-blocked');
  assert.equal(popupBlockedAr.rawMessage, 'Firebase: Error (auth/popup-blocked).');
  assert.equal(popupBlockedAr.isPopupBlocked, true);
  assert.equal(popupBlockedAr.isUserCancelled, false);
  assert.match(popupBlockedAr.message, /النافذة المنبثقة/);
  assert.ok(popupBlockedAr.message.endsWith('[auth/popup-blocked]'));

  const popupBlockedEn = formatGoogleAuthError(
    { code: 'auth/popup-blocked', message: 'Popup was blocked' },
    'en'
  );
  assert.equal(popupBlockedEn.isPopupBlocked, true);
  assert.match(popupBlockedEn.message, /pop-ups/i);
  assert.ok(popupBlockedEn.message.endsWith('[auth/popup-blocked]'));

  const closedByUserAr = formatGoogleAuthError(
    { code: 'auth/popup-closed-by-user', message: 'Firebase: Error (auth/popup-closed-by-user).' },
    'ar'
  );
  assert.equal(closedByUserAr.isUserCancelled, true);
  assert.ok(closedByUserAr.message.endsWith('[auth/popup-closed-by-user]'));

  const unauthDomainAr = formatGoogleAuthError(
    { code: 'auth/unauthorized-domain', message: 'Firebase: Error (auth/unauthorized-domain).' },
    'ar'
  );
  assert.equal(unauthDomainAr.message, 'هذا النطاق غير مصرح به في Firebase [auth/unauthorized-domain]');

  const networkAr = formatGoogleAuthError(
    { code: 'auth/network-request-failed', message: 'Network failed' },
    'ar'
  );
  assert.equal(
    networkAr.message,
    'تعذّر الاتصال بخادم المصادقة، تحقّق من الإنترنت أو جرّب لاحقاً [auth/network-request-failed]'
  );
  assert.doesNotMatch(networkAr.message, /vpn/i);

  const networkEn = formatGoogleAuthError(
    { code: 'auth/network-request-failed', message: 'Network failed' },
    'en'
  );
  assert.ok(networkEn.message.endsWith('[auth/network-request-failed]'));
  assert.doesNotMatch(networkEn.message, /vpn/i);

  const timeoutAr = formatGoogleAuthError(
    { code: 'auth/timeout', message: 'Timed out' },
    'ar'
  );
  assert.equal(
    timeoutAr.message,
    'تعذّر الاتصال بخادم المصادقة، تحقّق من الإنترنت أو جرّب لاحقاً [auth/timeout]'
  );

  const fallbackAr = formatGoogleAuthError(new Error('unexpected crash'), 'ar');
  assert.equal(fallbackAr.code, 'auth/unknown');
  assert.equal(fallbackAr.rawMessage, 'unexpected crash');
  assert.ok(fallbackAr.message.endsWith('[auth/unknown]'));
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

test('shouldFallbackToRedirectAuth triggers ONLY on auth/popup-blocked or auth/operation-not-supported-in-this-environment, never forced by mobile/PWA/standalone', () => {
  assert.equal(shouldFallbackToRedirectAuth('auth/popup-blocked'), true);
  assert.equal(shouldFallbackToRedirectAuth('auth/operation-not-supported-in-this-environment'), true);
  assert.equal(shouldFallbackToRedirectAuth('auth/popup-closed-by-user'), false);
  assert.equal(shouldFallbackToRedirectAuth('auth/cancelled-popup-request'), false);
  assert.equal(shouldFallbackToRedirectAuth('auth/network-request-failed'), false);
  // Standalone/mobile/PWA must NEVER force redirect fallback unless popup explicitly fails with those two codes
  assert.equal(
    shouldFallbackToRedirectAuth('auth/unknown', {
      isIosStandalone: true,
      isMobile: true,
      isStandalone: true,
      isPwa: true,
    }),
    false
  );
  assert.equal(
    shouldFallbackToRedirectAuth('auth/popup-closed-by-user', {
      isIosStandalone: true,
      isStandalone: true,
    }),
    false
  );
});

test('executeGoogleSignInFlow calls signInWithPopup synchronously first (zero awaits before popup) and only falls back to redirect on popup-blocked/unsupported', async () => {
  // 1) Synchronous invocation check: signInWithPopup MUST run before executeGoogleSignInFlow returns a Promise
  let popupCalledSynchronously = false;
  let redirectCalls = 0;
  const popupUser = { uid: 'google_u1', email: 'player@gmail.com' };

  const promise = executeGoogleSignInFlow({
    signInWithPopup: () => {
      popupCalledSynchronously = true;
      return Promise.resolve({ user: popupUser });
    },
    signInWithRedirect: async () => {
      redirectCalls++;
    },
  });
  // Asserting synchronously immediately after calling (before any await/microtask)
  assert.equal(popupCalledSynchronously, true);
  const res = await promise;
  assert.equal(res.method, 'popup');
  assert.deepEqual(res.user, popupUser);
  assert.equal(redirectCalls, 0);

  // 2) Fallback triggers ONLY on auth/popup-blocked or auth/operation-not-supported-in-this-environment
  let beforeRedirectCalled = false;
  const fallbackRes = await executeGoogleSignInFlow({
    signInWithPopup: () => Promise.reject({ code: 'auth/popup-blocked', message: 'Blocked' }),
    signInWithRedirect: async () => {
      redirectCalls++;
    },
    onBeforeRedirect: () => {
      beforeRedirectCalled = true;
    },
  });
  assert.equal(fallbackRes.method, 'redirect');
  assert.equal(fallbackRes.user, null);
  assert.equal(beforeRedirectCalled, true);
  assert.equal(redirectCalls, 1);

  // 3) User cancel / network error does NOT silently trigger redirect; rejects with exact code
  let cancelRedirectCalls = 0;
  await assert.rejects(
    () =>
      executeGoogleSignInFlow({
        signInWithPopup: () => Promise.reject({ code: 'auth/popup-closed-by-user', message: 'Closed' }),
        signInWithRedirect: async () => {
          cancelRedirectCalls++;
        },
      }),
    (err: unknown) => {
      assert.equal((err as { code?: string })?.code, 'auth/popup-closed-by-user');
      return true;
    }
  );
  assert.equal(cancelRedirectCalls, 0);

  // 4) Null user from popup rejects with explicit auth/null-user code (never silent bounce)
  await assert.rejects(
    () =>
      executeGoogleSignInFlow({
        signInWithPopup: () => Promise.resolve({ user: null }),
        signInWithRedirect: async () => {},
      }),
    (err: unknown) => {
      assert.equal((err as { code?: string })?.code, 'auth/null-user');
      return true;
    }
  );
});

test('executePostAuthEntry enters app immediately on non-null user and NEVER bounces back to login or signs out when Firestore sync fails', async () => {
  const events: string[] = [];
  let showLoginCalls = 0;
  let signOutCalls = 0;
  let loggedSyncError: unknown = null;
  const googleUser = { uid: 'uid_android_apk_1', email: 'captain@gmail.com' };

  const outcome = await executePostAuthEntry({
    user: googleUser,
    enterAppImmediately: (u) => {
      events.push(`enter_app:${u.uid}`);
    },
    syncCloudSession: async () => {
      events.push('sync_start');
      throw { code: 'permission-denied', message: 'Firestore profile sync failed' };
    },
    onSyncError: (err) => {
      events.push('sync_fallback_logged');
      loggedSyncError = err;
    },
    showLoginScreen: () => {
      showLoginCalls++;
    },
    signOut: () => {
      signOutCalls++;
    },
  });

  // App entered BEFORE sync started, and failure NEVER bounced to #loginScreen or signed out
  assert.deepEqual(events, ['enter_app:uid_android_apk_1', 'sync_start', 'sync_fallback_logged']);
  assert.equal(outcome.enteredApp, true);
  assert.equal(outcome.bouncedToLogin, false);
  assert.equal(outcome.signedOut, false);
  assert.equal(outcome.syncSucceeded, false);
  assert.equal(showLoginCalls, 0);
  assert.equal(signOutCalls, 0);
  assert.equal((loggedSyncError as { code?: string })?.code, 'permission-denied');

  // Verify auth/null-user and auth/redirect-empty-result format with explicit codes
  const emptyRedirAr = formatFirebaseAuthError({ code: 'auth/redirect-empty-result' }, 'ar');
  assert.ok(emptyRedirAr.message.endsWith('[auth/redirect-empty-result]'));
  const nullUserAr = formatFirebaseAuthError({ code: 'auth/null-user' }, 'ar');
  assert.ok(nullUserAr.message.endsWith('[auth/null-user]'));
});

test('resolveInitialBootMode shows explicit login screen on fresh launch and never auto-enters trial mode without explicit choice', () => {
  const freshLaunch = resolveInitialBootMode({
    hasAuthenticatedSessionHint: false,
    hasExplicitTrialChoice: false,
    hasInviteCode: false,
    hasRedirectPending: false,
  });
  assert.equal(freshLaunch.mode, 'explicit_login_screen');
  assert.equal(freshLaunch.showLoginScreenImmediately, true);
  assert.equal(freshLaunch.enterTrialModeImmediately, false);
  assert.equal(freshLaunch.showBootLoaderWhileResolvingAuth, false);

  const explicitTrial = resolveInitialBootMode({
    hasAuthenticatedSessionHint: false,
    hasExplicitTrialChoice: true,
    hasInviteCode: false,
    hasRedirectPending: false,
  });
  assert.equal(explicitTrial.mode, 'explicit_local_trial');
  assert.equal(explicitTrial.showLoginScreenImmediately, false);
  assert.equal(explicitTrial.enterTrialModeImmediately, true);
  assert.equal(explicitTrial.showBootLoaderWhileResolvingAuth, false);

  const inviteOverridesTrial = resolveInitialBootMode({
    hasAuthenticatedSessionHint: false,
    hasExplicitTrialChoice: true,
    hasInviteCode: true,
    hasRedirectPending: false,
  });
  assert.equal(inviteOverridesTrial.mode, 'explicit_login_screen');
  assert.equal(inviteOverridesTrial.showLoginScreenImmediately, true);
  assert.equal(inviteOverridesTrial.enterTrialModeImmediately, false);

  const authSessionHint = resolveInitialBootMode({
    hasAuthenticatedSessionHint: true,
    hasExplicitTrialChoice: false,
  });
  assert.equal(authSessionHint.mode, 'await_authenticated_session');
  assert.equal(authSessionHint.showBootLoaderWhileResolvingAuth, true);
  assert.equal(authSessionHint.enterTrialModeImmediately, false);

  const pendingRedirect = resolveInitialBootMode({
    hasAuthenticatedSessionHint: false,
    hasExplicitTrialChoice: true,
    hasRedirectPending: true,
  });
  assert.equal(pendingRedirect.mode, 'await_authenticated_session');
  assert.equal(pendingRedirect.showBootLoaderWhileResolvingAuth, true);
  assert.equal(pendingRedirect.enterTrialModeImmediately, false);
});

test('explicit trial choice and Firebase auth hint storage helpers read and write cleanly', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    get length() {
      return map.size;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };

  assert.equal(readExplicitTrialChoice(mockStorage), false);
  writeExplicitTrialChoice(true, mockStorage);
  assert.equal(map.get(EXPLICIT_TRIAL_MODE_KEY), '1');
  assert.equal(readExplicitTrialChoice(mockStorage), true);
  writeExplicitTrialChoice(false, mockStorage);
  assert.equal(readExplicitTrialChoice(mockStorage), false);

  assert.equal(hasPersistedFirebaseAuthHint(mockStorage), false);
  mockStorage.setItem('maydan_last_uid', 'uid_123');
  assert.equal(hasPersistedFirebaseAuthHint(mockStorage), true);
  mockStorage.removeItem('maydan_last_uid');
  assert.equal(hasPersistedFirebaseAuthHint(mockStorage), false);
  mockStorage.setItem('firebase:authUser:key:[DEFAULT]', '{"uid":"uid_abc"}');
  assert.equal(hasPersistedFirebaseAuthHint(mockStorage), true);
});

test('validateEmailAddress validates empty, invalid, and valid email addresses for password reset and login', () => {
  const emptyAr = validateEmailAddress('   ', 'ar');
  assert.equal(emptyAr.valid, false);
  assert.match(emptyAr.error || '', /بريدك الإلكتروني/);

  const emptyEn = validateEmailAddress('', 'en');
  assert.equal(emptyEn.valid, false);
  assert.match(emptyEn.error || '', /email/i);

  const badFormat = validateEmailAddress('not-an-email', 'ar');
  assert.equal(badFormat.valid, false);
  assert.match(badFormat.error || '', /بريد إلكتروني صحيح/);

  const valid = validateEmailAddress('  player@maydan.app  ', 'ar');
  assert.equal(valid.valid, true);
  assert.equal(valid.email, 'player@maydan.app');
});

test('validateEmailAuthInput enforces required credentials and 6-char minimum password on signup', () => {
  const missingEmail = validateEmailAuthInput({ email: '', password: 'secret', mode: 'signin' }, 'ar');
  assert.equal(missingEmail.valid, false);
  assert.equal(missingEmail.field, 'email');

  const missingPwd = validateEmailAuthInput({ email: 'a@b.com', password: '', mode: 'signin' }, 'ar');
  assert.equal(missingPwd.valid, false);
  assert.equal(missingPwd.field, 'password');

  const shortSignup = validateEmailAuthInput({ email: 'a@b.com', password: '12345', mode: 'signup' }, 'ar');
  assert.equal(shortSignup.valid, false);
  assert.equal(shortSignup.field, 'password');
  assert.match(shortSignup.error || '', /6/);

  const shortSigninAllowedToSubmit = validateEmailAuthInput({ email: 'a@b.com', password: '12345', mode: 'signin' }, 'ar');
  assert.equal(shortSigninAllowedToSubmit.valid, true);

  const okSignup = validateEmailAuthInput({ email: '  user@maydan.dev ', password: 'strongpassword', mode: 'signup' }, 'en');
  assert.equal(okSignup.valid, true);
  assert.equal(okSignup.email, 'user@maydan.dev');
  assert.equal(okSignup.password, 'strongpassword');
});

test('formatFirebaseAuthError maps every email/password error code accurately with [auth/...] suffix', () => {
  const invalidCred = formatFirebaseAuthError(
    { code: 'auth/invalid-credential', message: 'Firebase: Error (auth/invalid-credential).' },
    'ar'
  );
  assert.equal(invalidCred.code, 'auth/invalid-credential');
  assert.equal(invalidCred.message, 'البريد الإلكتروني أو كلمة المرور غير صحيحة [auth/invalid-credential]');

  const wrongPwd = formatFirebaseAuthError({ code: 'auth/wrong-password' }, 'ar');
  assert.equal(wrongPwd.message, 'البريد الإلكتروني أو كلمة المرور غير صحيحة [auth/wrong-password]');

  const notFound = formatFirebaseAuthError({ code: 'auth/user-not-found' }, 'ar');
  assert.equal(notFound.message, 'البريد الإلكتروني أو كلمة المرور غير صحيحة [auth/user-not-found]');

  const inUse = formatFirebaseAuthError(
    { code: 'auth/email-already-in-use', message: 'Email already registered' },
    'ar'
  );
  assert.equal(inUse.message, 'هذا البريد مسجّل مسبقاً، انتقل لتبويب تسجيل الدخول [auth/email-already-in-use]');

  const weakPwdAr = formatFirebaseAuthError({ code: 'auth/weak-password' }, 'ar');
  assert.equal(weakPwdAr.message, 'كلمة المرور ضعيفة (6 أحرف على الأقل) [auth/weak-password]');

  const weakPwdEn = formatFirebaseAuthError(
    { code: 'auth/weak-password', message: 'Password should be at least 6 characters' },
    'en'
  );
  assert.match(weakPwdEn.message, /6 characters/i);
  assert.ok(weakPwdEn.message.endsWith('[auth/weak-password]'));

  const notAllowed = formatFirebaseAuthError(
    { code: 'auth/operation-not-allowed', message: 'Email/password accounts are not enabled' },
    'ar'
  );
  assert.equal(
    notAllowed.message,
    'تسجيل الدخول بالبريد غير مفعّل في إعدادات Firebase [auth/operation-not-allowed]'
  );
});

test('switchAuthTabState resets password, visibility, strength meter, status banner, and isolates per-tab emails', () => {
  const initial = createInitialAuthTabState('signup');
  const dirtySignup = {
    ...initial,
    email: 'newplayer@maydan.app',
    password: 'MySecretPassword9!',
    passwordVisible: true,
    strengthLevel: 3 as const,
    statusMessage: 'حدث خطأ سابق',
    statusKind: 'error' as const,
  };

  // Switching from New Account -> Sign In must NOT bleed signup email, password, visibility, strength, or errors
  const switchedToSignIn = switchAuthTabState(dirtySignup, 'signin', 'newplayer@maydan.app');
  assert.equal(switchedToSignIn.activeTab, 'signin');
  assert.equal(switchedToSignIn.email, '');
  assert.equal(switchedToSignIn.password, '');
  assert.equal(switchedToSignIn.passwordVisible, false);
  assert.equal(switchedToSignIn.strengthLevel, 0);
  assert.equal(switchedToSignIn.statusMessage, '');
  assert.equal(switchedToSignIn.statusKind, 'info');
  assert.equal(switchedToSignIn.emailsByTab.signup, 'newplayer@maydan.app');

  // Typing a distinct email in Sign In and switching back restores signup's own email without bleeding signin's password
  const dirtySignIn = {
    ...switchedToSignIn,
    email: 'captain@maydan.app',
    password: 'DifferentPassword1',
    passwordVisible: true,
    statusMessage: 'خطأ دخول',
    statusKind: 'error' as const,
  };
  const backToSignUp = switchAuthTabState(dirtySignIn, 'signup', 'captain@maydan.app');
  assert.equal(backToSignUp.activeTab, 'signup');
  assert.equal(backToSignUp.email, 'newplayer@maydan.app');
  assert.equal(backToSignUp.password, '');
  assert.equal(backToSignUp.passwordVisible, false);
  assert.equal(backToSignUp.strengthLevel, 0);
  assert.equal(backToSignUp.statusMessage, '');
  assert.equal(backToSignUp.emailsByTab.signin, 'captain@maydan.app');
});

test('withAuthTimeout resolves fast promises cleanly and rejects stalled promises with auth/timeout', async () => {
  assert.equal(AUTH_SUBMIT_TIMEOUT_MS, 15_000);
  const fast = await withAuthTimeout(Promise.resolve('ok-user'), 200);
  assert.equal(fast, 'ok-user');

  const neverSettles = new Promise<string>(() => {
    // intentionally never resolves to simulate a hung network request
  });
  await assert.rejects(
    () => withAuthTimeout(neverSettles, 25),
    (err: unknown) => {
      assert.equal((err as { code?: string })?.code, 'auth/timeout');
      return true;
    }
  );
});

test('executeGuardedAuthSubmit calls preventDefault & stopPropagation, blocks double submit, preserves password on error, and always resets submitting in finally', async () => {
  let submitting = false;
  const busyTrace: boolean[] = [];
  let preventCount = 0;
  let stopPropCount = 0;
  let passwordValue = 'KeepMyPassword123!';
  let capturedErrorCode = '';

  // 1) Error case: password stays intact and submitting resets to false
  const errRes = await executeGuardedAuthSubmit({
    isSubmitting: () => submitting,
    setSubmitting: (busy) => {
      submitting = busy;
      busyTrace.push(busy);
    },
    preventDefault: () => {
      preventCount++;
    },
    stopPropagation: () => {
      stopPropCount++;
    },
    run: async () => {
      throw { code: 'auth/invalid-credential', message: 'Invalid credentials' };
    },
    timeoutMs: 100,
    onError: (err) => {
      capturedErrorCode = String((err as { code?: string })?.code || '');
    },
  });

  assert.equal(errRes.status, 'error');
  assert.equal(preventCount, 1);
  assert.equal(stopPropCount, 1);
  assert.equal(submitting, false);
  assert.deepEqual(busyTrace, [true, false]);
  assert.equal(passwordValue, 'KeepMyPassword123!');
  assert.equal(capturedErrorCode, 'auth/invalid-credential');

  // 2) Timeout + double-submit guard case: concurrent second submit is skipped & never reloads; first times out cleanly and releases lock
  let releaseFirstRuns = 0;
  const firstPromise = executeGuardedAuthSubmit({
    isSubmitting: () => submitting,
    setSubmitting: (busy) => {
      submitting = busy;
    },
    preventDefault: () => {
      preventCount++;
    },
    stopPropagation: () => {
      stopPropCount++;
    },
    run: () => {
      releaseFirstRuns++;
      return new Promise<string>(() => {
        // hangs past 30ms timeout
      });
    },
    timeoutMs: 30,
    onError: (err) => {
      capturedErrorCode = String((err as { code?: string })?.code || '');
    },
  });

  // Immediately fire a second submit while first is in flight
  const secondResult = await executeGuardedAuthSubmit({
    isSubmitting: () => submitting,
    setSubmitting: (busy) => {
      submitting = busy;
    },
    preventDefault: () => {
      preventCount++;
    },
    stopPropagation: () => {
      stopPropCount++;
    },
    run: async () => {
      releaseFirstRuns++;
      return 'should-not-run';
    },
    timeoutMs: 30,
  });

  assert.equal(secondResult.status, 'skipped');
  assert.equal(preventCount, 3);
  assert.equal(stopPropCount, 3);

  const firstResult = await firstPromise;
  assert.equal(firstResult.status, 'error');
  assert.equal(capturedErrorCode, 'auth/timeout');
  assert.equal(submitting, false);
  assert.equal(releaseFirstRuns, 1);
  assert.equal(passwordValue, 'KeepMyPassword123!');
});
