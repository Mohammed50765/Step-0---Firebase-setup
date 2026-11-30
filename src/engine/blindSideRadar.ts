import type { AppLang } from '../i18n';
import { clampNumber, type PitchPoint } from './tacticalGeometry';
import { analyzePassingLanes } from './dominanceXRay';

export type BlindSideDecisionId = 'pass_direct' | 'turn_away' | 'wall_pass' | 'shield_feint';

export type BlindSideDifficulty = 1 | 2 | 3;

export type BlindSideMistakeType =
  | 'blind_side_press'
  | 'missed_open_lane'
  | 'turned_into_trap'
  | 'timeout';

export interface BlindSideOptionMeta {
  id: BlindSideDecisionId;
  labelAr: string;
  shortAr: string;
  labelEn: string;
  shortEn: string;
}

export const BLIND_SIDE_OPTIONS: BlindSideOptionMeta[] = [
  { id: 'pass_direct', labelAr: 'تمريرة مباشرة لزميل مفتوح', shortAr: 'تمريرة مباشرة', labelEn: 'Direct pass to open teammate', shortEn: 'Direct Pass' },
  { id: 'turn_away', labelAr: 'دوران بعيداً عن جهة الضغط', shortAr: 'دوران بعيداً عن الضغط', labelEn: 'Turn away from pressure', shortEn: 'Turn Away' },
  { id: 'wall_pass', labelAr: 'تمريرة جدارية سريعة (ون-تو)', shortAr: 'تمريرة جدارية', labelEn: 'Quick wall-pass (one-two)', shortEn: 'Wall Pass' },
  { id: 'shield_feint', labelAr: 'حماية الكرة / تمويه لكسب ثانية', shortAr: 'حماية / تمويه', labelEn: 'Shield ball / feint to buy time', shortEn: 'Shield / Feint' },
];

export interface BlindSideScenario {
  scenarioKey: string;
  titleAr: string;
  situationPromptAr: string;
  difficulty: BlindSideDifficulty;
  peekMs: number;
  decisionMs: number;
  our: PitchPoint[];
  opp: PitchPoint[];
  ball: PitchPoint;
  carrierIdx: number;
  /** Indices of opponent players hidden during the decision phase */
  maskedOppIndices: number[];
  /** Indices of teammates hidden during the decision phase (optional in higher difficulty) */
  maskedOurIndices: number[];
  /** Best tactical decision & acceptable secondary decision */
  bestDecision: BlindSideDecisionId;
  acceptableDecision?: BlindSideDecisionId;
  explanationAr: string;
  mistakeCategoryOnWrong: BlindSideMistakeType;
  audioCue: {
    /** Stereo pan -1 (left) .. +1 (right) corresponding to blind-side presser side */
    pan: number;
    urgency: 'low' | 'medium' | 'high';
  };
}

export interface BlindSideRoundOutcome {
  scenarioKey: string;
  difficulty: BlindSideDifficulty;
  chosen: BlindSideDecisionId | null;
  bestDecision: BlindSideDecisionId;
  correct: boolean;
  partial: boolean;
  timedOut: boolean;
  responseMs: number;
  mistakeType: BlindSideMistakeType | null;
  feedbackAr: string;
}

export interface BlindSideSessionSummary {
  totalRounds: number;
  correctCount: number;
  partialCount: number;
  accuracyPct: number;
  avgResponseMs: number;
  fastestResponseMs: number | null;
  topMistakeAr: string;
  mistakeCounts: Record<BlindSideMistakeType, number>;
  disclaimerAr: string;
}

interface ScenarioTemplate {
  baseKey: string;
  minLevel: BlindSideDifficulty;
  titleAr: string;
  titleEn: string;
  promptAr: string;
  promptEn: string;
  our: PitchPoint[];
  opp: PitchPoint[];
  carrierIdx: number;
  maskedOppIndices: number[];
  maskedOurIndices: number[];
  bestDecision: BlindSideDecisionId;
  acceptableDecision?: BlindSideDecisionId;
  explanationAr: string;
  explanationEn: string;
  mistakeCategoryOnWrong: BlindSideMistakeType;
  blindPressSide: -1 | 1;
}

const BASE_TEMPLATES: ScenarioTemplate[] = [
  {
    baseKey: 'rear_press_open_turn',
    minLevel: 1,
    titleAr: 'ضغط صامت من الكتف الأيمن',
    titleEn: 'Blind-Side Press from Right Shoulder',
    promptAr: 'تستلم الكرة بظهرك في الوسط — ركّز أين يضغط الخصم قبل إخفائه.',
    promptEn: 'Receiving back-to-goal centrally — scan where pressure comes from before it hides.',
    our: [
      { x: 50, y: 90 },
      { x: 26, y: 74 },
      { x: 74, y: 74 },
      { x: 52, y: 50 }, // carrier
      { x: 22, y: 36 },
      { x: 64, y: 24 },
    ],
    opp: [
      { x: 50, y: 11 },
      { x: 30, y: 26 },
      { x: 66, y: 30 },
      { x: 60, y: 55 }, // blind-side presser right/rear
      { x: 34, y: 48 }, // cuts left pass slightly
      { x: 50, y: 69 },
    ],
    carrierIdx: 3,
    maskedOppIndices: [3],
    maskedOurIndices: [],
    bestDecision: 'turn_away',
    acceptableDecision: 'shield_feint',
    explanationAr: 'المدافع يندفع من جهتك اليمنى الخلفية؛ الدوران باللمسة الأولى للجهة اليسرى المفتوحة يكسر ضغطه فوراً.',
    explanationEn: 'The defender surges from your right rear shoulder; a first-touch turn into the open left space breaks the press immediately.',
    mistakeCategoryOnWrong: 'blind_side_press',
    blindPressSide: 1,
  },
  {
    baseKey: 'wide_overload_direct_pass',
    minLevel: 1,
    titleAr: 'انطلاق الجناح في المساحة الخالية',
    titleEn: 'Winger Bursting into Open Space',
    promptAr: 'قبل استلام التمريرة، افحص الجبهة المعاكسة لترى المسار المفتوح.',
    promptEn: 'Before receiving, scan the far flank to spot the open passing lane.',
    our: [
      { x: 50, y: 90 },
      { x: 32, y: 73 },
      { x: 72, y: 66 },
      { x: 68, y: 52 }, // carrier
      { x: 20, y: 33 }, // wide open teammate
      { x: 54, y: 26 },
    ],
    opp: [
      { x: 50, y: 11 },
      { x: 46, y: 28 },
      { x: 68, y: 34 },
      { x: 74, y: 57 }, // presser on touchline
      { x: 58, y: 49 },
      { x: 44, y: 62 },
    ],
    carrierIdx: 3,
    maskedOppIndices: [3, 4],
    maskedOurIndices: [],
    bestDecision: 'pass_direct',
    acceptableDecision: 'wall_pass',
    explanationAr: 'الخصم تكتّل على طرفك وترك الجناح العكسي حراً بالكامل — التمريرة المباشرة تغيّر اللعب وتضرب الضغط.',
    explanationEn: 'Opponents overloaded your side and left the far winger wide open — a direct switch breaks the press.',
    mistakeCategoryOnWrong: 'missed_open_lane',
    blindPressSide: 1,
  },
  {
    baseKey: 'triangle_wall_pass',
    minLevel: 1,
    titleAr: 'كماشة الوسط والمثلث الجداري',
    titleEn: 'Midfield Trap & Wall-Pass Triangle',
    promptAr: 'خصمان يغلقان التقدم الفردي — ابحث عن زميل قريب للمسة جدارية.',
    promptEn: 'Two defenders block your dribble — find a close teammate for a quick one-two.',
    our: [
      { x: 50, y: 90 },
      { x: 30, y: 74 },
      { x: 70, y: 72 },
      { x: 38, y: 54 }, // carrier
      { x: 53, y: 42 }, // wall-pass partner
      { x: 34, y: 24 },
    ],
    opp: [
      { x: 50, y: 11 },
      { x: 36, y: 28 },
      { x: 64, y: 30 },
      { x: 37, y: 45 }, // blocks front dribble
      { x: 28, y: 57 }, // blind-side left trap
      { x: 58, y: 58 },
    ],
    carrierIdx: 3,
    maskedOppIndices: [4],
    maskedOurIndices: [],
    bestDecision: 'wall_pass',
    acceptableDecision: 'pass_direct',
    explanationAr: 'المدافعان يضغطان من الأمام واليسار، والزميل على يمينك بزاوية 45° مثالي لتمريرة جدارية (ون-تو) تتجاوز الكماشة.',
    explanationEn: 'Pressers close from the front and flank; your teammate at 45° is ideal for a quick one-two around the trap.',
    mistakeCategoryOnWrong: 'turned_into_trap',
    blindPressSide: -1,
  },
  {
    baseKey: 'high_press_shield_feint',
    minLevel: 2,
    titleAr: 'إغلاق كامل لخطوط التمرير',
    titleEn: 'All Passing Lanes Covered',
    promptAr: 'زملاؤك تحت رقابة لصيقة أثناء الاستلام — ما القرار الأكثر أماناً؟',
    promptEn: 'Teammates are tightly marked as you receive — what is the safest decision?',
    our: [
      { x: 50, y: 90 },
      { x: 28, y: 72 },
      { x: 72, y: 72 },
      { x: 50, y: 58 }, // carrier
      { x: 24, y: 40 },
      { x: 76, y: 40 },
    ],
    opp: [
      { x: 50, y: 11 },
      { x: 28, y: 45 }, // covers left pass
      { x: 72, y: 45 }, // covers right pass
      { x: 46, y: 50 }, // front pressure
      { x: 56, y: 63 }, // rear blind-side pressure
      { x: 50, y: 30 },
    ],
    carrierIdx: 3,
    maskedOppIndices: [1, 4],
    maskedOurIndices: [],
    bestDecision: 'shield_feint',
    acceptableDecision: 'turn_away',
    explanationAr: 'خطوط التمرير الأمامية مغلقة في هذه اللحظة؛ حماية الكرة بالجسد مع تمويه سريع تكسب ثانية لفتح زميلك.',
    explanationEn: 'Forward lanes are temporarily shut; shielding the ball with a quick feint buys a vital second for support to open.',
    mistakeCategoryOnWrong: 'blind_side_press',
    blindPressSide: 1,
  },
  {
    baseKey: 'pivot_split_lane',
    minLevel: 2,
    titleAr: 'تمريرة كسر الخط للمهاجم الثابت',
    titleEn: 'Line-Breaking Pass to Striker',
    promptAr: 'مدافع الخصم يندفع متأخراً ويفتح فجوة في العمق — هل التقطتها؟',
    promptEn: 'An opponent steps out late and opens a central gap — did you spot it?',
    our: [
      { x: 50, y: 90 },
      { x: 28, y: 76 },
      { x: 72, y: 76 },
      { x: 48, y: 60 }, // carrier
      { x: 74, y: 46 },
      { x: 50, y: 27 }, // striker open between defenders
    ],
    opp: [
      { x: 50, y: 11 },
      { x: 30, y: 31 },
      { x: 70, y: 31 },
      { x: 38, y: 54 }, // blind-side left presser
      { x: 64, y: 52 },
      { x: 48, y: 72 },
    ],
    carrierIdx: 3,
    maskedOppIndices: [1, 3],
    maskedOurIndices: [5],
    bestDecision: 'pass_direct',
    explanationAr: 'انفراج قلبي دفاع الخصم فتح ممراً مباشراً للمهاجم في العمق — التمريرة العمودية المباشرة هي الحل الأخطر.',
    explanationEn: 'The defenders split wide and opened a direct vertical seam into your striker — the direct forward pass is most lethal.',
    mistakeCategoryOnWrong: 'missed_open_lane',
    blindPressSide: -1,
  },
  {
    baseKey: 'blind_double_press_escape',
    minLevel: 3,
    titleAr: 'فخ الضغط المزدوج على الخط',
    titleEn: 'Double-Team Touchline Trap',
    promptAr: 'نافذة المسح قصيرة جداً — حدّد مخرج الهروب قبل إغلاق الزاوية.',
    promptEn: 'Very short scan window — spot your escape route before the trap closes.',
    our: [
      { x: 50, y: 90 },
      { x: 34, y: 76 },
      { x: 74, y: 70 },
      { x: 80, y: 50 }, // carrier near right touchline
      { x: 56, y: 46 }, // interior support
      { x: 44, y: 24 },
    ],
    opp: [
      { x: 50, y: 11 },
      { x: 42, y: 28 },
      { x: 68, y: 34 },
      { x: 75, y: 43 }, // blocks forward line
      { x: 77, y: 58 }, // blind-side rear trap
      { x: 48, y: 58 },
    ],
    carrierIdx: 3,
    maskedOppIndices: [3, 4],
    maskedOurIndices: [4],
    bestDecision: 'wall_pass',
    acceptableDecision: 'pass_direct',
    explanationAr: 'الخط الجانبي مغلق من الأمام والخلف؛ اللمسة الجدارية للداخل نحو لاعب الوسط تكسر المصيدة وتفتح العمق.',
    explanationEn: 'The touchline is sealed ahead and behind; a crisp inside wall-pass to midfield breaks the trap and opens the center.',
    mistakeCategoryOnWrong: 'turned_into_trap',
    blindPressSide: 1,
  },
  {
    baseKey: 'counter_press_blind_turn',
    minLevel: 3,
    titleAr: 'ارتداد الخصم السريع بعد افتكاك الكرة',
    titleEn: 'Immediate Counter-Press After Regain',
    promptAr: 'افتككت الكرة للتو — المساحة خلف كتفك الأيسر مفتوحة أم مغلقة؟',
    promptEn: 'You just won the ball — is the space behind your shoulder open or closed?',
    our: [
      { x: 50, y: 90 },
      { x: 30, y: 74 },
      { x: 70, y: 74 },
      { x: 44, y: 52 }, // carrier
      { x: 76, y: 38 },
      { x: 32, y: 26 },
    ],
    opp: [
      { x: 50, y: 11 },
      { x: 34, y: 32 },
      { x: 64, y: 34 },
      { x: 35, y: 55 }, // blind-side left presser
      { x: 54, y: 44 }, // covers right direct pass slightly
      { x: 48, y: 68 },
    ],
    carrierIdx: 3,
    maskedOppIndices: [3, 4],
    maskedOurIndices: [4],
    bestDecision: 'turn_away',
    acceptableDecision: 'shield_feint',
    explanationAr: 'الضغط الفوري قادم من يسارك؛ الدوران السريع نحو العمق الأيمن يخرجك من الزحام نحو المساحة الفارغة.',
    explanationEn: 'Counter-pressure arrives from your blind side; turning away into the opposite pocket clears the crowd cleanly.',
    mistakeCategoryOnWrong: 'blind_side_press',
    blindPressSide: -1,
  },
];

function mirrorX(pt: PitchPoint): PitchPoint {
  return { x: Number((100 - pt.x).toFixed(1)), y: pt.y };
}

function jitterPoint(pt: PitchPoint, rng: () => number, amount = 2.2): PitchPoint {
  const dx = (rng() - 0.5) * 2 * amount;
  const dy = (rng() - 0.5) * 2 * amount;
  return {
    x: Number(clampNumber(pt.x + dx, 8, 92).toFixed(1)),
    y: Number(clampNumber(pt.y + dy, 10, 90).toFixed(1)),
  };
}

export function getDifficultyTimings(
  difficulty: BlindSideDifficulty,
  lang: AppLang = 'ar'
): {
  peekMs: number;
  decisionMs: number;
  labelAr: string;
} {
  const isEn = lang === 'en';
  if (difficulty === 1) return { peekMs: 2500, decisionMs: 5500, labelAr: isEn ? 'Basic' : 'أساسي' };
  if (difficulty === 2) return { peekMs: 1850, decisionMs: 4200, labelAr: isEn ? 'Medium' : 'متوسط' };
  return { peekMs: 1350, decisionMs: 3200, labelAr: isEn ? 'Advanced' : 'متقدم' };
}

/**
 * Generates a fresh local Blind-Side Radar scenario with progressive difficulty
 * and anti-repetition filtering + horizontal mirroring.
 */
export function generateBlindSideScenario(
  difficulty: BlindSideDifficulty,
  recentKeys: string[] = [],
  rng: () => number = Math.random,
  lang: AppLang = 'ar'
): BlindSideScenario {
  const isEn = lang === 'en';
  const eligible = BASE_TEMPLATES.filter((t) => t.minLevel <= difficulty);
  const recentSet = new Set(recentKeys.slice(-5));

  // Build candidate (template, mirrored) pairs to maximize variety and prevent repetition
  const candidates: Array<{ tpl: ScenarioTemplate; mirrored: boolean; key: string }> = [];
  for (const tpl of eligible) {
    candidates.push({ tpl, mirrored: false, key: `${tpl.baseKey}:L` });
    candidates.push({ tpl, mirrored: true, key: `${tpl.baseKey}:R` });
  }

  let pool = candidates.filter((c) => !recentSet.has(c.key));
  if (!pool.length) pool = candidates;

  const picked = pool[Math.floor(rng() * pool.length) % pool.length];
  const { tpl, mirrored, key } = picked;
  const timings = getDifficultyTimings(difficulty, lang);

  const transform = (pt: PitchPoint, idx: number): PitchPoint => {
    const base = mirrored ? mirrorX(pt) : { ...pt };
    // Keep GK steady, mildly vary field players for non-static visuals without breaking geometry
    return idx === 0 ? base : jitterPoint(base, rng, 1.4);
  };

  const our = tpl.our.map((p, i) => transform(p, i));
  const opp = tpl.opp.map((p, i) => transform(p, i));
  const ball = { ...our[tpl.carrierIdx] };

  // Validate pass openness dynamically via Dominance X-Ray lane analyzer so explanation stays grounded
  const laneInfo = analyzePassingLanes({
    size: '6v6',
    our,
    opp,
    ball,
    carrierIdx: tpl.carrierIdx,
  }, undefined, lang);
  const openCount = laneInfo.lanes.filter((l) => l.status === 'open').length;

  const panSide = mirrored ? -tpl.blindPressSide : tpl.blindPressSide;
  const pan = clampNumber(panSide * (difficulty === 3 ? 0.85 : 0.65), -1, 1);

  const rawTitle = isEn ? tpl.titleEn : tpl.titleAr;
  const titleAr = mirrored
    ? isEn
      ? rawTitle.replace(/\bRight\b/g, '__L__').replace(/\bLeft\b/g, 'Right').replace(/__L__/g, 'Left')
      : rawTitle.replace('الأيمن', '__L__').replace('الأيسر', 'الأيمن').replace('__L__', 'الأيسر')
    : rawTitle;

  const baseExpl = isEn ? tpl.explanationEn : tpl.explanationAr;
  const explanationAr =
    openCount === 0 && tpl.bestDecision === 'shield_feint'
      ? `${baseExpl} ${isEn ? '(Lane scan: 0 open lanes right now).' : '(تحليل الخطوط: 0 ممرات آمنة لحظياً).'}`
      : baseExpl;

  return {
    scenarioKey: key,
    titleAr,
    situationPromptAr: isEn ? tpl.promptEn : tpl.promptAr,
    difficulty,
    peekMs: timings.peekMs,
    decisionMs: timings.decisionMs,
    our,
    opp,
    ball,
    carrierIdx: tpl.carrierIdx,
    maskedOppIndices: [...tpl.maskedOppIndices],
    maskedOurIndices: difficulty >= 2 ? [...tpl.maskedOurIndices] : [],
    bestDecision: tpl.bestDecision,
    acceptableDecision: tpl.acceptableDecision,
    explanationAr,
    mistakeCategoryOnWrong: tpl.mistakeCategoryOnWrong,
    audioCue: {
      pan,
      urgency: difficulty === 3 ? 'high' : difficulty === 2 ? 'medium' : 'low',
    },
  };
}

export function evaluateBlindSideDecision(
  scenario: BlindSideScenario,
  chosen: BlindSideDecisionId | null,
  responseMs: number,
  lang: AppLang = 'ar'
): BlindSideRoundOutcome {
  const isEn = lang === 'en';
  const safeMs = Math.max(0, Math.round(responseMs));
  if (!chosen) {
    return {
      scenarioKey: scenario.scenarioKey,
      difficulty: scenario.difficulty,
      chosen: null,
      bestDecision: scenario.bestDecision,
      correct: false,
      partial: false,
      timedOut: true,
      responseMs: safeMs,
      mistakeType: 'timeout',
      feedbackAr: isEn
        ? `Decision time expired (${(scenario.decisionMs / 1000).toFixed(1)}s). ${scenario.explanationAr}`
        : `انتهى وقت القرار (${(scenario.decisionMs / 1000).toFixed(1)}ث). ${scenario.explanationAr}`,
    };
  }

  if (chosen === scenario.bestDecision) {
    return {
      scenarioKey: scenario.scenarioKey,
      difficulty: scenario.difficulty,
      chosen,
      bestDecision: scenario.bestDecision,
      correct: true,
      partial: false,
      timedOut: false,
      responseMs: safeMs,
      mistakeType: null,
      feedbackAr: isEn
        ? `Great decision in ${(safeMs / 1000).toFixed(2)}s ✓ — ${scenario.explanationAr}`
        : `قرار ممتاز خلال ${(safeMs / 1000).toFixed(2)}ث ✓ — ${scenario.explanationAr}`,
    };
  }

  if (scenario.acceptableDecision && chosen === scenario.acceptableDecision) {
    return {
      scenarioKey: scenario.scenarioKey,
      difficulty: scenario.difficulty,
      chosen,
      bestDecision: scenario.bestDecision,
      correct: false,
      partial: true,
      timedOut: false,
      responseMs: safeMs,
      mistakeType: null,
      feedbackAr: isEn
        ? `Safe, acceptable choice — though the optimal play was stronger: ${scenario.explanationAr}`
        : `قرار مقبول وآمن نسبياً، لكن الخيار الأمثل كان أقوى: ${scenario.explanationAr}`,
    };
  }

  return {
    scenarioKey: scenario.scenarioKey,
    difficulty: scenario.difficulty,
    chosen,
    bestDecision: scenario.bestDecision,
    correct: false,
    partial: false,
    timedOut: false,
    responseMs: safeMs,
    mistakeType: scenario.mistakeCategoryOnWrong,
    feedbackAr: isEn
      ? `Sub-optimal choice under pressure ✕ — ${scenario.explanationAr}`
      : `قرار غير مثالي تحت الضغط ✕ — ${scenario.explanationAr}`,
  };
}

const MISTAKE_LABELS_AR: Record<BlindSideMistakeType, string> = {
  blind_side_press: 'تجاهل ضغط الخصم القادم من زاوية الظهر',
  missed_open_lane: 'تفويت تمريرة مفتوحة قبل إغلاق المسار',
  turned_into_trap: 'الدوران نحو الكماشة بدلاً من المساحة المفتوحة',
  timeout: 'التأخر في اتخاذ القرار قبل نفاد الوقت',
};

const MISTAKE_LABELS_EN: Record<BlindSideMistakeType, string> = {
  blind_side_press: 'Missing blind-side pressure from behind the shoulder',
  missed_open_lane: 'Missing an open passing lane before it closed',
  turned_into_trap: 'Turning into the pressing trap instead of open space',
  timeout: 'Hesitating until the decision timer ran out',
};

export function summarizeBlindSideSession(
  outcomes: BlindSideRoundOutcome[],
  lang: AppLang = 'ar'
): BlindSideSessionSummary {
  const isEn = lang === 'en';
  const totalRounds = outcomes.length;
  const correctCount = outcomes.filter((o) => o.correct).length;
  const partialCount = outcomes.filter((o) => o.partial).length;
  const accuracyPct = totalRounds
    ? Math.round(((correctCount + partialCount * 0.5) / totalRounds) * 100)
    : 0;

  const validTimes = outcomes.filter((o) => !o.timedOut).map((o) => o.responseMs);
  const avgResponseMs = validTimes.length
    ? Math.round(validTimes.reduce((a, b) => a + b, 0) / validTimes.length)
    : 0;
  const fastestResponseMs = validTimes.length ? Math.min(...validTimes) : null;

  const mistakeCounts: Record<BlindSideMistakeType, number> = {
    blind_side_press: 0,
    missed_open_lane: 0,
    turned_into_trap: 0,
    timeout: 0,
  };
  for (const o of outcomes) {
    if (o.mistakeType) mistakeCounts[o.mistakeType]++;
  }

  let topMistake: BlindSideMistakeType | null = null;
  let maxErr = 0;
  (Object.keys(mistakeCounts) as BlindSideMistakeType[]).forEach((k) => {
    if (mistakeCounts[k] > maxErr) {
      maxErr = mistakeCounts[k];
      topMistake = k;
    }
  });

  const mistakeMap = isEn ? MISTAKE_LABELS_EN : MISTAKE_LABELS_AR;
  const topMistakeAr = topMistake
    ? mistakeMap[topMistake]
    : totalRounds > 0
      ? (isEn ? 'No repeated mistakes — sharp scanning this session ✓' : 'لا توجد أخطاء متكررة — قراءة ممتازة في هذه الجلسة ✓')
      : (isEn ? 'Start a training round to see your analysis' : 'ابدأ جولة تدريبية لعرض التحليل');

  return {
    totalRounds,
    correctCount,
    partialCount,
    accuracyPct,
    avgResponseMs,
    fastestResponseMs,
    topMistakeAr,
    mistakeCounts,
    disclaimerAr: isEn
      ? 'This report reflects your performance in the tactical scanning drill only, not a medical or neurological vision test.'
      : 'يعكس هذا التقرير أداءك داخل تمرين المسح التكتيكي فقط، وليس فحصاً طبياً أو عصبياً للرؤية المحيطية.',
  };
}
