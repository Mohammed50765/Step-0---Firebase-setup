import { escapeHtml } from './security';
import {
  getLang,
  LANG_CHANGED_EVENT,
  translateAttendStatus,
  translateCurrency,
  translatePlayerDisplayName,
  translateTeamName,
  type AppLang,
} from './i18n';
import {
  countUnreadFirestoreNotifications,
  FIRESTORE_NOTIF_PREFIX,
  formatNotificationRelativeTime,
  pushNotificationsService,
  type FirestoreNotificationRecord,
} from './pushNotifications';

export type FatigueLevel = 'green' | 'yellow' | 'red';

export interface FatigueInput {
  sleep: number; // 1..10 (higher = better sleep)
  muscleRest: number; // 1..10 (higher = fresher legs)
  recentRpe?: number; // 1..10 (higher = harder effort)
  matchesLast7Days?: number; // 0..10
}

export interface FatigueResult {
  level: FatigueLevel;
  emoji: '🟢' | '🟡' | '🔴';
  label: string;
  score: number; // 0..100 readiness-fatigue balance (higher = fresher)
  advice: string;
  factors: string[];
}

export function computeFatigueSignal(input: FatigueInput, lang: AppLang = 'ar'): FatigueResult {
  const en = lang === 'en';
  const sleep = Math.max(1, Math.min(10, Number(input.sleep || 7)));
  const muscleRest = Math.max(1, Math.min(10, Number(input.muscleRest || 7)));
  const recentRpe = Math.max(1, Math.min(10, Number(input.recentRpe ?? 6)));
  const matches7d = Math.max(0, Math.min(10, Number(input.matchesLast7Days ?? 1)));

  // Weighted freshness score (0..100): sleep 35%, muscleRest 35%, inverse RPE 18%, match load 12%
  const sleepPts = (sleep / 10) * 35;
  const musclePts = (muscleRest / 10) * 35;
  const rpePts = ((11 - recentRpe) / 10) * 18;
  const loadPts = Math.max(0, 1 - matches7d / 5) * 12;
  const score = Math.round(Math.max(0, Math.min(100, sleepPts + musclePts + rpePts + loadPts)));

  const factors: string[] = [];
  if (sleep <= 4) factors.push(en ? `Low sleep (${sleep}/10)` : `نوم قليل (${sleep}/10)`);
  if (muscleRest <= 4) factors.push(en ? `Clear muscle fatigue (${muscleRest}/10)` : `إرهاق عضلي واضح (${muscleRest}/10)`);
  if (recentRpe >= 8) factors.push(en ? `High last match effort (RPE ${recentRpe}/10)` : `مجهود آخر مباراة عالٍ (RPE ${recentRpe}/10)`);
  if (matches7d >= 3) factors.push(en ? `Match load (${matches7d} in 7 days)` : `ضغط مباريات (${matches7d} خلال 7 أيام)`);

  // Hard safety override: severe sleep deficit or severe muscle fatigue -> red
  const isRed = score < 50 || sleep <= 3 || muscleRest <= 3 || (muscleRest <= 4 && recentRpe >= 9);
  const isYellow = !isRed && (score < 72 || sleep <= 5 || muscleRest <= 5 || matches7d >= 3);

  if (isRed) {
    return {
      level: 'red',
      emoji: '🔴',
      label: en ? 'High Fatigue — Rest or light minutes recommended' : 'إجهاد عالٍ — يُفضّل الراحة أو دقائق خفيفة',
      score,
      advice: en
        ? 'Your body needs recovery today. Coordinate with the captain for lighter minutes or a rest day to avoid muscle strain.'
        : 'جسمك يطلب استشفاءً اليوم. نسّق مع الكابتن لتقليل الدقائق أو أخذ يوم راحة لتفادي الشدّ العضلي.',
      factors: factors.length ? factors : [en ? 'Readiness index is currently low' : 'مؤشر الجاهزية منخفض حالياً'],
    };
  }
  if (isYellow) {
    return {
      level: 'yellow',
      emoji: '🟡',
      label: en ? 'Moderate Fatigue — Play smart & rotate regularly' : 'إجهاد متوسط — العب بذكاء وتبديلات منتظمة',
      score,
      advice: en
        ? 'Start with a gentle warm-up, request regular rotations every 8–10 mins, and stay well hydrated.'
        : 'ابدأ بإحماء هادئ واطلب تبديلاً دورياً كل 8–10 دقائق مع شرب ماء كافٍ قبل وأثناء المباراة.',
      factors: factors.length ? factors : [en ? 'Mild accumulated fatigue' : 'إرهاق خفيف متراكم'],
    };
  }
  return {
    level: 'green',
    emoji: '🟢',
    label: en ? 'Peak Readiness — Ready for the pitch' : 'جاهزية ممتازة — جاهز للملعب',
    score,
    advice: en
      ? 'Great sleep and muscle recovery metrics. Keep a light dynamic warm-up before kickoff.'
      : 'مؤشرات النوم والراحة ممتازة. حافظ على الإحماء الخفيف قبل صافرة البداية.',
    factors: factors.length ? factors : [en ? 'Balanced sleep & muscle recovery' : 'نوم وراحة عضلية متوازنة'],
  };
}

export interface PitchSessionData {
  teamId: string;
  title: string;
  matchDate: string; // YYYY-MM-DD
  matchTime: string; // HH:MM
  venue: string;
  totalCost: number;
  currency: string;
  confirmedCount: number;
  paidCount: number;
  paidTotal: number;
}

export interface PitchPaymentRecord {
  id?: string;
  teamId: string;
  sessionId: string;
  playerId: string;
  ownerUid: string;
  playerName: string;
  amount: number;
  paid: boolean;
}

export interface PitchSplitSummary {
  totalCost: number;
  confirmedCount: number;
  perPlayerShare: number;
  paidCount: number;
  unpaidCount: number;
  paidTotal: number;
  remainingTotal: number;
}

export function computePitchSplit(input: {
  totalCost: number;
  confirmedPlayerIds: string[];
  payments: PitchPaymentRecord[];
}): PitchSplitSummary {
  const totalCost = Math.max(0, Number(input.totalCost || 0));
  const uniqueConfirmed = Array.from(new Set(input.confirmedPlayerIds.filter(Boolean)));
  const confirmedCount = uniqueConfirmed.length;
  const perPlayerShare =
    confirmedCount > 0 ? Math.round((totalCost / confirmedCount) * 10) / 10 : 0;

  const paidSet = new Set(
    (input.payments || []).filter((p) => p.paid && uniqueConfirmed.includes(p.playerId)).map((p) => p.playerId)
  );
  const paidCount = paidSet.size;
  const unpaidCount = Math.max(0, confirmedCount - paidCount);
  const paidTotal = Math.round(paidCount * perPlayerShare * 10) / 10;
  const remainingTotal = Math.max(0, Math.round((totalCost - paidTotal) * 10) / 10);

  return {
    totalCost,
    confirmedCount,
    perPlayerShare,
    paidCount,
    unpaidCount,
    paidTotal,
    remainingTotal,
  };
}

export interface WhatsAppReminderResult {
  confirmedNames: string[];
  declinedNames: string[];
  unrespondedNames: string[];
  messageText: string;
  waUrl: string;
}

export interface AttendanceRecordLike {
  playerId?: string;
  ownerUid?: string;
  playerName?: string;
  date?: string;
  matchDate?: string;
  status?: string;
  updatedAt?: unknown;
  createdAt?: unknown;
}

export interface ReadinessRecordLike {
  playerId?: string;
  ownerUid?: string;
  playerName?: string;
  date?: string;
  matchDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  sleep?: number;
  fatigue?: number;
}

export interface MatchScopedAttendanceResult {
  targetDate: string;
  confirmedIds: string[];
  maybeIds: string[];
  declinedIds: string[];
  latestStatusByKey: Map<string, string>;
  getStatusForPlayer: (player: { id?: string; ownerUid?: string; name?: string }) => string | null;
}

function normalizeYmdDate(raw: unknown): string {
  const s = String(raw || '').trim();
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(s);
  return m ? m[1] : '';
}

function extractRecordMillis(rec: { updatedAt?: unknown; createdAt?: unknown; date?: string; matchDate?: string }): number | null {
  for (const field of [rec.updatedAt, rec.createdAt]) {
    if (typeof field === 'number' && Number.isFinite(field) && field > 0) return field;
    if (field && typeof field === 'object' && 'toMillis' in field && typeof (field as { toMillis?: unknown }).toMillis === 'function') {
      const ms = (field as { toMillis: () => number }).toMillis();
      if (Number.isFinite(ms) && ms > 0) return ms;
    }
    if (field && typeof field === 'object' && 'seconds' in field && typeof (field as { seconds?: unknown }).seconds === 'number') {
      return (field as { seconds: number }).seconds * 1000;
    }
    if (typeof field === 'string' && field.trim()) {
      const parsed = Date.parse(field);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  const ymd = normalizeYmdDate(rec.date || rec.matchDate);
  if (ymd) {
    const parsed = Date.parse(`${ymd}T12:00:00Z`);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

/**
 * Strictly scopes attendance records to `targetMatchDate` so records from previous matches
 * are NEVER counted toward the upcoming match, and resolves each player's latest response
 * (e.g., if a player changed from 'جاي' to 'معتذر', they are no longer counted as confirmed).
 */
export function resolveMatchScopedAttendance(
  attendance: AttendanceRecordLike[],
  targetMatchDate: string,
  players?: Array<{ id?: string; ownerUid?: string; name?: string }>
): MatchScopedAttendanceResult {
  const targetDate = normalizeYmdDate(targetMatchDate);
  const latestStatusByKey = new Map<string, string>();
  const latestOrderByKey = new Map<string, number>();

  const rows = Array.isArray(attendance) ? attendance : [];
  rows.forEach((row, idx) => {
    if (!row) return;
    const rowDate = normalizeYmdDate(row.matchDate || row.date);
    if (targetDate) {
      // Strict match-date binding: ignore records from other dates AND undated legacy rows
      if (!rowDate || rowDate !== targetDate) return;
    }
    const status = String(row.status || '').trim();
    if (!status) return;
    const orderVal = extractRecordMillis(row) ?? idx;
    const keys = [row.playerId, row.ownerUid, row.playerName]
      .map((k) => String(k || '').trim())
      .filter(Boolean);
    for (const key of keys) {
      const prevOrder = latestOrderByKey.get(key);
      if (prevOrder === undefined || orderVal >= prevOrder) {
        latestOrderByKey.set(key, orderVal);
        latestStatusByKey.set(key, status);
      }
    }
  });

  const getStatusForPlayer = (player: { id?: string; ownerUid?: string; name?: string }): string | null => {
    for (const k of [player.id, player.ownerUid, player.name]) {
      const clean = String(k || '').trim();
      if (clean && latestStatusByKey.has(clean)) {
        return latestStatusByKey.get(clean) || null;
      }
    }
    return null;
  };

  const confirmedIds: string[] = [];
  const maybeIds: string[] = [];
  const declinedIds: string[] = [];

  if (Array.isArray(players) && players.length > 0) {
    for (const p of players) {
      const pid = String(p.id || p.ownerUid || p.name || '').trim();
      if (!pid) continue;
      const st = getStatusForPlayer(p);
      if (st === 'جاي') confirmedIds.push(pid);
      else if (st === 'محتمل' || st === 'مو أكيد') maybeIds.push(pid);
      else if (st === 'معتذر' || st === 'ما فيني') declinedIds.push(pid);
    }
  } else {
    const seenPrimary = new Set<string>();
    for (const row of rows) {
      if (!row) continue;
      const rowDate = normalizeYmdDate(row.matchDate || row.date);
      if (targetDate && (!rowDate || rowDate !== targetDate)) continue;
      const primaryKey = String(row.playerId || row.ownerUid || row.playerName || '').trim();
      if (!primaryKey || seenPrimary.has(primaryKey)) continue;
      seenPrimary.add(primaryKey);
      const st = latestStatusByKey.get(primaryKey);
      if (st === 'جاي') confirmedIds.push(primaryKey);
      else if (st === 'محتمل' || st === 'مو أكيد') maybeIds.push(primaryKey);
      else if (st === 'معتذر' || st === 'ما فيني') declinedIds.push(primaryKey);
    }
  }

  return {
    targetDate,
    confirmedIds,
    maybeIds,
    declinedIds,
    latestStatusByKey,
    getStatusForPlayer,
  };
}

/**
 * Checks whether a player has submitted a readiness check linked to the current/upcoming match
 * (matching `targetMatchDate` OR submitted within 48 hours prior to the upcoming match),
 * preventing stale readiness logs from past weeks from falsely clearing the reminder.
 */
export function findMatchScopedReadiness(
  readiness: ReadinessRecordLike[],
  player: { id?: string; ownerUid?: string; name?: string },
  targetMatchDate: string,
  nowMs: number = Date.now()
): ReadinessRecordLike | null {
  const targetDate = normalizeYmdDate(targetMatchDate);
  const pid = String(player.id || '').trim();
  const ouid = String(player.ownerUid || '').trim();
  const pname = String(player.name || '').trim();
  const rows = Array.isArray(readiness) ? readiness : [];

  const targetMs = targetDate ? Date.parse(`${targetDate}T23:59:59Z`) : null;
  const maxWindowBeforeMatchMs = 72 * 3600 * 1000; // within 3 days leading up to upcoming match
  const maxFreshMs = 48 * 3600 * 1000; // within last 48h when no match date is set

  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (!r) continue;
    const belongs =
      (pid && String(r.playerId || '') === pid) ||
      (ouid && String(r.ownerUid || '') === ouid) ||
      (pname && String(r.playerName || '') === pname);
    if (!belongs) continue;

    const rMatchDate = normalizeYmdDate(r.matchDate);
    const rDate = normalizeYmdDate(r.date);

    // 1. Explicit matchDate tag match / mismatch
    if (targetDate && rMatchDate) {
      if (rMatchDate === targetDate) return r;
      continue;
    }

    // 2. Same calendar date as upcoming match
    if (targetDate && rDate && rDate === targetDate) {
      return r;
    }

    // 3. Timestamp/date freshness check scoped to upcoming match window (never old weeks!)
    const recMs = extractRecordMillis(r);
    if (recMs === null) continue;

    if (targetMs !== null) {
      const diffToMatch = targetMs - recMs;
      // Submitted up to 72h before upcoming match (and not from after the match or prior week)
      if (diffToMatch >= 0 && diffToMatch <= maxWindowBeforeMatchMs) {
        return r;
      }
      continue;
    }

    if (Math.abs(nowMs - recMs) <= maxFreshMs) {
      return r;
    }
  }
  return null;
}

export interface MatchSessionActionLike {
  id?: string;
  date?: string;
  opponent?: string;
  pitchMode?: string;
  ourScore?: number;
  oppScore?: number;
  result?: string;
  createdBy?: string;
  participantIds?: string[];
  confirmers?: string[];
  status?: 'draft' | 'verified' | 'cancelled' | string;
  votingOpen?: boolean;
  voterUids?: string[];
  createdAt?: { toMillis?: () => number } | number;
  createdAtMs?: number;
}

export interface ReportActionLike {
  id?: string;
  playerId?: string;
  ownerUid?: string;
  playerName?: string;
  opponent?: string;
  goals?: number;
  assists?: number;
  matchSessionId?: string;
  confirmedByUids?: string[];
  confirmedBy?: string[];
  verified?: boolean;
  createdAt?: { toMillis?: () => number } | number;
  createdAtMs?: number;
}

export type HomeActionStatus = 'action_required' | 'waiting' | 'done' | 'info';

export type HomeActionKey =
  | 'pending_joins'
  | 'confirm_match'
  | 'secret_vote'
  | 'verify_report'
  | 'attend'
  | 'readiness'
  | 'report'
  | 'waiting_match'
  | 'waiting_report'
  | 'profile'
  | 'tactics';

export interface ActionNavigationTarget {
  targetTab: 'team' | 'ready' | 'live' | 'fifa' | 'tactics' | 'admin' | string;
  scrollTargetId?: string;
  recordType?: 'matchSession' | 'report' | 'joinRequest' | 'attendance' | 'readiness' | 'profile';
  recordId?: string;
  openVote?: boolean;
  selectMatchSessionId?: string;
}

export interface NextActionRecommendation {
  id: string;
  key: HomeActionKey;
  status: HomeActionStatus;
  statusLabel: string;
  priority: number;
  tag: string;
  title: string;
  desc: string;
  btnText: string;
  targetTab: 'team' | 'ready' | 'live' | 'fifa' | 'tactics';
  scrollTargetId?: string;
  recordType?: 'matchSession' | 'report' | 'joinRequest' | 'attendance' | 'readiness' | 'profile';
  recordId?: string;
  openVote?: boolean;
  selectMatchSessionId?: string;
  progressText?: string;
  waShareText?: string;
}

export interface HomeActionPlan {
  primary: NextActionRecommendation;
  secondary: NextActionRecommendation[];
  actionableCount: number;
  waitingCount: number;
  allItems: NextActionRecommendation[];
}

export interface NextActionInput {
  user: { id?: string; ownerUid?: string; name?: string; photoData?: string; photo?: string; seasonGoal?: string };
  isCaptain: boolean;
  pendingPlayersCount: number;
  targetMatchDate: string;
  attendance: AttendanceRecordLike[];
  readiness: ReadinessRecordLike[];
  reportsCountForUser: number;
  matchSessions?: MatchSessionActionLike[];
  reports?: ReportActionLike[];
  teamName?: string;
  nowMs?: number;
}

function getActionStatusLabel(status: HomeActionStatus, lang: AppLang): string {
  const en = lang === 'en';
  if (status === 'action_required') return en ? 'Action needed' : 'مطلوب منك';
  if (status === 'waiting') return en ? 'Waiting on others' : 'بانتظار الآخرين';
  if (status === 'done') return en ? 'Completed' : 'مكتمل';
  return en ? 'Info' : 'معلومة';
}

function getUserIdentitySet(user: { id?: string; ownerUid?: string }): Set<string> {
  const set = new Set<string>();
  const id = String(user.id || '').trim();
  const ouid = String(user.ownerUid || '').trim();
  if (id) set.add(id);
  if (ouid) set.add(ouid);
  return set;
}

function listIncludesUser(list: unknown, userIds: Set<string>): boolean {
  if (!Array.isArray(list) || userIds.size === 0) return false;
  return list.some((entry) => userIds.has(String(entry || '').trim()));
}

function extractRecordRecencyMs(rec: {
  createdAt?: { toMillis?: () => number } | number;
  createdAtMs?: number;
  date?: string;
}): number {
  const ts = rec.createdAt;
  if (ts && typeof ts === 'object' && typeof ts.toMillis === 'function') {
    const ms = Number(ts.toMillis());
    if (Number.isFinite(ms) && ms > 0) return ms;
  }
  if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) return ts;
  const createdMs = Number(rec.createdAtMs || 0);
  if (Number.isFinite(createdMs) && createdMs > 0) return createdMs;
  if (rec.date) {
    const parsed = Date.parse(`${String(rec.date).trim()}T12:00:00Z`);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function getReportConfirmers(r: ReportActionLike): string[] {
  if (Array.isArray(r.confirmedByUids)) return r.confirmedByUids.map((x) => String(x || '').trim()).filter(Boolean);
  if (Array.isArray(r.confirmedBy)) return r.confirmedBy.map((x) => String(x || '').trim()).filter(Boolean);
  return [];
}

function isReportOwnedByUser(r: ReportActionLike, userIds: Set<string>): boolean {
  const pid = String(r.playerId || '').trim();
  const ouid = String(r.ownerUid || '').trim();
  return (Boolean(pid) && userIds.has(pid)) || (Boolean(ouid) && userIds.has(ouid));
}

/**
 * Checks whether the current user has already submitted a performance report
 * for a specific verified match session (supports both exact `matchSessionId` links
 * and legacy unlinked reports matching the same opponent on/after the match date).
 */
export function hasUserReportedForMatchSession(
  reports: ReportActionLike[],
  session: MatchSessionActionLike,
  user: { id?: string; ownerUid?: string }
): boolean {
  const userIds = getUserIdentitySet(user);
  if (userIds.size === 0) return false;
  const sid = String(session.id || '').trim();
  const sessOpp = String(session.opponent || '').trim().toLowerCase();
  const sessDayMs = session.date ? Date.parse(`${String(session.date).trim()}T00:00:00Z`) : NaN;

  for (const r of reports || []) {
    if (!r || !isReportOwnedByUser(r, userIds)) continue;
    const repSid = String(r.matchSessionId || '').trim();
    if (sid && repSid && repSid === sid) return true;
    // Legacy compatibility: report submitted without matchSessionId for the same opponent on/after match date
    if (!repSid && sessOpp && String(r.opponent || '').trim().toLowerCase() === sessOpp) {
      const repMs = extractRecordRecencyMs(r);
      if (!Number.isFinite(sessDayMs) || repMs === 0 || repMs >= sessDayMs - 12 * 3600000) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Unified Home Action Plan engine: returns the single focal priority action PLUS
 * a bounded list of up to 3 secondary actions (actionable tasks + waiting states),
 * strictly computed from real team/match/report/attendance/readiness state.
 */
export function computeHomeActionPlan(
  input: NextActionInput,
  lang: AppLang = 'ar'
): HomeActionPlan {
  const en = lang === 'en';
  const userIds = getUserIdentitySet(input.user);
  const scopedAtt = resolveMatchScopedAttendance(input.attendance, input.targetMatchDate);
  const myAttendStatus = scopedAtt.getStatusForPlayer(input.user);
  const myReadiness = findMatchScopedReadiness(
    input.readiness,
    input.user,
    input.targetMatchDate,
    input.nowMs
  );
  const hasPhotoOrGoal = Boolean(
    (input.user.photoData && input.user.photoData.length > 20) ||
      (input.user.photo && input.user.photo.length > 20) ||
      (input.user.seasonGoal && input.user.seasonGoal.trim().length > 2)
  );

  const sessions = [...(input.matchSessions || [])]
    .filter((s) => s && String(s.id || '').trim() && s.status !== 'cancelled')
    .map((s, idx) => ({ s, idx, recency: extractRecordRecencyMs(s) }))
    .sort((a, b) => (b.recency !== a.recency ? b.recency - a.recency : b.idx - a.idx))
    .map((x) => x.s);

  const reports = [...(input.reports || [])]
    .filter((r) => Boolean(r))
    .map((r, idx) => ({ r, idx, recency: extractRecordRecencyMs(r) }))
    .sort((a, b) => (b.recency !== a.recency ? b.recency - a.recency : b.idx - a.idx))
    .map((x) => x.r);

  const teamLabel = String(input.teamName || '').trim() || (en ? 'MAYDAN 6v6' : 'فريق السداسي');
  const actionable: NextActionRecommendation[] = [];
  const waiting: NextActionRecommendation[] = [];

  // 1. Captain Pending Join Requests (Captain ONLY)
  if (input.isCaptain && input.pendingPlayersCount > 0) {
    actionable.push({
      id: `pending_joins_${input.pendingPlayersCount}`,
      key: 'pending_joins',
      status: 'action_required',
      statusLabel: getActionStatusLabel('action_required', lang),
      priority: 10,
      tag: en ? 'Captain Action • Required Now' : 'إجراء الكابتن • مطلوب الآن',
      title: en
        ? `Review ${input.pendingPlayersCount} pending join request(s)`
        : `راجع ${input.pendingPlayersCount} طلب انضمام معلّق`,
      desc: en
        ? 'Teammates are waiting for your approval to join the squad roster and upcoming match.'
        : 'أصدقاؤك ينتظرون موافقتك للانضمام لقائمة الفريق والمباراة القادمة.',
      btnText: en ? '🤝 Review Requests' : '🤝 مراجعة الطلبات',
      targetTab: 'team',
      scrollTargetId: 'teamPendingRequestsBox',
      recordType: 'joinRequest',
    });
  }

  // 2. Match Confirmation (3-confirmation Draft -> Verified rule)
  for (const sess of sessions) {
    if (sess.status !== 'draft') continue;
    const sid = String(sess.id || '').trim();
    const isParticipant = listIncludesUser(sess.participantIds, userIds);
    if (!isParticipant) continue;
    const confirmersCount = Array.isArray(sess.confirmers) ? sess.confirmers.length : 0;
    const alreadyConfirmed = listIncludesUser(sess.confirmers, userIds);
    const opp = String(sess.opponent || (en ? 'Opponent' : 'الخصم'));
    const scoreTxt = `${Number(sess.ourScore || 0)}-${Number(sess.oppScore || 0)}`;
    const remaining = Math.max(0, 3 - confirmersCount);

    if (!alreadyConfirmed) {
      actionable.push({
        id: `confirm_match:${sid}`,
        key: 'confirm_match',
        status: 'action_required',
        statusLabel: getActionStatusLabel('action_required', lang),
        priority: 20,
        tag: en ? 'Match Verification' : 'توثيق مباراة',
        title: en ? `Verify match vs ${opp} (${scoreTxt})` : `أكّد صحة مباراة ${opp} (${scoreTxt})`,
        desc: en
          ? `Recorded on ${sess.date || 'recent match'} • Needs ${remaining} more teammate confirmation(s) to become official & open secret voting.`
          : `مباراة ${sess.date || ''} • متبقي ${remaining === 1 ? 'تأكيد واحد' : `${remaining} تأكيدات`} لاعتماد النتيجة وفتح التصويت السري.`,
        btnText: en ? `✅ Confirm Match (${confirmersCount}/3)` : `✅ تأكيد المباراة (${confirmersCount}/3)`,
        targetTab: 'live',
        scrollTargetId: 'votingHubMount',
        recordType: 'matchSession',
        recordId: sid,
        progressText: `${confirmersCount}/3`,
      });
      break; // Surface the most urgent unconfirmed draft match
    } else if (remaining > 0 && waiting.length === 0) {
      const waText = en
        ? `⚽ ${teamLabel}: Match vs ${opp} (${scoreTxt}) has ${confirmersCount}/3 confirmations. ${remaining} more participant(s) needed to verify and unlock secret voting!`
        : `⚽ ${teamLabel}: مباراة ضد ${opp} (${scoreTxt}) وصلت ${confirmersCount}/3 تأكيدات — نحتاج تأكيد ${remaining === 1 ? 'لاعب واحد' : `${remaining} لاعبين`} من المشاركين لاعتمادها وفتح التصويت السري!`;
      waiting.push({
        id: `waiting_match:${sid}`,
        key: 'waiting_match',
        status: 'waiting',
        statusLabel: getActionStatusLabel('waiting', lang),
        priority: 80,
        tag: en ? 'Awaiting Squad' : 'بانتظار الزملاء',
        title: en ? `Match vs ${opp} awaiting verification (${confirmersCount}/3)` : `مباراة ${opp} بانتظار توثيق الزملاء (${confirmersCount}/3)`,
        desc: en
          ? `You already confirmed ✓ • Waiting on ${remaining} more teammate(s) before secret voting opens.`
          : `أنت أكّدت ✓ • بانتظار ${remaining === 1 ? 'زميل واحد' : `${remaining} زملاء`} لاكتمال التوثيق وفتح التصويت السري.`,
        btnText: en ? '👀 View Match' : '👀 عرض الجلسة',
        targetTab: 'live',
        scrollTargetId: 'votingHubMount',
        recordType: 'matchSession',
        recordId: sid,
        progressText: `${confirmersCount}/3`,
        waShareText: waText,
      });
    }
  }

  // 3. Open Secret Voting (Verified + votingOpen + eligible participant + hasn't voted + at least 1 other teammate)
  for (const sess of sessions) {
    if (sess.status !== 'verified' || !sess.votingOpen) continue;
    const sid = String(sess.id || '').trim();
    const participants = Array.isArray(sess.participantIds) ? sess.participantIds.map(String) : [];
    const isParticipant = listIncludesUser(participants, userIds);
    if (!isParticipant) continue;
    const hasTeammates = participants.some((pid) => !userIds.has(pid));
    if (!hasTeammates) continue;
    const alreadyVoted = listIncludesUser(sess.voterUids, userIds);
    if (alreadyVoted) continue;

    const opp = String(sess.opponent || (en ? 'Opponent' : 'الخصم'));
    const votedCount = Array.isArray(sess.voterUids) ? sess.voterUids.length : 0;
    actionable.push({
      id: `secret_vote:${sid}`,
      key: 'secret_vote',
      status: 'action_required',
      statusLabel: getActionStatusLabel('action_required', lang),
      priority: 30,
      tag: en ? 'Secret Vote Open • 20 Seconds' : 'التصويت السري مفتوح • 20 ثانية',
      title: en ? `Vote secretly for match vs ${opp}` : `صوّت سرياً لمباراة ${opp}`,
      desc: en
        ? `Turnout: ${votedCount}/${participants.length} • Your ballot stays strictly private (results unlock at 50% quorum with Trimmed Mean).`
        : `المشاركة الحالية: ${votedCount}/${participants.length} • تصويتك سري تماماً ولا تظهر النتائج قبل 50% مشاركة.`,
      btnText: en ? '🗳️ Start Secret Vote' : '🗳️ ابدأ التصويت السري',
      targetTab: 'live',
      scrollTargetId: 'votingHubMount',
      recordType: 'matchSession',
      recordId: sid,
      openVote: true,
      progressText: `${votedCount}/${participants.length}`,
    });
    break;
  }

  // 4. Pending Teammate Performance Reports Awaiting Peer Verification
  const pendingTeammateReports = reports.filter((r) => {
    if (!r || !r.id || r.verified === true) return false;
    if (isReportOwnedByUser(r, userIds)) return false;
    const confirmers = getReportConfirmers(r);
    if (confirmers.some((cid) => userIds.has(cid))) return false;
    return true;
  });

  if (pendingTeammateReports.length > 0) {
    const rep = pendingTeammateReports[0];
    const rid = String(rep.id || '');
    const pName = String(rep.playerName || (en ? 'Teammate' : 'زميلك'));
    const opp = String(rep.opponent || (en ? 'Opponent' : 'خصم'));
    const extraCount = pendingTeammateReports.length - 1;
    actionable.push({
      id: `verify_report:${rid}`,
      key: 'verify_report',
      status: 'action_required',
      statusLabel: getActionStatusLabel('action_required', lang),
      priority: 40,
      tag: en ? 'Peer Verification • Unlocks Rating' : 'توثيق تقرير زميل • يعتمد التقييم',
      title: en ? `Verify ${pName}'s match report vs ${opp}` : `وثّق تقرير ${pName} ضد ${opp}`,
      desc:
        extraCount > 0
          ? en
            ? `${Number(rep.goals || 0)}G · ${Number(rep.assists || 0)}A (+${extraCount} more pending report(s)). Unverified reports never count toward OVR/XP.`
            : `⚽ ${Number(rep.goals || 0)} أهداف • 👟 ${Number(rep.assists || 0)} تمريرات (+${extraCount} تقارير أخرى معلّقة). التقارير غير الموثّقة لا تُحتسب.`
          : en
            ? `${Number(rep.goals || 0)}G · ${Number(rep.assists || 0)}A — Confirming verifies this report for rating & evolution.`
            : `⚽ ${Number(rep.goals || 0)} أهداف • 👟 ${Number(rep.assists || 0)} تمريرات — تأكيدك يعتمد التقرير في التقييم والتطور.`,
      btnText: en ? '👍 Review & Verify' : '👍 مراجعة وتوثيق',
      targetTab: 'live',
      scrollTargetId: 'teamReportsFeed',
      recordType: 'report',
      recordId: rid,
    });
  }

  // 5. Upcoming Match Attendance RSVP
  if (!myAttendStatus) {
    actionable.push({
      id: `attend:${input.targetMatchDate || 'upcoming'}`,
      key: 'attend',
      status: 'action_required',
      statusLabel: getActionStatusLabel('action_required', lang),
      priority: 50,
      tag: en ? 'Pre-Match • One Tap' : 'قبل المباراة • لمسة واحدة',
      title: en ? 'Confirm your attendance for the next match' : 'أكّد حضورك للمباراة القادمة',
      desc: input.targetMatchDate
        ? en
          ? `Match on ${input.targetMatchDate} is waiting for your RSVP (Going / Maybe / Out) to finalize lineup & pitch split.`
          : `مباراة ${input.targetMatchDate} بانتظار ردّك (جاي / محتمل / معتذر) لاكتمال التشكيلة والقطّة.`
        : en
          ? 'Set your status in one tap to complete the 6v6 squad.'
          : 'حدّد موقفك بلمسة واحدة لتكتمل تشكيلة السداسي.',
      btnText: en ? '✅ Confirm Attendance' : '✅ تأكيد الحضور',
      targetTab: 'team',
      scrollTargetId: 'teamQuickAttendRow',
      recordType: 'attendance',
    });
  }

  // 6. Physical Readiness for Upcoming Match
  if (!myReadiness) {
    actionable.push({
      id: `readiness:${input.targetMatchDate || 'upcoming'}`,
      key: 'readiness',
      status: 'action_required',
      statusLabel: getActionStatusLabel('action_required', lang),
      priority: 60,
      tag: en ? 'Pre-Match • 30 Seconds' : 'الجاهزية البدنية • 30 ثانية',
      title: en ? 'Log your physical readiness for the next match' : 'سجّل جاهزيتك البدنية للمباراة القادمة',
      desc: en
        ? 'Enter sleep and muscle soreness scores to help the captain balance a safe squad split.'
        : 'أدخل مؤشر النوم والراحة العضلية لمساعدة الكابتن في تقسيمة متوازنة وآمنة.',
      btnText: en ? '🚦 Log Readiness' : '🚦 سجّل جاهزيتك',
      targetTab: 'ready',
      scrollTargetId: 'readinessForm',
      recordType: 'readiness',
    });
  }

  // 7. Submit Own Match Report for Relevant Verified Match (NOT global reportsCountForUser === 0 when matchSessions exist!)
  const myVerifiedSessions = sessions.filter(
    (s) => s.status === 'verified' && listIncludesUser(s.participantIds, userIds)
  );
  if (myVerifiedSessions.length > 0) {
    const latestRelevantSession = myVerifiedSessions[0];
    const alreadyReported = hasUserReportedForMatchSession(reports, latestRelevantSession, input.user);
    if (!alreadyReported) {
      const sid = String(latestRelevantSession.id || '').trim();
      const opp = String(latestRelevantSession.opponent || (en ? 'Opponent' : 'الخصم'));
      actionable.push({
        id: `report:${sid}`,
        key: 'report',
        status: 'action_required',
        statusLabel: getActionStatusLabel('action_required', lang),
        priority: 70,
        tag: en ? 'Post-Match • Official Report' : 'بعد المباراة • تقرير رسمي',
        title: en ? `Submit your match report vs ${opp}` : `سجّل تقرير أدائك لمباراة ${opp}`,
        desc: en
          ? `Match on ${latestRelevantSession.date || 'recent match'} is verified — log your stats linked to this session to unlock XP & evolution.`
          : `مباراة ${latestRelevantSession.date || ''} موثّقة — أرسل أرقامك مرتبطة بهذه الجلسة لاحتساب التقييم ونقاط التطور XP.`,
        btnText: en ? '⚽ Submit Match Report' : '⚽ سجّل تقرير المباراة',
        targetTab: 'live',
        scrollTargetId: 'reportForm',
        recordType: 'matchSession',
        recordId: sid,
        selectMatchSessionId: sid,
      });
    }
  } else {
    const derivedMyReportsCount =
      input.reports !== undefined
        ? reports.filter((r) => isReportOwnedByUser(r, userIds)).length
        : input.reportsCountForUser;
    if (derivedMyReportsCount === 0) {
      actionable.push({
        id: 'report:first',
        key: 'report',
        status: 'action_required',
        statusLabel: getActionStatusLabel('action_required', lang),
        priority: 70,
        tag: en ? 'Card Growth • 2 Minutes' : 'تطوير البطاقة • دقيقتان',
        title: en ? 'Log your last match performance' : 'وثّق أداءك في آخر مباراة',
        desc: en
          ? 'Record goals and assists in the 2-minute report to boost your rating and XP.'
          : 'سجّل أهدافك وتمريراتك في تقرير الدقيقتين لرفع تقييمك وXP.',
        btnText: en ? '⚽ Open Match Report' : '⚽ افتح تقرير المباراة',
        targetTab: 'live',
        scrollTargetId: 'reportForm',
      });
    }
  }

  // 8. Own Pending Unverified Report (Waiting on teammates)
  const myPendingReport = reports.find((r) => r && r.id && isReportOwnedByUser(r, userIds) && r.verified !== true);
  if (myPendingReport) {
    const rid = String(myPendingReport.id || '');
    const opp = String(myPendingReport.opponent || (en ? 'Opponent' : 'خصم'));
    const waText = en
      ? `📰 ${teamLabel}: I logged my match report vs ${opp} — could one teammate confirm it in MAYDAN 6v6?`
      : `📰 ${teamLabel}: أرسلت تقرير أدائي ضد ${opp} في ميدان 6v6 — أحتاج توثيق زميل واحد لاعتماده!`;
    waiting.push({
      id: `waiting_report:${rid}`,
      key: 'waiting_report',
      status: 'waiting',
      statusLabel: getActionStatusLabel('waiting', lang),
      priority: 85,
      tag: en ? 'Awaiting Peer Confirmation' : 'بانتظار توثيق زميل',
      title: en ? `Your report vs ${opp} awaits verification` : `تقريرك ضد ${opp} بانتظار توثيق زميل`,
      desc: en
        ? 'Once one teammate confirms your report, it counts toward your career stats and XP evolution.'
        : 'فور تأكيد زميل واحد لتقريرك، يُعتمد تلقائياً في إحصائيات المسيرة ونقاط التطور.',
      btnText: en ? '📰 View Report' : '📰 عرض التقرير',
      targetTab: 'live',
      scrollTargetId: 'teamReportsFeed',
      recordType: 'report',
      recordId: rid,
      waShareText: waText,
    });
  }

  // 9. Optional Profile Completion
  const profileItem: NextActionRecommendation | null = !hasPhotoOrGoal
    ? {
        id: 'profile:complete',
        key: 'profile',
        status: 'info',
        statusLabel: getActionStatusLabel('info', lang),
        priority: 90,
        tag: en ? 'Royal Touch • Optional' : 'لمستك الملكية • اختياري',
        title: en ? 'Complete your Royal Card (photo or season goal)' : 'أكمل بطاقتك الملكية (صورة أو هدف الموسم)',
        desc: en
          ? 'Blend your photo into the Royal Gold Shield or set your personal season goal.'
          : 'ادمج صورتك داخل درع ميدان الذهبي أو اكتب هدفك الشخصي للموسم.',
        btnText: en ? '🛡️ Customize My Card' : '🛡️ تخصيص بطاقتي',
        targetTab: 'fifa',
        scrollTargetId: 'pfGoal',
        recordType: 'profile',
      }
    : null;

  const displayAtt = myAttendStatus ? translateAttendStatus(myAttendStatus, lang) : '';
  const allDoneItem: NextActionRecommendation = {
    id: 'tactics:ready',
    key: 'tactics',
    status: 'done',
    statusLabel: getActionStatusLabel('done', lang),
    priority: 100,
    tag: en ? '100% Match Ready' : 'جاهز 100% للميدان',
    title: en ? 'All set! Review the squad game plan' : 'كل أمورك جاهزة! راجع خطة الفريق',
    desc: en
      ? `Your next match RSVP: (${displayAtt || 'Confirmed'}) • Preview your 6v6 tactical role before kickoff.`
      : `حالتك للمباراة القادمة: (${displayAtt || 'مؤكّد'}) • استعرض تمركزك في تكتيك 6 ضد 6 قبل الصافرة.`,
    btnText: en ? '📋 View Tactics' : '📋 استعراض التكتيك',
    targetTab: 'tactics',
  };

  actionable.sort((a, b) => a.priority - b.priority);
  waiting.sort((a, b) => a.priority - b.priority);

  let primary: NextActionRecommendation;
  let remainingPool: NextActionRecommendation[];
  if (actionable.length > 0) {
    primary = actionable[0];
    remainingPool = [...actionable.slice(1), ...waiting];
  } else if (profileItem) {
    primary = profileItem;
    remainingPool = [...waiting];
  } else {
    primary = allDoneItem;
    remainingPool = [...waiting];
  }

  // Deduplicate secondary items and cap to 3 to keep Home clean and uncluttered
  const seen = new Set<string>([primary.id]);
  const secondary: NextActionRecommendation[] = [];
  for (const item of remainingPool) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    secondary.push(item);
    if (secondary.length >= 3) break;
  }

  const allItems = [primary, ...secondary];
  return {
    primary,
    secondary,
    actionableCount: actionable.length,
    waitingCount: waiting.length,
    allItems,
  };
}

/**
 * Single authoritative "What do I need to do now?" engine shared by Home Command Center
 * (#tab-team) and Profile (#tab-fifa), strictly bound to the upcoming match date.
 */
export function computeNextActionState(
  input: NextActionInput,
  lang: AppLang = 'ar'
): NextActionRecommendation {
  return computeHomeActionPlan(input, lang).primary;
}

export function buildWhatsAppReminder(
  input: {
    teamName: string;
    matchTitle: string;
    matchDate: string;
    matchTime: string;
    venue: string;
    players: Array<{ id: string; name: string; availableStatus?: string }>;
    attendance: Array<{ playerId?: string; ownerUid?: string; playerName?: string; date?: string; matchDate?: string; status?: string }>;
  },
  lang: AppLang = 'ar'
): WhatsAppReminderResult {
  const en = lang === 'en';
  const targetDate = String(input.matchDate || '').trim();
  const scoped = resolveMatchScopedAttendance(input.attendance || [], targetDate, input.players);
  const latestByPlayer = scoped.latestStatusByKey;

  const confirmedNames: string[] = [];
  const declinedNames: string[] = [];
  const unrespondedNames: string[] = [];

  for (const p of input.players || []) {
    const status = latestByPlayer.get(p.id) || latestByPlayer.get(p.name) || '';
    if (status === 'جاي') {
      confirmedNames.push(p.name);
    } else if (status === 'ما فيني' || status === 'معتذر') {
      declinedNames.push(p.name);
    } else if (p.availableStatus !== 'unavailable') {
      unrespondedNames.push(p.name);
    }
  }

  const sep = en ? ', ' : '، ';
  const lines: string[] = en
    ? [
        `⚽ *Attendance Reminder — ${input.teamName || '6v6 Squad'}*`,
        `📅 ${input.matchTitle || '6v6 Match'} (${targetDate || 'Upcoming'} at ${input.matchTime || '20:00'})`,
      ]
    : [
        `⚽ *تذكير حضور — ${input.teamName || 'فريق السداسي'}*`,
        `📅 ${input.matchTitle || 'مباراة السداسي'} (${targetDate || 'القادمة'} الساعة ${input.matchTime || '20:00'})`,
      ];
  if (input.venue) lines.push(en ? `🏟️ Pitch: ${input.venue}` : `🏟️ الملعب: ${input.venue}`);
  lines.push(
    en
      ? `✅ Confirmed so far (${confirmedNames.length}): ${confirmedNames.length ? confirmedNames.join(sep) : 'None yet'}`
      : `✅ المؤكّدون حتى الآن (${confirmedNames.length}): ${confirmedNames.length ? confirmedNames.join(sep) : 'لا يوجد بعد'}`
  );
  if (unrespondedNames.length > 0) {
    lines.push(
      en
        ? `⏳ Awaiting RSVP (${unrespondedNames.length}): ${unrespondedNames.join(sep)}`
        : `⏳ بانتظار تأكيدكم يا شباب (${unrespondedNames.length}): ${unrespondedNames.join(sep)}`
    );
    lines.push(
      en
        ? 'Please tap Going, Maybe, or Out in the app to lock the squad count and pitch split.'
        : 'يرجى الضغط على «جاي» أو «محتمل» أو «معتذر» في التطبيق لتأكيد العدد وقَطّة الملعب.'
    );
  } else {
    lines.push(
      en
        ? '🎉 Awesome! All available players have responded.'
        : '🎉 رائع! جميع اللاعبين المتاحين ردّوا على الحضور.'
    );
  }

  const messageText = lines.join('\n');
  return {
    confirmedNames,
    declinedNames,
    unrespondedNames,
    messageText,
    waUrl: `https://wa.me/?text=${encodeURIComponent(messageText)}`,
  };
}

function escapeIcsText(text: string): string {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsLocalDateTime(dateStr: string, timeStr: string, addMinutes = 0): string {
  const mDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  const mTime = /^(\d{2}):(\d{2})$/.exec(String(timeStr || '').trim());
  const y = mDate ? Number(mDate[1]) : 2026;
  const mo = mDate ? Number(mDate[2]) : 11;
  const d = mDate ? Number(mDate[3]) : 25;
  const h = mTime ? Number(mTime[1]) : 20;
  const mi = mTime ? Number(mTime[2]) : 0;

  const dt = new Date(Date.UTC(y, mo - 1, d, h, mi + addMinutes, 0));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}00`;
}

export function generateMatchIcs(
  input: {
    title: string;
    teamName: string;
    matchDate: string;
    matchTime: string;
    durationMinutes?: number;
    venue?: string;
    description?: string;
  },
  lang: AppLang = 'ar'
): string {
  const en = lang === 'en';
  const dur = Math.max(30, Math.min(240, Number(input.durationMinutes || 60)));
  const dtStart = formatIcsLocalDateTime(input.matchDate, input.matchTime, 0);
  const dtEnd = formatIcsLocalDateTime(input.matchDate, input.matchTime, dur);
  const uid = `maydan6v6-${dtStart}@maydan.local`;
  const summary = escapeIcsText(
    `${input.title || (en ? '6v6 Match' : 'مباراة سداسي')} — ${input.teamName || (en ? 'MAYDAN 6v6' : 'ميدان 6v6')}`
  );
  const location = escapeIcsText(input.venue || (en ? '6v6 Pitch' : 'ملعب السداسي'));
  const desc = escapeIcsText(
    input.description || (en ? '6v6 squad match via MAYDAN 6v6' : 'مباراة فريق السداسي (6v6) عبر تطبيق ميدان 6v6')
  );

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//Maydan 6v6//Match Calendar//${en ? 'EN' : 'AR'}`,
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStart}Z`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export type NotificationCategory =
  | 'join'
  | 'match'
  | 'match_confirm'
  | 'secret_vote'
  | 'report_verify'
  | 'fatigue'
  | 'award';

export interface NotificationItem {
  id: string;
  kind: 'task' | 'info';
  status: HomeActionStatus;
  statusLabel: string;
  category: NotificationCategory;
  icon: string;
  title: string;
  body: string;
  targetTab: string;
  unread: boolean;
  scrollTargetId?: string;
  recordType?: 'matchSession' | 'report' | 'joinRequest' | 'attendance' | 'readiness' | 'profile';
  recordId?: string;
  openVote?: boolean;
  waShareText?: string;
}

export function buildNotifications(
  input: {
    isCaptain: boolean;
    currentUserId: string;
    currentUserOwnerUid?: string;
    pendingPlayersCount: number;
    pitchSession?: Partial<PitchSessionData> | null;
    hasUserRepliedAttendance: boolean;
    fatigueByPlayer: Array<{ playerId: string; playerName: string; signal: FatigueResult }>;
    userLevel: number;
    userXp: number;
    readIds: string[];
    matchSessions?: MatchSessionActionLike[];
    reports?: ReportActionLike[];
    teamName?: string;
  },
  lang: AppLang = 'ar'
): { items: NotificationItem[]; unreadCount: number; pendingTaskCount: number; badgeCount: number } {
  const en = lang === 'en';
  const readSet = new Set(input.readIds || []);
  const userIds = getUserIdentitySet({ id: input.currentUserId, ownerUid: input.currentUserOwnerUid });
  const items: NotificationItem[] = [];
  const seenIds = new Set<string>();
  const pushUnique = (item: NotificationItem) => {
    if (seenIds.has(item.id)) return;
    seenIds.add(item.id);
    items.push(item);
  };

  // ==================== ACTIONABLE PENDING TASKS (never dismissed by reading) ====================

  // 1. Pending Join Requests (CAPTAIN ONLY)
  if (input.isCaptain && input.pendingPlayersCount > 0) {
    const id = `join_pending_${input.pendingPlayersCount}`;
    pushUnique({
      id,
      kind: 'task',
      status: 'action_required',
      statusLabel: getActionStatusLabel('action_required', lang),
      category: 'join',
      icon: '🤝',
      title: en
        ? `${input.pendingPlayersCount} pending join request(s)`
        : `لديك ${input.pendingPlayersCount} طلب انضمام معلّق`,
      body: en
        ? 'Review new requests and approve or decline directly from the squad hub.'
        : 'راجع الطلبات الجديدة واقبل أو ارفض مباشرة من قائمة الفريق.',
      targetTab: 'team',
      scrollTargetId: 'teamPendingRequestsBox',
      recordType: 'joinRequest',
      unread: !readSet.has(id),
    });
  }

  const sessions = [...(input.matchSessions || [])]
    .filter((s) => s && String(s.id || '').trim() && s.status !== 'cancelled')
    .map((s, idx) => ({ s, idx, recency: extractRecordRecencyMs(s) }))
    .sort((a, b) => (b.recency !== a.recency ? b.recency - a.recency : b.idx - a.idx))
    .map((x) => x.s);

  const reports = [...(input.reports || [])]
    .filter((r) => Boolean(r))
    .map((r, idx) => ({ r, idx, recency: extractRecordRecencyMs(r) }))
    .sort((a, b) => (b.recency !== a.recency ? b.recency - a.recency : b.idx - a.idx))
    .map((x) => x.r);

  // 2. Match Verification Tasks (eligible participants who haven't confirmed yet)
  for (const sess of sessions.slice(0, 6)) {
    if (sess.status !== 'draft') continue;
    const sid = String(sess.id || '').trim();
    if (!listIncludesUser(sess.participantIds, userIds)) continue;
    const confirmCount = Array.isArray(sess.confirmers) ? sess.confirmers.length : 0;
    const remaining = Math.max(0, 3 - confirmCount);
    const opp = String(sess.opponent || (en ? 'Opponent' : 'الخصم'));
    const scoreTxt = `${Number(sess.ourScore || 0)}-${Number(sess.oppScore || 0)}`;
    if (!listIncludesUser(sess.confirmers, userIds)) {
      const id = `task_confirm_match_${sid}`;
      pushUnique({
        id,
        kind: 'task',
        status: 'action_required',
        statusLabel: getActionStatusLabel('action_required', lang),
        category: 'match_confirm',
        icon: '🛡️',
        title: en ? `Confirm match vs ${opp} (${confirmCount}/3)` : `أكّد مباراة ${opp} (${confirmCount}/3)`,
        body: en
          ? `Result ${scoreTxt} • ${remaining} more teammate confirmation(s) needed to verify.`
          : `النتيجة ${scoreTxt} • متبقي ${remaining === 1 ? 'تأكيد واحد' : `${remaining} تأكيدات`} لاعتمادها رسمياً.`,
        targetTab: 'live',
        scrollTargetId: 'votingHubMount',
        recordType: 'matchSession',
        recordId: sid,
        unread: !readSet.has(id),
      });
    } else if (remaining > 0) {
      const id = `info_wait_match_${sid}_${confirmCount}`;
      const teamLabel = String(input.teamName || '').trim() || (en ? 'MAYDAN 6v6' : 'فريق السداسي');
      pushUnique({
        id,
        kind: 'info',
        status: 'waiting',
        statusLabel: getActionStatusLabel('waiting', lang),
        category: 'match_confirm',
        icon: '⏳',
        title: en ? `Match vs ${opp} waiting (${confirmCount}/3)` : `مباراة ${opp} بانتظار التوثيق (${confirmCount}/3)`,
        body: en
          ? `You confirmed ✓ • Awaiting ${remaining} more participant(s).`
          : `أنت أكّدت ✓ • بانتظار ${remaining === 1 ? 'مشارك واحد' : `${remaining} مشاركين`}.`,
        targetTab: 'live',
        scrollTargetId: 'votingHubMount',
        recordType: 'matchSession',
        recordId: sid,
        waShareText: en
          ? `⚽ ${teamLabel}: Match vs ${opp} (${scoreTxt}) is at ${confirmCount}/3 confirmations. Please confirm in MAYDAN 6v6!`
          : `⚽ ${teamLabel}: مباراة ${opp} (${scoreTxt}) وصلت ${confirmCount}/3 تأكيدات — نحتاج تأكيدكم في ميدان 6v6!`,
        unread: !readSet.has(id),
      });
    }
  }

  // 3. Open Secret Voting Tasks (verified + votingOpen + eligible participant + not yet voted)
  for (const sess of sessions.slice(0, 6)) {
    if (sess.status !== 'verified' || !sess.votingOpen) continue;
    const sid = String(sess.id || '').trim();
    const participants = Array.isArray(sess.participantIds) ? sess.participantIds.map(String) : [];
    if (!listIncludesUser(participants, userIds)) continue;
    if (!participants.some((pid) => !userIds.has(pid))) continue;
    if (listIncludesUser(sess.voterUids, userIds)) continue;

    const opp = String(sess.opponent || (en ? 'Opponent' : 'الخصم'));
    const id = `task_secret_vote_${sid}`;
    pushUnique({
      id,
      kind: 'task',
      status: 'action_required',
      statusLabel: getActionStatusLabel('action_required', lang),
      category: 'secret_vote',
      icon: '🗳️',
      title: en ? `Secret vote open: vs ${opp}` : `التصويت السري مفتوح: ضد ${opp}`,
      body: en
        ? 'Tap to open the 20-second private ballot directly. Individual votes stay strictly secret.'
        : 'اضغط لفتح بطاقة التصويت السري (20 ثانية) مباشرة — أصواتك تبقى سرية تماماً.',
      targetTab: 'live',
      scrollTargetId: 'votingHubMount',
      recordType: 'matchSession',
      recordId: sid,
      openVote: true,
      unread: !readSet.has(id),
    });
  }

  // 4. Pending Teammate Reports Awaiting Peer Verification (non-owner, not yet confirmed)
  let addedVerifyReports = 0;
  for (const rep of reports) {
    if (!rep || !rep.id || rep.verified === true) continue;
    if (isReportOwnedByUser(rep, userIds)) continue;
    const confirmers = getReportConfirmers(rep);
    if (confirmers.some((cid) => userIds.has(cid))) continue;
    const rid = String(rep.id);
    const pName = String(rep.playerName || (en ? 'Teammate' : 'زميلك'));
    const opp = String(rep.opponent || (en ? 'Opponent' : 'خصم'));
    const id = `task_verify_report_${rid}`;
    pushUnique({
      id,
      kind: 'task',
      status: 'action_required',
      statusLabel: getActionStatusLabel('action_required', lang),
      category: 'report_verify',
      icon: '👍',
      title: en ? `Verify ${pName}'s report vs ${opp}` : `وثّق تقرير ${pName} ضد ${opp}`,
      body: en
        ? `${Number(rep.goals || 0)}G · ${Number(rep.assists || 0)}A — Tap to jump directly to this report and confirm.`
        : `⚽ ${Number(rep.goals || 0)} أهداف • 👟 ${Number(rep.assists || 0)} تمريرات — اضغط للانتقال مباشرة للتقرير وتوثيقه.`,
      targetTab: 'live',
      scrollTargetId: 'teamReportsFeed',
      recordType: 'report',
      recordId: rid,
      unread: !readSet.has(id),
    });
    addedVerifyReports += 1;
    if (addedVerifyReports >= 3) break;
  }

  // 5. Upcoming Match Schedule & Attendance Reminder
  if (input.pitchSession && input.pitchSession.matchDate) {
    const id = `match_${input.pitchSession.matchDate}_${input.pitchSession.matchTime || '20:00'}`;
    const mTitle = input.pitchSession.title || (en ? '6v6 Match' : 'مباراة السداسي');
    const mTime = input.pitchSession.matchTime || '20:00';
    const needsReply = !input.hasUserRepliedAttendance;
    pushUnique({
      id,
      kind: needsReply ? 'task' : 'info',
      status: needsReply ? 'action_required' : 'info',
      statusLabel: getActionStatusLabel(needsReply ? 'action_required' : 'info', lang),
      category: 'match',
      icon: '📅',
      title: en ? `Upcoming match: ${mTitle}` : `مباراة قادمة: ${mTitle}`,
      body: needsReply
        ? en
          ? `${input.pitchSession.matchDate} at ${mTime} · Attendance not confirmed yet!`
          : `الموعد ${input.pitchSession.matchDate} الساعة ${mTime} · لم تؤكّد حضورك بعد!`
        : en
          ? `${input.pitchSession.matchDate} at ${mTime} · Attendance confirmed.`
          : `الموعد ${input.pitchSession.matchDate} الساعة ${mTime} · تم تسجيل حضورك.`,
      targetTab: needsReply ? 'team' : 'ready',
      scrollTargetId: needsReply ? 'teamQuickAttendRow' : undefined,
      recordType: needsReply ? 'attendance' : undefined,
      unread: !readSet.has(id),
    });
  }

  // ==================== INFORMATIONAL & PRIVACY-GATED NOTIFICATIONS ====================

  // 6. Own Pending Report Status (Info/Waiting)
  const myPendingReport = reports.find((r) => r && r.id && isReportOwnedByUser(r, userIds) && r.verified !== true);
  if (myPendingReport) {
    const rid = String(myPendingReport.id);
    const opp = String(myPendingReport.opponent || (en ? 'Opponent' : 'خصم'));
    const id = `info_own_report_pending_${rid}`;
    pushUnique({
      id,
      kind: 'info',
      status: 'waiting',
      statusLabel: getActionStatusLabel('waiting', lang),
      category: 'report_verify',
      icon: '⏳',
      title: en ? `Your report vs ${opp} awaits verification` : `تقريرك ضد ${opp} بانتظار توثيق زميل`,
      body: en
        ? 'Unverified reports stay excluded from OVR/XP until 1 teammate confirms.'
        : 'التقرير لا يُحتسب في التقييم والتطور حتى يوثّقه أحد زملائك.',
      targetTab: 'live',
      scrollTargetId: 'teamReportsFeed',
      recordType: 'report',
      recordId: rid,
      unread: !readSet.has(id),
    });
  }

  // 7. High Fatigue Alerts (STRICT PRIVACY: player sees ONLY own 🔴; Captain sees 🔴 for team/self)
  for (const entry of input.fatigueByPlayer || []) {
    if (entry.signal.level !== 'red') continue;
    const isSelf = entry.playerId === input.currentUserId || userIds.has(entry.playerId);
    if (!isSelf && !input.isCaptain) continue; // Privacy gate!
    const id = `fatigue_red_${entry.playerId}_${entry.signal.score}`;
    pushUnique({
      id,
      kind: 'info',
      status: 'info',
      statusLabel: getActionStatusLabel('info', lang),
      category: 'fatigue',
      icon: '🔴',
      title: isSelf
        ? en ? 'High Fatigue Alert (Private)' : 'تنبيه إجهاد عالٍ (خاص بك)'
        : en ? `High Fatigue: ${entry.playerName} (Captain Only)` : `إجهاد عالٍ: ${entry.playerName} (خاص بالكابتن)`,
      body: isSelf
        ? entry.signal.advice
        : en
          ? `Readiness ${entry.signal.score}/100 — consider lighter minutes or resting this player.`
          : `مؤشر الجاهزية ${entry.signal.score}/100 — يُنصح بتقليل دقائقه أو إراحته في المباراة القادمة.`,
      targetTab: 'ready',
      unread: !readSet.has(id),
    });
  }

  // 8. Awards & Progression
  if (input.userXp > 0) {
    const id = `award_lvl_${input.userLevel}`;
    pushUnique({
      id,
      kind: 'info',
      status: 'info',
      statusLabel: getActionStatusLabel('info', lang),
      category: 'award',
      icon: '🏆',
      title: en
        ? `Level ${input.userLevel} on MAYDAN Shield (${input.userXp} XP)`
        : `المستوى ${input.userLevel} في درع ميدان (${input.userXp} XP)`,
      body: en
        ? 'Keep logging match reports to level up your shield and unlock new badges.'
        : 'استمر بتسجيل تقارير المباريات لرفع مستوى درعك وفتح شارات جديدة.',
      targetTab: 'fifa',
      unread: !readSet.has(id),
    });
  }

  // Keep actionable tasks ahead of informational notices
  items.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'task' ? -1 : 1));

  const pendingTaskCount = items.filter((i) => i.kind === 'task').length;
  const unreadCount = items.filter((i) => i.unread).length;
  const badgeCount = items.filter((i) => i.kind === 'task' || i.unread).length;

  return {
    items,
    unreadCount,
    pendingTaskCount,
    badgeCount,
  };
}

export interface PreMatchMountHooks {
  getState: () => Record<string, unknown>;
  getCurrentUser: () => Record<string, unknown> | null;
  isCaptain: () => boolean;
  canManagePitch?: () => boolean;
  isFirebaseMode: () => boolean;
  persistAction: (action: string, payload: Record<string, unknown>) => Promise<unknown>;
  persistActionChecked?: (action: string, payload: Record<string, unknown>) => Promise<{ ok: boolean; data?: unknown }>;
  saveLocal: () => void;
  switchTab: (tabId: string) => void;
  navigateToAction?: (target: ActionNavigationTarget) => void | Promise<void>;
  toast: (msg: string, isErr?: boolean) => void;
  getUserProgress: (p: Record<string, unknown>) => { xp: number; lvl: number };
}

const READ_NOTIFS_KEY = 'maydan_read_notifs_v1';

class MaydanPreMatchHubUI {
  private hooks: PreMatchMountHooks | null = null;
  private bound = false;

  private loadReadNotifs(): string[] {
    try {
      const raw = localStorage.getItem(READ_NOTIFS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(String).slice(-80) : [];
    } catch {
      return [];
    }
  }

  private saveReadNotifs(ids: string[]): void {
    try {
      localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(ids.slice(-80)));
    } catch {
      // ignore storage errors
    }
  }

  mount(hooks: PreMatchMountHooks): void {
    this.hooks = hooks;
    if (!this.bound) {
      this.bound = true;
      this.bindStaticHandlers();
      if (typeof window !== 'undefined') {
        window.addEventListener(LANG_CHANGED_EVENT, () => {
          if (!this.hooks) return;
          this.render();
          this.renderNotificationsBell();
          this.syncAdminPushModalCopy();
          const modal = document.getElementById('notifModal');
          if (modal && !modal.classList.contains('hidden')) {
            this.renderNotificationsModal();
          }
        });
      }
      pushNotificationsService.subscribe(() => {
        this.syncAdminPushTriggerVisibility();
        this.renderNotificationsBell();
        const modal = document.getElementById('notifModal');
        if (modal && !modal.classList.contains('hidden')) {
          this.renderNotificationsModal();
        }
      });
    }
    this.syncAdminPushTriggerVisibility();
    this.syncAdminPushModalCopy();
    this.render();
    this.renderNotificationsBell();
  }

  private bindStaticHandlers(): void {
    // Live fatigue preview when dragging readiness sliders
    ['rd1', 'rd2', 'rd3'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', () => {
        this.renderFatigueWidget();
      });
    });

    // Save upcoming match + pitch fee settings (Organizer / Friends Mode)
    document.getElementById('pitchSessionForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.hooks) return;
      const lang = getLang();
      const en = lang === 'en';
      const canEditPitch = this.hooks.canManagePitch ? this.hooks.canManagePitch() : this.hooks.isCaptain();
      if (!canEditPitch) {
        this.hooks.toast(
          en
            ? 'Only the team creator and organizers can edit match schedule & pitch split'
            : 'تعديل موعد المباراة والقَطّة متاح لمنشئ الفريق والمنظّمين فقط',
          true
        );
        return;
      }
      const st = this.hooks.getState();
      const settings = (st.settings || {}) as Record<string, unknown>;
      const title =
        (document.getElementById('pmTitle') as HTMLInputElement)?.value.trim() ||
        (en ? '6v6 Match' : 'مباراة السداسي');
      const matchDate =
        (document.getElementById('pmDate') as HTMLInputElement)?.value || new Date().toISOString().slice(0, 10);
      const matchTime = (document.getElementById('pmTime') as HTMLInputElement)?.value || '20:30';
      const venue =
        (document.getElementById('pmVenue') as HTMLInputElement)?.value.trim() ||
        (en ? '6v6 Pitch' : 'ملعب السداسي');
      const totalCost = Math.max(0, Number((document.getElementById('pmCost') as HTMLInputElement)?.value || 0));
      const currency =
        (document.getElementById('pmCurrency') as HTMLInputElement)?.value.trim() ||
        String(settings.defaultCurrency || 'ريال');

      const prevPayments = (st.pitchPayments || []) as PitchPaymentRecord[];
      const confirmedIds = this.getConfirmedPlayerIds(matchDate);
      const split = computePitchSplit({ totalCost, confirmedPlayerIds: confirmedIds, payments: prevPayments });

      const nextSession: PitchSessionData = {
        teamId: 'main',
        title,
        matchDate,
        matchTime,
        venue,
        totalCost,
        currency,
        confirmedCount: split.confirmedCount,
        paidCount: split.paidCount,
        paidTotal: split.paidTotal,
      };
      const submitBtn = (e.currentTarget as HTMLFormElement | null)?.querySelector<HTMLButtonElement>('button[type="submit"]');
      if (submitBtn?.disabled) return;
      if (submitBtn) submitBtn.disabled = true;
      try {
        if (this.hooks.isFirebaseMode()) {
          const res = this.hooks.persistActionChecked
            ? await this.hooks.persistActionChecked('pitchSession', nextSession as unknown as Record<string, unknown>)
            : { ok: Boolean(await this.hooks.persistAction('pitchSession', nextSession as unknown as Record<string, unknown>) !== false) };
          if (!res.ok) return;
        } else {
          st.pitchSession = nextSession;
          this.hooks.saveLocal();
        }
        st.pitchSession = nextSession;
        this.render();
        this.renderNotificationsBell();
        this.hooks.toast(en ? 'Match schedule & pitch split saved ✓' : 'تم حفظ موعد المباراة وحاسبة القَطّة ✓');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    // Download .ics calendar file
    document.getElementById('btnAddCalendarIcs')?.addEventListener('click', () => {
      if (!this.hooks) return;
      const lang = getLang();
      const en = lang === 'en';
      const st = this.hooks.getState();
      const settings = (st.settings || {}) as Record<string, unknown>;
      const teamLabel = translateTeamName(
        {
          teamName: String(settings.teamName || ''),
          teamNameEn: String(settings.teamNameEn || ''),
        },
        Boolean((st as Record<string, unknown>).isDemoShowcase),
        lang
      );
      const session = this.getSessionOrDefault();
      const displayCurrency = translateCurrency(session.currency, lang);
      const ics = generateMatchIcs(
        {
          title: session.title,
          teamName: teamLabel,
          matchDate: session.matchDate,
          matchTime: session.matchTime,
          durationMinutes: 60,
          venue: session.venue,
          description: en
            ? `Match for ${teamLabel} — Total Cost: ${session.totalCost} ${displayCurrency}`
            : `مباراة ${teamLabel} — التكلفة الكلية: ${session.totalCost} ${displayCurrency}`,
        },
        lang
      );
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `maydan-match-${session.matchDate}.ics`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      this.hooks.toast(
        en ? 'Calendar file (.ics) downloaded ✓ Open it to add event' : 'تم تحميل ملف التقويم (.ics) ✓ افتحه لإضافة الموعد'
      );
    });

    // Smart WhatsApp Reminder
    document.getElementById('btnWaRemindMissing')?.addEventListener('click', () => {
      if (!this.hooks) return;
      const rem = this.computeCurrentReminder();
      const a = document.createElement('a');
      a.href = rem.waUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    });

    document.getElementById('btnCopyRemindMissing')?.addEventListener('click', () => {
      if (!this.hooks) return;
      const en = getLang() === 'en';
      const rem = this.computeCurrentReminder();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(rem.messageText)
          .then(() =>
            this.hooks?.toast(en ? 'WhatsApp attendance reminder copied ✓' : 'تم نسخ تذكير الحضور لواتساب ✓')
          )
          .catch(() =>
            this.hooks?.toast(
              en ? 'Auto-copy unavailable — use the direct WhatsApp button' : 'تعذّر النسخ التلقائي — استخدم زر واتساب المباشر',
              true
            )
          );
      } else {
        this.hooks.toast(en ? 'Reminder text prepared ✓' : 'تم تجهيز نص التذكير ✓');
      }
    });

    // Notification Bell drawer open/close
    document.getElementById('btnNotifBell')?.addEventListener('click', () => {
      this.syncAdminPushModalCopy();
      this.renderNotificationsModal();
      document.getElementById('notifModal')?.classList.remove('hidden');
    });
    document.getElementById('closeNotifModal')?.addEventListener('click', () => {
      document.getElementById('notifModal')?.classList.add('hidden');
    });
    document.getElementById('notifModal')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement)?.id === 'notifModal') {
        document.getElementById('notifModal')?.classList.add('hidden');
      }
    });
    document.getElementById('btnMarkAllNotifsRead')?.addEventListener('click', () => {
      const en = getLang() === 'en';
      const notifData = this.collectNotifications();
      const infoIds = notifData.items.filter((i) => i.kind !== 'task').map((i) => i.id);
      const fsIds = pushNotificationsService
        .getNotifications()
        .map((n) => `${FIRESTORE_NOTIF_PREFIX}${n.id}`);
      const merged = Array.from(new Set([...this.loadReadNotifs(), ...infoIds, ...fsIds]));
      this.saveReadNotifs(merged);
      this.renderNotificationsBell();
      this.renderNotificationsModal();
      this.hooks?.toast(
        notifData.pendingTaskCount > 0
          ? en
            ? 'Alerts marked as read ✓ Pending tasks stay active until completed.'
            : 'تم تعليم التنبيهات كمقروءة ✓ المهام المعلّقة تبقى ظاهرة حتى إنجازها.'
          : en
            ? 'All notifications marked as read ✓'
            : 'تم تحديد جميع التنبيهات كمقروءة ✓'
      );
    });

    // Admin Push Broadcast Modal open/close/submit (strictly verified admin email only)
    document.getElementById('btnOpenAdminPushModal')?.addEventListener('click', () => {
      if (!pushNotificationsService.isCurrentUserPushAdmin()) {
        this.syncAdminPushTriggerVisibility();
        return;
      }
      this.syncAdminPushModalCopy();
      const statusEl = document.getElementById('adminPushStatus');
      if (statusEl) {
        statusEl.textContent = '';
        statusEl.className = 'maydan-admin-push-status hidden';
      }
      document.getElementById('adminPushModal')?.classList.remove('hidden');
      (document.getElementById('adminPushTitle') as HTMLInputElement | null)?.focus();
    });
    document.getElementById('closeAdminPushModal')?.addEventListener('click', () => {
      document.getElementById('adminPushModal')?.classList.add('hidden');
    });
    document.getElementById('adminPushModal')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement)?.id === 'adminPushModal') {
        document.getElementById('adminPushModal')?.classList.add('hidden');
      }
    });
    document.getElementById('adminPushForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!pushNotificationsService.isCurrentUserPushAdmin()) {
        this.syncAdminPushTriggerVisibility();
        document.getElementById('adminPushModal')?.classList.add('hidden');
        return;
      }
      const en = getLang() === 'en';
      const titleEl = document.getElementById('adminPushTitle') as HTMLInputElement | null;
      const bodyEl = document.getElementById('adminPushBody') as HTMLTextAreaElement | null;
      const submitBtn = document.getElementById('btnSendAdminPush') as HTMLButtonElement | null;
      const statusEl = document.getElementById('adminPushStatus');
      if (!titleEl || !bodyEl || !submitBtn || submitBtn.disabled) return;

      const prevLabel = submitBtn.textContent || (en ? 'Send to All' : 'إرسال للجميع');
      submitBtn.disabled = true;
      submitBtn.textContent = en ? 'Sending...' : 'جاري الإرسال...';
      if (statusEl) {
        statusEl.textContent = en ? 'Publishing notification...' : 'جاري حفظ وإرسال الإشعار...';
        statusEl.className = 'maydan-admin-push-status';
      }

      try {
        const res = await pushNotificationsService.sendAdminBroadcast({
          title: titleEl.value,
          body: bodyEl.value,
          url: '/',
        });
        if (statusEl) {
          statusEl.textContent = res.message;
          statusEl.className = `maydan-admin-push-status ${
            res.ok ? 'is-ok' : res.savedToFirestore ? 'is-warn' : 'is-err'
          }`;
        }
        this.hooks?.toast(res.message, !res.ok && !res.savedToFirestore);
        if (res.savedToFirestore) {
          titleEl.value = '';
          bodyEl.value = '';
          this.renderNotificationsBell();
          const notifModal = document.getElementById('notifModal');
          if (notifModal && !notifModal.classList.contains('hidden')) {
            this.renderNotificationsModal();
          }
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = prevLabel;
      }
    });
  }

  private syncAdminPushTriggerVisibility(): void {
    const isAdmin = pushNotificationsService.isCurrentUserPushAdmin();
    const triggerBtn = document.getElementById('btnOpenAdminPushModal');
    if (triggerBtn) {
      triggerBtn.classList.toggle('hidden', !isAdmin);
      triggerBtn.setAttribute('aria-hidden', isAdmin ? 'false' : 'true');
    }
    if (!isAdmin) {
      document.getElementById('adminPushModal')?.classList.add('hidden');
    }
  }

  private syncAdminPushModalCopy(): void {
    this.syncAdminPushTriggerVisibility();
    const en = getLang() === 'en';
    const setTxt = (id: string, txt: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    const triggerBtn = document.getElementById('btnOpenAdminPushModal');
    if (triggerBtn) {
      triggerBtn.setAttribute('title', en ? 'Admin Broadcast Push' : 'إرسال إشعار للجميع (للمدير)');
      triggerBtn.setAttribute('aria-label', en ? 'Admin Broadcast Panel' : 'لوحة إرسال الإشعارات للمدير');
    }
    setTxt('btnOpenAdminPushLabel', en ? 'Admin' : 'المدير');
    setTxt('adminPushModalTitle', en ? '📢 Send Broadcast Notification' : '📢 إرسال إشعار للجميع');
    setTxt(
      'adminPushModalSubtitle',
      en
        ? 'Verified Platform Admin — publishes to the in-app bell and sends mobile Web Push'
        : 'المدير الموثّق — يُحفظ في جرس التطبيق ويُرسل تلقائياً لشاشات الجوال'
    );
    setTxt('lblAdminPushTitle', en ? 'Notification Title' : 'عنوان الإشعار');
    setTxt('lblAdminPushBody', en ? 'Notification Message' : 'نص الإشعار');
    const sendBtn = document.getElementById('btnSendAdminPush') as HTMLButtonElement | null;
    if (sendBtn && !sendBtn.disabled) {
      sendBtn.textContent = en ? 'Send to All' : 'إرسال للجميع';
    }
    const titleIn = document.getElementById('adminPushTitle') as HTMLInputElement | null;
    if (titleIn) titleIn.placeholder = en ? 'e.g. Tonight’s Match Schedule ⚽' : 'مثال: موعد مباراة اليوم ⚽';
    const bodyIn = document.getElementById('adminPushBody') as HTMLTextAreaElement | null;
    if (bodyIn) bodyIn.placeholder = en ? 'Write the notification message...' : 'اكتب تفاصيل الإشعار هنا...';
  }

  private getSessionOrDefault(): PitchSessionData {
    const lang = getLang();
    const en = lang === 'en';
    const st = (this.hooks?.getState() || {}) as Record<string, unknown>;
    const settings = (st.settings || {}) as Record<string, unknown>;
    const raw = (st.pitchSession || {}) as Partial<PitchSessionData>;
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const defaultCost = Math.max(0, Number(settings.defaultPitchCost ?? 0));
    const resolvedCost =
      raw.totalCost !== undefined && raw.totalCost !== null && Number.isFinite(Number(raw.totalCost))
        ? Math.max(0, Number(raw.totalCost))
        : defaultCost;
    const rawTitle = String(raw.title || '');
    const title =
      !rawTitle
        ? en ? 'Upcoming 6v6 Match' : 'مباراة السداسي القادمة'
        : en && (rawTitle === 'مباراة السداسي القادمة' || rawTitle === 'مباراة السداسي الأسبوعية' || rawTitle === 'مباراة السداسي')
          ? 'Upcoming 6v6 Match'
          : rawTitle;
    const rawVenue = String(raw.venue || '');
    const venue =
      !rawVenue
        ? en ? 'TBD' : 'يُحدّد لاحقاً'
        : en && rawVenue === 'يُحدّد لاحقاً'
          ? 'TBD'
          : en && rawVenue === 'ملعب السداسي'
            ? '6v6 Pitch'
            : rawVenue;
    return {
      teamId: String(raw.teamId || settings.teamId || 'main'),
      title,
      matchDate: String(raw.matchDate || tomorrow),
      matchTime: String(raw.matchTime || '20:30'),
      venue,
      totalCost: resolvedCost,
      currency: String(raw.currency || settings.defaultCurrency || 'ريال'),
      confirmedCount: Number(raw.confirmedCount || 0),
      paidCount: Number(raw.paidCount || 0),
      paidTotal: Number(raw.paidTotal || 0),
    };
  }

  private getConfirmedPlayerIds(matchDate: string): string[] {
    const st = (this.hooks?.getState() || {}) as Record<string, unknown>;
    const players = (st.players || []) as Array<{ id?: string; ownerUid?: string; name?: string }>;
    const attendance = (st.attendance || []) as AttendanceRecordLike[];
    const scoped = resolveMatchScopedAttendance(attendance, matchDate, players);
    return scoped.confirmedIds;
  }

  private computeCurrentReminder(): WhatsAppReminderResult {
    const lang = getLang();
    const st = (this.hooks?.getState() || {}) as Record<string, unknown>;
    const settings = (st.settings || {}) as Record<string, unknown>;
    const session = this.getSessionOrDefault();
    const players = ((st.players || []) as Array<Record<string, unknown>>).map((p) => ({
      id: String(p.id || ''),
      name: translatePlayerDisplayName(
        { name: String(p.name || ''), nameEn: typeof p.nameEn === 'string' ? p.nameEn : undefined },
        lang
      ),
      availableStatus: String(p.availableStatus || 'available'),
    }));
    const attendance = ((st.attendance || []) as Array<Record<string, unknown>>).map((a) => ({
      playerId: String(a.playerId || ''),
      playerName: String(a.playerName || ''),
      date: String(a.date || ''),
      status: String(a.status || ''),
    }));
    const teamLabel = translateTeamName(
      {
        teamName: String(settings.teamName || ''),
        teamNameEn: String(settings.teamNameEn || ''),
      },
      Boolean((st as Record<string, unknown>).isDemoShowcase),
      lang
    );
    return buildWhatsAppReminder(
      {
        teamName: teamLabel,
        matchTitle: session.title,
        matchDate: session.matchDate,
        matchTime: session.matchTime,
        venue: session.venue,
        players,
        attendance,
      },
      lang
    );
  }

  private computeAllFatigueSignals(): Array<{
    playerId: string;
    playerName: string;
    signal: FatigueResult;
  }> {
    const lang = getLang();
    const en = lang === 'en';
    const st = (this.hooks?.getState() || {}) as Record<string, unknown>;
    const user = this.hooks?.getCurrentUser();
    const isCaptain = Boolean(this.hooks?.isCaptain());
    const players = (st.players || []) as Array<Record<string, unknown>>;
    const readiness = (st.readiness || []) as Array<Record<string, unknown>>;
    const reports = (st.reports || []) as Array<Record<string, unknown>>;

    const visiblePlayers = isCaptain
      ? players
      : players.filter((p) => String(p.id) === String(user?.id || ''));

    const results: Array<{ playerId: string; playerName: string; signal: FatigueResult }> = [];
    const weekAgoMs = Date.now() - 7 * 86400000;

    for (const p of visiblePlayers) {
      const pid = String(p.id || '');
      const ownerUid = String(p.ownerUid || pid);
      const pReady = readiness.filter(
        (r) => String(r.playerId || '') === pid || String(r.ownerUid || '') === ownerUid
      );
      const latestRd = pReady[pReady.length - 1];

      const pReps = reports.filter((r) => String(r.playerId || '') === pid);
      const latestRep = pReps[pReps.length - 1];
      const recentMatches = pReps.filter((r) => {
        const ts = r.createdAt as { toMillis?: () => number } | number | undefined;
        if (ts && typeof ts === 'object' && typeof ts.toMillis === 'function') {
          return ts.toMillis() >= weekAgoMs;
        }
        return true;
      }).length;

      // For current user, reflect live slider values if no readiness submitted yet or editing
      const isSelf = pid === String(user?.id || '');
      const sleepEl = document.getElementById('rd1') as HTMLInputElement | null;
      const muscleEl = document.getElementById('rd2') as HTMLInputElement | null;
      const sleepVal = latestRd
        ? Number(latestRd.sleep || 8)
        : isSelf && sleepEl
          ? Number(sleepEl.value || 8)
          : 8;
      const muscleVal = latestRd
        ? Number(latestRd.fatigue || 8)
        : isSelf && muscleEl
          ? Number(muscleEl.value || 8)
          : 8;

      const signal = computeFatigueSignal(
        {
          sleep: sleepVal,
          muscleRest: muscleVal,
          recentRpe: latestRep ? Number(latestRep.rpe || 6) : 6,
          matchesLast7Days: Math.min(5, recentMatches),
        },
        lang
      );
      const displayName =
        translatePlayerDisplayName(
          { name: String(p.name || ''), nameEn: typeof p.nameEn === 'string' ? p.nameEn : undefined },
          lang
        ) || (en ? 'Player' : 'لاعب');
      results.push({ playerId: pid, playerName: displayName, signal });
    }
    return results;
  }

  private renderFatigueWidget(): void {
    if (!this.hooks) return;
    const lang = getLang();
    const en = lang === 'en';
    const user = this.hooks.getCurrentUser();
    const isCaptain = this.hooks.isCaptain();
    const st = this.hooks.getState();
    const reports = (st.reports || []) as Array<Record<string, unknown>>;

    const sleepEl = document.getElementById('rd1') as HTMLInputElement | null;
    const muscleEl = document.getElementById('rd2') as HTMLInputElement | null;
    const myReps = user ? reports.filter((r) => String(r.playerId || '') === String(user.id || '')) : [];
    const latestRep = myReps[myReps.length - 1];

    const liveSignal = computeFatigueSignal(
      {
        sleep: Number(sleepEl?.value || 8),
        muscleRest: Number(muscleEl?.value || 8),
        recentRpe: latestRep ? Number(latestRep.rpe || 6) : 6,
        matchesLast7Days: Math.min(5, myReps.length),
      },
      lang
    );

    const box = document.getElementById('fatigueTrafficBox');
    if (box) {
      const borderCol =
        liveSignal.level === 'red'
          ? 'rgba(244,63,94,0.55)'
          : liveSignal.level === 'yellow'
            ? 'rgba(250,204,21,0.45)'
            : 'rgba(34,197,94,0.45)';
      box.style.borderColor = borderCol;
      box.innerHTML = `
        <div class="row between" style="margin-bottom:4px;flex-wrap:nowrap;gap:6px;">
          <strong style="font-size:0.84rem;">${liveSignal.emoji} ${en ? 'Fatigue Traffic Light (Private)' : 'إشارة مرور الإجهاد (خاص)'}</strong>
          <strong style="color:var(--primary);font-variant-numeric:tabular-nums;white-space:nowrap;">${liveSignal.score}/100</strong>
        </div>
        <div style="font-weight:800;font-size:0.84rem;margin-bottom:4px;">${escapeHtml(liveSignal.label)}</div>
        <div class="muted" style="font-size:0.75rem;line-height:1.5;">${escapeHtml(liveSignal.advice)}</div>
        <div class="muted" style="font-size:0.72rem;margin-top:4px;">${en ? 'Factors:' : 'العوامل:'} ${escapeHtml(liveSignal.factors.join(' · '))}</div>
      `;
    }

    // Captain-only team fatigue overview (strictly hidden and cleared for regular players)
    const capBox = document.getElementById('captainFatigueRadar');
    if (capBox) {
      capBox.classList.toggle('hidden', !isCaptain);
      if (isCaptain) {
        const signals = this.computeAllFatigueSignals();
        capBox.innerHTML = `
          <div class="row between" style="margin-bottom:8px;">
            <h3 style="margin:0;">🚦 ${en ? 'Squad Fatigue Radar (Captain Only)' : 'رادار إجهاد الفريق (خاص بالكابتن فقط)'}</h3>
            <span class="muted" style="font-size:0.72rem;">${en ? 'Hidden from other players' : 'لا يظهر لبقية اللاعبين'}</span>
          </div>
          ${signals
            .map(
              (s) => `
              <div class="item-box row between" style="margin-bottom:6px;">
                <span><strong>${escapeHtml(s.playerName)}</strong> · <span class="muted">${escapeHtml(s.signal.factors[0] || '')}</span></span>
                <span style="font-weight:800;white-space:nowrap;">${s.signal.emoji} ${s.signal.score}%</span>
              </div>
            `
            )
            .join('')}
        `;
      } else {
        capBox.innerHTML = '';
      }
    }
  }

  render(): void {
    if (!this.hooks) return;
    const lang = getLang();
    const en = lang === 'en';
    const st = this.hooks.getState();
    const user = this.hooks.getCurrentUser();
    const isCaptain = this.hooks.isCaptain();
    const players = (st.players || []) as Array<Record<string, unknown>>;
    const payments = (st.pitchPayments || []) as PitchPaymentRecord[];
    const session = this.getSessionOrDefault();
    const displayCurrency = translateCurrency(session.currency, lang);

    this.renderFatigueWidget();

    const canManagePitch = this.hooks.canManagePitch ? this.hooks.canManagePitch() : isCaptain;

    // Populate schedule/fee form inputs (editable for organizers or all members in Friends Mode)
    const capForm = document.getElementById('pitchSessionForm');
    if (capForm) {
      capForm.classList.toggle('hidden', !canManagePitch);
      const setVal = (id: string, val: string) => {
        const el = document.getElementById(id) as HTMLInputElement | null;
        if (el) el.value = val;
      };
      if (canManagePitch) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'INPUT') {
          setVal('pmTitle', session.title);
          setVal('pmDate', session.matchDate);
          setVal('pmTime', session.matchTime);
          setVal('pmVenue', session.venue === 'يُحدّد لاحقاً' || session.venue === 'TBD' ? '' : session.venue);
          setVal('pmCost', session.totalCost > 0 ? String(session.totalCost) : '');
          setVal('pmCurrency', session.currency);
        }
      } else {
        setVal('pmTitle', '');
        setVal('pmDate', '');
        setVal('pmTime', '');
        setVal('pmVenue', '');
        setVal('pmCost', '');
        setVal('pmCurrency', '');
      }
    }

    // Match summary & Pitch Fee Split
    const confirmedIds = this.getConfirmedPlayerIds(session.matchDate);
    const split = computePitchSplit({
      totalCost: session.totalCost,
      confirmedPlayerIds: confirmedIds,
      payments,
    });

    const displayPaidCount = canManagePitch ? split.paidCount : Math.max(split.paidCount, Number(session.paidCount || 0));
    const displayPaidTotal = canManagePitch ? split.paidTotal : Math.max(split.paidTotal, Number(session.paidTotal || 0));
    const displayRemaining = Math.max(0, Math.round((session.totalCost - displayPaidTotal) * 10) / 10);

    const summaryEl = document.getElementById('pitchSplitSummary');
    if (summaryEl) {
      summaryEl.innerHTML = `
        <div class="item-box" style="margin-bottom:8px;border-color:rgba(250,204,21,0.32);">
          <div style="font-weight:900;color:var(--primary);font-size:0.95rem;">${escapeHtml(session.title)}</div>
          <div class="muted" style="font-size:0.78rem;margin-top:3px;">
            📅 ${escapeHtml(session.matchDate)} · ⏰ ${escapeHtml(session.matchTime)} · 🏟️ ${escapeHtml(session.venue)}
          </div>
        </div>
        <div class="grid-3" style="gap:6px;margin-bottom:8px;text-align:center;">
          <div class="item-box" style="margin:0;padding:8px;">
            <div class="muted" style="font-size:0.7rem;">${en ? 'Total Cost' : 'التكلفة الكلية'}</div>
            <strong style="font-size:0.95rem;font-variant-numeric:tabular-nums;">${session.totalCost} ${escapeHtml(displayCurrency)}</strong>
          </div>
          <div class="item-box" style="margin:0;padding:8px;">
            <div class="muted" style="font-size:0.7rem;">${en ? `Per Player (${split.confirmedCount} going)` : `حصة الفرد (${split.confirmedCount} مؤكّد)`}</div>
            <strong style="color:var(--primary);font-size:0.95rem;font-variant-numeric:tabular-nums;">${split.perPlayerShare} ${escapeHtml(displayCurrency)}</strong>
          </div>
          <div class="item-box" style="margin:0;padding:8px;">
            <div class="muted" style="font-size:0.7rem;">${en ? 'Paid' : 'المدفوع'}</div>
            <strong style="color:#86efac;font-size:0.9rem;font-variant-numeric:tabular-nums;">${displayPaidTotal} ${escapeHtml(displayCurrency)}</strong>
            <div class="muted" style="font-size:0.66rem;font-variant-numeric:tabular-nums;">${en ? `Remaining: ${displayRemaining}` : `متبقي: ${displayRemaining}`}</div>
          </div>
        </div>
      `;
    }

    // Player's own payment status (visible to every player)
    const myPayEl = document.getElementById('myPitchPayStatus');
    if (myPayEl && user) {
      const uid = String(user.id || '');
      const isConfirmed = confirmedIds.includes(uid);
      const myRecord = payments.find((p) => p.playerId === uid || p.ownerUid === String(user.ownerUid || uid));
      const isPaid = Boolean(myRecord?.paid);
      myPayEl.innerHTML = `
        <div class="item-box row between" style="border-color:${isPaid ? 'rgba(34,197,94,0.45)' : 'rgba(250,204,21,0.28)'};">
          <div>
            <strong>💳 ${en ? 'Your Pitch Share Status' : 'حالتك في القَطّة'}</strong>
            <div class="muted" style="font-size:0.74rem;">
              ${
                isConfirmed
                  ? en
                    ? `Current share: ${split.perPlayerShare} ${escapeHtml(displayCurrency)}`
                    : `حصتك الحالية: ${split.perPlayerShare} ${escapeHtml(displayCurrency)}`
                  : en
                    ? 'Tap "Going" to be included in the pitch split'
                    : 'أكّد حضورك بـ «جاي» لتُحتسب ضمن القَطّة'
              }
            </div>
          </div>
          <strong style="color:${isPaid ? '#86efac' : '#fde68a'};white-space:nowrap;">
            ${isPaid ? (en ? '✅ Paid' : '✅ تم الدفع') : (en ? '⏳ Unpaid' : '⏳ لم يُدفع بعد')}
          </strong>
        </div>
      `;
    }

    // Payment checklist (editable by organizers or friends in Friends Mode)
    const capPayList = document.getElementById('captainPitchPayList');
    if (capPayList) {
      capPayList.classList.toggle('hidden', !canManagePitch);
      if (!canManagePitch) {
        capPayList.innerHTML = '';
      } else {
        if (!confirmedIds.length) {
          capPayList.innerHTML = `<p class="muted" style="font-size:0.78rem;">${
            en
              ? 'No confirmed players yet — checklist appears once players RSVP "Going".'
              : 'لا يوجد لاعبون مؤكّدون بعد — ستظهر قائمة الدفع فور تأكيد الحضور بـ «جاي».'
          }</p>`;
        } else {
          capPayList.innerHTML = `
            <div class="muted" style="font-size:0.74rem;margin-bottom:6px;">
              ${
                en
                  ? `Pitch payment checklist (Paid: ${displayPaidCount}/${confirmedIds.length}):`
                  : `قائمة دفع القَطّة (المدفوع: ${displayPaidCount}/${confirmedIds.length}):`
              }
            </div>
            ${confirmedIds
              .map((pid) => {
                const p = players.find((x) => String(x.id) === pid);
                const pname = p
                  ? translatePlayerDisplayName(
                      { name: String(p.name || ''), nameEn: typeof p.nameEn === 'string' ? p.nameEn : undefined },
                      lang
                    ) || (en ? 'Player' : 'لاعب')
                  : pid;
                const rec = payments.find((x) => x.playerId === pid);
                const paid = Boolean(rec?.paid);
                return `
                  <div class="item-box row between" style="margin-bottom:6px;">
                    <div>
                      <strong>${escapeHtml(pname)}</strong>
                      <div class="muted" style="font-size:0.72rem;">${en ? 'Share:' : 'الحصة:'} ${split.perPlayerShare} ${escapeHtml(displayCurrency)}</div>
                    </div>
                    <button type="button" data-toggle-pay="${escapeHtml(pid)}" class="${paid ? 'btn-emerald' : 'btn-amber'}" style="padding:6px 10px;min-height:36px;font-size:0.76rem;white-space:nowrap;">
                      ${paid ? (en ? '✅ Paid' : '✅ دفع') : (en ? '⏳ Unpaid' : '⏳ لم يدفع')}
                    </button>
                  </div>
                `;
              })
              .join('')}
          `;

          capPayList.querySelectorAll<HTMLButtonElement>('[data-toggle-pay]').forEach((btn) => {
            btn.addEventListener('click', async () => {
              const curEn = getLang() === 'en';
              const allowedNow = this.hooks?.canManagePitch ? this.hooks.canManagePitch() : Boolean(this.hooks?.isCaptain());
              if (!this.hooks || !allowedNow) {
                this.hooks?.toast(
                  curEn ? 'Updating pitch payment status is for organizers only' : 'تحديث حالة دفع القَطّة متاح للمنظّمين فقط',
                  true
                );
                return;
              }
              const targetPid = btn.dataset.togglePay || '';
              const targetPlayer = players.find((x) => String(x.id) === targetPid);
              const existing = payments.find((x) => x.playerId === targetPid);
              const nextPaid = !Boolean(existing?.paid);
              const rec: PitchPaymentRecord = {
                id: `current__${targetPid}`,
                teamId: 'main',
                sessionId: 'current',
                playerId: targetPid,
                ownerUid: String(targetPlayer?.ownerUid || targetPid),
                playerName: String(targetPlayer?.name || (curEn ? 'Player' : 'لاعب')),
                amount: split.perPlayerShare,
                paid: nextPaid,
              };

              if (btn.disabled) return;
              btn.disabled = true;
              try {
                const nextPayments = payments.filter((x) => x.playerId !== targetPid);
                nextPayments.push(rec);

                const updatedSplit = computePitchSplit({
                  totalCost: session.totalCost,
                  confirmedPlayerIds: confirmedIds,
                  payments: nextPayments,
                });
                const updatedSession: PitchSessionData = {
                  ...session,
                  confirmedCount: updatedSplit.confirmedCount,
                  paidCount: updatedSplit.paidCount,
                  paidTotal: updatedSplit.paidTotal,
                };

                if (this.hooks.isFirebaseMode()) {
                  const res = this.hooks.persistActionChecked
                    ? await this.hooks.persistActionChecked('pitchPayment', {
                        payment: rec,
                        session: updatedSession,
                      })
                    : {
                        ok:
                          (await this.hooks.persistAction('pitchPayment', {
                            payment: rec,
                            session: updatedSession,
                          })) !== false,
                      };
                  if (!res.ok) return;
                }
                st.pitchPayments = nextPayments;
                st.pitchSession = updatedSession;
                if (!this.hooks.isFirebaseMode()) this.hooks.saveLocal();
                this.render();
                const dispName = translatePlayerDisplayName(
                  {
                    name: rec.playerName,
                    nameEn: typeof targetPlayer?.nameEn === 'string' ? targetPlayer.nameEn : undefined,
                  },
                  getLang()
                );
                this.hooks.toast(
                  nextPaid
                    ? curEn ? `${dispName} marked as paid ✓` : `تم تسجيل دفع ${dispName} ✓`
                    : curEn ? `${dispName} marked as unpaid` : `تم تعديل حالة ${dispName} إلى لم يدفع`
                );
              } finally {
                btn.disabled = false;
              }
            });
          });
        }
      }
    }

    // Smart WhatsApp Reminder preview box
    const rem = this.computeCurrentReminder();
    const remBox = document.getElementById('waReminderPreview');
    if (remBox) {
      const sep = en ? ', ' : '، ';
      remBox.innerHTML = rem.unrespondedNames.length
        ? `<div class="muted" style="font-size:0.78rem;">${
            en ? `No reply yet (${rem.unrespondedNames.length}):` : `لم يردّوا بعد (${rem.unrespondedNames.length}):`
          } <strong style="color:#fde68a;">${escapeHtml(rem.unrespondedNames.join(sep))}</strong></div>`
        : `<div style="font-size:0.78rem;color:#86efac;">${
            en ? '🎉 All available players have confirmed their RSVP.' : '🎉 جميع اللاعبين المتاحين أكّدوا ردّهم على الحضور.'
          }</div>`;
    }
  }

  private collectNotifications(): {
    items: NotificationItem[];
    unreadCount: number;
    pendingTaskCount: number;
    badgeCount: number;
  } {
    const lang = getLang();
    const st = (this.hooks?.getState() || {}) as Record<string, unknown>;
    const user = this.hooks?.getCurrentUser();
    const isCaptain = Boolean(this.hooks?.isCaptain());
    const pendingPlayers = (st.pendingPlayers || []) as Array<unknown>;
    const session = this.getSessionOrDefault();
    const attendance = (st.attendance || []) as AttendanceRecordLike[];
    const matchSessions = (Array.isArray(st.matchSessions) ? st.matchSessions : []) as MatchSessionActionLike[];
    const reports = (Array.isArray(st.reports) ? st.reports : []) as ReportActionLike[];
    const settings = (st.settings || {}) as Record<string, unknown>;
    const uid = String(user?.id || '');
    const ouid = String(user?.ownerUid || uid);
    const uname = String(user?.name || '');
    const scopedAtt = resolveMatchScopedAttendance(attendance, session.matchDate);
    const hasReplied = Boolean(scopedAtt.getStatusForPlayer({ id: uid, ownerUid: ouid, name: uname }));
    const prog = user && this.hooks ? this.hooks.getUserProgress(user) : { xp: 0, lvl: 1 };

    return buildNotifications(
      {
        isCaptain,
        currentUserId: uid,
        currentUserOwnerUid: ouid,
        pendingPlayersCount: pendingPlayers.length,
        pitchSession: session,
        hasUserRepliedAttendance: hasReplied,
        fatigueByPlayer: this.computeAllFatigueSignals(),
        userLevel: prog.lvl,
        userXp: prog.xp,
        readIds: this.loadReadNotifs(),
        matchSessions,
        reports,
        teamName: String(settings.teamName || ''),
      },
      lang
    );
  }

  renderNotificationsBell(): void {
    this.syncAdminPushTriggerVisibility();
    const badge = document.getElementById('notifUnreadBadge');
    if (!badge) return;
    const { badgeCount } = this.collectNotifications();
    const fsUnread = countUnreadFirestoreNotifications(
      pushNotificationsService.getNotifications(),
      this.loadReadNotifs()
    );
    const totalUnread = badgeCount + fsUnread;
    badge.textContent = totalUnread > 9 ? '9+' : String(totalUnread);
    badge.classList.toggle('hidden', totalUnread === 0);
  }

  private async renderPushActivationBar(): Promise<void> {
    const host = document.getElementById('notifPushBar');
    if (!host) return;
    const en = getLang() === 'en';
    const status = await pushNotificationsService.getPushCapabilityStatus();

    const isActive = status.subscribed && status.permission === 'granted';
    const isDenied = status.permission === 'denied';
    const desc = isActive
      ? en
        ? 'Receiving instant lock-screen alerts on this device'
        : 'هذا الجهاز يستقبل إشعارات شاشة الجوال مباشرة'
      : status.needsIosHomeScreen
        ? en
          ? 'Add Maydan to your iPhone Home Screen first, then tap Enable'
          : 'أضف التطبيق إلى الشاشة الرئيسية بالآيفون أولاً ثم فعّل الإشعارات'
        : isDenied
          ? en
            ? 'Blocked in browser settings — allow notifications to activate'
            : 'الإذن محظور في المتصفح — اسمح بالإشعارات من الإعدادات'
          : en
            ? 'Get instant alerts on your phone screen even when the app is closed'
            : 'استقبل تنبيهات المباريات والأخبار مباشرة على شاشة جوالك';

    const btnLabel = isActive
      ? en
        ? '✓ Active (Sync)'
        : '✓ مفعّلة (تحديث)'
      : en
        ? 'Enable Mobile Notifications'
        : 'تفعيل إشعارات الجوال';

    host.innerHTML = `
      <div class="maydan-push-bar ${isActive ? 'is-active' : ''}">
        <div class="maydan-push-bar__info">
          <div class="maydan-push-bar__title">
            <span aria-hidden="true">${isActive ? '✅' : '📲'}</span>
            <span>${en ? 'Mobile Push Notifications' : 'إشعارات شاشة الجوال'}</span>
          </div>
          <div class="maydan-push-bar__desc">${escapeHtml(desc)}</div>
        </div>
        <button id="btnEnableMobilePush" type="button" class="maydan-push-bar__btn">
          ${escapeHtml(btnLabel)}
        </button>
      </div>
    `;

    const btn = document.getElementById('btnEnableMobilePush') as HTMLButtonElement | null;
    btn?.addEventListener('click', async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      btn.textContent = en ? 'Enabling...' : 'جاري التفعيل...';
      try {
        const res = await pushNotificationsService.enableMobilePush();
        this.hooks?.toast(res.message, !res.ok);
      } finally {
        void this.renderPushActivationBar();
      }
    });
  }

  private renderNotificationsModal(): void {
    this.syncAdminPushTriggerVisibility();
    void this.renderPushActivationBar();
    const listEl = document.getElementById('notifModalList');
    if (!listEl) return;
    const lang = getLang();
    const en = lang === 'en';
    const readSet = new Set(this.loadReadNotifs());
    const fsNotifs: FirestoreNotificationRecord[] = pushNotificationsService.getNotifications();
    const { items } = this.collectNotifications();

    if (!fsNotifs.length && !items.length) {
      listEl.innerHTML = `<p class="muted" style="text-align:center;padding:12px;">${
        en ? 'No new notifications.' : 'لا توجد تنبيهات جديدة حالياً.'
      }</p>`;
      return;
    }

    const taskItems = items.filter((i) => i.kind === 'task');
    const infoItems = items.filter((i) => i.kind === 'info');

    const renderFsNotifCard = (n: FirestoreNotificationRecord): string => {
      const readKey = `${FIRESTORE_NOTIF_PREFIX}${n.id}`;
      const isUnread = !readSet.has(readKey) && !readSet.has(n.id);
      const timeLabel = formatNotificationRelativeTime(n.createdAtMs, lang);
      return `
        <button
          type="button"
          data-fs-notif-id="${escapeHtml(n.id)}"
          class="maydan-fs-notif-card ${isUnread ? 'is-unread' : ''}"
        >
          <div class="maydan-fs-notif-card__top">
            <span class="maydan-fs-notif-card__title">
              ${isUnread ? '<span class="maydan-fs-notif-card__dot" aria-hidden="true"></span>' : ''}
              <span>${escapeHtml(n.title)}</span>
            </span>
            <span class="maydan-fs-notif-card__meta">
              ${timeLabel ? `<span class="maydan-fs-notif-card__time">${escapeHtml(timeLabel)}</span>` : ''}
              <span class="maydan-fs-notif-card__badge ${isUnread ? '' : 'is-read'}">${
                isUnread ? (en ? 'New' : 'جديد') : en ? 'Read' : 'مقروء'
              }</span>
            </span>
          </div>
          <div class="maydan-fs-notif-card__body">${escapeHtml(n.body)}</div>
        </button>
      `;
    };

    const renderItemCard = (item: NotificationItem): string => {
      const isTask = item.kind === 'task';
      const statusBadge = isTask
        ? `<span class="badge" style="color:#fef08a;background:rgba(250,204,21,0.16);border-color:rgba(250,204,21,0.42);font-size:0.68rem;">${escapeHtml(item.statusLabel)}</span>`
        : item.status === 'waiting'
          ? `<span class="badge" style="color:#93c5fd;background:rgba(59,130,246,0.14);border-color:rgba(59,130,246,0.34);font-size:0.68rem;">${escapeHtml(item.statusLabel)}</span>`
          : item.unread
            ? `<span style="color:var(--primary);font-size:0.7rem;font-weight:800;">${en ? 'New' : 'جديد'}</span>`
            : `<span class="muted" style="font-size:0.7rem;">${en ? 'Read' : 'مقروء'}</span>`;
      const waBtn = item.waShareText
        ? `<a href="https://wa.me/?text=${encodeURIComponent(item.waShareText)}" target="_blank" rel="noopener noreferrer" class="btn-emerald" style="display:inline-flex;align-items:center;gap:4px;margin-top:6px;padding:4px 10px;border-radius:9px;font-size:0.72rem;text-decoration:none;width:auto;">💬 ${en ? 'Nudge on WhatsApp' : 'تذكير عبر واتساب'}</a>`
        : '';

      return `
        <div style="margin-bottom:7px;">
          <button
            type="button"
            data-notif-tab="${escapeHtml(item.targetTab)}"
            data-notif-id="${escapeHtml(item.id)}"
            data-notif-kind="${escapeHtml(item.kind)}"
            data-notif-record-type="${escapeHtml(item.recordType || '')}"
            data-notif-record-id="${escapeHtml(item.recordId || '')}"
            data-notif-scroll="${escapeHtml(item.scrollTargetId || '')}"
            data-notif-open-vote="${item.openVote ? '1' : '0'}"
            class="item-box"
            style="width:100%;text-align:start;color:#fff;border-color:${isTask ? 'rgba(250,204,21,0.52)' : item.unread ? 'rgba(250,204,21,0.34)' : 'var(--border-subtle)'};background:${isTask ? 'rgba(250,204,21,0.06)' : 'rgba(255,255,255,0.025)'};margin-bottom:0;"
          >
            <div class="row between" style="margin-bottom:3px;gap:6px;">
              <strong style="font-size:0.84rem;">${escapeHtml(item.icon)} ${escapeHtml(item.title)}</strong>
              ${statusBadge}
            </div>
            <div class="muted" style="font-size:0.75rem;line-height:1.45;">${escapeHtml(item.body)}</div>
          </button>
          ${waBtn}
        </div>
      `;
    };

    const sections: string[] = [];
    if (fsNotifs.length) {
      sections.push(`
        <div style="margin-bottom:12px;">
          <div class="maydan-notif-section-hdr">
            <strong class="maydan-notif-section-title">📢 ${en ? 'App Announcements' : 'إشعارات التطبيق'} (${fsNotifs.length})</strong>
            <span class="muted" style="font-size:0.68rem;">${en ? 'Tap to mark read' : 'اضغط للتعليم كمقروء'}</span>
          </div>
          ${fsNotifs.map(renderFsNotifCard).join('')}
        </div>
      `);
    }
    if (taskItems.length) {
      sections.push(`
        <div style="margin-bottom:10px;">
          <div class="row between" style="margin-bottom:6px;">
            <strong style="font-size:0.78rem;color:var(--primary);">⚡ ${en ? 'Action Required' : 'مهام بانتظارك'} (${taskItems.length})</strong>
            <span class="muted" style="font-size:0.68rem;">${en ? 'Updates automatically when completed' : 'تتحدث تلقائياً بعد الإنجاز'}</span>
          </div>
          ${taskItems.map(renderItemCard).join('')}
        </div>
      `);
    }
    if (infoItems.length) {
      sections.push(`
        <div>
          <div class="row between" style="margin-bottom:6px;">
            <strong style="font-size:0.78rem;color:#e4e4e7;">🔔 ${en ? 'Updates & Alerts' : 'تنبيهات ومعلومات'} (${infoItems.length})</strong>
          </div>
          ${infoItems.map(renderItemCard).join('')}
        </div>
      `);
    }
    listEl.innerHTML = sections.join('');

    listEl.querySelectorAll<HTMLButtonElement>('[data-fs-notif-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fsId = btn.dataset.fsNotifId || '';
        if (!fsId) return;
        const readKey = `${FIRESTORE_NOTIF_PREFIX}${fsId}`;
        const merged = Array.from(new Set([...this.loadReadNotifs(), readKey]));
        this.saveReadNotifs(merged);
        this.renderNotificationsBell();
        this.renderNotificationsModal();
      });
    });

    listEl.querySelectorAll<HTMLButtonElement>('[data-notif-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = btn.dataset.notifId || '';
        const kind = btn.dataset.notifKind || 'info';
        const targetTab = btn.dataset.notifTab || 'ready';
        const recordType = (btn.dataset.notifRecordType || undefined) as ActionNavigationTarget['recordType'];
        const recordId = btn.dataset.notifRecordId || undefined;
        const scrollTargetId = btn.dataset.notifScroll || undefined;
        const openVote = btn.dataset.notifOpenVote === '1';

        // Reading only clears unread state for informational alerts; unfinished tasks stay pending until completed in real data.
        if (nid && kind !== 'task') {
          const merged = Array.from(new Set([...this.loadReadNotifs(), nid]));
          this.saveReadNotifs(merged);
          this.renderNotificationsBell();
        }
        document.getElementById('notifModal')?.classList.add('hidden');
        if (this.hooks?.navigateToAction) {
          void this.hooks.navigateToAction({
            targetTab,
            recordType,
            recordId,
            scrollTargetId,
            openVote,
          });
        } else {
          this.hooks?.switchTab(targetTab);
        }
      });
    });
  }
}

export const preMatchHubUI = new MaydanPreMatchHubUI();

declare global {
  interface Window {
    MaydanPreMatch?: {
      ui: MaydanPreMatchHubUI;
      computeFatigueSignal: typeof computeFatigueSignal;
      computePitchSplit: typeof computePitchSplit;
      buildWhatsAppReminder: typeof buildWhatsAppReminder;
      generateMatchIcs: typeof generateMatchIcs;
      buildNotifications: typeof buildNotifications;
      resolveMatchScopedAttendance: typeof resolveMatchScopedAttendance;
      findMatchScopedReadiness: typeof findMatchScopedReadiness;
      computeNextActionState: typeof computeNextActionState;
      computeHomeActionPlan: typeof computeHomeActionPlan;
      hasUserReportedForMatchSession: typeof hasUserReportedForMatchSession;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanPreMatch = {
    ui: preMatchHubUI,
    computeFatigueSignal,
    computePitchSplit,
    buildWhatsAppReminder,
    generateMatchIcs,
    buildNotifications,
    resolveMatchScopedAttendance,
    findMatchScopedReadiness,
    computeNextActionState,
    computeHomeActionPlan,
    hasUserReportedForMatchSession,
  };
}
