/**
 * MAYDAN 6V6 — LOCAL DEMO / PREVIEW SHOWCASE SQUAD
 * Pure, deterministic TypeScript module (zero DOM / zero Firebase / zero network).
 *
 * Strictly scoped to pure local Demo / Preview mode ONLY so new visitors
 * immediately grasp Royal Crystal player cards, positions, OVR, and 6v6 tactical lineups.
 * Does NOT alter production validation rules, Firestore rules, or Google Cloud workspaces.
 */

import type { SkillsMap } from './security';
import {
  POSITION_ROLE_META,
  resolvePositionRole,
  type PositionRole,
  type RealisticCardRatingResult,
  type Stats6,
} from './ratingEngine';
import { getTacticalRoleById } from './playerDnaScout';

export const DEMO_SEED_VERSION = 'maydan_legends_v1';
export const DEMO_TEAM_NAME_AR = 'ميدان ليجندز (استعراضي)';
export const DEMO_TEAM_NAME_EN = 'MAYDAN Legends (Demo)';

export interface DemoShowcasePlayer {
  id: string;
  ownerUid: string;
  name: string;
  nameEn: string;
  role: 'admin' | 'player';
  jersey: number;
  age: number;
  height: number;
  weight: number;
  foot: 'يمين' | 'يسار' | 'كلتاهما';
  primaryPos: 'حارس مرمى' | 'مدافع' | 'لاعب وسط' | 'جناح' | 'مهاجم';
  secondaryPos: string;
  roleOverride: '' | PositionRole;
  position6v6: 'GK' | 'DEF' | 'DM' | 'CM' | 'CAM' | 'LW' | 'RW' | 'ST';
  displayPosShort: string;
  displayPosAr: string;
  tacticalRoleId: string;
  archetypeId: string;
  archetypeEn: string;
  archetypeAr: string;
  isDemoShowcase: true;
  isStarter: boolean;
  showcaseOvr: number;
  showcaseXp: number;
  cardOnboardingStatus: 'completed';
  stats6: Stats6;
  skills: SkillsMap;
  photo: '';
  photoZoom: number;
  photoY: number;
  availableStatus: 'available';
  top3Strengths: string;
  weak3Points: string;
  seasonGoal: string;
  availability: string;
}

export const DEMO_LEGENDS_SQUAD: ReadonlyArray<DemoShowcasePlayer> = [
  // ==================== 6 STARTERS ====================
  {
    id: 'p_1',
    ownerUid: 'demo_captain',
    name: 'مانويل نوير',
    nameEn: 'Manuel Neuer',
    role: 'admin',
    jersey: 1,
    age: 38,
    height: 193,
    weight: 93,
    foot: 'يمين',
    primaryPos: 'حارس مرمى',
    secondaryPos: 'مدافع',
    roleOverride: 'GK',
    position6v6: 'GK',
    displayPosShort: 'GK',
    displayPosAr: 'حارس مرمى',
    tacticalRoleId: 'gk_sweeper_keeper',
    archetypeId: 'sweeper_guardian',
    archetypeEn: 'SWEEPER GUARDIAN',
    archetypeAr: 'الحارس الليبرو',
    isDemoShowcase: true,
    isStarter: true,
    showcaseOvr: 90,
    showcaseXp: 320,
    cardOnboardingStatus: 'completed',
    stats6: { PAC: 60, SHO: 40, PAS: 86, DRI: 62, DEF: 90, PHY: 88 },
    skills: {
      speed: 6,
      shooting: 4,
      passing: 9,
      dribbling: 6,
      defending: 9,
      stamina: 8,
      vision: 9,
      teamwork: 9,
      control: 8,
      positioning: 10,
    },
    photo: '',
    photoZoom: 105,
    photoY: 18,
    availableStatus: 'available',
    top3Strengths: 'التصدّي في الانفرادات، الخروج الليبرو، دقة التوزيع بالقدم',
    weak3Points: 'التقدّم الزائد أحياناً أمام الكرات الساقطة من بعيد',
    seasonGoal: 'قيادة ميدان ليجندز بشباك نظيفة وبناء هجومي من الخلف',
    availability: 'متاح دائماً',
  },
  {
    id: 'p_2',
    ownerUid: 'demo_p2',
    name: 'سيرجيو راموس',
    nameEn: 'Sergio Ramos',
    role: 'player',
    jersey: 4,
    age: 38,
    height: 184,
    weight: 82,
    foot: 'يمين',
    primaryPos: 'مدافع',
    secondaryPos: 'لاعب وسط',
    roleOverride: 'DEF_CB',
    position6v6: 'DEF',
    displayPosShort: 'DEF',
    displayPosAr: 'مدافع',
    tacticalRoleId: 'def_stopper',
    archetypeId: 'defensive_general',
    archetypeEn: 'DEFENSIVE GENERAL',
    archetypeAr: 'المدافع القاطع',
    isDemoShowcase: true,
    isStarter: true,
    showcaseOvr: 90,
    showcaseXp: 310,
    cardOnboardingStatus: 'completed',
    stats6: { PAC: 79, SHO: 70, PAS: 76, DRI: 75, DEF: 90, PHY: 88 },
    skills: {
      speed: 8,
      shooting: 7,
      passing: 8,
      dribbling: 7,
      defending: 9,
      stamina: 9,
      vision: 8,
      teamwork: 9,
      control: 7,
      positioning: 9,
    },
    photo: '',
    photoZoom: 105,
    photoY: 18,
    availableStatus: 'available',
    top3Strengths: 'الالتحامات الحاسمة، الكرات الرأسية، القيادة وتمرير البناء',
    weak3Points: 'الاندفاع المبكر أحياناً قد يترك مساحة خلف الخط الخلفي',
    seasonGoal: 'إغلاق العمق الدفاعي والحسم في الكرات الثابتة',
    availability: 'الخميس والجمعة',
  },
  {
    id: 'p_3',
    ownerUid: 'demo_p3',
    name: 'توني كروس',
    nameEn: 'Toni Kroos',
    role: 'player',
    jersey: 8,
    age: 34,
    height: 183,
    weight: 76,
    foot: 'كلتاهما',
    primaryPos: 'لاعب وسط',
    secondaryPos: 'مدافع',
    roleOverride: 'CM',
    position6v6: 'CM',
    displayPosShort: 'CM',
    displayPosAr: 'لاعب وسط',
    tacticalRoleId: 'cm_tempo_controller',
    archetypeId: 'tempo_architect',
    archetypeEn: 'TEMPO ARCHITECT',
    archetypeAr: 'مهندس الإيقاع',
    isDemoShowcase: true,
    isStarter: true,
    showcaseOvr: 90,
    showcaseXp: 315,
    cardOnboardingStatus: 'completed',
    stats6: { PAC: 58, SHO: 82, PAS: 94, DRI: 83, DEF: 72, PHY: 70 },
    skills: {
      speed: 6,
      shooting: 8,
      passing: 10,
      dribbling: 8,
      defending: 7,
      stamina: 7,
      vision: 10,
      teamwork: 10,
      control: 9,
      positioning: 9,
    },
    photo: '',
    photoZoom: 105,
    photoY: 18,
    availableStatus: 'available',
    top3Strengths: 'التمريرات الجراحية، ضبط الإيقاع، التسديد الدقيق بكلتا القدمين',
    weak3Points: 'السرعة في مطاردة الهجمات المرتدة في المساحات المفتوحة',
    seasonGoal: 'دقة تمرير تتجاوز 95% والتحكم الكامل بإيقاع الوسط',
    availability: 'متاح دائماً',
  },
  {
    id: 'p_4',
    ownerUid: 'demo_p4',
    name: 'ليونيل ميسي',
    nameEn: 'Lionel Messi',
    role: 'player',
    jersey: 10,
    age: 37,
    height: 170,
    weight: 72,
    foot: 'يسار',
    primaryPos: 'لاعب وسط',
    secondaryPos: 'جناح',
    roleOverride: 'CAM_WINGER',
    position6v6: 'CAM',
    displayPosShort: 'CAM/RW',
    displayPosAr: 'جناح / صانع ألعاب',
    tacticalRoleId: 'cam_free_10',
    archetypeId: 'free_10_creator',
    archetypeEn: 'THE PLAYMAKER #10',
    archetypeAr: 'الساحر الحر #10',
    isDemoShowcase: true,
    isStarter: true,
    showcaseOvr: 93,
    showcaseXp: 420,
    cardOnboardingStatus: 'completed',
    stats6: { PAC: 85, SHO: 92, PAS: 91, DRI: 95, DEF: 35, PHY: 65 },
    skills: {
      speed: 8,
      shooting: 9,
      passing: 10,
      dribbling: 10,
      defending: 3,
      stamina: 7,
      vision: 10,
      teamwork: 9,
      control: 10,
      positioning: 9,
    },
    photo: '',
    photoZoom: 105,
    photoY: 18,
    availableStatus: 'available',
    top3Strengths: 'المراوغة في أضيق المساحات، التمريرة القاتلة، التسديد المقوّس',
    weak3Points: 'الارتداد الدفاعي العميق والالتحامات الهوائية',
    seasonGoal: 'صناعة الفرص بين الخطوط وحسم المباريات باللمسة الساحرة',
    availability: 'متاح دائماً',
  },
  {
    id: 'p_5',
    ownerUid: 'demo_p5',
    name: 'لامين يامال',
    nameEn: 'Lamine Yamal',
    role: 'player',
    jersey: 19,
    age: 19,
    height: 180,
    weight: 72,
    foot: 'يسار',
    primaryPos: 'جناح',
    secondaryPos: 'لاعب وسط',
    roleOverride: 'CAM_WINGER',
    position6v6: 'RW',
    displayPosShort: 'RW',
    displayPosAr: 'جناح',
    tacticalRoleId: 'wing_inverted',
    archetypeId: 'inverted_spark',
    archetypeEn: 'INVERTED WINGER',
    archetypeAr: 'الجناح المقلوب',
    isDemoShowcase: true,
    isStarter: true,
    showcaseOvr: 87,
    showcaseXp: 190,
    cardOnboardingStatus: 'completed',
    stats6: { PAC: 86, SHO: 80, PAS: 84, DRI: 90, DEF: 30, PHY: 58 },
    skills: {
      speed: 9,
      shooting: 8,
      passing: 8,
      dribbling: 9,
      defending: 3,
      stamina: 7,
      vision: 9,
      teamwork: 8,
      control: 9,
      positioning: 8,
    },
    photo: '',
    photoZoom: 105,
    photoY: 18,
    availableStatus: 'available',
    top3Strengths: 'المراوغة الفردية 1v1، الدخول للعمق بالقدم اليسرى، العرضيات',
    weak3Points: 'الالتحام البدني القوي والواجب الدفاعي المستمر',
    seasonGoal: 'تفكيك التكتلات من الجناح الأيمن وصناعة التفوق العددي',
    availability: 'الخميس والسبت',
  },
  {
    id: 'p_6',
    ownerUid: 'demo_p6',
    name: 'كريستيانو رونالدو',
    nameEn: 'Cristiano Ronaldo',
    role: 'player',
    jersey: 7,
    age: 39,
    height: 187,
    weight: 83,
    foot: 'يمين',
    primaryPos: 'مهاجم',
    secondaryPos: 'جناح',
    roleOverride: 'ST',
    position6v6: 'ST',
    displayPosShort: 'ST',
    displayPosAr: 'مهاجم',
    tacticalRoleId: 'st_poacher',
    archetypeId: 'box_poacher',
    archetypeEn: 'CLINICAL FINISHER',
    archetypeAr: 'الهدّاف الأسطوري',
    isDemoShowcase: true,
    isStarter: true,
    showcaseOvr: 93,
    showcaseXp: 410,
    cardOnboardingStatus: 'completed',
    stats6: { PAC: 89, SHO: 94, PAS: 82, DRI: 89, DEF: 35, PHY: 82 },
    skills: {
      speed: 9,
      shooting: 10,
      passing: 8,
      dribbling: 9,
      defending: 3,
      stamina: 9,
      vision: 8,
      teamwork: 7,
      control: 9,
      positioning: 10,
    },
    photo: '',
    photoZoom: 105,
    photoY: 18,
    availableStatus: 'available',
    top3Strengths: 'التسديد الصاروخي، الارتقاء والرأس، التمركز الحاسم بالصندوق',
    weak3Points: 'الرجوع الدفاعي العميق في الدقائق المتأخرة',
    seasonGoal: 'تصدّر قائمة الهدّافين وحسم اللحظات الكبيرة',
    availability: 'متاح دائماً',
  },

  // ==================== 2 SUBS ====================
  {
    id: 'p_7',
    ownerUid: 'demo_p7',
    name: 'كيليان مبابي',
    nameEn: 'Kylian Mbappé',
    role: 'player',
    jersey: 9,
    age: 26,
    height: 178,
    weight: 75,
    foot: 'يمين',
    primaryPos: 'مهاجم',
    secondaryPos: 'جناح',
    roleOverride: 'ST',
    position6v6: 'ST',
    displayPosShort: 'ST/LW',
    displayPosAr: 'مهاجم',
    tacticalRoleId: 'st_mobile_forward',
    archetypeId: 'pace_phantom',
    archetypeEn: 'PACE PHANTOM',
    archetypeAr: 'المهاجم المتحرك',
    isDemoShowcase: true,
    isStarter: false,
    showcaseOvr: 91,
    showcaseXp: 340,
    cardOnboardingStatus: 'completed',
    stats6: { PAC: 97, SHO: 90, PAS: 81, DRI: 92, DEF: 36, PHY: 78 },
    skills: {
      speed: 10,
      shooting: 9,
      passing: 8,
      dribbling: 9,
      defending: 3,
      stamina: 8,
      vision: 8,
      teamwork: 7,
      control: 9,
      positioning: 9,
    },
    photo: '',
    photoZoom: 105,
    photoY: 18,
    availableStatus: 'available',
    top3Strengths: 'السرعة الانفجارية الخاطفة، الانطلاق خلف الدفاع، الحسم الفردي',
    weak3Points: 'المساندة الدفاعية واللعب في التكتلات المغلقة بلا مساحة',
    seasonGoal: 'ضرب دفاعات الخصوم بالتحولات السريعة',
    availability: 'متاح دائماً',
  },
  {
    id: 'p_8',
    ownerUid: 'demo_p8',
    name: 'باولو مالديني',
    nameEn: 'Paolo Maldini',
    role: 'player',
    jersey: 3,
    age: 39,
    height: 186,
    weight: 85,
    foot: 'كلتاهما',
    primaryPos: 'مدافع',
    secondaryPos: 'لا يوجد',
    roleOverride: 'DEF_CB',
    position6v6: 'DEF',
    displayPosShort: 'DEF',
    displayPosAr: 'مدافع',
    tacticalRoleId: 'def_cover',
    archetypeId: 'clean_sweeper',
    archetypeEn: 'TIMING MASTER',
    archetypeAr: 'مدافع التغطية والعمق',
    isDemoShowcase: true,
    isStarter: false,
    showcaseOvr: 92,
    showcaseXp: 360,
    cardOnboardingStatus: 'completed',
    stats6: { PAC: 82, SHO: 56, PAS: 75, DRI: 70, DEF: 95, PHY: 84 },
    skills: {
      speed: 8,
      shooting: 5,
      passing: 8,
      dribbling: 7,
      defending: 10,
      stamina: 9,
      vision: 9,
      teamwork: 9,
      control: 8,
      positioning: 10,
    },
    photo: '',
    photoZoom: 105,
    photoY: 18,
    availableStatus: 'available',
    top3Strengths: 'قراءة الهجمة قبل حدوثها، التغطية النظيفة، اللعب بكلتا القدمين',
    weak3Points: 'المساهمة التهديفية المباشرة من اللعب المفتوح',
    seasonGoal: 'تأمين الخط الخلفي بنظافة تكتيكية دون أخطاء',
    availability: 'متاح دائماً',
  },
];

export const DEMO_STARTER_SLOTS_122: Record<string, string> = {
  '1-2-2_0': 'p_1', // Manuel Neuer (GK)
  '1-2-2_1': 'p_2', // Sergio Ramos (CB)
  '1-2-2_2': 'p_3', // Toni Kroos (RCM)
  '1-2-2_3': 'p_4', // Lionel Messi (LCM / CAM)
  '1-2-2_4': 'p_5', // Lamine Yamal (RW)
  '1-2-2_5': 'p_6', // Cristiano Ronaldo (ST)
};

/**
 * Checks whether the current runtime state is pure local Demo mode
 * (NOT Firebase team mode and NOT Google Standard workspace mode).
 */
export function isPureLocalDemoSession(flags: {
  isFirebaseMode?: boolean;
  isGoogleStandardMode?: boolean;
}): boolean {
  return !flags.isFirebaseMode && !flags.isGoogleStandardMode;
}

/**
 * Resolves exact showcase display ratings ONLY for Demo Showcase players in pure local Demo mode.
 * Never weakens production `validateCardCreationBudget` / `STAT6_MAX = 85` / `computeRealisticCardRating`.
 */
export function resolveDemoShowcaseRating(
  player: Partial<DemoShowcasePlayer> | null | undefined,
  opts?: {
    isFirebaseMode?: boolean;
    isGoogleStandardMode?: boolean;
    overridePos?: string;
    overrideRoleOverride?: string;
    verifiedMatchCount?: number;
    lang?: 'ar' | 'en';
  }
): RealisticCardRatingResult | null {
  if (!player || !player.isDemoShowcase) return null;
  if (opts?.isFirebaseMode || opts?.isGoogleStandardMode) return null;
  const ovr = Number(player.showcaseOvr);
  if (!Number.isFinite(ovr) || ovr < 40 || ovr > 99) return null;

  const raw6 = player.stats6 || { PAC: 75, SHO: 75, PAS: 75, DRI: 75, DEF: 75, PHY: 75 };
  const clampDemoStat = (v: unknown, fallback: number): number => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(20, Math.min(99, Math.round(n))) : fallback;
  };
  const stats6: Stats6 = {
    PAC: clampDemoStat(raw6.PAC, 75),
    SHO: clampDemoStat(raw6.SHO, 75),
    PAS: clampDemoStat(raw6.PAS, 75),
    DRI: clampDemoStat(raw6.DRI, 75),
    DEF: clampDemoStat(raw6.DEF, 75),
    PHY: clampDemoStat(raw6.PHY, 75),
  };

  const pos = opts?.overridePos || player.primaryPos || 'لاعب وسط';
  const rawRoleOv =
    opts?.overrideRoleOverride !== undefined ? opts.overrideRoleOverride : player.roleOverride || '';
  const roleOv = rawRoleOv as '' | PositionRole;
  const role = resolvePositionRole(pos, roleOv);
  const baseRoleMeta = POSITION_ROLE_META[role];
  const tacRole = player.tacticalRoleId ? getTacticalRoleById(player.tacticalRoleId) : null;
  const roleInfo = tacRole
    ? {
        ...baseRoleMeta,
        code: player.displayPosShort || baseRoleMeta.code,
        primaryStats: tacRole.primaryStats,
        secondaryStats: tacRole.secondaryStats,
        weightSummaryAr: tacRole.weightSummaryAr,
      }
    : {
        ...baseRoleMeta,
        code: player.displayPosShort || baseRoleMeta.code,
      };

  const matchesUsed = Math.max(3, Math.min(8, Number(opts?.verifiedMatchCount || 4)));
  const isEn = opts?.lang === 'en';

  return {
    baseOvr: ovr,
    effectiveOvr: ovr,
    finalOvr: ovr,
    selfLayerOvr: ovr,
    performanceLayerOvr: ovr,
    captainRatingNormalized: 92,
    sampleMaturity: 'stable',
    sampleMaturityLabel: isEn ? 'Legend Demo Showcase Card' : 'بطاقة استعراضية أسطورية (Demo Showcase)',
    confidencePct: 100,
    confidenceTier: 'high',
    confidenceLabelAr: isEn ? 'Showcase Preview' : 'معاينة استعراضية',
    explanationReasons: isEn
      ? [
          `Showcase legend rating (${ovr} OVR) demonstrating the ${roleInfo.code} role weights and 6 core attributes in MAYDAN 6v6.`,
          'In live squads, every player starts with a fair 360-pt budget (max 85) and evolves from verified match reports and teammate votes.',
        ]
      : [
          `تقييم استعراضي معتمد (${ovr} OVR) يحاكي بطاقات الأساطير لتوضيح دور المركز (${roleInfo.code}) والإحصائيات الست داخل ميدان 6v6.`,
          'في الفرق الحقيقية يبدأ كل لاعب بميزانية عادلة (360 نقطة، حد أقصى 85) ثم يتطور بتقارير المباريات الموثّقة وتصويت الزملاء.',
        ],
    deltaFromMatches: 0,
    evolutionGrowth: { PAC: 0, SHO: 0, PAS: 0, DRI: 0, DEF: 0, PHY: 0 },
    evolutionDelta: 0,
    usedEvolutionLayer: false,
    declineApplied: false,
    declineDelta: 0,
    formArrow: 'up',
    formIcon: '▲',
    formSymbol: '▲',
    formLabel: isEn ? 'In Form' : 'متألّق',
    formDelta: 0.6,
    windowMatchesUsed: matchesUsed,
    totalVerifiedMatches: matchesUsed,
    rollingAvgPerformance: 9.1,
    diminishingBracket: '86+',
    positionRole: role,
    positionRoleInfo: roleInfo,
    stats6,
    effectiveStats6: { ...stats6 },
    isLegacyDerived: false,
    trainingNote: isEn
      ? 'Local Demo Showcase card only — does not affect live competitive squads.'
      : 'بطاقة استعراضية للوضع التجريبي المحلي فقط — لا تؤثر على نظام المنافسة الحقيقي.',
    matchBreakdowns: [],
  };
}

const DEMO_BIO_EN: Record<
  string,
  { top3Strengths: string; weak3Points: string; seasonGoal: string; availability: string }
> = {
  p_1: {
    top3Strengths: '1v1 shot-stopping, sweeper-keeper sweeping, accurate distribution',
    weak3Points: 'Occasional high-line positioning against long chips',
    seasonGoal: 'Lead MAYDAN Legends with clean sheets and calm build-up',
    availability: 'Always available',
  },
  p_2: {
    top3Strengths: 'Clutch tackles, aerial dominance, leadership & progressive passes',
    weak3Points: 'Aggressive stepping out can leave space behind',
    seasonGoal: 'Lock down central defense and deliver on set pieces',
    availability: 'Thu & Fri',
  },
  p_3: {
    top3Strengths: 'Line-breaking passes, tempo control, two-footed long shooting',
    weak3Points: 'Recovery pace in wide-open counterattacks',
    seasonGoal: '95%+ pass accuracy and full midfield tempo control',
    availability: 'Always available',
  },
  p_4: {
    top3Strengths: 'Tight-space dribbling, killer through balls, curled finishing',
    weak3Points: 'Deep defensive tracking and aerial duels',
    seasonGoal: 'Unlock low blocks between the lines and create chances',
    availability: 'Always available',
  },
  p_5: {
    top3Strengths: '1v1 wing isolation, cutting inside on left foot, whip crosses',
    weak3Points: 'Heavy physical duels and sustained tracking back',
    seasonGoal: 'Stretch compact defenses from the right flank',
    availability: 'Thu & Sat',
  },
  p_6: {
    top3Strengths: 'Explosive strikes, aerial leap, ruthless box positioning',
    weak3Points: 'Deep defensive pressing in closing minutes',
    seasonGoal: 'Top the scoring chart and convert decisive chances',
    availability: 'Always available',
  },
  p_7: {
    top3Strengths: 'Explosive burst pace, runs in behind, clinical 1v1 finishing',
    weak3Points: 'Defensive tracking in tight low-block games',
    seasonGoal: 'Punish high lines with rapid counter-attacks',
    availability: 'Always available',
  },
  p_8: {
    top3Strengths: 'Anticipation & reading play, clean recovery tackles, two-footed',
    weak3Points: 'Direct open-play goal threat',
    seasonGoal: 'Anchor the backline with zero defensive errors',
    availability: 'Always available',
  },
};

export function getDemoPlayerBio(
  player: Partial<DemoShowcasePlayer> | null | undefined,
  lang: 'ar' | 'en' = 'ar'
): { top3Strengths: string; weak3Points: string; seasonGoal: string; availability: string } {
  const base = {
    top3Strengths: String(player?.top3Strengths || ''),
    weak3Points: String(player?.weak3Points || ''),
    seasonGoal: String(player?.seasonGoal || ''),
    availability: String(player?.availability || ''),
  };
  if (lang !== 'en' || !player?.isDemoShowcase || !player.id) return base;
  return DEMO_BIO_EN[player.id] || base;
}

/**
 * Detects unmodified legacy 3-player demo seeds ('فريق السداسي' + 'يمان (الكابتن)')
 * so returning local demo visitors automatically see the upgraded 8-legend showcase.
 */
export function isLegacyDefaultDemoSeed(data: {
  settings?: { teamName?: string; demoSeedVersion?: string; personalTeamCreated?: boolean };
  players?: Array<{ id?: string; name?: string }>;
} | null | undefined): boolean {
  if (!data || typeof data !== 'object') return false;
  if (data.settings?.demoSeedVersion === DEMO_SEED_VERSION) return false;
  if (data.settings?.personalTeamCreated) return false;
  const tName = String(data.settings?.teamName || '').trim();
  const players = Array.isArray(data.players) ? data.players : [];
  if (tName && tName !== 'فريق السداسي') return false;
  const hasLegacyYaman = players.some((p) => p && p.id === 'p_1' && String(p.name || '').includes('يمان'));
  return Boolean(hasLegacyYaman && players.length <= 6);
}

/**
 * Returns cloned demo squad + pre-populated 6v6 starting XI & 2-player bench
 * plus realistic showcase matches, reports, and attendance.
 */
export function buildDemoShowcaseSeedData(nowMs: number = Date.now()): {
  demoSeedVersion: string;
  teamName: string;
  teamNameEn: string;
  players: DemoShowcasePlayer[];
  tactics: { formation: '1-2-2'; slots: Record<string, string>; publishedByName: string; publishedAtMs: number };
  matches: Array<{ id: string; date: string; opponent: string; ourScore: number; oppScore: number; result: string }>;
  reports: Array<Record<string, unknown>>;
  attendance: Array<Record<string, unknown>>;
  missionClaims: Array<Record<string, unknown>>;
  pitchSession: Record<string, unknown>;
} {
  const players = DEMO_LEGENDS_SQUAD.map((p) => ({
    ...p,
    stats6: { ...p.stats6 },
    skills: { ...p.skills },
  }));

  const upcomingDate = new Date(nowMs + 86400000).toISOString().slice(0, 10);
  const d1 = new Date(nowMs - 2 * 86400000).toISOString().slice(0, 10);
  const d2 = new Date(nowMs - 5 * 86400000).toISOString().slice(0, 10);
  const d3 = new Date(nowMs - 9 * 86400000).toISOString().slice(0, 10);

  return {
    demoSeedVersion: DEMO_SEED_VERSION,
    teamName: DEMO_TEAM_NAME_AR,
    teamNameEn: DEMO_TEAM_NAME_EN,
    players,
    tactics: {
      formation: '1-2-2',
      slots: { ...DEMO_STARTER_SLOTS_122 },
      publishedByName: 'مانويل نوير',
      publishedAtMs: nowMs - 3600000,
    },
    matches: [
      { id: 'm1', date: d1, opponent: 'نجوم أوروبا', ourScore: 6, oppScore: 3, result: 'فوز' },
      { id: 'm2', date: d2, opponent: 'رويال يونايتد', ourScore: 5, oppScore: 4, result: 'فوز' },
      { id: 'm3', date: d3, opponent: 'نسور الميدان', ourScore: 4, oppScore: 4, result: 'تعادل' },
    ],
    reports: [
      {
        id: 'rep_demo_1',
        matchId: 'm1',
        date: d1,
        matchResult: 'فوز',
        ourScore: 6,
        oppScore: 3,
        isDemoShowcase: true,
        playerId: 'p_4',
        ownerUid: 'demo_p4',
        playerName: 'ليونيل ميسي',
        opponent: 'نجوم أوروبا',
        goals: 3,
        assists: 3,
        minutes: 50,
        rating: 10,
        confirmedByUids: ['demo_captain', 'demo_p3'],
        verified: true,
        createdAtMs: nowMs - 2 * 86400000,
      },
      {
        id: 'rep_demo_1b',
        matchId: 'm2',
        date: d2,
        matchResult: 'فوز',
        ourScore: 5,
        oppScore: 4,
        isDemoShowcase: true,
        playerId: 'p_4',
        ownerUid: 'demo_p4',
        playerName: 'ليونيل ميسي',
        opponent: 'رويال يونايتد',
        goals: 1,
        assists: 2,
        minutes: 50,
        rating: 9.5,
        confirmedByUids: ['demo_captain', 'demo_p6'],
        verified: true,
        createdAtMs: nowMs - 5 * 86400000,
      },
      {
        id: 'rep_demo_2',
        matchId: 'm1',
        date: d1,
        matchResult: 'فوز',
        ourScore: 6,
        oppScore: 3,
        isDemoShowcase: true,
        playerId: 'p_6',
        ownerUid: 'demo_p6',
        playerName: 'كريستيانو رونالدو',
        opponent: 'نجوم أوروبا',
        goals: 3,
        assists: 1,
        minutes: 50,
        rating: 10,
        confirmedByUids: ['demo_captain', 'demo_p4'],
        verified: true,
        createdAtMs: nowMs - 2 * 86400000,
      },
      {
        id: 'rep_demo_2b',
        matchId: 'm3',
        date: d3,
        matchResult: 'تعادل',
        ourScore: 4,
        oppScore: 4,
        isDemoShowcase: true,
        playerId: 'p_6',
        ownerUid: 'demo_p6',
        playerName: 'كريستيانو رونالدو',
        opponent: 'نسور الميدان',
        goals: 2,
        assists: 0,
        minutes: 50,
        rating: 9,
        confirmedByUids: ['demo_captain', 'demo_p3'],
        verified: true,
        createdAtMs: nowMs - 9 * 86400000,
      },
      {
        id: 'rep_demo_3',
        matchId: 'm2',
        date: d2,
        matchResult: 'فوز',
        ourScore: 5,
        oppScore: 4,
        isDemoShowcase: true,
        playerId: 'p_3',
        ownerUid: 'demo_p3',
        playerName: 'توني كروس',
        opponent: 'رويال يونايتد',
        goals: 1,
        assists: 3,
        minutes: 50,
        rating: 9,
        confirmedByUids: ['demo_captain'],
        verified: true,
        createdAtMs: nowMs - 5 * 86400000,
      },
      {
        id: 'rep_demo_3b',
        matchId: 'm1',
        date: d1,
        matchResult: 'فوز',
        ourScore: 6,
        oppScore: 3,
        isDemoShowcase: true,
        playerId: 'p_3',
        ownerUid: 'demo_p3',
        playerName: 'توني كروس',
        opponent: 'نجوم أوروبا',
        goals: 0,
        assists: 2,
        minutes: 50,
        rating: 9,
        confirmedByUids: ['demo_captain'],
        verified: true,
        createdAtMs: nowMs - 2 * 86400000,
      },
      {
        id: 'rep_demo_4',
        matchId: 'm2',
        date: d2,
        matchResult: 'فوز',
        ourScore: 5,
        oppScore: 4,
        isDemoShowcase: true,
        playerId: 'p_5',
        ownerUid: 'demo_p5',
        playerName: 'لامين يامال',
        opponent: 'رويال يونايتد',
        goals: 2,
        assists: 2,
        minutes: 45,
        rating: 9,
        confirmedByUids: ['demo_p4'],
        verified: true,
        createdAtMs: nowMs - 5 * 86400000,
      },
      {
        id: 'rep_demo_5',
        matchId: 'm3',
        date: d3,
        matchResult: 'تعادل',
        ourScore: 4,
        oppScore: 4,
        isDemoShowcase: true,
        playerId: 'p_7',
        ownerUid: 'demo_p7',
        playerName: 'كيليان مبابي',
        opponent: 'نسور الميدان',
        goals: 2,
        assists: 1,
        minutes: 40,
        rating: 9,
        confirmedByUids: ['demo_p6'],
        verified: true,
        createdAtMs: nowMs - 9 * 86400000,
      },
      {
        id: 'rep_demo_6',
        matchId: 'm1',
        date: d1,
        matchResult: 'فوز',
        ourScore: 6,
        oppScore: 3,
        isDemoShowcase: true,
        playerId: 'p_1',
        ownerUid: 'demo_captain',
        playerName: 'مانويل نوير',
        opponent: 'نجوم أوروبا',
        goals: 0,
        assists: 1,
        minutes: 50,
        rating: 9,
        confirmedByUids: ['demo_p2', 'demo_p3'],
        verified: true,
        createdAtMs: nowMs - 2 * 86400000,
      },
      {
        id: 'rep_demo_6b',
        matchId: 'm2',
        date: d2,
        matchResult: 'فوز',
        ourScore: 5,
        oppScore: 4,
        isDemoShowcase: true,
        playerId: 'p_1',
        ownerUid: 'demo_captain',
        playerName: 'مانويل نوير',
        opponent: 'رويال يونايتد',
        goals: 0,
        assists: 0,
        minutes: 50,
        rating: 8.5,
        confirmedByUids: ['demo_p2'],
        verified: true,
        createdAtMs: nowMs - 5 * 86400000,
      },
      {
        id: 'rep_demo_6c',
        matchId: 'm3',
        date: d3,
        matchResult: 'تعادل',
        ourScore: 4,
        oppScore: 4,
        isDemoShowcase: true,
        playerId: 'p_1',
        ownerUid: 'demo_captain',
        playerName: 'مانويل نوير',
        opponent: 'نسور الميدان',
        goals: 0,
        assists: 0,
        minutes: 50,
        rating: 8.5,
        confirmedByUids: ['demo_p8'],
        verified: true,
        createdAtMs: nowMs - 9 * 86400000,
      },
      {
        id: 'rep_demo_7',
        matchId: 'm2',
        date: d2,
        matchResult: 'فوز',
        ourScore: 5,
        oppScore: 4,
        isDemoShowcase: true,
        playerId: 'p_2',
        ownerUid: 'demo_p2',
        playerName: 'سيرجيو راموس',
        opponent: 'رويال يونايتد',
        goals: 1,
        assists: 1,
        minutes: 50,
        rating: 9,
        confirmedByUids: ['demo_captain'],
        verified: true,
        createdAtMs: nowMs - 5 * 86400000,
      },
      {
        id: 'rep_demo_8',
        matchId: 'm3',
        date: d3,
        matchResult: 'تعادل',
        ourScore: 4,
        oppScore: 4,
        isDemoShowcase: true,
        playerId: 'p_8',
        ownerUid: 'demo_p8',
        playerName: 'باولو مالديني',
        opponent: 'نسور الميدان',
        goals: 0,
        assists: 1,
        minutes: 50,
        rating: 9,
        confirmedByUids: ['demo_captain'],
        verified: true,
        createdAtMs: nowMs - 9 * 86400000,
      },
    ],
    attendance: players.map((p, idx) => ({
      id: `att_demo_${p.id}`,
      playerId: p.id,
      ownerUid: p.ownerUid,
      playerName: p.name,
      date: upcomingDate,
      type: 'مباراة',
      status: idx < 7 ? 'جاي' : 'محتمل',
    })),
    missionClaims: players
      .filter((p) => p.showcaseXp >= 250)
      .map((p) => ({
        id: `mc_demo_${p.id}`,
        missionId: 'showcase_legend',
        claimantUid: p.id,
        claimantName: p.name,
        xpReward: Math.max(0, p.showcaseXp - 40),
        status: 'verified',
      })),
    pitchSession: {
      teamId: 'main',
      title: 'قمة ميدان ليجندز الأسبوعية (6v6)',
      matchDate: upcomingDate,
      matchTime: '21:00',
      venue: 'استاد ميدان الملكي',
      totalCost: 0,
      currency: 'ريال',
      confirmedCount: 7,
      paidCount: 0,
      paidTotal: 0,
    },
  };
}

declare global {
  interface Window {
    MaydanDemoShowcase?: {
      DEMO_SEED_VERSION: string;
      DEMO_TEAM_NAME_AR: string;
      DEMO_TEAM_NAME_EN: string;
      DEMO_LEGENDS_SQUAD: ReadonlyArray<DemoShowcasePlayer>;
      DEMO_STARTER_SLOTS_122: Record<string, string>;
      isPureLocalDemoSession: typeof isPureLocalDemoSession;
      resolveDemoShowcaseRating: typeof resolveDemoShowcaseRating;
      isLegacyDefaultDemoSeed: typeof isLegacyDefaultDemoSeed;
      buildDemoShowcaseSeedData: typeof buildDemoShowcaseSeedData;
      getDemoPlayerBio: typeof getDemoPlayerBio;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanDemoShowcase = {
    DEMO_SEED_VERSION,
    DEMO_TEAM_NAME_AR,
    DEMO_TEAM_NAME_EN,
    DEMO_LEGENDS_SQUAD,
    DEMO_STARTER_SLOTS_122,
    isPureLocalDemoSession,
    resolveDemoShowcaseRating,
    isLegacyDefaultDemoSeed,
    buildDemoShowcaseSeedData,
    getDemoPlayerBio,
  };
}
