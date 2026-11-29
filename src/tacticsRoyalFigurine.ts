import type { RoleGroup, TacticalPhaseId } from './tacticsData';
import type { CinematicCameraAngle, StudioViewMode } from './tacticsStudio';

export type RoyalTeam = 'gold' | 'silver';
export type RoyalFigurineAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'turn'
  | 'pass'
  | 'receive'
  | 'shoot'
  | 'defend'
  | 'press';

export type RoyalRoleCode = 'GK' | 'DEF' | 'MID' | 'FWD';
export type RoyalActiveMode = 'selected' | 'active' | 'none';
export type RoyalMotionTier = 'none' | 'run' | 'sprint';

export interface Point2D {
  x: number;
  y: number;
}

export interface JerseyTypographySpec {
  text: string;
  fontSize: number;
  yOffset: number;
  letterSpacing: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  strokeOpacity: number;
}

export interface OrientationSpec {
  bodyAngleDeg: number;
  gazeAngleDeg: number;
  showGaze: boolean;
  gazeDeltaDeg: number;
}

export interface MotionTrailSpec {
  visible: boolean;
  tier: RoyalMotionTier;
  trailAngleDeg: number;
  length: number;
  opacity: number;
  echoCount: 0 | 1 | 2;
  echoSpacing: number;
  echoOpacity: number;
}

export interface BallInteractionSpec {
  showPossession: boolean;
  possessionOpacity: number;
  showPassPulse: boolean;
  passAngleDeg: number;
  passPulseOpacity: number;
  passPulseScale: number;
  receiveScaleX: number;
  receiveScaleY: number;
  isReceiving: boolean;
}

export interface PressureSpec {
  active: boolean;
  intensity: number;
  targetAngleDeg: number;
  colorTone: RoyalTeam;
}

export interface RoleBadgeSpec {
  visible: boolean;
  label: RoyalRoleCode;
}

export interface RoyalActiveCoreSpec {
  mode: RoyalActiveMode;
  visible: boolean;
  outerOpacity: number;
  innerOpacity: number;
  pulseAnimated: boolean;
  orientationAngleDeg: number;
}

export interface RoyalFigurineVisualState {
  enabled: boolean;
  /** Strictly 0 — tactical anchor coordinates are never displaced. */
  anchorOffsetX: 0;
  anchorOffsetY: 0;
  compactScale: number;
  jersey: JerseyTypographySpec;
  orientation: OrientationSpec;
  activeCore: RoyalActiveCoreSpec;
  ball: BallInteractionSpec;
  motionTrail: MotionTrailSpec;
  pressure: PressureSpec;
  roleBadge: RoleBadgeSpec;
  reducedMotion: boolean;
}

/**
 * Palette constants for MAYDAN — ROYAL CINEMATIC FIGURINE.
 * Restrained obsidian & champagne gold with refined platinum-silver opponent contrast.
 */
export const ROYAL_FIGURINE_PALETTE = {
  obsidian: '#0B0B0D',
  obsidianSurface: '#141519',
  champagneGold: '#D4B475',
  champagneBright: '#F1DFB6',
  champagneDeep: '#8E6D31',
  silverLight: '#E2E8F0',
  silverMid: '#94A3B8',
  silverDeep: '#334155',
} as const;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Normalizes an angle in degrees to (-180, 180].
 */
export function normalizeAngleDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a <= -180) a += 360;
  return a;
}

/**
 * Computes the signed shortest angular delta from `fromDeg` to `toDeg` in (-180, 180].
 */
export function shortestAngleDeltaDeg(fromDeg: number, toDeg: number): number {
  return normalizeAngleDeg(toDeg - fromDeg);
}

/**
 * Smoothly interpolates between two compass angles without 360-degree wrap jumps.
 */
export function lerpAngleDeg(fromDeg: number, toDeg: number, factor: number): number {
  const f = clamp(factor, 0, 1);
  return normalizeAngleDeg(fromDeg + shortestAngleDeltaDeg(fromDeg, toDeg) * f);
}

/**
 * Strict isolation gate: Royal Cinematic Figurine activates ONLY in
 * `viewMode === 'cinematic'` AND `effectiveCam === 'cinematic'`.
 * Top-down (`top`), Wide (`wide`), Studio, Poster, and FIFA modes return `false`.
 */
export function isRoyalCinematicMode(
  viewMode: StudioViewMode | string,
  effectiveCam: CinematicCameraAngle | string
): boolean {
  return viewMode === 'cinematic' && effectiveCam === 'cinematic';
}

/**
 * Maps internal role group to compact 3-letter tactical code.
 */
export function mapRoleGroupToCode(roleGroup: RoleGroup | string | undefined): RoyalRoleCode {
  switch (roleGroup) {
    case 'gk':
      return 'GK';
    case 'def':
      return 'DEF';
    case 'fwd':
      return 'FWD';
    case 'wing':
    case 'mid':
    default:
      return 'MID';
  }
}

/**
 * Formats jersey text and auto-adjusts typography for 1-digit, 2-digit, and 3-char tokens.
 * Uses real player jersey number when provided; never injects hardcoded fake numbers.
 */
export function resolveJerseyTypography(
  rawLabel: string | number | null | undefined,
  team: RoyalTeam
): JerseyTypographySpec {
  const cleaned = String(rawLabel ?? '').trim().slice(0, 3);
  const len = cleaned.length;

  let fontSize = 5.6;
  let yOffset = -4.1;
  let letterSpacing = 0;

  if (len <= 1) {
    fontSize = 6.6;
    yOffset = -3.9;
    letterSpacing = 0;
  } else if (len === 2) {
    fontSize = 5.5;
    yOffset = -4.05;
    letterSpacing = -0.18;
  } else {
    fontSize = 4.25;
    yOffset = -4.35;
    letterSpacing = -0.32;
  }

  if (team === 'gold') {
    return {
      text: cleaned,
      fontSize,
      yOffset,
      letterSpacing,
      fill: ROYAL_FIGURINE_PALETTE.obsidian,
      stroke: ROYAL_FIGURINE_PALETTE.champagneBright,
      strokeWidth: 0.24,
      strokeOpacity: 0.34,
    };
  }

  return {
    text: cleaned,
    fontSize,
    yOffset,
    letterSpacing,
    fill: '#0A0F18',
    stroke: '#F8FAFC',
    strokeWidth: 0.24,
    strokeOpacity: 0.36,
  };
}

/**
 * Separates body orientation (compass base + directional nose) from optional restrained gaze cue.
 * Gaze marker only appears when a reliable distinct gaze target (ball or pass target) differs
 * meaningfully from body direction (22°..135°) — never renders permanent radar cones.
 */
export function resolveBodyAndGazeOrientation(input: {
  playerSvgPt: Point2D;
  moveDeltaSvg: Point2D;
  isMoving: boolean;
  ballSvgPt: Point2D;
  passTargetSvgPt?: Point2D | null;
  hasReliableGazeTarget?: boolean;
  prevBodyAngleDeg?: number;
  defaultAngleDeg: number;
  reducedMotion: boolean;
}): OrientationSpec {
  const moveDist = Math.hypot(input.moveDeltaSvg.x, input.moveDeltaSvg.y);
  const toBallDx = input.ballSvgPt.x - input.playerSvgPt.x;
  const toBallDy = input.ballSvgPt.y - input.playerSvgPt.y;
  const ballDist = Math.hypot(toBallDx, toBallDy);

  let targetBodyAngle = input.defaultAngleDeg;
  if (input.isMoving && moveDist >= 3.0) {
    targetBodyAngle = (Math.atan2(input.moveDeltaSvg.y, input.moveDeltaSvg.x) * 180) / Math.PI;
  } else if (ballDist >= 4.0) {
    targetBodyAngle = (Math.atan2(toBallDy, toBallDx) * 180) / Math.PI;
  }

  const bodyAngleDeg =
    input.prevBodyAngleDeg === undefined || input.reducedMotion
      ? normalizeAngleDeg(targetBodyAngle)
      : lerpAngleDeg(input.prevBodyAngleDeg, targetBodyAngle, 0.26);

  const gazeTarget = input.passTargetSvgPt || input.ballSvgPt;
  const reliable = input.hasReliableGazeTarget ?? Boolean(gazeTarget);
  if (!reliable || !gazeTarget) {
    return {
      bodyAngleDeg,
      gazeAngleDeg: bodyAngleDeg,
      showGaze: false,
      gazeDeltaDeg: 0,
    };
  }

  const gx = gazeTarget.x - input.playerSvgPt.x;
  const gy = gazeTarget.y - input.playerSvgPt.y;
  const gDist = Math.hypot(gx, gy);
  if (gDist < 10) {
    return {
      bodyAngleDeg,
      gazeAngleDeg: bodyAngleDeg,
      showGaze: false,
      gazeDeltaDeg: 0,
    };
  }

  const gazeAngleDeg = normalizeAngleDeg((Math.atan2(gy, gx) * 180) / Math.PI);
  const delta = Math.abs(shortestAngleDeltaDeg(bodyAngleDeg, gazeAngleDeg));

  // Show compact gaze marker only when head/eye scan meaningfully diverges from body run/stance
  const showGaze = (input.isMoving || Boolean(input.passTargetSvgPt)) && delta >= 22 && delta <= 135;

  return {
    bodyAngleDeg,
    gazeAngleDeg,
    showGaze,
    gazeDeltaDeg: delta,
  };
}

/**
 * Computes speed-responsive kinetic motion trail + 1–2 low-opacity motion echoes.
 * Walk / idle / reduced-motion / data-saver => completely hidden (clean cleanup).
 */
export function resolveMotionTrailSpec(input: {
  moveDistPct: number;
  moveAngleDeg: number;
  isMoving: boolean;
  action: RoyalFigurineAction;
  localT: number;
  reducedMotion: boolean;
  isDataSaver?: boolean;
}): MotionTrailSpec {
  const hidden: MotionTrailSpec = {
    visible: false,
    tier: 'none',
    trailAngleDeg: normalizeAngleDeg(input.moveAngleDeg + 180),
    length: 0,
    opacity: 0,
    echoCount: 0,
    echoSpacing: 0,
    echoOpacity: 0,
  };

  if (input.reducedMotion || input.isDataSaver || !input.isMoving) {
    return hidden;
  }

  // Smooth fade-in and fade-out at start/end of movement window so trails clear cleanly when stopping
  const envelope = Math.sin(clamp(input.localT, 0, 1) * Math.PI);
  if (envelope < 0.14) {
    return hidden;
  }

  const dist = Math.max(0, input.moveDistPct);
  const isSprint = input.action === 'sprint' || input.action === 'press' || dist >= 18;
  const isRun = !isSprint && (input.action === 'run' || dist >= 7.5);

  if (!isSprint && !isRun) {
    // Slow walk / subtle shift => no trail clutter
    return hidden;
  }

  const trailAngleDeg = normalizeAngleDeg(input.moveAngleDeg + 180);

  if (isSprint) {
    const speedFactor = clamp((dist - 14) / 22, 0.35, 1);
    return {
      visible: true,
      tier: 'sprint',
      trailAngleDeg,
      length: Number((15.5 + speedFactor * 8.5 * envelope).toFixed(2)),
      opacity: Number((0.46 * envelope).toFixed(3)),
      echoCount: envelope > 0.36 ? 2 : 1,
      echoSpacing: Number((5.2 + speedFactor * 2.2).toFixed(2)),
      echoOpacity: Number((0.22 * envelope).toFixed(3)),
    };
  }

  const runFactor = clamp((dist - 6.5) / 11.5, 0.25, 1);
  return {
    visible: true,
    tier: 'run',
    trailAngleDeg,
    length: Number((10.5 + runFactor * 5.0 * envelope).toFixed(2)),
    opacity: Number((0.30 * envelope).toFixed(3)),
    echoCount: 1,
    echoSpacing: Number((4.4 + runFactor * 1.4).toFixed(2)),
    echoOpacity: Number((0.15 * envelope).toFixed(3)),
  };
}

/**
 * Determines single-owner ball possession cleanly without dual possession or flickering.
 * Returns `{ team, idx }` for the single closest player within possession threshold when ball is not in flight.
 */
export function resolveSingleBallOwner(input: {
  ballPct: Point2D;
  ourPct: ReadonlyArray<Point2D>;
  oppPct: ReadonlyArray<Point2D>;
  showOpponents: boolean;
  ballInFlight: boolean;
  possessionRadiusPct?: number;
}): { team: RoyalTeam; idx: number } | null {
  if (input.ballInFlight) return null;
  const maxDist = input.possessionRadiusPct ?? 11.5;

  let best: { team: RoyalTeam; idx: number; dist: number } | null = null;

  for (let i = 0; i < input.ourPct.length; i++) {
    const p = input.ourPct[i];
    const d = Math.hypot(p.x - input.ballPct.x, p.y - input.ballPct.y);
    if (d <= maxDist && (!best || d < best.dist)) {
      best = { team: 'gold', idx: i, dist: d };
    }
  }

  if (input.showOpponents) {
    for (let i = 0; i < input.oppPct.length; i++) {
      const p = input.oppPct[i];
      const d = Math.hypot(p.x - input.ballPct.x, p.y - input.ballPct.y);
      // Slight tie-breaker preference (0.35 pct) avoids rapid flicker when two players overlap equidistantly
      if (d <= maxDist && (!best || d + 0.35 < best.dist)) {
        best = { team: 'silver', idx: i, dist: d };
      }
    }
  }

  return best ? { team: best.team, idx: best.idx } : null;
}

/**
 * Resolves ball possession, passing directional pulse, and receiving settling compression.
 */
export function resolveBallInteractionFeedback(input: {
  isBallOwner: boolean;
  ballInFlight: boolean;
  action: RoyalFigurineAction;
  actionT: number;
  passAngleDeg: number;
  reducedMotion: boolean;
}): BallInteractionSpec {
  const showPossession = input.isBallOwner && !input.ballInFlight;
  const possessionOpacity = showPossession ? 0.92 : 0;

  const isPassingAction = input.action === 'pass' || input.action === 'shoot';
  const clampedT = clamp(input.actionT, 0, 1);
  let showPassPulse = false;
  let passPulseOpacity = 0;
  let passPulseScale = 1;

  if (isPassingAction && clampedT > 0.04 && clampedT < 0.88) {
    showPassPulse = true;
    if (input.reducedMotion) {
      passPulseOpacity = 0.55;
      passPulseScale = 1;
    } else {
      const wave = Math.sin(clamp((clampedT - 0.04) / 0.84, 0, 1) * Math.PI);
      passPulseOpacity = Number((0.86 * wave).toFixed(3));
      passPulseScale = Number((0.92 + 0.24 * clampedT).toFixed(3));
    }
  }

  const isReceiving = input.action === 'receive' && clampedT > 0.02 && clampedT < 0.98;
  let receiveScaleX = 1;
  let receiveScaleY = 1;
  if (isReceiving && !input.reducedMotion) {
    // Subtle physical cushioning compression on first touch, settling smoothly back to 1.0
    const compress = Math.sin(clampedT * Math.PI);
    receiveScaleX = Number((1 + 0.055 * compress).toFixed(3));
    receiveScaleY = Number((1 - 0.048 * compress).toFixed(3));
  }

  return {
    showPossession,
    possessionOpacity,
    showPassPulse,
    passAngleDeg: normalizeAngleDeg(input.passAngleDeg),
    passPulseOpacity,
    passPulseScale,
    receiveScaleX,
    receiveScaleY,
    isReceiving,
  };
}

/**
 * Resolves the 4-bracket pressure/defensive marking indicator ONLY from genuine tactical state.
 */
export function resolvePressureState(input: {
  team: RoyalTeam;
  action: RoyalFigurineAction;
  phase: TacticalPhaseId;
  isAlert: boolean;
  playerSvgPt: Point2D;
  nearestOpponentSvgPt: Point2D | null;
  nearestOpponentDistPct: number;
  isBallOwner: boolean;
}): PressureSpec {
  // Ball carrier is in possession, not pressing an opponent
  if (input.isBallOwner || !input.nearestOpponentSvgPt) {
    return {
      active: false,
      intensity: 0,
      targetAngleDeg: 0,
      colorTone: input.team,
    };
  }

  const isPressAction = input.action === 'press' || input.action === 'defend';
  const isGoldPressPhase =
    input.team === 'gold' &&
    (input.phase === 'highpress' || input.phase === 'gegenpress' || input.phase === 'defend') &&
    input.nearestOpponentDistPct <= 22;
  const isOppMarking = input.team === 'silver' && input.isAlert && input.nearestOpponentDistPct <= 24;

  const active =
    (isPressAction && input.nearestOpponentDistPct <= 25) ||
    isGoldPressPhase ||
    isOppMarking;

  if (!active) {
    return {
      active: false,
      intensity: 0,
      targetAngleDeg: 0,
      colorTone: input.team,
    };
  }

  const dx = input.nearestOpponentSvgPt.x - input.playerSvgPt.x;
  const dy = input.nearestOpponentSvgPt.y - input.playerSvgPt.y;
  const targetAngleDeg = normalizeAngleDeg((Math.atan2(dy, dx) * 180) / Math.PI);
  const proximity = clamp(1 - input.nearestOpponentDistPct / 26, 0.35, 1);
  const intensity = Number((input.action === 'press' ? Math.max(0.75, proximity) : proximity * 0.82).toFixed(3));

  return {
    active: true,
    intensity,
    targetAngleDeg,
    colorTone: input.team,
  };
}

/**
 * Optional role identification (`GK`/`DEF`/`MID`/`FWD`):
 * NEVER permanently displayed above all players — shown only for selected player
 * or at high zoom when not crowded.
 */
export function resolveRoleBadgeVisibility(input: {
  roleGroup: RoleGroup | string | undefined;
  isSelected: boolean;
  zoomPct: number;
  isCrowded: boolean;
}): RoleBadgeSpec {
  const label = mapRoleGroupToCode(input.roleGroup);
  const visible = input.isSelected || (input.zoomPct >= 135 && !input.isCrowded);
  return { visible, label };
}

/**
 * Computes compact responsive scaling multiplier so crowded 6v6 / 11v11 spacing remains legible
 * without ever moving the player's tactical `(x, y)` coordinates.
 */
export function resolveCompactScaleFactor(input: {
  pitchSize: '5v5' | '6v6' | '7v7' | '11v11';
  nearestNeighborDistPct: number;
}): number {
  const base = input.pitchSize === '11v11' ? 0.94 : 1.0;
  if (input.nearestNeighborDistPct < 9.5) {
    return Number((base * 0.92).toFixed(3));
  }
  if (input.nearestNeighborDistPct < 13) {
    return Number((base * 0.96).toFixed(3));
  }
  return base;
}

/**
 * Master visual state resolver for MAYDAN — ROYAL CINEMATIC FIGURINE.
 * Enforces strict Cinematic-only isolation, 6-tier visual priority hierarchy,
 * and `prefers-reduced-motion` static fallbacks.
 */
export function resolveRoyalFigurineVisualState(input: {
  viewMode: StudioViewMode | string;
  effectiveCam: CinematicCameraAngle | string;
  team: RoyalTeam;
  jerseyLabel: string | number | null | undefined;
  roleGroup?: RoleGroup | string;
  pitchSize: '5v5' | '6v6' | '7v7' | '11v11';
  zoomPct: number;
  phase: TacticalPhaseId;
  action: RoyalFigurineAction;
  actionT: number;
  localT: number;
  isMoving: boolean;
  moveDistPct: number;
  moveDeltaSvg: Point2D;
  playerSvgPt: Point2D;
  ballSvgPt: Point2D;
  passTargetSvgPt?: Point2D | null;
  nearestOpponentSvgPt: Point2D | null;
  nearestOpponentDistPct: number;
  nearestNeighborDistPct: number;
  prevBodyAngleDeg?: number;
  isSelected: boolean;
  isActive: boolean;
  isAlert: boolean;
  isBallOwner: boolean;
  ballInFlight: boolean;
  reducedMotion: boolean;
  isDataSaver?: boolean;
}): RoyalFigurineVisualState {
  const enabled = isRoyalCinematicMode(input.viewMode, input.effectiveCam);
  const jersey = resolveJerseyTypography(input.jerseyLabel, input.team);
  const defaultAngleDeg = input.team === 'gold' ? -90 : 90;

  if (!enabled) {
    return {
      enabled: false,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      compactScale: 1,
      jersey,
      orientation: {
        bodyAngleDeg: defaultAngleDeg,
        gazeAngleDeg: defaultAngleDeg,
        showGaze: false,
        gazeDeltaDeg: 0,
      },
      activeCore: {
        mode: 'none',
        visible: false,
        outerOpacity: 0,
        innerOpacity: 0,
        pulseAnimated: false,
        orientationAngleDeg: defaultAngleDeg,
      },
      ball: {
        showPossession: false,
        possessionOpacity: 0,
        showPassPulse: false,
        passAngleDeg: defaultAngleDeg,
        passPulseOpacity: 0,
        passPulseScale: 1,
        receiveScaleX: 1,
        receiveScaleY: 1,
        isReceiving: false,
      },
      motionTrail: {
        visible: false,
        tier: 'none',
        trailAngleDeg: normalizeAngleDeg(defaultAngleDeg + 180),
        length: 0,
        opacity: 0,
        echoCount: 0,
        echoSpacing: 0,
        echoOpacity: 0,
      },
      pressure: {
        active: false,
        intensity: 0,
        targetAngleDeg: defaultAngleDeg,
        colorTone: input.team,
      },
      roleBadge: {
        visible: false,
        label: mapRoleGroupToCode(input.roleGroup),
      },
      reducedMotion: input.reducedMotion,
    };
  }

  // Priority 1 & 2: Identity/Number + Body & Orientation
  const orientation = resolveBodyAndGazeOrientation({
    playerSvgPt: input.playerSvgPt,
    moveDeltaSvg: input.moveDeltaSvg,
    isMoving: input.isMoving,
    ballSvgPt: input.ballSvgPt,
    passTargetSvgPt: input.passTargetSvgPt,
    hasReliableGazeTarget: true,
    prevBodyAngleDeg: input.prevBodyAngleDeg,
    defaultAngleDeg,
    reducedMotion: input.reducedMotion,
  });

  // Priority 3: Active / Selected state (normal idle players stay clean)
  const activeMode: RoyalActiveMode = input.isSelected
    ? 'selected'
    : input.isActive
    ? 'active'
    : 'none';
  const activeCore: RoyalActiveCoreSpec = {
    mode: activeMode,
    visible: activeMode !== 'none',
    outerOpacity: activeMode === 'selected' ? 0.94 : activeMode === 'active' ? 0.56 : 0,
    innerOpacity: activeMode === 'selected' ? 0.72 : activeMode === 'active' ? 0.34 : 0,
    pulseAnimated: activeMode !== 'none' && !input.reducedMotion && !input.isDataSaver,
    orientationAngleDeg: orientation.bodyAngleDeg,
  };

  // Priority 4: Ball possession / passing / receiving
  const passRefPt = input.passTargetSvgPt || input.ballSvgPt;
  const passAngleDeg =
    Math.hypot(passRefPt.x - input.playerSvgPt.x, passRefPt.y - input.playerSvgPt.y) >= 3
      ? (Math.atan2(passRefPt.y - input.playerSvgPt.y, passRefPt.x - input.playerSvgPt.x) * 180) / Math.PI
      : orientation.bodyAngleDeg;

  const ball = resolveBallInteractionFeedback({
    isBallOwner: input.isBallOwner,
    ballInFlight: input.ballInFlight,
    action: input.action,
    actionT: input.actionT,
    passAngleDeg,
    reducedMotion: input.reducedMotion,
  });

  // Priority 5: Movement trail & Pressure brackets
  const moveAngleDeg =
    Math.hypot(input.moveDeltaSvg.x, input.moveDeltaSvg.y) >= 1.5
      ? (Math.atan2(input.moveDeltaSvg.y, input.moveDeltaSvg.x) * 180) / Math.PI
      : orientation.bodyAngleDeg;

  const motionTrail = resolveMotionTrailSpec({
    moveDistPct: input.moveDistPct,
    moveAngleDeg,
    isMoving: input.isMoving,
    action: input.action,
    localT: input.localT,
    reducedMotion: input.reducedMotion,
    isDataSaver: input.isDataSaver,
  });

  const rawPressure = resolvePressureState({
    team: input.team,
    action: input.action,
    phase: input.phase,
    isAlert: input.isAlert,
    playerSvgPt: input.playerSvgPt,
    nearestOpponentSvgPt: input.nearestOpponentSvgPt,
    nearestOpponentDistPct: input.nearestOpponentDistPct,
    isBallOwner: input.isBallOwner,
  });

  // Strict priority suppression: never stack pressure brackets on top of an active pass pulse
  // or when player already has both selected core + ball interaction to prevent visual overload.
  const suppressPressure = ball.showPassPulse || ball.showPossession;
  const pressure: PressureSpec = suppressPressure
    ? { ...rawPressure, active: false, intensity: 0 }
    : rawPressure;

  // Priority 6: Optional Role Badge (never permanent on all players; hidden when crowded unless selected)
  const isCrowded = input.nearestNeighborDistPct < 13.5 || input.pitchSize === '11v11';
  const roleBadge = resolveRoleBadgeVisibility({
    roleGroup: input.roleGroup,
    isSelected: input.isSelected,
    zoomPct: input.zoomPct,
    isCrowded,
  });

  const compactScale = resolveCompactScaleFactor({
    pitchSize: input.pitchSize,
    nearestNeighborDistPct: input.nearestNeighborDistPct,
  });

  return {
    enabled: true,
    anchorOffsetX: 0,
    anchorOffsetY: 0,
    compactScale,
    jersey,
    orientation,
    activeCore,
    ball,
    motionTrail,
    pressure,
    roleBadge,
    reducedMotion: input.reducedMotion,
  };
}
