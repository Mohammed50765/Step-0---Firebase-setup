/**
 * MAYDAN 6V6 — FULL-PITCH 11v11 TACTICAL IDENTITIES
 *
 * 10 full-complexity 11v11 Tactical Identities covering all 4 existing 11v11 formations
 * (4-3-3, 4-2-3-1, 3-5-2, 4-4-2) with offside-line management, half-space occupation,
 * structured rest defence (3+2 / 2+3), inverted/overlapping fullbacks, and bilingual depth.
 */

import { type CoachId, type LocalizedText } from './tacticsCoachCatalog';
import {
  buildIdentitySlotInstructions,
  type IdentityMotionStyle,
  type IdentityPlayerSlotInstruction,
  type TacticalIdentity,
} from './tacticsIdentityTypes';

type SlotOverrideMap = Partial<Record<string, Partial<IdentityPlayerSlotInstruction>>>;

interface FullPitchSeed {
  id: string;
  formatId?: '11v11';
  formationId: string;
  coachId: CoachId;
  secondary?: CoachId;
  motionStyle: IdentityMotionStyle;
  name: LocalizedText;
  philosophyLabel: LocalizedText;
  context: LocalizedText;
  objective: LocalizedText;
  traits: LocalizedText;
  inPos: {
    start: LocalizedText;
    build: LocalizedText;
    combos: LocalizedText;
    width: LocalizedText;
    angles: LocalizedText;
    rotations: LocalizedText;
    progression: LocalizedText;
    finishing: LocalizedText;
  };
  outPos: {
    shape: LocalizedText;
    compact: LocalizedText;
    press: LocalizedText;
    cover: LocalizedText;
    marking: LocalizedText;
    triggers: LocalizedText;
    recovery: LocalizedText;
  };
  trans: {
    onLoss: LocalizedText;
    counterpress: LocalizedText;
    onWin: LocalizedText;
    runs: LocalizedText;
    support: LocalizedText;
    decision: LocalizedText;
  };
  strengths: LocalizedText[];
  weaknesses: LocalizedText[];
  exploits: LocalizedText;
  solutions: LocalizedText;
  leading: LocalizedText;
  trailing: LocalizedText;
  vsStronger: LocalizedText;
  coachingPoints: LocalizedText[];
  mustUnderstand: LocalizedText;
  captain: LocalizedText;
  errors: LocalizedText[];
  correction: LocalizedText;
  exercises: LocalizedText[];
  slotOverrides?: SlotOverrideMap;
}

function create11v11Identity(s: FullPitchSeed): TacticalIdentity {
  return {
    identityId: s.id,
    formatId: '11v11',
    formationId: s.formationId,
    primaryCoachId: s.coachId,
    optionalSecondaryInfluence: s.secondary,
    motionStyle: s.motionStyle,
    variationName: s.name,
    tacticalOverview: {
      variationName: s.name,
      philosophyLabel: s.philosophyLabel,
      intendedContext: s.context,
      mainObjective: s.objective,
      suitablePlayerTraits: s.traits,
    },
    attackingPhase: {
      startingPositions: s.inPos.start,
      buildUpOptions: s.inPos.build,
      passingCombinations: s.inPos.combos,
      widthAndDepth: s.inPos.width,
      supportAngles: s.inPos.angles,
      rotationalMovements: s.inPos.rotations,
      progressionPatterns: s.inPos.progression,
      finishingPatterns: s.inPos.finishing,
    },
    defensivePhase: {
      defensivePositions: s.outPos.shape,
      teamCompactness: s.outPos.compact,
      pressingOrganization: s.outPos.press,
      coveringResponsibilities: s.outPos.cover,
      markingAndSpaceProtection: s.outPos.marking,
      pressingTriggers: s.outPos.triggers,
      defensiveRecovery: s.outPos.recovery,
    },
    transitionPhases: {
      onBallLoss: s.trans.onLoss,
      counterpressingBehavior: s.trans.counterpress,
      onBallWin: s.trans.onWin,
      forwardRuns: s.trans.runs,
      supportAndCover: s.trans.support,
      decisionMaking: s.trans.decision,
    },
    playerRoleInstructions: buildIdentitySlotInstructions('11v11', s.formationId, s.motionStyle, s.slotOverrides),
    movementSequences: {
      attack: s.inPos.progression,
      defend: s.outPos.press,
      transition: s.trans.onWin,
    },
    coachingCues: {
      keyCoachingPoints: s.coachingPoints,
      playersMustUnderstand: s.mustUnderstand,
      captainCommunication: s.captain,
      commonErrors: s.errors,
      correctiveInstructions: s.correction,
      practicalExercises: s.exercises,
    },
    strengths: s.strengths,
    weaknesses: s.weaknesses,
    counters: {
      advantages: s.strengths,
      vulnerabilities: s.weaknesses,
      opponentExploits: s.exploits,
      practicalSolutions: s.solutions,
      whenLeading: s.leading,
      whenTrailing: s.trailing,
      againstStrongerOpponents: s.vsStronger,
    },
    narrationReferences: {
      attackTag: `${s.id}_attack`,
      defendTag: `${s.id}_defend`,
      transitionTag: `${s.id}_transition`,
    },
  };
}

const SEEDS_11V11: FullPitchSeed[] = [
  // 19. 11v11 | 4-3-3 | Guardiola
  {
    id: 'id_11v11_433_guardiola',
    formatId: '11v11',
    formationId: '4-3-3',
    coachId: 'guardiola',
    motionStyle: 'positional_third_man',
    name: { ar: '4-3-3 اللعب التمركزي والظهير الداخلي (3-2-5)', en: '4-3-3 Positional Play & Inverted Fullback (3-2-5)' },
    philosophyLabel: { ar: 'غوارديولا 11v11 — بناء 3-2، سيطرة أنصاف المساحات، والدفاع الوقائي', en: '11v11 Guardiola — 3-2 Build-Up, Half-Space Occupation & Rest Defence' },
    context: { ar: 'مباريات 11v11 الكاملة للهيمنة على الاستحواذ وكسر التكتلات الخماسية بانضباط الممرات الخمسة.', en: 'Full 11v11 matches dominating possession and unlocking deep blocks via five-lane control.' },
    objective: { ar: 'تحويل 4-3-3 بالكرة إلى 3-2-5 عبر دخول الظهير للعمق وتثبيت 5 ممرات هجومية مع دفاع وقائي 3+2.', en: 'Morph 4-3-3 into 3-2-5 in possession via an inverted fullback while securing 3+2 rest defence.' },
    traits: { ar: 'حارس بارع بالقدمين، ظهير ذكي تكتيكياً، ثنائي #8 يقرأ أنصاف المساحات، وأجنحة 1 ضد 1.', en: 'Ball-playing GK, intelligent inverted RB, half-space #8s, and 1v1 touchline wingers.' },
    inPos: {
      start: { ar: 'يتحول RB للعمق بجانب CDM ليشكّلا محوراً مزدوجاً بينما ينضم LB كثالث قلبي الدفاع (هيكل 3-2-5).', en: 'RB inverts beside CDM to form a double pivot as LB tucks into a back three (3-2-5).' },
      build: { ar: 'بناء 3+2+GK يخلق تفوقاً عددياً دائماً ضد ضغط الخصم ويستدرج وسطه للأمام.', en: '3+2+GK build-up guarantees numerical superiority, baiting opponent midfielders out.' },
      combos: { ar: 'مجموعات الرجل الثالث عبر CM8 في نصف المساحة ← ST ← الجناح العريض المعزول.', en: 'Third-man combinations: half-space #8 → ST wall pass → isolated touchline winger.' },
      width: { ar: 'RW وLW يلتصقان بأقصى الخطين الجانبيين، بينما يحتل CM1 وCM2 أنصاف المساحات ويقفل ST العمق.', en: 'RW/LW pin both touchlines, CM1/CM2 occupy both half-spaces, and ST pins the center.' },
      angles: { ar: 'توزيع مثالي على الممرات الخمسة (2 عرض + 2 نصف مساحة + 1 عمق) دون أي تداخل.', en: 'Textbook 5-lane spacing (2 wide + 2 half-space + 1 central) with zero overlap.' },
      rotations: { ar: 'تناوب سلس بين الجناح ولاعب #8 القريب في نصف المساحة لكسر رقابة الظهير.', en: 'Timed underlaps between touchline winger and near #8 breaking fullback marking.' },
      progression: { ar: 'سحب الكتلة الدفاعية لطرف واحد ثم تغيير لعب قطري سريع لعزل الجناح المقابل 1 ضد 1.', en: 'Overload one flank then whip a diagonal switch isolating the far winger 1v1.' },
      finishing: { ar: 'تمريرات أرضية عكسية (Cutbacks) من خط المرمى نحو نقطة الجزاء والقائم البعيد.', en: 'High-percentage low byline cutbacks toward the penalty spot and far post.' },
    },
    outPos: {
      shape: { ar: 'تحول فوري إلى 4-4-2 / 4-1-4-1 متماسكة بعودة RB لمركزه وتقدّم أحد #8 بجانب ST.', en: 'Instant morph to compact 4-4-2 / 4-1-4-1 as RB drops wide and one #8 steps beside ST.' },
      compact: { ar: 'قاعدة الـ 30 متراً بين خط الدفاع العالي وخط الهجوم لحصر الخصم وخنق العمق.', en: '30m vertical compactness between high back line and forwards choking central space.' },
      press: { ar: 'ضغط عالٍ موجّه يقوّس زوايا الخروج نحو الخط الجانبي ويمنع الارتكاز من الاستلام.', en: 'Curved high press shadowing the opponent pivot and funneling passes wide.' },
      cover: { ar: 'هيكل الدفاع الوقائي 3+2 جاهز مسبقاً لإجهاض المرتدات في مهدها قبل منتصف الملعب.', en: 'Pre-positioned 3+2 rest defence kills counterattacks before halfway.' },
      marking: { ar: 'مصيدة تسلل منظّمة ومراقبة استباقية تمنع الكرات البينية في العمق.', en: 'Disciplined offside line paired with proactive central lane screening.' },
      triggers: { ar: 'تمريرة للظهير تحت الضغط أو ارتداد الكرة لحارس الخصم.', en: 'Pressured pass to opposing fullback or reset to their goalkeeper.' },
      recovery: { ar: 'ضغط عكسي فوري لـ 5 ثوانٍ، وإن كُسر فارتداد سريع لغلق الـ 4-4-2.', en: '5-second counterpress; if bypassed, sprint into organized 4-4-2.' },
    },
    trans: {
      onLoss: { ar: 'بفضل وجود 5 لاعبين في الدفاع الوقائي (3-2)، يُحاصر حامل الكرة فوراً من 3 جهات.', en: 'With 5 players pre-locked in 3-2 rest defence, the carrier is immediately caged.' },
      counterpress: { ar: 'ضغط محيطي خانق يستعيد الكرة في الثلث الهجومي ويمنع التمريرة الطولية.', en: 'Suffocating surrounding counterpress regaining possession in the final third.' },
      onWin: { ar: 'تمريرة آمنة أولى تخرج الكرة من الزحام نحو نصف المساحة المفتوح.', en: 'Composed first pass out of congestion into the open half-space.' },
      runs: { ar: 'إعادة احتلال سريعة للممرات الخمسة مع بقاء ST على خط التسلل لتمديد الملعب.', en: 'Rapid re-occupation of all 5 lanes while ST rides the offside line.' },
      support: { ar: 'الظهير الداخلي والارتكاز يؤمنان العمق دائماً كصمام أمان مزدوج.', en: 'Inverted RB and CDM anchor central rest defence permanently.' },
      decision: { ar: 'تحكّم بالكرة والمساحة: لا تفقد الاستحواذ بتمريرة متعجلة 50/50.', en: 'Own ball and space: never surrender control on low-odds 50/50 passes.' },
    },
    strengths: [
      { ar: 'هيمنة تامة على الكرة والملعب وتقليص فرص الخصم لأدنى حد عبر الـ 3+2', en: 'Total territorial dominance minimizing opponent chances via 3+2 rest defence' },
      { ar: 'تفوق عددي دائم في وسط الملعب (Box Midfield) يصعب مجاراته', en: 'Unrelenting central box-midfield superiority' },
    ],
    weaknesses: [
      { ar: 'المساحة خلف الظهير الداخلي إذا فقدنا الكرة أثناء انتقاله للعمق', en: 'Channel behind the inverted fullback if turnovers happen mid-transition' },
      { ar: 'يتطلب دقة فنية عالية جداً من الحارس والمدافعين تحت الضغط العالي', en: 'Demands elite composure from GK and CBs under high pressing' },
    ],
    exploits: { ar: 'يستهدف الخصم المساحة الفارغة خلف الظهير الداخلي بكرات قطرية سريعة للجناح.', en: 'Opponents target the vacated right-back channel with quick diagonal balls.' },
    solutions: { ar: 'انزلاق قلب الدفاع الأيمن (RCB) سريعاً لتغطية الطرف بينما يغطي CDM قلب الدفاع.', en: 'RCB slides wide immediately to cover the flank as CDM drops into the back line.' },
    leading: { ar: 'التحكم الهادئ بالكرة وإجبار الخصم على مطاردة الظل في ملعبنا والوسط.', en: 'Calm possession control forcing opponents to chase endlessly.' },
    trailing: { ar: 'رفع النسق لـ 1–2 لمسة وإرسال الجناح العكسي داخل الست ياردات كمهاجم ثانٍ.', en: 'Accelerate to 1–2 touch speed and crash the far winger into the six-yard box.' },
    vsStronger: { ar: 'الالتزام الصارم بقاعدة 3+2 في الخلف وتفادي أي مغامرة في الثلث الأول.', en: 'Enforce strict 3+2 rear discipline and avoid unnecessary risks in the first third.' },
    coachingPoints: [
      { ar: '«3-2 في الخلف تمنحنا الأمان؛ 5 في الأمام تمنحنا الاختراق»', en: '“3-2 behind gives us security; 5 across the top gives us penetration.”' },
      { ar: 'الجناحان يحافظان على العرض الأقصى حتى لحظة الدخول للمنطقة', en: 'Both wingers hold touchline width until the exact moment of box attack.' },
    ],
    mustUnderstand: { ar: 'الدخول بالظهير للوسط ليس استعراضاً — بل لتحرير ثنائي #8 في أنصاف المساحات.', en: 'Inverting the fullback isn’t flair — it frees both #8s into the half-spaces.' },
    captain: { ar: 'يضبط التوازن: «أغلقوا المربع 3+2!»، «ثبّت الخط يا جناح!» و«خط تسلل واحد!»', en: 'Conducts: “Lock 3+2!”, “Hold the chalk, wingers!”, “One offside line!”' },
    errors: [
      { ar: 'اندفاع كلا الظهيرين معاً وترك قلبي الدفاع مكشوفين 2 ضد 2', en: 'Both fullbacks overlapping together, leaving CBs exposed 2v2' },
      { ar: 'دخول الجناحين للعمق مبكراً وخنق مساحة لاعبي #8', en: 'Wingers drifting inside early and suffocating both #8s' },
    ],
    correction: { ar: 'راقب الممرات الخمسة في كل هجمة: لاعب واحد فقط في كل ممر عمودي.', en: 'Audit the 5 vertical lanes on every attack: strictly one player per lane.' },
    exercises: [
      { ar: 'لعبة تمركزية 8 ضد 8+3 محايدين بممرات خمسة محددة بالخطوط.', en: '8v8+3 neutral five-lane positional game enforcing lane occupation.' },
      { ar: 'تدريب التحول من 3-2-5 للضغط العكسي خلال 5 ثوانٍ فور صافرة الفقد.', en: '3-2-5 to 5-second counterpress transition drill on whistle turnovers.' },
    ],
    slotOverrides: {
      rb: { behaviorProfile: { ar: 'ظهير داخلي (Inverted Fullback ← محور ثانٍ بجانب الارتكاز)', en: 'Inverted Fullback (RB → Double Pivot)' } },
      lb: { behaviorProfile: { ar: 'ظهير تأمين خلفي (يُغلق ثلاثي البناء 3-2)', en: 'Tucked Back-Three Rest-Defence Fullback (LB)' } },
      cm1: { behaviorProfile: { ar: 'صانع نصف المساحة الأيمن والرجل الثالث (#8)', en: 'Right Half-Space #8 & Third-Man Runner' } },
      rw: { behaviorProfile: { ar: 'جناح خط جانبي عريض (عزل 1 ضد 1)', en: 'Touchline Width Isolator (RW)' } },
    },
  },

  // 20. 11v11 | 4-3-3 | Klopp (SAME 4-3-3 formation — radically different identity!)
  {
    id: 'id_11v11_433_klopp',
    formatId: '11v11',
    formationId: '4-3-3',
    coachId: 'klopp',
    motionStyle: 'gegenpress_vertical',
    name: { ar: '4-3-3 الضغط العكسي والأظهرة الطائرة', en: '4-3-3 Gegenpress & Overlapping Fullbacks' },
    philosophyLabel: { ar: 'كلوب 11v11 — أجنحة قاطعة، أظهرة صانعة، وضغط 5 ثوانٍ كاسح', en: '11v11 Klopp — Inside Forwards, Creating Fullbacks & 5s Gegenpress' },
    context: { ar: 'نفس تشكيلة 4-3-3 لكن بهوية معاكسة تماماً: الأظهرة تطير خارجياً، والأجنحة تقطع للعمق، والوسط يحمي ويصطاد.', en: 'Same 4-3-3 structure, opposite identity: fullbacks overlap wide, wingers cut inside, midfield shields & hunts.' },
    objective: { ar: 'خنق الخصم بضغط عكسي فوري وإطلاق هجمات عمودية كاسحة عبر الأجنحة الداخلية وعرضيات الأظهرة.', en: 'Suffocate build-up with counterpressing and unleash vertical breaks via inside wingers and fullback deliveries.' },
    traits: { ar: 'أظهرة عالية اللياقة والدقة في العرضيات، أجنحة هدّافة سريعة، ومهاجم وهمي رابط.', en: 'High-engine crossing fullbacks, lethal inside wingers, and a selfless link striker.' },
    inPos: {
      start: { ar: 'الأجنحة RW/LW تضيق للداخل كمهاجمين داخليين، بينما يصعد RB وLB لتوفير أقصى عرض.', en: 'RW/LW narrow into inside-forward channels while RB/LB bomb forward for width.' },
      build: { ar: 'تغيير لعب قطري طويل من قلبي الدفاع والارتكاز مباشرة للأظهرة المتقدمة.', en: 'Crisp diagonal switches from CBs/CDM straight to high fullbacks.' },
      combos: { ar: 'هبوط ST الوهمي لسحب قلبي الدفاع ← تمريرة بينية للأجنحة القاطعة في الظهر.', en: 'ST drops as false-9 dragging CBs → through-balls into inside-cutting wingers.' },
      width: { ar: 'العرض بالكامل من RB وLB مع انطلاقات متبادلة وعرضيات مبكرة مقوّسة.', en: 'Full width delivered by RB/LB firing early whipped crosses from half-spaces.' },
      angles: { ar: 'ثلاثي الوسط (CM1-CDM-CM2) يشكّل درعاً عملياً يغطي صعود الظهيرين.', en: 'Midfield trio forms a functional engine shielding both overlapping fullbacks.' },
      rotations: { ar: 'انزلاق RCM وLCM نحو الأطراف لتغطية ظهر RB وLB أثناء العرضيات.', en: 'RCM/LCM slide wide to cover behind overlapping RB/LB seamlessly.' },
      progression: { ar: 'تمريرات عمودية مباشرة وكرات قطرية سريعة تتجاوز وسط الخصم في لمستين.', en: 'Direct vertical balls and rapid diagonals bypassing midfield in two touches.' },
      finishing: { ar: 'اقتحام RW وLW للصندوق كمهاجمين إضافيين لإنهاء العرضيات والانفرادات.', en: 'RW/LW crashing the box like twin strikers to bury crosses and breaks.' },
    },
    outPos: {
      shape: { ar: '4-3-3 ضيقة جداً في الضغط العالي تغلق العمق وتدفع الخصم نحو الخط الجانبي.', en: 'Ultra-narrow 4-3-3 high press sealing the middle and funneling wide.' },
      compact: { ar: 'خط دفاع عالٍ متزامن مع مصيدة تسلل حادة يخنق المساحة في 28 متراً.', en: 'Synchronized high offside line compressing the pitch into 28m.' },
      press: { ar: 'كمين الخط الجانبي: ST يقفل التمريرة للعمق وRW/CM1/RB يطبقون الكماشة.', en: 'Sideline ambush: ST blocks central switch while RW/CM1/RB clamp shut.' },
      cover: { ar: 'CDM وقلبا الدفاع والحارس القشّاش يؤمّنون الكرات الطولية خلف الضغط.', en: 'CDM, CBs, and sweeper-keeper patrol long clearances behind the press.' },
      marking: { ar: 'ضغط موجّه نحو الكرة وزوايا التمرير القريبة بشراسة جماعية.', en: 'Relentless ball-oriented swarm cutting every short outlet.' },
      triggers: { ar: 'تمريرة للظهير، لمسة غير متقنة، أو تمريرة عرضية بطيئة في الدفاع.', en: 'Pass to opponent fullback, heavy touch, or slow square pass.' },
      recovery: { ar: 'إن كُسرت مصيدة الـ 5 ثوانٍ، ارتداد انفجاري للجميع وتأخير فوري من CDM.', en: 'If bypassed past 5 seconds, full-sprint recovery while CDM delays.' },
    },
    trans: {
      onLoss: { ar: 'انقضاض 5 ثوانٍ فوري من أقرب 3 لاعبين قبل أن ينظم الخصم مرتدته.', en: 'Instant 5-second swarm by nearest 3 players before counters form.' },
      counterpress: { ar: 'استغلال وجود ثلاثي الوسط القوي لافتكاك الكرة الثانية فوراً.', en: 'Leveraging the combative midfield trio to devour second balls.' },
      onWin: { ar: 'انطلاقة صاعقة بـ 3 مهاجمين في 3 قنوات عمودية متوازية نحو المرمى.', en: 'Lightning 3-forward surge down parallel vertical lanes toward goal.' },
      runs: { ar: 'RW وLW يضربان الفجوة بين ظهير وقلب دفاع الخصم على خط التسلل.', en: 'RW and LW knife through the fullback-CB gap riding the offside line.' },
      support: { ar: 'صعود خط الوسط لدعم الهجمة والتسديد على الارتدادات.', en: 'Midfield surges up to lock the box edge and harvest rebounds.' },
      decision: { ar: 'العمق أولاً دائماً — التحول السريع هو أخطر سلاح في المباراة.', en: 'Vertical first always — transition speed is our deadliest weapon.' },
    },
    strengths: [
      { ar: 'كثافة هجومية كاسحة عبر الأجنحة الهدّافة والأظهرة الصانعة للفرص', en: 'Overwhelming attacking output from inside forwards and creating fullbacks' },
      { ar: 'استعادة الكرة في الثلث الأخير وتحويلها فوراً لأهداف محققة', en: 'High turnovers converted instantaneously into clear chances' },
    ],
    weaknesses: [
      { ar: 'مساحات كبيرة خلف الظهيرين إذا تأخر انزلاق لاعبي الوسط للتغطية', en: 'Wide channels behind fullbacks if #8s are late sliding to cover' },
      { ar: 'حساسية عالية لخط التسلل ضد مهاجمين سريعين في ظهر الدفاع', en: 'High offside-line exposure against pacey counter strikers' },
    ],
    exploits: { ar: 'يلعب الخصم كرة طويلة مباشرة في المساحة خلف الظهير الصاعد نحو جناحه السريع.', en: 'Opponents ping direct balls behind our overlapping fullbacks into fast wingers.' },
    solutions: { ar: 'تغطية فورية من RCM/LCM للطرف الصاعد + بقاء CDM أمام قلبي الدفاع دائماً.', en: 'RCM/LCM immediately cover the vacated flank while CDM shields the back two.' },
    leading: { ar: 'الانتقال لكتلة وسطى 4-5-1 منظمة والاحتفاظ بسلاح المرتدات الخاطفة.', en: 'Drop into an organized 4-5-1 mid-block while keeping lethal breakaways.' },
    trailing: { ar: 'رفع نسق العرضيات المبكرة وإغراق المنطقة بـ 5 مهاجمين مع ضغط كامل.', en: 'Flood the box with 5 targets, whip early crosses, and press full-pitch.' },
    vsStronger: { ar: 'مضاعفة شراسة مصائد الضغط العكسي في منتصف الملعب لمعاقبة أخطاء بنائهم.', en: 'Target midfield pressing traps to punish their build-up turnovers.' },
    coachingPoints: [
      { ar: '«الأظهرة تصنع العرض، والأجنحة تقتحم المرمى، والوسط هو المحرك الذي يغطي»', en: '“Fullbacks bring width, wingers attack goal, midfield covers the engine.”' },
      { ar: 'خط التسلل العالي يتحرك كجسم واحد بإشارة قلب الدفاع', en: 'The high offside line steps and drops on one center-back cue.' },
    ],
    mustUnderstand: { ar: 'صعود الظهيرين يعمل فقط لأن RCM وLCM يغلقان ظهرهما بذكاء.', en: 'Overlapping fullbacks only work because #8s slide wide to cover.' },
    captain: { ar: 'يوحّد الضغط: «كمين الخط!»، «غطّي ظهر الظهير!» و«خط تسلل واحد!»', en: 'Calls “Touchline trap!”, “Cover the fullback!”, “Hold the offside line!”' },
    errors: [
      { ar: 'وقوف RW/LW على الخط الجانبي مما يصدم انطلاقة الظهيرين', en: 'Wingers hugging the touchline and blocking fullback overlaps' },
      { ar: 'انكسار خط التسلل بتأخر مدافع واحد متراً للخلف', en: 'One defender dropping a yard late and playing runners onside' },
    ],
    correction: { ar: 'تزامن مستمر: عند صعود الظهير يدخل الجناح فوراً لنصف المساحة.', en: 'Sync wide pairs: as fullback overlaps, winger immediately cuts inside.' },
    exercises: [
      { ar: 'تدريب التحول الخاطف 6 ضد 5 مع هدف مزدوج للإنهاء خلال 7 ثوانٍ.', en: '6v5 rapid transition game with double points for finishes under 7s.' },
      { ar: 'تدريب التغطية المتبادلة بين الظهير و#8 ضد كرات قطرية خلف الظهر.', en: 'Fullback + #8 cover-sliding drill defending diagonal balls in behind.' },
    ],
    slotOverrides: {
      rb: { behaviorProfile: { ar: 'ظهير طائر صانع ألعاب خارجي (عرضيات مبكرة)', en: 'Overlapping Creative Wing-Fullback (RB)' } },
      lb: { behaviorProfile: { ar: 'ظهير طائر متداخل ومضاعف للعرض الهجومي', en: 'Overlapping High-Tempo Fullback (LB)' } },
      rw: { behaviorProfile: { ar: 'مهاجم داخلي هدّاف يقطع للقناة العمودية', en: 'Lethal Inside-Cutting Forward (RW)' } },
      st: { behaviorProfile: { ar: 'مهاجم وهمي رابط وقائد مصيدة الضغط (#9)', en: 'Link False-9 & Pressing Leader (ST)' } },
    },
  },

  // 21. 11v11 | 4-3-3 | Cruyff (3rd distinct identity on SAME 4-3-3!)
  {
    id: 'id_11v11_433_cruyff',
    formatId: '11v11',
    formationId: '4-3-3',
    coachId: 'cruyff',
    motionStyle: 'total_rotation',
    name: { ar: '4-3-3 الكرة الشاملة وماسة الوسط', en: '4-3-3 Total Football & Midfield Diamond' },
    philosophyLabel: { ar: 'كرويف 11v11 — توسيع شامل بالكرة وتبادل مراكز ثلاثي', en: '11v11 Cruyff — Full-Pitch Expansion & Fluid Positional Swaps' },
    context: { ar: 'النسخة الكلاسيكية الشاملة لـ 4-3-3 التي تقوم على الماسّات والمثلثات وتبادل الأدوار الذكي.', en: 'The classical Total Football 4-3-3 built on interlocking diamonds and intelligent swaps.' },
    objective: { ar: 'توسيع الملعب لأقصى حد مع الكرة، صناعة مثلثات متواصلة في كل منطقة، وتقليص الملعب فوراً بدونها.', en: 'Maximize pitch geometry in possession via endless diamonds and shrink it instantly on loss.' },
    traits: { ar: 'ارتكاز مثقف تكتيكياً، قلبا دفاع يجيدان الصعود للوسط، وأجنحة تلتزم بالخط.', en: 'Cerebral #4 pivot, ball-carrying CBs, and disciplined wide touchline wingers.' },
    inPos: {
      start: { ar: 'تحول سلس إلى 3-4-3 ماسية بهبوط الارتكاز أو صعود أحد قلبي الدفاع لبناء الماسة.', en: 'Fluid morph into 3-4-3 diamond geometry via pivot/CB interplay.' },
      build: { ar: 'بناء قصير هادئ بمشاركة الحارس لخلق +1 وتجاوز أول خط ضغط بتمريرات قطرية.', en: 'Calm short build-up with GK +1 breaking the first press diagonally.' },
      combos: { ar: 'مثلثات متتالية على كامل الملعب مع لمستين كحد أقصى لتدوير الخصم.', en: 'Interlocking pitch-wide triangles with 2-touch circulation.' },
      width: { ar: 'الأجنحة RW وLW تثبتان على الخطين لتمديد دفاع الخصم بالكامل.', en: 'RW and LW stretch opposing defenses across the entire width.' },
      angles: { ar: 'ماسة وسط مستمرة تضمن 3 زوايا تمرير لحامل الكرة في كل لحظة.', en: 'Constant diamond geometry offering 3 angles to every carrier.' },
      rotations: { ar: 'تبادل متزامن بين #8 والجناح والمهاجم الوهمي لفتح ممرات عمودية مفاجئة.', en: 'Synchronized rotations among #8s, wingers, and false-9 striker.' },
      progression: { ar: 'تدوير ذكي يرهق الخصم ويصنع تفوقاً مكانياً في الثلث الأخير.', en: 'Smart spatial circulation opening clean lanes in the final third.' },
      finishing: { ar: 'تمريرات قطرية قصيرة داخل الصندوق وإنهاء هادئ بلمسة واحدة.', en: 'Crisp box combinations and composed one-touch finishes.' },
    },
    outPos: {
      shape: { ar: 'تقليص فوري لأبعاد الملعب ورفع الخط الدفاعي لتضييق منطقة اللعب.', en: 'Immediate shrinking of pitch dimensions with a brave high defensive line.' },
      compact: { ar: 'مطاردة المساحة معاً بـ 10 لاعبين في مساحة 25 متراً حول الكرة.', en: 'Compressing all 10 outfielders into a tight 25m zone around play.' },
      press: { ar: 'ضغط جماعي فوري يغلق كل زوايا التمرير القصير أمام الخصم.', en: 'Collective high pressing closing short passing angles.' },
      cover: { ar: 'تبديل فوري للمسؤوليات: من يترك مركزه يملؤه أقرب زميل تلقائياً.', en: 'Reciprocal cover: any vacated zone is filled immediately by the nearest teammate.' },
      marking: { ar: 'دفاع جماعي يعتمد على مصيدة التسلل وضغط المساحة.', en: 'Collective space-pressing paired with a coordinated offside trap.' },
      triggers: { ar: 'تمريرة للخط الجانبي أو لمسة ضغط أولى على قلب دفاع الخصم.', en: 'Touchline pass or pressured touch on an opposing CB.' },
      recovery: { ar: 'تضييق سريع للعمق وإغلاق ممر التمرير البيني أولاً.', en: 'Rapid central narrowing sealing through-ball corridors first.' },
    },
    trans: {
      onLoss: { ar: 'قاعدة الثواني الـ 4 لتقليص الملعب واستعادة الكرة في نصف ملعب الخصم.', en: '4-second rule to shrink the pitch and reclaim possession high.' },
      counterpress: { ar: 'ضغط ماسي محيطي يخنق أول تمريرة خروج.', en: 'Diamond surrounding press strangling the first exit pass.' },
      onWin: { ar: 'توسيع فوري للملعب خلال ثانيتين عبر فتح الأجنحة والظهيرين.', en: 'Instant 2-second pitch expansion via wide outlets.' },
      runs: { ar: 'انطلاقات تبادلية سريعة تستغل تشتت مراقبي الخصم.', en: 'Interchanging runs punishing disoriented markers.' },
      support: { ar: 'حفظ قاعدة الـ 3 لاعبين خلف التدوير لحماية العمق.', en: 'Maintaining a 3-player base behind rotations.' },
      decision: { ar: 'اختر التمريرة التي تصنع مساحة جديدة لزميلك لا لنفسك فقط.', en: 'Choose the pass that creates new space for a teammate, not just yourself.' },
    },
    strengths: [
      { ar: 'سيطرة فكرية ومكانية راقية تفكك أي رقابة فردية', en: 'Superior spatial intelligence dismantling any man-marking' },
      { ar: 'إشراك كامل للفريق في الهجوم والدفاع بروح جماعية واحدة', en: 'Total squad involvement attacking and defending as one mind' },
    ],
    weaknesses: [
      { ar: 'يتطلب أعلى مستوى وعي مكاني وانضباط في تبادل التغطية', en: 'Demands peak spatial awareness and disciplined cover swaps' },
      { ar: 'ثغرات لحظية إن نسي لاعب تغطية خانة زميله الصاعد', en: 'Momentary gaps if a player forgets to cover an advancing teammate' },
    ],
    exploits: { ar: 'يركن الخصم حافلة دفاعية ويضرب بمرتدات طويلة سريعة.', en: 'Opponents sit deep and fire direct long counters behind our line.' },
    solutions: { ar: 'تثبيت الارتكاز وقلبي الدفاع كقاعدة آمنة + رفع سرعة التدوير العرضي.', en: 'Anchor CDM + both CBs firmly while accelerating side-to-side circulation.' },
    leading: { ar: 'تدوير الكرة بـروندو واسع يمتص حماس الخصم ويهدر وقتهم.', en: 'Wide rondo possession draining opponent morale and clock.' },
    trailing: { ar: 'تحويل قلب دفاع إضافي لوسط الملعب وزيادة كثافة الماسة الهجومية.', en: 'Step an extra CB into midfield to supercharge the attacking diamond.' },
    vsStronger: { ar: 'الاحتفاظ بالكرة بالمثلثات القريبة لكسر إيقاع الخصم القوي.', en: 'Use tight triangles to retain possession and blunt superior opponents.' },
    coachingPoints: [
      { ar: '«الكرة أسرع من أي لاعب — دعها تركض بينما تصنع المثلث القادم»', en: '“The ball travels faster than any player — let it run while you form the next triangle.”' },
      { ar: 'عندما يتحرك لاعب من مركزه، يملؤه زميل فوراً دون تأخير', en: 'When a teammate leaves a zone, fill it immediately without hesitation.' },
    ],
    mustUnderstand: { ar: 'المساحة لا تُنتظر — المساحة تُصنع بالتحرك الذكي بدون كرة.', en: 'Space isn’t waited for — it is manufactured by smart off-ball movement.' },
    captain: { ar: 'يوجه التوسيع والانكماش: «كبّروا الملعب!»، «بدّلوا!» و«صغّروا المساحة!»', en: 'Directs geometry: “Make it big!”, “Rotate!”, “Make it tiny!”' },
    errors: [
      { ar: 'مراوغات فردية طويلة توقف دوران المثلثات', en: 'Over-dribbling that freezes triangle circulation' },
      { ar: 'تبادل عشوائي بلا تغطية خلفية', en: 'Aimless swapping without rear balance' },
    ],
    correction: { ar: 'التزم بـ 1–2 لمسة في الوسط واجعل كل تمريرة تفتح مثلثاً جديداً.', en: 'Enforce 1–2 touch midfield tempo where each pass unlocks a fresh triangle.' },
    exercises: [
      { ar: 'روندو 6 ضد 3 مزدوج المربعات مع تبادل مراكز إلزامي.', en: 'Dual-box 6v3 rondo with mandatory positional swaps.' },
      { ar: 'لعبة 9 ضد 9 بتقسيم الملعب إلى 6 مناطق وشروط توسّع وانكماش فوري.', en: '9v9 six-zone game grading 2-second expansion/contraction transitions.' },
    ],
    slotOverrides: {
      cdm: { behaviorProfile: { ar: 'المحور #4 المعماري وميزان الكرة الشاملة', en: 'Total-Football #4 Pivot Architect (CDM)' } },
      st: { behaviorProfile: { ar: 'مهاجم وهمي دوّار يفتح العمق للأجنحة والوسط', en: 'Fluid Total-Football False-9 (ST)' } },
    },
  },

  // 22. 11v11 | 4-2-3-1 | Flick
  {
    id: 'id_11v11_4231_flick',
    formatId: '11v11',
    formationId: '4-2-3-1',
    coachId: 'flick',
    motionStyle: 'high_line_ambush',
    name: { ar: '4-2-3-1 الخط العالي ومصيدة التسلل الجريئة', en: '4-2-3-1 Ultra-High Line & Offside Ambush' },
    philosophyLabel: { ar: 'فليك 11v11 — خط دفاعي عند المنتصف، حارس قشّاش، وعمودية شرسة', en: '11v11 Flick — Halfway Offside Line, Sweeper-GK & Vertical Wave' },
    context: { ar: 'أجرأ منظومة ضغط في 11v11 تخنق الخصم في ملعبه بمصيدة تسلل متقدمة وهجمات عمودية كاسحة.', en: 'The boldest 11v11 high-line system trapping opponents deep with an aggressive offside line.' },
    objective: { ar: 'رفع خط الدفاع لمنتصف الملعب لتقليص المسافة بين الخطوط وشنّ موجات عمودية بـ 4 لاعبين.', en: 'Push the back four to halfway to compress lines and launch relentless 4-man vertical waves.' },
    traits: { ar: 'حارس قشّاش شجاع، قلبا دفاع سريعان ومتناغمان في التسلل، ورباعي أمامي شرس بالضغط.', en: 'Brave sweeper-keeper, pacey offside-synced CBs, and relentless pressing front four.' },
    inPos: {
      start: { ar: 'محورا ارتكاز (CDM1/CDM2) يدفعان الكرة عمودياً فوراً نحو #10 والأجنحة السريعة.', en: 'Double pivot fires direct vertical passes immediately into #10 and pacey wingers.' },
      build: { ar: 'تمريرات عمودية حادة تكسر خط الوسط بأقل عدد تمريرات ممكن.', en: 'Crisp vertical progression bypassing midfield in minimal touches.' },
      combos: { ar: 'مجموعات عمودية خاطفة بين #10 والمهاجم والأجنحة الداخلة للقنوات.', en: 'Rapid vertical links among #10, ST, and channel-crashing wingers.' },
      width: { ar: 'تداخل سريع للأظهرة مع اندفاع 4–5 لاعبين لاقتحام خط الصندوق.', en: 'Aggressive fullback overlaps backing 4–5 attackers attacking the box.' },
      angles: { ar: 'دعم عمودي قريب يمنع التمرير السلبي للخلف ويدفع الإيقاع للأمام دائماً.', en: 'Tight vertical support discouraging backward resets and driving forward tempo.' },
      rotations: { ar: 'اندفاع #10 كمهاجم ثانٍ مع دخول الجناح العكسي للقائم البعيد.', en: '#10 surges as a second striker while the far winger crashes the back post.' },
      progression: { ar: 'اختراق مباشر وعالي الإيقاع يضرب المساحة خلف دفاع الخصم.', en: 'Direct, high-tempo penetration attacking space behind defenders.' },
      finishing: { ar: 'كثافة هجومية عالية داخل الست ياردات وتسديدات حاسمة مبكرة.', en: 'Heavy box overload producing high-volume decisive finishes.' },
    },
    outPos: {
      shape: { ar: '4-2-3-1 بكتلة مضغوطة عالياً عند خط المنتصف مع تقدّم الحارس 25 متراً.', en: 'Ultra-high 4-2-3-1 squeezed up to halfway with GK sweeping 25m off his line.' },
      compact: { ar: 'تقليص المساحة الصالحة للعب الخصم لأقل من 25 متراً طولياً.', en: 'Shrinking opponent playable space to under 25m vertically.' },
      press: { ar: 'ضغط أمامي شرس بـ 4 لاعبين + قفز فوري من أحد المحورين لإغلاق الوسط.', en: 'Ferocious 4-man front press + immediate double-pivot jump closing midfield.' },
      cover: { ar: 'تنسيق فائق بين قلبي الدفاع والحارس القشّاش لتصفية أي كرة طولية.', en: 'Razor-sharp CB + sweeper-keeper coordination neutralizing balls over the top.' },
      marking: { ar: 'مصيدة تسلل جماعية متزامنة تحرم مهاجمي الخصم من العمق.', en: 'Synchronized collective offside trap catching opponent runners offside.' },
      triggers: { ar: 'أي تمريرة خلفية أو عرضية في دفاع الخصم = صعود فوري لخط التسلل والضغط.', en: 'Any backward/square opponent rear pass = immediate offside step-up & jump.' },
      recovery: { ar: 'إذا رفع حامل الكرة رأسه بلا ضغط، تراجع مبكر فوري بـ 4 أمتار لحماية الظهر.', en: 'If an opponent gets unpressured time on the ball, drop 4m early to guard depth.' },
    },
    trans: {
      onLoss: { ar: 'ضغط فوري لمنع التمريرة الطولية أولاً — لا تسمح برفع الرأس أبداً!', en: 'Immediate pressure on the ball first — never let the passer look up!' },
      counterpress: { ar: 'حصار شرس حول الكرة مع صعود المحورين لخنق أي خروج.', en: 'Fierce counterpress cage with both pivots stepping up to choke exits.' },
      onWin: { ar: 'تحول عمودي خاطف خلال 3 ثوانٍ نحو ظهر دفاع الخصم المكشوف.', en: 'Explosive 3-second vertical strike behind the unsettled opponent line.' },
      runs: { ar: 'انطلاقات عمودية متزامنة من ST و#10 والأجنحة على خط التسلل.', en: 'Synchronized runs from ST, #10, and wingers riding the offside line.' },
      support: { ar: 'المحور الثاني والأظهرة يتقدمون لحصار المنطقة وجمع الارتدادات.', en: 'Holding pivot and fullbacks push up to recycle every clearance.' },
      decision: { ar: 'شجاعة مطلقة: إما ضغط كامل على الكرة أو تراجع مبكر متزامن للخط.', en: 'Total clarity: full pressure on the ball, or synchronized early line drop.' },
    },
    strengths: [
      { ar: 'خنق تام للخصم في نصف ملعبه وصناعة سيل متواصل من الفرص', en: 'Total territorial strangulation generating relentless chance volume' },
      { ar: 'إيقاع مرعب يوقع مهاجمي الخصم في مصيدة التسلل مراراً', en: 'Fierce offside trap repeatedly catching opposing strikers offside' },
    ],
    weaknesses: [
      { ar: 'أعلى درجة مخاطرة في كرة القدم إذا غاب الضغط على حامل الكرة', en: 'Highest defensive risk in football if the ball carrier goes unpressured' },
      { ar: 'تأخر مدافع واحد بنصف متر يهدي الخصم انفراداً مباشراً', en: 'One defender lagging half a yard gifts a clear 1v1 breakaway' },
    ],
    exploits: { ar: 'يمرر الخصم كرة ساقطة من لمسة واحدة من الخلف لمهاجم ينطلق من وسط ملعبه.', en: 'Opponents play first-time lofted balls to a runner starting in their own half.' },
    solutions: { ar: 'ضغط فوري على ممرّر الكرة + قاعدة الهبوط المبكر لخط الدفاع فور انعدام الضغط.', en: 'Press the passer immediately + drop early the split-second pressure is broken.' },
    leading: { ar: 'خفض الخط الدفاعي 10 أمتار نحو الكتلة الوسطى مع إبقاء التحولات العمودية.', en: 'Drop the line 10m into a mid-block while keeping lethal vertical breaks.' },
    trailing: { ar: 'مضاعفة ضغط الرباعي الأمامي وإشراك الظهيرين في الموجة الهجومية الكاملة.', en: 'Max out the 4-man press and push both fullbacks into nonstop waves.' },
    vsStronger: { ar: 'استخدام الخط العالي على دفعات مدروسة لمنعهم من التأقلم على توقيته.', en: 'Deploy high-line surges in timed bursts so elite passers can’t time it.' },
    coachingPoints: [
      { ar: '«الخط العالي ينجح بضغط الكرة؛ إن لم يُضغط الممرّر ارجع خطوتين فوراً»', en: '“High line lives on ball pressure; open ball = drop two steps immediately.”' },
      { ar: 'الحارس القشّاش هو صمام الأمان رقم 1 خلف الدفاع', en: 'The sweeper-keeper is safety valve #1 behind the back four.' },
    ],
    mustUnderstand: { ar: 'مصيدة التسلل قرار جماعي لـ 4 مدافعين يتحركون بصوت واحد.', en: 'An offside trap is one collective decision moved on a single cue.' },
    captain: { ar: 'يقود الخط بصوت حاسم: «خط واحد اطلع!»، «مفيش ضغط ارجع!» و«قشّ يا حارس!»', en: 'Commands: “Step up one line!”, “Open ball—drop!”, “Keeper sweep!”' },
    errors: [
      { ar: 'وقوف ظهير أعمق من قلبي الدفاع وكسره لمصيدة التسلل', en: 'One fullback lagging deeper than CBs and breaking the offside trap' },
      { ar: 'بقاء الحارس داخل منطقة الست ياردات بعيداً عن خط الدفاع', en: 'Goalkeeper staying stuck inside 6 yards, disconnected from the back line' },
    ],
    correction: { ar: 'تمرين خط التسلل الرباعي بالحبل البصري + تنسيق مباشر مع الحارس.', en: 'Back-four offside synchronization drills paired with sweeper-GK cues.' },
    exercises: [
      { ar: 'تدريب «الضغط مقابل الانكشاف»: خط الدفاع يصعد عند الضغط ويهبط فوراً عند تحرر الكرة.', en: '“Press vs Open Ball” back-four drill stepping up on pressure and dropping on open carriers.' },
      { ar: 'موجات 4 ضد 4 عمودية بقاعدة إنهاء الهجمة خلال 8 ثوانٍ.', en: '4v4 vertical wave drills requiring shots within 8 seconds.' },
    ],
    slotOverrides: {
      gk: { behaviorProfile: { ar: 'حارس قشّاش جريء (يلعب كمدافع خامس خلف الخط العالي)', en: 'Ultra-Proactive Sweeper-Keeper (GK)' } },
      cb1: { behaviorProfile: { ar: 'قائد مصيدة التسلل والخط الدفاعي العالي', en: 'High-Line & Offside Trap Leader (RCB)' } },
      cam: { behaviorProfile: { ar: 'قائد الضغط الأمامي ومقتحم الصندوق (#10)', en: 'Press-Trigger & Box-Crashing #10 (CAM)' } },
    },
  },

  // 23. 11v11 | 4-2-3-1 | Mourinho (2nd distinct identity on SAME 4-2-3-1!)
  {
    id: 'id_11v11_4231_mourinho',
    formatId: '11v11',
    formationId: '4-2-3-1',
    coachId: 'mourinho',
    motionStyle: 'pragmatic_trap_switch',
    name: { ar: '4-2-3-1 التنظيم البراغماتي والتحول الصاعق', en: '4-2-3-1 Pragmatic Mid-Block & Lightning Counter' },
    philosophyLabel: { ar: 'مورينيو 11v11 — محوران صلبان، مصيدة وسط، ومرتدة بـ 3 لمسات', en: '11v11 Mourinho — Iron Double Pivot, Mid-Trap & 3-Pass Counter' },
    context: { ar: 'نفس تشكيلة 4-2-3-1 ولكن بهوية براغماتية محكمة تغلق العمق وتقتل الخصم بالتحول السريع.', en: 'Same 4-2-3-1 transformed into a pragmatic, counterattacking tournament machine.' },
    objective: { ar: 'تأمين العمق بمحورين دفاعيين وكتلة 4-4-2، ثم إطلاق تحول جراحي عبر #10 والأجنحة السريعة.', en: 'Shield central zones via a disciplined double pivot and launch surgical counters via #10 and pacey wings.' },
    traits: { ar: 'محور قاطع وممرر طويل دقيق، صانع ألعاب حاسم في التحولات، وأجنحة فائقة السرعة.', en: 'Ball-winning/long-passing pivots, clinical transition #10, and blazing wingers.' },
    inPos: {
      start: { ar: 'هيكل عملي متزن يحفظ 4+2 في الخلف ويمنح الرباعي الأمامي حرية ضرب المساحات.', en: 'Pragmatic 4+2 rear security freeing the front four to attack open space.' },
      build: { ar: 'بناء مباشر وعملي يتجنب أي مجازفة في الثلث الأول؛ كرات طولية دقيقة نحو ST أو القنوات.', en: 'Zero-risk direct progression bypassing pressure into ST or wide channels.' },
      combos: { ar: 'تمريرة أولى من CDM نحو #10 أو ST ← انطلاق الجناحين السريعين في المساحات الفارغة.', en: 'First pass from CDM into #10/ST → instant release to sprinting wingers.' },
      width: { ar: 'استغلال المساحات الشاسعة خلف أظهرة الخصم المتقدمة عبر الأجنحة العكسية.', en: 'Punishing vast space behind advanced opposing fullbacks with direct wingers.' },
      angles: { ar: 'تمركز جاهز للتحول في الممرات القطرية فور استخلاص الكرة.', en: 'Pre-positioned diagonal counter lanes ready the instant possession flips.' },
      rotations: { ar: 'تبادل ذكي بين #10 والمهاجم لسحب قلب الدفاع وفتح الممر للجناح السريع.', en: 'Smart #10–ST movements dragging CBs to open runways for wingers.' },
      progression: { ar: 'وصول من منطقة جزائنا إلى مرمى الخصم في 8 ثوانٍ وبـ 3–4 تمريرات حادة.', en: 'Box-to-box counter progression in 8 seconds and 3–4 razor-sharp passes.' },
      finishing: { ar: 'انفرادات جراحية وفعالية فائقة في الركلات الثابتة والكرات الرأسية.', en: 'Surgical 1v1 finishes paired with dominant set-piece execution.' },
    },
    outPos: {
      shape: { ar: '4-4-2 / 4-4-1-1 متماسكة بعودة الجناحين تماماً لمحاذاة المحورين.', en: 'Compact 4-4-2 / 4-4-1-1 as both wingers drop alongside the double pivot.' },
      compact: { ar: 'كتلة متوسطة/منخفضة مغلقة تحمي المنطقة 14 (أمام الصندوق) بإحكام حديدي.', en: 'Iron mid/low block sealing Zone 14 completely.' },
      press: { ar: 'ضغط انتقائي جراحي ينطلق في منتصف الملعب عند دخول الكرة لمنطقة المصيدة.', en: 'Selective mid-block ambush sprung only when the ball enters the trap zone.' },
      cover: { ar: 'تأمين صارم بـ 6 لاعبين في الخلف + تغطية مزدوجة لأخطر جناح لدى الخصم.', en: 'Strict 6-man rear shield plus double-teaming the opponent’s star winger.' },
      marking: { ar: 'تحييد نجم الخصم برقابة مخصصة داخل بنية مناطقية منظمة.', en: 'Targeted neutralization of their key creator within zonal discipline.' },
      triggers: { ar: 'استلام الخصم بظهره في وسط الملعب أو تمريرة نحو أضعف ظهير لديهم.', en: 'Back-to-goal midfield touch or pass to their weakest ball-player.' },
      recovery: { ar: 'ارتداد فوري ومنضبط للجناحين خلف الكرة وإدارة ذكية للإيقاع.', en: 'Immediate disciplined winger tracking and mature game management.' },
    },
    trans: {
      onLoss: { ar: 'تأخير فوري من #10 والمحور القريب مع إغلاق فوري لممر العمق.', en: '#10 and near pivot delay immediately while closing central lanes.' },
      counterpress: { ar: 'تأخير تكتيكي هادئ يمنح الـ 4-4-2 ثلاث ثوانٍ للإغلاق التام.', en: 'Calculated tactical delay letting the 4-4-2 lock completely.' },
      onWin: { ar: 'التمريرة الأولى الحاسمة فوراً للأمام نحو المساحة خلف أظهرة الخصم.', en: 'Immediate decisive first vertical pass behind advanced opposing fullbacks.' },
      runs: { ar: 'انفجار سرعة فوري من ST والجناحين على خط التسلل في 3 مسارات.', en: 'Explosive 3-lane sprints by ST and both wingers riding the offside line.' },
      support: { ar: 'بقاء 4 مدافعين وأحد المحورين كحرس دائم ضد أي مرتدة عكسية.', en: 'Four defenders plus one pivot always anchor against re-counters.' },
      decision: { ar: 'حاسم، مباشر، وبلا لمسة زائدة واحدة.', en: 'Decisive, vertical, and zero unnecessary extra touches.' },
    },
    strengths: [
      { ar: 'أقوى منظومة لقتل فرق الاستحواذ العالي وهزيمتها بالمرتدات الصاعقة', en: 'Deadliest blueprint for dismantling high-possession giants on the counter' },
      { ar: 'انضباط دفاعي استثنائي في حماية التقدم والمباريات الإقصائية', en: 'Elite defensive control for protecting leads in knockout football' },
    ],
    weaknesses: [
      { ar: 'التضحية بنسبة الاستحواذ مما يتطلب تركيزاً دفاعياً لـ 90 دقيقة', en: 'Surrenders possession share, requiring 90-minute defensive focus' },
      { ar: 'معاناة محتملة أمام فرق تدافع بعمق وتترك لنا المبادرة', en: 'Must adapt when opponents sit deep and force us to break them down' },
    ],
    exploits: { ar: 'يترك الخصم لنا الكرة ويتراجع للخلف لمنع وجود مساحات للمرتدة.', en: 'Opponents concede the ball and sit deep to deny counterattacking space.' },
    solutions: { ar: 'إطلاق أحد الظهيرين وتفعيل كرات عرضية وثنائيات #10 مع التركيز على الكرات الثابتة.', en: 'Release one fullback, lean on #10 combinations, and maximize set pieces.' },
    leading: { ar: 'إتقان كامل لقفل المباراة: 4-5-1 صلبة وتضييع زخم الخصم بهدوء.', en: 'Masterclass lock-down: rigid 4-5-1 draining all opponent momentum.' },
    trailing: { ar: 'دفع المحور الثاني للأمام وإرسال كرات عرضية مبكرة لصندوق مزدحم.', en: 'Push the second pivot forward and load the box with early deliveries.' },
    vsStronger: { ar: 'السيناريو المفضل تماماً لمورينيو: استدراجهم ثم معاقبتهم بـ 3 تمريرات.', en: 'Mourinho’s ideal script: invite them on, then punish them in 3 passes.' },
    coachingPoints: [
      { ar: '«الاستحواذ بدون مساحات وهم؛ المساحة خلف أظهرة الخصم هي الحقيقة»', en: '“Possession without space is an illusion; space behind their fullbacks is gold.”' },
      { ar: 'التزام الجناحين بالعودة الدفاعية هو ما يصنع الكتلة التي لا تُخترق', en: 'Winger tracking discipline is what makes the 4-4-2 impenetrable.' },
    ],
    mustUnderstand: { ar: 'التمريرة الأولى الحاسمة فور الاستخلاص أهم من عشر تمريرات عرضية.', en: 'One decisive first pass after recovery beats ten sideways passes.' },
    captain: { ar: 'يوجّه الكتلة: «أغلقوا العمق!»، «ارجع يا جناح!» و«اضرب المساحة خلف الظهير!»', en: 'Directs: “Lock the center!”, “Wingers track!”, “Hit behind their fullback!”' },
    errors: [
      { ar: 'كسل الأجنحة في العودة مما يترك الظهيرين في موقف 1 ضد 2', en: 'Lazy winger recovery leaving fullbacks exposed 1v2' },
      { ar: 'إبطاء الهجمة المرتدة بتمريرة خلفية غير ضرورية', en: 'Killing a counterattack with an unnecessary backward pass' },
    ],
    correction: { ar: 'درّب الارتكاز على رؤية #10 والأجنحة خلال أول ثانية بعد كل افتكاك.', en: 'Drill both pivots to find #10 or wingers within 1 second of every steal.' },
    exercises: [
      { ar: 'مرتدة الـ 8 ثوانٍ 6 ضد 5 من حافة منطقتنا إلى مرمى الخصم.', en: '8-second box-to-box counter drill (6v5) from our penalty arc to goal.' },
      { ar: 'الدفاع بالكتلة 4-4-2 ضد 8 مهاجمين مع منع أي تمريرة داخل المنطقة 14.', en: '4-4-2 Zone-14 shutdown drill defending against an 8-man attacking overload.' },
    ],
    slotOverrides: {
      cdm1: { behaviorProfile: { ar: 'محور قفل المنطقة 14 ومطلق التمريرة الطولية الأولى', en: 'Zone-14 Shield & First-Pass Launcher (CDM1)' } },
      cam: { behaviorProfile: { ar: 'مهندس التحول السريع وصانع التمريرة القاتلة (#10)', en: 'Surgical Counterattacking #10 (CAM)' } },
      lam: { behaviorProfile: { ar: 'جناح منضبط دفاعياً وصاروخ مرتدات عمودي', en: 'Disciplined Counter-Sprint Winger (LW)' } },
    },
  },

  // 24. 11v11 | 4-2-3-1 | Wenger (3rd distinct identity on SAME 4-2-3-1!)
  {
    id: 'id_11v11_4231_wenger',
    formatId: '11v11',
    formationId: '4-2-3-1',
    coachId: 'wenger',
    motionStyle: 'fluid_wall_pass',
    name: { ar: '4-2-3-1 الانسيابية الإبداعية والثلث الأخير', en: '4-2-3-1 Expressive Fluid Attack' },
    philosophyLabel: { ar: 'فينغر 11v11 — إبداع #10، تداخل الأظهرة، ومجموعات 1-2 الساحرة', en: '11v11 Wenger — #10 Artistry, Overlapping Fullbacks & 1-2 Flow' },
    context: { ar: 'النسخة الهجومية الإبداعية لـ 4-2-3-1 التي تحوّل الثلث الأخير لسيمفونية من اللمسة الواحدة.', en: 'The expressive attacking 4-2-3-1 turning the final third into one-touch artistry.' },
    objective: { ar: 'تفكيك الدفاعات المتماسكة عبر حرية #10، انسيابية الأجنحة للداخل، وتداخل الأظهرة الهجومي.', en: 'Unlock tight defenses via #10 freedom, drifting technical wingers, and overlapping fullbacks.' },
    traits: { ar: 'صانع لعب #10 مبدع، أجنحة فنية تدخل للعمق، وأظهرة هجومية عالية الانسيابية.', en: 'Inventive #10, technical drifting wingers, and fluid overlapping fullbacks.' },
    inPos: {
      start: { ar: 'رباعي هجومي مرن (RAM-CAM-LAM-ST) يتقارب في أنصاف المساحات بينما يفتح RB/LB العرض.', en: 'Fluid front four linking in half-spaces while RB/LB sweep outside for width.' },
      build: { ar: 'تمريرات أرضية سلسة عبر المحور التقني (CDM2) نحو أقدام #10 بين الخطوط.', en: 'Smooth turf build-up through the technical pivot straight into #10’s feet.' },
      combos: { ar: 'مجموعات «خذ وهات» (1-2) سريعة ومتتالية حول قوس المنطقة تخترق العمق.', en: 'Interlocking one-two wall passes slicing straight through the box edge.' },
      width: { ar: 'دخول الأجنحة للداخل كصناع لعب إضافيين يمنح الظهيرين ممراً حراً على الخط.', en: 'Wingers drift inside as extra playmakers, opening the touchline for overlapping fullbacks.' },
      angles: { ar: 'مثلثات قصيرة متقاربة في الثلث الأخير تخلق دوماً خيار لمسة واحدة.', en: 'Compact final-third triangles guaranteeing constant one-touch angles.' },
      rotations: { ar: 'تبادل سلس وحر بين الثلاثي خلف المهاجم (RAM-CAM-LAM) لإرباك المراقبين.', en: 'Fluid interchanges across the attacking trio behind ST scrambling markers.' },
      progression: { ar: 'تدرّج أرضي ناعم بتمريرات عمودية بينية تكسر خطي الوسط والدفاع.', en: 'Silky grounded progression via line-breaking vertical through-balls.' },
      finishing: { ar: 'تمريرات بينية في الزاوية العمياء داخل الصندوق وإنهاء ناعم بالقدم.', en: 'Blind-side through-balls inside the box finished with composed precision.' },
    },
    outPos: {
      shape: { ar: '4-4-2 مرنة في وسط الملعب تعتمد على قراءة التمريرات وقطع الكرة بالاستباق.', en: 'Flexible 4-4-2 mid-block winning possession through anticipation.' },
      compact: { ar: 'ترابط المحورين لحماية قلبي الدفاع مع انضباط متوازن للأطراف.', en: 'Double pivot shielding the CBs while wide players close passing lanes.' },
      press: { ar: 'ضغط متوسط ذكي يغلق ممرات العمق ويستبق التمريرات للأمام.', en: 'Measured mid-press intercepting vertical progression passes.' },
      cover: { ar: 'يبقى أحد المحورين دائماً مع قلبي الدفاع عند صعود الظهيرين.', en: 'One holding pivot always stays back with both CBs during overlaps.' },
      marking: { ar: 'دفاع مناطقي مرن يحمي المنطقة 14 ويسمح بانطلاق سريع بعد القطع.', en: 'Flexible zonal defending guarding Zone 14 for instant fluid breaks.' },
      triggers: { ar: 'تمريرة غير متقنة في وسط الخصم أو لمسة ثقيلة تحت الضغط.', en: 'Misplaced opponent midfield pass or heavy touch.' },
      recovery: { ar: 'ارتداد منظّم وسريع للأظهرة مع تغطية مؤقتة من المحور الدفاعي.', en: 'Prompt fullback recovery temporarily covered by the holding pivot.' },
    },
    trans: {
      onLoss: { ar: 'تأخير فوري من المحورين لمنح الأظهرة المتقدمة وقت العودة لخط الدفاع.', en: 'Double pivot delays immediately so overlapping fullbacks recover.' },
      counterpress: { ar: 'ضغط تقني قصير لاسترداد الكرة وسط كثافة لاعبي الثلث الأخير.', en: 'Brief technical counterpress leveraging final-third proximity.' },
      onWin: { ar: 'انسيابية سريعة من لمسة واحدة نحو #10 وانطلاقات مقصّية في العمق.', en: 'Instant one-touch release into #10 with scissor runs ahead.' },
      runs: { ar: 'ركضات ذكية في الزاوية العمياء للمدافعين من الأجنحة والمهاجم.', en: 'Intelligent blind-side runs from inside wingers and ST.' },
      support: { ar: 'ثنائي الدفاع والمحور الدفاعي (CDM1) يشكلون قاعدة تأمين ثابتة.', en: 'CBs plus CDM1 maintain steady 3-man rear security.' },
      decision: { ar: 'ابحث عن اللمسة الواحدة واللاعب المنطلق في المساحة الحرة.', en: 'Play first-time into the moving runner every time.' },
    },
    strengths: [
      { ar: 'أعلى إبداع هجومي في 11v11 لتفكيك التكتلات المغلقة', en: 'Peak 11v11 attacking artistry for unlocking deep blocks' },
      { ar: 'تناغم مذهل بين #10 والأجنحة الداخلة والأظهرة المتداخلة', en: 'Seamless harmony uniting #10, inside wingers, and overlapping fullbacks' },
    ],
    weaknesses: [
      { ar: 'انكشاف محتمل للمرتدات خلف الأظهرة إذا تزامن صعودهما معاً', en: 'Counter exposure behind fullbacks if both bomb forward simultaneously' },
      { ar: 'إهدار بعض الفرص عند الإفراط في التمرير داخل المنطقة', en: 'Risk of over-elaborating inside the box instead of shooting' },
    ],
    exploits: { ar: 'يلعب الخصم بدفاع بدني خشن ويضرب المرتدات في ممرات الأظهرة.', en: 'Opponents use physical challenges and counter into wide fullback channels.' },
    solutions: { ar: 'الالتزام بتناوب صعود الظهيرين + تسريع التمرير من لمسة واحدة لتفادي الالتحام.', en: 'Alternate fullback overlaps + play one-touch to evade physical tackles.' },
    leading: { ar: 'الاحتفاظ بالكرة بتمريرات ناعمة في الوسط وإبقاء الظهيرين متوازنين.', en: 'Keep silky midfield possession while keeping both fullbacks conservative.' },
    trailing: { ar: 'تحرير الظهيرين معاً وزيادة التسديدات المباشرة بعد كل تمريرة 1-2.', en: 'Release both fullbacks and fire early shots off every 1-2 combination.' },
    vsStronger: { ar: 'استخدام الـ 4-2-3-1 لامتصاص الضغط ثم الانفجار بمجموعات مرتدة خاطفة.', en: 'Absorb pressure in mid-block then explode into slick one-touch counters.' },
    coachingPoints: [
      { ar: '«العب باللمسة الواحدة حين يتقارب الزملاء — الحركة تسبق التمريرة»', en: '“Play one-touch when linked close — movement always precedes the pass.”' },
      { ar: 'توازن الأظهرة: ظهير يطير للأمام والآخر يؤمّن التوازن', en: 'Fullback balance: one overlaps high while the other holds balance.' },
    ],
    mustUnderstand: { ar: 'الجمال الفني يخدم الفاعلية فقط حين ينتهي بتسديدة حاسمة.', en: 'Technical beauty serves winning only when it ends with a decisive finish.' },
    captain: { ar: 'يذكّر «لمسة وتحرّك!»، «لا تصعدا معاً يا أظهرة!» و«سدّد عند الفتحة!»', en: 'Calls “Touch and go!”, “Alternate fullbacks!”, “Shoot when open!”' },
    errors: [
      { ar: 'صعود الظهيرين والمحور الثاني معاً وترك قلبي الدفاع مكشوفين', en: 'Both fullbacks plus CDM2 surging together, exposing both CBs' },
      { ar: 'تمريرة إضافية داخل الست ياردات بدل الإنهاء الفوري', en: 'One extra pass inside 6 yards instead of burying the finish' },
    ],
    correction: { ar: 'ثبّت قاعدة 3+1 في الخلف دائماً أثناء الهجوم المستمر.', en: 'Enforce a strict 3+1 rear security base during sustained attacks.' },
    exercises: [
      { ar: 'مجموعات الثلث الأخير 7 ضد 6 بحد لمستين وإنهاء إجباري خلال 6 تمريرات.', en: '7v6 final-third flow drill with 2-touch cap and mandatory shot within 6 passes.' },
      { ar: 'تدريب «الزاوية العمياء» بين #10 والمهاجم والأجنحة الداخلة.', en: 'Blind-side through-ball drill uniting #10, ST, and drifting wingers.' },
    ],
    slotOverrides: {
      cam: { behaviorProfile: { ar: 'فنان الثلث الأخير ومايسترو الـ 1-2 الحر (#10)', en: 'Free-Flowing Final-Third #10 Artist (CAM)' } },
      ram: { behaviorProfile: { ar: 'جناح صانع لعب يدخل لنصف المساحة ويحرر الظهير', en: 'Drifting Half-Space Playmaker Winger (RW)' } },
      rb: { behaviorProfile: { ar: 'ظهير متداخل انسيابي يفتح العرض الخارجي', en: 'Fluid Overlapping Right Fullback (RB)' } },
    },
  },

  // 25. 11v11 | 3-5-2 | Bielsa
  {
    id: 'id_11v11_352_bielsa',
    formatId: '11v11',
    formationId: '3-5-2',
    coachId: 'bielsa',
    motionStyle: 'man_oriented_vertical',
    name: { ar: '3-5-2 الضغط الفردي والمدافع الزائد (+1)', en: '3-5-2 Man-Oriented Press & +1 Spare CB' },
    philosophyLabel: { ar: 'بيلسا 11v11 — رقابة فردية بطول الملعب، +1 في الخلف، وعمودية شرسة', en: '11v11 Bielsa — Pitch-Wide Man-Press, +1 Spare Defender & Verticality' },
    context: { ar: 'تشكيلة بيلسا الشهيرة 3-5-2 ضد خصم يلعب بمهاجمين لضمان مدافع زائد (+1) خلف الرقابة الفردية.', en: 'Classic Bielsa 3-5-2 matching up across the pitch while preserving a +1 spare defender at the back.' },
    objective: { ar: 'تخصيص 9 لاعبين للرقابة الفردية الشرسة + قلب دفاع زائد (+1) وشنّ دورات طرفية لا تتوقف.', en: 'Deploy 9 relentless man-markers backed by a +1 spare CB while unleashing non-stop wing-back cycles.' },
    traits: { ar: 'ظهيرا جناح بلياقة خارقة، ثلاثي وسط مقاتل، وقلب دفاع حر ذكي في التغطية.', en: 'Super-engine wing-backs, combative midfield trio, and a smart +1 sweeping CB.' },
    inPos: {
      start: { ar: 'ثلاثي دفاعي يفتح زوايا البناء مع تحرّر RWB وLWB على الخطين وثنائي هجوم يشدّ العمق.', en: 'Back three spreads build-up as RWB/LWB stretch both touchlines and twin strikers pin CBs.' },
      build: { ar: 'تمرير عمودي سريع لكسر خط الضغط الأول أو تمرير قطري لظهيري الجناح.', en: 'Sharp vertical line-breaks or diagonal balls releasing high wing-backs.' },
      combos: { ar: 'دورات مثلثية سريعة على الخط الجانبي (مدافع طرفي ← #8 ← ظهير جناح ← مهاجم).', en: 'High-speed sideline cycles (wide CB → #8 → wing-back → channel striker).' },
      width: { ar: 'أقصى تمديد لعرض 11v11 عبر RWB وLWB مع اقتحام القائم البعيد للظهير العكسي.', en: 'Maximum 11v11 width via RWB/LWB with the far wing-back crashing the back post.' },
      angles: { ar: 'حركة متواصلة بدون كرة تضمن تمريرة عمودية أمامية من كل مركز.', en: 'Non-stop off-ball movement guaranteeing vertical forward options everywhere.' },
      rotations: { ar: 'صعود المدافع الطرفي (CB1/CB3) كظهير إضافي مع تبديل مستمر بين #8 والمهاجم.', en: 'Wide CB stepping into midfield while #8 and striker interchange vertically.' },
      progression: { ar: 'عمودية حادة عالية الإيقاع تضرب القنوات وتغمر الصندوق بـ 5 لاعبين.', en: 'Relentless high-speed verticality flooding the box with 5 runners.' },
      finishing: { ar: 'عرضيات أرضية قوية متكررة ومتابعة شرسة من المهاجمين ولاعبي #8.', en: 'Whipped low crosses attacked fiercely by twin strikers and arriving #8s.' },
    },
    outPos: {
      shape: { ar: 'رقابة فردية مباشرة في جميع أنحاء الملعب مع إبقاء قلب الدفاع الأوسط كـ(+1) حر للتغطية.', en: 'Pitch-wide man-oriented matchups protected by the central CB as a free +1 sweeper.' },
      compact: { ar: 'التصاق خانق بكل لاعب خصم يمنع أي استلام مريح.', en: 'Suffocating 1v1 proximity denying any comfortable opponent touch.' },
      press: { ar: 'ضغط فردي شرس يبدأ من منطقة جزاء الخصم حتى خط مرمانا.', en: 'Relentless man-oriented pressure from the opponent box to our own.' },
      cover: { ar: 'قلب الدفاع الأوسط (+1) ينزلق فوراً لتنظيف أي مواجهة فردية مفقودة.', en: 'Central +1 CB slides instantaneously to sweep any lost 1v1 duel.' },
      marking: { ar: 'توزيع واضح 100%: كل لاعب يعرف خصمه المباشر ويلتزم به طوال الهجمة.', en: '100% explicit matchups: every player tracks their direct opponent relentlessly.' },
      triggers: { ar: 'كل تمريرة للخصم هي إشارة التحام فوري قبل الدوران.', en: 'Every opponent pass is an instant trigger to close before they turn.' },
      recovery: { ar: 'ملاحقة فورية لخصمك المباشر حتى داخل منطقتنا مع حماية العمق.', en: 'Track your assigned man all the way into the box without lazy handoffs.' },
    },
    trans: {
      onLoss: { ar: 'الالتصاق الفوري بالخصم المباشر لمنعه من استلام التمريرة الأولى.', en: 'Snap immediately onto your assigned opponent to block the first pass.' },
      counterpress: { ar: 'ضغط فردي خانق يحوّل الفقدان لالتحام نظيف خاطف.', en: 'Fierce individual counterpress turning turnovers into immediate duels.' },
      onWin: { ar: 'انطلاق عمودي فوري بـ 5 لاعبين نحو مرمى الخصم.', en: 'Explosive 5-man vertical break straight at the opponent goal.' },
      runs: { ar: 'ركضات متواصلة من ثنائي الهجوم وظهيري الجناح ولاعبي #8.', en: 'Relentless sprints from twin strikers, wing-backs, and #8s.' },
      support: { ar: 'ثلاثي الدفاع يتقدّم لدعم الكرة الثانية مع الحفاظ على +1 دائماً.', en: 'Back three steps up to sweep second balls while keeping +1 spare.' },
      decision: { ar: 'اربح مواجهتك الفردية وانطلق عمودياً بلا تردد.', en: 'Win your 1v1 battle and drive vertically immediately.' },
    },
    strengths: [
      { ar: 'شلّ بناء أقوى الخصوم بحرمانهم من متر واحد من الحرية', en: 'Suffocates elite build-up sides by eliminating every yard of space' },
      { ar: 'حماية ذكية عبر المدافع الزائد (+1) خلف الرقابة الفردية', en: 'Smart structural insurance via the +1 spare defender behind man-marking' },
    ],
    weaknesses: [
      { ar: 'أعلى متطلب بدني في 11v11 مما يستدعي إعداداً لياقياً وتبديلات دقيقة', en: 'Extreme 11v11 physical demand requiring top conditioning and smart subs' },
      { ar: 'سحب المدافعين لخارج مواقعهم عند التقاطعات الكثيفة للخصم', en: 'Markers can be dragged out of zones by clever opponent rotations' },
    ],
    exploits: { ar: 'يقوم الخصم بتبادلات مراكز مستمرة لسحب مراقبينا وخلق ثغرة للعمق.', en: 'Opponents use constant interchanges to drag markers and expose central seams.' },
    solutions: { ar: 'قيادة قلب الدفاع الأوسط (+1) للتبديل الصوتي الفوري عند التقاطعات القريبة من الصندوق.', en: 'Central +1 CB directs immediate vocal switches on close box crossings.' },
    leading: { ar: 'تثبيت ثلاثي الدفاع أعمق قليلاً مع الحفاظ على شراسة الرقابة في الوسط.', en: 'Anchor the back three deeper while maintaining fierce midfield matchups.' },
    trailing: { ar: 'دفع أحد قلبي الدفاع الطرفيين لوسط الملعب ورفع الضغط الفردي 10 ضد 10.', en: 'Step a wide CB into midfield for full-pitch 10v10 man-pressing.' },
    vsStronger: { ar: 'تحويل المباراة لسلسلة مواجهات بدنية 1 ضد 1 تلغي راحتهم التمركزية.', en: 'Turn the match into relentless 1v1 physical duels erasing their comfort.' },
    coachingPoints: [
      { ar: '«المدافع الزائد (+1) هو سر أمان 3-5-2 — والباقي كل لاعب مع خصمه!»', en: '“The +1 spare defender makes 3-5-2 safe — everyone else locks their man!”' },
      { ar: 'ظهيرا الجناح هما رئتا الخطة هجوماً ودفاعاً', en: 'Both wing-backs are the lungs of the system in attack and defence.' },
    ],
    mustUnderstand: { ar: 'الرقابة الفردية ليست فوضى — هي التزام صارم + مظلّة (+1) ذكية.', en: 'Man-orientation isn’t chaos — it’s strict accountability + a smart +1 umbrella.' },
    captain: { ar: 'يضبط المراقبات: «ثبّت خصمك!»، «غطّي يا حر (+1)!» و«اركض عمودياً!»', en: 'Commands: “Lock your man!”, “Spare cover!”, “Drive vertical!”' },
    errors: [
      { ar: 'وقوع المدافع الزائد في مطاردة فردية وترك العمق بلا تغطية', en: 'Spare +1 CB chasing solo and abandoning central protection' },
      { ar: 'توقف ظهير الجناح بعد التمرير بدل إكمال الدورة العمودية', en: 'Wing-back stopping after passing instead of finishing the cycle' },
    ],
    correction: { ar: 'وزّع بطاقات المراقبة الفردية قبل صافرة البداية وحدّثها مع كل تبديل.', en: 'Assign explicit matchup cards pre-kickoff and update on every sub.' },
    exercises: [
      { ar: 'لعبة 8 ضد 8+1 حر دفاعي لترسيخ الرقابة الفردية وتغطية المدافع الزائد.', en: '8v8 +1 spare sweeper game mastering man-orientation and +1 cover.' },
      { ar: 'تدريب دورات الخط الجانبي عالية الكثافة لظهيري الجناح و#8.', en: 'High-intensity touchline cycle drill for wing-backs and #8s.' },
    ],
    slotOverrides: {
      cb2: { behaviorProfile: { ar: 'المدافع الزائد (+1 Spare Sweeper CB)', en: '+1 Spare Sweeping Center Back (CB2)' } },
      rwb: { behaviorProfile: { ar: 'ظهير جناح عمودي لا يتوقف (مراقب فردي ومقتحم طرف)', en: 'Non-Stop Vertical Wing-Back & Man-Marker (RWB)' } },
      cdm: { behaviorProfile: { ar: 'مراقب صانع لعب الخصم (#10 Shadow Marker)', en: 'Opponent-#10 Shadow Pivot (CDM)' } },
    },
  },

  // 26. 11v11 | 3-5-2 | Ancelotti (2nd distinct identity on SAME 3-5-2!)
  {
    id: 'id_11v11_352_ancelotti',
    formatId: '11v11',
    formationId: '3-5-2',
    coachId: 'ancelotti',
    motionStyle: 'adaptive_midfield_control',
    name: { ar: '3-5-2 توازن الوسط والمرونة العلاقية', en: '3-5-2 Midfield Mastery & Adaptive Balance' },
    philosophyLabel: { ar: 'أنشيلوتي 11v11 — وسط مثقف متوازن، ثنائي هجوم متفاهم، وإدارة هادئة', en: '11v11 Ancelotti — Balanced Midfield Trio, Fluid Twin Strikers & Composure' },
    context: { ar: 'نفس تشكيلة 3-5-2 لكن بهدوء ومرونة أنشيلوتي: سيطرة ناضجة في خط الوسط وتكيّف ذكي مع مجريات المباراة.', en: 'Same 3-5-2 reshaped with Ancelotti’s calm adaptability, midfield control, and relational twin strikers.' },
    objective: { ar: 'امتلاك وسط الملعب بثلاثي متكامل، صنع تفوق علاقي حول الكرة، والتحكم الهادئ بإيقاع المباراة.', en: 'Control midfield with a balanced trio, create ball-side relational overloads, and master match tempo.' },
    traits: { ar: 'ارتكاز هادئ مثقف، ثنائي #8 متكامل (مبدع + متوازن)، ومهاجمان بتفاهم عالٍ.', en: 'Composed regista pivot, balanced #8 pair, and telepathic twin strikers.' },
    inPos: {
      start: { ar: 'ثلاثي دفاعي هادئ يبني اللعب بسلاسة نحو الارتكاز وثلاثي وسط يتحكم بإيقاع اللعب.', en: 'Calm back three circulating smoothly through the deep playmaker and balanced midfield.' },
      build: { ar: 'بناء مرن: تدوير قصير هادئ ضد الكتل المتوسطة أو كرة قطرية متقنة نحو ظهيري الجناح.', en: 'Adaptive build-up: patient short circulation or crisp diagonal switches to wing-backs.' },
      combos: { ar: 'تجمعات علاقية مرنة على جهة الكرة بين #8 وظهير الجناح والمهاجم القريب.', en: 'Ball-side relational triangles among #8, wing-back, and near striker.' },
      width: { ar: 'توازن راقٍ بين عرض ظهيري الجناح وحرية ميل المهاجمين لأنصاف المساحات.', en: 'Refined balance between wing-back width and twin strikers drifting into half-spaces.' },
      angles: { ar: 'مساحات تمرير مريحة تضع اللاعب الأكثر إبداعاً مواجهاً للمرمى.', en: 'Comfortable passing geometry placing the most creative midfielder facing goal.' },
      rotations: { ar: 'تحول سلس إلى 4-4-2 أو 3-4-1-2 أثناء المباراة حسب مواقع ضعف الخصم.', en: 'Seamless in-game morphs into 4-4-2 or 3-4-1-2 targeting opponent weaknesses.' },
      progression: { ar: 'تغيير مفاجئ في الإيقاع: تهدئة للوسط ثم تمريرة بينية حريرية للمهاجمين.', en: 'Sudden gear-changes: calm midfield control followed by a silk through-ball.' },
      finishing: { ar: 'تناغم ثنائي الهجوم داخل الصندوق مع وصول متأخر من لاعب #8 الحر.', en: 'Twin-striker box chemistry backed by a late-arriving #8.' },
    },
    outPos: {
      shape: { ar: 'تحول هادئ ومنضبط إلى 5-3-2 أو 4-4-2 مائلة تغلق العمق وتترك العرض غير المؤذي.', en: 'Composed shift to 5-3-2 or hybrid 4-4-2 sealing the middle cleanly.' },
      compact: { ar: 'مسافات وسطى متزنة تحمي الصندوق وتحتفظ بطاقة المهاجمين للتحول.', en: 'Energy-smart mid-block protecting the box while keeping twin strikers fresh.' },
      press: { ar: 'ضغط انتقائي هادئ في الثلث الأوسط دون استنزاف غير ضروري.', en: 'Measured selective pressing in midfield without reckless energy burn.' },
      cover: { ar: 'ثلاثي الدفاع وCDM يؤمنون الصندوق بهدوء وخبرة عالية.', en: 'Back three plus CDM protect the penalty box with composed authority.' },
      marking: { ar: 'دفاع مناطقي متزن يحمي العمق ويمنع التمريرات البينية القاتلة.', en: 'Balanced zonal structure shutting central through-balls.' },
      triggers: { ar: 'دخول الكرة لمنطقة الوسط أو تمريرة مترددة نحو الخط الجانبي.', en: 'Ball entering central midfield or hesitant wide pass.' },
      recovery: { ar: 'عودة منظمة هادئة لظهيري الجناح دون أي فوضى دفاعية.', en: 'Calm, structured wing-back recovery with zero defensive panic.' },
    },
    trans: {
      onLoss: { ar: 'تأخير ذكي في الوسط وعودة منظمة لهيكل 5-3-2 المحكم.', en: 'Intelligent midfield delay and smooth reset into a tight 5-3-2.' },
      counterpress: { ar: 'ضغط فوري فقط حين نملك التفوق العددي حول الكرة.', en: 'Counterpress only with local superiority; otherwise protect space.' },
      onWin: { ar: 'قراءة ذكية للموقف: تحول خاطف للثنائي الأمامي أو تدوير هادئ يمتص الخصم.', en: 'Smart live read: quick break to twin strikers or calm circulation.' },
      runs: { ar: 'انطلاقات متكاملة بين المهاجمين (واحد للعمق والآخر للربط القطري).', en: 'Complementary twin-striker runs (one attacking depth, one linking).' },
      support: { ar: 'ثلاثي الدفاع والارتكاز يضمنون استقراراً كاملاً خلف كل هجمة.', en: 'Back three and regista ensure complete rear stability.' },
      decision: { ar: 'إدارة المباراة والنتيجة هي البوصلة في كل قرار.', en: 'Match state and scoreboard guide every single tactical decision.' },
    },
    strengths: [
      { ar: 'أعلى درجة مرونة وتوازن لإدارة المباريات الكبرى دون استنزاف', en: 'Supreme balance and poise for winning high-stakes matches without burnout' },
      { ar: 'سيطرة ناضجة في خط الوسط مع شراكة هجومية مزدوجة خطيرة', en: 'Mature midfield control paired with a lethal twin-striker partnership' },
    ],
    weaknesses: [
      { ar: 'قد يمنح الخصم وقتاً للبناء في ملعبه إذا لم تُفعّل إشارات الضغط الأوسط', en: 'Can allow comfortable opponent rear build-up if mid-block triggers stay passive' },
      { ar: 'يعتمد على ذكاء اللاعبين في قراءة لحظة تغيير الإيقاع', en: 'Relies on player maturity to sense tempo-change moments' },
    ],
    exploits: { ar: 'يضغط الخصم بإيقاع عالٍ جداً على الارتكاز لعزل ثلاثي الوسط.', en: 'Opponents press our regista intensely to choke midfield circulation.' },
    solutions: { ar: 'هبوط أحد المهاجمين أو #8 كمخرج ثانٍ مع لعب كرات قطرية هادئة للظهير العكسي.', en: 'Drop one striker or #8 as a secondary outlet and switch calmly to the far wing-back.' },
    leading: { ar: 'قمة براعة أنشيلوتي: تهدئة اللعب في الوسط، قفل الـ 5-3-2، وإهدار طاقة الخصم.', en: 'Classic Ancelotti lock-down: calm midfield circulation and airtight 5-3-2.' },
    trailing: { ar: 'دفع #8 المبدع خلف المهاجمين (3-4-1-2) وتحرير ظهيري الجناح للعرضيات.', en: 'Push the creative #8 into #10 (3-4-1-2) and unleash both wing-backs.' },
    vsStronger: { ar: 'امتصاص ثورتهم بكتلة 5-3-2 هادئة ثم حسم اللقاء بذكاء التحولات.', en: 'Soak up their storm in a calm 5-3-2 and strike clinically on breaks.' },
    coachingPoints: [
      { ar: '«الهدوء تحت الضغط هو نصف الفوز — تحكّم بالإيقاع ولا تنجرّ للفوضى»', en: '“Calm under pressure is half the win — own tempo, refuse chaos.”' },
      { ar: 'ثلاثي الوسط يكمل بعضه: صانع عميق، قاطع متزن، ومتسلل للصندوق', en: 'Midfield trio complements itself: regista, balancer, and box runner.' },
    ],
    mustUnderstand: { ar: 'التوازن بين الدفاع والهجوم يسمح لك بالتفوق في الشوط الثاني حين يتعب الخصم.', en: 'Balanced energy management wins the second half when opponents fade.' },
    captain: { ar: 'يدير الهدوء والإيقاع: «تنفّسوا ودوّروا!»، «سرّع الآن!» و«أغلق 5-3-2!»', en: 'Guides poise: “Breathe and circulate!”, “Accelerate now!”, “Lock 5-3-2!”' },
    errors: [
      { ar: 'الاندفاع غير المبرر حين يكون الفريق متقدماً بالنتيجة', en: 'Needless over-commitment while already protecting a lead' },
      { ar: 'ابتعاد المهاجمين عن بعضهما وفقدان الترابط العلاقي', en: 'Twin strikers drifting too far apart and losing relational link-up' },
    ],
    correction: { ar: 'حافظ على مسافة ربط لا تزيد عن 15 متراً بين المهاجمين في الهجمة المنظمة.', en: 'Keep both strikers within a 15m link-up radius during organized attacks.' },
    exercises: [
      { ar: 'مباراة سيناريوهات 11v11 مصغّرة لإدارة التقدم والتأخر وتغيير الإيقاع.', en: 'Scenario match drill managing lead protection, chasing, and tempo shifts.' },
      { ar: 'تدريب التجمعات العلاقية على الطرف وتغيير اللعب نحو الظهير العكسي.', en: 'Ball-side relational overload drill ending in far wing-back switches.' },
    ],
    slotOverrides: {
      cdm: { behaviorProfile: { ar: 'الريجيستا الهادئ وميزان الإيقاع (Regista)', en: 'Composed Tempo-Setting Regista (CDM)' } },
      cm1: { behaviorProfile: { ar: 'وسط علاقي مرن ومقتحم متأخر للصندوق', en: 'Relational #8 & Late Box Arriver (RCM)' } },
      st2: { behaviorProfile: { ar: 'مهاجم رابط متكيّف يميل لنصف المساحة الأيسر', en: 'Adaptive Drifting Link Striker (LS)' } },
    },
  },

  // 27. 11v11 | 4-4-2 | Simeone
  {
    id: 'id_11v11_442_simeone',
    formatId: '11v11',
    formationId: '4-4-2',
    coachId: 'simeone',
    motionStyle: 'compact_block_counter',
    name: { ar: '4-4-2 الخطّان الحديديان والمرتدة الثنائية', en: '4-4-2 Iron Compact Banks & Twin Counter' },
    philosophyLabel: { ar: 'سيميوني 11v11 — 4-4-2 مغلقة للعمق، مضاعفة الأطراف، ومرتدة فتاكة', en: '11v11 Simeone — Airtight 4-4-2 Banks, Wide Traps & Lethal Counters' },
    context: { ar: 'النسخة الأيقونية لـ 4-4-2 الدفاعية المنضبطة التي تحوّل منطقة الجزاء لقلعة وتضرب بثنائي هجوم متكامل.', en: 'The iconic disciplined 4-4-2 fortress shutting central lanes and striking with a fierce front two.' },
    objective: { ar: 'إغلاق العمق تماماً بخطين ضيقين من 4 لاعبين، دفع الخصم للأطراف، والانفجار بمرتدات منظمة عبر ثنائي الهجوم.', en: 'Seal central lanes with two tight banks of four, funnel wide, and counter relentlessly via twin strikers.' },
    traits: { ar: 'روح قتالية جماعية، أجنحة وسط منضبطة (Interior Wingers)، وثنائي هجوم متكامل (محطة + سريع).', en: 'Collective warrior mentality, disciplined wide mids, and a complementary strike pair.' },
    inPos: {
      start: { ar: 'بنية صلبة تتحول عند الهجوم عبر انضمام RM/LM للداخل وفتح ممر عرضي للظهير القريب.', en: 'Solid base morphing as RM/LM tuck into half-spaces to launch overlapping fullbacks.' },
      build: { ar: 'خروج عملي سريع دون مخاطرة؛ كرات مباشرة نحو المهاجم المحطة أو الطرف المفتوح.', en: 'Risk-free direct progression into the target striker or open wide channel.' },
      combos: { ar: 'إسناد المهاجم المحطة (ST1) للمهاجم السريع (ST2) أو الجناح القادم من الخلف.', en: 'Target striker layoffs releasing the pacey partner or surging wide midfielder.' },
      width: { ar: 'توازن صارم: ظهير واحد فقط يتقدّم على جهة الكرة والآخر يؤمّن الخلف مع قلبي الدفاع.', en: 'Strict balance: only ball-side fullback overlaps while far fullback tucks into a back 3.' },
      angles: { ar: 'خطوط تمرير عمودية سريعة تضمن وصول الكرة للمهاجمين خلال 3 ثوانٍ.', en: 'Direct vertical angles reaching the strike pair within 3 seconds.' },
      rotations: { ar: 'تبديل هجومي منضبط بين ثنائي الهجوم (واحد يهبط للمحطة والآخر يشقّ العمق).', en: 'Disciplined twin-striker alternation (one checks short, one attacks depth).' },
      progression: { ar: 'مرتدات منظمة بـ 3–4 تمريرات حادة تقودها الأطراف وثنائي الهجوم.', en: 'Rehearsed 3–4 pass counters driven by wide midfielders and twin strikers.' },
      finishing: { ar: 'فعالية فتاكة داخل الصندوق مع تفوق كاسح في الركلات الثابتة والركنيات.', en: 'Ruthless box finishing backed by dominant set-piece execution.' },
    },
    outPos: {
      shape: { ar: 'خطّان متلاحمان من 4 لاعبين (4-4) أمامهما ثنائي الهجوم لغلق ارتكاز الخصم.', en: 'Two airtight banks of four shielded by twin strikers screening opponent pivots.' },
      compact: { ar: 'أضيق مسافة عرضية وطولية (22م طولاً × 32م عرضاً) — العمق محظور تماماً.', en: 'Ultra-compact 22m×32m shell — central penetration strictly forbidden.' },
      press: { ar: 'دفع الخصم نحو الخط الجانبي ثم مضاعفة الرقابة (ظهير + جناح + محور قريب).', en: 'Funnel wide then spring a fierce 3-man touchline cage (FB + wide mid + CM).' },
      cover: { ar: 'ترحيل جماعي منضبط يبقي الجناح العكسي داخل نصف المساحة لتغطية العمق.', en: 'Disciplined lateral shift bringing the far wide mid into the half-space.' },
      marking: { ar: 'سيطرة شرسة على الكرات العرضية داخل الصندوق وإغلاق تام لخطوط التسديد.', en: 'Dominant box defending against crosses and airtight shot-blocking.' },
      triggers: { ar: 'تمريرة للخط الجانبي أو لمسة ضعيفة أمام خط الوسط.', en: 'Sideline pass or heavy touch in front of our midfield bank.' },
      recovery: { ar: '10 لاعبين خلف الكرة خلال 4 ثوانٍ بلا أي استثناء.', en: 'All 10 outfielders goal-side within 4 seconds — zero exceptions.' },
    },
    trans: {
      onLoss: { ar: 'انضباط فوري: إغلاق العمق والعودة لخطّي 4-4 خلال 3 ثوانٍ.', en: 'Instant discipline: lock central lanes and reform both banks in 3 seconds.' },
      counterpress: { ar: 'تأخير شرس من ثنائي الهجوم وأقرب وسط لإبطال التحول السريع للخصم.', en: 'Fierce delay from strikers and near mid killing opponent momentum.' },
      onWin: { ar: 'انطلاق مرتد حاسم عبر ثنائي الهجوم وجناح الجهة المفتوحة.', en: 'Explosive counter launched via twin strikers and weak-side midfielder.' },
      runs: { ar: 'انطلاقة متوازية لثنائي الهجوم (واحد يثبت، واحد يضرب ظهر الدفاع).', en: 'Paired striker runs (one holds/spins, one sprints in behind).' },
      support: { ar: 'بقاء 4 مدافعين وأحد المحورين كحاجز أمان ضد أي ارتداد.', en: 'Four defenders plus one CM permanently guard against re-counters.' },
      decision: { ar: 'أقصر طريق للمرمى بأعلى انضباط — لا مجازفة غير محسوبة.', en: 'Shortest path to goal with maximum discipline — zero careless risk.' },
    },
    strengths: [
      { ar: 'الحصن الدفاعي الأقوى في 11v11 ضد فرق الاستحواذ والمهارات الفردية', en: '11v11’s toughest defensive fortress against elite possession teams' },
      { ar: 'تهديد دائم بثنائي هجوم يرهق قلبي دفاع الخصم في كل مرتدة', en: 'Constant twin-striker threat punishing opposing CBs on every break' },
    ],
    weaknesses: [
      { ar: 'الحاجة لتركيز بدني وذهني متواصل في مواجهة حصار طويل', en: 'Requires relentless mental/physical focus during long defensive spells' },
      { ar: 'فقدان الكرة سريعاً قد يضع خط الدفاع تحت ضغط متكرر', en: 'Hasty giveaways can invite wave after wave of opponent pressure' },
    ],
    exploits: { ar: 'يحاول الخصم خلق تفوق 3 ضد 2 في وسط الملعب وإرسال كرات قطرية خلف الظهير العكسي.', en: 'Opponents overload midfield 3v2 and hit diagonal switches behind our far fullback.' },
    solutions: { ar: 'انضمام الجناحين للداخل لموازنة الوسط (4 ضد 3) وسرعة ترحيل الكتلة كاملة.', en: 'Tuck both wide mids inside to neutralize 3v2s and shift the whole block early.' },
    leading: { ar: 'ذروة فعالية 4-4-2: إغلاق كامل لكل متر وقتل المباراة بالانضباط.', en: 'Peak 4-4-2 mastery: lock every meter and close out the win clinically.' },
    trailing: { ar: 'رفع الكتلة 15 متراً، دفع الأجنحة للأمام، وإغراق الصندوق بالعرضيات والكرات الثابتة.', en: 'Push the block 15m higher, advance wide mids, and load crosses & set pieces.' },
    vsStronger: { ar: 'أقوى سلاح تكتيكي في التاريخ لمقارعة وهزيمة الخصوم الأقوى فنياً.', en: 'Football’s premier blueprint for frustrating and toppling stronger sides.' },
    coachingPoints: [
      { ar: '«الخطّان 4+4 يتحركان كجدار واحد — ممنوع تمريرة واحدة بين الخطين!»', en: '“Both banks of 4 move as one brick wall — zero passes between lines!”' },
      { ar: 'جناحا الوسط هما مفتاح إغلاق أنصاف المساحات ومضاعفة الطرف', en: 'RM and LM are the key to sealing half-spaces and trapping flanks.' },
    ],
    mustUnderstand: { ar: 'المعاناة الجماعية بانضباط هي ما تصنع لحظة المرتدة القاتلة.', en: 'Collective disciplined suffering is what earns the knockout counter.' },
    captain: { ar: 'يقود الروح والكتلة: «خطّين مضغوطين!»، «اطلعوا على العرضية!» و«مرتدة معاً!»', en: 'Drives spirit: “Two tight lines!”, “Attack the cross!”, “Counter together!”' },
    errors: [
      { ar: 'ابتعاد خط الوسط عن خط الدفاع أكثر من 12 متراً', en: 'Midfield bank drifting more than 12m away from the back four' },
      { ar: 'بقاء الجناحين واسعين وفتح ثغرة نصف المساحة', en: 'RM/LM standing too wide and exposing the half-spaces' },
    ],
    correction: { ar: 'درّب الـ 8 لاعبين على التحرك المربوط بمسافة لا تتجاوز 10 أمتار بين الخطين.', en: 'Drill both banks of 4 keeping under 10m vertical separation at all times.' },
    exercises: [
      { ar: 'تدريب 8 ضد 10 دفاعي: إغلاق العمق لـ 5 دقائق مع مرتدة فورية عند كل افتكاك.', en: '8v10 siege defence drill sealing the center for 5 mins with instant counters.' },
      { ar: 'كمين الخط الجانبي الثلاثي (ظهير + جناح + محور) وإنهاء ثنائي الهجوم.', en: '3-man sideline trap drill launching twin-striker finishes.' },
    ],
    slotOverrides: {
      rm: { behaviorProfile: { ar: 'جناح وسط داخلي منضبط (يغلق نصف المساحة ويضاعف الطرف)', en: 'Disciplined Interior Wide Midfielder (RM)' } },
      lm: { behaviorProfile: { ar: 'جناح وسط قتالي ومُشعل المرتدة العكسية', en: 'Combative Counter-Trigger Wide Mid (LM)' } },
      st1: { behaviorProfile: { ar: 'مهاجم محطة قتالي وقائد أول خط إغلاق', en: 'Combative Target Striker & Pivot Screener (RS)' } },
    },
  },

  // 28. 11v11 | 4-4-2 | Sacchi (2nd distinct identity on SAME 4-4-2 — high zonal press vs Simeone low block!)
  {
    id: 'id_11v11_442_sacchi',
    formatId: '11v11',
    formationId: '4-4-2',
    coachId: 'sacchi',
    motionStyle: 'zonal_compact_slide',
    name: { ar: '4-4-2 الضغط المناطقي العالي وتقارب الـ 25 متراً', en: '4-4-2 High Zonal Press & 25-Meter Compression' },
    philosophyLabel: { ar: 'ساكي 11v11 — نفس الـ 4-4-2 لكن بضغط مناطقي عالٍ ومصيدة تسلل متزامنة', en: '11v11 Sacchi — Same 4-4-2 Transformed into High Zonal Compression' },
    context: { ar: 'نفس تشكيلة 4-4-2 لكن بنقيض سيميوني: كتلة متقدمة عالية لا تتجاوز 25 متراً من الدفاع للهجوم ومصيدة تسلل حادة.', en: 'Same 4-4-2, radical contrast to Simeone: an ultra-high 25m zonal unit with synchronized offside pressing.' },
    objective: { ar: 'ضغط الملعب بالكامل في 25 متراً بين خط الدفاع العالي وثنائي الهجوم، وترحيل مناطقي متزامن يخنق الخصم.', en: 'Compress the entire team into a 25m high zonal block sliding in total synchronization.' },
    traits: { ar: 'تزامن جماعي استثنائي، ذكاء مناطقي، لياقة عالية، وقائد دفاع يضبط مصيدة التسلل.', en: 'Collective synchronization, zonal IQ, high fitness, and an authoritative offside-line leader.' },
    inPos: {
      start: { ar: 'خطوط متقاربة تتحرك ككتلة واحدة متناغمة تصعد بالكرة من الدفاع للهجوم بسلاسة.', en: 'Compact synchronized lines advancing as one cohesive unit with the ball.' },
      build: { ar: 'بناء قصير ومتوسط منظّم يبقي الفريق بأكمله قريباً لجمع كل كرة ثانية.', en: 'Organized short/medium build-up keeping all lines close to win second balls.' },
      combos: { ar: 'مثلثات متقاربة بين الظهير والجناح ولاعب الوسط تفتح تمريرات بينية لثنائي الهجوم.', en: 'Tight fullback–winger–CM triangles threading balls into the twin strikers.' },
      width: { ar: 'توازن متقن بين عرض الأجنحة وصعود أحد الظهيرين بالتزامن مع الكتلة.', en: 'Measured balance between wide mids and synchronized fullback support.' },
      angles: { ar: 'قصر المسافات يضمن 3 خيارات تمرير قريبة في كل منطقة.', en: 'Short inter-line distances guarantee 3 nearby passing options everywhere.' },
      rotations: { ar: 'صعود جماعي منضبط يبقي المسافة بين آخر مدافع والمهاجم أقل من 25 متراً.', en: 'Collective forward wave keeping CB-to-ST distance under 25 meters.' },
      progression: { ar: 'زحف جماعي منظم يدفع الخصم داخل منطقته ويحاصره بالاستحواذ والضغط.', en: 'Cohesive collective advance pinning opponents inside their own third.' },
      finishing: { ar: 'ثنائي الهجوم يستغلان التمريرات البينية القريبة مع دعم فوري من الوسط.', en: 'Twin strikers finishing crisp slipped passes backed by midfield waves.' },
    },
    outPos: {
      shape: { ar: '4-4-2 عالية ومضغوطة جداً (25 متراً فقط من خط الدفاع لخط الهجوم).', en: 'Ultra-compact high 4-4-2 (strictly 25m from back line to strikers).' },
      compact: { ar: 'أقصر مسافة جماعية ممكنة طولياً وعرضياً لإلغاء كل المساحات بين الخطوط.', en: 'Minimum vertical and horizontal spacing erasing every gap between lines.' },
      press: { ar: 'ضغط مناطقي عالٍ ومتزامن يخنق الكرة فور دخولها الثلث الأوسط أو الأطراف.', en: 'High synchronized zonal press choking the ball in middle and wide traps.' },
      cover: { ar: 'ترحيل جماعي كامل للكتلة نحو جهة الكرة مع تغطية قطرية خلف كل ضاغط.', en: 'Full-unit lateral slide toward the ball with diagonal cover behind pressers.' },
      marking: { ar: 'المرجع هو الكرة والمساحة والزميل + مصيدة تسلل متزامنة عالية الدقة.', en: 'Ball, space, and teammate references + razor-sharp synchronized offside trap.' },
      triggers: { ar: 'أي تمريرة عرضية أو خلفية للخصم = قفز جماعي للكتلة بأكملها للأمام.', en: 'Any opponent square or backward pass = entire 10-man block steps forward.' },
      recovery: { ar: 'تراجع جماعي متوازن يحافظ على الترابط الصارم للخطوط الثلاثة.', en: 'Balanced unit drop preserving exact spacing across all three lines.' },
    },
    trans: {
      onLoss: { ar: 'بما أن المسافة 25 متراً فقط، ينقضّ الفريق تلقائياً بشبكة مناطقية خانقة.', en: 'With only 25m separation, the team instantly wraps the ball in a zonal net.' },
      counterpress: { ar: 'ضغط جماعي متزامن يمنع الخصم من التنفس أو التمرير للخلف.', en: 'Synchronized zonal counterpress suffocating every escape angle.' },
      onWin: { ar: 'تقدّم فوري مترابط يضرب دفاع الخصم قبل أن يعيد توازنه.', en: 'Immediate cohesive forward surge striking unsettled defenses.' },
      runs: { ar: 'ركضات متزامنة من ثنائي الهجوم والجناح العكسي على خط التسلل.', en: 'Synchronized sprints from twin strikers and far wide mid.' },
      support: { ar: 'صعود خط الدفاع فوراً لتقليص الملعب وتأمين الكرة الثانية.', en: 'Back four steps up immediately to shrink space and harvest second balls.' },
      decision: { ar: 'تحرّك دائماً بوصفك جزءاً من شبكة واحدة لا كلاعب منفرد.', en: 'Always move as one connected node in the collective zonal net.' },
    },
    strengths: [
      { ar: 'أرقى مستوى تنظيم جماعي في 11v11 يخنق الخصم في نصف ملعبه', en: 'Pinnacle 11v11 collective organization choking opponents in their own half' },
      { ar: 'ترابط الخطوط يضمن التفوق في كل كرة ثانية واستعادة سريعة جداً', en: 'Tight line compression guarantees second-ball dominance and rapid steals' },
    ],
    weaknesses: [
      { ar: 'يتطلب تدريباً جماعياً مكثفاً لإتقان مصيدة التسلل والترحيل المتزامن', en: 'Requires intense collective drilling to perfect offside and lateral sync' },
      { ar: 'خطر الكرات الساقطة الدقيقة خلف الخط العالي إن غاب الضغط على الممرّر', en: 'Exposed to accurate lofted passes if the passer gets unpressured time' },
    ],
    exploits: { ar: 'يعتمد الخصم على كرات طويلة سريعة خلف خط التسلل العالي نحو أجنحة سريعة.', en: 'Opponents launch direct long passes behind our high line to pacey runners.' },
    solutions: { ar: 'تقدّم الحارس كقشّاش + التزام ثنائي الهجوم بحرمان قلبي الدفاع من الوقت والراحة.', en: 'Proactive sweeper-GK + twin strikers denying opposing CBs calm time to pass.' },
    leading: { ar: 'إزاحة كتلة الـ 25 متراً للخلف قليلاً نحو منتصف الملعب دون كسر الترابط.', en: 'Slide the entire 25m unit slightly deeper to midfield without losing compactness.' },
    trailing: { ar: 'دفع كتلة الـ 25 متراً لأقصى ارتفاع عند منطقة الخصم لخنقهم بالكامل.', en: 'Push the 25m block right up to the opponent box to suffocate exits.' },
    vsStronger: { ar: 'التنظيم المناطقي الفائق يلغي فوارق المهارة الفردية ويجعلهم يختنقون.', en: 'Superior zonal synchronization neutralizes talent gaps by erasing space.' },
    coachingPoints: [
      { ar: '«25 متراً فقط من آخر مدافع لأول مهاجم — تحركوا ككتلة واحدة!»', en: '“Strictly 25 meters from last CB to first striker — move as one organism!”' },
      { ar: 'المرجع الأول هو الكرة ثم المساحة ثم الزميل', en: 'Reference order: ball first, space second, teammate third.' },
    ],
    mustUnderstand: { ar: 'قوة 4-4-2 ساكي في الارتفاع والتزامن — عكس الدفاع المنخفض تماماً.', en: 'Sacchi’s 4-4-2 power lies in height and synchronization — the exact opposite of a low block.' },
    captain: { ar: 'يقود الإيقاع الجماعي: «اطلع خط واحد!»، «ارحل يمين معاً!» و«اضغط الكرة!»', en: 'Conducts the block: “Step up together!”, “Slide right as one!”, “Press the ball!”' },
    errors: [
      { ar: 'تمدد الفريق لـ 45 متراً ببقاء الدفاع منخفضاً بينما يضغط المهاجمان', en: 'Team stretching to 45m when strikers press but the back four sits deep' },
      { ar: 'مطاردة فردية لخصم واحد تكسر الخطوط المتوازية', en: 'Individual chasing that breaks the parallel zonal lines' },
    ],
    correction: { ar: 'مارس تمرين «الكتلة الشبحية» (10 لاعبين بلا كرة يتحركون مع حركة كرة المدرب).', en: 'Run 10-man shadow-play shifting drills moving strictly to the coach’s ball.' },
    exercises: [
      { ar: 'تدريب «الـ 25 متراً» بعلامات جانبية تمنع تباعد خط الدفاع عن المهاجمين.', en: '“25-meter corridor” sideline-cone drill enforcing maximum team length.' },
      { ar: 'لعبة 10 ضد 10 بتقييم جماعي لسرعة الترحيل الجانبي ومصيدة التسلل.', en: '10v10 match grading synchronized lateral slides and offside traps.' },
    ],
    slotOverrides: {
      cb1: { behaviorProfile: { ar: 'قائد مصيدة التسلل وميزان الـ 25 متراً', en: 'Offside-Line & 25m-Block Commander (RCB)' } },
      cm1: { behaviorProfile: { ar: 'قائد الترحيل المناطقي في الوسط والضغط المتزامن', en: 'Synchronized Zonal Midfield Conductor (RCM)' } },
      st2: { behaviorProfile: { ar: 'قائد الضغط المناطقي الأمامي وقاطع خط البناء', en: 'High Zonal Pressing Forward (LS)' } },
    },
  },
];

export const FULL_PITCH_IDENTITIES: TacticalIdentity[] = SEEDS_11V11.map(create11v11Identity);
