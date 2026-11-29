/**
 * MAYDAN 6V6 — MAYDAN ROYAL CRYSTAL SHIELD (LUXURY GEOMETRIC EDITION)
 * Shared 3D multi-faceted crystal gemstone, 3D forged-gold architectural polyhedral cage,
 * dramatic obsidian monolith shards, drifting gold micro-particles, sculpted athletic
 * default portrait, and role-based tactical geometry.
 *
 * Guarantees 100% visual parity between:
 *  - Live HTML/SVG Shield ("بطاقتي" & First-Entry Royal Crystal Card Reveal)
 *  - High-Resolution 2x Retina PNG Export (src/cardExporter.ts)
 */

import type { CardGeometrySignature } from './playerDnaScout';

export type ShieldTierKey = 'bronze' | 'silver' | 'gold' | 'totw' | 'icon';

export interface RoyalShieldMaterial {
  tierKey: ShieldTierKey;
  materialNameEn: string;
  materialNameAr: string;
  // Obsidian & dark graphite architectural planes
  obsidianTop: string;
  obsidianMid: string;
  obsidianBot: string;
  facetPlaneLight: string;
  facetPlaneMid: string;
  facetPlaneDark: string;
  facetHairline: string;
  monolithEdgeGlow: string;
  // Sleek dual-thin metallic bevel rim
  rimSpec: string;
  rimMid: string;
  rimDeep: string;
  rimInner: string;
  // 3D Multi-Faceted Translucent Crystal Gemstone (6 tonal refraction grades)
  crystalCoreFire: string;
  crystalHighlight: string;
  crystalBright: string;
  crystalMid: string;
  crystalWarm: string;
  crystalSmoked: string;
  crystalShadow: string;
  crystalEdge: string;
  crystalInnerFracture: string;
  crystalGlow: string;
  // 3D Architectural Metallic Gold Cage & Collared Spherical Joints
  cageBack: string;
  cageMid: string;
  cageFront: string;
  cageSpec: string;
  nodeHighlight: string;
  nodeBase: string;
  nodeCollar: string;
  // Subtle internal refraction accent
  subtleReflect: string;
  // Typography & Dividers
  ovrStops: [string, string, string];
  accent: string;
  subText: string;
  divider: string;
}

export const ROYAL_SHIELD_MATERIALS: Record<ShieldTierKey, RoyalShieldMaterial> = {
  bronze: {
    tierKey: 'bronze',
    materialNameEn: 'ROYAL QUARTZ • BRONZE EDITION',
    materialNameAr: 'كريستال ملكي • إصدار برونزي',
    obsidianTop: '#161518',
    obsidianMid: '#070709',
    obsidianBot: '#0C0C0F',
    facetPlaneLight: 'rgba(224, 190, 110, 0.12)',
    facetPlaneMid: 'rgba(38, 36, 32, 0.42)',
    facetPlaneDark: 'rgba(4, 4, 6, 0.88)',
    facetHairline: 'rgba(218, 182, 96, 0.28)',
    monolithEdgeGlow: 'rgba(232, 205, 118, 0.58)',
    rimSpec: '#FFF8E2',
    rimMid: '#D6AC52',
    rimDeep: '#5E4412',
    rimInner: 'rgba(244, 214, 134, 0.58)',
    crystalCoreFire: '#FFFFFF',
    crystalHighlight: '#FFF9DE',
    crystalBright: '#F6E094',
    crystalMid: '#CFA444',
    crystalWarm: '#8E6B1E',
    crystalSmoked: '#3B2C0C',
    crystalShadow: '#161005',
    crystalEdge: 'rgba(255, 248, 214, 0.88)',
    crystalInnerFracture: 'rgba(255, 252, 232, 0.58)',
    crystalGlow: 'rgba(232, 194, 88, 0.38)',
    cageBack: '#634812',
    cageMid: '#C49B3E',
    cageFront: '#F0D482',
    cageSpec: '#FFFDF0',
    nodeHighlight: '#FFFDF0',
    nodeBase: '#A67F28',
    nodeCollar: '#453209',
    subtleReflect: 'rgba(182, 235, 76, 0.34)',
    ovrStops: ['#FFF9EC', '#EAB676', '#9E6224'],
    accent: '#E8C468',
    subText: '#F5E6BE',
    divider: 'rgba(216, 178, 86, 0.45)',
  },
  silver: {
    tierKey: 'silver',
    materialNameEn: 'ROYAL QUARTZ • SILVER EDITION',
    materialNameAr: 'كريستال ملكي • إصدار فضي',
    obsidianTop: '#16161A',
    obsidianMid: '#070709',
    obsidianBot: '#0D0D11',
    facetPlaneLight: 'rgba(228, 198, 118, 0.13)',
    facetPlaneMid: 'rgba(40, 38, 34, 0.42)',
    facetPlaneDark: 'rgba(4, 4, 6, 0.88)',
    facetHairline: 'rgba(222, 188, 104, 0.28)',
    monolithEdgeGlow: 'rgba(236, 210, 126, 0.6)',
    rimSpec: '#FFFBEB',
    rimMid: '#DAB458',
    rimDeep: '#624814',
    rimInner: 'rgba(246, 220, 142, 0.62)',
    crystalCoreFire: '#FFFFFF',
    crystalHighlight: '#FFF9DC',
    crystalBright: '#F6E094',
    crystalMid: '#CFA444',
    crystalWarm: '#8E6B1E',
    crystalSmoked: '#3E2E0C',
    crystalShadow: '#181205',
    crystalEdge: 'rgba(255, 248, 214, 0.9)',
    crystalInnerFracture: 'rgba(255, 252, 232, 0.6)',
    crystalGlow: 'rgba(232, 194, 88, 0.4)',
    cageBack: '#684C14',
    cageMid: '#C69E40',
    cageFront: '#F2D684',
    cageSpec: '#FFFDF2',
    nodeHighlight: '#FFFDF2',
    nodeBase: '#A8812A',
    nodeCollar: '#48340A',
    subtleReflect: 'rgba(184, 238, 78, 0.36)',
    ovrStops: ['#FFFFFF', '#E6ECF5', '#8C9BB0'],
    accent: '#EDD07A',
    subText: '#F6E9BD',
    divider: 'rgba(216, 178, 86, 0.46)',
  },
  gold: {
    tierKey: 'gold',
    materialNameEn: 'CHAMPAGNE GOLD CRYSTAL',
    materialNameAr: 'كريستال ذهبي ملكي',
    obsidianTop: '#16161A',
    obsidianMid: '#070709',
    obsidianBot: '#0E0E12',
    facetPlaneLight: 'rgba(224, 192, 112, 0.14)',
    facetPlaneMid: 'rgba(42, 40, 36, 0.4)',
    facetPlaneDark: 'rgba(4, 4, 6, 0.88)',
    facetHairline: 'rgba(218, 182, 96, 0.3)',
    monolithEdgeGlow: 'rgba(236, 210, 124, 0.64)',
    rimSpec: '#FFF9E6',
    rimMid: '#DAB458',
    rimDeep: '#654B14',
    rimInner: 'rgba(246, 220, 142, 0.64)',
    crystalCoreFire: '#FFFFFF',
    crystalHighlight: '#FFF9DC',
    crystalBright: '#F6E094',
    crystalMid: '#CFA444',
    crystalWarm: '#8E6B1E',
    crystalSmoked: '#42310D',
    crystalShadow: '#1A1306',
    crystalEdge: 'rgba(255, 248, 214, 0.9)',
    crystalInnerFracture: 'rgba(255, 252, 232, 0.62)',
    crystalGlow: 'rgba(232, 194, 88, 0.42)',
    cageBack: '#6E5217',
    cageMid: '#C49B3E',
    cageFront: '#F0D482',
    cageSpec: '#FFFCEB',
    nodeHighlight: '#FFFDF0',
    nodeBase: '#A67F28',
    nodeCollar: '#4A360B',
    subtleReflect: 'rgba(186, 242, 82, 0.38)',
    ovrStops: ['#FFFDF4', '#F3D67A', '#9A7420'],
    accent: '#EDD07A',
    subText: '#F6E9BD',
    divider: 'rgba(216, 178, 86, 0.48)',
  },
  totw: {
    tierKey: 'totw',
    materialNameEn: 'DARK MOLTEN GOLD',
    materialNameAr: 'ذهب مصهور داكن (TOTW)',
    obsidianTop: '#12100A',
    obsidianMid: '#040405',
    obsidianBot: '#0B0A06',
    facetPlaneLight: 'rgba(234, 179, 8, 0.16)',
    facetPlaneMid: 'rgba(38, 30, 12, 0.44)',
    facetPlaneDark: 'rgba(2, 2, 3, 0.88)',
    facetHairline: 'rgba(234, 179, 8, 0.32)',
    monolithEdgeGlow: 'rgba(250, 204, 21, 0.64)',
    rimSpec: '#FFFBEB',
    rimMid: '#EAB308',
    rimDeep: '#5C4005',
    rimInner: 'rgba(250, 204, 21, 0.7)',
    crystalCoreFire: '#FFFFFF',
    crystalHighlight: '#FEF9C3',
    crystalBright: '#FDE047',
    crystalMid: '#CA8A04',
    crystalWarm: '#854D0E',
    crystalSmoked: '#3F2305',
    crystalShadow: '#170D02',
    crystalEdge: 'rgba(254, 240, 138, 0.9)',
    crystalInnerFracture: 'rgba(254, 249, 195, 0.62)',
    crystalGlow: 'rgba(234, 179, 8, 0.44)',
    cageBack: '#714B06',
    cageMid: '#CA8A04',
    cageFront: '#FACC15',
    cageSpec: '#FFFBEB',
    nodeHighlight: '#FFFBEB',
    nodeBase: '#A16207',
    nodeCollar: '#422006',
    subtleReflect: 'rgba(190, 242, 100, 0.4)',
    ovrStops: ['#FFFFFF', '#FDE047', '#A16207'],
    accent: '#FACC15',
    subText: '#FEF3C7',
    divider: 'rgba(234, 179, 8, 0.52)',
  },
  icon: {
    tierKey: 'icon',
    materialNameEn: 'MYTHIC CHAMPAGNE DIAMOND',
    materialNameAr: 'أيقونة ألماس شامبين',
    obsidianTop: '#1C1A15',
    obsidianMid: '#09090B',
    obsidianBot: '#14120E',
    facetPlaneLight: 'rgba(254, 249, 224, 0.18)',
    facetPlaneMid: 'rgba(84, 76, 58, 0.3)',
    facetPlaneDark: 'rgba(6, 6, 8, 0.84)',
    facetHairline: 'rgba(252, 243, 207, 0.34)',
    monolithEdgeGlow: 'rgba(255, 248, 220, 0.68)',
    rimSpec: '#FFFFFF',
    rimMid: '#EFE2B8',
    rimDeep: '#8A733E',
    rimInner: 'rgba(255, 252, 238, 0.75)',
    crystalCoreFire: '#FFFFFF',
    crystalHighlight: '#FFFFFF',
    crystalBright: '#FFFBEB',
    crystalMid: '#E6D3A3',
    crystalWarm: '#A88F54',
    crystalSmoked: '#4E4124',
    crystalShadow: '#211B0E',
    crystalEdge: 'rgba(255, 255, 255, 0.94)',
    crystalInnerFracture: 'rgba(255, 255, 255, 0.68)',
    crystalGlow: 'rgba(255, 248, 220, 0.44)',
    cageBack: '#8C7948',
    cageMid: '#D8C796',
    cageFront: '#FBF5E2',
    cageSpec: '#FFFFFF',
    nodeHighlight: '#FFFFFF',
    nodeBase: '#B8A26A',
    nodeCollar: '#574926',
    subtleReflect: 'rgba(190, 242, 100, 0.42)',
    ovrStops: ['#FFFFFF', '#FAF2D8', '#B89D5A'],
    accent: '#FAF0D0',
    subText: '#FFFFFF',
    divider: 'rgba(242, 228, 184, 0.56)',
  },
};

export function getRoyalShieldMaterial(tierKey?: string | null): RoyalShieldMaterial {
  const k = String(tierKey || 'gold').toLowerCase() as ShieldTierKey;
  return ROYAL_SHIELD_MATERIALS[k] || ROYAL_SHIELD_MATERIALS.gold;
}

/**
 * Shared Shield Silhouette Path in 340×500 coordinate space.
 * Sleek luxury royal crest with central notched crown, smooth shoulder sweep,
 * crisp vertical flanks, and pointed shield base (matching the reference silhouette).
 */
export const ROYAL_SHIELD_OUTER_PATH =
  'M 170 4 C 178 16, 198 18, 222 18 C 254 18, 294 28, 330 46 L 330 402 C 330 442, 292 464, 240 474 C 206 481, 184 486, 170 496 C 156 486, 134 481, 100 474 C 48 464, 10 442, 10 402 L 10 46 C 46 28, 86 18, 118 18 C 142 18, 162 16, 170 4 Z';

export const ROYAL_SHIELD_INNER_PATH =
  'M 170 10 C 177 20, 197 22, 221 22 C 252 22, 290 31, 324 48 L 324 400 C 324 438, 288 458, 238 468 C 205 474, 184 480, 170 489 C 156 480, 135 474, 102 468 C 52 458, 16 438, 16 400 L 16 48 C 50 31, 88 22, 119 22 C 143 22, 163 20, 170 10 Z';

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * 3D Polyhedral Forged-Gold Architectural Cage Nodes (340×500 space).
 * Directly calibrated to the reference image proportions:
 * - topCrown sits right below the royal crest apex (184, 18)
 * - leftWing sweeps across to (118, 118)
 * - centerHub anchors the front polyhedral junction over the blazing crystal heart (212, 98)
 */
export const CAGE_NODES: Record<string, Vec2> = {
  topCrown: { x: 184, y: 18 },
  topRight: { x: 292, y: 44 },
  upperRightRim: { x: 326, y: 62 },
  leftWing: { x: 118, y: 118 },
  centerHub: { x: 212, y: 98 },
  rightHub: { x: 318, y: 132 },
  lowerLeftNode: { x: 158, y: 204 },
  lowerCenterNode: { x: 216, y: 186 },
  lowerRightNode: { x: 310, y: 198 },
  deepApex: { x: 244, y: 28 },
  deepLeft: { x: 152, y: 68 },
  deepBottom: { x: 182, y: 222 },
};

// Recessed rear structural struts (behind crystal gemstone)
export const CAGE_BACK_EDGES: Array<[keyof typeof CAGE_NODES, keyof typeof CAGE_NODES]> = [
  ['topCrown', 'deepLeft'],
  ['deepLeft', 'leftWing'],
  ['deepLeft', 'deepApex'],
  ['deepApex', 'topRight'],
  ['deepApex', 'rightHub'],
  ['deepLeft', 'lowerLeftNode'],
  ['lowerLeftNode', 'deepBottom'],
  ['deepBottom', 'lowerRightNode'],
];

// Primary 3D forged-gold foreground rods (cradling the crystal facets)
export const CAGE_FRONT_EDGES: Array<[keyof typeof CAGE_NODES, keyof typeof CAGE_NODES]> = [
  ['topCrown', 'leftWing'],
  ['topCrown', 'centerHub'],
  ['topCrown', 'topRight'],
  ['topRight', 'upperRightRim'],
  ['topRight', 'centerHub'],
  ['topRight', 'rightHub'],
  ['leftWing', 'centerHub'],
  ['leftWing', 'lowerLeftNode'],
  ['centerHub', 'lowerLeftNode'],
  ['centerHub', 'lowerCenterNode'],
  ['centerHub', 'rightHub'],
  ['rightHub', 'lowerRightNode'],
  ['lowerLeftNode', 'lowerCenterNode'],
  ['lowerCenterNode', 'lowerRightNode'],
];

export type CrystalFacetTone =
  | 'coreFire'
  | 'highlight'
  | 'bright'
  | 'mid'
  | 'warm'
  | 'smoked'
  | 'shadow';

export interface CrystalFacet {
  points: Vec2[];
  tone: CrystalFacetTone;
  opacity: number;
}

/**
 * 24-Facet 3D Translucent Luxury Diamond/Quartz Gemstone Sculpture.
 * Positioned and scaled to fill the hero cage (x: 146..322, y: 42..216) matching the reference image:
 * - Blazing white-hot & champagne-gold light-catching facets on the left/center face
 * - Rich amber-gold & translucent smoked-quartz facets on the upper-right and right flank
 * - Internal crystalline cleavage micro-facets for unmistakable 3D refractive depth
 */
export const CRYSTAL_FACETS: CrystalFacet[] = [
  // --- LAYER 1: Deep Rear Pavilion Smoked-Glass Volume ---
  {
    points: [
      { x: 176, y: 58 },
      { x: 238, y: 42 },
      { x: 298, y: 56 },
      { x: 320, y: 112 },
      { x: 304, y: 178 },
      { x: 232, y: 212 },
      { x: 162, y: 184 },
      { x: 148, y: 116 },
    ],
    tone: 'shadow',
    opacity: 0.94,
  },
  // --- LAYER 2: Upper Crown Cut Facets ---
  {
    points: [
      { x: 238, y: 42 },
      { x: 276, y: 46 },
      { x: 256, y: 74 },
      { x: 206, y: 70 },
    ],
    tone: 'bright',
    opacity: 0.92,
  },
  {
    points: [
      { x: 276, y: 46 },
      { x: 298, y: 56 },
      { x: 288, y: 86 },
      { x: 256, y: 74 },
    ],
    tone: 'mid',
    opacity: 0.88,
  },
  {
    points: [
      { x: 176, y: 58 },
      { x: 238, y: 42 },
      { x: 206, y: 70 },
      { x: 164, y: 88 },
    ],
    tone: 'warm',
    opacity: 0.86,
  },
  // --- LAYER 3: Upper-Left Brilliant Light-Catch Facets (Matches Reference Sunburst) ---
  {
    points: [
      { x: 206, y: 70 },
      { x: 256, y: 74 },
      { x: 234, y: 108 },
      { x: 182, y: 102 },
    ],
    tone: 'highlight',
    opacity: 0.96,
  },
  {
    points: [
      { x: 164, y: 88 },
      { x: 206, y: 70 },
      { x: 182, y: 102 },
      { x: 148, y: 116 },
    ],
    tone: 'bright',
    opacity: 0.9,
  },
  // --- LAYER 4: White-Hot Refractive Heart (Central Specular Table & Star Facets) ---
  {
    points: [
      { x: 182, y: 102 },
      { x: 234, y: 108 },
      { x: 214, y: 154 },
      { x: 162, y: 138 },
    ],
    tone: 'coreFire',
    opacity: 0.98,
  },
  {
    points: [
      { x: 148, y: 116 },
      { x: 182, y: 102 },
      { x: 162, y: 138 },
      { x: 152, y: 156 },
    ],
    tone: 'highlight',
    opacity: 0.93,
  },
  {
    points: [
      { x: 162, y: 138 },
      { x: 214, y: 154 },
      { x: 192, y: 186 },
      { x: 152, y: 156 },
    ],
    tone: 'coreFire',
    opacity: 0.94,
  },
  // --- LAYER 5: Center-Right Golden Prism & Smoked Quartz Depth Facets ---
  {
    points: [
      { x: 256, y: 74 },
      { x: 288, y: 86 },
      { x: 272, y: 122 },
      { x: 234, y: 108 },
    ],
    tone: 'bright',
    opacity: 0.86,
  },
  {
    points: [
      { x: 288, y: 86 },
      { x: 320, y: 112 },
      { x: 302, y: 136 },
      { x: 272, y: 122 },
    ],
    tone: 'warm',
    opacity: 0.84,
  },
  {
    points: [
      { x: 234, y: 108 },
      { x: 272, y: 122 },
      { x: 256, y: 158 },
      { x: 214, y: 154 },
    ],
    tone: 'mid',
    opacity: 0.89,
  },
  {
    points: [
      { x: 272, y: 122 },
      { x: 302, y: 136 },
      { x: 288, y: 172 },
      { x: 256, y: 158 },
    ],
    tone: 'smoked',
    opacity: 0.88,
  },
  {
    points: [
      { x: 302, y: 136 },
      { x: 320, y: 112 },
      { x: 314, y: 162 },
      { x: 288, y: 172 },
    ],
    tone: 'shadow',
    opacity: 0.9,
  },
  // --- LAYER 6: Lower Pavilion Smoked-Amber & Refractive Base Facets ---
  {
    points: [
      { x: 214, y: 154 },
      { x: 256, y: 158 },
      { x: 234, y: 196 },
      { x: 192, y: 186 },
    ],
    tone: 'warm',
    opacity: 0.88,
  },
  {
    points: [
      { x: 256, y: 158 },
      { x: 288, y: 172 },
      { x: 266, y: 198 },
      { x: 234, y: 196 },
    ],
    tone: 'smoked',
    opacity: 0.92,
  },
  // --- LAYER 7: Internal Crystalline Cleavage Micro-Facets (3D Quartz Refraction) ---
  {
    points: [
      { x: 188, y: 108 },
      { x: 224, y: 112 },
      { x: 204, y: 142 },
    ],
    tone: 'coreFire',
    opacity: 0.92,
  },
  {
    points: [
      { x: 214, y: 76 },
      { x: 248, y: 80 },
      { x: 230, y: 102 },
    ],
    tone: 'coreFire',
    opacity: 0.84,
  },
  {
    points: [
      { x: 240, y: 116 },
      { x: 266, y: 126 },
      { x: 248, y: 148 },
    ],
    tone: 'highlight',
    opacity: 0.62,
  },
  {
    points: [
      { x: 168, y: 144 },
      { x: 202, y: 156 },
      { x: 186, y: 176 },
    ],
    tone: 'coreFire',
    opacity: 0.85,
  },
];

// Internal crystalline fracture lines drawn inside the crystal for realistic quartz depth
export const CRYSTAL_FRACTURE_LINES: Array<[Vec2, Vec2]> = [
  [{ x: 182, y: 102 }, { x: 256, y: 158 }],
  [{ x: 206, y: 70 }, { x: 214, y: 154 }],
  [{ x: 256, y: 74 }, { x: 214, y: 154 }],
  [{ x: 162, y: 138 }, { x: 234, y: 108 }],
  [{ x: 234, y: 108 }, { x: 288, y: 172 }],
  [{ x: 182, y: 102 }, { x: 192, y: 186 }],
];

// Drifting golden triangular micro-shards & crystal dust (directly matching reference image)
export const CRYSTAL_MICRO_SHARDS: Array<{ points: Vec2[]; opacity: number }> = [
  { points: [{ x: 88, y: 136 }, { x: 94, y: 133 }, { x: 91, y: 141 }], opacity: 0.76 },
  { points: [{ x: 104, y: 144 }, { x: 110, y: 141 }, { x: 107, y: 149 }], opacity: 0.68 },
  { points: [{ x: 122, y: 132 }, { x: 127, y: 129 }, { x: 125, y: 136 }], opacity: 0.58 },
  { points: [{ x: 118, y: 156 }, { x: 125, y: 152 }, { x: 122, y: 161 }], opacity: 0.82 },
  { points: [{ x: 136, y: 148 }, { x: 141, y: 144 }, { x: 139, y: 152 }], opacity: 0.66 },
  { points: [{ x: 132, y: 172 }, { x: 139, y: 168 }, { x: 136, y: 177 }], opacity: 0.86 },
  { points: [{ x: 110, y: 174 }, { x: 115, y: 171 }, { x: 113, y: 178 }], opacity: 0.54 },
  { points: [{ x: 148, y: 164 }, { x: 154, y: 160 }, { x: 151, y: 169 }], opacity: 0.78 },
  { points: [{ x: 146, y: 192 }, { x: 152, y: 188 }, { x: 149, y: 197 }], opacity: 0.64 },
  { points: [{ x: 302, y: 156 }, { x: 308, y: 152 }, { x: 305, y: 161 }], opacity: 0.72 },
  { points: [{ x: 288, y: 170 }, { x: 294, y: 166 }, { x: 291, y: 174 }], opacity: 0.6 },
];

/**
 * Dramatic Foreground Obsidian Monolith Pyramids & Rising Bevel Slabs
 * (Matches the dark faceted obsidian monoliths jutting in front of the lower crystal in the reference image)
 */
export const OBSIDIAN_FG_SHARDS: Array<{
  points: Vec2[];
  shade: 'dark' | 'mid';
  edge?: [Vec2, Vec2];
  secondaryEdge?: [Vec2, Vec2];
}> = [
  // Left stepped dark obsidian pyramid facet with gold rim edge
  {
    points: [
      { x: 10, y: 164 },
      { x: 96, y: 154 },
      { x: 146, y: 224 },
      { x: 10, y: 238 },
    ],
    shade: 'mid',
    edge: [{ x: 96, y: 154 }, { x: 146, y: 224 }],
  },
  // Steep right-center obsidian monolith slab rising in front of the lower crystal (signature reference feature!)
  {
    points: [
      { x: 174, y: 154 },
      { x: 326, y: 132 },
      { x: 328, y: 232 },
      { x: 148, y: 232 },
    ],
    shade: 'dark',
    edge: [{ x: 174, y: 154 }, { x: 148, y: 232 }],
  },
  // Secondary chamfered top bevel on the right monolith with refractive rim
  {
    points: [
      { x: 174, y: 154 },
      { x: 326, y: 132 },
      { x: 302, y: 158 },
      { x: 166, y: 184 },
    ],
    shade: 'mid',
    edge: [{ x: 174, y: 154 }, { x: 326, y: 132 }],
  },
];

// Subtle Low-Contrast Obsidian Architectural Facets (full card interior backdrop)
export const OBSIDIAN_FACETS: Array<{ points: Vec2[]; shade: 'light' | 'mid' | 'dark' }> = [
  { points: [{ x: 8, y: 38 }, { x: 146, y: 12 }, { x: 118, y: 148 }, { x: 8, y: 168 }], shade: 'mid' },
  { points: [{ x: 146, y: 12 }, { x: 332, y: 42 }, { x: 248, y: 152 }, { x: 118, y: 148 }], shade: 'light' },
  { points: [{ x: 8, y: 168 }, { x: 118, y: 148 }, { x: 154, y: 244 }, { x: 8, y: 298 }], shade: 'dark' },
  { points: [{ x: 154, y: 244 }, { x: 332, y: 182 }, { x: 332, y: 344 }, { x: 186, y: 374 }], shade: 'dark' },
  { points: [{ x: 8, y: 298 }, { x: 154, y: 244 }, { x: 186, y: 374 }, { x: 8, y: 424 }], shade: 'mid' },
  { points: [{ x: 8, y: 424 }, { x: 186, y: 374 }, { x: 332, y: 410 }, { x: 170, y: 496 }], shade: 'dark' },
];

/**
 * Role-Based Geometric Visual Signatures (340×500 SVG path strings).
 * Distinct architectural line engravings for each of the 6 role families while keeping
 * Role Identity and Rarity Material strictly orthogonal.
 */
export function getPositionSignatureSvg(signature: CardGeometrySignature, strokeColor: string): string {
  switch (signature) {
    case 'playmaker':
      // Free #10: Geometric Passing Paths & Orbital Playmaking Nodes
      return `<g fill="none" stroke="${strokeColor}" stroke-width="0.95" opacity="0.52">
        <ellipse cx="170" cy="236" rx="116" ry="38" transform="rotate(-16 170 236)" />
        <ellipse cx="170" cy="236" rx="76" ry="24" transform="rotate(14 170 236)" stroke-dasharray="3 5" />
        <path d="M 88 260 L 170 218 L 252 214" stroke-dasharray="2 3" />
        <circle cx="88" cy="260" r="2.6" fill="${strokeColor}" />
        <circle cx="170" cy="218" r="2.8" fill="${strokeColor}" />
        <circle cx="252" cy="214" r="2.6" fill="${strokeColor}" />
      </g>`;
    case 'inverted_winger':
      // Inverted Winger: Diagonal Penetration Lines into the Half-Space
      return `<g fill="none" stroke="${strokeColor}" stroke-width="1" opacity="0.54">
        <path d="M 26 286 L 164 212 L 292 174" />
        <path d="M 44 304 L 180 228 L 278 198" stroke-dasharray="4 5" />
        <polyline points="278,168 294,173 285,187" />
        <polyline points="264,193 280,197 271,210" />
      </g>`;
    case 'poacher':
      // Poacher: Focused Finishing Target Reticle & Box Strike Geometry
      return `<g fill="none" stroke="${strokeColor}" stroke-width="1" opacity="0.52">
        <polygon points="170,188 230,232 170,276 110,232" />
        <polygon points="170,204 208,232 170,260 132,232" stroke-dasharray="3 4" />
        <line x1="170" y1="174" x2="170" y2="290" stroke-dasharray="3 4" />
        <line x1="94" y1="232" x2="246" y2="232" stroke-dasharray="3 4" />
      </g>`;
    case 'ball_playing_def':
      // Ball-Playing Defender: Build-Up Architecture & Vertical Progression Vector
      return `<g fill="none" stroke="${strokeColor}" stroke-width="1" opacity="0.52">
        <polygon points="170,202 238,256 170,310 102,256" />
        <line x1="102" y1="256" x2="238" y2="256" stroke-dasharray="3 4" />
        <line x1="170" y1="310" x2="234" y2="182" />
        <polyline points="224,186 234,182 236,193" />
      </g>`;
    case 'anchor':
      // Anchor: Defensive Balance Twin Pillars & Shield Interception Grid
      return `<g fill="none" stroke="${strokeColor}" stroke-width="1" opacity="0.52">
        <line x1="124" y1="182" x2="124" y2="328" />
        <line x1="216" y1="182" x2="216" y2="328" />
        <line x1="104" y1="254" x2="236" y2="254" stroke-dasharray="3 4" />
        <polygon points="170,236 188,254 170,272 152,254" />
      </g>`;
    case 'goalkeeper':
    default:
      // Sweeper Keeper: Goal Protection Arcs & Command Angle Lines
      return `<g fill="none" stroke="${strokeColor}" stroke-width="1" opacity="0.52">
        <path d="M 50 282 A 126 126 0 0 1 290 282" />
        <path d="M 84 282 A 92 92 0 0 1 256 282" stroke-dasharray="4 5" />
        <line x1="170" y1="282" x2="112" y2="188" stroke-dasharray="2 4" />
        <line x1="170" y1="282" x2="228" y2="188" stroke-dasharray="2 4" />
      </g>`;
  }
}

function pts(points: Vec2[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}

/**
 * When the player has not uploaded a custom portrait photo, the 3D Royal Crystal
 * Gemstone, 3D Forged Gold Cage, and Dark Obsidian Monolith Slabs serve as the
 * unobstructed luxury centerpiece (matching the reference artwork).
 */
export function buildDefaultHeroPortraitSvg(_tierKey: ShieldTierKey = 'gold'): string {
  return '';
}

/**
 * Generates the complete interior SVG for the live HTML MAYDAN ROYAL CRYSTAL SHIELD:
 * - Deep Obsidian & dark graphite angular facet planes
 * - Role-based subtle geometric signature
 * - Polyhedral back cage rods
 * - Monumental 24-facet 3D translucent crystal gemstone sculpture + internal fracture lines
 * - Front 3D forged-gold architectural polyhedral cage rods & collared spherical joint nodes
 * - Drifting golden triangular micro-shards
 * - Dramatic foreground obsidian monolith pyramids & calm lower obsidian identity zone
 */
export function buildRoyalInteriorSvg(
  tierKey: ShieldTierKey,
  geometrySignature: CardGeometrySignature = 'playmaker'
): string {
  const m = getRoyalShieldMaterial(tierKey);

  const toneFill = (tone: CrystalFacetTone): string => {
    if (tone === 'coreFire') return 'url(#royalCrystalCoreFire)';
    if (tone === 'highlight') return 'url(#royalCrystalSpec)';
    if (tone === 'bright') return 'url(#royalCrystalBright)';
    if (tone === 'mid') return m.crystalMid;
    if (tone === 'warm') return 'url(#royalCrystalWarm)';
    if (tone === 'smoked') return 'url(#royalCrystalSmoked)';
    return m.crystalShadow;
  };

  const shadeFill = (shade: 'light' | 'mid' | 'dark'): string => {
    if (shade === 'light') return m.facetPlaneLight;
    if (shade === 'mid') return m.facetPlaneMid;
    return m.facetPlaneDark;
  };

  const obsidianPolys = OBSIDIAN_FACETS.map(
    (f) => `<polygon points="${pts(f.points)}" fill="${shadeFill(f.shade)}" stroke="${m.facetHairline}" stroke-width="0.75" />`
  ).join('');

  const backCageLines = CAGE_BACK_EDGES.map(([a, b]) => {
    const pa = CAGE_NODES[a];
    const pb = CAGE_NODES[b];
    return `
      <line x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}" stroke="rgba(0,0,0,0.74)" stroke-width="3.8" stroke-linecap="round" />
      <line x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}" stroke="${m.cageBack}" stroke-width="2.3" stroke-linecap="round" opacity="0.86" />
    `;
  }).join('');

  const crystalPolys = CRYSTAL_FACETS.map(
    (f) =>
      `<polygon points="${pts(f.points)}" fill="${toneFill(f.tone)}" fill-opacity="${f.opacity}" stroke="${m.crystalEdge}" stroke-width="0.9" stroke-linejoin="round" />`
  ).join('');

  const fractureLines = CRYSTAL_FRACTURE_LINES.map(
    ([a, b]) =>
      `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${m.crystalInnerFracture}" stroke-width="0.85" stroke-dasharray="2 2" />`
  ).join('');

  const microShards = CRYSTAL_MICRO_SHARDS.map(
    (s) => `<polygon points="${pts(s.points)}" fill="${m.cageFront}" opacity="${s.opacity}" />`
  ).join('');

  const frontCageLines = CAGE_FRONT_EDGES.map(([a, b]) => {
    const pa = CAGE_NODES[a];
    const pb = CAGE_NODES[b];
    return `
      <line x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}" stroke="rgba(0,0,0,0.85)" stroke-width="6.8" stroke-linecap="round" />
      <line x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}" stroke="${m.cageBack}" stroke-width="4.9" stroke-linecap="round" />
      <line x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}" stroke="url(#royalCageMetal)" stroke-width="3.4" stroke-linecap="round" />
      <line x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}" stroke="${m.cageSpec}" stroke-width="1.15" stroke-linecap="round" opacity="0.92" />
    `;
  }).join('');

  const jointNodes = (
    [
      'topCrown',
      'topRight',
      'upperRightRim',
      'leftWing',
      'centerHub',
      'rightHub',
      'lowerLeftNode',
      'lowerCenterNode',
      'lowerRightNode',
    ] as const
  )
    .map((k) => {
      const p = CAGE_NODES[k];
      return `
        <circle cx="${p.x}" cy="${p.y}" r="5.5" fill="rgba(0,0,0,0.84)" />
        <circle cx="${p.x}" cy="${p.y}" r="4.3" fill="${m.nodeCollar}" stroke="${m.cageMid}" stroke-width="0.95" />
        <circle cx="${p.x}" cy="${p.y}" r="3.1" fill="${m.nodeBase}" stroke="${m.cageFront}" stroke-width="0.95" />
        <circle cx="${p.x - 1}" cy="${p.y - 1}" r="1.35" fill="${m.nodeHighlight}" />
      `;
    })
    .join('');

  const fgMonoliths = OBSIDIAN_FG_SHARDS.map((s) => {
    const fill = s.shade === 'dark' ? 'url(#royalObsidianMonolith)' : 'rgba(20, 21, 26, 0.94)';
    const edgeHtml = s.edge
      ? `<line x1="${s.edge[0].x}" y1="${s.edge[0].y}" x2="${s.edge[1].x}" y2="${s.edge[1].y}" stroke="${m.monolithEdgeGlow}" stroke-width="1.45" />
         <line x1="${s.edge[0].x + 2}" y1="${s.edge[0].y + 2}" x2="${s.edge[1].x + 2}" y2="${s.edge[1].y + 2}" stroke="${m.subtleReflect}" stroke-width="0.95" />`
      : '';
    return `<polygon points="${pts(s.points)}" fill="${fill}" stroke="${m.facetHairline}" stroke-width="0.85" />${edgeHtml}`;
  }).join('');

  return `
    <defs>
      <linearGradient id="royalObsidianBg" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stop-color="${m.obsidianTop}" />
        <stop offset="46%" stop-color="${m.obsidianMid}" />
        <stop offset="100%" stop-color="${m.obsidianBot}" />
      </linearGradient>
      <radialGradient id="royalCrystalHalo" cx="62%" cy="23%" r="42%">
        <stop offset="0%" stop-color="${m.crystalGlow}" />
        <stop offset="52%" stop-color="rgba(218, 180, 88, 0.14)" />
        <stop offset="100%" stop-color="rgba(0,0,0,0)" />
      </radialGradient>
      <radialGradient id="royalCrystalCoreFire" cx="38%" cy="35%" r="70%">
        <stop offset="0%" stop-color="${m.crystalCoreFire}" />
        <stop offset="45%" stop-color="${m.crystalHighlight}" />
        <stop offset="82%" stop-color="${m.crystalBright}" />
        <stop offset="100%" stop-color="${m.crystalMid}" />
      </radialGradient>
      <linearGradient id="royalCrystalSpec" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${m.crystalCoreFire}" />
        <stop offset="45%" stop-color="${m.crystalHighlight}" />
        <stop offset="100%" stop-color="${m.crystalBright}" />
      </linearGradient>
      <linearGradient id="royalCrystalBright" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${m.crystalHighlight}" />
        <stop offset="55%" stop-color="${m.crystalBright}" />
        <stop offset="100%" stop-color="${m.crystalMid}" />
      </linearGradient>
      <linearGradient id="royalCrystalWarm" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${m.crystalBright}" />
        <stop offset="48%" stop-color="${m.crystalMid}" />
        <stop offset="100%" stop-color="${m.crystalWarm}" />
      </linearGradient>
      <linearGradient id="royalCrystalSmoked" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${m.crystalWarm}" />
        <stop offset="55%" stop-color="${m.crystalSmoked}" />
        <stop offset="100%" stop-color="${m.crystalShadow}" />
      </linearGradient>
      <linearGradient id="royalCageMetal" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${m.cageSpec}" />
        <stop offset="28%" stop-color="${m.cageFront}" />
        <stop offset="68%" stop-color="${m.cageMid}" />
        <stop offset="100%" stop-color="${m.cageBack}" />
      </linearGradient>
      <linearGradient id="royalObsidianMonolith" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#17181E" stop-opacity="0.96" />
        <stop offset="45%" stop-color="#0A0B0E" stop-opacity="0.98" />
        <stop offset="100%" stop-color="#040406" stop-opacity="0.99" />
      </linearGradient>
      <linearGradient id="royalObsidianSlab" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${m.obsidianTop}" stop-opacity="0.96" />
        <stop offset="25%" stop-color="${m.obsidianMid}" stop-opacity="0.99" />
        <stop offset="100%" stop-color="#040406" stop-opacity="1" />
      </linearGradient>
      <clipPath id="royalShieldClip">
        <path d="${ROYAL_SHIELD_OUTER_PATH}" />
      </clipPath>
    </defs>

    <g clip-path="url(#royalShieldClip)">
      <!-- 1. Deep Obsidian & Graphite Base -->
      <rect x="0" y="0" width="340" height="500" fill="url(#royalObsidianBg)" />
      <!-- 2. Low-Contrast Obsidian Geometric Facets -->
      ${obsidianPolys}
      <!-- 3. Role-Based Subtle Geometric Signature -->
      ${getPositionSignatureSvg(geometrySignature, m.facetHairline)}
      <!-- 4. Champagne Internal Crystal Light Halo -->
      <rect x="0" y="0" width="340" height="285" fill="url(#royalCrystalHalo)" />
      <!-- 5. Rear Struts of 3D Metallic Polyhedral Cage -->
      ${backCageLines}
      <!-- 6. Monumental 24-Facet 3D Translucent Crystal Gemstone + Internal Cleavage Lines -->
      <g>${crystalPolys}${fractureLines}</g>
      <!-- 7. Front 3D Forged-Gold Architectural Cage + Collared Spherical Joints + Floating Gold Dust -->
      <g>${frontCageLines}${jointNodes}${microShards}</g>
      <!-- 8. Dramatic Foreground Obsidian Monoliths overlapping lower crystal base (Reference Depth) -->
      <g>${fgMonoliths}</g>
      <!-- 9. Calm Obsidian Lower Identity Zone -->
      <polygon points="10,224 166,204 330,192 330,498 10,498" fill="url(#royalObsidianSlab)" />
      <polyline points="14,224 166,204 326,192" fill="none" stroke="${m.monolithEdgeGlow}" stroke-width="1.2" />
    </g>
  `;
}

/**
 * Generates the sleek dual-thin metallic gold bevel rim SVG (matching the reference silhouette).
 */
export function buildRoyalFrameSvg(tierKey: ShieldTierKey): string {
  const m = getRoyalShieldMaterial(tierKey);
  return `
    <defs>
      <linearGradient id="royalDualRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${m.rimSpec}" />
        <stop offset="22%" stop-color="${m.rimMid}" />
        <stop offset="48%" stop-color="${m.rimDeep}" />
        <stop offset="74%" stop-color="${m.rimSpec}" />
        <stop offset="100%" stop-color="${m.rimMid}" />
      </linearGradient>
    </defs>
    <!-- Outer Crisp Forged Metallic Bevel Rim -->
    <path d="${ROYAL_SHIELD_OUTER_PATH}" fill="none" stroke="url(#royalDualRimGrad)" stroke-width="3.2" stroke-linejoin="round" />
    <!-- Recessed Dark Obsidian Micro-Channel -->
    <path d="${ROYAL_SHIELD_OUTER_PATH}" fill="none" stroke="rgba(0,0,0,0.82)" stroke-width="1.25" transform="translate(170,250) scale(0.985) translate(-170,-250)" />
    <!-- Inner Razor-Thin Champagne Filigree Hairline -->
    <path d="${ROYAL_SHIELD_INNER_PATH}" fill="none" stroke="${m.rimInner}" stroke-width="1.05" stroke-linejoin="round" />
  `;
}

export function resolveShieldTierKey(ovr: number): ShieldTierKey {
  if (ovr >= 88) return 'icon';
  if (ovr >= 82) return 'totw';
  if (ovr >= 74) return 'gold';
  if (ovr >= 66) return 'silver';
  return 'bronze';
}

declare global {
  interface Window {
    MaydanRoyalShield?: {
      ROYAL_SHIELD_MATERIALS: typeof ROYAL_SHIELD_MATERIALS;
      ROYAL_SHIELD_OUTER_PATH: typeof ROYAL_SHIELD_OUTER_PATH;
      ROYAL_SHIELD_INNER_PATH: typeof ROYAL_SHIELD_INNER_PATH;
      getRoyalShieldMaterial: typeof getRoyalShieldMaterial;
      resolveShieldTierKey: typeof resolveShieldTierKey;
      buildRoyalInteriorSvg: typeof buildRoyalInteriorSvg;
      buildRoyalFrameSvg: typeof buildRoyalFrameSvg;
      buildDefaultHeroPortraitSvg: typeof buildDefaultHeroPortraitSvg;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanRoyalShield = {
    ROYAL_SHIELD_MATERIALS,
    ROYAL_SHIELD_OUTER_PATH,
    ROYAL_SHIELD_INNER_PATH,
    getRoyalShieldMaterial,
    resolveShieldTierKey,
    buildRoyalInteriorSvg,
    buildRoyalFrameSvg,
    buildDefaultHeroPortraitSvg,
  };
}
