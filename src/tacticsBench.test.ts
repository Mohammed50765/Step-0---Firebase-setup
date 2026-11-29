import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkSetPieceBenchWarnings,
  moveStarterToBench,
  reconcileLineupAndBench,
  revalidatePitWallPairings,
  swapBenchWithPitchSlot,
  swapPitchSlots,
  transitionFormationLineup,
} from './tacticsBench';
import type { MinimalPlayer } from './tacticsData';
import type { RotationSubEvent } from './engine/pitWallRotation';

function makeSquad(): MinimalPlayer[] {
  return [
    { id: 'p1', name: 'نوير', primaryPos: 'حارس مرمى', jersey: 1, availableStatus: 'available' },
    { id: 'p2', name: 'راموس', primaryPos: 'مدافع', jersey: 4, availableStatus: 'available' },
    { id: 'p3', name: 'كروس', primaryPos: 'لاعب وسط', jersey: 8, availableStatus: 'available' },
    { id: 'p4', name: 'ميسي', primaryPos: 'لاعب وسط', jersey: 10, availableStatus: 'available' },
    { id: 'p5', name: 'يامال', primaryPos: 'جناح', jersey: 19, availableStatus: 'available' },
    { id: 'p6', name: 'رونالدو', primaryPos: 'مهاجم', jersey: 7, availableStatus: 'available' },
    { id: 'p7', name: 'مبابي', primaryPos: 'مهاجم', jersey: 9, availableStatus: 'available' },
    { id: 'p8', name: 'مالديني', primaryPos: 'مدافع', jersey: 3, availableStatus: 'available' },
    { id: 'p9', name: 'لاعب مصاب', primaryPos: 'مدافع', jersey: 5, availableStatus: 'unavailable' },
  ];
}

test('reconcileLineupAndBench guarantees exact 1-state partition with zero duplicates and excludes unavailable players', () => {
  const squad = makeSquad();
  const snap = reconcileLineupAndBench({
    players: squad,
    slotCount: 6,
    currentSlots: {
      0: 'p1',
      1: 'p2',
      2: 'p2', // duplicate! must be deduplicated
      3: 'p9', // unavailable! must NOT stay in starters
      4: 'p5',
      5: 'p6',
    },
    preferredBenchIds: ['p8', 'p7'],
  });

  assert.deepEqual(snap.starterIds, ['p1', 'p2', 'p5', 'p6']);
  assert.deepEqual(snap.benchIds, ['p8', 'p7', 'p3', 'p4']);
  assert.deepEqual(snap.unavailableIds, ['p9']);

  // Every squad member exists in exactly one bucket
  const all = [...snap.starterIds, ...snap.benchIds, ...snap.unavailableIds];
  assert.equal(all.length, squad.length);
  assert.equal(new Set(all).size, squad.length);
  assert.equal(snap.stateByPlayerId['p9'], 'unavailable');
});

test('swapBenchWithPitchSlot performs clean 1-for-1 swap preserving bench position and zero duplicates', () => {
  const squad = makeSquad();
  const initialSlots = { 0: 'p1', 1: 'p2', 2: 'p3', 3: 'p4', 4: 'p5', 5: 'p6' };

  const res = swapBenchWithPitchSlot({
    players: squad,
    slotCount: 6,
    currentSlots: initialSlots,
    preferredBenchIds: ['p7', 'p8'],
    benchPlayerId: 'p7',
    targetSlotIdx: 5, // swap Mbappe (#9) into Ronaldo's (#7) slot
  });

  assert.equal(res.changed, true);
  assert.equal(res.swappedOutPlayerId, 'p6');
  assert.equal(res.snapshot.slots[5], 'p7');
  assert.deepEqual(res.snapshot.benchIds, ['p6', 'p8']);
  assert.equal(res.snapshot.starterIds.length, 6);
  assert.ok(!res.snapshot.starterIds.includes('p6'));

  // Rejects unavailable player swap cleanly
  const bad = swapBenchWithPitchSlot({
    players: squad,
    slotCount: 6,
    currentSlots: res.snapshot.slots,
    preferredBenchIds: res.snapshot.benchIds,
    benchPlayerId: 'p9',
    targetSlotIdx: 1,
  });
  assert.equal(bad.changed, false);
});

test('moveStarterToBench and swapPitchSlots maintain roster conservation', () => {
  const squad = makeSquad();
  const initialSlots = { 0: 'p1', 1: 'p2', 2: 'p3', 3: 'p4', 4: 'p5', 5: 'p6' };

  const moved = moveStarterToBench({
    players: squad,
    slotCount: 6,
    currentSlots: initialSlots,
    preferredBenchIds: ['p7', 'p8'],
    fromSlotIdx: 4,
  });
  assert.equal(moved.changed, true);
  assert.equal(moved.movedPlayerId, 'p5');
  assert.equal(moved.snapshot.slots[4], undefined);
  assert.deepEqual(moved.snapshot.benchIds, ['p5', 'p7', 'p8']);

  // Promote bench player p8 into empty slot 4
  const promoted = swapBenchWithPitchSlot({
    players: squad,
    slotCount: 6,
    currentSlots: moved.snapshot.slots,
    preferredBenchIds: moved.snapshot.benchIds,
    benchPlayerId: 'p8',
    targetSlotIdx: 4,
  });
  assert.equal(promoted.changed, true);
  assert.equal(promoted.swappedOutPlayerId, null);
  assert.equal(promoted.snapshot.slots[4], 'p8');
  assert.deepEqual(promoted.snapshot.benchIds, ['p5', 'p7']);

  // Swap two pitch slots (slot 1 <-> slot 4)
  const swapped = swapPitchSlots({
    players: squad,
    slotCount: 6,
    currentSlots: promoted.snapshot.slots,
    preferredBenchIds: promoted.snapshot.benchIds,
    slotA: 1,
    slotB: 4,
  });
  assert.equal(swapped.changed, true);
  assert.equal(swapped.snapshot.slots[1], 'p8');
  assert.equal(swapped.snapshot.slots[4], 'p2');
  assert.deepEqual(swapped.snapshot.benchIds, ['p5', 'p7']);
});

test('transitionFormationLineup handles 6v6 -> 5v5 shrink and 5v5 -> 7v7 -> 11v11 expansion cleanly', () => {
  const squad = makeSquad(); // 8 available + 1 unavailable
  const slots6 = { 0: 'p1', 1: 'p2', 2: 'p3', 3: 'p4', 4: 'p5', 5: 'p6' };

  // Shrink 6v6 -> 5v5: slot 5 (p6) demotes cleanly to top of bench
  const to5 = transitionFormationLineup({
    players: squad,
    fromSlotCount: 6,
    fromSlots: slots6,
    fromBenchIds: ['p7', 'p8'],
    toSlotCount: 5,
  });
  assert.deepEqual(to5.demotedToBenchIds, ['p6']);
  assert.equal(to5.snapshot.starterIds.length, 5);
  assert.deepEqual(to5.snapshot.benchIds, ['p6', 'p7', 'p8']);

  // Expand 5v5 -> 7v7: promotes top 2 bench players (p6, p7) transparently, leaving p8 on bench
  const to7 = transitionFormationLineup({
    players: squad,
    fromSlotCount: 5,
    fromSlots: to5.snapshot.slots,
    fromBenchIds: to5.snapshot.benchIds,
    toSlotCount: 7,
  });
  assert.deepEqual(to7.promotedFromBenchIds, ['p6', 'p7']);
  assert.equal(to7.snapshot.starterIds.length, 7);
  assert.deepEqual(to7.snapshot.benchIds, ['p8']);

  // Expand 7v7 -> 11v11 with only 8 available players: promotes p8, leaves slots 8..10 empty, NEVER promotes unavailable p9
  const to11 = transitionFormationLineup({
    players: squad,
    fromSlotCount: 7,
    fromSlots: to7.snapshot.slots,
    fromBenchIds: to7.snapshot.benchIds,
    toSlotCount: 11,
  });
  assert.deepEqual(to11.promotedFromBenchIds, ['p8']);
  assert.equal(to11.snapshot.starterIds.length, 8);
  assert.deepEqual(to11.snapshot.benchIds, []);
  assert.deepEqual(to11.snapshot.unavailableIds, ['p9']);
});

test('checkSetPieceBenchWarnings flags bench/unavailable role holders without erasing roles', () => {
  const squad = makeSquad();
  const snap = reconcileLineupAndBench({
    players: squad,
    slotCount: 6,
    currentSlots: { 0: 'p1', 1: 'p2', 2: 'p3', 3: 'p7', 4: 'p5', 5: 'p6' },
    preferredBenchIds: ['p4', 'p8'],
  });

  const setPieces = {
    captainId: 'p4', // Messi on bench -> should warn!
    cornerId: 'p3', // Kroos starting -> OK
    freeKickId: 'p9', // unavailable -> should warn!
    backupGkId: 'p8', // Backup GK on bench -> normal, should NOT warn!
  };

  const warnings = checkSetPieceBenchWarnings({ setPieces, snapshot: snap, players: squad });
  assert.equal(warnings.length, 2);
  assert.equal(warnings[0].roleKey, 'captainId');
  assert.equal(warnings[0].status, 'bench');
  assert.equal(warnings[1].roleKey, 'freeKickId');
  assert.equal(warnings[1].status, 'unavailable');
  // Original roles remain untouched
  assert.equal(setPieces.captainId, 'p4');
  assert.equal(setPieces.freeKickId, 'p9');
});

test('revalidatePitWallPairings removes self-substitutions and unavailable players cleanly', () => {
  const squad = makeSquad();
  const events: RotationSubEvent[] = [
    {
      id: 'sub_1',
      minute: 12,
      outPlayerId: 'p6',
      outPlayerName: 'رونالدو',
      inPlayerId: 'p7',
      inPlayerName: 'مبابي',
      roleLabel: 'مهاجم',
      reasonAr: 'مناوبة',
    },
    {
      id: 'sub_self',
      minute: 18,
      outPlayerId: 'p4',
      outPlayerName: 'ميسي',
      inPlayerId: 'p4',
      inPlayerName: 'ميسي',
      roleLabel: 'وسط',
      reasonAr: 'خطأ',
    },
    {
      id: 'sub_unavail',
      minute: 24,
      outPlayerId: 'p2',
      outPlayerName: 'راموس',
      inPlayerId: 'p9',
      inPlayerName: 'لاعب مصاب',
      roleLabel: 'مدافع',
      reasonAr: 'مناوبة',
    },
  ];

  const check = revalidatePitWallPairings({ events, players: squad });
  assert.equal(check.validEvents.length, 1);
  assert.equal(check.validEvents[0].id, 'sub_1');
  assert.deepEqual(check.removedEventIds, ['sub_self', 'sub_unavail']);
  assert.equal(check.warningsAr.length, 2);
  assert.equal(check.warningsEn.length, 2);
});
