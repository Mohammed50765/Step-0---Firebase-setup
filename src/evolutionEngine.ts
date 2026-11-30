// MAYDAN 6v6 — Player Evolution Engine (Pure TypeScript, Zero External Dependencies)
// Deterministic, Spark-free compatible, bit-for-bit aligned with Firestore Security Rules CEL.

import {
  STAT6_KEYS,
  STAT6_MIN,
  STAT6_MAX,
  OVR_MIN,
  OVR_MAX,
  clamp,
  safeNum,
  sanitizePitchMode,
  sanitizeMatchResult,
  resolveDetailedMatchRole,
  computePositionWeightedOvr,
  type Stat6Key,
  type Stats6,
  type PitchMode,
  type MatchResult,
  type DetailedMatchRole,
  type PositionRole,
} from './ratingEngine';

export const EVO_SCHEMA_VERSION = 1;
export const XP_PER_AP = 80;
export const EVO_STAT_CAP = 99;
export const EVO_MIN_XP = 40;
export const EVO_MAX_XP = 100;
export const RESPEC_COOLDOWN_DAYS = 7;
export const RESPEC_COOLDOWN_MS = RESPEC_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
export const CLAIM_COOLDOWN_MS = 45 * 60 * 1000;

export interface EvolutionProfile {
  playerId: string;
  ownerUid: string;
  teamId?: string;
  schemaVersion: number;
  xpEarned: number;
  xpRevoked: number;
  spentAp: number;
  growthStats: Stats6;
  respecCount: number;
  lastRespecAtMs: number | null;
  lastClaimAtMs: number | null;
  verifiedMatchesCount: number;
  updatedAtMs?: number | null;
}

export interface EvolutionLedgerEntry {
  id: string; // Deterministic: `${matchSessionId}__${playerId}`
  playerId: string;
  ownerUid: string;
  teamId?: string;
  matchSessionId: string;
  reportId: string;
  roleAtMatch: DetailedMatchRole;
  pitchMode: PitchMode;
  matchResult: MatchResult;
  scoreTenths: number;
  matchScore: number;
  xpAwarded: number;
  status: 'active' | 'revoked';
  createdAtMs?: number | null;
}

export interface DeterministicMatchXpInput {
  roleAtMatch?: string | null;
  primaryPos?: string | null;
  position6v6?: string | null;
  pitchMode?: PitchMode | string | null;
  matchResult?: MatchResult | string | null;
  goals?: number;
  assists?: number;
  interceptions?: number;
  turnovers?: number;
  minutes?: number;
  goalsConceded?: number;
}

export interface DeterministicMatchXpResult {
  roleEvaluated: DetailedMatchRole;
  pitchMode: PitchMode;
  matchResult: MatchResult;
  scoreTenths: number;
  matchScore: number;
  xpAwarded: number;
}

export interface EvolutionAllocationValidation {
  valid: boolean;
  errors: string[];
  requiredAp: number;
  availableAp: number;
  remainingAp: number;
  effectiveStats6: Stats6;
  sanitizedGrowth: Stats6;
}

export interface ClaimableMatchCandidate {
  ledgerId: string;
  matchSessionId: string;
  reportId: string;
  opponent: string;
  date: string;
  pitchMode: PitchMode;
  matchResult: MatchResult;
  roleAtMatch: DetailedMatchRole;
  matchScore: number;
  scoreTenths: number;
  xpAwarded: number;
}

export interface EvolutionMigrationSummary {
  needsInitialization: boolean;
  hasLegacyCard: boolean;
  verifiedReportsCount: number;
  linkedVerifiedReportsCount: number;
  unlinkedLegacyReportsCount: number;
  noteAr: string;
}

export function createZeroGrowthStats(): Stats6 {
  return { PAC: 0, SHO: 0, PAS: 0, DRI: 0, DEF: 0, PHY: 0 };
}

export function createEmptyEvolutionProfile(
  playerId: string,
  ownerUid = '',
  teamId = ''
): EvolutionProfile {
  return {
    playerId: String(playerId || ''),
    ownerUid: String(ownerUid || playerId || ''),
    ...(teamId ? { teamId } : {}),
    schemaVersion: EVO_SCHEMA_VERSION,
    xpEarned: 0,
    xpRevoked: 0,
    spentAp: 0,
    growthStats: createZeroGrowthStats(),
    respecCount: 0,
    lastRespecAtMs: null,
    lastClaimAtMs: null,
    verifiedMatchesCount: 0,
    updatedAtMs: null,
  };
}

export function sanitizeGrowthStats(raw: Partial<Stats6> | null | undefined): Stats6 {
  const out = createZeroGrowthStats();
  if (!raw || typeof raw !== 'object') return out;
  for (const key of STAT6_KEYS) {
    const n = Math.floor(safeNum(raw[key], 0));
    out[key] = Math.max(0, Math.min(EVO_STAT_CAP - STAT6_MIN, n));
  }
  return out;
}

function extractTimestampMillis(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.floor(raw);
  }
  if (typeof raw === 'object') {
    const obj = raw as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof obj.toMillis === 'function') {
      const ms = obj.toMillis();
      return Number.isFinite(ms) ? Math.floor(ms) : null;
    }
    if (typeof obj.seconds === 'number' && Number.isFinite(obj.seconds)) {
      const ns = typeof obj.nanoseconds === 'number' && Number.isFinite(obj.nanoseconds) ? obj.nanoseconds : 0;
      return Math.floor(obj.seconds * 1000 + ns / 1_000_000);
    }
  }
  return null;
}

export function normalizeEvolutionProfile(
  raw: (Partial<EvolutionProfile> & { lastRespecAt?: unknown; lastClaimAt?: unknown }) | null | undefined,
  fallbackPlayerId = ''
): EvolutionProfile {
  if (!raw || typeof raw !== 'object') {
    return createEmptyEvolutionProfile(fallbackPlayerId);
  }
  const xpEarned = Math.max(0, Math.floor(safeNum(raw.xpEarned, 0)));
  const xpRevoked = Math.max(0, Math.min(xpEarned, Math.floor(safeNum(raw.xpRevoked, 0))));
  const spentAp = Math.max(0, Math.floor(safeNum(raw.spentAp, 0)));
  const serverRespecMs = extractTimestampMillis(raw.lastRespecAt);
  const clientRespecMs =
    raw.lastRespecAtMs !== null && raw.lastRespecAtMs !== undefined && Number.isFinite(Number(raw.lastRespecAtMs))
      ? Math.floor(Number(raw.lastRespecAtMs))
      : null;
  const serverClaimMs = extractTimestampMillis(raw.lastClaimAt);
  const clientClaimMs =
    raw.lastClaimAtMs !== null && raw.lastClaimAtMs !== undefined && Number.isFinite(Number(raw.lastClaimAtMs))
      ? Math.floor(Number(raw.lastClaimAtMs))
      : null;

  return {
    playerId: String(raw.playerId || fallbackPlayerId || ''),
    ownerUid: String(raw.ownerUid || raw.playerId || fallbackPlayerId || ''),
    ...(raw.teamId ? { teamId: String(raw.teamId) } : {}),
    schemaVersion: Math.max(1, Math.floor(safeNum(raw.schemaVersion, EVO_SCHEMA_VERSION))),
    xpEarned,
    xpRevoked,
    spentAp,
    growthStats: sanitizeGrowthStats(raw.growthStats),
    respecCount: Math.max(0, Math.floor(safeNum(raw.respecCount, 0))),
    lastRespecAtMs: serverRespecMs ?? clientRespecMs,
    lastClaimAtMs: serverClaimMs ?? clientClaimMs,
    verifiedMatchesCount: Math.max(0, Math.floor(safeNum(raw.verifiedMatchesCount, 0))),
    updatedAtMs:
      raw.updatedAtMs !== null && raw.updatedAtMs !== undefined && Number.isFinite(Number(raw.updatedAtMs))
        ? Math.floor(Number(raw.updatedAtMs))
        : null,
  };
}

// ==================== CLOSED-FORM O(1) STAT UPGRADE COST CURVE ====================
// Exact piecewise linear cost per +1 step (mirrored identically in firestore.rules CEL):
//   40 -> 70 (steps 40..69): 1 AP per +1 (30 AP total)
//   70 -> 80 (steps 70..79): 2 AP per +1 (20 AP total, cum = 50)
//   80 -> 90 (steps 80..89): 3 AP per +1 (30 AP total, cum = 80)
//   90 -> 95 (steps 90..94): 4 AP per +1 (20 AP total, cum = 100)
//   95 -> 99 (steps 95..98): 5 AP per +1 (20 AP total, cum = 120)

export function stepStatCost(currentStatValue: number): number | null {
  const v = Math.floor(safeNum(currentStatValue, STAT6_MIN));
  if (v >= EVO_STAT_CAP) return null;
  if (v < 70) return 1;
  if (v < 80) return 2;
  if (v < 90) return 3;
  if (v < 95) return 4;
  return 5;
}

export function cumStatCost(statValue: number): number {
  const v = Math.floor(clamp(statValue, STAT6_MIN, EVO_STAT_CAP));
  if (v <= 70) return v - 40;
  if (v <= 80) return 30 + (v - 70) * 2;
  if (v <= 90) return 50 + (v - 80) * 3;
  if (v <= 95) return 80 + (v - 90) * 4;
  return 100 + (v - 95) * 5;
}

export function computeSingleStatGrowthCost(baseVal: number, growthVal: number): number {
  const b = Math.floor(clamp(baseVal, STAT6_MIN, EVO_STAT_CAP));
  const g = Math.max(0, Math.floor(safeNum(growthVal, 0)));
  const target = Math.min(EVO_STAT_CAP, b + g);
  return cumStatCost(target) - cumStatCost(b);
}

export function computeGrowthApCost(baseStats6: Stats6, growthStats: Partial<Stats6> | null | undefined): number {
  const g = sanitizeGrowthStats(growthStats);
  let total = 0;
  for (const key of STAT6_KEYS) {
    total += computeSingleStatGrowthCost(baseStats6[key], g[key]);
  }
  return total;
}

export function applyGrowthToStats6(
  baseStats6: Stats6,
  growthStats: Partial<Stats6> | null | undefined
): Stats6 {
  const g = sanitizeGrowthStats(growthStats);
  return {
    PAC: Math.round(clamp(safeNum(baseStats6.PAC, 60) + g.PAC, OVR_MIN, EVO_STAT_CAP)),
    SHO: Math.round(clamp(safeNum(baseStats6.SHO, 60) + g.SHO, OVR_MIN, EVO_STAT_CAP)),
    PAS: Math.round(clamp(safeNum(baseStats6.PAS, 60) + g.PAS, OVR_MIN, EVO_STAT_CAP)),
    DRI: Math.round(clamp(safeNum(baseStats6.DRI, 60) + g.DRI, OVR_MIN, EVO_STAT_CAP)),
    DEF: Math.round(clamp(safeNum(baseStats6.DEF, 60) + g.DEF, OVR_MIN, EVO_STAT_CAP)),
    PHY: Math.round(clamp(safeNum(baseStats6.PHY, 60) + g.PHY, OVR_MIN, EVO_STAT_CAP)),
  };
}

// ==================== XP <-> AP ACCOUNTING (80 XP = 1 AP) ====================

export function computeNetXp(xpEarned: number, xpRevoked = 0): number {
  const earned = Math.max(0, Math.floor(safeNum(xpEarned, 0)));
  const revoked = Math.max(0, Math.floor(safeNum(xpRevoked, 0)));
  return Math.max(0, earned - revoked);
}

export function computeTotalEarnedAp(xpEarned: number, xpRevoked = 0): number {
  return Math.floor(computeNetXp(xpEarned, xpRevoked) / XP_PER_AP);
}

export function computeXpProgressToNextAp(xpEarned: number, xpRevoked = 0): {
  netXp: number;
  totalAp: number;
  xpInCurrentBucket: number;
  xpRemainingForNextAp: number;
  progressPct: number;
} {
  const netXp = computeNetXp(xpEarned, xpRevoked);
  const totalAp = Math.floor(netXp / XP_PER_AP);
  const xpInCurrentBucket = netXp % XP_PER_AP;
  const xpRemainingForNextAp = XP_PER_AP - xpInCurrentBucket;
  const progressPct = Math.round((xpInCurrentBucket / XP_PER_AP) * 100);
  return {
    netXp,
    totalAp,
    xpInCurrentBucket,
    xpRemainingForNextAp,
    progressPct,
  };
}

// ==================== DETERMINISTIC INTEGER-SAFE MATCH XP (MIRRORED IN FIRESTORE RULES) ====================

export function buildEvolutionLedgerId(matchSessionId: string, playerId: string): string {
  const sid = String(matchSessionId || '').trim();
  const pid = String(playerId || '').trim();
  if (!sid || !pid) return '';
  return `${sid}__${pid}`;
}

export function computeDeterministicEvoScoreAndXp(
  input: DeterministicMatchXpInput
): DeterministicMatchXpResult {
  const roleEvaluated = resolveDetailedMatchRole(
    input.primaryPos,
    input.roleAtMatch,
    input.position6v6
  );
  const pitchMode = sanitizePitchMode(input.pitchMode);
  const matchResult = sanitizeMatchResult(input.matchResult);

  const goals = Math.floor(clamp(safeNum(input.goals, 0), 0, 12));
  const assists = Math.floor(clamp(safeNum(input.assists, 0), 0, 12));
  const interceptions = Math.floor(clamp(safeNum(input.interceptions, 0), 0, 60));
  const turnovers = Math.floor(clamp(safeNum(input.turnovers, 0), 0, 60));
  const minutes = Math.floor(clamp(safeNum(input.minutes, 50), 1, 180));
  const goalsConceded = Math.floor(clamp(safeNum(input.goalsConceded, 0), 0, 30));

  const pm =
    pitchMode === '11v11' ? 220 : pitchMode === '7v7' ? 125 : pitchMode === '5v5' ? 85 : 100;

  let gW = 52;
  let aW = 56;
  let atkCap = 240;
  if (roleEvaluated === 'ST') {
    gW = 65;
    aW = 45;
    atkCap = 340;
  } else if (roleEvaluated === 'WINGER') {
    gW = 60;
    aW = 55;
    atkCap = 320;
  } else if (roleEvaluated === 'CAM') {
    gW = 55;
    aW = 65;
    atkCap = 320;
  } else if (roleEvaluated === 'DEF_CB') {
    gW = 45;
    aW = 40;
    atkCap = 180;
  } else if (roleEvaluated === 'GK') {
    gW = 40;
    aW = 40;
    atkCap = 140;
  }

  const rawAtk = Math.floor(((goals * gW + assists * aW) * pm) / 100);
  const atk = Math.min(atkCap, rawAtk);

  let defPts = 0;
  if (roleEvaluated === 'GK') {
    defPts = Math.min(200, interceptions * 26);
  } else if (roleEvaluated === 'DEF_CB') {
    defPts = Math.min(180, interceptions * 25);
  } else if (roleEvaluated === 'CM') {
    defPts =
      Math.min(180, interceptions * 24) +
      (minutes >= 25 && interceptions >= 4 && turnovers <= 2 ? 40 : 0);
  } else if (roleEvaluated === 'CAM') {
    defPts = Math.min(90, interceptions * 12);
  } else if (roleEvaluated === 'WINGER') {
    defPts = Math.min(80, interceptions * 10);
  } else {
    defPts = Math.min(60, interceptions * 7);
  }

  let csPts = 0;
  if (roleEvaluated === 'GK' || roleEvaluated === 'DEF_CB') {
    const invPct =
      roleEvaluated === 'GK'
        ? Math.min(100, 45 + interceptions * 14)
        : Math.min(100, 35 + interceptions * 16);
    const isLow =
      pitchMode === '11v11' || pitchMode === '7v7'
        ? goalsConceded <= 1
        : goalsConceded <= 2;
    const isHeavy =
      pitchMode === '11v11'
        ? goalsConceded >= 4
        : pitchMode === '7v7'
          ? goalsConceded >= 5
          : goalsConceded >= 6;
    if (goalsConceded === 0) {
      const baseCs =
        roleEvaluated === 'GK'
          ? pitchMode === '11v11'
            ? 140
            : pitchMode === '5v5'
              ? 100
              : 120
          : pitchMode === '11v11'
            ? 130
            : pitchMode === '5v5'
              ? 100
              : 110;
      csPts = Math.floor((baseCs * invPct) / 100);
    } else if (isLow) {
      const lowBase = roleEvaluated === 'GK' ? 60 : 50;
      csPts = Math.floor((lowBase * invPct) / 100);
    } else if (isHeavy) {
      if (roleEvaluated === 'GK') {
        csPts = goalsConceded >= 7 ? -100 : -80;
      } else {
        csPts = goalsConceded >= 7 ? -90 : -70;
      }
    }
  }

  const toW = roleEvaluated === 'CM' || roleEvaluated === 'DEF_CB' ? 11 : 10;
  const toPen = Math.min(120, turnovers * toW);

  const indivDelta = atk + defPts + csPts - toPen;
  const resPts =
    matchResult === 'فوز'
      ? indivDelta < -30
        ? 0
        : 40
      : matchResult === 'تعادل'
        ? 10
        : indivDelta >= 120
          ? -10
          : -30;

  const rawDelta = indivDelta + resPts;
  const cameoPct = minutes < 20 ? Math.min(100, 35 + Math.floor((minutes * 65) / 20)) : 100;
  const effDelta = minutes < 20 ? Math.trunc((rawDelta * cameoPct) / 100) : rawDelta;

  const scoreTenths = Math.floor(clamp(600 + effDelta, 400, 990));
  const rawBonusXp = scoreTenths > 600 ? Math.floor(((scoreTenths - 600) * 2) / 10) : 0;
  const xpAwarded = Math.floor(clamp(EVO_MIN_XP + rawBonusXp, EVO_MIN_XP, EVO_MAX_XP));

  return {
    roleEvaluated,
    pitchMode,
    matchResult,
    scoreTenths,
    matchScore: Number((scoreTenths / 10).toFixed(1)),
    xpAwarded,
  };
}

// ==================== ALLOCATION, RESPEC & REVOCATION ====================

export function validateEvolutionAllocation(
  baseStats6: Stats6,
  proposedGrowth: Partial<Stats6> | null | undefined,
  xpEarned: number,
  xpRevoked = 0,
  lang: 'ar' | 'en' = 'ar'
): EvolutionAllocationValidation {
  const isEn = lang === 'en';
  const errors: string[] = [];
  const availableAp = computeTotalEarnedAp(xpEarned, xpRevoked);
  const sanitizedGrowth = createZeroGrowthStats();

  for (const key of STAT6_KEYS) {
    const rawVal = proposedGrowth ? proposedGrowth[key] : 0;
    const num = Number(rawVal ?? 0);
    if (!Number.isFinite(num) || !Number.isInteger(num)) {
      errors.push(
        isEn
          ? `Evolution upgrade in ${key} must be a whole number.`
          : `قيمة التطوير في ${key} يجب أن تكون عدداً صحيحاً.`
      );
      sanitizedGrowth[key] = 0;
      continue;
    }
    if (num < 0) {
      errors.push(
        isEn
          ? `Cannot set a negative upgrade value in ${key}.`
          : `لا يمكن تعيين قيمة تطوير سالبة في ${key}.`
      );
      sanitizedGrowth[key] = 0;
      continue;
    }
    const baseVal = Math.floor(clamp(safeNum(baseStats6[key], 60), STAT6_MIN, STAT6_MAX));
    if (baseVal + num > EVO_STAT_CAP) {
      errors.push(
        isEn
          ? `Exceeded maximum cap (${EVO_STAT_CAP}) on ${key}.`
          : `تجاوزت الحد الأقصى (${EVO_STAT_CAP}) في مهارة ${key}.`
      );
      sanitizedGrowth[key] = Math.max(0, EVO_STAT_CAP - baseVal);
      continue;
    }
    sanitizedGrowth[key] = num;
  }

  const requiredAp = computeGrowthApCost(baseStats6, sanitizedGrowth);
  if (requiredAp > availableAp) {
    errors.push(
      isEn
        ? `Required AP (${requiredAp} AP) exceeds your available balance (${availableAp} AP).`
        : `نقاط التطوير المطلوبة (${requiredAp} AP) تتجاوز رصيدك المتاح (${availableAp} AP).`
    );
  }

  const effectiveStats6 = applyGrowthToStats6(baseStats6, sanitizedGrowth);
  return {
    valid: errors.length === 0,
    errors,
    requiredAp,
    availableAp,
    remainingAp: Math.max(0, availableAp - requiredAp),
    effectiveStats6,
    sanitizedGrowth,
  };
}

export function canRespecEvolution(
  profile: EvolutionProfile,
  nowMs = Date.now(),
  lang: 'ar' | 'en' = 'ar'
): { allowed: boolean; isFreeFirst: boolean; nextAllowedAtMs: number | null; reasonAr: string } {
  const isEn = lang === 'en';
  const spentAp = Math.max(0, Math.floor(safeNum(profile.spentAp, 0)));
  const hasAnyGrowth = STAT6_KEYS.some((k) => safeNum(profile.growthStats?.[k], 0) > 0);
  if (spentAp === 0 && !hasAnyGrowth) {
    return {
      allowed: false,
      isFreeFirst: profile.respecCount === 0,
      nextAllowedAtMs: null,
      reasonAr: isEn
        ? 'No spent AP to respec yet.'
        : 'لا توجد نقاط تطور مصروفة لإعادة توزيعها.',
    };
  }
  if (profile.respecCount === 0) {
    return {
      allowed: true,
      isFreeFirst: true,
      nextAllowedAtMs: null,
      reasonAr: isEn
        ? 'First respec is free and instant with full AP refund.'
        : 'إعادة التوزيع الأولى مجانية وفورية بدون استرجاع نقاط زائدة.',
    };
  }
  const lastMs = profile.lastRespecAtMs ?? 0;
  const nextAllowedAtMs = lastMs + RESPEC_COOLDOWN_MS;
  if (nowMs < nextAllowedAtMs) {
    const remainingDays = Math.max(1, Math.ceil((nextAllowedAtMs - nowMs) / (24 * 60 * 60 * 1000)));
    return {
      allowed: false,
      isFreeFirst: false,
      nextAllowedAtMs,
      reasonAr: isEn
        ? `Respec unlocks in ${remainingDays} day(s) (${RESPEC_COOLDOWN_DAYS}-day cooldown).`
        : `إعادة التوزيع متاحة بعد ${remainingDays} يوم (مهلة ${RESPEC_COOLDOWN_DAYS} أيام بين كل إعادة توزيع).`,
    };
  }
  return {
    allowed: true,
    isFreeFirst: false,
    nextAllowedAtMs: null,
    reasonAr: isEn
      ? 'You can safely respec all your earned AP now.'
      : 'يمكنك إعادة توزيع جميع نقاطك المتاحة بأمان الآن.',
  };
}

export function buildRespecProfile(
  profile: EvolutionProfile,
  nowMs = Date.now(),
  lang: 'ar' | 'en' = 'ar'
): EvolutionProfile {
  const check = canRespecEvolution(profile, nowMs, lang);
  if (!check.allowed) {
    throw new Error(check.reasonAr);
  }
  return {
    ...profile,
    spentAp: 0,
    growthStats: createZeroGrowthStats(),
    respecCount: profile.respecCount + 1,
    lastRespecAtMs: nowMs,
    updatedAtMs: nowMs,
  };
}

export function applyRevocationToProfile(
  profile: EvolutionProfile,
  baseStats6: Stats6,
  revokedXp: number,
  nowMs = Date.now()
): { nextProfile: EvolutionProfile; resetGrowthDueToDeficit: boolean } {
  const rev = Math.max(0, Math.floor(safeNum(revokedXp, 0)));
  const nextXpRevoked = Math.min(profile.xpEarned, profile.xpRevoked + rev);
  const nextAvailableAp = computeTotalEarnedAp(profile.xpEarned, nextXpRevoked);
  const currentRequiredAp = computeGrowthApCost(baseStats6, profile.growthStats);
  const resetGrowthDueToDeficit = currentRequiredAp > nextAvailableAp || profile.spentAp > nextAvailableAp;

  return {
    resetGrowthDueToDeficit,
    nextProfile: {
      ...profile,
      xpRevoked: nextXpRevoked,
      verifiedMatchesCount: Math.max(0, profile.verifiedMatchesCount - 1),
      ...(resetGrowthDueToDeficit
        ? {
            spentAp: 0,
            growthStats: createZeroGrowthStats(),
          }
        : {}),
      updatedAtMs: nowMs,
    },
  };
}

export function handleBaseStatsChanged(
  profile: EvolutionProfile,
  nowMs = Date.now()
): { nextProfile: EvolutionProfile; didResetGrowth: boolean } {
  const hasGrowth = profile.spentAp > 0 || STAT6_KEYS.some((k) => safeNum(profile.growthStats[k], 0) > 0);
  if (!hasGrowth) {
    return { nextProfile: profile, didResetGrowth: false };
  }
  // Safe anti-exploit policy: modifying Base Stats (360-pt card) refunds all spent AP back to growth=0
  // without touching earned XP or consuming the player's Respec cooldown!
  return {
    didResetGrowth: true,
    nextProfile: {
      ...profile,
      spentAp: 0,
      growthStats: createZeroGrowthStats(),
      updatedAtMs: nowMs,
    },
  };
}

// ==================== CLAIMABLE VERIFIED MATCHES DISCOVERY (IDEMPOTENT + DEMO ISOLATED) ====================

export interface ClaimableDiscoveryInput {
  playerId: string;
  primaryPos?: string;
  position6v6?: string;
  reports: Array<Record<string, unknown>>;
  matchSessions: Array<Record<string, unknown>>;
  claimedLedgerIds: Set<string> | string[];
  isDemoMode?: boolean;
  activeTeamId?: string | null;
  lang?: 'ar' | 'en';
}

export function findClaimableVerifiedMatches(
  input: ClaimableDiscoveryInput
): ClaimableMatchCandidate[] {
  const isEn = input.lang === 'en';
  // Strict Demo isolation: Demo Legends Showcase NEVER generates claimable Evolution XP
  if (input.isDemoMode) return [];
  const playerId = String(input.playerId || '').trim();
  if (!playerId) return [];

  const claimedSet =
    input.claimedLedgerIds instanceof Set
      ? input.claimedLedgerIds
      : new Set((input.claimedLedgerIds || []).map((id) => String(id)));

  const sessionMap = new Map<string, Record<string, unknown>>();
  for (const s of input.matchSessions || []) {
    if (!s || typeof s !== 'object') continue;
    const sid = String(s.id || '').trim();
    if (!sid) continue;
    if (String(s.status || '').toLowerCase() !== 'verified') continue;
    sessionMap.set(sid, s);
  }

  const out: ClaimableMatchCandidate[] = [];
  const seenLedger = new Set<string>();

  for (const r of input.reports || []) {
    if (!r || typeof r !== 'object') continue;
    if (String(r.playerId || '') !== playerId) continue;
    // Strict explicit verified === true
    if (r.verified !== true) continue;
    const st = String(r.status || '').trim().toLowerCase();
    if (st && st !== 'verified') continue;

    // Must be linked to an official verified matchSession
    const sid = String(r.matchSessionId || '').trim();
    if (!sid) continue;
    const session = sessionMap.get(sid);
    if (!session) continue;

    // Player must be listed in session participants
    const participants = Array.isArray(session.participantIds)
      ? (session.participantIds as unknown[]).map((x) => String(x))
      : [];
    if (!participants.includes(playerId)) continue;

    // Deterministic reportId & ledgerId check
    const expectedId = buildEvolutionLedgerId(sid, playerId);
    const reportId = String(r.id || '').trim();
    if (reportId !== expectedId) continue;

    // Cross-validate stats against official verified session
    const ourScore = Math.floor(safeNum(session.ourScore, 0));
    const oppScore = Math.floor(safeNum(session.oppScore, 0));
    const goals = Math.floor(safeNum(r.goals, 0));
    const assists = Math.floor(safeNum(r.assists, 0));
    const goalsConceded = Math.floor(safeNum(r.goalsConceded, -1));
    if (goals > ourScore || assists > ourScore) continue;
    if (goalsConceded !== oppScore) continue;
    if (sanitizeMatchResult(String(r.matchResult || '')) !== sanitizeMatchResult(String(session.result || ''))) {
      continue;
    }
    if (sanitizePitchMode(String(r.pitchMode || '')) !== sanitizePitchMode(String(session.pitchMode || ''))) {
      continue;
    }

    if (claimedSet.has(expectedId) || seenLedger.has(expectedId)) continue;
    seenLedger.add(expectedId);

    const calc = computeDeterministicEvoScoreAndXp({
      roleAtMatch: typeof r.roleAtMatch === 'string' ? r.roleAtMatch : '',
      primaryPos: input.primaryPos,
      position6v6: input.position6v6,
      pitchMode: String(session.pitchMode || r.pitchMode || '6v6'),
      matchResult: String(session.result || r.matchResult || 'تعادل'),
      goals,
      assists,
      interceptions: safeNum(r.interceptions, 0),
      turnovers: safeNum(r.turnovers, 0),
      minutes: safeNum(r.minutes, 50),
      goalsConceded: oppScore,
    });

    out.push({
      ledgerId: expectedId,
      matchSessionId: sid,
      reportId,
      opponent: String(session.opponent || r.opponent || (isEn ? 'Official Match' : 'مباراة رسمية')),
      date: String(session.date || ''),
      pitchMode: calc.pitchMode,
      matchResult: calc.matchResult,
      roleAtMatch: calc.roleEvaluated,
      matchScore: calc.matchScore,
      scoreTenths: calc.scoreTenths,
      xpAwarded: calc.xpAwarded,
    });
  }

  return out;
}

// ==================== SAFE MIGRATION INSPECTOR (ZERO FAKE RETROACTIVE XP) ====================

export function buildEvolutionMigrationSummary(
  player: { id?: string; stats6?: Partial<Stats6> | null } | null | undefined,
  profile: EvolutionProfile | null | undefined,
  reports: Array<Record<string, unknown>>,
  lang: 'ar' | 'en' = 'ar'
): EvolutionMigrationSummary {
  const isEn = lang === 'en';
  const pid = String(player?.id || '');
  const hasLegacyCard = !player?.stats6 || typeof player.stats6 !== 'object';
  const playerReports = (reports || []).filter(
    (r) => r && String(r.playerId || '') === pid && r.verified === true
  );
  const linkedVerifiedReportsCount = playerReports.filter((r) => {
    const sid = String(r.matchSessionId || '').trim();
    return Boolean(sid && String(r.id || '') === buildEvolutionLedgerId(sid, pid));
  }).length;
  const unlinkedLegacyReportsCount = Math.max(0, playerReports.length - linkedVerifiedReportsCount);
  const needsInitialization = !profile;

  let noteAr = isEn
    ? 'Evolution profile is ready and counts only official verified match sessions.'
    : 'ملف التطور جاهز ويحتسب فقط المباريات الرسمية المرتبطة بسجل مباراة موثّق.';
  if (unlinkedLegacyReportsCount > 0) {
    noteAr = isEn
      ? `${unlinkedLegacyReportsCount} earlier report(s) are safely preserved in career history & stats; Evolution AP is earned strictly from verified match sessions to prevent inflation.`
      : `تم الحفاظ على ${unlinkedLegacyReportsCount} تقرير قديم في سجل المسيرة والإحصائيات بأمان، بينما يبدأ كسب نقاط التطور (AP) فقط من المباريات الرسمية المربوطة بجلسة مباراة موثّقة منعاً للتضخم.`;
  }

  return {
    needsInitialization,
    hasLegacyCard,
    verifiedReportsCount: playerReports.length,
    linkedVerifiedReportsCount,
    unlinkedLegacyReportsCount,
    noteAr,
  };
}

export function previewEffectiveOvr(
  baseStats6: Stats6,
  growthStats: Partial<Stats6> | null | undefined,
  primaryPos?: string | null,
  roleOverride?: PositionRole | '' | null,
  tacticalRoleId?: string | null
): { baseOvr: number; effectiveOvr: number; delta: number; effectiveStats6: Stats6 } {
  const effectiveStats6 = applyGrowthToStats6(baseStats6, growthStats);
  const baseOvr = computePositionWeightedOvr(baseStats6, primaryPos, roleOverride, tacticalRoleId);
  const effectiveOvr = computePositionWeightedOvr(
    effectiveStats6,
    primaryPos,
    roleOverride,
    tacticalRoleId
  );
  return {
    baseOvr,
    effectiveOvr,
    delta: effectiveOvr - baseOvr,
    effectiveStats6,
  };
}

// ==================== WINDOW EXPORT ====================

const MaydanEvolutionApi = {
  EVO_SCHEMA_VERSION,
  XP_PER_AP,
  EVO_STAT_CAP,
  EVO_MIN_XP,
  EVO_MAX_XP,
  RESPEC_COOLDOWN_DAYS,
  RESPEC_COOLDOWN_MS,
  CLAIM_COOLDOWN_MS,
  createZeroGrowthStats,
  createEmptyEvolutionProfile,
  sanitizeGrowthStats,
  normalizeEvolutionProfile,
  stepStatCost,
  cumStatCost,
  computeSingleStatGrowthCost,
  computeGrowthApCost,
  applyGrowthToStats6,
  computeNetXp,
  computeTotalEarnedAp,
  computeXpProgressToNextAp,
  buildEvolutionLedgerId,
  computeDeterministicEvoScoreAndXp,
  validateEvolutionAllocation,
  canRespecEvolution,
  buildRespecProfile,
  applyRevocationToProfile,
  handleBaseStatsChanged,
  findClaimableVerifiedMatches,
  buildEvolutionMigrationSummary,
  previewEffectiveOvr,
};

declare global {
  interface Window {
    MaydanEvolution?: typeof MaydanEvolutionApi;
  }
}

if (typeof window !== 'undefined') {
  window.MaydanEvolution = MaydanEvolutionApi;
}

export default MaydanEvolutionApi;
