import type { FormationDef, FormationSlotDef, PitchSizeId, RoleGroup } from './tacticsData';
import type { AppLang } from './i18n';
import { ROLE_BLUEPRINTS_EN, translateSlotLabel } from './tacticsRolesEn';

/**
 * Explicit, stable tactical role identifiers across 5v5, 6v6, 7v7, and 11v11.
 * Prevents array-index assumptions (such as assuming slots[n-1] is always ST).
 */
export type TacticalRoleId =
  | 'GK'
  | 'CB'
  | 'RCB'
  | 'LCB'
  | 'RB'
  | 'LB'
  | 'RWB'
  | 'LWB'
  | 'DM6'
  | 'CM'
  | 'CM8'
  | 'RCM8'
  | 'LCM8'
  | 'RM'
  | 'LM'
  | 'CAM10'
  | 'RW'
  | 'LW'
  | 'ST'
  | 'ST9'
  | 'RS'
  | 'LS';

/**
 * Full 9-part tactical role profile (A through I).
 */
export interface TacticalRoleProfile {
  roleId: TacticalRoleId;
  roleGroup: RoleGroup;
  titleAr: string;
  shortCode: string;
  formatScope: PitchSizeId;
  /** A. Starting position, lane, and spacing */
  startingPosition: string;
  /** B. Movement without the ball */
  offBallMovement: string;
  /** C. In-possession responsibilities */
  inPossession: string[];
  /** D. Out-of-possession responsibilities */
  outOfPossession: string[];
  /** E. Defensive transition behavior (upon losing ball) */
  defensiveTransition: string;
  /** F. Attacking transition behavior (upon winning ball) */
  attackingTransition: string;
  /** G. Common amateur mistakes */
  commonMistakes: string[];
  /** H. Practical coaching correction */
  coachingCorrection: string;
  /** I. Positional relationships & cover responsibilities */
  positionalRelationships: string;
  /** Concise golden tactical rule */
  goldenRule: string;
  /** Heat zone radii for visual spotlight */
  zoneRx: number;
  zoneRy: number;
}

export interface ResolvedFormationRoles {
  gkIdx: number;
  defIdx: number;
  def2Idx: number;
  defIndices: number[];
  pivotIdx: number;
  creatorIdx: number;
  supportIdx: number;
  wideRightIdx: number;
  wideLeftIdx: number;
  fwdIdx: number;
  secondFwdIdx: number;
  fwdIndices: number[];
}

/**
 * Infer a canonical TacticalRoleId from a FormationSlotDef (prefers explicit slot.roleId).
 */
export function getSlotRoleId(slot: FormationSlotDef): TacticalRoleId {
  if (slot.roleId) return slot.roleId;
  const s = (slot.short || '').toUpperCase();
  const id = (slot.id || '').toLowerCase();

  if (slot.roleGroup === 'gk' || s === 'GK' || id === 'gk') return 'GK';
  if (s === 'RCB' || id === 'rcb') return 'RCB';
  if (s === 'LCB' || id === 'lcb') return 'LCB';
  if (s === 'RWB' || id === 'rwb') return 'RWB';
  if (s === 'LWB' || id === 'lwb') return 'LWB';
  if (s === 'RB' || id === 'rb') return 'RB';
  if (s === 'LB' || id === 'lb') return 'LB';
  if (s === 'CB' || id === 'cb') return 'CB';
  if (s === 'CDM' || s === 'DM' || s === 'DM6' || id === 'cdm' || id === 'dm' || id === 'cdm1' || id === 'cdm2') return 'DM6';
  if (s === 'CAM' || s === 'CAM10' || id === 'cam') return 'CAM10';
  if (s === 'RCM' || id === 'rcm') return 'RCM8';
  if (s === 'LCM' || id === 'lcm') return 'LCM8';
  if (s === 'RM' || id === 'rm') return 'RM';
  if (s === 'LM' || id === 'lm') return 'LM';
  if (s === 'CM' || id === 'cm') return 'CM8';
  if (s === 'RW' || id === 'rw') return 'RW';
  if (s === 'LW' || id === 'lw') return 'LW';
  if (s === 'RS' || id === 'st1') return 'RS';
  if (s === 'LS' || id === 'st2') return 'LS';
  if (s === 'ST' || id === 'st') return 'ST9';

  // RoleGroup fallback
  if (slot.roleGroup === 'def') return slot.x > 55 ? 'RB' : slot.x < 45 ? 'LB' : 'CB';
  if (slot.roleGroup === 'wing') return slot.x >= 50 ? 'RW' : 'LW';
  if (slot.roleGroup === 'fwd') return 'ST9';
  return 'CM';
}

/**
 * Resolves key tactical actors in ANY formation across 5v5, 6v6, 7v7, and 11v11
 * strictly via explicit roleId & roleGroup — NEVER by assuming array index (e.g. n-1).
 *
 * Critical fix: In 11v11 4-3-3, slot 9 is ST (fwd) and slot 10 is LW (wing).
 * This resolver always selects slot 9 as fwdIdx and never misassigns striker duties to LW.
 */
export function resolveFormationRoleIndices(form: FormationDef): ResolvedFormationRoles {
  const slots = form.slots;
  const n = slots.length;
  const roleIds = slots.map((s) => getSlotRoleId(s));

  const findByRoles = (preferred: TacticalRoleId[], exclude: Set<number> = new Set()): number => {
    for (const r of preferred) {
      const idx = roleIds.findIndex((rid, i) => rid === r && !exclude.has(i));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  // 1. Goalkeeper — always by roleGroup/roleId
  let gkIdx = slots.findIndex((s, i) => roleIds[i] === 'GK' || s.roleGroup === 'gk');
  if (gkIdx === -1) gkIdx = 0;

  // 2. Strikers / Forwards — strictly by roleGroup === 'fwd' or ST/ST9/RS/LS
  const fwdIndices = slots
    .map((s, i) => ({ s, i, r: roleIds[i] }))
    .filter((item) => item.i !== gkIdx && (item.s.roleGroup === 'fwd' || item.r === 'ST' || item.r === 'ST9' || item.r === 'RS' || item.r === 'LS'))
    .sort((a, b) => a.s.y - b.s.y) // most advanced striker first
    .map((item) => item.i);

  let fwdIdx = fwdIndices[0] ?? -1;
  if (fwdIdx === -1) {
    // Fallback to highest non-GK player (lowest y)
    let bestY = Infinity;
    slots.forEach((s, i) => {
      if (i !== gkIdx && s.y < bestY) {
        bestY = s.y;
        fwdIdx = i;
      }
    });
    if (fwdIdx === -1) fwdIdx = Math.max(0, n - 1);
  }
  const secondFwdIdx =
    fwdIndices[1] ??
    findByRoles(['CAM10', 'RW', 'LW', 'RM', 'LM'], new Set([gkIdx, fwdIdx]));

  // 3. Defenders — by roleGroup === 'def', preferring central/right-left balance
  const defIndices = slots
    .map((s, i) => ({ s, i, r: roleIds[i] }))
    .filter((item) => item.i !== gkIdx && item.i !== fwdIdx && item.s.roleGroup === 'def')
    .map((item) => item.i);

  let defIdx = findByRoles(['RCB', 'CB', 'RB', 'LCB', 'LB'], new Set([gkIdx, fwdIdx]));
  if (defIdx === -1) defIdx = defIndices[0] ?? slots.findIndex((_, i) => i !== gkIdx && i !== fwdIdx);
  if (defIdx === -1) defIdx = Math.min(1, n - 1);

  let def2Idx = findByRoles(['LCB', 'LB', 'CB', 'RB', 'DM6'], new Set([gkIdx, fwdIdx, defIdx]));
  if (def2Idx === -1) def2Idx = defIndices.find((i) => i !== defIdx) ?? defIdx;

  // 4. Pivot / Deep Midfielder (DM6 / CM / RCM8 / LCM8)
  let pivotIdx = findByRoles(['DM6', 'CM', 'CM8', 'LCM8', 'RCM8', 'CB'], new Set([gkIdx, fwdIdx]));
  if (pivotIdx === -1) {
    pivotIdx = slots.findIndex((s, i) => i !== gkIdx && i !== fwdIdx && s.roleGroup === 'mid');
  }
  if (pivotIdx === -1) pivotIdx = defIdx;

  // 5. Primary Creator / Playmaker (#10 / CM / Central Mid)
  let creatorIdx = findByRoles(['CAM10', 'CM8', 'RCM8', 'LCM8', 'CM', 'DM6', 'LM', 'RM'], new Set([gkIdx, fwdIdx]));
  if (creatorIdx === -1) {
    creatorIdx = slots.findIndex((s, i) => i !== gkIdx && i !== fwdIdx && (s.roleGroup === 'mid' || s.roleGroup === 'wing'));
  }
  if (creatorIdx === -1) creatorIdx = pivotIdx;

  // 6. Wide / Support runner (distinct from creatorIdx & fwdIdx whenever possible)
  const excludeSupport = new Set<number>([gkIdx, fwdIdx, creatorIdx]);
  let supportIdx = findByRoles(
    ['RW', 'RM', 'RWB', 'LW', 'LM', 'LWB', 'RCM8', 'LCM8', 'RS', 'LS', 'RB', 'LB'],
    excludeSupport
  );
  if (supportIdx === -1) {
    supportIdx = slots.findIndex(
      (s, i) => !excludeSupport.has(i) && (s.roleGroup === 'wing' || s.roleGroup === 'mid' || s.roleGroup === 'fwd')
    );
  }
  if (supportIdx === -1) {
    supportIdx = slots.findIndex((_, i) => !excludeSupport.has(i));
  }
  if (supportIdx === -1) supportIdx = creatorIdx;

  // 7. Wide Right & Wide Left actors
  const wideRightIdx =
    findByRoles(['RW', 'RM', 'RWB', 'RB', 'RCM8', 'RS'], new Set([gkIdx])) !== -1
      ? findByRoles(['RW', 'RM', 'RWB', 'RB', 'RCM8', 'RS'], new Set([gkIdx]))
      : supportIdx;
  const wideLeftIdx =
    findByRoles(['LW', 'LM', 'LWB', 'LB', 'LCM8', 'LS'], new Set([gkIdx, wideRightIdx])) !== -1
      ? findByRoles(['LW', 'LM', 'LWB', 'LB', 'LCM8', 'LS'], new Set([gkIdx, wideRightIdx]))
      : creatorIdx;

  return {
    gkIdx,
    defIdx,
    def2Idx,
    defIndices: defIndices.length ? defIndices : [defIdx],
    pivotIdx,
    creatorIdx,
    supportIdx,
    wideRightIdx,
    wideLeftIdx,
    fwdIdx,
    secondFwdIdx: secondFwdIdx !== -1 ? secondFwdIdx : supportIdx,
    fwdIndices: fwdIndices.length ? fwdIndices : [fwdIdx],
  };
}

interface BaseRoleBlueprint {
  titleAr: string;
  shortCode: string;
  roleGroup: RoleGroup;
  startingPosition: string;
  offBallMovement: string;
  inPossession: string[];
  outOfPossession: string[];
  defensiveTransition: string;
  attackingTransition: string;
  commonMistakes: string[];
  coachingCorrection: string;
  positionalRelationships: string;
  goldenRule: string;
  zoneRx: number;
  zoneRy: number;
  byFormat: Partial<Record<PitchSizeId, {
    startingNote: string;
    extraInPossession?: string;
    extraOutOfPossession?: string;
    goldenOverride?: string;
  }>>;
}

const ROLE_BLUEPRINTS: Record<TacticalRoleId, BaseRoleBlueprint> = {
  GK: {
    titleAr: 'حارس المرمى (اللاعب الزائد)',
    shortCode: 'GK',
    roleGroup: 'gk',
    startingPosition: 'محور المرمى متقدّماً خطوتين خارج خط الست ياردات لقراءة العمق وتقليص الزاوية.',
    offBallMovement: 'التحرّك أفقياً مع محور الكرة ليكون دائماً خيار تمرير آمن خارج ظل ضغط المهاجم.',
    inPossession: [
      'بدء البناء بتمريرة أرضية حادة للمدافع الحر أو كسر الخط الأول نحو المحور الهابط.',
      'استخدام القدم كـ «لاعب زائد» (+1) عند مواجهة ضغط عالٍ من الخصم.',
      'تغيير جهة اللعب سريعاً إذا أغلق الخصم الطرف القريب.',
    ],
    outOfPossession: [
      'تضييق الزاوية مبكراً في الانفرادات دون ارتماء متسرّع.',
      'توجيه خط الدفاع بصوت واضح وحاسم حول المهاجم الحر والركض في الظهر.',
      'تأمين المساحة خلف خط الدفاع المتقدّم (Sweeper-Keeper).',
    ],
    defensiveTransition: 'العودة الفورية لتمركز التوازن ومنع التسديد الساقط مع تنبيه أقرب مدافع لإبطاء المرتدة.',
    attackingTransition: 'إطلاق هجمة مرتدة فورية برمية يد دقيقة أو تمريرة أرضية سريعة خلال ثانيتين من الإمساك بالكرة.',
    commonMistakes: [
      'الالتصاق بخط المرمى وترك مساحة ضخمة خلف الدفاع.',
      'التمرير المتسرّع نحو مدافع محاصر بظهره للملعب.',
      'الصمت وعدم توجيه خط الدفاع عند الكرات العرضية أو التبديلات.',
    ],
    coachingCorrection: 'قبل التقاط الكرة بنصف ثانية امسح الملعب: إذا كان الطرف أو المهاجم حراً انطلق فوراً، وإلا ثبّت الإيقاع وابدأ بناءً هادئاً.',
    positionalRelationships: 'يشكّل مثلث البناء الأساسي مع قلبي الدفاع (أو الظهيرين في 6v6/7v7) والمحور رقم 6 لتأمين خروج آمن.',
    goldenRule: 'أنت الوحيد الذي يرى الملعب كاملاً — صوتك الواضح وقرارك الأول يمنعان نصف الأهداف.',
    zoneRx: 28,
    zoneRy: 14,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6 بدون تسلل: تقدّمك لحدود الصندوق يمنح تفوقاً عددياً (6 ضد 5) في البناء ورميتك باليد تصنع انفراداً فورياً.',
        goldenOverride: 'في 6v6 بدون تسلل: رميتك السريعة باليد خلف الدفاع تصنع هدفاً في 3 ثوانٍ!',
      },
      '7v7': {
        startingNote: 'في 7v7: اعمل كقاعدة مثلث مع المدافعين لفتح زاوية تمرير إلى المحور أو الجناح العكسي.',
      },
      '11v11': {
        startingNote: 'في 11v11: راقب ارتفاع خط الدفاع وخط التسلل، وكن حارساً كناساً للتمريرات الطولية خلف قلبي الدفاع.',
        extraOutOfPossession: 'تنظيم حائط الصد ومسؤوليات الرقابة في الركنيات والضربات الثابتة.',
      },
    },
  },
  CB: {
    titleAr: 'قلب الدفاع المحوري (CB)',
    shortCode: 'CB',
    roleGroup: 'def',
    startingPosition: 'محور العمق الدفاعي بين المرمى ودائرة الوسط مع زاوية جسم جانبية تسمح بالركض السريع للخلف.',
    offBallMovement: 'التحرّك يميناً ويساراً حسب جهة الكرة لتأمين العمق ومنح الحارس زاوية تمرير مفتوحة.',
    inPossession: [
      'كسر الخط الأول بتمريرة أرضية قوية للمحور أو صانع اللعب بين الخطوط.',
      'التقدّم بالكرة إلى المساحة الفارغة إذا تراجع الخصم لإجبار لاعب وسط على الخروج نحوك.',
      'التمرير القطري للطرف الحر عند انكماش الخصم في العمق.',
    ],
    outOfPossession: [
      'حماية ممر العمق ومنع التمرير المباشر لقدم المهاجم.',
      'الالتزام بالمسافة الصحيحة أمام المهاجم دون اندفاع يكسر التوازن.',
      'قيادة توقيت صعود الخط أو هبوطه بالتناغم مع الزملاء.',
    ],
    defensiveTransition: 'إبطاء حامل الكرة وتوجيهه للطرف مع منع التسديد المركزي حتى يكتمل الارتداد.',
    attackingTransition: 'أول تمريرة آمنة للأمام لصانع اللعب أو الجناح المنطلق فور استخلاص الكرة.',
    commonMistakes: [
      'الاندفاع الأعمى لخطف الكرة وترك ظهرك مفتوحاً تماماً.',
      'التشتيت العشوائي رغم وجود خيار تمرير أرضي سهل.',
      'التمركز بوضعية جسم مسطّحة تجعلك بطيئاً في الالتفاف.',
    ],
    coachingCorrection: 'اجعل وقفتك بزاوية 45 درجة (قدم أمام قدم)؛ تراقب الكرة والمهاجم معاً وتستطيع الالتفاف في نصف خطوة.',
    positionalRelationships: 'صمّام الأمان خلف المحور رقم 6 والأطراف المتقدمة — عندما يتقدم زميل، تغطّي أنت العمق فوراً.',
    goldenRule: 'آخر مدافع لا يقامر — أبطئ المهاجم واشترِ ثانيتين لفريقك بدل الانقضاض العشوائي.',
    zoneRx: 26,
    zoneRy: 18,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6 بدون تسلل: راقب المهاجم الثابت في ظهرك باستمرار قبل أن تخرج للضغط.',
      },
      '7v7': {
        startingNote: 'في 7v7 (خصوصاً 3-2-1): أنت قائد الثلاثي الخلفي وتغطّي ظهر الظهيرين عند صعودهما.',
      },
      '11v11': {
        startingNote: 'في 11v11 (خصوصاً 3-5-2): تضبط ارتفاع خط التسلل وتحمي العمق بين RCB وLCB.',
      },
    },
  },
  RCB: {
    titleAr: 'قلب الدفاع الأيمن (RCB)',
    shortCode: 'RCB',
    roleGroup: 'def',
    startingPosition: 'نصف المساحة الدفاعية اليمنى بين خط الست ياردات والظهير الأيمن بمسافة 10–14 متراً عن الشريك.',
    offBallMovement: 'التوسّع يميناً أثناء بناء اللعب لخلق زاوية تمرير نظيفة مع الحارس والظهير الأيمن.',
    inPossession: [
      'تمرير قطري لكسر الضغط نحو لاعب الوسط الأيمن أو الجناح الأيمن.',
      'تدوير الكرة سريعاً لقلب الدفاع الأيسر (LCB) لقلب جهة اللعب.',
      'التدرّج بالكرة للأمام عند غياب الضغط لاجتذاب جناح الخصم.',
    ],
    outOfPossession: [
      'تغطية المساحة خلف الظهير الأيمن عند تقدّمه أو مراوغته.',
      'مراقبة التحركات القطرية للمهاجم أو الجناح الأيسر للخصم داخل الصندوق.',
      'ضبط خط التسلل بالتزامن الكامل مع LCB.',
    ],
    defensiveTransition: 'حماية نصف المساحة اليمنى وإغلاق زاوية التمريرة البينية خلف الظهير الأيمن.',
    attackingTransition: 'تمريرة فورية للظهير الأيمن أو المحور المتحرّر لكسر الضغط العكسي للخصم.',
    commonMistakes: [
      'الانجذاب المفرط للطرف وترك فجوة قاتلة بينك وبين LCB.',
      'الوقوف متأخراً متراً عن خط الدفاع وإلغاء التسلل في 11v11.',
    ],
    coachingCorrection: 'حافظ على مسافة ثابتة مع شريكك LCB وتحرّك ككتلة واحدة — إذا خرجت للطرف يدخل المحور أو LCB لتغطية ظهرك.',
    positionalRelationships: 'يرتبط مباشرة مع LCB (توازن الخط)، RB (تغطية الظهر)، وDM6 (إغلاق الممر الداخلي).',
    goldenRule: 'لا تُكسر الفجوة بين قلبي الدفاع أبداً — غطِّ الطرف فقط عندما يتأمن العمق.',
    zoneRx: 22,
    zoneRy: 18,
    byFormat: {
      '11v11': {
        startingNote: 'في 11v11: راقب مصيدة التسلل بالتزامن مع LCB وغطِّ القناة بينك وبين RB.',
      },
    },
  },
  LCB: {
    titleAr: 'قلب الدفاع الأيسر (LCB)',
    shortCode: 'LCB',
    roleGroup: 'def',
    startingPosition: 'نصف المساحة الدفاعية اليسرى مع توازن مسافة ثابتة مع قلب الدفاع الأيمن.',
    offBallMovement: 'التوسّع يساراً لفتح ممر التمرير مع الحارس وفتح زاوية تمرير للمحور أو الظهير الأيسر.',
    inPossession: [
      'فتح زاوية تمرير بالقدم اليسرى (أو بفتح الجسم للداخل) نحو الوسط الأيسر والجناح الأيسر.',
      'تدوير الكرة لـ RCB بسرعة لكسر ضغط الخصم من اليسار.',
      'التمرير البيني الأرضي بين خطوط الخصم عند تقدّم جناح الخصم للضغط.',
    ],
    outOfPossession: [
      'حماية نصف المساحة اليسرى وتغطية ظهر الظهير الأيسر.',
      'الرقابة اللصيقة على المهاجم في الكرات العرضية من اليمين.',
      'ضبط خط الدفاع الموحّد دون كسر التسلل.',
    ],
    defensiveTransition: 'التراجع المائل لحماية العمق والقائم البعيد فور فقدان الكرة على اليمين.',
    attackingTransition: 'إطلاق تمريرة عمودية نظيفة للوسط أو الجناح الأيسر بمجرد الاستخلاص.',
    commonMistakes: [
      'التمرير العرضي البطيء أمام منطقة الجزاء تحت الضغط.',
      'ترك مسافة كبيرة بينك وبين RCB عند انطلاق الظهير الأيسر.',
    ],
    coachingCorrection: 'افتح جسمك نحو الملعب قبل وصول الكرة لترى الظهير الأيسر والمحور في نظرة واحدة.',
    positionalRelationships: 'يعمل كثنائي مترابط مع RCB ويشكّل مثلث البناء مع LB وDM6.',
    goldenRule: 'افتح جسمك قبل الاستلام — لمسة أولى صحيحة تكسر ضغط مهاجمين معاً.',
    zoneRx: 22,
    zoneRy: 18,
    byFormat: {
      '11v11': {
        startingNote: 'في 11v11: تزامن كامل مع RCB لضبط خط التسلل وحماية ظهر LB.',
      },
    },
  },
  RB: {
    titleAr: 'المدافع / الظهير الأيمن (RB)',
    shortCode: 'RB',
    roleGroup: 'def',
    startingPosition: 'الرواق الدفاعي الأيمن مع الحفاظ على علاقة قطرية مع قلب الدفاع أو المدافع الأيسر.',
    offBallMovement: 'التوسّع نحو الخط الجانبي أثناء البناء، ثم الانطلاق للزيادة العددية (Overlap) أو الدخول للعمق (Underlap) حسب حركة الجناح.',
    inPossession: [
      'توفير مخرج تمرير عرضي آمن للحارس أو قلب الدفاع تحت الضغط.',
      'مساندة الجناح الأيمن لصناعة تفوق 2 ضد 1 على الطرف.',
      'تأمين الكرة العرضية الأرضية أو التمريرة العكسية (Cutback) عند الوصول للثلث الأخير.',
    ],
    outOfPossession: [
      'توجيه الجناح الأيسر للخصم نحو الخط الجانبي ومنع قطعه للعمق.',
      'الدخول للعمق لتغطية القائم البعيد عندما تكون الكرة على الجهة اليسرى.',
      'عدم الاندفاع لمواجهة 1 ضد 1 دون حماية خلفية.',
    ],
    defensiveTransition: 'الركض الاسترجاعي القطري نحو منطقة الجزاء فوراً عند خسارة الكرة أثناء صعودك.',
    attackingTransition: 'فتح عرض الملعب فوراً لتمديد دفاع الخصم أو الانطلاق في الرواق الفارغ.',
    commonMistakes: [
      'الصعود المتزامن مع الظهير الأيسر في 6v6/7v7 وترك الخلف مكشوفاً بالكامل.',
      'ترك القائم البعيد فارغاً عند هجوم الخصم من الجهة المقابلة.',
    ],
    coachingCorrection: 'قاعدة الميزان: لا تصعد إلا إذا تأكدت أن المدافع المقابل أو المحور يؤمّن ظهرك.',
    positionalRelationships: 'يشكّل ثنائية الطرف مع RW/RM، ويحافظ على قاعدة التغطية التبادلية مع LB/RCB.',
    goldenRule: 'عندما تكون الكرة على اليسار ادخل للعمق لحماية القائم البعيد — لا تقف متفرجاً على الخط.',
    zoneRx: 22,
    zoneRy: 22,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6 (مثل 2-2-1 و2-1-2): أنت نصف خط الدفاع — صعودك الهجومي مشروط بتغطية LB في العمق.',
      },
      '7v7': {
        startingNote: 'في 7v7 (2-3-1 / 3-2-1): تفتح العرض للبناء وتنطلق للمساندة عند دخول الجناح لنصف المساحة.',
      },
      '11v11': {
        startingNote: 'في 11v11: تختار بين التداخل الخارجي (Overlap) أو التحول لظهير مقلوب (Inverted) لدعم المحور.',
      },
    },
  },
  LB: {
    titleAr: 'المدافع / الظهير الأيسر (LB)',
    shortCode: 'LB',
    roleGroup: 'def',
    startingPosition: 'الرواق الدفاعي الأيسر بزاوية متوازنة مع المدافع الأيمن وخط الوسط.',
    offBallMovement: 'فتح العرض عند البناء، وتوقيت الانطلاق للأمام عندما يقطع الجناح الأيسر للداخل.',
    inPossession: [
      'استلام تمريرة الحارس أو LCB بزاوية مفتوحة تمنحك خيارين (الخط أو العمق).',
      'صناعة مثلث تمرير مع الوسط الأيسر والجناح لكسر ضغط الخصم.',
      'تقديم خيار التغطية الخلفية (Rest-Defence) عندما يصعد الظهير الأيمن.',
    ],
    outOfPossession: [
      'إغلاق ممر القطع الداخلي لجناح الخصم الأيمن وإجباره على الخط.',
      'الانكماش للعمق لتغطية القائم البعيد عند هجوم الخصم من اليمين.',
      'الحفاظ على تقارب المسافة مع شريك الدفاع.',
    ],
    defensiveTransition: 'إغلاق العمق القطري أولاً ثم الطرف لمنع التمريرة المباشرة للمرمى.',
    attackingTransition: 'التقدّم السريع على الخط الأيسر لتقديم خيار عرضي يكسر تكتل الخصم.',
    commonMistakes: [
      'الانجرار خلف مهاجم ينسحب للوسط وترك جناح الخصم حراً على الطرف.',
      'التمرير الأعمى على الخط نحو لاعب مراقَب من الخلف.',
    ],
    coachingCorrection: 'قبل التمرير على الخط تحقق من ظهر زميلك؛ إذا كان مضغوطاً مرّر للعمق أو أعد الكرة لتغيير الجهة.',
    positionalRelationships: 'يعمل بتناغم عكسي مع RB (أحدهما يصعد والآخر يؤمّن) وبشراكة مثلثية مع LW/LM وLCB.',
    goldenRule: 'توازنك هو صمّام الأمان: إذا تقدّم المدافع الأيمن، تصبح أنت الحارس الثاني للعمق.',
    zoneRx: 22,
    zoneRy: 22,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6: تغطي العمق فوراً بمجرد انطلاق المدافع الأيمن للمساندة الهجومية.',
      },
      '7v7': {
        startingNote: 'في 7v7: تشكّل مع المدافع الأيمن والمحور قاعدة الاستحواذ والتأمين ضد المرتدات.',
      },
      '11v11': {
        startingNote: 'في 11v11: تنسّق مع LW للانطلاق خلف ظهير الخصم أو التثبيت في ثلاثي البناء الخلفي.',
      },
    },
  },
  RWB: {
    titleAr: 'الظهير الجناح الأيمن (RWB)',
    shortCode: 'RWB',
    roleGroup: 'wing',
    startingPosition: 'الرواق الأيمن بالكامل (بين الوسط والدفاع) ليمنح العرض الهجومي الكامل في 3-5-2.',
    offBallMovement: 'التمدّد العالي لربط ظهير الخصم ثم الانطلاق المفاجئ في ظهره عند تبديل اللعب.',
    inPossession: [
      'الاحتفاظ بأقصى عرض الملعب لفتح أنصاف المساحات أمام لاعبي الوسط والمهاجمين.',
      'إرسال عرضيات أرضية سريعة أو كرات مقوسة نحو القائم البعيد.',
      'المشاركة في تدوير الكرة وتغيير الجهة السريع مع LWB.',
    ],
    outOfPossession: [
      'العودة السريعة لتحويل 3-5-2 إلى خط دفاع خماسي متماسك (5-3-2).',
      'الضغط المبكر على ظهير الخصم الأيسر لمنع العرضيات.',
    ],
    defensiveTransition: 'سباق استرجاع فوري لإغلاق الرواق الأيمن وحماية RCB من موقف 2 ضد 1.',
    attackingTransition: 'انطلاقة فورية على الطرف الأيمن لفتح مساحة واسعة للمرتدة.',
    commonMistakes: [
      'التأخر في الارتداد الدفاعي وترك RCB مكشوفاً ضد لاعبين.',
      'الدخول الدائم للعمق وتضييق الملعب على المهاجمين.',
    ],
    coachingCorrection: 'ابقَ على خط التماس حين تكون الكرة في الجهة اليسرى — تبديل اللعب إليك يكسر أي دفاع.',
    positionalRelationships: 'يرتبط بـ RCB خلفه (تغطية الظهر) وRCM8 في نصف المساحة (تبادل الأدوار).',
    goldenRule: 'أنت الرئة اليمنى لخطة 3-5-2: تمدّ الملعب بالهجوم وتكمل الخط الخماسي بالدفاع.',
    zoneRx: 18,
    zoneRy: 32,
    byFormat: {
      '11v11': {
        startingNote: 'في 11v11 (3-5-2): تحكمك بالرواق الأيمن كاملاً هو ما يجعل الخطة متفوقة هجومياً ودفاعياً.',
      },
    },
  },
  LWB: {
    titleAr: 'الظهير الجناح الأيسر (LWB)',
    shortCode: 'LWB',
    roleGroup: 'wing',
    startingPosition: 'الرواق الأيسر بالكامل بارتفاع متوازن يوازي خط الوسط.',
    offBallMovement: 'الانطلاق المفاجئ للقائم البعيد عند وصول الكرة للرواق الأيمن.',
    inPossession: [
      'تثبيت العرض الأيسر لإجبار دفاع الخصم على التمدّد وفتح العمق.',
      'تبادل الكرة مع LCM8 والانطلاق للخط لإرسال كرة عكسية.',
    ],
    outOfPossession: [
      'الهبوط السريع لإكمال الخط الدفاعي الخماسي مع LCB.',
      'منع ظهير الخصم الأيمن من بناء الهجمة بحرية.',
    ],
    defensiveTransition: 'العودة الفورية للخط الخلفي لتفادي ترك LCB وحيداً ضد الجناح والظهير.',
    attackingTransition: 'الانطلاق في الرواق الأيسر الفارغ كخيار تمرير قطري فوري.',
    commonMistakes: [
      'ترك الرواق مفتوحاً بعد فقدان الكرة في الثلث الهجومي.',
      'إرسال عرضيات عشوائية بدون النظر لمواقع المهاجمين.',
    ],
    coachingCorrection: 'ارفع رأسك قبل العرضية: ابحث عن القادم من الخلف عند نقطة الجزاء أو القائم البعيد.',
    positionalRelationships: 'يتناغم مع LCB خلفه وLCM8 في نصف المساحة ومع RWB في توازن العرض.',
    goldenRule: 'إذا صعد RWB للهجوم، احفظ التوازن؛ وإذا انتقلت الكرة لليمين هاجم القائم البعيد.',
    zoneRx: 18,
    zoneRy: 32,
    byFormat: {
      '11v11': {
        startingNote: 'في 11v11 (3-5-2): يوفّر العرض الأيسر الكامل ويكمل دفاع الـ 5 لاعبين عند فقدان الكرة.',
      },
    },
  },
  DM6: {
    titleAr: 'المحور الدفاعي / الارتكاز (#6)',
    shortCode: 'DM6',
    roleGroup: 'mid',
    startingPosition: 'أمام قلبي الدفاع مباشرة في محور الملعب (قلب الدائرة التكتيكية) كرابط دائم بين الدفاع والهجوم.',
    offBallMovement: 'التحرّك الدائم بزاوية 3–5 أمتار خارج «ظل التغطية» لمهاجم الخصم لتلقي الكرة بوجه مفتوح.',
    inPossession: [
      'استلام الكرة من الدفاع بمسح بصري مسبق (Shoulder Check) وتوجيه اللعب بلمستين.',
      'تغيير جهة اللعب من الطرف المضغوط إلى الطرف الحر.',
      'التمركز كخيار تمرير خلفي آمن عند انسداد الثلث الهجومي.',
    ],
    outOfPossession: [
      'إغلاق ممر التمرير العمودي إلى صانع ألعاب الخصم (رقم 10).',
      'تغطية المساحة الفارغة عندما يصعد أحد الظهيرين أو لاعبي الوسط.',
      'كسب الكرات الثانية أمام منطقة الجزاء.',
    ],
    defensiveTransition: 'أول حائط صد ضد المرتدة: إغلاق العمق وإبطاء التحول وإجبار الخصم على الطرف.',
    attackingTransition: 'التمريرة الأولى العمودية الذكية نحو صانع اللعب أو المهاجم المنطلق فور قطع الكرة.',
    commonMistakes: [
      'الاختباء خلف مهاجم الخصم أثناء البناء وعدم طلب الكرة بزاوية مفتوحة.',
      'الاندفاع العشوائي خلف الكرة نحو الطرف وترك العمق أمام الصندوق فارغاً.',
      'الاحتفاظ الزائد بالكرة تحت الضغط في منطقة خطيرة.',
    ],
    coachingCorrection: 'تفقّد كتفيك مرتين قبل وصول الكرة إليك؛ إذا كان الخصم على ظهرك مرّر بلمسة واحدة للزميل المواجه للملعب (الرجل الثالث).',
    positionalRelationships: 'محور التوازن بين خط الدفاع (CB/RB/LB) وصناع اللعب (CM8/CAM10) — يحمي ظهر المتقدمين ويغذي الهجوم.',
    goldenRule: 'أنت بوصلة الفريق: لا تطارد الكرة كالمشجع — أغلق العمق، امسح الملعب، ووجّه الإيقاع.',
    zoneRx: 28,
    zoneRy: 22,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6 (مثل 1-3-1 أو 2-1-2): أنت الجسر الوحيد بين الخلف والأمام — خسارتك للكرة تعني انفراداً فورياً.',
      },
      '7v7': {
        startingNote: 'في 7v7 (2-3-1 / 3-2-1): تنظم الخروج بالكرة مع المدافعين وتؤمّن الظهر عند صعود الجناحين.',
      },
      '11v11': {
        startingNote: 'في 11v11 (4-3-3 كمحور وحيد أو 4-2-3-1 في محور مزدوج): تضبط التأمين الخلفي (Rest-Defence) وتمنع الكرات بين الخطوط.',
      },
    },
  },
  CM: {
    titleAr: 'لاعب الوسط المتوازن (CM)',
    shortCode: 'CM',
    roleGroup: 'mid',
    startingPosition: 'قلب الملعب بمسافة متوازنة بين الدفاع والهجوم لتأمين الربط المستمر.',
    offBallMovement: 'التحرّك المستمر لتشكيل مثلثات تمرير بزاوية مفتوحة حول حامل الكرة.',
    inPossession: [
      'ربط الدفاع بالهجوم عبر لمسة أو لمستين سريعتين.',
      'العبور إلى نصف المساحة لتلقي تمريرة الرجل الثالث.',
      'تبديل جهة اللعب عند تكتل الخصم في جانب واحد.',
    ],
    outOfPossession: [
      'الحفاظ على تقارب المسافات مع خط الدفاع وإغلاق الممرات الداخلية.',
      'الضغط العكسي الفوري عند فقدان الكرة في الثلث الأوسط.',
    ],
    defensiveTransition: 'إغلاق الممر العمودي فوراً ومرافقة أي لاعب خصم ينطلق من الخلف.',
    attackingTransition: 'المساندة المتدرّجة خلف الهجمة المرتدة لتوفير خيار التسديد أو التمرير العكسي.',
    commonMistakes: [
      'الوقوف على خط أفقي واحد مع زميل الوسط بدل التدرج القطري.',
      'الركض خلف الكرة في كل مكان وإفراغ وسط الملعب.',
    ],
    coachingCorrection: 'احرص دائماً أن تكون على ارتفاع مختلف عن زميلك في الوسط لتصنعا زاوية تمرير قطرية لا يقطعها خصم واحد.',
    positionalRelationships: 'يشكّل مثلث الربط مع المدافع القريب والطرف/المهاجم.',
    goldenRule: 'ارفع رأسك قبل الاستلام — قرارك في الثانية الأولى يكسر خطين من الخصم.',
    zoneRx: 30,
    zoneRy: 24,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6: أنت محرّك التناغم بين خط الدفاع والمهاجم؛ تغطي الطرف والعمق بالتناوب.',
      },
      '7v7': {
        startingNote: 'في 7v7: تشكّل مع المحور والجناح مثلث السيطرة في نصف الملعب.',
      },
      '11v11': {
        startingNote: 'في 11v11 (4-4-2): تعمل بتبادل أدوار واضح مع شريك الوسط — أحدهما يساند الهجوم والآخر يؤمّن.',
      },
    },
  },
  CM8: {
    titleAr: 'وسط الميدان الحركي (#8 Box-to-Box)',
    shortCode: 'CM8',
    roleGroup: 'mid',
    startingPosition: 'نصف المساحة الوسطى بين المحور والمهاجم، جاهزاً للتقدّم بين الخطوط والارتداد للتغطية.',
    offBallMovement: 'توقيت الانطلاق المتأخر إلى منطقة الجزاء (Late Box Arrival) وتبادل المواقع مع الجناح والظهير.',
    inPossession: [
      'استلام الكرة في نصف المساحة والدوران نحو المرمى.',
      'كسر خطوط الضغط بتمريرات الجدار (One-Two) والانطلاق في المساحة.',
      'تهديد المرمى بالتسديد أو التمريرة البينية عند تراجع الدفاع.',
    ],
    outOfPossession: [
      'الضغط على محور الخصم وإغلاق زوايا التمرير إلى العمق.',
      'العودة السريعة لمساعدة الظهير عند مواجهة تفوق عددي على الطرف.',
    ],
    defensiveTransition: 'الضغط العكسي القوي خلال 5 ثوانٍ إن كنت قريباً، أو الإغلاق السريع لنصف المساحة.',
    attackingTransition: 'الاندفاع العمودي لمرافقة المهاجم وتقديم خيار تمرير في القوس أو العمق.',
    commonMistakes: [
      'التقدّم المتزامن مع جميع لاعبي الوسط وترك المحور وحيداً أمام مرتدة 3 ضد 1.',
      'استلام الكرة بظهر مغلق نحو الملعب تحت الضغط.',
    ],
    coachingCorrection: 'استقبل الكرة بالقدم البعيدة عن الخصم لتفتح الملعب كاملاً في لمسة واحدة.',
    positionalRelationships: 'يربط بين DM6 خلفه، والمهاجم أمامه، والجناح/الظهير في رواقه لتشكيل مثلث الطرف.',
    goldenRule: 'اقرأ شريكك في الوسط: إذا صعد هو للصندوق، ثبّت أنت التوازن عند قوس الجزاء.',
    zoneRx: 28,
    zoneRy: 26,
    byFormat: {
      '7v7': {
        startingNote: 'في 7v7: تحرّكك الذكي بين الخطوط يكسر تكتل الوسط ويزيد العدد في الهجوم.',
      },
      '11v11': {
        startingNote: 'في 11v11: مهاجمة أنصاف المساحات وتغطية ظهر الظهير المتقدّم هما جوهر دورك.',
      },
    },
  },
  RCM8: {
    titleAr: 'وسط الميدان الأيمن (#8 أيمن)',
    shortCode: 'RCM',
    roleGroup: 'mid',
    startingPosition: 'نصف المساحة اليمنى بين المحور #6 والجناح الأيمن والظهير الأيمن.',
    offBallMovement: 'الاندفاع في القناة بين قلب الدفاع وظهير الخصم (Underlap) عندما يثبّت RW الخط الجانبي.',
    inPossession: [
      'بناء مثلث الطرف الأيمن مع RB وRW لكسر التكتل.',
      'التمرير القطري السريع للمهاجم أو الجناح العكسي (LW).',
      'الدخول المتأخر داخل الصندوق للإنهاء عند العرضيات من اليسار.',
    ],
    outOfPossession: [
      'حماية نصف المساحة اليمنى والضغط على قلب دفاع الخصم الأيسر.',
      'تغطية الرواق الأيمن فوراً عند صعود RB.',
    ],
    defensiveTransition: 'الضغط العكسي على حامل الكرة أو التراجع القطري لإغلاق ممر المرتدة اليمنى.',
    attackingTransition: 'الانطلاق المباشر في نصف المساحة اليمنى لدعم المهاجم وRW.',
    commonMistakes: [
      'الالتصاق بالخط الجانبي ومزاحمة الجناح الأيمن في نفس المساحة.',
      'نسيان تغطية ظهر RB عند صعوده الهجومي.',
    ],
    coachingCorrection: 'إذا بقي الجناح على الخط، اخترق أنت نصف المساحة؛ وإذا دخل الجناح للعمق، افتح أنت العرض.',
    positionalRelationships: 'يشكّل المثلث الذهبي الأيمن مع RB وRW، ويتوازن عمودياً مع LCM8 وDM6.',
    goldenRule: 'لا تقف في نفس الخط العمودي مع جناحك — احتلّ نصف المساحة لفتح زاوية التمرير.',
    zoneRx: 24,
    zoneRy: 26,
    byFormat: {
      '11v11': {
        startingNote: 'في 11v11 (4-3-3 و3-5-2): سيد نصف المساحة اليمنى ومفتاح كسر التكتل بتبادل المواقع مع RW/RWB.',
      },
    },
  },
  LCM8: {
    titleAr: 'وسط الميدان الأيسر (#8 أيسر)',
    shortCode: 'LCM',
    roleGroup: 'mid',
    startingPosition: 'نصف المساحة اليسرى بين المحور #6 والجناح الأيسر والظهير الأيسر.',
    offBallMovement: 'الانطلاق في الفراغ بين ظهير وقلب دفاع الخصم عند سحب LW للرقابة على الطرف.',
    inPossession: [
      'صناعة مثلث الطرف الأيسر مع LB وLW وتمرير الكرات البينية خلف الدفاع.',
      'تثبيت التوازن في الوسط إذا تقدّم RCM8 للصندوق.',
      'تغيير اللعب السريع نحو الجهة اليمنى المفتوحة.',
    ],
    outOfPossession: [
      'إغلاق نصف المساحة اليسرى ومساعدة LB ضد تفوق الخصم على اليمين.',
      'منع التمريرات القطرية إلى عمق منطقة الجزاء.',
    ],
    defensiveTransition: 'إغلاق الممر الداخلي الأيسر فوراً أو المشاركة في كماشة الضغط العكسي.',
    attackingTransition: 'التمريرة السريعة لـ LW أو المهاجم ثم الركض المساند في القوس.',
    commonMistakes: [
      'مغادرة نصف المساحة اليسرى وترك فجوة بين DM6 وLB.',
      'التأخر في إسناد الهجمة عند وجود كرة عكسية على حافة الصندوق.',
    ],
    coachingCorrection: 'اقرأ توقيت RCM8؛ تدرّجكما العمودي يضمن وجود دعم هجومي وتأمين دفاعي في آن واحد.',
    positionalRelationships: 'يشكّل مثلث اليسار مع LB وLW، ويتوازن مع RCM8 وDM6.',
    goldenRule: 'مثلثك مع الظهير والجناح هو مفتاح فتح أي دفاع متكتل على الجهة اليسرى.',
    zoneRx: 24,
    zoneRy: 26,
    byFormat: {
      '11v11': {
        startingNote: 'في 11v11 (4-3-3 و3-5-2): توازنك مع RCM8 يمنح الفريق سيطرة كاملة على أنصاف المساحات.',
      },
    },
  },
  RM: {
    titleAr: 'الجناح / الوسط الأيمن (RM)',
    shortCode: 'RM',
    roleGroup: 'wing',
    startingPosition: 'الرواق الأيمن مع جاهزية للتوسّع على الخط أو القطع نحو نصف المساحة.',
    offBallMovement: 'التوسّع لسحب المدافع ثم القطع القطري خلف الظهر عند توجيه الكرة للقلب أو الطرف العكسي.',
    inPossession: [
      'فتح عرض الملعب لكسر ضغط الخصم ومنح صانع اللعب مخرجاً سريعاً.',
      'المراوغة الإيجابية في 1 ضد 1 أو التمرير العكسي الأرضي داخل الصندوق.',
      'الدخول لمساندة الوسط عندما يصعد الظهير الأيمن من الخارج.',
    ],
    outOfPossession: [
      'الضغط على ظهير الخصم الأيسر ومنع بناء الهجمة من طرفه.',
      'الارتداد لإغلاق الرواق الأيمن وحماية المدافع من موقف 2 ضد 1.',
    ],
    defensiveTransition: 'العودة القطرية السريعة لتضييق الملعب ومساعدة خط الوسط والدفاع.',
    attackingTransition: 'الانطلاق السريع في الرواق الأيمن لتمديد دفاع الخصم وصناعة مرتدة قاتلة.',
    commonMistakes: [
      'البقاء ثابتاً على الخط دون تغيير وتيرة أو دخول للعمق.',
      'ترك الظهير وحيداً في الدفاع بعد خسارة الكرة.',
    ],
    coachingCorrection: 'إذا كانت الكرة على الجهة اليسرى ادخل كمهاجم ثانٍ نحو القائم البعيد؛ إذا كانت بجهة اليمين افتح زاوية 1 ضد 1.',
    positionalRelationships: 'شريك RB/RCB في الطرف الأيمن ويكمل مثلث الهجوم مع المهاجم وصانع اللعب.',
    goldenRule: 'لا تقف على الخط طوال الوقت — تبادل العرض ونصف المساحة يربك أي مدافع.',
    zoneRx: 20,
    zoneRy: 28,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6: دورك مزدوج — توسّع الملعب بالهجوم وتغلق الخط مع المدافع بالدفاع خلال 3 ثوانٍ.',
      },
      '7v7': {
        startingNote: 'في 7v7 (2-3-1): تدخل للعمق عند صعود الظهير وتهاجم القائم البعيد عند عرضيات اليسار.',
      },
      '11v11': {
        startingNote: 'في 11v11 (4-4-2): تحافظ على خط وسط رباعي متماسك دفاعياً وتنطلق خلف ظهير الخصم هجومياً.',
      },
    },
  },
  LM: {
    titleAr: 'الجناح / الوسط الأيسر (LM)',
    shortCode: 'LM',
    roleGroup: 'mid',
    startingPosition: 'الرواق الأيسر ونصف المساحة اليسرى لتوفير التوازن بين البناء والاختراق.',
    offBallMovement: 'الهبوط للمساعدة في البناء عند الضغط، ثم الانطلاق القطري في الفراغ خلف الظهير الأيمن للخصم.',
    inPossession: [
      'الربط بين خط الدفاع والهجوم عبر مثلثات التمرير على اليسار.',
      'تغيير جهة اللعب أو التمرير البيني للمهاجم عند فتح العمق.',
      'مهاجمة القائم البعيد عند الهجمات القادمة من الجهة اليمنى.',
    ],
    outOfPossession: [
      'إغلاق الرواق الأيسر وتضييق العمق مع لاعب الوسط القريب.',
      'مراقبة صعود ظهير الخصم الأيمن.',
    ],
    defensiveTransition: 'العودة الفورية للخط الأوسط وإغلاق ممر التمرير القطري نحو قلب الملعب.',
    attackingTransition: 'الانطلاق المباشر على اليسار أو التمرير السريع للمهاجم قبل تنظيم الدفاع.',
    commonMistakes: [
      'التأخر في الارتداد الدفاعي عند تحول اللعب سريعاً.',
      'التمسك بالكرة طويلاً وإضاعة لحظة تمرير المهاجم المنطلق.',
    ],
    coachingCorrection: 'قبل الاستلام حدّد إن كنت ستمرر للعمق أم تنطلق على الخط — اللمسة الأولى تحسم الموقف.',
    positionalRelationships: 'يشكّل مثلث الجهة اليسرى مع LB والمهاجم/صانع اللعب.',
    goldenRule: 'توازنك بين المساندة في البناء والانطلاق للقائم البعيد يصنع الفارق.',
    zoneRx: 22,
    zoneRy: 26,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6: تساند في بناء الهجمة من الخلف ثم تنطلق للعمق أو الطرف فور كسر الضغط.',
      },
      '7v7': {
        startingNote: 'في 7v7: تحرّكك القطري للداخل يفتح الرواق لصعود المدافع الأيسر.',
      },
      '11v11': {
        startingNote: 'في 11v11 (4-4-2): تحمي خط الوسط الرباعي دفاعياً وتصنع العرضيات والاختراقات هجومياً.',
      },
    },
  },
  CAM10: {
    titleAr: 'صانع الألعاب (#10 — بين الخطوط)',
    shortCode: 'CAM',
    roleGroup: 'mid',
    startingPosition: 'الجيب الفارغ بين خط وسط الخصم وخط دفاعه (العمق أو أنصاف المساحات) خلف المهاجم مباشرة.',
    offBallMovement: 'التسلّل المستمر في النقطة العمياء لمحور الخصم (Blind-Side) والهبوط أو الصعود حسب ارتفاع الضغط.',
    inPossession: [
      'الاستلام بنصف التفافة (Half-Turn) بين الخطوط ومواجهة المرمى فوراً.',
      'صناعة التمريرة الحاسمة (Through Ball) للمهاجم أو الأجنحة المنطلقة.',
      'سحب قلب دفاع الخصم لإفراغ العمق للمهاجم أو التسديد من القوس.',
    ],
    outOfPossession: [
      'إغلاق زاوية التمرير إلى محور الخصم رقم 6 عبر «ظل التغطية» أثناء الضغط.',
      'مساعدة المهاجم في توجيه بناء الخصم نحو طرف واحد.',
    ],
    defensiveTransition: 'قيادة الضغط العكسي الفوري لمنع خروج الخصم من القلب بسهولة.',
    attackingTransition: 'المحرّك الأول للمرتدة: استلم في القلب واطلق الجناح أو المهاجم في 3 ثوانٍ.',
    commonMistakes: [
      'الهبوط المفرط إلى خط الدفاع وترك الجيب الهجومي فارغاً بلا رابط.',
      'الوقوف في خط نظر المحور مباشرة مما يسهل قطع الكرة.',
      'التمسك الزائد بالمراوغة بدل التمرير في التوقيت الذهبي للركض.',
    ],
    coachingCorrection: 'قبل وصول الكرة امسح ظهرك؛ إذا كان قلب الدفاع يراقبك عن قرب العبها بلمسة واحدة للرجل الثالث، وإذا منحك متراً استدر وواجه المرمى.',
    positionalRelationships: 'مركز الشبكة الهجومية: يتغذّى من DM6/CB، يموّل ST وRW/LW، ويستغل سحب المهاجم للمدافعين.',
    goldenRule: 'الرقم 10 ليس موقعاً ثابتاً — هو 3 أدوار: صانع لعب، صياد مساحات بين الخطوط، وقائد الضغط الأول.',
    zoneRx: 30,
    zoneRy: 22,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6 (2-1-2): أنت حلقة الوصل الوحيدة بين المدافعين والمهاجمين — تحرّكك في الجيب يفتح كل الخيارات.',
      },
      '7v7': {
        startingNote: 'في 7v7 (2-3-1): تمسك منتصف الثلاثي الهجومي وتربط بين الجناحين والمهاجم.',
      },
      '11v11': {
        startingNote: 'في 11v11 (4-2-3-1): تعيش في المساحة بين محوري الخصم وقلبي دفاعه مع حماية المحور المزدوج خلفك.',
      },
    },
  },
  RW: {
    titleAr: 'الجناح الأيمن الهجومي (RW)',
    shortCode: 'RW',
    roleGroup: 'wing',
    startingPosition: 'الرواق الأيمن العالي على خط التماس لتمديد دفاع الخصم وإجبار الظهير الأيسر على التباعد.',
    offBallMovement: 'التثبيت العريض لفتح نصف المساحة، ثم القطع القطري نحو القائم البعيد أو خلف الظهير عند تبديل اللعب.',
    inPossession: [
      'مواجهة الظهير 1 ضد 1 لاختراق الخط أو القطع للداخل نحو المرمى.',
      'تقديم الكرة العرضية الأرضية السريعة (Cutback) نحو نقطة الجزاء.',
      'تبادل المركز مع الظهير الأيمن أو وسط الميدان الأيمن (RCM8) لخلق الفوضى في الرقابة.',
    ],
    outOfPossession: [
      'الضغط القوسي على قلب الدفاع/الظهير الأيسر للخصم مع غلق ممر التمرير للعمق.',
      'العودة لإغلاق نصف المساحة اليمنى عند سيطرة الخصم.',
    ],
    defensiveTransition: 'ضغط فوري على حامل الكرة إن فُقدت باليمين، أو تضييق فوري للعمق لإيقاف المرتدة.',
    attackingTransition: 'الانطلاق بأقصى سرعة في الفراغ خلف ظهير الخصم المتقدّم.',
    commonMistakes: [
      'الدخول المبكّر للعمق قبل وصول الكرة وتقليص مساحة المهاجم.',
      'التسرّع في التسديد من زاوية مغلقة وتجاهل الزميل الحر في العمق.',
    ],
    coachingCorrection: 'ثبّت عرض الملعب حتى تتحرّك الكرة نحو جهتك، ثم هاجم المساحة بتوقيت حاد (إما على الخط أو بقطع مفاجئ للعمق).',
    positionalRelationships: 'يعمل في مثلث هجومي مع RB وRCM8/CAM10، ويتناغم عكسياً مع LW (عندما يمسك أحدهما الخط يهاجم الآخر الصندوق).',
    goldenRule: 'مدّد الملعب بالعرض لتفتح العمق لزملائك — وهاجم القائم البعيد فور انتقال الكرة لليسار.',
    zoneRx: 20,
    zoneRy: 28,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6: انطلاقك السريع على اليمين بلا تسلل يفتح زاوية تمرير قطرية مباشرة من الحارس أو الوسط.',
      },
      '7v7': {
        startingNote: 'في 7v7: تبادل الأدوار مع لاعب الوسط يخلق تفوقاً 2 ضد 1 على الطرف الأيمن.',
      },
      '11v11': {
        startingNote: 'في 11v11 (4-3-3 / 4-2-3-1): راقب خط التسلل عند الانطلاق خلف الظهير الأيسر وانسجم مع RCM8 وRB.',
      },
    },
  },
  LW: {
    titleAr: 'الجناح الأيسر الهجومي (LW)',
    shortCode: 'LW',
    roleGroup: 'wing',
    startingPosition: 'الرواق الأيسر العالي على خط التماس لتمديد دفاع الخصم وعزل الظهير الأيمن في 1 ضد 1.',
    offBallMovement: 'سحب ظهير الخصم للخارج ثم الركض القطري في الفراغ خلفه (Out-to-In Run) نحو منطقة الجزاء.',
    inPossession: [
      'استلام تبديل اللعب السريع ومهاجمة الظهير في 1 ضد 1.',
      'القطع للداخل للربط مع صانع اللعب أو التسديد المقوّس نحو القائم البعيد.',
      'إرسال العرضية الأرضية للمهاجم والقادم من الخلف.',
    ],
    outOfPossession: [
      'توجيه بناء الخصم بعيداً عن الرواق الأيمن وإغلاق زاوية التمرير للوسط.',
      'الارتداد لمساندة LB عند صعود ظهير وجناح الخصم معاً.',
    ],
    defensiveTransition: 'إغلاق زاوية التحول الأولى أو العودة القطرية السريعة لتأمين الطرف الأيسر.',
    attackingTransition: 'الانفجار في المساحة خلف الظهير الأيمن للخصم فور افتكاك الكرة.',
    commonMistakes: [
      'الوقوع في مصيدة التسلل في 11v11 بسبب بدء الركض قبل رفع رأس الممرّر.',
      'تجاهل التغطية الدفاعية وترك الظهير الأيسر في 2 ضد 1.',
    ],
    coachingCorrection: 'اجعل بداية ركضك قوسية (موازية للخط ثم للداخل) لتبقى في وضعية صحيحة وتكسر ظهر الظهير.',
    positionalRelationships: 'يشكّل المثلث الأيسر مع LB وLCM8/CAM10، ويكمل حركة ST وRW داخل الصندوق.',
    goldenRule: 'وقّت ركضك مع لحظة رفع رأس زميلك — خطوة واحدة ذكية تضعك أمام المرمى.',
    zoneRx: 20,
    zoneRy: 28,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6: استغل عدم وجود تسلل لتثبيت المدافع وفتح العمق لصانع اللعب.',
      },
      '7v7': {
        startingNote: 'في 7v7: تناوب مع الوسط الأيسر بين التوسّع والاختراق القطري.',
      },
      '11v11': {
        startingNote: 'في 11v11 (4-3-3 / 4-2-3-1): دورك جناح صريح وليس رأس حربة — تحترم خط التسلل وتهاجم القناة اليسرى والقائم البعيد.',
      },
    },
  },
  ST: {
    titleAr: 'المهاجم الصريح (ST)',
    shortCode: 'ST',
    roleGroup: 'fwd',
    startingPosition: 'رأس الهرم الهجومي بين قلبي دفاع الخصم لتثبيت الخط الخلفي وفتح المساحات خلفه.',
    offBallMovement: 'تنويع الحركة بين تثبيت المدافعين، النزول السريع كمحطة لعب (Drop to Link)، والانطلاق خلف الظهر في القناة.',
    inPossession: [
      'اللعب كمحطة استلام وتهيئة بلمسة واحدة للقادمين من الخلف (Wall Pass).',
      'التحرّك الحاد نحو القائم القريب أو نقطة الجزاء لإنهاء العرضيات بلمسة واحدة.',
      'سحب أحد المدافعين لفتح ممر اختراق لصانع اللعب أو الجناح.',
    ],
    outOfPossession: [
      'إطلاق إشارة الضغط الأول بمسار قوسي يغلق ممر التمرير للعمق ويجبر الخصم على طرف واحد.',
      'منع قلب الدفاع من التمرير السهل إلى المحور رقم 6.',
    ],
    defensiveTransition: 'إغلاق أول تمريرة للعمق فوراً لإعطاء الفريق ثانيتين للتنظيم.',
    attackingTransition: 'الانطلاق المباشر في أوسع قناة خلف الدفاع أو طلب الكرة بظهرك لجرّ المدافعين.',
    commonMistakes: [
      'الوقوف ساكناً بين المدافعين وانتظار الكرة على القدم.',
      'الركض المستقيم دون خدعة حركة (Check-in / Check-out).',
      'تأخير التسديد بلمسة إضافية غير ضرورية داخل الصندوق.',
    ],
    coachingCorrection: 'نفّذ حركة تمويه قصيرة خطوتين للخلف ثم انفجر للعمق (أو العكس) لتكسب متراً كاملاً من الانفصال عن المدافع.',
    positionalRelationships: 'يفتح المساحة لصانع اللعب #10 والأجنحة عبر تثبيت خط الدفاع، ويستفيد من عرضيات RW/LW وتمريرات CAM10.',
    goldenRule: 'تحرّكك الذكي قبل التمريرة هو نصف الهدف — افصل نفسك عن المدافع قبل وصول الكرة.',
    zoneRx: 28,
    zoneRy: 18,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6 بدون تسلل: تمركزك الذكي خلف آخر مدافع يجبر الخصم على التراجع ويفتح الوسط كاملاً لفريقك.',
        goldenOverride: 'في 6v6 بدون تسلل: ثبّت آخر مدافع في ظهره — إما تنفرد مباشرة أو يفرغ الوسط لصانع اللعب!',
      },
      '7v7': {
        startingNote: 'في 7v7: تحرّك بين المدافعين لسحب أحدهما وفتح القناة للجناح أو لاعب الوسط القادم من الخلف.',
      },
      '11v11': {
        startingNote: 'في 11v11: راقب خط التسلل بدقة (على كتف آخر مدافع) ونوّع بين الهبوط للربط والانطلاق في ظهر الخط العالي.',
      },
    },
  },
  ST9: {
    titleAr: 'رأس الحربة (#9)',
    shortCode: 'ST',
    roleGroup: 'fwd',
    startingPosition: 'بين قلبي الدفاع على كتف آخر مدافع، متأهباً للربط أو الانطلاق في العمق.',
    offBallMovement: 'حركات فصل مستمرة (Double Movement): إيهام بالهبوط ثم انطلاق للقناة أو سحب قلب الدفاع لفتح القائم القريب.',
    inPossession: [
      'تثبيت قلبي الدفاع وخلق مسافة بين خط الدفاع وخط الوسط لصالح #10 و#8.',
      'تهيئة الكرات بلمسة واحدة للقادمين من الخلف والانطلاق فوراً نحو المرمى.',
      'الإنهاء الحاسم بلمسة واحدة داخل منطقة الجزاء.',
    ],
    outOfPossession: [
      'قيادة الضغط الأول بمسار قوسي يغلق التمرير لقلب الدفاع الآخر أو المحور.',
      'تحديد لحظة انقضاض الفريق بأكمله على البناء الخلفي للخصم.',
    ],
    defensiveTransition: 'إبطاء قلب الدفاع ومنع تغيير جهة اللعب السريع.',
    attackingTransition: 'الاندفاع الفوري في المساحة بين قلب الدفاع والظهير المتقدم لطلب التمريرة العمودية.',
    commonMistakes: [
      'الوقوع المتكرر في التسلل في 11v11 بسبب غياب المسح الجانبي لآخر مدافع.',
      'الهبوط المبالغ فيه لمنتصف الملعب وترك الصندوق بلا مهاجم.',
    ],
    coachingCorrection: 'قبل أي انطلاقة في 11v11 انظر جانبياً لآخر مدافع واجعل جريك قوسياً؛ وفي 6v6/7v7 استثمر غياب التسلل لتمديد الملعب.',
    positionalRelationships: 'نقطة الارتكاز الأمامية التي يبني حولها CAM10 وRW/LW وCM8 هجماتهم.',
    goldenRule: 'رأس الحربة العظيم يصنع المساحة لزملائه بنفس قدر تسجيله للأهداف.',
    zoneRx: 28,
    zoneRy: 18,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6 بدون تسلل: ثبّت المدافعين بالعمق واطلب الكرة في الزاوية العمياء خلفهما.',
      },
      '7v7': {
        startingNote: 'في 7v7: العب كمحطة هجوم ذكية وافتح مسارات الاختراق لثلاثي الوسط خلفك.',
      },
      '11v11': {
        startingNote: 'في 11v11 (4-3-3 و4-2-3-1): احترم خط التسلل، هاجم المساحة بين قلبي الدفاع، وافتح القناة للأجنحة.',
      },
    },
  },
  RS: {
    titleAr: 'المهاجم الأيمن (ثنائي الهجوم)',
    shortCode: 'RS',
    roleGroup: 'fwd',
    startingPosition: 'القناة الهجومية اليمنى بين قلب الدفاع والظهير الأيسر للخصم، بتدرّج عمودي مع المهاجم الأيسر.',
    offBallMovement: 'التحرك العكسي مع شريك الهجوم: إذا هبط شريكك للربط، اخترق أنت العمق فوراً؛ وإذا اخترق هو، اهبط أنت لتلقي الكرة.',
    inPossession: [
      'تمزيق خط الدفاع بالتشغيل المتعاكس مع المهاجم الأيسر (Split Runs).',
      'التمرير المتبادل السريع (Give-and-Go) داخل وحول الصندوق.',
      'مهاجمة القائم القريب عند العرضيات من الجهة اليسرى.',
    ],
    outOfPossession: [
      'تغطية محور الخصم الأيمن ومنع قلب الدفاع من التدرج بالكرة.',
      'التنسيق مع المهاجم الأيسر لإغلاق التمرير العمودي للعمق.',
    ],
    defensiveTransition: 'إغلاق ممر التمرير نحو المحور لإجبار الخصم على التمرير الجانبي.',
    attackingTransition: 'الانطلاق القطري في القناة اليمنى لفتح خيار تمريرة بينية فورية.',
    commonMistakes: [
      'الوقوف بجانب شريك الهجوم على خط واحد مما يسمح لمدافع واحد بمراقبتكما معاً.',
      'الهبوط سوياً نحو الكرة وترك عمق الدفاع بلا تهديد.',
    ],
    coachingCorrection: 'حافظ على قاعدة «واحد يطلب بالقدم والآخر يضرب العمق» في كل هجمة.',
    positionalRelationships: 'شراكة متكاملة مع LS/ST2 في الأمام ومع RWB/RM وRCM8 في الخلف.',
    goldenRule: 'تحرّك دائماً عكس حركة شريكك في الهجوم — التضاد الحركي يفكك أي دفاع.',
    zoneRx: 24,
    zoneRy: 20,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6 (1-2-2 / 2-1-2): توسّع يميناً وافصل المدافع عن زميلك لتفتح العمق أمام صانع اللعب.',
      },
      '7v7': {
        startingNote: 'في 7v7 (2-2-2): شكّل ثنائية ضغط واختراق مع المهاجم الأيسر بالتبادل المستمر.',
      },
      '11v11': {
        startingNote: 'في 11v11 (3-5-2 / 4-4-2): هاجم القناة بين LCB وLB للخصم وتبادل الأدوار مع شريك الهجوم.',
      },
    },
  },
  LS: {
    titleAr: 'المهاجم الأيسر (ثنائي الهجوم)',
    shortCode: 'LS',
    roleGroup: 'fwd',
    startingPosition: 'القناة الهجومية اليسرى بمسافة متكاملة وتدرّج عمودي مع المهاجم الأيمن.',
    offBallMovement: 'استغلال انشغال المدافعين بحركة المهاجم الأيمن للانطلاق المفاجئ في القناة اليسرى أو القائم البعيد.',
    inPossession: [
      'الربط السريع مع شريك الهجوم ولاعبي الوسط باللمسة الواحدة.',
      'مهاجمة القائم البعيد عند العرضيات القادمة من اليمين.',
      'تثبيت قلب الدفاع الأيمن لفتح ممر لصعود LWB أو LM.',
    ],
    outOfPossession: [
      'توجيه بناء الخصم للخارج ومنع التمرير القطري للمحور.',
      'الضغط التعاوني مع المهاجم الأيمن لإغلاق العمق.',
    ],
    defensiveTransition: 'الضغط الفوري على أقرب مدافع لمنع تحول سريع بالكرة.',
    attackingTransition: 'الاندفاع في المساحة الفارغة خلف الظهير الأيمن للخصم.',
    commonMistakes: [
      'الركض نحو نفس نقطة شريك الهجوم داخل الصندوق.',
      'تجاهل التغطية على محور الخصم عند بدء الدفاع.',
    ],
    coachingCorrection: 'إذا هاجم شريكك القائم القريب، خذ خطوة للخلف نحو نقطة الجزاء أو القائم البعيد.',
    positionalRelationships: 'يتكامل حركياً مع RS ويتصل بـ LWB/LM وLCM8.',
    goldenRule: 'لا تجريا نحو نفس المساحة أبداً — اترك لزميلك القائم القريب واضرب أنت البعيد أو القوس.',
    zoneRx: 24,
    zoneRy: 20,
    byFormat: {
      '6v6': {
        startingNote: 'في 6v6 (1-2-2 / 2-1-2): حرّك المدافع الأيمن للخصم وافتح ممر التسديد المباشر.',
      },
      '7v7': {
        startingNote: 'في 7v7 (2-2-2): اعمل بتناغم مستمر مع RS لضرب ظهر الدفاع من الجهتين.',
      },
      '11v11': {
        startingNote: 'في 11v11 (3-5-2 / 4-4-2): توازنك مع RS يحمي ضغط الخط الأمامي ويفتح القنوات الجانبية.',
      },
    },
  },
};

/**
 * Returns the full 9-part tactical profile for a specific slot in a specific formation & format.
 */
export function getRoleProfileForSlot(
  size: PitchSizeId,
  form: FormationDef,
  slotIndex: number,
  lang: AppLang = 'ar'
): TacticalRoleProfile {
  const idx = Math.max(0, Math.min(form.slots.length - 1, slotIndex));
  const slot = form.slots[idx];
  const roleId = getSlotRoleId(slot);
  const bp = ROLE_BLUEPRINTS[roleId] || ROLE_BLUEPRINTS.CM;

  if (lang === 'en') {
    const bpEn = ROLE_BLUEPRINTS_EN[roleId] || ROLE_BLUEPRINTS_EN.CM;
    const fmtEn = bpEn.byFormat[size];
    const slotLabelEn = translateSlotLabel(slot.label, 'en');
    const startingPosition = fmtEn?.startingNote
      ? `${bpEn.startingPosition} ${fmtEn.startingNote}`
      : `${bpEn.startingPosition} (${form.name} — ${size})`;
    const inPossession = fmtEn?.extraInPossession
      ? [...bpEn.inPossession, fmtEn.extraInPossession]
      : [...bpEn.inPossession];
    const outOfPossession = fmtEn?.extraOutOfPossession
      ? [...bpEn.outOfPossession, fmtEn.extraOutOfPossession]
      : [...bpEn.outOfPossession];

    return {
      roleId,
      roleGroup: slot.roleGroup,
      titleAr: `${slotLabelEn} (${bp.shortCode})`,
      shortCode: slot.short || bp.shortCode,
      formatScope: size,
      startingPosition,
      offBallMovement: bpEn.offBallMovement,
      inPossession,
      outOfPossession,
      defensiveTransition: bpEn.defensiveTransition,
      attackingTransition: bpEn.attackingTransition,
      commonMistakes: [...bpEn.commonMistakes],
      coachingCorrection: bpEn.coachingCorrection,
      positionalRelationships: bpEn.positionalRelationships,
      goldenRule: fmtEn?.goldenOverride || bpEn.goldenRule,
      zoneRx: bp.zoneRx,
      zoneRy: bp.zoneRy,
    };
  }

  const fmt = bp.byFormat[size];

  const startingPosition = fmt?.startingNote
    ? `${bp.startingPosition} ${fmt.startingNote}`
    : `${bp.startingPosition} (خطة ${form.name} — ${size})`;

  const inPossession = fmt?.extraInPossession
    ? [...bp.inPossession, fmt.extraInPossession]
    : [...bp.inPossession];

  const outOfPossession = fmt?.extraOutOfPossession
    ? [...bp.outOfPossession, fmt.extraOutOfPossession]
    : [...bp.outOfPossession];

  return {
    roleId,
    roleGroup: slot.roleGroup,
    titleAr: `${slot.label} (${bp.shortCode})`,
    shortCode: slot.short || bp.shortCode,
    formatScope: size,
    startingPosition,
    offBallMovement: bp.offBallMovement,
    inPossession,
    outOfPossession,
    defensiveTransition: bp.defensiveTransition,
    attackingTransition: bp.attackingTransition,
    commonMistakes: [...bp.commonMistakes],
    coachingCorrection: bp.coachingCorrection,
    positionalRelationships: bp.positionalRelationships,
    goldenRule: fmt?.goldenOverride || bp.goldenRule,
    zoneRx: bp.zoneRx,
    zoneRy: bp.zoneRy,
  };
}

/**
 * Returns all role profiles for a formation (one per slot, indexed to form.slots).
 */
export function getAllRoleProfilesForFormation(
  size: PitchSizeId,
  form: FormationDef,
  lang: AppLang = 'ar'
): TacticalRoleProfile[] {
  return form.slots.map((_, idx) => getRoleProfileForSlot(size, form, idx, lang));
}
