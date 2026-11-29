/**
 * MAYDAN 6V6 — SMALL-SIDED TACTICAL IDENTITIES (6v6 & 7v7)
 *
 * 18 format-specific Tactical Identities tailored strictly to 6v6 (tight pitch, no offside,
 * continuous rotations & fluid cover) and 7v7 (wider flanks, support triangles, no offside).
 * Multiple identities share the SAME formation to prove Formation ≠ Tactical Identity.
 */

import { type CoachId, type LocalizedText } from './tacticsCoachCatalog';
import {
  buildIdentitySlotInstructions,
  type CoreTacticalFormatId,
  type IdentityMotionStyle,
  type IdentityPlayerSlotInstruction,
  type TacticalIdentity,
} from './tacticsIdentityTypes';

type SlotOverrideMap = Partial<Record<string, Partial<IdentityPlayerSlotInstruction>>>;

interface SmallSidedSeed {
  id: string;
  formatId: CoreTacticalFormatId;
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

function createIdentity(s: SmallSidedSeed): TacticalIdentity {
  return {
    identityId: s.id,
    formatId: s.formatId,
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
    playerRoleInstructions: buildIdentitySlotInstructions(s.formatId, s.formationId, s.motionStyle, s.slotOverrides),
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

const SEEDS_6V6: SmallSidedSeed[] = [
  // 1. 6v6 | 2-2-1 | Cruyff
  {
    id: 'id_6v6_221_cruyff',
    formatId: '6v6',
    formationId: '2-2-1',
    coachId: 'cruyff',
    motionStyle: 'total_rotation',
    name: { ar: '2-2-1 ماسة التدوير الشامل', en: '2-2-1 Total Rotation Diamond' },
    philosophyLabel: { ar: 'الكرة الشاملة السداسية — تبادل مستمر وتوسيع ذكي', en: '6v6 Total Football — Continuous Rotations & Space Creation' },
    context: { ar: 'مباريات 6v6 التنافسية ضد فرق تعتمد الرقابة الفردية اللصيقة في ملعب ضيق بدون تسلل.', en: 'Competitive 6v6 matches against man-marking opponents on tight no-offside pitches.' },
    objective: { ar: 'تفكيك الرقابة الفردية بتدوير متبادل للمراكز وفتح زوايا تمرير مستمرة.', en: 'Dismantle man-marking through synchronized positional swaps and non-stop passing triangles.' },
    traits: { ar: 'لاعبون أذكياء في الاستلام تحت الضغط، يجيدون اللعب بلمستين والتغطية المتبادلة.', en: 'Press-resistant players comfortable with two-touch play and mutual cover.' },
    inPos: {
      start: { ar: 'تتوسّع 2-2-1 لتصبح ماسة مرنة مع تقدّم الحارس كخيار إضافي (+1) خلف المدافعين.', en: '2-2-1 opens into a fluid diamond as the GK steps up as a +1 build-up outlet.' },
      build: { ar: 'بناء أرضي قصير بين GK وRB/LB لاستدراج أول مهاجم ثم كسر الضغط قطرياً.', en: 'Short grounded build-up among GK, RB, and LB to bait the first presser and break diagonally.' },
      combos: { ar: 'تمريرات مثلثية متواصلة (مدافع ← وسط ← مهاجم هابط ← وسط منطلق).', en: 'Continuous triangles (defender → mid → dropping striker → surging midfielder).' },
      width: { ar: 'أقصى عرض ممكن عبر RM وLM بينما يتحرّك ST عمقاً لشدّ آخر مدافع بدون قيود تسلل.', en: 'Maximum width from RM/LM while ST pins deep to stretch the pitch with no offside limit.' },
      angles: { ar: 'لا يقف لاعبان على نفس الخط العمودي؛ دائماً خيار أمامي وخيار قطري وخيار إرجاع.', en: 'Never two players on one vertical line; always forward, diagonal, and reset angles.' },
      rotations: { ar: 'عندما يصعد RB للوسط، يهبط RM أو LM فوراً لتأمين الخلف ويكمل الدوران.', en: 'When RB steps into midfield, RM/LM immediately rotates back to secure rear balance.' },
      progression: { ar: 'تبادل مراكز متزامن يربك مراقبة الخصم ويحرر وسطنا على قوس المرمى.', en: 'Synchronized rotations scramble markers and free a runner at the top of the box.' },
      finishing: { ar: 'عرضية أرضية سريعة للقائم البعيد أو تسديدة مباشرة بعد «خذ وهات» أمام المرمى.', en: 'Low far-post cutbacks or one-touch shots off quick give-and-go wall passes.' },
    },
    outPos: {
      shape: { ar: 'انكماش فوري من الانتشار العريض إلى مربع دفاعي ضيق أمام المنطقة.', en: 'Instant contraction from wide diamond into a tight central 2-2-1 box.' },
      compact: { ar: 'مسافة لا تتجاوز 7 أمتار بين ثنائي الدفاع وثنائي الوسط لغلق العمق.', en: 'Under 7m vertical gap between defensive and midfield pairs to seal central lanes.' },
      press: { ar: 'ضغط موجّه نحو الخط الجانبي بقيادة ST وإغلاق ممر العودة للعمق.', en: 'Touchline-oriented press led by ST while sealing back-passes into the center.' },
      cover: { ar: 'كل لاعب يضغط يغطيه أقرب زميل بزاوية قطرية خلفية مباشرة.', en: 'Every presser is immediately backed by a diagonal cover shadow behind.' },
      marking: { ar: 'تبديل فوري للمراقبة عند التقاطعات مع أولوية حماية المرمى في العمق.', en: 'Instant switch-off on opponent crossings while prioritizing central goal protection.' },
      triggers: { ar: 'تمريرة للطرف أو استلام بظهر المرمى يطلق ضغطاً ثلاثياً فورياً.', en: 'Wide pass or back-to-goal reception triggers an immediate 3-man squeeze.' },
      recovery: { ar: 'الأقرب للكرة يبطئ الهجمة وباقي اللاعبين يركضون بأقصى سرعة نحو خط المرمى.', en: 'Nearest player delays the carrier while everyone sprints goal-side.' },
    },
    trans: {
      onLoss: { ar: 'تضييق فوري للمساحة حول الكرة خلال 3 ثوانٍ لمنع التمريرة الطولية السهلة.', en: 'Shrink space around the ball within 3 seconds to prevent an easy long exit.' },
      counterpress: { ar: 'ضغط متوازن يغلق زاوية التمرير قبل الاندفاع الأعمى على الأقدام.', en: 'Balanced counterpress blocking passing lanes first rather than lunging recklessly.' },
      onWin: { ar: 'توسيع فوري للملعب خلال ثانيتين عبر فتح الأطراف وتحرير المثلث الأول.', en: 'Expand pitch width within 2 seconds by sprinting wide and opening the first triangle.' },
      runs: { ar: 'ركضة قطرية من الطرف العكسي نحو القائم البعيد مستغلةً عدم وجود تسلل.', en: 'Diagonal far-side sprint toward the back post exploiting no-offside depth.' },
      support: { ar: 'يبقى أحد المدافعين أو المحور دائماً كصمام أمان خلف حامل الكرة.', en: 'One defender or rotating midfielder always stays anchored as safety cover.' },
      decision: { ar: 'إن وُجد تفوق 3 ضد 2 هاجم فوراً؛ وإن تراجع الخصم دوّر الكرة بصبر.', en: 'Attack directly on 3v2 superiority; if opponents recover, circulate patiently.' },
    },
    strengths: [
      { ar: 'تفكيك الرقابة الفردية تماماً عبر تبادل المراكز', en: 'Destroys man-to-man marking via positional rotations' },
      { ar: 'استحواذ مريح يرهق الخصم ذهنياً وبدنياً في السداسي', en: 'Composed possession that drains opponents in 6v6' },
    ],
    weaknesses: [
      { ar: 'أي تأخر في التغطية أثناء التبديل يترك المرمى مكشوفاً', en: 'Delayed cover during a swap exposes the goal immediately' },
      { ar: 'يتطلب تواصلاً صوتياً مستمراً ووعياً مكانياً عالياً', en: 'Requires constant verbal communication and spatial awareness' },
    ],
    exploits: { ar: 'يحاول الخصم استغلال لحظة تبادل المراكز بتمريرة طولية مباشرة خلف الدفاع.', en: 'Opponents try to punish mid-rotation moments with a direct ball behind defence.' },
    solutions: { ar: 'قاعدة ثابتة: لا ينطلق أي مدافع إلا بعد سماع «غطّيتك!» من زميل الوسط.', en: 'Strict rule: no defender advances until hearing "I’ve got cover!" from midfield.' },
    leading: { ar: 'تهدئة التدوير وإبقاء مدافعين ثابتين في الخلف مع تقليل التبادلات الجريئة.', en: 'Slow circulation, lock two defenders back, and dial down risky rotations.' },
    trailing: { ar: 'إشراك الحارس في نصف الملعب وزيادة التدوير السريع لخلق تفوق 5 ضد 4.', en: 'Push the goalkeeper up near halfway to force a 5v4 attacking overload.' },
    vsStronger: { ar: 'إبقاء الماسة أعمق بـ 5 أمتار والتركيز على مثلثات آمنة قبل المغامرة.', en: 'Drop the diamond 5m deeper and prioritize safe triangles before risking final passes.' },
    coachingPoints: [
      { ar: '«مع الكرة نكبّر الملعب، وبدونها نصغّره خلال ثانيتين»', en: '“With the ball make the pitch huge; without it shrink it in 2 seconds.”' },
      { ar: 'انظر للزميل الحر قبل استلام الكرة لا بعدها', en: 'Pre-scan for the spare player before receiving, never after.' },
    ],
    mustUnderstand: { ar: 'المراكز ليست ثابتة — لكن التوازن العددي خلف الكرة مقدس لا يُكسر.', en: 'Positions are fluid, but rear numerical balance is sacred.' },
    captain: { ar: 'ينادي «افتح عرض!»، «بدّل!»، و«ضغط معاً!» لضبط توقيت التدوير.', en: 'Calls “Stretch wide!”, “Rotate!”, and “Squeeze now!” to sync movement.' },
    errors: [
      { ar: 'تكدّس ثلاثة لاعبين في نفس الجهة حول الكرة', en: 'Three players crowding the same ball-side corridor' },
      { ar: 'الاحتفاظ بالكرة أكثر من 3 لمسات مما يقتل التدوير', en: 'Taking 4+ touches and killing rotational tempo' },
    ],
    correction: { ar: 'حدّد سقف لمستين في التمرين واجعل كل تمريرة متبوعة بحركة لزاوية جديدة.', en: 'Enforce a 2-touch drill limit where every pass is followed by a move to a new angle.' },
    exercises: [
      { ar: 'روندو 4 ضد 2 بمساحة 12×12م مع شرط تبديل المركز بعد كل تمريرة قطرية.', en: '4v2 rondo in 12×12m requiring a positional swap after every split pass.' },
      { ar: 'مباراة 5 ضد 5 مصغّرة تُحتسب فيها النقطة المضاعفة للهدف بعد تبادل مدافع ووسط.', en: '5v5 small-sided game awarding double goals after a defender-midfielder rotation.' },
    ],
    slotOverrides: {
      m1: {
        behaviorProfile: { ar: 'جناح تدوير شامل (يدخل للعمق ويدور مع الظهير)', en: 'Total-Football Rotating Right Hub' },
      },
      st: {
        behaviorProfile: { ar: 'مهاجم وهمي 6v6 يسحب المدافع ويفتح العمق', en: '6v6 False-9 Space Creator' },
      },
    },
  },

  // 2. 6v6 | 2-2-1 | Klopp (SAME 2-2-1 formation — totally different identity!)
  {
    id: 'id_6v6_221_klopp',
    formatId: '6v6',
    formationId: '2-2-1',
    coachId: 'klopp',
    motionStyle: 'gegenpress_vertical',
    name: { ar: '2-2-1 الضغط العكسي الصاعق', en: '2-2-1 Relentless Gegenpress' },
    philosophyLabel: { ar: 'الضغط العكسي السداسي — افتكاك 5 ثوانٍ وضربة عمودية', en: '6v6 Gegenpressing — 5-Second Swarm & Vertical Strike' },
    context: { ar: 'ضد الفرق التي تحب البناء القصير الهادئ من الخلف في ملاعب 6v6 السريعة.', en: 'Against teams trying to build slowly from the back on fast 6v6 courts.' },
    objective: { ar: 'تحويل كل فقدان للكرة إلى مصيدة افتكاك فورية وإنهاء عمودي خلال 4 ثوانٍ.', en: 'Turn every turnover into an instant pressing trap and a direct shot within 4 seconds.' },
    traits: { ar: 'لياقة عالية، سرعة رد فعل فورية، وشجاعة في الالتحام النظيف.', en: 'High engine, explosive reaction speed, and bravery in clean duels.' },
    inPos: {
      start: { ar: 'انتشار عمودي حاد مع تمركز RM وLM على أنصاف المساحات جاهزين للانطلاق.', en: 'Sharp vertical spacing with RM and LM poised in half-spaces to surge forward.' },
      build: { ar: 'تمريرات عمودية حادة ومباشرة تتجاوز أول خط ضغط نحو المهاجم أو القنوات.', en: 'Direct vertical passes bypassing the first press into ST or wide channels.' },
      combos: { ar: 'إسناد سريع من ST للوسط القادم بسرعة قصوى (Wall Pass & Go).', en: 'Fast layoffs from ST to sprinting midfielders driving through the middle.' },
      width: { ar: 'انطلاق أحد المدافعين على الطرف لخلق عرض مفاجئ بينما يقطع الجناح للداخل.', en: 'Fullback overlaps provide sudden width while midfielders cut inside toward goal.' },
      angles: { ar: 'زوايا عمودية قصيرة تمكّن من الفوز بالكرة الثانية فوراً إذا ارتدّت.', en: 'Compact vertical spacing ensuring immediate second-ball dominance.' },
      rotations: { ar: 'تبديل هجومي سريع بين ST وRM عند ضرب المساحة خلف الدفاع.', en: 'Explosive channel swaps between ST and RM attacking space behind defenders.' },
      progression: { ar: '3 لمسات كحد أقصى للوصول من وسط الملعب إلى تسديدة على المرمى.', en: 'Maximum 3 passes from midfield recovery to a shot on target.' },
      finishing: { ar: 'تسديدات مبكرة حاسمة ومتابعة شرسة لأي كرة مرتدة من الحارس.', en: 'Early decisive finishes plus ruthless rebounds off goalkeeper saves.' },
    },
    outPos: {
      shape: { ar: 'كتلة ضغط متقدمة عالية تحاصر الخصم قرب منطقة جزائه.', en: 'High aggressive pressing block trapping opponents near their own box.' },
      compact: { ar: 'تقليص فوري للمساحة حول حامل الكرة بـ 3 لاعبين يغلقون كل المخارج.', en: 'Immediate 3-player cage around the ball carrier sealing every exit.' },
      press: { ar: 'يوجّه ST الكرة لطرف واحد، ثم ينقضّ RM وRB ككماشة على الخط الجانبي.', en: 'ST steers play to one flank; RM and RB clamp shut like a touchline vise.' },
      cover: { ar: 'يغلق المدافع العكسي والوسط العكسي الممر المركزي لمنع تغيير اللعب.', en: 'Far-side defender and midfielder lock the center to stop switches.' },
      marking: { ar: 'ضغط موجّه نحو الكرة وزوايا التمرير القريبة مع منع الدوران.', en: 'Ball-oriented swarm choking nearby outlets and denying turns.' },
      triggers: { ar: 'أي لمسة ثقيلة، تمريرة للخلف، أو استلام قرب الخط الجانبي = انقضاض فوري.', en: 'Any heavy touch, back-pass, or touchline reception = instant jump.' },
      recovery: { ar: 'إذا كسر الخصم مصيدة الـ 5 ثوانٍ، ارتداد فوري جماعي بأقصى سرعة للخلف.', en: 'If the opponent escapes the 5-second cage, immediate full-speed team recovery.' },
    },
    trans: {
      onLoss: { ar: 'صفر تردّد: أقرب 3 لاعبين يحاصرون الكرة فوراً لمنع أول تمريرة خروج.', en: 'Zero hesitation: nearest 3 players swarm the ball to block the first outlet.' },
      counterpress: { ar: '5 ثوانٍ من الحصار العالي؛ الفوز بالكرة هنا أخطر من أي هجمة منظّمة.', en: '5 seconds of ferocious counterpressing — winning it here creates instant chances.' },
      onWin: { ar: 'تمريرة عمودية مباشرة للأمام فوراً قبل أن يلتفت مدافعو الخصم.', en: 'Immediate vertical ball forward before opposing defenders reset.' },
      runs: { ar: 'ركضتان متقاطعتان من ST والجناح نحو القائمين القريب والبعيد.', en: 'Crossing sprints from ST and wide mid toward near and far posts.' },
      support: { ar: 'يصعد خط الدفاع لمنتصف الملعب لتأمين الكرة الثانية ومنع أي فجوة.', en: 'Back pair steps up to halfway to win second balls and eliminate gaps.' },
      decision: { ar: 'اضرب العمق أولاً؛ لا تهدّئ الإيقاع إلا إذا اكتمل تراجع جميع الخصوم.', en: 'Strike vertically first; only slow down if every opponent is already goal-side.' },
    },
    strengths: [
      { ar: 'استعادة الكرة في مناطق خطيرة جداً قريبة من مرمى الخصم', en: 'Wins possession in lethal zones close to the opponent’s goal' },
      { ar: 'يربك الفرق التقنية ويمنعها من بناء هجماتها بهدوء', en: 'Suffocates technical teams and breaks their build-up rhythm' },
    ],
    weaknesses: [
      { ar: 'استنزاف بدني مرتفع يتطلب تبديلات ذكية ومنتظمة في 6v6', en: 'High physical load requiring disciplined rolling substitutions in 6v6' },
      { ar: 'خطر الكرات الطولية السريعة خلف الدفاع إن لم يُضغط الحامل', en: 'Vulnerable to lofted balls in behind if the ball carrier isn’t pressured' },
    ],
    exploits: { ar: 'يرسل الخصم كرة عالية سريعة من الحارس مباشرة لمهاجم متمركز خلف خطنا.', en: 'Opponents launch quick aerial balls from their GK straight to a high striker.' },
    solutions: { ar: 'تقدّم الحارس كقشّاش وإبقاء مدافع واحد بوضعية جسد جانبية مستعداً للركض الخلفي.', en: 'Advance our GK as a sweeper and keep one defender side-on ready to track back.' },
    leading: { ar: 'تحويل مصيدة الضغط من الثلث الأمامي إلى منتصف الملعب لتوفير الجهد وحماية العمق.', en: 'Drop the pressing trigger line to halfway to conserve energy and guard depth.' },
    trailing: { ar: 'رفع الضغط لـ 4 لاعبين على منطقة الخصم مع تسديدات سريعة من كل زاوية.', en: 'Push 4 players into the opponent third with rapid shots from every turnover.' },
    vsStronger: { ar: 'توقيت الضغط بذكاء على التمريرات الضعيفة فقط بدل المطاردة العشوائية.', en: 'Time presses strictly on poor passes rather than chasing endlessly.' },
    coachingPoints: [
      { ar: '«5 ثوانٍ ضغط جماعي فور الفقد، وإلا ارتداد كامل بأقصى سرعة»', en: '“5 seconds of collective swarm on loss — otherwise full sprint back.”' },
      { ar: 'اضغط دائماً وأنت تغلق زاوية التمرير للعمق بظل جسدك', en: 'Always press while cover-shadowing the central passing lane.' },
    ],
    mustUnderstand: { ar: 'الضغط العكسي يفشل إذا ركض لاعب واحد فقط — إما الجميع معاً أو لا أحد.', en: 'Counterpressing fails if only one player goes — all together or none.' },
    captain: { ar: 'يصرخ «اضغط الآن!» عند التمريرة للخط، و«ارجع خط!» فور كسر المصيدة.', en: 'Shouts “Jump now!” on sideline passes and “Drop fast!” if bypassed.' },
    errors: [
      { ar: 'الاندفاع الفردي بلا تغطية خلفية مما يسهل تجاوز الضاغط', en: 'Solo lunging without cover, making the presser easy to beat' },
      { ar: 'الوقوف لثانيتين بعد ضياع تمريرة بدل الرد الفوري', en: 'Pausing in frustration for 2 seconds after losing possession' },
    ],
    correction: { ar: 'أطلق صافرة الفقدان في التمرين وحاسب الفريق على قطع الكرة خلال 5 ثوانٍ.', en: 'Use a 5-second countdown whistle after turnovers in training drills.' },
    exercises: [
      { ar: 'لعبة 4 ضد 4 + حارسين: هدف مزدوج إذا جاء خلال 6 ثوانٍ من استخلاص الكرة.', en: '4v4+GKs: double points for scoring within 6 seconds of a turnover.' },
      { ar: 'موجات ضغط 3 ضد 3 في نصف ملعب مع حظر التمرير العكسي للحارس.', en: '3v3 half-court pressing waves rewarding sideline traps.' },
    ],
    slotOverrides: {
      m1: { behaviorProfile: { ar: 'قاطع ضغط عكسي وصيّاد قنوات عمودية', en: 'Gegenpress Trap-Setter & Vertical Cutter' } },
      d1: { behaviorProfile: { ar: 'ظهير ضغط أمامي وانطلاق خارجي سريع', en: 'Front-Foot Pressing & Overlapping RB' } },
    },
  },

  // 3. 6v6 | 2-2-1 | Guardiola (3rd distinct identity on SAME 2-2-1!)
  {
    id: 'id_6v6_221_guardiola',
    formatId: '6v6',
    formationId: '2-2-1',
    coachId: 'guardiola',
    motionStyle: 'positional_third_man',
    name: { ar: '2-2-1 اللعب التمركزي والرجل الثالث', en: '2-2-1 Positional Third-Man Grid' },
    philosophyLabel: { ar: 'اللعب التمركزي السداسي — استدراج الضغط وكسره بالرجل الثالث', en: '6v6 Positional Play — Bait the Press & Unlock via Third Man' },
    context: { ar: 'ضد الفرق التي تدافع بكتلة منظمة أو تضغط عالياً في ملاعب 6v6.', en: 'Against organized mid-blocks or aggressive high-pressing 6v6 opponents.' },
    objective: { ar: 'السيطرة على الممرات، استدراج ضغط الخصم بالهدوء، وكسره بتمريرات الرجل الثالث.', en: 'Control lanes, calmly bait opponent pressure, and break lines with third-man play.' },
    traits: { ar: 'صبر تمركزي، دقة تمرير بالقدمين، وفهم واضح لأنصاف المساحات.', en: 'Positional patience, crisp passing, and sharp half-space awareness.' },
    inPos: {
      start: { ar: 'يتوزع اللاعبون على 4 ممرات واضحة مع إشراك GK في البناء لصناعة تفوق 3 ضد 2.', en: 'Players occupy 4 clean lanes while GK joins build-up to forge a 3v2 overload.' },
      build: { ar: 'يمسك المدافع الكرة لحظة لجذب الضاغط ثم يمرر عمودياً إلى ST الذي يُسند للرجل الثالث.', en: 'Defender pauses to draw pressure, punches into ST, who lays off to the third man.' },
      combos: { ar: '«مدافع ← مهاجم ← وسط مواجه للملعب» لكسر خط الوسط دون مخاطرة.', en: '“Defender → Striker → Forward-facing Midfielder” to bypass midfield cleanly.' },
      width: { ar: 'يثبّت RM الخط الأيمن بينما يدخل LM لنصف المساحة الأيسر لصناعة عدم توازن.', en: 'RM pins the right touchline while LM occupies the left half-space asymmetrically.' },
      angles: { ar: 'انضباط صارم بعدم تداخل لاعبين في نفس الممر العمودي.', en: 'Strict lane discipline: no two players share the same vertical corridor.' },
      rotations: { ar: 'دخول LB للعمق كمحور إضافي ليحرر LM نحو الصندوق كمهاجم ثانٍ.', en: 'LB inverts inside as an extra pivot, releasing LM into the box as a second forward.' },
      progression: { ar: 'تدوير سريع من طرف لآخر ثم اختراق حاد عبر نصف المساحة المفتوح.', en: 'Rapid side-to-side circulation followed by a surgical half-space penetration.' },
      finishing: { ar: 'تمريرات أرضية عكسية (Cutbacks) نحو قوس المنطقة بعد سحب الدفاع للخط.', en: 'Low cutbacks toward the penalty spot after stretching defenders to the byline.' },
    },
    outPos: {
      shape: { ar: 'الدفاع الوقائي (Rest Defence) جاهز قبل فقدان الكرة عبر ثنائي الخلف والمحور.', en: 'Rest defence is pre-positioned before ball loss via the rear pair and pivot.' },
      compact: { ar: 'إغلاق الممر الأوسط وتوجيه الخصم لمناطق مغلقة قرب الخط.', en: 'Sealing the central lane and herding opponents into dead sideline zones.' },
      press: { ar: 'ضغط جماعي محسوب على حامل الكرة بعد فقدان الاستحواذ مباشرة.', en: 'Structured immediate counterpress around the turnover zone.' },
      cover: { ar: 'الحفاظ دائماً على تفوق +1 في الخط الخلفي ضد مهاجم الخصم.', en: 'Always preserving a +1 rear overload against opponent attackers.' },
      marking: { ar: 'حماية المساحة بين الخطوط وإغلاق زوايا التمرير الأمامية أولاً.', en: 'Protecting space between lines and cutting forward passing lanes first.' },
      triggers: { ar: 'العودة للخلف أو تمريرة عرضية بطيئة تشعل الضغط الجماعي.', en: 'Back-pass or slow square ball ignites the synchronized press.' },
      recovery: { ar: 'ارتداد منظّم لإعادة تشكيل المربع الدفاعي وإجبار الخصم على اللعب العرضي.', en: 'Organized drop to restore the defensive box and force sideways play.' },
    },
    trans: {
      onLoss: { ar: 'إغلاق فوري لمسار التمريرة الأولى للأمام خلال 3 ثوانٍ بالضغط المحيطي.', en: 'Block the first forward outlet within 3 seconds via surrounding pressure.' },
      counterpress: { ar: 'ضغط متقارب يستفيد من قرب اللاعبين أثناء الاستحواذ المنظّم.', en: 'Compact counterpress leveraging tight positional spacing during possession.' },
      onWin: { ar: 'أول تمريرة آمنة تخرج الكرة من الزحام نحو اللاعب الحر في الممر المفتوح.', en: 'First clean pass escapes pressure into the spare player in an open lane.' },
      runs: { ar: 'تقدّم هادئ ومنظّم لاحتلال الممرات الهجومية بدلاً من التسرّع العشوائي.', en: 'Controlled runs into attacking lanes rather than frantic disorganized rushes.' },
      support: { ar: 'بقاء لاعب ارتكاز ومدافع دائماً خلف خط الكرة كقاعدة تأمين.', en: 'Pivot and defender always remain behind the ball as a rest-defence base.' },
      decision: { ar: 'استفد من التفوق العددي؛ لا تمرر كرة 50/50 إذا كان التدوير يفتح لاعباً حراً.', en: 'Exploit numerical overloads; never force a 50/50 pass when a switch frees a man.' },
    },
    strengths: [
      { ar: 'سيطرة شاملة على الكرة وتقليل المرتدات بفضل الدفاع الوقائي', en: 'Dominant ball control and minimized counters via rest defence' },
      { ar: 'تفوق عددي مستمر في البناء بمساعدة الحارس والظهير الداخلي', en: 'Constant build-up superiority with GK and inverted defender' },
    ],
    weaknesses: [
      { ar: 'فقدان الكرة أثناء البناء القصير يشكّل خطورة مباشرة على المرمى', en: 'Turnovers during short build-up create immediate danger on goal' },
      { ar: 'قد يصبح الإيقاع بطيئاً إذا غابت الجرأة في التمريرة الكاسرة', en: 'Tempo can stall if players hesitate to play the line-breaking pass' },
    ],
    exploits: { ar: 'يتكتل الخصم تماماً داخل منطقته ويغلق أنصاف المساحات منتظراً خطأ تمرير.', en: 'Opponents park a deep compact box waiting to pounce on a loose pass.' },
    solutions: { ar: 'إضافة تسديدات مفاجئة من خارج القوس وتكرار مجموعات الرجل الثالث السريعة.', en: 'Add edge-of-box shots and speed up one-touch third-man combinations.' },
    leading: { ar: 'تدوير الكرة بصبر وإجبار الخصم على الركض خلف الظل حتى يفرغ جهده.', en: 'Circulate patiently to make the opponent chase shadows and drain energy.' },
    trailing: { ar: 'رفع نسق التمرير لـ 1–2 لمسة وإرسال الجناح العكسي داخل الست ياردات.', en: 'Accelerate to 1–2 touch tempo and crash the far-side wide player into the box.' },
    vsStronger: { ar: 'استخدام الحارس بذكاء لكسر ضغطهم العالي وتهدئة وتيرة المباراة.', en: 'Use the goalkeeper intelligently to bypass their press and control match tempo.' },
    coachingPoints: [
      { ar: '«استدرج الضاغط أولاً، ثم مرّر في المساحة التي تركها خلفه»', en: '“Invite the presser first, then pass into the space they just left.”' },
      { ar: 'الدفاع الوقائي يبدأ ونحن نمتلك الكرة لا بعد خسارتها', en: 'Rest defence starts while we have the ball, not after losing it.' },
    ],
    mustUnderstand: { ar: 'التمريرة القصيرة لا تهدف للاستعراض، بل لتحريك الخصم وفتح ممر الرجل الثالث.', en: 'Short passes aren’t for show — they move opponents to unlock the third man.' },
    captain: { ar: 'يذكّر بـ«ممرّك!» و«أمنّوا الخلف 2+1!» لمنع التكدّس والمرتدات.', en: 'Calls “Hold your lane!” and “Lock 2+1 behind!” to keep spacing crisp.' },
    errors: [
      { ar: 'اندفاع كلا المدافعين للهجوم وترك المرمى بلا دفاع وقائي', en: 'Both defenders rushing forward and abandoning rest defence' },
      { ar: 'التمرير البطيء العرضي بلا نية جذب ضغط أو كسر خط', en: 'Slow sterile sideways passing with no baiting or progression intent' },
    ],
    correction: { ar: 'تمرير قوي حاد على الأرض يفرض على المستلم قراراً فورياً للأمام.', en: 'Demand firm, crisp turf passes that propel the receiver forward.' },
    exercises: [
      { ar: 'تمرين الرجل الثالث 4 ضد 2 في 3 مناطق مع إلزامية اللمسة الواحدة من المحطة.', en: '4v2 third-man progression across 3 zones with mandatory 1-touch wall layoffs.' },
      { ar: 'مباراة 6v6 بقاعدة الممرات الأربعة: لا يُسمح ببقاء لاعبين في نفس الممر.', en: '6v6 four-lane game: no two teammates allowed in the same vertical lane.' },
    ],
    slotOverrides: {
      d2: { behaviorProfile: { ar: 'ظهير داخلي (يدخل كمحور ثانٍ لصناعة التفوق)', en: 'Inverted Build-Up Pivot (LB → DM)' } },
      m2: { behaviorProfile: { ar: 'صانع أنصاف المساحات والرجل الثالث', en: 'Half-Space Pocket & Third-Man #8' } },
      m1: { behaviorProfile: { ar: 'جناح تثبيت عرضي (عزل 1 ضد 1 على الخط)', en: 'Touchline Width-Holder (1v1 Isolator)' } },
    },
  },

  // 4. 6v6 | 1-2-2 | Flick
  {
    id: 'id_6v6_122_flick',
    formatId: '6v6',
    formationId: '1-2-2',
    coachId: 'flick',
    motionStyle: 'high_line_ambush',
    name: { ar: '1-2-2 الكمين العالي والهجوم المباشر', en: '1-2-2 High-Line Vertical Ambush' },
    philosophyLabel: { ar: 'الخط العالي السداسي — ضغط شجاع واختراق عمودي صاعق', en: '6v6 High Line — Brave Compression & Direct Verticality' },
    context: { ar: 'عندما تريد فرض إيقاع كاسح وخنق الخصم في ملعبه منذ الدقيقة الأولى في 6v6.', en: 'When imposing a ferocious tempo and suffocating opponents in their own half in 6v6.' },
    objective: { ar: 'دفع الليبرو والحارس للأمام لتضييق الملعب والانقضاض المباشر بثنائي الهجوم.', en: 'Push libero and GK high to shrink the court and strike directly with the twin forwards.' },
    traits: { ar: 'حارس شجاع يجيد الخروج، قلب دفاع سريع، ومهاجمان لا يتوقفان عن الضغط.', en: 'Brave sweeper-keeper, quick libero, and two relentless pressing forwards.' },
    inPos: {
      start: { ar: 'ليبرو متقدّم قرب خط المنتصف مع ثنائي وسط وثنائي هجوم عريض يثبّت الدفاع.', en: 'Libero pushed near halfway behind two vertical midfielders and twin forwards.' },
      build: { ar: 'تمريرات أرضية عمودية حادة من الليبرو مباشرة بين خطي الخصم.', en: 'Sharp vertical passes from the libero straight through the opponent’s lines.' },
      combos: { ar: 'ثنائيات هجومية سريعة بين RS وLS مع دعم مباشر من ثنائي الوسط القادم.', en: 'Rapid twin-striker wall passes backed by surging midfielders.' },
      width: { ar: 'توسّع المهاجمين للقناتين لفتح ممر عمودي مباشر لاختراق الوسط.', en: 'Forwards split into wide channels to open a central highway for midfield runners.' },
      angles: { ar: 'تموضع هجومي متدرّج يضمن تمريرة أمامية فورية من كل نقطة.', en: 'Staggered forward layers guaranteeing an immediate vertical option everywhere.' },
      rotations: { ar: 'عند سقوط أحد المهاجمين، يندفع وسط نفس الجهة مباشرة نحو الصندوق.', en: 'When one forward checks short, the same-side midfielder rockets into the box.' },
      progression: { ar: 'اختراق عمودي عالي الإيقاع يضرب الدفاع قبل تنظيم صفوفه.', en: 'High-tempo vertical surge hitting defenders before they organize.' },
      finishing: { ar: 'كثافة من 3 لاعبين داخل المنطقة وإنهاء مباشر بلمسة واحدة.', en: '3 players crashing the box for ruthless first-time finishes.' },
    },
    outPos: {
      shape: { ar: 'خط دفاعي عالٍ جداً مع تقدّم الحارس لتأمين المساحة خلف الليبرو.', en: 'Ultra-high defensive block backed by a proactive sweeper-keeper.' },
      compact: { ar: 'ضغط الملعب في 18 متراً فقط بين الليبرو وثنائي الهجوم.', en: 'Compressing the entire team into an 18m vertical band.' },
      press: { ar: 'ضغط ثنائي شرس من المهاجمين على مدافعي الخصم وقفز فوري من الوسط.', en: 'Ferocious twin-forward press with midfielders jumping straight onto receivers.' },
      cover: { ar: 'الحارس والليبرو يتشاركان مسؤولية قشّ أي كرة طويلة خلف الضغط.', en: 'GK and libero share sweeping duties for any lofted escape ball.' },
      marking: { ar: 'رقابة أمامية لصيقة تمنع أي لاعب خصم من الاستدارة نحو مرمانا.', en: 'Front-foot tight marking denying any opponent a clean turn.' },
      triggers: { ar: 'أي تمريرة لحارس الخصم أو عرضية في الدفاع = انقضاض جماعي.', en: 'Any pass to opponent GK or square rear pass = full-team ambush.' },
      recovery: { ar: 'سباق ارتداد سريع من الوسط لحماية العمق إذا نُفذت كرة طولية دقيقة.', en: 'Full-sprint midfield recovery if the opponent lands an accurate long ball.' },
    },
    trans: {
      onLoss: { ar: 'إغلاق فوري لأقرب زاوية تمرير أمامية لمنع الكرة الطولية خلفنا.', en: 'Immediately smother the ball carrier so they cannot lift a ball behind us.' },
      counterpress: { ar: 'قفز أمامي جريء يخنق حامل الكرة خلال 3 ثوانٍ.', en: 'Bold forward jump strangling the ball carrier within 3 seconds.' },
      onWin: { ar: 'انطلاقة فورية بـ 3 لاعبين نحو المرمى دون أي تمريرة جانبية زائدة.', en: 'Instant 3-man vertical surge toward goal with zero wasted square passes.' },
      runs: { ar: 'ثنائي الهجوم يشقّ العمق بزاويتين متقاطعتين خلف آخر مدافع.', en: 'Twin forwards crisscross behind the last defender into open space.' },
      support: { ar: 'الوسط يدعم الهجمة من الخلف للتسديد على الارتدادات.', en: 'Midfielders trail the break for cutbacks and rebounds.' },
      decision: { ar: 'العمق أولاً، ثم القائم البعيد، ثم تسديدة مباشرة.', en: 'Vertical depth first, far post second, direct strike third.' },
    },
    strengths: [
      { ar: 'إغراق الخصم بالضغط المتواصل وصناعة كمّ هائل من الفرص', en: 'Overwhelms opponents with nonstop pressure and high shot volume' },
      { ar: 'تهديد مزدوج بثنائي الهجوم يربك أي مدافع في 6v6', en: 'Twin-striker threat stretches every 6v6 back line' },
    ],
    weaknesses: [
      { ar: 'مخاطرة عالية جداً خلف الليبرو إذا غاب الضغط على حامل الكرة', en: 'High exposure behind the libero if the ball carrier goes unpressured' },
      { ar: 'حاجة قصوى لحارس قشّاش متيقظ طوال المباراة', en: 'Demands an alert sweeper-keeper every single second' },
    ],
    exploits: { ar: 'يلعب الخصم كرة ساقطة مبكرة فوق الليبرو لمهاجم سريع بلا تسلل.', en: 'Opponents loft early balls over the libero to a fast striker (no offside).' },
    solutions: { ar: 'القاعدة الذهبية: إن رُفع رأس الخصم بلا ضغط، يتراجع الليبرو خطوتين مبكراً.', en: 'Golden rule: if the passer has time unpressured, the libero drops 2 steps early.' },
    leading: { ar: 'خفض خط الليبرو 6 أمتار للخلف مع الإبقاء على شراسة التحولات.', en: 'Drop the libero 6m deeper while keeping vertical transition punch.' },
    trailing: { ar: 'إشراك الليبرو كصانع لعب متقدّم وإرسال 4 لاعبين حول المنطقة.', en: 'Push libero into midfield playmaking and flood 4 players around the box.' },
    vsStronger: { ar: 'استخدام الكمين العالي على فترات موجية (دقيقتان ضغط ثم تنظيم وسط).', en: 'Deploy high ambushes in controlled waves (2 mins high press, then mid-block).' },
    coachingPoints: [
      { ar: '«ضغط على الكرة = خط عالٍ؛ لا ضغط على الكرة = تراجع خطوتين مبكراً»', en: '“Pressure on ball = step high; open passer = drop 2 yards early.”' },
      { ar: 'حارس المرمى هو المدافع الأول خلف الليبرو', en: 'The goalkeeper is our true rear sweeper behind the libero.' },
    ],
    mustUnderstand: { ar: 'شجاعة الخط العالي تعتمد على حرمان الخصم من ثانية واحدة لرفع رأسه.', en: 'High-line bravery only works when the opponent never gets a calm second.' },
    captain: { ar: 'يوجّه «اضغط الحامل!» و«غطّي الظهر يا حارس!» بوضوح دائم.', en: 'Directs “Press the ball!” and “Sweeper ready!” constantly.' },
    errors: [
      { ar: 'التصاق الحارس بخط المرمى تاركاً 20 متراً فارغة خلف الليبرو', en: 'GK glued to the goal line leaving 20m empty behind the libero' },
      { ar: 'التباطؤ في التمرير العرضي بدل ضرب العمق المفتوح', en: 'Slowing down sideways when the vertical channel is open' },
    ],
    correction: { ar: 'ممارسة إشارة «ضغط / عمق» بين الحارس والليبرو طوال الإحماء.', en: 'Rehearse “Step / Drop” vocal cues between GK and libero in warmups.' },
    exercises: [
      { ar: 'لعبة 4 ضد 4 بخط منتصف إجباري: لا يُحتسب الهدف إلا بعد عبور الليبرو للمنتصف.', en: '4v4 with halfway line rule: goals count only when the libero crosses halfway.' },
      { ar: 'تدريب الكرات الطولية للحارس القشّاش ضد مهاجمين منطلقين.', en: 'Sweeper-keeper rush drills reading lofted balls against sprinting forwards.' },
    ],
    slotOverrides: {
      gk: { behaviorProfile: { ar: 'حارس قشّاش متقدّم (مدافع الظل الخلفي)', en: 'Proactive High Sweeper-Keeper' } },
      cb: { behaviorProfile: { ar: 'ليبرو خط عالٍ وموزّع عمودي شجاع', en: 'High-Line Libero & Vertical Distributor' } },
    },
  },

  // 5. 6v6 | 1-2-2 | Bielsa (2nd distinct identity on SAME 1-2-2!)
  {
    id: 'id_6v6_122_bielsa',
    formatId: '6v6',
    formationId: '1-2-2',
    coachId: 'bielsa',
    motionStyle: 'man_oriented_vertical',
    name: { ar: '1-2-2 الرقابة الفردية والدورات العمودية', en: '1-2-2 Man-Oriented Vertical Intensity' },
    philosophyLabel: { ar: 'بيلسا السداسي — رقابة فردية + مدافع زائد ودورات بلا توقف', en: '6v6 Bielsa — Man-Oriented +1 Spare Defender & Nonstop Rotations' },
    context: { ar: 'ضد فرق تمتلك صانع لعب خطيراً تريد عزله تماماً وإرهاق الخصم بكثافة 1 ضد 1.', en: 'Against opponents with a star playmaker you want locked down via relentless 1v1 intensity.' },
    objective: { ar: 'فرض رقابة فردية صارمة مع إبقاء الليبرو كمدافع زائد (+1) وضرب الأطراف بدورات عمودية.', en: 'Impose strict man-oriented references with a +1 spare libero and nonstop flank rotations.' },
    traits: { ar: 'لياقة استثنائية، قوة في الالتحامات الفردية 1 ضد 1، وانضباط عالٍ.', en: 'Elite stamina, strong 1v1 dueling, and unwavering tactical discipline.' },
    inPos: {
      start: { ar: 'توزيع متناظر يربط كل لاعب وسط بجناح أمامه لصناعة دورات طرفية متواصلة.', en: 'Symmetrical pairing linking each midfielder to the forward ahead for wide rotations.' },
      build: { ar: 'تمرير سريع من الليبرو أو الحارس إلى الطرف المفتوح لكسر الرقابة.', en: 'Rapid balls from libero/GK into the open touchline channel.' },
      combos: { ar: 'دورات مثلثية عمودية على الخط الجانبي (وسط يهبط ← مهاجم ينفتح ← وسط يخترق).', en: 'Vertical touchline triangles (mid checks, forward pins wide, third runner darts inside).' },
      width: { ar: 'تمديد أقصى للملعب عبر ثنائي الهجوم لخلق ممرات 1 ضد 1 حاسمة.', en: 'Maximum width from the front two creating decisive 1v1 corridors.' },
      angles: { ar: 'خطوط تمرير حادة وقطرية للأمام مع ركضات مساندة لا تتوقف.', en: 'Sharp forward diagonal lanes backed by continuous support sprints.' },
      rotations: { ar: 'تبديل مراكز سريع بين وسط الجهة والمهاجم لإرباك المراقب الفردي.', en: 'Rapid vertical swaps between same-side mid and forward to shake markers.' },
      progression: { ar: 'كسر الخطوط بسرعة عالية عبر الأطراف ثم قطع حاد للعمق.', en: 'High-velocity wide line-breaks followed by aggressive cuts inside.' },
      finishing: { ar: 'عرضيات أرضية قوية عبر خط الست ياردات مع اندفاع ثلاثي.', en: 'Whipped low balls across the six-yard box with three crashing runners.' },
    },
    outPos: {
      shape: { ar: '4 لاعبين برقابة فردية لصيقة (1 ضد 1) + ليبرو زائد (+1) للتغطية والتنظيف.', en: '4 players in tight man-oriented matchups + 1 spare libero sweeping behind.' },
      compact: { ar: 'حرمان كل لاعب خصم من متر واحد من الحرية عند الاستلام.', en: 'Denying every opposing player even one meter of space on reception.' },
      press: { ar: 'ضغط فردي شرس يطارد المرجع الخاص به حتى خط المرمى.', en: 'Relentless man-oriented pressure following assigned references everywhere.' },
      cover: { ar: 'الليبرو يقرأ الملعب ويغطي فوراً أي زميل يُتجاوز في مواجهة 1 ضد 1.', en: 'The spare libero reads danger and sweeps immediately if any duel is lost.' },
      marking: { ar: 'توزيع واضح قبل الصافرة: «أنت مع رقم 10، أنت مع الطرف الأيمن».', en: 'Crystal-clear pre-match matchups: every outfielder owns one direct opponent.' },
      triggers: { ar: 'كل استلام للخصم هو محفّز التحام فوري قبل أن يستدير.', en: 'Every opponent reception is an immediate duel trigger before they turn.' },
      recovery: { ar: 'ملاحقة فورية للمنافس المباشر حتى داخل منطقتنا دون تسليم عشوائي.', en: 'Track your direct opponent all the way into our box without lazy handoffs.' },
    },
    trans: {
      onLoss: { ar: 'التصاق فوري بالخصم المباشر لمنع استلامه التمريرة الأولى.', en: 'Lock immediately onto your assigned opponent to deny the first pass.' },
      counterpress: { ar: 'خنق حامل الكرة وقطع كل خيارات التمرير الفردية حوله.', en: 'Suffocate the carrier while denying every individual passing outlet.' },
      onWin: { ar: 'انطلاق عمودي صاعق يستغل ابتعاد مدافعي الخصم أثناء الهجوم.', en: 'Explosive vertical break punishing defenders drawn out of shape.' },
      runs: { ar: 'ركضات عمودية متواصلة من الخلف للأمام لخلق تفوق مفاجئ.', en: 'Nonstop deep-to-high sprints overwhelming recovering markers.' },
      support: { ar: 'تقدّم الليبرو لدعم الهجمة مع بقاء الحارس في تغطية ذكية.', en: 'Libero steps up to sustain pressure while GK holds alert rear cover.' },
      decision: { ar: 'تجاوز خصمك في 1 ضد 1 لتفكيك منظومة الخصم بالكامل.', en: 'Beat your direct marker 1v1 to collapse the opponent’s entire block.' },
    },
    strengths: [
      { ar: 'شلّ أخطر لاعبي الخصم تماماً بحرمانهم من المساحة والوقت', en: 'Neutralizes the opponent’s best creators by eliminating space and time' },
      { ar: 'وضوح تام في المسؤوليات: كل لاعب يعرف خصمه بالاسم', en: 'Zero ambiguity: every player knows their exact defensive responsibility' },
    ],
    weaknesses: [
      { ar: 'أي خسارة في مواجهة 1 ضد 1 تفتح ثغرة خطيرة إذا تأخر الليبرو', en: 'Any lost 1v1 duel opens instant danger if the spare libero is late' },
      { ar: 'مجهود بدني هائل يتطلب تدوير دكة البدلاء بذكاء', en: 'Extreme stamina cost demanding smart bench rotation' },
    ],
    exploits: { ar: 'يقوم الخصم بتقاطعات وتبادلات مراكز كثيفة لسحب مراقبينا بعيداً عن العمق.', en: 'Opponents use constant crossing runs to drag our markers out of central zones.' },
    solutions: { ar: 'الاتفاق على قاعدة التبديل الصوتي عند التقاطعات القريبة من مرمانا وحماية الليبرو للعمق.', en: 'Enforce vocal switches on close box crossings while the libero protects the center.' },
    leading: { ar: 'إبقاء الليبرو أعمق مع مواصلة الضغط الفردي في وسط الملعب.', en: 'Anchor the libero deeper while keeping tight midfield man-references.' },
    trailing: { ar: 'تحويل الليبرو لضغط فردي على آخر مدافع ورفع الكثافة لـ 5 ضد 5.', en: 'Push the spare libero up onto the opponent’s ball carrier for full-court 5v5.' },
    vsStronger: { ar: 'تخصيص أفضل مدافع لدينا لمراقبة نجمهم الأول مع مضاعفة التغطية حوله.', en: 'Assign our best dueler to shadow their star player with constant spare cover.' },
    coachingPoints: [
      { ar: '«فُز في مواجهتك الفردية 1 ضد 1 وتُفتح المباراة بالكامل»', en: '“Win your 1v1 duel and the whole pitch breaks open.”' },
      { ar: 'الليبرو هو المظلّة الزائدة (+1) — لا يندفع بلا حساب', en: 'The libero is the +1 umbrella — never dive in recklessly.' },
    ],
    mustUnderstand: { ar: 'الرقابة الفردية تعني الالتزام الدائم بخصمك مع عدم ترك العمق عارياً.', en: 'Man-orientation means relentless tracking paired with spare central protection.' },
    captain: { ar: 'يوزّع المراقبات فور التبديلات: «امسك رقم 7!» و«غطّي يا ليبرو!»', en: 'Reassigns matchups immediately after subs: “Pick up #7!” and “Spare cover!”' },
    errors: [
      { ar: 'التحديق في الكرة ونسيان الخصم المباشر خلف الظهر', en: 'Ball-watching and losing sight of your assigned runner behind' },
      { ar: 'التوقف عن الركض بعد التمرير بدل إكمال الدورة العمودية', en: 'Stopping after passing instead of completing the vertical rotation' },
    ],
    correction: { ar: 'أبقِ زاوية جسدك بحيث ترى الكرة وخصمك المباشر في آن واحد.', en: 'Keep an open body stance seeing both ball and direct opponent together.' },
    exercises: [
      { ar: 'مواجهات 1 ضد 1 + قشّاش زائد في ملعب ضيق لتعزيز الالتحام والتغطية.', en: '1v1 duels + 1 spare sweeper in a tight grid to train dueling and cover.' },
      { ar: 'لعبة 5 ضد 5 بنظام «كل لاعب يراقب رقماً محدداً» مع رصد الأخطاء الفورية.', en: '5v5 strict matchup game where each player tracks a numbered opponent.' },
    ],
    slotOverrides: {
      cb: { behaviorProfile: { ar: 'المدافع الزائد (+1 Spare Cover Libero)', en: '+1 Spare Cover Sweeper Libero' } },
      m1: { behaviorProfile: { ar: 'مراقب فردي شرس ودوّار طرفي عمودي', en: 'Man-Oriented Midfield Runner' } },
    },
  },

  // 6. 6v6 | 2-1-2 | Wenger
  {
    id: 'id_6v6_212_wenger',
    formatId: '6v6',
    formationId: '2-1-2',
    coachId: 'wenger',
    motionStyle: 'fluid_wall_pass',
    name: { ar: '2-1-2 الانسيابية وخذ وهات السريع', en: '2-1-2 Fluid One-Touch Express' },
    philosophyLabel: { ar: 'انسيابية فينغر السداسية — لمسة واحدة، إبداع #10، وتفاهم خاطف', en: '6v6 Wenger Flow — One-Touch Wall Passes & #10 Creativity' },
    context: { ar: 'مثالية لفرق 6v6 المهارية التي تملك صانع لعب #10 ذكياً ومهاجمين سريعين.', en: 'Ideal for technical 6v6 squads boasting a creative #10 and sharp twin forwards.' },
    objective: { ar: 'تفكيك الدفاعات المتكتلة بتمريرات سريعة من لمسة واحدة (خذ وهات) وحرية إبداعية منظّمة.', en: 'Slice through compact blocks with rapid one-touch give-and-gos and creative interplay.' },
    traits: { ar: 'مهارة فنية عالية في اللمسة الأولى، رؤية مسبقة، وتفاهم فطري بين الوسط والهجوم.', en: 'Silky first touch, vision, and natural chemistry between #10 and forwards.' },
    inPos: {
      start: { ar: 'ثنائي دفاع متوازن خلف صانع الألعاب #10 الحر وثنائي هجوم يتحرك بعرض وعمق متكاملين.', en: 'Balanced back pair feeding a free #10 behind fluid twin attackers.' },
      build: { ar: 'تمريرات أرضية سلسة من المدافعين مباشرة لقدم #10 بين الخطوط.', en: 'Smooth turf passes from center backs straight into #10’s feet between lines.' },
      combos: { ar: 'سلاسل «خذ وهات» (1-2) سريعة بين #10 والمهاجمين لاختراق قلب الدفاع.', en: 'Lightning 1-2 wall-pass sequences between #10 and the twin strikers.' },
      width: { ar: 'يميل أحد المهاجمين للطرف بينما يتداخل المدافع الخلفي لخلق تفوق 2 ضد 1.', en: 'One striker drifts wide while the near defender overlaps to form a 2v1.' },
      angles: { ar: 'مثلثات ضيقة قريبة تسمح بتبادل الكرة بأقل لمسات ممكنة.', en: 'Tight triangles enabling effortless one-touch combinations.' },
      rotations: { ar: 'حرية تبادل بين #10 والمهاجمين في الثلث الأخير لإرباك الرقابة.', en: 'Expressive interchanges between #10 and both strikers in the final third.' },
      progression: { ar: 'اختراق انسيابي عبر العمق وأنصاف المساحات بتمريرات بينية متقنة.', en: 'Fluid central and half-space progression via threaded through-balls.' },
      finishing: { ar: 'انفرادات ناعمة داخل الصندوق بعد كسر الدفاع بتمريرة «خذ وهات» حاسمة.', en: 'Composed close-range finishes unlocked by incisive wall passes.' },
    },
    outPos: {
      shape: { ar: 'تراجع منظّم إلى 2-2-1 مؤقتة بعودة أحد المهاجمين لمساندة #10 في الوسط.', en: 'Compact 2-2-1 mid-block as one striker drops alongside #10.' },
      compact: { ar: 'تضييق العمق حول #10 لمنع الخصم من الاستفادة من وجود محور واحد.', en: 'Narrowing around #10 to protect the single-pivot zone.' },
      press: { ar: 'ضغط ذكي يقرأ التمريرات البينية ويقطع الكرة بالاستباق.', en: 'Intelligent anticipatory pressing intercepting central passes.' },
      cover: { ar: 'ثنائي الدفاع يغطيان ظهر بعضهما بالتناوب بينما يؤمّن #10 قوس المنطقة.', en: 'Back two cover each other while #10 screens the edge of the box.' },
      marking: { ar: 'دفاع مناطقي مرن يحمي الممرات المركزية قبل مطاردة الأطراف.', en: 'Flexible zonal defending guarding central corridors before chasing wide.' },
      triggers: { ar: 'تمريرة غير متقنة نحو وسط الخصم تطلق قطعاً استباقياً سريعاً.', en: 'Loose pass into opponent midfield triggers rapid anticipation steals.' },
      recovery: { ar: 'ارتداد سريع للمهاجم الأقرب للكرة لمساندة الوسط ومنع التفوق العددي للخصم.', en: 'Nearest striker drops immediately to prevent opponent midfield overloads.' },
    },
    trans: {
      onLoss: { ar: 'إبطاء فوري من #10 وأقرب مهاجم لمنح ثنائي الدفاع وقت إعادة التموضع.', en: '#10 and nearest striker delay immediately so defenders reset cleanly.' },
      counterpress: { ar: 'ضغط قصير ذكي لاستعادة الكرة إذا كانت قريبة وإلا إغلاق العمق.', en: 'Smart brief counterpress when close; otherwise lock the central lane.' },
      onWin: { ar: 'إيصال الكرة فوراً إلى #10 المواجه للملعب مع انطلاقتين قطريتين أمامه.', en: 'Feed #10 facing forward immediately as twin strikers make diagonal runs.' },
      runs: { ar: 'ركضات مقصّية (Scissor runs) من المهاجمين في الزاوية العمياء للمدافعين.', en: 'Scissor runs by the front two exploiting defenders’ blind spots.' },
      support: { ar: 'انطلاق أحد المدافعين كموجة ثانية مساندة مع بقاء الآخر في التأمين.', en: 'One defender surges as a second wave while the partner holds cover.' },
      decision: { ar: 'ابحث عن اللمسة الواحدة واللاعب المنطلق في المساحة الفارغة.', en: 'Choose the first-time pass into the moving runner every time.' },
    },
    strengths: [
      { ar: 'أعلى مستوى إبداع وجمالية في كسر الدفاعات المتكتلة بـ 6v6', en: 'Peak creativity for unlocking low blocks in 6v6' },
      { ar: 'تناغم هجومي مذهل بين صانع اللعب وثنائي المقدمة', en: 'Lethal chemistry linking #10 with twin strikers' },
    ],
    weaknesses: [
      { ar: 'ضغط زائد على #10 إذا لم يرجع أحد المهاجمين للمساندة الدفاعية', en: 'Overloads #10 defensively if neither striker tracks back' },
      { ar: 'انكشاف الأطراف إن اندفع كلا المدافعين للهجوم معاً', en: 'Exposed flanks if both defenders overlap simultaneously' },
    ],
    exploits: { ar: 'يلعب الخصم بـ 3 لاعبين في الوسط لعزل #10 واستغلال الأطراف.', en: 'Opponents overload midfield 3v1 to isolate #10 and attack wide.' },
    solutions: { ar: 'هبوط أحد المهاجمين بالتناوب لخلق وسط ثنائي متماسك في الحالة الدفاعية.', en: 'Alternate one striker dropping defensively to form a sturdy midfield pair.' },
    leading: { ar: 'إبقاء المهاجمين أقرب لخط الوسط وتدوير الكرة بلمستين لتفادي المخاطرة.', en: 'Bring strikers closer to midfield and circulate calmly in two touches.' },
    trailing: { ar: 'تحرير أحد المدافعين للهجوم الكامل وزيادة التمريرات العمودية السريعة.', en: 'Unleash one defender forward and ramp up vertical one-two combinations.' },
    vsStronger: { ar: 'الاعتماد على المرتدات الانسيابية السريعة عبر #10 بعد امتصاص الضغط.', en: 'Absorb pressure and launch silky counterattacks through #10.' },
    coachingPoints: [
      { ar: '«مرّر وتحرّك فوراً — اللمسة الأولى تصنع الهدف قبل التسديدة»', en: '“Pass and move immediately — the first touch creates the goal.”' },
      { ar: 'توازن دائم: إذا صعد مدافع، يثبت الآخر في العمق', en: 'Constant balance: when one defender overlaps, the other locks the center.' },
    ],
    mustUnderstand: { ar: 'الحرية الإبداعية لـ #10 لا تنجح إلا بانضباط دفاعي جماعي عند فقدان الكرة.', en: '#10’s creative freedom relies on collective defensive discipline on turnovers.' },
    captain: { ar: 'ينبّه «أرجع ساند الوسط!» عند الفقد و«خذ وهات!» عند اقتراب المنطقة.', en: 'Calls “Drop to help mid!” on loss and “Wall pass!” near the box.' },
    errors: [
      { ar: 'المبالغة في التمرير داخل المنطقة بدل التسديد المباشر', en: 'Over-passing inside the box instead of taking the clean shot' },
      { ar: 'ترك #10 وحيداً ضد لاعبين في منتصف الملعب', en: 'Leaving #10 isolated 1v2 in central midfield' },
    ],
    correction: { ar: 'اجعل الهدف من كل «خذ وهات» تسديدة حاسمة داخل إطار المرمى.', en: 'Insist every final-third wall pass ends with a decisive strike.' },
    exercises: [
      { ar: 'تمرين «خذ وهات» ثلاثي 3 ضد 2 مع شرط الإنهاء من لمسة واحدة.', en: '3v2 give-and-go finishing drill with mandatory one-touch strikes.' },
      { ar: 'مباراة 5 ضد 5 بلمستين فقط في الثلث الهجومي لتعزيز الانسيابية.', en: '5v5 with a 2-touch limit in the attacking third to sharpen flow.' },
    ],
    slotOverrides: {
      cam: { behaviorProfile: { ar: 'مايسترو الانسيابية وصانع الـ 1-2 الحر (#10)', en: 'Free-Flowing One-Touch Maestro (#10)' } },
    },
  },

  // 7. 6v6 | 2-1-2 | Ancelotti (2nd distinct identity on SAME 2-1-2!)
  {
    id: 'id_6v6_212_ancelotti',
    formatId: '6v6',
    formationId: '2-1-2',
    coachId: 'ancelotti',
    motionStyle: 'adaptive_midfield_control',
    name: { ar: '2-1-2 التوازن المرن وإدارة الإيقاع', en: '2-1-2 Adaptive Balance & Relationism' },
    philosophyLabel: { ar: 'مرونة أنشيلوتي السداسية — تجمعات علاقية ذكية وتحكم بالإيقاع', en: '6v6 Ancelotti Balance — Relational Overloads & Tempo Mastery' },
    context: { ar: 'مباريات البطولات الإقصائية في 6v6 التي تحتاج هدوءاً وتكيفاً ذكياً مع تغير النتيجة.', en: 'Knockout 6v6 matches requiring calm game management and smart adaptation.' },
    objective: { ar: 'تكييف البنية حسب نقاط قوة لاعبيك، صنع تفوق علاقي على جهة الكرة، وإدارة الإيقاع بهدوء.', en: 'Maximize player strengths, create relational ball-side overloads, and control match rhythm.' },
    traits: { ar: 'نضج تكتيكي، قراءة هادئة للمباراة، ومهاجمان يجيدان اللعب معاً بتقارب.', en: 'Tactical maturity, composed reading of play, and connected twin forwards.' },
    inPos: {
      start: { ar: 'هيكل مرن يسمح لـ #10 بالميل نحو جهة الكرة لصنع مثلث قريب مع المهاجم والمدافع.', en: 'Flexible shape letting #10 drift ball-side to forge close triangles.' },
      build: { ar: 'بناء هادئ يتكيّف مع ضغط الخصم: قصير تحت الضغط الخفيف، أو قطري مباشر ضد الحصار.', en: 'Adaptive build-up: short vs passive blocks, crisp diagonal vs heavy presses.' },
      combos: { ar: 'تجمعات علاقية (Relationism) على جانب واحد لسحب الخصم ثم عزل الجهة المقابلة.', en: 'Ball-side relational overloads drawing defenders before isolating the far side.' },
      width: { ar: 'توازن طبيعي بين تقارب المهاجمين وفتح العرض عند لحظة التحول.', en: 'Natural balance between tight forward links and timely wide outlets.' },
      angles: { ar: 'زوايا تمرير مريحة تمنح اللاعب الأفضل الكرة في منطقته المفضلة.', en: 'Comfortable passing angles feeding key players in their favorite pockets.' },
      rotations: { ar: 'تبادل سلس وهادئ بين #10 والمهاجم الأيسر حسب حركة الخصم.', en: 'Smooth, unforced rotations between #10 and left striker based on opponent cues.' },
      progression: { ar: 'تغيير مفاجئ في الإيقاع: 3 تمريرات هادئة ثم انطلاقة خاطفة تكسر الخط.', en: 'Sudden tempo shifts: 3 calm passes followed by an explosive line break.' },
      finishing: { ar: 'هدوء أعصاب أمام المرمى واستغلال أنصاف الفرص بحسم عالٍ.', en: 'Ice-cold composure inside the box converting half-chances cleanly.' },
    },
    outPos: {
      shape: { ar: 'كتلة وسطى متزنة تتحول بسلاسة إلى 3-1-1 أو 2-2-1 حسب مصدر خطورة الخصم.', en: 'Balanced mid-block morphing effortlessly into 3-1-1 or 2-2-1 as needed.' },
      compact: { ar: 'تنظيم مريح يحمي العمق ويمنح المهاجم الأسرع مساحة للانطلاق.', en: 'Comfortable compactness protecting the middle while keeping one striker poised.' },
      press: { ar: 'ضغط انتقائي هادئ في منتصف الملعب دون استنزاف بدني مبكر.', en: 'Selective, energy-smart midfield pressing without reckless chasing.' },
      cover: { ar: 'تغطية متبادلة ناضجة تمنع ترك أي لاعب في موقف 1 ضد 2.', en: 'Mature mutual cover ensuring no defender is ever left 1v2.' },
      marking: { ar: 'حماية ذكية لمنطقة العمق ومراقبة أخطر مفاتيح الخصم.', en: 'Smart central space protection paired with neutralizing key threats.' },
      triggers: { ar: 'دخول الكرة لنصف ملعبنا أو تمريرة جانبية مقروءة.', en: 'Ball entering our half or predictable square midfield pass.' },
      recovery: { ar: 'تراجع منضبط وهادئ يغلق زوايا التسديد دون ارتباك.', en: 'Calm, disciplined recovery shutting down shooting lanes without panic.' },
    },
    trans: {
      onLoss: { ar: 'تأخير ذكي من أقرب لاعب وعودة سريعة لإعادة التوازن المركزي.', en: 'Smart delay by nearest player plus composed recovery into central balance.' },
      counterpress: { ar: 'ضغط فوري فقط إذا كان التفوق العددي لنا؛ وإلا انسحاب منظّم.', en: 'Counterpress only with numerical advantage; otherwise reset calmly.' },
      onWin: { ar: 'قرار ناضج: تسريع خاطف إذا انكشف الخصم، أو تهدئة إذا احتاج الفريق التقاط أنفاسه.', en: 'Mature decision: explode if open, or calm possession to control momentum.' },
      runs: { ar: 'انطلاقة ذكية من المهاجم البعيد في المساحة العكسية الفارغة.', en: 'Intelligent far-side striker run into vacated space.' },
      support: { ar: 'بقاء لاعب وسط أو مدافع دائماً في موقع التوازن لقراءة الهجمة الثانية.', en: 'One rear anchor always holds balance for second-phase control.' },
      decision: { ar: 'اقرأ النتيجة والوقت أولاً قبل اختيار السرعة أو الاستحواذ.', en: 'Read the scoreboard and clock before choosing acceleration or control.' },
    },
    strengths: [
      { ar: 'أفضل خطة لإدارة المباريات الإقصائية الصعبة والحفاظ على هدوء الفريق', en: 'Best blueprint for managing tight knockout games calmly' },
      { ar: 'تستخرج أفضل ما لدى اللاعبين دون تقييدهم بقالب جامد', en: 'Unlocks individual strengths without rigid over-coaching' },
    ],
    weaknesses: [
      { ar: 'تحتاج لاعبين ذوي وعي تكتيكي ناضج لاتخاذ القرار الصحيح لحظياً', en: 'Relies on tactically mature players to read live moments accurately' },
      { ar: 'قد تبدو بطيئة إذا لم يُفعّل تسريع الإيقاع في الثلث الأخير', en: 'Can look passive if final-third tempo shifts aren’t triggered' },
    ],
    exploits: { ar: 'يحاول الخصم فرض فوضى بدنية عالية الإيقاع لإخراجنا من هدوئنا.', en: 'Opponents try to force chaotic high-tempo duels to disrupt our calm.' },
    solutions: { ar: 'كسر الفوضى بـ 3 تمريرات آمنة مع الحارس لامتصاص الحماس ثم ضرب الظهر.', en: 'Break chaos with 3 calm passes via the GK, then strike into vacated space.' },
    leading: { ar: 'إدارة الوقت بذكاء، إغلاق العمق بكتلة وسطى، وضرب المساحات بالمرتدات.', en: 'Manage the clock smartly, lock the center, and punish space on the break.' },
    trailing: { ar: 'رفع حرية #10 ودفع أحد المدافعين لزيادة الكثافة في الثلث الأخير.', en: 'Unleash #10 higher and push one defender forward to overload the final third.' },
    vsStronger: { ar: 'امتصاص الضغط بهدوء وتضييق العمق ثم استغلال لحظات اندفاعهم.', en: 'Absorb pressure calmly, protect the box, and punish over-commitment.' },
    coachingPoints: [
      { ar: '«تحكّم بالإيقاع: هدّئ حين يتوتر الخصم، وسرّع حين ينفتح الملعب»', en: '“Own the tempo: calm it when frantic, accelerate when space opens.”' },
      { ar: 'قرّب لاعبيك الموهوبين من بعضهم على جهة الكرة لصنع التفوق', en: 'Cluster talented links near the ball side to generate effortless overloads.' },
    ],
    mustUnderstand: { ar: 'المرونة ليست عشوائية — هي اختيار التنظيم الأنسب لكل لحظة في المباراة.', en: 'Adaptability isn’t chaos — it is picking the exact right gear for each moment.' },
    captain: { ar: 'يضبط الإيقاع بـ«هدّي اللعب!» و«الآن سرّع للعمق!» حسب مجريات اللقاء.', en: 'Controls rhythm with “Calm it down!” and “Now accelerate!”' },
    errors: [
      { ar: 'الانجرار لإيقاع الخصم المتسرّع وفقدان السيطرة الهادئة', en: 'Getting dragged into the opponent’s frantic ping-pong tempo' },
      { ar: 'التراخي في التغطية الدفاعية اعتماداً على المهارة الفردية', en: 'Relaxing defensive compactness by over-relying on talent' },
    ],
    correction: { ar: 'ثبّت قاعدة: 4 لاعبين خلف الكرة دائماً حين يكون الفريق متقدماً بالنتيجة.', en: 'Enforce 4 players goal-side whenever protecting a lead.' },
    exercises: [
      { ar: 'مباراة سيناريوهات 6v6 (متقدم 1-0 بآخر 4 دقائق / متأخر 0-1 بآخر 3 دقائق).', en: '6v6 scenario game (protecting 1-0 for 4 mins vs chasing 0-1 for 3 mins).' },
      { ar: 'تدريب تغيير الإيقاع: 4 تمريرات هادئة ثم اختراق بأقصى سرعة عند الإشارة.', en: 'Tempo-shift drill: 4 calm passes then explosive penetration on cue.' },
    ],
    slotOverrides: {
      cam: { behaviorProfile: { ar: 'قائد الإيقاع والروابط العلاقية الحرة', en: 'Adaptive Tempo & Relational #10' } },
      f2: { behaviorProfile: { ar: 'مهاجم متكيّف يتقارب للعمق ويضرب المساحة', en: 'Adaptive Link & Space Striker' } },
    },
  },

  // 8. 6v6 | 3-1-1 | Simeone
  {
    id: 'id_6v6_311_simeone',
    formatId: '6v6',
    formationId: '3-1-1',
    coachId: 'simeone',
    motionStyle: 'compact_block_counter',
    name: { ar: '3-1-1 الحصن المتماسك والمرتدة الحاسمة', en: '3-1-1 Iron Block & Clinical Counter' },
    philosophyLabel: { ar: 'سيميوني السداسي — جدار مغلق للعمق ومرتدات قاتلة', en: '6v6 Simeone — Sealed Central Fortress & Lethal Counters' },
    context: { ar: 'ضد أقوى فرق البطولة في 6v6 أو للحفاظ على تقدم حاسم في الدقائق الأخيرة.', en: 'Against powerhouse 6v6 opponents or protecting a crucial tournament lead.' },
    objective: { ar: 'إغلاق العمق تماماً بثلاثي الدفاع والمحور، دفع الخصم للأطراف، ومعاقبته بمرتدات منظمة.', en: 'Lock central lanes with the back 3 + pivot, push opponents wide, and strike clinically.' },
    traits: { ar: 'روح قتالية عالية، انضباط دفاعي حديدي، ومهاجم سريع يحسم من نصف فرصة.', en: 'Fierce mentality, iron defensive discipline, and a clinical counterattacking striker.' },
    inPos: {
      start: { ar: 'ثلاثي دفاعي صلب يؤمّن العمق مع محور ربط ذكي ومهاجم متحفّز على خط المنتصف.', en: 'Solid back 3 securing depth behind a disciplined pivot and poised striker.' },
      build: { ar: 'خروج عملي آمن نحو الظهير المفتوح أو تمريرة مباشرة لقدم المهاجم المثبّت.', en: 'Pragmatic, risk-free outlets to wide backs or directly into the striker’s feet.' },
      combos: { ar: 'إسناد سريع من ST للظهير المنطلق أو المحور القادم بـ 3 تمريرات حاسمة.', en: 'Quick striker layoffs to surging wing defenders or the pivot in 3 sharp passes.' },
      width: { ar: 'انطلاق ظهير واحد فقط على الطرف أثناء المرتدة مع بقاء ثنائي التأمين في الخلف.', en: 'Only one wide back surges on counters while two remain locked in rear cover.' },
      angles: { ar: 'ممرات خروج عمودية نظيفة بلا مخاطرة أمام منطقة جزائنا.', en: 'Clean vertical exit angles with zero risky square passes across our own box.' },
      rotations: { ar: 'ثبات دفاعي واضح مع انطلاقات تناوبية مدروسة للأظهرة عند الهجوم.', en: 'Clear defensive stability with disciplined alternating fullback surges.' },
      progression: { ar: 'مرتدة خاطفة من 3–4 تمريرات تستغل تقدم خصمنا بالكامل.', en: 'Rehearsed 3–4 pass counterattacks punishing over-committed opponents.' },
      finishing: { ar: 'إنهاء قاتل ومنضبط مع استغلال الكرات الثابتة والركلات الركنية بأقصى فعالية.', en: 'Ruthless finishing paired with lethal set-piece efficiency.' },
    },
    outPos: {
      shape: { ar: 'جدار 3-1-1 ضيق جداً أمام المنطقة يغلق كل زاوية تسديد مركزية.', en: 'Ultra-compact 3-1-1 wall protecting the box and blocking central shots.' },
      compact: { ar: 'لا تزيد المسافة بين ثلاثي الدفاع والمحور عن 5 أمتار عمودياً.', en: 'Maximum 5m vertical distance between the back 3 and holding pivot.' },
      press: { ar: 'عدم الانجرار للضغط العالي؛ مضاعفة الرقابة فوراً عند وصول الكرة للطرف.', en: 'No reckless high chasing; double-team immediately once the ball goes wide.' },
      cover: { ar: 'قلب الدفاع الأوسط يقود التغطية خلف الظهيرين بينما يغلق المحور قوس المنطقة.', en: 'Central CB sweeps behind both fullbacks while the pivot locks the arc.' },
      marking: { ar: 'حماية العمق أولاً، إغلاق خط التسديد، وقتال جماعي على كل كرة ثانية.', en: 'Protect center first, block shot lanes, and fight for every second ball.' },
      triggers: { ar: 'استلام الخصم قرب الخط الجانبي أو عودة ظهره للمرمى يطلق مصيدة 2 ضد 1.', en: 'Touchline reception or back-to-goal touch springs a fierce 2v1 trap.' },
      recovery: { ar: 'الجميع خلف الكرة خلال 3 ثوانٍ — لا يُسمح بأي تباطؤ دفاعي.', en: 'Everyone behind the ball within 3 seconds — zero jogging tolerated.' },
    },
    trans: {
      onLoss: { ar: 'إغلاق فوري للعمق بـ 4 لاعبين وإجبار الخصم على الهجوم ضد حائط منظم.', en: 'Snap immediately into a 4-man central wall forcing opponents into a set block.' },
      counterpress: { ar: 'تأخير قصير من ST والمحور فقط لإعطاء الثلاثي ثانية الانضباط.', en: 'Brief delay from ST and pivot only so the back 3 locks airtight.' },
      onWin: { ar: 'تمريرة أولى عمودية حاسمة نحو ST أو الجناح الصاعد قبل توازن الخصم.', en: 'Decisive first vertical pass into ST or the breaking wide defender.' },
      runs: { ar: 'انطلاقة انفجارية من ST وظهير الجهة المفتوحة في مسارين متباعدين.', en: 'Explosive sprints from ST and weak-side fullback splitting defenders.' },
      support: { ar: 'يبقى قلب الدفاع والظهير العكسي ثابتين دائماً ضد أي ارتداد مضاد.', en: 'Central CB and far fullback stay permanently anchored against re-counters.' },
      decision: { ar: 'الكفاءة قبل الاستعراض: إذا كانت زاوية التسديد مفتوحة سدد فوراً.', en: 'Efficiency over flair: if the shot lane opens, pull the trigger.' },
    },
    strengths: [
      { ar: 'أصعب منظومة للاختراق في 6v6 وتحبط أقوى الهجمات', en: 'Hardest 6v6 system to break down; frustrates elite attacks' },
      { ar: 'فعالية فتاكة في المرتدات والكرات الثابتة مع جهد بدني اقتصادي', en: 'Lethal on counters and set pieces with economical energy use' },
    ],
    weaknesses: [
      { ar: 'عزلة المهاجم الوحيد إذا لم يصعد المحور وأحد الأظهرة بسرعة', en: 'Lone striker can feel isolated if pivot and one fullback are slow to join' },
      { ar: 'خطر التسديدات البعيدة إذا تراجع المحور أكثر من اللازم داخل الصندوق', en: 'Risk of long-range shots if the pivot drops too deep into the box' },
    ],
    exploits: { ar: 'يسدد الخصم بكثافة من خارج المنطقة ويحاول فتح التكتل بتغييرات لعب سريعة.', en: 'Opponents fire shots from distance and whip fast switches to stretch the block.' },
    solutions: { ar: 'خروج فوري من المحور لإغلاق زاوية التسديد مع ترحيل سريع للثلاثي نحو الكرة.', en: 'Pivot steps out promptly onto shooters while the back 3 shifts laterally as one.' },
    leading: { ar: 'قفل كامل للعمق مع الاحتفاظ بـ ST كصمام أمان يمتص الضغط ويحصد الأخطاء.', en: 'Lock the center tight while ST holds the ball up to relieve pressure.' },
    trailing: { ar: 'تحويل الأظهرة لأجنحة هجومية ورفع الكتلة 10 أمتار للضغط في الوسط.', en: 'Push fullbacks high as wingers and raise the block 10m to press midfield.' },
    vsStronger: { ar: 'هذه الخطة صُممت بالضبط لهزيمة الخصم الأقوى — صبر حديدي ثم ضربة قاضية.', en: 'Built specifically to upset stronger teams — iron patience then a knockout break.' },
    coachingPoints: [
      { ar: '«أغلق العمق أولاً، ادفعهم للخط، واضربهم فور الافتكاك»', en: '“Seal the center first, force them wide, and punish the turnover.”' },
      { ar: 'المباراة تُكسب بالانضباط الجماعي في آخر 5 دقائق', en: 'Matches are won through collective discipline in the final 5 minutes.' },
    ],
    mustUnderstand: { ar: 'الدفاع المنظم ليس خوفاً — إنه فخ مدروس لصناعة أخطر المساحات خلف الخصم.', en: 'Compact defending isn’t fear — it’s a calculated trap opening lethal space behind.' },
    captain: { ar: 'يصرخ «ضمّوا للعمق!»، «اضغط الطرف 2 ضد 1!» و«مرتدة الآن!»', en: 'Commands “Stay narrow!”, “Double the flank!”, and “Counter now!”' },
    errors: [
      { ar: 'خروج قلب الدفاع الأوسط للمطاردة على الخط الجانبي وترك العمق فارغاً', en: 'Central CB chasing wide and leaving the middle unprotected' },
      { ar: 'تشتيت الكرة بعشوائية عند الافتكاك بدل البحث عن المهاجم الحر', en: 'Panicked clearances instead of finding the poised counter striker' },
    ],
    correction: { ar: 'بعد كل افتكاك، عيناك فوراً على المهاجم والطرف المفتوح في أول ثانية.', en: 'Every recovery starts with an instant scan to the striker and open flank.' },
    exercises: [
      { ar: 'تدريب 4 ضد 5 دفاعي: الحفاظ على نظافة الشباك 3 دقائق + هدف مضاعف من المرتدة.', en: '4v5 defensive siege drill: clean sheet for 3 mins + double reward on counter.' },
      { ar: 'تحول 3 تمريرات: افتكاك على الخط الجانبي ← إنهاء خلال 5 ثوانٍ.', en: '3-pass counter drill: sideline steal → finish within 5 seconds.' },
    ],
    slotOverrides: {
      cm: { behaviorProfile: { ar: 'قفل العمق ومُطلق المرتدات الحاسمة', en: 'Central Lock & Counter Launcher (#6)' } },
      st: { behaviorProfile: { ar: 'مهاجم المرتدة الصابر وحاسم أنصاف الفرص', en: 'Clinical Counterattacking Spearhead' } },
    },
  },

  // 9. 6v6 | 3-1-1 | Mourinho (2nd distinct identity on SAME 3-1-1!)
  {
    id: 'id_6v6_311_mourinho',
    formatId: '6v6',
    formationId: '3-1-1',
    coachId: 'mourinho',
    motionStyle: 'pragmatic_trap_switch',
    name: { ar: '3-1-1 الكمين البراغماتي والتحول الجراحي', en: '3-1-1 Pragmatic Mid-Trap & Surgical Break' },
    philosophyLabel: { ar: 'مورينيو السداسي — تحييد نقاط قوة الخصم وضرب ظهره بدقة', en: '6v6 Mourinho — Neutralize Threats & Surgical Transition Strike' },
    context: { ar: 'عندما تحلل خصماً يعتمد على لاعب واحد أو طرف واحد وتريد تفكيكه بخطة جراحية.', en: 'When facing an opponent reliant on one star or one flank and targeting their exact weakness.' },
    objective: { ar: 'نصب مصيدة ذكية في منتصف الملعب، تحييد مفتاح لعب الخصم، وإطلاق تحول جراحي فوري.', en: 'Set a calculated mid-block trap, neutralize their star, and launch surgical counters.' },
    traits: { ar: 'ذكاء خططي، التزام صارم بالمهام الفردية، وقدرة عالية على التمريرة الطولية الدقيقة.', en: 'Tactical intelligence, strict role discipline, and crisp vertical distribution.' },
    inPos: {
      start: { ar: 'تنظيم متماسك مع تمركز غير متماثل يستغل أضعف ظهير لدى الخصم.', en: 'Compact asymmetrical setup targeting the opponent’s weakest defensive flank.' },
      build: { ar: 'عدم المبالغة في البناء القصير تحت الضغط؛ كسر مباشر للوسط بتمريرة عمودية ذكية.', en: 'Zero needless build-up risk; direct vertical passes bypassing the first press.' },
      combos: { ar: 'تمريرة أولى لقدم ST أو للممر القطري نحو الجناح السريع المنطلق من الخلف.', en: 'First vertical pass into ST or diagonal release to the weak-side runner.' },
      width: { ar: 'استغلال الطرف العكسي الفارغ فور سحب دفاع الخصم نحو جهة واحدة.', en: 'Exploiting the open far flank immediately after drawing opponents to one side.' },
      angles: { ar: 'محور الارتكاز يفتح زاوية التمريرة الحاسمة فور الاستخلاص.', en: 'Holding pivot opens the immediate forward launch angle upon recovery.' },
      rotations: { ar: 'انطلاق غير متوقع لأحد الأظهرة نحو المساحة الفارغة خلف جناح الخصم المتقدّم.', en: 'Timed weak-side fullback raid exploiting space behind the opponent’s high winger.' },
      progression: { ar: 'انتقال خاطف من الدفاع لمنطقة الخصم بتمريرتين دقيقتين.', en: 'Surgical defence-to-box progression in two precise passes.' },
      finishing: { ar: 'استغلال أخطاء تمركز الخصم بتسديدات متقنة في الزوايا البعيدة.', en: 'Punishing transition disorganization with placed far-corner strikes.' },
    },
    outPos: {
      shape: { ar: 'كتلة متوسطة متماسكة (Mid-Block) تستدرج الخصم لمنتصف ملعبنا ثم تغلق عليه.', en: 'Compact mid-block inviting opponents into central traps before snapping shut.' },
      compact: { ar: 'مسافات محسوبة تغلق العمق وتترك للخصم تمريرات جانبية غير مؤذية.', en: 'Calculated spacing sealing central lanes while conceding harmless wide passes.' },
      press: { ar: 'ضغط انتقائي جراحي ينطلق لحظة وصول الكرة للاعب الأضعف فنياً لدى الخصم.', en: 'Selective surgical press triggered the moment their weakest passer gets the ball.' },
      cover: { ar: 'ثنائي التغطية يؤمّن العمق دائماً بينما يطارد المحور صانع لعب الخصم.', en: 'Rear cover pair locks central depth while the pivot shadows their #10.' },
      marking: { ar: 'تحييد مفتاح لعب الخصم برقابة شبه فردية داخل كتلة مناطقية.', en: 'Hybrid marking neutralizing their playmaker inside a zonal shell.' },
      triggers: { ar: 'استلام اللاعب الأقل مهارة لدى الخصم أو تمريرة عرضية بطيئة في الوسط.', en: 'Pass to the opponent’s weakest ball-player or a slow square pass.' },
      recovery: { ar: 'تأمين فوري لخط المرمى وإدارة ذكية للأخطاء التكتيكية بعيداً عن الصندوق.', en: 'Immediate goal-side recovery and smart tactical discipline outside the box.' },
    },
    trans: {
      onLoss: { ar: 'إغلاق فوري لأقصر طريق نحو المرمى وتنظيم الصفوف دون تشتت.', en: 'Shut the shortest path to goal immediately and reform without panic.' },
      counterpress: { ar: 'تأخير مقصود لحامل الكرة لـ 2 ثانية يمنح الكتلة وقت الإغلاق التام.', en: 'Deliberate 2-second carrier delay letting the defensive block lock shut.' },
      onWin: { ar: 'التمريرة الأولى الحاسمة فوراً نحو أضعف نقطة في ظهر الخصم.', en: 'Immediate decisive first pass straight into the opponent’s exposed weak side.' },
      runs: { ar: 'انطلاقة قطرية من ST وظهير واحد نحو القنوات المكشوفة.', en: 'Diagonal channel breaks from ST and the designated counter fullback.' },
      support: { ar: 'توازن حديدي في الخلف لحماية التقدم ومنع أي مغامرة غير محسوبة.', en: 'Iron rear security protecting leads with zero reckless gambling.' },
      decision: { ar: 'لا تمنح الخصم ما يريده: أبطئ حين يريد السرعة، واضرب حين يندفع.', en: 'Never give opponents what they want: slow them when frantic, strike when over-committed.' },
    },
    strengths: [
      { ar: 'تفكيك نقاط قوة الخصم بدقة وتحويل نقاط ضعفه لأهداف', en: 'Surgical neutralization of opponent strengths and targeting of weak links' },
      { ar: 'إدارة ذكية جداً للمباريات المغلقة والنتائج المتقاربة', en: 'Masterful game management in tight, decisive fixtures' },
    ],
    weaknesses: [
      { ar: 'يتطلب قراءة دقيقة لخصمك وتغييراً سريعاً إذا عدّل الخصم خطته', en: 'Requires accurate opponent scouting and quick in-game tweaks' },
      { ar: 'قد يقلّ الاستحواذ مما يتطلب تركيزاً دفاعياً متواصلاً', en: 'Lower possession share demands sustained defensive concentration' },
    ],
    exploits: { ar: 'يتجنب الخصم التمرير للمنطقة المفخخة ويلعب بتدوير صبور لإخراجنا من الكتلة.', en: 'Opponents avoid the trap lane and circulate patiently to pull us out.' },
    solutions: { ar: 'الحفاظ على الهدوء داخل الكتلة وعدم الاندفاع إلا عند إشارة المصيدة.', en: 'Stay patient inside the block and spring only on pre-agreed trap cues.' },
    leading: { ar: 'إدارة براغماتية متقنة: تضييق كل المساحات وكسب الكرات الثابتة في ملعب الخصم.', en: 'Pragmatic lock-down: choke space and win fouls/corners in their half.' },
    trailing: { ar: 'إضافة مهاجم ثانٍ بدفع أحد الأظهرة للأمام ورفع خط المصيدة.', en: 'Push one fullback forward as a second attacker and raise the trap line.' },
    vsStronger: { ar: 'ترك الاستحواذ العقيم لهم في الخلف ومعاقبتهم فور عبورهم خط المنتصف.', en: 'Concede sterile rear possession and punish them the instant they cross halfway.' },
    coachingPoints: [
      { ar: '«العب على نقاط ضعف الخصم، لا على إيقاعه»', en: '“Play against the opponent’s weaknesses, never to their rhythm.”' },
      { ar: 'التمريرة الأولى بعد الاستخلاص هي نصف الهدف', en: 'The first pass after winning the ball is half the goal.' },
    ],
    mustUnderstand: { ar: 'السيطرة على المساحة أهم من السيطرة على نسبة الاستحواذ.', en: 'Controlling space matters far more than controlling possession percentage.' },
    captain: { ar: 'يحدد الكمين: «اتركوا له اليسار، واضغطوا أول ما يستلم رقم 4!»', en: 'Sets the trap: “Show him left, jump the instant #4 receives!”' },
    errors: [
      { ar: 'الاندفاع الفردي خارج الكتلة قبل دخول الخصم لمنطقة الكمين', en: 'Jumping out individually before the opponent enters the trap zone' },
      { ar: 'تمرير الكرة للخلف بعد الافتكاك وإضاعة لحظة التحول المفتوحة', en: 'Passing backward after a steal and wasting the open counter window' },
    ],
    correction: { ar: 'حدّد هدف التمريرة الأولى مسبقاً قبل لحظة الافتكاك.', en: 'Pre-identify your first forward pass target before the steal happens.' },
    exercises: [
      { ar: 'كمين منتصف الملعب: إجبار الخصم على الدخول لمربع محدد ثم التحول خلال 4 ثوانٍ.', en: 'Midfield trap drill: funnel opponents into a marked square, then counter in 4s.' },
      { ar: 'تمرين «التمريرة الأولى الحاسمة» من الارتكاز نحو القنوات العكسية.', en: '“First decisive pass” drill from pivot into opposite-side breaking channels.' },
    ],
    slotOverrides: {
      d1: { behaviorProfile: { ar: 'ظهير تحول جراحي (ينطلق على الطرف الضعيف للخصم)', en: 'Surgical Counterattacking Weak-Side RB' } },
      cm: { behaviorProfile: { ar: 'مُعطّل صانع لعب الخصم ومُطلق التحول الأول', en: 'Pragmatic Playmaker-Marker & First-Pass Pivot' } },
    },
  },

  // 10. 6v6 | 1-3-1 | Sacchi
  {
    id: 'id_6v6_131_sacchi',
    formatId: '6v6',
    formationId: '1-3-1',
    coachId: 'sacchi',
    motionStyle: 'zonal_compact_slide',
    name: { ar: '1-3-1 الترحيل المناطقي المتزامن', en: '1-3-1 Synchronized Zonal Wave' },
    philosophyLabel: { ar: 'ساكي السداسي — كتلة مناطقية واحدة تتحرك مع الكرة كخيط مشدود', en: '6v6 Sacchi — One Synchronized Zonal Unit Moving on a String' },
    context: { ar: 'تنظيم جماعي راقٍ لـ 6v6 يحكم خط الوسط بـ 3 لاعبين متقاربين ويخنق المساحات.', en: 'Refined collective 6v6 structure ruling midfield with 3 tightly linked players.' },
    objective: { ar: 'تحريك اللاعبين الخمسة كوحدة مناطقية متزامنة تقلّص المسافات وتفرض ضغطاً جماعياً نظيفاً.', en: 'Shift all 5 outfielders as one synchronized zonal unit compressing spaces cleanly.' },
    traits: { ar: 'انضباط جماعي عالٍ، قراءة متزامنة لحركة الكرة، وتواصل صوتي مستمر.', en: 'High collective discipline, synchronized ball reading, and steady communication.' },
    inPos: {
      start: { ar: 'ثلاثي وسط متقارب (RW-CAM-LW) بين قلب الدفاع ورأس الحربة لصناعة تفوق في الوسط.', en: 'Tight midfield trio (RW-CAM-LW) between CB and ST dominating central zones.' },
      build: { ar: 'تمريرات قصيرة متقاربة تصعد بالفريق ككتلة واحدة منظمة.', en: 'Short linked passes advancing the whole unit together.' },
      combos: { ar: 'تمريرات مثلثية متقاربة في خط الوسط ثم تمريرة بينية لـ ST أو الطرف المندفع.', en: 'Close midfield triangles unlocking a slip pass to ST or the far winger.' },
      width: { ar: 'ثلاثي الوسط يمنح عرضاً متوازناً يفتح زوايا التمرير على الجانبين.', en: 'The midfield trio provides balanced width opening dual passing lanes.' },
      angles: { ar: 'مسافات متساوية (8–10م) تضمن وجود خيارين قريبين لكل حامل كرة.', en: 'Even 8–10m spacing ensuring two immediate options for every carrier.' },
      rotations: { ar: 'تحرك جماعي متناغم يصعد بالوسط عند تثبيت المهاجم لآخر مدافع.', en: 'Coordinated wave advancing midfield together as ST pins the last defender.' },
      progression: { ar: 'تقدّم متماسك يخنق الخصم في ملعبه ويجمع الكرات الثانية فوراً.', en: 'Cohesive progression pinning opponents deep and sweeping every second ball.' },
      finishing: { ar: 'دخول ثلاثي منظم للمنطقة مع تأمين دائم من قلب الدفاع والوسط العكسي.', en: 'Organized 3-man box entry backed by CB and weak-side midfield cover.' },
    },
    outPos: {
      shape: { ar: 'ترحيل مناطقي متزامن نحو جهة الكرة يحوّل 1-3-1 لحاجز ثلاثي مائل بلا فجوات.', en: 'Synchronized lateral shift toward the ball turning 1-3-1 into a seamless zonal screen.' },
      compact: { ar: 'أقصر مسافة ممكنة بين قلب الدفاع والمهاجم (كتلة واحدة مشدودة).', en: 'Minimum distance between CB and ST — one taut horizontal and vertical unit.' },
      press: { ar: 'ضغط جماعي متزامن حين يدخل الخصم المنطقة المحددة لا ضغط فردي معزول.', en: 'Collective synchronized press on zone entry — never isolated solo chasing.' },
      cover: { ar: 'عندما يضغط الطرف الأيمن، يرحّل الوسط المركزي والطرف الأيسر للعمق فوراً.', en: 'When right wide player presses, center mid and left wide shift inward immediately.' },
      marking: { ar: 'المرجع الأول هو الكرة والمساحة والزميل — لا مطاردة عمياء للخصوم.', en: 'Ball, space, and teammate are the references — never blind chasing.' },
      triggers: { ar: 'دخول الكرة لأحد الأطراف أو تمريرة عكسية تحت الضغط.', en: 'Ball entering a flank channel or pressured backward pass.' },
      recovery: { ar: 'انكماش جماعي متوازن يحفظ المسافات بين الخطوط طوال الارتداد.', en: 'Balanced collective drop maintaining exact inter-line spacing.' },
    },
    trans: {
      onLoss: { ar: 'الكتلة أصلاً متقاربة، لذا يبدأ الضغط الجماعي من لحظة الفقد تلقائياً.', en: 'Because the unit is already compact, collective pressing starts automatically.' },
      counterpress: { ar: 'إغلاق فوري لخطوط التمرير الثلاثية حول الكرة كشبكة مناطقية.', en: 'Immediate closure of passing triangles around the ball like a zonal net.' },
      onWin: { ar: 'توسيع سريع لثلاثي الوسط وإطلاق الهجمة للأمام بتمريرة سريعة.', en: 'Instant expansion of the midfield trio paired with crisp forward distribution.' },
      runs: { ar: 'ركضات متزامنة من الطرفين مع المهاجم لصناعة تفوق 3 ضد 2.', en: 'Synchronized runs by both wide mids alongside ST creating 3v2 overloads.' },
      support: { ar: 'يبقى قلب الدفاع والوسط المركزي مترابطين لتأمين كل ارتداد.', en: 'CB and central midfielder stay connected to lock out counterattacks.' },
      decision: { ar: 'تحرّك مع الكرة والزميل: إذا تقدّم الخط، اصعد معه كوحدة واحدة.', en: 'Move with ball and teammate: when the line shifts, move as one unit.' },
    },
    strengths: [
      { ar: 'سيطرة مطلقة على خط الوسط في 6v6 واختفاء الفجوات بين الخطوط', en: 'Total midfield mastery in 6v6 with zero gaps between lines' },
      { ar: 'أعلى كفاءة دفاعية مناطقية بأقل جهد بدني مهدر', en: 'Peak zonal defensive efficiency with minimal wasted running' },
    ],
    weaknesses: [
      { ar: 'تأخر لاعب واحد في الترحيل الجانبي يفتح ممرّاً قطرياً خلفه', en: 'One player lagging on a lateral shift opens a diagonal seam behind' },
      { ar: 'مسؤولية كبيرة على قلب الدفاع الوحيد إذا انكشف الطرفان معاً', en: 'Heavy burden on the lone CB if both wide mids get caught too high' },
    ],
    exploits: { ar: 'ينقل الخصم الكرة سريعاً من أقصى اليمين لأقصى اليسار لاختبار سرعة الترحيل.', en: 'Opponents whip rapid flank-to-flank switches testing lateral shift speed.' },
    solutions: { ar: 'البدء بالترحيل لحظة انطلاق التمريرة في الهواء لا بعد استلام الخصم لها.', en: 'Begin shifting the instant the pass leaves the foot, not after it arrives.' },
    leading: { ar: 'تضييق ثلاثي الوسط للداخل وتقليل اندفاع الأطراف خلف المهاجم.', en: 'Pinch the midfield trio inward and curb wing surges ahead of the ball.' },
    trailing: { ar: 'رفع الكتلة بأكملها 8 أمتار وزيادة كثافة ثلاثي الوسط حول الصندوق.', en: 'Push the entire unit 8m higher to camp around the opponent box.' },
    vsStronger: { ar: 'الالتزام الصارم بالترحيل المناطقي لإغلاق العمق وإجبارهم على التسديد البعيد.', en: 'Strict zonal sliding sealing the middle and forcing low-percentage shots.' },
    coachingPoints: [
      { ar: '«تحركوا كحبل واحد مربوط بالكرة — لا فجوة تزيد عن 8 أمتار»', en: '“Move like one rope tied to the ball — no gap wider than 8m.”' },
      { ar: 'ابدأ الترحيل والكرة ما زالت في طريقها لا بعد وصولها', en: 'Start sliding while the ball travels, not after it lands.' },
    ],
    mustUnderstand: { ar: 'التفوق الجماعي والتقارب يهزمان المهارة الفردية في الملاعب الصغيرة.', en: 'Collective compactness beats isolated individual flair on small pitches.' },
    captain: { ar: 'يقود الترحيل بصوت واحد: «يمين معاً!»، «شمال معاً!»، «اطلع خط!»', en: 'Conducts the wave: “Shift right!”, “Shift left!”, “Step up together!”' },
    errors: [
      { ar: 'تخلّف الطرف العكسي على الخط الجانبي البعيد بدل الضمّ للعمق', en: 'Far winger staying wide on the touchline instead of tucking inside' },
      { ar: 'اندفاع لاعب وسط وحده للضغط تاركاً ثغرة خلفه', en: 'One midfielder jumping solo and opening a hole behind' },
    ],
    correction: { ar: 'تمرين «الترحيل بلا كرة»: تحرّك الفريق كاملاً حسب إشارة المدرب يميناً ويساراً.', en: 'Shadow-play shifting drill moving all 5 outfielders together on coach cues.' },
    exercises: [
      { ar: 'تمرين الحبل المناطقي: 4 لاعبين يتحركون مترابطين لإغلاق التمرير العمودي ضد 5.', en: 'Zonal-cord drill: 4 defenders sliding in sync to block split passes vs 5.' },
      { ar: 'مباراة 6v6 تُحتسب فيها نقطة إضافية عند افتكاك الكرة بتغطية ثلاثية.', en: '6v6 rewarding bonus points for steals achieved with a compact 3-man screen.' },
    ],
    slotOverrides: {
      cm: { behaviorProfile: { ar: 'مايسترو الترحيل المناطقي وميزان الخطوط', en: 'Zonal Slide Conductor & Midfield Anchor' } },
      cb: { behaviorProfile: { ar: 'قائد خط الدفاع المناطقي وموجّه الكتلة', en: 'Zonal Back-Line Commander' } },
    },
  },
];

const SEEDS_7V7: SmallSidedSeed[] = [
  // 11. 7v7 | 2-3-1 | Guardiola
  {
    id: 'id_7v7_231_guardiola',
    formatId: '7v7',
    formationId: '2-3-1',
    coachId: 'guardiola',
    motionStyle: 'positional_third_man',
    name: { ar: '2-3-1 شبكة الممرات الخمسة', en: '2-3-1 Five-Lane Positional Grid' },
    philosophyLabel: { ar: 'اللعب التمركزي 7v7 — استغلال العرض الأكبر وأنصاف المساحات', en: '7v7 Positional Play — Wider Lanes & Half-Space Triangles' },
    context: { ar: 'ملعب 7v7 الأوسع يسمح ببناء تمركزي متكامل مع أجنحة عريضة وصانع لعب حر.', en: '7v7’s wider pitch unlocks full positional build-up with wide wingers and a central #10.' },
    objective: { ar: 'تثبيت أجنحة الخصم بعرض RW/LW وفتح أنصاف المساحات لصناعة مثلثات الرجل الثالث.', en: 'Pin opponents wide with RW/LW and unlock half-space third-man triangles.' },
    traits: { ar: 'قلبا دفاع يجيدان التمرير، صانع لعب ذكي، وجناحان يلتزمان بالعرض.', en: 'Ball-playing center backs, calm #10, and disciplined touchline wingers.' },
    inPos: {
      start: { ar: 'انقسام CBs لعرض منطقة الجزاء مع تقدّم GK لتشكيل قاعدة ثلاثية 3 ضد 2.', en: 'CBs split wide of the box with GK stepping up to build a 3v2 base.' },
      build: { ar: 'استدراج ضغط الخصم ثم تمرير حاد لـ CAM أو ST لإطلاق الرجل الثالث.', en: 'Bait the press, then punch firmly into CAM or ST to unlock the third man.' },
      combos: { ar: 'مثلثات طرفية (CB ← RW ← CAM) تغير اتجاه اللعب بسلاسة نحو الطرف الحر.', en: 'Wide triangles (CB → RW → CAM) switching effortlessly to the isolated far wing.' },
      width: { ar: 'RW وLW يمسكان الخطين الجانبيين تماماً لمضاعفة مساحة العمق في 7v7.', en: 'RW and LW hug both touchlines to maximize central 7v7 half-spaces.' },
      angles: { ar: 'توزيع مثالي على 5 ممرات طولية يمنع أي تداخل ويضمن زوايا قطرية دائمة.', en: 'Textbook 5-lane occupation eliminating overlap and guaranteeing diagonal angles.' },
      rotations: { ar: 'تقدّم أحد قلبي الدفاع لنصف المساحة بينما يغطي CAM أو المدافع الآخر.', en: 'One CB carries into the half-space while the partner and CAM balance rear cover.' },
      progression: { ar: 'سحب الخصم لطرف واحد ثم تغيير لعب قطري سريع لعزل الجناح المقابل 1 ضد 1.', en: 'Overload one flank, then whip a diagonal switch isolating the far winger 1v1.' },
      finishing: { ar: 'اختراق الخط الجانبي وتمريرة عكسية أرضية لـ ST أو القادم من نصف المساحة.', en: 'Byline cutbacks across the box for ST or the arriving half-space runner.' },
    },
    outPos: {
      shape: { ar: 'تشكيل 2-3-1 متماسك مع بقاء ثنائي الدفاع وCAM كقاعدة دفاع وقائي.', en: 'Structured 2-3-1 mid-block with both CBs and CAM anchoring rest defence.' },
      compact: { ar: 'ضمّ الجناحين للداخل عند فقدان الكرة لغلق أنصاف المساحات تماماً.', en: 'Wingers tuck sharply inward on turnover to seal both half-spaces.' },
      press: { ar: 'ضغط منظم يوجّه الخصم لطرف واحد ويغلق زاوية التمرير العكسي.', en: 'Structured press herding opponents onto one touchline and cutting switches.' },
      cover: { ar: 'تأمين مستمر بـ 2+1 في الخلف لمنع المرتدات السريعة في المساحات الأكبر لـ 7v7.', en: 'Constant 2+1 rear cover neutralizing counters across 7v7’s wider spaces.' },
      marking: { ar: 'حماية العمق أولاً وتضييق زوايا التمرير الأمامية.', en: 'Central space protection first, denying vertical passes into feet.' },
      triggers: { ar: 'تمريرة للطرف أو استلام بظهر الملعب يشعل حصاراً ثلاثياً.', en: 'Touchline pass or back-to-goal control springs a 3-player press.' },
      recovery: { ar: 'ارتداد سريع للأجنحة لتحويل الشكل إلى 4-1-1 دفاعياً عند الحاجة.', en: 'Prompt winger recovery morphing into a solid 4-1-1 shell when pressed.' },
    },
    trans: {
      onLoss: { ar: 'ضغط عكسي فوري حول الكرة لمدة 4 ثوانٍ بفضل القرب التمركزي.', en: 'Immediate 4-second counterpress leveraging close positional support.' },
      counterpress: { ar: 'خنق التمريرة الأولى للأمام بينما يحمي قلبا الدفاع العمق.', en: 'Smother the first forward pass while both CBs guard central depth.' },
      onWin: { ar: 'إخراج الكرة من الزحام للطرف العكسي الفارغ بأول تمريرتين.', en: 'Escape pressure into the wide-open far lane within two passes.' },
      runs: { ar: 'تمديد سريع للأجنحة وتثبيت ST لقلبي دفاع الخصم.', en: 'Rapid winger width expansion while ST pins opposing defenders.' },
      support: { ar: 'تشكيل فوري للدفاع الوقائي (2 CB + CAM) خلف الهجمة.', en: 'Instant 2+1 rest-defence lock behind the attacking wave.' },
      decision: { ar: 'اختر اللاعب الحر في الممر المفتوح؛ الصبر يصنع الانفراد.', en: 'Find the spare man in the open lane — patience creates clean chances.' },
    },
    strengths: [
      { ar: 'استغلال مثالي لعرض ملعب 7v7 عبر عزل الأجنحة 1 ضد 1', en: 'Optimal use of 7v7 pitch width isolating wingers 1v1' },
      { ar: 'توازن رائع بين الاستحواذ المنظّم والدفاع الوقائي', en: 'Superb balance between structured control and rest defence' },
    ],
    weaknesses: [
      { ar: 'المساحات الكبيرة خلف الأجنحة إذا تأخر ارتدادهما في 7v7', en: 'Large flanks exposed if wingers are slow tracking back in 7v7' },
      { ar: 'ضغط شديد على CAM إذا أُغلق عليه وحيداً في العمق', en: 'Heavy marking on CAM if teammates don’t create central angles' },
    ],
    exploits: { ar: 'يضغط الخصم بشراسة على CAM ويستهدف المساحة خلف الجناح المتقدّم.', en: 'Opponents crowd CAM and attack the channel behind an advanced winger.' },
    solutions: { ar: 'هبوط ST كممرر بديل أو صعود أحد CBs لمساندة الوسط وتخفيف الضغط عن CAM.', en: 'Drop ST as an alternate wall or step one CB up to relieve CAM.' },
    leading: { ar: 'الاحتفاظ بالكرة بتدوير هادئ على الممرات الخمسة دون مغامرة.', en: 'Keep sterile calm possession across all 5 lanes with zero risk.' },
    trailing: { ar: 'دفع الجناحين داخل الصندوق وإدخال أحد المدافعين لصناعة اللعب.', en: 'Crash both wingers into the box and step a CB into playmaking.' },
    vsStronger: { ar: 'إشراك الحارس في البناء لكسر ضغطهم والتحكم بوتيرة اللعب.', en: 'Use GK +1 build-up to bypass their press and dictate match speed.' },
    coachingPoints: [
      { ar: '«الممرات الخمسة في 7v7 تمنحك دائماً لاعباً حراً — اصبر حتى تجده»', en: '“Five lanes in 7v7 always guarantee a spare man — be patient to find him.”' },
      { ar: 'تغيير اللعب السريع هو أقصر طريق لكسر التكتل في 7v7', en: 'Fast flank switches are the quickest lockpick in 7v7.' },
    ],
    mustUnderstand: { ar: 'عرض الأجنحة هو ما يفتح العمق لـ CAM وST.', en: 'Winger width is what opens the inside pockets for CAM and ST.' },
    captain: { ar: 'ينادي «امسك الخط!»، «غيّر اللعب!» و«أمّنوا 2+1!»', en: 'Calls “Hold the touchline!”, “Switch it!”, and “Lock 2+1!”' },
    errors: [
      { ar: 'دخول الجناحين معاً للعمق وتضييق الملعب على CAM', en: 'Both wingers drifting inside and choking CAM’s space' },
      { ar: 'التمرير العرضي البطيء دون استدراج أي مدافع', en: 'Slow sideways balls failing to move the opponent block' },
    ],
    correction: { ar: 'ضع علامات مخروطية على الممرات في التمرين لتعزيز الانضباط المكاني.', en: 'Use lane cones in training to reinforce 5-corridor discipline.' },
    exercises: [
      { ar: 'لعبة الممرات الخمسة 6 ضد 6: الهدف يُضاعف بعد تغيير اللعب من طرف لآخر.', en: '5-lane 6v6 game awarding double goals after a full flank-to-flank switch.' },
      { ar: 'روندو 5 ضد 3 بممر أوسط لتدريب الرجل الثالث وتفريغ CAM.', en: '5v3 positional rondo training third-man passes into CAM.' },
    ],
    slotOverrides: {
      cm: { behaviorProfile: { ar: 'مايسترو أنصاف المساحات ومُحرّك التبديلات (#10)', en: 'Half-Space Maestro & Switch Hub (#10)' } },
      rm: { behaviorProfile: { ar: 'جناح عرض أقصى (عزل 1 ضد 1 على الخط الأيمن)', en: 'Touchline Width Isolator (RW)' } },
    },
  },

  // 12. 7v7 | 2-3-1 | Klopp (2nd distinct identity on SAME 7v7 2-3-1!)
  {
    id: 'id_7v7_231_klopp',
    formatId: '7v7',
    formationId: '2-3-1',
    coachId: 'klopp',
    motionStyle: 'gegenpress_vertical',
    name: { ar: '2-3-1 الموجة العكسية والانطلاق المباشر', en: '2-3-1 High-Wave Gegenpress' },
    philosophyLabel: { ar: 'الضغط العكسي 7v7 — حصار الأطراف واندفاع ثلاثي خاطف', en: '7v7 Gegenpress — Touchline Traps & Three-Man Vertical Surge' },
    context: { ar: 'لاستغلال سرعة الأجنحة ولياقة الوسط في ملعب 7v7 المفتوح بدون تسلل.', en: 'Harnessing wing pace and midfield energy on 7v7’s larger no-offside pitch.' },
    objective: { ar: 'اصطياد الكرة في منتصف ملعب الخصم بـ 3 لاعبين والانطلاق المباشر نحو المرمى.', en: 'Trap opponents in their half with 3 pressers and explode vertically to goal.' },
    traits: { ar: 'أجنحة سريعة تقطع للعمق، صانع لعب مقاتل، ومدافعون جريئون في الصعود.', en: 'Fast inside-cutting wingers, combative #10, and brave front-foot defenders.' },
    inPos: {
      start: { ar: 'RW وLW يبدآن أضيق قليلاً في أنصاف المساحات للانقضاض المباشر خلف الدفاع.', en: 'RW and LW start narrower in half-spaces ready to knife straight behind defence.' },
      build: { ar: 'تمرير عمودي مباشر يكسر الخط الأول نحو ST أو الجناح القاطع.', en: 'Direct vertical balls breaking the first line into ST or cutting wingers.' },
      combos: { ar: 'تمريرات سريعة بين ST وCAM تفتح قنوات الانطلاق للأجنحة.', en: 'Quick ST–CAM flicks launching both wingers down inside channels.' },
      width: { ar: 'انطلاق أحد المدافعين أو توسّع جناح واحد أثناء سقوط المهاجم.', en: 'Selective wide width while the opposite winger crashes the box as a second #9.' },
      angles: { ar: 'ترابط عمودي قصير يضمن الفوز بالكرة الثانية ومواصلة الهجوم.', en: 'Tight vertical links guaranteeing second-ball dominance.' },
      rotations: { ar: 'هبوط ST للربط بينما يقطع RW وLW نحو قلب المنطقة.', en: 'ST drops to link while RW and LW slash diagonally toward goal.' },
      progression: { ar: 'تحول خاطف من الافتكاك إلى تسديدة خلال 5 ثوانٍ.', en: 'Lightning progression from recovery to shot in under 5 seconds.' },
      finishing: { ar: 'اختراقات قطرية سريعة ومتابعة شرسة لكل كرة مرتدة.', en: 'Diagonal channel finishes and fierce rebound poaching.' },
    },
    outPos: {
      shape: { ar: 'كتلة ضغط عالية متقدمة (2-3-1 ضيقة) تغلق العمق وتدفع الخصم للخط الجانبي.', en: 'High narrow 2-3-1 pressing block funneling play into touchline traps.' },
      compact: { ar: 'صعود قلبي الدفاع لمنتصف الملعب لتقليص المسافة خلف الوسط.', en: 'Both CBs squeeze up to halfway eliminating midfield gaps.' },
      press: { ar: 'كمين ثلاثي على الطرف بقيادة ST والجناح القريب وCAM.', en: '3-man sideline ambush led by ST, ball-side winger, and CAM.' },
      cover: { ar: 'الجناح العكسي يضمّ للعمق ليغلق تغيير اللعب بينما يغطي قلبا الدفاع.', en: 'Far winger tucks centrally to cut switches while CBs guard depth.' },
      marking: { ar: 'ضغط حاد على الكرة وقطع كل خيارات التمرير القريبة.', en: 'Aggressive ball-pressure choking all nearby short exits.' },
      triggers: { ar: 'اللمسة الثقيلة، التمريرة العرضية، أو استلام الظهير قرب الخط.', en: 'Heavy touch, square pass, or wide defender reception near the line.' },
      recovery: { ar: 'ارتداد جماعي انفجاري إن كُسر الضغط خلال الثواني الخمس الأولى.', en: 'Explosive collective sprint back if bypassed past 5 seconds.' },
    },
    trans: {
      onLoss: { ar: 'انقضاض فوري بـ 3 لاعبين حول نقطة الفقد قبل أن يرفع الخصم رأسه.', en: 'Instant 3-man swarm around the turnover before the opponent looks up.' },
      counterpress: { ar: 'قاعدة 5 ثوانٍ صارمة: افتكاك عالٍ أو إجبار على تشتيت عشوائي.', en: 'Strict 5-second rule: steal high or force a panicked clearance.' },
      onWin: { ar: 'انطلاق عمودي مباشر نحو المرمى دون أي تردد.', en: 'Zero-delay vertical burst straight toward goal.' },
      runs: { ar: 'ركضات متقاطعة سريعة من الثلاثي الهجومي في ظهر الدفاع المكشوف.', en: 'Crisscrossing sprints by the front three behind unsettled defenders.' },
      support: { ar: 'تقدّم CAM والمدافع القريب لالتقاط أي كرة مرتدة.', en: 'CAM and near CB step up to recycle any deflected clearance.' },
      decision: { ar: 'سرعة التنفيذ تهزم التنظيم — مرّر للأمام فور الرؤية.', en: 'Speed of execution beats set blocks — pass forward on sight.' },
    },
    strengths: [
      { ar: 'خلق موجات ضغط متتالية ترهق وتكسر دفاع الخصم في 7v7', en: 'Sustained pressing waves that break 7v7 opponents down' },
      { ar: 'استغلال فتاك لغياب التسلل في 7v7 عبر انطلاقات الأجنحة القطرية', en: 'Lethal exploitation of no-offside 7v7 via diagonal wing runs' },
    ],
    weaknesses: [
      { ar: 'مساحات كبيرة خلف الدفاع العالي في ملعب 7v7 الأكبر', en: 'Bigger spaces behind the high line on 7v7 pitches' },
      { ar: 'تراجع الحدة البدنية في الشوط الثاني دون تدوير منضبط', en: 'Intensity dip in the second half without disciplined rotations' },
    ],
    exploits: { ar: 'يرسل الخصم كرات قطرية طويلة خلف خط الدفاع المتقدم.', en: 'Opponents launch long diagonal balls behind our high CBs.' },
    solutions: { ar: 'يقظة الحارس القشّاش وإبقاء قلب الدفاع الأسرع أعمق بمترين للتأمين.', en: 'Alert sweeper-keeper plus keeping the quicker CB 2m deeper as cover.' },
    leading: { ar: 'خفض خط الضغط لمنتصف الملعب وضرب المساحات بالمرتدات السريعة.', en: 'Lower the press line to halfway and punish space on fast breaks.' },
    trailing: { ar: 'مضاعفة الضغط العكسي وإدخال 4 لاعبين حول منطقة الخصم.', en: 'Double down on counterpressing and swarm 4 players around their box.' },
    vsStronger: { ar: 'توقيت موجات الضغط عند إشارات واضحة لتجنب الاستنزاف المجاني.', en: 'Trigger pressing waves on clear cues only to conserve fuel.' },
    coachingPoints: [
      { ar: '«الجناحان في 7v7 مهاجمان داخليان لحظة التحول — هاجما المرمى مباشرة!»', en: '“In 7v7 transitions, wingers become inside strikers — attack goal directly!”' },
      { ar: 'ارفع خط الدفاع مع الضغط وإلا ستتسع الفجوة في الوسط', en: 'Squeeze the back two up with the press or midfield gaps open.' },
    ],
    mustUnderstand: { ar: 'الضغط العكسي هو أقصر طريق لصناعة الفرص دون الحاجة لـ 15 تمريرة.', en: 'Counterpressing creates prime chances without needing 15 passes.' },
    captain: { ar: 'يقود الإيقاع: «5 ثوانٍ حصار!»، «اقطع للداخل!» و«ارفع الخط!»', en: 'Drives intensity: “5-second swarm!”, “Cut inside!”, “Squeeze up!”' },
    errors: [
      { ar: 'بقاء الأجنحة ملتصقة بالخط الجانبي بعيداً عن المرمى أثناء التحول', en: 'Wingers hugging the touchline instead of driving inside on breaks' },
      { ar: 'تأخر قلبي الدفاع في الصعود مما يمنح الخصم مساحة واسعة بين الخطوط', en: 'CBs dropping passively and opening a massive gap behind midfield' },
    ],
    correction: { ar: 'اربط حركة قلبي الدفاع بخط وسط الملعب كحد أدنى أثناء الضغط العالي.', en: 'Anchor both CBs to at least halfway whenever the front four press.' },
    exercises: [
      { ar: 'موجات تحول 6 ضد 6: هدف مضاعف إذا سُجّل خلال 6 ثوانٍ من الافتكاك.', en: '6v6 wave game: double goals when scored within 6 seconds of recovery.' },
      { ar: 'تدريب كمين الخط الجانبي 3 ضد 2 مع إنهاء قطري سريع للأجنحة.', en: '3v2 touchline trap drill ending in diagonal inside-winger finishes.' },
    ],
    slotOverrides: {
      rm: { behaviorProfile: { ar: 'مهاجم جناح داخلي وصيّاد ضغط عكسي', en: 'Inside-Cutting Gegenpress Winger (RW)' } },
      lm: { behaviorProfile: { ar: 'مهاجم جناح داخلي قاطع نحو القائم البعيد', en: 'Inside-Cutting Far-Post Winger (LW)' } },
    },
  },

  // 13. 7v7 | 2-3-1 | Wenger (3rd distinct identity on SAME 7v7 2-3-1!)
  {
    id: 'id_7v7_231_wenger',
    formatId: '7v7',
    formationId: '2-3-1',
    coachId: 'wenger',
    motionStyle: 'fluid_wall_pass',
    name: { ar: '2-3-1 السيمفونية الهجومية والمجموعات', en: '2-3-1 Fluid Combination Play' },
    philosophyLabel: { ar: 'انسيابية فينغر 7v7 — توازن العرض والعمق ولمسات 1-2 الساحرة', en: '7v7 Wenger — Harmonic Width, Depth & Quick 1-2 Interplay' },
    context: { ar: 'تشكيلة هجومية انسيابية لـ 7v7 تجمع بين متعة التمرير السريع وفعالية اختراق العمق.', en: 'Expressive 7v7 attacking identity blending crisp one-touch flow with ruthless penetration.' },
    objective: { ar: 'تفكيك دفاعات 7v7 المتماسكة بتمريرات «خذ وهات» متناغمة وانطلاقات بدون كرة.', en: 'Unlock organized 7v7 defenses via rhythmic give-and-gos and blind-side runs.' },
    traits: { ar: 'لاعبون مهاريون، صانع لعب مبدع، وتحركات متزامنة بلا كرة.', en: 'Technical passers, inventive #10, and intelligent synchronized off-ball runners.' },
    inPos: {
      start: { ar: 'رباعي هجومي متناغم (RW-CAM-LW-ST) يجد مساحات تمرير مريحة بفضل عرض 7v7.', en: 'Harmonic front four (RW-CAM-LW-ST) thriving in 7v7’s generous passing corridors.' },
      build: { ar: 'تمريرات أرضية سلسة عبر CAM لإطلاق إيقاع اللعب من لمسة واحدة.', en: 'Silky grounded progression into CAM to spark one-touch rhythm.' },
      combos: { ar: 'سلاسل «خذ وهات» متبادلة بين CAM والجناح والمهاجم لكسر قلب الدفاع.', en: 'Interlocking wall passes between CAM, winger, and striker splitting CBs.' },
      width: { ar: 'توازن رائع بين العرض الطبيعي للأجنحة والاختراق القطري في الزاوية العمياء.', en: 'Natural wide balance paired with blind-side diagonal box runs.' },
      angles: { ar: 'تقارب ذكي حول منطقة الخصم يخلق 3 خيارات تمرير من لمسة واحدة.', en: 'Intelligent proximity around the box providing 3 one-touch options.' },
      rotations: { ar: 'تبادل حر ومنظّم بين CAM والجناحين في الثلث الأخير.', en: 'Fluid creative rotations among CAM and both wingers in the final third.' },
      progression: { ar: 'تدرّج ناعم وسريع يخترق بين الخطوط دون الحاجة لكرات طويلة.', en: 'Smooth, rapid progression threading between lines on the ground.' },
      finishing: { ar: 'تمريرات بينية قاتلة داخل الصندوق وإنهاء أنيق في الزوايا.', en: 'Incisive through-balls inside the box finished cleanly into corners.' },
    },
    outPos: {
      shape: { ar: 'كتلة وسطى مرنة تعتمد على قراءة التمريرات وقطع الكرة بالاستباق.', en: 'Flexible mid-block reading passes and winning possession by anticipation.' },
      compact: { ar: 'تقارب وسط الملعب لحماية العمق مع جاهزية الأجنحة للانطلاق.', en: 'Compact central screen keeping wingers poised to break smoothly.' },
      press: { ar: 'ضغط متوسط منظم دون اندفاع عشوائي يكشف المساحات الخلفية.', en: 'Measured mid-block pressing without reckless over-commitment.' },
      cover: { ar: 'ثنائي الدفاع يحفظ التوازن العمقي مع مساندة CAM في وسط الملعب.', en: 'Both CBs maintain rear depth while CAM screens central lanes.' },
      marking: { ar: 'حماية ممرات التمرير البيني واستباق الكرات المتوسطة.', en: 'Blocking through-ball lanes and intercepting midfield passes.' },
      triggers: { ar: 'تمريرة جانبية مترددة أو لمسة غير دقيقة في منتصف الملعب.', en: 'Hesitant square ball or loose touch in midfield.' },
      recovery: { ar: 'عودة سلسة ومنضبطة للأجنحة لغلق الممرات الخارجية.', en: 'Disciplined winger recovery shutting wide progression.' },
    },
    trans: {
      onLoss: { ar: 'إغلاق فوري لممر العمق عبر CAM وتأخير حامل الكرة لثانيتين.', en: 'CAM immediately seals the central lane and delays the carrier.' },
      counterpress: { ar: 'ضغط تقني قصير لاستعادة الكرة إذا فقدت وسط مثلث قريب.', en: 'Brief technical counterpress when lost inside a tight triangle.' },
      onWin: { ar: 'تمريرة أولى ناعمة للأمام تشعل سلسلة 1-2 سريعة نحو المرمى.', en: 'Crisp first forward pass igniting a fluid 1-2 break toward goal.' },
      runs: { ar: 'انطلاقات متزامنة بدون كرة في الزوايا العمياء للمدافعين.', en: 'Coordinated off-ball runs darting into defenders’ blind sides.' },
      support: { ar: 'بقاء قلبي الدفاع في توازن ذكي مع صعود أحدهما فقط عند الأمان.', en: 'Both CBs preserve balance, stepping up only when safely covered.' },
      decision: { ar: 'اختر اللمسة الواحدة والانطلاقة الذكية بدل المراوغة البطيئة.', en: 'Pick one-touch interplay and smart movement over slow solo dribbling.' },
    },
    strengths: [
      { ar: 'صناعة فرص عالية الجودة من قلب الصندوق ضد أي دفاع متكتل', en: 'Generates high-quality central chances against any low block' },
      { ar: 'توازن جمالي وفعّال يمتّع اللاعبين ويرفع تناغم الفريق', en: 'Joyful, cohesive attacking rhythm that elevates team chemistry' },
    ],
    weaknesses: [
      { ar: 'قد يتعرض الفريق للمرتدات إذا انشغل الجميع بالهجوم الجمالي', en: 'Exposed to counters if too many players commit to final-third interplay' },
      { ar: 'تحتاج حسماً أمام المرمى لتجنب إهدار الفرص بالتمرير الزائد', en: 'Needs clinical shooting discipline to avoid over-passing in the box' },
    ],
    exploits: { ar: 'يدافع الخصم بخشونة وتكتل ضيق لقطع إيقاع اللمسة الواحدة.', en: 'Opponents defend physically and compactly to disrupt one-touch rhythm.' },
    solutions: { ar: 'توسيع اللعب بسرعة للأجنحة ثم ضرب العمق بتغيير إيقاع مفاجئ.', en: 'Stretch play wide rapidly, then penetrate with sudden tempo shifts.' },
    leading: { ar: 'الاحتفاظ بانسيابية التمرير في وسط الملعب وإبقاء 3 لاعبين للتأمين الخلفي.', en: 'Maintain fluid midfield possession with 3 players securely behind the ball.' },
    trailing: { ar: 'زيادة حرية التبادل الهجومي وإطلاق تسديدات فورية بعد كل «خذ وهات».', en: 'Unleash attacking rotations and shoot immediately off every wall pass.' },
    vsStronger: { ar: 'امتصاص الضغط في الوسط ثم ضربهم بهجمات مرتدة انسيابية من 3 تمريرات.', en: 'Absorb midfield pressure and counter with silky 3-pass combinations.' },
    coachingPoints: [
      { ar: '«اللاعب بدون كرة هو من يصنع التمريرة — تحرّك في الزاوية العمياء!»', en: '“The off-ball runner creates the pass — attack the blind side!”' },
      { ar: 'جمال التمرير يكتمل بالتسديدة الحاسمة لا بتمريرة إضافية', en: 'Great passing finishes with a clinical strike, not one pass too many.' },
    ],
    mustUnderstand: { ar: 'المجموعات السريعة تتطلب حركة فورية بعد كل تمريرة دون وقوف.', en: 'Quick combinations require immediate movement after every single pass.' },
    captain: { ar: 'يوجّه «لمسة وتحرّك!» و«حافظوا على التوازن الخلفي!»', en: 'Calls “Touch and move!” and “Keep rear balance!”' },
    errors: [
      { ar: 'الوقوف لمشاهدة التمريرة بدل الجري لاستلام الرد', en: 'Standing still to admire a pass instead of sprinting for the return' },
      { ar: 'محاولة الدخول بالكرة للشباك بتمريرة زائدة داخل الست ياردات', en: 'Trying to walk the ball into the net with an extra pass inside 6 yards' },
    ],
    correction: { ar: 'اشترط تسديدة حاسمة فور كسر آخر مدافع بأول «خذ وهات».', en: 'Mandate an immediate finish the moment the first wall pass beats the line.' },
    exercises: [
      { ar: 'تمرين مجموعات 4 ضد 3 على قوس المنطقة بحد أقصى لمستين لكل لاعب.', en: '4v3 final-third combination drill with a strict 2-touch cap.' },
      { ar: 'لعبة 7v7 مصغرة تُمنح فيها نقطة إضافية لأي هدف يأتي بعد تمريرة 1-2.', en: '7v7 game awarding bonus goals for finishes directly off 1-2 wall passes.' },
    ],
    slotOverrides: {
      cm: { behaviorProfile: { ar: 'صانع المجموعات والإبداع الحر (#10)', en: 'Creative One-Touch Playmaker (#10)' } },
      st: { behaviorProfile: { ar: 'مهاجم حائط 1-2 وقنّاص التمريرات البينية', en: 'Wall-Pass Link & Through-Ball Finisher' } },
    },
  },

  // 14. 7v7 | 3-2-1 | Simeone
  {
    id: 'id_7v7_321_simeone',
    formatId: '7v7',
    formationId: '3-2-1',
    coachId: 'simeone',
    motionStyle: 'compact_block_counter',
    name: { ar: '3-2-1 الجدار الحديدي والمرتدة الصاعقة', en: '3-2-1 Compact Wall & Counter' },
    philosophyLabel: { ar: 'سيميوني 7v7 — خطّان متلاحمان (3+2) ومرتدات منظمة', en: '7v7 Simeone — Tight 3+2 Banks & Rehearsed Counters' },
    context: { ar: 'أقوى بنية دفاعية في 7v7 لحماية المرمى في المباريات الحاسمة وضد الفرق الهجومية.', en: 'The toughest 7v7 defensive shell for decisive tournament fixtures vs attacking sides.' },
    objective: { ar: 'بناء خطين متلاحمين يغلقان العمق وأنصاف المساحات تماماً، ثم معاقبة الخصم بمرتدات حاسمة.', en: 'Form two airtight banks sealing central and half-space lanes, then counter clinically.' },
    traits: { ar: 'انضباط دفاعي، شراسة في الالتحامات، وقدرة عالية على الانطلاق المرتد.', en: 'Defensive discipline, fierce dueling, and sharp counterattacking transitions.' },
    inPos: {
      start: { ar: 'ثلاثي دفاعي متماسك أمامه محوران يربطان اللعب ويؤمنان صعود أحد الأظهرة.', en: 'Compact back 3 behind a disciplined double pivot launching selective overlaps.' },
      build: { ar: 'بناء عملي آمن يخرج الكرة بسرعة من الضغط نحو الطرف المفتوح أو ST.', en: 'Pragmatic build-up escaping pressure rapidly to wide backs or ST.' },
      combos: { ar: 'إسناد ST لأحد محوري الوسط المتقدمين وانطلاق الظهير على الخارج.', en: 'ST layoffs to a surging midfielder paired with an outside fullback burst.' },
      width: { ar: 'يتكفل ظهير جهة الكرة بالعرض بينما يثبت الظهير العكسي مع CB لتأمين العمق.', en: 'Ball-side fullback provides width while far fullback tucks in with CB.' },
      angles: { ar: 'زوايا تمرير آمنة وعمودية بلا تمريرات عرضية خطرة في منطقتنا.', en: 'Safe vertical angles with zero risky square passes in our own third.' },
      rotations: { ar: 'صعود محور واحد لمساندة ST بينما يحرس المحور الثاني وسط الملعب.', en: 'One midfielder surges alongside ST while the partner guards midfield.' },
      progression: { ar: 'مرتدة عمودية منظمة بـ 3–4 تمريرات حادة نحو المرمى.', en: 'Rehearsed 3–4 pass vertical counters straight toward goal.' },
      finishing: { ar: 'كفاءة عالية في إنهاء الهجمات المرتدة وإتقان الكرات الثابتة.', en: 'Clinical counter finishing plus rehearsed set-piece routines.' },
    },
    outPos: {
      shape: { ar: 'خطّان حديديان (3 دفاع + 2 وسط) ضيقان جداً يغلقان كل ممرات العمق.', en: 'Two iron banks (3 defenders + 2 mids) sealing every central lane.' },
      compact: { ar: 'المسافة بين الخطين لا تزيد عن 7 أمتار — لا مكان للاستلام بين الخطوط.', en: 'Under 7m between banks — zero room for opponents between the lines.' },
      press: { ar: 'دفع الخصم للأطراف ثم مضاعفة الرقابة (ظهير + وسط) لافتكاك الكرة.', en: 'Funnel wide, then clamp 2v1 (fullback + near mid) on the touchline.' },
      cover: { ar: 'تغطية مزدوجة من CB والمحور العكسي خلف كل التحام طرفي.', en: 'Double cover from CB and far midfielder behind every wide duel.' },
      marking: { ar: 'رقابة صارمة داخل الصندوق وإغلاق تام لزوايا التسديد المركزية.', en: 'Fierce box marking and airtight blocking of central shot lanes.' },
      triggers: { ar: 'خروج الكرة للخط الجانبي أو لمسة غير مستقرة في وسط الملعب.', en: 'Ball played to the touchline or heavy midfield touch.' },
      recovery: { ar: 'التزام صارم بعودة المحورين والأظهرة خلف الكرة خلال 3 ثوانٍ.', en: 'Mandatory 3-second recovery by both pivots and fullbacks behind the ball.' },
    },
    trans: {
      onLoss: { ar: 'تحول فوري لكتلة 3-2 الضيقة ومنع أي اختراق مركزي.', en: 'Snap immediately into the tight 3-2 wall blocking central penetration.' },
      counterpress: { ar: 'تأخير قصير في وسط الملعب لمنح الثلاثي ثانية قفل الصندوق.', en: 'Brief midfield delay allowing the back 3 to lock the box.' },
      onWin: { ar: 'انفجار مرتد منضبط نحو ST وأقرب محور وظهير الجهة المفتوحة.', en: 'Disciplined counter surge through ST, nearest pivot, and open fullback.' },
      runs: { ar: 'ركضات عمودية حادة من ST والمحور المنطلق لخلق تفوق 3 ضد 2.', en: 'Sharp vertical breaks from ST and surging mid creating 3v2s.' },
      support: { ar: 'بقاء 3 لاعبين للتأمين الخلفي دائماً حمايةً من الارتداد العكسي.', en: 'Always retain 3 rear cover players against re-counters.' },
      decision: { ar: 'لا تهدر المرتدة بتمريرة معقدة — العمق المباشر أولاً.', en: 'Never waste a break with fancy passes — strike directly first.' },
    },
    strengths: [
      { ar: 'صلابة دفاعية شبه مستحيلة الكسر بفضل ثنائي الارتكاز أمام ثلاثي الدفاع', en: 'Near-impenetrable solidity with two pivots shielding a back three' },
      { ar: 'مرتدات سريعة وموثوقة تحسم المباريات الكبرى في 7v7', en: 'Reliable, lethal counters deciding big 7v7 tournament ties' },
    ],
    weaknesses: [
      { ar: 'محدودية الكثافة الهجومية أمام المرمى إذا تأخر دعم المحورين', en: 'Limited box presence if midfielders are slow to join attacks' },
      { ar: 'ضغط مستمر على الكتلة إذا أهدَرنا الكرة سريعاً بعد الاستخلاص', en: 'Sustained defensive siege if we surrender possession too quickly' },
    ],
    exploits: { ar: 'يحاصرنا الخصم بعرضيات متكررة وتسديدات بعيدة لكسر التكتل.', en: 'Opponents bombard crosses and long shots to crack the low block.' },
    solutions: { ar: 'خروج فوري لأقرب محور لمنع التسديد وتأمين الكرة الثانية أمام المنطقة.', en: 'Nearest pivot closes shooters immediately while the partner sweeps rebounds.' },
    leading: { ar: 'تثبيت الكتلة الدفاعية 3-2-1 تماماً وقتل إيقاع الخصم بالانضباط.', en: 'Lock the 3-2-1 wall completely and suffocate opponent momentum.' },
    trailing: { ar: 'تحرير الظهيرين كجناحين ودفع محور ثانٍ للصندوق لتحويل الشكل إلى 1-3-2.', en: 'Unleash both fullbacks as wingers and push a pivot into the box.' },
    vsStronger: { ar: 'السلاح المثالي لامتصاص ضغط الخصم الأقوى وخطف الفوز بمرتدة نظيفة.', en: 'Ideal weapon to soak up superior pressure and steal victory on the break.' },
    coachingPoints: [
      { ar: '«لا تسمح بأي تمريرة داخل مثلث الـ 3+2 — اجعلهم يلعبون حولنا فقط»', en: '“Allow zero passes inside the 3+2 box — force them strictly around us.”' },
      { ar: 'كل افتكاك هو شرارة هجمة مرتدة بـ 3 لاعبين', en: 'Every clean tackle ignites a rehearsed 3-man counter.' },
    ],
    mustUnderstand: { ar: 'تلاحم الخطين في 3-2-1 يجعل ملعب 7v7 يبدو ضيقاً وخانقاً للخصم.', en: 'Tight 3-2-1 spacing makes the wider 7v7 court feel suffocating.' },
    captain: { ar: 'يوحّد الخطين: «ضمّوا المسافة!»، «2 ضد 1 على الخط!» و«انطلق يا هجوم!»', en: 'Unites both banks: “Close the gap!”, “Double the line!”, “Break now!”' },
    errors: [
      { ar: 'اتساع المسافة بين ثلاثي الدفاع والمحورين فتنفتح مساحة #10 للخصم', en: 'Gap opening between back 3 and pivots, handing free space to their #10' },
      { ar: 'اندفاع كلا المحورين في المرتدة وترك العمق عارياً', en: 'Both pivots sprinting forward on a break, leaving midfield bare' },
    ],
    correction: { ar: 'التزم بقاعدة التناوب: محور ينطلق للهجوم والمحور الثاني يحرس العمق.', en: 'Enforce strict pivot alternation: one joins the break, one locks the center.' },
    exercises: [
      { ar: 'لعبة 6 ضد 7 دفاعية لتعزيز تلاحم خطي 3+2 ومضاعفة الرقابة على الأطراف.', en: '6v7 overload defence drill perfecting 3+2 compactness and wide traps.' },
      { ar: 'مرتدة 4 ثوانٍ من استخلاص الظهير حتى تسديدة المهاجم.', en: '4-second counter drill from fullback steal to striker finish.' },
    ],
    slotOverrides: {
      m1: { behaviorProfile: { ar: 'محور قفل العمق ومساند المرتدة الأول', en: 'Central Lock & First Counter Runner (RCM)' } },
      m2: { behaviorProfile: { ar: 'محور الحراسة الخلفية ومانع التسديد البعيد', en: 'Deep Shield & Shot-Lane Blocker (LCM)' } },
    },
  },

  // 15. 7v7 | 3-2-1 | Mourinho (2nd distinct identity on SAME 7v7 3-2-1!)
  {
    id: 'id_7v7_321_mourinho',
    formatId: '7v7',
    formationId: '3-2-1',
    coachId: 'mourinho',
    motionStyle: 'pragmatic_trap_switch',
    name: { ar: '3-2-1 الكمين الأوسط والانتقال العكسي', en: '3-2-1 Pragmatic Mid-Trap & Switch' },
    philosophyLabel: { ar: 'مورينيو 7v7 — مصيدة وسط ذكية وتبديل خاطف للجهة الضعيفة', en: '7v7 Mourinho — Calculated Mid-Trap & Weak-Side Punishment' },
    context: { ar: 'خطة عملية محكمة في 7v7 لاستدراج الخصم لجهة واحدة ثم ضرب الجهة العكسية الفارغة.', en: 'Calculated 7v7 game plan luring opponents to one side before punishing the far flank.' },
    objective: { ar: 'إغلاق العمق بكتلة وسطى مرنة، افتكاك الكرة في منتصف الملعب، وضرب الطرف العكسي بتمريرتين.', en: 'Control midfield traps, win turnovers centrally, and strike the open far side in two passes.' },
    traits: { ar: 'موزّع كرات دقيق في الوسط، ظهير سريع للانطلاق العكسي، ومهاجم ذكي بالتحرك.', en: 'Accurate midfield distributor, rapid weak-side fullback, and smart striker.' },
    inPos: {
      start: { ar: 'هيكل 3-2-1 متوازن مع تمركز جاهز للانطلاق السريع على الجهة العكسية للخصم.', en: 'Balanced 3-2-1 poised to explode down the opponent’s weaker flank.' },
      build: { ar: 'تمريرات عملية نظيفة تتجاوز الضغط الأول إلى ST أو المحور الحر.', en: 'Risk-free vertical outlets bypassing the first press into ST or free pivot.' },
      combos: { ar: 'استخلاص على اليمين ← تمريرة وسطية ← كرة قطرية فورية لظهير اليسار المنطلق.', en: 'Right-side steal → central release → instant diagonal ball to the left fullback.' },
      width: { ar: 'عزل الظهير العكسي في مساحة شاسعة مستغلين عرض 7v7.', en: 'Isolating the weak-side fullback in vast space across 7v7 width.' },
      angles: { ar: 'المحوران يؤمّنان زاوية التمريرة القطرية الحاسمة فور الاستخلاص.', en: 'Double pivot guarantees the instant diagonal launch angle.' },
      rotations: { ar: 'سحب ST لقلبي الدفاع نحو جهة الكرة لفتح ممر عمودي للظهير المقابل.', en: 'ST drags defenders ball-side to open a runway for the far fullback.' },
      progression: { ar: 'انتقال جراحي قليل اللمسات يستغل تقدم أجنحة الخصم.', en: 'Low-touch surgical progression punishing high opposing wingers.' },
      finishing: { ar: 'إنهاء مباشر من انطلاقات القائم البعيد أو انفرادات عمودية.', en: 'Direct far-post finishes or clean vertical breakaways.' },
    },
    outPos: {
      shape: { ar: 'كتلة وسطى منظمة عند خط المنتصف تستدرج الخصم ثم تنقضّ في المربع المستهدف.', en: 'Organized mid-block near halfway baiting opponents into targeted trap zones.' },
      compact: { ar: 'توازن دقيق يمنع التمريرات البينية ويضبط إيقاع المباراة.', en: 'Measured spacing blocking through-balls and dictating tempo.' },
      press: { ar: 'ضغط انتقائي جراحي عند دخول الكرة للاعب الخصم الأقل قدرة تحت الضغط.', en: 'Surgical selective pressing triggered on the opponent’s weakest ball-handler.' },
      cover: { ar: 'قلب الدفاع والظهير العكسي يؤمنان العمق بينما يغلق المحوران التمرير للأمام.', en: 'CB and far fullback lock depth while both pivots seal forward lanes.' },
      marking: { ar: 'مراقبة مخصّصة لصانع لعب الخصم مع دفاع مناطقي منظم لبقية الخطوط.', en: 'Targeted shadowing of the opposing #10 within a zonal framework.' },
      triggers: { ar: 'استلام الخصم في المربع المحدد أو تمريرة عرضية بطيئة في الوسط.', en: 'Entry into the designated trap zone or slow midfield square ball.' },
      recovery: { ar: 'إغلاق هادئ ومنضبط يمنع الفوضى ويحمي التقدم.', en: 'Calm, disciplined recovery protecting leads without chaos.' },
    },
    trans: {
      onLoss: { ar: 'تأخير فوري لحامل الكرة وإغلاق ممر التمريرة البينية للعمق.', en: 'Instant ball-carrier delay sealing the central through-ball lane.' },
      counterpress: { ar: 'انتقائي فقط عند التمركز المثالي وإلا تنظيم فوري للكتلة الوسطى.', en: 'Selective only when numbers favor us; otherwise snap into mid-block.' },
      onWin: { ar: 'التمريرة الأولى الحاسمة للعمق أو التبديل القطري الفوري.', en: 'Decisive first forward pass or instant diagonal weak-side switch.' },
      runs: { ar: 'ركضات عمودية متزامنة من ST والظهير العكسي في المساحات الفارغة.', en: 'Synchronized sprints by ST and far fullback into exposed flanks.' },
      support: { ar: 'تأمين مستمر بـ 3 لاعبين خلف الكرة.', en: 'Permanent 3-player rear insurance.' },
      decision: { ar: 'أولوية قصوى للفعالية وحماية التقدم على حساب الاستحواذ العقيم.', en: 'Ruthless efficiency and lead protection over sterile possession.' },
    },
    strengths: [
      { ar: 'استغلال مذهل لعرض 7v7 عبر التبديل القطري السريع بعد الافتكاك', en: 'Brilliant exploitation of 7v7 width via immediate post-steal switches' },
      { ar: 'تحييد كامل لخطة الخصم وفرض إيقاع المباراة الذي تريده', en: 'Neutralizes opponent game plans and enforces your chosen tempo' },
    ],
    weaknesses: [
      { ar: 'يعتمد نجاحه على دقة التمريرة الأولى القطرية فور الافتكاك', en: 'Depends heavily on accuracy of the first diagonal launch pass' },
      { ar: 'يتطلب التزاماً تكتيكياً عالياً بعدم الاندفاع المبكر', en: 'Requires high tactical restraint to avoid jumping traps early' },
    ],
    exploits: { ar: 'يرفض الخصم التقدم ويمرر في الخلف محاولاً استدراجنا للأمام.', en: 'Opponents refuse to advance and pass across their back line to bait us.' },
    solutions: { ar: 'عدم الانجرار عند التعادل أو التقدم؛ ورفع خط المصيدة فقط عند التأخر.', en: 'Refuse the bait when level/leading; raise the trap line only when trailing.' },
    leading: { ar: 'إدارة بارعة للدقائق الأخيرة بإغلاق الوسط وضرب المساحات المكشوفة.', en: 'Clinical late-game control locking midfield and punishing empty space.' },
    trailing: { ar: 'دفع أحد المحورين كصانع لعب ثانٍ وإشراك الظهيرين في العرضيات.', en: 'Push one pivot forward as a second creator and unleash both fullbacks.' },
    vsStronger: { ar: 'امتصاص ثقتهم في البناء ثم صدمهم بتبديلات قطرية خاطفة.', en: 'Absorb their build-up confidence then stun them with rapid diagonal breaks.' },
    coachingPoints: [
      { ar: '«استخلص هنا، واضرب الجهة المقابلة الفارغة قبل أن يلتفتوا»', en: '“Win it here, hit the empty far flank before they even turn.”' },
      { ar: 'التمريرة الأولى هي مفتاح التحول الجراحي', en: 'The very first pass defines the surgical transition.' },
    ],
    mustUnderstand: { ar: 'المصيدة البراغماتية تكسبك المباراة بأقل عدد ممكن من الأخطاء.', en: 'Pragmatic traps win matches by minimizing mistakes and maximizing transitions.' },
    captain: { ar: 'يضبط الكمين: «انتظروا بالمنتصف!» و«اقلب اللعب للطرف الفاضي!»', en: 'Directs: “Hold at halfway!” and “Switch to the open flank!”' },
    errors: [
      { ar: 'الهجوم في نفس الجهة المزدحمة بعد الافتكاك بدل قلب اللعب', en: 'Forcing play into the crowded steal side instead of switching wide' },
      { ar: 'التراجع العشوائي لمنطقة الست ياردات بدلاً من الكتلة الوسطى', en: 'Dropping too deep into the box instead of holding the mid-trap' },
    ],
    correction: { ar: 'درّب المحورين على النظرة المسبقة للظهير العكسي قبل لحظة الافتكاك.', en: 'Train both pivots to pre-scan the weak-side fullback before steals.' },
    exercises: [
      { ar: 'تدريب «الافتكاك والتبديل القطري» 5 ضد 5 في ملعب عريض.', en: '5v5 “steal-and-switch” wide-court drill rewarding far-flank breaks.' },
      { ar: 'كمين المنتصف مع تحول جراحي بحد أقصى 3 تمريرات.', en: 'Midfield trap drill with a strict 3-pass surgical finish limit.' },
    ],
    slotOverrides: {
      lb: { behaviorProfile: { ar: 'ظهير التحول العكسي السريع (ضارب الجهة الفارغة)', en: 'Weak-Side Transition Raider (LB)' } },
      m2: { behaviorProfile: { ar: 'مطلق التمريرة القطرية الجراحية الأولى', en: 'Surgical First-Switch Distributor (LCM)' } },
    },
  },

  // 16. 7v7 | 3-2-1 | Sacchi (3rd distinct identity on SAME 7v7 3-2-1!)
  {
    id: 'id_7v7_321_sacchi',
    formatId: '7v7',
    formationId: '3-2-1',
    coachId: 'sacchi',
    motionStyle: 'zonal_compact_slide',
    name: { ar: '3-2-1 الكتلة المناطقية المتزامنة', en: '3-2-1 Synchronized Zonal Block' },
    philosophyLabel: { ar: 'ساكي 7v7 — ترحيل جماعي منضبط وضغط مناطقي متقارب', en: '7v7 Sacchi — Synchronized Zonal Shifting & Compressed Lines' },
    context: { ar: 'للفرق المنظمة التي تريد التحكم الكامل في المساحات عبر الترحيل الجماعي المتقن في 7v7.', en: 'For disciplined 7v7 squads mastering space through synchronized collective shifting.' },
    objective: { ar: 'تحريك ثلاثي الدفاع وثنائي الوسط والمهاجم ككتلة مناطقية واحدة تخنق كل الممرات.', en: 'Shift the 3-2-1 lines as one synchronized zonal unit choking every corridor.' },
    traits: { ar: 'انضباط جماعي، فهم حاد للمسافات بين الخطوط، وتواصل دفاعي مستمر.', en: 'Collective discipline, sharp inter-line spacing, and constant communication.' },
    inPos: {
      start: { ar: 'انتشار متوازن ومنتظم يبقي مسافات التمرير قصيرة وسلسة عبر كل الخطوط.', en: 'Even, balanced spacing keeping passing distances crisp across all lines.' },
      build: { ar: 'تدرّج جماعي هادئ يصعد بالفريق كاملاً للحفاظ على التقارب.', en: 'Cohesive team progression moving all lines up together.' },
      combos: { ar: 'تمريرات مثلثية بين الظهير والمحور والمهاجم لفتح أنصاف المساحات.', en: 'Fullback–pivot–striker triangles unlocking half-space lanes.' },
      width: { ar: 'عرض متزن دون ترك فجوات عمودية بين الأظهرة والوسط.', en: 'Balanced width maintaining tight vertical links between backs and mids.' },
      angles: { ar: 'ترابط مثلثي دائم يمنع عزل أي حامل كرة.', en: 'Permanent triangular connectivity preventing isolated ball carriers.' },
      rotations: { ar: 'حركة موجية جماعية تصعد بالوسط وتغلق الارتدادات مبكراً.', en: 'Collective wave advancing midfield and smothering clearances early.' },
      progression: { ar: 'تقدّم متدرّج يدفع الخصم تدريجياً للخلف نحو منطقته.', en: 'Methodical progression pushing opponents steadily back into their third.' },
      finishing: { ar: 'تمريرات بينية منضبطة وموجة تسديد ثانية من قوس المنطقة.', en: 'Disciplined cutbacks and second-wave strikes from the box edge.' },
    },
    outPos: {
      shape: { ar: 'ترحيل جماعي كامل نحو جهة الكرة يحفظ مسافات متساوية بين كل اللاعبين.', en: 'Full collective lateral slide toward the ball keeping uniform spacing.' },
      compact: { ar: 'ضغط طول وعرض الملعب في كتلة لا تتجاوز 20 متراً.', en: 'Compressing length and width into a tight 20m zonal unit.' },
      press: { ar: 'ضغط مناطقي متزامن حين تدخل الكرة نصف ملعبنا أو الخط الجانبي.', en: 'Synchronized zonal pressing upon ball entry into our zones.' },
      cover: { ar: 'تغطية مائلة (Diagonal Cover) خلف كل لاعب يخرج لمواجهة الكرة.', en: 'Diagonal cover behind every player stepping out to engage.' },
      marking: { ar: 'تغليب الكرة والمساحة والزميل على المطاردة الفردية العشوائية.', en: 'Ball, space, and teammate prioritized over erratic individual chasing.' },
      triggers: { ar: 'دخول الكرة للثلث الأوسط أو تمريرة جانبية مقروءة.', en: 'Ball entering the middle zone or predictable lateral pass.' },
      recovery: { ar: 'ارتداد جماعي موزون يبقي الخطوط مشدودة كخيط واحد.', en: 'Balanced unit recovery keeping all lines taut on one string.' },
    },
    trans: {
      onLoss: { ar: 'ضغط جماعي متقارب فوري يستفيد من قصر المسافات بين خطوطنا.', en: 'Instant compact pressing powered by tight inter-line distances.' },
      counterpress: { ar: 'شبكة مناطقية تغلق زوايا التمرير الأمامية حول الكرة.', en: 'Zonal net shutting forward passing lanes around the ball.' },
      onWin: { ar: 'انتشار سريع وموزون لفتح زوايا التمرير الأمامية.', en: 'Quick, balanced expansion opening forward progression angles.' },
      runs: { ar: 'انطلاقات متناغمة من ST وأحد المحورين والظهير القريب.', en: 'Harmonized runs by ST, near pivot, and ball-side fullback.' },
      support: { ar: 'ارتباط دائم بين الدفاع والوسط لتأمين أي ارتداد.', en: 'Constant defence-midfield link locking out counterattacks.' },
      decision: { ar: 'التزامن أولاً: تحرّك مع زميلك لا بمعزل عنه.', en: 'Synchronization first: always move in relation to your teammate.' },
    },
    strengths: [
      { ar: 'أعلى درجة تنظيم وتغطية مناطقية في 7v7 بلا أي فجوات', en: 'Highest zonal coordination in 7v7 with zero structural holes' },
      { ar: 'حماية مزدوجة من الأخطاء الفردية بفضل التغطية القطرية الدائمة', en: 'Insulated from individual errors via constant diagonal cover' },
    ],
    weaknesses: [
      { ar: 'يحتاج تدريباً جماعياً متكرراً لضبط توقيت الترحيل السداسي', en: 'Needs collective rehearsal to perfect 6-outfielder slide timing' },
      { ar: 'قد يعاني أمام التبديلات السريعة الطويلة إن تباطأ الترحيل', en: 'Tested by rapid long switches if lateral sliding lags' },
    ],
    exploits: { ar: 'تبديل الكرة بأقصى سرعة من اليمين لليسار لفتح ثغرة قبل اكتمال الترحيل.', en: 'Fast touchline-to-touchline switches trying to beat our lateral slide.' },
    solutions: { ar: 'انطلاق الترحيل لحظة حركة قدم الممرّر وليس بعد وصول الكرة.', en: 'Initiate the slide on the passer’s backswing, not after arrival.' },
    leading: { ar: 'تثبيت الكتلة المناطقية في وسط الملعب وإغلاق كل الزوايا.', en: 'Anchor the zonal block in midfield and seal every passing lane.' },
    trailing: { ar: 'رفع الكتلة المناطقية بأكملها 10 أمتار لخنق الخصم في ملعبه.', en: 'Shift the entire zonal block 10m higher to suffocate opponent build-up.' },
    vsStronger: { ar: 'الترحيل الجماعي المتقن يلغي تفوقهم الفردي ويحرمهم من المساحة.', en: 'Sharp collective sliding cancels their individual talent by erasing space.' },
    coachingPoints: [
      { ar: '«الجميع يتحرك معاً يميناً ويساراً وأماماً وخلفاً — لا لاعب منفرد»', en: '“Everyone shifts together left, right, up, back — never solo.”' },
      { ar: 'الظهير العكسي يغلق نصف المساحة لا الخط الجانبي الفارغ', en: 'The far fullback guards the half-space, not empty grass.' },
    ],
    mustUnderstand: { ar: 'الوحدة الجماعية أقوى من أي مهارة فردية معزولة.', en: 'Collective unity defeats isolated individual skill every time.' },
    captain: { ar: 'يقود التزامن: «ارحل يمين!»، «ضمّ شمال!»، «اطلعوا خط واحد!»', en: 'Guides synchronization: “Slide right!”, “Tuck left!”, “Step up as one!”' },
    errors: [
      { ar: 'وقوف الظهير البعيد واسعاً بعيداً عن قلب الدفاع مما يفتح فجوة مركزية', en: 'Far fullback standing too wide, opening a gap beside the CB' },
      { ar: 'اندفاع محور واحد للأمام دون صعود بقية الكتلة', en: 'One pivot stepping up alone without the rest of the block' },
    ],
    correction: { ar: 'تمرين «ظل الكرة» بدون خصم لضبط المسافات المتساوية بين الـ 6 لاعبين.', en: 'Unopposed shadow-ball shifting drill locking exact spacing across all 6 outfielders.' },
    exercises: [
      { ar: 'لعبة الترحيل المناطقي 6 ضد 6: ممنوع استقبال الخصم أي تمريرة داخل مربع العمق.', en: '6v6 zonal-slide game penalizing any opponent pass received inside the central box.' },
      { ar: 'تمرين تغيير اللعب السريع وقياس زمن إغلاق الكتلة (أقل من ثانيتين).', en: 'Fast-switch reaction drill timing full-unit lateral closure under 2 seconds.' },
    ],
    slotOverrides: {
      cb: { behaviorProfile: { ar: 'قائد الكتلة المناطقية وميزان الترحيل', en: 'Zonal Block Commander (CB)' } },
      rb: { behaviorProfile: { ar: 'ظهير ترحيل مناطقي (يغلق العمق عند انتقال الكرة يساراً)', en: 'Zonal-Sliding Fullback (RB)' } },
    },
  },

  // 17. 7v7 | 2-2-2 | Cruyff
  {
    id: 'id_7v7_222_cruyff',
    formatId: '7v7',
    formationId: '2-2-2',
    coachId: 'cruyff',
    motionStyle: 'total_rotation',
    name: { ar: '2-2-2 التبادل الشامل والمثلثات المزدوجة', en: '2-2-2 Total Fluid Dual-Triangles' },
    philosophyLabel: { ar: 'كرويف 7v7 — مثلثات مزدوجة مترابطة وتبادل مراكز شامل', en: '7v7 Cruyff — Interlocking Dual Triangles & Total Rotations' },
    context: { ar: 'تشكيلة 2-2-2 المتوازنة في 7v7 تتحول تحت فلسفة كرويف لشبكة مثلثات دوّارة مستحيلة المراقبة.', en: '7v7’s balanced 2-2-2 transforms under Cruyff into an unmarkable web of rotating triangles.' },
    objective: { ar: 'كسر جمود خطوط 2-2-2 بتبادل متواصل بين الدفاع والوسط والهجوم لخلق تفوق مكاني دائم.', en: 'Break 2-2-2’s flat lines via nonstop rotations creating permanent spatial superiority.' },
    traits: { ar: 'لاعبون متعددو الأدوار يجيدون الاستلام واللعب بالقدمين والتغطية المتبادلة.', en: 'Versatile players comfortable rotating across lines and covering mutually.' },
    inPos: {
      start: { ar: 'كسر الخطوط المسطحة فوراً عبر تمركز قطري متدرّج مع إشراك الحارس (+1).', en: 'Immediately stagger flat lines diagonally while GK steps up as +1.' },
      build: { ar: 'تدوير سلس يفتح ممر التمرير القطري لأحد لاعبي الوسط أو المهاجم الهابط.', en: 'Smooth circulation unlocking diagonal passes to midfield or a dropping forward.' },
      combos: { ar: 'مثلثان متناغمان على اليمين واليسار يتصلان عبر المهاجم الهابط.', en: 'Twin right/left triangles connected seamlessly by a dropping striker.' },
      width: { ar: 'انفتاح أحد المهاجمين ولاعب الوسط العكسي لتمديد الملعب لأقصى حد.', en: 'One striker and opposite midfielder stretch width to the maximum.' },
      angles: { ar: 'لا خطوط مسطحة أبداً — كل لاعب يقف على ارتفاع مختلف عن زميله.', en: 'Zero flat lines — every teammate staggers at a different height.' },
      rotations: { ar: 'هبوط RS للوسط يصاحبه اختراق RCM للعمق وصعود RCB لدعم الوسط.', en: 'RS drops into midfield as RCM darts forward and RCB steps into support.' },
      progression: { ar: 'تفكيك كامل للرقابة الفردية واختراق مريح عبر أنصاف المساحات.', en: 'Complete breakdown of marking leading to clean half-space breakthroughs.' },
      finishing: { ar: 'تمريرات عرضية أرضية ومثلثات قريبة داخل الصندوق.', en: 'Low cutbacks and slick close triangles inside the box.' },
    },
    outPos: {
      shape: { ar: 'انكماش فوري إلى ثلاث طبقات متقاربة تغلق العمق وتوجه للطرف.', en: 'Instant contraction into 3 tight narrow layers sealing central lanes.' },
      compact: { ar: 'تضييق سريع للمسافات حول الكرة فور فقدان الاستحواذ.', en: 'Immediate shrinking of pitch dimensions around the ball on loss.' },
      press: { ar: 'ضغط متوازن يغلق ممرات التمرير الداخلية ويفرض الكرة على الخط.', en: 'Balanced press closing inside lanes and steering play wide.' },
      cover: { ar: 'تبادل أدوار دفاعي تلقائي: الأقرب للخلف يغطي دون انتظار.', en: 'Automatic defensive role swaps: whoever is deepest covers immediately.' },
      marking: { ar: 'تبديل فوري للمراقبة مع أولوية حماية الممر الأوسط.', en: 'Instant vocal handoffs protecting the central goal corridor.' },
      triggers: { ar: 'تمريرة للخط الجانبي أو ارتداد الكرة لقلب دفاع الخصم.', en: 'Wide pass or reset to opposing defender.' },
      recovery: { ar: 'تأخير فوري من الأقرب وعودة سريعة لإعادة تشكيل المربع الخلفي.', en: 'Immediate delay from nearest player plus rapid rear-box recovery.' },
    },
    trans: {
      onLoss: { ar: 'تضييق فوري للملعب خلال ثانيتين وحصار منطقة الفقد.', en: 'Shrink the pitch within 2 seconds and cage the turnover zone.' },
      counterpress: { ar: 'إغلاق زوايا الخروج الثلاثية حول حامل الكرة.', en: 'Seal all three exit angles around the carrier.' },
      onWin: { ar: 'توسيع فوري لعرض 7v7 وتحرير المثلث الأول بلمستين.', en: 'Expand 7v7 width immediately and open the first triangle in two touches.' },
      runs: { ar: 'ركضات قطرية متعاكسة من ثنائي الهجوم لإرباك آخر خط.', en: 'Opposing diagonal sprints from twin forwards scrambling the back line.' },
      support: { ar: 'ضمان بقاء ثنائي تأمين خلف الكرة طوال التدوير.', en: 'Always maintain a 2-man safety base behind rotations.' },
      decision: { ar: 'اختر الزاوية القطرية المفتوحة وبدّل مركزك فوراً بعد التمرير.', en: 'Hit the open diagonal angle and rotate immediately after passing.' },
    },
    strengths: [
      { ar: 'قضاء تام على جمود 2-2-2 وتحويلها لأكثر خطة مرنة في 7v7', en: 'Eliminates 2-2-2 stiffness, making it 7v7’s most fluid shape' },
      { ar: 'مثلثات تمرير مضمونة في كل ربع من الملعب', en: 'Guaranteed passing triangles in every quadrant of the pitch' },
    ],
    weaknesses: [
      { ar: 'تشتت دفاعي إن تحول التبادل لفوضى بلا تواصل صوتي', en: 'Defensive confusion if rotations turn chaotic without vocal cues' },
      { ar: 'كشف العمق إن هبط كلا المهاجمين معاً أو صعد كلا المدافعين معاً', en: 'Exposed depth if both strikers drop or both defenders step up together' },
    ],
    exploits: { ar: 'يضغط الخصم في لحظة التبديل ليصطاد فجوة مؤقتة في الخلف.', en: 'Opponents pounce mid-rotation to catch temporary rear gaps.' },
    solutions: { ar: 'قاعدة الميزان: لا يصعد لاعب إلا بتثبيت زميله في نفس الجهة.', en: 'Seesaw rule: one advances only as the same-side partner locks cover.' },
    leading: { ar: 'تقليل عدد التبادلات وتدوير الكرة بهدوء في الثلث الأوسط.', en: 'Reduce rotation frequency and circulate calmly in midfield.' },
    trailing: { ar: 'رفع وتيرة التبادل وإشراك الحارس في بناء متقدّم لصناعة تفوق عددي.', en: 'Accelerate rotations and advance GK to force a numerical overload.' },
    vsStronger: { ar: 'الاحتفاظ بالكرة بذكاء وتبديل المراكز لإرهاق ضغطهم العالي.', en: 'Keep composed rotational possession to wear down their high press.' },
    coachingPoints: [
      { ar: '«لا تقفوا على خط واحد مسطّح — اصنعوا المثلث القطري دائماً»', en: '“Never stand on a flat line — always stagger into diagonal triangles.”' },
      { ar: 'التبادل الذكي يبدأ بصوت واضح: «بدّل!»', en: 'Smart rotations start with a clear call: “Switch!”' },
    ],
    mustUnderstand: { ar: '2-2-2 تبدأ كمربعات لكنها تُلعب كـماسّات ومثلثات قطرية.', en: '2-2-2 starts in pairs, but plays as staggered diamonds and triangles.' },
    captain: { ar: 'ينظم التدرج: «لا تقفوا على خط واحد!» و«غطّي مكان الصاعد!»', en: 'Calls “Stagger your heights!” and “Cover the advancing man!”' },
    errors: [
      { ar: 'وقوف ثنائي الوسط وثنائي الهجوم على نفس الخط الأفقي', en: 'Midfield and striker pairs standing flat on the same horizontal line' },
      { ar: 'صعود قلبي الدفاع معاً للوسط دون تغطية خلفية', en: 'Both CBs stepping into midfield simultaneously without cover' },
    ],
    correction: { ar: 'اجعل كل ثنائي يعمل كـ«ميزان»: واحد أعلى والآخر أعمق بـ 5 أمتار.', en: 'Pair every line on a seesaw: one 5m higher, one 5m deeper.' },
    exercises: [
      { ar: 'لعبة 7v7 بقاعدة التدرّج: يمنع وقوف لاعبي الوسط على نفس الارتفاع.', en: '7v7 staggered-height game forbidding flat midfield pairs.' },
      { ar: 'دورة المثلث الثلاثي (مدافع ← وسط ← مهاجم) مع تبديل فوري للمراكز.', en: '3-man side-triangle rotation drill (CB–Mid–ST) with instant swaps.' },
    ],
    slotOverrides: {
      f1: { behaviorProfile: { ar: 'مهاجم متبادل المراكز يهبط ويفتح القنوات', en: 'Rotating Space-Creating Right Forward' } },
      m1: { behaviorProfile: { ar: 'محور دوّار يملأ العمق فور هبوط المهاجم', en: 'Fluid Rotating Box-Breaker (RCM)' } },
    },
  },

  // 18. 7v7 | 2-2-2 | Bielsa (2nd distinct identity on SAME 7v7 2-2-2!)
  {
    id: 'id_7v7_222_bielsa',
    formatId: '7v7',
    formationId: '2-2-2',
    coachId: 'bielsa',
    motionStyle: 'man_oriented_vertical',
    name: { ar: '2-2-2 الإعصار العمودي والضغط الفردي', en: '2-2-2 Vertical Man-Press Storm' },
    philosophyLabel: { ar: 'بيلسا 7v7 — ضغط فردي كاسح ودورات طرفية عمودية بلا توقف', en: '7v7 Bielsa — Relentless Man-Pressing & Vertical Flank Cycles' },
    context: { ar: 'أعلى خطة ضغط وكثافة بدنية في 7v7 لفرض إيقاع خانق ومواجهات 1 ضد 1 في كل شبر.', en: 'Peak-intensity 7v7 system imposing suffocating tempo and 1v1 duels across every meter.' },
    objective: { ar: 'خنق بناء الخصم برقابة فردية شاملة مع مدافع زائد (+1) وضرب الأطراف بدورات عمودية متسارعة.', en: 'Choke build-up with man-oriented pressure (+1 spare defender) and non-stop vertical cycles.' },
    traits: { ar: 'لياقة بدنية استثنائية، سرعة استعادة، وشجاعة مطلقة في المواجهات الفردية.', en: 'Elite stamina, fast recovery speed, and fearless 1v1 mentality.' },
    inPos: {
      start: { ar: 'توزيع عمودي حاد يصنع قناتين طرفيتين سريعتين على اليمين واليسار.', en: 'Sharp vertical alignment fueling two blistering wide channels.' },
      build: { ar: 'تمريرات حادة ومباشرة لكسر خط الضغط الأول نحو الأطراف أو المهاجمين.', en: 'Firm direct balls bypassing the first press into flanks or twin strikers.' },
      combos: { ar: 'دورات ثلاثية عمودية سريعة على الخط الجانبي (مدافع ← وسط ← مهاجم).', en: 'High-speed vertical touchline cycles (defender → mid → striker).' },
      width: { ar: 'تمديد أقصى عبر ثنائي الهجوم ووسطي الأطراف لفتح ممرات عمودية حادة.', en: 'Maximum width from front two and mids opening sharp vertical lanes.' },
      angles: { ar: 'تمريرات أمامية جريئة متبوعة بركضات مساندة متواصلة.', en: 'Brave vertical passes backed by non-stop third-man sprints.' },
      rotations: { ar: 'تبادل عمودي سريع على الجناحين يرهق مدافعي الخصم.', en: 'Relentless vertical flank swaps exhausting opposing markers.' },
      progression: { ar: 'اندفاع عمودي فائق السرعة يغمر منطقة الخصم بـ 4 لاعبين.', en: 'High-velocity vertical surge flooding the opponent box with 4 runners.' },
      finishing: { ar: 'عرضيات أرضية قوية عبر المرمى مع اندفاع شرس على القائمين.', en: 'Driven low crosses across goal with aggressive near and far-post runs.' },
    },
    outPos: {
      shape: { ar: '5 لاعبين في رقابة فردية مباشرة + مدافع زائد (+1) يحرس العمق ويغطي.', en: '5 outfielders in direct man matchups + 1 spare defender sweeping central depth.' },
      compact: { ar: 'التصاق خانق بكل خيارات التمرير القريبة للخصم.', en: 'Suffocating proximity to every short passing option.' },
      press: { ar: 'ضغط فردي شرس بطول ملعب 7v7 بالكامل دون منح ثانية راحة.', en: 'Full-court 7v7 man-oriented pressure denying a single calm second.' },
      cover: { ar: 'المدافع الزائد (+1) والحارس يغطيان أي التحام يُفقد.', en: 'The +1 spare CB and sweeper-GK cover any lost 1v1 duel.' },
      marking: { ar: 'مهام فردية محددة 100% — كل لاعب مسؤول عن ظله المباشر.', en: '100% explicit individual matchups — every player owns their shadow.' },
      triggers: { ar: 'أي تمريرة من حارس الخصم تطلق مطاردة فردية شاملة.', en: 'Every opponent goal-kick or pass triggers instant full-court matchups.' },
      recovery: { ar: 'ملاحقة فورية شرسة حتى استعادة الكرة أو إخراجها.', en: 'Fierce direct tracking until the ball is won or cleared.' },
    },
    trans: {
      onLoss: { ar: 'قفل فوري لخصمك المباشر قبل أن يستلم التمريرة الأولى.', en: 'Lock onto your direct opponent instantly before the first pass arrives.' },
      counterpress: { ar: 'ضغط فردي فوري يحوّل فقدان الكرة لالتحام نظيف خاطف.', en: 'Immediate individual clamping turning turnovers into rapid duels.' },
      onWin: { ar: 'انطلاقة عمودية انفجارية نحو المرمى مستغلةً المساحات المفتوحة.', en: 'Explosive vertical break punishing wide-open 7v7 spaces.' },
      runs: { ar: 'ركضات عمودية متواصلة من الوسط والمهاجمين لا تتوقف.', en: 'Relentless vertical runs from midfielders and forwards.' },
      support: { ar: 'تقدّم المدافع الزائد لجمع الكرات الثانية مع يقظة الحارس.', en: 'Spare defender steps up for second balls with GK sweeping behind.' },
      decision: { ar: 'اكسب الـ 1 ضد 1 وانطلق عمودياً فوراً.', en: 'Win the 1v1 and drive vertically without hesitation.' },
    },
    strengths: [
      { ar: 'إيقاع جنوني يربك الفرق الهادئة ويجبرها على أخطاء كارثية', en: 'Relentless tempo breaks calm teams and forces costly errors' },
      { ar: 'قوة هجومية كاسحة على الجبهتين بفضل ثنائي الهجوم والوسط', en: 'Overwhelming dual-flank threat via twin forwards and vertical mids' },
    ],
    weaknesses: [
      { ar: 'أعلى استهلاك بدني في 7v7 — يستحيل تنفيذه دون تبديلات مستمرة', en: 'Highest 7v7 stamina demand — impossible without active bench rotation' },
      { ar: 'خطر كبير إذا تفوق مهاجم خصم مهاري على مراقبه 1 ضد 1', en: 'High danger if a skillful opponent beats his marker 1v1 cleanly' },
    ],
    exploits: { ar: 'يستخدم الخصم مراوغاً ماهراً في 1 ضد 1 ثم يمرر في المساحة المفتوحة.', en: 'Opponents isolate their best dribbler 1v1 and exploit the broken chain.' },
    solutions: { ar: 'انزلاق المدافع الزائد (+1) فوراً لتأمين المراوغة وتبديل المراقبة بصوت عالٍ.', en: 'Spare +1 defender slides across instantly while shouting a switch.' },
    leading: { ar: 'الاحتفاظ بالمدافع الزائد أعمق مع مواصلة الكثافة في منتصف الملعب.', en: 'Keep the +1 spare defender deeper while sustaining midfield intensity.' },
    trailing: { ar: 'إشراك الجميع في رقابة فردية عالية حتى حافة منطقة الخصم.', en: 'Push full-court man matchups right to the edge of the opponent box.' },
    vsStronger: { ar: 'حصر اللعب في مواجهات بدنية شرسة تحرمهم من الراحة والوقت.', en: 'Turn the match into relentless physical duels stripping away their time.' },
    coachingPoints: [
      { ar: '«لا تسترح ثانية بدون كرة — ركضتك العمودية تكسر الخصم»', en: '“Never rest off the ball — your vertical sprint breaks the opponent.”' },
      { ar: 'احتفظ دائماً بمدافع زائد (+1) خلف الرقابة الفردية', en: 'Always protect the man-press with a +1 spare defender.' },
    ],
    mustUnderstand: { ar: 'الكثافة والالتزام الفردي يصنعان التفوق حتى أمام فرق أكثر مهارة.', en: 'Relentless intensity and individual accountability can overpower more skilled sides.' },
    captain: { ar: 'يضخ الحماس والتركيز: «كل واحد مع خصمه!»، «لا تتركه يستدير!»', en: 'Drives focus: “Stay on your man!”, “Don’t let him turn!”' },
    errors: [
      { ar: 'التراخي لثانيتين بعد التمرير وترك الخصم المباشر ينطلق حراً', en: 'Switching off for 2 seconds and letting your direct man sprint free' },
      { ar: 'تخلّي المدافع الزائد عن تغطية العمق بمطاردة غير لازمة', en: 'Spare defender abandoning central depth on an unnecessary chase' },
    ],
    correction: { ar: 'دوّر البدلاء كل 5–6 دقائق للحفاظ على 100% من حدة الضغط.', en: 'Rotate subs every 5–6 minutes to keep pressing intensity at 100%.' },
    exercises: [
      { ar: 'مباراة 7v7 برقابة فردية إلزامية + مدافع زائد حر في العمق.', en: '7v7 strict man-oriented match with one designated +1 spare sweeper.' },
      { ar: 'دورات الجناح العمودية السريعة (انطلاق ← عرضية ← عودة كاملة).', en: 'High-tempo vertical flank cycle drills (sprint → cross → full recovery).' },
    ],
    slotOverrides: {
      d2: { behaviorProfile: { ar: 'المدافع الزائد (+1 Spare Cover Defender)', en: '+1 Spare Cover Center Back (LCB)' } },
      m2: { behaviorProfile: { ar: 'محرك الدورات العمودية ومراقب فردي شرس', en: 'Vertical Cycle Engine & Man-Marker (LCM)' } },
    },
  },
];

export const SMALL_SIDED_IDENTITIES: TacticalIdentity[] = [
  ...SEEDS_6V6.map(createIdentity),
  ...SEEDS_7V7.map(createIdentity),
];
