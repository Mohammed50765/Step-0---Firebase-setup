import type { PitchSizeId } from './tacticsData';

/**
 * Mobile-only responsive breakpoint for Tactics & Formations Studio.
 * Tablet (> 768px) and Desktop layouts remain 100% untouched.
 */
export const MOBILE_TACTICS_MAX_WIDTH = 768;

export interface CinematicMobileMetrics {
  /** Multiplier applied to figurine baseScale (strictly 1 on tablet/desktop). */
  figBoost: number;
  /** Multiplier applied to player name tag font/pill (strictly 1 on tablet/desktop). */
  tagScale: number;
  /** True only when viewport width <= 768px. */
  isMobile: boolean;
}

export interface MobilePitchFullscreenLayout {
  /** Rotate horizontal pitch 90deg when phone is held in portrait to maximize pitch area. */
  rotateToLandscape: boolean;
  /** Target pitch CSS width in px (before rotation). */
  pitchWidthPx: number;
  /** Target pitch CSS height in px (before rotation). */
  pitchHeightPx: number;
}

export function isMobileTacticsViewport(viewportWidth: number): boolean {
  return Number.isFinite(viewportWidth) && viewportWidth > 0 && viewportWidth <= MOBILE_TACTICS_MAX_WIDTH;
}

/**
 * Computes mobile-only enlargement factors for Cinematic Mode figurines & name pills.
 * Returns neutral 1x scales above 768px so tablet & desktop stay completely unchanged.
 */
export function computeCinematicMobileMetrics(
  viewportWidth: number,
  isLandscapeBoard: boolean,
  pitchSize: PitchSizeId
): CinematicMobileMetrics {
  if (!isMobileTacticsViewport(viewportWidth)) {
    return { figBoost: 1, tagScale: 1, isMobile: false };
  }

  if (isLandscapeBoard) {
    // 860x520 SVG downscaled into <= 768px mobile screen: boost figurines & player names cleanly
    const is11 = pitchSize === '11v11';
    return {
      figBoost: is11 ? 1.2 : 1.32,
      tagScale: is11 ? 1.18 : 1.28,
      isMobile: true,
    };
  }

  // Inline 360x520 portrait pitch on mobile
  const is11 = pitchSize === '11v11';
  return {
    figBoost: is11 ? 1.08 : 1.16,
    tagScale: is11 ? 1.1 : 1.16,
    isMobile: true,
  };
}

/**
 * Decides whether to show the yellow corner jersey badge in Poster mode.
 * On mobile (<= 768px), if a player has no photo, their jersey number already appears
 * centered inside the circle (#10, #7...) — hiding the duplicate yellow badge avoids overlap.
 * On tablet/desktop (> 768px), behavior stays 100% unchanged.
 */
export function shouldShowPosterCornerNumber(
  hasPhoto: boolean,
  showNumbers: boolean,
  viewportWidth: number
): boolean {
  if (!showNumbers) return false;
  if (!isMobileTacticsViewport(viewportWidth)) return true;
  return hasPhoto;
}

/**
 * Computes maximum safe pitch dimensions (860:520 aspect ratio) inside a mobile fullscreen viewport.
 * When held in portrait (height > width), rotates pitch 90deg into landscape to maximize visibility.
 */
export function computeMobilePitchFullscreenLayout(
  viewportWidth: number,
  viewportHeight: number,
  aspectRatio: number = 860 / 520
): MobilePitchFullscreenLayout {
  const vw = Math.max(240, Number.isFinite(viewportWidth) ? viewportWidth : 390);
  const vh = Math.max(240, Number.isFinite(viewportHeight) ? viewportHeight : 844);
  const ratio = aspectRatio > 0 ? aspectRatio : 860 / 520;
  const rotateToLandscape = vh > vw;

  if (rotateToLandscape) {
    // Rotated 90deg: pitchWidth maps onto viewport height, pitchHeight maps onto viewport width
    const availW = Math.max(220, vh - 24);
    const availH = Math.max(180, vw - 14);
    const pitchWidthPx = Math.floor(Math.min(availW, availH * ratio));
    const pitchHeightPx = Math.floor(pitchWidthPx / ratio);
    return { rotateToLandscape: true, pitchWidthPx, pitchHeightPx };
  }

  // Device already in landscape
  const availW = Math.max(240, vw - 24);
  const availH = Math.max(180, vh - 18);
  const pitchWidthPx = Math.floor(Math.min(availW, availH * ratio));
  const pitchHeightPx = Math.floor(pitchWidthPx / ratio);
  return { rotateToLandscape: false, pitchWidthPx, pitchHeightPx };
}

/**
 * Maps viewport client coordinates (clientX, clientY) onto local SVG viewBox coordinates
 * (0..viewBoxW, 0..viewBoxH), accurately compensating for CSS `transform: rotate(90deg)`
 * when mobile pitch fullscreen uses the 90° clockwise fallback rotation.
 *
 * Math verification for 90° clockwise rotation around center:
 * - Screen top-right (nx=1, ny=0)  -> SVG origin (0, 0)
 * - Screen bottom-right (nx=1, ny=1) -> SVG top-right (viewBoxW, 0)
 * - Screen top-left (nx=0, ny=0)   -> SVG bottom-left (0, viewBoxH)
 * - Screen bottom-left (nx=0, ny=1) -> SVG bottom-right (viewBoxW, viewBoxH)
 */
export function mapClientPointToPitchCoords(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  viewBoxW: number,
  viewBoxH: number,
  isRotated90 = false
): { x: number; y: number } {
  const safeW = Math.max(1, Number.isFinite(rect.width) ? rect.width : 1);
  const safeH = Math.max(1, Number.isFinite(rect.height) ? rect.height : 1);
  const nx = (clientX - rect.left) / safeW;
  const ny = (clientY - rect.top) / safeH;

  if (isRotated90) {
    return {
      x: ny * viewBoxW,
      y: (1 - nx) * viewBoxH,
    };
  }

  return {
    x: nx * viewBoxW,
    y: ny * viewBoxH,
  };
}

