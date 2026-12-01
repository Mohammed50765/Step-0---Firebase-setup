import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOBILE_TACTICS_MAX_WIDTH,
  isMobileTacticsViewport,
  computeCinematicMobileMetrics,
  shouldShowPosterCornerNumber,
  computeMobilePitchFullscreenLayout,
  mapClientPointToPitchCoords,
} from './tacticsMobileResponsive';
import { projectProClientToPortraitPct } from './tacticsProBoard';
import { projectClientToPitchPct } from './tacticsEngine';

test('isMobileTacticsViewport enforces strict <= 768px boundary and leaves tablet/desktop untouched', () => {
  assert.equal(MOBILE_TACTICS_MAX_WIDTH, 768);
  assert.equal(isMobileTacticsViewport(320), true);
  assert.equal(isMobileTacticsViewport(390), true);
  assert.equal(isMobileTacticsViewport(768), true);
  assert.equal(isMobileTacticsViewport(769), false);
  assert.equal(isMobileTacticsViewport(1024), false);
  assert.equal(isMobileTacticsViewport(1440), false);
  assert.equal(isMobileTacticsViewport(0), false);
});

test('computeCinematicMobileMetrics returns neutral 1x on tablet/desktop and enlarges tokens & names on mobile', () => {
  const desktop = computeCinematicMobileMetrics(1440, true, '6v6');
  assert.deepEqual(desktop, { figBoost: 1, tagScale: 1, isMobile: false });

  const tablet = computeCinematicMobileMetrics(769, true, '6v6');
  assert.deepEqual(tablet, { figBoost: 1, tagScale: 1, isMobile: false });

  const mobileLandscape6v6 = computeCinematicMobileMetrics(390, true, '6v6');
  assert.equal(mobileLandscape6v6.isMobile, true);
  assert.ok(mobileLandscape6v6.figBoost > 1.25 && mobileLandscape6v6.figBoost <= 1.4);
  assert.ok(mobileLandscape6v6.tagScale > 1.2 && mobileLandscape6v6.tagScale <= 1.35);

  const mobileLandscape11v11 = computeCinematicMobileMetrics(390, true, '11v11');
  assert.ok(mobileLandscape11v11.figBoost > 1.1 && mobileLandscape11v11.figBoost < mobileLandscape6v6.figBoost);

  const mobileInline = computeCinematicMobileMetrics(390, false, '6v6');
  assert.equal(mobileInline.isMobile, true);
  assert.ok(mobileInline.figBoost > 1.1 && mobileInline.tagScale > 1.1);
});

test('shouldShowPosterCornerNumber removes duplicate badge on mobile without photo while keeping desktop identical', () => {
  assert.equal(shouldShowPosterCornerNumber(false, true, 390), false);
  assert.equal(shouldShowPosterCornerNumber(true, true, 390), true);
  assert.equal(shouldShowPosterCornerNumber(true, false, 390), false);
  assert.equal(shouldShowPosterCornerNumber(false, true, 769), true);
  assert.equal(shouldShowPosterCornerNumber(false, true, 1440), true);
});

test('computeMobilePitchFullscreenLayout rotates portrait phone to landscape-fill and fits landscape upright', () => {
  const portrait = computeMobilePitchFullscreenLayout(390, 844);
  assert.equal(portrait.rotateToLandscape, true);
  assert.ok(portrait.pitchWidthPx > 580 && portrait.pitchWidthPx <= 820);
  assert.ok(portrait.pitchHeightPx <= 376);

  const landscape = computeMobilePitchFullscreenLayout(844, 390);
  assert.equal(landscape.rotateToLandscape, false);
  assert.ok(landscape.pitchWidthPx <= 820);
  assert.ok(landscape.pitchHeightPx <= 372);
});

test('mapClientPointToPitchCoords accurately transforms both upright and 90deg-CW rotated fullscreen coordinates', () => {
  // Upright 1000x600 SVG
  const uprightRect = { left: 20, top: 40, width: 500, height: 300 };
  assert.deepEqual(mapClientPointToPitchCoords(20, 40, uprightRect, 1000, 600, false), { x: 0, y: 0 });
  assert.deepEqual(mapClientPointToPitchCoords(270, 190, uprightRect, 1000, 600, false), { x: 500, y: 300 });
  assert.deepEqual(mapClientPointToPitchCoords(520, 340, uprightRect, 1000, 600, false), { x: 1000, y: 600 });

  // 90deg CW CSS-rotated fullscreen SVG:
  // visual top-right (nx=1, ny=0) => SVG top-left (x=0, y=0)
  // visual bottom-right (nx=1, ny=1) => SVG top-right (x=1000, y=0)
  // visual top-left (nx=0, ny=0) => SVG bottom-left (x=0, y=600)
  // visual bottom-left (nx=0, ny=1) => SVG bottom-right (x=1000, y=600)
  const rotRect = { left: 10, top: 20, width: 300, height: 600 };
  assert.deepEqual(mapClientPointToPitchCoords(310, 20, rotRect, 1000, 600, true), { x: 0, y: 0 });
  assert.deepEqual(mapClientPointToPitchCoords(310, 620, rotRect, 1000, 600, true), { x: 1000, y: 0 });
  assert.deepEqual(mapClientPointToPitchCoords(10, 20, rotRect, 1000, 600, true), { x: 0, y: 600 });
  assert.deepEqual(mapClientPointToPitchCoords(10, 620, rotRect, 1000, 600, true), { x: 1000, y: 600 });
  assert.deepEqual(mapClientPointToPitchCoords(160, 320, rotRect, 1000, 600, true), { x: 500, y: 300 });

  // Asymmetric point: nx = 0.25 (clientX = 85), ny = 0.2 (clientY = 140) => x = 200, y = 450
  assert.deepEqual(mapClientPointToPitchCoords(85, 140, rotRect, 1000, 600, true), { x: 200, y: 450 });

  // Pro board & inline pitch projections honor isRotated90 cleanly
  const proCenter = projectProClientToPortraitPct(160, 320, rotRect, true);
  assert.ok(Math.abs(proCenter.x - 50) < 0.01 && Math.abs(proCenter.y - 50) < 0.01);

  const inlineCenter = projectClientToPitchPct(160, 320, rotRect, 360, 520, true);
  assert.ok(Math.abs(inlineCenter.x - 50) < 0.01 && Math.abs(inlineCenter.y - 50) < 0.01);
});

