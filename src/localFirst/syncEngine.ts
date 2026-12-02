/**
 * MAYDAN 6v6 — Local-First Sync Outbox & Exponential Backoff Engine
 *
 * - Enqueues deferrable cloud mutations (`profile`, `photo`, `displayName`, `tactics`,
 *   `attendance`, `readiness`, `injury`, `report`, `settings`, `match`) with deterministic
 *   `idempotencyKey` and safe coalescing for singleton targets.
 * - Executes background flushes with Exponential Backoff (`2s -> 5s -> 15s -> 60s`),
 *   auto-retry on `online` and `visibilitychange`, and conflict checks on `tactics` & `profile`.
 * - Moves permanent rule/auth errors (`permission-denied`, `unauthenticated`, `invalid-argument`,
 *   `reportThrottle`) to `needs_attention` WITHOUT deleting local user data.
 * - Emits 4 exact UI states for the non-blocking header Sync Pill:
 *   `'local_only' | 'pending' | 'synced' | 'needs_attention'`.
 */

import {
  LOCAL_GUEST_NAMESPACE,
  type MaydanLocalDb,
  type SyncOutboxOp,
} from './localDb';
import {
  detectConflict,
  saveAlternateDraft,
  type AlternateDraftRecord,
  type ConflictKind,
} from './conflictResolver';

export const SYNC_BACKOFF_SCHEDULE_MS = [2_000, 5_000, 15_000, 60_000] as const;

export const DEFERRABLE_SYNC_ACTIONS = new Set<string>([
  'profile',
  'photo',
  'displayName',
  'tactics',
  'attendance',
  'readiness',
  'injury',
  'report',
  'settings',
  'match',
]);

export const COALESCEABLE_ACTIONS = new Set<string>([
  'profile',
  'photo',
  'displayName',
  'tactics',
  'settings',
  'attendance',
]);

export type SyncPillState = 'local_only' | 'pending' | 'synced' | 'needs_attention';

export interface SyncStatusSnapshot {
  state: SyncPillState;
  namespace: string;
  pendingCount: number;
  attentionCount: number;
  lastSyncedAtMs: number;
  ops: SyncOutboxOp[];
}

export interface SyncExecutor {
  execute(action: string, payload: Record<string, unknown>, op: SyncOutboxOp): Promise<void>;
  getRemoteUpdatedAtMs?: (
    kind: ConflictKind,
    op: SyncOutboxOp
  ) => Promise<{ updatedAtMs: number; remoteData?: Record<string, unknown> } | null>;
}

export function isDeferrableAction(action: string): boolean {
  return DEFERRABLE_SYNC_ACTIONS.has(String(action || '').trim());
}

export function getBackoffDelayMs(retryCount: number): number {
  const idx = Math.max(0, Math.min(SYNC_BACKOFF_SCHEDULE_MS.length - 1, Math.floor(retryCount)));
  return SYNC_BACKOFF_SCHEDULE_MS[idx];
}

export function isPermanentRuleOrAuthError(err: unknown): {
  permanent: boolean;
  code: string;
  message: string;
} {
  const rawCode =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code || '').trim().toLowerCase()
      : '';
  const message =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message || '')
        : String(err ?? '');
  const lower = message.toLowerCase();
  const code = rawCode.replace(/^firestore\//, '');

  const isPermanent =
    code === 'permission-denied' ||
    code === 'unauthenticated' ||
    code === 'invalid-argument' ||
    code === 'already-exists' ||
    code === 'failed-precondition' ||
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions') ||
    lower.includes('unauthenticated') ||
    lower.includes('reportthrottle') ||
    lower.includes('تقرير لهذه المباراة') ||
    lower.includes('already submitted a report') ||
    lower.includes('انتظر') ||
    lower.includes('cooldown') ||
    lower.includes('مقتصر حالياً') ||
    lower.includes('restricted to');

  return {
    permanent: isPermanent,
    code: code || (isPermanent ? 'rule-rejected' : 'transient'),
    message: message || 'Sync error',
  };
}

/**
 * Generates a deterministic idempotency key so repeated edits to singleton targets
 * coalesce cleanly while distinct records (`report`, `match`, `readiness`, `injury`)
 * carry a stable `clientId` preventing duplicate documents across retries.
 */
export function buildIdempotencyKey(
  namespace: string,
  action: string,
  payload: Record<string, unknown>
): string {
  const cleanAction = String(action || '').trim();
  if (COALESCEABLE_ACTIONS.has(cleanAction)) {
    if (cleanAction === 'attendance') {
      const dateKey = String(payload.matchDate || payload.date || 'next').replace(/[^a-zA-Z0-9_-]/g, '');
      const pid = String(payload.playerId || 'self').replace(/[^a-zA-Z0-9_-]/g, '');
      return `${namespace}::attendance::${dateKey}::${pid}`;
    }
    return `${namespace}::${cleanAction}`;
  }
  const clientId = String(payload.clientId || payload.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (clientId) {
    return `${namespace}::${cleanAction}::${clientId}`;
  }
  const fallbackId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return `${namespace}::${cleanAction}::${fallbackId}`;
}

export function generateDeterministicClientId(prefix: string): string {
  const p = String(prefix || 'op').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'op';
  const ts = Date.now().toString(36);
  let rand = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(6);
    crypto.getRandomValues(buf);
    rand = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
  } else {
    rand = Math.random().toString(36).slice(2, 10);
  }
  return `${p}_${ts}_${rand}`.slice(0, 64);
}

export class MaydanSyncEngine {
  private localDb: MaydanLocalDb;
  private activeNamespace: string = LOCAL_GUEST_NAMESPACE;
  private isCloudSession = false;
  private executor: SyncExecutor | null = null;
  private flushing = false;
  private timerHandle: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<(snap: SyncStatusSnapshot) => void>();
  private conflictListeners = new Set<(draft: AlternateDraftRecord, op: SyncOutboxOp) => void>();
  private lastSyncedAtMs = 0;
  private browserListenersBound = false;
  private onlineCheck: () => boolean;
  private nowFn: () => number;

  constructor(
    localDb: MaydanLocalDb,
    options?: {
      isOnline?: () => boolean;
      now?: () => number;
    }
  ) {
    this.localDb = localDb;
    this.onlineCheck =
      options?.isOnline ||
      (() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
    this.nowFn = options?.now || (() => Date.now());
  }

  bindBrowserLifecycle(): void {
    if (this.browserListenersBound || typeof window === 'undefined') return;
    this.browserListenersBound = true;
    window.addEventListener('online', () => {
      if (this.isCloudSession) this.scheduleFlush(100);
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && this.isCloudSession && this.onlineCheck()) {
          this.scheduleFlush(250);
        }
      });
    }
  }

  setExecutor(executor: SyncExecutor | null): void {
    this.executor = executor;
  }

  async setContext(opts: { namespace: string; isCloudSession: boolean }): Promise<void> {
    this.activeNamespace = opts.namespace || LOCAL_GUEST_NAMESPACE;
    this.isCloudSession = Boolean(opts.isCloudSession && this.activeNamespace !== LOCAL_GUEST_NAMESPACE);
    const meta = await this.localDb.loadSyncMeta(`${this.activeNamespace}::sync_meta`);
    this.lastSyncedAtMs = Number(meta?.lastSyncedAtMs || 0);
    await this.emitStatus();
    if (this.isCloudSession && this.onlineCheck()) {
      this.scheduleFlush(200);
    }
  }

  getActiveNamespace(): string {
    return this.activeNamespace;
  }

  subscribe(cb: (snap: SyncStatusSnapshot) => void): () => void {
    this.listeners.add(cb);
    void this.getStatusSnapshot().then((snap) => {
      try {
        cb(snap);
      } catch {
        // ignore listener error
      }
    });
    return () => {
      this.listeners.delete(cb);
    };
  }

  onConflict(cb: (draft: AlternateDraftRecord, op: SyncOutboxOp) => void): () => void {
    this.conflictListeners.add(cb);
    return () => {
      this.conflictListeners.delete(cb);
    };
  }

  async getStatusSnapshot(namespace?: string): Promise<SyncStatusSnapshot> {
    const ns = namespace || this.activeNamespace;
    const ops = await this.localDb.listOutboxOps(ns);
    const pendingCount = ops.filter((o) => o.status === 'pending' || o.status === 'syncing').length;
    const attentionCount = ops.filter((o) => o.status === 'needs_attention').length;

    let state: SyncPillState = 'local_only';
    if (!this.isCloudSession || ns === LOCAL_GUEST_NAMESPACE) {
      state = 'local_only';
    } else if (attentionCount > 0) {
      state = 'needs_attention';
    } else if (pendingCount > 0) {
      state = 'pending';
    } else {
      state = 'synced';
    }

    return {
      state,
      namespace: ns,
      pendingCount,
      attentionCount,
      lastSyncedAtMs: this.lastSyncedAtMs,
      ops,
    };
  }

  private async emitStatus(): Promise<void> {
    const snap = await this.getStatusSnapshot();
    this.listeners.forEach((cb) => {
      try {
        cb(snap);
      } catch {
        // ignore listener failure
      }
    });
  }

  /**
   * Enqueues a deferrable action into `sync_outbox` with coalescing for singleton targets.
   * Ensures `clientId` is attached for create actions (`report`, `match`, `readiness`, `injury`).
   */
  async enqueue(input: {
    namespace?: string;
    action: string;
    payload: Record<string, unknown>;
    baseUpdatedAtMs?: number;
  }): Promise<SyncOutboxOp> {
    const ns = input.namespace || this.activeNamespace;
    const action = String(input.action || '').trim();
    const payload: Record<string, unknown> = { ...(input.payload || {}) };
    if (
      (action === 'readiness' || action === 'injury' || action === 'match' || action === 'report') &&
      !payload.clientId
    ) {
      payload.clientId = generateDeterministicClientId(action.slice(0, 4));
    }

    const idempotencyKey = buildIdempotencyKey(ns, action, payload);
    const now = this.nowFn();
    const existingOps = await this.localDb.listOutboxOps(ns);
    const existing = COALESCEABLE_ACTIONS.has(action)
      ? existingOps.find((o) => o.idempotencyKey === idempotencyKey)
      : existingOps.find((o) => o.idempotencyKey === idempotencyKey && o.status !== 'needs_attention');

    const op: SyncOutboxOp = existing
      ? {
          ...existing,
          payload:
            action === 'profile' || action === 'settings'
              ? { ...existing.payload, ...payload }
              : payload,
          status: 'pending',
          retryCount: 0,
          nextAttemptAtMs: now,
          lastError: '',
          lastErrorCode: undefined,
          updatedAtMs: now,
        }
      : {
          opId: `op_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
          idempotencyKey,
          namespace: ns,
          action,
          payload,
          baseUpdatedAtMs: Number(input.baseUpdatedAtMs || 0),
          status: 'pending',
          retryCount: 0,
          nextAttemptAtMs: now,
          lastError: '',
          createdAtMs: now,
          updatedAtMs: now,
        };

    await this.localDb.putOutboxOp(op);
    await this.emitStatus();
    if (this.isCloudSession && this.onlineCheck()) {
      this.scheduleFlush(50);
    }
    return op;
  }

  scheduleFlush(delayMs = 0): void {
    if (this.timerHandle) {
      clearTimeout(this.timerHandle);
      this.timerHandle = null;
    }
    this.timerHandle = setTimeout(() => {
      this.timerHandle = null;
      void this.flushOutbox();
    }, Math.max(0, delayMs));
    if (this.timerHandle && typeof (this.timerHandle as { unref?: () => void }).unref === 'function') {
      (this.timerHandle as { unref: () => void }).unref();
    }
  }

  dispose(): void {
    if (this.timerHandle) {
      clearTimeout(this.timerHandle);
      this.timerHandle = null;
    }
    this.listeners.clear();
    this.conflictListeners.clear();
  }

  /**
   * Resets all `needs_attention` or pending ops in the active namespace to retry immediately.
   */
  async retryAllFailed(namespace?: string): Promise<void> {
    const ns = namespace || this.activeNamespace;
    const ops = await this.localDb.listOutboxOps(ns);
    const now = this.nowFn();
    for (const op of ops) {
      if (op.status === 'needs_attention' || op.status === 'pending') {
        await this.localDb.putOutboxOp({
          ...op,
          status: 'pending',
          retryCount: 0,
          nextAttemptAtMs: now,
          lastError: '',
          lastErrorCode: undefined,
          updatedAtMs: now,
        });
      }
    }
    await this.emitStatus();
    await this.flushOutbox(ns);
  }

  async discardOp(opId: string): Promise<void> {
    await this.localDb.deleteOutboxOp(opId);
    await this.emitStatus();
  }

  /**
   * Flushes pending outbox operations sequentially in FIFO order.
   * Respects `nextAttemptAtMs`, exponential backoff (`2s -> 5s -> 15s -> 60s`),
   * conflict detection on `tactics` & `profile`, and non-destructive `needs_attention`.
   */
  async flushOutbox(namespace?: string): Promise<{
    synced: number;
    failedTransient: number;
    needsAttention: number;
    conflicts: number;
  }> {
    const ns = namespace || this.activeNamespace;
    if (this.flushing || !this.executor || !this.isCloudSession || ns === LOCAL_GUEST_NAMESPACE) {
      return { synced: 0, failedTransient: 0, needsAttention: 0, conflicts: 0 };
    }
    if (!this.onlineCheck()) {
      return { synced: 0, failedTransient: 0, needsAttention: 0, conflicts: 0 };
    }

    this.flushing = true;
    let synced = 0;
    let failedTransient = 0;
    let needsAttention = 0;
    let conflicts = 0;
    let earliestRetryDelay: number | null = null;

    try {
      const ops = await this.localDb.listOutboxOps(ns);
      const now = this.nowFn();

      for (const op of ops) {
        if (op.status === 'needs_attention') continue;
        if (op.nextAttemptAtMs > now) {
          const wait = op.nextAttemptAtMs - now;
          earliestRetryDelay = earliestRetryDelay === null ? wait : Math.min(earliestRetryDelay, wait);
          continue;
        }

        await this.localDb.putOutboxOp({ ...op, status: 'syncing', updatedAtMs: this.nowFn() });

        // Conflict detection on `tactics` and `profile` before writing
        if (
          (op.action === 'tactics' || op.action === 'profile') &&
          op.baseUpdatedAtMs > 0 &&
          typeof this.executor.getRemoteUpdatedAtMs === 'function'
        ) {
          try {
            const remoteInfo = await this.executor.getRemoteUpdatedAtMs(op.action, op);
            if (remoteInfo) {
              const check = detectConflict({
                kind: op.action,
                baseUpdatedAtMs: op.baseUpdatedAtMs,
                remoteUpdatedAtMs: remoteInfo.updatedAtMs,
                localPayload: op.payload,
                remotePayload: remoteInfo.remoteData,
              });
              if (check.hasConflict && check.alternateDraft) {
                await saveAlternateDraft(this.localDb, ns, check.alternateDraft);
                await this.localDb.putOutboxOp({
                  ...op,
                  status: 'needs_attention',
                  lastErrorCode: 'conflict_remote_newer',
                  lastError: check.alternateDraft.labelAr,
                  updatedAtMs: this.nowFn(),
                });
                conflicts += 1;
                needsAttention += 1;
                this.conflictListeners.forEach((cb) => {
                  try {
                    cb(check.alternateDraft!, op);
                  } catch {
                    // ignore
                  }
                });
                continue;
              }
            }
          } catch {
            // If remote timestamp probe fails due to network blip, proceed to normal retry path below
          }
        }

        try {
          await this.executor.execute(op.action, op.payload, op);
          await this.localDb.deleteOutboxOp(op.opId);
          synced += 1;
          this.lastSyncedAtMs = this.nowFn();
          await this.localDb.saveSyncMeta({
            key: `${ns}::sync_meta`,
            namespace: ns,
            lastSyncedAtMs: this.lastSyncedAtMs,
            remoteTeamId: ns.includes(':') ? ns.split(':')[1] || '' : '',
            ownerUid: ns.includes(':') ? ns.split(':')[0] || '' : '',
          });
        } catch (err) {
          const classified = isPermanentRuleOrAuthError(err);
          if (classified.permanent) {
            await this.localDb.putOutboxOp({
              ...op,
              status: 'needs_attention',
              lastErrorCode: classified.code,
              lastError: classified.message,
              updatedAtMs: this.nowFn(),
            });
            needsAttention += 1;
          } else {
            const delay = getBackoffDelayMs(op.retryCount);
            const nextRetryCount = op.retryCount + 1;
            await this.localDb.putOutboxOp({
              ...op,
              status: 'pending',
              retryCount: nextRetryCount,
              nextAttemptAtMs: this.nowFn() + delay,
              lastErrorCode: classified.code,
              lastError: classified.message,
              updatedAtMs: this.nowFn(),
            });
            failedTransient += 1;
            earliestRetryDelay = earliestRetryDelay === null ? delay : Math.min(earliestRetryDelay, delay);
          }
        }
      }
    } finally {
      this.flushing = false;
      await this.emitStatus();
      if (earliestRetryDelay !== null && this.onlineCheck()) {
        this.scheduleFlush(earliestRetryDelay);
      }
    }

    return { synced, failedTransient, needsAttention, conflicts };
  }
}
