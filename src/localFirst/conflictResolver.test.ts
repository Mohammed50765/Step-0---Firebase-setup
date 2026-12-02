import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCAL_GUEST_NAMESPACE, MaydanLocalDb, buildNamespace } from './localDb';
import {
  deleteAlternateDraft,
  detectConflict,
  listAlternateDrafts,
  saveAlternateDraft,
} from './conflictResolver';
import {
  detectMigratableLocalData,
  executeLocalGuestToCloudMigration,
  markMigrationDecisionDone,
} from './localToCloudMigration';

test('detectConflict triggers only when remoteUpdatedAtMs exceeds baseUpdatedAtMs + tolerance', () => {
  const noBase = detectConflict({
    kind: 'profile',
    baseUpdatedAtMs: 0,
    remoteUpdatedAtMs: 2_000_000,
    localPayload: { name: 'لاعب' },
  });
  assert.equal(noBase.hasConflict, false);

  // Within clock-skew tolerance (1500ms) -> no false positive
  const withinTol = detectConflict({
    kind: 'tactics',
    baseUpdatedAtMs: 1_000_000,
    remoteUpdatedAtMs: 1_001_000,
    localPayload: { formation: '2-2-1' },
  });
  assert.equal(withinTol.hasConflict, false);

  // Remote clearly newer -> creates alternate draft
  const conflict = detectConflict({
    kind: 'tactics',
    baseUpdatedAtMs: 1_000_000,
    remoteUpdatedAtMs: 1_010_000,
    localPayload: { formation: '1-2-2' },
    remotePayload: { formation: '2-1-2' },
  });
  assert.equal(conflict.hasConflict, true);
  assert.equal(conflict.reason, 'remote_newer');
  assert.ok(conflict.alternateDraft);
  assert.equal(conflict.alternateDraft!.localPayload.formation, '1-2-2');
  assert.equal(conflict.alternateDraft!.remoteSnapshot?.formation, '2-1-2');
});

test('saveAlternateDraft, listAlternateDrafts, and deleteAlternateDraft persist and isolate drafts per namespace', async () => {
  const db = new MaydanLocalDb({ forceMemory: true, fallbackStorage: null });
  const ns = buildNamespace('uid_c', 'team_c');
  const conflict = detectConflict({
    kind: 'profile',
    baseUpdatedAtMs: 100_000,
    remoteUpdatedAtMs: 200_000,
    localPayload: { name: 'مسودتي المحلية' },
  });
  assert.ok(conflict.alternateDraft);

  await saveAlternateDraft(db, ns, conflict.alternateDraft!);
  const list = await listAlternateDrafts(db, ns);
  assert.equal(list.length, 1);
  assert.equal(list[0].localPayload.name, 'مسودتي المحلية');

  await deleteAlternateDraft(db, ns, conflict.alternateDraft!.draftId);
  const afterDelete = await listAlternateDrafts(db, ns);
  assert.equal(afterDelete.length, 0);
});

test('Local-to-Cloud migration detects customized guest card & plans and marks done ONLY after remote write succeeds', async () => {
  const db = new MaydanLocalDb({ forceMemory: true, fallbackStorage: null });

  // Empty guest workspace has no migratable data
  const emptySummary = await detectMigratableLocalData(db, 'uid_new');
  assert.equal(emptySummary.hasMeaningfulData, false);

  // Add customized local guest profile + custom tactic plan
  await db.saveWorkspace(LOCAL_GUEST_NAMESPACE, {
    players: [{ id: 'g1', name: 'أبو خالد', pos: 'FWD', photo: 'data:image/jpeg;base64,XYZ' }],
  });
  await db.saveTacticsStudio(LOCAL_GUEST_NAMESPACE, {
    customPlans: [{ id: 'plan_1', title: 'ضغط عالٍ' }],
  });

  const detected = await detectMigratableLocalData(db, 'uid_new');
  assert.equal(detected.hasMeaningfulData, true);
  assert.equal(detected.hasCustomProfile, true);
  assert.equal(detected.hasPhoto, true);
  assert.equal(detected.customTacticsCount, 1);
  assert.equal(detected.playerName, 'أبو خالد');

  // If remote write fails, migration MUST NOT be marked completed so user can retry safely
  const failRes = await executeLocalGuestToCloudMigration({
    localDb: db,
    uid: 'uid_new',
    summary: detected,
    savePersonalCard: async () => {
      throw new Error('offline');
    },
  });
  assert.equal(failRes.ok, false);
  const stillMigratable = await detectMigratableLocalData(db, 'uid_new');
  assert.equal(stillMigratable.hasMeaningfulData, true);

  // When remote write succeeds, both profile and tactics migrate and marker is saved
  let savedRemoteName = '';
  const okRes = await executeLocalGuestToCloudMigration({
    localDb: db,
    uid: 'uid_new',
    teamId: 'team_9',
    summary: detected,
    savePersonalCard: async (_uid, card) => {
      savedRemoteName = String(card.name || '');
    },
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.migratedProfile, true);
  assert.equal(okRes.migratedTactics, true);
  assert.equal(savedRemoteName, 'أبو خالد');

  const migratedTac = await db.loadTacticsStudio(buildNamespace('uid_new', 'team_9'));
  assert.equal((migratedTac?.data.customPlans as Array<{ id: string }>)[0].id, 'plan_1');

  // Subsequent detection for the same UID returns false (does not re-prompt)
  const afterDone = await detectMigratableLocalData(db, 'uid_new');
  assert.equal(afterDone.hasMeaningfulData, false);

  // Explicit "keep cloud" decision also suppresses future re-prompts for another UID
  await markMigrationDecisionDone(db, 'uid_keep', 'kept_cloud');
  const afterKeep = await detectMigratableLocalData(db, 'uid_keep');
  assert.equal(afterKeep.hasMeaningfulData, false);
});
