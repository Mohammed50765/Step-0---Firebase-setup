/**
 * MAYDAN BLACK BOX — ROLE DNA ENGINE
 * Extends the existing 2-2-1 formation and role spotlight system (`src/tacticsData.ts`)
 * with rich tactical DNA, conditional zone guidance, and transparent explainable
 * synergy/conflict rules (zero fabricated percentages).
 */

import { getFormationDef, getRoleSpotlightSequence, type FormationSlotDef, type RoleGroup } from '../tacticsData';
import type { AppLang } from '../i18n';

export type BlackBoxRoleId = 'anchor' | 'buildup_libero' | 'inverted_winger' | 'false_9';

export interface RoleZoneBox {
  id: string;
  label: string;
  /** Pitch % coordinates (0..100 horizontal, 0=opponent goal .. 100=our goal) */
  x: number;
  y: number;
  rx: number;
  ry: number;
  guidance: string;
}

export interface RolePartnerLink {
  partnerId: BlackBoxRoleId;
  relationTitle: string;
  coordinationRule: string;
}

export interface RoleDecisionPair {
  situation: string;
  mistake: string;
  correctDecision: string;
  whyItWorks: string;
}

export interface RoleDnaProfile {
  id: BlackBoxRoleId;
  formationId: '2-2-1';
  /** Index inside ourPos[0..5] used across 2-2-1 scenarios & comparisons */
  slotIndex: number;
  slotId: string;
  roleGroup: RoleGroup;
  code: string;
  titleAr: string;
  titleEn: string;
  identityLine: string;
  homePosition: { x: number; y: number };
  preferredZones: RoleZoneBox[];
  conditionalZones: RoleZoneBox[];
  highRiskZones: RoleZoneBox[];
  onBallResponsibilities: string[];
  offBallResponsibilities: string[];
  pressingTriggers: string[];
  transitionBehavior: {
    attackToDefense: string;
    defenseToAttack: string;
  };
  partnerRelationships: RolePartnerLink[];
  commonMistakes: string[];
  correctDecisions: RoleDecisionPair[];
}

export interface RoleRuleEvaluationItem {
  id: string;
  kind: 'synergy' | 'warning';
  roles: BlackBoxRoleId[];
  title: string;
  explanation: string;
  tacticalAdjustment: string;
}

export interface RolePairingReport {
  activeRoles: BlackBoxRoleId[];
  synergies: RoleRuleEvaluationItem[];
  warnings: RoleRuleEvaluationItem[];
}

/**
 * MVP Role DNA Catalog for 6v6 `2-2-1` formation.
 * Designed as an extensible registry so additional roles & formations can be registered
 * without modifying consumer components or playback engines.
 */
export const ROLE_DNA_CATALOG: ReadonlyArray<RoleDnaProfile> = [
  {
    id: 'anchor',
    formationId: '2-2-1',
    slotIndex: 1,
    slotId: 'd2',
    roleGroup: 'def',
    code: 'ANC',
    titleAr: 'الارتكاز الدفاعي',
    titleEn: 'Anchor',
    identityLine: 'صمّام الأمان الذي يحمي العمق ويقرأ ظهر الخط قبل وصول التمريرة.',
    homePosition: { x: 34, y: 74 },
    preferredZones: [
      {
        id: 'anc_core',
        label: 'محور حماية العمق',
        x: 42,
        y: 74,
        rx: 18,
        ry: 11,
        guidance: 'تمركز بين الكرة ومهاجم الخصم الثابت مع رؤية واضحة للطرفين.',
      },
    ],
    conditionalZones: [
      {
        id: 'anc_cover_right',
        label: 'تغطية العمق الأيمن عند خروج الليبرو',
        x: 54,
        y: 76,
        rx: 14,
        ry: 9,
        guidance: 'تنتقل إلى قلب العمق فوراً عندما يتقدم ليبرو البناء أو يخرج للضغط على الطرف.',
      },
      {
        id: 'anc_support_mid',
        label: 'مساندة بناء اللعب المنخفض',
        x: 24,
        y: 66,
        rx: 12,
        ry: 10,
        guidance: 'عندما يُغلق الطرف الأيمن، افتح زاوية يسارية هادئة للحارس لاستئناف البناء.',
      },
    ],
    highRiskZones: [
      {
        id: 'anc_overcommit_wing',
        label: 'الاندفاع المزدوج للطرف البعيد',
        x: 74,
        y: 58,
        rx: 14,
        ry: 12,
        guidance: 'منطقة عالية المخاطرة ما لم يغطّ لاعب وسط عمقك — في 6v6 بلا تسلل يترك هذا مهاجم الخصم منفرداً.',
      },
    ],
    onBallResponsibilities: [
      'اللعب بلمسة أو لمستين لتأمين التمريرة الأولى دون مخاطرة أمام المرمى.',
      'تغيير جهة اللعب إلى الطرف المفتوح عند تكتل ضغط الخصم على جانب واحد.',
    ],
    offBallResponsibilities: [
      'إبقاء مهاجم الخصم الثابت داخل مجال الرؤية وإغلاق خط التمرير العمودي نحوه.',
      'توجيه الزملاء بصوت هادئ: "اضغط" لحامل الكرة و"أنا أغطّي العمق".',
    ],
    pressingTriggers: [
      'عندما يستلم الخصم وظهره لمرمانا على الطرف، يضغط زميلك بينما تثبت أنت على خط التمرير الداخلي.',
      'تخرج للمواجهة المباشرة فقط إذا اخترق الخصم الخط الأول وبقي الحارس خلفك مباشرة.',
    ],
    transitionBehavior: {
      attackToDefense: 'تراجع فوري خطوتين لحماية الممر المركزي قبل مطاردة الكرة.',
      defenseToAttack: 'افتح زاوية آمنة خلف حامل الكرة لتمنح الفريق خيار إعادة التدوير.',
    },
    partnerRelationships: [
      {
        partnerId: 'buildup_libero',
        relationTitle: 'توازن الضغط والتغطية',
        coordinationRule: 'عندما يتقدم أو يضغط ليبرو البناء، يغلق الارتكاز العمق المركزي تلقائياً.',
      },
      {
        partnerId: 'inverted_winger',
        relationTitle: 'كماشة إغلاق الممر الداخلي',
        coordinationRule: 'عودة الجناح العكسي للداخل تتيح للارتكاز البقاء ملتصقاً بمهاجم الخصم.',
      },
    ],
    commonMistakes: [
      'الاندفاع مع المدافع الثاني نحو حامل الكرة وترك العمق فارغاً.',
      'مراقبة الكرة فقط ونسيان تمركز المهاجم الثابت خلف الكتف.',
    ],
    correctDecisions: [
      {
        situation: 'الخصم يهاجم من الطرف الأيمن ومهاجمه ثابت قرب القوس',
        mistake: 'الركض نحو الطرف لمساعدة زميلك في مواجهة 2 ضد 1 على الخط.',
        correctDecision: 'التمركز بين الكرة والمهاجم الثابت على محور العمق (x≈46–50, y≈76–79).',
        whyItWorks: 'يُجبر الخصم على البقاء في زاوية ضيقة على الطرف ويمنع التمريرة القطرية القاتلة.',
      },
    ],
  },
  {
    id: 'buildup_libero',
    formationId: '2-2-1',
    slotIndex: 2,
    slotId: 'd1',
    roleGroup: 'def',
    code: 'LIB',
    titleAr: 'ليبرو البناء',
    titleEn: 'Build-up Libero',
    identityLine: 'مفتاح الخروج النظيف بالكرة تحت الضغط وصانع أول زاوية آمنة للحارس.',
    homePosition: { x: 74, y: 74 },
    preferredZones: [
      {
        id: 'lib_width',
        label: 'ممر التوسيع الأيمن',
        x: 80,
        y: 74,
        rx: 13,
        ry: 11,
        guidance: 'افتح عرض الملعب بمحاذاة الخط الجانبي لسحب مهاجم الخصم وكسر الضغط الأول.',
      },
    ],
    conditionalZones: [
      {
        id: 'lib_carry',
        label: 'التدرّج للأمام عند تراجع الخصم',
        x: 74,
        y: 58,
        rx: 12,
        ry: 10,
        guidance: 'إذا تراجع الخصم للخلف وأمّن الارتكاز عمقك، تقدّم بالكرة لإجبار لاعب وسط الخصم على الخروج.',
      },
      {
        id: 'lib_press_wide',
        label: 'تضييق الزاوية على الطرف دفاعياً',
        x: 72,
        y: 63,
        rx: 12,
        ry: 9,
        guidance: 'عندما تصل الكرة لطرف الخصم، اخرج لإغلاق زاوية التمرير للداخل بينما يغطّي الارتكاز ظهرك.',
      },
    ],
    highRiskZones: [
      {
        id: 'lib_center_bunch',
        label: 'التكدّس أمام المرمى في العمق',
        x: 52,
        y: 72,
        rx: 13,
        ry: 9,
        guidance: 'الاقتراب من وسط الملعب أثناء البناء يمنح مدافعاً واحداً للخصم قدرة تغطية لاعبين معاً.',
      },
    ],
    onBallResponsibilities: [
      'الاستلام بجسم مفتوح نحو الملعب لرؤية الجناح العكسي والمهاجم الوهمي معاً.',
      'التمرير السريع داخل المثلث لكسر خط الضغط بدل التمرير العشوائي في العمق المغلق.',
    ],
    offBallResponsibilities: [
      'التحرّك مبكراً نحو الخط الجانبي فور امتلاك الحارس للكرة.',
      'العودة السريعة لخط الدفاع فور فقدان الاستحواذ.',
    ],
    pressingTriggers: [
      'عندما يستلم جناح الخصم على الطرف الأيمن، أغلِق عليه زاوية الدخول للعمق.',
      'لا تندفع بقدم ثابتة؛ أبطئ حامل الكرة حتى يعود الجناح العكسي للمساندة.',
    ],
    transitionBehavior: {
      attackToDefense: 'حوّل فوراً لإغلاق أقرب مسار مباشر نحو مرماك وتواصل مع الارتكاز.',
      defenseToAttack: 'وسّع الملعب فوراً خلال ثانية واحدة لتمنح الحارس منفذ خروج مضموناً.',
    },
    partnerRelationships: [
      {
        partnerId: 'inverted_winger',
        relationTitle: 'مثلث كسر الضغط الجانبي',
        coordinationRule: 'توسيع الليبرو على الخط يفتح مساحة هبوط الجناح العكسي بين الخطوط.',
      },
      {
        partnerId: 'anchor',
        relationTitle: 'تأمين التقدم',
        coordinationRule: 'لا يتقدم الليبرو للمساندة الهجومية إلا عند ثبات الارتكاز في العمق.',
      },
    ],
    commonMistakes: [
      'الوقوف قريباً من الحارس في قلب الملعب مما يخنق زاوية التمرير.',
      'التمرير المتسرّع نحو العمق المزدحم تحت الضغط.',
    ],
    correctDecisions: [
      {
        situation: 'الحارس يمتلك الكرة والخصم يضغط عالياً على العمق',
        mistake: 'البقاء قريباً من دائرة الوسط أو طلب الكرة وظهرك للخصم في العمق.',
        correctDecision: 'فتح عرض الملعب نحو الطرف الأيمن (x≈78–84, y≈72–76) لاستلام آمن.',
        whyItWorks: 'يُجبر الخصم على قطع مسافة أكبر للضغط ويفتح ممر التمرير للجناح العكسي الهابط.',
      },
    ],
  },
  {
    id: 'inverted_winger',
    formationId: '2-2-1',
    slotIndex: 4,
    slotId: 'm1',
    roleGroup: 'wing',
    code: 'INV',
    titleAr: 'الجناح العكسي',
    titleEn: 'Inverted Winger',
    identityLine: 'رابط الخطوط الذي يهبط للعمق النصفي لإنهاء الضغط ويغلق الممر الداخلي دفاعياً.',
    homePosition: { x: 66, y: 52 },
    preferredZones: [
      {
        id: 'inv_halfspace',
        label: 'المساحة النصفية بين الخطوط',
        x: 60,
        y: 56,
        rx: 15,
        ry: 12,
        guidance: 'تحرّك في الممر النصفي بين وسط الخصم ودفاعه لاستلام تمريرة الليبرو بزاوية مفتوحة.',
      },
    ],
    conditionalZones: [
      {
        id: 'inv_drop_triangle',
        label: 'الهبوط لصناعة مثلث البناء',
        x: 60,
        y: 62,
        rx: 12,
        ry: 9,
        guidance: 'عندما يضغط الخصم على الليبرو، اهبط 6 أمتار لصناعة مثلث تمرير واضح.',
      },
      {
        id: 'inv_far_run',
        label: 'الاختراق خلف ظهر الدفاع عند هبوط المهاجم الوهمي',
        x: 56,
        y: 30,
        rx: 16,
        ry: 11,
        guidance: 'عندما يسحب المهاجم الوهمي قلب الدفاع للخارج، انطلق قطرياً في المساحة الفارغة.',
      },
    ],
    highRiskZones: [
      {
        id: 'inv_hide_touchline',
        label: 'الاختباء العالي على الخط بدون زاوية',
        x: 84,
        y: 34,
        rx: 10,
        ry: 13,
        guidance: 'البقاء بعيداً عن الكرة أثناء ضغط الخصم يعزل الليبرو ويحرمه من خيار التمرير الداخلي.',
      },
    ],
    onBallResponsibilities: [
      'الدوران بنصف لفة نحو الجهة العكسية فور الاستلام بين الخطوط.',
      'تحويل اللعب إلى الجناح المقابل أو التمرير في العمق للمهاجم.',
    ],
    offBallResponsibilities: [
      'قراءة لحظة استلام الليبرو والهبوط في زاوية غير محجوبة بظل مدافع الخصم.',
      'الارتداد الدفاعي لإغلاق الممر الداخلي ومساعدة الليبرو في محاصرة الطرف.',
    ],
    pressingTriggers: [
      'عندما يُجبر الليبرو خصمه على التوقف على الطرف، اقترب فوراً لإكمال الكماشة وخطف الكرة.',
      'أغلق خط التمرير القطري نحو قلب الوسط قبل مطاردة الكرة.',
    ],
    transitionBehavior: {
      attackToDefense: 'ادخل للعمق النصفي فوراً لتضييق الملعب ومنع التمرير الطولي.',
      defenseToAttack: 'اعرض نفسك بين الخطوط أو انطلق في المساحة التي يفرّغها المهاجم الوهمي.',
    },
    partnerRelationships: [
      {
        partnerId: 'buildup_libero',
        relationTitle: 'جدار التمرير الأول',
        coordinationRule: 'عندما يستلم الليبرو على الطرف، يهبط الجناح العكسي داخل الممر النصفي فوراً.',
      },
      {
        partnerId: 'false_9',
        relationTitle: 'تبادل العمق والمساحة',
        coordinationRule: 'عندما يهبط المهاجم الوهمي لاستلام الكرة، يهاجم الجناح العكسي المساحة الأمامية.',
      },
    ],
    commonMistakes: [
      'الوقوف ثابتاً خلف مدافع الخصم دون صناعة زاوية تمرير.',
      'التأخر في العودة لإغلاق المساحة بين الليبرو والارتكاز دفاعياً.',
    ],
    correctDecisions: [
      {
        situation: 'ليبرو البناء استلم الكرة على الطرف ويقترب منه مهاجم الخصم',
        mistake: 'الوقوف عالياً على الخط أو الالتصاق بالعمق المزدحم.',
        correctDecision: 'الهبوط نحو المساحة النصفية (x≈58–64, y≈56–62) لإنشاء مثلث التمرير.',
        whyItWorks: 'يمنح الليبرو تمريرة قطرية قصيرة تكسر خط الضغط الأول وتفتح الجهة المقابلة.',
      },
    ],
  },
  {
    id: 'false_9',
    formationId: '2-2-1',
    slotIndex: 5,
    slotId: 'st',
    roleGroup: 'fwd',
    code: 'F9',
    titleAr: 'المهاجم الوهمي',
    titleEn: 'False 9',
    identityLine: 'محرّك المساحات الذي يسحب الدفاع بنزوله الذكي ويبدأ توجيه الضغط العالي.',
    homePosition: { x: 50, y: 26 },
    preferredZones: [
      {
        id: 'f9_pocket',
        label: 'الجيب الأمامي المركزي',
        x: 50,
        y: 30,
        rx: 18,
        ry: 11,
        guidance: 'تثبيت مدافعي الخصم ثم التحرك المفاجئ لاستلام الكرة أو تفريغ العمق للقادمين.',
      },
    ],
    conditionalZones: [
      {
        id: 'f9_drop_link',
        label: 'الهبوط لربط الوسط وكسر التكتل',
        x: 50,
        y: 44,
        rx: 16,
        ry: 10,
        guidance: 'عندما يُغلق الخصم العمق، اهبط لاستلام الكرة وإجبار قلب الدفاع على الاختيار بين ملاحقتك أو تركك حراً.',
      },
      {
        id: 'f9_pin_high',
        label: 'التمركز خلف الدفاع في 6v6 بلا تسلل',
        x: 52,
        y: 19,
        rx: 16,
        ry: 8,
        guidance: 'بسبب غياب التسلل، التمدّد قرب المرمى يطيل ملعب الخصم ويمنح الوسط مساحة تنفس.',
      },
    ],
    highRiskZones: [
      {
        id: 'f9_drop_too_deep',
        label: 'الهبوط المفرط إلى منطقة البناء',
        x: 50,
        y: 66,
        rx: 16,
        ry: 10,
        guidance: 'النزول العميق أكثر من اللازم يزاحم الوسط ويفقد الفريق أي تهديد خلف دفاع الخصم.',
      },
    ],
    onBallResponsibilities: [
      'الاستلام بلمسة واحدة وتمريرها للجناح المنطلق في المساحة المفتوحة.',
      'حماية الكرة بالجسم لثانية واحدة لانتظار صعود الجناح العكسي.',
    ],
    offBallResponsibilities: [
      'تمديد الملعب عمودياً لمنع دفاع الخصم من التقدم وخنق الوسط.',
      'التحرك في توقيت معاكس للجناح العكسي حتى لا يتصادما في نفس المربع.',
    ],
    pressingTriggers: [
      'ابدأ الضغط بقوس نحو الخط الجانبي لإغلاق التمرير لقلب وسط الخصم.',
      'عند استخلاص الكرة في الخلف، افتح فوراً زاوية تمرير عمودية لبدء المرتدة.',
    ],
    transitionBehavior: {
      attackToDefense: 'أغلق أول تمريرة عمودية لقلب الخصم لثلاث ثوانٍ حتى ينتظم الدفاع.',
      defenseToAttack: 'اطلب الكرة في المساحة المفتوحة بزاوية واضحة فور افتكاك الزملاء للكرة.',
    },
    partnerRelationships: [
      {
        partnerId: 'inverted_winger',
        relationTitle: 'ثنائية السحب والانطلاق',
        coordinationRule: 'عندما يهبط المهاجم الوهمي يسحب المدافع ويفتح العمق لانطلاقة الجناح العكسي.',
      },
      {
        partnerId: 'anchor',
        relationTitle: 'المخرج العمودي بعد الافتكاك',
        coordinationRule: 'عندما يستخلص الارتكاز أو الوسط الكرة، يوفّر المهاجم الوهمي هدفاً فورياً في العمق.',
      },
    ],
    commonMistakes: [
      'الهبوط في نفس وقت هبوط الجناح العكسي مما يسبب تكدّساً في منتصف الملعب.',
      'الوقوف ثابتاً بين مدافعي الخصم دون حركة فصل قبل التمريرة.',
    ],
    correctDecisions: [
      {
        situation: 'الوسط كسر ضغط الخصم ويستعد للتحول الأمامي',
        mistake: 'التراجع إلى منتصف الملعب وتضييق مساحة الهجوم.',
        correctDecision: 'التمدّد في العمق الأمامي (x≈48–54, y≈20–26) لسحب الدفاع وفتح ممر التمرير.',
        whyItWorks: 'يبقي مدافعي الخصم منشغلين بالعمق ويمنح الجناح والمهاجم خيارَي تمرير وإنهاء.',
      },
    ],
  },
];

const ROLE_DNA_CATALOG_EN: ReadonlyArray<RoleDnaProfile> = [
  {
    id: 'anchor',
    formationId: '2-2-1',
    slotIndex: 1,
    slotId: 'd2',
    roleGroup: 'def',
    code: 'ANC',
    titleAr: 'الارتكاز الدفاعي',
    titleEn: 'Anchor',
    identityLine: 'The safety valve who guards the central lane and reads danger in behind before the pass.',
    homePosition: { x: 34, y: 74 },
    preferredZones: [
      {
        id: 'anc_core',
        label: 'Central Shielding Axis',
        x: 42,
        y: 74,
        rx: 18,
        ry: 11,
        guidance: 'Hold position between the ball and the stationary striker while keeping both flanks in view.',
      },
    ],
    conditionalZones: [
      {
        id: 'anc_cover_right',
        label: 'Right Cover When Libero Steps',
        x: 54,
        y: 76,
        rx: 14,
        ry: 9,
        guidance: 'Slide into the central slot immediately whenever the Build-up Libero advances or presses wide.',
      },
      {
        id: 'anc_support_mid',
        label: 'Low Left Build-Up Support',
        x: 24,
        y: 66,
        rx: 12,
        ry: 10,
        guidance: 'When the right flank is shut down, offer a calm left-side angle for the goalkeeper.',
      },
    ],
    highRiskZones: [
      {
        id: 'anc_overcommit_wing',
        label: 'Double-Chasing Far Wing',
        x: 74,
        y: 58,
        rx: 14,
        ry: 12,
        guidance: 'High-risk zone unless a midfielder covers your slot — in no-offside 6v6 this leaves the striker 1v1.',
      },
    ],
    onBallResponsibilities: [
      'Play 1- or 2-touch passes to secure the first outlet safely in front of goal.',
      'Switch the point of attack to the open side whenever the press traps one flank.',
    ],
    offBallResponsibilities: [
      'Keep the target striker inside your vision cone and screen the vertical pass.',
      'Communicate calmly: call "Press!" to the carrier defender and "I have center!"',
    ],
    pressingTriggers: [
      'When an opponent receives facing away on the wing, your partner presses while you screen the inside lane.',
      'Step out to challenge only if the first line is beaten and the keeper covers behind you.',
    ],
    transitionBehavior: {
      attackToDefense: 'Drop two steps immediately to protect the central corridor before chasing the ball.',
      defenseToAttack: 'Open a safe support angle behind the ball carrier to allow clean recycling.',
    },
    partnerRelationships: [
      {
        partnerId: 'buildup_libero',
        relationTitle: 'Press-and-Cover Balance',
        coordinationRule: 'Whenever the Build-up Libero advances or presses wide, the Anchor locks the center.',
      },
      {
        partnerId: 'inverted_winger',
        relationTitle: 'Inside-Lane Pinch Trap',
        coordinationRule: 'The Inverted Winger tucking inside lets the Anchor stay glued to the striker.',
      },
    ],
    commonMistakes: [
      'Rushing toward the ball alongside the second defender and abandoning the center.',
      'Ball-watching and losing track of the stationary striker behind your shoulder.',
    ],
    correctDecisions: [
      {
        situation: 'Opponent attacks down the right flank with a striker waiting near the box',
        mistake: 'Sprinting out wide to double the ball on the touchline.',
        correctDecision: 'Hold the lane between ball and striker on the central axis (x≈46–50, y≈76–79).',
        whyItWorks: 'Forces the ball carrier into a dead angle wide and prevents the fatal diagonal cutback.',
      },
    ],
  },
  {
    id: 'buildup_libero',
    formationId: '2-2-1',
    slotIndex: 2,
    slotId: 'd1',
    roleGroup: 'def',
    code: 'LIB',
    titleAr: 'ليبرو البناء',
    titleEn: 'Build-up Libero',
    identityLine: 'The key to clean exits under pressure and the goalkeeper’s first wide safety outlet.',
    homePosition: { x: 74, y: 74 },
    preferredZones: [
      {
        id: 'lib_width',
        label: 'Right Expansion Lane',
        x: 80,
        y: 74,
        rx: 13,
        ry: 11,
        guidance: 'Stretch along the touchline to pull the pressing striker out and break the first wave.',
      },
    ],
    conditionalZones: [
      {
        id: 'lib_carry',
        label: 'Carry Forward vs Passive Block',
        x: 74,
        y: 58,
        rx: 12,
        ry: 10,
        guidance: 'If the opponent drops off and the Anchor locks the rear, dribble forward to force a midfield commit.',
      },
      {
        id: 'lib_press_wide',
        label: 'Shut Down Wide Flank Angle',
        x: 72,
        y: 63,
        rx: 12,
        ry: 9,
        guidance: 'When the ball reaches their wing, step out to block the inside lane while the Anchor covers behind.',
      },
    ],
    highRiskZones: [
      {
        id: 'lib_center_bunch',
        label: 'Bunching Centrally by Goal',
        x: 52,
        y: 72,
        rx: 13,
        ry: 9,
        guidance: 'Drifting toward the middle during build-up lets a single opponent striker block two lanes at once.',
      },
    ],
    onBallResponsibilities: [
      'Receive with an open body shape to see both the Inverted Winger and False 9.',
      'Pass sharply into the triangle to beat the press instead of forcing balls into a crowded middle.',
    ],
    offBallResponsibilities: [
      'Sprint wide toward the touchline the moment your goalkeeper secures possession.',
      'Recover rapidly into the defensive line as soon as possession is lost.',
    ],
    pressingTriggers: [
      'When their winger controls on the right flank, close the inside passing angle first.',
      'Never lunge recklessly; delay the carrier until the Inverted Winger arrives to double.',
    ],
    transitionBehavior: {
      attackToDefense: 'Immediately seal the shortest direct line to your goal and alert the Anchor.',
      defenseToAttack: 'Stretch the pitch within one second so the goalkeeper always has a guaranteed exit.',
    },
    partnerRelationships: [
      {
        partnerId: 'inverted_winger',
        relationTitle: 'Side-Channel Escape Triangle',
        coordinationRule: 'Libero touchline width opens the half-space pocket for the Inverted Winger to drop.',
      },
      {
        partnerId: 'anchor',
        relationTitle: 'Secured Progression',
        coordinationRule: 'Only join the attack ahead of midfield when the Anchor is holding the middle.',
      },
    ],
    commonMistakes: [
      'Standing close to the goalkeeper in the center and suffocating passing angles.',
      'Forcing rushed passes into a congested center under pressure.',
    ],
    correctDecisions: [
      {
        situation: 'Goalkeeper has the ball while the opponent presses centrally',
        mistake: 'Hovering near the center circle or asking for the ball with your back turned.',
        correctDecision: 'Open wide to the right touchline (x≈78–84, y≈72–76) for an unpressured reception.',
        whyItWorks: 'Forces the presser to cover extra ground and opens the diagonal lane to the dropping winger.',
      },
    ],
  },
  {
    id: 'inverted_winger',
    formationId: '2-2-1',
    slotIndex: 4,
    slotId: 'm1',
    roleGroup: 'wing',
    code: 'INV',
    titleAr: 'الجناح العكسي',
    titleEn: 'Inverted Winger',
    identityLine: 'The connector who drops into the half-space to break pressure and seals the inside lane defensively.',
    homePosition: { x: 66, y: 52 },
    preferredZones: [
      {
        id: 'inv_halfspace',
        label: 'Half-Space Pocket',
        x: 60,
        y: 56,
        rx: 15,
        ry: 12,
        guidance: 'Find the pocket between their midfield and defense to receive from the Libero facing forward.',
      },
    ],
    conditionalZones: [
      {
        id: 'inv_drop_triangle',
        label: 'Drop to Form Build-Up Triangle',
        x: 60,
        y: 62,
        rx: 12,
        ry: 9,
        guidance: 'When the Libero comes under pressure, drop 6 yards to complete a crisp passing triangle.',
      },
      {
        id: 'inv_far_run',
        label: 'Penetrate Behind When False 9 Drops',
        x: 56,
        y: 30,
        rx: 16,
        ry: 11,
        guidance: 'When the False 9 drags a center-back out, sprint diagonally into the vacated space.',
      },
    ],
    highRiskZones: [
      {
        id: 'inv_hide_touchline',
        label: 'Hiding High & Flat on Touchline',
        x: 84,
        y: 34,
        rx: 10,
        ry: 13,
        guidance: 'Staying isolated upfield during build-up strands the Libero with no inside link.',
      },
    ],
    onBallResponsibilities: [
      'Open on the half-turn toward the far side immediately upon receiving between the lines.',
      'Switch play to the opposite flank or slide a through-ball to the striker.',
    ],
    offBallResponsibilities: [
      'Time your drop out of the defender’s cover shadow the instant the Libero gets the ball.',
      'Track back inside to seal the half-space and help trap wide attackers.',
    ],
    pressingTriggers: [
      'Once the Libero slows the opponent wide, close in fast to complete the touchline trap.',
      'Screen the diagonal pass into central midfield before lunging for the ball.',
    ],
    transitionBehavior: {
      attackToDefense: 'Tuck into the half-space immediately to compact the pitch and deny vertical passes.',
      defenseToAttack: 'Show between the lines or attack the depth vacated by the False 9.',
    },
    partnerRelationships: [
      {
        partnerId: 'buildup_libero',
        relationTitle: 'First Passing Wall',
        coordinationRule: 'When the Libero receives wide, the Inverted Winger drops into the half-space pocket.',
      },
      {
        partnerId: 'false_9',
        relationTitle: 'Depth-for-Pocket Rotation',
        coordinationRule: 'When the False 9 checks short to link, the Inverted Winger attacks space in behind.',
      },
    ],
    commonMistakes: [
      'Standing stationary behind a marker without offering a clear passing angle.',
      'Being slow to tuck inside and leave a gap between Libero and Anchor.',
    ],
    correctDecisions: [
      {
        situation: 'Build-up Libero receives on the flank as the presser closes down',
        mistake: 'Waiting high on the touchline or crowding the middle.',
        correctDecision: 'Drop into the half-space pocket (x≈58–64, y≈56–62) to complete the triangle.',
        whyItWorks: 'Gives the Libero a clean diagonal bounce pass that breaks the first line and opens the weak side.',
      },
    ],
  },
  {
    id: 'false_9',
    formationId: '2-2-1',
    slotIndex: 5,
    slotId: 'st',
    roleGroup: 'fwd',
    code: 'F9',
    titleAr: 'المهاجم الوهمي',
    titleEn: 'False 9',
    identityLine: 'The space manipulator who pulls defenders out with smart drops and triggers the high press.',
    homePosition: { x: 50, y: 26 },
    preferredZones: [
      {
        id: 'f9_pocket',
        label: 'Central Attacking Pocket',
        x: 50,
        y: 30,
        rx: 18,
        ry: 11,
        guidance: 'Pin the center-backs first, then peel off to receive or clear central depth for runners.',
      },
    ],
    conditionalZones: [
      {
        id: 'f9_drop_link',
        label: 'Drop to Link Midfield',
        x: 50,
        y: 44,
        rx: 16,
        ry: 10,
        guidance: 'Against a compact block, check short to force the defender to step out or let you turn.',
      },
      {
        id: 'f9_pin_high',
        label: 'Pin Deep in No-Offside 6v6',
        x: 52,
        y: 19,
        rx: 16,
        ry: 8,
        guidance: 'With no offside rule, stretching near goal lengthens their block and opens midfield breathing room.',
      },
    ],
    highRiskZones: [
      {
        id: 'f9_drop_too_deep',
        label: 'Over-Dropping Into Build-Up',
        x: 50,
        y: 66,
        rx: 16,
        ry: 10,
        guidance: 'Dropping all the way into defense crowds midfield and removes any threat behind their line.',
      },
    ],
    onBallResponsibilities: [
      'Lay off with one touch into the path of the winger bursting forward.',
      'Shield the ball briefly to let the Inverted Winger join the attack.',
    ],
    offBallResponsibilities: [
      'Stretch the pitch vertically so opponent defenders cannot step up and suffocate midfield.',
      'Move in opposite timing to the Inverted Winger so you never occupy the same square.',
    ],
    pressingTriggers: [
      'Curve your press toward the touchline to cut off the central midfielder.',
      'When your defense wins the ball back, immediately offer a vertical outlet in depth.',
    ],
    transitionBehavior: {
      attackToDefense: 'Screen the first vertical pass into their pivot for 3 seconds while your defense resets.',
      defenseToAttack: 'Show into open space at a clean angle the moment teammates win possession.',
    },
    partnerRelationships: [
      {
        partnerId: 'inverted_winger',
        relationTitle: 'Drag-and-Dart Duo',
        coordinationRule: 'Checking short pulls the defender out and opens depth for the Inverted Winger.',
      },
      {
        partnerId: 'anchor',
        relationTitle: 'Vertical Counter Outlet',
        coordinationRule: 'When the Anchor intercepts, the False 9 provides an instant forward target.',
      },
    ],
    commonMistakes: [
      'Dropping at the exact same moment as the Inverted Winger, causing central congestion.',
      'Standing flat between center-backs without separating right before the pass.',
    ],
    correctDecisions: [
      {
        situation: 'Midfield broke the press and prepares to play forward',
        mistake: 'Dropping back into midfield and shrinking your own attacking space.',
        correctDecision: 'Stretch high in the central pocket (x≈48–54, y≈20–26) to pin defenders.',
        whyItWorks: 'Occupies their back line and creates passing and finishing lanes for both runners.',
      },
    ],
  },
];

export function getRoleDnaCatalog(lang: AppLang = 'ar'): ReadonlyArray<RoleDnaProfile> {
  return lang === 'en' ? ROLE_DNA_CATALOG_EN : ROLE_DNA_CATALOG;
}

export function getRoleDnaById(roleId: BlackBoxRoleId, lang: AppLang = 'ar'): RoleDnaProfile {
  const cat = getRoleDnaCatalog(lang);
  return cat.find((r) => r.id === roleId) || cat[0];
}

/**
 * Connects Role DNA directly with the existing `FORMATIONS_CATALOG` & `getRoleSpotlightSequence`
 * from `src/tacticsData.ts` so both systems share one tactical source of truth.
 */
export function resolveRoleWithFormationSlot(
  roleId: BlackBoxRoleId,
  lang: AppLang = 'ar'
): {
  dna: RoleDnaProfile;
  slot: FormationSlotDef;
  legacySpotlightRule: string;
} {
  const dna = getRoleDnaById(roleId, lang);
  const form = getFormationDef('6v6', dna.formationId);
  const slot = form.slots.find((s) => s.id === dna.slotId) || form.slots[dna.slotIndex] || form.slots[1];
  const slotIdxInForm = Math.max(0, form.slots.findIndex((s) => s.id === slot.id));
  const spotlight = getRoleSpotlightSequence('6v6', dna.formationId, slotIdxInForm);
  return {
    dna,
    slot,
    legacySpotlightRule: spotlight.goldenRule,
  };
}

/**
 * Transparent, explainable football rules evaluating synergies and tactical warnings
 * for any combination of active MVP roles (never invents unsupported percentages).
 */
export function evaluateRolePairings(
  selectedRoleIds: ReadonlyArray<BlackBoxRoleId>,
  lang: AppLang = 'ar'
): RolePairingReport {
  const unique = Array.from(new Set(selectedRoleIds));
  const has = (id: BlackBoxRoleId) => unique.includes(id);
  const isEnLang = lang === 'en';

  const synergies: RoleRuleEvaluationItem[] = [];
  const warnings: RoleRuleEvaluationItem[] = [];

  if (has('anchor') && has('buildup_libero')) {
    synergies.push(
      isEnLang
        ? {
            id: 'syn_anchor_libero',
            kind: 'synergy',
            roles: ['anchor', 'buildup_libero'],
            title: 'Balanced Press & Rear Cover',
            explanation:
              'Having the Anchor holding centrally frees the Build-up Libero to widen the pitch or step out wide without exposing goal.',
            tacticalAdjustment: 'Clear rule: when the Libero steps forward or wide, the Anchor automatically locks the center.',
          }
        : {
            id: 'syn_anchor_libero',
            kind: 'synergy',
            roles: ['anchor', 'buildup_libero'],
            title: 'تناغم الضغط والتغطية الخلفية',
            explanation:
              'يمنح وجود الارتكاز الدفاعي حرية مدروسة لليبرو البناء كي يوسّع الملعب أو يضغط على الطرف دون انكشاف العمق.',
            tacticalAdjustment: 'قاعدة واضحة: خروج الليبرو للأمام أو الطرف يعني ثبات الارتكاز تلقائياً أمام المرمى.',
          }
    );
  }

  if (has('buildup_libero') && has('inverted_winger')) {
    synergies.push(
      isEnLang
        ? {
            id: 'syn_libero_inverted',
            kind: 'synergy',
            roles: ['buildup_libero', 'inverted_winger'],
            title: 'Press-Breaking Escape Triangle',
            explanation:
              'As the Build-up Libero opens wide on the touchline, the half-space clears for the Inverted Winger to drop and break the first wave.',
            tacticalAdjustment: 'The Inverted Winger should wait until the Libero secures the first touch before sprinting ahead.',
          }
        : {
            id: 'syn_libero_inverted',
            kind: 'synergy',
            roles: ['buildup_libero', 'inverted_winger'],
            title: 'مثلث الخروج بالكرة تحت الضغط',
            explanation:
              'عندما يفتح ليبرو البناء عرض الملعب، يفرّغ الممر النصفي لهبوط الجناح العكسي فيتكوّن مثلث تمرير يكسر الضغط الأول.',
            tacticalAdjustment: 'لا يصعد الجناح العكسي بعيداً قبل أن يؤمّن الليبرو الاستلام الأول.',
          }
    );
  }

  if (has('false_9') && has('inverted_winger')) {
    synergies.push(
      isEnLang
        ? {
            id: 'syn_f9_inverted',
            kind: 'synergy',
            roles: ['false_9', 'inverted_winger'],
            title: 'Depth-for-Pocket Exchange',
            explanation:
              'The False 9 checking short drags out the opponent center-back, opening the diagonal sprint lane for the Inverted Winger.',
            tacticalAdjustment: 'Move in opposite timing: one checks toward the ball while the other attacks space in behind.',
          }
        : {
            id: 'syn_f9_inverted',
            kind: 'synergy',
            roles: ['false_9', 'inverted_winger'],
            title: 'تبادل العمق والمساحة الأمامية',
            explanation:
              'نزول المهاجم الوهمي يسحب قلب دفاع الخصم، ما يفتح المساحة القطرية أمام انطلاقة الجناح العكسي.',
            tacticalAdjustment: 'تحرّكا بتوقيت متعاكس: واحد يهبط للاستلام والثاني يهاجم المساحة خلف الدفاع.',
          }
    );
  }

  // Transparent tactical warnings (role conflicts or uncovered structural risks)
  if (has('buildup_libero') && !has('anchor')) {
    warnings.push(
      isEnLang
        ? {
            id: 'warn_libero_without_anchor',
            kind: 'warning',
            roles: ['buildup_libero'],
            title: 'Central Exposure When Libero Steps Up',
            explanation:
              'Activating the Build-up Libero without an Anchor holding the middle increases counter-attack exposure in no-offside 6v6.',
            tacticalAdjustment: 'Limit the Libero’s forward runs past halfway or activate the Anchor to guard behind.',
          }
        : {
            id: 'warn_libero_without_anchor',
            kind: 'warning',
            roles: ['buildup_libero'],
            title: 'تحذير انكشاف العمق عند تقدم الليبرو',
            explanation:
              'تفعيل ليبرو البناء دون تثبيت دور الارتكاز الدفاعي يزيد خطر الهجمات المرتدة في عمق 6v6 عند فقدان الكرة.',
            tacticalAdjustment: 'قلّل تقدم الليبرو بعد منتصف الملعب أو فعّل دور الارتكاز الدفاعي لحماية الظهر.',
          }
    );
  }

  if (has('false_9') && has('inverted_winger') && !has('buildup_libero')) {
    warnings.push(
      isEnLang
        ? {
            id: 'warn_central_pocket_crowding',
            kind: 'warning',
            roles: ['false_9', 'inverted_winger'],
            title: 'Inner-Channel Crowding Risk',
            explanation:
              'Both the Inverted Winger and False 9 naturally drift inward; without a wide Libero, passing angles can compress.',
            tacticalAdjustment: 'When the Inverted Winger tucks inside, keep the False 9 high to stretch the back line.',
          }
        : {
            id: 'warn_central_pocket_crowding',
            kind: 'warning',
            roles: ['false_9', 'inverted_winger'],
            title: 'تنبيه ازدحام الممر الداخلي',
            explanation:
              'يميل الجناح العكسي والمهاجم الوهمي للدخول إلى العمق معاً؛ بدون ليبرو يوسّع الطرف قد تضيق زوايا التمرير.',
            tacticalAdjustment: 'إذا دخل الجناح العكسي للقلب، حافظ على بقاء المهاجم الوهمي عالياً لتمديد الدفاع.',
          }
    );
  }

  if (has('anchor') && has('false_9') && !has('inverted_winger') && !has('buildup_libero')) {
    warnings.push(
      isEnLang
        ? {
            id: 'warn_vertical_gap',
            kind: 'warning',
            roles: ['anchor', 'false_9'],
            title: 'Linkage Gap Between Defense & Forward',
            explanation:
              'The Anchor sits deep while the False 9 stays high; without a midfield connector, long passes become easier to intercept.',
            tacticalAdjustment: 'Add the Inverted Winger or Build-up Libero to create an intermediate passing station.',
          }
        : {
            id: 'warn_vertical_gap',
            kind: 'warning',
            roles: ['anchor', 'false_9'],
            title: 'فجوة ربط بين العمق والهجوم',
            explanation:
              'الارتكاز متمركز في الثلث الدفاعي والمهاجم الوهمي في الأمام؛ بدون لاعب رابط في الوسط تصبح التمريرة الطويلة أسهل للقطع.',
            tacticalAdjustment: 'أشرك الجناح العكسي أو ليبرو البناء لخلق محطة تمرير وسيطة بين الخطين.',
          }
    );
  }

  return {
    activeRoles: unique,
    synergies,
    warnings,
  };
}
