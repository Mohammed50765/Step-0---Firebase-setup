/**
 * MAYDAN 6v6 — Local-First IndexedDB Storage Core (`maydan_local_v1`)
 *
 * - Provides 6 object stores: `workspaces`, `entities`, `media_blobs`,
 *   `tactics_studio`, `sync_outbox`, and `sync_meta`.
 * - Enforces strict `namespace` isolation (`local_guest` vs `${uid}:${teamId}` or `${uid}:personal`).
 * - Falls back gracefully to a `localStorage` / in-memory store when IndexedDB is unavailable
 *   (e.g. restricted private browsing or Node.js unit test environments).
 * - Performs a one-time non-destructive legacy import from existing `localStorage` keys
 *   (`six_aside_demo_local_v3`, `maydan_google_player_*`, `maydan_tactics_studio_v1`).
 */

export const LOCAL_DB_NAME = 'maydan_local_v1';
export const LOCAL_DB_VERSION = 1;
export const LOCAL_GUEST_NAMESPACE = 'local_guest';

export type LocalStoreName =
  | 'workspaces'
  | 'entities'
  | 'media_blobs'
  | 'tactics_studio'
  | 'sync_outbox'
  | 'sync_meta';

export const LOCAL_STORE_NAMES: readonly LocalStoreName[] = [
  'workspaces',
  'entities',
  'media_blobs',
  'tactics_studio',
  'sync_outbox',
  'sync_meta',
] as const;

export type OutboxOpStatus = 'pending' | 'syncing' | 'needs_attention';

export interface SyncOutboxOp {
  opId: string;
  idempotencyKey: string;
  namespace: string;
  action: string;
  payload: Record<string, unknown>;
  baseUpdatedAtMs: number;
  status: OutboxOpStatus;
  retryCount: number;
  nextAttemptAtMs: number;
  lastError: string;
  lastErrorCode?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SyncMetaRecord {
  key: string;
  namespace: string;
  lastSyncedAtMs: number;
  remoteTeamId: string;
  ownerUid: string;
  legacyImportVersion?: number;
  migratedGuestToUid?: string;
  extra?: Record<string, unknown>;
}

export interface WorkspaceRecord {
  key: string;
  namespace: string;
  data: Record<string, unknown>;
  updatedAtMs: number;
}

export interface EntityRecord {
  key: string;
  namespace: string;
  kind: string;
  entityId: string;
  data: Record<string, unknown>;
  updatedAtMs: number;
}

export interface MediaBlobRecord {
  key: string;
  namespace: string;
  mediaId: string;
  dataUrl: string;
  mimeType?: string;
  updatedAtMs: number;
}

export interface TacticsStudioRecord {
  key: string;
  namespace: string;
  data: Record<string, unknown>;
  updatedAtMs: number;
}

export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function buildNamespace(uid?: string | null, teamId?: string | null): string {
  const cleanUid = String(uid ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  if (!cleanUid) return LOCAL_GUEST_NAMESPACE;
  const cleanTeam = String(teamId ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  return cleanTeam ? `${cleanUid}:${cleanTeam}` : `${cleanUid}:personal`;
}

export function makeNamespacedKey(namespace: string, suffix: string): string {
  return `${namespace}::${suffix}`;
}

function getKeyPath(store: LocalStoreName): string {
  return store === 'sync_outbox' ? 'opId' : 'key';
}

export class MaydanLocalDb {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private memoryStores: Record<LocalStoreName, Map<string, Record<string, unknown>>> = {
    workspaces: new Map(),
    entities: new Map(),
    media_blobs: new Map(),
    tactics_studio: new Map(),
    sync_outbox: new Map(),
    sync_meta: new Map(),
  };
  private useMemoryFallback: boolean;
  private fallbackStorage: StorageLike | null;
  private fallbackPrefix: string;

  constructor(options?: {
    forceMemory?: boolean;
    fallbackStorage?: StorageLike | null;
    fallbackPrefix?: string;
  }) {
    const hasIdb =
      !options?.forceMemory &&
      typeof indexedDB !== 'undefined' &&
      indexedDB !== null &&
      typeof indexedDB.open === 'function';
    this.useMemoryFallback = !hasIdb;
    this.fallbackPrefix = options?.fallbackPrefix || 'maydan_idb_fb_v1__';
    if (options?.fallbackStorage !== undefined) {
      this.fallbackStorage = options.fallbackStorage;
    } else {
      try {
        this.fallbackStorage =
          typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage
            ? globalThis.localStorage
            : null;
      } catch {
        this.fallbackStorage = null;
      }
    }
    if (this.useMemoryFallback && this.fallbackStorage) {
      this.hydrateFallbackFromStorage();
    }
  }

  isUsingIndexedDb(): boolean {
    return !this.useMemoryFallback;
  }

  private hydrateFallbackFromStorage(): void {
    if (!this.fallbackStorage) return;
    try {
      for (const store of LOCAL_STORE_NAMES) {
        const raw = this.fallbackStorage.getItem(`${this.fallbackPrefix}${store}`);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as Array<[string, Record<string, unknown>]>;
        if (Array.isArray(parsed)) {
          this.memoryStores[store] = new Map(parsed);
        }
      }
    } catch {
      // Ignore corrupt fallback cache
    }
  }

  private persistFallbackStore(store: LocalStoreName): void {
    if (!this.fallbackStorage) return;
    try {
      const entries = Array.from(this.memoryStores[store].entries());
      this.fallbackStorage.setItem(`${this.fallbackPrefix}${store}`, JSON.stringify(entries));
    } catch {
      // Quota exceeded or restricted storage; keep in-memory map operational
    }
  }

  private async openDb(): Promise<IDBDatabase | null> {
    if (this.useMemoryFallback) return null;
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise<IDBDatabase | null>((resolve) => {
      try {
        const req = indexedDB.open(LOCAL_DB_NAME, LOCAL_DB_VERSION);
        req.onupgradeneeded = () => {
          const idb = req.result;
          for (const storeName of LOCAL_STORE_NAMES) {
            if (!idb.objectStoreNames.contains(storeName)) {
              const os = idb.createObjectStore(storeName, { keyPath: getKeyPath(storeName) });
              if (!os.indexNames.contains('by_namespace')) {
                os.createIndex('by_namespace', 'namespace', { unique: false });
              }
              if (storeName === 'sync_outbox' && !os.indexNames.contains('by_idempotency')) {
                os.createIndex('by_idempotency', 'idempotencyKey', { unique: false });
              }
            }
          }
        };
        req.onsuccess = () => {
          const idb = req.result;
          idb.onversionchange = () => {
            try {
              idb.close();
            } catch {
              // ignore
            }
            this.dbPromise = null;
          };
          resolve(idb);
        };
        req.onerror = () => {
          this.useMemoryFallback = true;
          this.hydrateFallbackFromStorage();
          resolve(null);
        };
        req.onblocked = () => {
          this.useMemoryFallback = true;
          this.hydrateFallbackFromStorage();
          resolve(null);
        };
      } catch {
        this.useMemoryFallback = true;
        this.hydrateFallbackFromStorage();
        resolve(null);
      }
    });

    return this.dbPromise;
  }

  async put<T extends Record<string, unknown>>(store: LocalStoreName, record: T): Promise<void> {
    const idb = await this.openDb();
    const keyField = getKeyPath(store);
    const keyVal = String(record[keyField] || '');
    if (!keyVal) return;

    if (!idb) {
      this.memoryStores[store].set(keyVal, { ...record });
      this.persistFallbackStore(store);
      return;
    }

    try {
      await new Promise<void>((resolve, reject) => {
        const tx = idb.transaction(store, 'readwrite');
        tx.objectStore(store).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error(`IDB put failed on ${store}`));
        tx.onabort = () => reject(tx.error || new Error(`IDB put aborted on ${store}`));
      });
    } catch {
      this.memoryStores[store].set(keyVal, { ...record });
      this.persistFallbackStore(store);
    }
  }

  async get<T = Record<string, unknown>>(store: LocalStoreName, key: string): Promise<T | null> {
    const idb = await this.openDb();
    if (!idb) {
      const val = this.memoryStores[store].get(key);
      return val ? ({ ...val } as T) : null;
    }

    try {
      return await new Promise<T | null>((resolve, reject) => {
        const tx = idb.transaction(store, 'readonly');
        const req = tx.objectStore(store).get(key);
        req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
        req.onerror = () => reject(req.error || new Error(`IDB get failed on ${store}`));
      });
    } catch {
      const val = this.memoryStores[store].get(key);
      return val ? ({ ...val } as T) : null;
    }
  }

  async delete(store: LocalStoreName, key: string): Promise<void> {
    const idb = await this.openDb();
    if (!idb) {
      this.memoryStores[store].delete(key);
      this.persistFallbackStore(store);
      return;
    }

    try {
      await new Promise<void>((resolve, reject) => {
        const tx = idb.transaction(store, 'readwrite');
        tx.objectStore(store).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error(`IDB delete failed on ${store}`));
      });
    } catch {
      this.memoryStores[store].delete(key);
      this.persistFallbackStore(store);
    }
  }

  async listByNamespace<T = Record<string, unknown>>(
    store: LocalStoreName,
    namespace?: string
  ): Promise<T[]> {
    const idb = await this.openDb();
    if (!idb) {
      const all = Array.from(this.memoryStores[store].values());
      const filtered = namespace ? all.filter((r) => String(r.namespace || '') === namespace) : all;
      return filtered.map((r) => ({ ...r }) as T);
    }

    try {
      return await new Promise<T[]>((resolve, reject) => {
        const tx = idb.transaction(store, 'readonly');
        const os = tx.objectStore(store);
        const req = namespace ? os.index('by_namespace').getAll(namespace) : os.getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
        req.onerror = () => reject(req.error || new Error(`IDB list failed on ${store}`));
      });
    } catch {
      const all = Array.from(this.memoryStores[store].values());
      const filtered = namespace ? all.filter((r) => String(r.namespace || '') === namespace) : all;
      return filtered.map((r) => ({ ...r }) as T);
    }
  }

  // ==================== High-Level Domain Helpers ====================

  async saveWorkspace(namespace: string, data: Record<string, unknown>): Promise<WorkspaceRecord> {
    const rec: WorkspaceRecord = {
      key: makeNamespacedKey(namespace, 'workspace'),
      namespace,
      data,
      updatedAtMs: Date.now(),
    };
    await this.put('workspaces', rec as unknown as Record<string, unknown>);
    return rec;
  }

  async loadWorkspace(namespace: string): Promise<WorkspaceRecord | null> {
    return this.get<WorkspaceRecord>('workspaces', makeNamespacedKey(namespace, 'workspace'));
  }

  async saveTacticsStudio(namespace: string, data: Record<string, unknown>): Promise<TacticsStudioRecord> {
    const rec: TacticsStudioRecord = {
      key: makeNamespacedKey(namespace, 'tactics_studio'),
      namespace,
      data,
      updatedAtMs: Date.now(),
    };
    await this.put('tactics_studio', rec as unknown as Record<string, unknown>);
    return rec;
  }

  async loadTacticsStudio(namespace: string): Promise<TacticsStudioRecord | null> {
    return this.get<TacticsStudioRecord>('tactics_studio', makeNamespacedKey(namespace, 'tactics_studio'));
  }

  async saveEntity(
    namespace: string,
    kind: string,
    entityId: string,
    data: Record<string, unknown>
  ): Promise<EntityRecord> {
    const rec: EntityRecord = {
      key: makeNamespacedKey(namespace, `${kind}:${entityId}`),
      namespace,
      kind,
      entityId,
      data,
      updatedAtMs: Date.now(),
    };
    await this.put('entities', rec as unknown as Record<string, unknown>);
    return rec;
  }

  async listEntities(namespace: string, kind?: string): Promise<EntityRecord[]> {
    const all = await this.listByNamespace<EntityRecord>('entities', namespace);
    return kind ? all.filter((e) => e.kind === kind) : all;
  }

  async saveMediaBlob(namespace: string, mediaId: string, dataUrl: string, mimeType?: string): Promise<void> {
    const rec: MediaBlobRecord = {
      key: makeNamespacedKey(namespace, mediaId),
      namespace,
      mediaId,
      dataUrl,
      ...(mimeType ? { mimeType } : {}),
      updatedAtMs: Date.now(),
    };
    await this.put('media_blobs', rec as unknown as Record<string, unknown>);
  }

  async loadMediaBlob(namespace: string, mediaId: string): Promise<MediaBlobRecord | null> {
    return this.get<MediaBlobRecord>('media_blobs', makeNamespacedKey(namespace, mediaId));
  }

  async saveSyncMeta(meta: SyncMetaRecord): Promise<void> {
    await this.put('sync_meta', meta as unknown as Record<string, unknown>);
  }

  async loadSyncMeta(key: string): Promise<SyncMetaRecord | null> {
    return this.get<SyncMetaRecord>('sync_meta', key);
  }

  async putOutboxOp(op: SyncOutboxOp): Promise<void> {
    await this.put('sync_outbox', op as unknown as Record<string, unknown>);
  }

  async deleteOutboxOp(opId: string): Promise<void> {
    await this.delete('sync_outbox', opId);
  }

  async listOutboxOps(namespace?: string): Promise<SyncOutboxOp[]> {
    const ops = await this.listByNamespace<SyncOutboxOp>('sync_outbox', namespace);
    return ops.sort((a, b) => Number(a.createdAtMs || 0) - Number(b.createdAtMs || 0));
  }

  async countPendingOutboxOps(namespace?: string): Promise<number> {
    const ops = await this.listOutboxOps(namespace);
    return ops.filter((o) => o.status === 'pending' || o.status === 'syncing').length;
  }

  /**
   * Clears ALL records belonging strictly to `namespace` across all 6 stores.
   * NEVER touches `local_guest` when clearing a signed-out cloud account's namespace,
   * and NEVER touches other users' namespaces.
   */
  async clearNamespace(namespace: string): Promise<number> {
    const cleanNs = String(namespace || '').trim();
    if (!cleanNs) return 0;
    let deleted = 0;
    for (const store of LOCAL_STORE_NAMES) {
      const items = await this.listByNamespace<Record<string, unknown>>(store, cleanNs);
      const keyField = getKeyPath(store);
      for (const item of items) {
        const k = String(item[keyField] || '');
        if (!k) continue;
        await this.delete(store, k);
        deleted += 1;
      }
    }
    return deleted;
  }

  /**
   * Clears all namespaces associated with a specific cloud UID (`${uid}:*`) while
   * keeping `local_guest` and other UIDs untouched.
   */
  async clearUidNamespaces(uid: string): Promise<number> {
    const cleanUid = String(uid || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanUid) return 0;
    const prefix = `${cleanUid}:`;
    let deleted = 0;
    for (const store of LOCAL_STORE_NAMES) {
      const items = await this.listByNamespace<Record<string, unknown>>(store);
      const keyField = getKeyPath(store);
      for (const item of items) {
        const ns = String(item.namespace || '');
        if (!ns.startsWith(prefix)) continue;
        const k = String(item[keyField] || '');
        if (!k) continue;
        await this.delete(store, k);
        deleted += 1;
      }
    }
    return deleted;
  }

  /**
   * Full device wipe invoked ONLY when the user explicitly clicks "مسح بيانات هذا الجهاز".
   */
  async clearAllStores(): Promise<void> {
    for (const store of LOCAL_STORE_NAMES) {
      const items = await this.listByNamespace<Record<string, unknown>>(store);
      const keyField = getKeyPath(store);
      for (const item of items) {
        const k = String(item[keyField] || '');
        if (k) await this.delete(store, k);
      }
      this.memoryStores[store].clear();
      if (this.fallbackStorage) {
        try {
          this.fallbackStorage.removeItem(`${this.fallbackPrefix}${store}`);
        } catch {
          // ignore
        }
      }
    }
  }
}

/**
 * One-time non-destructive import from existing `localStorage` keys
 * (`six_aside_demo_local_v3`, `maydan_google_player_*`, `maydan_tactics_studio_v1`)
 * into IndexedDB `maydan_local_v1`. Original `localStorage` keys are preserved intact.
 */
export async function migrateLegacyLocalStorageOnce(
  localDb: MaydanLocalDb,
  storage?: StorageLike | null
): Promise<{ imported: boolean; workspaceImported: boolean; tacticsImported: boolean; googleProfilesImported: number }> {
  const existingFlag = await localDb.loadSyncMeta('global::legacy_import_v1');
  if (existingFlag && existingFlag.legacyImportVersion === 1) {
    return { imported: false, workspaceImported: false, tacticsImported: false, googleProfilesImported: 0 };
  }

  let ls: StorageLike | null = storage ?? null;
  if (storage === undefined) {
    try {
      ls =
        typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage
          ? globalThis.localStorage
          : null;
    } catch {
      ls = null;
    }
  }

  let workspaceImported = false;
  let tacticsImported = false;
  let googleProfilesImported = 0;

  if (ls) {
    // 1. Standalone local workspace (`six_aside_demo_local_v3`)
    try {
      const rawDemo = ls.getItem('six_aside_demo_local_v3');
      if (rawDemo) {
        const parsed = JSON.parse(rawDemo) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object') {
          const existingWs = await localDb.loadWorkspace(LOCAL_GUEST_NAMESPACE);
          if (!existingWs) {
            await localDb.saveWorkspace(LOCAL_GUEST_NAMESPACE, parsed);
            workspaceImported = true;
          }
        }
      }
    } catch {
      // ignore malformed legacy JSON
    }

    // 2. Tactics Studio custom plans (`maydan_tactics_studio_v1`)
    try {
      const rawTactics = ls.getItem('maydan_tactics_studio_v1');
      if (rawTactics) {
        const parsed = JSON.parse(rawTactics) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object') {
          const existingTac = await localDb.loadTacticsStudio(LOCAL_GUEST_NAMESPACE);
          if (!existingTac) {
            await localDb.saveTacticsStudio(LOCAL_GUEST_NAMESPACE, parsed);
            tacticsImported = true;
          }
        }
      }
    } catch {
      // ignore malformed legacy JSON
    }

    // 3. Per-UID personal workspaces (`maydan_google_player_<uid>`)
    try {
      for (let i = 0; i < ls.length; i++) {
        const k = ls.key(i);
        if (!k || !k.startsWith('maydan_google_player_')) continue;
        const uid = k.slice('maydan_google_player_'.length).replace(/[^a-zA-Z0-9_-]/g, '');
        if (!uid) continue;
        const raw = ls.getItem(k);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          if (parsed && typeof parsed === 'object') {
            const ns = buildNamespace(uid, 'personal');
            const existing = await localDb.loadWorkspace(ns);
            if (!existing) {
              await localDb.saveWorkspace(ns, parsed);
              googleProfilesImported += 1;
            }
          }
        } catch {
          // ignore malformed profile JSON
        }
      }
    } catch {
      // ignore enumeration errors
    }
  }

  await localDb.saveSyncMeta({
    key: 'global::legacy_import_v1',
    namespace: 'global',
    lastSyncedAtMs: 0,
    remoteTeamId: '',
    ownerUid: '',
    legacyImportVersion: 1,
  });

  return {
    imported: true,
    workspaceImported,
    tacticsImported,
    googleProfilesImported,
  };
}
