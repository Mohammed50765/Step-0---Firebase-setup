import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_LEGENDS_SQUAD,
  DEMO_STARTER_SLOTS_122,
  DEMO_TEAM_NAME_AR,
  DEMO_TEAM_NAME_EN,
  buildDemoShowcaseSeedData,
  isLegacyDefaultDemoSeed,
  isPureLocalDemoSession,
  resolveDemoShowcaseRating,
} from './demoShowcase';
import { STAT6_MAX, STAT6_MIN, validateCardCreationBudget } from './ratingEngine';

test('Demo team names match AR and EN showcase specification', () => {
  assert.equal(DEMO_TEAM_NAME_AR, 'ميدان ليجندز (استعراضي)');
  assert.equal(DEMO_TEAM_NAME_EN, 'MAYDAN Legends (Demo)');
});

test('Demo showcase squad has exactly 8 legends (6 starters + 2 subs) with zero external photos', () => {
  assert.equal(DEMO_LEGENDS_SQUAD.length, 8);
  const starters = DEMO_LEGENDS_SQUAD.filter((p) => p.isStarter);
  const subs = DEMO_LEGENDS_SQUAD.filter((p) => !p.isStarter);
  assert.equal(starters.length, 6);
  assert.equal(subs.length, 2);

  for (const p of DEMO_LEGENDS_SQUAD) {
    assert.equal(p.photo, '');
    assert.equal(p.isDemoShowcase, true);
  }
});

test('All 8 legends match exact jerseys, feet, OVRs, and 6 stats without 40..85 clamping', () => {
  const expected = [
    { nameEn: 'Manuel Neuer', name: 'مانويل نوير', jersey: 1, foot: 'يمين', ovr: 90, stats6: { PAC: 60, SHO: 40, PAS: 86, DRI: 62, DEF: 90, PHY: 88 } },
    { nameEn: 'Sergio Ramos', name: 'سيرجيو راموس', jersey: 4, foot: 'يمين', ovr: 90, stats6: { PAC: 79, SHO: 70, PAS: 76, DRI: 75, DEF: 90, PHY: 88 } },
    { nameEn: 'Toni Kroos', name: 'توني كروس', jersey: 8, foot: 'كلتاهما', ovr: 90, stats6: { PAC: 58, SHO: 82, PAS: 94, DRI: 83, DEF: 72, PHY: 70 } },
    { nameEn: 'Lionel Messi', name: 'ليونيل ميسي', jersey: 10, foot: 'يسار', ovr: 93, stats6: { PAC: 85, SHO: 92, PAS: 91, DRI: 95, DEF: 35, PHY: 65 } },
    { nameEn: 'Lamine Yamal', name: 'لامين يامال', jersey: 19, foot: 'يسار', ovr: 87, stats6: { PAC: 86, SHO: 80, PAS: 84, DRI: 90, DEF: 30, PHY: 58 } },
    { nameEn: 'Cristiano Ronaldo', name: 'كريستيانو رونالدو', jersey: 7, foot: 'يمين', ovr: 93, stats6: { PAC: 89, SHO: 94, PAS: 82, DRI: 89, DEF: 35, PHY: 82 } },
    { nameEn: 'Kylian Mbappé', name: 'كيليان مبابي', jersey: 9, foot: 'يمين', ovr: 91, stats6: { PAC: 97, SHO: 90, PAS: 81, DRI: 92, DEF: 36, PHY: 78 } },
    { nameEn: 'Paolo Maldini', name: 'باولو مالديني', jersey: 3, foot: 'كلتاهما', ovr: 92, stats6: { PAC: 82, SHO: 56, PAS: 75, DRI: 70, DEF: 95, PHY: 84 } },
  ];

  expected.forEach((exp, idx) => {
    const p = DEMO_LEGENDS_SQUAD[idx];
    assert.equal(p.nameEn, exp.nameEn);
    assert.equal(p.name, exp.name);
    assert.equal(p.jersey, exp.jersey);
    assert.equal(p.foot, exp.foot);
    assert.equal(p.showcaseOvr, exp.ovr);
    assert.deepEqual(p.stats6, exp.stats6);

    const resolved = resolveDemoShowcaseRating(p, { isFirebaseMode: false, isGoogleStandardMode: false });
    assert.ok(resolved);
    assert.equal(resolved.finalOvr, exp.ovr);
    assert.equal(resolved.baseOvr, exp.ovr);
    assert.deepEqual(resolved.stats6, exp.stats6);
  });
});

test('Demo showcase rating bypass never activates in Firebase or Google Standard sessions', () => {
  const messi = DEMO_LEGENDS_SQUAD[3];
  assert.equal(isPureLocalDemoSession({ isFirebaseMode: false, isGoogleStandardMode: false }), true);
  assert.equal(isPureLocalDemoSession({ isFirebaseMode: true, isGoogleStandardMode: false }), false);
  assert.equal(isPureLocalDemoSession({ isFirebaseMode: false, isGoogleStandardMode: true }), false);

  assert.equal(resolveDemoShowcaseRating(messi, { isFirebaseMode: true, isGoogleStandardMode: false }), null);
  assert.equal(resolveDemoShowcaseRating(messi, { isFirebaseMode: false, isGoogleStandardMode: true }), null);
});

test('Production card creation budget and 40..85 limits remain strictly unchanged', () => {
  assert.equal(STAT6_MIN, 40);
  assert.equal(STAT6_MAX, 85);
  const inflated = validateCardCreationBudget({ PAC: 97, SHO: 90, PAS: 81, DRI: 92, DEF: 36, PHY: 78 });
  assert.equal(inflated.valid, false);
});

test('Demo 1-2-2 lineup fills all 6 starter slots leaving Mbappe and Maldini on bench', () => {
  const seed = buildDemoShowcaseSeedData();
  assert.equal(seed.tactics.formation, '1-2-2');
  const assignedIds = Object.values(DEMO_STARTER_SLOTS_122);
  assert.equal(assignedIds.length, 6);
  assert.deepEqual(assignedIds, ['p_1', 'p_2', 'p_3', 'p_4', 'p_5', 'p_6']);
  const bench = seed.players.filter((p) => !assignedIds.includes(p.id));
  assert.deepEqual(
    bench.map((p) => p.nameEn),
    ['Kylian Mbappé', 'Paolo Maldini']
  );
});

test('isLegacyDefaultDemoSeed upgrades untouched old demo seed but preserves customized local teams', () => {
  assert.equal(
    isLegacyDefaultDemoSeed({
      settings: { teamName: 'فريق السداسي' },
      players: [{ id: 'p_1', name: 'يمان (الكابتن)' }, { id: 'p_2', name: 'كريم منصور' }],
    }),
    true
  );
  assert.equal(
    isLegacyDefaultDemoSeed({
      settings: { teamName: 'فريقي الخاص' },
      players: [{ id: 'p_1', name: 'يمان (الكابتن)' }],
    }),
    false
  );
  assert.equal(
    isLegacyDefaultDemoSeed({
      settings: { teamName: DEMO_TEAM_NAME_AR, demoSeedVersion: 'maydan_legends_v1' },
      players: [{ id: 'p_1', name: 'مانويل نوير' }],
    }),
    false
  );
});
