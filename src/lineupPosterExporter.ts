/**
 * MAYDAN — OFFICIAL MATCHDAY LINEUP POSTER GENERATOR & SHARER (Canvas 2D Layered Compositor)
 *
 * Layered broadcast architecture matching the MAYDAN 6V6 reference poster:
 *  Layer 1: Photorealistic night stadium & golden floodlights backdrop (/assets/lineup-poster/stadium-backdrop.jpg)
 *  Layer 2: Deep 3D perspective emerald grass pitch with crisp white markings & bottom goal net
 *  Layer 3: Metallic gold headers (MAYDAN title, Starting Lineup, VS matchup ribbon, Date/Time/Venue icons, formation pill)
 *  Layer 4: 3D photorealistic black-and-gold outfield jerseys & yellow GK jersey projected into pitch perspective,
 *           with crisp bold chest numbers and beveled metallic gold name ribbons
 *  Layer 5: Black-and-gold horizon divider, Substitutes dock with mini 3D jerseys, "One Team One Dream" & MAYDAN crest
 *
 * Guarantees:
 *  - Pure client-side Canvas 2D compositing over static Vite/Cloudflare/PWA assets (zero runtime AI calls).
 *  - Strictly dynamic data from the app — zero hardcoded players, scores, opponents, or fake logos.
 *  - Adapts dynamically to 5v5, 6v6, 7v7, and 11v11 with zero overlapping jerseys or clipped names.
 *  - Strictly separates starters and substitutes (zero duplicates, zero unavailable players).
 *  - Supports Arabic (RTL) and English (LTR) labels while never modifying user-entered names.
 */

import { sanitizeImageDataUrl } from './security';
import type { FormationDef, MinimalPlayer, PitchSizeId } from './tacticsData';
import type { LineupBenchSnapshot } from './tacticsBench';

export type LineupPosterLang = 'ar' | 'en';

export interface LineupPosterMatchInfo {
  opponent?: string | null;
  matchDate?: string | null;
  matchTime?: string | null;
  venue?: string | null;
}

export interface LineupPosterStarter {
  slotIndex: number;
  playerId: string;
  name: string;
  jersey: string;
  roleShort: string;
  roleLabel: string;
  isGk: boolean;
  isCaptain: boolean;
  /** Normalized horizontal pitch coordinate (0..100, left to right) */
  x: number;
  /** Normalized vertical pitch coordinate (0..100, top opponent goal -> bottom our goal) */
  y: number;
}

export interface LineupPosterSub {
  playerId: string;
  name: string;
  jersey: string;
  roleShort: string;
}

export interface LineupPosterModel {
  lang: LineupPosterLang;
  teamName: string;
  teamLogoUrl: string | null;
  opponent: string | null;
  matchDate: string | null;
  matchTime: string | null;
  venue: string | null;
  pitchSize: PitchSizeId;
  formationId: string;
  formationDisplay: string;
  starters: LineupPosterStarter[];
  substitutes: LineupPosterSub[];
}

export interface BuildLineupPosterInput {
  lang: LineupPosterLang;
  pitchSize: PitchSizeId;
  formation: FormationDef;
  players: ReadonlyArray<MinimalPlayer>;
  snapshot: LineupBenchSnapshot;
  /** Optional live board coordinates (0..100) matching formation.slots indices */
  livePositions?: ReadonlyArray<{ x: number; y: number }>;
  captainId?: string | null;
  teamSettings?: {
    teamName?: string | null;
    teamNameEn?: string | null;
    logo?: string | null;
  } | null;
  matchInfo?: LineupPosterMatchInfo | null;
}

export interface LineupPosterLayout {
  width: number;
  height: number;
  backdropHeight: number;
  headerTop: number;
  headerHeight: number;
  hasMatchup: boolean;
  hasMatchMeta: boolean;
  pitchX: number;
  pitchY: number;
  pitchW: number;
  pitchH: number;
  /** Perspective trapezoid half-widths (px from center) at top and bottom of playable zone */
  pitchTopHalfW: number;
  pitchBotHalfW: number;
  jerseyScale: number;
  benchTop: number;
  benchHeight: number;
  benchCols: number;
  benchRows: number;
  footerY: number;
}

export interface ProjectedPitchPoint {
  cx: number;
  cy: number;
  depthScale: number;
}

export interface GeneratedLineupPoster {
  dataUrl: string;
  blob: Blob | null;
  fileName: string;
  title: string;
  shareText: string;
  width: number;
  height: number;
  model: LineupPosterModel;
}

const FONT_FAMILY = '"Cairo", "Tajawal", "Segoe UI", Tahoma, Arial, sans-serif';
const DISPLAY_FONT = '"Montserrat", "Oswald", "Cairo", "Segoe UI", Impact, sans-serif';
const SCRIPT_FONT = '"Georgia", "Palatino Linotype", "Times New Roman", serif';

const ASSET_STADIUM_BACKDROP = '/assets/lineup-poster/stadium-backdrop.jpg';
const ASSET_JERSEY_OUTFIELD = '/assets/lineup-poster/jersey-outfield.jpg';
const ASSET_JERSEY_GK = '/assets/lineup-poster/jersey-gk.jpg';
const ASSET_MAYDAN_CREST = '/assets/maydan-logo.png';

// Module-level sprite cache (processed once per session in <5ms)
const processedJerseyCache = new Map<string, HTMLCanvasElement>();

function cleanOptionalText(val: unknown, maxLen = 80): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.replace(/\s+/g, ' ').trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function formatJerseyNumber(jersey: unknown): string {
  if (typeof jersey === 'number' && Number.isFinite(jersey) && jersey > 0) {
    return String(Math.round(jersey));
  }
  if (typeof jersey === 'string') {
    const cleaned = jersey.replace(/[^\d]/g, '').slice(0, 3);
    if (cleaned && Number(cleaned) > 0) return String(Number(cleaned));
  }
  return '';
}

function clampCoord(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return (min + max) / 2;
  return Math.max(min, Math.min(max, val));
}

function inferShortRole(player: MinimalPlayer): string {
  const pos = String(player.primaryPos || '').toLowerCase();
  if (pos.includes('حارس') || pos.includes('gk') || pos.includes('goal')) return 'GK';
  if (
    pos.includes('مدافع') ||
    pos.includes('ظهير') ||
    pos.includes('دفاع') ||
    pos.includes('def') ||
    pos.includes('cb') ||
    pos.includes('rb') ||
    pos.includes('lb')
  ) {
    return 'DEF';
  }
  if (pos.includes('مهاجم') || pos.includes('رأس') || pos.includes('fwd') || pos.includes('st') || pos.includes('cf')) {
    return 'FWD';
  }
  if (pos.includes('جناح') || pos.includes('wing') || pos.includes('rw') || pos.includes('lw')) return 'WNG';
  if (
    pos.includes('وسط') ||
    pos.includes('صانع') ||
    pos.includes('ارتكاز') ||
    pos.includes('mid') ||
    pos.includes('cm') ||
    pos.includes('cam') ||
    pos.includes('cdm')
  ) {
    return 'MID';
  }
  return '';
}

/**
 * Gently separates any two starter coordinates that would physically overlap on the poster
 * while staying strictly faithful to the active tactical formation shape.
 */
export function resolvePosterStarterCoords(
  rawPoints: ReadonlyArray<{ x: number; y: number }>,
  pitchSize: PitchSizeId
): Array<{ x: number; y: number }> {
  const minX = pitchSize === '11v11' ? 12 : 15;
  const maxX = pitchSize === '11v11' ? 88 : 85;
  const minY = pitchSize === '11v11' ? 14 : 15;
  const maxY = pitchSize === '11v11' ? 91 : 90;

  const pts = rawPoints.map((p) => ({
    x: clampCoord(p.x, minX, maxX),
    y: clampCoord(p.y, minY, maxY),
  }));

  const minDx = pitchSize === '11v11' ? 18 : 20;
  const minDy = pitchSize === '11v11' ? 15 : pitchSize === '7v7' ? 16 : 18.5;

  for (let pass = 0; pass < 5; pass++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[j].x - pts[i].x;
        const dy = pts[j].y - pts[i].y;
        const norm = Math.hypot(dx / minDx, dy / minDy);
        if (norm < 1) {
          moved = true;
          const pushX = norm < 0.001 ? 0.5 : (dx / minDx) / norm;
          const pushY = norm < 0.001 ? 0 : (dy / minDy) / norm;
          const overlap = (1 - norm) * 0.52;
          pts[i].x = clampCoord(pts[i].x - pushX * minDx * overlap, minX, maxX);
          pts[i].y = clampCoord(pts[i].y - pushY * minDy * overlap, minY, maxY);
          pts[j].x = clampCoord(pts[j].x + pushX * minDx * overlap, minX, maxX);
          pts[j].y = clampCoord(pts[j].y + pushY * minDy * overlap, minY, maxY);
        }
      }
    }
    if (!moved) break;
  }

  return pts.map((p) => ({
    x: Math.round(p.x * 10) / 10,
    y: Math.round(p.y * 10) / 10,
  }));
}

/**
 * Projects a normalized tactical formation coordinate (x: 0..100, y: 0..100)
 * into the deep 3D perspective trapezoid of the stadium pitch backdrop, returning
 * exact screen coordinates (cx, cy) and perspective depth scale.
 */
export function projectPitchPointToPoster(
  xNorm: number,
  yNorm: number,
  layout: LineupPosterLayout,
  isGk = false
): ProjectedPitchPoint {
  // Normalized vertical depth from far goal (t=0) to near goal (t=1)
  const rawT = clampCoord((yNorm - 14) / (91 - 14), 0, 1);
  // Subtle perspective foreshortening so far lines compress slightly and near lines open up
  const tPersp = isGk ? 0.98 : Math.pow(rawT, 1.08) * 0.92 + 0.04;

  const cy = layout.pitchY + tPersp * layout.pitchH;
  const halfW = layout.pitchTopHalfW + tPersp * (layout.pitchBotHalfW - layout.pitchTopHalfW);
  const cx = layout.width / 2 + ((clampCoord(xNorm, 8, 92) - 50) / 42) * halfW;

  // Perspective depth scale: subtle natural size increase as players get closer to camera
  const depthScale = 0.87 + tPersp * 0.21;

  return {
    cx: Math.round(cx * 10) / 10,
    cy: Math.round(cy * 10) / 10,
    depthScale: Math.round(depthScale * 1000) / 1000,
  };
}

/**
 * Pure data builder: transforms live Tactics Studio state + team/match settings
 * into a strictly validated, deduplicated LineupPosterModel.
 */
export function buildLineupPosterModel(input: BuildLineupPosterInput): LineupPosterModel {
  const lang: LineupPosterLang = input.lang === 'en' ? 'en' : 'ar';
  const players = Array.isArray(input.players) ? input.players : [];
  const playerById = new Map<string, MinimalPlayer>();
  for (const p of players) {
    if (p && p.id && !playerById.has(p.id)) {
      playerById.set(p.id, p);
    }
  }

  const settings = input.teamSettings || {};
  const rawTeamAr = cleanOptionalText(settings.teamName, 64);
  const rawTeamEn = cleanOptionalText(settings.teamNameEn, 64);
  const teamName =
    lang === 'en'
      ? rawTeamEn || rawTeamAr || 'MAYDAN'
      : rawTeamAr || rawTeamEn || 'ميدان';

  const safeLogo = settings.logo ? sanitizeImageDataUrl(String(settings.logo), 300000) : '';
  const teamLogoUrl = safeLogo || null;

  const mi = input.matchInfo || {};
  const opponent = cleanOptionalText(mi.opponent, 64);
  const matchDate = cleanOptionalText(mi.matchDate, 32);
  const matchTime = cleanOptionalText(mi.matchTime, 24);
  const venue = cleanOptionalText(mi.venue, 64);

  const slots = Array.isArray(input.formation?.slots) ? input.formation.slots : [];
  const hasLiveCoords =
    Array.isArray(input.livePositions) && input.livePositions.length === slots.length;
  const captainId = String(input.captainId || '').trim();

  const seenStarterIds = new Set<string>();
  const rawStarters: Array<Omit<LineupPosterStarter, 'x' | 'y'> & { rawX: number; rawY: number }> = [];

  for (let idx = 0; idx < slots.length; idx++) {
    const slot = slots[idx];
    const pid = String(input.snapshot?.slots?.[idx] || '').trim();
    if (!pid || seenStarterIds.has(pid)) continue;
    const player = playerById.get(pid);
    if (!player || player.availableStatus === 'unavailable') continue;

    seenStarterIds.add(pid);
    const livePt = hasLiveCoords ? input.livePositions![idx] : null;
    const rawX = livePt && Number.isFinite(livePt.x) ? livePt.x : slot.x;
    const rawY = livePt && Number.isFinite(livePt.y) ? livePt.y : slot.y;
    const isGk =
      slot.roleGroup === 'gk' ||
      String(slot.short || '').toUpperCase() === 'GK' ||
      String(slot.id || '').toLowerCase() === 'gk';

    rawStarters.push({
      slotIndex: idx,
      playerId: player.id,
      name: cleanOptionalText(player.name, 48) || (lang === 'en' ? 'Player' : 'لاعب'),
      jersey: formatJerseyNumber(player.jersey),
      roleShort: String(slot.short || '').toUpperCase(),
      roleLabel: slot.label || slot.short || '',
      isGk,
      isCaptain: Boolean(captainId && captainId === player.id),
      rawX,
      rawY,
    });
  }

  const resolvedCoords = resolvePosterStarterCoords(
    rawStarters.map((s) => ({ x: s.rawX, y: s.rawY })),
    input.pitchSize
  );

  const starters: LineupPosterStarter[] = rawStarters.map((s, i) => ({
    slotIndex: s.slotIndex,
    playerId: s.playerId,
    name: s.name,
    jersey: s.jersey,
    roleShort: s.roleShort,
    roleLabel: s.roleLabel,
    isGk: s.isGk,
    isCaptain: s.isCaptain,
    x: resolvedCoords[i].x,
    y: resolvedCoords[i].y,
  }));

  const substitutes: LineupPosterSub[] = [];
  const seenSubIds = new Set<string>();
  const benchIds = Array.isArray(input.snapshot?.benchIds) ? input.snapshot.benchIds : [];

  for (const rawPid of benchIds) {
    const pid = String(rawPid || '').trim();
    if (!pid || seenStarterIds.has(pid) || seenSubIds.has(pid)) continue;
    const player = playerById.get(pid);
    if (!player || player.availableStatus === 'unavailable') continue;

    seenSubIds.add(pid);
    substitutes.push({
      playerId: player.id,
      name: cleanOptionalText(player.name, 48) || (lang === 'en' ? 'Player' : 'لاعب'),
      jersey: formatJerseyNumber(player.jersey),
      roleShort: inferShortRole(player),
    });
  }

  const formationId = cleanOptionalText(input.formation?.id, 24) || '2-2-1';
  const formationDisplay = `${input.pitchSize} • ${formationId}`;

  return {
    lang,
    teamName,
    teamLogoUrl,
    opponent,
    matchDate,
    matchTime,
    venue,
    pitchSize: input.pitchSize,
    formationId,
    formationDisplay,
    starters,
    substitutes,
  };
}

/**
 * Computes responsive broadcast poster layout geometry aligned directly to the
 * 3:4 photorealistic stadium-backdrop.jpg (1080 × 1446 base, extending cleanly
 * downward only when >5 substitutes need a second row).
 */
export function computeLineupPosterLayout(model: LineupPosterModel): LineupPosterLayout {
  const width = 1080;
  const backdropHeight = 1446; // Exact 896:1200 ratio of stadium-backdrop.jpg at 1080px width
  const hasMatchup = Boolean(model.opponent);
  const hasMatchMeta = Boolean(model.matchDate || model.matchTime || model.venue);

  const headerTop = 26;
  const headerHeight = 342;

  // Exact playable pitch region aligned to stadium-backdrop.jpg's white touchlines
  // Far touchline at y≈405, near goal box at y≈1085 (glowing horizon bar sits at y≈1131)
  const pitchX = 64;
  const pitchW = width - pitchX * 2;
  const pitchY = 442;
  const pitchH = 598; // spans y=442 (far strikers) down to y=1040 (near GK above goal net)
  const pitchTopHalfW = model.pitchSize === '11v11' ? 286 : 262;
  const pitchBotHalfW = model.pitchSize === '11v11' ? 430 : 390;

  const jerseyScale =
    model.pitchSize === '11v11'
      ? 0.84
      : model.pitchSize === '7v7'
      ? 0.96
      : 1.06;

  const subCount = model.substitutes.length;
  const benchCols = subCount <= 0 ? 0 : Math.min(5, Math.max(1, subCount));
  const benchRows = subCount > 0 ? Math.ceil(subCount / benchCols) : 0;

  const benchTop = 1146; // Starts cleanly right below the golden pitch horizon line (y=1131)
  const rowH = 106;
  const rowGap = 12;
  const benchHeight =
    subCount > 0
      ? 42 + benchRows * rowH + Math.max(0, benchRows - 1) * rowGap + 24
      : 0;

  const extraRowsHeight = benchRows > 1 ? (benchRows - 1) * (rowH + rowGap) + 20 : 0;
  const height = backdropHeight + extraRowsHeight;
  const footerY = height - 150;

  return {
    width,
    height,
    backdropHeight,
    headerTop,
    headerHeight,
    hasMatchup,
    hasMatchMeta,
    pitchX,
    pitchY,
    pitchW,
    pitchH,
    pitchTopHalfW,
    pitchBotHalfW,
    jerseyScale,
    benchTop,
    benchHeight,
    benchCols,
    benchRows,
    footerY,
  };
}

/**
 * Builds clean bilingual share caption accompanying the PNG poster.
 * Preserves exact user-entered names untouched.
 */
export function buildLineupShareText(model: LineupPosterModel): string {
  const isEn = model.lang === 'en';
  const lines: string[] = [];

  if (model.opponent) {
    lines.push(
      isEn
        ? `⚽ Official Lineup — ${model.teamName} VS ${model.opponent} (${model.formationDisplay})`
        : `⚽ التشكيلة الرسمية — ${model.teamName} VS ${model.opponent} (${model.formationDisplay})`
    );
  } else {
    lines.push(
      isEn
        ? `⚽ Official Lineup — ${model.teamName} (${model.formationDisplay})`
        : `⚽ التشكيلة الرسمية — ${model.teamName} (${model.formationDisplay})`
    );
  }

  const metaParts = [model.matchDate, model.matchTime, model.venue].filter(Boolean) as string[];
  if (metaParts.length > 0) {
    lines.push(`📅 ${metaParts.join(' • ')}`);
  }

  if (model.starters.length > 0) {
    lines.push('');
    lines.push(isEn ? 'Starting Lineup:' : 'التشكيلة الأساسية:');
    for (const s of model.starters) {
      const num = s.jersey ? `#${s.jersey} ` : '';
      const gkTag = s.isGk ? ' (GK)' : '';
      const capTag = s.isCaptain ? ' (C)' : '';
      lines.push(`• ${num}${s.name}${gkTag}${capTag}`);
    }
  }

  if (model.substitutes.length > 0) {
    lines.push('');
    lines.push(isEn ? 'Substitutes:' : 'البدلاء:');
    const subStr = model.substitutes
      .map((s) => (s.jersey ? `#${s.jersey} ${s.name}` : s.name))
      .join(' • ');
    lines.push(subStr);
  }

  lines.push('');
  lines.push(`MAYDAN ${model.pitchSize.toUpperCase()}`);
  return lines.join('\n');
}

export function buildLineupPosterFileName(model: LineupPosterModel): string {
  const safeFormation = model.formationId.replace(/[^a-zA-Z0-9_-]/g, '') || 'lineup';
  const safeSize = model.pitchSize.replace(/[^a-zA-Z0-9]/g, '') || '6v6';
  return `maydan-lineup-${safeSize}-${safeFormation}.png`;
}

// ==================== ASSET LOADING & CLEAN ALPHA SPRITE EXTRACTION ====================

function waitForFontsReady(timeoutMs = 1500): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.ready) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = window.setTimeout(done, timeoutMs);
    document.fonts.ready
      .then(() => {
        window.clearTimeout(timer);
        done();
      })
      .catch(() => {
        window.clearTimeout(timer);
        done();
      });
  });
}

function loadImageSafe(src: string | null): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

/**
 * Extracts a clean transparent 3D jersey sprite from a pure-white studio render
 * using exterior border BFS flood-fill + anti-aliased edge de-fringing.
 * Cached in memory so subsequent poster exports reuse it instantaneously.
 */
function extractTransparentJerseySprite(
  cacheKey: string,
  img: HTMLImageElement | null
): HTMLCanvasElement | null {
  if (!img || typeof document === 'undefined') return null;
  const cached = processedJerseyCache.get(cacheKey);
  if (cached) return cached;

  const size = 320;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.drawImage(img, 0, 0, size, size);
  let imgData: ImageData;
  try {
    imgData = octx.getImageData(0, 0, size, size);
  } catch {
    return null;
  }

  const data = imgData.data;
  const total = size * size;
  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBgCandidate = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
    const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
    return minC >= 218 && maxC - minC <= 34;
  };

  const enqueue = (x: number, y: number) => {
    const idx = y * size + x;
    if (visited[idx]) return;
    if (!isBgCandidate(idx)) return;
    visited[idx] = 1;
    bgMask[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < size; x++) {
    enqueue(x, 0);
    enqueue(x, size - 1);
  }
  for (let y = 0; y < size; y++) {
    enqueue(0, y);
    enqueue(size - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % size;
    const y = (idx - x) / size;
    if (x > 0) enqueue(x - 1, y);
    if (x < size - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < size - 1) enqueue(x, y + 1);
  }

  // Clear confirmed exterior white background
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // 2-pixel soft edge anti-aliasing & white halo de-fringing
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const idx = y * size + x;
        if (bgMask[idx]) continue;
        const touchesBg =
          bgMask[idx - 1] ||
          bgMask[idx + 1] ||
          bgMask[idx - size] ||
          bgMask[idx + size];
        if (!touchesBg) continue;

        const o = idx * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const avg = (r + g + b) / 3;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC - minC;

        if (sat < 36 && avg > 165) {
          const alphaFrac = clampCoord((242 - avg) / 77, 0, 1);
          const nextA = Math.round(alphaFrac * 255);
          if (nextA < 18) {
            bgMask[idx] = 1;
            data[o + 3] = 0;
          } else {
            // Un-premultiply white matte so edge stays dark/gold with zero white halo
            const inv = 1 / Math.max(0.25, alphaFrac);
            data[o] = clampCoord(Math.round((r - 255 * (1 - alphaFrac)) * inv), 0, 255);
            data[o + 1] = clampCoord(Math.round((g - 255 * (1 - alphaFrac)) * inv), 0, 255);
            data[o + 2] = clampCoord(Math.round((b - 255 * (1 - alphaFrac)) * inv), 0, 255);
            data[o + 3] = nextA;
          }
        }
      }
    }
  }

  octx.putImageData(imgData, 0, 0);

  // Crop tightly to opaque bounding box for exact centering
  let minX = size;
  let minY = size;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX > minX && maxY > minY) {
    const pad = 4;
    const cx = Math.max(0, minX - pad);
    const cy = Math.max(0, minY - pad);
    const cw = Math.min(size - cx, maxX - minX + 1 + pad * 2);
    const ch = Math.min(size - cy, maxY - minY + 1 + pad * 2);
    const trimmed = document.createElement('canvas');
    trimmed.width = cw;
    trimmed.height = ch;
    const tctx = trimmed.getContext('2d');
    if (tctx) {
      tctx.drawImage(off, cx, cy, cw, ch, 0, 0, cw, ch);
      processedJerseyCache.set(cacheKey, trimmed);
      return trimmed;
    }
  }

  processedJerseyCache.set(cacheKey, off);
  return off;
}

// ==================== CANVAS 2D PRIMITIVES & TYPOGRAPHY ====================

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawBeveledGoldPlatePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  slant = 7
): void {
  const r = Math.min(6, h / 3);
  ctx.beginPath();
  ctx.moveTo(x + slant + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w - 1, y + r);
  ctx.lineTo(x + w - slant, y + h - r);
  ctx.quadraticCurveTo(x + w - slant - 1, y + h, x + w - slant - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x + 1, y + h - r);
  ctx.lineTo(x + slant, y + r);
  ctx.quadraticCurveTo(x + slant + 1, y, x + slant + r, y);
  ctx.closePath();
}

function fitTextSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  styleWeight: string,
  maxFontPx: number,
  minFontPx: number,
  family = FONT_FAMILY
): { text: string; fontSize: number } {
  let size = maxFontPx;
  while (size >= minFontPx) {
    ctx.font = `${styleWeight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return { text, fontSize: size };
    }
    size -= 1;
  }

  ctx.font = `${styleWeight} ${minFontPx}px ${family}`;
  let out = text;
  while (out.length > 2 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1).trimEnd();
  }
  return { text: out === text ? out : `${out}…`, fontSize: minFontPx };
}

function createMetallicGoldGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#A16207');
  g.addColorStop(0.2, '#FACC15');
  g.addColorStop(0.46, '#FFF7CC');
  g.addColorStop(0.68, '#F59E0B');
  g.addColorStop(0.88, '#FDE047');
  g.addColorStop(1, '#92400E');
  return g;
}

function createVerticalGoldTextGradient(
  ctx: CanvasRenderingContext2D,
  yTop: number,
  yBot: number
): CanvasGradient {
  const g = ctx.createLinearGradient(0, yTop, 0, yBot);
  g.addColorStop(0, '#FFFBEB');
  g.addColorStop(0.24, '#FDE047');
  g.addColorStop(0.55, '#EAB308');
  g.addColorStop(0.82, '#B45309');
  g.addColorStop(1, '#FDE68A');
  return g;
}

// ==================== LAYER 1 & 2: STADIUM + PERSPECTIVE PITCH BACKDROP ====================

function drawStadiumBackdropLayer(
  ctx: CanvasRenderingContext2D,
  layout: LineupPosterLayout,
  backdropImg: HTMLImageElement | null
): void {
  const { width: w, height: h, backdropHeight } = layout;

  // Deep obsidian base (covers any extended height when >5 subs)
  ctx.fillStyle = '#040508';
  ctx.fillRect(0, 0, w, h);

  if (backdropImg) {
    ctx.drawImage(backdropImg, 0, 0, w, backdropHeight);
    if (h > backdropHeight) {
      // Seamlessly extend dark obsidian & gold sheen below backdrop when 2 bench rows exist
      const extGrad = ctx.createLinearGradient(0, backdropHeight - 40, 0, h);
      extGrad.addColorStop(0, 'rgba(4, 5, 8, 0)');
      extGrad.addColorStop(0.2, '#05060A');
      extGrad.addColorStop(1, '#030407');
      ctx.fillStyle = extGrad;
      ctx.fillRect(0, backdropHeight - 40, w, h - backdropHeight + 40);
    }
  } else {
    // Graceful procedural fallback if static backdrop asset is ever unreachable offline
    const fallbackBg = ctx.createLinearGradient(0, 0, 0, h);
    fallbackBg.addColorStop(0, '#07080C');
    fallbackBg.addColorStop(0.3, '#0B111A');
    fallbackBg.addColorStop(1, '#040508');
    ctx.fillStyle = fallbackBg;
    ctx.fillRect(0, 0, w, h);

    // Fallback perspective trapezoid pitch
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.2, 392);
    ctx.lineTo(w * 0.8, 392);
    ctx.lineTo(w * 1.0, 1130);
    ctx.lineTo(0, 1130);
    ctx.closePath();
    const pg = ctx.createLinearGradient(0, 392, 0, 1130);
    pg.addColorStop(0, '#14532D');
    pg.addColorStop(0.5, '#166534');
    pg.addColorStop(1, '#0F3D20');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // Subtle dark readability vignette across top sky so gold headline pops dramatically
  const topShade = ctx.createLinearGradient(0, 0, 0, 385);
  topShade.addColorStop(0, 'rgba(3, 4, 8, 0.56)');
  topShade.addColorStop(0.65, 'rgba(3, 4, 8, 0.34)');
  topShade.addColorStop(1, 'rgba(3, 4, 8, 0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, w, 385);

  // Subtle horizontal golden lens flare separating the pitch from the substitutes dock
  const horizonY = 1130;
  const flareGrad = ctx.createLinearGradient(0, horizonY, w, horizonY);
  flareGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
  flareGrad.addColorStop(0.18, 'rgba(250, 204, 21, 0.55)');
  flareGrad.addColorStop(0.5, 'rgba(255, 247, 204, 0.95)');
  flareGrad.addColorStop(0.82, 'rgba(250, 204, 21, 0.55)');
  flareGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.save();
  ctx.fillStyle = flareGrad;
  ctx.fillRect(0, horizonY - 2, w, 4);
  const centerBurst = ctx.createRadialGradient(w / 2, horizonY, 2, w / 2, horizonY, 260);
  centerBurst.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
  centerBurst.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = centerBurst;
  ctx.fillRect(w / 2 - 260, horizonY - 22, 520, 44);
  ctx.restore();
}

// ==================== LAYER 3: HEADER, CREST, MATCHUP VS BAR, META ICONS & FORMATION PILL ====================

function drawTeamCrestMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  img: HTMLImageElement
): void {
  ctx.save();
  // Warm golden aura behind crest
  const aura = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.45);
  aura.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
  aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = '#0A0D14';
  ctx.fill();
  ctx.clip();

  const scale = Math.max((r * 2) / img.width, (r * 2) / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = createMetallicGoldGradient(ctx, cx - r, cy - r, cx + r, cy + r);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

function drawMetaIcon(
  ctx: CanvasRenderingContext2D,
  kind: 'calendar' | 'clock' | 'pin',
  cx: number,
  cy: number,
  size: number
): void {
  ctx.save();
  ctx.strokeStyle = '#FACC15';
  ctx.fillStyle = '#FACC15';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = size / 2;

  if (kind === 'calendar') {
    drawRoundedRectPath(ctx, cx - r, cy - r + 2, size, size - 2, 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r + 8);
    ctx.lineTo(cx + r, cy - r + 8);
    ctx.moveTo(cx - r * 0.45, cy - r - 2);
    ctx.lineTo(cx - r * 0.45, cy - r + 4);
    ctx.moveTo(cx + r * 0.45, cy - r - 2);
    ctx.lineTo(cx + r * 0.45, cy - r + 4);
    ctx.stroke();
    // Mini grid dots
    for (const dx of [-4, 0, 4]) {
      for (const dy of [1, 6]) {
        ctx.fillRect(cx + dx - 1, cy + dy - 1, 2.2, 2.2);
      }
    }
  } else if (kind === 'clock') {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - r * 0.55);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * 0.42, cy + r * 0.2);
    ctx.stroke();
  } else {
    // Map pin
    ctx.beginPath();
    ctx.arc(cx, cy - 3, r * 0.62, Math.PI, 0, false);
    ctx.quadraticCurveTo(cx + r * 0.65, cy + 4, cx, cy + r + 1);
    ctx.quadraticCurveTo(cx - r * 0.65, cy + 4, cx - r * 0.62, cy - 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#090B10';
    ctx.beginPath();
    ctx.arc(cx, cy - 3, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeaderLayer(
  ctx: CanvasRenderingContext2D,
  model: LineupPosterModel,
  layout: LineupPosterLayout,
  teamLogoImg: HTMLImageElement | null
): void {
  const { width: w } = layout;
  const isEn = model.lang === 'en';
  const centerX = w / 2;

  ctx.save();
  ctx.textBaseline = 'middle';

  // 1. Optional Team Logo in top-left (ONLY if a real saved logo exists in app data!)
  if (teamLogoImg) {
    drawTeamCrestMedallion(ctx, 134, 126, 62, teamLogoImg);
  }

  // 2. Massive Metallic Gold Headline: MAYDAN 6V6 (dynamically reflects active pitchSize)
  const titleCenterX = teamLogoImg ? centerX + 54 : centerX;
  const brandTitle = `MAYDAN ${model.pitchSize.toUpperCase()}`;
  const titleY = 92;

  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.font = `italic 900 84px ${DISPLAY_FONT}`;

  // Deep 3D bevel drop shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.88)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#3F2304';
  ctx.strokeText(brandTitle, titleCenterX, titleY);

  // Metallic gold vertical gradient fill
  ctx.fillStyle = createVerticalGoldTextGradient(ctx, titleY - 40, titleY + 38);
  ctx.fillText(brandTitle, titleCenterX, titleY);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Inner bright highlight rim
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.45)';
  ctx.strokeText(brandTitle, titleCenterX, titleY);
  ctx.restore();

  // 3. Subtitle: "Starting Lineup" (EN) / "التشكيلة الرسمية" (AR)
  const subY = 160;
  ctx.save();
  ctx.direction = isEn ? 'ltr' : 'rtl';
  ctx.textAlign = 'center';
  ctx.font = isEn ? `italic 800 44px ${DISPLAY_FONT}` : `900 40px ${FONT_FAMILY}`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#2B1702';
  const subText = isEn ? 'Starting Lineup' : 'التشكيلة الرسمية';
  ctx.strokeText(subText, titleCenterX, subY);
  ctx.fillStyle = createVerticalGoldTextGradient(ctx, subY - 22, subY + 22);
  ctx.fillText(subText, titleCenterX, subY);
  ctx.restore();

  // 4. Matchup Bar: TEAM NAME   [BIG GOLD VS]   OPPONENT (or single centered Team bar if no opponent)
  const barY = 238;
  const barH = 56;
  const barW = 840;
  const barX = centerX - barW / 2;

  ctx.save();
  // Dark obsidian translucent ribbon with metallic gold top & bottom hairline border
  const ribBg = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  ribBg.addColorStop(0, 'rgba(6, 8, 12, 0.15)');
  ribBg.addColorStop(0.12, 'rgba(8, 10, 16, 0.88)');
  ribBg.addColorStop(0.5, 'rgba(12, 15, 22, 0.94)');
  ribBg.addColorStop(0.88, 'rgba(8, 10, 16, 0.88)');
  ribBg.addColorStop(1, 'rgba(6, 8, 12, 0.15)');
  drawRoundedRectPath(ctx, barX, barY - barH / 2, barW, barH, 10);
  ctx.fillStyle = ribBg;
  ctx.fill();

  // Top & bottom metallic gold accent borders
  const borderGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  borderGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
  borderGrad.addColorStop(0.14, 'rgba(250, 204, 21, 0.88)');
  borderGrad.addColorStop(0.5, 'rgba(255, 247, 204, 0.98)');
  borderGrad.addColorStop(0.86, 'rgba(250, 204, 21, 0.88)');
  borderGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(barX + 12, barY - barH / 2);
  ctx.lineTo(barX + barW - 12, barY - barH / 2);
  ctx.moveTo(barX + 12, barY + barH / 2);
  ctx.lineTo(barX + barW - 12, barY + barH / 2);
  ctx.stroke();

  if (model.opponent) {
    // Big Dramatic Gold VS in center
    ctx.save();
    // Subtle dark backing halo behind VS so border lines stay crisp
    ctx.fillStyle = 'rgba(6, 8, 12, 0.92)';
    ctx.beginPath();
    ctx.ellipse(centerX, barY, 58, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.font = `italic 900 66px ${DISPLAY_FONT}`;
    ctx.shadowColor = 'rgba(250, 204, 21, 0.55)';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#3A2003';
    ctx.strokeText('VS', centerX, barY + 3);
    ctx.fillStyle = createVerticalGoldTextGradient(ctx, barY - 30, barY + 30);
    ctx.fillText('VS', centerX, barY + 3);
    ctx.restore();

    // Team Name & Opponent Name on left/right sides (respecting RTL/LTR reading order)
    const maxSideW = 315;
    const teamFit = fitTextSingleLine(ctx, model.teamName, maxSideW, '900', 34, 20);
    const oppFit = fitTextSingleLine(ctx, model.opponent, maxSideW, '900', 34, 20);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 8;

    if (isEn) {
      // LTR: Our Team on Left, Opponent on Right
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${teamFit.fontSize}px ${FONT_FAMILY}`;
      ctx.fillText(teamFit.text, centerX - 228, barY + 1);

      ctx.fillStyle = '#F1F5F9';
      ctx.font = `900 ${oppFit.fontSize}px ${FONT_FAMILY}`;
      ctx.fillText(oppFit.text, centerX + 228, barY + 1);
    } else {
      // RTL: Our Team on Right, Opponent on Left
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${teamFit.fontSize}px ${FONT_FAMILY}`;
      ctx.fillText(teamFit.text, centerX + 228, barY + 1);

      ctx.fillStyle = '#F1F5F9';
      ctx.font = `900 ${oppFit.fontSize}px ${FONT_FAMILY}`;
      ctx.fillText(oppFit.text, centerX - 228, barY + 1);
    }
  } else {
    // Centered Team Name cleanly without fake VS or opponent
    const teamFit = fitTextSingleLine(ctx, model.teamName, barW - 90, '900', 38, 22);
    ctx.direction = isEn ? 'ltr' : 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 10;
    ctx.font = `900 ${teamFit.fontSize}px ${FONT_FAMILY}`;
    ctx.fillText(teamFit.text, centerX, barY + 1);
  }
  ctx.restore();

  // 5. Match Metadata Row with Golden Icons (Date | Time | Venue — strictly only available fields)
  if (layout.hasMatchMeta) {
    const metaY = 310;
    const segments: Array<{ kind: 'calendar' | 'clock' | 'pin'; text: string; ltr?: boolean }> = [];
    if (model.matchDate) segments.push({ kind: 'calendar', text: model.matchDate, ltr: true });
    if (model.matchTime) segments.push({ kind: 'clock', text: model.matchTime, ltr: true });
    if (model.venue) segments.push({ kind: 'pin', text: model.venue, ltr: false });

    const iconSize = 22;
    const iconGap = 11;
    const sepGap = 24;
    let fontSize = 25;

    const measureTotal = (fs: number): { totalW: number; widths: number[] } => {
      ctx.font = `800 ${fs}px ${FONT_FAMILY}`;
      const widths = segments.map((seg) => iconSize + iconGap + ctx.measureText(seg.text).width);
      const sum = widths.reduce((a, b) => a + b, 0) + Math.max(0, segments.length - 1) * (sepGap * 2 + 2);
      return { totalW: sum, widths };
    };

    let m = measureTotal(fontSize);
    while (m.totalW > w - 120 && fontSize > 16) {
      fontSize -= 1;
      m = measureTotal(fontSize);
    }

    ctx.save();
    ctx.font = `800 ${fontSize}px ${FONT_FAMILY}`;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 8;

    let cursorX = centerX - m.totalW / 2;
    segments.forEach((seg, i) => {
      // Draw golden icon
      drawMetaIcon(ctx, seg.kind, cursorX + iconSize / 2, metaY, iconSize);
      cursorX += iconSize + iconGap;

      // Draw text (center over [cursorX, cursorX + tw] so both LTR and RTL sit flush beside the icon)
      ctx.direction = seg.ltr ? 'ltr' : isEn ? 'ltr' : 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      const tw = ctx.measureText(seg.text).width;
      ctx.fillText(seg.text, cursorX + tw / 2, metaY + 1);
      cursorX += tw;

      // Draw crisp gold vertical divider between segments
      if (i < segments.length - 1) {
        cursorX += sepGap;
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cursorX, metaY - 13);
        ctx.lineTo(cursorX, metaY + 13);
        ctx.stroke();
        cursorX += 2 + sepGap;
      }
    });
    ctx.restore();
  }

  // 6. Formation Pill Badge at top-left of the pitch (matching reference "4-2-3-1" gold-outlined pill)
  const pillText = model.formationId;
  ctx.save();
  ctx.direction = 'ltr';
  ctx.font = `italic 900 32px ${DISPLAY_FONT}`;
  const pillW = Math.max(158, ctx.measureText(pillText).width + 52);
  const pillH = 52;
  const pillX = 68;
  const pillY = 398;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  drawBeveledGoldPlatePath(ctx, pillX, pillY, pillW, pillH, 10);
  ctx.fillStyle = 'rgba(7, 9, 14, 0.88)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.strokeStyle = createMetallicGoldGradient(ctx, pillX, pillY, pillX + pillW, pillY + pillH);
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = createVerticalGoldTextGradient(ctx, pillY + 8, pillY + pillH - 8);
  ctx.fillText(pillText, pillX + pillW / 2, pillY + pillH / 2 + 1);
  ctx.restore();

  ctx.restore();
}

// ==================== LAYER 4: 3D JERSEYS, CHEST NUMBERS & GOLD NAME RIBBONS ====================

function drawFallbackVectorJersey(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  w: number,
  h: number,
  isGk: boolean
): void {
  const s = h / 82;
  ctx.save();
  ctx.translate(cx, topY);
  ctx.scale(s, s);

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.lineTo(0, 14);
    ctx.lineTo(14, 2);
    ctx.lineTo(31, 8);
    ctx.lineTo(44, 27);
    ctx.lineTo(31, 38);
    ctx.lineTo(25, 31);
    ctx.lineTo(23, 78);
    ctx.quadraticCurveTo(0, 82, -23, 78);
    ctx.lineTo(-25, 31);
    ctx.lineTo(-31, 38);
    ctx.lineTo(-44, 27);
    ctx.lineTo(-31, 8);
    ctx.closePath();
  };

  trace();
  const grad = ctx.createLinearGradient(-32, 0, 32, 82);
  if (isGk) {
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.5, '#FACC15');
    grad.addColorStop(1, '#CA8A04');
  } else {
    grad.addColorStop(0, '#262B36');
    grad.addColorStop(0.5, '#111319');
    grad.addColorStop(1, '#050608');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = isGk ? '#FEF9C3' : '#FACC15';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
  void w;
}

function drawPlayerJerseyUnit(
  ctx: CanvasRenderingContext2D,
  params: {
    name: string;
    jersey: string;
    isGk: boolean;
    isCaptain?: boolean;
    cx: number;
    cy: number;
    scale: number;
    lang: LineupPosterLang;
    sprite: HTMLCanvasElement | null;
    isMiniSub?: boolean;
  }
): void {
  const { name, jersey, isGk, isCaptain, cx, cy, scale, lang, sprite, isMiniSub } = params;
  const s = scale;
  const jerseyH = (isMiniSub ? 82 : 114) * s;
  const aspect = sprite ? sprite.width / Math.max(1, sprite.height) : 1.06;
  const jerseyW = jerseyH * aspect;
  const jerseyTop = cy - jerseyH * 0.62;

  ctx.save();

  // 1. Realistic soft turf/stage shadow beneath the 3D jersey
  ctx.fillStyle = isMiniSub ? 'rgba(0, 0, 0, 0.45)' : 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(
    cx,
    jerseyTop + jerseyH + (isMiniSub ? 14 : 18) * s,
    jerseyW * 0.48,
    (isMiniSub ? 9 : 13) * s,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // 2. Draw Photorealistic 3D Jersey Sprite (with subtle depth shadow)
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.68)';
  ctx.shadowBlur = 16 * s;
  ctx.shadowOffsetY = 6 * s;
  if (sprite) {
    ctx.drawImage(sprite, cx - jerseyW / 2, jerseyTop, jerseyW, jerseyH);
  } else {
    drawFallbackVectorJersey(ctx, cx, jerseyTop, jerseyW, jerseyH, isGk);
  }
  ctx.restore();

  // 3. Crisp Bold Jersey Number centered on chest
  const numText = jersey || (isGk ? 'GK' : '★');
  const numFontPx = Math.round(
    (numText.length >= 3 ? (isMiniSub ? 21 : 29) : isMiniSub ? 27 : 38) * s
  );
  const numY = jerseyTop + jerseyH * 0.50;

  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${numFontPx}px ${DISPLAY_FONT}`;
  if (isGk) {
    // Crisp jet-black number on bright yellow goalkeeper jersey (matching reference #1)
    ctx.fillStyle = '#0B0D12';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.28)';
    ctx.shadowBlur = 3;
    ctx.fillText(numText, cx, numY);
  } else {
    // Pure crisp white number with dark shadow on black outfield jersey (matching reference #9, #10, #11...)
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(numText, cx, numY);
  }
  ctx.restore();

  // Optional Captain 'C' gold emblem on right shoulder (only for active captain)
  if (isCaptain && !isMiniSub) {
    const capX = cx + jerseyW * 0.28;
    const capY = jerseyTop + jerseyH * 0.22;
    const capR = 11 * s;
    ctx.save();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(capX, capY, capR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#090B10';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#090B10';
    ctx.font = `900 ${Math.round(13 * s)}px ${DISPLAY_FONT}`;
    ctx.fillText('C', capX, capY + 0.5);
    ctx.restore();
  }

  // 4. Sleek Beveled Metallic Gold Name Ribbon directly below jersey (matching reference plates!)
  const plateMaxW = (isMiniSub ? 112 : 162) * s;
  const plateMinW = (isMiniSub ? 92 : 118) * s;
  const plateH = (isMiniSub ? 28 : 34) * s;
  const plateY = jerseyTop + jerseyH - (isMiniSub ? 10 : 12) * s;

  const fitName = fitTextSingleLine(
    ctx,
    name,
    plateMaxW - 22 * s,
    '900',
    Math.round((isMiniSub ? 16 : 20) * s),
    Math.round((isMiniSub ? 11 : 13) * s)
  );
  ctx.font = `900 ${fitName.fontSize}px ${FONT_FAMILY}`;
  const measuredW = ctx.measureText(fitName.text).width;
  const plateW = Math.max(plateMinW, Math.min(plateMaxW, measuredW + 30 * s));
  const plateX = cx - plateW / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  drawBeveledGoldPlatePath(ctx, plateX, plateY, plateW, plateH, isMiniSub ? 5 : 7);
  ctx.fillStyle = createMetallicGoldGradient(ctx, plateX, plateY, plateX + plateW, plateY + plateH);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.strokeStyle = 'rgba(255, 251, 235, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Deep high-contrast black player name (exact user-entered name untouched!)
  ctx.direction = lang === 'en' ? 'ltr' : 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#090B10';
  ctx.font = `900 ${fitName.fontSize}px ${FONT_FAMILY}`;
  ctx.fillText(fitName.text, cx, plateY + plateH / 2 + 0.5);
  ctx.restore();

  ctx.restore();
}

// ==================== LAYER 5: SUBSTITUTES DOCK + ONE TEAM ONE DREAM + MAYDAN CREST ====================

function drawSubstitutesAndFooterLayer(
  ctx: CanvasRenderingContext2D,
  model: LineupPosterModel,
  layout: LineupPosterLayout,
  outfieldSprite: HTMLCanvasElement | null,
  crestImg: HTMLImageElement | null
): void {
  const { width: w, height: h } = layout;
  const isEn = model.lang === 'en';
  const centerX = w / 2;

  // 1. Substitutes Section (only when bench players exist — zero empty placeholder boxes!)
  if (model.substitutes.length > 0 && layout.benchHeight > 0) {
    const titleY = layout.benchTop + 20;

    // Centered "Substitutes" / "البدلاء" heading
    ctx.save();
    ctx.direction = isEn ? 'ltr' : 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = isEn ? `800 30px ${DISPLAY_FONT}` : `900 30px ${FONT_FAMILY}`;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(isEn ? 'Substitutes' : 'البدلاء', centerX, titleY);
    ctx.restore();

    // Framed dark-glass substitutes dock (narrower than full width so left "One Team One Dream" and right MAYDAN crest breathe!)
    const dockW = Math.min(640, Math.max(360, layout.benchCols * 124 + 34));
    const dockX = centerX - dockW / 2;
    const dockY = layout.benchTop + 42;
    const dockH = layout.benchHeight - 42;

    ctx.save();
    drawRoundedRectPath(ctx, dockX, dockY, dockW, dockH, 20);
    ctx.fillStyle = 'rgba(5, 7, 12, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.58)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle top glow line inside dock
    const topGloss = ctx.createLinearGradient(dockX + 24, dockY, dockX + dockW - 24, dockY);
    topGloss.addColorStop(0, 'rgba(250, 204, 21, 0)');
    topGloss.addColorStop(0.5, 'rgba(255, 247, 204, 0.85)');
    topGloss.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = topGloss;
    ctx.fillRect(dockX + 24, dockY - 1, dockW - 48, 2.2);
    ctx.restore();

    // Draw Mini 3D Jerseys for each substitute
    const cols = layout.benchCols;
    const rowH = 106;
    const rowGap = 12;
    const cellW = (dockW - 28) / cols;

    model.substitutes.forEach((sub, idx) => {
      const row = Math.floor(idx / cols);
      const rawCol = idx % cols;
      const itemsInRow =
        row === layout.benchRows - 1
          ? model.substitutes.length - row * cols
          : cols;
      const rowSpanW = itemsInRow * cellW;
      const rowStartX = centerX - rowSpanW / 2;
      const visualCol = isEn ? rawCol : itemsInRow - 1 - rawCol;

      const subCx = rowStartX + (visualCol + 0.5) * cellW;
      const subCy = dockY + 65 + row * (rowH + rowGap);

      drawPlayerJerseyUnit(ctx, {
        name: sub.name,
        jersey: sub.jersey,
        isGk: false,
        cx: subCx,
        cy: subCy,
        scale: cols >= 5 ? 0.94 : 1.0,
        lang: model.lang,
        sprite: outfieldSprite,
        isMiniSub: true,
      });
    });
  }

  // 2. Bottom-Left Cinematic Golden Script Motto: "One Team / One Dream"
  const mottoY = h - 102;
  ctx.save();
  ctx.translate(116, mottoY);
  ctx.rotate(-0.14);
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `italic 900 36px ${SCRIPT_FONT}`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#2B1702';

  ctx.strokeText('One Team', 0, -18);
  ctx.fillStyle = createVerticalGoldTextGradient(ctx, -38, 2);
  ctx.fillText('One Team', 0, -18);

  ctx.strokeText('One Dream', 0, 22);
  ctx.fillStyle = createVerticalGoldTextGradient(ctx, 2, 42);
  ctx.fillText('One Dream', 0, 22);
  ctx.restore();

  // 3. Bottom-Right MAYDAN Crowned Gold Crest Emblem
  const crestCx = w - 108;
  const crestCy = h - 98;
  const crestR = 68;
  if (crestImg) {
    ctx.save();
    // Soft golden radial aura
    const glow = ctx.createRadialGradient(crestCx, crestCy, crestR * 0.4, crestCx, crestCy, crestR * 1.35);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(crestCx, crestCy, crestR * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Rounded-square gold-rimmed emblem cleanly framing the new MAYDAN crest
    const boxSize = crestR * 2;
    const boxX = crestCx - crestR;
    const boxY = crestCy - crestR;
    const boxRadius = 26;
    drawRoundedRectPath(ctx, boxX, boxY, boxSize, boxSize, boxRadius);
    ctx.clip();
    const s = Math.max(boxSize / crestImg.width, boxSize / crestImg.height);
    const dw = crestImg.width * s;
    const dh = crestImg.height * s;
    ctx.drawImage(crestImg, crestCx - dw / 2, crestCy - dh / 2, dw, dh);
    ctx.restore();

    ctx.save();
    drawRoundedRectPath(ctx, boxX, boxY, boxSize, boxSize, boxRadius);
    ctx.strokeStyle = createMetallicGoldGradient(ctx, boxX, boxY, boxX + boxSize, boxY + boxSize);
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.restore();
  } else {
    // Fallback metallic gold MAYDAN mark if crest image fails to load
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 900 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = createVerticalGoldTextGradient(ctx, crestCy - 18, crestCy + 18);
    ctx.fillText('MAYDAN', crestCx, crestCy);
    ctx.restore();
  }
}

// ==================== MAIN POSTER EXPORT PIPELINE ====================

/**
 * Renders the normalized LineupPosterModel onto an HTML5 Canvas over the
 * layered photorealistic stadium & 3D jersey assets and exports a real PNG.
 */
export async function generateLineupPosterPng(
  input: BuildLineupPosterInput
): Promise<GeneratedLineupPoster> {
  const model = buildLineupPosterModel(input);
  const layout = computeLineupPosterLayout(model);

  await waitForFontsReady(1500);

  // Load static visual layers & optional saved team crest in parallel
  const [backdropImg, outfieldRaw, gkRaw, crestImg, teamLogoImg] = await Promise.all([
    loadImageSafe(ASSET_STADIUM_BACKDROP),
    loadImageSafe(ASSET_JERSEY_OUTFIELD),
    loadImageSafe(ASSET_JERSEY_GK),
    loadImageSafe(ASSET_MAYDAN_CREST),
    loadImageSafe(model.teamLogoUrl),
  ]);

  const outfieldSprite = extractTransparentJerseySprite('outfield_v1', outfieldRaw);
  const gkSprite = extractTransparentJerseySprite('gk_v1', gkRaw);

  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Layer 1 & 2: Night Stadium + Golden Floodlights + 3D Perspective Grass Pitch
  drawStadiumBackdropLayer(ctx, layout, backdropImg);

  // Layer 3: MAYDAN Headline, Starting Lineup, Team Logo, VS Matchup Bar, Date/Time/Venue, Formation Pill
  drawHeaderLayer(ctx, model, layout, teamLogoImg);

  // Layer 4: Starting Players projected onto the 3D perspective pitch (sorted far-to-near so closer jerseys overlap naturally)
  const orderedStarters = model.starters.slice().sort((a, b) => a.y - b.y);
  for (const starter of orderedStarters) {
    const pt = projectPitchPointToPoster(starter.x, starter.y, layout, starter.isGk);
    drawPlayerJerseyUnit(ctx, {
      name: starter.name,
      jersey: starter.jersey,
      isGk: starter.isGk,
      isCaptain: starter.isCaptain,
      cx: pt.cx,
      cy: pt.cy,
      scale: layout.jerseyScale * pt.depthScale,
      lang: model.lang,
      sprite: starter.isGk ? gkSprite : outfieldSprite,
      isMiniSub: false,
    });
  }

  // Empty lineup gentle fallback notice (only if zero starters assigned)
  if (orderedStarters.length === 0) {
    ctx.save();
    ctx.direction = model.lang === 'en' ? 'ltr' : 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#FEF08A';
    ctx.font = `900 30px ${FONT_FAMILY}`;
    ctx.fillText(
      model.lang === 'en'
        ? 'Assign players on the pitch to build your lineup'
        : 'أضف اللاعبين إلى المراكز لعرض التشكيلة الرسمية',
      layout.width / 2,
      layout.pitchY + layout.pitchH / 2
    );
    ctx.restore();
  }

  // Layer 5: Substitutes Mini-Jersey Dock + "One Team One Dream" + Crowned MAYDAN Crest
  drawSubstitutesAndFooterLayer(ctx, model, layout, outfieldSprite, crestImg);

  const dataUrl = canvas.toDataURL('image/png', 1);
  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1)
  );

  const fileName = buildLineupPosterFileName(model);
  const title =
    model.lang === 'en'
      ? `${model.teamName} — Official Lineup (${model.formationDisplay})`
      : `تشكيلة ${model.teamName} الرسمية (${model.formationDisplay})`;
  const shareText = buildLineupShareText(model);

  return {
    dataUrl,
    blob,
    fileName,
    title,
    shareText,
    width: layout.width,
    height: layout.height,
    model,
  };
}

// ==================== NATIVE SHARE, WHATSAPP & PNG DOWNLOAD ====================

export function downloadLineupPosterPng(
  dataUrl: string,
  blob: Blob | null,
  fileName: string
): void {
  const safeName = fileName && fileName.endsWith('.png') ? fileName : 'maydan-lineup.png';
  const a = document.createElement('a');
  let objUrl: string | null = null;
  if (blob) {
    objUrl = URL.createObjectURL(blob);
    a.href = objUrl;
  } else {
    a.href = dataUrl;
  }
  a.download = safeName;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (objUrl) {
    window.setTimeout(() => URL.revokeObjectURL(objUrl!), 2000);
  }
}

export async function shareLineupPosterPng(params: {
  dataUrl: string;
  blob: Blob | null;
  fileName: string;
  title: string;
  shareText?: string;
}): Promise<'shared' | 'cancelled' | 'downloaded'> {
  const safeName = params.fileName && params.fileName.endsWith('.png') ? params.fileName : 'maydan-lineup.png';

  let fileBlob = params.blob;
  if (!fileBlob && params.dataUrl) {
    try {
      const resp = await fetch(params.dataUrl);
      fileBlob = await resp.blob();
    } catch {
      fileBlob = null;
    }
  }

  if (
    fileBlob &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined'
  ) {
    try {
      const pngFile = new File([fileBlob], safeName, { type: 'image/png' });
      const canShareFiles =
        typeof navigator.canShare === 'function'
          ? navigator.canShare({ files: [pngFile] })
          : false;
      if (canShareFiles) {
        await navigator.share({
          title: params.title || 'MAYDAN Official Lineup',
          text: params.shareText || params.title || '',
          files: [pngFile],
        });
        return 'shared';
      }
    } catch (err: unknown) {
      const name = err && typeof err === 'object' && 'name' in err ? String((err as { name?: string }).name) : '';
      if (name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  downloadLineupPosterPng(params.dataUrl, fileBlob, safeName);
  return 'downloaded';
}

export async function shareLineupPosterWhatsApp(params: {
  dataUrl: string;
  blob: Blob | null;
  fileName: string;
  title: string;
  shareText: string;
}): Promise<'shared' | 'cancelled' | 'whatsapp_fallback'> {
  let fileBlob = params.blob;
  if (!fileBlob && params.dataUrl) {
    try {
      const resp = await fetch(params.dataUrl);
      fileBlob = await resp.blob();
    } catch {
      fileBlob = null;
    }
  }

  if (
    fileBlob &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined'
  ) {
    try {
      const pngFile = new File([fileBlob], params.fileName || 'maydan-lineup.png', { type: 'image/png' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [pngFile] })) {
        await navigator.share({
          title: params.title,
          text: params.shareText,
          files: [pngFile],
        });
        return 'shared';
      }
    } catch (err: unknown) {
      const name = err && typeof err === 'object' && 'name' in err ? String((err as { name?: string }).name) : '';
      if (name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  downloadLineupPosterPng(params.dataUrl, fileBlob, params.fileName);
  const a = document.createElement('a');
  a.href = `https://wa.me/?text=${encodeURIComponent(params.shareText)}`;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return 'whatsapp_fallback';
}
