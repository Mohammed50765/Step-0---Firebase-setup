import test from 'node:test';
import assert from 'node:assert/strict';

import {
  COACH_PROFILES,
  COACH_UI_STRINGS,
  getCoachProfile,
  pickLoc,
  tCoach,
  type CoachId,
} from './tacticsCoachCatalog';
import {
  TACTICAL_IDENTITIES,
  getCoachCoverageStats,
  getFormatsForCoach,
  getIdentitiesForCoach,
  getIdentitiesForFormat,
  getIdentitiesForFormation,
  getIdentityById,
  getSlotInstructionForIdentity,
} from './tacticsIdentities';
import {
  buildTacticalIdentitySequence,
  mapStudioPhaseToIdentityPhase,
  type CoreTacticalFormatId,
  type IdentityPlaybackPhase,
} from './tacticsIdentityTypes';
import {
  renderActiveIdentityBannerHtml,
  renderCoachIdentityHubHtml,
  renderIdentitySpotlightExtensionHtml,
  renderProCoachIdentityPanelHtml,
} from './tacticsCoachHubUi';
import { FORMATIONS_CATALOG, getFormationDef, PITCH_SIZE_META } from './tacticsData';
import { getSlotRoleId } from './tacticsRoles';
import {
  TacticalSpeechScheduler,
  buildSpeechSegments,
  type SpeechSynthesisLike,
  type SpeechUtteranceLike,
  type SpeechVoiceLike,
} from './tacticsSpeech';

test('Coach Reference Library includes all 10 normalized coaches with original geometric SVG marks and disclaimers', () => {
  const expectedIds: CoachId[] = [
    'cruyff',
    'guardiola',
    'klopp',
    'flick',
    'wenger',
    'simeone',
    'mourinho',
    'bielsa',
    'sacchi',
    'ancelotti',
  ];
  assert.equal(COACH_PROFILES.length, 10);
  assert.deepEqual(
    COACH_PROFILES.map((c) => c.coachId),
    expectedIds
  );

  for (const coach of COACH_PROFILES) {
    assert.ok(coach.displayName.ar.length > 3, `Missing AR displayName for ${coach.coachId}`);
    assert.ok(coach.displayName.en.length > 3, `Missing EN displayName for ${coach.coachId}`);
    assert.ok(coach.philosophyName.ar.length > 5);
    assert.ok(coach.philosophyName.en.length > 5);
    assert.ok(coach.philosophySummary.ar.length > 20);
    assert.ok(coach.philosophySummary.en.length > 20);
    assert.ok(coach.corePrinciples.length >= 4);
    assert.ok(coach.referenceDisclaimer.ar.includes('مستلهم'));
    assert.ok(coach.referenceDisclaimer.en.includes('Inspired by'));

    // Original geometric SVG only — strictly no <img>, external URLs, or photo data URIs
    assert.ok(coach.originalVisualMark.svg.includes('<svg'));
    assert.ok(!/<img/i.test(coach.originalVisualMark.svg));
    assert.ok(!/https?:\/\//i.test(coach.originalVisualMark.svg));
    assert.ok(!/data:image/i.test(coach.originalVisualMark.svg));
  }
});

test('All 12 core formations across 6v6, 7v7, and 11v11 are covered without duplicating formations', () => {
  assert.equal(TACTICAL_IDENTITIES.length, 28);
  assert.equal(getIdentitiesForFormat('6v6').length, 10);
  assert.equal(getIdentitiesForFormat('7v7').length, 8);
  assert.equal(getIdentitiesForFormat('11v11').length, 10);

  // Every single formation in 6v6, 7v7, and 11v11 has >= 1 identity
  const coreFormats: CoreTacticalFormatId[] = ['6v6', '7v7', '11v11'];
  for (const fmt of coreFormats) {
    const formations = FORMATIONS_CATALOG[fmt];
    for (const form of formations) {
      const ids = getIdentitiesForFormation(fmt, form.id);
      assert.ok(ids.length >= 1, `Expected >=1 tactical identity for ${fmt} ${form.id}`);
    }
  }

  // Unique identity IDs & every identity points to an existing formation in FORMATIONS_CATALOG
  const idSet = new Set<string>();
  for (const identity of TACTICAL_IDENTITIES) {
    assert.ok(!idSet.has(identity.identityId), `Duplicate identityId: ${identity.identityId}`);
    idSet.add(identity.identityId);
    const valid = FORMATIONS_CATALOG[identity.formatId].some((f) => f.id === identity.formationId);
    assert.ok(valid, `Invalid formationId ${identity.formationId} for ${identity.formatId}`);
    assert.ok(getCoachProfile(identity.primaryCoachId).coachId === identity.primaryCoachId);
  }
});

test('Every Coach Profile is reused across multiple game formats (6v6/7v7 and 11v11)', () => {
  const stats = getCoachCoverageStats();
  for (const coach of COACH_PROFILES) {
    assert.ok(stats[coach.coachId] >= 2, `Expected ${coach.coachId} reused across >=2 identities`);
    const fmts = getFormatsForCoach(coach.coachId);
    assert.ok(fmts.length >= 2, `Expected ${coach.coachId} adapted to >=2 formats, got ${fmts.join(',')}`);
    assert.ok(fmts.includes('11v11'), `Expected ${coach.coachId} to include an 11v11 implementation`);
    assert.ok(
      fmts.includes('6v6') || fmts.includes('7v7'),
      `Expected ${coach.coachId} to include a small-sided implementation`
    );
  }
});

test('Every identity maps 100% of formation slots by stable slot.id & explicit roleId with full 11-field bilingual instructions', () => {
  for (const identity of TACTICAL_IDENTITIES) {
    const form = getFormationDef(identity.formatId, identity.formationId);
    const slotKeys = Object.keys(identity.playerRoleInstructions);
    assert.equal(
      slotKeys.length,
      form.slots.length,
      `Slot instruction count mismatch for ${identity.identityId}`
    );

    for (const slot of form.slots) {
      const inst = getSlotInstructionForIdentity(identity, slot.id);
      assert.ok(inst, `Missing instruction for slot.id=${slot.id} in ${identity.identityId}`);
      assert.equal(inst.slotId, slot.id);
      assert.equal(inst.roleId, getSlotRoleId(slot));

      // Verify all 11 bilingual fields are populated in both AR and EN
      const textFields = [
        inst.basePositionLabel,
        inst.behaviorProfile,
        inst.startingZone,
        inst.movementWithBall,
        inst.movementWithoutBall,
        inst.attackingResponsibilities,
        inst.defensiveResponsibilities,
        inst.supportRelationships,
        inst.decisionCues,
        inst.commonMistakes,
        inst.coachingCorrection,
      ];
      for (const loc of textFields) {
        assert.ok(loc.ar.trim().length > 2, `Empty AR field for ${identity.identityId}:${slot.id}`);
        assert.ok(loc.en.trim().length > 2, `Empty EN field for ${identity.identityId}:${slot.id}`);
      }
    }
  }

  // Verify 11v11 4-3-3 ST vs LW stability (no array-index bug)
  const pep433 = getIdentityById('id_11v11_433_guardiola');
  assert.ok(pep433);
  assert.equal(pep433.playerRoleInstructions.st.roleId, 'ST9');
  assert.equal(pep433.playerRoleInstructions.lw.roleId, 'LW');
  assert.equal(pep433.playerRoleInstructions.rb.roleId, 'RB');
  assert.ok(pep433.playerRoleInstructions.rb.behaviorProfile.en.includes('Inverted'));

  const klopp433 = getIdentityById('id_11v11_433_klopp');
  assert.ok(klopp433);
  assert.ok(klopp433.playerRoleInstructions.rb.behaviorProfile.en.includes('Overlapping'));
  assert.notEqual(
    pep433.playerRoleInstructions.rb.behaviorProfile.en,
    klopp433.playerRoleInstructions.rb.behaviorProfile.en
  );
});

test('Multiple identities on the SAME formation generate genuinely different animations & bilingual narrations', () => {
  // 6v6 2-2-1: Cruyff vs Klopp vs Guardiola
  const cruyff221 = getIdentityById('id_6v6_221_cruyff')!;
  const klopp221 = getIdentityById('id_6v6_221_klopp')!;
  const pep221 = getIdentityById('id_6v6_221_guardiola')!;

  const seqCruyffAr = buildTacticalIdentitySequence(cruyff221, 'attack', 'ar');
  const seqKloppAr = buildTacticalIdentitySequence(klopp221, 'attack', 'ar');
  const seqPepEn = buildTacticalIdentitySequence(pep221, 'attack', 'en');

  assert.equal(seqCruyffAr.frames.length, 4);
  assert.equal(seqKloppAr.frames.length, 4);
  assert.equal(seqPepEn.frames.length, 4);
  assert.equal(seqCruyffAr.offsideEnabled, false);

  // Confirm coordinates visibly diverge across philosophies on the same formation
  const coordDelta = seqCruyffAr.frames[1].ourPos.reduce(
    (sum, p, i) =>
      sum + Math.hypot(p.x - seqKloppAr.frames[1].ourPos[i].x, p.y - seqKloppAr.frames[1].ourPos[i].y),
    0
  );
  assert.ok(coordDelta > 10, `Expected visibly different player positions on 2-2-1, got delta=${coordDelta}`);
  assert.notEqual(seqCruyffAr.frames[0].narration, seqKloppAr.frames[0].narration);
  assert.ok(/Step 1/.test(seqPepEn.frames[0].title));
  assert.ok(!/[\u0600-\u06FF]/.test(seqPepEn.frames[0].title), 'English sequence title should not contain Arabic');

  // 11v11 4-4-2: Simeone (low compact block) vs Sacchi (high zonal press)
  const simeone442 = getIdentityById('id_11v11_442_simeone')!;
  const sacchi442 = getIdentityById('id_11v11_442_sacchi')!;
  const defSimeone = buildTacticalIdentitySequence(simeone442, 'defend', 'en');
  const defSacchi = buildTacticalIdentitySequence(sacchi442, 'defend', 'en');

  assert.equal(defSimeone.offsideEnabled, PITCH_SIZE_META['11v11'].offside);
  assert.equal(defSimeone.offsideEnabled, true);
  // Sacchi's defensive block must be positioned higher up the pitch (lower y) than Simeone's low block
  const avgY = (pts: Array<{ x: number; y: number }>) =>
    pts.slice(1).reduce((s, p) => s + p.y, 0) / (pts.length - 1);
  assert.ok(
    avgY(defSacchi.frames[0].ourPos) < avgY(defSimeone.frames[0].ourPos) - 10,
    'Sacchi 4-4-2 high zonal block must sit significantly higher than Simeone 4-4-2 compact low block'
  );

  // Verify all 28 identities × 3 phases × 2 languages build valid 4-frame sequences with exact slot counts
  const phases: IdentityPlaybackPhase[] = ['attack', 'defend', 'transition'];
  for (const id of TACTICAL_IDENTITIES) {
    const form = getFormationDef(id.formatId, id.formationId);
    for (const ph of phases) {
      const seq = buildTacticalIdentitySequence(id, ph, 'ar');
      assert.equal(seq.frames.length, 4);
      for (const fr of seq.frames) {
        assert.equal(fr.ourPos.length, form.slots.length);
        assert.ok(fr.narration.trim().length > 20);
      }
    }
  }
});

test('Phase mapping and bilingual UI renderers output clean AR RTL & EN LTR markup for both Route A and Route B', () => {
  assert.equal(mapStudioPhaseToIdentityPhase('attack'), 'attack');
  assert.equal(mapStudioPhaseToIdentityPhase('possession'), 'attack');
  assert.equal(mapStudioPhaseToIdentityPhase('defend'), 'defend');
  assert.equal(mapStudioPhaseToIdentityPhase('gegenpress'), 'transition');
  assert.equal(mapStudioPhaseToIdentityPhase('counter'), 'transition');

  const routeAAr = renderCoachIdentityHubHtml({
    lang: 'ar',
    route: 'formation',
    currentSize: '6v6',
    currentFormationId: '2-2-1',
    selectedCoachId: 'cruyff',
    selectedCoachFormat: '6v6',
    inspectedIdentityId: 'id_6v6_221_cruyff',
    activeIdentityId: 'id_6v6_221_cruyff',
    activePhase: 'attack',
    detailTab: 'roles',
    selectedRoleSlotId: 'st',
  });
  assert.ok(routeAAr.includes('dir="rtl"'));
  assert.ok(routeAAr.includes('id_6v6_221_cruyff'));
  assert.ok(routeAAr.includes('id_6v6_221_klopp'));
  assert.ok(routeAAr.includes('id_6v6_221_guardiola'));

  const routeBEn = renderCoachIdentityHubHtml({
    lang: 'en',
    route: 'coach',
    currentSize: '11v11',
    currentFormationId: '4-3-3',
    selectedCoachId: 'guardiola',
    selectedCoachFormat: '11v11',
    inspectedIdentityId: 'id_11v11_433_guardiola',
    activeIdentityId: 'id_11v11_433_guardiola',
    activePhase: 'attack',
    detailTab: 'overview',
    selectedRoleSlotId: null,
  });
  assert.ok(routeBEn.includes('dir="ltr"'));
  assert.ok(routeBEn.includes('Pep Guardiola'));
  assert.ok(routeBEn.includes('Inspired by the tactical philosophy of Pep Guardiola'));

  const pep433 = getIdentityById('id_11v11_433_guardiola')!;
  const bannerEn = renderActiveIdentityBannerHtml(pep433, 'en', 'attack');
  assert.ok(bannerEn.includes('4-3-3 Positional Play'));
  assert.ok(bannerEn.includes('data-clear-identity="1"'));

  const spotExt = renderIdentitySpotlightExtensionHtml(pep433, 'rb', 'en');
  assert.ok(spotExt.includes('Inverted Fullback'));

  const proPanel = renderProCoachIdentityPanelHtml({
    lang: 'en',
    route: 'coach',
    currentSize: '11v11',
    currentFormationId: '4-3-3',
    selectedCoachId: 'klopp',
    selectedCoachFormat: '11v11',
    inspectedIdentityId: null,
    activeIdentityId: 'id_11v11_433_guardiola',
    activePhase: 'transition',
    detailTab: 'overview',
    selectedRoleSlotId: null,
  });
  assert.ok(proPanel.includes('Jürgen Klopp'));
  assert.ok(proPanel.includes('4-3-3 Gegenpress'));

  // Dictionary sanity check: every UI key has both AR and EN
  for (const key of Object.keys(COACH_UI_STRINGS)) {
    assert.ok(tCoach(key, 'ar').length > 0);
    assert.ok(tCoach(key, 'en').length > 0);
    assert.ok(pickLoc(COACH_UI_STRINGS[key], 'en').length > 0);
  }
});

test('Speech engine supports English narration cleanly while keeping Arabic default intact', async () => {
  const enSegs = buildSpeechSegments('RB (Inverted Pivot) initiates ⟦third-man play⟧ in 4-3-3.', 160, 'en');
  assert.ok(enSegs.length >= 2);
  assert.ok(enSegs.some((s) => s.emphasized && s.spokenText === 'third-man play'));
  assert.ok(enSegs.every((s) => !/[\u0600-\u06FF]/.test(s.spokenText)));

  const spokenUtterances: Array<{ text: string; lang: string }> = [];
  const fakeVoices: SpeechVoiceLike[] = [
    { name: 'Majed', lang: 'ar-SA', voiceURI: 'majed', localService: true },
    { name: 'Daniel', lang: 'en-GB', voiceURI: 'daniel', localService: true },
  ];
  const fakeSynth: SpeechSynthesisLike = {
    speaking: false,
    pending: false,
    getVoices: () => fakeVoices,
    speak: (u: SpeechUtteranceLike) => {
      spokenUtterances.push({ text: u.text, lang: u.lang });
      u.onstart?.();
      u.onend?.();
    },
    cancel: () => {},
  };

  const sched = new TacticalSpeechScheduler({
    synth: fakeSynth,
    createUtterance: (text) => ({
      text,
      lang: '',
      rate: 1,
      pitch: 1,
      volume: 1,
      voice: null,
      onstart: null,
      onend: null,
      onerror: null,
      onboundary: null,
    }),
  });

  const resEn = await sched.speakFrame('Step one: build up through the half-space.', 1, undefined, 'en');
  assert.equal(resEn.completed, true);
  assert.equal(resEn.spoken, true);
  assert.equal(spokenUtterances[0].lang, 'en-GB');

  const resAr = await sched.speakFrame('المرحلة الأولى: بناء الهجمة من الخلف.', 1);
  assert.equal(resAr.completed, true);
  assert.equal(spokenUtterances[1].lang, 'ar-SA');
});
