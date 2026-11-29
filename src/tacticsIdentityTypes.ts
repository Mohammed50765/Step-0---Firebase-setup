/**
 * MAYDAN 6V6 — TACTICAL IDENTITY TYPES, BEHAVIOR PROFILES & MOTION SEQUENCE ENGINE
 *
 * Separates Formation (structural slot layout) from Tactical Identity (philosophy-driven
 * movement, pressing height, rotations, player behavior profiles, and bilingual narration).
 * Reuses existing FormationDef, TacticalSequence, TacticalKeyframe, and resolveFormationRoleIndices
 * without any array-index assumptions.
 */

import {
  getFormationDef,
  PITCH_SIZE_META,
  type FormationDef,
  type FormationSlotDef,
  type PitchSizeId,
  type TacticalArrow,
  type TacticalKeyframe,
  type TacticalPhaseId,
  type TacticalSequence,
  type TacticalZone,
} from './tacticsData';
import { getSlotRoleId, resolveFormationRoleIndices, type TacticalRoleId } from './tacticsRoles';
import {
  getCoachProfile,
  pickLoc,
  type CoachId,
  type LocalizedText,
  type TacticsLang,
} from './tacticsCoachCatalog';

export type CoreTacticalFormatId = '6v6' | '7v7' | '11v11';
export type IdentityPlaybackPhase = 'attack' | 'defend' | 'transition';

export type IdentityMotionStyle =
  | 'total_rotation'
  | 'positional_third_man'
  | 'gegenpress_vertical'
  | 'high_line_ambush'
  | 'fluid_wall_pass'
  | 'compact_block_counter'
  | 'pragmatic_trap_switch'
  | 'man_oriented_vertical'
  | 'zonal_compact_slide'
  | 'adaptive_midfield_control';

export interface IdentityPlayerSlotInstruction {
  slotId: string;
  roleId: TacticalRoleId;
  basePositionLabel: LocalizedText;
  behaviorProfile: LocalizedText;
  startingZone: LocalizedText;
  movementWithBall: LocalizedText;
  movementWithoutBall: LocalizedText;
  attackingResponsibilities: LocalizedText;
  defensiveResponsibilities: LocalizedText;
  supportRelationships: LocalizedText;
  decisionCues: LocalizedText;
  commonMistakes: LocalizedText;
  coachingCorrection: LocalizedText;
}

export interface TacticalIdentityOverview {
  variationName: LocalizedText;
  philosophyLabel: LocalizedText;
  intendedContext: LocalizedText;
  mainObjective: LocalizedText;
  suitablePlayerTraits: LocalizedText;
}

export interface TacticalIdentityInPossession {
  startingPositions: LocalizedText;
  buildUpOptions: LocalizedText;
  passingCombinations: LocalizedText;
  widthAndDepth: LocalizedText;
  supportAngles: LocalizedText;
  rotationalMovements: LocalizedText;
  progressionPatterns: LocalizedText;
  finishingPatterns: LocalizedText;
}

export interface TacticalIdentityOutOfPossession {
  defensivePositions: LocalizedText;
  teamCompactness: LocalizedText;
  pressingOrganization: LocalizedText;
  coveringResponsibilities: LocalizedText;
  markingAndSpaceProtection: LocalizedText;
  pressingTriggers: LocalizedText;
  defensiveRecovery: LocalizedText;
}

export interface TacticalIdentityTransitions {
  onBallLoss: LocalizedText;
  counterpressingBehavior: LocalizedText;
  onBallWin: LocalizedText;
  forwardRuns: LocalizedText;
  supportAndCover: LocalizedText;
  decisionMaking: LocalizedText;
}

export interface TacticalIdentityStrengthsWeaknesses {
  advantages: LocalizedText[];
  vulnerabilities: LocalizedText[];
  opponentExploits: LocalizedText;
  practicalSolutions: LocalizedText;
  whenLeading: LocalizedText;
  whenTrailing: LocalizedText;
  againstStrongerOpponents: LocalizedText;
}

export interface TacticalIdentityCoaching {
  keyCoachingPoints: LocalizedText[];
  playersMustUnderstand: LocalizedText;
  captainCommunication: LocalizedText;
  commonErrors: LocalizedText[];
  correctiveInstructions: LocalizedText;
  practicalExercises: LocalizedText[];
}

export interface TacticalIdentity {
  identityId: string;
  formatId: CoreTacticalFormatId;
  formationId: string;
  primaryCoachId: CoachId;
  optionalSecondaryInfluence?: CoachId;
  motionStyle: IdentityMotionStyle;
  variationName: LocalizedText;
  tacticalOverview: TacticalIdentityOverview;
  attackingPhase: TacticalIdentityInPossession;
  defensivePhase: TacticalIdentityOutOfPossession;
  transitionPhases: TacticalIdentityTransitions;
  playerRoleInstructions: Record<string, IdentityPlayerSlotInstruction>;
  movementSequences: Record<IdentityPlaybackPhase, LocalizedText>;
  coachingCues: TacticalIdentityCoaching;
  strengths: LocalizedText[];
  weaknesses: LocalizedText[];
  counters: TacticalIdentityStrengthsWeaknesses;
  narrationReferences: {
    attackTag: string;
    defendTag: string;
    transitionTag: string;
  };
}

export interface BehaviorArchetype {
  profile: LocalizedText;
  withBall: LocalizedText;
  withoutBall: LocalizedText;
  attack: LocalizedText;
  defend: LocalizedText;
  support: LocalizedText;
  cue: LocalizedText;
  mistake: LocalizedText;
  correction: LocalizedText;
}

const ROLE_LABELS_EN: Record<TacticalRoleId, string> = {
  GK: 'Goalkeeper',
  CB: 'Center Back',
  RCB: 'Right Center Back',
  LCB: 'Left Center Back',
  RB: 'Right Back',
  LB: 'Left Back',
  RWB: 'Right Wing-Back',
  LWB: 'Left Wing-Back',
  DM6: 'Holding Pivot #6',
  CM: 'Central Midfielder',
  CM8: 'Box-to-Box #8',
  RCM8: 'Right #8 Midfielder',
  LCM8: 'Left #8 Midfielder',
  RM: 'Right Midfielder',
  LM: 'Left Midfielder',
  CAM10: 'Playmaker #10',
  RW: 'Right Winger',
  LW: 'Left Winger',
  ST: 'Striker',
  ST9: 'Center Forward #9',
  RS: 'Right Striker',
  LS: 'Left Striker',
};

function describeStartingZone(slot: FormationSlotDef, formatId: CoreTacticalFormatId): LocalizedText {
  const laneAr =
    slot.x >= 72 ? 'الممر الأيمن العريض' :
    slot.x <= 28 ? 'الممر الأيسر العريض' :
    slot.x > 55 ? 'نصف المساحة الأيمن' :
    slot.x < 45 ? 'نصف المساحة الأيسر' : 'العمق المركزي';
  const laneEn =
    slot.x >= 72 ? 'Right Wide Channel' :
    slot.x <= 28 ? 'Left Wide Channel' :
    slot.x > 55 ? 'Right Half-Space' :
    slot.x < 45 ? 'Left Half-Space' : 'Central Corridor';
  const heightAr =
    slot.y >= 82 ? 'منطقة المرمى والعمق الخلفي' :
    slot.y >= 66 ? 'خط الدفاع الأول' :
    slot.y >= 44 ? 'خط الوسط والربط' : 'الثلث الهجومي الأمامي';
  const heightEn =
    slot.y >= 82 ? 'Goal Box & Deep Rear' :
    slot.y >= 66 ? 'Defensive Line' :
    slot.y >= 44 ? 'Midfield Link Zone' : 'Attacking Third';
  return {
    ar: `${laneAr} — ${heightAr} (${formatId})`,
    en: `${laneEn} — ${heightEn} (${formatId})`,
  };
}

/**
 * Philosophy-specific tactical behavior templates by functional role group.
 * Keeps base positional role strictly separate from tactical behavior profile!
 */
const STYLE_BEHAVIORS: Record<IdentityMotionStyle, Record<'gk' | 'def' | 'mid' | 'wing' | 'fwd', BehaviorArchetype>> = {
  total_rotation: {
    gk: {
      profile: { ar: 'حارس بداية اللعب الزائد (+1)', en: 'Extra Build-Up Sweeper (+1)' },
      withBall: { ar: 'يتقدّم خطوتين خارج الست ياردات لخلق تفوق عددي وتمرير قصير يكسر أول ضاغط.', en: 'Steps forward to create +1 overload and play crisp passes past the first presser.' },
      withoutBall: { ar: 'يتمركز عالياً لتغطية المساحة خلف المدافع الصاعد ويوجّه تبادل المراكز بصوته.', en: 'Holds an elevated position covering behind advancing defenders while directing rotations.' },
      attack: { ar: 'يدشّن التدوير السريع ويكسر ضغط المهاجم الأول بتمريرة أرضية دقيقة.', en: 'Initiates rapid circulation and splits the first presser with grounded distribution.' },
      defend: { ar: 'يضبط توازن الخط الخلفي ويحمي العمق عند تبدّل المراكز.', en: 'Stabilizes the rear line and sweeps vertical balls during positional swaps.' },
      support: { ar: 'يوفر زاوية إرجاع دائمة لقلبي الدفاع ولاعب الارتكاز.', en: 'Provides a constant reset angle for center backs and the pivot.' },
      cue: { ar: 'إذا ضغط مهاجم الخصم على اليمين، مرّر مباشرة للجانب العكسي المفتوح.', en: 'When the opponent striker presses right, switch immediately to the open left lane.' },
      mistake: { ar: 'التشتيت العشوائي تحت الضغط بدل استغلال زاوية المثلث القريبة.', en: 'Booting the ball long under pressure instead of using the open triangle angle.' },
      correction: { ar: 'خذ لمسة تحضير مفتوحة وانظر للاعب الحر قبل استلام الكرة.', en: 'Take an open first touch and pre-scan for the spare player before receiving.' },
    },
    def: {
      profile: { ar: 'مدافع شامل متبادل المراكز', en: 'Ball-Playing Rotating Defender' },
      withBall: { ar: 'يتقدّم بالكرة للوسط إذا فُتح الممر بينما يغطي زميله الخلف فوراً.', en: 'Carries into midfield when a lane opens while a teammate immediately drops to cover.' },
      withoutBall: { ar: 'يوسّع العرض عند البناء ثم ينكمش فوراً للعمق عند فقدان الكرة.', en: 'Splits wide in build-up, then contracts centrally the instant possession is lost.' },
      attack: { ar: 'يصعد لخلق تفوق بالوسط ويمرر تمريرات قطرية بين الخطوط.', en: 'Steps into midfield overloads and threads diagonal line-breaking passes.' },
      defend: { ar: 'يحافظ على عمق التغطية ويضغط للأمام فقط عند وجود غطاء متبادل.', en: 'Protects central depth and steps forward only with reciprocal cover behind.' },
      support: { ar: 'يشكّل قاعدة الماسة الخلفية مع الحارس والمحور.', en: 'Forms the rear base of the passing diamond with GK and pivot.' },
      cue: { ar: 'إذا تراجع الوسط لاستلام الكرة، تقدّم أنت لملء نصف المساحة الشاغر.', en: 'When a midfielder drops to receive, step forward to occupy the vacated half-space.' },
      mistake: { ar: 'الصعود بالكرة دون التأكد من تغطية لاعب الوسط للعمق.', en: 'Stepping forward without confirming a teammate has rotated into rear cover.' },
      correction: { ar: 'نادِ «بدّل!» قبل الانطلاق لتضمن بقاء توازن الخلف.', en: 'Call "Switch!" before stepping up so rear balance is guaranteed.' },
    },
    mid: {
      profile: { ar: 'محور تدوير وتبادل مراكز حر', en: 'Fluid Rotational Midfield Orchestrator' },
      withBall: { ar: 'يستلم بنصف استدارة ويدير الإيقاع بتمرير من لمسة ولمستين.', en: 'Receives on the half-turn and dictates rhythm with 1–2 touch circulation.' },
      withoutBall: { ar: 'يدور عكس عقارب الساعة لملء أي خانة يتركها المهاجم أو الطرف.', en: 'Rotates smoothly to occupy zones vacated by the striker or wide runner.' },
      attack: { ar: 'يربط الدفاع بالهجوم ويصنع المثلثات المستمرة حول حامل الكرة.', en: 'Links defence to attack and keeps passing diamonds alive around the ball.' },
      defend: { ar: 'يغلق ممرات العمق ويستبدل المدافع المتقدّم فوراً.', en: 'Closes central passing lanes and slides into defence whenever a back advances.' },
      support: { ar: 'يشكّل زاوية تمرير قطرية لكل من الأطراف والمهاجم.', en: 'Provides diagonal support angles to both wide players and the striker.' },
      cue: { ar: 'حين يهبط المهاجم للخلف، اخترق أنت العمق مباشرة خلف ظهر المدافع.', en: 'As the striker drops short, immediately dart into the vacated depth behind.' },
      mistake: { ar: 'التجمع في نفس الخط الأفقي مع زميل الوسط مما يلغي زوايا التمرير.', en: 'Standing flat on the same horizontal line as another midfielder, killing passing angles.' },
      correction: { ar: 'تحرّك دائماً بزاوية قطرية أعلى أو أسفل حامل الكرة بـ 5 أمتار.', en: 'Always stagger diagonally above or below the ball carrier.' },
    },
    wing: {
      profile: { ar: 'جناح دوّار يبدّل بين الخط والعمق', en: 'Total-Football Rotating Winger' },
      withBall: { ar: 'يسحب المدافع للخط الجانبي ثم يكسر للداخل بتمريرة سريعة أو تبادل.', en: 'Pins the defender wide before cutting inside via a quick give-and-go or swap.' },
      withoutBall: { ar: 'يفتح أقصى عرض للملعب ثم يدور للعمق لحظة تحرّك المهاجم للطرف.', en: 'Holds maximum width, then rotates centrally the moment the striker drifts wide.' },
      attack: { ar: 'يمطّ دفاع الخصم عرضياً ويهاجم القائم البعيد عند تدوير الكرة.', en: 'Stretches the opponent horizontally and attacks the far post on switches.' },
      defend: { ar: 'يضغط للداخل ليحصر الخصم في مساحة ضيقة ويساند استعادة الكرة.', en: 'Presses inward to shrink pitch space and assist immediate recovery.' },
      support: { ar: 'يربط في مثلث دائم مع الظهير ولاعب الوسط القريب.', en: 'Forms a continuous wide triangle with the defender and near midfielder.' },
      cue: { ar: 'إن ضيّق الخصم العمق، افتح على الخط الجانبي تماماً لاستقبال التغيير السريع.', en: 'When opponents crowd the center, hug the touchline for the fast switch.' },
      mistake: { ar: 'الدخول مبكراً للعمق وتضييق المساحة على صانع اللعب.', en: 'Drifting inside too early and congesting the playmaker’s lane.' },
      correction: { ar: 'ابقَ على الخط حتى تصل الكرة للوسط، ثم اخترق بالوقت المثالي.', en: 'Hold the touchline until the ball reaches midfield, then time your inside cut.' },
    },
    fwd: {
      profile: { ar: 'مهاجم حر / مهاجم وهمي متحرّك', en: 'Fluid False-9 & Space Manipulator' },
      withBall: { ar: 'يهبط ليستلم بلمسة واحدة تسحب قلب الدفاع وتفتح ممر الاختراق للزملاء.', en: 'Drops to combine with one-touch layoffs that drag center backs out of position.' },
      withoutBall: { ar: 'يتحرّك أفقياً وقطرياً لفتح ممرات خلفه للاعبي الوسط والأطراف.', en: 'Moves laterally and diagonally to open vertical lanes for arriving teammates.' },
      attack: { ar: 'يثبّت الدفاع أو يهبط لخلق تفوق بالوسط ثم ينهي العرضيات بذكاء.', en: 'Pins center backs or drops into midfield overloads before finishing cutbacks.' },
      defend: { ar: 'يقود توجيه الضغط الأول ويقطع التمريرة بين قلبي دفاع الخصم.', en: 'Leads the first pressing angle and cuts the pass between opposing defenders.' },
      support: { ar: 'يشكّل قمة الماسة الهجومية ويتبادل المركز مع أقرب جناح أو صانع لعب.', en: 'Forms the apex of the attacking diamond, interchanging with the nearest runner.' },
      cue: { ar: 'إذا تبعك قلب الدفاع للوسط، أعد الكرة بلمسة لزميلك المنطلق خلفه.', en: 'If the center back follows you deep, bounce a one-touch pass for the runner behind.' },
      mistake: { ar: 'الثبات وسط المدافعين انتظاراً لكرة طويلة معزولة.', en: 'Standing static between defenders waiting for an isolated long ball.' },
      correction: { ar: 'تحرّك خطوتين للعمق ثم اهبط فجأة لاستلام الكرة بحرية.', en: 'Make a decoy run deep, then check short sharply to receive free.' },
    },
  },

  positional_third_man: {
    gk: {
      profile: { ar: 'حارس استدراج الضغط (+1 التمركزي)', en: 'Press-Baiting Positional Sweeper (+1)' },
      withBall: { ar: 'يضع قدمه على الكرة لاستدراج ضاغط الخصم، ثم يمرّر خلف ظهره للاعب الحر.', en: 'Pauses with the ball to invite the press, then releases the free man behind it.' },
      withoutBall: { ar: 'يتحرّك أفقياً كخيار إرجاع مفتوح ومؤمّن لخط الدفاع العالي.', en: 'Shifts laterally as a constant reset outlet and sweeps behind the high line.' },
      attack: { ar: 'يُطلق سلسلة الرجل الثالث بتمريرة كاسرة لأول خط ضغط.', en: 'Triggers third-man progressions by bypassing the first pressing line.' },
      defend: { ar: 'يدير خط التسلل/الدفاع الوقائي ويستبق الكرات البينية الطويلة.', en: 'Commands the defensive line and anticipates direct through balls.' },
      support: { ar: 'يشكّل قاعدة التفوق العددي 3 ضد 2 مع قلبي الدفاع.', en: 'Creates a 3v2 build-up overload alongside the back pair.' },
      cue: { ar: 'لا تمرّر قبل أن يتقدّم الضاغط خطوة واحدة نحو الكرة.', en: 'Wait for the presser to commit one step before releasing the pass.' },
      mistake: { ar: 'التمرير المتسرّع للاعب مراقب قبل تحرير الزاوية.', en: 'Passing hurriedly to a marked teammate before the angle opens.' },
      correction: { ar: 'ثبّت الخصم بثانية هدوء ثم مرّر بقدمك المفتوحة للاعب الحر.', en: 'Hold calmly for a beat to freeze the presser, then slide it to the free player.' },
    },
    def: {
      profile: { ar: 'مدافع بناء تمركزي / ظهير داخلي', en: 'Positional Build-Up / Inverted Defender' },
      withBall: { ar: 'يجذب الضغط ثم يكسر خط الوسط بتمريرة حادة إلى نصف المساحة.', en: 'Draws pressure and punches firm passes into the half-space pocket.' },
      withoutBall: { ar: 'يؤمّن هيكل الدفاع الوقائي (Rest Defence) أثناء استحواذ الفريق.', en: 'Maintains rest-defence compactness behind the ball during sustained attacks.' },
      attack: { ar: 'يوفّر زاوية التمرير العكسية أو يدخل للعمق لتكوين محور مزدوج.', en: 'Offers recycling angles or inverts inside to form a double pivot.' },
      defend: { ar: 'يمنع التحول السريع بالضغط المبكر وتضييق الممر الأوسط.', en: 'Kills counters early by stepping up aggressively into the central lane.' },
      support: { ar: 'يرتبط باستمرار مع الارتكاز لتأمين 3+2 في الخلف.', en: 'Locks onto the holding pivot to secure a balanced rest-defence structure.' },
      cue: { ar: 'إذا دخلت الكرة لطرف الخصم، انضم للداخل لتأمين العمق فوراً.', en: 'When the ball progresses wide, tuck inside to seal the central counter lane.' },
      mistake: { ar: 'ترك فجوة واسعة في العمق أثناء اندفاع غير محسوب للأمام.', en: 'Leaving a central gap by overlapping recklessly without cover.' },
      correction: { ar: 'انظر لعدد المدافعين المتبقين: يجب أن يبقى خلف الكرة دائماً +1 على مهاجمي الخصم.', en: 'Scan rest defence: always keep +1 defender behind the ball vs opponent forwards.' },
    },
    mid: {
      profile: { ar: 'مايسترو أنصاف المساحات والرجل الثالث', en: 'Half-Space Pocket & Third-Man Controller' },
      withBall: { ar: 'يستلم في نصف المساحة موجّهاً جسده للأمام ليمرر خلف خط الدفاع.', en: 'Receives side-on in the half-space to thread decisive final passes.' },
      withoutBall: { ar: 'يتحرك خارج ظل الضاغط ويظهر كـ«رجل ثالث» فور تمريرة المهاجم المرتدة.', en: 'Moves out of cover shadows and arrives as the third man off wall passes.' },
      attack: { ar: 'يحتل نصف المساحة الفارغ ويصنع التفوق العددي بين الخطوط.', en: 'Occupies free half-spaces to create numerical superiority between lines.' },
      defend: { ar: 'يضغط فوراً على حامل الكرة ويغلق التمرير العمودي للعمق.', en: 'Counterpresses immediately on turnover and screens vertical passes.' },
      support: { ar: 'يربط بين المحور والجناح العريض والمهاجم في مثلث تمركزي ثابت.', en: 'Connects pivot, touchline winger, and striker in a structured triangle.' },
      cue: { ar: 'لا تقف في نفس الممر العمودي مع زميلك — اختر الممر المجاور الفارغ.', en: 'Never occupy the same vertical lane as a teammate — shift into the adjacent open lane.' },
      mistake: { ar: 'الهبوط العميق أكثر من اللازم وسحب المدافع لمساحة الارتكاز.', en: 'Dropping too deep and dragging markers into the pivot’s space.' },
      correction: { ar: 'اصبر في نصف المساحة العالي حتى تصلك التمريرة الكاسرة أو المرتدة.', en: 'Stay patient in the upper half-space until the line-breaking or third-man pass arrives.' },
    },
    wing: {
      profile: { ar: 'جناح تثبيت عرضي (عزل 1 ضد 1)', en: 'Touchline Width-Holder (1v1 Isolator)' },
      withBall: { ar: 'يواجه الظهير 1 ضد 1 بعد تغيير اللعب أو يمرر للخلف للاعب نصف المساحة.', en: 'Attacks the fullback 1v1 after switches or slips cutbacks to the half-space runner.' },
      withoutBall: { ar: 'يلتصق بالخط الجانبي لتمديد دفاع الخصم وفتح نصف المساحة لزميله.', en: 'Pins the touchline to stretch the back line and open the inside half-space.' },
      attack: { ar: 'يعزل مدافع الطرف ويهاجم القائم البعيد عند وصول الكرة للجهة المقابلة.', en: 'Isolates the wide defender and attacks the back post from opposite-side crosses.' },
      defend: { ar: 'يعود سريعاً لإغلاق الطرف ومنع التدرج السلس من ظهير الخصم.', en: 'Tracks back promptly to shut the wide lane and press the opposing fullback.' },
      support: { ar: 'يشكّل العرض الأقصى لمثلث نصف المساحة.', en: 'Anchors the outer vertex of the half-space triangle.' },
      cue: { ar: 'كلما انكمش الخصم حول الوسط، ابتعد خطوة للخط الجانبي لتعظيم زاوية التبديل.', en: 'The tighter opponents squeeze centrally, the wider you hold to punish the switch.' },
      mistake: { ar: 'الانجذاب نحو الكرة بالعمق وقتل مساحة نصف المساحة.', en: 'Ball-watching inward and suffocating the half-space pocket.' },
      correction: { ar: 'اجعل قدمك قرب الخط الجانبي حتى تُجبر الظهير على الاختيار.', en: 'Keep your boots near the chalk to force the fullback into an impossible choice.' },
    },
    fwd: {
      profile: { ar: 'محطة الرجل الثالث ومثبّت قلبي الدفاع', en: 'Third-Man Wall & Center-Back Pinner' },
      withBall: { ar: 'يُسند الكرة بلمسة واحدة للخلف نحو القادم من نصف المساحة ثم يلتف للعمق.', en: 'Sets one-touch layoffs to the arriving half-space runner, then spins in behind.' },
      withoutBall: { ar: 'يثبّت قلبي الدفاع على أعمق خط ممكن ليخلق مساحة هائلة خلف وسط الخصم.', en: 'Pins opposing center backs deep to expand the pocket between midfield and defence.' },
      attack: { ar: 'يحسم العرضيات الأرضية (Cutbacks) ويكسر خط التسلل بحركة مزدوجة.', en: 'Finishes low cutbacks and breaks defensive lines with double movements.' },
      defend: { ar: 'يقوّس ضغطه لغلق زاوية التمرير للمحور الدفاعي للخصم.', en: 'Curves his pressing run to shadow-cover the opposing holding midfielder.' },
      support: { ar: 'يربط مع صانع اللعب والأجنحة كنقطة ارتكاز للرجل الثالث.', en: 'Serves as the vertical bounce point connecting midfield and wingers.' },
      cue: { ar: 'مرّر بلمسة واحدة للزميل المواجه للملعب بدلاً من الدوران وسط مدافعين.', en: 'Bounce first-time to the teammate facing forward instead of turning into two markers.' },
      mistake: { ar: 'الهبوط المتكرر بلا توقيت مما يضيّق المساحة بين الخطوط.', en: 'Dropping too frequently and compressing space between opponent lines.' },
      correction: { ar: 'ثبّت آخر مدافع أولاً، واهبط فقط عندما يُفتح الممر للرجل الثالث.', en: 'Pin the last defender first; check short only when the third-man lane is clear.' },
    },
  },

  gegenpress_vertical: {
    gk: {
      profile: { ar: 'حارس انطلاق التحول السريع', en: 'Vertical Transition Launcher & Sweeper' },
      withBall: { ar: 'يرسل كرة سريعة دقيقة للأطراف أو العمق خلال ثانيتين فور التقاطها.', en: 'Releases rapid, accurate distribution within 2 seconds to ignite counterattacks.' },
      withoutBall: { ar: 'يتقدّم لحافة المنطقة لتغطية الكرات الطويلة خلف الضغط العالي.', en: 'Patrols the edge of the box to sweep direct clearances behind the press.' },
      attack: { ar: 'يُفعّل الهجمة المرتدة قبل تراجع خطوط الخصم.', en: 'Triggers direct vertical attacks before the opponent can reset.' },
      defend: { ar: 'يحمي المساحة الشاسعة خلف الدفاع المتقدّم بشجاعة.', en: 'Covers deep space behind the aggressive pressing block.' },
      support: { ar: 'يوجّه خط الدفاع لرفع التغطية فور تقدّم الضغط.', en: 'Pushes the defensive line up whenever the front unit presses.' },
      cue: { ar: 'ارفع رأسك فور الإمساك بالكرة وابحث عن الجناح المنطلق أولاً.', en: 'Look up immediately on claiming the ball and spot the sprinting wide forward first.' },
      mistake: { ar: 'تهدئة الكرة طويلاً بينما خطوط الخصم مكشوفة تماماً.', en: 'Holding the ball unnecessarily while opponent lines are still disorganized.' },
      correction: { ar: 'أطلق التحول السريع خلال 3 ثوانٍ إذا وجد لاعب واحد خلف وسط الخصم.', en: 'Launch within 3 seconds whenever a teammate sits free behind opponent midfield.' },
    },
    def: {
      profile: { ar: 'مدافع ضغط أمامي ومساندة طرفية', en: 'Front-Foot Pressing & Overlapping Defender' },
      withBall: { ar: 'يمرر عمودياً بقوة لكسر الخطوط أو ينطلق على الطرف لإرسال عرضية مبكرة.', en: 'Drives vertical line-breaking passes or overlaps aggressively for early crosses.' },
      withoutBall: { ar: 'يصعد خطوتين مع كل ضغط عكسي لإغلاق الظهر وضغط المستلم.', en: 'Steps forward on every counterpress to squeeze space and duel the receiver.' },
      attack: { ar: 'يزيد الكثافة على الأجنحة ويرسل كرات قطرية سريعة للعمق.', en: 'Provides wide overlaps and rapid diagonal deliveries into channels.' },
      defend: { ar: 'يضغط بقوة على الكرة الثانية ويمنع دوران مهاجم الخصم.', en: 'Hunts second balls aggressively and denies opposing strikers time to turn.' },
      support: { ar: 'يؤمّن ظهر الجناح المتقدّم ويغلق الممر الخلفي بالتناوب.', en: 'Covers behind the pressing winger while alternating rear protection.' },
      cue: { ar: 'بمجرد فقدان الكرة، اصعد لتقليص المسافة قبل أن يرفع الخصم رأسه.', en: 'The split-second the ball is lost, step up to compress space before they look up.' },
      mistake: { ar: 'التراجع السلبي للخلف وترك فجوة 15 متراً خلف المهاجمين الضاغطين.', en: 'Dropping passively and leaving a 15-meter gap behind the pressing forwards.' },
      correction: { ar: 'اضغط للأمام مع الفريق: خط الدفاع هو قفل الضغط العكسي.', en: 'Squeeze upward with the team — the back line locks the counterpress shut.' },
    },
    mid: {
      profile: { ar: 'صيّاد الكرة الثانية (محرك 5 ثوانٍ)', en: '5-Second Counterpress Hunter & Shuttle' },
      withBall: { ar: 'يمرر فوراً للأمام نحو المساحة المفتوحة بلمسة واحدة دون تأخير.', en: 'Plays first-time vertical passes into attacking channels immediately upon winning the ball.' },
      withoutBall: { ar: 'ينقضّ على الكرة الثانية ويغلق كل زوايا الخروج حول منطقة الفقد.', en: 'Swarms second balls and shuts down escape passes around the turnover zone.' },
      attack: { ar: 'يساند الانطلاقات العمودية ويسدّد من حافة المنطقة على الكرات المرتدة.', en: 'Supports vertical breaks and attacks edge-of-box rebounds.' },
      defend: { ar: 'يؤمّن الممرات النصفية ويغطي صعود الظهير فوراً.', en: 'Screens half-spaces and slides wide to cover overlapping fullbacks.' },
      support: { ar: 'يشكّل طوق الحصار الثلاثي مع أقرب مهاجم ومدافع عند الفقد.', en: 'Forms the 3-man counterpressing cage with the nearest forward and defender.' },
      cue: { ar: 'القاعدة الذهبية: 5 ثوانٍ ضغط شرس بعد الفقد، وإذا خرجت الكرة ارتدّ فوراً.', en: 'Golden rule: 5 seconds of ferocious swarm on loss; if bypassed, sprint back immediately.' },
      mistake: { ar: 'التوقف للندم على تمريرة خاطئة لثانية واحدة فقط.', en: 'Pausing for even a second in frustration after a misplaced pass.' },
      correction: { ar: 'رد الفعل الصفري: حوّل الفقدان فوراً لفرصة افتكاك هجومي.', en: 'Zero reaction delay: treat every turnover as an immediate attacking trigger.' },
    },
    wing: {
      profile: { ar: 'مهاجم داخلي يقطع للقناة والضغط', en: 'Inside Channel Sprinter & Trap Setter' },
      withBall: { ar: 'يقطع قطرياً من الطرف لداخل الصندوق بسرعة قصوى نحو المرمى.', en: 'Cuts diagonally from wide channels straight toward goal at top pace.' },
      withoutBall: { ar: 'يدفع ظهير الخصم نحو الخط الجانبي لنصب مصيدة الضغط العكسي.', en: 'Curves pressing runs to trap the opposing fullback against the touchline.' },
      attack: { ar: 'يهاجم المساحة خلف الظهير المتقدّم بتمريرات عمودية مباشرة.', en: 'Attacks the channel behind high fullbacks via direct vertical balls.' },
      defend: { ar: 'يقفل ممر التمرير للعمق ويضغط بشراسة على استلام الطرف.', en: 'Blocks central exits and jumps aggressively onto wide receptions.' },
      support: { ar: 'يتكامل مع المهاجم الوهمي والظهير المنطلق على الخارج.', en: 'Links with the dropping striker and overlapping fullback.' },
      cue: { ar: 'عند افتكاك الكرة بالوسط، انطلق قطرياً بين الظهير وقلب الدفاع فوراً.', en: 'On midfield recovery, sprint diagonally through the fullback-CB gap immediately.' },
      mistake: { ar: 'الوقوف على الخط الجانبي بعيداً عن المرمى أثناء التحول السريع.', en: 'Staying wide on the touchline instead of attacking goal on turnovers.' },
      correction: { ar: 'اجعل أول ركضة لك في التحول مباشرة نحو المرمى لا نحو الزاوية.', en: 'Angle your first transition sprint directly toward goal, not the corner flag.' },
    },
    fwd: {
      profile: { ar: 'قائد مصيدة الضغط والرابط العمودي', en: 'Pressing Trigger Leader & Vertical Link' },
      withBall: { ar: 'يُسند الكرة بسرعة للأجنحة القاطعة للداخل أو ينهي الهجمة مباشرة.', en: 'Releases rapid layoffs to inside-cutting forwards or finishes directly.' },
      withoutBall: { ar: 'يقفل زاوية التمرير نحو الارتكاز ويجبر المدافع على تمريرة جانبية مقروءة.', en: 'Shadow-covers the opposing pivot to force a predictable wide pass.' },
      attack: { ar: 'يهبط لفتح القناة العمودية أو يخترق مباشرة فور افتكاك الكرة.', en: 'Drops to open channels or attacks depth immediately after turnovers.' },
      defend: { ar: 'يُطلق شرارة الضغط الجماعي فور أول لمسة مترددة من دفاع الخصم.', en: 'Ignites the collective press on any heavy or backward opponent touch.' },
      support: { ar: 'يعزل حامل الكرة بالتعاون مع أقرب جناح ولاعب وسط.', en: 'Traps the ball carrier together with the nearest winger and midfielder.' },
      cue: { ar: 'عندما يعيد الخصم الكرة للحارس أو يلمسها بظهره للملعب: انقضّ فوراً!', en: 'When an opponent passes back or receives facing their own goal: jump now!' },
      mistake: { ar: 'الضغط الفردي دون التأكد من تقارب خط الوسط خلفه.', en: 'Chasing solo when the midfield line is still too far back.' },
      correction: { ar: 'أعطِ إشارة البدء وانتظر تقارب زملائك لتكوين المصيدة الجماعية.', en: 'Signal the trigger and spring the trap together as a compact unit.' },
    },
  },

  high_line_ambush: {
    gk: {
      profile: { ar: 'حارس قشّاش متقدّم (Sweeper-Keeper)', en: 'Aggressive High Sweeper-Keeper' },
      withBall: { ar: 'يمرّر عمودياً سريعاً لكسر خط ضغط الخصم وإطلاق الهجوم فوراً.', en: 'Plays crisp vertical balls to bypass the first press and launch fast attacks.' },
      withoutBall: { ar: 'يتمركز خارج منطقة الجزاء تقريباً لقطع الكرات الساقطة خلف الخط العالي.', en: 'Positions aggressively high to sweep any lofted ball behind the high line.' },
      attack: { ar: 'يؤمّن التدوير السريع ويدفع الفريق للأمام بلا تردد.', en: 'Supports rapid progression and keeps the team pushed high.' },
      defend: { ar: 'يمثّل صمام الأمان الحاسم لكل كرة طولية خلف خط الدفاع المتقدّم.', en: 'Acts as the vital safety net against every ball over the top.' },
      support: { ar: 'يُبقي مسافة ثابتة مع قلبي الدفاع ويصرخ «أطلع / ارجع» مبكراً.', en: 'Maintains tight distance to center backs, calling line shifts early.' },
      cue: { ar: 'كلما صعد خط الدفاع 5 أمتار، اصعد معه 4 أمتار لإغلاق الظهر.', en: 'Whenever the back line steps up 5m, advance 4m with them.' },
      mistake: { ar: 'الالتصاق بخط المرمى وترك 30 متراً فارغة خلف الدفاع العالي.', en: 'Staying glued to the goal line, leaving huge space behind the high block.' },
      correction: { ar: 'تحرّك دائماً عند حافة الصندوق عندما تكون الكرة في نصف ملعب الخصم.', en: 'Hold near the penalty arc whenever play is in the opponent half.' },
    },
    def: {
      profile: { ar: 'مدافع خط عالٍ ومصيدة تسلل جريئة', en: 'High-Line Compressor & Offside Leader' },
      withBall: { ar: 'يمرر كرات أرضية عمودية سريعة تكسر الخطوط مباشرة للمهاجمين.', en: 'Drives rapid vertical passes straight through lines into attacking feet.' },
      withoutBall: { ar: 'يحافظ على خط أفقي موحّد عالٍ ويستعد للارتداد السريع عند غياب الضغط على الكرة.', en: 'Holds a synchronized high line and drops early if the ball carrier has no pressure.' },
      attack: { ar: 'يخنق الخصم في نصف ملعبه ويستعيد كل الكرات المشتتة فوراً.', en: 'Pins opponents in their half and recycles every clearance immediately.' },
      defend: { ar: 'يفرض خط تسلل متزامن (في 11v11) أو ضغطاً لصيقاً يمنع الدوران (في 6v6/7v7).', en: 'Enforces a razor-sharp offside line (11v11) or tight front-foot denying turns (6v6/7v7).' },
      support: { ar: 'ينسّق الصعود والهبوط الجماعي مع الحارس المتقدّم وقلب الدفاع المجاور.', en: 'Synchronizes every step up/drop with the sweeper-keeper and partner.' },
      cue: { ar: 'ضغط على الكرة = اصعد خطوتين؛ لا ضغط على الكرة = خذ خطوتين تحسّباً للعمق.', en: 'Pressure on ball = step up; open ball carrier = drop two yards early.' },
      mistake: { ar: 'تأخر مدافع واحد خطوة للخلف مما يكسر التزامن ويمنح الخصم انفراداً.', en: 'One defender lagging behind, breaking compactness or playing runners onside.' },
      correction: { ar: 'انظر لكتف زميلك المجاور وتحركا كحبل واحد مشدود.', en: 'Lock eyes on your partner’s shoulder and move on one string.' },
    },
    mid: {
      profile: { ar: 'محرك الضغط العمودي والاختراق المباشر', en: 'Vertical Press-Jumper & Box Runner' },
      withBall: { ar: 'يلعب الكرة للأمام بأقل لمسات ممكنة لاستغلال المساحات المكشوفة.', en: 'Plays forward with minimal touches to punish unsettled defenses.' },
      withoutBall: { ar: 'يقفز للضغط العالي فور التمرير العرضي ويندفع للصندوق كموجة ثانية.', en: 'Jumps onto sideways passes and surges into the box as a second wave.' },
      attack: { ar: 'يقتحم المنطقة من الخلف عند سحب المهاجم لقلبي الدفاع.', en: 'Crashes the penalty area from deep once strikers pin the back line.' },
      defend: { ar: 'يخنق وسط الخصم ويمنع أي تمريرة مريحة خلف الدفاع العالي.', en: 'Denies comfortable time on the ball so opponents cannot pick long passes.' },
      support: { ar: 'يربط الضغط الأمامي بخط الدفاع المتقدّم بسلسلة متصلة.', en: 'Bridges the front press and high defensive line without gaps.' },
      cue: { ar: 'إذا مرّر الخصم للخلف أو للعرض، اقفز فوراً على المستلم القادم.', en: 'On any backward or square pass, jump straight onto the next receiver.' },
      mistake: { ar: 'الاحتفاظ بالكرة وإبطاء الهجمة حين يكون الممر العمودي مفتوحاً.', en: 'Over-dribbling and slowing tempo when the vertical lane is wide open.' },
      correction: { ar: 'النظرة الأولى للأمام دائماً: عمق، ثم نصف مساحة، ثم تدوير.', en: 'Scan forward first: vertical depth, then half-space, then recycle.' },
    },
    wing: {
      profile: { ar: 'جناح عمودي سريع يضرب الظهر', en: 'Direct Vertical Wing Attacker' },
      withBall: { ar: 'يخترق بأقصى سرعة للداخل أو يرسل عرضية أرضية حادة للمهاجم.', en: 'Drives at full speed inside or fires sharp low crosses across the six-yard box.' },
      withoutBall: { ar: 'يشنّ ركضات متكررة خلف الظهير ويضغط بشراسة على بناء الطرف.', en: 'Makes relentless runs in behind fullbacks and presses wide build-up aggressively.' },
      attack: { ar: 'يضاعف السرعة الهجومية ويقتحم القائم البعيد كمهاجم إضافي.', en: 'Accelerates attacks and attacks the far post as a second striker.' },
      defend: { ar: 'يضغط بزاوية داخلية ليمنع الخروج المريح من الجناح.', en: 'Presses from outside-in to block comfortable wide exits.' },
      support: { ar: 'يتناوب مع المهاجم الصريح في ضرب العمق وسحب الدفاع.', en: 'Alternates depth sprints with the striker to stretch defenders.' },
      cue: { ar: 'فور رفع رأس لاعب الوسط، اطلب الكرة خلف ظهر الظهير فوراً.', en: 'The moment your midfielder gets his head up, sprint behind the fullback.' },
      mistake: { ar: 'الوقوع في التسلل أو طلب الكرة في القدم بينما الظهر مفتوح.', en: 'Drifting offside or asking to feet when space behind is wide open.' },
      correction: { ar: 'قوّس ركضتك على خط المدافع وانطلق لحظة لمسة الممرّر.', en: 'Curve your run level with the defender and explode on the passer’s touch.' },
    },
    fwd: {
      profile: { ar: 'مهاجم ضغط شرس واختراق عمودي مباشر', en: 'High-Intensity Vertical Striker' },
      withBall: { ar: 'ينهي الهجمة سريعاً بلمسة ولمستين أو يسند للقادم من الخلف.', en: 'Finishes decisively in 1–2 touches or cushions layoffs for surging midfielders.' },
      withoutBall: { ar: 'يضغط بلا هوادة على قلبي الدفاع ويضرب المساحة العمودية فوراً.', en: 'Harries center backs relentlessly and attacks vertical channels immediately.' },
      attack: { ar: 'يفرض تهديداً دائماً في العمق يفتح الصندوق لموجات الوسط.', en: 'Provides constant depth threat that drags defenders away from the box edge.' },
      defend: { ar: 'يقود الضغط العالي ويمنع أي تمريرة طويلة مريحة من قلب الدفاع.', en: 'Leads the high press so defenders never get time to lift a clean long ball.' },
      support: { ar: 'يعمل كثنائي عمودي متناغم مع صانع اللعب أو المهاجم المجاور.', en: 'Pairs vertically with the #10 or second striker to overwhelm center backs.' },
      cue: { ar: 'اضغط على قدم المدافع القوية لتجبره على تمريرة متعجلة أو خطأ.', en: 'Press the defender’s strong foot to force a rushed pass or mistake.' },
      mistake: { ar: 'ترك قلب الدفاع يرفع رأسه ويمرر كرة طويلة خلف خطنا العالي.', en: 'Allowing the center back clean time to loft balls over our high line.' },
      correction: { ar: 'لا تترك ثانية راحة لحامل الكرة في عمق دفاع الخصم.', en: 'Never grant a calm second to the opposing ball-playing defender.' },
    },
  },

  fluid_wall_pass: {
    gk: {
      profile: { ar: 'حارس بداية انسيابية هادئة', en: 'Composed Fluid Build-Up Goalkeeper' },
      withBall: { ar: 'يبدأ الهجمة بتمريرات أرضية ناعمة للوسط والأطراف لبناء الإيقاع.', en: 'Starts attacks with calm grounded passes into midfield and fullbacks to build flow.' },
      withoutBall: { ar: 'يتحرّك بذكاء كخيار أمان لإعادة تدوير الكرة والحفاظ على الانسيابية.', en: 'Offers a calm reset angle to recycle possession and maintain rhythm.' },
      attack: { ar: 'يُطلق التحول السلس عبر تمرير سريع للأطراف المفتوحة.', en: 'Starts fluid transitions with crisp wide distribution.' },
      defend: { ar: 'ينظّم خط الدفاع ويغطي المساحات المفتوحة خلف الأظهرة المتقدمة.', en: 'Organizes rear cover behind overlapping fullbacks.' },
      support: { ar: 'يشكّل خيار التمرير الآمن تحت الضغط دون تشتيت.', en: 'Provides a composed pressure valve without wasteful clearances.' },
      cue: { ar: 'اختر التمريرة التي تسمح لزميلك بالاستلام متجهاً للأمام.', en: 'Pick the pass that lets your teammate receive facing forward.' },
      mistake: { ar: 'إرسال كرات هوائية تفقد الفريق ميزته الفنية.', en: 'Punting aerial balls that surrender the team’s technical advantage.' },
      correction: { ar: 'مرّر على الأرض لقدم الزميل البعيدة عن الضاغط.', en: 'Pass firmly on the turf to the teammate’s safe far foot.' },
    },
    def: {
      profile: { ar: 'ظهير مساند متداخل (Overlapping Link)', en: 'Attacking Overlapping Link Defender' },
      withBall: { ar: 'يمرر للوسط ثم ينطلق فوراً في «خذ وهات» على الطرف لكسر التكتل.', en: 'Plays inside and sprints immediately for a wide give-and-go around the block.' },
      withoutBall: { ar: 'يوازن بين التداخل الهجومي والعودة السريعة لحماية المساحة الخلفية.', en: 'Balances overlapping runs with disciplined recovery into defensive cover.' },
      attack: { ar: 'يوفّر العرض الهجومي المتواصل ويرسل عرضيات أرضية دقيقة للخلف.', en: 'Supplies relentless width and crisp pull-backs into the penalty spot.' },
      defend: { ar: 'يغلق الزاوية العكسية ويتجنب اندفاع كلا الظهيرين معاً في نفس اللحظة.', en: 'Tucks in on the weak side so both fullbacks never vacate together.' },
      support: { ar: 'يربط مع الجناح وصانع اللعب في مثلثات تمرير سريعة.', en: 'Combines with the winger and #10 in rapid wall-pass triangles.' },
      cue: { ar: 'عندما يقطع الجناح للداخل، انطلق فوراً في المساحة الخارجية خلفه.', en: 'As soon as the winger cuts inside, overlap immediately down the outside lane.' },
      mistake: { ar: 'تقدّم المدافعين معاً وترك العمق مكشوفاً للمرتدات.', en: 'Both defenders pushing forward together, exposing central space.' },
      correction: { ar: 'قاعدة التناوب: طرف يصعد، والطرف المقابل يؤمّن العمق.', en: 'Seesaw rule: one flank overlaps while the opposite defender locks central cover.' },
    },
    mid: {
      profile: { ar: 'مايسترو «خذ وهات» ولمسة واحدة', en: 'One-Touch Wall-Pass Maestro' },
      withBall: { ar: 'يمرر ويتحرّك فوراً («مرّر وانطلق») لكسر خطوط الدفاع المتكتل.', en: 'Plays crisp one-touch passes and immediately darts forward ("pass and move").' },
      withoutBall: { ar: 'يتحرّك باستمرار في الزاوية العمياء للمدافعين ليخلق خيارات تمرير متتالية.', en: 'Constantly darts into defenders’ blind sides to offer consecutive outlets.' },
      attack: { ar: 'ينسج شبكات تمرير قصيرة حول الصندوق ويمرّر البينية الحاسمة.', en: 'Weaves rapid short passing webs around the box and slips killer through balls.' },
      defend: { ar: 'يستعيد الكرة بقراءة التمرير ويحمي العمق عند تقدم الأظهرة.', en: 'Intercepts passes smartly and protects central lanes when fullbacks overlap.' },
      support: { ar: 'يشكّل قلب كل مثلث هجومي في الثلث الأخير.', en: 'Forms the creative hub of every attacking triangle in the final third.' },
      cue: { ar: 'لا تقف بعد التمرير أبداً — التمريرة هي بداية ركضتك في المساحة.', en: 'Never admire your pass — every pass triggers your immediate off-ball run.' },
      mistake: { ar: 'الاحتفاظ الزائد بالكرة مما يسمح للدفاع بالتكتل وإغلاق الممرات.', en: 'Holding onto the ball too long, allowing the defence to settle.' },
      correction: { ar: 'لمسة أو لمستان ثم حركة ذكية في الظهر المفتوح.', en: 'One or two touches, then glide immediately into the open pocket.' },
    },
    wing: {
      profile: { ar: 'جناح إبداعي متداخل نحو العمق', en: 'Creative Inside-Cutting Winger' },
      withBall: { ar: 'يدخل لنصف المساحة لتبادل «1-2» سريع مع المهاجم وصانع اللعب.', en: 'Drifts into the half-space to trigger rapid 1-2s with the striker and #10.' },
      withoutBall: { ar: 'يفتح الطرف للظهير المتداخل ثم يقطع قطرياً داخل منطقة الجزاء.', en: 'Clears the wide channel for the overlapping back, then cuts diagonally into the box.' },
      attack: { ar: 'يصنع الفرص بالتمريرات البينية القصيرة ويسدد من أنصاف المساحات.', en: 'Creates chances via tight combinations and finishes from half-space pockets.' },
      defend: { ar: 'يعود لتضييق الممر النصفي وإغلاق زاوية التمرير العكسي.', en: 'Tracks inside to seal the half-space and block switch passes.' },
      support: { ar: 'يتبادل المركز بسلاسة مع صانع اللعب لخلط رقابة الخصم.', en: 'Interchanges smoothly with the #10 to disorient opposing markers.' },
      cue: { ar: 'إذا تبعك الظهير للداخل، مرّر للظهير الزميل المنطلق في المساحة الفارغة.', en: 'When the opposing fullback follows you inside, release your overlapping teammate.' },
      mistake: { ar: 'الانعزال على الطرف دون التفاعل مع مجموعات الوسط.', en: 'Staying isolated wide without linking into central combinations.' },
      correction: { ar: 'اقترب لنصف المساحة عند تدوير الكرة ثم اخترق بالزاوية العمياء.', en: 'Step into the half-space to combine, then burst through the blind side.' },
    },
    fwd: {
      profile: { ar: 'مهاجم متحرّك شريك في «1-2» والانطلاقات', en: 'Fluid Link-Up & Blind-Side Striker' },
      withBall: { ar: 'يعمل كحائط تمرير حريري بلمسة واحدة ثم يلتف فوراً لاستقبال البينية.', en: 'Acts as a silky one-touch wall passer before spinning immediately for the return.' },
      withoutBall: { ar: 'يقوم بركضات قطرية من الخارج للداخل في الزاوية العمياء للمدافعين.', en: 'Executes curved outside-to-in runs across the defenders’ blind side.' },
      attack: { ar: 'يربط مع الوسط الهجومي ويخترق الصندوق بتمريرات متسلسلة سريعة.', en: 'Combines with attacking mids and slices into the box via rapid sequences.' },
      defend: { ar: 'يوجّه بناء الخصم بعيداً عن العمق ويستعد لربط التحول السلس.', en: 'Steers opponent build-up wide and stays poised to link swift counters.' },
      support: { ar: 'يتبادل الأدوار مع الجناح الداخلي لفتح ممر مركزي للتسديد.', en: 'Rotates with the inverted winger to carve open central shooting lanes.' },
      cue: { ar: 'مرّر بلمسة واحدة لصانع اللعب وانطلق فوراً نحو الفراغ خلف المدافع.', en: 'Bounce first-time to the #10 and sprint straight into the vacated gap.' },
      mistake: { ar: 'الركض المباشر في خط مستقيم يسهّل مراقبته أو يوقعه بالتسلل.', en: 'Running in a predictable straight line that is easy to track or flag offside.' },
      correction: { ar: 'قوّس ركضتك بزاوية قطرية واطلب الكرة في المساحة لا في القدم.', en: 'Curve your run diagonally and demand the ball into stride.' },
    },
  },

  compact_block_counter: {
    gk: {
      profile: { ar: 'حارس قيادة الحصن وإطلاق المرتدة', en: 'Box Commander & Direct Counter Launcher' },
      withBall: { ar: 'يوزّع الكرة بسرعة ودقة للمهاجم أو الجناح الفارغ فور إمساك العرضية.', en: 'Distributes rapidly to the free forward or wide outlet right after claiming crosses.' },
      withoutBall: { ar: 'يضبط تمركز الكتلة الدفاعية ويحمي منطقة الست ياردات بحزم.', en: 'Commands the compact block’s spacing and dominates the six-yard box.' },
      attack: { ar: 'يختصر الملعب بتمريرة متقنة تطلق المرتدة من لمستين.', en: 'Bypasses opponent pressure with accurate counter-launching throws/kicks.' },
      defend: { ar: 'يوحّد صوت الدفاع لإغلاق زاوية التسديد وإبعاد العرضيات.', en: 'Organizes shot-blocking angles and claims wide deliveries decisively.' },
      support: { ar: 'يبث الهدوء ويمنع الذعر أثناء موجات ضغط الخصم.', en: 'Radiates composure to keep the defensive block disciplined under pressure.' },
      cue: { ar: 'فور التقاط الكرة، ابحث أولاً عن الجناح العكسي المنطلق خلف ظهر الخصم.', en: 'Upon claiming, scan first for the far-side runner sprinting behind the opponent.' },
      mistake: { ar: 'الخروج غير المحسوب أو فقدان الكرة بتمريرة قصيرة خطرة.', en: 'Taking unnecessary build-up risks near goal when direct counter lanes are open.' },
      correction: { ar: 'الأمان أولاً: اختر التمريرة المضمونة أو إطلاق المرتدة السريعة.', en: 'Security first: choose the clean outlet or direct counter launch.' },
    },
    def: {
      profile: { ar: 'مدافع كتلة حديدية مغلِق للعمق', en: 'Iron Compact-Block Central Shield' },
      withBall: { ar: 'يمرر الكرة الأولى بأمان وقوة نحو المحور أو المهاجم المحطة لإطلاق المرتدة.', en: 'Plays a crisp, safe first forward pass into the pivot or target striker to spark the break.' },
      withoutBall: { ar: 'يحافظ على مسافة قصيرة جداً مع زملائه ويمنع أي تمريرة عمودية بين الخطوط.', en: 'Maintains razor-tight spacing with partners, denying every central vertical pass.' },
      attack: { ar: 'يؤمّن الخلف ولا يصعد إلا بعد ضمان توازن الكتلة.', en: 'Locks rear security and advances only when full cover is ensured.' },
      defend: { ar: 'يدفع الخصم للأطراف ويضاعف الرقابة قرب منطقة الجزاء بلا أخطاء مجانية.', en: 'Forces play wide and doubles dangerous threats near the box without reckless fouls.' },
      support: { ar: 'يغطي ظهر الظهير فور خروجه لمواجهة جناح الخصم.', en: 'Slides immediately behind the fullback whenever he engages a wide winger.' },
      cue: { ar: 'لا تخرج من الخط لمطاردة خصم بظهره للمرمى إلا مع تغطية مؤكدة خلفك.', en: 'Never step out of the block unless cover behind you is locked in.' },
      mistake: { ar: 'الانجرار للضغط الفردي وفتح ممر مباشر نحو المرمى.', en: 'Diving in solo and splitting the defensive bank wide open.' },
      correction: { ar: 'أغلق العمق أولاً، وجرّ الخصم للخط الجانبي حيث يقل خطره.', en: 'Protect the center first; steer the ball toward the touchline.' },
    },
    mid: {
      profile: { ar: 'حارس أنصاف المساحات ومُطلق المرتدة', en: 'Half-Space Screener & Counter Catalyst' },
      withBall: { ar: 'يُخرج الكرة بأول تمريرة أمامية دقيقة بمجرد افتكاكها نحو المساحة الفارغة.', en: 'Delivers the decisive first forward pass into space immediately after winning the ball.' },
      withoutBall: { ar: 'يُبقي مسافة 6–8 أمتار من خط الدفاع ليُغلق تماماً الممرات بين الخطوط.', en: 'Stays 6–8m ahead of the back line, suffocating all pockets between lines.' },
      attack: { ar: 'ينضم كموجة مساندة ثانية للمرتدة لإنهاء الهجمة في 3–4 تمريرات.', en: 'Surges as the second counterattacking wave to finish in 3–4 passes.' },
      defend: { ar: 'يرحّل جماعياً مع خط الوسط ويحمي أنصاف المساحات بانضباط صارم.', en: 'Shuttles laterally in unison with the midfield bank, locking half-spaces.' },
      support: { ar: 'يضاعف الرقابة مع الظهير على الطرف القريب من الكرة.', en: 'Doubles wide threats alongside the ball-side defender.' },
      cue: { ar: 'فور افتكاك الكرة، انظر للمهاجم في أول ثانية قبل أن يرتد الخصم.', en: 'The instant possession is won, look forward to the striker before opponents recover.' },
      mistake: { ar: 'ترك فجوة بين خط الوسط والدفاع تسمح لصانع ألعاب الخصم بالدوران.', en: 'Letting space open between midfield and defence for the opponent #10.' },
      correction: { ar: 'اقترب من خط الدفاع عند اقتراب الخصم من الثلث الأخير ولا تسمح بتمريرة بينية.', en: 'Squeeze tight to the back line in the defensive third; zero passes through the middle.' },
    },
    wing: {
      profile: { ar: 'جناح منضبط دفاعياً وصاروخ مرتدات', en: 'Disciplined Track-Back & Counter Sprinter' },
      withBall: { ar: 'ينطلق بسرعة خارقة في المساحة الفارغة خلف ظهير الخصم المتقدّم.', en: 'Explodes at full pace into the space vacated behind the opponent fullback.' },
      withoutBall: { ar: 'ينضم للداخل ليحوّل خط الوسط لجدار مغلق ويضاعف الرقابة على الجناح.', en: 'Tucks narrow to seal the midfield bank and double-team opposing wingers.' },
      attack: { ar: 'يضرب المساحة الضعيفة للخصم ويحسم المرتدة بتمريرة عرضية أرضية.', en: 'Punishes exposed flanks and finishes breaks with sharp low deliveries.' },
      defend: { ar: 'يعود خلف الكرة فوراً ليغلق ممر نصف المساحة بالكامل.', en: 'Recovers behind the ball immediately to shut the half-space channel.' },
      support: { ar: 'يحمي الظهير دفاعياً ويدعم المهاجم هجومياً بأسرع تحول.', en: 'Shields the fullback defensively and sprints to support the striker on turnover.' },
      cue: { ar: 'عندما يهاجم الخصم من جهتك اضغط بمساندة الظهير؛ وعندما تُفتك الكرة انطلق للعمق!', en: 'Double-team with your fullback in defence; sprint vertically the moment we win it!' },
      mistake: { ar: 'التكاسل في العودة الدفاعية وترك الظهير في موقف 2 ضد 1.', en: 'Failing to track back, stranding the fullback in a 2v1.' },
      correction: { ar: 'التزامك الدفاعي هو ما يصنع لك المساحة الذهبية في المرتدة.', en: 'Your defensive discipline creates the exact space you will punish on the counter.' },
    },
    fwd: {
      profile: { ar: 'مهاجم محطة وحسم للمرتدات الخاطفة', en: 'Counterattack Target & Clinical Finisher' },
      withBall: { ar: 'يحمي الكرة بجسمه لثانية واحدة ريثما ينطلق الجناح أو ينهي بلمسة حاسمة.', en: 'Shields the ball for one beat to release sprinting runners, or finishes clinically.' },
      withoutBall: { ar: 'يغلق ممر الارتكاز ويقف جاهزاً على كتف آخر مدافع لانطلاقة المرتدة.', en: 'Screens the opponent pivot while poised on the last defender’s shoulder to break.' },
      attack: { ar: 'يهاجم المساحة العمودية بقوة وينهي المرتدات بأعلى فاعلية.', en: 'Attacks open channels decisively and converts counters ruthlessly.' },
      defend: { ar: 'يؤخّر بناء الخصم ويوجهه نحو الكماشة الجانبية.', en: 'Delays opponent progression and funnels play into our wide trap.' },
      support: { ar: 'يربط مع المهاجم الثاني أو الجناح القادم بسرعة لخلق 2 ضد 1.', en: 'Combines with the second runner to create rapid 2v1 breaks.' },
      cue: { ar: 'لا تقف ساكناً أثناء الدفاع: تمركز في الممر الذي سيخليه ظهير الخصم.', en: 'Stay proactive in defence: position in the exact lane the opponent fullback vacates.' },
      mistake: { ar: 'فقدان الكرة الأولى في المرتدة بمراوغة غير ضرورية.', en: 'Losing the first counter pass by forcing an unnecessary dribble.' },
      correction: { ar: 'أول لمسة آمنة ثم التمريرة القاتلة للزميل المنطلق.', en: 'Secure the first touch, then release the surging teammate immediately.' },
    },
  },

  pragmatic_trap_switch: {
    gk: {
      profile: { ar: 'حارس تكتيكي يقرأ التحولات والمخاطر', en: 'Pragmatic Risk-Managing Goalkeeper' },
      withBall: { ar: 'يختار التمريرة الأكثر أماناً أو الكرة الطولية المباشرة للجهة الضعيفة للخصم.', en: 'Selects safe circulation or direct launches into the opponent’s exposed weak side.' },
      withoutBall: { ar: 'يدير خط الدفاع لإغلاق نقاط قوة الخصم وتهدئة الإيقاع عند التقدم.', en: 'Directs defensive organization to neutralize key threats and manage tempo when ahead.' },
      attack: { ar: 'يستغل تقدم الخصم بإرسال كرات مباشرة نحو الجناح غير المراقب.', en: 'Exploits opponent over-commitment with accurate switches to the free flank.' },
      defend: { ar: 'يحافظ على أعلى درجة تركيز أمام العرضيات والكرات الثابتة.', en: 'Maintains ruthless focus on set pieces and crosses.' },
      support: { ar: 'يذكّر خط الدفاع والوسط بمفاتيح خطورة الخصم طوال المباراة.', en: 'Constantly reminds defenders and pivots of the opponent’s key danger men.' },
      cue: { ar: 'عند التقدم بالنتيجة، لا تخاطر ببناء قصير وسط ضغط خانق.', en: 'When protecting a lead, never force risky short passes into a high press.' },
      mistake: { ar: 'الاندفاع غير المبرر أو فقدان التركيز في الكرات الثابتة.', en: 'Unnecessary rushing out or lapses on set pieces.' },
      correction: { ar: 'التحكم بالإيقاع والقرار الهادئ يصنع الفارق في المباريات المتكافئة.', en: 'Calm decisions and tempo control win tight tactical matches.' },
    },
    def: {
      profile: { ar: 'مدافع منضبط غير متماثل (Asymmetric)', en: 'Pragmatic Asymmetric Defender' },
      withBall: { ar: 'يمرر للجهة القوية الهجومية ويثبت كمدافع ثالث عند تقدم الطرف المقابل.', en: 'Feeds the strong attacking flank and tucks in as a third back when the other advances.' },
      withoutBall: { ar: 'يُحيّد أخطر مهاجم للخصم برقابة محكمة ومساندة فورية.', en: 'Neutralizes the opponent’s biggest threat with disciplined marking and cover.' },
      attack: { ar: 'يوفّر قاعدة آمنة لا تترك أي مساحة للتحول العكسي.', en: 'Provides a rock-solid rear base denying counterattacking space.' },
      defend: { ar: 'يحفظ خط التوازن ويضرب مصيدة الضغط في منتصف الملعب فقط.', en: 'Holds structural shape and springs traps selectively in the middle third.' },
      support: { ar: 'يتكامل مع المحور الدفاعي لإقفال ممر #10 للخصم.', en: 'Works in lockstep with the holding pivot to shut out the opposing #10.' },
      cue: { ar: 'اعرف متى تثبت ومتى تنطلق: لا تترك ظهرك مكشوفاً أبداً ضد مهاجم سريع.', en: 'Know when to stay and when to go — never expose your back to a pacey winger.' },
      mistake: { ar: 'مطاردة الكرة للأمام وفتح الممر أمام أخطر لاعب في الخصم.', en: 'Stepping out recklessly and freeing the opponent’s key attacker.' },
      correction: { ar: 'احمِ المساحة الأخطر أولاً ثم استخلص الكرة بهدوء.', en: 'Protect the most dangerous space first, then win the duel cleanly.' },
    },
    mid: {
      profile: { ar: 'قفل الوسط وموجّه المصيدة والتحول', en: 'Mid-Block Lock & Surgical Transition Trigger' },
      withBall: { ar: 'يُطلق الكرة القطرية الأولى مباشرة نحو الجهة الضعيفة المكشوفة للخصم.', en: 'Whips the immediate diagonal switch into the opponent’s exposed weak flank.' },
      withoutBall: { ar: 'يُغلق محور بناء الخصم وينصب مصيدة استخلاص في منتصف الملعب.', en: 'Locks down the opponent’s chief creator and springs mid-block interception traps.' },
      attack: { ar: 'يقود التحول المدروس ويدير إيقاع اللعب حسب النتيجة.', en: 'Drives calculated transitions and regulates tempo to match the scoreline.' },
      defend: { ar: 'يمنع التمريرات البينية القطرية ويؤمّن العمق أمام قلبي الدفاع.', en: 'Blocks diagonal line-breakers and shields the zone ahead of center backs.' },
      support: { ar: 'يشكّل الجسر الفوري بين استخلاص الدفاع وانطلاقة المهاجمين.', en: 'Bridges defensive steals straight into attacking transitions.' },
      cue: { ar: 'بمجرد قطع الكرة في الوسط، انقل اللعب فوراً للطرف الأقل كثافة عند الخصم.', en: 'Right after winning the mid-block trap, switch immediately to the underloaded flank.' },
      mistake: { ar: 'التسرع بتمرير عشوائي يُعيد الكرة للخصم مباشرة.', en: 'Forcing a low-percentage pass that hands possession straight back.' },
      correction: { ar: 'دقة التمريرة الأولى في التحول أهم من سرعتها العمياء.', en: 'Accuracy on the first transition pass beats blind haste.' },
    },
    wing: {
      profile: { ar: 'جناح التحول الجراحي والواجب المزدوج', en: 'Surgical Transition Winger (Two-Way)' },
      withBall: { ar: 'يهاجم المساحة المكشوفة 1 ضد 1 بسرعة وحسم قبل عودة التغطية.', en: 'Attacks open space 1v1 decisively before recovery defenders arrive.' },
      withoutBall: { ar: 'يلتزم بمراقبة ظهير الخصم الصاعد ويستعد للانقضاض خلف ظهره.', en: 'Tracks the opposing attacking fullback, then sprints behind him on turnover.' },
      attack: { ar: 'يستغل تفوّق السرعة في التحول لصناعة فرص محققة.', en: 'Exploits transition speed to generate high-value scoring chances.' },
      defend: { ar: 'يضاعف الحماية الدفاعية على الطرف القوي للخصم.', en: 'Doubles defensive protection against the opponent’s strongest flank.' },
      support: { ar: 'يتحرك قطرياً لمساندة المهاجم المحوري وصناعة 2 ضد 2 سريعة.', en: 'Cuts diagonally to link with the striker in rapid 2v2 breaks.' },
      cue: { ar: 'راقب لحظة صعود ظهير الخصم — تلك هي إشارة انطلاقتك القادمة.', en: 'Track the moment the opposing fullback commits high — that is your break cue.' },
      mistake: { ar: 'إهمال الواجب الدفاعي أمام الظهير الهجومي للخصم.', en: 'Neglecting tracking duties against an attacking fullback.' },
      correction: { ar: 'أدِّ الواجب الدفاعي أولاً لتكسب المساحة المفتوحة في المرتدة.', en: 'Do the defensive shift first to earn the open runway on transition.' },
    },
    fwd: {
      profile: { ar: 'مهاجم محوري قاتل للمساحات الضعيفة', en: 'Clinical Target & Weak-Side Exploiter' },
      withBall: { ar: 'يثبّت الكرة بقوة ويمرر للجناح القاطع أو ينهي الفرصة بدم بارد.', en: 'Holds play strongly to release surging wingers or finishes ice-cold.' },
      withoutBall: { ar: 'يستهدف أبطأ مدافع في الخصم ويتحرك ذكياً بين خطوطه.', en: 'Targets the opponent’s slowest defender and lurks cleanly between lines.' },
      attack: { ar: 'يحوّل أنصاف الفرص لأهداف ويقود التحول بأقل عدد لمسات.', en: 'Turns half-chances into goals with ruthless low-touch efficiency.' },
      defend: { ar: 'يقطع ممر الارتكاز لإجبار الخصم على الدخول في مصيدة منتصف الملعب.', en: 'Screens the pivot to steer opponents straight into our mid-block trap.' },
      support: { ar: 'يربط مع صانع اللعب #10 والجناح المعاكس بفعالية.', en: 'Links cleanly with the #10 and far-side winger.' },
      cue: { ar: 'اختر التمركز على كتف المدافع الأقل سرعة عند التحضير للمرتدة.', en: 'Position on the slower center back’s shoulder as the counter forms.' },
      mistake: { ar: 'الابتعاد المبالغ عن العمق مما يحرم الفريق من محطة ارتكاز.', en: 'Drifting too wide and depriving the team of a central outlet.' },
      correction: { ar: 'ابقَ محطة مركزية موثوقة تفتح الطريق للجناحين.', en: 'Stay a reliable central fulcrum unlocking both flanks.' },
    },
  },

  man_oriented_vertical: {
    gk: {
      profile: { ar: 'حارس شجاع يدعم البناء تحت الضغط', en: 'Brave Build-Up & High-Coverage Keeper' },
      withBall: { ar: 'يمرر بسرعة عالية لتسريع الإيقاع وتجاوز الضغط الفردي للخصم.', en: 'Distributes at brisk tempo to break opponent marking immediately.' },
      withoutBall: { ar: 'يغطي الظهر المتقدّم ويدير تبديل مراجع الرقابة بصوت واضح.', en: 'Sweeps aggressively and calls marking handoffs clearly.' },
      attack: { ar: 'يحافظ على النسق العالي في إعادة تشغيل الكرة بلا تأخير.', en: 'Keeps restart tempo relentless without letting opponents settle.' },
      defend: { ar: 'يؤمّن الكرات البينية المباشرة خلف المدافع الزائد (+1).', en: 'Covers vertical balls behind the spare defender.' },
      support: { ar: 'يمنح خياراً آمناً لقلب الدفاع الزائد لكسر الضغط.', en: 'Gives the spare center back a calm outlet.' },
      cue: { ar: 'أعد تشغيل الكرة بأقصى سرعة عندما يكون الخصم خارج تمركزه.', en: 'Restart play instantly whenever opponents are caught out of shape.' },
      mistake: { ar: 'التباطؤ في بدء اللعب وإهدار زخم الكثافة العالية.', en: 'Slowing restarts and surrendering intensity momentum.' },
      correction: { ar: 'التوزيع السريع والدقيق يربك دفاع الخصم قبل أن يلتقط أنفاسه.', en: 'Quick, crisp distribution disorients opponents before they reset.' },
    },
    def: {
      profile: { ar: 'مدافع رقابة لصيقة + مدافع زائد (+1)', en: 'Man-Oriented Duelist / +1 Spare Defender' },
      withBall: { ar: 'ينطلق عمودياً بقوة أو يمرر للخط الأمامي لكسر الرقابة الفردية.', en: 'Drives vertically or fires sharp vertical passes to break marking.' },
      withoutBall: { ar: 'يتتبع خصمه المحدّد بحزم بينما يحمي المدافع الزائد العمق.', en: 'Tracks his assigned man tightly while the +1 spare defender covers depth.' },
      attack: { ar: 'يتقدّم لكسر التوازن العددي وخلق تفوق على الأطراف.', en: 'Steps forward to break numerical parity and overload wide lanes.' },
      defend: { ar: 'يفوز بالالتحامات الفردية 1 ضد 1 ولا يمنح خصمه فرصة الدوران.', en: 'Wins 1v1 duels decisively and denies his direct opponent space to turn.' },
      support: { ar: 'يتبادل المرجع بوضوح تام مع زميله عند تقاطع مهاجمي الخصم.', en: 'Communicates clean marking switches when opposing forwards cross.' },
      cue: { ar: 'تأكّد دائماً من بقاء مدافع واحد زائد (+1) في الخلف ضد مهاجمي الخصم.', en: 'Always preserve a +1 spare defender at the back against opposing forwards.' },
      mistake: { ar: 'انجرار كل المدافعين خلف المهاجمين وترك ظهر فارغ بلا غطاء.', en: 'Every defender getting dragged out, leaving zero spare cover behind.' },
      correction: { ar: 'مدافع يضغط بقوة، والمدافع الزائد يغطي المساحة فوراً.', en: 'One defender presses tight; the spare defender covers depth immediately.' },
    },
    mid: {
      profile: { ar: 'محرّك كثافة عالية وتبادل عمودي', en: 'High-Octane Man-Marker & Vertical Runner' },
      withBall: { ar: 'يمرر عمودياً بقوة وينطلق فوراً لدعم الموجة الهجومية بلا توقف.', en: 'Drives vertical passes and sprints relentlessly to support the next phase.' },
      withoutBall: { ar: 'يلتصق بمرجعه في الوسط ويخنق استلامه فور توجه الكرة نحوه.', en: 'Shadows his midfield reference tightly and jumps on every pass toward him.' },
      attack: { ar: 'يُنفّذ دورات تبادلية سريعة على الأطراف لخلق تفوق 2 ضد 1.', en: 'Executes rapid touchline rotations to create 2v1 wide overloads.' },
      defend: { ar: 'يضغط بكثافة مستمرة طوال الهجمة دون السماح باستدارة الخصم.', en: 'Applies relentless pressure denying any comfortable midfield turn.' },
      support: { ar: 'يتبادل المركز مع الطرف أو المهاجم لتحرير زميله من الرقابة.', en: 'Rotates continuously with wide or forward teammates to break marking.' },
      cue: { ar: 'إذا تبعك مراقبك، اسحبه للخارج ليخترق زميلك الممر العمودي المفتوح.', en: 'When your marker follows you wide, pull him out so a teammate attacks the inside lane.' },
      mistake: { ar: 'فقدان المرجع الدفاعي لحظة التحول أو التراخي بدنياً.', en: 'Losing your man-marking reference on transition or dropping intensity.' },
      correction: { ar: 'التزم بمرجعك حتى صافرة الإبعاد، واطلب التبديل المبكر عند الإجهاد.', en: 'Lock onto your reference through the phase, and rotate fresh legs early.' },
    },
    wing: {
      profile: { ar: 'جناح دورات خط التماس والسرعة العمودية', en: 'Touchline Rotation & Vertical Overload Winger' },
      withBall: { ar: 'يدفع الكرة عمودياً بأقصى سرعة ويرسل عرضيات أرضية حادة للمنطلقين.', en: 'Drives vertically at full tilt and flashes low crosses for arriving runners.' },
      withoutBall: { ar: 'يركض ذهاباً وإياباً لمراقبة ظهير الخصم وتفجير الأطراف بالدورات.', en: 'Tracks the opposing fullback relentlessly and sparks touchline rotations.' },
      attack: { ar: 'يكسر خط الدفاع بتبادل المراكز الثلاثي على الطرف.', en: 'Breaks lines via high-speed 3-player touchline rotations.' },
      defend: { ar: 'يمنع بناء الخصم من الأظهرة بضغط لصيق مستمر.', en: 'Chokes opponent fullback progression with tight man-oriented pressure.' },
      support: { ar: 'يرتبط بالظهير ولاعب الوسط في سلسلة ركضات متعاقبة.', en: 'Links with fullback and midfielder in continuous overlapping waves.' },
      cue: { ar: 'ادخل للعمق لسحب الظهير، ثم تبادل فوراً مع الوسط المنطلق للخط.', en: 'Dart inside to drag the fullback, then swap with the midfielder bursting wide.' },
      mistake: { ar: 'الوقوف ساكناً على الخط ما يسهل مراقبته فردياً.', en: 'Standing static on the touchline, making man-marking easy.' },
      correction: { ar: 'الحركة المتواصلة وتبادل المساحات هي مفتاح كسر الرقابة.', en: 'Continuous movement and lane swaps break every marking scheme.' },
    },
    fwd: {
      profile: { ar: 'مهاجم ضغط شرس وحركة قطرية لا تتوقف', en: 'Relentless Pressing & Diagonal Channel Striker' },
      withBall: { ar: 'يُسند الكرة بسرعة للقادم العمودي أو يهاجم المرمى مباشرة.', en: 'Releases rapid layoffs to vertical runners or attacks goal directly.' },
      withoutBall: { ar: 'ينقضّ على قلب الدفاع ويقوم بركضات قطرية متواصلة تفتح العمق.', en: 'Presses center backs aggressively and makes non-stop diagonal runs.' },
      attack: { ar: 'يمزّق الخط الدفاعي بتكرار الركضات بين قلبي الدفاع والظهير.', en: 'Tears defensive lines apart with repeated channel runs.' },
      defend: { ar: 'يربط مرجع الضغط الأول ويمنع أي تمريرة مريحة للوسط.', en: 'Locks onto the first build-up defender to force hurried clearances.' },
      support: { ar: 'يتبادل التحركات القطرية مع المهاجم الثاني أو الجناح.', en: 'Coordinates crossed diagonal runs with the second forward or winger.' },
      cue: { ar: 'ركضة قطرية سريعة لفتح الممر للزميل لا تقل قيمة عن استلام الكرة.', en: 'A decoy diagonal sprint that opens space for a teammate is just as valuable as touching the ball.' },
      mistake: { ar: 'التوقف عن الضغط بعد أول تمريرة ناجحة للخصم.', en: 'Stopping the press after the opponent survives the first pass.' },
      correction: { ar: 'استمر بالضغط الثاني لإجبار الخصم على الخطأ.', en: 'Follow through with the second press wave to force the error.' },
    },
  },

  zonal_compact_slide: {
    gk: {
      profile: { ar: 'حارس تزامن الخطوط والمناطق', en: 'Zonal Line-Sync Sweeper-Keeper' },
      withBall: { ar: 'يمرّر للجهة المفتوحة بهدوء لبناء هجمة جماعية منظمة.', en: 'Distributes calmly into the open zone to initiate synchronized build-up.' },
      withoutBall: { ar: 'يوجّه ترحيل الكتلة يميناً ويساراً ويحمي المساحة خلف الخط المتقارب.', en: 'Directs lateral zonal shifts and sweeps behind the compact high/mid block.' },
      attack: { ar: 'يبدأ التحرك الجماعي المتزن من الخلف.', en: 'Launches balanced collective progression from the back.' },
      defend: { ar: 'يضمن بقاء الخط الخلفي على استقامة واحدة متماسكة.', en: 'Keeps the defensive line aligned on one unified plane.' },
      support: { ar: 'يشكّل الصوت التوجيهي الأعلى لضبط المسافة بين الخطوط.', en: 'Serves as the primary vocal conductor for inter-line compactness.' },
      cue: { ar: 'نادِ «يمين معاً!» أو «يسار معاً!» لحظة خروج التمريرة القطرية.', en: 'Call "Shift right!" or "Shift left!" the moment a diagonal pass leaves the foot.' },
      mistake: { ar: 'السكوت عند تفكك المسافة بين خط الدفاع والوسط.', en: 'Staying silent when vertical distance between lines stretches.' },
      correction: { ar: 'المسافة القصيرة بين الخطوط هي روح الدفاع المناطقي — وجّهها باستمرار.', en: 'Short inter-line distance is the soul of zonal defence — coach it constantly.' },
    },
    def: {
      profile: { ar: 'مدافع مناطقي متزامن (كتلة 25م)', en: 'Synchronized Zonal Line Defender' },
      withBall: { ar: 'يمرر للوسط المتقارب ويصعد بالخط كله معاً فور تقدّم الكرة.', en: 'Passes into compact midfield support and steps the entire line up together.' },
      withoutBall: { ar: 'يتحرك وفقاً للكرة والزملاء لا لمطاردة خصم واحد، مغلقاً كل ثغرة.', en: 'Moves in sync with the ball and teammates rather than chasing solo, sealing gaps.' },
      attack: { ar: 'يدفع الكتلة للأمام لتثبيت الخصم وتقليص مسافة الارتداد.', en: 'Pushes the unit upward to pin opponents and keep recovery distances short.' },
      defend: { ar: 'يضغط في منطقته بغطاء قطري جاهز من الزميل المجاور دائماً.', en: 'Presses in his zone with automatic diagonal cover from the adjacent defender.' },
      support: { ar: 'يبني مثلث تغطية متدرّج خلف أي زميل يخرج للضغط.', en: 'Forms a staggered cover triangle behind any teammate stepping out.' },
      cue: { ar: 'المرجع أولاً: الكرة، ثم زميلك المجاور، ثم المساحة — قبل الخصم.', en: 'Reference order: Ball first, teammate second, space third — before chasing a man.' },
      mistake: { ar: 'مطاردة خصم خارج منطقتك وترك فجوة عملاقة في الخط.', en: 'Chasing an opponent out of your zone and ripping the line open.' },
      correction: { ar: 'سلّم الخصم لزميل المنطقة المجاورة وحافظ على تماسك السلسلة.', en: 'Hand the runner off to the adjacent zone and keep the chain unbroken.' },
    },
    mid: {
      profile: { ar: 'لاعب ترحيل مناطقي وضغط جماعي', en: 'Synchronized Zonal Shuttler & Presser' },
      withBall: { ar: 'يستفيد من تقارب الخطوط في تمريرات قصيرة سريعة ثم تغيير مفاجئ.', en: 'Uses compact spacing for rapid short combos before sharp switches.' },
      withoutBall: { ar: 'يرحّل أفقياً مع كل تمريرة للخصم لإغلاق كل زاوية في نصف الملعب.', en: 'Shifts laterally on every opponent pass to suffocate ball-side angles.' },
      attack: { ar: 'يدخل في موجات منظّمة متقاربة تضمن وجود 3 خيارات حول الكرة.', en: 'Advances in compact waves ensuring 3 close options around the ball.' },
      defend: { ar: 'يحافظ على مسافة قصيرة جداً بين الوسط والدفاع لإعدام المساحة بين الخطوط.', en: 'Maintains minimal vertical gap to the back line, erasing space between lines.' },
      support: { ar: 'يعمل كمرآة متزامنة لزميل الوسط المجاور في التغطية والضغط.', en: 'Mirrors his midfield partner in synchronized pressing and cover.' },
      cue: { ar: 'عندما تنتقل الكرة للطرف، أغلق أنت العمق ونصف المساحة القريب فوراً.', en: 'When the ball moves wide, immediately seal the central and near half-space lanes.' },
      mistake: { ar: 'الوقوف بعيداً على الجانب العكسي وترك العمق مكشوفاً.', en: 'Staying wide on the far side and leaving central gaps open.' },
      correction: { ar: 'اضغط للداخل نحو جهة الكرة لتشكيل كثافة عددية مناطقية.', en: 'Tuck inward toward the ball side to create a zonal overload.' },
    },
    wing: {
      profile: { ar: 'جناح إغلاق مناطقي وضغط جانبي', en: 'Zonal-Squeeze Wide Midfielder' },
      withBall: { ar: 'يستقبل التبديل السريع بعد سحب الخصم ويهاجم المساحة الفارغة.', en: 'Receives rapid switches after drawing opponents and attacks open space.' },
      withoutBall: { ar: 'ينضم للداخل على الجانب البعيد ويضغط بشراسة على الجانب القريب.', en: 'Tucks tight centrally on the weak side and presses aggressively on the ball side.' },
      attack: { ar: 'يوازن العرض الهجومي ويدخل الصندوق عند الهجوم من الجهة المقابلة.', en: 'Provides wide balance and arrives at the back post from opposite attacks.' },
      defend: { ar: 'يغلق ممر العودة للوسط ويجبر الخصم على تمريرة جانبية محاصرة.', en: 'Shuts inside lanes and forces opponents into trapped wide passes.' },
      support: { ar: 'يشكّل خط الترحيل الخارجي المتزامن مع خط الوسط.', en: 'Anchors the outer edge of the synchronized midfield bank.' },
      cue: { ar: 'إذا كانت الكرة في الجهة المقابلة، انضم لنصف المساحة — لا تقف معزولاً على الخط.', en: 'When the ball is on the opposite flank, tuck into the half-space — never stand isolated.' },
      mistake: { ar: 'الابتعاد عن الكتلة أثناء الدفاع وفتح قناة تمرير قطرية.', en: 'Detaching from the block defensively and opening diagonal lanes.' },
      correction: { ar: 'تحرّك كجزء من الحزام المتصل: كلنا نرحّل معاً.', en: 'Move as one linked belt: the entire team slides together.' },
    },
    fwd: {
      profile: { ar: 'قائد تقليص الملعب والضغط المتزامن', en: 'Zonal Pitch-Compressor & Synced Forward' },
      withBall: { ar: 'يستفيد من المساندة القريبة للوسط لتمرير سريع واختراق عمودي.', en: 'Uses close midfield support for quick layoffs and vertical bursts.' },
      withoutBall: { ar: 'يغلق العمق ويقترب من خط الوسط ليبقى طول الفريق مضغوطاً بالكامل.', en: 'Screens the center and stays tight to midfield so total team length stays compressed.' },
      attack: { ar: 'يهاجم المساحة فور استخلاص الكرة من الضغط المناطقي المتزامن.', en: 'Punishes high turnovers won by the synchronized zonal trap.' },
      defend: { ar: 'يوجّه حامل الكرة نحو الجهة المحددة للضغط الجماعي.', en: 'Steers the ball carrier directly into the team’s ball-side zonal squeeze.' },
      support: { ar: 'يشكّل قوس الضغط الأول بالتزامن الكامل مع خط الوسط.', en: 'Forms the leading pressing arc in total sync with the midfield bank.' },
      cue: { ar: 'لا تبتعد أكثر من 12 متراً عن خط وسطك أثناء الدفاع المناطقي.', en: 'Never drift more than 12m ahead of your midfield line during zonal defending.' },
      mistake: { ar: 'البقاء معزولاً في الأمام مما يمدّد المساحة ويكسر التماسك.', en: 'Staying isolated high up, stretching team length and breaking compactness.' },
      correction: { ar: 'اهبط مع الكتلة لتضييق الملعب، ثم انطلق كالسهم فور الافتكاك.', en: 'Compress with the block first, then explode forward on recovery.' },
    },
  },

  adaptive_midfield_control: {
    gk: {
      profile: { ar: 'حارس متزن لإدارة الإيقاع والهدوء', en: 'Composed Tempo-Managing Goalkeeper' },
      withBall: { ar: 'يقرأ ضغط الخصم ويختار بمرونة بين البناء القصير والتغيير الهادئ.', en: 'Reads opponent pressure calmly, choosing flexibly between short build-up and safe switches.' },
      withoutBall: { ar: 'يحافظ على هدوء الخط الخلفي ويدعم التحول السلس بين الدفاع والهجوم.', en: 'Keeps the back line calm and supports smooth transitions between phases.' },
      attack: { ar: 'يُطلق اللعب للوسط المتوازن أو الأجنحة المنطلقة حسب المساحة.', en: 'Feeds the balanced midfield or open wide lanes according to space.' },
      defend: { ar: 'يتمركز بذكاء ويُهدئ الإيقاع عندما يضغط الخصم بشراسة.', en: 'Positions intelligently and calms tempo when opponents surge.' },
      support: { ar: 'يمنح الفريق صمام أمان موثوق في كل مراحل المباراة.', en: 'Acts as a dependable safety valve across every match phase.' },
      cue: { ar: 'تقدّم بالنتيجة = هدّئ الإيقاع؛ تعادل أو تأخّر = سرّع التوزيع للوسط.', en: 'Leading = calm the tempo; level or trailing = accelerate distribution into midfield.' },
      mistake: { ar: 'التمسّك بنمط توزيع واحد رغم تغيّر ضغط الخصم.', en: 'Forcing one distribution pattern despite changing opponent pressure.' },
      correction: { ar: 'اقرأ أول 3 ثوانٍ واختر الحل الأذكى والأقل مخاطرة.', en: 'Read the first 3 seconds and pick the smartest low-risk outlet.' },
    },
    def: {
      profile: { ar: 'مدافع متزن يقرأ التوازن والتغطية', en: 'Balanced Adaptive Cover Defender' },
      withBall: { ar: 'يسلّم الكرة بسلاسة لصنّاع اللعب في الوسط ويختار لحظات التقدم بحكمة.', en: 'Feeds midfield controllers smoothly and picks forward surges selectively.' },
      withoutBall: { ar: 'يحافظ على توازن مرن بين الكتلة المتوسطة وتغطية الأطراف.', en: 'Maintains flexible balance between a compact mid-block and wide cover.' },
      attack: { ar: 'يساند البناء دون المخاطرة بترك مساحات مكشوفة في الخلف.', en: 'Supports build-up cleanly without exposing rear transitions.' },
      defend: { ar: 'يقرأ مسار اللعب ويكسب المواجهات بهدوء وتموضع ذكي.', en: 'Reads danger early and wins duels through calm positioning.' },
      support: { ar: 'يؤمّن حرية لاعبي الوسط الإبداعيين بقاعدة خلفية متماسكة.', en: 'Underwrites midfielders’ creative freedom with a steady defensive base.' },
      cue: { ar: 'دع صانع اللعب يبدع في الأمام، وتكفّل أنت بإطفاء أي شرارة مرتدة.', en: 'Let the creators shine ahead while you calmly extinguish any counter spark.' },
      mistake: { ar: 'فقدان التنظيم عند تحوّل التشكيلة أثناء المباراة.', en: 'Losing spacing when the team adapts shape mid-match.' },
      correction: { ar: 'حافظ على تواصلك المستمر مع لاعب الارتكاز لضبط التوازن.', en: 'Stay constantly connected to the holding midfielder to preserve balance.' },
    },
    mid: {
      profile: { ar: 'قائد التوازن والترابط الإبداعي', en: 'Balanced Midfield Controller & Relational Hub' },
      withBall: { ar: 'يتحكم بإيقاع المباراة ويخلق علاقات تمرير قريبة مع النجوم حول الكرة.', en: 'Controls match tempo and weaves close relational link-ups around the ball.' },
      withoutBall: { ar: 'يتكيّف بين التمركز العميق للتأمين والانضمام للضغط عند الفرص الواضحة.', en: 'Adapts smoothly between deep shielding and selective forward pressing.' },
      attack: { ar: 'يميل نحو جهة الكرة لخلق تفوق فني وتبادل لمسات ذكي.', en: 'Gravitates toward the ball side to build technical overloads and silky combos.' },
      defend: { ar: 'يسد الثغرات بذكاء ويحوّل الكتلة إلى هيكل مدمج مريح عند الدفاع.', en: 'Plugs gaps intelligently and settles the team into a comfortable mid-block.' },
      support: { ar: 'يمثّل نقطة التوازن بين الدفاع الصبور والهجوم الإبداعي.', en: 'Serves as the equilibrium point between patient defence and expressive attack.' },
      cue: { ar: 'اقرأ حالة المباراة: هل نحتاج 5 تمريرات لتهدئة الخصم أم تمريرة عمودية قاتلة؟', en: 'Read the moment: do we need 5 calming passes or one incisive vertical ball?' },
      mistake: { ar: 'التسرّع المستمر أو البطء الدائم دون قراءة إيقاع المباراة.', en: 'Playing at one static speed regardless of match state.' },
      correction: { ar: 'غيّر السرعة بذكاء: الهدوء يجذب الخصم، والتسريع المفاجئ يكسره.', en: 'Vary tempo smartly: patience draws opponents out; sudden acceleration breaks them.' },
    },
    wing: {
      profile: { ar: 'جناح مرن حر الحركة (مرتبط بالوسط)', en: 'Adaptive Free-Roaming Relational Winger' },
      withBall: { ar: 'يتحرك بحرية نحو نصف المساحة للربط مع الوسط أو يهاجم 1 ضد 1 على الطرف.', en: 'Floats into the half-space to overload with midfielders or attacks 1v1 wide.' },
      withoutBall: { ar: 'يقرأ تمركز المهاجم ويملأ المساحة الشاغرة بمرونة عالية.', en: 'Reads the striker’s movement and fills open attacking lanes instinctively.' },
      attack: { ar: 'يخلق تفوقاً عددياً حول الكرة ثم يعزل نفسه للتسديد أو التمرير الحاسم.', en: 'Creates ball-side overloads before peeling free to shoot or assist.' },
      defend: { ar: 'يعود لتشكيل خط وسط رباعي متوازن عند الدفاع المنظم.', en: 'Drops into a balanced midfield line during organized defensive spells.' },
      support: { ar: 'يشكّل ثنائيات متناغمة مع المهاجم ولاعب الوسط القريب.', en: 'Forms intuitive combinations with the striker and near midfielder.' },
      cue: { ar: 'تحرّك نحو المساحة التي تمنحك أفضلية فنية 1 ضد 1 أو 2 ضد 1.', en: 'Move toward the zone that gives you the cleanest 1v1 or 2v1 technical edge.' },
      mistake: { ar: 'ازدحام منطقة واحدة بلا ترك خيار مفتوح على الجانب العكسي.', en: 'Over-crowding one side with zero weak-side outlet.' },
      correction: { ar: 'عندما تتكدّس الكرة على جهة، افتح الجهة العكسية لتسلم بحرية تامة.', en: 'When one flank congests, peel to the weak side for a free reception.' },
    },
    fwd: {
      profile: { ar: 'مهاجم متكيّف يربط ويحسم بذكاء', en: 'Adaptive Link-Up & Clinical Finisher' },
      withBall: { ar: 'يربط بسلاسة مع لاعبي الوسط المبدعين ويجيد إنهاء الهجمات من أنصاف الفرص.', en: 'Links effortlessly with creative midfielders and finishes cleanly from any angle.' },
      withoutBall: { ar: 'يتحرّك بذكاء نحو الجهة القوية لخلق تفوق أو ينطلق في العمق عند التبديل.', en: 'Drifts toward overloads to combine, or attacks depth on rapid switches.' },
      attack: { ar: 'يوازن بين التثبيت داخل الصندوق والهبوط لربط الوسط.', en: 'Balances box presence with intelligent drops into link-up pockets.' },
      defend: { ar: 'يغلق زاوية البناء الرئيسية بهدوء ويوفر الطاقة للانطلاقة الحاسمة.', en: 'Screens the primary build-up lane smartly, conserving burst energy for counters.' },
      support: { ar: 'يتناغم مع حرية الأجنحة ويفتح لهم مسارات القطع للداخل.', en: 'Harmonizes with roaming wingers, opening inside cutting lanes.' },
      cue: { ar: 'إذا مال الجناح للداخل، تحرّك أنت للعمق أو الطرف المعاكس لتوسيع الدفاع.', en: 'When a winger drifts inside, stretch depth or peel opposite to pull defenders.' },
      mistake: { ar: 'البقاء معزولاً بعيداً عن إيقاع الوسط الإبداعي.', en: 'Staying disconnected from the creative midfield rhythm.' },
      correction: { ar: 'تواصل بالعين مع صانع اللعب واضبط لحظة انطلاقك على لمسته.', en: 'Make eye contact with the playmaker and time your run to his touch.' },
    },
  },
};

function groupForRole(slot: FormationSlotDef): 'gk' | 'def' | 'mid' | 'wing' | 'fwd' {
  if (slot.roleGroup === 'gk') return 'gk';
  if (slot.roleGroup === 'def') return 'def';
  if (slot.roleGroup === 'wing') return 'wing';
  if (slot.roleGroup === 'fwd') return 'fwd';
  return 'mid';
}

/**
 * Generates complete, slot-stable bilingual instructions for EVERY slot in a formation
 * under a specific Tactical Identity — strictly keyed by slot.id & explicit roleId,
 * separating base position from tactical behavior profile!
 */
export function buildIdentitySlotInstructions(
  formatId: CoreTacticalFormatId,
  formationId: string,
  motionStyle: IdentityMotionStyle,
  overrides?: Partial<Record<string, Partial<IdentityPlayerSlotInstruction>>>
): Record<string, IdentityPlayerSlotInstruction> {
  const form = getFormationDef(formatId, formationId);
  const styleMap = STYLE_BEHAVIORS[motionStyle];
  const out: Record<string, IdentityPlayerSlotInstruction> = {};

  for (const slot of form.slots) {
    const roleId = getSlotRoleId(slot);
    const grp = groupForRole(slot);
    const arch = styleMap[grp];
    const ov = overrides?.[slot.id];

    out[slot.id] = {
      slotId: slot.id,
      roleId,
      basePositionLabel: ov?.basePositionLabel || {
        ar: `${slot.label} (${slot.short})`,
        en: `${ROLE_LABELS_EN[roleId] || slot.short} (${slot.short})`,
      },
      behaviorProfile: ov?.behaviorProfile || arch.profile,
      startingZone: ov?.startingZone || describeStartingZone(slot, formatId),
      movementWithBall: ov?.movementWithBall || arch.withBall,
      movementWithoutBall: ov?.movementWithoutBall || arch.withoutBall,
      attackingResponsibilities: ov?.attackingResponsibilities || arch.attack,
      defensiveResponsibilities: ov?.defensiveResponsibilities || arch.defend,
      supportRelationships: ov?.supportRelationships || arch.support,
      decisionCues: ov?.decisionCues || arch.cue,
      commonMistakes: ov?.commonMistakes || arch.mistake,
      coachingCorrection: ov?.coachingCorrection || arch.correction,
    };
  }

  return out;
}

function clampCoord(v: number, min = 8, max = 94): number {
  return Math.max(min, Math.min(max, Math.round(v * 10) / 10));
}

export function mapStudioPhaseToIdentityPhase(phase: TacticalPhaseId): IdentityPlaybackPhase {
  if (phase === 'defend') return 'defend';
  if (phase === 'counter' || phase === 'gegenpress' || phase === 'highpress') return 'transition';
  return 'attack';
}

/**
 * Generates genuinely distinct, playable 4-keyframe TacticalSequence animations for any
 * TacticalIdentity across its 3 tactical phases (attack / defend / transition) in AR or EN.
 *
 * Different identities on the EXACT SAME formation produce visibly and tactically different
 * player coordinates, ball paths, pressing traps, zones, triangles, and bilingual narrations!
 */
export function buildTacticalIdentitySequence(
  identity: TacticalIdentity,
  phase: IdentityPlaybackPhase,
  lang: TacticsLang = 'ar'
): TacticalSequence {
  const form: FormationDef = getFormationDef(identity.formatId, identity.formationId);
  const coach = getCoachProfile(identity.primaryCoachId);
  const roles = resolveFormationRoleIndices(form);
  const { gkIdx, defIdx, def2Idx, pivotIdx, creatorIdx, supportIdx, wideRightIdx, wideLeftIdx, fwdIdx, secondFwdIdx } = roles;
  const base = form.slots.map((s) => ({ x: s.x, y: s.y }));
  const opp = form.oppDefault.map((o) => ({ x: o.x, y: o.y }));
  const offside = PITCH_SIZE_META[identity.formatId].offside;

  const slotName = (idx: number): string => {
    const slot = form.slots[idx];
    if (!slot) return lang === 'en' ? 'Player' : 'اللاعب';
    const inst = identity.playerRoleInstructions[slot.id];
    return inst ? pickLoc(inst.basePositionLabel, lang) : slot.label;
  };
  const slotBehavior = (idx: number): string => {
    const slot = form.slots[idx];
    const inst = slot ? identity.playerRoleInstructions[slot.id] : undefined;
    return inst ? pickLoc(inst.behaviorProfile, lang) : '';
  };

  const shiftOpp = (dx: number, dy: number) =>
    opp.map((o, i) => (i === 0 ? { ...o } : { x: clampCoord(o.x + dx, 10, 90), y: clampCoord(o.y + dy, 12, 80) }));

  const coachName = pickLoc(coach.displayName, lang);
  const varName = pickLoc(identity.variationName, lang);

  // Philosophy-driven spatial modifiers so two identities on the SAME formation move visibly differently!
  const style = identity.motionStyle;
  const frames: TacticalKeyframe[] = [];

  if (phase === 'attack') {
    const isHighRisk = style === 'high_line_ambush' || style === 'gegenpress_vertical' || style === 'man_oriented_vertical';
    const isRotation = style === 'total_rotation' || style === 'fluid_wall_pass';
    const isPositional = style === 'positional_third_man' || style === 'adaptive_midfield_control';
    const isDirectBlock = style === 'compact_block_counter' || style === 'pragmatic_trap_switch' || style === 'zonal_compact_slide';

    const f1Our = base.map((p, i) => {
      if (i === gkIdx) return { x: 50, y: clampCoord(p.y - (isPositional || isHighRisk ? 4 : 1)) };
      if (i === defIdx) return { x: clampCoord(p.x + (isPositional ? 10 : isDirectBlock ? -4 : 6)), y: clampCoord(p.y + (isDirectBlock ? 4 : -4)) };
      if (i === def2Idx) return { x: clampCoord(p.x - (isPositional ? 10 : isDirectBlock ? -4 : 6)), y: clampCoord(p.y + (isDirectBlock ? 4 : -3)) };
      if (i === pivotIdx && i !== defIdx && i !== def2Idx) return { x: clampCoord(isRotation ? 58 : 50), y: clampCoord(p.y + (isPositional ? 6 : -3)) };
      return { ...p };
    });

    const f2Our = f1Our.map((p, i) => {
      if (i === defIdx) {
        return {
          x: clampCoord(isRotation ? 54 : isPositional ? 66 : p.x + 2),
          y: clampCoord(isHighRisk ? p.y - 16 : isRotation ? p.y - 14 : isDirectBlock ? p.y - 4 : p.y - 9),
        };
      }
      if (i === creatorIdx) {
        return {
          x: clampCoord(isPositional ? 64 : isRotation ? 36 : isDirectBlock ? 50 : 56),
          y: clampCoord(isPositional ? 46 : isHighRisk ? 38 : isDirectBlock ? 54 : 44),
        };
      }
      if (i === supportIdx) {
        return {
          x: clampCoord(isPositional ? 86 : isRotation ? 68 : isHighRisk ? 74 : 80),
          y: clampCoord(isHighRisk ? 28 : isRotation ? 32 : 40),
        };
      }
      if (i === wideLeftIdx && i !== def2Idx && i !== creatorIdx && i !== supportIdx) {
        return { x: clampCoord(isPositional ? 14 : 26), y: clampCoord(isHighRisk ? 27 : 38) };
      }
      if (i === fwdIdx) {
        return { x: clampCoord(isRotation ? 40 : 52), y: clampCoord(isRotation ? 34 : offside ? 24 : 20) };
      }
      return { ...p };
    });

    const f3Our = f2Our.map((p, i) => {
      if (i === fwdIdx) {
        return {
          x: clampCoord(isPositional ? 54 : isRotation ? 66 : isHighRisk ? 46 : 58),
          y: clampCoord(isRotation ? 24 : offside ? 22 : 16),
        };
      }
      if (i === creatorIdx) {
        return {
          x: clampCoord(isPositional ? 62 : isRotation ? 50 : isDirectBlock ? 64 : 52),
          y: clampCoord(isRotation ? 26 : isPositional ? 34 : isHighRisk ? 29 : 38),
        };
      }
      if (i === supportIdx) {
        return {
          x: clampCoord(isPositional ? 82 : isRotation ? 34 : isDirectBlock ? 78 : 70),
          y: clampCoord(isDirectBlock ? 24 : 22),
        };
      }
      if (i === secondFwdIdx && secondFwdIdx !== fwdIdx && secondFwdIdx !== supportIdx) {
        return { x: clampCoord(34), y: clampCoord(offside ? 24 : 20) };
      }
      if (i === def2Idx) {
        return { x: clampCoord(isHighRisk ? 42 : 36), y: clampCoord(isHighRisk ? 54 : isDirectBlock ? 68 : 62) };
      }
      return { ...p };
    });

    const f4Our = f3Our.map((p, i) => {
      if (i === fwdIdx) return { x: clampCoord(isRotation ? 52 : 48), y: clampCoord(14) };
      if (i === supportIdx) return { x: clampCoord(isPositional ? 68 : isRotation ? 34 : 64), y: clampCoord(18) };
      if (i === creatorIdx) return { x: clampCoord(isPositional ? 58 : 46), y: clampCoord(27) };
      if (i === defIdx) return { x: clampCoord(isHighRisk ? 62 : 60), y: clampCoord(isHighRisk ? 50 : isDirectBlock ? 68 : 58) };
      if (i === def2Idx) return { x: clampCoord(isHighRisk ? 38 : 40), y: clampCoord(isHighRisk ? 50 : isDirectBlock ? 70 : 60) };
      return { ...p };
    });

    const initiator1 = slotName(defIdx);
    const actor2 = slotName(creatorIdx);
    const actor3 = slotName(supportIdx);
    const finisher = slotName(fwdIdx);

    frames.push(
      {
        title: lang === 'en'
          ? `Step 1 — ${coachName} Build-Up Shape`
          : `المرحلة 1 — هيكل البناء (${coachName})`,
        narration: lang === 'en'
          ? `${initiator1} (${slotBehavior(defIdx)}) initiates the ${varName} build-up while the goalkeeper creates +1 support. Teammates open diagonal lanes; if the opponent presses inside, the ball switches immediately to the free flank.`
          : `يبدأ ${initiator1} (${slotBehavior(defIdx)}) بناء «${varName}» بمساندة الحارس لصناعة تفوّق عددي. يفتح الزملاء ⟦زوايا تمرير قطرية⟧، وإذا ضغط الخصم للعمق نُحوّل الكرة فوراً للجهة الحرة.`,
        durationMs: 2800,
        ourPos: f1Our,
        oppPos: shiftOpp(0, 3),
        ball: { x: f1Our[defIdx].x, y: f1Our[defIdx].y - 3 },
        activeIndices: [gkIdx, defIdx, def2Idx],
        arrows: [
          { from: [f1Our[gkIdx].x, f1Our[gkIdx].y], to: [f1Our[defIdx].x, f1Our[defIdx].y], kind: 'ball' },
          { from: [base[defIdx].x, base[defIdx].y], to: [f1Our[defIdx].x, f1Our[defIdx].y], kind: 'run' },
        ],
        zones: [{ x: f1Our[defIdx].x, y: f1Our[defIdx].y, r: 10, label: lang === 'en' ? 'Build-Up Base' : 'قاعدة البناء', color: 'gold' }],
      },
      {
        title: lang === 'en'
          ? `Step 2 — ${isRotation ? 'Fluid Positional Rotation' : isPositional ? 'Half-Space & Third-Man Trigger' : isDirectBlock ? 'Direct Vertical Progression' : 'High-Tempo Vertical Overload'}`
          : `المرحلة 2 — ${isRotation ? 'تبادل المراكز والماسة' : isPositional ? 'احتلال نصف المساحة والرجل الثالث' : isDirectBlock ? 'الخروج المنظّم نحو المساحة' : 'الاندفاع العمودي السريع'}`,
        narration: lang === 'en'
          ? `${actor2} moves into the key pocket while ${actor3} stretches the opponent line. This draws markers apart so teammates gain clean progression angles; if the center is blocked, we bounce wide to reset the angle.`
          : `يتحرّك ${actor2} نحو الممر المفتاحي بينما يشدّ ${actor3} دفاع الخصم. يفكك هذا التحرك الرقابة ليمنح الزملاء ⟦ممر اختراق واضح⟧، وإذا أُغلق العمق نُسنِد للطرف لإعادة فتح الزاوية.`,
        durationMs: 2900,
        ourPos: f2Our,
        oppPos: shiftOpp(isPositional ? 4 : -3, 5),
        ball: { x: f2Our[creatorIdx].x, y: f2Our[creatorIdx].y - 2 },
        activeIndices: [defIdx, creatorIdx, supportIdx],
        arrows: [
          { from: [f1Our[defIdx].x, f1Our[defIdx].y], to: [f2Our[creatorIdx].x, f2Our[creatorIdx].y], kind: 'ball' },
          { from: [f1Our[supportIdx].x, f1Our[supportIdx].y], to: [f2Our[supportIdx].x, f2Our[supportIdx].y], kind: 'run' },
        ],
        triangles: [[defIdx, creatorIdx, supportIdx]],
        zones: [{ x: f2Our[creatorIdx].x, y: f2Our[creatorIdx].y, r: 11, label: lang === 'en' ? 'Key Pocket' : 'نصف المساحة', color: 'cyan' }],
      },
      {
        title: lang === 'en'
          ? `Step 3 — Breaking the Last Line`
          : `المرحلة 3 — كسر الخط الأخير وفتح العمق`,
        narration: lang === 'en'
          ? `${actor2} releases ${actor3} while ${finisher} attacks the gap ${offside ? 'staying level with the offside line' : 'exploiting no-offside depth'}. If the opponent drops deep early, ${actor2} holds at the box edge for a cutback shot.`
          : `يمرّر ${actor2} إلى ${actor3} بالتزامن مع انطلاقة ${finisher} ${offside ? '⟦على خط واحد مع آخر مدافع⟧ لتفادي التسلل' : '⟦في العمق المفتوح خلف الدفاع⟧'}. وإذا تراجع الخصم مبكراً يتمركز الوسط على قوس المنطقة للتسديد.`,
        durationMs: 2900,
        ourPos: f3Our,
        oppPos: shiftOpp(isPositional ? 5 : -4, -4),
        ball: { x: f3Our[supportIdx].x, y: f3Our[supportIdx].y },
        activeIndices: [creatorIdx, supportIdx, fwdIdx],
        arrows: [
          { from: [f2Our[creatorIdx].x, f2Our[creatorIdx].y], to: [f3Our[supportIdx].x, f3Our[supportIdx].y], kind: 'ball' },
          { from: [f2Our[fwdIdx].x, f2Our[fwdIdx].y], to: [f3Our[fwdIdx].x, f3Our[fwdIdx].y], kind: 'run' },
        ],
        zones: [{ x: f3Our[fwdIdx].x, y: f3Our[fwdIdx].y, r: 11, label: lang === 'en' ? 'Penetration Lane' : 'ممر الاختراق', color: 'gold' }],
      },
      {
        title: lang === 'en'
          ? `Step 4 — Finishing & Rest-Defence Lock`
          : `المرحلة 4 — الإنهاء وتأمين الدفاع الوقائي`,
        narration: lang === 'en'
          ? `${actor3} squares into ${finisher} for a decisive one-touch finish, while ${slotName(defIdx)} and ${slotName(def2Idx)} lock rest-defence spacing behind the ball to kill any rebound counter.`
          : `يمرر ${actor3} الكرة الحاسمة إلى ${finisher} لإنهاء الهجمة ⟦من لمسة واحدة⟧، بينما يثبت ${slotName(defIdx)} و${slotName(def2Idx)} في هيكل التأمين الخلفي لإيقاف أي ارتداد فوري.`,
        durationMs: 2800,
        ourPos: f4Our,
        oppPos: shiftOpp(0, -7),
        ball: { x: 50, y: 11 },
        activeIndices: [supportIdx, fwdIdx, defIdx, def2Idx],
        arrows: [
          { from: [f3Our[supportIdx].x, f3Our[supportIdx].y], to: [f4Our[fwdIdx].x, f4Our[fwdIdx].y], kind: 'ball' },
          { from: [f4Our[fwdIdx].x, f4Our[fwdIdx].y], to: [50, 9], kind: 'ball' },
          { from: [f3Our[def2Idx].x, f3Our[def2Idx].y], to: [f4Our[def2Idx].x, f4Our[def2Idx].y], kind: 'cover' },
        ],
        zones: [
          { x: 50, y: 14, r: 11, label: lang === 'en' ? 'Finishing Zone' : 'منطقة الحسم', color: 'emerald' },
          { x: 50, y: isHighRisk ? 50 : 62, r: 13, label: lang === 'en' ? 'Rest Defence' : 'الدفاع الوقائي', color: 'gold' },
        ],
      }
    );
  } else if (phase === 'defend') {
    const isHighBlock = style === 'high_line_ambush' || style === 'gegenpress_vertical' || style === 'man_oriented_vertical' || style === 'zonal_compact_slide';
    const isLowCompact = style === 'compact_block_counter' || style === 'pragmatic_trap_switch';
    const blockShiftY = isHighBlock ? -10 : isLowCompact ? 11 : 4;
    const squeezeX = isLowCompact ? 0.56 : style === 'zonal_compact_slide' ? 0.62 : 0.78;

    const compressOur = (extraX: number, extraY: number) =>
      base.map((p, i) => {
        if (i === gkIdx) return { x: 50, y: clampCoord(isHighBlock ? p.y - 6 : p.y, 78, 94) };
        const cx = 50 + (p.x - 50) * squeezeX + extraX;
        const cy = p.y + blockShiftY + extraY;
        return { x: clampCoord(cx, 12, 88), y: clampCoord(cy, 22, 84) };
      });

    const d1Our = compressOur(0, 0);
    const d2Our = compressOur(10, 2); // Collective lateral shift to right touchline trap
    const d3Our = d2Our.map((p, i) =>
      i === wideRightIdx || i === supportIdx || i === creatorIdx
        ? { x: clampCoord(p.x + 6), y: clampCoord(p.y - 5) }
        : { ...p }
    );
    const d4Our = compressOur(-5, -3); // Win & compress recovery

    const opp1 = shiftOpp(0, isHighBlock ? -4 : 10);
    const opp2 = shiftOpp(14, isHighBlock ? -2 : 12);
    const trapBall = { x: clampCoord((opp2[Math.min(3, opp2.length - 1)]?.x || 78) + 2, 16, 86), y: clampCoord((opp2[Math.min(3, opp2.length - 1)]?.y || 46) + 4, 22, 74) };

    frames.push(
      {
        title: lang === 'en'
          ? `Step 1 — ${coachName} Defensive Shape`
          : `المرحلة 1 — تمركز الكتلة الدفاعية (${coachName})`,
        narration: lang === 'en'
          ? `Without the ball, ${varName} snaps into a ${isHighBlock ? 'compact high pressing line' : isLowCompact ? 'tight narrow central block' : 'balanced zonal mid-block'}. ${slotName(fwdIdx)} blocks central passes to force the opponent wide.`
          : `بدون كرة ينتظم الفريق في ⟦${isHighBlock ? 'كتلة ضغط متقدمة متقاربة' : isLowCompact ? 'جدار دفاعي ضيق يغلق العمق' : 'كتلة وسطى متوازنة'}⟧. يغلق ${slotName(fwdIdx)} ممر العمق لإجبار الخصم على التمرير للأطراف.`,
        durationMs: 2800,
        ourPos: d1Our,
        oppPos: opp1,
        ball: { x: 50, y: clampCoord((opp1[1]?.y || 30) + 4, 18, 66) },
        activeIndices: [fwdIdx, creatorIdx, defIdx, def2Idx],
        arrows: [
          { from: [base[defIdx].x, base[defIdx].y], to: [d1Our[defIdx].x, d1Our[defIdx].y], kind: 'cover' },
          { from: [base[def2Idx].x, base[def2Idx].y], to: [d1Our[def2Idx].x, d1Our[def2Idx].y], kind: 'cover' },
        ],
        zones: [{ x: 50, y: d1Our[creatorIdx]?.y || 55, r: 15, label: lang === 'en' ? 'Sealed Center' : 'عمق مغلق', color: 'gold' }],
      },
      {
        title: lang === 'en'
          ? `Step 2 — Collective Ball-Side Shift`
          : `المرحلة 2 — الترحيل الجماعي نحو جهة الكرة`,
        narration: lang === 'en'
          ? `As the opponent plays wide, the entire block shifts together toward the ball side. ${slotName(wideLeftIdx)} tucks inside to guard the far half-space in case the opponent tries a quick cross-field switch.`
          : `فور خروج الكرة للطرف يرحّل الفريق بالكامل نحو جهة الكرة ككتلة واحدة، وينضم ${slotName(wideLeftIdx)} لنصف المساحة العكسي لمنع أي تغيير لعب مفاجئ.`,
        durationMs: 2800,
        ourPos: d2Our,
        oppPos: opp2,
        ball: trapBall,
        activeIndices: [wideRightIdx, creatorIdx, wideLeftIdx],
        arrows: [
          { from: [d1Our[creatorIdx].x, d1Our[creatorIdx].y], to: [d2Our[creatorIdx].x, d2Our[creatorIdx].y], kind: 'cover' },
          { from: [d1Our[wideLeftIdx].x, d1Our[wideLeftIdx].y], to: [d2Our[wideLeftIdx].x, d2Our[wideLeftIdx].y], kind: 'cover' },
        ],
        zones: [{ x: trapBall.x, y: trapBall.y, r: 12, label: lang === 'en' ? 'Press Trap' : 'كمين الضغط', color: 'rose' }],
      },
      {
        title: lang === 'en'
          ? `Step 3 — Pressing Trigger & Cover Triangle`
          : `المرحلة 3 — انقضاض الضغط ومثلث التغطية`,
        narration: lang === 'en'
          ? `On a heavy touch near the sideline, ${slotName(supportIdx)} jumps to press while ${slotName(creatorIdx)} and ${slotName(defIdx)} lock the cover triangle behind. If the ball carrier beats the first man, instant cover blocks the inside cut.`
          : `عند اللمسة الثقيلة قرب الخط الجانبي ينقضّ ${slotName(supportIdx)} للضغط بينما يغلق ${slotName(creatorIdx)} و${slotName(defIdx)} مثلث التغطية. وإذا تجاوز الخصم الأول يتصدى الغطاء فوراً.`,
        durationMs: 2800,
        ourPos: d3Our,
        oppPos: opp2,
        ball: trapBall,
        activeIndices: [supportIdx, creatorIdx, defIdx],
        arrows: [
          { from: [d2Our[supportIdx].x, d2Our[supportIdx].y], to: [trapBall.x, trapBall.y], kind: 'run' },
          { from: [d2Our[defIdx].x, d2Our[defIdx].y], to: [d3Our[defIdx].x, d3Our[defIdx].y], kind: 'cover' },
        ],
        triangles: [[supportIdx, creatorIdx, defIdx]],
        zones: [{ x: trapBall.x, y: trapBall.y, r: 11, label: lang === 'en' ? 'Win Zone' : 'منطقة الافتكاك', color: 'rose' }],
      },
      {
        title: lang === 'en'
          ? `Step 4 — Clean Recovery & Rebalance`
          : `المرحلة 4 — الاستخلاص النظيف وإعادة الاتزان`,
        narration: lang === 'en'
          ? `The trap forces a turnover! ${slotName(creatorIdx)} secures possession and immediately looks forward while teammates open safe passing angles away from pressure.`
          : `ينجح الكمين في ⟦استخلاص نظيف للكرة⟧! يسيطر ${slotName(creatorIdx)} ويرفع رأسه فوراً للأمام بينما ينتشر الزملاء لفتح زوايا الخروج الآمن.`,
        durationMs: 2600,
        ourPos: d4Our,
        oppPos: shiftOpp(6, 4),
        ball: { x: d4Our[creatorIdx].x, y: d4Our[creatorIdx].y - 3 },
        activeIndices: [creatorIdx, fwdIdx],
        arrows: [
          { from: [trapBall.x, trapBall.y], to: [d4Our[creatorIdx].x, d4Our[creatorIdx].y], kind: 'ball' },
          { from: [d4Our[creatorIdx].x, d4Our[creatorIdx].y], to: [d4Our[fwdIdx].x, d4Our[fwdIdx].y], kind: 'run' },
        ],
        zones: [{ x: d4Our[creatorIdx].x, y: d4Our[creatorIdx].y, r: 11, label: lang === 'en' ? 'Ball Won' : 'استعادة ناجحة', color: 'emerald' }],
      }
    );
  } else {
    // Transition Phase: immediate reaction on loss (counterpress OR recovery drop) -> win -> vertical surge!
    const isCounterpress =
      style === 'gegenpress_vertical' ||
      style === 'high_line_ambush' ||
      style === 'man_oriented_vertical' ||
      style === 'total_rotation' ||
      style === 'positional_third_man';

    const lossPt = { x: 64, y: 42 };
    const t1Our = base.map((p, i) => {
      if (i === gkIdx) return { x: 50, y: clampCoord(isCounterpress ? p.y - 6 : p.y) };
      if (isCounterpress && (i === creatorIdx || i === supportIdx || i === fwdIdx)) {
        return {
          x: clampCoord(p.x + (lossPt.x - p.x) * 0.45),
          y: clampCoord(p.y + (lossPt.y - p.y) * 0.42),
        };
      }
      if (!isCounterpress && i !== fwdIdx) {
        return { x: clampCoord(50 + (p.x - 50) * 0.72), y: clampCoord(p.y + 8, 28, 84) };
      }
      return { x: p.x, y: clampCoord(p.y - (isCounterpress ? 6 : -4)) };
    });

    const t2Our = t1Our.map((p, i) => {
      if (i === creatorIdx) return { x: clampCoord(lossPt.x - 4), y: clampCoord(lossPt.y + 4) };
      if (i === fwdIdx) return { x: clampCoord(44), y: clampCoord(offside ? 26 : 20) };
      if (i === supportIdx) return { x: clampCoord(76), y: clampCoord(30) };
      return { ...p };
    });

    const t3Our = t2Our.map((p, i) => {
      if (i === fwdIdx) return { x: clampCoord(38), y: clampCoord(17) };
      if (i === supportIdx) return { x: clampCoord(70), y: clampCoord(20) };
      if (i === creatorIdx) return { x: clampCoord(54), y: clampCoord(36) };
      if (i === defIdx) return { x: clampCoord(60), y: clampCoord(isCounterpress ? 52 : 64) };
      if (i === def2Idx) return { x: clampCoord(38), y: clampCoord(isCounterpress ? 54 : 66) };
      return { ...p };
    });

    const t4Our = t3Our.map((p, i) => {
      if (i === fwdIdx) return { x: 48, y: 14 };
      if (i === supportIdx) return { x: 64, y: 17 };
      return { ...p };
    });

    frames.push(
      {
        title: lang === 'en'
          ? `Step 1 — ${isCounterpress ? '5-Second Counterpress Swarm' : 'Immediate Recovery & Mid-Trap'}`
          : `المرحلة 1 — ${isCounterpress ? 'الضغط العكسي الفوري (5 ثوانٍ)' : 'الارتداد المنظّم وإغلاق العمق'}`,
        narration: lang === 'en'
          ? isCounterpress
            ? `Ball lost! Under ${coachName}'s philosophy, the 3 nearest players swarm immediately around the turnover zone while the back line squeezes up. If the opponent escapes the 5-second cage, everyone sprints back behind the ball.`
            : `Ball lost! Under ${coachName}'s philosophy, players sprint immediately behind the ball to lock the central corridor while ${slotName(fwdIdx)} stays poised to spring the counter.`
          : isCounterpress
            ? `فُقدت الكرة! وفق فلسفة ${coachName} ينقضّ أقرب 3 لاعبين ⟦خلال 5 ثوانٍ⟧ لحصار منطقة الفقد بينما يصعد الدفاع لغلق الظهر؛ وإذا نجح الخصم بالخروج نرتدّ فوراً.`
            : `فُقدت الكرة! وفق فلسفة ${coachName} يرتدّ الفريق فوراً خلف الكرة ⟦لإغلاق الممر الأوسط⟧ بينما يتمركز ${slotName(fwdIdx)} جاهزاً لانطلاقة المرتدة.`,
        durationMs: 2900,
        ourPos: t1Our,
        oppPos: shiftOpp(6, 6),
        ball: lossPt,
        activeIndices: [creatorIdx, supportIdx, fwdIdx],
        arrows: [
          { from: [base[creatorIdx].x, base[creatorIdx].y], to: [t1Our[creatorIdx].x, t1Our[creatorIdx].y], kind: isCounterpress ? 'run' : 'cover' },
          { from: [base[supportIdx].x, base[supportIdx].y], to: [t1Our[supportIdx].x, t1Our[supportIdx].y], kind: isCounterpress ? 'run' : 'cover' },
        ],
        zones: [{ x: lossPt.x, y: lossPt.y, r: 12, label: lang === 'en' ? (isCounterpress ? '5s Swarm' : 'Trap Zone') : (isCounterpress ? 'حصار 5 ثوانٍ' : 'منطقة الإغلاق'), color: 'rose' }],
      },
      {
        title: lang === 'en'
          ? `Step 2 — Turnover Won & First Forward Pass`
          : `المرحلة 2 — الاستخلاص وأول تمريرة أمامية`,
        narration: lang === 'en'
          ? `${slotName(creatorIdx)} wins possession and plays the first vertical pass out of pressure before the opponent reorganizes. Both ${slotName(fwdIdx)} and ${slotName(supportIdx)} explode into opposing channels.`
          : `يستخلص ${slotName(creatorIdx)} الكرة ويلعب ⟦التمريرة الأمامية الأولى فوراً⟧ قبل عودة توازن الخصم، بالتزامن مع انطلاقة ${slotName(fwdIdx)} و${slotName(supportIdx)} في القنوات المفتوحة.`,
        durationMs: 2800,
        ourPos: t2Our,
        oppPos: shiftOpp(8, 10),
        ball: { x: t2Our[creatorIdx].x, y: t2Our[creatorIdx].y - 3 },
        activeIndices: [creatorIdx, fwdIdx, supportIdx],
        arrows: [
          { from: [t2Our[creatorIdx].x, t2Our[creatorIdx].y], to: [t2Our[supportIdx].x, t2Our[supportIdx].y], kind: 'ball' },
          { from: [t1Our[fwdIdx].x, t1Our[fwdIdx].y], to: [t2Our[fwdIdx].x, t2Our[fwdIdx].y], kind: 'run' },
        ],
        zones: [{ x: t2Our[fwdIdx].x, y: t2Our[fwdIdx].y, r: 11, label: lang === 'en' ? 'Open Channel' : 'مساحة مكشوفة', color: 'cyan' }],
      },
      {
        title: lang === 'en'
          ? `Step 3 — Attacking Unbalanced Space`
          : `المرحلة 3 — ضرب المساحة خلف دفاع الخصم`,
        narration: lang === 'en'
          ? `${slotName(supportIdx)} drives forward and switches diagonally into ${slotName(fwdIdx)}'s stride. If the retreating defender blocks the pass, ${slotName(supportIdx)} drives directly into the box himself.`
          : `ينطلق ${slotName(supportIdx)} بسرعة ويمرّر قطرياً في مسار ${slotName(fwdIdx)}. وإذا أغلق المدافع زاوية التمرير، يخترق حامل الكرة مباشرة نحو المرمى.`,
        durationMs: 2800,
        ourPos: t3Our,
        oppPos: shiftOpp(4, 2),
        ball: { x: t3Our[fwdIdx].x, y: t3Our[fwdIdx].y },
        activeIndices: [supportIdx, fwdIdx],
        arrows: [
          { from: [t2Our[supportIdx].x, t2Our[supportIdx].y], to: [t3Our[fwdIdx].x, t3Our[fwdIdx].y], kind: 'ball' },
          { from: [t2Our[supportIdx].x, t2Our[supportIdx].y], to: [t3Our[supportIdx].x, t3Our[supportIdx].y], kind: 'run' },
        ],
        zones: [{ x: t3Our[fwdIdx].x, y: t3Our[fwdIdx].y, r: 11, label: lang === 'en' ? 'Breakaway' : 'اختراق التحول', color: 'gold' }],
      },
      {
        title: lang === 'en'
          ? `Step 4 — Clinical Transition Finish & Cover`
          : `المرحلة 4 — حسم التحول وتأمين التوازن`,
        narration: lang === 'en'
          ? `${slotName(fwdIdx)} finishes ruthlessly before the opponent recovers while the rear defenders hold central balance to protect against a rebound.`
          : `يُنهي ${slotName(fwdIdx)} التحول بتسديدة حاسمة قبل عودة دفاع الخصم، فيما يحفظ ثنائي الخلف توازن العمق ضد أي كرة مرتدة.`,
        durationMs: 2600,
        ourPos: t4Our,
        oppPos: shiftOpp(0, -4),
        ball: { x: 50, y: 10 },
        activeIndices: [fwdIdx, supportIdx, defIdx, def2Idx],
        arrows: [
          { from: [t4Our[fwdIdx].x, t4Our[fwdIdx].y], to: [50, 9], kind: 'ball' },
          { from: [t3Our[defIdx].x, t3Our[defIdx].y], to: [t4Our[defIdx].x, t4Our[defIdx].y], kind: 'cover' },
        ],
        zones: [{ x: 50, y: 13, r: 11, label: lang === 'en' ? 'Goal Threat' : 'حسم سريع', color: 'emerald' }],
      }
    );
  }

  const phaseTitle =
    phase === 'attack'
      ? (lang === 'en' ? 'In Possession' : 'مع الكرة')
      : phase === 'defend'
      ? (lang === 'en' ? 'Out of Possession' : 'بدون كرة')
      : (lang === 'en' ? 'Transitions' : 'التحولات');

  return {
    id: `${identity.identityId}_${phase}`,
    title: `${varName} — ${phaseTitle}`,
    subtitle: `${pickLoc(coach.referenceDisclaimer, lang)} • ${identity.formatId} (${form.id})`,
    size: identity.formatId,
    offsideEnabled: offside,
    frames,
  };
}
