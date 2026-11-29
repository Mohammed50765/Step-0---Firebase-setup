import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePlayerCareer,
  computeTeamCareerLeaderboard,
  detectAvailableSeasons,
  paginateCareerHistory,
  type CareerMatchInput,
  type CareerMatchSessionInput,
  type CareerPlayerInput,
  type CareerReportInput,
} from './careerEngine';

const PLAYER_A: CareerPlayerInput = {
  id: 'p_1',
  ownerUid: 'uid_1',
  name: 'أحمد السالم',
  nameEn: 'Ahmed Al-Salem',
  jersey: 10,
  primaryPos: 'مهاجم',
  teamId: 'team_alpha',
};

const PLAYER_B: CareerPlayerInput = {
  id: 'p_2',
  ownerUid: 'uid_2',
  name: 'خالد الحربي',
  nameEn: 'Khalid Al-Harbi',
  jersey: 8,
  primaryPos: 'لاعب وسط',
  teamId: 'team_alpha',
};

const PLAYER_BENCH: CareerPlayerInput = {
  id: 'p_3',
  ownerUid: 'uid_3',
  name: 'فهد الاحتياط',
  jersey: 14,
  primaryPos: 'مدافع',
  teamId: 'team_alpha',
};

test('Excludes draft, unapproved, cancelled, rejected, and deleted reports from career totals', () => {
  const reports: CareerReportInput[] = [
    { id: 'r1', teamId: 'team_alpha', playerId: 'p_1', opponent: 'النسور', goals: 2, assists: 1, minutes: 50, rating: 9, verified: true, createdAtMs: 1000 },
    { id: 'r2', teamId: 'team_alpha', playerId: 'p_1', opponent: 'النمور', goals: 5, assists: 3, minutes: 50, verified: false, createdAtMs: 2000 },
    { id: 'r3', teamId: 'team_alpha', playerId: 'p_1', opponent: 'الصقور', goals: 3, assists: 2, minutes: 50, verified: true, status: 'draft', createdAtMs: 3000 },
    { id: 'r4', teamId: 'team_alpha', playerId: 'p_1', opponent: 'الأبطال', goals: 4, assists: 1, minutes: 50, verified: true, cancelled: true, createdAtMs: 4000 },
    { id: 'r5', teamId: 'team_alpha', playerId: 'p_1', opponent: 'الفرسان', goals: 1, assists: 1, minutes: 50, verified: true, deleted: true, createdAtMs: 5000 },
  ];

  const career = computePlayerCareer({
    player: PLAYER_A,
    reports,
    options: { activeTeamId: 'team_alpha', isDemoMode: false },
  });

  assert.equal(career.appearances, 1);
  assert.equal(career.goals, 2);
  assert.equal(career.assists, 1);
  assert.equal(career.contributions, 3);
  assert.equal(career.goalsPerMatch, 2);
  assert.equal(career.assistsPerMatch, 1);
  assert.equal(career.contributionsPerMatch, 3);
  assert.equal(career.avgRating, 9);
});

test('Deduplicates match appearances idempotently by matchSessionId and prevents double counting', () => {
  const sessions: CareerMatchSessionInput[] = [
    {
      id: 'ms_100',
      teamId: 'team_alpha',
      status: 'verified',
      participantIds: ['p_1', 'p_2'],
      date: '2026-10-12',
      opponent: 'نجوم الشمال',
      ourScore: 4,
      oppScore: 2,
      result: 'فوز',
      createdAtMs: 1760227200000,
    },
  ];

  // Duplicate reports pointing to the same verified matchSessionId
  const reports: CareerReportInput[] = [
    { id: 'r_old', teamId: 'team_alpha', playerId: 'p_1', matchSessionId: 'ms_100', goals: 1, assists: 0, minutes: 50, verified: true, createdAtMs: 1760227201000 },
    { id: 'r_updated', teamId: 'team_alpha', playerId: 'p_1', matchSessionId: 'ms_100', goals: 2, assists: 1, minutes: 50, verified: true, createdAtMs: 1760227209000 },
  ];

  const careerA = computePlayerCareer({
    player: PLAYER_A,
    reports,
    matchSessions: sessions,
    options: { activeTeamId: 'team_alpha' },
  });

  // Must count as 1 appearance with the latest report's values (2G, 1A), NOT 2 appearances / 3G
  assert.equal(careerA.appearances, 1);
  assert.equal(careerA.goals, 2);
  assert.equal(careerA.assists, 1);
  assert.equal(careerA.history[0].scoreLabel, '4 - 2');

  // Player B participated in verified session with 0 goals/assists and no report -> gets 1 appearance, 0 G/A
  const careerB = computePlayerCareer({
    player: PLAYER_B,
    reports,
    matchSessions: sessions,
    options: { activeTeamId: 'team_alpha' },
  });
  assert.equal(careerB.appearances, 1);
  assert.equal(careerB.goals, 0);
  assert.equal(careerB.assists, 0);
  assert.equal(careerB.avgRating, null);

  // Bench player NOT in participantIds and no report -> 0 appearances
  const careerBench = computePlayerCareer({
    player: PLAYER_BENCH,
    reports,
    matchSessions: sessions,
    options: { activeTeamId: 'team_alpha' },
  });
  assert.equal(careerBench.appearances, 0);
  assert.equal(careerBench.goals, 0);
  assert.equal(careerBench.assists, 0);
});

test('Reassigning or deleting match goals recalculates totals cleanly without drift', () => {
  const initialReports: CareerReportInput[] = [
    { id: 'r1', teamId: 'team_alpha', playerId: 'p_1', goals: 3, assists: 0, minutes: 50, verified: true, createdAtMs: 1000 },
    { id: 'r2', teamId: 'team_alpha', playerId: 'p_2', goals: 0, assists: 2, minutes: 50, verified: true, createdAtMs: 1000 },
  ];

  const before = computeTeamCareerLeaderboard({
    players: [PLAYER_A, PLAYER_B],
    reports: initialReports,
    options: { activeTeamId: 'team_alpha' },
  });
  assert.equal(before.byPlayerId['p_1'].goals, 3);
  assert.equal(before.byPlayerId['p_2'].goals, 0);

  // Reassign 1 goal from p_1 to p_2 and delete p_2's old assist
  const editedReports: CareerReportInput[] = [
    { id: 'r1', teamId: 'team_alpha', playerId: 'p_1', goals: 2, assists: 0, minutes: 50, verified: true, createdAtMs: 1000 },
    { id: 'r2', teamId: 'team_alpha', playerId: 'p_2', goals: 1, assists: 1, minutes: 50, verified: true, createdAtMs: 1000 },
  ];
  const afterEdit = computeTeamCareerLeaderboard({
    players: [PLAYER_A, PLAYER_B],
    reports: editedReports,
    options: { activeTeamId: 'team_alpha' },
  });
  assert.equal(afterEdit.byPlayerId['p_1'].goals, 2);
  assert.equal(afterEdit.byPlayerId['p_2'].goals, 1);
  assert.equal(afterEdit.byPlayerId['p_2'].assists, 1);

  // Deleting r1 removes all of p_1's contributions completely
  const afterDelete = computeTeamCareerLeaderboard({
    players: [PLAYER_A, PLAYER_B],
    reports: [editedReports[1]],
    options: { activeTeamId: 'team_alpha' },
  });
  assert.equal(afterDelete.byPlayerId['p_1'].appearances, 0);
  assert.equal(afterDelete.byPlayerId['p_1'].goals, 0);
});

test('Multi-team isolation never merges players with identical names across teams and isolates demo records', () => {
  const sameNameOtherTeam: CareerPlayerInput = {
    id: 'p_other_1',
    ownerUid: 'uid_other_1',
    name: 'أحمد السالم',
    jersey: 10,
    teamId: 'team_beta',
  };

  const reports: CareerReportInput[] = [
    { id: 'r_alpha', teamId: 'team_alpha', playerId: 'p_1', goals: 2, assists: 1, minutes: 50, verified: true, createdAtMs: 1000 },
    { id: 'r_beta', teamId: 'team_beta', playerId: 'p_other_1', goals: 9, assists: 4, minutes: 50, verified: true, createdAtMs: 2000 },
    { id: 'rep_demo_1', teamId: 'team_alpha', playerId: 'p_1', goals: 5, assists: 5, minutes: 50, verified: true, isDemoShowcase: true, createdAtMs: 3000 },
  ];

  // Real team_alpha session must NOT include team_beta OR rep_demo_1
  const alphaBoard = computeTeamCareerLeaderboard({
    players: [PLAYER_A, sameNameOtherTeam],
    reports,
    options: { activeTeamId: 'team_alpha', isDemoMode: false },
  });
  assert.equal(alphaBoard.byPlayerId['p_1'].goals, 2);
  assert.equal(alphaBoard.byPlayerId['p_1'].assists, 1);
  assert.equal(alphaBoard.byPlayerId['p_other_1'], undefined);

  // Demo mode DOES allow demo showcase reports
  const demoCareer = computePlayerCareer({
    player: PLAYER_A,
    reports,
    options: { activeTeamId: 'team_alpha', isDemoMode: true },
  });
  assert.equal(demoCareer.goals, 7);
});

test('Own goals and bench-only didNotPlay reports never inflate goals or appearances', () => {
  const reports: CareerReportInput[] = [
    { id: 'r_og', teamId: 'team_alpha', playerId: 'p_1', goals: 0, ownGoals: 2, assists: 0, minutes: 50, verified: true, createdAtMs: 1000 },
    { id: 'r_dnp', teamId: 'team_alpha', playerId: 'p_1', goals: 0, assists: 0, minutes: 0, didNotPlay: true, verified: true, createdAtMs: 2000 },
  ];

  const career = computePlayerCareer({
    player: PLAYER_A,
    reports,
    options: { activeTeamId: 'team_alpha' },
  });

  assert.equal(career.appearances, 1); // r_og counts as appearance, r_dnp does NOT
  assert.equal(career.goals, 0); // ownGoals NOT counted as player goals
  assert.equal(career.contributions, 0);
});

test('Never invents fake seasons when seasonId is absent; supports season filtering when seasonId exists', () => {
  const noSeasonReports: CareerReportInput[] = [
    { id: 'r1', playerId: 'p_1', goals: 1, assists: 1, minutes: 50, verified: true, createdAtMs: 1000 },
  ];
  assert.deepEqual(detectAvailableSeasons(noSeasonReports), []);

  const seasonalReports: CareerReportInput[] = [
    { id: 'r1', playerId: 'p_1', goals: 2, assists: 1, minutes: 50, seasonId: '2026-S1', verified: true, createdAtMs: 1000 },
    { id: 'r2', playerId: 'p_1', goals: 4, assists: 2, minutes: 50, seasonId: '2026-S2', verified: true, createdAtMs: 2000 },
  ];
  assert.deepEqual(detectAvailableSeasons(seasonalReports), ['2026-S2', '2026-S1']);

  const s2Only = computePlayerCareer({
    player: PLAYER_A,
    reports: seasonalReports,
    options: { seasonId: '2026-S2' },
  });
  assert.equal(s2Only.appearances, 1);
  assert.equal(s2Only.goals, 4);
  assert.equal(s2Only.assists, 2);
});

test('Pagination and partial-history flags operate accurately', () => {
  const reports: CareerReportInput[] = Array.from({ length: 12 }, (_, idx) => ({
    id: `r_${idx + 1}`,
    teamId: 'team_alpha',
    playerId: 'p_1',
    opponent: `الخصم ${idx + 1}`,
    goals: 1,
    assists: idx % 2,
    minutes: 50,
    verified: true,
    createdAtMs: 1000 + idx * 1000,
  }));
  const matches: CareerMatchInput[] = [];

  const career = computePlayerCareer({
    player: PLAYER_A,
    reports,
    matches,
    options: { activeTeamId: 'team_alpha', hasMoreReports: true },
  });

  assert.equal(career.isPartialHistory, true);
  assert.equal(career.appearances, 12);
  assert.equal(career.recentMatches.length, 5);
  assert.equal(career.recentMatches[0].reportId, 'r_12');

  const page1 = paginateCareerHistory(career.history, 1, 5);
  assert.equal(page1.items.length, 5);
  assert.equal(page1.totalPages, 3);
  assert.equal(page1.hasPrev, false);
  assert.equal(page1.hasNext, true);

  const page3 = paginateCareerHistory(career.history, 3, 5);
  assert.equal(page3.items.length, 2);
  assert.equal(page3.hasPrev, true);
  assert.equal(page3.hasNext, false);
});
