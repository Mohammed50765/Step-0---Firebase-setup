import {
  FORMATIONS_CATALOG,
  PITCH_SIZE_META,
  ROLE_10_SCENARIO,
  TACTICAL_SCENARIOS_10,
  getFormationDef,
  type PitchSizeId,
  type ScenarioDef,
  type TacticalArrow,
  type TacticalKeyframe,
  type TacticalZone,
} from './tacticsData';
import type { TacticalRoleId } from './tacticsRoles';

export interface PosXY {
  x: number;
  y: number;
}

interface FrameDeltaSpec {
  title: string;
  narration: string;
  durationMs?: number;
  ourOverrides?: Record<number, PosXY>;
  oppOverrides?: Record<number, PosXY>;
  ourShiftY?: number;
  oppShiftY?: number;
  ourCompressX?: number;
  ball: PosXY;
  activeIndices: number[];
  arrows: TacticalArrow[];
  zones?: TacticalZone[];
  triangles?: Array<[number, number, number]>;
}

function clamp(v: number, min = 4, max = 96): number {
  return Math.max(min, Math.min(max, Math.round(v * 10) / 10));
}

function buildFormationScenarioFrames(
  size: PitchSizeId,
  formationId: string,
  specs: FrameDeltaSpec[]
): TacticalKeyframe[] {
  const form = getFormationDef(size, formationId);
  const baseOur = form.slots.map((s) => ({ x: s.x, y: s.y }));
  const baseOpp = form.oppDefault.map((o) => ({ x: o.x, y: o.y }));

  return specs.map((sp) => {
    const ourPos = baseOur.map((p, idx) => {
      if (sp.ourOverrides && sp.ourOverrides[idx]) {
        return { x: clamp(sp.ourOverrides[idx].x), y: clamp(sp.ourOverrides[idx].y) };
      }
      if (idx === 0) return { ...p };
      const cx = typeof sp.ourCompressX === 'number' ? 50 + (p.x - 50) * sp.ourCompressX : p.x;
      const cy = typeof sp.ourShiftY === 'number' ? p.y + sp.ourShiftY : p.y;
      return { x: clamp(cx), y: clamp(cy, 10, 88) };
    });

    const oppPos = baseOpp.map((o, idx) => {
      if (sp.oppOverrides && sp.oppOverrides[idx]) {
        return { x: clamp(sp.oppOverrides[idx].x), y: clamp(sp.oppOverrides[idx].y) };
      }
      if (idx === 0) return { ...o };
      const oy = typeof sp.oppShiftY === 'number' ? o.y + sp.oppShiftY : o.y;
      return { x: clamp(o.x), y: clamp(oy, 10, 84) };
    });

    return {
      title: sp.title,
      narration: sp.narration,
      durationMs: sp.durationMs ?? 2600,
      ourPos,
      oppPos,
      ball: { x: clamp(sp.ball.x, 3, 97), y: clamp(sp.ball.y, 3, 97) },
      activeIndices: sp.activeIndices,
      arrows: sp.arrows,
      zones: sp.zones,
      triangles: sp.triangles,
    };
  });
}

// ==================== EXTRA 6v6 SCENARIOS (AUGMENTING EXISTING 11) ====================

const EXTRA_6V6_SCENARIOS: ScenarioDef[] = [
  {
    id: '6v6_third_man_wall',
    index: 11,
    icon: '🔺',
    title: 'تمريرة الرجل الثالث في 6v6 (كسر الرقابة)',
    category: 'هجومي',
    size: '6v6',
    formationId: '2-2-1',
    involvedRoles: ['RB', 'ST', 'RM', 'LM'],
    summary: 'استخدام المهاجم كجدار لتهيئة الكرة للاعب الوسط القادم بوجه مفتوح نحو المرمى',
    expectedOutcome: 'استلام لاعب الوسط الكرة بزاوية مفتوحة خلف خط وسط الخصم في موقف تسديد أو تمرير مباشر.',
    wrongExecution: 'إجبار المدافع على تمريرة مباشرة مقطوعة للاعب الوسط المراقَب من ظهره.',
    correctExecution: 'تمرير عمودي للمهاجم الثابت → تهيئة فورية بلمسة واحدة للاعب الوسط المنطلق من الخلف.',
    coachingCue: 'المهاجم يطلب بالقدم، والوسط ينطلق لحظة خروج الكرة من قدم المدافع وليس بعدها!',
    workingConditions: 'عندما يراقب الخصم لاعب وسطنا رجل لرجل ويترك خط التمرير للمهاجم مفتوحاً.',
    opponentReaction: 'إذا تراجع قلب دفاع الخصم مع المهاجم، يتوقف صانع اللعب عند قوس الجزاء للتسديد المباشر.',
    guide: {
      situation: 'الخصم يضغط رقابة لصيقة على خط الوسط ويمنع التمرير المباشر للاعب الوسط.',
      roles: 'المدافع الأيمن يمرر للمهاجم (الجدار)، المهاجم يهيئ بلمسة واحدة، والوسط الأيسر ينطلق كرجل ثالث.',
      whereMove: 'المهاجم يهبط خطوتين لسحب المدافع، والوسط الأيسر يخترق العمق خلف رقابته.',
      whenMove: 'ينطلق الرجل الثالث لحظة انطلاق التمريرة نحو المهاجم.',
      ballPath: 'RB → ST (لمسة واحدة للخلف) → LM القادم بوجه مفتوح → تسديد أو تمرير لـ RM.',
      goal: 'تحرير لاعب مواجه للمرمى خلف خط ضغط الخصم دون مخاطرة.',
      commonMistake: 'دوران المهاجم وهو محاصر بدل التهيئة السريعة للقادم من الخلف.',
    },
    frames: buildFormationScenarioFrames('6v6', '2-2-1', [
      {
        title: '1. تثبيت الرقابة وفتح خط التمرير للمهاجم',
        narration: 'يفتح المدافع الأيمن زاوية تمرير عمودية بينما يهبط المهاجم خطوتين ⟦ليكون جدار التهيئة (Wall)⟧.',
        ourOverrides: { 1: { x: 76, y: 70 }, 5: { x: 52, y: 34 }, 4: { x: 34, y: 52 }, 3: { x: 80, y: 42 } },
        oppShiftY: 4,
        ball: { x: 75, y: 68 },
        activeIndices: [1, 5, 4],
        arrows: [{ from: [76, 70], to: [52, 34], kind: 'ball' }],
        zones: [{ x: 52, y: 34, r: 10, label: 'محطة الجدار', color: 'gold' }],
      },
      {
        title: '2. تهيئة بلمسة واحدة وانطلاق الرجل الثالث',
        narration: 'يهيئ المهاجم الكرة بلمسة ناعمة للعمق ⟦في مسار انطلاق الوسط الأيسر⟧ الذي كسر رقابته بذكاء!',
        ourOverrides: { 1: { x: 72, y: 64 }, 5: { x: 54, y: 32 }, 4: { x: 46, y: 38 }, 3: { x: 78, y: 26 } },
        oppShiftY: 2,
        ball: { x: 46, y: 37 },
        activeIndices: [5, 4, 3],
        arrows: [
          { from: [52, 34], to: [46, 38], kind: 'ball' },
          { from: [34, 52], to: [46, 38], kind: 'run' },
          { from: [80, 42], to: [78, 26], kind: 'run' },
        ],
        triangles: [[1, 5, 4]],
      },
      {
        title: '3. مواجهة المرمى والإنهاء أو التمرير للجناح الحر',
        narration: 'يستلم الرجل الثالث بوجه مفتوح نحو المرمى ويمرر للجناح الأيمن الحر ⟦لإنهاء الهجمة بسهولة⟧!',
        ourOverrides: { 1: { x: 66, y: 62 }, 2: { x: 36, y: 64 }, 4: { x: 48, y: 30 }, 3: { x: 68, y: 18 }, 5: { x: 42, y: 18 } },
        oppShiftY: -2,
        ball: { x: 66, y: 16 },
        activeIndices: [4, 3, 5],
        arrows: [
          { from: [48, 30], to: [68, 18], kind: 'ball' },
          { from: [68, 18], to: [52, 10], kind: 'ball' },
        ],
        zones: [{ x: 68, y: 18, r: 10, label: 'انفراد الرجل الثالث ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '6v6_protect_lead_clock',
    index: 12,
    icon: '⏳',
    title: 'حماية التقدم في آخر دقيقتين (6v6)',
    category: 'مواقف حاسمة',
    size: '6v6',
    formationId: '3-1-1',
    involvedRoles: ['GK', 'RB', 'CB', 'LB', 'DM6', 'ST'],
    summary: 'التحول لكتلة 3-1-1 محكمة وتدوير الكرة بأمان على الأطراف مع منع المرتدة',
    expectedOutcome: 'استنزاف الوقت والضغط دون منح الخصم أي تسديدة مركزية واضحة.',
    wrongExecution: 'الاندفاع لتسجيل هدف إضافي وفقدان الكرة بالعمق ليتلقى الفريق هدف التعادل.',
    correctExecution: 'إغلاق العمق بثلاثي دفاع + محور، والاحتفاظ بالكرة في زوايا آمنة عند الاستحواذ.',
    coachingCue: 'لا تمريرة مخاطِرة بالعمق — إذا ضُغطت أعدها للحارس أو غيّر الجهة للطرف الفارغ!',
    workingConditions: 'عند التقدم بفارق هدف في آخر 2–4 دقائق من مباراة سداسي.',
    opponentReaction: 'إذا تقدّم حارس الخصم كـ «حارس طائر»، ينطلق المهاجم فوراً للتسديد في المرمى الخالي عند أول قطع.',
    guide: {
      situation: 'متقدمون بفارق هدف واحد والخصم يرمي بكل ثقله للهجوم.',
      roles: 'ثلاثي دفاع متقارب، محور يغلق قوس الجزاء، ومهاجم يؤخر بناء الخصم ويستلم كرات التنفس.',
      whereMove: 'انكماش جماعي نحو العمق مع ترك المساحات غير الخطيرة على الخط الجانبي.',
      whenMove: 'بمجرد فقدان الكرة نغلق العمق خلال ثانيتين دون اندفاع فردي.',
      ballPath: 'عند القطع: تمريرة آمنة للظهير الحر → المحور → تدوير هادئ لاستنزاف الضغط.',
      goal: 'إغلاق زوايا التسديد وتأمين الفوز بهدوء وذكاء.',
      commonMistake: 'التشتيت العشوائي السريع الذي يعيد الكرة للخصم فوراً كل 5 ثوانٍ.',
    },
    frames: buildFormationScenarioFrames('6v6', '3-1-1', [
      {
        title: '1. جدار 3-1-1 المتماسك وإغلاق قوس التسديد',
        narration: 'يتقارب ثلاثي الدفاع مع المحور لإغلاق ⟦كل ممر تسديد مركزي⟧ وإجبار الخصم على التمرير الجانبي.',
        ourOverrides: { 1: { x: 68, y: 74 }, 2: { x: 50, y: 78 }, 3: { x: 32, y: 74 }, 4: { x: 50, y: 60 }, 5: { x: 50, y: 42 } },
        oppShiftY: 16,
        ball: { x: 76, y: 54 },
        activeIndices: [1, 2, 3, 4],
        arrows: [
          { from: [78, 71], to: [68, 74], kind: 'cover' },
          { from: [22, 71], to: [32, 74], kind: 'cover' },
        ],
        zones: [{ x: 50, y: 68, r: 15, label: 'عمق محصّن', color: 'rose' }],
      },
      {
        title: '2. قطع الكرة والتهدئة الذكية بدل التشتيت',
        narration: 'يقطع المحور التمريرة ويمررها بهدوء للظهير الأيسر الحر ⟦بدلاً من التشتيت العشوائي⟧.',
        ourOverrides: { 1: { x: 74, y: 70 }, 2: { x: 50, y: 76 }, 3: { x: 20, y: 68 }, 4: { x: 52, y: 58 }, 5: { x: 46, y: 36 } },
        oppShiftY: 18,
        ball: { x: 22, y: 67 },
        activeIndices: [4, 3, 0],
        arrows: [
          { from: [52, 58], to: [20, 68], kind: 'ball' },
          { from: [32, 74], to: [20, 68], kind: 'run' },
        ],
        triangles: [[0, 2, 3]],
      },
      {
        title: '3. تدوير الكرة الآمن واستهلاك ضغط الخصم',
        narration: 'يدوّر الفريق الكرة في مثلث آمن على الطرف وبمساعدة الحارس ⟦لاستنزاف طاقة الخصم وتثبيت الفوز⟧ ✓',
        ourOverrides: { 0: { x: 46, y: 88 }, 1: { x: 78, y: 66 }, 2: { x: 52, y: 74 }, 3: { x: 20, y: 62 }, 4: { x: 38, y: 50 }, 5: { x: 64, y: 30 } },
        oppShiftY: 14,
        ball: { x: 76, y: 65 },
        activeIndices: [3, 2, 1],
        arrows: [
          { from: [20, 62], to: [52, 74], kind: 'ball' },
          { from: [52, 74], to: [78, 66], kind: 'ball' },
        ],
        zones: [{ x: 78, y: 66, r: 11, label: 'تحكّم بالرتم ✓', color: 'emerald' }],
      },
    ]),
  },
];

// ==================== DEDICATED 7v7 SCENARIO LIBRARY (12 SCENARIOS) ====================

export const TACTICAL_SCENARIOS_7V7: ScenarioDef[] = [
  {
    id: '7v7_buildup_two_cb',
    index: 1,
    icon: '🧤',
    title: 'البناء من الخلف بمدافعين ضد الضغط العالي (7v7)',
    category: 'هجومي',
    size: '7v7',
    formationId: '2-3-1',
    involvedRoles: ['GK', 'RCB', 'LCB', 'CAM10', 'RW', 'LW'],
    summary: 'استخدام عرض ملعب 7v7 لتوسيع قلبي الدفاع وهبوط صانع اللعب لكسر ضغط المهاجمين',
    expectedOutcome: 'كسر خط الضغط الأول والوصول للجناح الحر بمساحة واسعة في نصف الخصم.',
    wrongExecution: 'وقوف المدافعين متقاربين داخل الصندوق وتمرير كرة بطيئة بالعمق.',
    correctExecution: 'فتح عرض الملعب لـ RCB/LCB، هبوط CAM10 خارج ظل الضغط، وتحويل اللعب للجناح.',
    coachingCue: 'عندما يضغط الخصم بلاعبين على مدافعينا، الحارس + صانع اللعب يصنعان تفوق 4 ضد 2!',
    workingConditions: 'ركلة مرمى أو بدء لعب من الخلف ضد خصم يضغط في 7v7.',
    opponentReaction: 'إذا طارد محور الخصم صانع اللعب للخلف، يمرر المدافع مباشرة للمهاجم في العمق الفارغ.',
    guide: {
      situation: 'الخصم يضغط بمهاجم وجناحين لمنعنا من الخروج بالكرة في 7v7.',
      roles: 'الحارس يبدأ البناء، المدافعان يفتحان العرض، صانع اللعب يهبط بين الخطوط، والجناحان يمدّان الملعب.',
      whereMove: 'المدافعان نحو زوايا الصندوق، صانع اللعب إلى عمق الدائرة خلف ضغط الخصم.',
      whenMove: 'فور استلام الحارس للكرة وقبل إغلاق الزوايا.',
      ballPath: 'GK → RCB → CAM10 الهابط → RW المنطلق على الطرف الأيمن.',
      goal: 'كسر الضغط العالي بهدوء والانتقال لنصف الخصم بتفوق عددي.',
      commonMistake: 'إرسال كرة طويلة عشوائية كل مرة عند أول ضغط.',
    },
    frames: buildFormationScenarioFrames('7v7', '2-3-1', [
      {
        title: '1. توسيع المدافعين وخلق مثلث البناء مع الحارس',
        narration: 'يتوسع المدافعان الأيمن والأيسر نحو الأطراف ⟦لفتح ممر العمق وإجبار الخصم على التباعد⟧.',
        ourOverrides: { 1: { x: 80, y: 78 }, 2: { x: 20, y: 78 }, 4: { x: 50, y: 60 } },
        oppShiftY: 12,
        ball: { x: 50, y: 88 },
        activeIndices: [0, 1, 2],
        arrows: [
          { from: [50, 91], to: [80, 78], kind: 'ball' },
          { from: [68, 75], to: [80, 78], kind: 'run' },
          { from: [32, 75], to: [20, 78], kind: 'run' },
        ],
        triangles: [[0, 1, 4]],
      },
      {
        title: '2. هبوط صانع اللعب خارج ظل التغطية',
        narration: 'يستلم المدافع الأيمن ويمرر لصانع اللعب الذي تحرك بذكاء ⟦خارج ظل ضغط المهاجم⟧.',
        ourOverrides: { 1: { x: 80, y: 75 }, 2: { x: 24, y: 76 }, 4: { x: 56, y: 58 }, 3: { x: 86, y: 42 }, 5: { x: 16, y: 44 } },
        oppShiftY: 14,
        ball: { x: 56, y: 58 },
        activeIndices: [1, 4, 3],
        arrows: [
          { from: [80, 75], to: [56, 58], kind: 'ball' },
          { from: [82, 50], to: [86, 42], kind: 'run' },
        ],
        zones: [{ x: 56, y: 58, r: 10, label: 'كسر الخط الأول', color: 'cyan' }],
      },
      {
        title: '3. تمريرة قطرية للجناح المنطلق واختراق الطرف',
        narration: 'يدور صانع اللعب بنصف التفافة ويمرر للجناح الأيمن الحر ⟦مع انطلاق المهاجم في العمق⟧ ✓',
        ourOverrides: { 1: { x: 74, y: 68 }, 2: { x: 32, y: 70 }, 4: { x: 54, y: 48 }, 3: { x: 84, y: 28 }, 5: { x: 26, y: 32 }, 6: { x: 48, y: 18 } },
        oppShiftY: 4,
        ball: { x: 83, y: 29 },
        activeIndices: [4, 3, 6],
        arrows: [
          { from: [56, 58], to: [84, 28], kind: 'ball' },
          { from: [50, 22], to: [48, 18], kind: 'run' },
        ],
        zones: [{ x: 84, y: 28, r: 10, label: 'خروج نظيف ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '7v7_231_positional_possession',
    index: 2,
    icon: '🔄',
    title: 'الاستحواذ الموضعي في 2-3-1 وتدوير المثلثات',
    category: 'هجومي',
    size: '7v7',
    formationId: '2-3-1',
    involvedRoles: ['RCB', 'LCB', 'RW', 'CAM10', 'LW', 'ST9'],
    summary: 'السيطرة على وسط ملعب 7v7 بسحب الخصم لطرف ثم قلب اللعب للطرف الحر',
    expectedOutcome: 'خلق موقف 1 ضد 1 أو انفراد للجناح العكسي بعد ميلان دفاع الخصم.',
    wrongExecution: 'التمسك بالكرة في الجهة المزدحمة واختراق حائط من 4 لاعبين.',
    correctExecution: 'تمريرتين قصيرتين في اليمين لسحب الخصم ثم تحويل سريع عبر القلب للطرف الأيسر.',
    coachingCue: 'نلعب في اليمين لنسجّل من اليسار — الجناح العكسي يبقى عريضاً على الخط!',
    workingConditions: 'أمام خصم متكتل في وسط الملعب في مباريات 7v7.',
    opponentReaction: 'إذا بقي ظهير الخصم ملتصقاً بالجناح العكسي، يفتح العمق فوراً للتمريرة البينية للمهاجم.',
    guide: {
      situation: 'نسيطر على الكرة والخصم يغلق جهة اليمين بعدد كبير.',
      roles: 'المدافع الأيمن والجناح الأيمن يسحبان الضغط، صانع اللعب يغيّر الجهة، والجناح الأيسر يخترق.',
      whereMove: 'الجناح الأيسر يثبّت الخط الجانبي ثم يقطع قطرياً عند استلام التبديل.',
      whenMove: 'لحظة عودة الكرة إلى صانع اللعب في المنتصف.',
      ballPath: 'RW → RCB → CAM10 → LW الحر → عرضية أرضية لـ ST9.',
      goal: 'تفكيك التكتل الدفاعي بنقل الكرة أسرع من تحرّك الخصم.',
      commonMistake: 'دخول الجناح الأيسر مبكراً للعمق وتضييق الملعب على نفسه.',
    },
    frames: buildFormationScenarioFrames('7v7', '2-3-1', [
      {
        title: '1. تحميل الجهة اليمنى وجذب ضغط الخصم',
        narration: 'يتبادل الجناح الأيمن والمدافع الأيمن التمرير ⟦لجذب كتلة الخصم نحو اليمين⟧ بينما يتربص الجناح الأيسر.',
        ourOverrides: { 1: { x: 78, y: 66 }, 3: { x: 86, y: 44 }, 4: { x: 56, y: 50 }, 5: { x: 14, y: 42 } },
        oppOverrides: { 1: { x: 46, y: 27 }, 2: { x: 76, y: 28 }, 3: { x: 42, y: 48 }, 4: { x: 64, y: 48 }, 5: { x: 84, y: 46 } },
        ball: { x: 85, y: 45 },
        activeIndices: [1, 3, 4],
        arrows: [{ from: [86, 44], to: [56, 50], kind: 'ball' }],
        triangles: [[1, 3, 4]],
      },
      {
        title: '2. تحويل الجهة السريع عبر صانع اللعب',
        narration: 'بلمستين فقط، يحوّل صانع اللعب الكرة نحو ⟦الجناح الأيسر الحر تماماً على الطرف المقابل⟧!',
        ourOverrides: { 1: { x: 70, y: 68 }, 2: { x: 30, y: 66 }, 4: { x: 50, y: 48 }, 5: { x: 15, y: 32 }, 6: { x: 48, y: 20 } },
        oppOverrides: { 1: { x: 44, y: 27 }, 2: { x: 74, y: 28 }, 3: { x: 38, y: 46 }, 4: { x: 60, y: 48 }, 5: { x: 80, y: 46 } },
        ball: { x: 16, y: 33 },
        activeIndices: [4, 5, 6],
        arrows: [
          { from: [50, 48], to: [15, 32], kind: 'ball' },
          { from: [14, 42], to: [15, 32], kind: 'run' },
        ],
        zones: [{ x: 15, y: 32, r: 12, label: 'مساحة شاسعة!', color: 'gold' }],
      },
      {
        title: '3. اختراق الجناح الأيسر والكرة العكسية للإنهاء',
        narration: 'يخترق الجناح الأيسر الصندوق ويمرر كرة أرضية سريعة للمهاجم ⟦مع دخول الجناح الأيمن للقائم البعيد⟧ ✓',
        ourOverrides: { 5: { x: 24, y: 20 }, 6: { x: 48, y: 16 }, 3: { x: 68, y: 20 }, 4: { x: 46, y: 32 } },
        oppShiftY: -4,
        ball: { x: 48, y: 15 },
        activeIndices: [5, 6, 3],
        arrows: [
          { from: [24, 20], to: [48, 16], kind: 'ball' },
          { from: [48, 16], to: [50, 10], kind: 'ball' },
        ],
        zones: [{ x: 48, y: 16, r: 10, label: 'حسم التبديل ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '7v7_321_compact_block',
    index: 3,
    icon: '🛡️',
    title: 'التكتل الدفاعي المنظم في 3-2-1 والضغط الموجّه',
    category: 'دفاعي',
    size: '7v7',
    formationId: '3-2-1',
    involvedRoles: ['RB', 'CB', 'LB', 'RCM8', 'LCM8', 'ST9'],
    summary: 'إغلاق العمق في السباعي عبر خط دفاع ثلاثي وثنائي وسط متقارب وتوجيه الخصم للخط',
    expectedOutcome: 'خنق بناء الخصم على الطرف واستعادة الكرة في منطقة آمنة لبدء مرتدة.',
    wrongExecution: 'خروج قلب الدفاع الأوسط للطرف وترك قلب الصندوق مكشوفاً.',
    correctExecution: 'الظهير القريب يضغط والوسط يغلق العمق بينما يحمي قلب الدفاع والظهير العكسي منطقة الجزاء.',
    coachingCue: 'المسافة بين خط الدفاع والوسط في 3-2-1 لا تزيد عن 10 أمتار!',
    workingConditions: 'ضد فريق مهاري يعتمد على الاختراق من العمق في 7v7.',
    opponentReaction: 'إذا لجأ الخصم للتسديد البعيد، يخرج أقرب لاعب وسط لغلق زاوية التسديد دون كسر الخط الخلفي.',
    guide: {
      situation: 'الخصم يبني هجمة منظمة في نصف ملعبنا.',
      roles: 'المهاجم يغلق قلب الدفاع، ثنائي الوسط يحجب التمرير للقلب، والثلاثي الخلفي يحمي العرض والعمق.',
      whereMove: 'انكماش جماعي نحو جهة الكرة مع بقاء الظهير العكسي قريباً من القائم البعيد.',
      whenMove: 'بمجرد انتقال الكرة للطرف الأيمن للخصم.',
      ballPath: 'إجبار الخصم على التمرير للخط الجانبي → افتكاك من LB وLCM8 → تمريرة عمودية لـ ST9.',
      goal: 'حرمان الخصم من المساحات الداخلية والانطلاق بمرتدة منظمة.',
      commonMistake: 'ترك فجوة بين ثلاثي الدفاع وثنائي الوسط يستلم فيها صانع ألعاب الخصم.',
    },
    frames: buildFormationScenarioFrames('7v7', '3-2-1', [
      {
        title: '1. الانكماش المترابط وإغلاق العمق',
        narration: 'ينكمش خط الدفاع الثلاثي وثنائي الوسط معاً ⟦لإغلاق كل ممر عمودي نحو المرمى⟧.',
        ourCompressX: 0.72,
        ourShiftY: 6,
        oppShiftY: 16,
        ball: { x: 50, y: 44 },
        activeIndices: [1, 2, 3, 4, 5],
        arrows: [
          { from: [80, 72], to: [70, 76], kind: 'cover' },
          { from: [20, 72], to: [30, 76], kind: 'cover' },
        ],
        zones: [{ x: 50, y: 64, r: 15, label: 'قفل العمق', color: 'rose' }],
      },
      {
        title: '2. فخ الطرف: كماشة الظهير ولاعب الوسط',
        narration: 'عند توجيه الكرة للطرف الأيسر، ⟦ينقض الظهير والوسط الأيسر معاً⟧ بينما يغطي قلب الدفاع ظهرهما.',
        ourOverrides: { 3: { x: 18, y: 64 }, 5: { x: 30, y: 56 }, 2: { x: 44, y: 76 }, 1: { x: 64, y: 74 }, 4: { x: 50, y: 58 }, 6: { x: 48, y: 38 } },
        oppOverrides: { 3: { x: 16, y: 58 }, 4: { x: 68, y: 54 }, 5: { x: 40, y: 66 }, 6: { x: 58, y: 68 } },
        ball: { x: 18, y: 60 },
        activeIndices: [3, 5, 2],
        arrows: [
          { from: [30, 76], to: [18, 64], kind: 'run' },
          { from: [34, 49], to: [30, 56], kind: 'cover' },
        ],
        zones: [{ x: 20, y: 60, r: 10, label: 'فخ الطرف', color: 'gold' }],
      },
      {
        title: '3. افتكاك الكرة وانطلاق المرتدة فوراً',
        narration: 'يفتك الظهير الأيسر الكرة ويمررها مباشرة للوسط ومنه للمهاجم المنطلق ⟦في المساحة الفارغة⟧ ✓',
        ourOverrides: { 3: { x: 22, y: 60 }, 5: { x: 34, y: 48 }, 4: { x: 62, y: 40 }, 6: { x: 50, y: 22 } },
        oppShiftY: 14,
        ball: { x: 50, y: 24 },
        activeIndices: [3, 5, 6],
        arrows: [
          { from: [22, 60], to: [34, 48], kind: 'ball' },
          { from: [34, 48], to: [50, 22], kind: 'ball' },
        ],
        zones: [{ x: 50, y: 22, r: 10, label: 'مرتدة ناجحة ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '7v7_midfield_overload',
    index: 4,
    icon: '⚡',
    title: 'التفوق العددي في وسط الملعب (3 ضد 2 في 7v7)',
    category: 'هجومي',
    size: '7v7',
    formationId: '2-3-1',
    involvedRoles: ['RCB', 'CAM10', 'RW', 'LW', 'ST9'],
    summary: 'دخول أحد الجناحين لنصف المساحة لصناعة تفوق 3 ضد 2 في القلب وكسر دفاع 3-2-1',
    expectedOutcome: 'تحرير صانع اللعب أو الجناح القاطع للتمريرة البينية المباشرة.',
    wrongExecution: 'الوقوف الثابت على الخطين وترك صانع اللعب وحيداً ضد محوري الخصم.',
    correctExecution: 'دخول الجناح الأيمن لنصف المساحة بينما يفتح المدافع الأيمن العرض.',
    coachingCue: 'إذا دخل الجناح للقلب، يتقدم المدافع القريب لتأمين الخط الجانبي!',
    workingConditions: 'أمام خطة 3-2-1 ذات المحورين في وسط الملعب.',
    opponentReaction: 'إذا تبع ظهير الخصم الجناح للداخل، يُفتح الرواق الأيمن كاملاً لصعود المدافع.',
    guide: {
      situation: 'الخصم يدافع بمحورين في القلب ويضيّق على صانع ألعابنا.',
      roles: 'RW يدخل لنصف المساحة، CAM10 يتحرك لليسار قليلاً، وRCB يفتح العرض على اليمين.',
      whereMove: 'الجناح الأيمن نحو الجيب بين ظهير ومحور الخصم.',
      whenMove: 'عندما تصل الكرة للمدافع الأيسر أو صانع اللعب.',
      ballPath: 'LCB → CAM10 → RW في نصف المساحة → تمريرة بينية لـ ST9.',
      goal: 'خلق لاعب زائد بالعمق وكسر خط الوسط.',
      commonMistake: 'دخول الجناحين معاً للعمق في نفس اللحظة وخنق المساحة.',
    },
    frames: buildFormationScenarioFrames('7v7', '2-3-1', [
      {
        title: '1. دخول الجناح الأيمن لنصف المساحة',
        narration: 'يترك الجناح الأيمن الخط ويدخل ⟦لنصف المساحة اليمنى⟧ ليربك محور الخصم ويصنع تفوقاً بالعمق.',
        ourOverrides: { 1: { x: 82, y: 66 }, 3: { x: 64, y: 42 }, 4: { x: 44, y: 52 }, 5: { x: 16, y: 44 } },
        oppShiftY: 6,
        ball: { x: 34, y: 72 },
        activeIndices: [2, 4, 3],
        arrows: [
          { from: [82, 50], to: [64, 42], kind: 'run' },
          { from: [68, 75], to: [82, 66], kind: 'run' },
        ],
        zones: [{ x: 64, y: 42, r: 10, label: 'تفوق 3 ضد 2', color: 'gold' }],
      },
      {
        title: '2. التمريرة الكاسرة للخطوط نحو نصف المساحة',
        narration: 'يمرر المدافع الأيسر إلى صانع اللعب الذي يمرر بلمسة واحدة ⟦للجناح الحر في نصف المساحة⟧.',
        ourOverrides: { 1: { x: 84, y: 56 }, 3: { x: 64, y: 38 }, 4: { x: 46, y: 50 }, 6: { x: 54, y: 20 } },
        oppShiftY: 4,
        ball: { x: 63, y: 38 },
        activeIndices: [4, 3, 6],
        arrows: [
          { from: [32, 75], to: [46, 50], kind: 'ball' },
          { from: [46, 50], to: [64, 38], kind: 'ball' },
        ],
        triangles: [[1, 4, 3]],
      },
      {
        title: '3. التمريرة البينية خلف الدفاع وإنهاء المهاجم',
        narration: 'يستدير الجناح نحو المرمى ويمرر كرة بينية حادة للمهاجم المنطلق ⟦بين قلبي دفاع الخصم⟧ ✓',
        ourOverrides: { 3: { x: 60, y: 32 }, 6: { x: 52, y: 14 }, 5: { x: 28, y: 22 } },
        oppShiftY: 0,
        ball: { x: 52, y: 12 },
        activeIndices: [3, 6],
        arrows: [
          { from: [60, 32], to: [52, 14], kind: 'ball' },
          { from: [52, 14], to: [50, 9], kind: 'ball' },
        ],
        zones: [{ x: 52, y: 14, r: 10, label: 'اختراق العمق ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '7v7_winger_cm_rotation',
    index: 5,
    icon: '🔁',
    title: 'تبادل المراكز بين الجناح ولاعب الوسط (Rotation 7v7)',
    category: 'هجومي',
    size: '7v7',
    formationId: '2-3-1',
    involvedRoles: ['RW', 'CAM10', 'RCB', 'ST9'],
    summary: 'تبادل حركي منظم: الجناح يدخل للقلب وصانع اللعب ينطلق للطرف لكسر الرقابة اللصيقة',
    expectedOutcome: 'ارتباك مدافعي الخصم وخروج لاعب حر تماماً بالكرة.',
    wrongExecution: 'تبديل عشوائي دون تغطية يجعل الطرفين فارغين.',
    correctExecution: 'الجناح يسحب ظهيره للداخل، وفي نفس الثانية ينفجر صانع اللعب في الرواق الفارغ.',
    coachingCue: 'لا تترك المساحة فارغة — بمجرد أن يغادر زميلك الخط، املأه فوراً!',
    workingConditions: 'ضد دفاع يعتمد على الرقابة الفردية (Man-to-Man) في 7v7.',
    opponentReaction: 'إذا رفض ظهير الخصم تتبّع الجناح، يستلم الجناح حراً في قلب الملعب.',
    guide: {
      situation: 'رقابة فردية لصيقة تمنع صانع اللعب والجناح من استلام الكرة بحرية.',
      roles: 'RW يقطع للداخل ليسحب الظهير، CAM10 ينطلق للرواق الأيمن، وRCB يمرر في المساحة.',
      whereMove: 'حركة دائرية متزامنة (Clockwise Rotation) على الجهة اليمنى.',
      whenMove: 'عندما يرفع المدافع الأيمن رأسه للبحث عن تمريرة.',
      ballPath: 'RCB → CAM10 على الطرف الأيمن → عرضية أرضية لـ RW وST9 داخل الصندوق.',
      goal: 'فك الرقابة الفردية دون الحاجة لمراوغة صعبة.',
      commonMistake: 'بطء رد الفعل ووقوف اللاعبين بجانب بعضهما.',
    },
    frames: buildFormationScenarioFrames('7v7', '2-3-1', [
      {
        title: '1. سحب الظهير للداخل وإفراغ الرواق الأيمن',
        narration: 'يقطع الجناح الأيمن نحو القلب ⟦ليسحب ظهير الخصم معه ويفرّغ الخط الجانبي تماماً⟧.',
        ourOverrides: { 1: { x: 74, y: 72 }, 3: { x: 60, y: 44 }, 4: { x: 56, y: 54 } },
        oppShiftY: 6,
        ball: { x: 74, y: 70 },
        activeIndices: [1, 3, 4],
        arrows: [
          { from: [82, 50], to: [60, 44], kind: 'run' },
          { from: [50, 52], to: [84, 38], kind: 'run' },
        ],
        zones: [{ x: 84, y: 38, r: 10, label: 'رواق فارغ', color: 'cyan' }],
      },
      {
        title: '2. تمريرة المدافع للاعب الوسط المنطلق على الطرف',
        narration: 'يرسل المدافع الأيمن تمريرة قطرية متقنة ⟦في مسار صانع اللعب الذي احتل الرواق الأيمن⟧!',
        ourOverrides: { 1: { x: 74, y: 66 }, 3: { x: 56, y: 34 }, 4: { x: 84, y: 34 }, 6: { x: 46, y: 20 } },
        oppShiftY: 4,
        ball: { x: 83, y: 34 },
        activeIndices: [1, 4, 3],
        arrows: [{ from: [74, 66], to: [84, 34], kind: 'ball' }],
      },
      {
        title: '3. كرة عكسية نحو الجناح القاطع داخل الصندوق',
        narration: 'يمرر اللاعب على الطرف كرة أرضية ذكية للداخل ليسدّد الجناح القادم للقلب ⟦بلمسة واحدة⟧ ✓',
        ourOverrides: { 4: { x: 82, y: 22 }, 3: { x: 56, y: 20 }, 6: { x: 42, y: 15 } },
        oppShiftY: 0,
        ball: { x: 56, y: 19 },
        activeIndices: [4, 3, 6],
        arrows: [
          { from: [82, 22], to: [56, 20], kind: 'ball' },
          { from: [56, 20], to: [50, 10], kind: 'ball' },
        ],
        zones: [{ x: 56, y: 20, r: 10, label: 'تبادل مثالي ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '7v7_width_and_depth',
    index: 6,
    icon: '📐',
    title: 'خلق العرض والعمق معاً في 2-2-2 (7v7)',
    category: 'هجومي',
    size: '7v7',
    formationId: '2-2-2',
    involvedRoles: ['RCM8', 'LCM8', 'RS', 'LS', 'RCB'],
    summary: 'تشغيل ثنائي الهجوم بتضاد حركي (واحد يهبط والآخر يضرب العمق) مع فتح العرض من الوسط',
    expectedOutcome: 'تفكيك خط الدفاع بفتح ممر بيني أو انفراد مباشر لأحد المهاجمين.',
    wrongExecution: 'اصطفاف المهاجمين على خط واحد دون تدرج عمودي.',
    correctExecution: 'المهاجم الأيسر يهبط للربط في الوسط، والمهاجم الأيمن يضرب القناة خلف الدفاع.',
    coachingCue: 'قاعدة ثنائي الهجوم: واحد للقدم، واحد للعمق — أبداً ليس الاثنان في نفس الاتجاه!',
    workingConditions: 'عند اللعب بخطة 2-2-2 الهجومية ضد دفاع من خط واحد.',
    opponentReaction: 'إذا لم يتبع المدافع المهاجم الهابط، يستدير المهاجم ويسدّد من قوس الجزاء.',
    guide: {
      situation: 'نهاجم بـ 2-2-2 والخصم يغلق المساحة أمام منطقة الجزاء.',
      roles: 'LS يهبط كمحطة ربط، RS يضرب العمق، وRCM8 يفتح العرض الأيمن.',
      whereMove: 'حركة متعاكسة بين المهاجمين لخلق فجوة في قلب الدفاع.',
      whenMove: 'فور استلام الوسط الأيسر للكرة بوجه مفتوح.',
      ballPath: 'LCM8 → LS الهابط → تمريرة فورية في العمق نحو RS المنطلق.',
      goal: 'إرباك قلبي الدفاع بخلق معضلة: هل نخرج مع الهابط أم نحمي العمق؟',
      commonMistake: 'الوقوف المتوازي بين المهاجمين.',
    },
    frames: buildFormationScenarioFrames('7v7', '2-2-2', [
      {
        title: '1. هبوط المهاجم الأيسر وتمديد العرض',
        narration: 'يهبط المهاجم الأيسر لاستلام الكرة بالقدم ⟦ويسحب معه قلب الدفاع الأيمن للخصم⟧.',
        ourOverrides: { 4: { x: 30, y: 50 }, 6: { x: 36, y: 36 }, 5: { x: 64, y: 22 }, 3: { x: 84, y: 46 } },
        oppShiftY: 4,
        ball: { x: 36, y: 37 },
        activeIndices: [4, 6, 5],
        arrows: [
          { from: [30, 50], to: [36, 36], kind: 'ball' },
          { from: [34, 23], to: [36, 36], kind: 'run' },
        ],
      },
      {
        title: '2. انطلاق المهاجم الأيمن في القناة المفتوحة',
        narration: 'في نفس اللحظة، ينفجر المهاجم الأيمن قطرياً ⟦في الفراغ الذي تركه المدافع الخارج للضغط⟧!',
        ourOverrides: { 6: { x: 38, y: 36 }, 5: { x: 52, y: 16 }, 3: { x: 82, y: 32 } },
        oppOverrides: { 1: { x: 36, y: 34 }, 2: { x: 68, y: 24 } },
        ball: { x: 52, y: 17 },
        activeIndices: [6, 5],
        arrows: [
          { from: [38, 36], to: [52, 16], kind: 'ball' },
          { from: [64, 22], to: [52, 16], kind: 'run' },
        ],
        zones: [{ x: 52, y: 16, r: 10, label: 'فجوة العمق', color: 'gold' }],
      },
      {
        title: '3. انفراد وإنهاء حاسم بمساندة الوسط',
        narration: 'ينفرد المهاجم الأيمن بالمرمى ويسدّد بثقة مع متابعة الوسط الأيمن عند القائم البعيد ✓',
        ourOverrides: { 5: { x: 50, y: 14 }, 3: { x: 72, y: 20 }, 6: { x: 40, y: 28 } },
        oppShiftY: -2,
        ball: { x: 50, y: 9 },
        activeIndices: [5, 3],
        arrows: [{ from: [50, 14], to: [50, 9], kind: 'ball' }],
        zones: [{ x: 50, y: 12, r: 10, label: 'هدف التضاد ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '7v7_third_man_midfield',
    index: 7,
    icon: '🔺',
    title: 'الرجل الثالث عبر وسط الملعب في 3-2-1 (7v7)',
    category: 'هجومي',
    size: '7v7',
    formationId: '3-2-1',
    involvedRoles: ['CB', 'ST9', 'RCM8', 'RB'],
    summary: 'كسر الضغط الأوسط عبر تمريرة عمودية للمهاجم ثم تهيئة للوسط القادم من الخلف',
    expectedOutcome: 'تجاوز خط وسط الخصم بالكامل في لمستين فقط.',
    wrongExecution: 'تدوير سلبي بطيء بين المدافعين الثلاثة دون اختراق.',
    correctExecution: 'تمريرة حادة من CB → تهيئة بلمسة من ST9 → انطلاق RCM8 بوجه مفتوح.',
    coachingCue: 'قلب الدفاع يختار اللحظة التي يفتح فيها خط التمرير للمهاجم ويمرر بقوة أرضية.',
    workingConditions: 'عندما يغلق الخصم ممرات التمرير إلى ثنائي وسطنا.',
    opponentReaction: 'إذا ضغط المدافع على RCM8 فوراً، يمرر الأخير للظهير الأيمن RB المنطلق على الخط.',
    guide: {
      situation: 'خط وسطنا محاصر برقابة لصيقة أثناء بناء الهجمة في 3-2-1.',
      roles: 'CB يكسر الخط نحو ST9، وRCM8 ينطلق لاستلام التهيئة كرجل ثالث.',
      whereMove: 'RCM8 ينطلق في نصف المساحة اليمنى بالتزامن مع تمريرة CB.',
      whenMove: 'لحظة انطلاق الكرة من قدم قلب الدفاع.',
      ballPath: 'CB → ST9 → RCM8 (الرجل الثالث) → RB أو تسديد مباشر.',
      goal: 'اختراق الوسط دون الدخول في صراعات فردية مغلقة.',
      commonMistake: 'تأخر انطلاق الرجل الثالث حتى يستلم المهاجم الكرة.',
    },
    frames: buildFormationScenarioFrames('7v7', '3-2-1', [
      {
        title: '1. تمريرة عمودية حادة من قلب الدفاع للمهاجم',
        narration: 'يرى قلب الدفاع ممر العمق مفتوحاً نحو المهاجم ⟦فيمرر كرة أرضية حادة تتجاوز وسط الخصم⟧.',
        ourOverrides: { 2: { x: 50, y: 70 }, 6: { x: 50, y: 34 }, 4: { x: 64, y: 48 }, 1: { x: 84, y: 58 } },
        oppShiftY: 6,
        ball: { x: 50, y: 36 },
        activeIndices: [2, 6, 4],
        arrows: [{ from: [50, 70], to: [50, 34], kind: 'ball' }],
      },
      {
        title: '2. تهيئة بلمسة واحدة للوسط القادم من الخلف',
        narration: 'يهيئ المهاجم الكرة بلمسة واحدة ⟦للاعب الوسط الأيمن القادم بوجه مفتوح نحو المرمى⟧!',
        ourOverrides: { 6: { x: 50, y: 32 }, 4: { x: 62, y: 36 }, 1: { x: 86, y: 40 } },
        oppShiftY: 4,
        ball: { x: 62, y: 36 },
        activeIndices: [6, 4, 1],
        arrows: [
          { from: [50, 34], to: [62, 36], kind: 'ball' },
          { from: [64, 48], to: [62, 36], kind: 'run' },
          { from: [84, 58], to: [86, 40], kind: 'run' },
        ],
        triangles: [[2, 6, 4]],
      },
      {
        title: '3. تمريرة للظهير المتقدّم أو تسديد مباشر',
        narration: 'يمرر الرجل الثالث للظهير الأيمن المنطلق أو يسدّد مباشرة في الزاوية البعيدة ✓',
        ourOverrides: { 4: { x: 60, y: 28 }, 1: { x: 82, y: 22 }, 6: { x: 46, y: 18 } },
        oppShiftY: -2,
        ball: { x: 80, y: 22 },
        activeIndices: [4, 1, 6],
        arrows: [
          { from: [60, 28], to: [82, 22], kind: 'ball' },
          { from: [82, 22], to: [46, 18], kind: 'ball' },
        ],
        zones: [{ x: 60, y: 28, r: 10, label: 'كسر الوسط ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '7v7_break_high_press',
    index: 8,
    icon: '🚀',
    title: 'كسر الضغط العالي بالتمريرة القطرية (7v7)',
    category: 'مواقف حاسمة',
    size: '7v7',
    formationId: '2-3-1',
    involvedRoles: ['GK', 'LCB', 'RW', 'ST9'],
    summary: 'استدراج ضغط الخصم نحو اليسار ثم كسره بتمريرة قطرية خلف خط الضغط نحو اليمين',
    expectedOutcome: 'إخراج 4 لاعبين من الخصم من اللعبة بتمريرة واحدة دقيقة.',
    wrongExecution: 'الارتباك والمراوغة أمام مرمانا تحت الضغط.',
    correctExecution: 'تثبيت الضغط بزاوية يسارية ثم تمريرة سريعة للطرف العكسي أو المهاجم.',
    coachingCue: 'عندما يتكدّس الخصم في نصف ملعبنا، المساحة الحقيقية خلف ظهره مباشرة!',
    workingConditions: 'ضد خصم يضغط بشراسة عالية ويترك مساحات شاسعة خلف خطه الأوسط.',
    opponentReaction: 'إذا تراجع الجناح الأيسر للخصم مبكراً، يتاح الخروج الأرضي السهل عبر المدافع الأيمن.',
    guide: {
      situation: 'الخصم يضغط بـ 4 لاعبين في ثلثنا الدفاعي.',
      roles: 'LCB والحارس يجذبان الضغط، RW يثبت عالياً على اليمين، وST9 يفتح زاوية قطرية.',
      whereMove: 'الجناح الأيمن يرتفع خلف خط وسط الخصم مستغلاً غياب التسلل في 7v7.',
      whenMove: 'فور ميلان ضغط الخصم نحو الجهة اليسرى.',
      ballPath: 'LCB → GK → تمريرة قطرية متقنة نحو RW المنطلق في اليمين.',
      goal: 'تحويل ضغط الخصم إلى هجمة مرتدة فورية.',
      commonMistake: 'التمرير العرضي القصير داخل منطقة الجزاء أمام مهاجمي الخصم.',
    },
    frames: buildFormationScenarioFrames('7v7', '2-3-1', [
      {
        title: '1. استدراج الضغط نحو الجهة اليسرى',
        narration: 'يجذب المدافع الأيسر ضغط الخصم نحو اليسار بينما يتحرر ⟦الجناح الأيمن في الجهة العكسية⟧.',
        ourOverrides: { 2: { x: 20, y: 78 }, 0: { x: 46, y: 88 }, 3: { x: 86, y: 36 }, 6: { x: 56, y: 24 } },
        oppOverrides: { 3: { x: 18, y: 66 }, 4: { x: 34, y: 64 }, 5: { x: 58, y: 54 }, 6: { x: 32, y: 76 } },
        ball: { x: 22, y: 78 },
        activeIndices: [2, 0, 3],
        arrows: [{ from: [20, 78], to: [46, 88], kind: 'ball' }],
        zones: [{ x: 86, y: 36, r: 12, label: 'مخرج حر!', color: 'gold' }],
      },
      {
        title: '2. التمريرة القطرية الكاسرة للضغط',
        narration: 'بلمسة واحدة يرسل الحارس تمريرة قطرية دقيقة نحو ⟦الجناح الأيمن خلف خط الضغط بالكامل⟧!',
        ourOverrides: { 0: { x: 48, y: 86 }, 3: { x: 84, y: 30 }, 6: { x: 52, y: 20 }, 4: { x: 56, y: 44 } },
        oppShiftY: 14,
        ball: { x: 82, y: 31 },
        activeIndices: [0, 3, 6],
        arrows: [
          { from: [48, 86], to: [84, 30], kind: 'ball' },
          { from: [56, 24], to: [52, 20], kind: 'run' },
        ],
      },
      {
        title: '3. تفوق 2 ضد 1 أمام المرمى والإنهاء',
        narration: 'يواجه الجناح الأيمن والمهاجم آخر مدافع في موقف 2 ضد 1 ⟦ويحسمان الهجمة بهدوء⟧ ✓',
        ourOverrides: { 3: { x: 74, y: 20 }, 6: { x: 46, y: 15 }, 4: { x: 56, y: 30 } },
        oppShiftY: 6,
        ball: { x: 48, y: 12 },
        activeIndices: [3, 6],
        arrows: [
          { from: [74, 20], to: [46, 15], kind: 'ball' },
          { from: [46, 15], to: [50, 9], kind: 'ball' },
        ],
        zones: [{ x: 46, y: 15, r: 10, label: 'كسر الضغط ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '7v7_attack_behind_fb',
    index: 9,
    icon: '🎯',
    title: 'ضرب المساحة خلف الظهير المتقدم (7v7)',
    category: 'هجومي',
    size: '7v7',
    formationId: '2-3-1',
    involvedRoles: ['CAM10', 'LW', 'ST9', 'RW'],
    summary: 'استغلال صعود ظهير الخصم في 3-2-1 بتمريرة بينية قطرية في المساحة الفارغة خلفه',
    expectedOutcome: 'انفراد الجناح من الطرف مع عرضية أرضية حاسمة.',
    wrongExecution: 'تأخير التمريرة حتى يعود ظهير الخصم لمكانه.',
    correctExecution: 'انطلاق فوري لـ LW في ظهر الظهير الأيمن للخصم لحظة استعادة الكرة.',
    coachingCue: 'المساحة خلف الظهير الهجومي مفتوحة لـ 3 ثوانٍ فقط — اضربها فوراً!',
    workingConditions: 'ضد فرق 7v7 التي تبالغ في صعود أظهرتها.',
    opponentReaction: 'إذا انسحب قلب الدفاع لتغطية الطرف، يفرغ قلب منطقة الجزاء للمهاجم.',
    guide: {
      situation: 'ظهير الخصم الأيمن تقدّم للهجوم وفقد فريقه الكرة.',
      roles: 'CAM10 يرفع رأسه فوراً، LW يركض في ظهر الظهير، وST9 يهاجم القائم القريب.',
      whereMove: 'LW نحو الزاوية اليسرى خلف الظهير الأيمن للخصم.',
      whenMove: 'في الثانية الأولى بعد استخلاص الكرة.',
      ballPath: 'CAM10 → LW خلف الظهير → عرضية أرضية نحو ST9 أو RW.',
      goal: 'استثمار أخطر مساحة شاغرة في ملاعب 7v7.',
      commonMistake: 'تمرير الكرة على قدم الجناح بدل المساحة أمامه.',
    },
    frames: buildFormationScenarioFrames('7v7', '2-3-1', [
      {
        title: '1. رصد المساحة المفتوحة خلف الظهير الصاعد',
        narration: 'فور افتكاك الكرة، يلمح صانع اللعب ⟦الرواق الأيسر الخالي تماماً خلف ظهير الخصم المتقدم⟧.',
        ourOverrides: { 4: { x: 46, y: 56 }, 5: { x: 18, y: 40 }, 6: { x: 52, y: 28 } },
        oppOverrides: { 1: { x: 18, y: 54 }, 2: { x: 52, y: 28 } },
        ball: { x: 46, y: 55 },
        activeIndices: [4, 5],
        arrows: [{ from: [18, 40], to: [18, 22], kind: 'run' }],
        zones: [{ x: 18, y: 22, r: 12, label: 'ظهر الظهير!', color: 'gold' }],
      },
      {
        title: '2. التمريرة الأمامية في مسار الجناح',
        narration: 'تمريرة موزونة في المساحة أمام الجناح الأيسر ⟦لينطلق بأقصى سرعة دون أن يبطئ خطواته⟧.',
        ourOverrides: { 4: { x: 46, y: 46 }, 5: { x: 18, y: 22 }, 6: { x: 48, y: 18 }, 3: { x: 70, y: 24 } },
        oppOverrides: { 1: { x: 24, y: 44 }, 2: { x: 50, y: 22 } },
        ball: { x: 19, y: 22 },
        activeIndices: [4, 5, 6],
        arrows: [
          { from: [46, 55], to: [18, 22], kind: 'ball' },
          { from: [52, 28], to: [48, 18], kind: 'run' },
        ],
      },
      {
        title: '3. الكرة العكسية والإنهاء الحاسم',
        narration: 'عرضية أرضية سريعة للمهاجم عند القائم القريب بينما يؤمّن الجناح الأيمن القائم البعيد ✓',
        ourOverrides: { 5: { x: 24, y: 18 }, 6: { x: 46, y: 14 }, 3: { x: 64, y: 18 } },
        oppShiftY: 2,
        ball: { x: 48, y: 10 },
        activeIndices: [5, 6, 3],
        arrows: [
          { from: [24, 18], to: [46, 14], kind: 'ball' },
          { from: [46, 14], to: [50, 9], kind: 'ball' },
        ],
        zones: [{ x: 46, y: 14, r: 10, label: 'استغلال الظهر ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '7v7_defend_wide_attack',
    index: 10,
    icon: '🔒',
    title: 'الدفاع ضد هجوم الأطراف وحماية القائم البعيد (7v7)',
    category: 'دفاعي',
    size: '7v7',
    formationId: '3-2-1',
    involvedRoles: ['RB', 'CB', 'LB', 'RCM8', 'LCM8'],
    summary: 'منع العرضية الخطرة عبر ضغط الظهير وتغطية قلب الدفاع ودخول الظهير العكسي للقائم البعيد',
    expectedOutcome: 'إغلاق القائم القريب ونقطة الجزاء والقائم البعيد ضد أي كرة عرضية.',
    wrongExecution: 'انشغال جميع المدافعين بالكرة وترك جناح الخصم حراً عند القائم البعيد.',
    correctExecution: 'RB يوقف العرضية، CB يغلق القائم القريب، LCM8 يغلق قوس الجزاء، وLB يغطي القائم البعيد.',
    coachingCue: 'الظهير العكسي يدخل حتى خط الست ياردات — لا تترك القائم البعيد أبداً!',
    workingConditions: 'عندما يصل جناح الخصم للثلث الأخير على الطرف في 7v7.',
    opponentReaction: 'إذا أعاد الجناح الكرة لقوس الجزاء (Cutback)، يتدخل LCM8/RCM8 فوراً لمنع التسديد.',
    guide: {
      situation: 'الخصم يهاجم من طرفنا الأيمن ويستعد لإرسال عرضية.',
      roles: 'RB يغلق زاوية العرضية، CB يمسك المهاجم، LB يدخل للقائم البعيد، وثنائي الوسط يغطي القوس.',
      whereMove: 'انزلاق جماعي (Ball-Side Shift) مع تأمين 3 نقاط داخل الصندوق.',
      whenMove: 'بمجرد وصول جناح الخصم للثلث الأخير.',
      ballPath: 'إجبار العرضية على الارتداد أو قطعها من CB/GK وبدء الهجوم.',
      goal: 'إلغاء خطورة العرضيات والتمريرات العكسية في 7v7.',
      commonMistake: 'وقوف الظهير الأيسر على الخط الجانبي بعيداً عن منطقة الجزاء.',
    },
    frames: buildFormationScenarioFrames('7v7', '3-2-1', [
      {
        title: '1. إغلاق زاوية العرضية وتشكيل مثلث الحماية',
        narration: 'يضغط الظهير الأيمن دون اندفاع، ويدخل الظهير الأيسر للعمق ⟦لحماية القائم البعيد⟧.',
        ourOverrides: { 1: { x: 82, y: 74 }, 2: { x: 58, y: 80 }, 3: { x: 38, y: 80 }, 4: { x: 64, y: 66 }, 5: { x: 46, y: 66 } },
        oppOverrides: { 3: { x: 86, y: 72 }, 5: { x: 54, y: 78 }, 4: { x: 38, y: 76 }, 6: { x: 52, y: 62 } },
        ball: { x: 85, y: 72 },
        activeIndices: [1, 2, 3, 5],
        arrows: [
          { from: [20, 72], to: [38, 80], kind: 'cover' },
          { from: [66, 49], to: [64, 66], kind: 'cover' },
        ],
        zones: [{ x: 38, y: 80, r: 10, label: 'حماية البعيد', color: 'emerald' }],
      },
      {
        title: '2. إغلاق الكرة العكسية عند القوس',
        narration: 'يحاول الخصم الكرة العكسية نحو نقطة الجزاء ⟦فيقطعها لاعب الوسط المتمركز بذكاء أمام الصندوق⟧.',
        ourOverrides: { 1: { x: 80, y: 74 }, 2: { x: 56, y: 79 }, 3: { x: 40, y: 80 }, 4: { x: 60, y: 68 }, 5: { x: 48, y: 68 } },
        oppOverrides: { 3: { x: 86, y: 74 }, 5: { x: 54, y: 78 }, 4: { x: 38, y: 76 }, 6: { x: 54, y: 66 } },
        ball: { x: 58, y: 68 },
        activeIndices: [4, 5],
        arrows: [{ from: [85, 72], to: [60, 68], kind: 'ball' }],
        zones: [{ x: 60, y: 68, r: 10, label: 'قطع العكسية ✓', color: 'gold' }],
      },
      {
        title: '3. الخروج النظيف نحو المساحة الفارغة',
        narration: 'يمرر الوسط الكرة للظهير الأيسر ثم للمهاجم لتتحول الهجمة الخطرة لمرتدة لصالحنا ✓',
        ourOverrides: { 4: { x: 58, y: 62 }, 3: { x: 26, y: 62 }, 6: { x: 44, y: 34 } },
        oppShiftY: 16,
        ball: { x: 44, y: 35 },
        activeIndices: [4, 3, 6],
        arrows: [
          { from: [58, 62], to: [26, 62], kind: 'ball' },
          { from: [26, 62], to: [44, 34], kind: 'ball' },
        ],
      },
    ]),
  },
  {
    id: '7v7_counterpress_recovery',
    index: 11,
    icon: '🔥',
    title: 'الضغط العكسي والاستعادة الفورية في 7v7',
    category: 'مواقف حاسمة',
    size: '7v7',
    formationId: '2-3-1',
    involvedRoles: ['ST9', 'CAM10', 'RW', 'RCB', 'LCB'],
    summary: 'قاعدة الـ 5 ثوانٍ في 7v7: حصار الكرة بثلاثي قريب وتغطية العمق بقلبي الدفاع',
    expectedOutcome: 'استرجاع الكرة في نصف الخصم وخلق فرصة تسديد فورية قبل التنظيم.',
    wrongExecution: 'وقوف الثلاثي الهجومي يشتكي من فقدان الكرة وترك الدفاع في 2 ضد 3.',
    correctExecution: 'أقرب 3 لاعبين يغلقون زوايا التمرير فوراً بينما يؤمّن RCB/LCB العمق.',
    coachingCue: 'خسرت الكرة؟ 5 ثوانٍ ضغط شرس — وإن لم نستعدها نتراجع فوراً للكتلة الدفاعية!',
    workingConditions: 'فقدان الكرة في الثلث الأوسط أو الهجومي مع وجود 3 لاعبين قريبين.',
    opponentReaction: 'إذا نجح الخصم في الخروج بتمريرة طويلة، يتراجع الجميع فوراً لإعادة التشكيل.',
    guide: {
      situation: 'فقدنا الكرة للتو على حافة منطقة الخصم.',
      roles: 'ST9 وRW وCAM10 يشكّلون مثلث حصار، وRCB/LCB يتقدمان لإغلاق أي تمريرة طويلة.',
      whereMove: 'اندفاع متزامن لإغلاق أقرب ممرين للتمرير.',
      whenMove: 'خلال أول ثانية من فقدان الاستحواذ.',
      ballPath: 'خطف الكرة من CAM10 → تمريرة فورية للمهاجم ST9 أمام المرمى.',
      goal: 'تحويل لحظة الخطر لأخطر فرصة هجومية.',
      commonMistake: 'اندفاع المدافعين معاً للأمام وترك المرمى مكشوفاً.',
    },
    frames: buildFormationScenarioFrames('7v7', '2-3-1', [
      {
        title: '1. لحظة الفقدان وبدء عدّاد الـ 5 ثوانٍ',
        narration: 'فقدنا الكرة قرب منطقة الخصم — ينقض أقرب 3 لاعبين فوراً ⟦لإغلاق كل مخرج سهل⟧.',
        ourOverrides: { 6: { x: 52, y: 28 }, 3: { x: 72, y: 34 }, 4: { x: 54, y: 42 }, 1: { x: 64, y: 60 }, 2: { x: 36, y: 60 } },
        oppShiftY: 2,
        ball: { x: 62, y: 32 },
        activeIndices: [6, 3, 4],
        arrows: [
          { from: [52, 28], to: [60, 31], kind: 'run' },
          { from: [72, 34], to: [66, 33], kind: 'run' },
          { from: [54, 42], to: [56, 37], kind: 'cover' },
        ],
        triangles: [[6, 3, 4]],
        zones: [{ x: 62, y: 32, r: 11, label: 'حصار 5 ثوانٍ', color: 'rose' }],
      },
      {
        title: '2. قطع التمريرة المستعجلة من صانع اللعب',
        narration: 'تحت الحصار يخطئ المدافع التمرير ⟦فيقطعها صانع اللعب أمام قوس الجزاء مباشرة⟧!',
        ourOverrides: { 6: { x: 46, y: 20 }, 3: { x: 70, y: 26 }, 4: { x: 56, y: 34 }, 5: { x: 26, y: 26 } },
        oppShiftY: 2,
        ball: { x: 56, y: 33 },
        activeIndices: [4, 6, 5],
        arrows: [{ from: [62, 32], to: [56, 34], kind: 'ball' }],
        zones: [{ x: 56, y: 34, r: 10, label: 'خطف فوري!', color: 'gold' }],
      },
      {
        title: '3. التمريرة الحاسمة قبل تنظيم دفاع الخصم',
        narration: 'تمريرة فورية في العمق للمهاجم المنطلق ليسدّد قبل أن يستعيد دفاع الخصم توازنه ✓',
        ourOverrides: { 4: { x: 54, y: 30 }, 6: { x: 46, y: 15 }, 5: { x: 28, y: 20 } },
        oppShiftY: 0,
        ball: { x: 48, y: 10 },
        activeIndices: [4, 6],
        arrows: [
          { from: [54, 30], to: [46, 15], kind: 'ball' },
          { from: [46, 15], to: [50, 9], kind: 'ball' },
        ],
        zones: [{ x: 46, y: 15, r: 10, label: 'هدف ضغط عكسي ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '7v7_two_route_counter',
    index: 12,
    icon: '⚡',
    title: 'الهجمة المرتدة بمسارين في 2-2-2 (7v7)',
    category: 'هجومي',
    size: '7v7',
    formationId: '2-2-2',
    involvedRoles: ['GK', 'RCM8', 'RS', 'LS'],
    summary: 'انطلاق ثنائي الهجوم في مسارين متباعدين مع دعم الوسط لخلق تفوق 3 ضد 2 قاتل',
    expectedOutcome: 'تفكيك آخر مدافعين بفتح زاويتي تمرير (يمين ويسار) نحو المرمى.',
    wrongExecution: 'انطلاق المهاجمين في خط مستقيم واحد يسهل مراقبتهما معاً.',
    correctExecution: 'انفراج المسارين (RS يميناً وLS يساراً) مع حمل الوسط الكرة في العمق.',
    coachingCue: 'الركض المتباعد (Split Runs) يجبر المدافع على اختيار لاعب وترك الآخر حراً!',
    workingConditions: 'بعد افتكاك الكرة أو تصدّي الحارس ضد خصم متقدّم في 7v7.',
    opponentReaction: 'إذا ضغط المدافع على حامل الكرة، يُمرّر للطرف الأوسع فوراً.',
    guide: {
      situation: 'استعدنا الكرة في منطقتنا ودفاع الخصم غير منظّم.',
      roles: 'RCM8 يقود الهجمة في القلب، RS ينطلق يميناً وLS ينطلق يساراً.',
      whereMove: 'انفراج قطري للخارج ثم للداخل نحو المرمى.',
      whenMove: 'لحظة اللمسة الأولى لحامل الكرة للأمام.',
      ballPath: 'GK → RCM8 → تمريرة بينية لـ LS في المسار المفتوح → إنهاء.',
      goal: 'تحقيق أعلى نسبة تحويل للمرتدات في ملاعب 7v7.',
      commonMistake: 'التمرير المتأخر أو التباطؤ في وسط الملعب.',
    },
    frames: buildFormationScenarioFrames('7v7', '2-2-2', [
      {
        title: '1. الإطلاق السريع من الحارس للوسط',
        narration: 'يرمي الحارس الكرة بسرعة للوسط الأيمن ⟦بينما يبدأ ثنائي الهجوم بالانفراج في مسارين متباعدين⟧.',
        ourOverrides: { 3: { x: 56, y: 58 }, 5: { x: 74, y: 36 }, 6: { x: 26, y: 36 } },
        oppShiftY: 22,
        ball: { x: 56, y: 57 },
        activeIndices: [0, 3, 5, 6],
        arrows: [
          { from: [50, 91], to: [56, 58], kind: 'ball' },
          { from: [66, 23], to: [74, 36], kind: 'run' },
          { from: [34, 23], to: [26, 36], kind: 'run' },
        ],
      },
      {
        title: '2. قيادة الوسط بالعمق وفرض المعضلة على الدفاع',
        narration: 'يتقدم الوسط بالكرة في القلب ليجذب المدافع الأيمن ⟦فيفرغ المسار الأيسر تماماً أمام المهاجم الأيسر⟧!',
        ourOverrides: { 3: { x: 54, y: 36 }, 5: { x: 76, y: 22 }, 6: { x: 28, y: 20 } },
        oppShiftY: 16,
        ball: { x: 29, y: 20 },
        activeIndices: [3, 6, 5],
        arrows: [
          { from: [54, 36], to: [28, 20], kind: 'ball' },
          { from: [74, 36], to: [76, 22], kind: 'run' },
        ],
        zones: [{ x: 28, y: 20, r: 10, label: 'المسار الحر!', color: 'gold' }],
      },
      {
        title: '3. إنهاء المرتدة أو التمرير للزميل المقابل',
        narration: 'يدخل المهاجم الأيسر الصندوق ويسدّد في الزاوية البعيدة مع جاهزية شريكه للمتابعة ✓',
        ourOverrides: { 6: { x: 38, y: 15 }, 5: { x: 64, y: 16 }, 3: { x: 50, y: 28 } },
        oppShiftY: 8,
        ball: { x: 50, y: 9 },
        activeIndices: [6, 5],
        arrows: [{ from: [38, 15], to: [50, 9], kind: 'ball' }],
        zones: [{ x: 38, y: 15, r: 10, label: 'مرتدة مثالية ✓', color: 'emerald' }],
      },
    ]),
  },
];

// ==================== DEDICATED 11v11 SCENARIO LIBRARY (14 SCENARIOS) ====================

export const TACTICAL_SCENARIOS_11V11: ScenarioDef[] = [
  {
    id: '11v11_buildup_vs_two_pressers',
    index: 1,
    icon: '🧤',
    title: 'البناء من الخلف ضد ضغط مهاجمين (4-3-3 — 11v11)',
    category: 'هجومي',
    size: '11v11',
    formationId: '4-3-3',
    involvedRoles: ['GK', 'RCB', 'LCB', 'DM6', 'RB', 'RCM8'],
    summary: 'تحويل الحارس + قلبي الدفاع + الارتكاز رقم 6 إلى معيّن (4 ضد 2) لكسر أول خط ضغط',
    expectedOutcome: 'خروج آمن بالكرة عبر المحور #6 أو الظهير الحر نحو وسط الملعب.',
    wrongExecution: 'وقوف الارتكاز رقم 6 في ظل مهاجمي الخصم دون تحرّك جانبي.',
    correctExecution: 'فتح عرض RCB/LCB، تحرك DM6 بزاوية مفتوحة أو هبوطه بين قلبي الدفاع (La Salida Lavolpiana).',
    coachingCue: 'الحارس يمسك الكرة ثانية واحدة لجذب المهاجم قبل التمرير لقلب الدفاع الحر!',
    workingConditions: 'ركلة مرمى أو بناء من الخلف في 11v11 أمام ضغط 4-4-2 بمهاجمين.',
    opponentReaction: 'إذا خرج لاعب وسط الخصم لمراقبة DM6، يُفتح خط التمرير مباشرة لـ RCM8 بين الخطوط.',
    guide: {
      situation: 'الخصم يضغط بمهاجمين على قلبي دفاعنا في ملعب 11v11.',
      roles: 'GK+RCB+LCB+DM6 يشكلون معيّناً (4 ضد 2)، وRB/LB يفتحان العرض على خط التماس.',
      whereMove: 'RCB/LCB نحو طرفي الصندوق، وDM6 ينزلق خارج ظل الضغط.',
      whenMove: 'قبل استلام الحارس للكرة لتأمين زوايا تمرير فورية.',
      ballPath: 'GK → RCB → DM6 (نصف التفافة) → RCM8 بين الخطوط.',
      goal: 'تجاوز أول خطين للضغط بأمان مع الحفاظ على التوازن.',
      commonMistake: 'تشتيت الكرة للخصم عند أول اقتراب للمهاجمين.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-3-3', [
      {
        title: '1. تشكيل معيّن البناء (4 ضد 2) مع الحارس',
        narration: 'يتباعد قلبا الدفاع ويمدّ الظهيران الملعب بينما يتحرك ⟦الارتكاز #6 خارج ظل مهاجمي الخصم⟧.',
        ourOverrides: { 0: { x: 50, y: 92 }, 2: { x: 68, y: 83 }, 3: { x: 32, y: 83 }, 1: { x: 90, y: 68 }, 4: { x: 10, y: 68 }, 6: { x: 54, y: 68 } },
        oppShiftY: 14,
        ball: { x: 50, y: 90 },
        activeIndices: [0, 2, 3, 6],
        arrows: [
          { from: [50, 92], to: [68, 83], kind: 'ball' },
          { from: [62, 79], to: [68, 83], kind: 'run' },
          { from: [38, 79], to: [32, 83], kind: 'run' },
        ],
        triangles: [[0, 2, 6]],
      },
      {
        title: '2. التمريرة الكاسرة نحو الارتكاز #6',
        narration: 'يجذب قلب الدفاع الأيمن المهاجم ثم يمرر بحدة ⟦إلى الارتكاز #6 بوجه مفتوح نحو الملعب⟧.',
        ourOverrides: { 2: { x: 68, y: 80 }, 6: { x: 54, y: 65 }, 5: { x: 68, y: 48 }, 1: { x: 90, y: 60 }, 8: { x: 86, y: 30 } },
        oppShiftY: 15,
        ball: { x: 54, y: 65 },
        activeIndices: [2, 6, 5],
        arrows: [
          { from: [68, 80], to: [54, 65], kind: 'ball' },
          { from: [70, 54], to: [68, 48], kind: 'run' },
        ],
        zones: [{ x: 54, y: 65, r: 9, label: 'كسر الضغط #6', color: 'cyan' }],
      },
      {
        title: '3. التدرّج لنصف المساحة اليمنى وكسر خط الوسط',
        narration: 'يمرر الارتكاز فوراً لوسط الميدان الأيمن (#8) بين الخطوط ⟦مع جاهزية الجناح والمهاجم على خط التسلل⟧ ✓',
        ourOverrides: { 6: { x: 52, y: 60 }, 5: { x: 68, y: 44 }, 8: { x: 86, y: 26 }, 9: { x: 50, y: 22 }, 10: { x: 20, y: 26 } },
        oppShiftY: 8,
        ball: { x: 68, y: 44 },
        activeIndices: [6, 5, 8, 9],
        arrows: [
          { from: [52, 60], to: [68, 44], kind: 'ball' },
          { from: [68, 44], to: [86, 26], kind: 'ball' },
        ],
        zones: [{ x: 68, y: 44, r: 10, label: 'بناء نظيف ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_433_positional_attack',
    index: 2,
    icon: '👑',
    title: 'الهجوم الموضعي في 4-3-3 (احتلال الممرات الخمسة)',
    category: 'هجومي',
    size: '11v11',
    formationId: '4-3-3',
    involvedRoles: ['DM6', 'RCM8', 'LCM8', 'RW', 'ST9', 'LW'],
    summary: 'توزيع هجومي احترافي على الممرات الخمسة (2 عرض + 2 نصف مساحة + 1 عمق) مع احترام التسلل',
    expectedOutcome: 'تفكيك خط الدفاع الرباعي بزيادة عددية 5 ضد 4 على آخر خط.',
    wrongExecution: 'تكدّس الجناحين ولاعبي الوسط في نفس الممر العمودي.',
    correctExecution: 'RW وLW يمسكان الخطين، RCM8 وLCM8 يحتلان أنصاف المساحات، وST9 يثبّت قلبي الدفاع.',
    coachingCue: 'ممنوع وجود لاعبين في نفس الممر العمودي في الثلث الهجومي!',
    workingConditions: 'الاستحواذ المنظّم في نصف ملعب الخصم بخطة 4-3-3.',
    opponentReaction: 'إذا ضيّق ظهير الخصم على RCM8، يُفتح الخط كاملاً أمام RW لعرضية أرضية.',
    guide: {
      situation: 'نفرض سيطرتنا أمام خط دفاع رباعي منظم في 11v11.',
      roles: 'الممرات الخمسة ممتلئة بالكامل بينما يؤمّن DM6+RCB+LCB التأمين الخلفي (Rest-Defence).',
      whereMove: 'RCM8 وLCM8 يصعدان لأنصاف المساحات بين الظهير وقلب الدفاع.',
      whenMove: 'بمجرد وصول الكرة إلى الارتكاز #6 في نصف الخصم.',
      ballPath: 'DM6 → RCM8 في نصف المساحة → تمريرة قطرية لـ RW → عرضية لـ ST9 أو LCM8.',
      goal: 'فرض معضلة عددية 5 ضد 4 على خط دفاع الخصم.',
      commonMistake: 'تقدم الظهيرين مع الجناحين في نفس الخط وإغلاق مساحة المراوغة.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-3-3', [
      {
        title: '1. احتلال الممرات الخمسة وتأمين الخلف',
        narration: 'يشغل الخماسي الهجومي ⟦الممرات الخمسة كاملة⟧ بينما يؤمّن الارتكاز وقلبا الدفاع الخلف ضد المرتدة.',
        ourOverrides: { 6: { x: 50, y: 54 }, 5: { x: 66, y: 36 }, 7: { x: 34, y: 36 }, 8: { x: 88, y: 30 }, 9: { x: 50, y: 24 }, 10: { x: 12, y: 30 }, 1: { x: 74, y: 62 }, 4: { x: 26, y: 62 } },
        oppShiftY: -2,
        ball: { x: 50, y: 53 },
        activeIndices: [6, 5, 7, 8, 9, 10],
        arrows: [
          { from: [50, 54], to: [66, 36], kind: 'ball' },
          { from: [70, 54], to: [66, 36], kind: 'run' },
          { from: [30, 54], to: [34, 36], kind: 'run' },
        ],
        zones: [{ x: 66, y: 36, r: 9, label: 'نصف المساحة', color: 'gold' }],
      },
      {
        title: '2. سحب الظهير وتمريرة الجناح العريض',
        narration: 'يدخل الوسط الأيمن (#8) لسحب ظهير الخصم، ثم يمرر للجناح الأيمن الحر ⟦مع انطلاق ST9 على خط التسلل⟧.',
        ourOverrides: { 5: { x: 66, y: 32 }, 8: { x: 86, y: 22 }, 9: { x: 54, y: 21 }, 7: { x: 36, y: 26 }, 10: { x: 22, y: 22 } },
        oppShiftY: -2,
        ball: { x: 85, y: 23 },
        activeIndices: [5, 8, 9, 7],
        arrows: [
          { from: [66, 32], to: [86, 22], kind: 'ball' },
          { from: [34, 36], to: [36, 26], kind: 'run' },
        ],
      },
      {
        title: '3. الكرة العكسية للقادم من نصف المساحة (LCM8)',
        narration: 'يسحب المهاجم قلبي الدفاع للقائم القريب، فتصل الكرة العكسية لـ ⟦الوسط الأيسر القادم عند نقطة الجزاء⟧ ✓',
        ourOverrides: { 8: { x: 82, y: 16 }, 9: { x: 60, y: 16 }, 7: { x: 46, y: 20 }, 10: { x: 28, y: 18 } },
        oppShiftY: -4,
        ball: { x: 48, y: 11 },
        activeIndices: [8, 7, 9],
        arrows: [
          { from: [82, 16], to: [46, 20], kind: 'ball' },
          { from: [46, 20], to: [50, 9], kind: 'ball' },
        ],
        zones: [{ x: 46, y: 20, r: 9, label: 'إنهاء الممرات الخمسة ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_4231_double_pivot',
    index: 3,
    icon: '🧭',
    title: 'دوران المحور المزدوج وفتح جيب #10 (4-2-3-1 — 11v11)',
    category: 'هجومي',
    size: '11v11',
    formationId: '4-2-3-1',
    involvedRoles: ['DM6', 'CM8', 'CAM10', 'ST9', 'RCB'],
    summary: 'تدرّج المحورين (أحدهما يهبط والآخر يصعد) لفتح ممر تمرير عمودي إلى صانع الألعاب #10',
    expectedOutcome: 'استلام #10 في الجيب بين الخطوط بوجه مفتوح مع حماية محورين خلفه.',
    wrongExecution: 'وقوف المحورين على خط أفقي واحد يسهل إغلاقهما معاً.',
    correctExecution: 'DM6 يهبط لبناء المثلث مع قلبي الدفاع، وCM8 يتقدم قطرياً لسحب وسط الخصم وإفراغ ممر #10.',
    coachingCue: 'المحوران لا يقفان أبداً على نفس الخط الأفقي — واحد للقاعدة والآخر للربط!',
    workingConditions: 'بناء الهجمة المركزية في خطة 4-2-3-1.',
    opponentReaction: 'إذا بقي محور الخصم ملتصقاً بـ #10، يصبح CM8 حراً تماماً للتقدم بالكرة.',
    guide: {
      situation: 'وسط الخصم يغلق العمق أمام محوري 4-2-3-1.',
      roles: 'DM6 يبني من العمق، CM8 يسحب وسط الخصم يساراً، وCAM10 يتسلل في الجيب الأيمن.',
      whereMove: 'تدرّج قطري بين المحورين يفتح خط التمرير العمودي نحو #10.',
      whenMove: 'فور استلام قلب الدفاع الأيمن للكرة.',
      ballPath: 'RCB → DM6 → تمريرة عمودية كاسرة لـ CAM10 → تمريرة بينية لـ ST9.',
      goal: 'إيصال الكرة لصانع الألعاب #10 في أخطر منطقة في الملعب.',
      commonMistake: 'نزول #10 للخلف كثيراً ومزاحمة المحورين.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-2-3-1', [
      {
        title: '1. تدرّج المحور المزدوج وفتح الممر العمودي',
        narration: 'يهبط المحور الأيمن لفتح زاوية تمرير بينما يصعد المحور الأيسر ⟦لسحب وسط الخصم وفتح ممر #10⟧.',
        ourOverrides: { 5: { x: 58, y: 66 }, 6: { x: 34, y: 52 }, 8: { x: 54, y: 38 }, 10: { x: 50, y: 22 } },
        oppShiftY: 4,
        ball: { x: 58, y: 65 },
        activeIndices: [2, 5, 6, 8],
        arrows: [
          { from: [62, 80], to: [58, 66], kind: 'ball' },
          { from: [38, 61], to: [34, 52], kind: 'run' },
        ],
        zones: [{ x: 54, y: 38, r: 9, label: 'جيب #10', color: 'gold' }],
      },
      {
        title: '2. التمريرة الكاسرة للخطوط نحو صانع الألعاب #10',
        narration: 'يمرر المحور كرة أرضية حادة ⟦إلى صانع الألعاب #10 الذي استدار بنصف التفافة بين الخطوط⟧!',
        ourOverrides: { 5: { x: 58, y: 62 }, 6: { x: 36, y: 50 }, 8: { x: 54, y: 36 }, 10: { x: 46, y: 21 }, 7: { x: 82, y: 28 } },
        oppShiftY: 2,
        ball: { x: 54, y: 36 },
        activeIndices: [5, 8, 10],
        arrows: [
          { from: [58, 62], to: [54, 36], kind: 'ball' },
          { from: [50, 20], to: [46, 21], kind: 'run' },
        ],
        triangles: [[5, 6, 8]],
      },
      {
        title: '3. التمريرة الحاسمة للمهاجم على حافة التسلل',
        narration: 'يمرر #10 كرة بينية متقنة للمهاجم المنطلق على خط آخر مدافع ⟦لينفرد بالمرمى بنظامية تامة⟧ ✓',
        ourOverrides: { 8: { x: 54, y: 32 }, 10: { x: 44, y: 15 }, 7: { x: 76, y: 22 }, 9: { x: 24, y: 24 } },
        oppShiftY: 0,
        ball: { x: 45, y: 11 },
        activeIndices: [8, 10],
        arrows: [
          { from: [54, 32], to: [44, 15], kind: 'ball' },
          { from: [44, 15], to: [49, 9], kind: 'ball' },
        ],
        zones: [{ x: 44, y: 15, r: 9, label: 'بين الخطوط ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_fb_overlap_underlap',
    index: 4,
    icon: '🌊',
    title: 'تداخل الظهير الخارجي والداخلي (Overlap & Underlap)',
    category: 'هجومي',
    size: '11v11',
    formationId: '4-3-3',
    involvedRoles: ['RB', 'RW', 'RCM8', 'DM6', 'ST9'],
    summary: 'صناعة تفوق 2 ضد 1 على الطرف الأيمن بصعود الظهير خلف الجناح القاطع للداخل مع تغطية المحور',
    expectedOutcome: 'تحرير الظهير الأيمن لعرضية أرضية دون رقابة أو فتح زاوية تسديد للجناح.',
    wrongExecution: 'انطلاق الظهير بدون تغطية خلفية فيتلقى الفريق مرتدة من رواقه.',
    correctExecution: 'RW يقطع للداخل ليسحب ظهير الخصم، RB ينطلق على الخط (Overlap)، وDM6+RCM8 يؤمنان الظهر.',
    coachingCue: 'الجناح يدخل لنصف المساحة → الظهير ينطلق على الخط → الارتكاز يغطي ظهر الظهير!',
    workingConditions: 'ضد ظهير خصم صلب في مواجهات 1 ضد 1 في 11v11.',
    opponentReaction: 'إذا تبع ظهير الخصم التداخل الخارجي، يفتح ممر التسديد المباشر للجناح القاطع للداخل.',
    guide: {
      situation: 'الجناح الأيمن يواجه ظهيراً قوياً ويحتاج مساندة لكسر الطرف.',
      roles: 'RW يدخل بالكرة، RB ينطلق من خلفه بسرعة، RCM8/DM6 يؤمنان الظهر.',
      whereMove: 'RB على خط التماس خلف ظهر ظهير الخصم.',
      whenMove: 'لحظة دخول RW بالكرة خطوتين نحو العمق.',
      ballPath: 'RW → تمريرة موزونة لـ RB (في وضعية غير متسللة) → كرة عكسية لـ ST9.',
      goal: 'خلق تفوق عددي 2 ضد 1 على الطرف بأمان تكتيكي كامل.',
      commonMistake: 'تسلل الظهير بسبب الانطلاق المبكر قبل دخول الجناح.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-3-3', [
      {
        title: '1. قطع الجناح للداخل وانطلاق الظهير (Overlap)',
        narration: 'يدخل الجناح الأيمن للداخل بالكرة ليسحب ظهير الخصم، ⟦وينفجر الظهير الأيمن خلف ظهره على الخط⟧.',
        ourOverrides: { 8: { x: 74, y: 34 }, 1: { x: 88, y: 42 }, 5: { x: 66, y: 48 }, 6: { x: 56, y: 60 }, 2: { x: 64, y: 74 }, 3: { x: 42, y: 76 }, 4: { x: 24, y: 72 } },
        oppShiftY: 2,
        ball: { x: 74, y: 34 },
        activeIndices: [8, 1, 5],
        arrows: [
          { from: [82, 28], to: [74, 34], kind: 'ball' },
          { from: [84, 76], to: [88, 28], kind: 'run' },
          { from: [50, 61], to: [56, 60], kind: 'cover' },
        ],
      },
      {
        title: '2. التمريرة الموزونة للظهير وتأمين التغطية الخلفية',
        narration: 'يمرر الجناح في مسار الظهير المنطلق (قبل خط التسلل) بينما ⟦يؤمّن الثلاثي الخلفي والارتكاز العمق⟧.',
        ourOverrides: { 8: { x: 70, y: 32 }, 1: { x: 88, y: 22 }, 5: { x: 64, y: 46 }, 6: { x: 56, y: 58 }, 9: { x: 52, y: 18 }, 10: { x: 30, y: 20 } },
        oppShiftY: 0,
        ball: { x: 87, y: 22 },
        activeIndices: [8, 1, 9],
        arrows: [{ from: [70, 32], to: [88, 22], kind: 'ball' }],
        zones: [{ x: 88, y: 22, r: 9, label: 'تفوق 2 ضد 1', color: 'gold' }],
      },
      {
        title: '3. عرضية أرضية حاسمة وإنهاء داخل الصندوق',
        narration: 'يرسل الظهير الأيمن كرة أرضية حادة للمهاجم عند القائم القريب مع متابعة الجناح الأيسر عند القائم البعيد ✓',
        ourOverrides: { 1: { x: 86, y: 18 }, 9: { x: 54, y: 15 }, 10: { x: 34, y: 17 }, 8: { x: 64, y: 28 } },
        oppShiftY: -2,
        ball: { x: 52, y: 10 },
        activeIndices: [1, 9, 10],
        arrows: [
          { from: [86, 18], to: [54, 15], kind: 'ball' },
          { from: [54, 15], to: [50, 9], kind: 'ball' },
        ],
        zones: [{ x: 54, y: 15, r: 9, label: 'إنهاء التداخل ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_inverted_fullback',
    index: 5,
    icon: '♟️',
    title: 'الظهير المقلوب وتشكيل 3-2-5 الهجومي (11v11)',
    category: 'هجومي',
    size: '11v11',
    formationId: '4-3-3',
    involvedRoles: ['LB', 'DM6', 'RCB', 'LCB', 'RB', 'LCM8'],
    summary: 'دخول الظهير الأيسر بجوار الارتكاز #6 لبناء قاعدة 3-2 تحمي المرتدات وتطلق الوسط للأمام',
    expectedOutcome: 'سيطرة مطلقة على وسط الملعب وتأمين 5 لاعبين للوقاية ضد المرتدات.',
    wrongExecution: 'صعود الظهيرين معاً وترك قلبي الدفاع مكشوفين في 2 ضد 2.',
    correctExecution: 'LB يدخل بجانب DM6، وRB ينضم لقلبي الدفاع كثلاثي خلفي، فيتقدم RCM8 وLCM8 بحرية.',
    coachingCue: 'الظهير المقلوب يحوّل 4-3-3 بالكرة إلى 3-2-5 محصّنة تماماً!',
    workingConditions: 'الاستحواذ العالي في 11v11 ضد خصم يعتمد على المرتدات السريعة.',
    opponentReaction: 'إذا ضغط جناح الخصم على الظهير المقلوب بالعمق، يصبح الجناح الأيسر LW في 1 ضد 1 مفتوح.',
    guide: {
      situation: 'نريد السيطرة على الوسط وإطلاق ثنائي #8 للصندوق دون كشف الدفاع.',
      roles: 'LB يتحول لمحور ثانٍ بجانب DM6، بينما يثبّت RB+RCB+LCB ثلاثي البناء الخلفي.',
      whereMove: 'LB نحو نصف المساحة الوسطى بجانب DM6، وLCM8 يصعد لجانب المهاجم.',
      whenMove: 'بمجرد تثبيت الاستحواذ في نصف ملعب الخصم.',
      ballPath: 'LCB → LB المقلوب → تمريرة قطرية لـ LW المعزول أو اختراق LCM8.',
      goal: 'تحقيق التفوق في الوسط + حماية كاملة ضد المرتدات.',
      commonMistake: 'تردّد الظهير بين الخط والعمق وفقدان التمركز.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-3-3', [
      {
        title: '1. تحول الظهير الأيسر للمحور وبناء قاعدة 3-2',
        narration: 'يدخل الظهير الأيسر بجانب الارتكاز #6 ⟦لتتحول الخطة إلى 3-2-5 مثالية للسيطرة والتأمين⟧.',
        ourOverrides: { 1: { x: 76, y: 74 }, 2: { x: 52, y: 76 }, 3: { x: 26, y: 74 }, 4: { x: 38, y: 56 }, 6: { x: 60, y: 56 }, 7: { x: 32, y: 34 }, 5: { x: 68, y: 34 }, 10: { x: 12, y: 28 }, 8: { x: 88, y: 28 } },
        oppShiftY: 0,
        ball: { x: 38, y: 56 },
        activeIndices: [4, 6, 7],
        arrows: [
          { from: [16, 76], to: [38, 56], kind: 'run' },
          { from: [30, 54], to: [32, 34], kind: 'run' },
        ],
        zones: [{ x: 49, y: 56, r: 12, label: 'محور مزدوج 3-2', color: 'cyan' }],
      },
      {
        title: '2. عزل الجناح الأيسر في موقف 1 ضد 1',
        narration: 'يجذب الظهير المقلوب وسط الخصم للداخل، ⟦ثم يمرر للجناح الأيسر المعزول على الخط الجانبي⟧!',
        ourOverrides: { 4: { x: 38, y: 52 }, 6: { x: 58, y: 54 }, 10: { x: 14, y: 26 }, 7: { x: 32, y: 26 }, 9: { x: 52, y: 20 } },
        oppShiftY: -2,
        ball: { x: 15, y: 27 },
        activeIndices: [4, 10, 7],
        arrows: [
          { from: [38, 52], to: [14, 26], kind: 'ball' },
          { from: [32, 34], to: [32, 26], kind: 'run' },
        ],
      },
      {
        title: '3. اختراق الوسط الأيسر للعمق والإنهاء',
        narration: 'يمرر الجناح تمريرة بينية للوسط الأيسر المنطلق في نصف المساحة ⟦مع تأمين كامل للخلف بـ 5 لاعبين⟧ ✓',
        ourOverrides: { 10: { x: 18, y: 22 }, 7: { x: 34, y: 16 }, 9: { x: 54, y: 16 }, 4: { x: 40, y: 50 }, 6: { x: 58, y: 52 } },
        oppShiftY: -4,
        ball: { x: 36, y: 12 },
        activeIndices: [10, 7, 4, 6],
        arrows: [
          { from: [18, 22], to: [34, 16], kind: 'ball' },
          { from: [34, 16], to: [48, 9], kind: 'ball' },
        ],
        zones: [{ x: 34, y: 16, r: 9, label: 'سيطرة 3-2-5 ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_wide_overload_switch',
    index: 6,
    icon: '🔀',
    title: 'التحميل على طرف وتبديل اللعب في 3-5-2 (11v11)',
    category: 'هجومي',
    size: '11v11',
    formationId: '3-5-2',
    involvedRoles: ['RWB', 'RCM8', 'DM6', 'LWB', 'RS', 'LS'],
    summary: 'سحب دفاع الخصم بالكامل نحو اليمين ثم كرة قطرية طويلة لـ LWB المنطلق في الرواق الخالي',
    expectedOutcome: 'استلام LWB بمساحة 20 متراً وإرسال عرضية قاتلة لثنائي الهجوم.',
    wrongExecution: 'إرسال الكرة الطويلة قبل سحب الخصم لليمين.',
    correctExecution: 'مثلث قصير بين RWB وRCM8 وRS على اليمين → إعادة لـ DM6 → تبديل لعب قطري لـ LWB.',
    coachingCue: 'الظهير الجناح العكسي (LWB) هو أخطر سلاح في 3-5-2 — ابقَ عريضاً وانتظر التبديل!',
    workingConditions: 'الاستحواذ المنظّم في 3-5-2 أمام دفاع يميل بقوة نحو جهة الكرة.',
    opponentReaction: 'إذا تأخر ظهير الخصم في التغطية، يخترق LWB مباشرة نحو المرمى.',
    guide: {
      situation: 'دفاع الخصم مائل بالكامل لإغلاق الجهة اليمنى أمام 3-5-2.',
      roles: 'RWB+RCM8+RS يجذبون الضغط يميناً، DM6 ينقل اللعب، وLWB يهاجم الجهة اليسرى الخالية.',
      whereMove: 'LWB يرتفع على خط التماس الأيسر مع الحفاظ على التسلل.',
      whenMove: 'فور عودة الكرة إلى الارتكاز #6 بوجه مفتوح.',
      ballPath: 'RWB → RCM8 → DM6 → تمريرة طويلة قطرية لـ LWB → عرضية لـ RS وLS.',
      goal: 'ضرب أضعف نقطة في دفاع الخصم (الجانب الضعيف / Weak Side).',
      commonMistake: 'بطء التمرير بين 4 لاعبين مما يسمح للخصم بالانزلاق لليسار.',
    },
    frames: buildFormationScenarioFrames('11v11', '3-5-2', [
      {
        title: '1. مثلث التحميل الأيمن وسحب كتلة الخصم',
        narration: 'يشكّل الثلاثي الأيمن مثلث تمرير سريع ⟦يجبر دفاع الخصم بالكامل على الميل نحو اليمين⟧.',
        ourOverrides: { 4: { x: 88, y: 44 }, 5: { x: 72, y: 48 }, 6: { x: 54, y: 58 }, 8: { x: 10, y: 38 }, 9: { x: 68, y: 26 }, 10: { x: 42, y: 24 } },
        oppOverrides: { 1: { x: 36, y: 26 }, 2: { x: 54, y: 24 }, 3: { x: 72, y: 24 }, 4: { x: 86, y: 28 }, 5: { x: 44, y: 46 }, 6: { x: 64, y: 46 }, 7: { x: 82, y: 46 } },
        ball: { x: 72, y: 48 },
        activeIndices: [4, 5, 6],
        arrows: [{ from: [72, 48], to: [54, 58], kind: 'ball' }],
        triangles: [[4, 5, 6]],
      },
      {
        title: '2. تبديل اللعب القطري للظهير الجناح الأيسر',
        narration: 'يرفع الارتكاز رأسه ويرسل كرة قطرية دقيقة ⟦نحو الظهير الجناح الأيسر (LWB) الحر تماماً⟧!',
        ourOverrides: { 6: { x: 52, y: 56 }, 8: { x: 12, y: 28 }, 7: { x: 32, y: 42 }, 9: { x: 60, y: 20 }, 10: { x: 38, y: 20 } },
        oppOverrides: { 1: { x: 34, y: 26 }, 2: { x: 52, y: 24 }, 3: { x: 70, y: 24 }, 4: { x: 84, y: 28 } },
        ball: { x: 13, y: 29 },
        activeIndices: [6, 8, 10, 9],
        arrows: [
          { from: [52, 56], to: [12, 28], kind: 'ball' },
          { from: [10, 38], to: [12, 28], kind: 'run' },
        ],
        zones: [{ x: 12, y: 28, r: 11, label: 'تبديل اللعب!', color: 'gold' }],
      },
      {
        title: '3. عرضية لثنائي الهجوم وإنهاء القائم البعيد',
        narration: 'يرسل LWB عرضية متقنة لثنائي الهجوم داخل الصندوق ⟦ليسدّد المهاجم الأيمن عند القائم البعيد⟧ ✓',
        ourOverrides: { 8: { x: 16, y: 20 }, 10: { x: 42, y: 16 }, 9: { x: 60, y: 16 }, 4: { x: 76, y: 24 } },
        oppShiftY: -2,
        ball: { x: 58, y: 12 },
        activeIndices: [8, 9, 10],
        arrows: [
          { from: [16, 20], to: [60, 16], kind: 'ball' },
          { from: [60, 16], to: [52, 9], kind: 'ball' },
        ],
        zones: [{ x: 60, y: 16, r: 9, label: 'هدف الـ Weak Side ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_third_man_between_lines',
    index: 7,
    icon: '🔺',
    title: 'الرجل الثالث بين الخطوط (كسر خط الوسط في 11v11)',
    category: 'هجومي',
    size: '11v11',
    formationId: '4-2-3-1',
    involvedRoles: ['LCB', 'ST9', 'CAM10', 'LW'],
    summary: 'استغلال تمريرة عمودية للمهاجم لتهيئة الكرة لصانع الألعاب #10 أو الجناح القاطع خلف محوري الخصم',
    expectedOutcome: 'استلام الكرة بوجه مفتوح أمام خط دفاع الخصم دون ضغط من الخلف.',
    wrongExecution: 'تمرير كرة جانبية بطيئة تسمح للخصم بإغلاق كل الممرات.',
    correctExecution: 'LCB → ST9 (جدار) → CAM10 (الرجل الثالث) → تمريرة بينية لـ LW.',
    coachingCue: 'عينك على المهاجم؛ لحظة نزوله خطوتين ينطلق #10 لاستلام اللمسة الواحدة!',
    workingConditions: 'ضد كتلة وسط متماسكة تغلق التمرير المباشر لصانع الألعاب.',
    opponentReaction: 'إذا ضغط قلب الدفاع على #10، ينطلق المهاجم فوراً في الفراغ خلفه.',
    guide: {
      situation: 'محورا الخصم يمنعان التمرير المباشر لـ #10 في 4-2-3-1.',
      roles: 'LCB يمرر لـ ST9، وST9 يهيئها بلمسة واحدة لـ CAM10 المنطلق كرجل ثالث.',
      whereMove: 'CAM10 يتحرك في المساحة الفارغة خلف محوري الخصم.',
      whenMove: 'مع لحظة خروج الكرة من قدم LCB.',
      ballPath: 'LCB → ST9 → CAM10 → LW المنطلق خلف الظهير.',
      goal: 'تجاوز خط الوسط بالكامل وتهديد خط الدفاع مباشرة.',
      commonMistake: 'محاولة المهاجم الدوران بظهره للمرمى تحت ضغط قلبي الدفاع.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-2-3-1', [
      {
        title: '1. التمريرة العمودية من قلب الدفاع للمهاجم الجدار',
        narration: 'يكسر قلب الدفاع الأيسر خط الوسط بتمريرة حادة ⟦إلى المهاجم الذي هبط خطوتين كجدار⟧.',
        ourOverrides: { 3: { x: 38, y: 70 }, 10: { x: 48, y: 30 }, 8: { x: 56, y: 42 }, 9: { x: 20, y: 34 } },
        oppShiftY: 4,
        ball: { x: 48, y: 31 },
        activeIndices: [3, 10, 8],
        arrows: [{ from: [38, 70], to: [48, 30], kind: 'ball' }],
      },
      {
        title: '2. تهيئة بلمسة واحدة لـ #10 (الرجل الثالث)',
        narration: 'يهيئ المهاجم الكرة بلمسة ناعمة للخلف ⟦في طريق #10 الذي انفصل عن محوري الخصم بوجه مفتوح⟧!',
        ourOverrides: { 10: { x: 50, y: 28 }, 8: { x: 44, y: 36 }, 9: { x: 22, y: 24 }, 7: { x: 78, y: 26 } },
        oppShiftY: 2,
        ball: { x: 44, y: 36 },
        activeIndices: [10, 8, 9],
        arrows: [
          { from: [48, 30], to: [44, 36], kind: 'ball' },
          { from: [56, 42], to: [44, 36], kind: 'run' },
          { from: [20, 34], to: [22, 24], kind: 'run' },
        ],
        triangles: [[3, 10, 8]],
      },
      {
        title: '3. تمريرة بينية حاسمة للجناح الأيسر',
        narration: 'يرسل #10 تمريرة بينية خلف الظهير الأيمن للخصم ⟦لينفرد الجناح الأيسر بالمرمى⟧ ✓',
        ourOverrides: { 8: { x: 44, y: 32 }, 9: { x: 26, y: 16 }, 10: { x: 54, y: 17 } },
        oppShiftY: 0,
        ball: { x: 28, y: 13 },
        activeIndices: [8, 9, 10],
        arrows: [
          { from: [44, 32], to: [26, 16], kind: 'ball' },
          { from: [26, 16], to: [48, 9], kind: 'ball' },
        ],
        zones: [{ x: 26, y: 16, r: 9, label: 'كسر الخطين ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_break_low_block',
    index: 8,
    icon: '🔓',
    title: 'اختراق التكتل الدفاعي المنخفض (Low Block 11v11)',
    category: 'هجومي',
    size: '11v11',
    formationId: '4-3-3',
    involvedRoles: ['DM6', 'RCM8', 'RW', 'ST9', 'LCM8'],
    summary: 'تفكيك دفاع من 10 لاعبين عبر تدوير سريع + سحب من العمق + كرة عكسية من نصف المساحة',
    expectedOutcome: 'خلق فرصة عالية القيمة داخل الصندوق عبر الكرة العكسية (Cutback) دون عرضيات عشوائية.',
    wrongExecution: 'إرسال عرضيات عالية متكررة يلتقطها قلبا الدفاع والحارس بسهولة.',
    correctExecution: 'جذب الخصم لطرف، تمريرة سريعة لنصف المساحة (RCM8)، ثم كرة أرضية عكسية لنقطة الجزاء.',
    coachingCue: 'الصبر في التدوير ثم تسريع مفاجئ بلمسة واحدة داخل نصف المساحة!',
    workingConditions: 'عندما يدافع الخصم بـ 4-5-1 أو 5-4-1 في ثلثه الأخير.',
    opponentReaction: 'إذا تراجع الخط بالكامل لمنطقة الست ياردات، يتاح التسديد النظيف من حافة القوس.',
    guide: {
      situation: 'الخصم متكتل بـ 10 لاعبين أمام منطقة جزائه.',
      roles: 'RW يمدّ العرض، RCM8 يخترق نصف المساحة، ST9 يسحب المدافعين للقائم القريب، وLCM8 ينهي.',
      whereMove: 'اختراق قطري حاد في القناة بين ظهير وقلب دفاع الخصم.',
      whenMove: 'عند لحظة دوران الخصم نحو الطرف الأيمن.',
      ballPath: 'DM6 → RW → تمريرة بينية لـ RCM8 في القناة → كرة عكسية أرضية لـ LCM8.',
      goal: 'صناعة هدف منظم ضد دفاع مغلق بالكامل.',
      commonMistake: 'التسرّع بالتسديد في أرجل المدافعين من 30 متراً.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-3-3', [
      {
        title: '1. تمديد التكتل وفتح قناة نصف المساحة',
        narration: 'يمدّ الجناح الأيمن الملعب لأقصى اليمين لإبعاد ظهير الخصم ⟦وفتح القناة الضيقة خلفه⟧.',
        ourOverrides: { 6: { x: 50, y: 48 }, 8: { x: 88, y: 26 }, 5: { x: 70, y: 34 }, 9: { x: 52, y: 20 }, 7: { x: 36, y: 32 }, 1: { x: 74, y: 52 }, 4: { x: 26, y: 52 } },
        oppShiftY: -8,
        ball: { x: 86, y: 26 },
        activeIndices: [8, 5, 9],
        arrows: [
          { from: [50, 48], to: [88, 26], kind: 'ball' },
          { from: [70, 34], to: [72, 18], kind: 'run' },
        ],
        zones: [{ x: 72, y: 18, r: 9, label: 'قناة الاختراق', color: 'gold' }],
      },
      {
        title: '2. التمريرة السريعة للقادم في القناة',
        narration: 'تمريرة أرضية حادة للوسط الأيمن المنطلق في القناة ⟦على خط واحد مع آخر مدافع لتفادي التسلل⟧.',
        ourOverrides: { 8: { x: 86, y: 26 }, 5: { x: 72, y: 16 }, 9: { x: 58, y: 14 }, 7: { x: 46, y: 22 }, 10: { x: 26, y: 20 } },
        oppShiftY: -10,
        ball: { x: 72, y: 16 },
        activeIndices: [8, 5, 7],
        arrows: [
          { from: [86, 26], to: [72, 16], kind: 'ball' },
          { from: [36, 32], to: [46, 22], kind: 'run' },
        ],
      },
      {
        title: '3. الكرة العكسية (Cutback) والإنهاء النظيف',
        narration: 'يسحب المهاجم الرقابة للقائم القريب، فتصل الكرة العكسية لـ ⟦الوسط الأيسر الحر عند نقطة الجزاء⟧ ✓',
        ourOverrides: { 5: { x: 72, y: 15 }, 9: { x: 60, y: 13 }, 7: { x: 48, y: 20 }, 10: { x: 28, y: 18 } },
        oppShiftY: -10,
        ball: { x: 48, y: 10 },
        activeIndices: [5, 7],
        arrows: [
          { from: [72, 15], to: [48, 20], kind: 'ball' },
          { from: [48, 20], to: [50, 9], kind: 'ball' },
        ],
        zones: [{ x: 48, y: 20, r: 9, label: 'اختراق التكتل ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_attack_high_line_offside',
    index: 9,
    icon: '🚩',
    title: 'ضرب الخط الدفاعي المتقدم وتوقيت التسلل (11v11)',
    category: 'هجومي',
    size: '11v11',
    formationId: '4-4-2',
    involvedRoles: ['RCM8', 'RS', 'LS', 'RM'],
    summary: 'التحرّك القوسي على كتف آخر مدافع لكسر مصيدة التسلل وضرب المساحة الشاسعة خلف خط الدفاع',
    expectedOutcome: 'انفراد قانوني 100% بالمرمى دون الوقوع في التسلل.',
    wrongExecution: 'الركض المستقيم المبكر والوقوع المتكرر في مصيدة التسلل.',
    correctExecution: 'جري قوسي موازٍ للخط حتى لحظة رفع رأس الممرّر، ثم انفجار عمودي خلف الظهر.',
    coachingCue: 'انظر جانباً لآخر مدافع واجعل جريك على شكل قوس (C-Run) — توقيت التمرير والركض واحد!',
    workingConditions: 'أمام خصم يدافع بخط دفاع عالٍ قرب منتصف الملعب في 11v11.',
    opponentReaction: 'إذا تراجع الدفاع خوفاً من الكرة الطولية، يفتح الوسط فوراً للعب الأرضي السهل.',
    guide: {
      situation: 'الخصم يرفع خط دفاعه لمنتصف الملعب لتطبيق مصيدة التسلل.',
      roles: 'LS يهبط لسحب قلب الدفاع، RCM8 يرفع رأسه للتمرير، وRS ينطلق قوسياً خلف الخط.',
      whereMove: 'انطلاقة قوسية على نفس مستوى آخر مدافع ثم قطرياً نحو المرمى.',
      whenMove: 'لحظة تهيؤ قدم لاعب الوسط للتمرير.',
      ballPath: 'RCM8 → تمريرة ساقطة/بينية خلف خط الدفاع → انفراد RS.',
      goal: 'معاقبة الخط الدفاعي المتقدم دون تسلل.',
      commonMistake: 'الوقوف خلف المدافعين وانتظار الكرة في موقف تسلل واضح.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-4-2', [
      {
        title: '1. رصد الخط العالي والوقوف على حافة التسلل',
        narration: 'يرفع الخصم خط دفاعه للمنتصف؛ ⟦يهبط المهاجم الأيسر بينما يجهّز المهاجم الأيمن ركضة قوسية قانونية⟧.',
        ourOverrides: { 6: { x: 56, y: 56 }, 10: { x: 38, y: 46 }, 9: { x: 64, y: 42 }, 5: { x: 84, y: 48 } },
        oppOverrides: { 1: { x: 22, y: 40 }, 2: { x: 42, y: 40 }, 3: { x: 60, y: 40 }, 4: { x: 80, y: 40 } },
        ball: { x: 56, y: 55 },
        activeIndices: [6, 9, 10],
        arrows: [
          { from: [64, 42], to: [56, 22], kind: 'run' },
          { from: [38, 24], to: [38, 46], kind: 'run' },
        ],
        zones: [{ x: 56, y: 24, r: 12, label: 'خلف الخط العالي', color: 'gold' }],
      },
      {
        title: '2. التمريرة المتزامنة وكسر المصيدة بنظامية',
        narration: 'لحظة تمرير الوسط، ينفجر المهاجم الأيمن من خلف خط التسلل ⟦ليسبق المدافعين بخطوتين كاملتين⟧!',
        ourOverrides: { 6: { x: 56, y: 52 }, 9: { x: 54, y: 22 }, 10: { x: 38, y: 36 } },
        oppOverrides: { 1: { x: 24, y: 38 }, 2: { x: 44, y: 38 }, 3: { x: 62, y: 38 }, 4: { x: 78, y: 38 } },
        ball: { x: 54, y: 22 },
        activeIndices: [6, 9],
        arrows: [{ from: [56, 52], to: [54, 22], kind: 'ball' }],
      },
      {
        title: '3. الانفراد القانوني وإنهاء الهجمة',
        narration: 'ينفرد المهاجم بالحارس دون تسلل ويسدّد بثقة في الشباك ✓',
        ourOverrides: { 9: { x: 50, y: 15 }, 10: { x: 38, y: 24 } },
        oppOverrides: { 1: { x: 28, y: 30 }, 2: { x: 44, y: 28 }, 3: { x: 60, y: 28 }, 4: { x: 76, y: 30 } },
        ball: { x: 50, y: 9 },
        activeIndices: [9],
        arrows: [{ from: [50, 15], to: [50, 9], kind: 'ball' }],
        zones: [{ x: 50, y: 14, r: 10, label: 'كسر التسلل ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_gegenpress_trap',
    index: 10,
    icon: '🔥',
    title: 'الضغط العكسي المنظم (Gegenpressing — 11v11)',
    category: 'مواقف حاسمة',
    size: '11v11',
    formationId: '4-3-3',
    involvedRoles: ['ST9', 'RW', 'RCM8', 'DM6', 'RB'],
    summary: 'خنق حامل الكرة فور فقدانها في الثلث الهجومي خلال 5 ثوانٍ مع الحفاظ على الخط الخلفي متماسكاً',
    expectedOutcome: 'استعادة الكرة في الثلث الأخير ومهاجمة دفاع غير منظّم.',
    wrongExecution: 'انقضاض لاعب واحد فقط بينما يقف الباقون متفرجين.',
    correctExecution: 'قفص ضغط رباعي (ST9 + RW + RCM8 + RB) يغلق كل الزوايا القريبة وDM6 يقطع ممر العمق.',
    coachingCue: 'الضغط العكسي ينجح فقط إذا تحرّك 4 لاعبين في نفس الثانية!',
    workingConditions: 'فقدان الكرة قرب الطرف الأيمن في نصف الخصم.',
    opponentReaction: 'إذا أُجبر الخصم على تشتيت طويل، يلتقطه قلبا الدفاع ونبدأ موجة هجوم ثانية.',
    guide: {
      situation: 'خسرنا الكرة للتو قرب ظهير الخصم الأيسر.',
      roles: 'RW يضغط حامل الكرة، ST9 يغلق قلب الدفاع، RCM8 يغلق المحور، وRB يضغط على الجناح.',
      whereMove: 'إغلاق دائرة نصف قطرها 12 متراً حول منطقة الفقدان.',
      whenMove: 'في الثانية صفر بعد خسارة الكرة.',
      ballPath: 'إجبار تمريرة خاطئة للعمق → خطف من DM6 → تمريرة فورية لـ ST9.',
      goal: 'تحويل فقدان الكرة لأفضل صانع ألعاب في كرة القدم الحديثة.',
      commonMistake: 'الاندفاع العشوائي خلف الكرة وترك ممر التمرير للعمق مفتوحاً.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-3-3', [
      {
        title: '1. تشكيل قفص الضغط العكسي فور الفقدان',
        narration: 'خسرنا الكرة على اليمين — يغلق 4 لاعبين ⟦كل زوايا الخروج القريبة خلال ثانيتين⟧.',
        ourOverrides: { 8: { x: 80, y: 28 }, 9: { x: 64, y: 24 }, 5: { x: 70, y: 38 }, 1: { x: 84, y: 44 }, 6: { x: 54, y: 48 }, 2: { x: 60, y: 62 }, 3: { x: 40, y: 62 } },
        oppShiftY: -2,
        ball: { x: 82, y: 26 },
        activeIndices: [8, 9, 5, 6],
        arrows: [
          { from: [82, 28], to: [80, 27], kind: 'run' },
          { from: [70, 54], to: [70, 38], kind: 'run' },
          { from: [50, 61], to: [54, 48], kind: 'cover' },
        ],
        triangles: [[8, 9, 5]],
        zones: [{ x: 80, y: 28, r: 10, label: 'قفص 5 ثوانٍ', color: 'rose' }],
      },
      {
        title: '2. قطع التمريرة المستعجلة في العمق',
        narration: 'تحت الحصار يضطر الظهير لتمريرة عشوائية للعمق ⟦فيقطعها الوسط الأيمن فوراً⟧!',
        ourOverrides: { 5: { x: 64, y: 34 }, 9: { x: 50, y: 20 }, 10: { x: 26, y: 22 }, 8: { x: 78, y: 24 } },
        oppShiftY: -2,
        ball: { x: 64, y: 34 },
        activeIndices: [5, 9, 10],
        arrows: [{ from: [82, 26], to: [64, 34], kind: 'ball' }],
        zones: [{ x: 64, y: 34, r: 9, label: 'استعادة عالية!', color: 'gold' }],
      },
      {
        title: '3. هجمة خاطفة قبل التنظيم الدفاعي',
        narration: 'تمريرة فورية من لمسة واحدة إلى رأس الحربة #9 ليسدّد في الزاوية المفتوحة ✓',
        ourOverrides: { 5: { x: 62, y: 30 }, 9: { x: 50, y: 15 }, 10: { x: 28, y: 18 } },
        oppShiftY: -2,
        ball: { x: 50, y: 9 },
        activeIndices: [5, 9],
        arrows: [
          { from: [62, 30], to: [50, 15], kind: 'ball' },
          { from: [50, 15], to: [50, 9], kind: 'ball' },
        ],
        zones: [{ x: 50, y: 15, r: 9, label: 'إنهاء ضغط عكسي ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_high_line_rest_defence',
    index: 11,
    icon: '🛡️',
    title: 'تنظيم التأمين الخلفي وخط التسلل (Rest-Defence 11v11)',
    category: 'دفاعي',
    size: '11v11',
    formationId: '4-2-3-1',
    involvedRoles: ['GK', 'RCB', 'LCB', 'DM6', 'CM8', 'LB'],
    summary: 'ضبط قاعدة (+1) في الخلف أثناء الهجوم مع تقدّم الحارس كحارس كنّاس لإحباط المرتدات',
    expectedOutcome: 'إيقاف هجمات الخصم المرتدة قبل بدايتها وفرض مصيدة تسلل محكمة.',
    wrongExecution: 'انشغال الدفاع بمشاهدة الهجمة وترك مهاجمي الخصم في موقف 2 ضد 2.',
    correctExecution: 'إبقاء 3 مدافعين + محورين (أو +1 على مهاجمي الخصم) متقاربين في المنتصف مع صعود الحارس.',
    coachingCue: 'قاعدة التأمين الخلفي (+1): إذا ترك الخصم مهاجمَين، نُبقي 3 لاعبين للرقابة والتغطية!',
    workingConditions: 'أثناء سيطرتنا الهجومية الطويلة في نصف ملعب الخصم.',
    opponentReaction: 'إذا حاول الخصم كرة طويلة خلف الخط العالي، يخرج الحارس الكنّاس لإبعادها مبكراً.',
    guide: {
      situation: 'نهاجم بكثافة والخصم يُبقي مهاجمين سريعين لانتظار المرتدة.',
      roles: 'RCB+LCB+LB يثبّتون ثلاثي (+1) خلف مهاجمي الخصم، DM6 يغلق الكرة الثانية، وGK يتقدم ككنّاس.',
      whereMove: 'خط دفاعي موحّد قرب خط المنتصف مع وقفة جانبية جاهزة للركض الخلفي.',
      whenMove: 'طوال فترة استحواذنا في الثلث الهجومي.',
      ballPath: 'قطع التمريرة الطولية من LCB أو الحارس الكنّاس وإعادة الهجوم فوراً.',
      goal: 'منع استقبال أهداف مرتدة ساذجة أثناء السيطرة.',
      commonMistake: 'بقاء الحارس على خط المرمى وترك 40 متراً خالية خلف الدفاع.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-2-3-1', [
      {
        title: '1. ضبط قاعدة (+1) وصعود الحارس الكنّاس',
        narration: 'أثناء هجومنا، ⟦يثبّت ثلاثي الدفاع والمحوران قاعدة تأمين (+1)⟧ ويتقدم الحارس لمراقبة العمق.',
        ourOverrides: { 0: { x: 50, y: 78 }, 2: { x: 60, y: 58 }, 3: { x: 40, y: 58 }, 4: { x: 24, y: 58 }, 5: { x: 56, y: 46 }, 6: { x: 38, y: 46 }, 1: { x: 84, y: 34 }, 7: { x: 76, y: 24 }, 8: { x: 50, y: 28 }, 9: { x: 20, y: 26 }, 10: { x: 52, y: 18 } },
        oppOverrides: { 9: { x: 60, y: 54 }, 10: { x: 42, y: 54 } },
        ball: { x: 76, y: 25 },
        activeIndices: [0, 2, 3, 4, 5],
        arrows: [
          { from: [50, 93], to: [50, 78], kind: 'cover' },
          { from: [62, 80], to: [60, 58], kind: 'cover' },
        ],
        zones: [{ x: 48, y: 56, r: 14, label: 'تأمين (+1) محكم', color: 'cyan' }],
      },
      {
        title: '2. اعتراض تمريرة المرتدة الطولية',
        narration: 'يحاول الخصم إطلاق كرة طويلة خلف خط الدفاع، ⟦فيقرؤها قلب الدفاع والحارس الكنّاس بسهولة⟧.',
        ourOverrides: { 0: { x: 50, y: 72 }, 2: { x: 56, y: 64 }, 3: { x: 42, y: 64 }, 4: { x: 28, y: 62 }, 5: { x: 54, y: 50 }, 6: { x: 38, y: 50 } },
        oppOverrides: { 9: { x: 58, y: 58 }, 10: { x: 42, y: 60 } },
        ball: { x: 52, y: 68 },
        activeIndices: [0, 2, 3],
        arrows: [
          { from: [70, 32], to: [52, 68], kind: 'ball' },
          { from: [50, 78], to: [50, 72], kind: 'run' },
        ],
      },
      {
        title: '3. إعادة الهجوم بموجة ثانية منظمة',
        narration: 'يستحوذ الحارس ويمرر بهدوء للمحور لتبدأ ⟦موجة هجوم ثانية دون أي مخاطرة على مرمانا⟧ ✓',
        ourOverrides: { 0: { x: 50, y: 76 }, 5: { x: 56, y: 54 }, 8: { x: 50, y: 36 } },
        oppShiftY: 2,
        ball: { x: 56, y: 54 },
        activeIndices: [0, 5, 8],
        arrows: [
          { from: [50, 76], to: [56, 54], kind: 'ball' },
          { from: [56, 54], to: [50, 36], kind: 'ball' },
        ],
        zones: [{ x: 56, y: 54, r: 10, label: 'إحباط المرتدة ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_counter_vs_advanced_fb',
    index: 12,
    icon: '⚡',
    title: 'الهجمة المرتدة خلف الأظهرة المتقدمة (4-4-2 — 11v11)',
    category: 'هجومي',
    size: '11v11',
    formationId: '4-4-2',
    involvedRoles: ['RCM8', 'RM', 'RS', 'LS'],
    summary: 'ضرب المساحة الشاسعة خلف ظهيري الخصم الصاعدين فور قطع الكرة بكتلة 4-4-2',
    expectedOutcome: 'وصول المهاجمين والجناح لمواجهة 3 ضد 2 أمام قلبي دفاع الخصم خلال 6 ثوانٍ.',
    wrongExecution: 'إبطاء الهجمة بالتمرير للخلف حتى يعود ظهيرا الخصم.',
    correctExecution: 'تمريرة عمودية سريعة من RCM8 نحو القناة خلف ظهير الخصم الأيسر ثم انطلاق ثنائي الهجوم.',
    coachingCue: 'أول نظرة بعد الاستخلاص: أين المساحة خلف الظهير الصاعد؟ اضربها في اللمسة الأولى!',
    workingConditions: 'الدفاع بـ 4-4-2 أمام خصم يعتمد على صعود أظهرته بشكل مستمر.',
    opponentReaction: 'إذا اندفع قلب الدفاع لإغلاق الطرف، يفرغ قلب الصندوق أمام شريك الهجوم.',
    guide: {
      situation: 'دافعنا بنجاح بكتلة 4-4-2 واستخلصنا الكرة وظهيرا الخصم متقدمان.',
      roles: 'RCM8 يطلق الكرة، RS ينطلق في القناة اليمنى، LS يضرب العمق، وRM يساند.',
      whereMove: 'انطلاقة سريعة في المساحة الخالية خلف الظهير الأيسر للخصم.',
      whenMove: 'لحظة افتكاك الكرة في وسط الملعب.',
      ballPath: 'RCM8 → RS في القناة اليمنى → عرضية أرضية لـ LS القادم في العمق.',
      goal: 'تحويل الدفاع الصلب في 4-4-2 إلى هدف مرتدة خاطف.',
      commonMistake: 'وقوع المهاجم في التسلل عند تمريرة الإطلاق.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-4-2', [
      {
        title: '1. افتكاك الكرة ورصد ظهر الظهير الصاعد',
        narration: 'يفتك خط الوسط الكرة في 4-4-2 ⟦فينطلق المهاجم الأيمن فوراً في القناة خلف الظهير المتقدم⟧.',
        ourShiftY: 8,
        ourOverrides: { 6: { x: 58, y: 60 }, 9: { x: 74, y: 44 }, 10: { x: 46, y: 46 }, 5: { x: 82, y: 58 } },
        oppOverrides: { 1: { x: 18, y: 58 }, 4: { x: 84, y: 56 }, 2: { x: 42, y: 38 }, 3: { x: 58, y: 38 } },
        ball: { x: 58, y: 59 },
        activeIndices: [6, 9, 10],
        arrows: [
          { from: [74, 44], to: [78, 24], kind: 'run' },
          { from: [46, 46], to: [46, 22], kind: 'run' },
        ],
        zones: [{ x: 78, y: 24, r: 11, label: 'خلف الظهير!', color: 'gold' }],
      },
      {
        title: '2. التمريرة المباشرة في القناة المفتوحة',
        narration: 'تمريرة قطرية سريعة للمهاجم الأيمن في القناة ⟦مع انطلاق المهاجم الأيسر في العمق لكسر الدفاع⟧.',
        ourOverrides: { 6: { x: 56, y: 52 }, 9: { x: 76, y: 24 }, 10: { x: 46, y: 24 }, 5: { x: 78, y: 38 } },
        oppOverrides: { 2: { x: 48, y: 28 }, 3: { x: 64, y: 26 }, 4: { x: 82, y: 46 } },
        ball: { x: 75, y: 24 },
        activeIndices: [6, 9, 10],
        arrows: [{ from: [56, 52], to: [76, 24], kind: 'ball' }],
      },
      {
        title: '3. العرضية الأرضية وإنهاء شريك الهجوم',
        narration: 'يرسل المهاجم الأيمن كرة أرضية دقيقة للمهاجم الأيسر أمام المرمى ⟦لينهي المرتدة بلمسة واحدة⟧ ✓',
        ourOverrides: { 9: { x: 72, y: 18 }, 10: { x: 46, y: 15 }, 5: { x: 68, y: 28 } },
        oppOverrides: { 2: { x: 50, y: 22 }, 3: { x: 62, y: 20 } },
        ball: { x: 48, y: 9 },
        activeIndices: [9, 10],
        arrows: [
          { from: [72, 18], to: [46, 15], kind: 'ball' },
          { from: [46, 15], to: [50, 9], kind: 'ball' },
        ],
        zones: [{ x: 46, y: 15, r: 9, label: 'مرتدة 4-4-2 ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_protect_lead_532',
    index: 13,
    icon: '⏳',
    title: 'إغلاق المباراة وحماية التقدم (تحوّل 5-3-2 في 11v11)',
    category: 'مواقف حاسمة',
    size: '11v11',
    formationId: '3-5-2',
    involvedRoles: ['RCB', 'CB', 'LCB', 'RWB', 'LWB', 'DM6', 'RCM8', 'LCM8'],
    summary: 'هبوط الظهيرين الجناحين لتحويل 3-5-2 إلى جدار 5-3-2 محكم يغلق العرض والعمق معاً',
    expectedOutcome: 'تغطية كامل عرض الملعب بـ 5 مدافعين وإغلاق العمق بـ 3 لاعبي وسط دون فجوات.',
    wrongExecution: 'تراخي الأجنحة الطائرة وترك قلبي الدفاع الأطراف في 1 ضد 2.',
    correctExecution: 'هبوط RWB وLWB على نفس خط ثلاثي الدفاع، وتقارب ثلاثي الوسط أمام قوس الجزاء.',
    coachingCue: 'عندما نحمي الفوز في آخر 10 دقائق: 3-5-2 تصبح 5-3-2 حديدية والعمق مغلق تماماً!',
    workingConditions: 'التقدم في النتيجة في آخر 10–15 دقيقة من مباراة 11v11.',
    opponentReaction: 'إذا لجأ الخصم للكرات الطويلة، يسيطر ثلاثي قلوب الدفاع على الكرات الهوائية ويبدأ ثنائي الهجوم بالمرتدة.',
    guide: {
      situation: 'نحمي تقدماً ثميناً والخصم يكثّف الهجوم بالأطراف والعرضيات.',
      roles: 'RWB وLWB يهبطان لإكمال الخط الخماسي، وثلاثي الوسط يحجب القوس، والثنائي الأمامي يهدّد المرتدة.',
      whereMove: 'خط دفاع خماسي مترابط على حدود الصندوق + مثلث وسط ضيق.',
      whenMove: 'فور استقرار الكرة مع الخصم في نصف ملعبنا.',
      ballPath: 'إبعاد العرضية أو قطع التمريرة → تمريرة هادئة لـ DM6 → تهدئة اللعب أو انطلاق RS/LS.',
      goal: 'إغلاق المباراة بأعلى صلابة دفاعية ممكنة.',
      commonMistake: 'التراجع حتى خط الست ياردات وترك حافة الصندوق مفتوحة للتسديد.',
    },
    frames: buildFormationScenarioFrames('11v11', '3-5-2', [
      {
        title: '1. التحول الجماعي لجدار 5-3-2 المتماسك',
        narration: 'يهبط الظهيران الجناحان ليشكّلا ⟦خط دفاع خماسياً متماسكاً⟧ بينما يغلق ثلاثي الوسط قلب الملعب.',
        ourOverrides: { 4: { x: 84, y: 74 }, 1: { x: 68, y: 77 }, 2: { x: 50, y: 79 }, 3: { x: 32, y: 77 }, 8: { x: 16, y: 74 }, 5: { x: 62, y: 62 }, 6: { x: 50, y: 65 }, 7: { x: 38, y: 62 }, 9: { x: 58, y: 46 }, 10: { x: 42, y: 46 } },
        oppShiftY: 16,
        ball: { x: 78, y: 54 },
        activeIndices: [4, 1, 2, 3, 8, 6],
        arrows: [
          { from: [86, 53], to: [84, 74], kind: 'cover' },
          { from: [14, 53], to: [16, 74], kind: 'cover' },
        ],
        zones: [{ x: 50, y: 72, r: 16, label: 'جدار 5-3-2', color: 'rose' }],
      },
      {
        title: '2. إيقاف العرضية وحماية القوس والكرات الثانية',
        narration: 'يغلق RWB الطرف ويحمي ثلاثي قلوب الدفاع الصندوق ⟦بينما يلتقط الارتكاز الكرة الثانية أمام القوس⟧.',
        ourOverrides: { 4: { x: 82, y: 70 }, 1: { x: 64, y: 76 }, 2: { x: 50, y: 78 }, 3: { x: 36, y: 76 }, 8: { x: 24, y: 74 }, 6: { x: 52, y: 63 } },
        oppShiftY: 18,
        ball: { x: 52, y: 63 },
        activeIndices: [4, 2, 6],
        arrows: [{ from: [82, 64], to: [52, 63], kind: 'ball' }],
      },
      {
        title: '3. خروج آمن لتبريد الإيقاع وحفظ التقدم',
        narration: 'ينقل الارتكاز الكرة بهدوء للمهاجم الأيسر الساحب للخطأ أو للطرف المفتوح ⟦لإنهاء المباراة بذكاء⟧ ✓',
        ourOverrides: { 6: { x: 50, y: 60 }, 7: { x: 32, y: 54 }, 10: { x: 26, y: 38 }, 9: { x: 60, y: 36 } },
        oppShiftY: 12,
        ball: { x: 28, y: 39 },
        activeIndices: [6, 7, 10],
        arrows: [
          { from: [50, 60], to: [32, 54], kind: 'ball' },
          { from: [32, 54], to: [26, 38], kind: 'ball' },
        ],
        zones: [{ x: 26, y: 38, r: 10, label: 'إدارة وقت مثالية ✓', color: 'emerald' }],
      },
    ]),
  },
  {
    id: '11v11_setpiece_corner_routine',
    index: 14,
    icon: '🚩',
    title: 'تنظيم الركنية الهجومية وتأمين المرتدة (11v11)',
    category: 'كرات ثابتة',
    size: '11v11',
    formationId: '4-3-3',
    involvedRoles: ['RW', 'RCB', 'LCB', 'ST9', 'DM6', 'RB', 'LB'],
    summary: 'تقسيم أدوار الركنية في 11v11: منفّذ + 4 مهاجمي صندوق + لاعب قوس + 3 لتأمين المرتدة',
    expectedOutcome: 'صناعة حجب قانوني (Block) لتحرير قلب الدفاع أو رأس الحربة عند نقطة الجزاء دون كشف الخلف.',
    wrongExecution: 'تجمع جميع اللاعبين في نقطة واحدة وترك لاعب واحد فقط في منتصف الملعب.',
    correctExecution: 'ST9 يسحب القائم القريب، RCB يهاجم نقطة الجزاء، LCB يهاجم القائم البعيد، DM6 عند القوس، وRB+LB يؤمنان المنتصف.',
    coachingCue: 'ممنوع ترك أقل من لاعبين + الارتكاز لتأمين المرتدة في أي ركنية!',
    workingConditions: 'الركنيات الهجومية في مباريات 11v11.',
    opponentReaction: 'إذا أُبعدت الكرة خارج الصندوق، يسدّد DM6 أو يعيد تدويرها للطرف.',
    guide: {
      situation: 'ركنية لصالحنا من الجهة اليمنى في 11v11.',
      roles: 'RW ينفّذ، ST9 يهاجم القائم القريب، RCB/LCB يضربان القلب والبعيد، DM6 للقوس، RB+LB للتأمين.',
      whereMove: 'انطلاقة متقاطعة من خط الجزاء نحو القائم القريب والبعيد لحظة رفع اليد.',
      whenMove: 'مع إشارة المنفّذ قبل ركل الكرة بنصف ثانية.',
      ballPath: 'ركنية مقوّسة من الزاوية اليمنى نحو نقطة الجزاء لارتقاء RCB.',
      goal: 'استغلال الكرات الثابتة بأعلى تنظيم وحماية كاملة ضد المرتدات.',
      commonMistake: 'الانطلاق المبكر داخل الست ياردات وفقدان زخم القفز.',
    },
    frames: buildFormationScenarioFrames('11v11', '4-3-3', [
      {
        title: '1. التمركز الابتدائي وتأمين خط المنتصف',
        narration: 'يتمركز المهاجمون على حدود الصندوق لاكتساب زخم الجري، ⟦بينما يؤمّن الظهيران والارتكاز الخلف⟧.',
        ourOverrides: { 0: { x: 50, y: 90 }, 8: { x: 93, y: 8 }, 9: { x: 58, y: 20 }, 2: { x: 48, y: 24 }, 3: { x: 38, y: 22 }, 10: { x: 34, y: 16 }, 5: { x: 64, y: 28 }, 7: { x: 44, y: 32 }, 6: { x: 52, y: 40 }, 1: { x: 66, y: 54 }, 4: { x: 34, y: 54 } },
        oppOverrides: { 0: { x: 50, y: 10 }, 1: { x: 62, y: 14 }, 2: { x: 54, y: 16 }, 3: { x: 44, y: 16 }, 4: { x: 36, y: 15 }, 5: { x: 58, y: 22 }, 6: { x: 48, y: 22 }, 7: { x: 40, y: 24 }, 8: { x: 76, y: 18 }, 9: { x: 54, y: 44 }, 10: { x: 40, y: 46 } },
        ball: { x: 93, y: 8 },
        activeIndices: [8, 9, 2, 1, 4],
        arrows: [],
        zones: [
          { x: 50, y: 16, r: 9, label: 'نقطة الارتقاء', color: 'gold' },
          { x: 50, y: 54, r: 12, label: 'تأمين المرتدة', color: 'cyan' },
        ],
      },
      {
        title: '2. الحركة المتقاطعة وسحب القائم القريب',
        narration: 'يندفع المهاجم نحو القائم القريب لسحب الرقابة ⟦ويهاجم قلب الدفاع الأيمن نقطة الجزاء بزخم كامل⟧.',
        ourOverrides: { 0: { x: 50, y: 90 }, 8: { x: 93, y: 8 }, 9: { x: 64, y: 13 }, 2: { x: 50, y: 16 }, 3: { x: 38, y: 15 }, 10: { x: 32, y: 14 }, 5: { x: 62, y: 26 }, 7: { x: 46, y: 28 }, 6: { x: 52, y: 38 }, 1: { x: 66, y: 54 }, 4: { x: 34, y: 54 } },
        oppOverrides: { 0: { x: 52, y: 10 }, 1: { x: 64, y: 13 }, 2: { x: 58, y: 15 }, 3: { x: 46, y: 16 }, 4: { x: 36, y: 15 }, 5: { x: 60, y: 20 }, 6: { x: 50, y: 22 }, 7: { x: 40, y: 24 }, 8: { x: 76, y: 18 }, 9: { x: 54, y: 44 }, 10: { x: 40, y: 46 } },
        ball: { x: 72, y: 12 },
        activeIndices: [8, 9, 2, 3],
        arrows: [
          { from: [58, 20], to: [64, 13], kind: 'run' },
          { from: [48, 24], to: [50, 16], kind: 'run' },
          { from: [93, 8], to: [50, 16], kind: 'ball' },
        ],
      },
      {
        title: '3. الارتقاء الحاسم والتسديد بالرأس',
        narration: 'يرتقي قلب الدفاع الأيمن في المساحة المفتوحة ويوجّه الكرة بقوة في الزاوية البعيدة ✓',
        ourOverrides: { 0: { x: 50, y: 90 }, 8: { x: 88, y: 14 }, 9: { x: 64, y: 13 }, 2: { x: 50, y: 15 }, 3: { x: 38, y: 14 }, 10: { x: 34, y: 14 }, 5: { x: 60, y: 25 }, 7: { x: 46, y: 26 }, 6: { x: 52, y: 36 }, 1: { x: 66, y: 54 }, 4: { x: 34, y: 54 } },
        oppOverrides: { 0: { x: 52, y: 10 }, 1: { x: 64, y: 13 }, 2: { x: 58, y: 15 }, 3: { x: 46, y: 16 }, 4: { x: 36, y: 15 }, 5: { x: 60, y: 20 }, 6: { x: 50, y: 22 }, 7: { x: 40, y: 24 }, 8: { x: 76, y: 18 }, 9: { x: 54, y: 44 }, 10: { x: 40, y: 46 } },
        ball: { x: 48, y: 9 },
        activeIndices: [2, 6],
        arrows: [{ from: [50, 15], to: [48, 9], kind: 'ball' }],
        zones: [{ x: 50, y: 15, r: 9, label: 'هدف ركنية ✓', color: 'emerald' }],
      },
    ]),
  },
];

function enrichLegacy6v6Scenario(sc: ScenarioDef): ScenarioDef {
  return {
    ...sc,
    size: sc.size || '6v6',
    formationId: sc.formationId || '2-2-1',
    involvedRoles: sc.involvedRoles || ['GK', 'RB', 'LB', 'RM', 'LM', 'ST'],
    expectedOutcome: sc.expectedOutcome || sc.guide.goal,
    wrongExecution: sc.wrongExecution || sc.guide.commonMistake,
    correctExecution: sc.correctExecution || sc.guide.ballPath,
    coachingCue: sc.coachingCue || sc.guide.whenMove,
    workingConditions: sc.workingConditions || sc.guide.situation,
    opponentReaction:
      sc.opponentReaction || 'إذا أغلق الخصم هذا الخيار مبكراً، حوّل اللعب للطرف العكسي الفارغ بهدوء.',
  };
}

/**
 * Returns the full format-specific scenario library for 6v6, 7v7, 11v11, or 5v5.
 * Preserves ALL existing 6v6 scenarios (ROLE_10_SCENARIO + TACTICAL_SCENARIOS_10) intact.
 */
export function getScenariosForFormat(size: PitchSizeId): ScenarioDef[] {
  if (size === '7v7') return TACTICAL_SCENARIOS_7V7;
  if (size === '11v11') return TACTICAL_SCENARIOS_11V11;
  // For 6v6 (and 5v5 fallback view which renders on 6v6 tactical scenarios when needed)
  return [
    enrichLegacy6v6Scenario(ROLE_10_SCENARIO),
    ...TACTICAL_SCENARIOS_10.map(enrichLegacy6v6Scenario),
    ...EXTRA_6V6_SCENARIOS,
  ];
}

export function getAllMultiFormatScenarios(): ScenarioDef[] {
  return [
    ...getScenariosForFormat('6v6'),
    ...TACTICAL_SCENARIOS_7V7,
    ...TACTICAL_SCENARIOS_11V11,
  ];
}

export function getScenarioByIdMulti(id: string): ScenarioDef | undefined {
  return getAllMultiFormatScenarios().find((s) => s.id === id);
}

export interface ScenarioValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Strict mathematical & tactical validator for any ScenarioDef across 6v6, 7v7, and 11v11.
 */
export function validateScenarioIntegrity(sc: ScenarioDef): ScenarioValidationResult {
  const errors: string[] = [];
  const size: PitchSizeId = sc.size || '6v6';
  const expectedPlayers = PITCH_SIZE_META[size].count;

  if (!sc.id || !sc.title) errors.push('Missing scenario id or title');
  if (!sc.frames || sc.frames.length < 3) errors.push(`${sc.id}: requires >= 3 frames`);
  if (sc.formationId) {
    const validIds = FORMATIONS_CATALOG[size].map((f) => f.id);
    if (!validIds.includes(sc.formationId)) {
      errors.push(`${sc.id}: formationId "${sc.formationId}" not valid for ${size}`);
    }
  }

  // Validate guide fields
  const g = sc.guide;
  if (!g || !g.situation || !g.roles || !g.whereMove || !g.whenMove || !g.ballPath || !g.goal || !g.commonMistake) {
    errors.push(`${sc.id}: incomplete 7-point guide`);
  }

  sc.frames.forEach((fr, fi) => {
    if (fr.ourPos.length !== expectedPlayers) {
      errors.push(`${sc.id} frame ${fi}: ourPos length ${fr.ourPos.length} !== ${expectedPlayers}`);
    }
    if (fr.oppPos.length !== expectedPlayers) {
      errors.push(`${sc.id} frame ${fi}: oppPos length ${fr.oppPos.length} !== ${expectedPlayers}`);
    }
    if (!fr.narration || fr.narration.trim().length < 12) {
      errors.push(`${sc.id} frame ${fi}: missing or too short narration`);
    }
    const checkPt = (pt: PosXY, label: string) => {
      if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y) || pt.x < 0 || pt.x > 100 || pt.y < 0 || pt.y > 100) {
        errors.push(`${sc.id} frame ${fi}: invalid ${label} (${pt.x},${pt.y})`);
      }
    };
    fr.ourPos.forEach((p, pi) => checkPt(p, `ourPos[${pi}]`));
    fr.oppPos.forEach((p, pi) => checkPt(p, `oppPos[${pi}]`));
    checkPt(fr.ball, 'ball');

    fr.activeIndices.forEach((ai) => {
      if (!Number.isInteger(ai) || ai < 0 || ai >= expectedPlayers) {
        errors.push(`${sc.id} frame ${fi}: activeIndex ${ai} out of bounds [0..${expectedPlayers - 1}]`);
      }
    });

    (fr.triangles || []).forEach((tri) => {
      tri.forEach((ti) => {
        if (!Number.isInteger(ti) || ti < 0 || ti >= expectedPlayers) {
          errors.push(`${sc.id} frame ${fi}: triangle index ${ti} out of bounds`);
        }
      });
    });

    (fr.arrows || []).forEach((ar, ari) => {
      const [fx, fy] = ar.from;
      const [tx, ty] = ar.to;
      if (
        !Number.isFinite(fx) || !Number.isFinite(fy) || !Number.isFinite(tx) || !Number.isFinite(ty) ||
        fx < 0 || fx > 100 || fy < 0 || fy > 100 || tx < 0 || tx > 100 || ty < 0 || ty > 100
      ) {
        errors.push(`${sc.id} frame ${fi}: invalid arrow[${ari}]`);
      }
    });
  });

  return { valid: errors.length === 0, errors };
}
