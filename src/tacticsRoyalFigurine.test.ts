import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isRoyalCinematicMode,
  lerpAngleDeg,
  mapRoleGroupToCode,
  normalizeAngleDeg,
  resolveBallInteractionFeedback,
  resolveBodyAndGazeOrientation,
  resolveCompactScaleFactor,
  resolveJerseyTypography,
  resolveMotionTrailSpec,
  resolvePressureState,
  resolveRoleBadgeVisibility,
  resolveRoyalFigurineVisualState,
  resolveSingleBallOwner,
} from './tacticsRoyalFigurine';

const BASE_INPUT = {
  viewMode: 'cinematic' as const,
  effectiveCam: 'cinematic' as const,
  team: 'gold' as const,
  jerseyLabel: '10',
  roleGroup: 'mid' as const,
  pitchSize: '6v6' as const,
  zoomPct: 100,
  phase: 'attack' as const,
  action: 'idle' as const,
  actionT: 1,
  localT: 1,
  isMoving: false,
  moveDistPct: 0,
  moveDeltaSvg: { x: 0, y: 0 },
  playerSvgPt: { x: 180, y: 260 },
  ballSvgPt: { x: 180, y: 200 },
  passTargetSvgPt: null,
  nearestOpponentSvgPt: { x: 180, y: 150 },
  nearestOpponentDistPct: 30,
  nearestNeighborDistPct: 22,
  isSelected: false,
  isActive: false,
  isAlert: false,
  isBallOwner: false,
  ballInFlight: false,
  reducedMotion: false,
  isDataSaver: false,
};

// 1. Strict Cinematic-Only Isolation
test('isRoyalCinematicMode activates ONLY for viewMode=cinematic + effectiveCam=cinematic', () => {
  assert.equal(isRoyalCinematicMode('cinematic', 'cinematic'), true);
  assert.equal(isRoyalCinematicMode('cinematic', 'top'), false);
  assert.equal(isRoyalCinematicMode('cinematic', 'wide'), false);
  assert.equal(isRoyalCinematicMode('studio', 'cinematic'), false);
  assert.equal(isRoyalCinematicMode('poster', 'cinematic'), false);
  assert.equal(isRoyalCinematicMode('fifa', 'cinematic'), false);
});

test('Top-down and Wide camera modes disable all Royal Figurine overlays and effects', () => {
  for (const cam of ['top', 'wide'] as const) {
    const state = resolveRoyalFigurineVisualState({
      ...BASE_INPUT,
      effectiveCam: cam,
      isSelected: true,
      isActive: true,
      isMoving: true,
      action: 'sprint',
      moveDistPct: 26,
      localT: 0.5,
      isBallOwner: true,
      isAlert: true,
    });
    assert.equal(state.enabled, false, `Royal mode must be disabled in ${cam} camera`);
    assert.equal(state.activeCore.visible, false);
    assert.equal(state.motionTrail.visible, false);
    assert.equal(state.ball.showPossession, false);
    assert.equal(state.ball.showPassPulse, false);
    assert.equal(state.pressure.active, false);
    assert.equal(state.roleBadge.visible, false);
    assert.equal(state.orientation.showGaze, false);
    assert.equal(state.compactScale, 1);
  }
});

// 2. Player Body Orientation & Gaze Separation
test('body orientation tracks movement smoothly without 360-degree wrap jumps', () => {
  assert.equal(normalizeAngleDeg(190), -170);
  assert.equal(normalizeAngleDeg(-190), 170);
  const lerped = lerpAngleDeg(175, -175, 0.5);
  assert.equal(Math.abs(lerped), 180);

  const orient = resolveBodyAndGazeOrientation({
    playerSvgPt: { x: 100, y: 200 },
    moveDeltaSvg: { x: 40, y: 0 }, // moving right -> 0 deg
    isMoving: true,
    ballSvgPt: { x: 100, y: 120 }, // ball straight up -> -90 deg
    prevBodyAngleDeg: 0,
    defaultAngleDeg: -90,
    reducedMotion: false,
  });
  assert.equal(Math.round(orient.bodyAngleDeg), 0);
  assert.equal(Math.round(orient.gazeAngleDeg), -90);
  assert.equal(orient.showGaze, true);
  assert.equal(Math.round(orient.gazeDeltaDeg), 90);
});

test('gaze marker stays hidden when player already faces ball directly or target is unreliable', () => {
  const aligned = resolveBodyAndGazeOrientation({
    playerSvgPt: { x: 100, y: 200 },
    moveDeltaSvg: { x: 0, y: -30 }, // moving toward ball (-90 deg)
    isMoving: true,
    ballSvgPt: { x: 100, y: 120 }, // ball at -90 deg
    prevBodyAngleDeg: -90,
    defaultAngleDeg: -90,
    reducedMotion: false,
  });
  assert.equal(aligned.showGaze, false);

  const unreliable = resolveBodyAndGazeOrientation({
    playerSvgPt: { x: 100, y: 200 },
    moveDeltaSvg: { x: 30, y: 0 },
    isMoving: true,
    ballSvgPt: { x: 100, y: 120 },
    hasReliableGazeTarget: false,
    defaultAngleDeg: -90,
    reducedMotion: false,
  });
  assert.equal(unreliable.showGaze, false);
});

// 3. Jersey Number Typography (Real Data, 1-digit & 2-digit auto sizing)
test('jersey typography preserves real player numbers and auto-sizes 1, 2, and 3 characters', () => {
  const oneDigit = resolveJerseyTypography(7, 'gold');
  const twoDigit = resolveJerseyTypography('10', 'gold');
  const threeChar = resolveJerseyTypography('CDM', 'silver');

  assert.equal(oneDigit.text, '7');
  assert.equal(twoDigit.text, '10');
  assert.equal(threeChar.text, 'CDM');
  assert.ok(oneDigit.fontSize > twoDigit.fontSize, '1-digit font size should exceed 2-digit');
  assert.ok(twoDigit.fontSize > threeChar.fontSize, '2-digit font size should exceed 3-char');
  assert.equal(oneDigit.fill, '#0B0B0D');
  assert.equal(threeChar.fill, '#0A0F18');
});

// 4. Active vs Selected States & Clean Idle Players
test('distinguishes selected, active, and clean idle player states', () => {
  const idleState = resolveRoyalFigurineVisualState({ ...BASE_INPUT });
  assert.equal(idleState.activeCore.mode, 'none');
  assert.equal(idleState.activeCore.visible, false);
  assert.equal(idleState.activeCore.pulseAnimated, false);

  const activeState = resolveRoyalFigurineVisualState({ ...BASE_INPUT, isActive: true });
  assert.equal(activeState.activeCore.mode, 'active');
  assert.equal(activeState.activeCore.visible, true);

  const selectedState = resolveRoyalFigurineVisualState({ ...BASE_INPUT, isSelected: true, isActive: true });
  assert.equal(selectedState.activeCore.mode, 'selected');
  assert.equal(selectedState.activeCore.visible, true);
  assert.ok(
    selectedState.activeCore.outerOpacity > activeState.activeCore.outerOpacity,
    'Selected core must be visually stronger than secondary active core'
  );
});

// 5. Kinetic Motion Trail Visibility & Cleanup
test('motion trail scales with speed tier (walk=none, run=1 echo, sprint=2 echoes) and clears on stop', () => {
  const walk = resolveMotionTrailSpec({
    moveDistPct: 4,
    moveAngleDeg: -90,
    isMoving: true,
    action: 'walk',
    localT: 0.5,
    reducedMotion: false,
  });
  assert.equal(walk.visible, false);
  assert.equal(walk.tier, 'none');
  assert.equal(walk.echoCount, 0);

  const run = resolveMotionTrailSpec({
    moveDistPct: 12,
    moveAngleDeg: -90,
    isMoving: true,
    action: 'run',
    localT: 0.5,
    reducedMotion: false,
  });
  assert.equal(run.visible, true);
  assert.equal(run.tier, 'run');
  assert.equal(run.echoCount, 1);
  assert.equal(run.trailAngleDeg, 90);

  const sprint = resolveMotionTrailSpec({
    moveDistPct: 24,
    moveAngleDeg: 0,
    isMoving: true,
    action: 'sprint',
    localT: 0.5,
    reducedMotion: false,
  });
  assert.equal(sprint.visible, true);
  assert.equal(sprint.tier, 'sprint');
  assert.equal(sprint.echoCount, 2);
  assert.ok(sprint.length > run.length);
  assert.ok(sprint.opacity > run.opacity);
  assert.equal(sprint.trailAngleDeg, 180);

  const stopped = resolveMotionTrailSpec({
    moveDistPct: 24,
    moveAngleDeg: 0,
    isMoving: false,
    action: 'idle',
    localT: 1,
    reducedMotion: false,
  });
  assert.equal(stopped.visible, false);
  assert.equal(stopped.echoCount, 0);
});

// 6. Ball Possession Single-Owner & Clean Transfer
test('resolveSingleBallOwner selects exactly one closest owner and clears while ball is in flight', () => {
  const ourPct = [
    { x: 50, y: 90 },
    { x: 52, y: 50 },
  ];
  const oppPct = [
    { x: 50, y: 12 },
    { x: 58, y: 50 },
  ];
  const owner = resolveSingleBallOwner({
    ballPct: { x: 51, y: 50 },
    ourPct,
    oppPct,
    showOpponents: true,
    ballInFlight: false,
  });
  assert.deepEqual(owner, { team: 'gold', idx: 1 });

  const inFlight = resolveSingleBallOwner({
    ballPct: { x: 51, y: 50 },
    ourPct,
    oppPct,
    showOpponents: true,
    ballInFlight: true,
  });
  assert.equal(inFlight, null);
});

// 7. Passing Directional Pulse & Receiving Compression
test('ball interaction produces directional pass pulse and subtle receiving settling scale', () => {
  const passing = resolveBallInteractionFeedback({
    isBallOwner: false,
    ballInFlight: true,
    action: 'pass',
    actionT: 0.42,
    passAngleDeg: -45,
    reducedMotion: false,
  });
  assert.equal(passing.showPassPulse, true);
  assert.equal(passing.passAngleDeg, -45);
  assert.ok(passing.passPulseOpacity > 0.5);
  assert.equal(passing.showPossession, false);

  const receiving = resolveBallInteractionFeedback({
    isBallOwner: false,
    ballInFlight: true,
    action: 'receive',
    actionT: 0.5,
    passAngleDeg: 0,
    reducedMotion: false,
  });
  assert.equal(receiving.isReceiving, true);
  assert.ok(receiving.receiveScaleX > 1.02);
  assert.ok(receiving.receiveScaleY < 0.98);

  const settled = resolveBallInteractionFeedback({
    isBallOwner: true,
    ballInFlight: false,
    action: 'idle',
    actionT: 1,
    passAngleDeg: 0,
    reducedMotion: false,
  });
  assert.equal(settled.showPossession, true);
  assert.equal(settled.receiveScaleX, 1);
  assert.equal(settled.receiveScaleY, 1);
});

// 8. Pressure / Defensive 4-Bracket State & Priority Suppression
test('pressure brackets activate from real pressing/marking data and yield to ball ownership priority', () => {
  const pressing = resolvePressureState({
    team: 'gold',
    action: 'press',
    phase: 'highpress',
    isAlert: false,
    playerSvgPt: { x: 180, y: 240 },
    nearestOpponentSvgPt: { x: 220, y: 200 },
    nearestOpponentDistPct: 14,
    isBallOwner: false,
  });
  assert.equal(pressing.active, true);
  assert.equal(pressing.colorTone, 'gold');
  assert.equal(Math.round(pressing.targetAngleDeg), -45);

  const oppMarking = resolvePressureState({
    team: 'silver',
    action: 'idle',
    phase: 'attack',
    isAlert: true,
    playerSvgPt: { x: 180, y: 200 },
    nearestOpponentSvgPt: { x: 180, y: 250 },
    nearestOpponentDistPct: 15,
    isBallOwner: false,
  });
  assert.equal(oppMarking.active, true);
  assert.equal(oppMarking.colorTone, 'silver');
  assert.equal(Math.round(oppMarking.targetAngleDeg), 90);

  // Visual state priority: ball carrier suppresses pressure brackets
  const ownerWithPressPhase = resolveRoyalFigurineVisualState({
    ...BASE_INPUT,
    phase: 'highpress',
    nearestOpponentDistPct: 12,
    isBallOwner: true,
  });
  assert.equal(ownerWithPressPhase.ball.showPossession, true);
  assert.equal(ownerWithPressPhase.pressure.active, false);
});

// 9. Optional Role Identification & Crowded 6v6 Responsive Scaling
test('role badge shows only for selected player or uncrowded high zoom, and crowded spacing compacts cleanly', () => {
  assert.equal(mapRoleGroupToCode('gk'), 'GK');
  assert.equal(mapRoleGroupToCode('def'), 'DEF');
  assert.equal(mapRoleGroupToCode('wing'), 'MID');
  assert.equal(mapRoleGroupToCode('fwd'), 'FWD');

  assert.equal(
    resolveRoleBadgeVisibility({ roleGroup: 'fwd', isSelected: false, zoomPct: 100, isCrowded: false }).visible,
    false
  );
  assert.equal(
    resolveRoleBadgeVisibility({ roleGroup: 'fwd', isSelected: true, zoomPct: 100, isCrowded: true }).visible,
    true
  );
  assert.equal(
    resolveRoleBadgeVisibility({ roleGroup: 'def', isSelected: false, zoomPct: 145, isCrowded: false }).visible,
    true
  );
  assert.equal(
    resolveRoleBadgeVisibility({ roleGroup: 'def', isSelected: false, zoomPct: 145, isCrowded: true }).visible,
    false
  );

  const normalScale = resolveCompactScaleFactor({ pitchSize: '6v6', nearestNeighborDistPct: 22 });
  const tightScale = resolveCompactScaleFactor({ pitchSize: '6v6', nearestNeighborDistPct: 8.5 });
  assert.equal(normalScale, 1);
  assert.ok(tightScale < normalScale && tightScale >= 0.9);
});

// 10. Reduced Motion & Accessibility Fallbacks
test('prefers-reduced-motion disables pulse, trails, echoes, and receive bounce while preserving clarity', () => {
  const state = resolveRoyalFigurineVisualState({
    ...BASE_INPUT,
    isSelected: true,
    isMoving: true,
    action: 'sprint',
    moveDistPct: 25,
    localT: 0.5,
    reducedMotion: true,
  });
  assert.equal(state.enabled, true);
  assert.equal(state.activeCore.visible, true);
  assert.equal(state.activeCore.pulseAnimated, false);
  assert.equal(state.motionTrail.visible, false);
  assert.equal(state.motionTrail.echoCount, 0);

  const recvReduced = resolveBallInteractionFeedback({
    isBallOwner: false,
    ballInFlight: true,
    action: 'receive',
    actionT: 0.5,
    passAngleDeg: 0,
    reducedMotion: true,
  });
  assert.equal(recvReduced.receiveScaleX, 1);
  assert.equal(recvReduced.receiveScaleY, 1);
});

// 11. Exact Tactical Position Preservation
test('Royal Figurine never alters tactical anchor coordinates (anchorOffsetX === 0, anchorOffsetY === 0)', () => {
  const state = resolveRoyalFigurineVisualState({
    ...BASE_INPUT,
    isSelected: true,
    action: 'receive',
    actionT: 0.5,
    nearestNeighborDistPct: 7,
  });
  assert.equal(state.anchorOffsetX, 0);
  assert.equal(state.anchorOffsetY, 0);
});
