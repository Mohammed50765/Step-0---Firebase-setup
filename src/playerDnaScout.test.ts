import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  POSITIONS_6V6,
  TACTICAL_ROLES,
  PLAYER_ARCHETYPES_12,
  legacyPosToPosition6v6,
  position6v6ToLegacy,
  getRolesForPosition,
  computeRoleWeightedOvr,
  buildScoutQuestionsForProfile,
  evaluateScoutTest,
  buildGuessMyDnaChallenge,
  computeSelfVsTeamDiff,
  computeHeadToHead6v6,
  computeDuoChemistry,
} from './playerDnaScout';
import {
  CREATION_BUDGET,
  STAT6_MIN,
  STAT6_MAX,
  validateCardCreationBudget,
  computePositionWeightedOvr,
  computeRealisticCardRating,
  type Stats6,
} from './ratingEngine';
import {
  ROYAL_SHIELD_MATERIALS,
  CRYSTAL_FACETS,
  CRYSTAL_FRACTURE_LINES,
  OBSIDIAN_FG_SHARDS,
  buildRoyalInteriorSvg,
  buildRoyalFrameSvg,
  buildDefaultHeroPortraitSvg,
  type ShieldTierKey,
} from './royalCrystalShield';

describe('MAYDAN PLAYER DNA — SCOUTING DRAFT & ROYAL CRYSTAL SHIELD', () => {
  it('supports all 8 6v6 positions and maps cleanly to canonical Firestore legacy positions', () => {
    const codes = POSITIONS_6V6.map((p) => p.code);
    assert.deepEqual(codes, ['GK', 'DEF', 'DM', 'CM', 'CAM', 'LW', 'RW', 'ST']);

    const validLegacy = new Set(['حارس مرمى', 'مدافع', 'لاعب وسط', 'جناح', 'مهاجم']);
    for (const pos of POSITIONS_6V6) {
      const mapped = position6v6ToLegacy(pos.code);
      assert.ok(validLegacy.has(mapped.primaryPos), `Invalid legacy pos for ${pos.code}`);
      const roles = getRolesForPosition(pos.code);
      assert.ok(roles.length >= 2, `Position ${pos.code} should have at least 2 tactical roles`);
    }

    // Legacy backward compatibility
    assert.equal(legacyPosToPosition6v6('حارس مرمى'), 'GK');
    assert.equal(legacyPosToPosition6v6('مدافع'), 'DEF');
    assert.equal(legacyPosToPosition6v6('لاعب وسط', 'CM'), 'CM');
    assert.equal(legacyPosToPosition6v6('لاعب وسط', 'CAM_WINGER'), 'CAM');
    assert.equal(legacyPosToPosition6v6('جناح'), 'LW');
    assert.equal(legacyPosToPosition6v6('مهاجم'), 'ST');
  });

  it('validates all tactical roles presets to exact 360 budget and differentiates role-weighted OVR', () => {
    assert.ok(TACTICAL_ROLES.length >= 22);
    for (const role of TACTICAL_ROLES) {
      const check = validateCardCreationBudget(role.presetStats6);
      assert.equal(check.valid, true, `Role ${role.id} preset must sum to 360`);
      for (const v of Object.values(role.presetStats6)) {
        assert.ok(v >= STAT6_MIN && v <= STAT6_MAX);
      }
      assert.ok(role.coreTraitsAr.length >= 3);
    }

    // Poacher vs False 9 OVR differentiation on identical stats
    const creatorStrikerStats: Stats6 = { PAC: 56, SHO: 66, PAS: 82, DRI: 76, DEF: 40, PHY: 40 };
    const poacherOvr = computeRoleWeightedOvr(creatorStrikerStats, 'st_poacher');
    const false9Ovr = computeRoleWeightedOvr(creatorStrikerStats, 'st_false_9');
    assert.ok(false9Ovr > poacherOvr, `False 9 (${false9Ovr}) must value PAS/DRI higher than Poacher (${poacherOvr})`);

    // Inverted Winger vs Wide Creator differentiation
    const passerWingerStats: Stats6 = { PAC: 60, SHO: 48, PAS: 84, DRI: 80, DEF: 44, PHY: 44 };
    const invOvr = computePositionWeightedOvr(passerWingerStats, 'جناح', 'CAM_WINGER', 'wing_inverted');
    const wideCreatorOvr = computePositionWeightedOvr(passerWingerStats, 'جناح', 'CAM_WINGER', 'wing_wide_creator');
    assert.ok(wideCreatorOvr > invOvr);

    // Ball-Playing Defender vs Stopper differentiation
    const bpdStats: Stats6 = { PAC: 52, SHO: 40, PAS: 78, DRI: 66, DEF: 76, PHY: 48 };
    const stopperRating = computeRealisticCardRating({
      stats6: bpdStats,
      primaryPos: 'مدافع',
      tacticalRoleId: 'def_stopper',
    });
    const bpdRating = computeRealisticCardRating({
      stats6: bpdStats,
      primaryPos: 'مدافع',
      tacticalRoleId: 'def_ball_playing',
    });
    assert.ok(bpdRating.baseOvr > stopperRating.baseOvr);
  });

  it('defines all 12 tactical archetypes with honest weaknesses and evaluates Scout Test without inflation', () => {
    assert.equal(PLAYER_ARCHETYPES_12.length, 12);
    for (const arch of PLAYER_ARCHETYPES_12) {
      assert.ok(arch.titleEn.length > 4);
      assert.ok(arch.weaknessAr.length > 10, `Archetype ${arch.id} must have a clear weakness`);
      assert.ok(arch.bestEnvironmentAr.length > 10);
    }

    // Build questions for CAM Free #10 and verify all 6 required question archetypes exist
    const questions = buildScoutQuestionsForProfile('CAM', 'cam_free_10');
    assert.equal(questions.length, 9);
    const types = new Set(questions.map((q) => q.type));
    assert.ok(types.has('freeze_frame'));
    assert.ok(types.has('pick_your_poison'));
    assert.ok(types.has('off_ball'));
    assert.ok(types.has('transition'));
    assert.ok(types.has('ego_trap'));
    assert.ok(types.has('tactical_prediction'));

    // Anti-inflation: picking "smart" tactical choices with neutral physical honesty MUST NOT inflate PAC/SHO/PHY or exceed 360
    const tacticalSmartAnswers: Record<string, string> = {
      q_freeze_frame: 'ff_thread',
      q_pick_poison: 'pp_control',
      q_off_ball: 'ob_pocket',
      q_transition: 'tr_cut_lane',
      q_ego_trap: 'eg_feint_pass',
      q_prediction: 'pr_inside',
      q_ego_followup: 'ef_missed_pass',
      q_physical_honesty: 'ph_balanced',
      q_pos_signature: 'cam_orbit',
    };
    const resBalanced = evaluateScoutTest({
      position6v6: 'CAM',
      secondaryPos6v6: 'CM',
      tacticalRoleId: 'cam_free_10',
      answers: tacticalSmartAnswers,
    });
    const check = validateCardCreationBudget(resBalanced.draftedStats6);
    assert.equal(check.valid, true, 'Drafted stats6 must equal exact 360');
    assert.equal(check.total, CREATION_BUDGET);
    assert.ok(resBalanced.roleWeightedOvr >= 60 && resBalanced.roleWeightedOvr <= 76, 'Anti-inflation: realistic starting OVR');
    assert.ok(resBalanced.consistencyScore >= 80);
    assert.equal(resBalanced.primaryArchetype.id, 'orbit_free_10');

    // Verify GK surfaces specialized GK traits while preserving 6 core stats
    const gkRes = evaluateScoutTest({
      position6v6: 'GK',
      tacticalRoleId: 'gk_sweeper_keeper',
      answers: { q_pos_signature: 'gk_sweep' },
    });
    assert.equal(validateCardCreationBudget(gkRes.draftedStats6).valid, true);
    assert.ok(gkRes.gkTraitsAr.length >= 2);
    assert.equal(gkRes.primaryArchetype.id, 'sweeper_instinct');
  });

  it('powers Social & Viral engines cleanly (Guess My DNA, Self vs Team, 6-Axis H2H, Duo Chemistry)', () => {
    const camStats: Stats6 = { PAC: 60, SHO: 62, PAS: 82, DRI: 76, DEF: 40, PHY: 40 };
    const stStats: Stats6 = { PAC: 76, SHO: 82, PAS: 48, DRI: 66, DEF: 40, PHY: 48 };
    const camRole = TACTICAL_ROLES.find((r) => r.id === 'cam_free_10')!;
    const orbitArch = PLAYER_ARCHETYPES_12.find((a) => a.id === 'orbit_free_10')!;

    // Guess My DNA must NOT reveal Archetype titleEn or Role name inside shareTextAr
    const guess = buildGuessMyDnaChallenge({
      playerName: 'يمان',
      position6v6: 'CAM',
      tacticalRole: camRole,
      archetype: orbitArch,
      stats6: camStats,
      ovr: 74,
    });
    assert.ok(!guess.shareTextAr.includes(orbitArch.titleEn), 'Teaser must not spoil archetype');
    assert.ok(!guess.shareTextAr.includes(camRole.nameAr), 'Teaser must not spoil tactical role');
    assert.equal(guess.cluesAr.length, 4);

    // Self vs Team
    const svtAligned = computeSelfVsTeamDiff({ selfOvr: 74, peerAvg10: 6.2, captainScore10: 6.4, verifiedMatches: 4 });
    assert.equal(svtAligned.status, 'aligned');
    const svtEarly = computeSelfVsTeamDiff({ selfOvr: 74, peerAvg10: null, captainScore10: null, verifiedMatches: 0 });
    assert.equal(svtEarly.status, 'early_sample');

    // 6-Axis Head-to-Head
    const h2h = computeHeadToHead6v6(
      { name: 'يمان', position6v6: 'CAM', tacticalRoleId: 'cam_free_10', stats6: camStats },
      { name: 'زيد', position6v6: 'ST', tacticalRoleId: 'st_poacher', stats6: stStats }
    );
    assert.equal(h2h.axes.length, 6);
    const visionAxis = h2h.axes.find((x) => x.key === 'vision')!;
    assert.equal(visionAxis.edge, 'A');

    // Duo Chemistry: Creator + Finisher -> THE KEY & THE LOCK
    const duo = computeDuoChemistry(
      { name: 'يمان', position6v6: 'CAM', tacticalRoleId: 'cam_free_10', stats6: camStats },
      { name: 'زيد', position6v6: 'ST', tacticalRoleId: 'st_poacher', stats6: stStats }
    );
    assert.equal(duo.duoTitleEn, 'THE KEY & THE LOCK');
    assert.ok(duo.score >= 84 && duo.score <= 98);
  });

  it('generates valid Luxury Geometric 3D Royal Crystal Shield SVG layers and default hero portrait for all 5 collector rarity materials', () => {
    assert.equal(CRYSTAL_FACETS.length, 20, 'Should have 20 multi-faceted 3D crystal polygons');
    assert.ok(CRYSTAL_FRACTURE_LINES.length >= 5, 'Should include internal crystalline cleavage lines');
    assert.equal(OBSIDIAN_FG_SHARDS.length, 3, 'Should include 3 foreground dark obsidian monolith pyramids');

    const tiers: ShieldTierKey[] = ['bronze', 'silver', 'gold', 'totw', 'icon'];
    for (const t of tiers) {
      const mat = ROYAL_SHIELD_MATERIALS[t];
      assert.ok(mat.materialNameEn.length > 4);
      assert.ok(mat.crystalCoreFire.length > 4);
      const interior = buildRoyalInteriorSvg(t, 'playmaker');
      const frame = buildRoyalFrameSvg(t);
      const portrait = buildDefaultHeroPortraitSvg(t);
      assert.ok(interior.includes('royalObsidianBg'));
      assert.ok(interior.includes('royalCageMetal'));
      assert.ok(interior.includes('royalCrystalCoreFire'));
      assert.ok(interior.includes('royalObsidianMonolith'));
      assert.ok(frame.includes('royalDualRimGrad'));
      assert.equal(portrait, '');
    }
  });
});
