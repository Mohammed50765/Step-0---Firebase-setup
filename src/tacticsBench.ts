/**
 * MAYDAN 6V6 — INTEGRATED BENCH & TACTICAL LINEUP ENGINE
 * Pure, deterministic TypeScript module (zero DOM / zero Firebase).
 *
 * Guarantees strict roster integrity across all tactical formations & sizes
 * (5v5, 6v6, 7v7, 11v11):
 *  - Every player is in EXACTLY ONE state: 'starter' | 'bench' | 'unavailable'.
 *  - Zero duplicate players across pitch slots or between pitch and bench.
 *  - Unavailable players are never mutated or silently forced onto the pitch.
 *  - Formation / size transitions preserve bench order, move excess starters to
 *    bench when shrinking, and transparently promote bench players when expanding.
 *  - Captain / Set-piece roles are preserved non-destructively with explicit
 *    warnings when assigned players are moved to the bench or unavailable.
 *  - Pit-Wall rotation pairings are revalidated against roster/availability
 *    changes and strictly guarded against self-substitution (in === out).
 */

import type { MinimalPlayer } from './tacticsData';
import type { RotationSubEvent } from './engine/pitWallRotation';

export type PlayerLineupState = 'starter' | 'bench' | 'unavailable';

export interface SetPieceRoles {
  captainId: string;
  cornerId: string;
  freeKickId: string;
  backupGkId: string;
}

export interface LineupBenchSnapshot {
  /** Mapping of 0-based pitch slot index -> assigned starter playerId */
  slots: Record<number, string>;
  /** Ordered list of active starter player IDs (by slot index) */
  starterIds: string[];
  /** Ordered list of available substitute player IDs */
  benchIds: string[];
  /** Unavailable player IDs (excluded from starters & active bench without mutating availability) */
  unavailableIds: string[];
  /** Quick lookup of every roster player's exact state */
  stateByPlayerId: Record<string, PlayerLineupState>;
}

export interface SetPieceBenchWarning {
  roleKey: keyof SetPieceRoles;
  labelAr: string;
  labelEn: string;
  playerId: string;
  playerName: string;
  status: 'bench' | 'unavailable';
}

export interface PitWallRevalidationResult {
  validEvents: RotationSubEvent[];
  removedEventIds: string[];
  warningsAr: string[];
  warningsEn: string[];
}

export function isPlayerUnavailable(player: Pick<MinimalPlayer, 'availableStatus'> | null | undefined): boolean {
  return Boolean(player && player.availableStatus === 'unavailable');
}

/**
 * Reconciles pitch slot assignments, preferred bench order, and squad availability
 * into a single canonical LineupBenchSnapshot with zero duplicates and 100% conservation.
 */
export function reconcileLineupAndBench(params: {
  players: ReadonlyArray<MinimalPlayer>;
  slotCount: number;
  currentSlots: Record<number, string | undefined>;
  preferredBenchIds?: ReadonlyArray<string>;
}): LineupBenchSnapshot {
  const players = Array.isArray(params.players) ? params.players : [];
  const slotCount = Math.max(1, Math.floor(Number(params.slotCount) || 6));
  const currentSlots = params.currentSlots || {};
  const preferredBenchIds = Array.isArray(params.preferredBenchIds) ? params.preferredBenchIds : [];

  const playerMap = new Map<string, MinimalPlayer>();
  const unavailableIds: string[] = [];
  const availableIds: string[] = [];
  const unavailableSet = new Set<string>();

  for (const p of players) {
    if (!p || !p.id || playerMap.has(p.id)) continue;
    playerMap.set(p.id, p);
    if (isPlayerUnavailable(p)) {
      unavailableIds.push(p.id);
      unavailableSet.add(p.id);
    } else {
      availableIds.push(p.id);
    }
  }

  const slots: Record<number, string> = {};
  const starterIds: string[] = [];
  const assignedStarterSet = new Set<string>();

  for (let idx = 0; idx < slotCount; idx++) {
    const pid = String(currentSlots[idx] || '').trim();
    if (!pid) continue;
    if (!playerMap.has(pid) || unavailableSet.has(pid) || assignedStarterSet.has(pid)) {
      continue;
    }
    slots[idx] = pid;
    starterIds.push(pid);
    assignedStarterSet.add(pid);
  }

  // Build bench strictly from remaining available players, preserving preferredBenchIds order first
  const benchIds: string[] = [];
  const benchSet = new Set<string>();

  for (const pid of preferredBenchIds) {
    if (!pid || !playerMap.has(pid) || unavailableSet.has(pid) || assignedStarterSet.has(pid) || benchSet.has(pid)) {
      continue;
    }
    benchIds.push(pid);
    benchSet.add(pid);
  }

  for (const pid of availableIds) {
    if (assignedStarterSet.has(pid) || benchSet.has(pid)) continue;
    benchIds.push(pid);
    benchSet.add(pid);
  }

  const stateByPlayerId: Record<string, PlayerLineupState> = {};
  starterIds.forEach((id) => {
    stateByPlayerId[id] = 'starter';
  });
  benchIds.forEach((id) => {
    stateByPlayerId[id] = 'bench';
  });
  unavailableIds.forEach((id) => {
    stateByPlayerId[id] = 'unavailable';
  });

  return {
    slots,
    starterIds,
    benchIds,
    unavailableIds,
    stateByPlayerId,
  };
}

/**
 * Swaps an available bench player into a pitch slot.
 * If the pitch slot is currently occupied, the displaced starter moves to the bench
 * at the incoming player's exact bench index.
 * If the pitch slot is empty, the bench player fills it cleanly.
 */
export function swapBenchWithPitchSlot(params: {
  players: ReadonlyArray<MinimalPlayer>;
  slotCount: number;
  currentSlots: Record<number, string | undefined>;
  preferredBenchIds?: ReadonlyArray<string>;
  benchPlayerId: string;
  targetSlotIdx: number;
}): {
  snapshot: LineupBenchSnapshot;
  swappedOutPlayerId: string | null;
  changed: boolean;
} {
  const { players, slotCount, benchPlayerId, targetSlotIdx } = params;
  const base = reconcileLineupAndBench({
    players,
    slotCount,
    currentSlots: params.currentSlots,
    preferredBenchIds: params.preferredBenchIds,
  });

  if (targetSlotIdx < 0 || targetSlotIdx >= slotCount) {
    return { snapshot: base, swappedOutPlayerId: null, changed: false };
  }
  if (base.stateByPlayerId[benchPlayerId] !== 'bench') {
    return { snapshot: base, swappedOutPlayerId: null, changed: false };
  }

  const nextSlots: Record<number, string | undefined> = { ...base.slots };
  const prevStarterId = base.slots[targetSlotIdx] || null;
  const nextBenchOrder = base.benchIds.slice();
  const benchIdx = nextBenchOrder.indexOf(benchPlayerId);

  nextSlots[targetSlotIdx] = benchPlayerId;
  if (benchIdx >= 0) {
    if (prevStarterId) {
      nextBenchOrder[benchIdx] = prevStarterId;
    } else {
      nextBenchOrder.splice(benchIdx, 1);
    }
  } else if (prevStarterId) {
    nextBenchOrder.unshift(prevStarterId);
  }

  const snapshot = reconcileLineupAndBench({
    players,
    slotCount,
    currentSlots: nextSlots,
    preferredBenchIds: nextBenchOrder,
  });

  return {
    snapshot,
    swappedOutPlayerId: prevStarterId,
    changed: true,
  };
}

/**
 * Moves a starter from a pitch slot onto the substitute bench, leaving the slot empty.
 */
export function moveStarterToBench(params: {
  players: ReadonlyArray<MinimalPlayer>;
  slotCount: number;
  currentSlots: Record<number, string | undefined>;
  preferredBenchIds?: ReadonlyArray<string>;
  fromSlotIdx: number;
}): {
  snapshot: LineupBenchSnapshot;
  movedPlayerId: string | null;
  changed: boolean;
} {
  const { players, slotCount, fromSlotIdx } = params;
  const base = reconcileLineupAndBench({
    players,
    slotCount,
    currentSlots: params.currentSlots,
    preferredBenchIds: params.preferredBenchIds,
  });

  const movedPlayerId = base.slots[fromSlotIdx] || null;
  if (!movedPlayerId) {
    return { snapshot: base, movedPlayerId: null, changed: false };
  }

  const nextSlots: Record<number, string | undefined> = { ...base.slots };
  delete nextSlots[fromSlotIdx];
  const nextBenchOrder = [movedPlayerId, ...base.benchIds.filter((id) => id !== movedPlayerId)];

  const snapshot = reconcileLineupAndBench({
    players,
    slotCount,
    currentSlots: nextSlots,
    preferredBenchIds: nextBenchOrder,
  });

  return { snapshot, movedPlayerId, changed: true };
}

/**
 * Swaps two pitch slots cleanly without altering the bench.
 */
export function swapPitchSlots(params: {
  players: ReadonlyArray<MinimalPlayer>;
  slotCount: number;
  currentSlots: Record<number, string | undefined>;
  preferredBenchIds?: ReadonlyArray<string>;
  slotA: number;
  slotB: number;
}): {
  snapshot: LineupBenchSnapshot;
  changed: boolean;
} {
  const { players, slotCount, slotA, slotB } = params;
  const base = reconcileLineupAndBench({
    players,
    slotCount,
    currentSlots: params.currentSlots,
    preferredBenchIds: params.preferredBenchIds,
  });

  if (slotA === slotB || slotA < 0 || slotB < 0 || slotA >= slotCount || slotB >= slotCount) {
    return { snapshot: base, changed: false };
  }

  const a = base.slots[slotA];
  const b = base.slots[slotB];
  if (!a && !b) return { snapshot: base, changed: false };

  const nextSlots: Record<number, string | undefined> = { ...base.slots };
  if (b) nextSlots[slotA] = b;
  else delete nextSlots[slotA];
  if (a) nextSlots[slotB] = a;
  else delete nextSlots[slotB];

  return {
    snapshot: reconcileLineupAndBench({
      players,
      slotCount,
      currentSlots: nextSlots,
      preferredBenchIds: base.benchIds,
    }),
    changed: true,
  };
}

/**
 * Handles formation or pitch-size transitions (e.g., 6v6 -> 5v5, 6v6 -> 7v7, 7v7 -> 11v11):
 *  - Preserves existing starter slots up to `min(fromSlotCount, toSlotCount)`.
 *  - On shrink: excess starters move cleanly to the front of the bench.
 *  - On expand: if `autoPromoteBench` is true, promotes available bench players
 *    in bench order into newly created empty slots transparently.
 *  - Backward-compatible when `fromBenchIds` is undefined.
 */
export function transitionFormationLineup(params: {
  players: ReadonlyArray<MinimalPlayer>;
  fromSlotCount: number;
  fromSlots: Record<number, string | undefined>;
  fromBenchIds?: ReadonlyArray<string>;
  toSlotCount: number;
  autoPromoteBench?: boolean;
}): {
  snapshot: LineupBenchSnapshot;
  demotedToBenchIds: string[];
  promotedFromBenchIds: string[];
} {
  const { players, fromSlotCount, toSlotCount } = params;
  const autoPromoteBench = params.autoPromoteBench !== false;

  const prev = reconcileLineupAndBench({
    players,
    slotCount: fromSlotCount,
    currentSlots: params.fromSlots,
    preferredBenchIds: params.fromBenchIds,
  });

  const nextSlots: Record<number, string | undefined> = {};
  const demotedToBenchIds: string[] = [];
  const promotedFromBenchIds: string[] = [];

  for (let i = 0; i < fromSlotCount; i++) {
    const pid = prev.slots[i];
    if (!pid) continue;
    if (i < toSlotCount) {
      nextSlots[i] = pid;
    } else {
      demotedToBenchIds.push(pid);
    }
  }

  let nextBenchOrder = [...demotedToBenchIds, ...prev.benchIds];

  // Expand: fill newly opened slots (fromSlotCount .. toSlotCount - 1) from bench order
  if (autoPromoteBench && toSlotCount > fromSlotCount) {
    const remainingBench = nextBenchOrder.slice();
    for (let idx = fromSlotCount; idx < toSlotCount; idx++) {
      if (nextSlots[idx]) continue;
      const nextSub = remainingBench.shift();
      if (!nextSub) break;
      nextSlots[idx] = nextSub;
      promotedFromBenchIds.push(nextSub);
    }
    nextBenchOrder = remainingBench;
  }

  const snapshot = reconcileLineupAndBench({
    players,
    slotCount: toSlotCount,
    currentSlots: nextSlots,
    preferredBenchIds: nextBenchOrder,
  });

  return {
    snapshot,
    demotedToBenchIds,
    promotedFromBenchIds,
  };
}

/**
 * Non-destructively inspects Captain & Set-Piece role assignments against the active lineup.
 * Never erases or silently reassigns any role — only reports warnings when a role holder
 * is currently sitting on the bench (or unavailable).
 */
export function checkSetPieceBenchWarnings(params: {
  setPieces: Partial<SetPieceRoles> | null | undefined;
  snapshot: LineupBenchSnapshot;
  players: ReadonlyArray<MinimalPlayer>;
}): SetPieceBenchWarning[] {
  const sp = params.setPieces;
  if (!sp) return [];

  const playerById = new Map(params.players.map((p) => [p.id, p]));
  const warnings: SetPieceBenchWarning[] = [];

  const roles: Array<{
    key: keyof SetPieceRoles;
    labelAr: string;
    labelEn: string;
    warnWhenOnBench: boolean;
  }> = [
    { key: 'captainId', labelAr: 'قائد الملعب', labelEn: 'Captain', warnWhenOnBench: true },
    { key: 'cornerId', labelAr: 'منفّذ الركنيات', labelEn: 'Corner Taker', warnWhenOnBench: true },
    { key: 'freeKickId', labelAr: 'منفّذ الضربات الحرة', labelEn: 'Free-Kick Taker', warnWhenOnBench: true },
    // Backup GK naturally sits on the bench — only warn if unavailable
    { key: 'backupGkId', labelAr: 'الحارس البديل', labelEn: 'Backup GK', warnWhenOnBench: false },
  ];

  for (const r of roles) {
    const pid = String(sp[r.key] || '').trim();
    if (!pid) continue;
    const pl = playerById.get(pid);
    if (!pl) continue;
    const st = params.snapshot.stateByPlayerId[pid];
    if (st === 'unavailable') {
      warnings.push({
        roleKey: r.key,
        labelAr: r.labelAr,
        labelEn: r.labelEn,
        playerId: pid,
        playerName: pl.name,
        status: 'unavailable',
      });
    } else if (st === 'bench' && r.warnWhenOnBench) {
      warnings.push({
        roleKey: r.key,
        labelAr: r.labelAr,
        labelEn: r.labelEn,
        playerId: pid,
        playerName: pl.name,
        status: 'bench',
      });
    }
  }

  return warnings;
}

/**
 * Revalidates Pit-Wall scheduled substitution events whenever roster, lineup, or
 * availability changes. Filters out invalid pairings (unavailable players, deleted
 * players, or self-substitutions where in === out) and produces clear warnings.
 */
export function revalidatePitWallPairings(params: {
  events: ReadonlyArray<RotationSubEvent>;
  players: ReadonlyArray<MinimalPlayer>;
}): PitWallRevalidationResult {
  const availableSet = new Set(
    params.players.filter((p) => p && p.id && !isPlayerUnavailable(p)).map((p) => p.id)
  );

  const validEvents: RotationSubEvent[] = [];
  const removedEventIds: string[] = [];
  const warningsAr: string[] = [];
  const warningsEn: string[] = [];

  for (const ev of params.events) {
    if (!ev) continue;
    if (ev.outPlayerId === ev.inPlayerId) {
      removedEventIds.push(ev.id);
      warningsAr.push(`تم استبعاد تبديل غير صالح في د ${ev.minute} (نفس اللاعب داخل وخارج).`);
      warningsEn.push(`Removed invalid sub at min ${ev.minute} (self-substitution).`);
      continue;
    }
    if (!availableSet.has(ev.outPlayerId) || !availableSet.has(ev.inPlayerId)) {
      removedEventIds.push(ev.id);
      warningsAr.push(
        `تم تحديث جدول د ${ev.minute} لأن أحد اللاعبين (${ev.outPlayerName} / ${ev.inPlayerName}) لم يعد متاحاً.`
      );
      warningsEn.push(
        `Updated min ${ev.minute} sub because a player (${ev.outPlayerName} / ${ev.inPlayerName}) is no longer available.`
      );
      continue;
    }
    validEvents.push(ev);
  }

  return {
    validEvents,
    removedEventIds,
    warningsAr,
    warningsEn,
  };
}
