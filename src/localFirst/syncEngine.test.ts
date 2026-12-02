import test from 'node:test';
import assert from 'node:assert/strict';
import { MaydanLocalDb, buildNamespace, LOCAL_GUEST_NAMESPACE } from './localDb';
import {
  MaydanSyncEngine,
  SYNC_BACKOFF_SCHEDULE_MS,
  getBackoffDelayMs,
  isPermanentRuleOrAuthError,
} from './syncEngine';
import { listAlternateDrafts } from './conflictResolver';

test('getBackoffDelayMs follows exact 2s -> 5s -> 15s -> 60s exponential backoff schedule', () => {
  assert.deepEqual(Array.from(SYNC_BACKOFF_SCHEDULE_MS), [2000, 5000, 15000, 60000]);
  assert.equal(getBackoffDelayMs(0), 2000);
  assert.equal(getBackoffDelayMs(1), 5000);
  assert.equal(getBackoffDelayMs(2), 15000);
  assert.equal(getBackoffDelayMs(3), 60000);
  assert.equal(getBackoffDelayMs(9), 60000);
});

test('coalesces repeated profile and tactics edits while assigning deterministic clientIds to reports and readiness', async () => {
  let online = false;
  let now = 1_700_000_000_000;
  const db = new MaydanLocalDb({ forceMemory: true, fallbackStorage: null });
  const engine = new MaydanSyncEngine(db, { isOnline: () => online, now: () => now });
  const ns = buildNamespace('uid1', 'team1');
  await engine.setContext({ namespace: ns, isCloudSession: true });

  // Multiple offline profile edits coalesce into a single outbox op with merged fields
  const p1 = await engine.enqueue({ action: 'profile', payload: { name: 'الاسم 1', pos: 'MID' } });
  now += 500;
  const p2 = await engine.enqueue({ action: 'profile', payload: { name: 'الاسم 2' } });
  assert.equal(p1.opId, p2.opId);
  assert.equal(p2.payload.name, 'الاسم 2');
  assert.equal(p2.payload.pos, 'MID');

  // Multiple tactics edits coalesce into a single latest op
  const t1 = await engine.enqueue({ action: 'tactics', payload: { formation: '2-2-1' } });
  const t2 = await engine.enqueue({ action: 'tactics', payload: { formation: '1-2-2' } });
  assert.equal(t1.opId, t2.opId);
  assert.equal(t2.payload.formation, '1-2-2');

  // Create actions get deterministic clientIds and do NOT overwrite each other
  const r1 = await engine.enqueue({ action: 'report', payload: { goals: 2 } });
  const r2 = await engine.enqueue({ action: 'report', payload: { goals: 1 } });
  assert.ok(typeof r1.payload.clientId === 'string' && r1.payload.clientId.length > 5);
  assert.ok(typeof r2.payload.clientId === 'string' && r2.payload.clientId.length > 5);
  assert.notEqual(r1.opId, r2.opId);

  const snap = await engine.getStatusSnapshot();
  assert.equal(snap.state, 'pending');
  assert.equal(snap.pendingCount, 4);

  // Coming online flushes all 4 ops cleanly and transitions Sync Pill to `synced`
  const executed: Array<{ action: string; payload: Record<string, unknown> }> = [];
  engine.setExecutor({
    execute: async (action, payload) => {
      executed.push({ action, payload });
    },
  });
  online = true;
  const res = await engine.flushOutbox();
  assert.equal(res.synced, 4);
  assert.equal(res.failedTransient, 0);
  assert.equal(res.needsAttention, 0);
  assert.equal(executed.length, 4);

  const after = await engine.getStatusSnapshot();
  assert.equal(after.state, 'synced');
  assert.equal(after.pendingCount, 0);
  assert.ok(after.lastSyncedAtMs > 0);
});

test('retries transient offline errors with backoff and moves permanent rule errors to needs_attention without losing local data', async () => {
  let now = 1_700_000_000_000;
  const db = new MaydanLocalDb({ forceMemory: true, fallbackStorage: null });
  const engine = new MaydanSyncEngine(db, { isOnline: () => true, now: () => now });
  const ns = buildNamespace('uid2', 'team2');
  await engine.setContext({ namespace: ns, isCloudSession: true });

  // Confirm permanent vs transient classification
  assert.equal(isPermanentRuleOrAuthError({ code: 'permission-denied', message: 'Denied' }).permanent, true);
  assert.equal(isPermanentRuleOrAuthError({ code: 'unauthenticated', message: 'Expired' }).permanent, true);
  assert.equal(isPermanentRuleOrAuthError(new Error('reportThrottle: wait 5m')).permanent, true);
  assert.equal(isPermanentRuleOrAuthError({ code: 'unavailable', message: 'Offline' }).permanent, false);

  await engine.enqueue({ action: 'readiness', payload: { sleep: 8 } });
  await engine.enqueue({ action: 'report', payload: { goals: 3 } });

  engine.setExecutor({
    execute: async (action) => {
      if (action === 'readiness') {
        throw { code: 'unavailable', message: 'Network unavailable' };
      }
      if (action === 'report') {
        throw { code: 'permission-denied', message: 'Missing or insufficient permissions.' };
      }
    },
  });

  const firstFlush = await engine.flushOutbox();
  assert.equal(firstFlush.failedTransient, 1);
  assert.equal(firstFlush.needsAttention, 1);

  const snap = await engine.getStatusSnapshot();
  assert.equal(snap.state, 'needs_attention');
  assert.equal(snap.pendingCount, 1);
  assert.equal(snap.attentionCount, 1);

  const ops = await db.listOutboxOps(ns);
  const readinessOp = ops.find((o) => o.action === 'readiness')!;
  const reportOp = ops.find((o) => o.action === 'report')!;
  assert.equal(readinessOp.status, 'pending');
  assert.equal(readinessOp.retryCount, 1);
  assert.equal(readinessOp.nextAttemptAtMs, now + 2000);
  // Permanent error preserved in outbox for user inspection/retry — NEVER silently dropped
  assert.equal(reportOp.status, 'needs_attention');
  assert.equal(reportOp.payload.goals, 3);
  engine.dispose();
});

test('detects newer remote tactics conflict during flush and preserves local copy as an alternate draft', async () => {
  const now = 1_700_000_050_000;
  const db = new MaydanLocalDb({ forceMemory: true, fallbackStorage: null });
  const engine = new MaydanSyncEngine(db, { isOnline: () => true, now: () => now });
  const ns = buildNamespace('uid3', 'team3');
  await engine.setContext({ namespace: ns, isCloudSession: true });

  let conflictCallbackFired = false;
  engine.onConflict(() => {
    conflictCallbackFired = true;
  });

  await engine.enqueue({
    action: 'tactics',
    payload: { formation: '1-3-1', starters: ['p1', 'p2'] },
    baseUpdatedAtMs: now - 30_000,
  });

  let remoteWriteCalled = false;
  engine.setExecutor({
    getRemoteUpdatedAtMs: async () => ({
      updatedAtMs: now - 5_000, // newer than baseUpdatedAtMs + tolerance
      remoteData: { formation: '2-2-1' },
    }),
    execute: async () => {
      remoteWriteCalled = true;
    },
  });

  const res = await engine.flushOutbox();
  assert.equal(res.conflicts, 1);
  assert.equal(res.needsAttention, 1);
  assert.equal(remoteWriteCalled, false);
  assert.equal(conflictCallbackFired, true);

  const drafts = await listAlternateDrafts(db, ns);
  assert.equal(drafts.length, 1);
  assert.equal(drafts[0].kind, 'tactics');
  assert.equal(drafts[0].localPayload.formation, '1-3-1');

  // Local guest context always reports `local_only`
  await engine.setContext({ namespace: LOCAL_GUEST_NAMESPACE, isCloudSession: false });
  const guestSnap = await engine.getStatusSnapshot();
  assert.equal(guestSnap.state, 'local_only');
  engine.dispose();
});
