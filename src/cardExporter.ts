/**
 * MAYDAN 6V6 — ROYAL CRYSTAL SHIELD 2x RETINA PNG EXPORTER
 * Achieves 100% visual parity with the live HTML MAYDAN ROYAL CRYSTAL SHIELD
 * using shared material definitions, shield silhouette, obsidian facets,
 * 3D translucent faceted crystal sculpture, and 3D metallic polyhedral cage.
 */

import {
  getRoyalShieldMaterial,
  CAGE_NODES,
  CAGE_BACK_EDGES,
  CAGE_FRONT_EDGES,
  CRYSTAL_FACETS,
  CRYSTAL_FRACTURE_LINES,
  CRYSTAL_MICRO_SHARDS,
  OBSIDIAN_FG_SHARDS,
  OBSIDIAN_FACETS,
  type RoyalShieldMaterial,
  type ShieldTierKey,
  type Vec2,
} from './royalCrystalShield';
import type { CardGeometrySignature } from './playerDnaScout';
import { getLang, type AppLang } from './i18n';

export interface CardExportPayload {
  lang?: AppLang;
  playerName: string;
  teamName: string;
  appName: string;
  teamLogo?: string;
  photo?: string;
  photoZoom?: number;
  photoY?: number;
  ovr: number;
  posShort: string;
  jersey: string | number;
  tierKey: ShieldTierKey;
  tierLabel: string;
  levelText: string;
  sixStats: Array<{ lbl: string; val: number }>;
  playStyles: Array<{ icon: string; name: string; plus: boolean }>;
  dnaTitle: string;
  archetypeEn?: string;
  tacticalRoleLabel?: string;
  formLabel?: string;
  formArrow?: 'up' | 'flat' | 'down';
  geometrySignature?: CardGeometrySignature;
  twinText: string;
  goals: number;
  assists: number;
  commitment: string;
}

function loadImageSafe(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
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

/**
 * Trace the exact Royal Crystal Shield silhouette (mapped from 340×500 reference space).
 */
function traceRoyalShieldPath(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  inset = 0
) {
  const mx = (u: number) => sx + inset + ((u - 10) / 320) * (sw - inset * 2);
  const my = (v: number) => sy + inset + ((v - 4) / 492) * (sh - inset * 2);

  ctx.beginPath();
  ctx.moveTo(mx(170), my(4));
  ctx.bezierCurveTo(mx(178), my(16), mx(198), my(18), mx(222), my(18));
  ctx.bezierCurveTo(mx(254), my(18), mx(294), my(28), mx(330), my(46));
  ctx.lineTo(mx(330), my(402));
  ctx.bezierCurveTo(mx(330), my(442), mx(292), my(464), mx(240), my(474));
  ctx.bezierCurveTo(mx(206), my(481), mx(184), my(486), mx(170), my(496));
  ctx.bezierCurveTo(mx(156), my(486), mx(134), my(481), mx(100), my(474));
  ctx.bezierCurveTo(mx(48), my(464), mx(10), my(442), mx(10), my(402));
  ctx.lineTo(mx(10), my(46));
  ctx.bezierCurveTo(mx(46), my(28), mx(86), my(18), mx(118), my(18));
  ctx.bezierCurveTo(mx(142), my(18), mx(162), my(16), mx(170), my(4));
  ctx.closePath();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  points: Vec2[],
  mapX: (u: number) => number,
  mapY: (v: number) => number,
  fill: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1.2,
  alpha = 1
) {
  if (!points.length) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(mapX(points[0].x), mapY(points[0].y));
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(mapX(points[i].x), mapY(points[i].y));
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawPositionSignatureCanvas(
  ctx: CanvasRenderingContext2D,
  signature: CardGeometrySignature,
  strokeColor: string,
  mapX: (u: number) => number,
  mapY: (v: number) => number
) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.44;

  if (signature === 'playmaker') {
    ctx.beginPath();
    ctx.ellipse(mapX(170), mapY(245), (112 / 340) * 648, (42 / 500) * 980, -0.31, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.ellipse(mapX(170), mapY(245), (74 / 340) * 648, (26 / 500) * 980, 0.24, 0, Math.PI * 2);
    ctx.stroke();
  } else if (signature === 'inverted_winger') {
    ctx.beginPath();
    ctx.moveTo(mapX(30), mapY(296));
    ctx.lineTo(mapX(166), mapY(218));
    ctx.lineTo(mapX(288), mapY(180));
    ctx.stroke();
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(mapX(46), mapY(314));
    ctx.lineTo(mapX(182), mapY(236));
    ctx.lineTo(mapX(274), mapY(206));
    ctx.stroke();
  } else if (signature === 'poacher') {
    ctx.beginPath();
    ctx.moveTo(mapX(170), mapY(192));
    ctx.lineTo(mapX(228), mapY(236));
    ctx.lineTo(mapX(170), mapY(280));
    ctx.lineTo(mapX(112), mapY(236));
    ctx.closePath();
    ctx.stroke();
  } else if (signature === 'ball_playing_def') {
    ctx.beginPath();
    ctx.moveTo(mapX(170), mapY(210));
    ctx.lineTo(mapX(236), mapY(266));
    ctx.lineTo(mapX(170), mapY(322));
    ctx.lineTo(mapX(104), mapY(266));
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mapX(170), mapY(322));
    ctx.lineTo(mapX(232), mapY(188));
    ctx.stroke();
  } else if (signature === 'anchor') {
    ctx.beginPath();
    ctx.moveTo(mapX(128), mapY(186));
    ctx.lineTo(mapX(128), mapY(338));
    ctx.moveTo(mapX(212), mapY(186));
    ctx.lineTo(mapX(212), mapY(338));
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(mapX(170), mapY(288), (126 / 340) * 648, Math.PI, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCrystalSculptureAndCage(
  ctx: CanvasRenderingContext2D,
  mat: RoyalShieldMaterial,
  mapX: (u: number) => number,
  mapY: (v: number) => number
) {
  // 1. Warm Crystalline Ambient Halo behind the 3D Gemstone
  const halo = ctx.createRadialGradient(mapX(218), mapY(128), 10, mapX(218), mapY(128), 265);
  halo.addColorStop(0, mat.crystalGlow);
  halo.addColorStop(0.55, mat.subtleReflect);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mapX(0), mapY(0), mapX(340) - mapX(0), mapY(310) - mapY(0));

  // 2. Back Metallic Polyhedral Cage Struts (behind the translucent crystal)
  ctx.save();
  ctx.lineCap = 'round';
  for (const [a, b] of CAGE_BACK_EDGES) {
    const pa = CAGE_NODES[a];
    const pb = CAGE_NODES[b];
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.lineWidth = 6.8;
    ctx.beginPath();
    ctx.moveTo(mapX(pa.x), mapY(pa.y));
    ctx.lineTo(mapX(pb.x), mapY(pb.y));
    ctx.stroke();

    ctx.strokeStyle = mat.cageBack;
    ctx.lineWidth = 3.6;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(mapX(pa.x), mapY(pa.y));
    ctx.lineTo(mapX(pb.x), mapY(pb.y));
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // 3. 20-Polygon 3D Translucent Multi-Faceted Crystal Sculpture
  const coreFireGrad = ctx.createRadialGradient(mapX(200), mapY(124), 4, mapX(200), mapY(124), 115);
  coreFireGrad.addColorStop(0, mat.crystalCoreFire);
  coreFireGrad.addColorStop(0.42, mat.crystalHighlight);
  coreFireGrad.addColorStop(0.78, mat.crystalBright);
  coreFireGrad.addColorStop(1, mat.crystalMid);

  const toneFill = (tone: (typeof CRYSTAL_FACETS)[number]['tone']): string | CanvasGradient => {
    if (tone === 'coreFire') return coreFireGrad;
    if (tone === 'highlight') return mat.crystalHighlight;
    if (tone === 'bright') return mat.crystalBright;
    if (tone === 'mid') return mat.crystalMid;
    if (tone === 'warm') return mat.crystalWarm;
    if (tone === 'smoked') return mat.crystalSmoked;
    return mat.crystalShadow;
  };
  for (const facet of CRYSTAL_FACETS) {
    const lw = facet.tone === 'coreFire' || facet.tone === 'highlight' ? 1.9 : 1.3;
    drawPolygon(ctx, facet.points, mapX, mapY, toneFill(facet.tone), mat.crystalEdge, lw, facet.opacity);
  }

  // 3b. Internal Crystalline Refraction Cleavage Lines & Light Glints
  ctx.save();
  ctx.strokeStyle = mat.crystalInnerFracture;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  for (const [p1, p2] of CRYSTAL_FRACTURE_LINES) {
    ctx.beginPath();
    ctx.moveTo(mapX(p1.x), mapY(p1.y));
    ctx.lineTo(mapX(p2.x), mapY(p2.y));
    ctx.stroke();
  }
  const glints: Array<[number, number, number, number]> = [
    [186, 128, 3.8, 0.92],
    [206, 98, 2.8, 0.85],
    [226, 118, 2.5, 0.78],
  ];
  for (const [gx, gy, gr, ga] of glints) {
    ctx.globalAlpha = ga;
    ctx.fillStyle = mat.crystalCoreFire;
    ctx.beginPath();
    ctx.arc(mapX(gx), mapY(gy), gr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4. Front 3D Forged Architectural Metallic Gold Cage Struts (4-layer cylindrical depth)
  const metalGrad = ctx.createLinearGradient(mapX(100), mapY(16), mapX(328), mapY(236));
  metalGrad.addColorStop(0, mat.cageSpec);
  metalGrad.addColorStop(0.24, mat.cageFront);
  metalGrad.addColorStop(0.54, mat.cageMid);
  metalGrad.addColorStop(0.82, mat.cageFront);
  metalGrad.addColorStop(1, mat.cageBack);

  ctx.save();
  ctx.lineCap = 'round';
  for (const [a, b] of CAGE_FRONT_EDGES) {
    const pa = CAGE_NODES[a];
    const pb = CAGE_NODES[b];
    // Cast dark recess shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.lineWidth = 11.4;
    ctx.beginPath();
    ctx.moveTo(mapX(pa.x), mapY(pa.y));
    ctx.lineTo(mapX(pb.x), mapY(pb.y));
    ctx.stroke();

    // Base dark bronze bevel
    ctx.strokeStyle = mat.cageBack;
    ctx.lineWidth = 8.4;
    ctx.beginPath();
    ctx.moveTo(mapX(pa.x), mapY(pa.y));
    ctx.lineTo(mapX(pb.x), mapY(pb.y));
    ctx.stroke();

    // Main metallic gold cylinder body
    ctx.strokeStyle = metalGrad;
    ctx.lineWidth = 6.1;
    ctx.beginPath();
    ctx.moveTo(mapX(pa.x), mapY(pa.y));
    ctx.lineTo(mapX(pb.x), mapY(pb.y));
    ctx.stroke();

    // High-intensity specular laser ridge
    ctx.strokeStyle = mat.cageSpec;
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(mapX(pa.x), mapY(pa.y));
    ctx.lineTo(mapX(pb.x), mapY(pb.y));
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 5. Collared 3D Spherical Metallic Joint Nodes at Vertices
  const nodeKeys: Array<keyof typeof CAGE_NODES> = [
    'topCrown',
    'topRight',
    'upperRightRim',
    'leftWing',
    'centerHub',
    'rightHub',
    'lowerLeftNode',
    'lowerCenterNode',
    'lowerRightNode',
  ];
  for (const k of nodeKeys) {
    const p = CAGE_NODES[k];
    const cx = mapX(p.x);
    const cy = mapY(p.y);
    const isHub = k === 'centerHub' || k === 'leftWing';
    const r = isHub ? 8.4 : 6.8;

    ctx.beginPath();
    ctx.arc(cx, cy, r + 3.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.74)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r + 1.2, 0, Math.PI * 2);
    ctx.fillStyle = mat.nodeCollar;
    ctx.fill();
    ctx.strokeStyle = mat.cageMid;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = mat.nodeBase;
    ctx.fill();
    ctx.strokeStyle = mat.cageFront;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - r * 0.28, cy - r * 0.28, r * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = mat.nodeHighlight;
    ctx.fill();
  }

  // 6. Floating Metallic Micro-Shards
  for (const shard of CRYSTAL_MICRO_SHARDS) {
    drawPolygon(ctx, shard.points, mapX, mapY, mat.cageFront, mat.cageSpec, 0.7, shard.opacity);
  }

  // 7. Dramatic Foreground Dark Obsidian Monolith Pyramids overlapping lower crystal
  const m0 = OBSIDIAN_FG_SHARDS[0];
  if (m0) {
    const m0Grad = ctx.createLinearGradient(mapX(148), mapY(156), mapX(310), mapY(298));
    m0Grad.addColorStop(0, 'rgba(26, 28, 36, 0.96)');
    m0Grad.addColorStop(0.45, 'rgba(11, 12, 17, 0.98)');
    m0Grad.addColorStop(1, 'rgba(4, 4, 7, 0.99)');
    drawPolygon(ctx, m0.points, mapX, mapY, m0Grad, mat.facetHairline, 1.5, 0.96);
    if (m0.edge) {
      ctx.save();
      ctx.strokeStyle = mat.monolithEdgeGlow;
      ctx.globalAlpha = 0.86;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(mapX(m0.edge[0].x), mapY(m0.edge[0].y));
      ctx.lineTo(mapX(m0.edge[1].x), mapY(m0.edge[1].y));
      ctx.stroke();
      ctx.restore();
    }
    if (m0.secondaryEdge) {
      ctx.save();
      ctx.strokeStyle = mat.cageFront;
      ctx.globalAlpha = 0.74;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(mapX(m0.secondaryEdge[0].x), mapY(m0.secondaryEdge[0].y));
      ctx.lineTo(mapX(m0.secondaryEdge[1].x), mapY(m0.secondaryEdge[1].y));
      ctx.stroke();
      ctx.restore();
    }
  }
  const m1 = OBSIDIAN_FG_SHARDS[1];
  if (m1) {
    drawPolygon(ctx, m1.points, mapX, mapY, 'rgba(6, 7, 10, 0.97)', mat.facetHairline, 1.2, 0.97);
    if (m1.edge) {
      ctx.save();
      ctx.strokeStyle = mat.cageMid;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(mapX(m1.edge[0].x), mapY(m1.edge[0].y));
      ctx.lineTo(mapX(m1.edge[1].x), mapY(m1.edge[1].y));
      ctx.stroke();
      ctx.restore();
    }
  }
  const m2 = OBSIDIAN_FG_SHARDS[2];
  if (m2) {
    drawPolygon(ctx, m2.points, mapX, mapY, 'rgba(13, 14, 19, 0.92)', mat.facetHairline, 1.2, 0.92);
    if (m2.edge) {
      ctx.save();
      ctx.strokeStyle = mat.facetHairline;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mapX(m2.edge[0].x), mapY(m2.edge[0].y));
      ctx.lineTo(mapX(m2.edge[1].x), mapY(m2.edge[1].y));
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawRoyalDivider(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number,
  halfSpan: number,
  mat: RoyalShieldMaterial
) {
  ctx.save();
  const leftGrad = ctx.createLinearGradient(centerX - halfSpan, y, centerX - 14, y);
  leftGrad.addColorStop(0, 'rgba(216, 178, 86, 0)');
  leftGrad.addColorStop(1, mat.divider);
  ctx.strokeStyle = leftGrad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(centerX - halfSpan, y);
  ctx.lineTo(centerX - 14, y);
  ctx.stroke();

  const rightGrad = ctx.createLinearGradient(centerX + 14, y, centerX + halfSpan, y);
  rightGrad.addColorStop(0, mat.divider);
  rightGrad.addColorStop(1, 'rgba(216, 178, 86, 0)');
  ctx.strokeStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(centerX + 14, y);
  ctx.lineTo(centerX + halfSpan, y);
  ctx.stroke();

  ctx.fillStyle = mat.accent;
  ctx.beginPath();
  ctx.moveTo(centerX, y - 5);
  ctx.lineTo(centerX + 5, y);
  ctx.lineTo(centerX, y + 5);
  ctx.lineTo(centerX - 5, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export async function renderFifaCardToCanvas(
  payload: CardExportPayload
): Promise<{ dataUrl: string; blob: Blob | null }> {
  const W = 760;
  const H = 1160;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  const lang: AppLang = payload.lang ?? getLang();
  const isEn = lang === 'en';
  const mat = getRoyalShieldMaterial(payload.tierKey);
  const fontStack = '"Cairo", "Tajawal", "Segoe UI", Tahoma, sans-serif';

  // 1. Deep Obsidian Studio Backdrop
  const studioBg = ctx.createRadialGradient(W / 2, H * 0.34, 60, W / 2, H / 2, 760);
  studioBg.addColorStop(0, '#14151B');
  studioBg.addColorStop(0.55, '#07080B');
  studioBg.addColorStop(1, '#020203');
  ctx.fillStyle = studioBg;
  ctx.fillRect(0, 0, W, H);

  // Shield bounding box
  const sx = 56;
  const sy = 56;
  const sw = 648;
  const sh = 980;
  const mapX = (u: number) => sx + (u / 340) * sw;
  const mapY = (v: number) => sy + (v / 500) * sh;

  // Ambient shadow under shield
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 24;
  traceRoyalShieldPath(ctx, sx, sy, sw, sh, 0);
  ctx.fillStyle = mat.obsidianMid;
  ctx.fill();
  ctx.restore();

  // 2. Clip inside Royal Crystal Shield
  ctx.save();
  traceRoyalShieldPath(ctx, sx, sy, sw, sh, 0);
  ctx.clip();

  // Base obsidian gradient
  const obBg = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
  obBg.addColorStop(0, mat.obsidianTop);
  obBg.addColorStop(0.5, mat.obsidianMid);
  obBg.addColorStop(1, mat.obsidianBot);
  ctx.fillStyle = obBg;
  ctx.fillRect(sx, sy, sw, sh);

  // Low-contrast angular obsidian architectural facets
  for (const f of OBSIDIAN_FACETS) {
    const shade =
      f.shade === 'light'
        ? mat.facetPlaneLight
        : f.shade === 'mid'
          ? mat.facetPlaneMid
          : mat.facetPlaneDark;
    drawPolygon(ctx, f.points, mapX, mapY, shade, mat.facetHairline, 1.2, 1);
  }

  // Position/Role Subtle Geometric Signature
  drawPositionSignatureCanvas(
    ctx,
    payload.geometrySignature || 'playmaker',
    mat.facetHairline,
    mapX,
    mapY
  );

  // 3. 3D Faceted Translucent Crystal + Metallic Polyhedral Cage
  drawCrystalSculptureAndCage(ctx, mat, mapX, mapY);

  // 4. Feathered Human Hero Portrait (positioned so face/eyes are crystal-clear & harmonized with crystal)
  const photoImg = await loadImageSafe(payload.photo);
  const pBoxX = sx + 122;
  const pBoxY = sy + 92;
  const pBoxW = 356;
  const pBoxH = 380;

  if (photoImg) {
    const pCan = document.createElement('canvas');
    pCan.width = pBoxW;
    pCan.height = pBoxH;
    const pCtx = pCan.getContext('2d');
    if (pCtx) {
      const zoom = Math.max(0.85, Math.min(1.65, (payload.photoZoom || 105) / 100));
      const yPct = Math.max(0, Math.min(55, typeof payload.photoY === 'number' ? payload.photoY : 18)) / 100;
      const baseScale = Math.max(pBoxW / photoImg.width, pBoxH / photoImg.height);
      const drawW = photoImg.width * baseScale * zoom;
      const drawH = photoImg.height * baseScale * zoom;
      const dx = (pBoxW - drawW) / 2;
      const dy = (pBoxH - drawH) * yPct;

      pCtx.drawImage(photoImg, dx, dy, drawW, drawH);

      // Soft feathered mask (zero rectangular edges)
      pCtx.globalCompositeOperation = 'destination-in';
      const vMask = pCtx.createLinearGradient(0, 0, 0, pBoxH);
      vMask.addColorStop(0, 'rgba(0,0,0,0)');
      vMask.addColorStop(0.11, 'rgba(0,0,0,0.92)');
      vMask.addColorStop(0.66, 'rgba(0,0,0,1)');
      vMask.addColorStop(0.88, 'rgba(0,0,0,0.45)');
      vMask.addColorStop(1, 'rgba(0,0,0,0)');
      pCtx.fillStyle = vMask;
      pCtx.fillRect(0, 0, pBoxW, pBoxH);

      const hMask = pCtx.createLinearGradient(0, 0, pBoxW, 0);
      hMask.addColorStop(0, 'rgba(0,0,0,0)');
      hMask.addColorStop(0.18, 'rgba(0,0,0,0.95)');
      hMask.addColorStop(0.82, 'rgba(0,0,0,0.95)');
      hMask.addColorStop(1, 'rgba(0,0,0,0)');
      pCtx.fillStyle = hMask;
      pCtx.fillRect(0, 0, pBoxW, pBoxH);

      ctx.drawImage(pCan, pBoxX, pBoxY);
    }
  }

  // 5. Calm Lower Obsidian Identity Slab (subtle bevel seam matching reference foreground)
  ctx.save();
  const slabGrad = ctx.createLinearGradient(sx, sy + 420, sx, sy + sh);
  slabGrad.addColorStop(0, 'rgba(10, 10, 14, 0.86)');
  slabGrad.addColorStop(0.28, 'rgba(8, 8, 11, 0.94)');
  slabGrad.addColorStop(1, 'rgba(5, 5, 7, 0.98)');
  ctx.fillStyle = slabGrad;
  ctx.beginPath();
  ctx.moveTo(sx, sy + 474);
  ctx.lineTo(sx + sw * 0.48, sy + 436);
  ctx.lineTo(sx + sw, sy + 412);
  ctx.lineTo(sx + sw, sy + sh);
  ctx.lineTo(sx, sy + sh);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = mat.facetHairline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(sx + 10, sy + 474);
  ctx.lineTo(sx + sw * 0.48, sy + 436);
  ctx.lineTo(sx + sw - 10, sy + 412);
  ctx.stroke();
  ctx.restore();

  // 6. Upper Rating Rail (OVR + Form Indicator + Position + Jersey + Rarity)
  const railX = sx + 40;
  const railY = sy + 94;
  const railW = 148;
  const railH = 294;
  ctx.save();
  drawRoundedRect(ctx, railX, railY, railW, railH, 22);
  const railBg = ctx.createLinearGradient(railX, railY, railX, railY + railH);
  railBg.addColorStop(0, 'rgba(14, 15, 20, 0.84)');
  railBg.addColorStop(1, 'rgba(7, 7, 10, 0.68)');
  ctx.fillStyle = railBg;
  ctx.fill();
  ctx.strokeStyle = mat.divider;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const rCx = railX + railW / 2;
  ctx.textAlign = 'center';

  // OVR numeral
  const ovrGrad = ctx.createLinearGradient(rCx, railY + 22, rCx, railY + 114);
  ovrGrad.addColorStop(0, mat.ovrStops[0]);
  ovrGrad.addColorStop(0.55, mat.ovrStops[1]);
  ovrGrad.addColorStop(1, mat.ovrStops[2]);
  ctx.fillStyle = ovrGrad;
  ctx.font = `900 84px ${fontStack}`;
  ctx.fillText(String(payload.ovr), rCx, railY + 96);

  // Separate Form Indicator
  const formText = payload.formLabel || (isEn ? '▬ Steady' : '▬ مستقر');
  const formColor =
    payload.formArrow === 'up'
      ? '#86efac'
      : payload.formArrow === 'down'
        ? '#fda4af'
        : '#d4d4d8';
  drawRoundedRect(ctx, rCx - 54, railY + 110, 108, 30, 15);
  ctx.fillStyle = 'rgba(18, 20, 26, 0.9)';
  ctx.fill();
  ctx.strokeStyle = formColor;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = formColor;
  ctx.font = `800 15px ${fontStack}`;
  ctx.fillText(formText, rCx, railY + 131);

  // Position code
  ctx.fillStyle = mat.subText;
  ctx.font = `900 30px ${fontStack}`;
  ctx.fillText(String(payload.posShort || 'CM').toUpperCase(), rCx, railY + 178);

  // Jersey Number
  drawRoundedRect(ctx, rCx - 42, railY + 194, 84, 34, 17);
  ctx.fillStyle = 'rgba(216, 178, 86, 0.14)';
  ctx.fill();
  ctx.strokeStyle = mat.divider;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = mat.accent;
  ctx.font = `900 22px ${fontStack}`;
  ctx.fillText(`#${payload.jersey || '10'}`, rCx, railY + 219);

  // Rarity label
  ctx.fillStyle = mat.subText;
  ctx.font = `800 15px ${fontStack}`;
  ctx.fillText(payload.tierLabel || (isEn ? mat.materialNameEn : mat.materialNameAr), rCx, railY + 264);
  ctx.restore();

  // 7. Lower Identity Zone: Player Name, Primary Archetype, Tactical Role
  const cx = W / 2;
  ctx.save();
  ctx.textAlign = 'center';

  // Player Name
  ctx.direction = isEn ? 'ltr' : 'rtl';
  ctx.fillStyle = '#FFFDF5';
  ctx.font = `900 44px ${fontStack}`;
  ctx.fillText(payload.playerName || (isEn ? 'MAYDAN Player' : 'لاعب ميدان'), cx, sy + 506);

  // Primary Archetype (bidi-isolated EN signature + AR title so #10 never flips)
  const archLine = isEn
    ? (payload.archetypeEn || payload.dnaTitle || 'THE TEMPO ARCHITECT')
    : payload.archetypeEn
      ? `\u2066${payload.archetypeEn}\u2069  •  \u2067${payload.dnaTitle}\u2069`
      : payload.dnaTitle || 'THE TEMPO ARCHITECT';
  ctx.direction = 'ltr';
  ctx.fillStyle = mat.accent;
  ctx.font = `800 20px ${fontStack}`;
  ctx.fillText(archLine, cx, sy + 542);

  // Tactical Role Subtitle
  ctx.direction = isEn ? 'ltr' : 'rtl';
  const roleSubtitle = payload.tacticalRoleLabel
    ? `${payload.tacticalRoleLabel} • ${payload.levelText}`
    : payload.levelText;
  ctx.fillStyle = 'rgba(235, 232, 222, 0.78)';
  ctx.font = `700 18px ${fontStack}`;
  ctx.fillText(roleSubtitle, cx, sy + 572);
  ctx.restore();

  drawRoyalDivider(ctx, cx, sy + 592, 236, mat);

  // 8. Six Core Attributes Grid (Architectural 2-Column)
  const gridX = sx + 56;
  const gridY = sy + 608;
  const gridW = sw - 112;
  const gridH = 158;
  ctx.save();
  drawRoundedRect(ctx, gridX, gridY, gridW, gridH, 20);
  ctx.fillStyle = 'rgba(12, 13, 18, 0.78)';
  ctx.fill();
  ctx.strokeStyle = mat.facetHairline;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Center vertical hairline
  const midGrad = ctx.createLinearGradient(cx, gridY + 16, cx, gridY + gridH - 16);
  midGrad.addColorStop(0, 'rgba(216,178,86,0)');
  midGrad.addColorStop(0.5, mat.divider);
  midGrad.addColorStop(1, 'rgba(216,178,86,0)');
  ctx.strokeStyle = midGrad;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, gridY + 16);
  ctx.lineTo(cx, gridY + gridH - 16);
  ctx.stroke();

  const stats = payload.sixStats.slice(0, 6);
  for (let i = 0; i < stats.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cellX = col === 0 ? gridX + 26 : cx + 26;
    const cellW = gridW / 2 - 52;
    const cellY = gridY + 42 + row * 48;

    if (isEn) {
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#E5E7EB';
      ctx.font = `700 20px ${fontStack}`;
      ctx.fillText(stats[i].lbl, cellX, cellY - 2);

      ctx.textAlign = 'right';
      ctx.fillStyle = mat.accent;
      ctx.font = `900 32px ${fontStack}`;
      ctx.fillText(String(stats[i].val), cellX + cellW, cellY);
    } else {
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = mat.accent;
      ctx.font = `900 32px ${fontStack}`;
      ctx.fillText(String(stats[i].val), cellX, cellY);

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#E5E7EB';
      ctx.font = `700 20px ${fontStack}`;
      ctx.fillText(stats[i].lbl, cellX + cellW, cellY - 2);
    }
  }
  ctx.restore();

  drawRoyalDivider(ctx, cx, sy + 784, 212, mat);

  // 9. Top 3 PlayStyles Strip
  const topPs = (payload.playStyles || []).slice(0, 3);
  if (topPs.length) {
    ctx.save();
    ctx.font = `800 17px ${fontStack}`;
    const pillWidths = topPs.map((p) => Math.min(182, Math.max(114, ctx.measureText(`${p.icon} ${p.name}`).width + 26)));
    const gap = 10;
    const totalW = pillWidths.reduce((a, b) => a + b, 0) + gap * (topPs.length - 1);
    let px = cx - totalW / 2;
    const py = sy + 798;

    topPs.forEach((p, idx) => {
      const pw = pillWidths[idx];
      drawRoundedRect(ctx, px, py, pw, 34, 17);
      ctx.fillStyle = p.plus ? 'rgba(216, 178, 86, 0.2)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.strokeStyle = p.plus ? mat.accent : mat.facetHairline;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.direction = isEn ? 'ltr' : 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.plus ? mat.subText : '#E5E7EB';
      ctx.fillText(`${p.icon} ${p.name}`, px + pw / 2, py + 23);
      px += pw + gap;
    });
    ctx.restore();
  }

  // 10. Footer Strip (Goals • Assists • Commitment)
  const footY = sy + 876;
  const cols = [
    { lbl: isEn ? 'GOALS' : 'أهداف', val: String(payload.goals) },
    { lbl: isEn ? 'ASSISTS' : 'تمريرات', val: String(payload.assists) },
    { lbl: isEn ? 'COMMIT' : 'الالتزام', val: String(payload.commitment || '—') },
  ];
  ctx.save();
  ctx.direction = isEn ? 'ltr' : 'rtl';
  ctx.textAlign = 'center';
  cols.forEach((c, i) => {
    const fx = isEn ? cx + (i - 1) * 142 : cx + (1 - i) * 142;
    ctx.fillStyle = 'rgba(200, 200, 210, 0.72)';
    ctx.font = `700 17px ${fontStack}`;
    ctx.fillText(c.lbl, fx, footY);

    ctx.fillStyle = i === 2 ? mat.accent : '#FFFDF5';
    ctx.font = `900 28px ${fontStack}`;
    ctx.fillText(c.val, fx, footY + 34);
  });
  ctx.restore();

  ctx.restore(); // end shield clip

  // 11. Sleek Dual Thin Forged-Gold Rim (exact reference silhouette)
  ctx.save();
  const rimGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
  rimGrad.addColorStop(0, mat.rimSpec);
  rimGrad.addColorStop(0.24, mat.rimMid);
  rimGrad.addColorStop(0.5, mat.rimDeep);
  rimGrad.addColorStop(0.75, mat.rimSpec);
  rimGrad.addColorStop(1, mat.rimMid);

  traceRoyalShieldPath(ctx, sx, sy, sw, sh, 0);
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 6.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  traceRoyalShieldPath(ctx, sx, sy, sw, sh, 7);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.78)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  traceRoyalShieldPath(ctx, sx, sy, sw, sh, 12);
  ctx.strokeStyle = mat.rimInner;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // 12. Subtle Luxury Watermark Footer
  ctx.save();
  ctx.direction = isEn ? 'ltr' : 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = mat.divider;
  ctx.font = `800 18px ${fontStack}`;
  ctx.fillText(
    `MAYDAN ROYAL CRYSTAL SHIELD • ${payload.teamName || payload.appName || (isEn ? 'MAYDAN 6v6' : 'ميدان 6v6')}`,
    W / 2,
    H - 30
  );
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  return { dataUrl, blob };
}

export async function downloadOrSharePng(
  dataUrl: string,
  blob: Blob | null,
  fileName: string,
  shareTitle: string,
  preferShare = false
): Promise<'shared' | 'downloaded'> {
  const safeFile = fileName.endsWith('.png') ? fileName : `${fileName}.png`;

  if (preferShare && blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], safeFile, { type: 'image/png' });
      const navAny = navigator as Navigator & { canShare?: (data?: ShareData) => boolean };
      if (!navAny.canShare || navAny.canShare({ files: [file] })) {
        await navigator.share({
          title: shareTitle,
          text: `${shareTitle} — MAYDAN 6v6`,
          files: [file],
        });
        return 'shared';
      }
    } catch {
      // Fall back cleanly to download
    }
  }

  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = safeFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return 'downloaded';
}

export function launchGoldConfetti(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (document.body.classList.contains('data-saver')) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const existing = document.getElementById('maydanConfettiCanvas');
  if (existing) existing.remove();

  const canvas = document.createElement('canvas');
  canvas.id = 'maydanConfettiCanvas';
  canvas.style.cssText =
    'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const colors = ['#EDD07A', '#FFF8DF', '#BE963C', '#FFFFFF', '#D8B256'];
  const particles = Array.from({ length: 54 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 140,
    w: 6 + Math.random() * 6,
    h: 9 + Math.random() * 7,
    vx: (Math.random() - 0.5) * 4.0,
    vy: 3.0 + Math.random() * 4.2,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.2,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  const start = performance.now();
  const duration = 2000;

  function frame(now: number) {
    if (!ctx || document.body.classList.contains('data-saver')) {
      canvas.remove();
      return;
    }
    const elapsed = now - start;
    if (elapsed >= duration) {
      canvas.remove();
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const fade = elapsed > 1450 ? Math.max(0, 1 - (elapsed - 1450) / 550) : 1;
    ctx.globalAlpha = fade;

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.rot += p.vrot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

declare global {
  interface Window {
    MaydanCardExporter?: {
      renderFifaCardToCanvas: typeof renderFifaCardToCanvas;
      downloadOrSharePng: typeof downloadOrSharePng;
      launchGoldConfetti: typeof launchGoldConfetti;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanCardExporter = {
    renderFifaCardToCanvas,
    downloadOrSharePng,
    launchGoldConfetti,
  };
}
