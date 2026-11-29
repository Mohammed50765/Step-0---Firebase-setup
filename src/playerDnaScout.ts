/**
 * MAYDAN 6V6 — PLAYER DNA SCOUTING DRAFT ENGINE
 * Pure, deterministic TypeScript module (zero DOM/Firebase side-effects).
 *
 * Provides:
 * - 8 6v6 Positions (GK, DEF, DM, CM, CAM, LW, RW, ST) with 100% legacy Firestore compatibility
 * - 22 Tactical Roles with distinct 70%/30% OVR weights, duties, traits, and geometric card signatures
 * - 12 Real Tactical Player Archetypes (each with 1 clear weakness & best environment)
 * - MAYDAN Scout Test (9 adaptive scenario questions across 6 question archetypes + anti-inflation engine)
 * - Social & Viral Engines: Guess My DNA, Self vs Team, 6-Axis Head-to-Head, Duo Chemistry
 */

import {
  CREATION_BUDGET,
  STAT6_MIN,
  STAT6_MAX,
  normalizeStats6ToBudget,
  mapStats6ToLegacySkills,
  type Stat6Key,
  type Stats6,
  type PositionRole,
} from './ratingEngine';

export type Position6v6 = 'GK' | 'DEF' | 'DM' | 'CM' | 'CAM' | 'LW' | 'RW' | 'ST';

export type LegacyPosAr = 'حارس مرمى' | 'مدافع' | 'لاعب وسط' | 'جناح' | 'مهاجم';

export type CardGeometrySignature =
  | 'playmaker'
  | 'inverted_winger'
  | 'poacher'
  | 'ball_playing_def'
  | 'anchor'
  | 'goalkeeper';

export interface Position6v6Info {
  code: Position6v6;
  labelAr: string;
  labelEn: string;
  shortDescAr: string;
  legacyPosAr: LegacyPosAr;
  legacyRoleOverride: '' | PositionRole;
  defaultRoleId: string;
}

export const POSITIONS_6V6: Position6v6Info[] = [
  {
    code: 'GK',
    labelAr: 'حارس مرمى',
    labelEn: 'Goalkeeper',
    shortDescAr: 'خط الأمان الأول وبداية البناء الخلفي في 6v6',
    legacyPosAr: 'حارس مرمى',
    legacyRoleOverride: 'GK',
    defaultRoleId: 'gk_shot_stopper',
  },
  {
    code: 'DEF',
    labelAr: 'مدافع',
    labelEn: 'Defender',
    shortDescAr: 'قراءة الهجمة وإغلاق الممرات وكسر خطوط الخصم',
    legacyPosAr: 'مدافع',
    legacyRoleOverride: 'DEF_CB',
    defaultRoleId: 'def_ball_playing',
  },
  {
    code: 'DM',
    labelAr: 'محور ارتكاز',
    labelEn: 'Defensive Midfielder',
    shortDescAr: 'حماية العمق وضبط التحولات والربط من الخلف',
    legacyPosAr: 'لاعب وسط',
    legacyRoleOverride: 'CM',
    defaultRoleId: 'dm_anchor',
  },
  {
    code: 'CM',
    labelAr: 'وسط ميدان',
    labelEn: 'Central Midfielder',
    shortDescAr: 'محرك الإيقاع ذهاباً وإياباً بين الدفاع والهجوم',
    legacyPosAr: 'لاعب وسط',
    legacyRoleOverride: 'CM',
    defaultRoleId: 'cm_box_to_box',
  },
  {
    code: 'CAM',
    labelAr: 'صانع ألعاب',
    labelEn: 'Attacking Midfielder',
    shortDescAr: 'التمركز بين الخطوط وصناعة التمريرة الأخيرة',
    legacyPosAr: 'لاعب وسط',
    legacyRoleOverride: 'CAM_WINGER',
    defaultRoleId: 'cam_free_10',
  },
  {
    code: 'LW',
    labelAr: 'جناح أيسر',
    labelEn: 'Left Winger',
    shortDescAr: 'توسيع الملعب أو الدخول للعمق بالقدم العكسية',
    legacyPosAr: 'جناح',
    legacyRoleOverride: 'CAM_WINGER',
    defaultRoleId: 'wing_inverted',
  },
  {
    code: 'RW',
    labelAr: 'جناح أيمن',
    labelEn: 'Right Winger',
    shortDescAr: 'اختراق الطرف الأيمن وصناعة التفوق العددي 1v1',
    legacyPosAr: 'جناح',
    legacyRoleOverride: 'CAM_WINGER',
    defaultRoleId: 'wing_wide_creator',
  },
  {
    code: 'ST',
    labelAr: 'مهاجم صريح',
    labelEn: 'Striker',
    shortDescAr: 'الإنهاء داخل الصندوق وقيادة الضغط العالي',
    legacyPosAr: 'مهاجم',
    legacyRoleOverride: 'ST',
    defaultRoleId: 'st_poacher',
  },
];

export interface TacticalRoleDef {
  id: string;
  positions: Position6v6[];
  nameEn: string;
  nameAr: string;
  shortAr: string;
  onBallAr: string;
  offBallAr: string;
  defensiveDutiesAr: string;
  coreTraitsAr: string[];
  idealPlayerAr: string;
  primaryStats: Stat6Key[];
  secondaryStats: Stat6Key[];
  weightSummaryAr: string;
  presetStats6: Stats6;
  geometrySignature: CardGeometrySignature;
}

export const TACTICAL_ROLES: TacticalRoleDef[] = [
  // GK (3)
  {
    id: 'gk_shot_stopper',
    positions: ['GK'],
    nameEn: 'Shot Stopper',
    nameAr: 'حارس التصدّي وردّة الفعل',
    shortAr: 'يغلق الزوايا ويتفوّق في التسديدات القريبة داخل 6v6.',
    onBallAr: 'توزيع آمن وسريع لأقرب مدافع أو جناح مفتوح.',
    offBallAr: 'ضبط زاوية المرمى باستمرار مع حركة الكرة.',
    defensiveDutiesAr: 'إنقاذ الانفرادات وتوجيه الخط الخلفي بصوت واضح.',
    coreTraitsAr: ['ردّة فعل خاطفة', 'تمركز زاوي دقيق', 'هدوء تحت التسديد'],
    idealPlayerAr: 'الحارس الذي يمنح فريقه أماناً نفسياً في اللحظات الحرجة.',
    primaryStats: ['DEF', 'PHY'],
    secondaryStats: ['PAS', 'PAC'],
    weightSummaryAr: '70% (تصدّي وتمركز + ردّة فعل) + 30% (توزيع + خروج)',
    presetStats6: { PAC: 50, SHO: 42, PAS: 56, DRI: 46, DEF: 84, PHY: 82 },
    geometrySignature: 'goalkeeper',
  },
  {
    id: 'gk_sweeper_keeper',
    positions: ['GK'],
    nameEn: 'Sweeper Keeper',
    nameAr: 'الحارس الليبرو',
    shortAr: 'يخرج مبكراً لقطع الكرات الطولية خلف الدفاع المتقدم.',
    onBallAr: 'لعب الكرة من لمسة أولى لكسر ضغط المهاجم الأول.',
    offBallAr: 'خطوة متقدمة خارج خط المرمى لتقليص المساحة خلف الدفاع.',
    defensiveDutiesAr: 'إغلاق زوايا الانفراد مبكراً قبل وصول المهاجم للمنطقة.',
    coreTraitsAr: ['توقيت خروج جريء', 'سرعة قراءة العمق', 'ثقة بالقدم'],
    idealPlayerAr: 'الحارس الذي يحب اللعب مع فريق يضغط عالياً.',
    primaryStats: ['DEF', 'PAC', 'PHY'],
    secondaryStats: ['PAS', 'DRI'],
    weightSummaryAr: '70% (تمركز + سرعة خروج + ردّة فعل) + 30% (تمرير + تحكم)',
    presetStats6: { PAC: 66, SHO: 40, PAS: 62, DRI: 50, DEF: 74, PHY: 68 },
    geometrySignature: 'goalkeeper',
  },
  {
    id: 'gk_ball_distributor',
    positions: ['GK'],
    nameEn: 'Ball Distributor',
    nameAr: 'حارس البناء والتوزيع',
    shortAr: 'يحوّل كل تصدٍّ إلى هجمة مرتدة بتمريرات دقيقة.',
    onBallAr: 'تمريرات أرضية حادة تكسر الخط الأول أو رميات طولية سريعة.',
    offBallAr: 'عرض زاوية تمرير خلفية مريحة لمدافعيه تحت الضغط.',
    defensiveDutiesAr: 'تأمين المرمى مع الحفاظ على الاستحواذ بدل التشتيت العشوائي.',
    coreTraitsAr: ['رؤية ملعب كاملة', 'دقة توزيع بالقدم واليد', 'برودة أعصاب'],
    idealPlayerAr: 'الحارس الذي يرى نفسه صانع الهجمة الأولى في الفريق.',
    primaryStats: ['DEF', 'PAS', 'PHY'],
    secondaryStats: ['DRI', 'PAC'],
    weightSummaryAr: '70% (تمركز + توزيع + ردّة فعل) + 30% (تحكم + سرعة)',
    presetStats6: { PAC: 50, SHO: 40, PAS: 74, DRI: 52, DEF: 76, PHY: 68 },
    geometrySignature: 'goalkeeper',
  },

  // DEF (3)
  {
    id: 'def_stopper',
    positions: ['DEF'],
    nameEn: 'Defensive Stopper',
    nameAr: 'المدافع القاطع',
    shortAr: 'يخنق المهاجم قبل الاستدارة ويحسم الالتحامات البدنية.',
    onBallAr: 'تمريرة سريعة وآمنة للمحور دون مخاطرة زائدة.',
    offBallAr: 'تضييق المساحة فور اقتراب الكرة من منطقة الوسط.',
    defensiveDutiesAr: 'الفوز بالثنائيات الأرضية وقطع الكرات قبل دخول الصندوق.',
    coreTraitsAr: ['قوة التحام نظيف', 'انقضاض محسوب', 'شجاعة دفاعية'],
    idealPlayerAr: 'المدافع الذي يفرض هيبته على مهاجم الخصم من الدقيقة الأولى.',
    primaryStats: ['DEF', 'PHY'],
    secondaryStats: ['PAC', 'PAS', 'DRI', 'SHO'],
    weightSummaryAr: '70% (دفاع + التحام بدني) + 30% (سرعة + تمرير + بقية الإحصائيات)',
    presetStats6: { PAC: 60, SHO: 42, PAS: 52, DRI: 46, DEF: 82, PHY: 78 },
    geometrySignature: 'anchor',
  },
  {
    id: 'def_cover',
    positions: ['DEF'],
    nameEn: 'Cover Defender',
    nameAr: 'مدافع التغطية والعمق',
    shortAr: 'يقرأ التمريرات البينية ويغطي ظهر زملائه بهدوء.',
    onBallAr: 'إعادة تدوير الكرة بعقلانية وتغيير جهة اللعب عند الضغط.',
    offBallAr: 'الاحتفاظ بمسافة أمان ذكية لقراءة الكرة الثانية والانطلاقات.',
    defensiveDutiesAr: 'تنظيف الكرات خلف المدافع المتقدم ومنع الانفرادات.',
    coreTraitsAr: ['قراءة مسبقة للخطر', 'سرعة ارتداد', 'تمركز نظيف'],
    idealPlayerAr: 'المدافع الهادئ الذي يوقف الهجمة قبل أن تولد أصلاً.',
    primaryStats: ['DEF', 'PAC', 'PHY'],
    secondaryStats: ['PAS', 'DRI', 'SHO'],
    weightSummaryAr: '70% (دفاع + سرعة تغطية + لياقة) + 30% (تمرير + تحكم + تسديد)',
    presetStats6: { PAC: 70, SHO: 42, PAS: 58, DRI: 48, DEF: 78, PHY: 64 },
    geometrySignature: 'anchor',
  },
  {
    id: 'def_ball_playing',
    positions: ['DEF'],
    nameEn: 'Ball-Playing Defender',
    nameAr: 'المدافع صانع البناء',
    shortAr: 'يكسر ضغط الخصم بتمريرة بينية أو حمل كرة محسوب للأمام.',
    onBallAr: 'جذب ضغط المهاجم ثم تمرير الكرة لخط الوسط الحر.',
    offBallAr: 'التحرك بزاوية مفتوحة لتقديم خيار تمرير دائم للحارس.',
    defensiveDutiesAr: 'الدفاع الذكي بالزاوية مع الحفاظ على هدوء البناء الخلفي.',
    coreTraitsAr: ['تمرير كاسر للخطوط', 'هدوء تحت الضغط', 'وعي مكاني عالٍ'],
    idealPlayerAr: 'المدافع الذي يبدأ هجمات الفريق من الخلف بدقة الجرّاح.',
    primaryStats: ['DEF', 'PAS', 'DRI'],
    secondaryStats: ['PHY', 'PAC', 'SHO'],
    weightSummaryAr: '70% (دفاع + تمرير + هدوء بالكرة) + 30% (لياقة + سرعة + تسديد)',
    presetStats6: { PAC: 56, SHO: 44, PAS: 74, DRI: 62, DEF: 74, PHY: 50 },
    geometrySignature: 'ball_playing_def',
  },

  // DM (3)
  {
    id: 'dm_anchor',
    positions: ['DM'],
    nameEn: 'Anchor',
    nameAr: 'محور الارتكاز الثابت',
    shortAr: 'يحرس قلب الملعب ويمنع المرتدات بتمركز متزن طوال المباراة.',
    onBallAr: 'لعب بسيط من لمستين للحفاظ على توازن الفريق وإيقاعه.',
    offBallAr: 'سدّ الفجوة أمام الدفاع وتوجيه زملاء الوسط لتغطية المساحات.',
    defensiveDutiesAr: 'إبطاء الهجمة المرتدة وقطع خطوط التمرير العمودية.',
    coreTraitsAr: ['انضباط تكتيكي', 'حماية العمق', 'ثبات تحت الفوضى'],
    idealPlayerAr: 'اللاعب الذي يربط الدفاع بالوسط ويجعل الفريق متماسكاً.',
    primaryStats: ['DEF', 'PHY', 'PAS'],
    secondaryStats: ['DRI', 'PAC', 'SHO'],
    weightSummaryAr: '70% (دفاع + لياقة + تمرير) + 30% (تحكم + سرعة + تسديد)',
    presetStats6: { PAC: 54, SHO: 44, PAS: 70, DRI: 54, DEF: 74, PHY: 64 },
    geometrySignature: 'anchor',
  },
  {
    id: 'dm_ball_winner',
    positions: ['DM', 'CM'],
    nameEn: 'Ball Winner',
    nameAr: 'قاطع الكرات والضغط',
    shortAr: 'يطارد حامل الكرة بلا توقف ويستعيد الاستحواذ بسرعة.',
    onBallAr: 'تسليم فوري لصانع اللعب أو إطلاق التحول الهجومي.',
    offBallAr: 'قراءة اللمسة الثقيلة للخصم والانقضاض في اللحظة المثالية.',
    defensiveDutiesAr: 'الضغط العكسي في أول 3 ثوانٍ واسترجاع الكرة الثانية.',
    coreTraitsAr: ['شراسة نظيفة', 'لياقة عالية', 'توقيت افتكاك دقيق'],
    idealPlayerAr: 'اللاعب الذي لا يمنح خصمه ثانية واحدة للتفكير.',
    primaryStats: ['DEF', 'PHY', 'PAC'],
    secondaryStats: ['PAS', 'DRI', 'SHO'],
    weightSummaryAr: '70% (دفاع + لياقة + سرعة ضغط) + 30% (تمرير + مراوغة + تسديد)',
    presetStats6: { PAC: 66, SHO: 44, PAS: 58, DRI: 52, DEF: 72, PHY: 68 },
    geometrySignature: 'anchor',
  },
  {
    id: 'dm_deep_playmaker',
    positions: ['DM', 'CM'],
    nameEn: 'Deep Playmaker',
    nameAr: 'صانع اللعب المتأخر',
    shortAr: 'يدير اللعب من الخلف بتمريرات طويلة وقصيرة تفتح الملعب.',
    onBallAr: 'استلام الكرة بالضغط ثم تدويرها بزوايا غير متوقعة.',
    offBallAr: 'التحرك في الظل الهجومي لطلب الكرة وإعادة بناء الإيقاع.',
    defensiveDutiesAr: 'إغلاق زوايا التمرير الذكية بدل الاندفاع البدني العشوائي.',
    coreTraitsAr: ['رؤية 360 درجة', 'تمريرات كاسرة للضغط', 'توجيه الإيقاع'],
    idealPlayerAr: 'اللاعب الذي يرى الملعب كاملاً من الخلف كرقعة شطرنج.',
    primaryStats: ['PAS', 'DRI', 'DEF'],
    secondaryStats: ['PHY', 'PAC', 'SHO'],
    weightSummaryAr: '70% (تمرير + تحكم + تمركز دفاعي) + 30% (لياقة + سرعة + تسديد)',
    presetStats6: { PAC: 52, SHO: 48, PAS: 80, DRI: 68, DEF: 60, PHY: 52 },
    geometrySignature: 'playmaker',
  },

  // CM (2 distinct + shared)
  {
    id: 'cm_box_to_box',
    positions: ['CM'],
    nameEn: 'Box-to-Box',
    nameAr: 'وسط الصندوق للصندوق',
    shortAr: 'يغطي كامل الملعب، يدافع بعمق ويصل متأخراً للتسديد.',
    onBallAr: 'حمل الكرة لمساحات مفتوحة والربط السريع بالمثلثات.',
    offBallAr: 'انطلاقات متأخرة من الخلف نحو منطقة الجزاء.',
    defensiveDutiesAr: 'العودة السريعة في التحولات ومساندة الظهير أو المحور.',
    coreTraitsAr: ['رئتان لا تتعبان', 'حضور في المنطقتين', 'توازن هجومي دفاعي'],
    idealPlayerAr: 'اللاعب المتكامل الذي يظهر في كل لقطة حاسمة.',
    primaryStats: ['PHY', 'PAS', 'DRI', 'DEF'],
    secondaryStats: ['PAC', 'SHO'],
    weightSummaryAr: '70% (لياقة + تمرير + تحكم + دفاع) + 30% (سرعة + تسديد)',
    presetStats6: { PAC: 60, SHO: 54, PAS: 66, DRI: 60, DEF: 56, PHY: 64 },
    geometrySignature: 'anchor',
  },
  {
    id: 'cm_tempo_controller',
    positions: ['CM', 'DM'],
    nameEn: 'Tempo Controller',
    nameAr: 'ضابط الإيقاع',
    shortAr: 'يحدد متى يهدأ اللعب ومتى ينفجر الهجوم بتمريرة واحدة.',
    onBallAr: 'مقاومة الضغط بلمسات قصيرة وحماية الكرة بذكاء.',
    offBallAr: 'الوقوف دائماً في زاوية تمرير نظيفة (مثلث دائم).',
    defensiveDutiesAr: 'الضغط الذكي لإجبار الخصم على التمرير نحو الطرف المغلق.',
    coreTraitsAr: ['تحكم بالإيقاع', 'قلة فقدان الكرة', 'ذكاء مساحات ضيقة'],
    idealPlayerAr: 'اللاعب الذي يتحكم بنبض المباراة دون أن يركض عبثاً.',
    primaryStats: ['PAS', 'DRI', 'PHY'],
    secondaryStats: ['DEF', 'PAC', 'SHO'],
    weightSummaryAr: '70% (تمرير + تحكم + لياقة) + 30% (دفاع + سرعة + تسديد)',
    presetStats6: { PAC: 54, SHO: 48, PAS: 78, DRI: 72, DEF: 52, PHY: 56 },
    geometrySignature: 'playmaker',
  },

  // CAM (3)
  {
    id: 'cam_free_10',
    positions: ['CAM'],
    nameEn: 'Free #10 Playmaker',
    nameAr: 'صانع الألعاب الحر #10',
    shortAr: 'يتحرك بحرية بين الخطوط لصناعة الفرص الساحرة.',
    onBallAr: 'تمريرات بينية مخادعة، لمسة أولى مفتوحة، وتغيير إيقاع مفاجئ.',
    offBallAr: 'البحث المستمر عن الجيوب الفارغة خلف وسط الخصم.',
    defensiveDutiesAr: 'قصّ زاوية التمرير نحو محور الخصم وبدء الضغط الذكي.',
    coreTraitsAr: ['رؤية حاسمة', 'لمسة أولى ساحرة', 'قرارات غير متوقعة'],
    idealPlayerAr: 'اللاعب المبدع الذي يحوّل نصف فرصة إلى هدف محقق.',
    primaryStats: ['PAS', 'DRI'],
    secondaryStats: ['SHO', 'PAC', 'PHY', 'DEF'],
    weightSummaryAr: '70% (تمرير + مراوغة وتحكم) + 30% (تسديد + سرعة + لياقة + دفاع)',
    presetStats6: { PAC: 58, SHO: 62, PAS: 80, DRI: 76, DEF: 40, PHY: 44 },
    geometrySignature: 'playmaker',
  },
  {
    id: 'cam_advanced_creator',
    positions: ['CAM'],
    nameEn: 'Advanced Creator',
    nameAr: 'المبتكر المتقدم',
    shortAr: 'يجمع بين صناعة اللعب والاختراق الفردي قرب الصندوق.',
    onBallAr: 'مراوغة في المساحة الضيقة تليها تمريرة قاتلة أو تسديدة.',
    offBallAr: 'استغلال أنصاف المساحات (Half-Spaces) لتهديد الدفاع.',
    defensiveDutiesAr: 'الضغط الفوري عند خسارة الكرة في الثلث الأخير.',
    coreTraitsAr: ['إبداع في الثلث الأخير', 'تفوق 1v1', 'تمريرات مفتاحية'],
    idealPlayerAr: 'اللاعب الذي يربك دفاع الخصم بمجرد استلامه الكرة.',
    primaryStats: ['DRI', 'PAS', 'SHO'],
    secondaryStats: ['PAC', 'PHY', 'DEF'],
    weightSummaryAr: '70% (مراوغة + تمرير + تسديد) + 30% (سرعة + لياقة + دفاع)',
    presetStats6: { PAC: 60, SHO: 66, PAS: 74, DRI: 76, DEF: 40, PHY: 44 },
    geometrySignature: 'playmaker',
  },
  {
    id: 'cam_shadow_playmaker',
    positions: ['CAM', 'ST'],
    nameEn: 'Shadow Playmaker',
    nameAr: 'المهاجم الخفي',
    shortAr: 'يتسلّل من الخلف لإنهاء الهجمات بمجرد انشغال الدفاع بالمهاجم.',
    onBallAr: 'لعب جداريات سريعة (1-2) والتسديد المباشر من لمسة واحدة.',
    offBallAr: 'توقيت دخول متأخر في المساحة الفارغة داخل الصندوق.',
    defensiveDutiesAr: 'مراقبة محور الخصم ومنعه من بدء البناء براحة.',
    coreTraitsAr: ['توقيت دخول قاتل', 'حس تهديفي من الوسط', 'ذكاء تحرك'],
    idealPlayerAr: 'اللاعب الذي يجمع ذكاء صانع الألعاب وغريزة الهدّاف.',
    primaryStats: ['SHO', 'DRI', 'PAS'],
    secondaryStats: ['PAC', 'PHY', 'DEF'],
    weightSummaryAr: '70% (تسديد + تحكم + تمرير) + 30% (سرعة + لياقة + دفاع)',
    presetStats6: { PAC: 62, SHO: 74, PAS: 68, DRI: 70, DEF: 40, PHY: 46 },
    geometrySignature: 'poacher',
  },

  // LW / RW (4)
  {
    id: 'wing_inverted',
    positions: ['LW', 'RW'],
    nameEn: 'Inverted Winger',
    nameAr: 'الجناح المقلوب',
    shortAr: 'يدخل من الطرف نحو العمق ليراوغ ويسدد بقدمه القوية.',
    onBallAr: 'انطلاق قطري حاد للداخل وتسديد مقوّس أو تمريرة قطرية.',
    offBallAr: 'سحب المدافع للطرف ثم الانفجار نحو نصف المساحة.',
    defensiveDutiesAr: 'تضييق العمق وإغلاق ممر التمرير القطري للخصم.',
    coreTraitsAr: ['دخول قطري خطير', 'مراوغة 1v1', 'تسديد من الزاوية'],
    idealPlayerAr: 'الجناح الذي يشكل خطراً مباشراً على المرمى في كل استلام.',
    primaryStats: ['DRI', 'SHO', 'PAC'],
    secondaryStats: ['PAS', 'PHY', 'DEF'],
    weightSummaryAr: '70% (مراوغة + تسديد + سرعة) + 30% (تمرير + لياقة + دفاع)',
    presetStats6: { PAC: 74, SHO: 70, PAS: 58, DRI: 74, DEF: 40, PHY: 44 },
    geometrySignature: 'inverted_winger',
  },
  {
    id: 'wing_touchline',
    positions: ['LW', 'RW'],
    nameEn: 'Touchline Winger',
    nameAr: 'جناح الخط السريع',
    shortAr: 'يفتح عرض الملعب لأقصى درجة ويخترق بسرعته على الخط.',
    onBallAr: 'انطلاق مباشر وتمريرة عرضية أرضية سريعة داخل المنطقة.',
    offBallAr: 'الالتصاق بالخط لتفكيك التكتل وخلق مساحة لزملاء العمق.',
    defensiveDutiesAr: 'ملاحقة ظهير الخصم ومنع التفوق العددي على الطرف.',
    coreTraitsAr: ['انطلاقة متفجرة', 'توسيع الملعب', 'عرضيات أرضية حاسمة'],
    idealPlayerAr: 'الجناح الذي يرهق الدفاع بالسرعة والمساحات المفتوحة.',
    primaryStats: ['PAC', 'DRI', 'PAS'],
    secondaryStats: ['SHO', 'PHY', 'DEF'],
    weightSummaryAr: '70% (سرعة + مراوغة + تمرير) + 30% (تسديد + لياقة + دفاع)',
    presetStats6: { PAC: 80, SHO: 56, PAS: 66, DRI: 72, DEF: 40, PHY: 46 },
    geometrySignature: 'inverted_winger',
  },
  {
    id: 'wing_wide_creator',
    positions: ['LW', 'RW'],
    nameEn: 'Wide Creator',
    nameAr: 'صانع اللعب الطرفي',
    shortAr: 'يصنع الفرص من الأطراف برؤية ذكية وتمريرات دقيقة للعمق.',
    onBallAr: 'تهدئة الإيقاع على الطرف ثم إرسال تمريرة تكسر خط الدفاع.',
    offBallAr: 'التحرك بين الخط ونصف المساحة لخلق مثلثات تمرير مستمرة.',
    defensiveDutiesAr: 'العودة الذكية لإغلاق ممرات التمرير الوسطية.',
    coreTraitsAr: ['صناعة فرص من الطرف', 'لمسة مرنة', 'رؤية قطرية'],
    idealPlayerAr: 'الجناح الذي يصنع أهدافاً أكثر مما يراوغ استعراضياً.',
    primaryStats: ['PAS', 'DRI'],
    secondaryStats: ['PAC', 'SHO', 'PHY', 'DEF'],
    weightSummaryAr: '70% (تمرير + تحكم ومراوغة) + 30% (سرعة + تسديد + لياقة + دفاع)',
    presetStats6: { PAC: 64, SHO: 56, PAS: 78, DRI: 74, DEF: 42, PHY: 46 },
    geometrySignature: 'playmaker',
  },
  {
    id: 'wing_pressing',
    positions: ['LW', 'RW'],
    nameEn: 'Pressing Winger',
    nameAr: 'الجناح الضاغط',
    shortAr: 'يحاصر دفاع الخصم من الطرف ويحوّل قطع الكرة لهدف سريع.',
    onBallAr: 'لعب مباشر وسريع نحو المرمى بعد افتكاك الكرة.',
    offBallAr: 'إغلاق زاوية التمرير للطرف وإجبار المدافع على الخطأ.',
    defensiveDutiesAr: 'التزام عالٍ بالضغط العكسي والارتداد الدفاعي الفوري.',
    coreTraitsAr: ['طاقة ضغط عالية', 'استغلال أخطاء الدفاع', 'التزام جماعي'],
    idealPlayerAr: 'الجناح الذي يقلب المباراة بجهده وذكاء ضغطه.',
    primaryStats: ['PAC', 'PHY', 'DRI'],
    secondaryStats: ['DEF', 'SHO', 'PAS'],
    weightSummaryAr: '70% (سرعة + لياقة + مراوغة) + 30% (دفاع + تسديد + تمرير)',
    presetStats6: { PAC: 74, SHO: 58, PAS: 58, DRI: 64, DEF: 48, PHY: 58 },
    geometrySignature: 'inverted_winger',
  },

  // ST (5)
  {
    id: 'st_poacher',
    positions: ['ST'],
    nameEn: 'Poacher',
    nameAr: 'قنّاص الصندوق',
    shortAr: 'يعيش داخل منطقة الجزاء وينهي الهجمات بلمسة واحدة قاتلة.',
    onBallAr: 'تسديد فوري من أقل زاوية متاحة دون إضاعة الوقت.',
    offBallAr: 'حركات خداع قصيرة للهروب من رقابة المدافع في الزاوية العمياء.',
    defensiveDutiesAr: 'قطع التمريرة بين المدافعين ومنع التدوير المريح.',
    coreTraitsAr: ['غريزة تهديفية', 'لمسة أولى حاسمة', 'تحرك داخل الصندوق'],
    idealPlayerAr: 'المهاجم الذي يحتاج لمسة واحدة ليغيّر نتيجة المباراة.',
    primaryStats: ['SHO', 'PAC', 'DRI'],
    secondaryStats: ['PHY', 'PAS', 'DEF'],
    weightSummaryAr: '70% (تسديد + سرعة + تحكم) + 30% (لياقة + تمرير + دفاع)',
    presetStats6: { PAC: 72, SHO: 82, PAS: 48, DRI: 66, DEF: 40, PHY: 52 },
    geometrySignature: 'poacher',
  },
  {
    id: 'st_false_9',
    positions: ['ST'],
    nameEn: 'False 9',
    nameAr: 'المهاجم الوهمي',
    shortAr: 'يهبط لخط الوسط لسحب المدافع وفتح الممر لانطلاق الأجنحة.',
    onBallAr: 'استلام وظهره للمرمى ثم استدارة وتمريرة بينية للطرف المنطلق.',
    offBallAr: 'التحرّر من قلب الدفاع وخلق تفوق عددي في الوسط.',
    defensiveDutiesAr: 'مضايقة محور الخصم فور فقدان الكرة.',
    coreTraitsAr: ['ذكاء ربط', 'سحب المدافعين', 'صناعة لعب من الهجوم'],
    idealPlayerAr: 'المهاجم الذكي الذي يصنع المساحات لفريقه بأكمله.',
    primaryStats: ['PAS', 'DRI', 'SHO'],
    secondaryStats: ['PAC', 'PHY', 'DEF'],
    weightSummaryAr: '70% (تمرير + تحكم ومراوغة + تسديد) + 30% (سرعة + لياقة + دفاع)',
    presetStats6: { PAC: 60, SHO: 68, PAS: 74, DRI: 74, DEF: 40, PHY: 44 },
    geometrySignature: 'playmaker',
  },
  {
    id: 'st_mobile_forward',
    positions: ['ST'],
    nameEn: 'Mobile Forward',
    nameAr: 'المهاجم المتحرك',
    shortAr: 'ينطلق باستمرار خلف الخطوط ويميل للأطراف لإرباك الرقابة.',
    onBallAr: 'اختراق بالسرعة في المساحات المفتوحة وإنهاء بثقة.',
    offBallAr: 'جريات قطرية مستمرة بين المدافع والظهير.',
    defensiveDutiesAr: 'الضغط المتواصل على حامل الكرة لإغلاق العمق.',
    coreTraitsAr: ['انطلاقات خلف الدفاع', 'مرونة حركة', 'خطورة في المرتدات'],
    idealPlayerAr: 'المهاجم الذي لا يستطيع أي مدافع الإمساك به طوال المباراة.',
    primaryStats: ['PAC', 'SHO', 'DRI'],
    secondaryStats: ['PHY', 'PAS', 'DEF'],
    weightSummaryAr: '70% (سرعة + تسديد + مراوغة) + 30% (لياقة + تمرير + دفاع)',
    presetStats6: { PAC: 78, SHO: 74, PAS: 52, DRI: 68, DEF: 40, PHY: 48 },
    geometrySignature: 'poacher',
  },
  {
    id: 'st_pressing_forward',
    positions: ['ST'],
    nameEn: 'Pressing Forward',
    nameAr: 'المهاجم الضاغط',
    shortAr: 'أول مدافع في الفريق — يصنع الفرص من ضغطه العالي.',
    onBallAr: 'لعب عمودي سريع وتسديد حاسم فور خطف الكرة.',
    offBallAr: 'توجيه ضغط الفريق عبر إغلاق زاوية التمرير الأخطر.',
    defensiveDutiesAr: 'إرباك الحارس والمدافعين ومنع البناء الهادئ من الخلف.',
    coreTraitsAr: ['شراسة ضغط عالٍ', 'لياقة هجومية', 'عقلية جماعية'],
    idealPlayerAr: 'المهاجم الذي يقاتل على كل كرة حتى صافرة النهاية.',
    primaryStats: ['PHY', 'SHO', 'PAC'],
    secondaryStats: ['DEF', 'DRI', 'PAS'],
    weightSummaryAr: '70% (لياقة + تسديد + سرعة) + 30% (دفاع + تحكم + تمرير)',
    presetStats6: { PAC: 70, SHO: 72, PAS: 50, DRI: 58, DEF: 46, PHY: 64 },
    geometrySignature: 'poacher',
  },
  {
    id: 'st_linkup_striker',
    positions: ['ST'],
    nameEn: 'Link-Up Striker',
    nameAr: 'مهاجم المحطة والربط',
    shortAr: 'يثبّت الكرة تحت الضغط ويهيّئها للقادمين من الخلف.',
    onBallAr: 'حماية الكرة بالجسم ثم تمريرة حائطية (Wall Pass) مثالية.',
    offBallAr: 'تثبيت قلب الدفاع وخلق نقطة ارتكاز هجومية لفريقه.',
    defensiveDutiesAr: 'الفوز بالكرات المشتركة الأولى بعد التشتيت.',
    coreTraitsAr: ['تثبيت الكرة تحت الضغط', 'لعب جداري متقن', 'حضور بدني'],
    idealPlayerAr: 'المهاجم الذي يرفع مستوى كل من يلعب حوله.',
    primaryStats: ['PHY', 'SHO', 'PAS'],
    secondaryStats: ['DRI', 'PAC', 'DEF'],
    weightSummaryAr: '70% (بدنية وتثبيت + تسديد + تمرير ربط) + 30% (تحكم + سرعة + دفاع)',
    presetStats6: { PAC: 56, SHO: 74, PAS: 64, DRI: 60, DEF: 40, PHY: 66 },
    geometrySignature: 'poacher',
  },
];

// ---------------------------------------------------------------------------
// 12 REAL TACTICAL PLAYER ARCHETYPES
// ---------------------------------------------------------------------------
export interface PlayerArchetypeDef {
  id: string;
  titleEn: string;
  titleAr: string;
  emoji: string;
  tacticalDefAr: string;
  signatureTraitsAr: string[];
  onBallAr: string;
  offBallAr: string;
  weaknessAr: string;
  bestEnvironmentAr: string;
  tacticalSignatureAr: string;
}

export const PLAYER_ARCHETYPES_12: PlayerArchetypeDef[] = [
  {
    id: 'space_breaker',
    titleEn: 'THE SPACE BREAKER',
    titleAr: 'كاسر المساحات',
    emoji: '⚡',
    tacticalDefAr: 'لاعب يفكك الدفاعات المتكتلة بانطلاقة حادة أو اختراق قطري مفاجئ يكسر التنظيم.',
    signatureTraitsAr: ['انفجار في المساحة المفتوحة', 'اختراق 1v1 حاسم', 'توقيت انطلاق خلف الظهر'],
    onBallAr: 'يهاجم القدم الثابتة للمدافع ويسرّع الإيقاع فور وجود فجوة.',
    offBallAr: 'يقرأ لحظة رفع رأس صانع اللعب لينطلق قبل المدافع بخطوة.',
    weaknessAr: 'ينخفض تأثيره قليلاً أمام التكتل العميق جداً إذا غابت المساحة خلف الدفاع.',
    bestEnvironmentAr: 'فرق التحولات السريعة أو اللعب إلى جانب صانع ألعاب يجيد التمريرات البينية.',
    tacticalSignatureAr: 'اختراق قطري حاد وكسر خطوط',
  },
  {
    id: 'orbit_free_10',
    titleEn: 'THE ORBIT — Free #10',
    titleAr: 'المدار الحر #10',
    emoji: '🪐',
    tacticalDefAr: 'العقل الإبداعي الذي يدور في الجيوب الفارغة بين الخطوط ويجعل الكرة تصل لأخطر زميل.',
    signatureTraitsAr: ['استلام مفتوح بين الخطوط', 'تمريرة قبل الأخيرة والحاسمة', 'رؤية محيطية'],
    onBallAr: 'يدير اللعب بلمسات غير متوقعة ويجذب مدافعين قبل تحرير الزميل.',
    offBallAr: 'يتحرك في الظل خلف محور الخصم ليصبح دائماً بلا رقابة.',
    weaknessAr: 'يحتاج لتغطية دفاعية خلفه عند فقدان الكرة في الثلث الهجومي.',
    bestEnvironmentAr: 'فريق يملك محور ارتكاز منضبط ومهاجمين يتحركون في المساحة.',
    tacticalSignatureAr: 'تمركز حر بين الخطوط وصناعة حاسمة',
  },
  {
    id: 'blindside_ghost',
    titleEn: 'THE BLINDSIDE GHOST',
    titleAr: 'شبح الزاوية العمياء',
    emoji: '👻',
    tacticalDefAr: 'يتسلّل بصمت خلف كتف المدافع ويظهر في اللحظة الحاسمة داخل المنطقة دون إنذار.',
    signatureTraitsAr: ['تسلّل من النقطة العمياء', 'هدوء أمام المرمى', 'ذكاء تحرك بدون كرة'],
    onBallAr: 'لا يحتاج أكثر من لمستين لإنهاء الهجمة أو توجيهها للمرمى.',
    offBallAr: 'يختفي عن مجال رؤية المدافع ثم يقطع فجأة نحو القائم البعيد.',
    weaknessAr: 'مساهمته في بناء اللعب الطويل محدودة مقارنة بفاعليته في اللمسة الأخيرة.',
    bestEnvironmentAr: 'فريق يجيد العرضيات الأرضية والكرات القطرية للطرف البعيد.',
    tacticalSignatureAr: 'تسلّل صامت وإنهاء من الزاوية العمياء',
  },
  {
    id: 'tempo_architect',
    titleEn: 'THE TEMPO ARCHITECT',
    titleAr: 'مهندس الإيقاع',
    emoji: '🎼',
    tacticalDefAr: 'يتحكم بسرعة المباراة بالكامل: يبطّئها حين يضغط الخصم ويسرّعها حين ينفتح الممر.',
    signatureTraitsAr: ['دقة تمرير عالية', 'قراءة مسبقة لخطوتين', 'تقليل أخطاء الفريق'],
    onBallAr: 'يمرر بزاوية تمنح زميله ثانية إضافية ويوجه الهجمة نحو الجهة الأضعف.',
    offBallAr: 'يتمركز دائماً في قلب مثلثات التمرير لضمان استمرار الاستحواذ.',
    weaknessAr: 'يميل أحياناً للأمان الزائد حين تتطلب اللحظة مخاطرة هجومية مباشرة.',
    bestEnvironmentAr: 'فريق يعتمد على الاستحواذ القصير والتناوب السلس في 6v6.',
    tacticalSignatureAr: 'ضبط نبض اللعب وكسر الضغط بالتمرير',
  },
  {
    id: 'press_resistant',
    titleEn: 'THE PRESS RESISTANT',
    titleAr: 'مقاوم الضغط',
    emoji: '🧲',
    tacticalDefAr: 'يستلم الكرة والخصم على ظهره، يحميها بذكاء، ويخرج من أصعب الزوايا بأناقة.',
    signatureTraitsAr: ['استلام تحت ضغط مزدوج', 'تغيير اتجاه بجسد مرن', 'احتفاظ نادر بالكرة'],
    onBallAr: 'يحوّل ضغط الخصم ضده عبر دوران خاطف يفتح المساحة خلف الضاغط.',
    offBallAr: 'لا يهرب من الكرة أبداً — يطلبها حتى في أضيق بقعة من الملعب.',
    weaknessAr: 'قد يحتفظ بالكرة نصف ثانية إضافية حين يكون التمرير من لمسة واحدة أسرع.',
    bestEnvironmentAr: 'مباريات الضغط العالي والمساحات الضيقة في ملاعب السداسي.',
    tacticalSignatureAr: 'ترويض تحت الضغط وخروج من المساحات الضيقة',
  },
  {
    id: 'chaos_creator',
    titleEn: 'THE CHAOS CREATOR',
    titleAr: 'صانع الفوضى المحسوبة',
    emoji: '🔥',
    tacticalDefAr: 'يكسر النمط المتوقع بالمراوغة الجريئة والتسديدات المفاجئة ليجبر الدفاع على الارتباك.',
    signatureTraitsAr: ['مبادرة فردية جريئة', 'تغيير اتجاه مفاجئ', 'كسر التكتل المغلق'],
    onBallAr: 'يجبر مدافعين على الخروج من مراكزهم، فتفتح المساحات لبقية الفريق.',
    offBallAr: 'يطلب الكرة في المواجهات الفردية المعزولة على الطرف أو نصف المساحة.',
    weaknessAr: 'ارتفاع معدل المخاطرة قد يؤدي أحياناً لفقدان كرة يتطلب ارتداداً فورياً.',
    bestEnvironmentAr: 'فريق منظم دفاعياً يمنحه حرية الإبداع في الثلث الأخير.',
    tacticalSignatureAr: 'كسر الجمود بالمراوغة والقرار الجريء',
  },
  {
    id: 'third_man_threader',
    titleEn: 'THE THIRD-MAN THREADER',
    titleAr: 'خيط الرجل الثالث',
    emoji: '🧵',
    tacticalDefAr: 'يربط اللعب بمثلثات ذكية ويمرر للرجل الثالث المنطلق في الوقت الذي ينظر فيه الدفاع للكرة.',
    signatureTraitsAr: ['وعي بالرجل الثالث', 'لعب جداري من لمسة', 'تمريرات بينية ناعمة'],
    onBallAr: 'يمرر لزميل يهيّئ لثالث، أو يجد الممر الضيق بين مدافعين.',
    offBallAr: 'يتحرك باستمرار لإكمال المثلث الهجومي وتسهيل الخروج من الضغط.',
    weaknessAr: 'تتراجع خطورته إذا لم يتحرك زملاؤه بدون كرة لفتح زوايا التمرير.',
    bestEnvironmentAr: 'فريق جماعي سريع التناقل يعتمد على التحركات المنسقة.',
    tacticalSignatureAr: 'تمريرات المثلثات وكشف الرجل الثالث',
  },
  {
    id: 'silent_anchor',
    titleEn: 'THE SILENT ANCHOR',
    titleAr: 'المرساة الصامتة',
    emoji: '⚓',
    tacticalDefAr: 'البطل غير المرئي الذي يمنع المرتدات قبل بدايتها ويحفظ توازن الفريق بأكمله.',
    signatureTraitsAr: ['تمركز وقائي ذكي', 'قطع الممرات العمودية', 'توازن نفسي وتكتيكي'],
    onBallAr: 'تمريرة نظيفة وآمنة تحافظ على إيقاع الفريق وتمنع الفوضى.',
    offBallAr: 'يراقب أخطر مساحات التحوّل بينما يتقدم زملاؤه للهجوم.',
    weaknessAr: 'نادراً ما يتصدر أرقام التهديف المباشر بسبب التزامه بحماية العمق.',
    bestEnvironmentAr: 'أي فريق هجومي يبحث عن أمان تكتيكي يمنع الأهداف السهلة.',
    tacticalSignatureAr: 'تأمين العمق وإخماد المرتدات مبكراً',
  },
  {
    id: 'last_man_reader',
    titleEn: 'THE LAST-MAN READER',
    titleAr: 'قارئ الخط الأخير',
    emoji: '🛡️',
    tacticalDefAr: 'مدافع استباقي يقرأ قرار المهاجم قبل أن ينفّذه، ويقطع الكرة بأناقة وبدون أخطاء.',
    signatureTraitsAr: ['استباق مسار التمرير', 'هدوء في الانفرادات', 'قيادة خط الدفاع'],
    onBallAr: 'بعد الاستخلاص، يرفع رأسه فوراً لإطلاق هجمة منظمة.',
    offBallAr: 'يضبط خط التسلل والتغطية القطرية ويوجه زملاءه بصوت حاسم.',
    weaknessAr: 'قد يواجه صعوبة ضد مهاجمين يعتمدون على سرعة خام متواصلة في مساحات شاسعة.',
    bestEnvironmentAr: 'دفاع منظم يقدّر القراءة الذكية والبناء النظيف من الخلف.',
    tacticalSignatureAr: 'قراءة استباقية وقيادة الخط الخلفي',
  },
  {
    id: 'box_predator',
    titleEn: 'THE BOX PREDATOR',
    titleAr: 'مفترس الصندوق',
    emoji: '🎯',
    tacticalDefAr: 'هدّاف بارد الأعصاب يحوّل أنصاف الفرص والكرات المرتدة إلى أهداف مؤكدة.',
    signatureTraitsAr: ['إنهاء من لمسة واحدة', 'حس الكرة الثانية', 'ثقة عالية أمام المرمى'],
    onBallAr: 'تسديدة مركزة وقوية في الزاوية الصعبة بأقل عدد لمسات.',
    offBallAr: 'يفصل نفسه عن المدافع بخطوة صغيرة خاطفة داخل المنطقة.',
    weaknessAr: 'يميل للبقاء قريباً من المرمى فتقل مساهمته في الاسترجاع الدفاعي العميق.',
    bestEnvironmentAr: 'فريق يخلق فرصاً كثيرة ويحتاج لقنّاص يترجمها لأهداف.',
    tacticalSignatureAr: 'غريزة تهديف وإنهاء قاتل بالصندوق',
  },
  {
    id: 'linkup_engine',
    titleEn: 'THE LINK-UP ENGINE',
    titleAr: 'محرك الربط',
    emoji: '⚙️',
    tacticalDefAr: 'نقطة التقاء الفريق: يستلم تحت الضغط، يربط الخطوط، ويدفع الهجمة للأمام بلا توقف.',
    signatureTraitsAr: ['لعب جداري متقن', 'حماية الكرة تحت الضغط', 'طاقة عالية في التحولات'],
    onBallAr: 'يهيّئ الكرة بلمسة ذكية لزملائه القادمين ويواصل الجري لفتح خيار جديد.',
    offBallAr: 'يملأ الفجوة بين الوسط والهجوم ويساند الضغط العكسي فوراً.',
    weaknessAr: 'انشغاله المستمر بالربط قد يقلل أحياناً من وجوده كمنهٍ أخير داخل المنطقة.',
    bestEnvironmentAr: 'تشكيلات 6v6 المرنة مثل 2-2-1 و1-3-1 المعتمدة على التناوب.',
    tacticalSignatureAr: 'ربط الخطوط واللعب الجداري المتواصل',
  },
  {
    id: 'sweeper_instinct',
    titleEn: 'THE SWEEPER INSTINCT',
    titleAr: 'غريزة الحارس الليبرو',
    emoji: '🦅',
    tacticalDefAr: 'حارس عصري يجمع بين التصدّي الحاسم، الخروج المبكر لقطع العمق، وبناء اللعب بالقدم.',
    signatureTraitsAr: ['قراءة الكرات خلف الدفاع', 'تصدّي زوايا قريبة', 'توزيع يبدأ المرتدة'],
    onBallAr: 'يكسر ضغط المهاجم الأول بتمريرة دقيقة ويحوّل الدفاع لهجوم.',
    offBallAr: 'يتمركز بوعي عالٍ لتقليص زاوية المرمى وتوجيه زملائه.',
    weaknessAr: 'الخروج الجريء يتطلب توقيتاً مثالياً لتجنب الكرات الساقطة من بعيد.',
    bestEnvironmentAr: 'فريق يلعب بدفاع متقدم ويحتاج حارساً يشارك في البناء.',
    tacticalSignatureAr: 'تصدّي حاسم وبناء هجمات من المرمى',
  },
];

// ---------------------------------------------------------------------------
// SCOUT TEST QUESTIONS (6 ARCHETYPES + ADAPTIVE POSITION QUESTION)
// ---------------------------------------------------------------------------
export type ScoutQuestionType =
  | 'freeze_frame'
  | 'pick_your_poison'
  | 'off_ball'
  | 'transition'
  | 'ego_trap'
  | 'tactical_prediction'
  | 'ego_followup'
  | 'physical_honesty'
  | 'position_signature';

export interface ScoutDecisionDelta {
  vision?: number;
  composure?: number;
  tempo?: number;
  offBall?: number;
  transitionDef?: number;
  directness?: number;
  teamFirst?: number;
  boldness?: number;
  // Physical honesty ONLY modifies physical baseline — tactical options NEVER inflate physical stats!
  physPac?: number;
  physSho?: number;
  physPhy?: number;
  egoClaim?: number; // tracked for consistency check
  playStyleHint?: string;
}

export interface ScoutOption {
  id: string;
  labelAr: string;
  subAr: string;
  delta: ScoutDecisionDelta;
}

export interface ScoutQuestion {
  id: string;
  type: ScoutQuestionType;
  typeBadgeAr: string;
  typeBadgeEn: string;
  promptAr: string;
  contextAr: string;
  options: ScoutOption[];
}

export interface ScoutAnswersMap {
  [questionId: string]: string; // optionId
}

export interface ScoutEvaluationResult {
  position6v6: Position6v6;
  secondaryPos6v6: Position6v6 | '';
  tacticalRoleId: string;
  tacticalRole: TacticalRoleDef;
  legacyPosAr: LegacyPosAr;
  legacyRoleOverride: '' | PositionRole;
  primaryArchetype: PlayerArchetypeDef;
  playStyleIds: string[];
  weaknessAr: string;
  tacticalSignatureAr: string;
  gkTraitsAr: string[];
  draftedStats6: Stats6;
  mappedLegacySkills10: Record<string, number>;
  roleWeightedOvr: number;
  decisionAxes: {
    vision: number;
    composure: number;
    tempo: number;
    offBall: number;
    transitionDef: number;
    directness: number;
    teamFirst: number;
    boldness: number;
  };
  consistencyScore: number; // 0..100
  consistencyNoteAr: string;
  completedAt: string;
}

// Helper lookups
export function getPosition6v6Info(pos?: string | null): Position6v6Info {
  const clean = String(pos || '').trim().toUpperCase();
  const found = POSITIONS_6V6.find((p) => p.code === clean);
  return found || POSITIONS_6V6.find((p) => p.code === 'CM')!;
}

export function legacyPosToPosition6v6(
  primaryPos?: string | null,
  roleOverride?: string | null
): Position6v6 {
  const ro = String(roleOverride || '').trim().toUpperCase();
  const p = String(primaryPos || '').trim();
  if (p === 'حارس مرمى' || ro === 'GK') return 'GK';
  if (p === 'مدافع' || ro === 'DEF_CB') return 'DEF';
  if (p === 'مهاجم' || ro === 'ST') return 'ST';
  if (p === 'جناح') return 'LW';
  if (p === 'لاعب وسط') {
    if (ro === 'CAM_WINGER') return 'CAM';
    return 'CM';
  }
  const upper = p.toUpperCase() as Position6v6;
  if (POSITIONS_6V6.some((x) => x.code === upper)) return upper;
  return 'CM';
}

export function position6v6ToLegacy(pos6v6: Position6v6): {
  primaryPos: LegacyPosAr;
  roleOverride: '' | PositionRole;
} {
  const info = getPosition6v6Info(pos6v6);
  return {
    primaryPos: info.legacyPosAr,
    roleOverride: info.legacyRoleOverride,
  };
}

export function getRolesForPosition(pos6v6: Position6v6): TacticalRoleDef[] {
  return TACTICAL_ROLES.filter((r) => r.positions.includes(pos6v6));
}

export function getTacticalRoleById(roleId?: string | null): TacticalRoleDef | null {
  if (!roleId) return null;
  return TACTICAL_ROLES.find((r) => r.id === roleId) || null;
}

export function getArchetypeById(id?: string | null): PlayerArchetypeDef | null {
  if (!id) return null;
  return PLAYER_ARCHETYPES_12.find((a) => a.id === id) || null;
}

/**
 * Compute position-weighted OVR refined by Tactical Role (exact 70% primary / 30% secondary).
 */
export function computeRoleWeightedOvr(stats6: Stats6, tacticalRoleId: string): number {
  const role = getTacticalRoleById(tacticalRoleId);
  if (!role) return 60;
  const pAvg =
    role.primaryStats.reduce((s, k) => s + Number(stats6[k] || 60), 0) /
    Math.max(1, role.primaryStats.length);
  const sAvg =
    role.secondaryStats.reduce((s, k) => s + Number(stats6[k] || 60), 0) /
    Math.max(1, role.secondaryStats.length);
  return Math.max(40, Math.min(99, Math.round(pAvg * 0.7 + sAvg * 0.3)));
}

/**
 * Build 9 adaptive interactive Scout Test questions tailored to Position & Tactical Role.
 */
export function buildScoutQuestionsForProfile(
  pos6v6: Position6v6,
  tacticalRoleId?: string | null
): ScoutQuestion[] {
  const role = getTacticalRoleById(tacticalRoleId) || getRolesForPosition(pos6v6)[0] || TACTICAL_ROLES[0];

  const baseQuestions: ScoutQuestion[] = [
    // 1. Freeze Frame
    {
      id: 'q_freeze_frame',
      type: 'freeze_frame',
      typeBadgeAr: 'لقطة مجمّدة',
      typeBadgeEn: 'FREEZE FRAME',
      promptAr: 'الدقيقة الأخيرة والنتيجة متعادلة — استلمت الكرة في الثلث الأوسط والخصم يضغط عليك بلاعبين، وزميلك الجناح يبدأ الانطلاق:',
      contextAr: 'لا توجد إجابة واحدة صحيحة — اختر القرار الذي يشبه غريزتك الحقيقية في الملعب.',
      options: [
        {
          id: 'ff_thread',
          labelAr: 'تمريرة بينية فورية من لمسة واحدة للطرف المنطلق',
          subAr: 'مخاطرة عالية بدقة التمرير مقابل انفراد محتمل',
          delta: { vision: 16, directness: 12, teamFirst: 8, playStyleHint: 'throughball' },
        },
        {
          id: 'ff_shield',
          labelAr: 'أحمي الكرة بجسدي، أدور بالزاوية المغلقة وأسحب الضغط ثم أمرّر للمساحة الفارغة',
          subAr: 'تحكم هادئ تحت الضغط وكسب ثانية إضافية للفريق',
          delta: { composure: 16, tempo: 12, boldness: 6, playStyleHint: 'tiki' },
        },
        {
          id: 'ff_drive',
          labelAr: 'أكسر أول لاعب بلمسة سريعة للأمام وأصنع تفوقاً عددياً بنفسي',
          subAr: 'مبادرة فردية مباشرة تفتح الملعب إن نجحت',
          delta: { boldness: 16, directness: 14, playStyleHint: 'trickster' },
        },
        {
          id: 'ff_reset',
          labelAr: 'أعيدها بلمسة آمنة للخلف لإعادة تدوير الكرة وسحب الخصم عن مرماه',
          subAr: 'تأمين الاستحواذ ومنع مرتدة قاتلة في الدقيقة الأخيرة',
          delta: { tempo: 16, composure: 10, transitionDef: 8, teamFirst: 10 },
        },
      ],
    },

    // 2. Pick Your Poison (Real Trade-Off)
    {
      id: 'q_pick_poison',
      type: 'pick_your_poison',
      typeBadgeAr: 'اختر التضحية',
      typeBadgeEn: 'PICK YOUR POISON',
      promptAr: 'في مباراة 6v6 سريعة ومفتوحة، أي تنازل تكتيكي تقبله في أسلوب لعبك؟',
      contextAr: 'كل ميزة في كرة القدم لها ثمن — اختر الهوية التي تمثلك فعلاً.',
      options: [
        {
          id: 'pp_control',
          labelAr: 'أقلل المخاطرة الهجومية مقابل ألا أخسر الكرة في مناطق خطرة أبداً',
          subAr: 'انضباط وتوازن على حساب الأرقام الفردية البراقة',
          delta: { tempo: 14, composure: 12, transitionDef: 10, teamFirst: 8 },
        },
        {
          id: 'pp_impact',
          labelAr: 'أغامر بالتمريرات الصعبة والمراوغات حتى لو فشلت بعض المحاولات',
          subAr: 'تأثير حاسم يقلب المباراة مقابل مخاطرة أعلى',
          delta: { boldness: 14, vision: 10, directness: 12 },
        },
        {
          id: 'pp_workrate',
          labelAr: 'أستهلك طاقتي في التغطية والضغط حتى لو قلّت لمساتي الاستعراضية للكرة',
          subAr: 'تضحية جماعية ترفع أداء كل الفريق',
          delta: { transitionDef: 16, teamFirst: 14, offBall: 8, playStyleHint: 'engine' },
        },
        {
          id: 'pp_clinical',
          labelAr: 'أوفّر طاقتي للحظات الحاسمة في الثلث الأخير لأكون أكثر دقة عند الحسم',
          subAr: 'تركيز كامل على اللقطات القاتلة أمام المرمى',
          delta: { directness: 16, offBall: 12, boldness: 6, playStyleHint: 'finesse' },
        },
      ],
    },

    // 3. Off-Ball Intelligence
    {
      id: 'q_off_ball',
      type: 'off_ball',
      typeBadgeAr: 'ذكاء بدون كرة',
      typeBadgeEn: 'OFF-BALL IQ',
      promptAr: 'زميلك يملك الكرة وتحت رقابة لصيقة، وأنت على بُعد 10 أمتار — ماذا تفعل أولاً؟',
      contextAr: '80% من المباراة تلعبها بدون كرة؛ تحركك يكشف حمضك الكروي.',
      options: [
        {
          id: 'ob_pocket',
          labelAr: 'أتحرك ببطء خلف كتف الخصم إلى الجيب الفارغ بين خط الوسط والدفاع',
          subAr: 'فتح زاوية تمرير عمودية تكسر خطاً كاملاً',
          delta: { offBall: 16, vision: 12, composure: 8 },
        },
        {
          id: 'ob_blindside',
          labelAr: 'أقوم بخطوة تمويه للداخل ثم أنطلق في الزاوية العمياء خلف المدافع',
          subAr: 'استغلال انشغال المدافع بحامل الكرة',
          delta: { offBall: 16, directness: 14, boldness: 6 },
        },
        {
          id: 'ob_triangle',
          labelAr: 'أقترب بزاوية جانبية قريبة لتكوين مثلث تمرير سهل وسريع (لعب الرجل الثالث)',
          subAr: 'مساندة فورية وتخفيف الضغط على الزميل',
          delta: { teamFirst: 14, tempo: 12, vision: 10, playStyleHint: 'tiki' },
        },
        {
          id: 'ob_balance',
          labelAr: 'أراقب أقرب لاعب خصم متحفّز للمرتدة وأؤمّن التوازن الخلفي أولاً',
          subAr: 'قراءة استباقية للخطر قبل حدوثه',
          delta: { transitionDef: 16, composure: 10, teamFirst: 10, playStyleHint: 'wall' },
        },
      ],
    },

    // 4. Transition Reaction
    {
      id: 'q_transition',
      type: 'transition',
      typeBadgeAr: 'لحظة التحوّل',
      typeBadgeEn: 'TRANSITION REACTION',
      promptAr: 'فقد فريقك الكرة للتو في منتصف الملعب — ما رد فعلك في أول ثانيتين؟',
      contextAr: 'في السداسي 6v6، التحوّل في أول 3 ثوانٍ يصنع نصف الأهداف.',
      options: [
        {
          id: 'tr_counterpress',
          labelAr: 'ضغط عكسي فوري على حامل الكرة لإجباره على الخطأ قبل رفع رأسه',
          subAr: 'خنق المرتدة في مهدها',
          delta: { transitionDef: 16, boldness: 8, teamFirst: 10, playStyleHint: 'engine' },
        },
        {
          id: 'tr_cut_lane',
          labelAr: 'أغلق ممر التمرير العمودي نحو أخطر مهاجم لديهم وأؤخّر الهجمة',
          subAr: 'إبطاء التحوّل لمنح زملائي وقت العودة',
          delta: { transitionDef: 14, vision: 12, composure: 12, playStyleHint: 'wall' },
        },
        {
          id: 'tr_sprint_back',
          labelAr: 'أركض بأقصى سرعة نحو خط الدفاع لأغطي أخطر مساحة فارغة',
          subAr: 'حماية العمق أولاً بأقصى التزام',
          delta: { transitionDef: 16, teamFirst: 12, offBall: 6 },
        },
        {
          id: 'tr_stay_high',
          labelAr: 'أغلق زاوية التمرير القريبة وأبقى جاهزاً لاستغلال أي ارتداد سريع',
          subAr: 'إبقاء التهديد الهجومي حياً لتثبيت مدافعيهم',
          delta: { directness: 14, offBall: 12, boldness: 6 },
        },
      ],
    },

    // 5. Ego Trap
    {
      id: 'q_ego_trap',
      type: 'ego_trap',
      typeBadgeAr: 'اختبار الغرور',
      typeBadgeEn: 'EGO TRAP',
      promptAr: 'انفردت من زاوية شبه ضيقة بعد مراوغة جميلة، وزميلك في الزاوية المقابلة أمام مرمى شبه مفتوح:',
      contextAr: 'اختر بصدق — هذا السؤال يختبر عقلية القرار لا البطولة الفردية.',
      options: [
        {
          id: 'eg_square',
          labelAr: 'أمرّرها أرضية سهلة لزميلي ليضمن الهدف بنسبة 95%',
          subAr: 'انتصار الفريق فوق اللقطة الشخصية',
          delta: { teamFirst: 18, vision: 10, composure: 10, egoClaim: 0 },
        },
        {
          id: 'eg_feint_pass',
          labelAr: 'أوهم الحارس بالتسديد ليجذبه إليّ ثم أضعها لزميلي بهدوء',
          subAr: 'ذكاء قرار يجمع الثقة وخدمة الفريق',
          delta: { composure: 16, vision: 12, teamFirst: 14, egoClaim: 1 },
        },
        {
          id: 'eg_shoot_conf',
          labelAr: 'أسدد بثقة نحو الزاوية البعيدة لأنني أرى الفجوة بوضوح',
          subAr: 'غريزة هدّاف يتحمّل مسؤولية القرار',
          delta: { directness: 16, boldness: 14, egoClaim: 2, playStyleHint: 'poacher' },
        },
        {
          id: 'eg_hero',
          labelAr: 'أراوغ الحارس أيضاً لأصنع أجمل هدف في المباراة',
          subAr: 'استعراض عالٍ ومخاطرة كبيرة بضياع الفرصة',
          delta: { boldness: 16, directness: 8, teamFirst: -8, egoClaim: 3 },
        },
      ],
    },

    // 6. Tactical Prediction
    {
      id: 'q_prediction',
      type: 'tactical_prediction',
      typeBadgeAr: 'قراءة مسبقة',
      typeBadgeEn: 'TACTICAL PREDICTION',
      promptAr: 'مدافع الخصم يستلم الكرة ورأسه للأسفل وقدمُه القوية مغلقة نحو الخط — ماذا تتوقع بعد ثانية؟',
      contextAr: 'اللاعب الذكي يقرأ التمريرة القادمة قبل أن تغادر قدم الخصم.',
      options: [
        {
          id: 'pr_backpass',
          labelAr: 'سيضطر للعودة للحارس — أتحرك مسبقاً للضغط على الحارس',
          subAr: 'قراءة فخ الضغط وتوقيت الانقضاض',
          delta: { vision: 14, offBall: 12, transitionDef: 10 },
        },
        {
          id: 'pr_inside',
          labelAr: 'سيغامر بتمريرة داخلية مضغوطة — أتموضع مسبقاً لقطعها في العمق',
          subAr: 'استباق خط التمرير وبناء مرتدة فورية',
          delta: { vision: 16, transitionDef: 14, composure: 8 },
        },
        {
          id: 'pr_long',
          labelAr: 'سيلعب كرة عشوائية للأمام — أتراجع خطوتين لكسب الكرة الثانية',
          subAr: 'تأمين الكرة الثانية ومنع الفوضى',
          delta: { composure: 14, tempo: 12, transitionDef: 10 },
        },
        {
          id: 'pr_hold',
          labelAr: 'سأنتظر رد فعله الفعلي بدل التخمين حتى لا أترك مساحتي مكشوفة',
          subAr: 'انضباط مكاني وعدم الانجرار للخداع',
          delta: { composure: 12, transitionDef: 12, tempo: 8 },
        },
      ],
    },

    // 7. Consistency Follow-Up (Cross-checks Ego Trap cleanly)
    {
      id: 'q_ego_followup',
      type: 'ego_followup',
      typeBadgeAr: 'اتساق القرار',
      typeBadgeEn: 'CONSISTENCY CHECK',
      promptAr: 'بعد خسارة مباراة صعبة، ما أكثر شيء يزعجك في أدائك الشخصي؟',
      contextAr: 'يساعدنا هذا السؤال على مطابقة هويتك التكتيكية بصدق ودون تضخيم.',
      options: [
        {
          id: 'ef_missed_pass',
          labelAr: 'تضييع تمريرة سهلة كانت ستضع زميلي في وضعية أفضل',
          subAr: 'أهمية القرار الجماعي في عقليتك',
          delta: { teamFirst: 12, vision: 10, egoClaim: 0 },
        },
        {
          id: 'ef_lost_ball',
          labelAr: 'فقدان الكرة تحت الضغط وتسبّبي في مرتدة على فريقي',
          subAr: 'حساسية عالية تجاه الاستحواذ والتوازن',
          delta: { composure: 12, tempo: 10, transitionDef: 8, egoClaim: 0 },
        },
        {
          id: 'ef_missed_chance',
          labelAr: 'إهدار فرصة واضحة أمام المرمى كان يجب أن أُسجلها',
          subAr: 'معيار عالٍ للحسم والفعالية',
          delta: { directness: 12, offBall: 8, egoClaim: 1 },
        },
        {
          id: 'ef_not_enough_ball',
          labelAr: 'أن الكرة لم تصلني بما يكفي لأُظهر مهارتي الفردية',
          subAr: 'رغبة عالية في الاستحواذ الفردي',
          delta: { boldness: 10, teamFirst: -4, egoClaim: 3 },
        },
      ],
    },

    // 8. Honest Physical Baseline (Anti-Inflation: ONLY this affects physical baseline!)
    {
      id: 'q_physical_honesty',
      type: 'physical_honesty',
      typeBadgeAr: 'الملف البدني الصادق',
      typeBadgeEn: 'PHYSICAL BASELINE',
      promptAr: 'بصدق تام على أرض الملعب (بعيداً عن التكتيك): ما أبرز ميزة بدنية/تنفيذية تمتلكها فعلياً؟',
      contextAr: 'ملاحظة: الإجابات التكتيكية الذكية لا ترفع السرعة أو التسديد تلقائياً — هنا نضبط أساسك البدني الواقعي ضمن ميزانية 360.',
      options: [
        {
          id: 'ph_speed',
          labelAr: 'انطلاقة سريعة في أول 15 متراً وتغيّر اتجاه خفيف',
          subAr: 'تركيز واقعي على السرعة PAC على حساب القوة البدنية',
          delta: { physPac: 8, physPhy: -4, physSho: -2, playStyleHint: 'rapid' },
        },
        {
          id: 'ph_stamina',
          labelAr: 'نَفَس طويل ولياقة ثابتة من أول دقيقة لآخر دقيقة',
          subAr: 'تركيز واقعي على اللياقة والالتحام PHY',
          delta: { physPhy: 8, physPac: 1, physSho: -4, playStyleHint: 'engine' },
        },
        {
          id: 'ph_strike',
          labelAr: 'دقة وقوة تسديد نظيفة من داخل وخارج المنطقة',
          subAr: 'تركيز واقعي على التسديد SHO على حساب السرعة الخام',
          delta: { physSho: 8, physPac: -3, physPhy: -2, playStyleHint: 'finesse' },
        },
        {
          id: 'ph_balanced',
          labelAr: 'بدنيتي متوازنة وواقعية وأعتمد أكثر على ذكائي ولمستي',
          subAr: 'توزيع متوازن يوجّه الميزانية للجانب الفني والتكتيكي',
          delta: { physPac: -2, physSho: -2, physPhy: -1, composure: 6, vision: 6 },
        },
      ],
    },
  ];

  // 9. Adaptive Position & Role Signature Scenario
  const posQuestion = buildPositionSignatureQuestion(pos6v6, role);
  return [...baseQuestions, posQuestion];
}

function buildPositionSignatureQuestion(pos6v6: Position6v6, role: TacticalRoleDef): ScoutQuestion {
  if (pos6v6 === 'GK') {
    return {
      id: 'q_pos_signature',
      type: 'position_signature',
      typeBadgeAr: 'موقف الحارس',
      typeBadgeEn: 'GK SCENARIO',
      promptAr: `كدور (${role.nameAr}): وصلت كرة طويلة خلف مدافعك المتقدم والمهاجم يركض نحوها على حدود المنطقة:`,
      contextAr: 'توقيت قرار الحارس في السداسي يصنع الفارق بين إنقاذ بطولي وهدف سهل.',
      options: [
        {
          id: 'gk_sweep',
          labelAr: 'أخرج فوراً بتوقيت محسوب لأقطع الكرة قبل وصول المهاجم',
          subAr: 'أسلوب الحارس الليبرو الجريء',
          delta: { boldness: 14, transitionDef: 14, vision: 10 },
        },
        {
          id: 'gk_angle',
          labelAr: 'أتقدم خطوتين لتضييق الزاوية وأثبت على خط التوازن للتصدّي',
          subAr: 'أسلوب حارس ردّة الفعل والزوايا',
          delta: { composure: 16, transitionDef: 14 },
        },
        {
          id: 'gk_launch',
          labelAr: 'أمسكها بثبات وأبحث فوراً عن تمريرة طولية سريعة لبدء المرتدة',
          subAr: 'أسلوب حارس البناء والتوزيع',
          delta: { vision: 16, tempo: 12, teamFirst: 10 },
        },
      ],
    };
  }
  if (pos6v6 === 'DEF') {
    return {
      id: 'q_pos_signature',
      type: 'position_signature',
      typeBadgeAr: 'موقف المدافع',
      typeBadgeEn: 'DEF SCENARIO',
      promptAr: `كدور (${role.nameAr}): يواجهك جناح سريع 1 ضد 1 مع وجود مهاجم ثانٍ يقطع نحو القائم البعيد:`,
      contextAr: 'قرار المدافع الذكي يوازن بين إغلاق التسديد وحماية العمق.',
      options: [
        {
          id: 'def_jockey',
          labelAr: 'أحافظ على مسافة متزنة، أدفعه للزاوية الضيقة وأغلق ممر التمرير العرضي',
          subAr: 'قراءة استباقية وهدوء الخط الأخير',
          delta: { composure: 16, transitionDef: 16, vision: 10 },
        },
        {
          id: 'def_step',
          labelAr: 'أقرأ لمسته الثقيلة وأنقضّ بقوة نظيفة لقطع الكرة قبل أن يرفع رأسه',
          subAr: 'شجاعة القاطع وفرض الهيبة',
          delta: { transitionDef: 16, boldness: 12 },
        },
        {
          id: 'def_build',
          labelAr: 'أفتك الكرة وأخرج بها بتمريرة أرضية تكسر خط ضغط الخصم الأول',
          subAr: 'مدافع بناء اللعب العصري',
          delta: { vision: 14, tempo: 14, composure: 10 },
        },
      ],
    };
  }
  if (pos6v6 === 'DM' || pos6v6 === 'CM') {
    return {
      id: 'q_pos_signature',
      type: 'position_signature',
      typeBadgeAr: 'موقف خط الوسط',
      typeBadgeEn: 'MID SCENARIO',
      promptAr: `كدور (${role.nameAr}): فريقك متقدم بهدف واحد والخصم يرفع إيقاع الضغط في آخر 4 دقائق:`,
      contextAr: 'خط الوسط يقرّر شكل المباراة تحت الضغط.',
      options: [
        {
          id: 'mid_calm',
          labelAr: 'أطلب الكرة باستمرار وأهدّئ الإيقاع بتمريرات قصيرة تقتل حماس الخصم',
          subAr: 'هندسة الإيقاع ومقاومة الضغط',
          delta: { tempo: 18, composure: 16, teamFirst: 10 },
        },
        {
          id: 'mid_shield',
          labelAr: 'أتمركز أمام الدفاع كدرع صامت وأغلق أي تمريرة عمودية نحو العمق',
          subAr: 'انضباط المرساة الصامتة',
          delta: { transitionDef: 18, composure: 12, teamFirst: 12 },
        },
        {
          id: 'mid_thirdman',
          labelAr: 'أجذب الضاغط إليّ ثم أمرّر للرجل الثالث المنطلق خلفه لقتل المباراة بهدف ثانٍ',
          subAr: 'جرأة الرجل الثالث والربط الذكي',
          delta: { vision: 16, offBall: 10, directness: 10 },
        },
      ],
    };
  }
  if (pos6v6 === 'CAM') {
    return {
      id: 'q_pos_signature',
      type: 'position_signature',
      typeBadgeAr: 'موقف صانع الألعاب',
      typeBadgeEn: 'CAM SCENARIO',
      promptAr: `كدور (${role.nameAr}): الخصم متكتل بـ 4 لاعبين حول منطقته ولا توجد مساحة واضحة في العمق:`,
      contextAr: 'كيف تفك شفرة الدفاع المغلق في السداسي؟',
      options: [
        {
          id: 'cam_orbit',
          labelAr: 'أنجرف قليلاً لنصف المساحة وأرسل تمريرة خلف ظهر المدافع الطرفي',
          subAr: 'إبداع المدار الحر #10',
          delta: { vision: 18, offBall: 12, composure: 10 },
        },
        {
          id: 'cam_wall',
          labelAr: 'أبني لعبة جدارية سريعة (1-2) مع المهاجم لاختراق العمق بلمسة واحدة',
          subAr: 'خيط الرجل الثالث والربط السريع',
          delta: { tempo: 14, teamFirst: 14, vision: 12 },
        },
        {
          id: 'cam_chaos',
          labelAr: 'أراوغ أول مدافع فجأة لأجبر الثاني على الخروج من مكانه فتُفتح الزاوية',
          subAr: 'صناعة الفوضى المحسوبة وكسر التكتل',
          delta: { boldness: 16, directness: 14, composure: 8 },
        },
      ],
    };
  }
  if (pos6v6 === 'LW' || pos6v6 === 'RW') {
    return {
      id: 'q_pos_signature',
      type: 'position_signature',
      typeBadgeAr: 'موقف الجناح',
      typeBadgeEn: 'WING SCENARIO',
      promptAr: `كدور (${role.nameAr}): استلمت الكرة على الطرف أمام مدافع واحد، والمهاجم يطلب الكرة في العمق:`,
      contextAr: 'قرار الجناح يحدد هويته بين المقلوب، الصانع، وكاسر المساحات.',
      options: [
        {
          id: 'wg_cutin',
          labelAr: 'أدخل قطرياً للعمق بتمويه سريع لأفتح زاوية تسديد أو تمريرة قاتلة',
          subAr: 'اختراق الجناح المقلوب وكاسر المساحات',
          delta: { directness: 16, boldness: 14, offBall: 8 },
        },
        {
          id: 'wg_create',
          labelAr: 'أبطّئ الخطوة لجذب المدافع ثم أرسل تمريرة قطرية ناعمة للمنطلق من الخلف',
          subAr: 'صناعة اللعب الطرفية برؤية عالية',
          delta: { vision: 16, teamFirst: 14, tempo: 10 },
        },
        {
          id: 'wg_blind',
          labelAr: 'أسلّم الكرة للوسط وأنطلق فوراً خلف ظهر الظهير نحو القائم البعيد',
          subAr: 'تحرك الزاوية العمياء بدون كرة',
          delta: { offBall: 18, directness: 10, teamFirst: 10 },
        },
      ],
    };
  }
  // ST
  return {
    id: 'q_pos_signature',
    type: 'position_signature',
    typeBadgeAr: 'موقف المهاجم',
    typeBadgeEn: 'STRIKER SCENARIO',
    promptAr: `كدور (${role.nameAr}): قلب الدفاع يلتصق بك طوال المباراة ويحاول منعك من الاستدارة:`,
    contextAr: 'طريقة تعاملك مع الرقابة اللصيقة تكشف هويتك كمهاجم.',
    options: [
      {
        id: 'st_drop',
        labelAr: 'أهبط خطوتين للوسط لأسحبه معي وأترك المساحة خلفه لانطلاق الأجنحة',
        subAr: 'ذكاء المهاجم الوهمي ومحرك الربط',
        delta: { vision: 14, teamFirst: 16, offBall: 12 },
      },
      {
        id: 'st_pin',
        labelAr: 'أثبّت الكرة بجسدي وألعب تمريرة حائطية سريعة ثم أستدير نحو الصندوق',
        subAr: 'قوة محطة الربط واللعب الجداري',
        delta: { composure: 14, teamFirst: 14, tempo: 10 },
      },
      {
        id: 'st_ghost',
        labelAr: 'أختفي في زاويته العمياء ثم أقطع فجأة نحو القائم القريب عند العرضية',
        subAr: 'غريزة مفترس الصندوق وشبح الزاوية العمياء',
        delta: { offBall: 16, directness: 18, boldness: 8 },
      },
    ],
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function resolvePrimaryArchetype(
  pos6v6: Position6v6,
  role: TacticalRoleDef,
  axes: ScoutEvaluationResult['decisionAxes']
): PlayerArchetypeDef {
  const byId = (id: string) => PLAYER_ARCHETYPES_12.find((a) => a.id === id)!;

  if (pos6v6 === 'GK') {
    return byId('sweeper_instinct');
  }

  if (pos6v6 === 'DEF') {
    if (role.id === 'def_ball_playing' && axes.vision >= 60) return byId('tempo_architect');
    if (axes.composure >= 68 && axes.transitionDef >= 64) return byId('last_man_reader');
    if (axes.teamFirst >= 66) return byId('silent_anchor');
    return byId('last_man_reader');
  }

  if (pos6v6 === 'DM') {
    if (role.id === 'dm_deep_playmaker' || axes.tempo >= 68) return byId('tempo_architect');
    if (axes.composure >= 68 && axes.boldness >= 52) return byId('press_resistant');
    return byId('silent_anchor');
  }

  if (pos6v6 === 'CM') {
    if (axes.tempo >= 68) return byId('tempo_architect');
    if (axes.composure >= 68) return byId('press_resistant');
    if (axes.vision >= 66 && axes.teamFirst >= 64) return byId('third_man_threader');
    if (axes.transitionDef >= 68) return byId('silent_anchor');
    return byId('linkup_engine');
  }

  if (pos6v6 === 'CAM') {
    if (role.id === 'cam_free_10' && axes.vision >= 76) return byId('orbit_free_10');
    if (axes.boldness >= 68 && axes.directness >= 64) return byId('chaos_creator');
    if (axes.vision >= 66 && axes.teamFirst >= 66 && role.id !== 'cam_free_10') return byId('third_man_threader');
    if (axes.offBall >= 68 && axes.directness >= 64 && role.id === 'cam_shadow_playmaker') return byId('blindside_ghost');
    if (axes.composure >= 74 && axes.tempo >= 64) return byId('press_resistant');
    return byId('orbit_free_10');
  }

  if (pos6v6 === 'LW' || pos6v6 === 'RW') {
    if (axes.boldness >= 68 && axes.directness >= 62) return byId('chaos_creator');
    if (axes.offBall >= 68 && axes.vision >= 58) return byId('blindside_ghost');
    if (role.id === 'wing_wide_creator' && axes.vision >= 64) return byId('third_man_threader');
    return byId('space_breaker');
  }

  // ST
  if (role.id === 'st_false_9' || (axes.teamFirst >= 68 && axes.vision >= 60)) {
    return byId('linkup_engine');
  }
  if (role.id === 'st_linkup_striker') {
    return byId('linkup_engine');
  }
  if (axes.offBall >= 68 && axes.directness >= 60 && role.id !== 'st_poacher') {
    return byId('blindside_ghost');
  }
  if (role.id === 'st_mobile_forward' && axes.directness >= 62) {
    return byId('space_breaker');
  }
  return byId('box_predator');
}

/**
 * Evaluate the MAYDAN Scout Test with strict Anti-Inflation guarantees:
 * 1) Physical stats (PAC, SHO, PHY) are anchored to role baseline + honest physical self-assessment ONLY.
 *    Picking "smart" tactical choices NEVER inflates PAC/SHO/PHY.
 * 2) Total drafted attributes ALWAYS sum to exact 360 within [40, 85].
 * 3) Ego Trap vs Follow-Up consistency is evaluated fairly without punishing honest aggressive styles.
 */
export function evaluateScoutTest(input: {
  position6v6: Position6v6;
  secondaryPos6v6?: Position6v6 | '';
  tacticalRoleId: string;
  answers: ScoutAnswersMap;
}): ScoutEvaluationResult {
  const posInfo = getPosition6v6Info(input.position6v6);
  const role =
    getTacticalRoleById(input.tacticalRoleId) ||
    getTacticalRoleById(posInfo.defaultRoleId) ||
    TACTICAL_ROLES[0];
  const questions = buildScoutQuestionsForProfile(posInfo.code, role.id);

  // Neutral starting baseline (50)
  const raw = {
    vision: 50,
    composure: 50,
    tempo: 50,
    offBall: 50,
    transitionDef: 50,
    directness: 50,
    teamFirst: 50,
    boldness: 50,
  };

  let physPacShift = 0;
  let physShoShift = 0;
  let physPhyShift = 0;
  let egoTrapVal: number | null = null;
  let egoFollowVal: number | null = null;
  const playStyleHints: string[] = [];

  for (const q of questions) {
    const pickedId = input.answers[q.id];
    const opt = q.options.find((o) => o.id === pickedId) || q.options[0];
    if (!opt) continue;
    const d = opt.delta;
    if (d.vision) raw.vision += d.vision;
    if (d.composure) raw.composure += d.composure;
    if (d.tempo) raw.tempo += d.tempo;
    if (d.offBall) raw.offBall += d.offBall;
    if (d.transitionDef) raw.transitionDef += d.transitionDef;
    if (d.directness) raw.directness += d.directness;
    if (d.teamFirst) raw.teamFirst += d.teamFirst;
    if (d.boldness) raw.boldness += d.boldness;

    // Anti-inflation: ONLY physical_honesty can shift physical attributes!
    if (q.type === 'physical_honesty') {
      if (d.physPac) physPacShift += d.physPac;
      if (d.physSho) physShoShift += d.physSho;
      if (d.physPhy) physPhyShift += d.physPhy;
    }

    if (q.type === 'ego_trap' && typeof d.egoClaim === 'number') egoTrapVal = d.egoClaim;
    if (q.type === 'ego_followup' && typeof d.egoClaim === 'number') egoFollowVal = d.egoClaim;
    if (d.playStyleHint && !playStyleHints.includes(d.playStyleHint)) {
      playStyleHints.push(d.playStyleHint);
    }
  }

  const decisionAxes = {
    vision: clamp(Math.round(raw.vision), 25, 95),
    composure: clamp(Math.round(raw.composure), 25, 95),
    tempo: clamp(Math.round(raw.tempo), 25, 95),
    offBall: clamp(Math.round(raw.offBall), 25, 95),
    transitionDef: clamp(Math.round(raw.transitionDef), 25, 95),
    directness: clamp(Math.round(raw.directness), 25, 95),
    teamFirst: clamp(Math.round(raw.teamFirst), 25, 95),
    boldness: clamp(Math.round(raw.boldness), 25, 95),
  };

  // Consistency check between Ego Trap and Follow-Up
  const egoDiff =
    egoTrapVal !== null && egoFollowVal !== null ? Math.abs(egoTrapVal - egoFollowVal) : 0;
  const consistencyScore = clamp(100 - egoDiff * 14, 58, 100);
  const consistencyNoteAr =
    consistencyScore >= 86
      ? 'اتساق عالٍ بين قراراتك داخل الملعب وعقليتك التنافسية.'
      : consistencyScore >= 72
        ? 'توازن جيد مع مزيج بين المبادرة الفردية وخدمة المجموعة.'
        : 'هناك تفاوت طفيف بين الجرأة الفردية والقرار الجماعي — ستتضح صورتك أكثر في المباريات الموثّقة.';

  // Start strictly from the role's fair 360-point preset
  const base = { ...role.presetStats6 };

  // Tactical choices ONLY shape PAS, DRI, DEF (mental/technical execution) within controlled ±6 bands.
  // They NEVER inflate PAC, SHO, or PHY!
  const pasShift = Math.round(((decisionAxes.vision + decisionAxes.tempo) / 2 - 58) * 0.24);
  const driShift = Math.round(((decisionAxes.composure + decisionAxes.boldness) / 2 - 58) * 0.22);
  const defShift = Math.round((decisionAxes.transitionDef - 58) * 0.22);

  // Subtle trade-off so raising technical skills trims excess elsewhere cleanly before exact 360 normalization
  const rawDraft: Stats6 = {
    PAC: clamp(base.PAC + clamp(physPacShift, -5, 8), STAT6_MIN, STAT6_MAX),
    SHO: clamp(base.SHO + clamp(physShoShift, -5, 8), STAT6_MIN, STAT6_MAX),
    PAS: clamp(base.PAS + clamp(pasShift, -6, 6), STAT6_MIN, STAT6_MAX),
    DRI: clamp(base.DRI + clamp(driShift, -6, 6), STAT6_MIN, STAT6_MAX),
    DEF: clamp(base.DEF + clamp(defShift, -6, 6), STAT6_MIN, STAT6_MAX),
    PHY: clamp(base.PHY + clamp(physPhyShift, -5, 8), STAT6_MIN, STAT6_MAX),
  };

  // Enforce exact 360-point creation budget & [40..85] bounds
  const draftedStats6 = normalizeStats6ToBudget(rawDraft, CREATION_BUDGET);
  const mappedLegacySkills10 = mapStats6ToLegacySkills(draftedStats6);
  const roleWeightedOvr = computeRoleWeightedOvr(draftedStats6, role.id);
  const primaryArchetype = resolvePrimaryArchetype(posInfo.code, role, decisionAxes);

  // GK specialized traits (surfaced on DNA card while keeping 6 core stats intact)
  const gkTraitsAr =
    posInfo.code === 'GK'
      ? [
          role.id === 'gk_sweeper_keeper' ? 'توقيت خروج ليبرالي متقدم' : 'إغلاق الزوايا القريبة (Shot Stopping)',
          role.id === 'gk_ball_distributor' ? 'بناء وتوزيع دقيق بالقدم واليد' : 'ردّة فعل سريعة في المسافات القصيرة',
          'تنظيم وقيادة الخط الخلفي',
        ]
      : [];

  return {
    position6v6: posInfo.code,
    secondaryPos6v6: input.secondaryPos6v6 || '',
    tacticalRoleId: role.id,
    tacticalRole: role,
    legacyPosAr: posInfo.legacyPosAr,
    legacyRoleOverride: posInfo.legacyRoleOverride,
    primaryArchetype,
    playStyleIds: playStyleHints.slice(0, 3),
    weaknessAr: primaryArchetype.weaknessAr,
    tacticalSignatureAr: primaryArchetype.tacticalSignatureAr,
    gkTraitsAr,
    draftedStats6,
    mappedLegacySkills10,
    roleWeightedOvr,
    decisionAxes,
    consistencyScore,
    consistencyNoteAr,
    completedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// PART 6: SOCIAL & VIRAL CARD EXPERIENCE (RESPECTFUL, NON-BULLYING)
// ---------------------------------------------------------------------------
export interface GuessMyDnaChallenge {
  headlineAr: string;
  cluesAr: string[];
  topStatsSummaryAr: string;
  shareTextAr: string;
  answerHintAr: string;
}

export function buildGuessMyDnaChallenge(input: {
  playerName: string;
  position6v6: Position6v6;
  tacticalRole: TacticalRoleDef;
  archetype: PlayerArchetypeDef;
  stats6: Stats6;
  ovr: number;
}): GuessMyDnaChallenge {
  const entries = (Object.entries(input.stats6) as [Stat6Key, number][]).sort((a, b) => b[1] - a[1]);
  const top2 = entries.slice(0, 2);
  const topStatsSummaryAr = top2.map(([k, v]) => `${k} ${v}`).join(' • ');
  const cluesAr = [
    `المركز في الملعب: ${getPosition6v6Info(input.position6v6).labelAr} (${input.position6v6})`,
    `أقوى بصمة في الكرة: ${input.archetype.onBallAr}`,
    `أبرز حركة بدون كرة: ${input.archetype.offBallAr}`,
    `أعلى إحصائيتين: ${topStatsSummaryAr}`,
  ];
  const shareTextAr =
    `🧬 تحدّي «خمّن حمضي الكروي» — MAYDAN 6v6\n` +
    `اللاعب: ${input.playerName} (OVR ${input.ovr})\n` +
    `• ${cluesAr[0]}\n` +
    `• ${cluesAr[1]}\n` +
    `• ${cluesAr[2]}\n` +
    `• ${cluesAr[3]}\n` +
    `❓ برأيك: ما هو دوري التكتيكي ولقبي الكروي (Archetype) داخل الملعب؟ اكتب تخمينك!`;

  return {
    headlineAr: `🧬 خمّن حمض ${input.playerName} الكروي!`,
    cluesAr,
    topStatsSummaryAr,
    shareTextAr,
    answerHintAr: `${input.archetype.titleEn} (${input.archetype.titleAr}) — ${input.tacticalRole.nameAr}`,
  };
}

export interface SelfVsTeamReport {
  status: 'aligned' | 'team_sees_higher' | 'self_higher' | 'early_sample';
  headlineAr: string;
  summaryAr: string;
  selfOvr: number;
  teamPerceptionScore: number | null;
  verifiedMatches: number;
  respectfulTipAr: string;
}

export function computeSelfVsTeamDiff(input: {
  selfOvr: number;
  peerAvg10: number | null;
  captainScore10: number | null;
  verifiedMatches: number;
}): SelfVsTeamReport {
  const scores10: number[] = [];
  if (input.peerAvg10 !== null && Number.isFinite(input.peerAvg10)) scores10.push(input.peerAvg10);
  if (input.captainScore10 !== null && Number.isFinite(input.captainScore10)) scores10.push(input.captainScore10);

  if (!scores10.length) {
    return {
      status: 'early_sample',
      headlineAr: 'بانتظار صوت الفريق',
      summaryAr: 'تقييمك الذاتي يمثل نقطة البداية فقط — بعد تقييم 3 زملاء أو الكابتن ستظهر مقارنة رؤيتك مقابل رؤية الفريق.',
      selfOvr: input.selfOvr,
      teamPerceptionScore: null,
      verifiedMatches: input.verifiedMatches,
      respectfulTipAr: 'شارك في المباراة القادمة واطلب تقييم زملائك لاكتشاف نقاط قوتك الحقيقية بعيون الفريق.',
    };
  }

  const avg10 = scores10.reduce((a, b) => a + b, 0) / scores10.length;
  const teamPerceptionScore = clamp(Math.round(35 + avg10 * 6.4), 40, 99);
  const diff = teamPerceptionScore - input.selfOvr;

  if (Math.abs(diff) <= 5) {
    return {
      status: 'aligned',
      headlineAr: 'تطابق ممتاز بين رؤيتك ورؤية الفريق',
      summaryAr: `تقييمك الذاتي (${input.selfOvr}) متقارب جداً مع انطباع الفريق (${teamPerceptionScore}) — لديك وعي ذاتي ناضج بمستواك.`,
      selfOvr: input.selfOvr,
      teamPerceptionScore,
      verifiedMatches: input.verifiedMatches,
      respectfulTipAr: 'حافظ على ثباتك الميداني، فأفضل طريقة لرفع تقييمك الآن هي الاستمرارية في المباريات الموثّقة.',
    };
  }
  if (diff > 5) {
    return {
      status: 'team_sees_higher',
      headlineAr: 'فريقك يقدّر أثرك أكثر مما تظن!',
      summaryAr: `انطباع الفريق عن أدائك (${teamPerceptionScore}) أعلى من تقييمك الذاتي (${input.selfOvr}).`,
      selfOvr: input.selfOvr,
      teamPerceptionScore,
      verifiedMatches: input.verifiedMatches,
      respectfulTipAr: 'تواضعك جميل — ثق أكثر بقراراتك داخل الملعب واطلب الكرة في اللحظات المهمة.',
    };
  }
  return {
    status: 'self_higher',
    headlineAr: 'فرصة لإثبات إمكانياتك في المباريات القادمة',
    summaryAr: `بطاقتك الأولية (${input.selfOvr}) أعلى قليلاً من انطباع الفريق الحالي (${teamPerceptionScore}).`,
    selfOvr: input.selfOvr,
    teamPerceptionScore,
    verifiedMatches: input.verifiedMatches,
    respectfulTipAr: 'ركّز في المباراة القادمة على اللمسة البسيطة والتغطية في التحولات؛ فالفريق يلاحظ الانضباط سريعاً.',
  };
}

export interface HeadToHeadAxis {
  key: string;
  labelAr: string;
  labelEn: string;
  valA: number;
  valB: number;
  edge: 'A' | 'B' | 'even';
}

export interface HeadToHead6v6Result {
  axes: HeadToHeadAxis[];
  summaryAr: string;
  roleFitNoteAr: string;
}

export interface PlayerCompareInput {
  name: string;
  position6v6: Position6v6;
  tacticalRoleId?: string;
  stats6: Stats6;
  skills?: Record<string, number>;
}

export function computeHeadToHead6v6(
  playerA: PlayerCompareInput,
  playerB: PlayerCompareInput
): HeadToHead6v6Result {
  const scoreAxis = (p: PlayerCompareInput) => {
    const sk = p.skills || {};
    const s6 = p.stats6;
    const role =
      getTacticalRoleById(p.tacticalRoleId) ||
      getRolesForPosition(p.position6v6)[0] ||
      TACTICAL_ROLES[0];
    const roleFit = computeRoleWeightedOvr(s6, role.id);
    return {
      ballControl: clamp(Math.round(s6.DRI * 0.65 + Number(sk.control || s6.DRI / 10) * 3.5), 40, 99),
      vision: clamp(Math.round(s6.PAS * 0.65 + Number(sk.vision || s6.PAS / 10) * 3.5), 40, 99),
      duel1v1: clamp(Math.round(s6.DRI * 0.45 + s6.PAC * 0.35 + s6.SHO * 0.2), 40, 99),
      transitions: clamp(Math.round(s6.PAC * 0.4 + s6.PHY * 0.35 + s6.PAS * 0.25), 40, 99),
      defensive: clamp(Math.round(s6.DEF * 0.65 + s6.PHY * 0.35), 40, 99),
      roleFit,
    };
  };

  const a = scoreAxis(playerA);
  const b = scoreAxis(playerB);

  const defs: Array<{ key: keyof typeof a; labelAr: string; labelEn: string }> = [
    { key: 'ballControl', labelAr: 'التحكم بالكرة', labelEn: 'Ball Control' },
    { key: 'vision', labelAr: 'الرؤية التكتيكية', labelEn: 'Vision' },
    { key: 'duel1v1', labelAr: 'مواجهات 1 ضد 1', labelEn: '1v1 Impact' },
    { key: 'transitions', labelAr: 'قرارات التحوّل', labelEn: 'Transitions' },
    { key: 'defensive', labelAr: 'المساهمة الدفاعية', labelEn: 'Defensive Work' },
    { key: 'roleFit', labelAr: 'ملاءمة الدور التكتيكي', labelEn: 'Tactical Role Fit' },
  ];

  const axes: HeadToHeadAxis[] = defs.map((d) => {
    const valA = a[d.key];
    const valB = b[d.key];
    const edge: 'A' | 'B' | 'even' = Math.abs(valA - valB) <= 2 ? 'even' : valA > valB ? 'A' : 'B';
    return { key: d.key, labelAr: d.labelAr, labelEn: d.labelEn, valA, valB, edge };
  });

  const topA = [...axes].sort((x, y) => (y.valA - y.valB) - (x.valA - x.valB))[0];
  const topB = [...axes].sort((x, y) => (y.valB - y.valA) - (x.valB - x.valA))[0];

  const summaryAr = `يتفوّق ${playerA.name} في «${topA.labelAr}»، بينما يبرز ${playerB.name} في «${topB.labelAr}» — مقارنة تكتيكية لاختيار الدور الأنسب في التشكيلة.`;
  const roleFitNoteAr =
    playerA.position6v6 === playerB.position6v6
      ? `اللاعبان في نفس المركز (${playerA.position6v6}) مع اختلاف في الدور التكتيكي والتأثير.`
      : `اللاعبان يشغلان مركزين متكاملين (${playerA.position6v6} و ${playerB.position6v6})، لذا تقييم كل منهما يُقاس بملاءمته لدوره.`;

  return { axes, summaryAr, roleFitNoteAr };
}

export interface DuoChemistryResult {
  score: number; // 58..98
  duoTitleEn: string;
  duoTitleAr: string;
  emoji: string;
  whyItWorksAr: string;
  comboPlay6v6Ar: string;
}

export function computeDuoChemistry(
  playerA: PlayerCompareInput,
  playerB: PlayerCompareInput
): DuoChemistryResult {
  const sA = playerA.stats6;
  const sB = playerB.stats6;

  const creatorA = (sA.PAS + sA.DRI) / 2;
  const creatorB = (sB.PAS + sB.DRI) / 2;
  const finisherA = (sA.SHO + sA.PAC) / 2;
  const finisherB = (sB.SHO + sB.PAC) / 2;
  const wallA = (sA.DEF + sA.PHY) / 2;
  const wallB = (sB.DEF + sB.PHY) / 2;

  const isCreatorFinisher =
    (creatorA >= 68 && finisherB >= 68) || (creatorB >= 68 && finisherA >= 68);
  const isWallGhost =
    (wallA >= 66 && finisherB >= 66) || (wallB >= 66 && finisherA >= 66);
  const isBrainRunner =
    (creatorA >= 68 && sB.PAC >= 68) || (creatorB >= 68 && sA.PAC >= 68);
  const isPressPunisher =
    ((sA.PHY + sA.DEF) / 2 >= 62 && sB.SHO >= 68) || ((sB.PHY + sB.DEF) / 2 >= 62 && sA.SHO >= 68);

  // Complementary stat diversity boosts chemistry
  const statDiffSum =
    Math.abs(sA.PAS - sB.PAS) +
    Math.abs(sA.SHO - sB.SHO) +
    Math.abs(sA.DEF - sB.DEF) +
    Math.abs(sA.PAC - sB.PAC);
  const posDiffBonus = playerA.position6v6 !== playerB.position6v6 ? 9 : -4;
  const baseChem = clamp(Math.round(70 + Math.min(18, statDiffSum * 0.24) + posDiffBonus), 60, 96);

  const hasGk = playerA.position6v6 === 'GK' || playerB.position6v6 === 'GK';
  const bothGk = playerA.position6v6 === 'GK' && playerB.position6v6 === 'GK';
  if (bothGk) {
    return {
      score: 68,
      duoTitleEn: 'THE SAFE HANDS',
      duoTitleAr: 'الحارسان الأمينان',
      emoji: '🧤',
      whyItWorksAr: 'كلاكما يشغل مركز الحراسة — تتشاركان قراءة الزوايا وتقودان الخط الخلفي عند التناوب.',
      comboPlay6v6Ar: 'جملة 6v6 المقترحة: تناوب الحراسة بين الأشواط مع توزيع سريع نحو الأطراف المفتوحة.',
    };
  }
  if (hasGk) {
    const outfield = playerA.position6v6 === 'GK' ? playerB : playerA;
    const gk = playerA.position6v6 === 'GK' ? playerA : playerB;
    const gkChem = clamp(Math.round(76 + (gk.stats6.PAS - 50) * 0.28 + (outfield.stats6.PAS - 50) * 0.16), 74, 91);
    if (outfield.position6v6 === 'DEF' || outfield.position6v6 === 'DM') {
      return {
        score: gkChem,
        duoTitleEn: 'THE KEEPER & THE FORTRESS',
        duoTitleAr: 'الحارس والحصن',
        emoji: '🧱',
        whyItWorksAr: 'تواصل مباشر بين الحارس والخط الخلفي لإغلاق زوايا التسديد وتنظيم الخروج الآمن بالكرة.',
        comboPlay6v6Ar: 'جملة 6v6 المقترحة: تمريرة أرضية هادئة لكسر أول ضغط ثم تحويل اللعب للجهة الفارغة.',
      };
    }
    return {
      score: gkChem,
      duoTitleEn: 'THE LAUNCHPAD & THE SPARK',
      duoTitleAr: 'منصّة الانطلاق والشرارة',
      emoji: '🚀',
      whyItWorksAr: 'توزيع الحارس السريع يجد اللاعب الهجومي مباشرة في المساحة قبل ارتداد دفاع الخصم.',
      comboPlay6v6Ar: 'جملة 6v6 المقترحة: بعد التصدي مباشرة، رمية أو تمريرة قطرية لكسر الخط الأوسط في ثانيتين.',
    };
  }

  if (isCreatorFinisher) {
    return {
      score: Math.max(baseChem, 84),
      duoTitleEn: 'THE KEY & THE LOCK',
      duoTitleAr: 'المفتاح والقفل',
      emoji: '🔑',
      whyItWorksAr: 'صانع فرص برؤية عالية + منهي حاسم يترجم التمريرات البينية لأهداف فورية.',
      comboPlay6v6Ar: 'جملة 6v6 المقترحة: سحب المدافع بتمويه في العمق ثم تمريرة قطرية خلف الظهير للإنهاء من لمسة.',
    };
  }
  if (isWallGhost) {
    return {
      score: Math.max(baseChem, 82),
      duoTitleEn: 'THE WALL & THE GHOST',
      duoTitleAr: 'الجدار والشبح',
      emoji: '🛡️',
      whyItWorksAr: 'أمان دفاعي صلب يحمي الظهر ويحرّر اللاعب الهجومي للانطلاق خلف خطوط الخصم.',
      comboPlay6v6Ar: 'جملة 6v6 المقترحة: قطع الكرة في الثلث الخلفي وإطلاق تمريرة عمودية سريعة للشبح في المساحة.',
    };
  }
  if (isBrainRunner) {
    return {
      score: Math.max(baseChem, 81),
      duoTitleEn: 'THE BRAIN & THE RUNNER',
      duoTitleAr: 'العقل والعدّاء',
      emoji: '⚡',
      whyItWorksAr: 'ضبط الإيقاع بالتمرير يتكامل تماماً مع انطلاقات السرعة التي تمزّق خط الدفاع.',
      comboPlay6v6Ar: 'جملة 6v6 المقترحة: تثبيت الكرة ثانيتين لجذب الضغط ثم إرسالها في الفجوة للعدّاء.',
    };
  }
  if (isPressPunisher) {
    return {
      score: Math.max(baseChem, 80),
      duoTitleEn: 'THE PRESS & THE PUNISHER',
      duoTitleAr: 'الضغط والمعاقب',
      emoji: '🔥',
      whyItWorksAr: 'أحدكما يخنق الخصم ويخطف الكرة عالياً، والآخر يعاقب الدفاع فوراً بالتسديد.',
      comboPlay6v6Ar: 'جملة 6v6 المقترحة: فخ ضغط على الطرف لاسترجاع الكرة وتمريرة فورية لمواجهة المرمى.',
    };
  }

  return {
    score: baseChem,
    duoTitleEn: 'THE TWIN ENGINES',
    duoTitleAr: 'محرّكا الإيقاع',
    emoji: '⚙️',
    whyItWorksAr: 'تناغم متوازن يسمح بتبادل الأدوار بسلاسة وتدوير الكرة في المساحات الضيقة.',
    comboPlay6v6Ar: 'جملة 6v6 المقترحة: تناوب مستمر في مثلثات قصيرة (1-2) لكسر ضغط الخصم.',
  };
}

// Window global export for index.html integration
declare global {
  interface Window {
    MaydanScout?: {
      POSITIONS_6V6: typeof POSITIONS_6V6;
      TACTICAL_ROLES: typeof TACTICAL_ROLES;
      PLAYER_ARCHETYPES_12: typeof PLAYER_ARCHETYPES_12;
      getPosition6v6Info: typeof getPosition6v6Info;
      legacyPosToPosition6v6: typeof legacyPosToPosition6v6;
      position6v6ToLegacy: typeof position6v6ToLegacy;
      getRolesForPosition: typeof getRolesForPosition;
      getTacticalRoleById: typeof getTacticalRoleById;
      getArchetypeById: typeof getArchetypeById;
      computeRoleWeightedOvr: typeof computeRoleWeightedOvr;
      buildScoutQuestionsForProfile: typeof buildScoutQuestionsForProfile;
      evaluateScoutTest: typeof evaluateScoutTest;
      buildGuessMyDnaChallenge: typeof buildGuessMyDnaChallenge;
      computeSelfVsTeamDiff: typeof computeSelfVsTeamDiff;
      computeHeadToHead6v6: typeof computeHeadToHead6v6;
      computeDuoChemistry: typeof computeDuoChemistry;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanScout = {
    POSITIONS_6V6,
    TACTICAL_ROLES,
    PLAYER_ARCHETYPES_12,
    getPosition6v6Info,
    legacyPosToPosition6v6,
    position6v6ToLegacy,
    getRolesForPosition,
    getTacticalRoleById,
    getArchetypeById,
    computeRoleWeightedOvr,
    buildScoutQuestionsForProfile,
    evaluateScoutTest,
    buildGuessMyDnaChallenge,
    computeSelfVsTeamDiff,
    computeHeadToHead6v6,
    computeDuoChemistry,
  };
}
