import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FORMATIONS_CATALOG,
  PITCH_SIZE_META,
  getFormationDef,
  getFormationPhaseSequence,
  getRoleSpotlightSequence,
  type PitchSizeId,
  type TacticalPhaseId,
} from './tacticsData';
import {
  getSlotRoleId,
  resolveFormationRoleIndices,
  getRoleProfileForSlot,
} from './tacticsRoles';
import {
  TACTICAL_SCENARIOS_7V7,
  TACTICAL_SCENARIOS_11V11,
  getScenariosForFormat,
  getAllMultiFormatScenarios,
  getScenarioByIdMulti,
  validateScenarioIntegrity,
} from './tacticsScenariosMulti';
import {
  FORMATION_DEEP_GUIDES,
  getFormationDeepGuide,
  TACTICAL_TECHNIQUES,
  TACTICAL_GAME_STYLES,
  OPPONENT_COUNTERS,
  PROGRESSIVE_LESSONS,
  recommendMatchTactics,
  type CoreFormatId,
  type MatchStateId,
  type SquadTraitId,
} from './tacticsIntelligence';
import {
  DISPLAY_MODE_OPTIONS,
  CAMERA_ANGLE_OPTIONS,
  PRO_SECTION_TABS,
  SIDE_PANEL_LAUNCHERS,
  BOTTOM_TOOLBAR_GROUPS,
  getMobileMoreMenuActions,
  resolveDisplayCameraCompatibility,
} from './tacticsStudioNav';

const ALL_SIZES: PitchSizeId[] = ['5v5', '6v6', '7v7', '11v11'];
const CORE_FORMATS: CoreFormatId[] = ['6v6', '7v7', '11v11'];
const ALL_PHASES: TacticalPhaseId[] = [
  'attack',
  'defend',
  'counter',
  'gegenpress',
  'highpress',
  'possession',
  'setpieces',
];

test('Position-Identity Architecture: every slot has explicit roleId and 11v11 4-3-3 resolves fwdIdx to ST9 (index 9), NOT LW (index 10)', () => {
  for (const sz of ALL_SIZES) {
    for (const form of FORMATIONS_CATALOG[sz]) {
      assert.equal(form.slots.length, PITCH_SIZE_META[sz].count, `${sz} ${form.id} slot count`);
      for (const slot of form.slots) {
        assert.ok(slot.roleId, `${sz} ${form.id} slot ${slot.id} must have explicit roleId`);
        assert.equal(getSlotRoleId(slot), slot.roleId);
      }
      const resolved = resolveFormationRoleIndices(form);
      assert.equal(getSlotRoleId(form.slots[resolved.gkIdx]), 'GK', `${sz} ${form.id} gkIdx must point to GK`);
      assert.ok(resolved.fwdIdx >= 0 && resolved.fwdIdx < form.slots.length);
      assert.notEqual(resolved.fwdIdx, resolved.gkIdx);
    }
  }

  // Regression guard for the historical n-1 striker bug on 11v11 4-3-3
  const f433 = getFormationDef('11v11', '4-3-3');
  const resolved433 = resolveFormationRoleIndices(f433);
  assert.equal(resolved433.fwdIdx, 9, '11v11 4-3-3 fwdIdx must be index 9 (ST9), not index 10 (LW)');
  assert.equal(f433.slots[resolved433.fwdIdx].roleId, 'ST9');
  assert.equal(f433.slots[10].roleId, 'LW');
  assert.equal(f433.slots[resolved433.pivotIdx].roleId, 'DM6');
  assert.equal(f433.slots[resolved433.wideRightIdx].roleId, 'RW');
  assert.equal(f433.slots[resolved433.wideLeftIdx].roleId, 'LW');
});

test('All 7 tactical phases across all 15 formations produce valid keyframes with correct player counts and offside flags', () => {
  for (const sz of ALL_SIZES) {
    const expectedCount = PITCH_SIZE_META[sz].count;
    for (const form of FORMATIONS_CATALOG[sz]) {
      for (const ph of ALL_PHASES) {
        const seq = getFormationPhaseSequence(sz, form.id, ph);
        assert.equal(seq.size, sz);
        assert.equal(seq.offsideEnabled, PITCH_SIZE_META[sz].offside);
        assert.ok(seq.frames.length >= 3, `${sz} ${form.id} ${ph} frames >= 3`);
        for (const fr of seq.frames) {
          assert.equal(fr.ourPos.length, expectedCount, `${sz} ${form.id} ${ph} ourPos length`);
          assert.equal(fr.oppPos.length, expectedCount, `${sz} ${form.id} ${ph} oppPos length`);
          for (const idx of fr.activeIndices) {
            assert.ok(idx >= 0 && idx < expectedCount, `${sz} ${form.id} ${ph} activeIdx ${idx} in range`);
          }
          for (const p of [...fr.ourPos, ...fr.oppPos, fr.ball]) {
            assert.ok(Number.isFinite(p.x) && p.x >= 0 && p.x <= 100);
            assert.ok(Number.isFinite(p.y) && p.y >= 0 && p.y <= 100);
          }
        }
      }
    }
  }
});

test('All 15 formations have complete 11-field FormationDeepGuide entries', () => {
  let totalFormations = 0;
  for (const sz of ALL_SIZES) {
    for (const form of FORMATIONS_CATALOG[sz]) {
      totalFormations++;
      const key = `${sz}_${form.id}`;
      assert.ok(FORMATION_DEEP_GUIDES[key], `Missing FormationDeepGuide for ${key}`);
      const g = getFormationDeepGuide(sz, form.id);
      assert.ok(g.identity.length > 10);
      assert.ok(g.mainObjective.length > 10);
      assert.ok(g.strengths.length >= 2);
      assert.ok(g.weaknesses.length >= 2);
      assert.ok(g.recommendedProfile.length > 8);
      assert.ok(g.bestSituations.length > 8);
      assert.ok(g.vulnerableSituations.length > 8);
      assert.ok(g.attackingStructure.length > 8);
      assert.ok(g.defensiveStructure.length > 8);
      assert.ok(g.transitionBehavior.length > 8);
      assert.ok(g.alternativeShape.length > 8);
    }
  }
  assert.equal(totalFormations, 15);
});

test('Specialized 9-part TacticalRoleProfile (A-I) is complete and distinct across 6v6, 7v7, and 11v11', () => {
  for (const sz of CORE_FORMATS) {
    for (const form of FORMATIONS_CATALOG[sz]) {
      for (let i = 0; i < form.slots.length; i++) {
        const prof = getRoleProfileForSlot(sz, form, i);
        assert.ok(prof.startingPosition.length > 10);
        assert.ok(prof.offBallMovement.length > 10);
        assert.ok(prof.inPossession.length >= 2);
        assert.ok(prof.outOfPossession.length >= 2);
        assert.ok(prof.defensiveTransition.length > 10);
        assert.ok(prof.attackingTransition.length > 10);
        assert.ok(prof.commonMistakes.length >= 2);
        assert.ok(prof.coachingCorrection.length > 10);
        assert.ok(prof.positionalRelationships.length > 10);
        assert.ok(prof.goldenRule.length > 10);

        const spot = getRoleSpotlightSequence(sz, form.id, i);
        assert.equal(spot.roleId, prof.roleId);
        assert.ok(spot.profile);
        assert.ok(spot.sequence.frames.length >= 3);
      }
    }
  }

  // Distinct role guidance check: DM6 vs CAM10 vs ST9 in 11v11 4-2-3-1
  const f4231 = getFormationDef('11v11', '4-2-3-1');
  const dm6 = getRoleProfileForSlot('11v11', f4231, 5);
  const cam10 = getRoleProfileForSlot('11v11', f4231, 8);
  const st9 = getRoleProfileForSlot('11v11', f4231, 10);
  assert.notEqual(dm6.startingPosition, cam10.startingPosition);
  assert.notEqual(cam10.offBallMovement, st9.offBallMovement);
  assert.notEqual(dm6.goldenRule, st9.goldenRule);
});

test('Dedicated multi-format scenario libraries (6v6 >= 13, 7v7 === 12, 11v11 === 14) pass strict integrity checks', () => {
  const sc6 = getScenariosForFormat('6v6');
  const sc7 = getScenariosForFormat('7v7');
  const sc11 = getScenariosForFormat('11v11');

  assert.ok(sc6.length >= 13, `Expected >= 13 6v6 scenarios, got ${sc6.length}`);
  assert.equal(TACTICAL_SCENARIOS_7V7.length, 12);
  assert.equal(sc7.length, 12);
  assert.equal(TACTICAL_SCENARIOS_11V11.length, 14);
  assert.equal(sc11.length, 14);

  const all = getAllMultiFormatScenarios();
  const seenIds = new Set<string>();
  for (const sc of all) {
    assert.ok(!seenIds.has(sc.id), `Duplicate scenario ID: ${sc.id}`);
    seenIds.add(sc.id);
    const res = validateScenarioIntegrity(sc);
    assert.equal(res.valid, true, `Scenario ${sc.id} failed integrity: ${res.errors.join('; ')}`);
    assert.equal(getScenarioByIdMulti(sc.id)?.id, sc.id);
  }
});

test('Tactical Principles & Techniques (20) have all 12 fields and valid linked demo scenarios for 6v6/7v7/11v11', () => {
  assert.ok(TACTICAL_TECHNIQUES.length >= 18);
  const cats = new Set(TACTICAL_TECHNIQUES.map((t) => t.category));
  assert.ok(cats.has('attack') && cats.has('defend') && cats.has('transition'));

  for (const tech of TACTICAL_TECHNIQUES) {
    assert.ok(tech.name.length > 4);
    assert.ok(tech.objective.length > 10);
    assert.ok(tech.explanation.length > 10);
    assert.ok(tech.bestConditions.length > 8);
    assert.ok(tech.requiredMovements.length > 8);
    assert.ok(tech.involvedRoles.length >= 2);
    assert.ok(tech.timingCues.length > 8);
    assert.ok(tech.commonMistakes.length > 8);
    assert.ok(tech.correctExecution.length > 8);
    assert.ok(ALL_PHASES.includes(tech.demoPhase), `${tech.id} demoPhase ${tech.demoPhase} must be valid TacticalPhaseId`);

    for (const fmt of CORE_FORMATS) {
      assert.ok(tech.formatVariations[fmt].length > 8);
      const demoId = tech.demoScenarioByFormat[fmt];
      const sc = getScenarioByIdMulti(demoId);
      assert.ok(sc, `Technique ${tech.id} demoScenarioByFormat[${fmt}] = "${demoId}" must exist`);
      assert.equal(sc.size || '6v6', fmt, `Technique ${tech.id} demoScenario ${demoId} must match format ${fmt}`);
    }
  }
});

test('All 13 Tactical Game Styles have valid formations and demo scenarios across 6v6, 7v7, and 11v11', () => {
  assert.equal(TACTICAL_GAME_STYLES.length, 13);
  for (const st of TACTICAL_GAME_STYLES) {
    assert.ok(st.summary.length > 10);
    assert.ok(st.keyPrinciples.length >= 3);
    for (const fmt of CORE_FORMATS) {
      const f = st.byFormat[fmt];
      assert.ok(f.recommendedFormations.length >= 1);
      for (const fid of f.recommendedFormations) {
        assert.ok(
          FORMATIONS_CATALOG[fmt].some((x) => x.id === fid),
          `Style ${st.id} references unknown ${fmt} formation "${fid}"`
        );
      }
      const sc = getScenarioByIdMulti(f.demoScenarioId);
      assert.ok(sc, `Style ${st.id} demoScenarioId "${f.demoScenarioId}" must exist`);
      assert.equal(sc.size || '6v6', fmt);
    }
  }
});

test('All 7 Opponent-Counter blueprints have all 11 fields and valid formations, roles, and scenarios across 6v6/7v7/11v11', () => {
  assert.equal(OPPONENT_COUNTERS.length, 7);
  for (const oc of OPPONENT_COUNTERS) {
    assert.ok(oc.opponentPattern.length > 10);
    assert.ok(oc.whyDangerous.length > 10);
    assert.ok(oc.bestCounterStrategy.length > 10);
    assert.ok(oc.recommendedFormationSummary.length > 10);
    assert.ok(oc.pressingStructure.length > 10);
    assert.ok(oc.attackingExploit.length > 10);
    assert.ok(oc.keyRoleFocus.length > 10);
    assert.ok(oc.keyRisk.length > 10);
    assert.ok(oc.avoidMistake.length > 10);
    assert.ok(oc.transitionAdjustment.length > 10);
    assert.ok(oc.inGameTrigger.length > 10);

    for (const fmt of CORE_FORMATS) {
      const plan = oc.byFormat[fmt];
      assert.ok(plan.recommendedFormations.length >= 1);
      const primaryForm = getFormationDef(fmt, plan.recommendedFormations[0]);
      assert.equal(primaryForm.id, plan.recommendedFormations[0], `${oc.id} ${fmt} primary formation must exist`);
      const primaryRoleIds = new Set(primaryForm.slots.map((s) => s.roleId));
      for (const ri of plan.keyRoleInstructions) {
        assert.ok(
          primaryRoleIds.has(ri.roleId),
          `OpponentCounter ${oc.id} (${fmt} ${primaryForm.id}) roleId "${ri.roleId}" must exist in formation slots [${Array.from(primaryRoleIds).join(',')}]`
        );
      }
      const sc = getScenarioByIdMulti(plan.demoScenarioId);
      assert.ok(sc, `OpponentCounter ${oc.id} (${fmt}) demoScenarioId "${plan.demoScenarioId}" must exist`);
      assert.equal(sc.size || '6v6', fmt);
    }
  }
});

test('Progressive 8-step Learning Lessons are complete across beginner/intermediate/advanced with valid demos', () => {
  assert.ok(PROGRESSIVE_LESSONS.length >= 6);
  const levels = new Set(PROGRESSIVE_LESSONS.map((l) => l.level));
  assert.ok(levels.has('beginner') && levels.has('intermediate') && levels.has('advanced'));

  for (const l of PROGRESSIVE_LESSONS) {
    assert.ok(l.concept.length > 10);
    assert.ok(l.why.length > 10);
    assert.ok(l.where.length > 10);
    assert.ok(l.when.length > 10);
    assert.ok(l.teammates.length > 10);
    assert.ok(l.mistake.length > 10);
    assert.ok(l.correction.length > 10);
    assert.ok(l.trainingDrill.length > 10);
    for (const fmt of CORE_FORMATS) {
      assert.ok(l.formatAdaptations[fmt].length > 8);
      const sc = getScenarioByIdMulti(l.demoScenarioByFormat[fmt]);
      assert.ok(sc, `Lesson ${l.id} demoScenarioByFormat[${fmt}] must exist`);
      assert.equal(sc.size || '6v6', fmt);
    }
  }
});

test('Deterministic Rule-Based Match Recommender returns complete valid 10-field plans across all formats and situations', () => {
  const states: MatchStateId[] = ['even', 'leading', 'trailing', 'last_minutes_lead', 'last_minutes_chase'];
  const traits: SquadTraitId[] = ['balanced', 'technical_possession', 'fast_transition', 'physical_defensive'];

  for (const size of ALL_SIZES) {
    for (const oc of OPPONENT_COUNTERS) {
      for (const matchState of states) {
        for (const squadTrait of traits) {
          const rec = recommendMatchTactics({ size, opponentStyle: oc.id, matchState, squadTrait });
          assert.ok(FORMATIONS_CATALOG[size].some((f) => f.id === rec.suggestedFormationId));
          assert.ok(FORMATIONS_CATALOG[size].some((f) => f.id === rec.alternativeFormationId));
          assert.ok(rec.mainObjective.length > 10);
          assert.ok(rec.keyRoles.length >= 3);
          assert.ok(rec.attackingPattern.length > 10);
          assert.ok(rec.defensiveStructure.length > 10);
          assert.ok(rec.transitionPlan.length > 10);
          assert.ok(rec.keyAdvantage.length > 5);
          assert.ok(rec.keyRisk.length > 10);
          assert.ok(rec.opponentCounter.length > 10);
          assert.ok(rec.assumptionsNote.includes(size));
          assert.ok(getScenarioByIdMulti(rec.demoScenarioId), `Recommender demoScenarioId ${rec.demoScenarioId} must exist`);
        }
      }
    }
  }

  // Determinism check: identical inputs must produce deep-equal output
  const a = recommendMatchTactics({ size: '11v11', opponentStyle: 'opp_low_block', matchState: 'trailing', squadTrait: 'technical_possession' });
  const b = recommendMatchTactics({ size: '11v11', opponentStyle: 'opp_low_block', matchState: 'trailing', squadTrait: 'technical_possession' });
  assert.deepEqual(a, b);
});

test('Workstream B Navigation: zero duplicate labels between Display Mode vs Camera Angle, and Side Launchers vs Primary Tabs', () => {
  const displayLabels = new Set(DISPLAY_MODE_OPTIONS.map((d) => d.labelAr));
  const cameraLabels = new Set(CAMERA_ANGLE_OPTIONS.map((c) => c.labelAr));
  for (const lbl of cameraLabels) {
    assert.ok(!displayLabels.has(lbl), `Camera label "${lbl}" must not duplicate a Display Mode label`);
  }

  assert.equal(PRO_SECTION_TABS.length, 6);
  const tabLabels = new Set(PRO_SECTION_TABS.map((t) => t.labelAr));
  for (const launcher of SIDE_PANEL_LAUNCHERS) {
    assert.ok(
      !tabLabels.has(launcher.labelAr),
      `Side-panel launcher "${launcher.labelAr}" must not duplicate any primary section tab`
    );
  }

  assert.equal(BOTTOM_TOOLBAR_GROUPS.length, 4);
  const moreActions = getMobileMoreMenuActions();
  assert.ok(moreActions.length >= 6, 'Mobile More menu must expose all desktop-only bottom actions');

  const cinCompat = resolveDisplayCameraCompatibility('cinematic', 'cinematic', false);
  assert.equal(cinCompat.cameraBarVisible, true);
  assert.equal(cinCompat.effectiveCameraAngle, 'cinematic');

  const reducedCompat = resolveDisplayCameraCompatibility('cinematic', 'cinematic', true);
  assert.equal(reducedCompat.effectiveCameraAngle, 'top');

  const posterCompat = resolveDisplayCameraCompatibility('poster', 'cinematic', false);
  assert.equal(posterCompat.cameraBarVisible, false);
});
