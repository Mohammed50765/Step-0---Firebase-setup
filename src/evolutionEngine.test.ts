import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  XP_PER_AP,
  EVO_STAT_CAP,
  EVO_MIN_XP,
  EVO_MAX_XP,
  RESPEC_COOLDOWN_MS,
  createZeroGrowthStats,
  createEmptyEvolutionProfile,
  normalizeEvolutionProfile,
  stepStatCost,
  cumStatCost,
  computeSingleStatGrowthCost,
  computeGrowthApCost,
  applyGrowthToStats6,
  computeNetXp,
  computeTotalEarnedAp,
  computeXpProgressToNextAp,
  computeDeterministicEvoScoreAndXp,
  buildEvolutionLedgerId,
  validateEvolutionAllocation,
  canRespecEvolution,
  buildRespecProfile,
  applyRevocationToProfile,
  handleBaseStatsChanged,
  findClaimableVerifiedMatches,
  buildEvolutionMigrationSummary,
  previewEffectiveOvr,
} from './evolutionEngine';
import type { Stats6 } from './ratingEngine';

describe('Maydan Player Evolution System Engine', () => {
  it('computes exact O(1) cumulative AP costs matching iterative step-by-step summation across 40..99', () => {
    // Spot check tier boundaries
    assert.equal(stepStatCost(40), 1);
    assert.equal(stepStatCost(69), 1);
    assert.equal(stepStatCost(70), 2);
    assert.equal(stepStatCost(79), 2);
    assert.equal(stepStatCost(80), 3);
    assert.equal(stepStatCost(89), 3);
    assert.equal(stepStatCost(90), 4);
    assert.equal(stepStatCost(94), 4);
    assert.equal(stepStatCost(95), 5);
    assert.equal(stepStatCost(98), 5);
    assert.equal(stepStatCost(99), null);

    // Exhaustive O(1) vs iterative equality check across entire 40..99 domain
    let running = 0;
    assert.equal(cumStatCost(40), 0);
    for (let v = 40; v < EVO_STAT_CAP; v++) {
      const step = stepStatCost(v);
      assert.ok(step !== null);
      running += step;
      assert.equal(cumStatCost(v + 1), running, `cumStatCost(${v + 1}) mismatch`);
    }

    // Example: 68 -> 72 = (68->69:1) + (69->70:1) + (70->71:2) + (71->72:2) = 6 AP
    assert.equal(computeSingleStatGrowthCost(68, 4), 6);
    // Example: 88 -> 92 = (88->89:3) + (89->90:3) + (90->91:4) + (91->92:4) = 14 AP
    assert.equal(computeSingleStatGrowthCost(88, 4), 14);
    // Example: 94 -> 99 = (94->95:4) + 4*5 = 24 AP
    assert.equal(computeSingleStatGrowthCost(94, 5), 24);
  });

  it('converts net XP to AP at exact 80 XP = 1 AP rate and clamps revocations safely at 0', () => {
    assert.equal(XP_PER_AP, 80);
    assert.equal(computeNetXp(240, 0), 240);
    assert.equal(computeTotalEarnedAp(240, 0), 3);
    assert.equal(computeTotalEarnedAp(239, 0), 2);
    assert.equal(computeNetXp(100, 250), 0);
    assert.equal(computeTotalEarnedAp(100, 250), 0);

    const prog = computeXpProgressToNextAp(190, 10); // net 180 -> 2 AP, 20/80 in bucket
    assert.equal(prog.netXp, 180);
    assert.equal(prog.totalAp, 2);
    assert.equal(prog.xpInCurrentBucket, 20);
    assert.equal(prog.xpRemainingForNextAp, 60);
    assert.equal(prog.progressPct, 25);
  });

  it('awards fair deterministic XP (40..100) across all 6 roles and 4 pitch modes with anti-exploit guards', () => {
    const stGreat = computeDeterministicEvoScoreAndXp({
      goals: 3, assists: 1, interceptions: 1, turnovers: 1, minutes: 50,
      matchResult: 'فوز', pitchMode: '6v6', goalsConceded: 1, roleAtMatch: 'ST',
    });
    const cmEngine = computeDeterministicEvoScoreAndXp({
      goals: 0, assists: 1, interceptions: 7, turnovers: 1, minutes: 50,
      matchResult: 'فوز', pitchMode: '6v6', goalsConceded: 1, roleAtMatch: 'CM',
    });
    const defWall = computeDeterministicEvoScoreAndXp({
      goals: 0, assists: 0, interceptions: 6, turnovers: 0, minutes: 50,
      matchResult: 'فوز', pitchMode: '6v6', goalsConceded: 0, roleAtMatch: 'DEF_CB',
    });
    const defPassiveCs = computeDeterministicEvoScoreAndXp({
      goals: 0, assists: 0, interceptions: 0, turnovers: 1, minutes: 50,
      matchResult: 'فوز', pitchMode: '6v6', goalsConceded: 0, roleAtMatch: 'DEF_CB',
    });
    const gkWall = computeDeterministicEvoScoreAndXp({
      goals: 0, assists: 0, interceptions: 6, turnovers: 0, minutes: 50,
      matchResult: 'فوز', pitchMode: '6v6', goalsConceded: 0, roleAtMatch: 'GK',
    });
    const wingerCreator = computeDeterministicEvoScoreAndXp({
      goals: 0, assists: 2, interceptions: 2, turnovers: 1, minutes: 50,
      matchResult: 'فوز', pitchMode: '6v6', goalsConceded: 1, roleAtMatch: 'WINGER',
    });
    const camMaestro = computeDeterministicEvoScoreAndXp({
      goals: 1, assists: 2, interceptions: 2, turnovers: 1, minutes: 50,
      matchResult: 'فوز', pitchMode: '6v6', goalsConceded: 1, roleAtMatch: 'CAM',
    });

    for (const r of [stGreat, cmEngine, defWall, defPassiveCs, gkWall, wingerCreator, camMaestro]) {
      assert.ok(r.xpAwarded >= EVO_MIN_XP && r.xpAwarded <= EVO_MAX_XP, `XP out of range: ${r.xpAwarded}`);
      assert.ok(r.scoreTenths >= 400 && r.scoreTenths <= 990);
    }

    // Active CM/DEF/GK/WINGER/CAM should all achieve strong high-XP matches (not taxed vs ST)
    assert.ok(cmEngine.xpAwarded >= 70, `CM engine should earn >=70 XP, got ${cmEngine.xpAwarded}`);
    assert.ok(defWall.xpAwarded >= 75, `Active DEF clean sheet should earn >=75 XP, got ${defWall.xpAwarded}`);
    assert.ok(gkWall.xpAwarded >= 75, `Active GK clean sheet should earn >=75 XP, got ${gkWall.xpAwarded}`);
    assert.ok(wingerCreator.xpAwarded >= 65);
    assert.ok(camMaestro.xpAwarded >= 75);
    // Passive clean sheet without defensive actions must earn significantly less than active defender
    assert.ok(defWall.xpAwarded > defPassiveCs.xpAwarded + 15);

    // Pitch mode scaling (5v5 < 6v6 < 7v7 < 11v11) for same 1G+1A
    const xp5 = computeDeterministicEvoScoreAndXp({ goals: 1, assists: 1, minutes: 50, matchResult: 'تعادل', pitchMode: '5v5', roleAtMatch: 'ST' });
    const xp6 = computeDeterministicEvoScoreAndXp({ goals: 1, assists: 1, minutes: 50, matchResult: 'تعادل', pitchMode: '6v6', roleAtMatch: 'ST' });
    const xp7 = computeDeterministicEvoScoreAndXp({ goals: 1, assists: 1, minutes: 50, matchResult: 'تعادل', pitchMode: '7v7', roleAtMatch: 'ST' });
    const xp11 = computeDeterministicEvoScoreAndXp({ goals: 1, assists: 1, minutes: 50, matchResult: 'تعادل', pitchMode: '11v11', roleAtMatch: 'ST' });
    assert.ok(xp5.scoreTenths < xp6.scoreTenths);
    assert.ok(xp6.scoreTenths < xp7.scoreTenths);
    assert.ok(xp7.scoreTenths < xp11.scoreTenths);

    // Cameo dampening (5 min) must heavily dampen match score toward neutral 600
    const full = computeDeterministicEvoScoreAndXp({ goals: 2, assists: 1, minutes: 50, matchResult: 'فوز', pitchMode: '6v6', roleAtMatch: 'ST' });
    const cameo = computeDeterministicEvoScoreAndXp({ goals: 2, assists: 1, minutes: 5, matchResult: 'فوز', pitchMode: '6v6', roleAtMatch: 'ST' });
    assert.ok(cameo.scoreTenths < full.scoreTenths - 100);
    assert.ok(cameo.xpAwarded < full.xpAwarded);

    // Poor game in a win must stay below 60.0 and receive minimum XP (40)
    const poorWin = computeDeterministicEvoScoreAndXp({
      goals: 0, assists: 0, interceptions: 0, turnovers: 10, minutes: 50,
      matchResult: 'فوز', pitchMode: '6v6', roleAtMatch: 'ST',
    });
    assert.ok(poorWin.scoreTenths < 600);
    assert.equal(poorWin.xpAwarded, EVO_MIN_XP);
  });

  it('validates stat allocations strictly against AP budget and 99 cap', () => {
    const base: Stats6 = { PAC: 70, SHO: 85, PAS: 55, DRI: 60, DEF: 45, PHY: 45 }; // sum = 360
    // 400 XP => 5 AP available
    // +2 PAS (55->57: 2 AP) + +1 PAC (70->71: 2 AP) = 4 AP <= 5 AP -> valid
    const ok = validateEvolutionAllocation(base, { PAC: 1, PAS: 2 }, 400, 0);
    assert.equal(ok.valid, true);
    assert.equal(ok.requiredAp, 4);
    assert.equal(ok.remainingAp, 1);
    assert.equal(ok.effectiveStats6.PAC, 71);
    assert.equal(ok.effectiveStats6.PAS, 57);

    // Exceeding AP budget -> invalid
    const overAp = validateEvolutionAllocation(base, { SHO: 2 }, 400, 0); // 85->87 = 6 AP > 5 AP
    assert.equal(overAp.valid, false);
    assert.equal(overAp.requiredAp, 6);

    // Exceeding 99 cap -> invalid even with infinite XP
    const overCap = validateEvolutionAllocation(base, { SHO: 15 }, 99999, 0); // 85+15 = 100 > 99
    assert.equal(overCap.valid, false);

    // Negative growth -> invalid
    const neg = validateEvolutionAllocation(base, { PAC: -1 }, 400, 0);
    assert.equal(neg.valid, false);

    // applyGrowthToStats6 caps safely at 99
    const applied = applyGrowthToStats6(base, { SHO: 20 });
    assert.equal(applied.SHO, EVO_STAT_CAP);
  });

  it('enforces Safe Respec: 1st free, 7-day cooldown, blocks empty respec, grants zero free AP', () => {
    const now = 1_700_000_000_000;
    const empty = createEmptyEvolutionProfile('p1');
    assert.equal(canRespecEvolution(empty, now).allowed, false);

    const spent = {
      ...empty,
      xpEarned: 320, // 4 AP
      spentAp: 3,
      growthStats: { PAC: 1, SHO: 0, PAS: 1, DRI: 0, DEF: 0, PHY: 0 },
    };

    // First respec is free
    const check1 = canRespecEvolution(spent, now);
    assert.equal(check1.allowed, true);
    assert.equal(check1.isFreeFirst, true);

    const after1 = buildRespecProfile(spent, now);
    assert.equal(after1.spentAp, 0);
    assert.deepEqual(after1.growthStats, createZeroGrowthStats());
    assert.equal(after1.xpEarned, 320); // XP untouched, zero free AP created
    assert.equal(after1.respecCount, 1);
    assert.equal(after1.lastRespecAtMs, now);

    // Spend again immediately, then try 2nd respec 1 day later -> blocked by 7-day cooldown
    const respent = { ...after1, spentAp: 2, growthStats: { ...createZeroGrowthStats(), PAS: 2 } };
    const checkTooSoon = canRespecEvolution(respent, now + 86_400_000);
    assert.equal(checkTooSoon.allowed, false);
    assert.ok(checkTooSoon.nextAllowedAtMs !== null && checkTooSoon.nextAllowedAtMs > now + 86_400_000);

    // After full 7 days -> allowed again
    const checkAfter7d = canRespecEvolution(respent, now + RESPEC_COOLDOWN_MS + 1000);
    assert.equal(checkAfter7d.allowed, true);
    assert.equal(checkAfter7d.isFreeFirst, false);
  });

  it('atomically resets spent growth without losing XP when base stats6 change (anti-exploit)', () => {
    const emptyProf = {
      ...createEmptyEvolutionProfile('p1'),
      xpEarned: 400,
      spentAp: 0,
    };
    const spentProf = {
      ...createEmptyEvolutionProfile('p1'),
      xpEarned: 400, // 5 AP
      spentAp: 4,
      growthStats: { PAC: 4, SHO: 0, PAS: 0, DRI: 0, DEF: 0, PHY: 0 },
    };

    // No spent growth -> no-op
    const noOp = handleBaseStatsChanged(emptyProf, 12345);
    assert.equal(noOp.didResetGrowth, false);
    assert.equal(noOp.nextProfile.spentAp, 0);

    // Spent growth -> resets to 0, spentAp -> 0, XP fully preserved!
    const changed = handleBaseStatsChanged(spentProf, 12345);
    assert.equal(changed.didResetGrowth, true);
    assert.equal(changed.nextProfile.spentAp, 0);
    assert.deepEqual(changed.nextProfile.growthStats, createZeroGrowthStats());
    assert.equal(changed.nextProfile.xpEarned, 400);
  });

  it('revokes XP cleanly on report deletion and resets growth only when spentAp exceeds remaining AP', () => {
    const base: Stats6 = { PAC: 60, SHO: 60, PAS: 60, DRI: 60, DEF: 60, PHY: 60 };
    const prof = {
      ...createEmptyEvolutionProfile('p1'),
      xpEarned: 240, // 3 AP
      spentAp: 2,
      verifiedMatchesCount: 3,
      growthStats: { PAC: 2, SHO: 0, PAS: 0, DRI: 0, DEF: 0, PHY: 0 },
    };

    // Revoke 60 XP -> net 180 XP -> 2 AP remaining >= spentAp (2) -> growth kept!
    const safeRevoke = applyRevocationToProfile(prof, base, 60, 1000);
    assert.equal(safeRevoke.resetGrowthDueToDeficit, false);
    assert.equal(safeRevoke.nextProfile.xpRevoked, 60);
    assert.equal(safeRevoke.nextProfile.spentAp, 2);
    assert.equal(safeRevoke.nextProfile.verifiedMatchesCount, 2);

    // Revoke another 100 XP -> net 80 XP -> 1 AP remaining < spentAp (2) -> growth reset!
    const deficitRevoke = applyRevocationToProfile(safeRevoke.nextProfile, base, 100, 2000);
    assert.equal(deficitRevoke.resetGrowthDueToDeficit, true);
    assert.equal(deficitRevoke.nextProfile.xpRevoked, 160);
    assert.equal(deficitRevoke.nextProfile.spentAp, 0);
    assert.deepEqual(deficitRevoke.nextProfile.growthStats, createZeroGrowthStats());
  });

  it('discovers only verified, session-linked, cross-validated, unclaimed matches and isolates Demo mode', () => {
    const sessions = [
      {
        id: 'ms_verified_1',
        status: 'verified',
        opponent: 'النسور',
        date: '2026-11-28',
        pitchMode: '6v6',
        ourScore: 4,
        oppScore: 2,
        result: 'فوز',
        participantIds: ['p1', 'p2', 'p3'],
      },
      {
        id: 'ms_draft_2',
        status: 'draft',
        opponent: 'الصقور',
        date: '2026-11-28',
        pitchMode: '6v6',
        ourScore: 3,
        oppScore: 1,
        result: 'فوز',
        participantIds: ['p1', 'p2'],
      },
    ];

    const reports = [
      // 1. Valid verified session-linked report
      {
        id: 'ms_verified_1__p1',
        playerId: 'p1',
        matchSessionId: 'ms_verified_1',
        verified: true,
        status: 'verified',
        goals: 2,
        assists: 1,
        interceptions: 2,
        turnovers: 1,
        minutes: 50,
        pitchMode: '6v6',
        matchResult: 'فوز',
        goalsConceded: 2,
        roleAtMatch: 'ST',
      },
      // 2. Unverified report (must be excluded)
      {
        id: 'rep_unverified',
        playerId: 'p1',
        matchSessionId: 'ms_verified_1',
        verified: false,
        goals: 2,
        assists: 0,
        pitchMode: '6v6',
        matchResult: 'فوز',
        goalsConceded: 2,
      },
      // 3. Linked to draft session (must be excluded)
      {
        id: 'ms_draft_2__p1',
        playerId: 'p1',
        matchSessionId: 'ms_draft_2',
        verified: true,
        goals: 1,
        assists: 0,
        pitchMode: '6v6',
        matchResult: 'فوز',
        goalsConceded: 1,
      },
      // 4. Forged goals > ourScore (must be excluded)
      {
        id: 'rep_forged',
        playerId: 'p1',
        matchSessionId: 'ms_verified_1',
        verified: true,
        goals: 9,
        assists: 0,
        pitchMode: '6v6',
        matchResult: 'فوز',
        goalsConceded: 2,
      },
      // 5. Unlinked legacy report (must be excluded — no fake XP)
      {
        id: 'rep_legacy',
        playerId: 'p1',
        verified: true,
        goals: 3,
        assists: 2,
        pitchMode: '6v6',
        matchResult: 'فوز',
        goalsConceded: 1,
      },
    ];

    const found = findClaimableVerifiedMatches({
      playerId: 'p1',
      primaryPos: 'مهاجم',
      reports,
      matchSessions: sessions,
      claimedLedgerIds: [],
      isDemoMode: false,
    });
    assert.equal(found.length, 1);
    assert.equal(found[0].ledgerId, buildEvolutionLedgerId('ms_verified_1', 'p1'));
    assert.ok(found[0].xpAwarded >= EVO_MIN_XP && found[0].xpAwarded <= EVO_MAX_XP);

    // Idempotent duplicate claim block
    const afterClaim = findClaimableVerifiedMatches({
      playerId: 'p1',
      primaryPos: 'مهاجم',
      reports,
      matchSessions: sessions,
      claimedLedgerIds: [buildEvolutionLedgerId('ms_verified_1', 'p1')],
      isDemoMode: false,
    });
    assert.equal(afterClaim.length, 0);

    // Strict Demo Legends isolation
    const inDemo = findClaimableVerifiedMatches({
      playerId: 'p1',
      primaryPos: 'مهاجم',
      reports,
      matchSessions: sessions,
      claimedLedgerIds: [],
      isDemoMode: true,
    });
    assert.equal(inDemo.length, 0);
  });

  it('safely inspects legacy accounts without fabricating retroactive XP and previews effective OVR accurately', () => {
    const migration = buildEvolutionMigrationSummary(
      { id: 'p_old', stats6: { PAC: 60, SHO: 60, PAS: 60, DRI: 60, DEF: 60, PHY: 60 } },
      null,
      [
        { id: 'old_1', playerId: 'p_old', verified: true },
        { id: 'old_2', playerId: 'p_old', verified: true },
      ]
    );
    assert.equal(migration.needsInitialization, true);
    assert.equal(migration.unlinkedLegacyReportsCount, 2);
    assert.ok(migration.noteAr.includes('تقرير قديم'));

    const base: Stats6 = { PAC: 66, SHO: 68, DRI: 66, PAS: 54, DEF: 50, PHY: 56 };
    const preview = previewEffectiveOvr(base, { PAC: 4, SHO: 4, DRI: 4 }, 'مهاجم');
    assert.ok(preview.effectiveOvr > preview.baseOvr);
    assert.equal(preview.delta, preview.effectiveOvr - preview.baseOvr);
    assert.equal(computeGrowthApCost(base, { PAC: 4, SHO: 4, DRI: 4 }), 14);
  });

  it('prefers trusted Firestore server Timestamp fields (lastRespecAt / lastClaimAt) over spoofed client ms fields', () => {
    const serverNow = 1_770_000_000_000;
    const spoofedOldMs = serverNow - RESPEC_COOLDOWN_MS * 10;

    // 1. Firestore Timestamp-like object with .toMillis()
    const profWithToMillis = normalizeEvolutionProfile(
      {
        playerId: 'p_ts',
        xpEarned: 320,
        spentAp: 2,
        growthStats: { PAC: 2, SHO: 0, PAS: 0, DRI: 0, DEF: 0, PHY: 0 },
        respecCount: 1,
        lastRespecAtMs: spoofedOldMs,
        lastClaimAtMs: spoofedOldMs,
        lastRespecAt: { toMillis: () => serverNow },
        lastClaimAt: { toMillis: () => serverNow - 1000 },
      } as unknown as Partial<ReturnType<typeof createEmptyEvolutionProfile>>,
      'p_ts'
    );
    assert.equal(profWithToMillis.lastRespecAtMs, serverNow);
    assert.equal(profWithToMillis.lastClaimAtMs, serverNow - 1000);
    // Cooldown must be enforced from trusted server timestamp, NOT spoofed client ms
    const checkBlocked = canRespecEvolution(profWithToMillis, serverNow + 60_000);
    assert.equal(checkBlocked.allowed, false);

    // 2. Plain serialized Firestore Timestamp shape ({ seconds, nanoseconds })
    const seconds = Math.floor(serverNow / 1000);
    const profWithPlainTs = normalizeEvolutionProfile(
      {
        playerId: 'p_ts2',
        xpEarned: 320,
        spentAp: 2,
        growthStats: { PAC: 2, SHO: 0, PAS: 0, DRI: 0, DEF: 0, PHY: 0 },
        respecCount: 1,
        lastRespecAtMs: spoofedOldMs,
        lastRespecAt: { seconds, nanoseconds: 500_000_000 },
      } as unknown as Partial<ReturnType<typeof createEmptyEvolutionProfile>>,
      'p_ts2'
    );
    assert.equal(profWithPlainTs.lastRespecAtMs, seconds * 1000 + 500);
    assert.equal(canRespecEvolution(profWithPlainTs, serverNow + RESPEC_COOLDOWN_MS + 1000).allowed, true);
  });
});
