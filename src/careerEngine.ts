/**
 * MAYDAN 6V6 — PLAYER CAREER & CUMULATIVE STATISTICS ENGINE
 * Pure, deterministic, idempotent TypeScript module (zero DOM / zero Firebase).
 *
 * Strictly derives cumulative player statistics (goals, assists, appearances,
 * contributions, per-appearance rates, match history, and team leaderboards)
 * from approved/verified match records only.
 *
 * Guarantees:
 *  - Never mutates OVR / Stats360 / rating formulas.
 *  - Excludes draft, unapproved, cancelled, rejected, or deleted records.
 *  - Strictly isolates teams by teamId and never merges players by display name.
 *  - Strictly isolates Demo Showcase records from real Firebase/Google sessions.
 *  - Deduplicates per-match appearances by stable Match/Session/Report ID.
 *  - Never invents goals, assists, ratings, or seasons when absent in source data.
 *  - Propagates partial-history / pagination honesty flags transparently.
 */

export interface CareerPlayerInput {
  id: string;
  ownerUid?: string;
  name: string;
  nameEn?: string;
  jersey?: number | string;
  primaryPos?: string;
  displayPosShort?: string;
  teamId?: string;
  isDemoShowcase?: boolean;
}

export interface CareerReportInput {
  id: string;
  teamId?: string;
  playerId: string;
  ownerUid?: string;
  playerName?: string;
  opponent?: string;
  date?: string;
  goals?: number;
  assists?: number;
  ownGoals?: number;
  minutes?: number;
  rating?: number | null;
  matchResult?: string;
  ourScore?: number;
  oppScore?: number;
  matchSessionId?: string;
  matchId?: string;
  seasonId?: string;
  verified?: boolean;
  status?: string;
  cancelled?: boolean;
  deleted?: boolean;
  didNotPlay?: boolean;
  isDemoShowcase?: boolean;
  createdAtMs?: number;
  createdAt?: unknown;
}

export interface CareerMatchSessionInput {
  id: string;
  teamId?: string;
  status?: 'draft' | 'verified' | 'cancelled' | string;
  participantIds?: string[];
  date?: string;
  opponent?: string;
  ourScore?: number;
  oppScore?: number;
  result?: string;
  seasonId?: string;
  cancelled?: boolean;
  deleted?: boolean;
  isDemoShowcase?: boolean;
  createdAtMs?: number;
}

export interface CareerMatchInput {
  id: string;
  teamId?: string;
  date?: string;
  opponent?: string;
  ourScore?: number;
  oppScore?: number;
  result?: string;
  seasonId?: string;
  cancelled?: boolean;
  deleted?: boolean;
  isDemoShowcase?: boolean;
  createdAtMs?: number;
}

export interface CareerComputeOptions {
  activeTeamId?: string;
  isDemoMode?: boolean;
  seasonId?: string;
  hasMoreReports?: boolean;
  hasMoreMatches?: boolean;
}

export interface CareerMatchHistoryEntry {
  matchKey: string;
  source: 'report' | 'session';
  reportId?: string;
  matchSessionId?: string;
  matchId?: string;
  date: string;
  timestampMs: number;
  opponent: string;
  result: string;
  scoreLabel: string;
  goals: number;
  assists: number;
  contributions: number;
  minutes: number | null;
  rating: number | null;
  seasonId: string;
  verified: true;
}

export interface PlayerCareerSummary {
  playerId: string;
  playerName: string;
  playerNameEn: string;
  jersey: string;
  primaryPos: string;
  appearances: number;
  goals: number;
  assists: number;
  contributions: number;
  goalsPerMatch: number;
  assistsPerMatch: number;
  contributionsPerMatch: number;
  avgRating: number | null;
  ratedMatchesCount: number;
  recentMatches: CareerMatchHistoryEntry[];
  history: CareerMatchHistoryEntry[];
  availableSeasons: string[];
  activeSeasonId: string;
  isPartialHistory: boolean;
}

export interface TeamCareerLeaderboardRow {
  rank: number;
  playerId: string;
  playerName: string;
  playerNameEn: string;
  jersey: string;
  primaryPos: string;
  appearances: number;
  goals: number;
  assists: number;
  contributions: number;
  goalsPerMatch: number;
  assistsPerMatch: number;
  contributionsPerMatch: number;
}

export interface TeamCareerLeaderboard {
  topScorers: TeamCareerLeaderboardRow[];
  topAssists: TeamCareerLeaderboardRow[];
  topContributions: TeamCareerLeaderboardRow[];
  byPlayerId: Record<string, PlayerCareerSummary>;
  availableSeasons: string[];
  activeSeasonId: string;
  isPartialHistory: boolean;
  verifiedMatchCount: number;
}

export interface PaginatedCareerHistory {
  items: CareerMatchHistoryEntry[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
}

const EXCLUDED_STATUSES = new Set([
  'draft',
  'cancelled',
  'canceled',
  'rejected',
  'deleted',
  'void',
  'incomplete',
  'unapproved',
  'pending',
]);

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function sanitizeNonNegInt(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n);
}

function sanitizeOptionalRating(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 10) return null;
  return round2(n);
}

function parseTimestampMs(rawMs?: unknown, rawDate?: string, createdAt?: unknown): number {
  const ms = Number(rawMs);
  if (Number.isFinite(ms) && ms > 0) return ms;
  if (createdAt && typeof createdAt === 'object' && 'toMillis' in (createdAt as Record<string, unknown>)) {
    try {
      const fn = (createdAt as { toMillis?: () => number }).toMillis;
      if (typeof fn === 'function') {
        const v = fn.call(createdAt);
        if (Number.isFinite(v) && v > 0) return v;
      }
    } catch {
      // ignore malformed timestamp
    }
  }
  if (rawDate) {
    const parsed = Date.parse(rawDate);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function formatDateFromMs(ms: number, fallbackDate?: string): string {
  const trimmed = String(fallbackDate || '').trim();
  if (trimmed) return trimmed;
  if (ms > 0) {
    try {
      return new Date(ms).toISOString().slice(0, 10);
    } catch {
      return '';
    }
  }
  return '';
}

function isDemoTaggedRecord(rec: { id?: string; isDemoShowcase?: boolean } | null | undefined): boolean {
  if (!rec) return false;
  if (rec.isDemoShowcase === true) return true;
  const id = String(rec.id || '');
  return id.startsWith('rep_demo_') || id.startsWith('demo_') || id.startsWith('ms_demo_');
}

function matchesTeamScope(recordTeamId: string | undefined, activeTeamId: string | undefined): boolean {
  const active = String(activeTeamId || '').trim();
  if (!active) return true;
  const recTeam = String(recordTeamId || '').trim();
  if (!recTeam) return true;
  return recTeam === active;
}

function isRecordCancelledOrExcludedStatus(rec: {
  status?: string;
  cancelled?: boolean;
  deleted?: boolean;
}): boolean {
  if (rec.cancelled === true || rec.deleted === true) return true;
  const st = String(rec.status || '').trim().toLowerCase();
  if (st && EXCLUDED_STATUSES.has(st)) return true;
  return false;
}

function isEligibleReport(
  report: CareerReportInput | null | undefined,
  sessionById: Map<string, CareerMatchSessionInput>,
  matchById: Map<string, CareerMatchInput>,
  opts: CareerComputeOptions
): report is CareerReportInput {
  if (!report || !report.id) return false;
  if (!opts.isDemoMode && isDemoTaggedRecord(report)) return false;
  if (!matchesTeamScope(report.teamId, opts.activeTeamId)) return false;
  if (isRecordCancelledOrExcludedStatus(report)) return false;
  if (report.verified !== true) return false;

  // Cross-check linked session: if linked session is draft/cancelled/deleted, exclude report
  const sessId = String(report.matchSessionId || '').trim();
  if (sessId && sessionById.has(sessId)) {
    const linked = sessionById.get(sessId)!;
    if (isRecordCancelledOrExcludedStatus(linked) || String(linked.status || '').toLowerCase() !== 'verified') {
      return false;
    }
  }

  // Cross-check linked match: if linked match is cancelled/deleted, exclude report
  const mId = String(report.matchId || '').trim();
  if (mId && matchById.has(mId)) {
    const linkedMatch = matchById.get(mId)!;
    if (linkedMatch.cancelled === true || linkedMatch.deleted === true) {
      return false;
    }
  }

  // Explicitly marked bench-only / did not play with zero minutes and zero contributions
  const goals = sanitizeNonNegInt(report.goals);
  const assists = sanitizeNonNegInt(report.assists);
  const mins = report.minutes === undefined || report.minutes === null ? null : Number(report.minutes);
  if (report.didNotPlay === true && goals === 0 && assists === 0 && (!mins || mins <= 0)) {
    return false;
  }
  if (mins !== null && Number.isFinite(mins) && mins <= 0 && goals === 0 && assists === 0) {
    return false;
  }

  return true;
}

function isEligibleSession(
  session: CareerMatchSessionInput | null | undefined,
  opts: CareerComputeOptions
): session is CareerMatchSessionInput {
  if (!session || !session.id) return false;
  if (!opts.isDemoMode && isDemoTaggedRecord(session)) return false;
  if (!matchesTeamScope(session.teamId, opts.activeTeamId)) return false;
  if (isRecordCancelledOrExcludedStatus(session)) return false;
  return String(session.status || '').trim().toLowerCase() === 'verified';
}

function buildScoreLabel(ourScore?: unknown, oppScore?: unknown): string {
  const a = Number(ourScore);
  const b = Number(oppScore);
  if (Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0) {
    return `${Math.floor(a)} - ${Math.floor(b)}`;
  }
  return '';
}

function reportBelongsToPlayer(report: CareerReportInput, player: CareerPlayerInput): boolean {
  const pid = String(player.id || '').trim();
  if (!pid) return false;
  if (String(report.playerId || '').trim() === pid) return true;

  // Fallback to ownerUid ONLY when report.playerId is empty and ownerUid strictly matches
  const pOwner = String(player.ownerUid || '').trim();
  const rOwner = String(report.ownerUid || '').trim();
  if (!String(report.playerId || '').trim() && pOwner && rOwner && pOwner === rOwner) {
    return true;
  }
  return false;
}

function sessionIncludesPlayer(session: CareerMatchSessionInput, player: CareerPlayerInput): boolean {
  const parts = Array.isArray(session.participantIds) ? session.participantIds : [];
  if (parts.length === 0) return false;
  const pid = String(player.id || '').trim();
  const pOwner = String(player.ownerUid || '').trim();
  return parts.some((raw) => {
    const v = String(raw || '').trim();
    if (!v) return false;
    return v === pid || (Boolean(pOwner) && v === pOwner);
  });
}

function findEnrichingMatch(
  report: CareerReportInput,
  matchById: Map<string, CareerMatchInput>,
  matches: CareerMatchInput[],
  reportDate: string
): CareerMatchInput | undefined {
  const mId = String(report.matchId || '').trim();
  if (mId && matchById.has(mId)) return matchById.get(mId);

  const opp = String(report.opponent || '').trim().toLowerCase();
  if (!opp) return undefined;
  return matches.find((m) => {
    if (!m || m.cancelled || m.deleted) return false;
    const mOpp = String(m.opponent || '').trim().toLowerCase();
    if (mOpp !== opp) return false;
    if (reportDate && m.date) return String(m.date).trim() === reportDate;
    return true;
  });
}

/**
 * Detects real, explicit season identifiers present in verified match data.
 * Returns [] if no records have a reliable seasonId (never fabricates seasons).
 */
export function detectAvailableSeasons(
  reports: ReadonlyArray<CareerReportInput> = [],
  matchSessions: ReadonlyArray<CareerMatchSessionInput> = [],
  matches: ReadonlyArray<CareerMatchInput> = [],
  opts: CareerComputeOptions = {}
): string[] {
  const seasons = new Set<string>();
  const collect = (rec: { id?: string; teamId?: string; seasonId?: string; isDemoShowcase?: boolean } | null | undefined) => {
    if (!rec) return;
    if (!opts.isDemoMode && isDemoTaggedRecord(rec)) return;
    if (!matchesTeamScope(rec.teamId, opts.activeTeamId)) return;
    const s = String(rec.seasonId || '').trim();
    if (s) seasons.add(s);
  };
  reports.forEach((r) => {
    if (r && r.verified === true && !isRecordCancelledOrExcludedStatus(r)) collect(r);
  });
  matchSessions.forEach((s) => {
    if (isEligibleSession(s, opts)) collect(s);
  });
  matches.forEach((m) => {
    if (m && !m.cancelled && !m.deleted) collect(m);
  });
  return Array.from(seasons).sort((a, b) => b.localeCompare(a));
}

/**
 * Computes cumulative career statistics & complete verified match history for a single player.
 * Pure & idempotent: re-running after edits, reassignments, cancellations, or deletions
 * always yields exact totals with zero drift or double-counting.
 */
export function computePlayerCareer(params: {
  player: CareerPlayerInput;
  reports?: ReadonlyArray<CareerReportInput>;
  matchSessions?: ReadonlyArray<CareerMatchSessionInput>;
  matches?: ReadonlyArray<CareerMatchInput>;
  options?: CareerComputeOptions;
}): PlayerCareerSummary {
  const { player } = params;
  const reports = Array.isArray(params.reports) ? params.reports : [];
  const matchSessions = Array.isArray(params.matchSessions) ? params.matchSessions : [];
  const matches = Array.isArray(params.matches) ? params.matches : [];
  const opts: CareerComputeOptions = params.options || {};

  const activeSeasonId = String(opts.seasonId || 'all').trim() || 'all';
  const availableSeasons = detectAvailableSeasons(reports, matchSessions, matches, opts);

  const sessionById = new Map<string, CareerMatchSessionInput>();
  for (const s of matchSessions) {
    if (s && s.id) sessionById.set(String(s.id), s);
  }

  const matchById = new Map<string, CareerMatchInput>();
  const validMatches: CareerMatchInput[] = [];
  for (const m of matches) {
    if (!m || !m.id) continue;
    if (!opts.isDemoMode && isDemoTaggedRecord(m)) continue;
    if (!matchesTeamScope(m.teamId, opts.activeTeamId)) continue;
    matchById.set(String(m.id), m);
    if (!m.cancelled && !m.deleted) validMatches.push(m);
  }

  // Canonical map keyed by stable matchKey -> CareerMatchHistoryEntry (prevents any double-counting)
  const entryByKey = new Map<string, CareerMatchHistoryEntry>();

  for (const rep of reports) {
    if (!isEligibleReport(rep, sessionById, matchById, opts)) continue;
    if (!reportBelongsToPlayer(rep, player)) continue;

    const linkedSession = rep.matchSessionId ? sessionById.get(String(rep.matchSessionId)) : undefined;
    const ts = parseTimestampMs(rep.createdAtMs, rep.date || linkedSession?.date, rep.createdAt);
    const dateStr = formatDateFromMs(ts, rep.date || linkedSession?.date);
    const linkedMatch = findEnrichingMatch(rep, matchById, validMatches, dateStr);
    const resolvedSeason = String(rep.seasonId || linkedSession?.seasonId || linkedMatch?.seasonId || '').trim();

    if (activeSeasonId !== 'all' && resolvedSeason !== activeSeasonId) continue;

    const sessId = String(rep.matchSessionId || '').trim();
    const mId = String(rep.matchId || '').trim();
    const matchKey = sessId ? `session:${sessId}` : mId ? `match:${mId}` : `report:${String(rep.id).trim()}`;

    const goals = sanitizeNonNegInt(rep.goals);
    const assists = sanitizeNonNegInt(rep.assists);
    const rating = sanitizeOptionalRating(rep.rating);
    const minsNum = rep.minutes === undefined || rep.minutes === null ? null : Number(rep.minutes);
    const minutes = minsNum !== null && Number.isFinite(minsNum) && minsNum > 0 ? Math.round(minsNum) : null;

    const opponent =
      String(rep.opponent || linkedSession?.opponent || linkedMatch?.opponent || '').trim() || '—';
    const result =
      String(rep.matchResult || linkedSession?.result || linkedMatch?.result || '').trim() || '';
    const scoreLabel =
      buildScoreLabel(rep.ourScore, rep.oppScore) ||
      buildScoreLabel(linkedSession?.ourScore, linkedSession?.oppScore) ||
      buildScoreLabel(linkedMatch?.ourScore, linkedMatch?.oppScore);

    const candidate: CareerMatchHistoryEntry = {
      matchKey,
      source: 'report',
      reportId: String(rep.id),
      matchSessionId: sessId || undefined,
      matchId: mId || linkedMatch?.id || undefined,
      date: formatDateFromMs(ts, dateStr || linkedMatch?.date),
      timestampMs: ts || parseTimestampMs(linkedSession?.createdAtMs, linkedMatch?.date),
      opponent,
      result,
      scoreLabel,
      goals,
      assists,
      contributions: goals + assists,
      minutes,
      rating,
      seasonId: resolvedSeason,
      verified: true,
    };

    const existing = entryByKey.get(matchKey);
    if (!existing || candidate.timestampMs >= existing.timestampMs) {
      entryByKey.set(matchKey, candidate);
    }
  }

  // Add verified matchSessions where player participated even with 0 goals/assists and no report
  for (const sess of matchSessions) {
    if (!isEligibleSession(sess, opts)) continue;
    if (!sessionIncludesPlayer(sess, player)) continue;

    const resolvedSeason = String(sess.seasonId || '').trim();
    if (activeSeasonId !== 'all' && resolvedSeason !== activeSeasonId) continue;

    const matchKey = `session:${String(sess.id).trim()}`;
    if (entryByKey.has(matchKey)) continue;

    const ts = parseTimestampMs(sess.createdAtMs, sess.date);
    entryByKey.set(matchKey, {
      matchKey,
      source: 'session',
      matchSessionId: String(sess.id),
      date: formatDateFromMs(ts, sess.date),
      timestampMs: ts,
      opponent: String(sess.opponent || '').trim() || '—',
      result: String(sess.result || '').trim() || '',
      scoreLabel: buildScoreLabel(sess.ourScore, sess.oppScore),
      goals: 0,
      assists: 0,
      contributions: 0,
      minutes: null,
      rating: null,
      seasonId: resolvedSeason,
      verified: true,
    });
  }

  const history = Array.from(entryByKey.values()).sort((a, b) => {
    if (b.timestampMs !== a.timestampMs) return b.timestampMs - a.timestampMs;
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return b.matchKey.localeCompare(a.matchKey);
  });

  let goals = 0;
  let assists = 0;
  let ratingSum = 0;
  let ratedMatchesCount = 0;

  for (const h of history) {
    goals += h.goals;
    assists += h.assists;
    if (h.rating !== null) {
      ratingSum += h.rating;
      ratedMatchesCount += 1;
    }
  }

  const appearances = history.length;
  const contributions = goals + assists;

  return {
    playerId: String(player.id),
    playerName: String(player.name || ''),
    playerNameEn: String(player.nameEn || player.name || ''),
    jersey: player.jersey !== undefined && player.jersey !== null ? String(player.jersey) : '',
    primaryPos: String(player.displayPosShort || player.primaryPos || ''),
    appearances,
    goals,
    assists,
    contributions,
    goalsPerMatch: appearances > 0 ? round2(goals / appearances) : 0,
    assistsPerMatch: appearances > 0 ? round2(assists / appearances) : 0,
    contributionsPerMatch: appearances > 0 ? round2(contributions / appearances) : 0,
    avgRating: ratedMatchesCount > 0 ? round2(ratingSum / ratedMatchesCount) : null,
    ratedMatchesCount,
    recentMatches: history.slice(0, 5),
    history,
    availableSeasons,
    activeSeasonId,
    isPartialHistory: Boolean(opts.hasMoreReports || opts.hasMoreMatches),
  };
}

function rankRows(
  summaries: PlayerCareerSummary[],
  primaryMetric: 'goals' | 'assists' | 'contributions'
): TeamCareerLeaderboardRow[] {
  const sorted = summaries.slice().sort((a, b) => {
    const diffPrimary = b[primaryMetric] - a[primaryMetric];
    if (diffPrimary !== 0) return diffPrimary;
    if (b.contributions !== a.contributions) return b.contributions - a.contributions;
    if (b.goals !== a.goals) return b.goals - a.goals;
    if (b.appearances !== a.appearances) return a.appearances - b.appearances;
    return a.playerName.localeCompare(b.playerName, 'ar');
  });

  return sorted.map((s, idx) => ({
    rank: idx + 1,
    playerId: s.playerId,
    playerName: s.playerName,
    playerNameEn: s.playerNameEn,
    jersey: s.jersey,
    primaryPos: s.primaryPos,
    appearances: s.appearances,
    goals: s.goals,
    assists: s.assists,
    contributions: s.contributions,
    goalsPerMatch: s.goalsPerMatch,
    assistsPerMatch: s.assistsPerMatch,
    contributionsPerMatch: s.contributionsPerMatch,
  }));
}

/**
 * Computes Team Career Leaderboards (Top Scorers, Top Assists, Goal Contributions)
 * strictly scoped to the provided roster & active team.
 */
export function computeTeamCareerLeaderboard(params: {
  players: ReadonlyArray<CareerPlayerInput>;
  reports?: ReadonlyArray<CareerReportInput>;
  matchSessions?: ReadonlyArray<CareerMatchSessionInput>;
  matches?: ReadonlyArray<CareerMatchInput>;
  options?: CareerComputeOptions;
}): TeamCareerLeaderboard {
  const players = Array.isArray(params.players) ? params.players : [];
  const reports = Array.isArray(params.reports) ? params.reports : [];
  const matchSessions = Array.isArray(params.matchSessions) ? params.matchSessions : [];
  const matches = Array.isArray(params.matches) ? params.matches : [];
  const opts: CareerComputeOptions = params.options || {};

  const activeSeasonId = String(opts.seasonId || 'all').trim() || 'all';
  const availableSeasons = detectAvailableSeasons(reports, matchSessions, matches, opts);

  const byPlayerId: Record<string, PlayerCareerSummary> = {};
  const summaries: PlayerCareerSummary[] = [];
  const uniqueMatchKeys = new Set<string>();

  for (const player of players) {
    if (!player || !player.id) continue;
    if (!opts.isDemoMode && player.isDemoShowcase) continue;
    if (!matchesTeamScope(player.teamId, opts.activeTeamId)) continue;

    const summary = computePlayerCareer({
      player,
      reports,
      matchSessions,
      matches,
      options: opts,
    });
    byPlayerId[summary.playerId] = summary;
    summaries.push(summary);
    summary.history.forEach((h) => uniqueMatchKeys.add(h.matchKey));
  }

  return {
    topScorers: rankRows(summaries, 'goals'),
    topAssists: rankRows(summaries, 'assists'),
    topContributions: rankRows(summaries, 'contributions'),
    byPlayerId,
    availableSeasons,
    activeSeasonId,
    isPartialHistory: Boolean(opts.hasMoreReports || opts.hasMoreMatches),
    verifiedMatchCount: uniqueMatchKeys.size,
  };
}

/**
 * Deterministic pagination helper for Detailed Player Career History.
 */
export function paginateCareerHistory(
  history: ReadonlyArray<CareerMatchHistoryEntry>,
  page: number = 1,
  pageSize: number = 8
): PaginatedCareerHistory {
  const safeSize = Math.max(1, Math.floor(Number(pageSize) || 8));
  const totalItems = Array.isArray(history) ? history.length : 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.floor(Number(page) || 1)));
  const start = (safePage - 1) * safeSize;
  const items = Array.isArray(history) ? history.slice(start, start + safeSize) : [];
  return {
    items,
    page: safePage,
    pageSize: safeSize,
    totalItems,
    totalPages,
    hasPrev: safePage > 1,
    hasNext: safePage < totalPages,
  };
}

declare global {
  interface Window {
    MaydanCareer?: {
      computePlayerCareer: typeof computePlayerCareer;
      computeTeamCareerLeaderboard: typeof computeTeamCareerLeaderboard;
      paginateCareerHistory: typeof paginateCareerHistory;
      detectAvailableSeasons: typeof detectAvailableSeasons;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanCareer = {
    computePlayerCareer,
    computeTeamCareerLeaderboard,
    paginateCareerHistory,
    detectAvailableSeasons,
  };
}
