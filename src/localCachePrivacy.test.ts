import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRUSTED_DEVICE_AUTH_PREF_KEY,
  TRUSTED_DEVICE_CACHE_PREF_KEY,
  bootAuthPersistence,
  classifyAccountCleanupError,
  classifyConnectionError,
  collectAccountDeletionTeamCandidates,
  collectSensitiveStorageKeys,
  formatFirestoreUserError,
  isTrustedDeviceAuthEnabled,
  isTrustedDeviceCacheEnabled,
  isValidRecaptchaSiteKey,
  orchestrateAuthPersistencePreference,
  planTeamAccountCleanup,
  purgePersistentTeamSnapshots,
  resolveAuthPersistenceMode,
  resolveFirestoreCacheMode,
  resolveSnapshotCacheTarget,
  scrubAllAccountLocalCaches,
  setTrustedDeviceAuthPreference,
  setTrustedDeviceCachePreference,
  shouldAllowAuthAccountDeletion,
  shouldScrubAccountCaches,
  type StorageLikeFull,
} from './localCachePrivacy';

function makeMemoryStorage(initial: Record<string, string> = {}): StorageLikeFull {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(k: string) {
      return map.has(k) ? (map.get(k) ?? null) : null;
    },
    setItem(k: string, v: string) {
      map.set(k, String(v));
    },
    removeItem(k: string) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
  };
}

test('defaults Firestore cache to persistent, snapshots to localStorage, and Auth persistence to local unless explicitly set to false', () => {
  const ls = makeMemoryStorage();
  assert.equal(isTrustedDeviceCacheEnabled(ls), true);
  assert.equal(resolveFirestoreCacheMode(ls), 'persistent');
  assert.equal(resolveSnapshotCacheTarget(ls), 'local');

  assert.equal(isTrustedDeviceAuthEnabled(ls), true);
  assert.equal(resolveAuthPersistenceMode(ls), 'local');

  // Non-'false' values stay enabled; only explicit 'false' opts out to shared-device mode
  ls.setItem(TRUSTED_DEVICE_CACHE_PREF_KEY, '1');
  ls.setItem(TRUSTED_DEVICE_AUTH_PREF_KEY, 'yes');
  assert.equal(resolveFirestoreCacheMode(ls), 'persistent');
  assert.equal(resolveSnapshotCacheTarget(ls), 'local');
  assert.equal(resolveAuthPersistenceMode(ls), 'local');

  ls.setItem(TRUSTED_DEVICE_CACHE_PREF_KEY, 'false');
  ls.setItem(TRUSTED_DEVICE_AUTH_PREF_KEY, 'false');
  assert.equal(isTrustedDeviceCacheEnabled(ls), false);
  assert.equal(resolveFirestoreCacheMode(ls), 'memory');
  assert.equal(resolveSnapshotCacheTarget(ls), 'session');
  assert.equal(isTrustedDeviceAuthEnabled(ls), false);
  assert.equal(resolveAuthPersistenceMode(ls), 'session');
});

test('toggles persistent localCache, localStorage snapshots, and local Auth persistence cleanly between true and explicit false', () => {
  const ls = makeMemoryStorage();
  const resOff = setTrustedDeviceCachePreference(false, ls);
  assert.equal(resOff.enabled, false);
  assert.equal(resOff.requiresReload, true);
  assert.equal(ls.getItem(TRUSTED_DEVICE_CACHE_PREF_KEY), 'false');
  assert.equal(isTrustedDeviceCacheEnabled(ls), false);
  assert.equal(resolveFirestoreCacheMode(ls), 'memory');
  assert.equal(resolveSnapshotCacheTarget(ls), 'session');

  const authOff = setTrustedDeviceAuthPreference(false, ls);
  assert.equal(authOff.enabled, false);
  assert.equal(authOff.mode, 'session');
  assert.equal(ls.getItem(TRUSTED_DEVICE_AUTH_PREF_KEY), 'false');
  assert.equal(resolveAuthPersistenceMode(ls), 'session');

  const resOn = setTrustedDeviceCachePreference(true, ls);
  assert.equal(resOn.enabled, true);
  assert.equal(resOn.requiresReload, true);
  assert.equal(isTrustedDeviceCacheEnabled(ls), true);
  assert.equal(resolveFirestoreCacheMode(ls), 'persistent');
  assert.equal(resolveSnapshotCacheTarget(ls), 'local');

  const authOn = setTrustedDeviceAuthPreference(true, ls);
  assert.equal(authOn.enabled, true);
  assert.equal(authOn.mode, 'local');
  assert.equal(resolveAuthPersistenceMode(ls), 'local');
});

test('purgePersistentTeamSnapshots removes ONLY persisted team snapshots while keeping prefs and join drafts', () => {
  const ls = makeMemoryStorage({
    maydan_team_cache_v1: '{"legacy":true}',
    maydan_team_cache_v1__uidA__team_alpha: '{"players":["A"]}',
    maydan_pending_join_code_v1: 'MT-ABCD-1234',
    maydan_data_saver: '1',
    maydan_lang: 'ar',
  });

  const removed = purgePersistentTeamSnapshots(ls);
  assert.equal(removed.length, 2);
  assert.equal(ls.getItem('maydan_team_cache_v1'), null);
  assert.equal(ls.getItem('maydan_team_cache_v1__uidA__team_alpha'), null);
  assert.equal(ls.getItem('maydan_pending_join_code_v1'), 'MT-ABCD-1234');
  assert.equal(ls.getItem('maydan_data_saver'), '1');
  assert.equal(ls.getItem('maydan_lang'), 'ar');
});

test('scrubAllAccountLocalCaches purges account-scoped keys while preserving display prefs and standalone local join drafts by default', () => {
  const ls = makeMemoryStorage({
    maydan_team_cache_v1: '{"legacy":true}',
    maydan_team_cache_v1__uidA__team_alpha: '{"players":["A"]}',
    maydan_team_cache_v1__uidB__team_beta: '{"players":["B"]}',
    maydan_privacy_ok_uidA: '1',
    maydan_google_player_uidA: 'p1',
    maydan_m6_migration_ckpt_v1: '{"targetTeamId":"t1"}',
    maydan_pending_join_code_v1: 'MT-ABCD-1234',
    maydan_data_saver: '1',
    maydan_lang: 'ar',
    [TRUSTED_DEVICE_CACHE_PREF_KEY]: 'true',
    [TRUSTED_DEVICE_AUTH_PREF_KEY]: 'true',
  });
  const ss = makeMemoryStorage({
    temp_token: 'abc',
    nav_tab: 'roster',
  });

  // By default, standalone local workspace keys (including pending join code) are preserved
  const keysDefault = collectSensitiveStorageKeys(ls);
  assert.equal(keysDefault.length, 6);

  // Explicit full device wipe includes local workspace keys unless preservePendingJoinDraft is set
  const keysWithLocalWorkspace = collectSensitiveStorageKeys(ls, { includeLocalWorkspace: true });
  assert.equal(keysWithLocalWorkspace.length, 7);

  const keysWithLocalWorkspaceKeepJoin = collectSensitiveStorageKeys(ls, {
    includeLocalWorkspace: true,
    preservePendingJoinDraft: true,
  });
  assert.equal(keysWithLocalWorkspaceKeepJoin.length, 6);

  const result = scrubAllAccountLocalCaches(ls, ss);
  assert.equal(result.removedLocalKeys.length, 6);
  assert.equal(result.clearedSession, true);

  // Every user/team cache key is gone
  assert.equal(ls.getItem('maydan_team_cache_v1'), null);
  assert.equal(ls.getItem('maydan_team_cache_v1__uidA__team_alpha'), null);
  assert.equal(ls.getItem('maydan_team_cache_v1__uidB__team_beta'), null);
  assert.equal(ls.getItem('maydan_privacy_ok_uidA'), null);
  assert.equal(ls.getItem('maydan_m6_migration_ckpt_v1'), null);
  // Standalone pending join draft stays intact across normal sign-out
  assert.equal(ls.getItem('maydan_pending_join_code_v1'), 'MT-ABCD-1234');
  assert.equal(ss.length, 0);

  // Non-PII device preferences remain intact
  assert.equal(ls.getItem('maydan_data_saver'), '1');
  assert.equal(ls.getItem('maydan_lang'), 'ar');
  assert.equal(ls.getItem(TRUSTED_DEVICE_CACHE_PREF_KEY), 'true');
  assert.equal(ls.getItem(TRUSTED_DEVICE_AUTH_PREF_KEY), 'true');
});

test('classifyAccountCleanupError distinguishes missing docs from permission/network failures and blocks Auth deletion on partial failure', () => {
  const notFound = classifyAccountCleanupError({ code: 'not-found', message: 'No document to update' });
  assert.equal(notFound.kind, 'not_found');
  assert.equal(notFound.ignorableForOptionalDoc, true);

  const perm = classifyAccountCleanupError({ code: 'permission-denied', message: 'Missing or insufficient permissions.' });
  assert.equal(perm.kind, 'permission_denied');
  assert.equal(perm.ignorableForOptionalDoc, false);

  const net = classifyAccountCleanupError({ code: 'unavailable', message: 'Network unavailable' });
  assert.equal(net.kind, 'network');
  assert.equal(net.ignorableForOptionalDoc, false);

  assert.equal(shouldAllowAuthAccountDeletion([]), true);
  assert.equal(
    shouldAllowAuthAccountDeletion([
      {
        step: 'delete_private_docs',
        path: 'teams/t1/members/u1/private',
        kind: perm.kind,
        code: perm.code,
        message: perm.message,
      },
    ]),
    false
  );
});

test('isValidRecaptchaSiteKey rejects empty, short, and placeholder values while accepting valid site keys', () => {
  assert.equal(isValidRecaptchaSiteKey(''), false);
  assert.equal(isValidRecaptchaSiteKey('short'), false);
  assert.equal(isValidRecaptchaSiteKey('YOUR_RECAPTCHA_SITE_KEY_HERE'), false);
  assert.equal(isValidRecaptchaSiteKey('placeholder_site_key_123456'), false);
  assert.equal(isValidRecaptchaSiteKey('6LcFakeRealLookingSiteKey_1234567890abcd'), true);
});

test('classifyConnectionError accurately distinguishes reachable permission-denied from offline, quota, config, and internal errors', () => {
  const perm = classifyConnectionError({ code: 'permission-denied', message: 'Missing or insufficient permissions.' });
  assert.equal(perm.reachable, true);
  assert.equal(perm.status, 'permission_denied_reachable');

  const off = classifyConnectionError(new Error('Failed to get document because the client is offline.'));
  assert.equal(off.reachable, false);
  assert.equal(off.status, 'offline');

  const quota = classifyConnectionError({ code: 'resource-exhausted', message: 'Quota exceeded.' });
  assert.equal(quota.reachable, false);
  assert.equal(quota.status, 'quota_exceeded');

  const cfg = classifyConnectionError({ code: 'invalid-argument', message: 'Invalid database ID.' });
  assert.equal(cfg.reachable, false);
  assert.equal(cfg.status, 'config_error');

  const internal = classifyConnectionError({ code: 'internal', message: 'Unexpected server failure.' });
  assert.equal(internal.reachable, false);
  assert.equal(internal.status, 'internal_error');
});

test('collectAccountDeletionTeamCandidates unions active teams with fresh user registry, owned, and pending teams while skipping legacy main', () => {
  const candidates = collectAccountDeletionTeamCandidates({
    activeTeamIds: ['team_active1', 'main', ''],
    userRegistryDoc: {
      teamIds: ['team_active1', 'team_soft_deleted', 'team_member2'],
      ownedTeamIds: ['team_solo_owned', 'team_deleted_owned'],
      pendingJoinTeamId: 'team_pending_join',
      activeTeamId: 'team_active1',
    },
  });

  assert.deepEqual(candidates, [
    'team_active1',
    'team_soft_deleted',
    'team_member2',
    'team_solo_owned',
    'team_deleted_owned',
    'team_pending_join',
  ]);
});

test('planTeamAccountCleanup selects Firestore-rules-safe cleanup path for active, solo, soft-deleted, and missing teams', () => {
  assert.equal(
    planTeamAccountCleanup({ id: 't1', founderUid: 'u1', memberCount: 4, deletedAt: null }, 'u1'),
    'block_active_founder_with_members'
  );
  assert.equal(
    planTeamAccountCleanup({ id: 't2', founderUid: 'u1', memberCount: 1, deletedAt: null }, 'u1'),
    'soft_delete_solo_owned'
  );
  assert.equal(
    planTeamAccountCleanup({ id: 't3', founderUid: 'u_other', memberCount: 8, deletedAt: null }, 'u1'),
    'leave_active_member'
  );
  assert.equal(
    planTeamAccountCleanup({ id: 't4', founderUid: 'u_other', memberCount: 8, deletedAt: 1700000000 }, 'u1'),
    'cleanup_soft_deleted_member'
  );
  assert.equal(
    planTeamAccountCleanup({ id: 't5', founderUid: 'u1', memberCount: 1, deletedAt: 1700000000 }, 'u1'),
    'cleanup_soft_deleted_founder'
  );
  assert.equal(planTeamAccountCleanup(null, 'u1'), 'cleanup_orphan_refs');
});

test('scrubAllAccountLocalCaches preserves standalone local workspace keys by default and clears them ONLY on explicit device wipe', () => {
  const ls = makeMemoryStorage({
    maydan_tactics_studio_v1: '{"customPlans":[{"id":"my_plan"}]}',
    maydan_gto_duel_history_v1: '[{"winRatePct":88}]',
    maydan_read_notifs_v2: '["notif_u1_m1"]',
    maydan_rating_meta_v1: '{"p1":{"roleOverride":"ST"}}',
    maydan_local_tab_badges_v1: '{"team":1700000000}',
    maydan_football_library_v1: '[{"id":"custom_item"}]',
    maydan_dual_match_timer_v1: '{"isRunning":true}',
    maydan_live_match_hud_v1: '{"liveOurScore":3}',
    maydan_lang: 'ar',
    maydan_font_scale: '1',
    maydan_welcome_guide_seen_v1: '1',
  });
  const ss = makeMemoryStorage({
    maydan_dual_match_timer_v1: '{"isRunning":true}',
    maydan_live_match_hud_v1: '{"liveOurScore":3}',
  });

  // Normal explicit sign-out purges ONLY the 4 account-scoped keys, preserving the 4 standalone local keys
  const res = scrubAllAccountLocalCaches(ls, ss);
  assert.equal(res.removedLocalKeys.length, 4);
  assert.equal(res.clearedSession, true);

  assert.equal(ls.getItem('maydan_read_notifs_v2'), null);
  assert.equal(ls.getItem('maydan_rating_meta_v1'), null);
  assert.equal(ls.getItem('maydan_local_tab_badges_v1'), null);
  assert.equal(ls.getItem('maydan_football_library_v1'), null);

  // Standalone local workspace keys stay preserved!
  assert.ok(ls.getItem('maydan_tactics_studio_v1'));
  assert.ok(ls.getItem('maydan_gto_duel_history_v1'));
  assert.ok(ls.getItem('maydan_dual_match_timer_v1'));
  assert.ok(ls.getItem('maydan_live_match_hud_v1'));
  assert.equal(ss.length, 0);

  // Explicit "مسح بيانات هذا الجهاز" (`includeLocalWorkspace: true`) clears standalone local keys too
  const wipeRes = scrubAllAccountLocalCaches(ls, ss, { includeLocalWorkspace: true });
  assert.equal(wipeRes.removedLocalKeys.length, 4);
  assert.equal(ls.getItem('maydan_tactics_studio_v1'), null);
  assert.equal(ls.getItem('maydan_gto_duel_history_v1'), null);
  assert.equal(ls.getItem('maydan_dual_match_timer_v1'), null);
  assert.equal(ls.getItem('maydan_live_match_hud_v1'), null);

  // Category A device UI preferences remain untouched even after full device wipe
  assert.equal(ls.getItem('maydan_lang'), 'ar');
  assert.equal(ls.getItem('maydan_font_scale'), '1');
  assert.equal(ls.getItem('maydan_welcome_guide_seen_v1'), '1');
});

test('scrubAllAccountLocalCaches NEVER deletes firebase:authUser:* tokens and preserves six_aside_demo_local_* by default', () => {
  const ls = makeMemoryStorage({
    six_aside_demo_local_v3: '{"players":[{"name":"Local"}]}',
    maydan_firestore_quota_v1: '{"date":"2026-11-28","totalReads":42}',
    'firebase:authUser:AIzaTest:[DEFAULT]': '{"uid":"u1"}',
    maydan_lang: 'ar',
    maydan_data_saver: '1',
  });
  const ss = makeMemoryStorage({
    session_cache: 'secret',
  });

  const res = scrubAllAccountLocalCaches(ls, ss);
  assert.equal(res.removedLocalKeys.length, 1);
  assert.equal(res.clearedSession, true);
  assert.equal(ls.getItem('maydan_firestore_quota_v1'), null);
  // Local workspace and Firebase Auth persistence MUST NOT be destroyed!
  assert.equal(ls.getItem('six_aside_demo_local_v3'), '{"players":[{"name":"Local"}]}');
  assert.equal(ls.getItem('firebase:authUser:AIzaTest:[DEFAULT]'), '{"uid":"u1"}');
  assert.equal(ss.length, 0);

  // Even explicit full device wipe must NEVER delete Firebase Auth's own storage key
  const wipeRes = scrubAllAccountLocalCaches(ls, ss, { includeLocalWorkspace: true });
  assert.equal(wipeRes.removedLocalKeys.length, 1);
  assert.equal(ls.getItem('six_aside_demo_local_v3'), null);
  assert.equal(ls.getItem('firebase:authUser:AIzaTest:[DEFAULT]'), '{"uid":"u1"}');
  assert.equal(ls.getItem('maydan_lang'), 'ar');
  assert.equal(ls.getItem('maydan_data_saver'), '1');
});

test('scrubAllAccountLocalCaches preserves scout draft progress by default and isolates account switches via onlyForUid', () => {
  const ls = makeMemoryStorage({
    maydan_scout_draft_progress_v1_u1: '{"step":"questions","qIndex":4}',
    maydan_read_notifs_v1: '["notif_1"]',
    maydan_football_library_overrides_v1: '[{"id":"custom_drill"}]',
    maydan_tunnel_entrance_played_v2: '1',
    maydan_team_cache_v1__uidA__team1: '{"team":"A"}',
    maydan_team_cache_v1__uidB__team2: '{"team":"B"}',
    maydan_last_session_meta_uidA: '{"role":"captain"}',
    maydan_last_session_meta_uidB: '{"role":"player"}',
    maydan_tunnel_sound_pref_v1: '1',
    maydan_lang: 'ar',
  });
  const ss = makeMemoryStorage();

  // Account switch A -> B targeting onlyForUid: 'uidA' removes uidA keys while keeping uidB & local workspace intact
  const switchRes = scrubAllAccountLocalCaches(ls, ss, { onlyForUid: 'uidA' });
  assert.ok(switchRes.removedLocalKeys.includes('maydan_team_cache_v1__uidA__team1'));
  assert.ok(switchRes.removedLocalKeys.includes('maydan_last_session_meta_uidA'));
  assert.equal(ls.getItem('maydan_team_cache_v1__uidA__team1'), null);
  assert.equal(ls.getItem('maydan_last_session_meta_uidA'), null);
  assert.equal(ls.getItem('maydan_team_cache_v1__uidB__team2'), '{"team":"B"}');
  assert.equal(ls.getItem('maydan_last_session_meta_uidB'), '{"role":"player"}');
  assert.ok(ls.getItem('maydan_scout_draft_progress_v1_u1'));

  // Explicit sign-out scrubs remaining account keys while keeping scout draft & prefs
  const signOutRes = scrubAllAccountLocalCaches(ls, ss);
  assert.ok(signOutRes.removedLocalKeys.includes('maydan_read_notifs_v1'));
  assert.ok(signOutRes.removedLocalKeys.includes('maydan_football_library_overrides_v1'));
  assert.ok(signOutRes.removedLocalKeys.includes('maydan_tunnel_entrance_played_v2'));
  assert.equal(ls.getItem('maydan_read_notifs_v1'), null);
  assert.equal(ls.getItem('maydan_football_library_overrides_v1'), null);
  assert.equal(ls.getItem('maydan_tunnel_entrance_played_v2'), null);
  assert.ok(ls.getItem('maydan_scout_draft_progress_v1_u1'));
  assert.equal(ls.getItem('maydan_tunnel_sound_pref_v1'), '1');
  assert.equal(ls.getItem('maydan_lang'), 'ar');
});

test('shouldScrubAccountCaches allows scrubbing ONLY on explicit sign-out or genuine account switch (prevUid !== nextUid)', () => {
  assert.equal(shouldScrubAccountCaches('boot', 'uidA', 'uidA'), false);
  assert.equal(shouldScrubAccountCaches('auth_null', 'uidA', null), false);
  assert.equal(shouldScrubAccountCaches('reload_same_user', 'uidA', 'uidA'), false);
  assert.equal(shouldScrubAccountCaches('enter_local', 'uidA', null), false);
  assert.equal(shouldScrubAccountCaches('account_switch', 'uidA', 'uidA'), false);
  assert.equal(shouldScrubAccountCaches('account_switch', null, 'uidB'), false);
  assert.equal(shouldScrubAccountCaches('account_switch', 'uidA', null), false);
  assert.equal(shouldScrubAccountCaches('account_switch', 'uidA', 'uidB'), true);
  assert.equal(shouldScrubAccountCaches('explicit_sign_out', 'uidA', null), true);
  assert.equal(shouldScrubAccountCaches('explicit_sign_out'), true);
});

test('setTrustedDeviceAuthPreference detects blocked or read-only storage instead of failing silently', () => {
  const blockedStorage: StorageLikeFull = {
    length: 0,
    key: () => null,
    getItem: () => null,
    setItem: () => {
      throw new Error('QuotaExceededError: private browsing');
    },
    removeItem: () => {
      throw new Error('SecurityError');
    },
    clear: () => {},
  };

  const res = setTrustedDeviceAuthPreference(true, blockedStorage);
  assert.equal(res.enabled, false);
  assert.equal(res.mode, 'session');
  assert.equal(res.persisted, false);
  assert.ok(res.storageError);

  // Storage that silently ignores writes (read-back verification fails)
  const silentNoopStorage: StorageLikeFull = {
    length: 0,
    key: () => null,
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
    clear: () => {},
  };
  const noopRes = setTrustedDeviceAuthPreference(true, silentNoopStorage);
  assert.equal(noopRes.enabled, false);
  assert.equal(noopRes.persisted, false);
  assert.equal(noopRes.storageError, 'storage_write_unverified');
});

test('orchestrateAuthPersistencePreference toggles cleanly between local and session without affecting Firestore cache preference', async () => {
  const ls = makeMemoryStorage();
  const appliedLayers: string[] = [];

  // 1. Default is local auth + persistent Firestore cache
  assert.equal(isTrustedDeviceAuthEnabled(ls), true);
  assert.equal(isTrustedDeviceCacheEnabled(ls), true);

  // 2. Apply local auth explicitly
  const onRes = await orchestrateAuthPersistencePreference(
    true,
    async (layer) => {
      appliedLayers.push(layer);
    },
    ls
  );
  assert.equal(onRes.enabled, true);
  assert.equal(onRes.mode, 'local');
  assert.equal(onRes.persisted, true);
  assert.equal(onRes.applied, true);
  assert.equal(onRes.fellBackToSession, false);
  assert.equal(onRes.layer, 'browserLocal');
  assert.equal(ls.getItem(TRUSTED_DEVICE_AUTH_PREF_KEY), 'true');
  // Strict isolation: Firestore persistent cache key must remain untouched!
  assert.equal(ls.getItem(TRUSTED_DEVICE_CACHE_PREF_KEY), null);
  assert.equal(resolveFirestoreCacheMode(ls), 'persistent');

  // 3. Opt-out explicitly to session
  const offRes = await orchestrateAuthPersistencePreference(
    false,
    async (layer) => {
      appliedLayers.push(layer);
    },
    ls
  );
  assert.equal(offRes.enabled, false);
  assert.equal(offRes.mode, 'session');
  assert.equal(offRes.applied, true);
  assert.equal(offRes.fellBackToSession, false);
  assert.equal(offRes.layer, 'browserSession');
  assert.equal(ls.getItem(TRUSTED_DEVICE_AUTH_PREF_KEY), 'false');
  assert.equal(isTrustedDeviceAuthEnabled(ls), false);
  assert.deepEqual(appliedLayers, ['browserLocal', 'browserSession']);
});

test('orchestrateAuthPersistencePreference tries indexedDBLocal fallback and reconciles stored pref to false when all local layers fail', async () => {
  const ls = makeMemoryStorage();
  const calls1: string[] = [];

  // Case A: browserLocal fails, indexedDBLocal succeeds -> stays local
  const idbRes = await orchestrateAuthPersistencePreference(
    true,
    async (layer) => {
      calls1.push(layer);
      if (layer === 'browserLocal') throw { code: 'auth/web-storage-unsupported', message: 'localStorage unavailable' };
    },
    ls
  );
  assert.equal(idbRes.enabled, true);
  assert.equal(idbRes.mode, 'local');
  assert.equal(idbRes.layer, 'indexedDBLocal');
  assert.equal(idbRes.fellBackToSession, false);
  assert.equal(ls.getItem(TRUSTED_DEVICE_AUTH_PREF_KEY), 'true');
  assert.deepEqual(calls1, ['browserLocal', 'indexedDBLocal']);

  // Case B: both browserLocal and indexedDBLocal fail -> falls back to session AND reconciles stored pref to 'false'!
  const calls2: string[] = [];
  const fallbackRes = await orchestrateAuthPersistencePreference(
    true,
    async (layer) => {
      calls2.push(layer);
      if (layer === 'browserLocal' || layer === 'indexedDBLocal') {
        throw { code: 'auth/operation-not-supported-in-this-environment', message: 'Restricted storage' };
      }
    },
    ls
  );
  assert.equal(fallbackRes.enabled, false);
  assert.equal(fallbackRes.mode, 'session');
  assert.equal(fallbackRes.requestedMode, 'local');
  assert.equal(fallbackRes.fellBackToSession, true);
  assert.equal(fallbackRes.layer, 'browserSession');
  assert.ok(fallbackRes.warningMessageAr && fallbackRes.warningMessageAr.length > 10);
  // Stored preference MUST be reconciled so localStorage matches actual Firebase mode
  assert.equal(isTrustedDeviceAuthEnabled(ls), false);
  assert.equal(ls.getItem(TRUSTED_DEVICE_AUTH_PREF_KEY), 'false');
  assert.deepEqual(calls2, ['browserLocal', 'indexedDBLocal', 'browserSession']);
});

test('bootAuthPersistence automatically applies browserLocal -> indexedDBLocal and falls back to browserSession only on failure', async () => {
  const ls = makeMemoryStorage();
  const callsOk: string[] = [];

  // Fresh boot with empty storage automatically activates browserLocal
  const okBoot = await bootAuthPersistence(async (layer) => {
    callsOk.push(layer);
  }, ls);
  assert.equal(okBoot.enabled, true);
  assert.equal(okBoot.mode, 'local');
  assert.equal(okBoot.layer, 'browserLocal');
  assert.equal(okBoot.fellBackToSession, false);
  assert.equal(isTrustedDeviceAuthEnabled(ls), true);
  assert.deepEqual(callsOk, ['browserLocal']);

  // Boot where browserLocal fails -> seamlessly falls back to indexedDBLocal
  const callsIdb: string[] = [];
  const idbBoot = await bootAuthPersistence(async (layer) => {
    callsIdb.push(layer);
    if (layer === 'browserLocal') throw new Error('localStorage blocked');
  }, ls);
  assert.equal(idbBoot.enabled, true);
  assert.equal(idbBoot.mode, 'local');
  assert.equal(idbBoot.layer, 'indexedDBLocal');
  assert.equal(idbBoot.fellBackToSession, false);
  assert.deepEqual(callsIdb, ['browserLocal', 'indexedDBLocal']);

  // Reload in restricted browser -> falls back to browserSession & reconciles stored preference to 'false'
  const callsSession: string[] = [];
  const fallbackBoot = await bootAuthPersistence(async (layer) => {
    callsSession.push(layer);
    if (layer === 'browserLocal' || layer === 'indexedDBLocal') {
      throw new Error('SecurityError');
    }
  }, ls);
  assert.equal(fallbackBoot.enabled, false);
  assert.equal(fallbackBoot.mode, 'session');
  assert.equal(fallbackBoot.layer, 'browserSession');
  assert.equal(fallbackBoot.fellBackToSession, true);
  assert.equal(isTrustedDeviceAuthEnabled(ls), false);
  assert.deepEqual(callsSession, ['browserLocal', 'indexedDBLocal', 'browserSession']);
});

test('formatFirestoreUserError surfaces clear root-cause messages for Firestore error codes and JSON envelopes', () => {
  const permAr = formatFirestoreUserError(
    { code: 'permission-denied', message: 'Missing or insufficient permissions.', path: 'users/u1/personalCard/profile' },
    'ar'
  );
  assert.ok(permAr.includes('permission-denied'));
  assert.ok(permAr.includes('users/u1/personalCard/profile'));

  const permEn = formatFirestoreUserError(
    new Error(JSON.stringify({ code: 'permission-denied', error: 'Missing or insufficient permissions.', path: 'users/u1/personalCard/profile' })),
    'en'
  );
  assert.ok(permEn.includes('permission-denied'));
  assert.ok(permEn.includes('users/u1/personalCard/profile'));

  const offlineAr = formatFirestoreUserError({ code: 'unavailable', message: 'Client is offline' }, 'ar');
  assert.ok(offlineAr.includes('unavailable'));

  const indexEn = formatFirestoreUserError({ code: 'failed-precondition', message: 'The query requires an index' }, 'en');
  assert.ok(indexEn.includes('failed-precondition'));

  const quotaAr = formatFirestoreUserError({ code: 'resource-exhausted', message: 'Quota exceeded' }, 'ar');
  assert.ok(quotaAr.includes('resource-exhausted'));

  const unauthEn = formatFirestoreUserError({ code: 'unauthenticated', message: 'Token expired' }, 'en');
  assert.ok(unauthEn.includes('unauthenticated'));
});





