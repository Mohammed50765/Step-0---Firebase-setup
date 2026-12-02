import {
  LOCAL_DB_NAME,
  LOCAL_GUEST_NAMESPACE,
  MaydanLocalDb,
  buildNamespace,
  migrateLegacyLocalStorageOnce,
  type SyncOutboxOp,
} from './localDb';
import {
  COALESCEABLE_ACTIONS,
  DEFERRABLE_SYNC_ACTIONS,
  MaydanSyncEngine,
  SYNC_BACKOFF_SCHEDULE_MS,
  buildIdempotencyKey,
  generateDeterministicClientId,
  getBackoffDelayMs,
  isDeferrableAction,
  isPermanentRuleOrAuthError,
  type SyncExecutor,
  type SyncPillState,
  type SyncStatusSnapshot,
} from './syncEngine';
import {
  deleteAlternateDraft,
  detectConflict,
  listAlternateDrafts,
  saveAlternateDraft,
  type AlternateDraftRecord,
  type ConflictKind,
} from './conflictResolver';
import {
  detectMigratableLocalData,
  executeLocalGuestToCloudMigration,
  markMigrationDecisionDone,
  type MigratableLocalSummary,
} from './localToCloudMigration';

export {
  LOCAL_DB_NAME,
  LOCAL_GUEST_NAMESPACE,
  MaydanLocalDb,
  buildNamespace,
  migrateLegacyLocalStorageOnce,
  COALESCEABLE_ACTIONS,
  DEFERRABLE_SYNC_ACTIONS,
  MaydanSyncEngine,
  SYNC_BACKOFF_SCHEDULE_MS,
  buildIdempotencyKey,
  generateDeterministicClientId,
  getBackoffDelayMs,
  isDeferrableAction,
  isPermanentRuleOrAuthError,
  deleteAlternateDraft,
  detectConflict,
  listAlternateDrafts,
  saveAlternateDraft,
  detectMigratableLocalData,
  executeLocalGuestToCloudMigration,
  markMigrationDecisionDone,
};

export type {
  SyncOutboxOp,
  SyncExecutor,
  SyncPillState,
  SyncStatusSnapshot,
  AlternateDraftRecord,
  ConflictKind,
  MigratableLocalSummary,
};

export const localDb = new MaydanLocalDb();
export const syncEngine = new MaydanSyncEngine(localDb);

if (typeof window !== 'undefined') {
  syncEngine.bindBrowserLifecycle();
  void migrateLegacyLocalStorageOnce(localDb);
}

declare global {
  interface Window {
    MaydanLocalFirst?: {
      localDb: MaydanLocalDb;
      syncEngine: MaydanSyncEngine;
      LOCAL_GUEST_NAMESPACE: string;
      buildNamespace: typeof buildNamespace;
      migrateLegacyLocalStorageOnce: typeof migrateLegacyLocalStorageOnce;
      isDeferrableAction: typeof isDeferrableAction;
      generateDeterministicClientId: typeof generateDeterministicClientId;
      detectConflict: typeof detectConflict;
      listAlternateDrafts: typeof listAlternateDrafts;
      deleteAlternateDraft: typeof deleteAlternateDraft;
      detectMigratableLocalData: typeof detectMigratableLocalData;
      executeLocalGuestToCloudMigration: typeof executeLocalGuestToCloudMigration;
      markMigrationDecisionDone: typeof markMigrationDecisionDone;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanLocalFirst = {
    localDb,
    syncEngine,
    LOCAL_GUEST_NAMESPACE,
    buildNamespace,
    migrateLegacyLocalStorageOnce,
    isDeferrableAction,
    generateDeterministicClientId,
    detectConflict,
    listAlternateDrafts,
    deleteAlternateDraft,
    detectMigratableLocalData,
    executeLocalGuestToCloudMigration,
    markMigrationDecisionDone,
  };
}
