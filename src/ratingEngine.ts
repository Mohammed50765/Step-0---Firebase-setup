// Realistic Anti-Inflation Player Rating Engine — Maydan 6v6 / 11v11
// Pure TypeScript, zero external dependencies, NaN & division-by-zero safe, all OVR/stats clamped 40–99.

export type Stat6Key = 'PAC' | 'SHO' | 'PAS' | 'DRI' | 'DEF' | 'PHY';

export interface Stats6 {
  PAC: number;
  SHO: number;
  PAS: number;
  DRI: number;
  DEF: number;
  PHY: number;
}

export type PositionRole = 'ST' | 'CAM' | 'WINGER' | 'CAM_WINGER' | 'CM' | 'DEF_CB' | 'GK';
export type DetailedMatchRole = 'ST' | 'WINGER' | 'CAM' | 'CM' | 'DEF_CB' | 'GK';
export type PitchMode = '5v5' | '6v6' | '7v7' | '11v11';
export type MatchResult = 'فوز' | 'تعادل' | 'خسارة';
export type FormArrow = 'up' | 'flat' | 'down';
export type ConfidenceTier = 'low' | 'medium' | 'high';

export const STAT6_KEYS: readonly Stat6Key[] = ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'] as const;

export const STAT6_META: Record<Stat6Key, { key: Stat6Key; labelAr: string; labelEn: string; shortLabel: string; shortLabelEn: string }> = {
  PAC: { key: 'PAC', labelAr: 'السرعة', labelEn: 'Pace', shortLabel: 'سرعة PAC', shortLabelEn: 'PAC' },
  SHO: { key: 'SHO', labelAr: 'التسديد', labelEn: 'Shooting', shortLabel: 'تسديد SHO', shortLabelEn: 'SHO' },
  PAS: { key: 'PAS', labelAr: 'التمرير', labelEn: 'Passing', shortLabel: 'تمرير PAS', shortLabelEn: 'PAS' },
  DRI: { key: 'DRI', labelAr: 'المراوغة', labelEn: 'Dribbling', shortLabel: 'مراوغة DRI', shortLabelEn: 'DRI' },
  DEF: { key: 'DEF', labelAr: 'الدفاع / التصدّي', labelEn: 'Defending', shortLabel: 'دفاع DEF', shortLabelEn: 'DEF' },
  PHY: { key: 'PHY', labelAr: 'القوة البدنية', labelEn: 'Physical', shortLabel: 'لياقة PHY', shortLabelEn: 'PHY' },
};

export const CREATION_BUDGET = 360;
export const STAT6_MIN = 40;
export const STAT6_MAX = 85;
export const OVR_MIN = 40;
export const OVR_MAX = 99;
export const ROLLING_WINDOW_MIN = 5;
export const ROLLING_WINDOW_MAX = 8;
export const DECLINE_CONSECUTIVE_MATCHES = 3;
export const FORM_WINDOW_MATCHES = 2;

export const PITCH_MODE_MULTIPLIER: Record<PitchMode, number> = {
  '5v5': 0.85,
  '6v6': 1.0,
  '7v7': 1.25,
  '11v11': 2.2,
};

export const TRAINING_ISOLATION_NOTE =
  'التمارين الفردية ومهام التحديات وسلاسل الالتزام تمنح XP شارات شخصية فقط، ولا ترفع التقييم الرسمي OVR أو نقاط التطور AP للبطاقة.';

export const TRAINING_ISOLATION_NOTE_EN =
  'Solo drills, challenges, and consistency streaks grant personal badge XP only and never raise official card OVR or Evolution AP.';

export interface PositionRoleInfo {
  role: PositionRole;
  code: string;
  labelAr: string;
  labelEn?: string;
  primaryStats: readonly Stat6Key[];
  secondaryStats: readonly Stat6Key[];
  weightSummaryAr: string;
  weightSummaryEn?: string;
}

export const POSITION_ROLE_META: Record<PositionRole, PositionRoleInfo> = {
  ST: {
    role: 'ST',
    code: 'ST',
    labelAr: 'مهاجم (ST)',
    labelEn: 'Striker (ST)',
    primaryStats: ['SHO', 'DRI', 'PAC'],
    secondaryStats: ['PAS', 'PHY', 'DEF'],
    weightSummaryAr: '70% (تسديد + مراوغة + سرعة) • 30% (تمرير + قوة + دفاع)',
    weightSummaryEn: '70% (SHO + DRI + PAC) • 30% (PAS + PHY + DEF)',
  },
  CAM: {
    role: 'CAM',
    code: 'CAM',
    labelAr: 'صانع ألعاب (CAM)',
    labelEn: 'Playmaker (CAM)',
    primaryStats: ['PAS', 'DRI'],
    secondaryStats: ['SHO', 'PAC', 'PHY', 'DEF'],
    weightSummaryAr: '70% (تمرير + مراوغة) • 30% (تسديد + سرعة + قوة + دفاع)',
    weightSummaryEn: '70% (PAS + DRI) • 30% (SHO + PAC + PHY + DEF)',
  },
  WINGER: {
    role: 'WINGER',
    code: 'RW/LW',
    labelAr: 'جناح هجومي (RW/LW)',
    labelEn: 'Attacking Winger (RW/LW)',
    primaryStats: ['PAC', 'DRI', 'SHO'],
    secondaryStats: ['PAS', 'PHY', 'DEF'],
    weightSummaryAr: '70% (سرعة + مراوغة + تسديد) • 30% (تمرير + قوة + دفاع)',
    weightSummaryEn: '70% (PAC + DRI + SHO) • 30% (PAS + PHY + DEF)',
  },
  CAM_WINGER: {
    role: 'CAM_WINGER',
    code: 'CAM',
    labelAr: 'صانع ألعاب / جناح (CAM/RW)',
    labelEn: 'Playmaker / Winger (CAM/RW)',
    primaryStats: ['PAS', 'DRI'],
    secondaryStats: ['PAC', 'SHO', 'DEF', 'PHY'],
    weightSummaryAr: '70% (تمرير + مراوغة) • 30% (سرعة + تسديد + دفاع + قوة)',
    weightSummaryEn: '70% (PAS + DRI) • 30% (PAC + SHO + DEF + PHY)',
  },
  CM: {
    role: 'CM',
    code: 'CM',
    labelAr: 'لاعب وسط (CM)',
    labelEn: 'Central Midfielder (CM)',
    primaryStats: ['PAS', 'DRI', 'PHY'],
    secondaryStats: ['DEF', 'SHO', 'PAC'],
    weightSummaryAr: '70% (تمرير + مراوغة + قوة بدنية) • 30% (دفاع + تسديد + سرعة)',
    weightSummaryEn: '70% (PAS + DRI + PHY) • 30% (DEF + SHO + PAC)',
  },
  DEF_CB: {
    role: 'DEF_CB',
    code: 'CB',
    labelAr: 'مدافع (DEF/CB)',
    labelEn: 'Defender (DEF/CB)',
    primaryStats: ['DEF', 'PHY'],
    secondaryStats: ['PAC', 'PAS', 'DRI', 'SHO'],
    weightSummaryAr: '70% (دفاع + قوة بدنية) • 30% (سرعة + تمرير + مراوغة + تسديد)',
    weightSummaryEn: '70% (DEF + PHY) • 30% (PAC + PAS + DRI + SHO)',
  },
  GK: {
    role: 'GK',
    code: 'GK',
    labelAr: 'حارس مرمى (GK)',
    labelEn: 'Goalkeeper (GK)',
    primaryStats: ['DEF', 'PHY'],
    secondaryStats: ['PAS', 'PAC'],
    weightSummaryAr: '70% (تصدّيات وتمركز DEF + ردة فعل PHY) • 30% (تمرير PAS + سرعة PAC)',
    weightSummaryEn: '70% (DEF Shot-Stopping + PHY Reflexes) • 30% (PAS + PAC)',
  },
};

export interface BudgetValidationResult {
  valid: boolean;
  total: number;
  budget: number;
  remaining: number;
  stats6: Stats6;
  errors: string[];
}

export interface VerifiedMatchInput {
  id?: string;
  goals?: number;
  assists?: number;
  interceptions?: number;
  saves?: number;
  keyPasses?: number;
  turnovers?: number;
  minutes?: number | null;
  pitchMode?: PitchMode | string;
  matchResult?: MatchResult | string;
  goalsConceded?: number | null;
  /** Optional snapshot of the position/role actually played in this match (prevents retroactive bias on role change). */
  roleAtMatch?: string | null;
  /** Collective post-match peer vote on 1–10 scale (optional). */
  peerVoteScore?: number | null;
  /** Must be explicitly true for official OVR & Evolution (draft/pending/rejected/cancelled/deleted excluded). */
  verified?: boolean;
  status?: 'draft' | 'verified' | 'pending' | 'rejected' | 'cancelled' | 'deleted' | string;
  createdAt?: number | string;
}

export interface MatchPerformanceBreakdown {
  matchScore: number;
  realStatsScore: number;
  peerVoteScoreNormalized: number | null;
  usedPeerVote: boolean;
  pitchMode: PitchMode;
  pitchMultiplier: number;
  cleanSheetBonus: number;
  roleEvaluated: DetailedMatchRole;
  cameoFactor: number;
  dataCompleteness: number;
}

export interface RealisticCardRatingInput {
  stats6?: Partial<Stats6> | null;
  /** Optional Evolution growth attributes (0..59 per stat). When supplied, separates Base Ability from Evolved Effective OVR without double-counting deltaFromMatches. */
  evolutionGrowth?: Partial<Stats6> | null;
  legacySkills?: Record<string, number> | null;
  primaryPos?: string;
  roleOverride?: PositionRole | '' | null;
  /** Optional granular 6v6 position code (GK | DEF | DM | CM | CAM | LW | RW | ST) */
  position6v6?: string | null;
  /** Optional granular 6v6 tactical role ID (e.g., st_poacher, st_false_9, wing_inverted) refining 70%/30% OVR weights. */
  tacticalRoleId?: string | null;
  verifiedMatches?: VerifiedMatchInput[] | null;
  /** Optional official Captain rating (1–10 scale from adminRatings), clearly separated from Self & Peer. */
  captainRatingScore?: number | null;
  /** Explicitly accepted and ignored in OVR math to prove training isolation. */
  trainingXp?: number;
  trainingStreak?: number;
  lang?: 'ar' | 'en';
}

export type SampleMaturity = 'none' | 'early' | 'developing' | 'stable';

export interface RatingHistoryEntry {
  date: string;
  selfOvr: number;
  performanceOvr: number | null;
  finalOvr: number;
  matchesCount: number;
  reason: string;
}

export interface RealisticCardRatingResult {
  baseOvr: number;
  /** Evolved effective OVR (baseStats6 + evolutionGrowth). Equals baseOvr when no evolutionGrowth is applied. */
  effectiveOvr: number;
  /** Effective 6-stat profile (baseStats6 + evolutionGrowth, clamped 40–99). */
  effectiveStats6: Stats6;
  /** Growth deltas applied per stat (0 when no evolutionGrowth). */
  evolutionGrowth: Stats6;
  /** OVR gain strictly from Player Evolution (effectiveOvr - baseOvr). */
  evolutionDelta: number;
  /** True when Evolution mode separated long-term progression from short-term match performance delta. */
  usedEvolutionLayer: boolean;
  finalOvr: number;
  /** Layer 1: Initial / Self-rated position-weighted OVR */
  selfLayerOvr: number;
  /** Layer 2: Field performance OVR (verified matches + peer votes + optional captain rating) */
  performanceLayerOvr: number | null;
  /** Normalized Captain rating (40–99) if provided */
  captainRatingNormalized: number | null;
  /** Sample-size maturity indicator */
  sampleMaturity: SampleMaturity;
  sampleMaturityLabel: string;
  /** Transparent rating confidence percentage (0–100) reflecting verified sample size & data completeness */
  confidencePct: number;
  confidenceTier: ConfidenceTier;
  confidenceLabelAr: string;
  /** Clear, auditable Arabic reasons explaining why the card moved or stayed steady */
  explanationReasons: string[];
  deltaFromMatches: number;
  declineApplied: boolean;
  declineDelta: number;
  formArrow: FormArrow;
  formIcon: string;
  formSymbol: string;
  formLabel: string;
  formDelta: number;
  windowMatchesUsed: number;
  totalVerifiedMatches: number;
  rollingAvgPerformance: number | null;
  diminishingBracket: '60-72' | '73-80' | '81-85' | '86+';
  positionRole: PositionRole;
  positionRoleInfo: PositionRoleInfo;
  stats6: Stats6;
  isLegacyDerived: boolean;
  trainingNote: string;
  matchBreakdowns: MatchPerformanceBreakdown[];
}

// ==================== SAFE MATH HELPERS ====================

export function safeNum(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function clamp(val: number, min: number, max: number): number {
  const n = safeNum(val, min);
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

export function safeDivide(numerator: number, denominator: number, fallback = 0): number {
  const num = safeNum(numerator, 0);
  const den = safeNum(denominator, 0);
  if (den === 0) return fallback;
  const out = num / den;
  return Number.isFinite(out) ? out : fallback;
}

export function sanitizePitchMode(mode?: string | null): PitchMode {
  const clean = String(mode || '').trim().toLowerCase();
  if (clean === '5v5' || clean === '6v6' || clean === '7v7' || clean === '11v11') {
    return clean;
  }
  return '6v6';
}

export function getPitchModeMultiplier(mode?: string | null): number {
  return PITCH_MODE_MULTIPLIER[sanitizePitchMode(mode)];
}

export function sanitizeMatchResult(res?: string | null): MatchResult {
  const r = String(res || '').trim().toLowerCase();
  if (r === 'فوز' || r === 'win') return 'فوز';
  if (r === 'خسارة' || r === 'loss') return 'خسارة';
  return 'تعادل';
}

// ==================== POSITION RESOLUTION ====================

export function resolvePositionRole(
  primaryPos?: string | null,
  roleOverride?: PositionRole | '' | null
): PositionRole {
  if (
    roleOverride === 'ST' ||
    roleOverride === 'CAM' ||
    roleOverride === 'WINGER' ||
    roleOverride === 'CAM_WINGER' ||
    roleOverride === 'CM' ||
    roleOverride === 'DEF_CB' ||
    roleOverride === 'GK'
  ) {
    return roleOverride;
  }

  const raw = String(primaryPos || '').trim().toLowerCase();
  if (raw.includes('حارس') || raw === 'gk') return 'GK';
  if (raw.includes('مدافع') || raw.includes('ظهير') || raw === 'cb' || raw === 'def') return 'DEF_CB';
  if (raw.includes('مهاجم') || raw === 'st' || raw === 'cf') return 'ST';
  if (
    raw.includes('جناح') ||
    raw.includes('صانع') ||
    raw === 'cam' ||
    raw === 'rw' ||
    raw === 'lw' ||
    raw === 'winger'
  ) {
    return 'CAM_WINGER';
  }
  return 'CM';
}

export function resolveDetailedMatchRole(
  primaryPos?: string | null,
  roleOverride?: PositionRole | string | '' | null,
  position6v6?: string | null
): DetailedMatchRole {
  const tryParse = (value?: string | null): DetailedMatchRole | null => {
    const raw = String(value || '').trim().toLowerCase();
    if (!raw) return null;
    if (raw === 'gk' || raw.includes('حارس')) return 'GK';
    if (raw === 'def_cb' || raw === 'def' || raw === 'cb' || raw.includes('مدافع') || raw.includes('ظهير')) return 'DEF_CB';
    if (raw === 'st' || raw === 'cf' || raw.includes('مهاجم')) return 'ST';
    if (raw === 'cam' || raw.includes('صانع')) return 'CAM';
    if (raw === 'winger' || raw === 'rw' || raw === 'lw' || raw.includes('جناح')) return 'WINGER';
    if (raw === 'cm' || raw === 'dm' || raw.includes('وسط')) return 'CM';
    if (raw === 'cam_winger') return 'CAM';
    return null;
  };
  return tryParse(roleOverride) || tryParse(position6v6) || tryParse(primaryPos) || 'CM';
}

// ==================== 360-POINT BUDGET & LEGACY BRIDGE ====================

export function getPresetStats6ForPosition(
  primaryPos?: string | null,
  roleOverride?: PositionRole | '' | null
): Stats6 {
  const role = resolvePositionRole(primaryPos, roleOverride);
  // Every preset sums to exactly 360 with each stat in [40, 85]
  switch (role) {
    case 'ST':
      return { PAC: 68, SHO: 74, PAS: 54, DRI: 66, DEF: 42, PHY: 56 }; // 360
    case 'CAM':
      return { PAC: 60, SHO: 62, PAS: 76, DRI: 74, DEF: 42, PHY: 46 }; // 360
    case 'WINGER':
      return { PAC: 74, SHO: 64, PAS: 62, DRI: 74, DEF: 40, PHY: 46 }; // 360
    case 'CAM_WINGER':
      return { PAC: 66, SHO: 60, PAS: 72, DRI: 72, DEF: 42, PHY: 48 }; // 360
    case 'CM':
      return { PAC: 56, SHO: 54, PAS: 70, DRI: 64, DEF: 54, PHY: 62 }; // 360
    case 'DEF_CB':
      return { PAC: 56, SHO: 42, PAS: 54, DRI: 48, DEF: 80, PHY: 80 }; // 360
    case 'GK':
      return { PAC: 50, SHO: 40, PAS: 60, DRI: 44, DEF: 84, PHY: 82 }; // 360
  }
}

export function deriveStats6FromLegacySkills(
  skills?: Record<string, number> | null
): Stats6 {
  if (!skills || typeof skills !== 'object') {
    return { PAC: 60, SHO: 60, PAS: 60, DRI: 60, DEF: 60, PHY: 60 };
  }
  const s = (k: string, fb = 6) => clamp(safeNum(skills[k], fb), 1, 10);
  // Map legacy 1..10 skills into realistic 40..99 range without wiping or inflating
  const scale = (avg10: number) => Math.round(clamp(avg10 * 10, OVR_MIN, OVR_MAX));
  return {
    PAC: scale(s('speed')),
    SHO: scale(s('shooting')),
    PAS: scale((s('passing') + s('vision')) / 2),
    DRI: scale((s('dribbling') + s('control')) / 2),
    DEF: scale((s('defending') + s('positioning')) / 2),
    PHY: scale((s('stamina') + s('teamwork')) / 2),
  };
}

export function normalizeStats6ToBudget(
  rawStats: Partial<Stats6> | null | undefined,
  targetBudget = CREATION_BUDGET
): Stats6 {
  const budget = Math.round(clamp(targetBudget, STAT6_MIN * 6, STAT6_MAX * 6));
  const working: Stats6 = {
    PAC: Math.round(clamp(safeNum(rawStats?.PAC, 60), STAT6_MIN, STAT6_MAX)),
    SHO: Math.round(clamp(safeNum(rawStats?.SHO, 60), STAT6_MIN, STAT6_MAX)),
    PAS: Math.round(clamp(safeNum(rawStats?.PAS, 60), STAT6_MIN, STAT6_MAX)),
    DRI: Math.round(clamp(safeNum(rawStats?.DRI, 60), STAT6_MIN, STAT6_MAX)),
    DEF: Math.round(clamp(safeNum(rawStats?.DEF, 60), STAT6_MIN, STAT6_MAX)),
    PHY: Math.round(clamp(safeNum(rawStats?.PHY, 60), STAT6_MIN, STAT6_MAX)),
  };

  let sum = STAT6_KEYS.reduce((acc, k) => acc + working[k], 0);
  let guard = 0;

  while (sum !== budget && guard < 1000) {
    guard++;
    if (sum > budget) {
      // Decrement highest stat above STAT6_MIN to preserve relative shape
      const candidate = [...STAT6_KEYS]
        .filter((k) => working[k] > STAT6_MIN)
        .sort((a, b) => working[b] - working[a])[0];
      if (!candidate) break;
      working[candidate] -= 1;
      sum -= 1;
    } else {
      // Increment lowest stat below STAT6_MAX to preserve balance
      const candidate = [...STAT6_KEYS]
        .filter((k) => working[k] < STAT6_MAX)
        .sort((a, b) => working[a] - working[b])[0];
      if (!candidate) break;
      working[candidate] += 1;
      sum += 1;
    }
  }

  return working;
}

export function mapStats6ToLegacySkills(
  stats6: Stats6,
  existingSkills?: Record<string, number> | null
): Record<string, number> {
  const to10 = (v: number) => Math.round(clamp(safeNum(v, 60) / 10, 1, 10));
  const base = existingSkills && typeof existingSkills === 'object' ? existingSkills : {};
  const pac = to10(stats6.PAC);
  const sho = to10(stats6.SHO);
  const pas = to10(stats6.PAS);
  const dri = to10(stats6.DRI);
  const def = to10(stats6.DEF);
  const phy = to10(stats6.PHY);

  return {
    ...base,
    speed: pac,
    shooting: sho,
    passing: pas,
    vision: pas,
    dribbling: dri,
    control: dri,
    defending: def,
    positioning: def,
    stamina: phy,
    teamwork: phy,
  };
}

export function validateCardCreationBudget(
  raw: Partial<Record<Stat6Key, unknown>> | null | undefined,
  lang: 'ar' | 'en' = 'ar'
): BudgetValidationResult {
  const isEn = lang === 'en';
  const errors: string[] = [];
  const stats6: Stats6 = {
    PAC: STAT6_MIN,
    SHO: STAT6_MIN,
    PAS: STAT6_MIN,
    DRI: STAT6_MIN,
    DEF: STAT6_MIN,
    PHY: STAT6_MIN,
  };

  let total = 0;

  for (const key of STAT6_KEYS) {
    const rawVal = raw ? raw[key] : undefined;
    const num = Number(rawVal);
    const statLabel = isEn ? STAT6_META[key].labelEn : STAT6_META[key].labelAr;
    if (!Number.isFinite(num)) {
      errors.push(
        isEn ? `Invalid value for ${statLabel} (${key})` : `قيمة غير صالحة في ${statLabel} (${key})`
      );
      stats6[key] = STAT6_MIN;
      total += STAT6_MIN;
      continue;
    }
    const rounded = Math.round(num);
    if (rounded < STAT6_MIN || rounded > STAT6_MAX) {
      errors.push(
        isEn
          ? `${statLabel} (${key}) must be between ${STAT6_MIN} and ${STAT6_MAX}`
          : `${statLabel} (${key}) يجب أن تكون بين ${STAT6_MIN} و ${STAT6_MAX}`
      );
    }
    stats6[key] = Math.round(clamp(rounded, STAT6_MIN, STAT6_MAX));
    total += rounded;
  }

  const remaining = CREATION_BUDGET - total;
  if (remaining > 0) {
    errors.push(
      isEn
        ? `${remaining} points remaining to reach ${CREATION_BUDGET} points.`
        : `تبقّى ${remaining} نقطة يجب توزيعها للوصول إلى ${CREATION_BUDGET} نقطة.`
    );
  } else if (remaining < 0) {
    errors.push(
      isEn
        ? `Budget exceeded by ${Math.abs(remaining)} points (max ${CREATION_BUDGET}).`
        : `تجاوزت الميزانية بمقدار ${Math.abs(remaining)} نقطة (الحد الأقصى ${CREATION_BUDGET}).`
    );
  }

  return {
    valid: errors.length === 0 && remaining === 0,
    total,
    budget: CREATION_BUDGET,
    remaining,
    stats6,
    errors,
  };
}

export function hasExplicitStats6(raw: unknown): raw is Stats6 {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return STAT6_KEYS.every((k) => Number.isFinite(Number(obj[k])));
}

// ==================== TACTICAL-ROLE WEIGHT OVERRIDES (70% PRIMARY / 30% SECONDARY) ====================
const TACTICAL_ROLE_WEIGHT_MAP: Record<string, { primary: readonly Stat6Key[]; secondary: readonly Stat6Key[]; weightSummaryAr: string }> = {
  gk_shot_stopper: { primary: ['DEF', 'PHY'], secondary: ['PAS', 'PAC'], weightSummaryAr: '70% (تصدّي وتمركز + ردّة فعل) + 30% (توزيع + خروج)' },
  gk_sweeper_keeper: { primary: ['DEF', 'PAC', 'PHY'], secondary: ['PAS', 'DRI'], weightSummaryAr: '70% (تمركز + سرعة خروج + ردّة فعل) + 30% (تمرير + تحكم)' },
  gk_ball_distributor: { primary: ['DEF', 'PAS', 'PHY'], secondary: ['DRI', 'PAC'], weightSummaryAr: '70% (تمركز + توزيع + ردّة فعل) + 30% (تحكم + سرعة)' },
  def_stopper: { primary: ['DEF', 'PHY'], secondary: ['PAC', 'PAS', 'DRI', 'SHO'], weightSummaryAr: '70% (دفاع + التحام بدني) + 30% (سرعة + تمرير + بقية الإحصائيات)' },
  def_cover: { primary: ['DEF', 'PAC', 'PHY'], secondary: ['PAS', 'DRI', 'SHO'], weightSummaryAr: '70% (دفاع + سرعة تغطية + لياقة) + 30% (تمرير + تحكم + تسديد)' },
  def_ball_playing: { primary: ['DEF', 'PAS', 'DRI'], secondary: ['PHY', 'PAC', 'SHO'], weightSummaryAr: '70% (دفاع + تمرير + هدوء بالكرة) + 30% (لياقة + سرعة + تسديد)' },
  dm_anchor: { primary: ['DEF', 'PHY', 'PAS'], secondary: ['DRI', 'PAC', 'SHO'], weightSummaryAr: '70% (دفاع + لياقة + تمرير) + 30% (تحكم + سرعة + تسديد)' },
  dm_ball_winner: { primary: ['DEF', 'PHY', 'PAC'], secondary: ['PAS', 'DRI', 'SHO'], weightSummaryAr: '70% (دفاع + لياقة + سرعة ضغط) + 30% (تمرير + مراوغة + تسديد)' },
  dm_deep_playmaker: { primary: ['PAS', 'DRI', 'DEF'], secondary: ['PHY', 'PAC', 'SHO'], weightSummaryAr: '70% (تمرير + تحكم + تمركز دفاعي) + 30% (لياقة + سرعة + تسديد)' },
  cm_box_to_box: { primary: ['PHY', 'PAS', 'DRI', 'DEF'], secondary: ['PAC', 'SHO'], weightSummaryAr: '70% (لياقة + تمرير + تحكم + دفاع) + 30% (سرعة + تسديد)' },
  cm_tempo_controller: { primary: ['PAS', 'DRI', 'PHY'], secondary: ['DEF', 'PAC', 'SHO'], weightSummaryAr: '70% (تمرير + تحكم + لياقة) + 30% (دفاع + سرعة + تسديد)' },
  cam_free_10: { primary: ['PAS', 'DRI'], secondary: ['SHO', 'PAC', 'PHY', 'DEF'], weightSummaryAr: '70% (تمرير + مراوغة وتحكم) + 30% (تسديد + سرعة + لياقة + دفاع)' },
  cam_advanced_creator: { primary: ['DRI', 'PAS', 'SHO'], secondary: ['PAC', 'PHY', 'DEF'], weightSummaryAr: '70% (مراوغة + تمرير + تسديد) + 30% (سرعة + لياقة + دفاع)' },
  cam_shadow_playmaker: { primary: ['SHO', 'DRI', 'PAS'], secondary: ['PAC', 'PHY', 'DEF'], weightSummaryAr: '70% (تسديد + تحكم + تمرير) + 30% (سرعة + لياقة + دفاع)' },
  wing_inverted: { primary: ['DRI', 'SHO', 'PAC'], secondary: ['PAS', 'PHY', 'DEF'], weightSummaryAr: '70% (مراوغة + تسديد + سرعة) + 30% (تمرير + لياقة + دفاع)' },
  wing_touchline: { primary: ['PAC', 'DRI', 'PAS'], secondary: ['SHO', 'PHY', 'DEF'], weightSummaryAr: '70% (سرعة + مراوغة + تمرير) + 30% (تسديد + لياقة + دفاع)' },
  wing_wide_creator: { primary: ['PAS', 'DRI'], secondary: ['PAC', 'SHO', 'PHY', 'DEF'], weightSummaryAr: '70% (تمرير + تحكم ومراوغة) + 30% (سرعة + تسديد + لياقة + دفاع)' },
  wing_pressing: { primary: ['PAC', 'PHY', 'DRI'], secondary: ['DEF', 'SHO', 'PAS'], weightSummaryAr: '70% (سرعة + لياقة + مراوغة) + 30% (دفاع + تسديد + تمرير)' },
  st_poacher: { primary: ['SHO', 'PAC', 'DRI'], secondary: ['PHY', 'PAS', 'DEF'], weightSummaryAr: '70% (تسديد + سرعة + تحكم) + 30% (لياقة + تمرير + دفاع)' },
  st_false_9: { primary: ['PAS', 'DRI', 'SHO'], secondary: ['PAC', 'PHY', 'DEF'], weightSummaryAr: '70% (تمرير + تحكم ومراوغة + تسديد) + 30% (سرعة + لياقة + دفاع)' },
  st_mobile_forward: { primary: ['PAC', 'SHO', 'DRI'], secondary: ['PHY', 'PAS', 'DEF'], weightSummaryAr: '70% (سرعة + تسديد + مراوغة) + 30% (لياقة + تمرير + دفاع)' },
  st_pressing_forward: { primary: ['PHY', 'SHO', 'PAC'], secondary: ['DEF', 'DRI', 'PAS'], weightSummaryAr: '70% (لياقة + تسديد + سرعة) + 30% (دفاع + تحكم + تمرير)' },
  st_linkup_striker: { primary: ['PHY', 'SHO', 'PAS'], secondary: ['DRI', 'PAC', 'DEF'], weightSummaryAr: '70% (بدنية وتثبيت + تسديد + تمرير ربط) + 30% (تحكم + سرعة + دفاع)' },
};

// ==================== POSITION-WEIGHTED OVR ====================

export function computePositionWeightedOvr(
  stats6: Partial<Stats6> | null | undefined,
  primaryPos?: string | null,
  roleOverride?: PositionRole | '' | null,
  tacticalRoleId?: string | null
): number {
  const role = resolvePositionRole(primaryPos, roleOverride);
  const s: Stats6 = {
    PAC: clamp(safeNum(stats6?.PAC, 60), OVR_MIN, OVR_MAX),
    SHO: clamp(safeNum(stats6?.SHO, 60), OVR_MIN, OVR_MAX),
    PAS: clamp(safeNum(stats6?.PAS, 60), OVR_MIN, OVR_MAX),
    DRI: clamp(safeNum(stats6?.DRI, 60), OVR_MIN, OVR_MAX),
    DEF: clamp(safeNum(stats6?.DEF, 60), OVR_MIN, OVR_MAX),
    PHY: clamp(safeNum(stats6?.PHY, 60), OVR_MIN, OVR_MAX),
  };

  const avg = (keys: readonly Stat6Key[]) => {
    const sum = keys.reduce((acc, k) => acc + s[k], 0);
    return safeDivide(sum, keys.length, 60);
  };

  const tacWeights = tacticalRoleId ? TACTICAL_ROLE_WEIGHT_MAP[tacticalRoleId] : undefined;
  const info = POSITION_ROLE_META[role];
  const primaryAvg = avg(tacWeights ? tacWeights.primary : info.primaryStats);
  const secondaryAvg = avg(tacWeights ? tacWeights.secondary : info.secondaryStats);
  const weighted = primaryAvg * 0.7 + secondaryAvg * 0.3;

  return Math.round(clamp(weighted, OVR_MIN, OVR_MAX));
}

// ==================== HYBRID MATCH PERFORMANCE (70% STATS + 30% PEER) ====================

export function computeMatchPerformanceScore(
  match: VerifiedMatchInput,
  primaryPos?: string | null,
  roleOverride?: PositionRole | '' | null,
  position6v6?: string | null
): MatchPerformanceBreakdown {
  // Respect historical roleAtMatch if recorded, preventing retroactive bias when a player changes position later
  const roleEvaluated = resolveDetailedMatchRole(
    primaryPos,
    match.roleAtMatch || roleOverride,
    position6v6
  );
  const pitchMode = sanitizePitchMode(match.pitchMode);
  const pitchMultiplier = getPitchModeMultiplier(pitchMode);
  const result = sanitizeMatchResult(match.matchResult);

  const goals = clamp(safeNum(match.goals, 0), 0, 20);
  const assists = clamp(safeNum(match.assists, 0), 0, 20);
  const interceptions = clamp(safeNum(match.interceptions, 0), 0, 40);
  const saves = clamp(safeNum(match.saves, 0), 0, 40);
  const keyPasses = clamp(safeNum(match.keyPasses, 0), 0, 30);
  const turnovers = clamp(safeNum(match.turnovers, 0), 0, 40);

  const hasMinutes =
    match.minutes !== null &&
    match.minutes !== undefined &&
    Number.isFinite(Number(match.minutes));
  const minutes = hasMinutes ? clamp(Number(match.minutes), 1, 180) : null;

  const hasConceded =
    match.goalsConceded !== null &&
    match.goalsConceded !== undefined &&
    Number.isFinite(Number(match.goalsConceded));
  const goalsConceded = hasConceded ? clamp(Number(match.goalsConceded), 0, 30) : null;

  // Role-calibrated offensive, defensive, and ball-security weights
  let goalW = 5.2;
  let assistW = 5.6;
  let attackCap = 24;
  let defW = 2.4;
  let defCap = 18;
  let keyPassW = 1.5;
  let keyPassCap = 8;
  let turnoverW = 1.1;

  if (roleEvaluated === 'ST') {
    goalW = 6.5;
    assistW = 4.5;
    attackCap = 34;
    defW = 0.7;
    defCap = 6;
    keyPassW = 0.8;
    keyPassCap = 4;
    turnoverW = 1.0;
  } else if (roleEvaluated === 'WINGER') {
    goalW = 6.0;
    assistW = 5.5;
    attackCap = 32;
    defW = 1.0;
    defCap = 8;
    keyPassW = 1.4;
    keyPassCap = 7;
    turnoverW = 1.0;
  } else if (roleEvaluated === 'CAM') {
    goalW = 5.5;
    assistW = 6.5;
    attackCap = 32;
    defW = 1.2;
    defCap = 9;
    keyPassW = 1.6;
    keyPassCap = 8;
    turnoverW = 1.0;
  } else if (roleEvaluated === 'DEF_CB') {
    goalW = 4.5;
    assistW = 4.0;
    attackCap = 18;
    defW = 2.5;
    defCap = 18;
    keyPassW = 1.0;
    keyPassCap = 5;
    turnoverW = 1.1;
  } else if (roleEvaluated === 'GK') {
    goalW = 4.0;
    assistW = 4.0;
    attackCap = 14;
    defW = 2.6;
    defCap = 20;
    keyPassW = 1.0;
    keyPassCap = 5;
    turnoverW = 1.0;
  }

  // Weighted goals & assists calibrated by pitch mode (5v5: 0.85, 6v6: 1.0, 7v7: 1.25, 11v11: 2.2)
  const offensiveContribution = (goals * goalW + assists * assistW) * pitchMultiplier;
  const cappedAttack = Math.min(attackCap, offensiveContribution);

  const defActions = roleEvaluated === 'GK' ? Math.max(interceptions, saves) : interceptions;
  let defensiveScore = Math.min(defCap, defActions * defW);
  if (keyPasses > 0) {
    defensiveScore += Math.min(keyPassCap, keyPasses * keyPassW);
  }
  // Midfield engine / ball-retention bonus for CM (removes CM invisible tax)
  if (
    roleEvaluated === 'CM' &&
    (minutes === null || minutes >= 25) &&
    interceptions >= 4 &&
    turnovers <= 2
  ) {
    defensiveScore += 4;
  }

  // Involvement-gated clean-sheet / goals-conceded bonus for DEF & GK (missing goalsConceded = honest 0)
  let cleanSheetBonus = 0;
  if ((roleEvaluated === 'DEF_CB' || roleEvaluated === 'GK') && goalsConceded !== null) {
    const involvementFactor =
      roleEvaluated === 'GK'
        ? clamp(0.45 + defActions * 0.14, 0.45, 1.0)
        : clamp(0.35 + defActions * 0.16, 0.35, 1.0);
    const isLowConceded =
      pitchMode === '11v11' || pitchMode === '7v7'
        ? goalsConceded <= 1
        : goalsConceded <= 2;
    const isHeavyConceded =
      pitchMode === '11v11'
        ? goalsConceded >= 4
        : pitchMode === '7v7'
          ? goalsConceded >= 5
          : goalsConceded >= 6;

    if (goalsConceded === 0) {
      const baseCs =
        roleEvaluated === 'GK'
          ? pitchMode === '11v11'
            ? 14
            : pitchMode === '5v5'
              ? 10
              : 12
          : pitchMode === '11v11'
            ? 13
            : pitchMode === '5v5'
              ? 10
              : 11;
      cleanSheetBonus = Number((baseCs * involvementFactor).toFixed(2));
    } else if (isLowConceded) {
      const lowBase = roleEvaluated === 'GK' ? 6 : 5;
      cleanSheetBonus = Number((lowBase * involvementFactor).toFixed(2));
    } else if (isHeavyConceded) {
      if (roleEvaluated === 'GK') {
        cleanSheetBonus = goalsConceded >= 7 ? -10 : -8;
      } else {
        cleanSheetBonus = goalsConceded >= 7 ? -9 : -7;
      }
    }
  }

  const turnoverPenalty = Math.min(12, turnovers * turnoverW);
  const individualDelta = cappedAttack + defensiveScore + cleanSheetBonus - turnoverPenalty;

  // Modest team result impact with poor-game-in-a-win guard & heroic-loss cushion
  let resultBonus = 1;
  if (result === 'فوز') {
    resultBonus = individualDelta < -3 ? 0 : 4;
  } else if (result === 'خسارة') {
    resultBonus = individualDelta >= 12 ? -1 : -3;
  }

  // Cameo / minutes dampening when minutes is explicitly provided and < 20
  const cameoFactor =
    minutes !== null && minutes < 20
      ? Number(clamp(0.35 + (minutes / 20) * 0.65, 0.35, 1.0).toFixed(3))
      : 1;

  const rawDelta = (individualDelta + resultBonus) * cameoFactor;
  const realStatsScore = Number(clamp(60 + rawDelta, OVR_MIN, OVR_MAX).toFixed(2));

  // 30% collective peer vote (1–10 mapped cleanly onto 40–99 scale)
  const rawPeer = match.peerVoteScore;
  const hasPeerVote =
    rawPeer !== null &&
    rawPeer !== undefined &&
    Number.isFinite(Number(rawPeer)) &&
    Number(rawPeer) >= 1 &&
    Number(rawPeer) <= 10;

  const peerVoteScoreNormalized = hasPeerVote
    ? Number(clamp(40 + ((Number(rawPeer) - 1) / 9) * 59, OVR_MIN, OVR_MAX).toFixed(2))
    : null;

  const hybridScore =
    peerVoteScoreNormalized !== null
      ? realStatsScore * 0.7 + peerVoteScoreNormalized * 0.3
      : realStatsScore;

  // Missing-data honesty score (0..1)
  const trackedSignals =
    (hasMinutes ? 0.25 : 0) +
    (hasConceded ? 0.25 : 0) +
    (hasPeerVote ? 0.3 : 0) +
    (match.interceptions !== undefined || match.turnovers !== undefined ? 0.2 : 0);
  const dataCompleteness = Number(clamp(trackedSignals, 0.2, 1).toFixed(2));

  return {
    matchScore: Number(clamp(hybridScore, OVR_MIN, OVR_MAX).toFixed(2)),
    realStatsScore,
    peerVoteScoreNormalized,
    usedPeerVote: hasPeerVote,
    pitchMode,
    pitchMultiplier,
    cleanSheetBonus,
    roleEvaluated,
    cameoFactor,
    dataCompleteness,
  };
}

// ==================== DIMINISHING RETURNS & REALISTIC PROGRESSION ====================

export function getDiminishingReturnsConfig(baseOvr: number): {
  bracket: '60-72' | '73-80' | '81-85' | '86+';
  positiveFactor: number;
  maxPositiveDelta: number;
} {
  const ovr = clamp(baseOvr, OVR_MIN, OVR_MAX);
  if (ovr <= 72) {
    return { bracket: '60-72', positiveFactor: 0.55, maxPositiveDelta: 6 };
  }
  if (ovr <= 80) {
    return { bracket: '73-80', positiveFactor: 0.35, maxPositiveDelta: 4 };
  }
  if (ovr <= 85) {
    return { bracket: '81-85', positiveFactor: 0.18, maxPositiveDelta: 2 };
  }
  return { bracket: '86+', positiveFactor: 0.08, maxPositiveDelta: 1 };
}

const UNVERIFIED_MATCH_STATUSES = new Set([
  'draft',
  'pending',
  'rejected',
  'cancelled',
  'deleted',
]);

export function isVerifiedMatch(match: VerifiedMatchInput | null | undefined): boolean {
  if (!match || typeof match !== 'object') return false;
  // Strict explicit verified === true (missing/undefined/false MUST NOT count!)
  if (match.verified !== true) return false;
  const st = String(match.status || '').trim().toLowerCase();
  if (st && UNVERIFIED_MATCH_STATUSES.has(st)) return false;
  return true;
}

const TACTICAL_ROLE_WEIGHT_EN: Record<string, string> = {
  gk_shot_stopper: '70% (DEF Shot-Stopping + PHY Reflexes) + 30% (PAS + PAC)',
  gk_sweeper_keeper: '70% (DEF Positioning + PAC Sweeping + PHY) + 30% (PAS + DRI)',
  gk_ball_distributor: '70% (DEF Positioning + PAS Distribution + PHY) + 30% (DRI + PAC)',
  def_stopper: '70% (DEF + PHY Duels) + 30% (PAC + PAS + Remaining)',
  def_cover: '70% (DEF + PAC Recovery + PHY) + 30% (PAS + DRI + SHO)',
  def_ball_playing: '70% (DEF + PAS + DRI Composure) + 30% (PHY + PAC + SHO)',
  dm_anchor: '70% (DEF + PHY + PAS) + 30% (DRI + PAC + SHO)',
  dm_ball_winner: '70% (DEF + PHY + PAC Press) + 30% (PAS + DRI + SHO)',
  dm_deep_playmaker: '70% (PAS + DRI + DEF Positioning) + 30% (PHY + PAC + SHO)',
  cm_box_to_box: '70% (PHY + PAS + DRI + DEF) + 30% (PAC + SHO)',
  cm_tempo_controller: '70% (PAS + DRI + PHY) + 30% (DEF + PAC + SHO)',
  cam_free_10: '70% (PAS + DRI Control) + 30% (SHO + PAC + PHY + DEF)',
  cam_advanced_creator: '70% (DRI + PAS + SHO) + 30% (PAC + PHY + DEF)',
  cam_shadow_playmaker: '70% (SHO + DRI + PAS) + 30% (PAC + PHY + DEF)',
  wing_inverted: '70% (DRI + SHO + PAC) + 30% (PAS + PHY + DEF)',
  wing_touchline: '70% (PAC + DRI + PAS) + 30% (SHO + PHY + DEF)',
  wing_wide_creator: '70% (PAS + DRI Control) + 30% (PAC + SHO + PHY + DEF)',
  wing_pressing: '70% (PAC + PHY + DRI) + 30% (DEF + SHO + PAS)',
  st_poacher: '70% (SHO + PAC + DRI) + 30% (PHY + PAS + DEF)',
  st_false_9: '70% (PAS + DRI + SHO) + 30% (PAC + PHY + DEF)',
  st_mobile_forward: '70% (PAC + SHO + DRI) + 30% (PHY + PAS + DEF)',
  st_pressing_forward: '70% (PHY + SHO + PAC) + 30% (DEF + DRI + PAS)',
  st_linkup_striker: '70% (PHY Hold-Up + SHO + PAS Link) + 30% (DRI + PAC + DEF)',
};

export function computeRealisticCardRating(
  input: RealisticCardRatingInput
): RealisticCardRatingResult {
  const isEn = input.lang === 'en';
  const role = resolvePositionRole(input.primaryPos, input.roleOverride);
  const baseRoleInfo = POSITION_ROLE_META[role];
  const tacWeights = input.tacticalRoleId ? TACTICAL_ROLE_WEIGHT_MAP[input.tacticalRoleId] : undefined;
  const tacWeightEn = input.tacticalRoleId ? TACTICAL_ROLE_WEIGHT_EN[input.tacticalRoleId] : undefined;
  const roleInfo: PositionRoleInfo = tacWeights
    ? {
        ...baseRoleInfo,
        primaryStats: tacWeights.primary,
        secondaryStats: tacWeights.secondary,
        weightSummaryAr: isEn && tacWeightEn ? tacWeightEn : tacWeights.weightSummaryAr,
        weightSummaryEn: tacWeightEn,
      }
    : baseRoleInfo;

  const isLegacyDerived = !hasExplicitStats6(input.stats6);
  const stats6: Stats6 = isLegacyDerived
    ? deriveStats6FromLegacySkills(input.legacySkills)
    : {
        PAC: Math.round(clamp(safeNum(input.stats6?.PAC, 60), OVR_MIN, OVR_MAX)),
        SHO: Math.round(clamp(safeNum(input.stats6?.SHO, 60), OVR_MIN, OVR_MAX)),
        PAS: Math.round(clamp(safeNum(input.stats6?.PAS, 60), OVR_MIN, OVR_MAX)),
        DRI: Math.round(clamp(safeNum(input.stats6?.DRI, 60), OVR_MIN, OVR_MAX)),
        DEF: Math.round(clamp(safeNum(input.stats6?.DEF, 60), OVR_MIN, OVR_MAX)),
        PHY: Math.round(clamp(safeNum(input.stats6?.PHY, 60), OVR_MIN, OVR_MAX)),
      };

  const usedEvolutionLayer = input.evolutionGrowth !== undefined && input.evolutionGrowth !== null;
  const evolutionGrowth: Stats6 = {
    PAC: usedEvolutionLayer ? Math.max(0, Math.floor(safeNum(input.evolutionGrowth?.PAC, 0))) : 0,
    SHO: usedEvolutionLayer ? Math.max(0, Math.floor(safeNum(input.evolutionGrowth?.SHO, 0))) : 0,
    PAS: usedEvolutionLayer ? Math.max(0, Math.floor(safeNum(input.evolutionGrowth?.PAS, 0))) : 0,
    DRI: usedEvolutionLayer ? Math.max(0, Math.floor(safeNum(input.evolutionGrowth?.DRI, 0))) : 0,
    DEF: usedEvolutionLayer ? Math.max(0, Math.floor(safeNum(input.evolutionGrowth?.DEF, 0))) : 0,
    PHY: usedEvolutionLayer ? Math.max(0, Math.floor(safeNum(input.evolutionGrowth?.PHY, 0))) : 0,
  };
  const effectiveStats6: Stats6 = {
    PAC: Math.round(clamp(stats6.PAC + evolutionGrowth.PAC, OVR_MIN, OVR_MAX)),
    SHO: Math.round(clamp(stats6.SHO + evolutionGrowth.SHO, OVR_MIN, OVR_MAX)),
    PAS: Math.round(clamp(stats6.PAS + evolutionGrowth.PAS, OVR_MIN, OVR_MAX)),
    DRI: Math.round(clamp(stats6.DRI + evolutionGrowth.DRI, OVR_MIN, OVR_MAX)),
    DEF: Math.round(clamp(stats6.DEF + evolutionGrowth.DEF, OVR_MIN, OVR_MAX)),
    PHY: Math.round(clamp(stats6.PHY + evolutionGrowth.PHY, OVR_MIN, OVR_MAX)),
  };

  const baseOvr = computePositionWeightedOvr(stats6, input.primaryPos, role, input.tacticalRoleId);
  const effectiveOvr = computePositionWeightedOvr(
    effectiveStats6,
    input.primaryPos,
    role,
    input.tacticalRoleId
  );
  const evolutionDelta = effectiveOvr - baseOvr;
  const diminishing = getDiminishingReturnsConfig(baseOvr);

  // Filter strictly verified matches only (draft/pending/rejected/cancelled/deleted & undefined excluded; training XP ignored!)
  const verifiedAll = Array.isArray(input.verifiedMatches)
    ? input.verifiedMatches.filter(isVerifiedMatch)
    : [];

  // Rolling window of last 5 to 8 verified matches (caps at 8 -> zero infinite grinding)
  const rollingWindow = verifiedAll.slice(-ROLLING_WINDOW_MAX);
  const matchBreakdowns = rollingWindow.map((m) =>
    computeMatchPerformanceScore(m, input.primaryPos, role, input.position6v6)
  );

  const windowCount = matchBreakdowns.length;
  const rollingAvgPerformance =
    windowCount > 0
      ? Number(
          safeDivide(
            matchBreakdowns.reduce((acc, b) => acc + b.matchScore, 0),
            windowCount,
            baseOvr
          ).toFixed(2)
        )
      : null;

  // Optional official Captain rating (1–10 -> 40–99), transparently separated from Self & Peer
  const rawCaptain = input.captainRatingScore;
  const hasCaptainRating =
    rawCaptain !== null &&
    rawCaptain !== undefined &&
    Number.isFinite(Number(rawCaptain)) &&
    Number(rawCaptain) >= 1 &&
    Number(rawCaptain) <= 10;
  const captainRatingNormalized = hasCaptainRating
    ? Number(clamp(40 + ((Number(rawCaptain) - 1) / 9) * 59, OVR_MIN, OVR_MAX).toFixed(1))
    : null;

  // Layer 2: Performance OVR (85% rolling verified matches + 15% Captain rating when both exist)
  const performanceLayerOvr: number | null =
    rollingAvgPerformance !== null && captainRatingNormalized !== null
      ? Math.round(clamp(rollingAvgPerformance * 0.85 + captainRatingNormalized * 0.15, OVR_MIN, OVR_MAX))
      : rollingAvgPerformance !== null
        ? Math.round(clamp(rollingAvgPerformance, OVR_MIN, OVR_MAX))
        : captainRatingNormalized !== null
          ? Math.round(clamp(captainRatingNormalized, OVR_MIN, OVR_MAX))
          : null;

  // Maturity weight ramps smoothly from 1..5 matches, full weight at 5..8 matches
  const maturityWeight = windowCount > 0 ? Math.min(1, safeDivide(windowCount, ROLLING_WINDOW_MIN, 0)) : 0;

  let sampleMaturity: SampleMaturity = 'none';
  let sampleMaturityLabel = isEn
    ? 'Baseline Rating Only — No Verified Matches Yet'
    : 'تقييم أولي فقط — لم تُوثّق مباريات بعد';
  if (windowCount >= ROLLING_WINDOW_MIN) {
    sampleMaturity = 'stable';
    sampleMaturityLabel = isEn
      ? `Stable Sample (${windowCount}/${ROLLING_WINDOW_MAX} Verified Matches)`
      : `عيّنة مستقرة (${windowCount}/${ROLLING_WINDOW_MAX} مباريات موثّقة)`;
  } else if (windowCount >= 3) {
    sampleMaturity = 'developing';
    sampleMaturityLabel = isEn
      ? `Developing Sample (${windowCount}/${ROLLING_WINDOW_MIN} Matches)`
      : `عيّنة قيد الاستقرار (${windowCount}/${ROLLING_WINDOW_MIN} مباريات)`;
  } else if (windowCount >= 1) {
    sampleMaturity = 'early';
    sampleMaturityLabel = isEn
      ? `Early Sample (${windowCount}/${ROLLING_WINDOW_MIN} — Capped Jumps for Fairness)`
      : `عيّنة مبكّرة (${windowCount}/${ROLLING_WINDOW_MIN} — قفزات محدودة لحماية العدالة)`;
  }

  // Explicit Confidence % (0..100) based on sample size, peer coverage, data completeness, and captain rating
  const peerCoverage =
    windowCount > 0
      ? safeDivide(matchBreakdowns.filter((b) => b.usedPeerVote).length, windowCount, 0)
      : 0;
  const avgCompleteness =
    windowCount > 0
      ? safeDivide(
          matchBreakdowns.reduce((acc, b) => acc + b.dataCompleteness, 0),
          windowCount,
          0
        )
      : 0;
  const rawConfidence =
    windowCount === 0
      ? hasCaptainRating
        ? 25
        : 15
      : 15 +
        Math.min(50, windowCount * 8) +
        Math.round(peerCoverage * 15) +
        Math.round(avgCompleteness * 12) +
        (hasCaptainRating ? 8 : 0);
  const confidencePct = Math.round(clamp(rawConfidence, 10, 100));
  const confidenceTier: ConfidenceTier =
    confidencePct >= 75 ? 'high' : confidencePct >= 45 ? 'medium' : 'low';
  const confidenceLabelAr = isEn
    ? confidenceTier === 'high'
      ? `High Confidence (${confidencePct}%) — Backed by Verified Matches & Complete Data`
      : confidenceTier === 'medium'
        ? `Medium Confidence (${confidencePct}%) — Accuracy Grows with More Verified Matches`
        : `Low Confidence (${confidencePct}%) — Early Baseline Sample`
    : confidenceTier === 'high'
      ? `ثقة عالية (${confidencePct}%) — مستند إلى مباريات موثّقة وبيانات مكتملة`
      : confidenceTier === 'medium'
        ? `ثقة متوسطة (${confidencePct}%) — تزداد الدقة مع مزيد من المباريات الموثّقة`
        : `ثقة منخفضة (${confidencePct}%) — عيّنة أولية غير مكتملة بعد`;

  let deltaFromMatches = 0;
  const effectivePerfSource =
    rollingAvgPerformance !== null && captainRatingNormalized !== null
      ? rollingAvgPerformance * 0.85 + captainRatingNormalized * 0.15
      : rollingAvgPerformance;

  if (effectivePerfSource !== null) {
    const rawGap = effectivePerfSource - baseOvr;
    // Anti-single-match-spike cap: 1 match -> max +1, 2 matches -> max +2
    const samplePosCap =
      windowCount <= 1
        ? 1
        : windowCount === 2
          ? Math.min(2, diminishing.maxPositiveDelta)
          : diminishing.maxPositiveDelta;
    if (rawGap > 0) {
      const scaled = rawGap * diminishing.positiveFactor * maturityWeight;
      deltaFromMatches = Math.round(Math.min(samplePosCap, scaled));
    } else if (rawGap < -6 && windowCount >= ROLLING_WINDOW_MIN) {
      // Mild negative pressure if sustained over a full rolling window
      deltaFromMatches = Math.max(-2, Math.round((rawGap + 6) * 0.15 * maturityWeight));
    }
  }

  // Realistic Decline: -1 to base OVR if last 3 consecutive verified matches are significantly below current level
  let declineApplied = false;
  let declineDelta = 0;
  if (matchBreakdowns.length >= DECLINE_CONSECUTIVE_MATCHES) {
    const lastThree = matchBreakdowns.slice(-DECLINE_CONSECUTIVE_MATCHES);
    const poorThreshold = (usedEvolutionLayer ? effectiveOvr : baseOvr) - 8;
    if (lastThree.every((b) => b.matchScore < poorThreshold)) {
      declineApplied = true;
      declineDelta = -1;
    }
  }

  // Zero Double-Counting: when Evolution layer is active, finalOvr is strictly effectiveOvr (Base + Earned Growth)
  // while match rating & form remain cleanly separated layers!
  const finalOvr = usedEvolutionLayer
    ? effectiveOvr
    : Math.round(clamp(baseOvr + deltaFromMatches + declineDelta, OVR_MIN, OVR_MAX));

  // Separate Form Arrow (last 2 verified matches ONLY — does NOT mutate base OVR)
  let formArrow: FormArrow = 'flat';
  let formIcon = '➖';
  let formSymbol = '▬';
  let formLabel = isEn ? 'Steady' : 'مستقر';
  let formDelta = 0;

  if (matchBreakdowns.length >= 1) {
    const formReferenceOvr = usedEvolutionLayer ? effectiveOvr : baseOvr;
    const lastTwo = matchBreakdowns.slice(-FORM_WINDOW_MATCHES);
    const lastTwoAvg = safeDivide(
      lastTwo.reduce((acc, b) => acc + b.matchScore, 0),
      lastTwo.length,
      formReferenceOvr
    );
    formDelta = Number((lastTwoAvg - formReferenceOvr).toFixed(1));
    if (formDelta >= 4) {
      formArrow = 'up';
      formIcon = '🟢';
      formSymbol = '▲';
      formLabel = isEn ? 'Rising' : 'صاعد';
    } else if (formDelta <= -4) {
      formArrow = 'down';
      formIcon = '🔴';
      formSymbol = '▼';
      formLabel = isEn ? 'Dipping' : 'نازل';
    }
  }

  // Transparent, auditable explanations for every card state
  const roleLabel = isEn ? (roleInfo.labelEn || roleInfo.labelAr) : roleInfo.labelAr;
  const explanationReasons: string[] = [];
  explanationReasons.push(
    isEn
      ? `Layer 1 (Base Ability ${baseOvr}): Weighted for ${roleLabel} (70% primary + 30% secondary) from a 360-point budget.`
      : `الطبقة 1 (القدرة الأساسية ${baseOvr}): موزون بمركز ${roleLabel} (70% أساسي + 30% ثانوي) من ميزانية 360 نقطة.`
  );
  if (usedEvolutionLayer) {
    explanationReasons.push(
      isEn
        ? evolutionDelta > 0
          ? `Layer 4 (Player Evolution ${effectiveOvr} / +${evolutionDelta}): Permanent upgrades from AP earned in official verified matches with zero double-counting.`
          : `Layer 4 (Player Evolution ${effectiveOvr}): No extra AP spent yet — earn verified match XP to unlock AP upgrades.`
        : evolutionDelta > 0
          ? `الطبقة 4 (تطور اللاعب ${effectiveOvr} / +${evolutionDelta}): ترقية دائمة من نقاط التطور AP المكتسبة عبر المباريات الرسمية دون ازدواجية احتساب.`
          : `الطبقة 4 (تطور اللاعب ${effectiveOvr}): لم تُصرف نقاط تطور إضافية بعد — تتطور البطاقة عبر كسب XP الموثّق وتحويله إلى AP.`
    );
  }
  if (windowCount === 0) {
    explanationReasons.push(
      isEn
        ? 'Layer 2 (Match Rating): Waiting for verified matches — initial rating is a baseline only.'
        : 'الطبقة 2 (تقييم المباريات): بانتظار تسجيل مباريات موثّقة — التقييم الأولي نقطة بداية فقط.'
    );
  } else {
    const peerUsedCount = matchBreakdowns.filter((b) => b.usedPeerVote).length;
    const peerNote = peerUsedCount > 0
      ? (isEn ? ' + Collective Peer Vote (30%)' : ' + تصويت زملاء جماعي (30%)')
      : '';
    const capNote = captainRatingNormalized !== null
      ? (isEn ? ` + Captain Rating (${Number(rawCaptain)}/10)` : ` + تقييم الكابتن (${Number(rawCaptain)}/10)`)
      : '';
    explanationReasons.push(
      isEn
        ? `Layer 2 (Performance ${performanceLayerOvr}): Avg of last ${windowCount} verified matches (${rollingAvgPerformance})${peerNote}${capNote}.`
        : `الطبقة 2 (الأداء ${performanceLayerOvr}): معدّل آخر ${windowCount} مباريات موثّقة (${rollingAvgPerformance})${peerNote}${capNote}.`
    );
  }
  if (!usedEvolutionLayer) {
    if (deltaFromMatches > 0) {
      explanationReasons.push(
        isEn
          ? `Gradual climb (+${deltaFromMatches}) after diminishing-returns curve (${diminishing.bracket}) and sample-stability guard.`
          : `ارتفاع تدريجي (+${deltaFromMatches}) بعد تطبيق منحنى تناقص العائد (${diminishing.bracket}) وحماية استقرار العيّنة.`
      );
    } else if (deltaFromMatches < 0) {
      explanationReasons.push(
        isEn
          ? `Gradual dip (${deltaFromMatches}) as rolling match performance is below base rating.`
          : `انخفاض تدريجي (${deltaFromMatches}) لأن الأداء الميداني في النافذة المتحرّكة أقل من التقييم الأساسي.`
      );
    } else if (windowCount > 0 && !declineApplied) {
      explanationReasons.push(
        isEn
          ? 'Card steady (±0): On-pitch form matches current level or sample window is still stabilizing.'
          : 'ثبات البطاقة (±0): أداؤك الميداني متوافق مع مستواك الحالي أو لم تتكوّن بعد نافذة كافية لتغيير كبير.'
      );
    }
  }
  if (declineApplied) {
    explanationReasons.push(
      isEn
        ? usedEvolutionLayer
          ? 'Form alert: Last 3 consecutive verified matches were noticeably below your current level.'
          : 'Realistic dip (-1): Last 3 consecutive verified matches were noticeably below your current level.'
        : usedEvolutionLayer
          ? 'تنبيه الفورمة: آخر 3 مباريات موثّقة متتالية كانت أقل بوضوح من مستواك الحالي.'
          : 'تراجع واقعي (-1): آخر 3 مباريات موثّقة متتالية كانت أقل بوضوح من مستواك الحالي.'
    );
  }
  if (windowCount > 0 && windowCount < ROLLING_WINDOW_MIN) {
    explanationReasons.push(
      isEn
        ? `Sample note: ${windowCount} of ${ROLLING_WINDOW_MIN} matches played for full stability (confidence ${confidencePct}%).`
        : `ملاحظة العيّنة: لعبت ${windowCount} من أصل ${ROLLING_WINDOW_MIN} مباريات لازمة للاستقرار الكامل، ومستوى الثقة الحالي ${confidencePct}%.`
    );
  }

  return {
    baseOvr,
    effectiveOvr,
    effectiveStats6,
    evolutionGrowth,
    evolutionDelta,
    usedEvolutionLayer,
    finalOvr,
    selfLayerOvr: baseOvr,
    performanceLayerOvr,
    captainRatingNormalized,
    sampleMaturity,
    sampleMaturityLabel,
    confidencePct,
    confidenceTier,
    confidenceLabelAr,
    explanationReasons,
    deltaFromMatches,
    declineApplied,
    declineDelta,
    formArrow,
    formIcon,
    formSymbol,
    formLabel,
    formDelta,
    windowMatchesUsed: windowCount,
    totalVerifiedMatches: verifiedAll.length,
    rollingAvgPerformance,
    diminishingBracket: diminishing.bracket,
    positionRole: role,
    positionRoleInfo: roleInfo,
    stats6,
    isLegacyDerived,
    trainingNote: isEn ? TRAINING_ISOLATION_NOTE_EN : TRAINING_ISOLATION_NOTE,
    matchBreakdowns,
  };
}

// ==================== ZERO-RULE-BREAKAGE LOCAL SIDECAR META ====================
// Keeps stats6 (360-pt cards), sub-role (CM vs CAM), and report pitchMode/result/conceded
// resiliently persisted in both Demo Mode and Firebase Mode without breaking deployed Firestore rules.

const RATING_SIDECAR_KEY = 'maydan_rating_meta_v1';

export interface PlayerRatingMeta {
  stats6?: Stats6;
  roleOverride?: PositionRole | '';
  /** Granular 6v6 position code (GK | DEF | DM | CM | CAM | LW | RW | ST) persisted cleanly alongside canonical Firestore primaryPos */
  position6v6?: string;
  secondaryPos6v6?: string;
  /** Selected Tactical Role ID (e.g. cam_free_10, wing_inverted, st_poacher) */
  tacticalRoleId?: string;
  /** Tracks first-entry player card creation status so onboarding shows once for new players and respects skip */
  cardOnboardingStatus?: 'completed' | 'skipped';
  /** Saved Player DNA Scout Draft result snapshot */
  scoutProfile?: {
    archetypeId: string;
    archetypeEn: string;
    archetypeAr: string;
    weaknessAr: string;
    tacticalSignatureAr: string;
    playStyleIds?: string[];
    gkTraitsAr?: string[];
    decisionAxes?: Record<string, number>;
    consistencyScore?: number;
    consistencyNoteAr?: string;
    completedAt?: string;
  };
  legacySkillsBackup?: Record<string, number>;
  ratingHistory?: RatingHistoryEntry[];
  updatedAt?: number;
}

export interface ReportRatingMeta {
  pitchMode: PitchMode;
  matchResult: MatchResult;
  goalsConceded: number | null;
}

export interface RatingSidecarStore {
  players: Record<string, PlayerRatingMeta>;
  reports: Record<string, ReportRatingMeta>;
  activePitchMode: PitchMode;
}

function defaultSidecar(): RatingSidecarStore {
  return { players: {}, reports: {}, activePitchMode: '6v6' };
}

export function loadRatingSidecar(): RatingSidecarStore {
  try {
    if (typeof localStorage === 'undefined') return defaultSidecar();
    const raw = localStorage.getItem(RATING_SIDECAR_KEY);
    if (!raw) return defaultSidecar();
    const parsed = JSON.parse(raw);
    return {
      players: parsed && typeof parsed.players === 'object' && parsed.players ? parsed.players : {},
      reports: parsed && typeof parsed.reports === 'object' && parsed.reports ? parsed.reports : {},
      activePitchMode: sanitizePitchMode(parsed?.activePitchMode),
    };
  } catch {
    return defaultSidecar();
  }
}

export function saveRatingSidecar(store: RatingSidecarStore): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(RATING_SIDECAR_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function getPlayerRatingMeta(playerId: string): PlayerRatingMeta | null {
  if (!playerId) return null;
  const store = loadRatingSidecar();
  return store.players[playerId] || null;
}

export function savePlayerRatingMeta(playerId: string, meta: PlayerRatingMeta): void {
  if (!playerId) return;
  const store = loadRatingSidecar();
  store.players[playerId] = {
    ...(store.players[playerId] || {}),
    ...meta,
    updatedAt: Date.now(),
  };
  saveRatingSidecar(store);
}

export function appendPlayerRatingHistory(
  playerId: string,
  entry: RatingHistoryEntry,
  maxEntries = 15
): RatingHistoryEntry[] {
  if (!playerId) return [];
  const store = loadRatingSidecar();
  const prev = store.players[playerId] || {};
  const list = Array.isArray(prev.ratingHistory) ? [...prev.ratingHistory] : [];
  const last = list[list.length - 1];
  const isSameSnapshot =
    last &&
    last.finalOvr === entry.finalOvr &&
    last.selfOvr === entry.selfOvr &&
    last.matchesCount === entry.matchesCount &&
    last.reason === entry.reason;
  if (!isSameSnapshot) {
    list.push({
      date: String(entry.date || new Date().toISOString().slice(0, 10)).slice(0, 10),
      selfOvr: Math.round(clamp(safeNum(entry.selfOvr, 60), OVR_MIN, OVR_MAX)),
      performanceOvr:
        entry.performanceOvr === null
          ? null
          : Math.round(clamp(safeNum(entry.performanceOvr, 60), OVR_MIN, OVR_MAX)),
      finalOvr: Math.round(clamp(safeNum(entry.finalOvr, 60), OVR_MIN, OVR_MAX)),
      matchesCount: Math.max(0, Math.round(safeNum(entry.matchesCount, 0))),
      reason: String(entry.reason || 'تحديث البطاقة').slice(0, 120),
    });
  }
  const trimmed = list.slice(-Math.max(5, maxEntries));
  store.players[playerId] = {
    ...prev,
    ratingHistory: trimmed,
    updatedAt: Date.now(),
  };
  saveRatingSidecar(store);
  return trimmed;
}

export interface ComparisonPlayerSummary {
  name: string;
  primaryPos: string;
  matchesCount: number;
  strengths: Array<{ key: Stat6Key; labelAr: string; val: number }>;
  focusArea: { key: Stat6Key; labelAr: string; val: number };
}

export interface RespectfulComparisonResult {
  playerA: ComparisonPlayerSummary;
  playerB: ComparisonPlayerSummary;
  samePosition: boolean;
  contextNote: string;
  sampleCaution: string;
}

const COMP_POS_EN: Record<string, string> = {
  'حارس مرمى': 'Goalkeeper',
  'مدافع': 'Defender',
  'لاعب وسط': 'Midfielder',
  'جناح': 'Winger',
  'مهاجم': 'Forward',
};

export function buildRespectfulComparisonSummary(
  pA: { name?: string; primaryPos?: string; stats6?: Partial<Stats6> | null; legacySkills?: Record<string, number> | null; matchesCount?: number },
  pB: { name?: string; primaryPos?: string; stats6?: Partial<Stats6> | null; legacySkills?: Record<string, number> | null; matchesCount?: number },
  lang: 'ar' | 'en' = 'ar'
): RespectfulComparisonResult {
  const isEn = lang === 'en';
  const summarize = (p: typeof pA): ComparisonPlayerSummary => {
    const s6 = hasExplicitStats6(p.stats6)
      ? {
          PAC: Math.round(clamp(safeNum(p.stats6?.PAC, 60), OVR_MIN, OVR_MAX)),
          SHO: Math.round(clamp(safeNum(p.stats6?.SHO, 60), OVR_MIN, OVR_MAX)),
          PAS: Math.round(clamp(safeNum(p.stats6?.PAS, 60), OVR_MIN, OVR_MAX)),
          DRI: Math.round(clamp(safeNum(p.stats6?.DRI, 60), OVR_MIN, OVR_MAX)),
          DEF: Math.round(clamp(safeNum(p.stats6?.DEF, 60), OVR_MIN, OVR_MAX)),
          PHY: Math.round(clamp(safeNum(p.stats6?.PHY, 60), OVR_MIN, OVR_MAX)),
        }
      : deriveStats6FromLegacySkills(p.legacySkills);
    const ranked = STAT6_KEYS.map((k) => ({
      key: k,
      labelAr: isEn ? STAT6_META[k].labelEn : STAT6_META[k].labelAr,
      val: s6[k],
    })).sort((a, b) => b.val - a.val);
    const rawPos = String(p.primaryPos || 'لاعب وسط');
    return {
      name: String(p.name || (isEn ? 'Player' : 'لاعب')),
      primaryPos: isEn ? (COMP_POS_EN[rawPos] || rawPos) : rawPos,
      matchesCount: Math.max(0, Math.round(safeNum(p.matchesCount, 0))),
      strengths: ranked.slice(0, 2),
      focusArea: ranked[ranked.length - 1],
    };
  };

  const playerA = summarize(pA);
  const playerB = summarize(pB);
  const samePosition = String(pA.primaryPos || 'لاعب وسط') === String(pB.primaryPos || 'لاعب وسط');
  const contextNote = isEn
    ? samePosition
      ? `Direct comparison within the same position (${playerA.primaryPos}) — highlights strengths and mutual growth areas.`
      : `Cross-position comparison (${playerA.primaryPos} vs ${playerB.primaryPos}) — each 6v6 role demands different traits.`
    : samePosition
      ? `مقارنة مباشرة ضمن نفس المركز (${playerA.primaryPos}) — تساعد على إبراز نقاط التميّز وفرص التطوير المتبادل.`
      : `مقارنة بين مركزين مختلفين (${playerA.primaryPos} مقابل ${playerB.primaryPos}) — لكل مركز دور مختلف في السداسي، فتفوّق مهارة يعكس طبيعة الدور لا الأفضلية المطلقة.`;

  const minMatches = Math.min(playerA.matchesCount, playerB.matchesCount);
  const diffMatches = Math.abs(playerA.matchesCount - playerB.matchesCount);
  let sampleCaution = isEn
    ? 'Sample size is balanced for a fair comparison.'
    : 'حجم العيّنة مناسب لقراءة متوازنة بين اللاعبين.';
  if (minMatches < ROLLING_WINDOW_MIN) {
    sampleCaution = isEn
      ? `Early sample note: at least one player has fewer than ${ROLLING_WINDOW_MIN} verified matches, so baseline stats carry more weight.`
      : `تنبيه عيّنة مبكّرة: أحد اللاعبين لعب أقل من ${ROLLING_WINDOW_MIN} مباريات موثّقة، لذا تعتمد القراءة بدرجة أكبر على التوزيع الأولي.`;
  } else if (diffMatches >= 4) {
    sampleCaution = isEn
      ? `Match sample gap (${playerA.matchesCount} vs ${playerB.matchesCount} verified matches) — keep experience gap in mind.`
      : `يوجد فرق في عدد المباريات الموثّقة (${playerA.matchesCount} مقابل ${playerB.matchesCount})، يُنصح بمراعاة ذلك عند القراءة.`;
  }

  return { playerA, playerB, samePosition, contextNote, sampleCaution };
}

export function getReportKey(rep: { id?: string; playerId?: string; opponent?: string; goals?: number; assists?: number; minutes?: number }): string {
  if (rep.id) return String(rep.id);
  return `${rep.playerId || 'p'}_${rep.opponent || 'm'}_${safeNum(rep.goals)}_${safeNum(rep.assists)}_${safeNum(rep.minutes)}`;
}

export function getReportRatingMeta(rep: Parameters<typeof getReportKey>[0]): ReportRatingMeta | null {
  const store = loadRatingSidecar();
  return store.reports[getReportKey(rep)] || null;
}

export function saveReportRatingMeta(
  rep: Parameters<typeof getReportKey>[0],
  meta: ReportRatingMeta
): void {
  const store = loadRatingSidecar();
  store.reports[getReportKey(rep)] = {
    pitchMode: sanitizePitchMode(meta.pitchMode),
    matchResult: sanitizeMatchResult(meta.matchResult),
    goalsConceded:
      meta.goalsConceded !== null &&
      meta.goalsConceded !== undefined &&
      Number.isFinite(Number(meta.goalsConceded))
        ? Math.round(clamp(Number(meta.goalsConceded), 0, 30))
        : null,
  };
  saveRatingSidecar(store);
}

export function getActivePitchMode(): PitchMode {
  return loadRatingSidecar().activePitchMode;
}

export function setActivePitchMode(mode: string): PitchMode {
  const clean = sanitizePitchMode(mode);
  const store = loadRatingSidecar();
  store.activePitchMode = clean;
  saveRatingSidecar(store);
  return clean;
}

// ==================== WINDOW EXPORT ====================

const MaydanRatingApi = {
  STAT6_KEYS,
  STAT6_META,
  CREATION_BUDGET,
  STAT6_MIN,
  STAT6_MAX,
  OVR_MIN,
  OVR_MAX,
  ROLLING_WINDOW_MIN,
  ROLLING_WINDOW_MAX,
  PITCH_MODE_MULTIPLIER,
  POSITION_ROLE_META,
  TRAINING_ISOLATION_NOTE,
  TRAINING_ISOLATION_NOTE_EN,
  safeNum,
  clamp,
  safeDivide,
  sanitizePitchMode,
  getPitchModeMultiplier,
  sanitizeMatchResult,
  resolvePositionRole,
  resolveDetailedMatchRole,
  getPresetStats6ForPosition,
  deriveStats6FromLegacySkills,
  normalizeStats6ToBudget,
  mapStats6ToLegacySkills,
  validateCardCreationBudget,
  hasExplicitStats6,
  computePositionWeightedOvr,
  computeMatchPerformanceScore,
  getDiminishingReturnsConfig,
  isVerifiedMatch,
  computeRealisticCardRating,
  loadRatingSidecar,
  getPlayerRatingMeta,
  savePlayerRatingMeta,
  appendPlayerRatingHistory,
  buildRespectfulComparisonSummary,
  getReportKey,
  getReportRatingMeta,
  saveReportRatingMeta,
  getActivePitchMode,
  setActivePitchMode,
};

declare global {
  interface Window {
    MaydanRating?: typeof MaydanRatingApi;
  }
}

if (typeof window !== 'undefined') {
  window.MaydanRating = MaydanRatingApi;
}

export default MaydanRatingApi;
