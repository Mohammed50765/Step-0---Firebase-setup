import type { AppLang } from './i18n';

export const TEAM_ID = 'main';
export const ROYAL_PRIMARY = '#FACC15';
export const ROYAL_SECONDARY = '#EAB308';
export const MAX_PENDING_JOIN_REQUESTS = 25;

export const SKILL_KEYS = [
  'speed',
  'shooting',
  'passing',
  'dribbling',
  'defending',
  'stamina',
  'vision',
  'teamwork',
  'control',
  'positioning',
] as const;

export type SkillKey = (typeof SKILL_KEYS)[number];
export type SkillsMap = Record<SkillKey, number>;

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function clampStr(value: unknown, maxLength: number): string {
  const s = String(value ?? '').trim();
  return s.length > maxLength ? s.slice(0, maxLength) : s;
}

export function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeImageDataUrl(url: unknown, maxLen = 250000): string {
  if (typeof url !== 'string' || !url) return '';
  const trimmed = url.trim();
  if (trimmed.length > maxLen) return '';
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return '';
  }
  return trimmed;
}

export function sanitizeHexColor(color: unknown, fallback: string): string {
  if (typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim())) {
    return color.trim();
  }
  return fallback;
}

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars -> exact bitmask (0..31), zero modulo bias
export const MIN_INVITE_CODE_LEN = 8;
export const MAX_INVITE_CODE_LEN = 20;

/**
 * Generates a cryptographically strong, unguessable team invitation code using Web Crypto API.
 * Default format: "MDN-K7P4-X9Q2" (13 chars total, 11 alphanumeric chars, 40-bit CSPRNG entropy).
 */
export function generateSecureInviteCode(rawLength = 12, lang: AppLang = 'ar'): string {
  const len = Math.max(8, Math.min(16, Math.round(rawLength)));
  const bytes = new Uint8Array(len);
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== 'function') {
    throw new Error(
      lang === 'en'
        ? 'Web Crypto API (crypto.getRandomValues) is unavailable to generate a secure invite code'
        : 'Web Crypto API (crypto.getRandomValues) غير متوفر لتوليد كود دعوة آمن'
    );
  }
  cryptoApi.getRandomValues(bytes);
  let raw = '';
  for (let i = 0; i < len; i++) {
    raw += INVITE_ALPHABET[bytes[i] & 31];
  }
  // Sleek Royal Maydan format: MDN-XXXX-XXXX (13 chars total, 11 alphanumeric chars >= 10)
  if (len === 12 || len === 8) {
    return `MDN-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
  }
  return raw;
}

export function normalizeUnicodeCodeText(raw: unknown): string {
  return String(raw ?? '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u2010-\u2015\u2212\u0640\uFE58\uFE63\uFF0D]/g, '-');
}

export function sanitizeInviteCode(code: unknown): string {
  const clean = normalizeUnicodeCodeText(code)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
  if (clean.length >= MIN_INVITE_CODE_LEN && clean.length <= MAX_INVITE_CODE_LEN) return clean;
  return '';
}

export function sanitizeDateStr(dateStr: unknown): string {
  const s = String(dateStr ?? '').trim().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return new Date().toISOString().slice(0, 10);
}

const VALID_POS = new Set(['حارس مرمى', 'مدافع', 'لاعب وسط', 'جناح', 'مهاجم']);
const VALID_SECONDARY_POS = new Set(['لا يوجد', 'حارس مرمى', 'مدافع', 'لاعب وسط', 'جناح', 'مهاجم']);
const VALID_FOOT = new Set(['يمين', 'يسار', 'كلتاهما']);
const VALID_FORMATIONS = new Set([
  '2-2-1', '1-2-2', '2-1-2', '3-1-1', '1-3-1',
  '1-2-1', '2-2', '1-1-2',
  '2-3-1', '3-2-1', '2-2-2',
  '4-3-3', '4-2-3-1', '3-5-2', '4-4-2',
]);

export function sanitizePrimaryPos(pos: unknown): string {
  const s = String(pos ?? '').trim();
  return VALID_POS.has(s) ? s : 'لاعب وسط';
}

export function sanitizeSecondaryPos(pos: unknown): string {
  const s = String(pos ?? '').trim();
  return VALID_SECONDARY_POS.has(s) ? s : 'لا يوجد';
}

export function sanitizeFoot(foot: unknown): string {
  const s = String(foot ?? '').trim();
  return VALID_FOOT.has(s) ? s : 'يمين';
}

export function sanitizeFormation(form: unknown): string {
  const s = String(form ?? '').trim();
  return VALID_FORMATIONS.has(s) ? s : '2-2-1';
}

export function sanitizeStarId(starId: unknown): string {
  const s = String(starId ?? '').trim().toLowerCase();
  if (!s) return '';
  return /^[a-z0-9_]{1,40}$/.test(s) ? s : '';
}

export function sanitizeSkills(raw: Record<string, unknown> | undefined, maxCap = 10): SkillsMap {
  const out = {} as SkillsMap;
  for (const key of SKILL_KEYS) {
    out[key] = Math.round(clampNum(raw?.[key], 1, maxCap, 6));
  }
  return out;
}

export const STAT6_KEYS = ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'] as const;
export type Stat6Key = (typeof STAT6_KEYS)[number];
export type Stats6Map = Record<Stat6Key, number>;

const VALID_ROLE_OVERRIDES = new Set(['', 'ST', 'CAM', 'WINGER', 'CAM_WINGER', 'CM', 'DEF_CB', 'GK']);
const VALID_POS6V6 = new Set(['', 'GK', 'DEF', 'DM', 'CM', 'CAM', 'LW', 'RW', 'ST']);
const VALID_ROLE_AT_MATCH = new Set(['', 'GK', 'DEF_CB', 'CM', 'CAM', 'WINGER', 'ST']);
const VALID_MATCH_RESULTS = new Set(['فوز', 'تعادل', 'خسارة']);

export function sanitizeStats6(raw: unknown): Stats6Map | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const out: Stats6Map = { PAC: 60, SHO: 60, PAS: 60, DRI: 60, DEF: 60, PHY: 60 };
  let sum = 0;
  for (const k of STAT6_KEYS) {
    const v = Math.round(Number(obj[k]));
    if (!Number.isFinite(v) || v < 40 || v > 85) return null;
    out[k] = v;
    sum += v;
  }
  if (sum !== 360) return null;
  return out;
}

export function stats6ToLegacySkills(s6: Stats6Map): SkillsMap {
  const to10 = (v: number) => Math.max(1, Math.min(10, Math.round(v / 10)));
  return {
    speed: to10(s6.PAC),
    shooting: to10(s6.SHO),
    passing: to10(s6.PAS),
    dribbling: to10(s6.DRI),
    defending: to10(s6.DEF),
    stamina: to10(s6.PHY),
    vision: to10(s6.PAS),
    teamwork: to10((s6.PAS + s6.PHY) / 2),
    control: to10(s6.DRI),
    positioning: to10((s6.SHO + s6.DEF) / 2),
  };
}

export function sanitizeRoleOverride(raw: unknown): string {
  const s = String(raw ?? '').trim();
  return VALID_ROLE_OVERRIDES.has(s) ? s : '';
}

export function sanitizePosition6v6(raw: unknown): string {
  const s = String(raw ?? '').trim().toUpperCase();
  return VALID_POS6V6.has(s) ? s : '';
}

export function sanitizeTacticalRoleId(raw: unknown): string {
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return '';
  return /^[a-z0-9_]{2,40}$/.test(s) ? s : '';
}

export function sanitizeRoleAtMatch(raw: unknown): string {
  const s = String(raw ?? '').trim().toUpperCase();
  if (VALID_ROLE_AT_MATCH.has(s)) return s;
  const lower = String(raw ?? '').trim().toLowerCase();
  if (lower.includes('حارس') || lower === 'gk') return 'GK';
  if (lower.includes('مدافع') || lower.includes('ظهير') || lower === 'def' || lower === 'cb') return 'DEF_CB';
  if (lower.includes('مهاجم') || lower === 'st' || lower === 'cf') return 'ST';
  if (lower.includes('صانع') || lower === 'cam') return 'CAM';
  if (lower.includes('جناح') || lower === 'rw' || lower === 'lw' || lower === 'winger') return 'WINGER';
  if (lower.includes('وسط') || lower === 'cm' || lower === 'dm') return 'CM';
  return '';
}

export function sanitizePitchMode(raw: unknown): '5v5' | '6v6' | '7v7' | '11v11' {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === '5v5' || s === '6v6' || s === '7v7' || s === '11v11') return s;
  return '6v6';
}

export function sanitizeMatchResult(raw: unknown): 'فوز' | 'تعادل' | 'خسارة' {
  const s = String(raw ?? '').trim();
  return VALID_MATCH_RESULTS.has(s) ? (s as 'فوز' | 'تعادل' | 'خسارة') : 'فوز';
}

export function computePeerAggregate(stat: { count?: number; totalScore?: number } | null | undefined): { avg: string; count: number } | null {
  if (!stat) return null;
  const count = Number(stat.count || 0);
  const total = Number(stat.totalScore || 0);
  if (count < 3 || total <= 0) return null;
  return {
    avg: (total / count).toFixed(1),
    count,
  };
}

export function stripSensitivePlayerFields<T extends Record<string, unknown>>(player: T): Omit<T, 'pin' | 'pinHash'> {
  const copy = { ...player };
  delete copy.pin;
  delete copy.pinHash;
  return copy;
}

export interface CleanBackupPayload {
  settings: {
    appName: string;
    teamName: string;
    primaryColor: string;
    secondaryColor: string;
    logo: string;
    inviteCode: string;
    requireApproval: boolean;
    lockSkills: boolean;
    themeVersion: string;
  };
  players: Array<Record<string, unknown>>;
  pendingPlayers: Array<Record<string, unknown>>;
  matches: Array<Record<string, unknown>>;
  reports: Array<Record<string, unknown>>;
  readiness: Array<Record<string, unknown>>;
  attendance: Array<Record<string, unknown>>;
  injuries: Array<Record<string, unknown>>;
  peerRatings: Array<Record<string, unknown>>;
  adminRatings: Array<Record<string, unknown>>;
  tactics: { formation: string; slots: Record<string, string> };
  suggestions: Array<{ id?: string; text: string }>;
}

export function sanitizeBackupImport(raw: unknown, lang: AppLang = 'ar'): CleanBackupPayload {
  const en = lang === 'en';
  if (!raw || typeof raw !== 'object') {
    throw new Error(en ? 'Invalid backup file' : 'ملف النسخة الاحتياطية غير صالح');
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.players) || !obj.settings || typeof obj.settings !== 'object') {
    throw new Error(
      en ? 'Backup file does not contain valid team data' : 'ملف النسخة الاحتياطية لا يحتوي على بيانات صالحة'
    );
  }
  const st = obj.settings as Record<string, unknown>;
  const defaultAppName = en ? 'MAYDAN 6v6' : 'ميدان 6v6';
  const defaultTeamName = en ? '6-a-Side Squad' : 'فريق السداسي';
  const settings = {
    appName: clampStr(st.appName || defaultAppName, 60) || defaultAppName,
    teamName: clampStr(st.teamName || defaultTeamName, 80) || defaultTeamName,
    primaryColor: sanitizeHexColor(st.primaryColor, ROYAL_PRIMARY),
    secondaryColor: sanitizeHexColor(st.secondaryColor, ROYAL_SECONDARY),
    logo: sanitizeImageDataUrl(st.logo, 180000),
    inviteCode: sanitizeInviteCode(st.inviteCode) || generateSecureInviteCode(12, lang),
    requireApproval: typeof st.requireApproval === 'boolean' ? st.requireApproval : true,
    lockSkills: typeof st.lockSkills === 'boolean' ? st.lockSkills : false,
    themeVersion: 'royal_v2',
  };

  const players = obj.players
    .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
    .slice(0, 60)
    .map((p, idx) => {
      const cleanId = String(p.id || `p_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '') || `p_${idx + 1}`;
      const photo = sanitizeImageDataUrl(p.photo, 250000);
      return {
        id: cleanId.slice(0, 128),
        ownerUid: typeof p.ownerUid === 'string' ? p.ownerUid.slice(0, 128) : '',
        name: clampStr(p.name || 'لاعب', 80) || 'لاعب',
        role: p.role === 'admin' ? 'admin' : 'player',
        jersey: Math.round(clampNum(p.jersey, 0, 99, idx + 1)),
        age: Math.round(clampNum(p.age, 10, 70, 18)),
        height: Math.round(clampNum(p.height, 100, 230, 175)),
        weight: Math.round(clampNum(p.weight, 30, 160, 70)),
        foot: sanitizeFoot(p.foot),
        primaryPos: sanitizePrimaryPos(p.primaryPos),
        secondaryPos: sanitizeSecondaryPos(p.secondaryPos),
        photo,
        hasPhoto: Boolean(photo),
        photoZoom: Math.round(clampNum(p.photoZoom, 90, 160, 105)),
        photoY: Math.round(clampNum(p.photoY, 0, 60, 18)),
        skills: sanitizeSkills(p.skills as Record<string, unknown> | undefined, 10),
        ...(sanitizeStats6(p.stats6) ? { stats6: sanitizeStats6(p.stats6) } : {}),
        roleOverride: sanitizeRoleOverride(p.roleOverride),
        top3Strengths: clampStr(p.top3Strengths, 200),
        weak3Points: clampStr(p.weak3Points, 200),
        seasonGoal: clampStr(p.seasonGoal, 200),
        availability: clampStr(p.availability, 120),
        availableStatus: p.availableStatus === 'unavailable' ? 'unavailable' : 'available',
        roleModelStarId: sanitizeStarId(p.roleModelStarId),
      };
    });

  const matches = (Array.isArray(obj.matches) ? obj.matches : [])
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
    .slice(0, 300)
    .map((m, idx) => {
      const ourScore = Math.round(clampNum(m.ourScore, 0, 99, 0));
      const oppScore = Math.round(clampNum(m.oppScore, 0, 99, 0));
      return {
        id: String(m.id || `m_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '') || `m_${idx + 1}`,
        date: sanitizeDateStr(m.date),
        opponent: clampStr(m.opponent || 'خصم', 80) || 'خصم',
        ourScore,
        oppScore,
        result: ourScore > oppScore ? 'فوز' : ourScore < oppScore ? 'خسارة' : 'تعادل',
      };
    });

  const reports = (Array.isArray(obj.reports) ? obj.reports : [])
    .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
    .slice(0, 500)
    .map((r, idx) => ({
      id: String(r.id || `rep_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '') || `rep_${idx + 1}`,
      playerId: String(r.playerId || 'p_1').replace(/[^a-zA-Z0-9_-]/g, '') || 'p_1',
      ownerUid: typeof r.ownerUid === 'string' ? r.ownerUid.slice(0, 128) : '',
      opponent: clampStr(r.opponent || 'مباراة', 80) || 'مباراة',
      goals: Math.round(clampNum(r.goals, 0, 12, 0)),
      assists: Math.round(clampNum(r.assists, 0, 12, 0)),
      minutes: Math.round(clampNum(r.minutes, 1, 180, 50)),
      interceptions: Math.round(clampNum(r.interceptions, 0, 60, 0)),
      turnovers: Math.round(clampNum(r.turnovers, 0, 60, 0)),
      rating: Math.round(clampNum(r.rating, 1, 10, 7)),
      rpe: Math.round(clampNum(r.rpe, 1, 10, 7)),
      bestMoment: clampStr(r.bestMoment, 200),
      worstMoment: clampStr(r.worstMoment, 200),
      motmVote: clampStr(r.motmVote, 128),
      pitchMode: sanitizePitchMode(r.pitchMode),
      matchResult: sanitizeMatchResult(r.matchResult),
      goalsConceded: Math.round(clampNum(r.goalsConceded, 0, 30, 0)),
    }));

  const attendance = (Array.isArray(obj.attendance) ? obj.attendance : [])
    .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
    .slice(0, 300)
    .map((a, idx) => ({
      id: String(a.id || `att_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '') || `att_${idx + 1}`,
      playerId: String(a.playerId || 'p_1').replace(/[^a-zA-Z0-9_-]/g, '') || 'p_1',
      ownerUid: typeof a.ownerUid === 'string' ? a.ownerUid.slice(0, 128) : '',
      playerName: clampStr(a.playerName || 'لاعب', 80) || 'لاعب',
      date: sanitizeDateStr(a.date),
      type: clampStr(a.type || 'مباراة', 40) || 'مباراة',
      status:
        a.status === 'معتذر' || a.status === 'ما فيني'
          ? 'معتذر'
          : a.status === 'محتمل' || a.status === 'مو أكيد' || a.status === 'متردد'
            ? 'محتمل'
            : 'جاي',
    }));

  const readiness = (Array.isArray(obj.readiness) ? obj.readiness : [])
    .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
    .slice(0, 300)
    .map((r, idx) => ({
      id: String(r.id || `rd_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '') || `rd_${idx + 1}`,
      playerId: String(r.playerId || 'p_1').replace(/[^a-zA-Z0-9_-]/g, '') || 'p_1',
      ownerUid: String(r.ownerUid || r.playerId || 'p_1').replace(/[^a-zA-Z0-9_-]/g, '') || 'p_1',
      date: sanitizeDateStr(r.date),
      sleep: Math.round(clampNum(r.sleep, 1, 10, 8)),
      fatigue: Math.round(clampNum(r.fatigue, 1, 10, 8)),
      mood: Math.round(clampNum(r.mood, 1, 10, 8)),
    }));

  const injuries = (Array.isArray(obj.injuries) ? obj.injuries : [])
    .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
    .slice(0, 200)
    .map((i, idx) => ({
      id: String(i.id || `inj_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '') || `inj_${idx + 1}`,
      playerId: String(i.playerId || 'p_1').replace(/[^a-zA-Z0-9_-]/g, '') || 'p_1',
      ownerUid: String(i.ownerUid || i.playerId || 'p_1').replace(/[^a-zA-Z0-9_-]/g, '') || 'p_1',
      type: clampStr(i.type || 'التواء الكاحل', 80) || 'التواء الكاحل',
      location: clampStr(i.location || 'القدم', 100) || 'القدم',
      severity: i.severity === 'متوسطة' || i.severity === 'شديدة' ? i.severity : 'خفيفة',
      date: sanitizeDateStr(i.date),
      expectedReturn: sanitizeDateStr(i.expectedReturn),
    }));

  const suggestions = (Array.isArray(obj.suggestions) ? obj.suggestions : [])
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object' && s.text))
    .slice(0, 200)
    .map((s, idx) => ({
      id: String(s.id || `sugg_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '') || `sugg_${idx + 1}`,
      text: clampStr(s.text, 500),
    }))
    .filter((s) => s.text.length > 0);

  const adminRatings = (Array.isArray(obj.adminRatings) ? obj.adminRatings : [])
    .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && r.targetId))
    .slice(0, 100)
    .map((r) => ({
      targetId: String(r.targetId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128),
      score: Math.round(clampNum(r.score, 1, 10, 7)),
    }))
    .filter((r) => r.targetId.length > 0);

  const rawTac = (obj.tactics && typeof obj.tactics === 'object' ? obj.tactics : {}) as Record<string, unknown>;
  const rawSlots = (rawTac.slots && typeof rawTac.slots === 'object' ? rawTac.slots : {}) as Record<string, unknown>;
  const slots: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawSlots).slice(0, 20)) {
    if (typeof v === 'string' && v.trim()) {
      slots[k.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)] = v.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    }
  }

  return {
    settings,
    players,
    pendingPlayers: [],
    matches,
    reports,
    readiness,
    attendance,
    injuries,
    peerRatings: [],
    adminRatings,
    tactics: {
      formation: sanitizeFormation(rawTac.formation),
      slots,
    },
    suggestions,
  };
}
