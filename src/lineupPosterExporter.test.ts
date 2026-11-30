import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildLineupPosterModel,
  computeLineupPosterLayout,
  buildLineupShareText,
  buildLineupPosterFileName,
  resolvePosterStarterCoords,
  projectPitchPointToPoster,
} from './lineupPosterExporter';
import { getFormationDef, type MinimalPlayer, type PitchSizeId } from './tacticsData';
import { reconcileLineupAndBench } from './tacticsBench';

function makeSquad(count: number): MinimalPlayer[] {
  const names = [
    'كريم الحارس',
    'يمان السالم',
    'زيد درويش',
    'طارق الحربي',
    'أنس العتيبي',
    'ماجد القحطاني',
    'رامي الخالد',
    'نواف الشمري',
    'فيصل الدوسري',
    'سالم المالكي',
    'عمر الغامدي',
    'بدر الشهري',
    'خالد الزهراني',
    'فهد العلي',
  ];
  return Array.from({ length: count }, (_, i) => ({
    id: `p_${i + 1}`,
    name: names[i] || `لاعب ${i + 1}`,
    jersey: i === 0 ? 1 : i + 2,
    primaryPos: i === 0 ? 'حارس مرمى' : i <= 4 ? 'مدافع' : i <= 8 ? 'لاعب وسط' : 'مهاجم',
    availableStatus: 'available',
  }));
}

test('extracts exact starters, jersey numbers, GK flag, captain flag, and separates substitutes with zero duplicates', () => {
  const players = makeSquad(9);
  const form = getFormationDef('6v6', '2-2-1');
  const snap = reconcileLineupAndBench({
    players,
    slotCount: form.slots.length,
    currentSlots: {
      0: 'p_1',
      1: 'p_2',
      2: 'p_3',
      3: 'p_4',
      4: 'p_5',
      5: 'p_6',
    },
    preferredBenchIds: ['p_8', 'p_7', 'p_9'],
  });

  const model = buildLineupPosterModel({
    lang: 'ar',
    pitchSize: '6v6',
    formation: form,
    players,
    snapshot: snap,
    captainId: 'p_2',
    teamSettings: { teamName: 'نسور الميدان', logo: '' },
    matchInfo: {
      opponent: 'صقور الشمال',
      matchDate: '2026-12-05',
      matchTime: '21:00',
      venue: 'استاد الميدان الملكي',
    },
  });

  assert.equal(model.teamName, 'نسور الميدان');
  assert.equal(model.teamLogoUrl, null);
  assert.equal(model.opponent, 'صقور الشمال');
  assert.equal(model.matchDate, '2026-12-05');
  assert.equal(model.matchTime, '21:00');
  assert.equal(model.venue, 'استاد الميدان الملكي');

  assert.equal(model.starters.length, 6);
  assert.equal(model.substitutes.length, 3);

  // GK & Captain accurately marked
  const gk = model.starters.find((s) => s.playerId === 'p_1');
  assert.ok(gk);
  assert.equal(gk.isGk, true);
  assert.equal(gk.jersey, '1');
  assert.equal(gk.name, 'كريم الحارس');

  const cap = model.starters.find((s) => s.playerId === 'p_2');
  assert.ok(cap);
  assert.equal(cap.isCaptain, true);
  assert.equal(cap.isGk, false);

  // Strict disjointness between starters and substitutes
  const starterIds = new Set(model.starters.map((s) => s.playerId));
  const subIds = new Set(model.substitutes.map((s) => s.playerId));
  assert.equal(starterIds.size, 6);
  assert.equal(subIds.size, 3);
  for (const sid of subIds) {
    assert.equal(starterIds.has(sid), false, `Player ${sid} must not appear in both starters and substitutes`);
  }

  // Bench order preserved
  assert.deepEqual(
    model.substitutes.map((s) => s.playerId),
    ['p_8', 'p_7', 'p_9']
  );
});

test('adapts cleanly across 5v5, 6v6, 7v7, and 11v11 without overlap or clipping', () => {
  const modes: Array<{ size: PitchSizeId; formId: string; expectedStarters: number }> = [
    { size: '5v5', formId: '1-2-1', expectedStarters: 5 },
    { size: '6v6', formId: '2-2-1', expectedStarters: 6 },
    { size: '7v7', formId: '2-3-1', expectedStarters: 7 },
    { size: '11v11', formId: '4-3-3', expectedStarters: 11 },
  ];

  const squad = makeSquad(14);

  for (const mode of modes) {
    const form = getFormationDef(mode.size, mode.formId);
    const currentSlots: Record<number, string> = {};
    for (let i = 0; i < form.slots.length; i++) {
      currentSlots[i] = squad[i].id;
    }
    const snap = reconcileLineupAndBench({
      players: squad,
      slotCount: form.slots.length,
      currentSlots,
    });

    const model = buildLineupPosterModel({
      lang: 'en',
      pitchSize: mode.size,
      formation: form,
      players: squad,
      snapshot: snap,
      teamSettings: { teamName: 'Maydan FC' },
    });

    assert.equal(model.starters.length, mode.expectedStarters, `Expected ${mode.expectedStarters} starters for ${mode.size}`);
    assert.equal(model.substitutes.length, 14 - mode.expectedStarters);

    const layout = computeLineupPosterLayout(model);
    assert.equal(layout.width, 1080);
    assert.ok(layout.height > layout.pitchY + layout.pitchH);
    assert.ok(layout.benchHeight > 0);
    assert.ok(layout.jerseyScale > 0.7 && layout.jerseyScale <= 1.15);

    // Every starter sits safely inside pitch bounds
    for (const s of model.starters) {
      assert.ok(s.x >= 10 && s.x <= 90, `${mode.size} x out of bounds: ${s.x}`);
      assert.ok(s.y >= 11 && s.y <= 92, `${mode.size} y out of bounds: ${s.y}`);
    }

    assert.equal(buildLineupPosterFileName(model), `maydan-lineup-${mode.size}-${mode.formId}.png`);
  }
});

test('gracefully omits missing team logo, opponent, match metadata, and empty bench without errors', () => {
  const players = makeSquad(6);
  const form = getFormationDef('6v6', '1-2-2');
  const snap = reconcileLineupAndBench({
    players,
    slotCount: form.slots.length,
    currentSlots: { 0: 'p_1', 1: 'p_2', 2: 'p_3', 3: 'p_4', 4: 'p_5', 5: 'p_6' },
  });

  const model = buildLineupPosterModel({
    lang: 'ar',
    pitchSize: '6v6',
    formation: form,
    players,
    snapshot: snap,
    teamSettings: { teamName: 'فريق الأبطال', logo: 'javascript:alert(1)' },
    matchInfo: { opponent: '   ', matchDate: '', matchTime: null, venue: undefined },
  });

  assert.equal(model.teamLogoUrl, null, 'Invalid/unsafe logo URL must be stripped to null');
  assert.equal(model.opponent, null);
  assert.equal(model.matchDate, null);
  assert.equal(model.matchTime, null);
  assert.equal(model.venue, null);
  assert.equal(model.substitutes.length, 0);

  const layout = computeLineupPosterLayout(model);
  assert.equal(layout.hasMatchup, false);
  assert.equal(layout.hasMatchMeta, false);
  assert.equal(layout.benchHeight, 0);
  assert.equal(layout.benchRows, 0);
});

test('excludes unavailable players and guards against duplicate IDs across slots and bench', () => {
  const players = makeSquad(8);
  players[6].availableStatus = 'unavailable'; // p_7 unavailable

  const form = getFormationDef('6v6', '2-2-1');
  // Deliberately pass raw dirty snapshot with duplicate player & unavailable player
  const dirtySnap = {
    slots: { 0: 'p_1', 1: 'p_2', 2: 'p_2', 3: 'p_7', 4: 'p_4' },
    starterIds: ['p_1', 'p_2', 'p_4'],
    benchIds: ['p_2', 'p_7', 'p_5', 'p_5', 'p_8'],
    unavailableIds: ['p_7'],
    stateByPlayerId: {},
  };

  const model = buildLineupPosterModel({
    lang: 'ar',
    pitchSize: '6v6',
    formation: form,
    players,
    snapshot: dirtySnap,
    teamSettings: { teamName: 'ميدان' },
  });

  assert.deepEqual(
    model.starters.map((s) => s.playerId),
    ['p_1', 'p_2', 'p_4']
  );
  assert.deepEqual(
    model.substitutes.map((s) => s.playerId),
    ['p_5', 'p_8']
  );
});

test('supports Arabic and English labels while never altering user-entered names', () => {
  const players: MinimalPlayer[] = [
    { id: 'p_1', name: 'Yaman Al-Salem', jersey: 10, primaryPos: 'Midfielder' },
    { id: 'p_2', name: 'كريم منصور', jersey: 1, primaryPos: 'حارس مرمى' },
    { id: 'p_3', name: 'Zaid Darwish', jersey: 9, primaryPos: 'Forward' },
  ];
  const form = getFormationDef('5v5', '1-2-1');
  const snap = reconcileLineupAndBench({
    players,
    slotCount: form.slots.length,
    currentSlots: { 0: 'p_2', 1: 'p_1' },
  });

  const arModel = buildLineupPosterModel({
    lang: 'ar',
    pitchSize: '5v5',
    formation: form,
    players,
    snapshot: snap,
    teamSettings: { teamName: 'صقور الرياض' },
    matchInfo: { opponent: 'Al-Hilal Amateur' },
  });
  const enModel = buildLineupPosterModel({
    lang: 'en',
    pitchSize: '5v5',
    formation: form,
    players,
    snapshot: snap,
    teamSettings: { teamName: 'صقور الرياض' },
    matchInfo: { opponent: 'Al-Hilal Amateur' },
  });

  // User-entered names remain untouched in both languages
  assert.equal(arModel.starters[0].name, 'كريم منصور');
  assert.equal(enModel.starters[0].name, 'كريم منصور');
  assert.equal(arModel.starters[1].name, 'Yaman Al-Salem');
  assert.equal(enModel.starters[1].name, 'Yaman Al-Salem');
  assert.equal(enModel.teamName, 'صقور الرياض');
  assert.equal(arModel.opponent, 'Al-Hilal Amateur');

  const arText = buildLineupShareText(arModel);
  const enText = buildLineupShareText(enModel);
  assert.ok(arText.includes('التشكيلة الرسمية'));
  assert.ok(arText.includes('البدلاء:'));
  assert.ok(enText.includes('Official Lineup'));
  assert.ok(enText.includes('Substitutes:'));
  assert.ok(enText.includes('كريم منصور'));
  assert.ok(arText.includes('Zaid Darwish'));
});

test('resolvePosterStarterCoords gently de-overlaps colliding points while keeping points within bounds', () => {
  const resolved = resolvePosterStarterCoords(
    [
      { x: 50, y: 50 },
      { x: 50, y: 50 },
      { x: 2, y: 99 },
    ],
    '11v11'
  );
  assert.notEqual(
    `${resolved[0].x},${resolved[0].y}`,
    `${resolved[1].x},${resolved[1].y}`,
    'Identical coordinates should be separated cleanly'
  );
  assert.ok(resolved[2].x >= 11 && resolved[2].y <= 91, 'Out-of-bounds coordinates should be clamped');
});

test('projectPitchPointToPoster maps normalized coords into 3D perspective trapezoid with depth scaling', () => {
  const squad = makeSquad(14);
  const form = getFormationDef('11v11', '4-2-3-1');
  const currentSlots: Record<number, string> = {};
  for (let i = 0; i < form.slots.length; i++) currentSlots[i] = squad[i].id;
  const snap = reconcileLineupAndBench({
    players: squad,
    slotCount: form.slots.length,
    currentSlots,
  });
  const model = buildLineupPosterModel({
    lang: 'en',
    pitchSize: '11v11',
    formation: form,
    players: squad,
    snapshot: snap,
    teamSettings: { teamName: 'MAYDAN' },
  });
  const layout = computeLineupPosterLayout(model);

  const farWing = projectPitchPointToPoster(84, 20, layout, false);
  const nearFullback = projectPitchPointToPoster(84, 80, layout, false);
  const gk = projectPitchPointToPoster(50, 93, layout, true);

  // Perspective trapezoid must widen closer to camera and increase depth scale
  assert.ok(nearFullback.cx > farWing.cx, 'Near right-back should project wider than far right-winger');
  assert.ok(nearFullback.cy > farWing.cy, 'Near right-back should sit lower on canvas than far winger');
  assert.ok(nearFullback.depthScale > farWing.depthScale, 'Closer players should have larger depth scale');
  assert.ok(gk.cy > nearFullback.cy && gk.cy < layout.benchTop, 'GK must sit near bottom goal above substitutes dock');

  for (const s of model.starters) {
    const pt = projectPitchPointToPoster(s.x, s.y, layout, s.isGk);
    assert.ok(pt.cx >= 70 && pt.cx <= layout.width - 70, `Starter ${s.name} cx out of safe margins: ${pt.cx}`);
    assert.ok(pt.cy >= layout.pitchY && pt.cy <= layout.pitchY + layout.pitchH, `Starter ${s.name} cy out of pitch: ${pt.cy}`);
  }
});
