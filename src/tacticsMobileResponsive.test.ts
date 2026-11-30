import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOBILE_TACTICS_MAX_WIDTH,
  isMobileTacticsViewport,
  computeCinematicMobileMetrics,
  shouldShowPosterCornerNumber,
  computeMobilePitchFullscreenLayout,
} from './tacticsMobileResponsive';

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
