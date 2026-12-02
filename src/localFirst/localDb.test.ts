import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCAL_GUEST_NAMESPACE,
  MaydanLocalDb,
  buildNamespace,
  migrateLegacyLocalStorageOnce,
  type StorageLike,
} from './localDb';

function makeMemoryStorage(initial: Record<string, string> = {}): StorageLike {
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
  };
}

test('buildNamespace creates clean isolated namespaces for local_guest, personal, and team accounts', () => {
  assert.equal(buildNamespace(null, null), LOCAL_GUEST_NAMESPACE);
  assert.equal(buildNamespace('', 'team1'), LOCAL_GUEST_NAMESPACE);
  assert.equal(buildNamespace('uidA', null), 'uidA:personal');
  assert.equal(buildNamespace('uidA', 'team_alpha'), 'uidA:team_alpha');
  assert.equal(buildNamespace('uid/A!?', 'team 1'), 'uidA:team1');
});

test('MaydanLocalDb isolates namespaces cleanly across local_guest, uidA, and uidB and supports reload via fallbackStorage', async () => {
  const ls = makeMemoryStorage();
  const db1 = new MaydanLocalDb({ forceMemory: true, fallbackStorage: ls });

  const nsA = buildNamespace('uidA', 'team1');
  const nsB = buildNamespace('uidB', 'team2');

  await db1.saveWorkspace(LOCAL_GUEST_NAMESPACE, { players: [{ id: 'g1', name: 'ضيف محلي' }] });
  await db1.saveWorkspace(nsA, { players: [{ id: 'a1', name: 'لاعب أ' }] });
  await db1.saveWorkspace(nsB, { players: [{ id: 'b1', name: 'لاعب ب' }] });
  await db1.saveTacticsStudio(LOCAL_GUEST_NAMESPACE, { customPlans: [{ id: 'plan_local' }] });
  await db1.saveTacticsStudio(nsA, { customPlans: [{ id: 'plan_a' }] });
  await db1.saveMediaBlob(nsA, 'avatar_a', 'data:image/jpeg;base64,AAA');

  // Re-instantiate simulating a page reload — data must persist from fallbackStorage
  const db2 = new MaydanLocalDb({ forceMemory: true, fallbackStorage: ls });
  const wsGuest = await db2.loadWorkspace(LOCAL_GUEST_NAMESPACE);
  const wsA = await db2.loadWorkspace(nsA);
  const wsB = await db2.loadWorkspace(nsB);
  assert.equal((wsGuest?.data.players as Array<{ name: string }>)[0].name, 'ضيف محلي');
  assert.equal((wsA?.data.players as Array<{ name: string }>)[0].name, 'لاعب أ');
  assert.equal((wsB?.data.players as Array<{ name: string }>)[0].name, 'لاعب ب');

  // Clearing uidA namespaces MUST NOT touch local_guest or uidB!
  const removedA = await db2.clearUidNamespaces('uidA');
  assert.ok(removedA >= 3);
  assert.equal(await db2.loadWorkspace(nsA), null);
  assert.equal(await db2.loadTacticsStudio(nsA), null);
  assert.equal(await db2.loadMediaBlob(nsA, 'avatar_a'), null);

  // local_guest and uidB remain completely intact
  assert.ok(await db2.loadWorkspace(LOCAL_GUEST_NAMESPACE));
  assert.ok(await db2.loadTacticsStudio(LOCAL_GUEST_NAMESPACE));
  assert.ok(await db2.loadWorkspace(nsB));

  // Explicit clearAllStores wipes everything
  await db2.clearAllStores();
  assert.equal(await db2.loadWorkspace(LOCAL_GUEST_NAMESPACE), null);
  assert.equal(await db2.loadWorkspace(nsB), null);
});

test('migrateLegacyLocalStorageOnce performs a one-time non-destructive import from localStorage into IndexedDB', async () => {
  const ls = makeMemoryStorage({
    six_aside_demo_local_v3: JSON.stringify({ players: [{ id: 'p1', name: 'أبو فهد' }] }),
    maydan_tactics_studio_v1: JSON.stringify({ customPlans: [{ id: 'cp1', name: 'خطة الضغط' }] }),
    maydan_google_player_uid42: JSON.stringify({ players: [{ id: 'uid42', name: 'سالم' }] }),
  });
  const db = new MaydanLocalDb({ forceMemory: true, fallbackStorage: null });

  const firstRun = await migrateLegacyLocalStorageOnce(db, ls);
  assert.equal(firstRun.imported, true);
  assert.equal(firstRun.workspaceImported, true);
  assert.equal(firstRun.tacticsImported, true);
  assert.equal(firstRun.googleProfilesImported, 1);

  // Verify data arrived in IndexedDB under proper namespaces
  const guestWs = await db.loadWorkspace(LOCAL_GUEST_NAMESPACE);
  assert.equal((guestWs?.data.players as Array<{ name: string }>)[0].name, 'أبو فهد');
  const guestTac = await db.loadTacticsStudio(LOCAL_GUEST_NAMESPACE);
  assert.equal((guestTac?.data.customPlans as Array<{ id: string }>)[0].id, 'cp1');
  const personalWs = await db.loadWorkspace(buildNamespace('uid42', 'personal'));
  assert.equal((personalWs?.data.players as Array<{ name: string }>)[0].name, 'سالم');

  // Original localStorage keys MUST NOT be deleted (non-destructive)
  assert.ok(ls.getItem('six_aside_demo_local_v3'));
  assert.ok(ls.getItem('maydan_tactics_studio_v1'));
  assert.ok(ls.getItem('maydan_google_player_uid42'));

  // Second run is a no-op
  const secondRun = await migrateLegacyLocalStorageOnce(db, ls);
  assert.equal(secondRun.imported, false);
  assert.equal(secondRun.workspaceImported, false);
  assert.equal(secondRun.tacticsImported, false);
  assert.equal(secondRun.googleProfilesImported, 0);
});
