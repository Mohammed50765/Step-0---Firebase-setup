/**
 * MAYDAN 6V6 — PROFESSIONAL COACH REFERENCE LIBRARY & BILINGUAL LOCALIZATION CORE
 *
 * Normalized educational reference catalog of 10 renowned football coaching philosophies.
 * Every coach card uses an original MAYDAN geometric SVG tactical mark — zero photographs,
 * zero club/national badges, zero official signatures, and clear educational disclaimers.
 */

export type TacticsLang = 'ar' | 'en';

export interface LocalizedText {
  ar: string;
  en: string;
}

export type CoachId =
  | 'cruyff'
  | 'guardiola'
  | 'klopp'
  | 'flick'
  | 'wenger'
  | 'simeone'
  | 'mourinho'
  | 'bielsa'
  | 'sacchi'
  | 'ancelotti';

export interface CoachVisualMark {
  id: string;
  accentHex: string;
  svg: string;
}

export interface CoachProfile {
  coachId: CoachId;
  displayName: LocalizedText;
  philosophyName: LocalizedText;
  philosophySummary: LocalizedText;
  philosophyTranslationKeys: {
    titleKey: string;
    summaryKey: string;
    principlesKey: string;
  };
  originalVisualMark: CoachVisualMark;
  corePrinciples: LocalizedText[];
  referenceDisclaimer: LocalizedText;
}

export const TACTICS_LANG_STORAGE_KEY = 'maydan_lang_v1';

export function getSavedTacticsLang(): TacticsLang {
  try {
    const stored = localStorage.getItem(TACTICS_LANG_STORAGE_KEY);
    if (stored === 'en' || stored === 'ar') return stored;
  } catch {
    // Ignore storage restriction
  }
  if (typeof document !== 'undefined' && document.documentElement.lang === 'en') {
    return 'en';
  }
  return 'ar';
}

export function setSavedTacticsLang(lang: TacticsLang): TacticsLang {
  const normalized: TacticsLang = lang === 'en' ? 'en' : 'ar';
  try {
    localStorage.setItem(TACTICS_LANG_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage restriction
  }
  return normalized;
}

export function pickLoc(text: LocalizedText | undefined, lang: TacticsLang): string {
  if (!text) return '';
  return lang === 'en' ? text.en : text.ar;
}

export const COACH_REFERENCE_DISCLAIMER_BASE: LocalizedText = {
  ar: 'مرجع تعليمي مستلهم من الفلسفة التكتيكية المعروفة — لا يمثّل اعتماداً أو تصميمًا رسمياً من المدرب.',
  en: 'Educational reference inspired by publicly recognized tactical principles — not authored or endorsed by the coach.',
};

function makeInspiredDisclaimer(coachAr: string, coachEn: string): LocalizedText {
  return {
    ar: `مستلهم من الفلسفة التكتيكية لـ ${coachAr} — مرجع تعليمي تطبيقي غير رسمي.`,
    en: `Inspired by the tactical philosophy of ${coachEn} — educational reference only.`,
  };
}

/**
 * Original MAYDAN geometric SVG tactical marks (Obsidian & Champagne Gold aesthetic).
 * Strictly abstract tactical geometry — zero photos, zero badges, zero portraits.
 */
const COACH_MARKS: Record<CoachId, CoachVisualMark> = {
  cruyff: {
    id: 'mark_cruyff_diamond',
    accentHex: '#E8C468',
    svg: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F1117" stroke="rgba(232,196,104,0.55)" stroke-width="1.4"/>
      <polygon points="24,8 40,24 24,40 8,24" stroke="#E8C468" stroke-width="1.8" stroke-dasharray="3 2"/>
      <path d="M24 12 A12 12 0 0 1 36 24" stroke="#F6E2A3" stroke-width="2" stroke-linecap="round"/>
      <path d="M24 36 A12 12 0 0 1 12 24" stroke="#F6E2A3" stroke-width="2" stroke-linecap="round"/>
      <circle cx="24" cy="11" r="2.6" fill="#E8C468"/><circle cx="37" cy="24" r="2.6" fill="#E8C468"/>
      <circle cx="24" cy="37" r="2.6" fill="#E8C468"/><circle cx="11" cy="24" r="2.6" fill="#E8C468"/>
      <circle cx="24" cy="24" r="3" fill="#FFF4D1"/>
    </svg>`,
  },
  guardiola: {
    id: 'mark_guardiola_grid',
    accentHex: '#D4B475',
    svg: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F1117" stroke="rgba(212,180,117,0.58)" stroke-width="1.4"/>
      <line x1="15" y1="8" x2="15" y2="40" stroke="rgba(212,180,117,0.34)" stroke-width="1.1"/>
      <line x1="24" y1="8" x2="24" y2="40" stroke="rgba(212,180,117,0.34)" stroke-width="1.1"/>
      <line x1="33" y1="8" x2="33" y2="40" stroke="rgba(212,180,117,0.34)" stroke-width="1.1"/>
      <polygon points="15,31 24,15 33,27" stroke="#F5D98E" stroke-width="1.8" fill="rgba(212,180,117,0.14)"/>
      <circle cx="15" cy="31" r="2.7" fill="#F5D98E"/><circle cx="24" cy="15" r="2.7" fill="#FFF4D1"/><circle cx="33" cy="27" r="2.7" fill="#F5D98E"/>
    </svg>`,
  },
  klopp: {
    id: 'mark_klopp_gegenpress',
    accentHex: '#F59E0B',
    svg: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F1117" stroke="rgba(245,158,11,0.55)" stroke-width="1.4"/>
      <circle cx="24" cy="22" r="5.5" stroke="#F59E0B" stroke-width="1.8" fill="rgba(245,158,11,0.15)"/>
      <path d="M10 34 L19 26 M38 34 L29 26 M24 9 L24 15" stroke="#FDE68A" stroke-width="2" stroke-linecap="round"/>
      <polyline points="19,12 24,7 29,12" stroke="#F59E0B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="24" cy="22" r="2.2" fill="#FFFBEB"/>
    </svg>`,
  },
  flick: {
    id: 'mark_flick_highline',
    accentHex: '#FBBF24',
    svg: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F1117" stroke="rgba(251,191,36,0.55)" stroke-width="1.4"/>
      <line x1="9" y1="28" x2="39" y2="28" stroke="#FBBF24" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M16 36 L16 14 M24 38 L24 10 M32 36 L32 14" stroke="#FEF08A" stroke-width="1.9" stroke-linecap="round"/>
      <polyline points="20,14 24,9 28,14" stroke="#FBBF24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },
  wenger: {
    id: 'mark_wenger_fluid',
    accentHex: '#E5C67B',
    svg: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F1117" stroke="rgba(229,198,123,0.55)" stroke-width="1.4"/>
      <path d="M11 35 C15 21, 25 26, 37 13" stroke="#E5C67B" stroke-width="2" stroke-linecap="round"/>
      <path d="M11 19 C22 17, 26 27, 37 31" stroke="rgba(246,226,163,0.65)" stroke-width="1.6" stroke-dasharray="3 2.5" stroke-linecap="round"/>
      <circle cx="11" cy="35" r="2.5" fill="#E5C67B"/><circle cx="24" cy="23" r="2.8" fill="#FFF4D1"/><circle cx="37" cy="13" r="2.5" fill="#E5C67B"/>
    </svg>`,
  },
  simeone: {
    id: 'mark_simeone_block',
    accentHex: '#D4AF37',
    svg: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F1117" stroke="rgba(212,175,55,0.58)" stroke-width="1.4"/>
      <path d="M24 8 L37 14 V25 C37 32.5 31.5 37.8 24 40 C16.5 37.8 11 32.5 11 25 V14 Z" stroke="#D4AF37" stroke-width="1.8" fill="rgba(212,175,55,0.1)"/>
      <line x1="15" y1="21" x2="33" y2="21" stroke="#FDE68A" stroke-width="2.1" stroke-linecap="round"/>
      <line x1="16" y1="28" x2="32" y2="28" stroke="#FDE68A" stroke-width="2.1" stroke-linecap="round"/>
    </svg>`,
  },
  mourinho: {
    id: 'mark_mourinho_fulcrum',
    accentHex: '#C9A24D',
    svg: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F1117" stroke="rgba(201,162,77,0.58)" stroke-width="1.4"/>
      <rect x="11" y="29" width="26" height="6" rx="3" stroke="#C9A24D" stroke-width="1.7" fill="rgba(201,162,77,0.14)"/>
      <path d="M24 29 L24 12" stroke="#F5E1A4" stroke-width="2" stroke-linecap="round"/>
      <polyline points="17,18 24,11 31,18" stroke="#E8C468" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="17" cy="32" r="1.6" fill="#F5E1A4"/><circle cx="24" cy="32" r="1.6" fill="#F5E1A4"/><circle cx="31" cy="32" r="1.6" fill="#F5E1A4"/>
    </svg>`,
  },
  bielsa: {
    id: 'mark_bielsa_vectors',
    accentHex: '#F3B63F',
    svg: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F1117" stroke="rgba(243,182,63,0.58)" stroke-width="1.4"/>
      <circle cx="15" cy="33" r="3" stroke="#F3B63F" stroke-width="1.7"/>
      <circle cx="33" cy="33" r="3" stroke="#F3B63F" stroke-width="1.7"/>
      <circle cx="24" cy="14" r="3" fill="#FFF0C2"/>
      <path d="M16 29 L22 18 M32 29 L26 18 M19 33 H29" stroke="#F3B63F" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M11 22 L15 15 L19 22" stroke="rgba(255,240,194,0.7)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M29 22 L33 15 L37 22" stroke="rgba(255,240,194,0.7)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },
  sacchi: {
    id: 'mark_sacchi_zonal',
    accentHex: '#DFBE6F',
    svg: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F1117" stroke="rgba(223,190,111,0.58)" stroke-width="1.4"/>
      <rect x="9" y="13" width="30" height="8" rx="3" stroke="#DFBE6F" stroke-width="1.6" fill="rgba(223,190,111,0.12)"/>
      <rect x="9" y="27" width="30" height="8" rx="3" stroke="#DFBE6F" stroke-width="1.6" fill="rgba(223,190,111,0.12)"/>
      <path d="M16 21 V27 M24 21 V27 M32 21 V27" stroke="#FFF4D1" stroke-width="1.5" stroke-dasharray="2 2"/>
    </svg>`,
  },
  ancelotti: {
    id: 'mark_ancelotti_compass',
    accentHex: '#E3C57E',
    svg: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F1117" stroke="rgba(227,197,126,0.58)" stroke-width="1.4"/>
      <circle cx="24" cy="24" r="13" stroke="#E3C57E" stroke-width="1.6"/>
      <polygon points="24,11 28,24 24,37 20,24" fill="rgba(227,197,126,0.22)" stroke="#F7E4B0" stroke-width="1.5"/>
      <polygon points="11,24 24,20 37,24 24,28" fill="rgba(227,197,126,0.14)" stroke="#E3C57E" stroke-width="1.2"/>
      <circle cx="24" cy="24" r="2.4" fill="#FFF7DC"/>
    </svg>`,
  },
};

/**
 * Complete normalized Coach Reference Library (10 profiles).
 * Reusable across 6v6, 7v7, and 11v11 tactical identities.
 */
export const COACH_PROFILES: CoachProfile[] = [
  {
    coachId: 'cruyff',
    displayName: { ar: 'يوهان كرويف', en: 'Johan Cruyff' },
    philosophyName: { ar: 'الكرة الشاملة وتبادل المراكز', en: 'Total Football & Positional Fluidity' },
    philosophySummary: {
      ar: 'فلسفة تعتمد على ذكاء التمركز، تبادل الأدوار المستمر، وتوسيع الملعب مع الكرة وتضييقه فوراً عند فقدانها.',
      en: 'A philosophy built on spatial intelligence, continuous positional rotations, maximizing pitch space with the ball and shrinking it immediately without it.',
    },
    philosophyTranslationKeys: {
      titleKey: 'coach.cruyff.philosophyTitle',
      summaryKey: 'coach.cruyff.philosophySummary',
      principlesKey: 'coach.cruyff.principles',
    },
    originalVisualMark: COACH_MARKS.cruyff,
    corePrinciples: [
      { ar: 'الكرة الشاملة: كل لاعب يشارك في البناء والتغطية حسب المساحة', en: 'Total Football: every player attacks and covers according to space' },
      { ar: 'تبادل مراكز متزامن: حين يترك لاعب مركزه يملؤه زميل فوراً', en: 'Synchronized rotations: when one player vacates a zone, a teammate fills it immediately' },
      { ar: 'توسيع الملعب بالكرة وصناعة الماسة (المثلثات المستمرة)', en: 'Stretch the pitch in possession through constant diamonds and passing triangles' },
      { ar: 'التفوق المكاني أهم من السرعة البدنية المنفردة', en: 'Spatial superiority beats isolated physical speed' },
    ],
    referenceDisclaimer: makeInspiredDisclaimer('يوهان كرويف', 'Johan Cruyff'),
  },
  {
    coachId: 'guardiola',
    displayName: { ar: 'بيب غوارديولا', en: 'Pep Guardiola' },
    philosophyName: { ar: 'اللعب التمركزي وأنصاف المساحات', en: 'Positional Play & Half-Space Superiority' },
    philosophySummary: {
      ar: 'سيطرة منظّمة تقوم على احتلال أنصاف المساحات، استدراج ضغط الخصم، صناعة التفوق العددي، واستخدام الرجل الثالث لكسر الخطوط.',
      en: 'Structured control through half-space occupation, baiting opponent pressure, creating numerical superiority, and unlocking lines with third-man combinations.',
    },
    philosophyTranslationKeys: {
      titleKey: 'coach.guardiola.philosophyTitle',
      summaryKey: 'coach.guardiola.philosophySummary',
      principlesKey: 'coach.guardiola.principles',
    },
    originalVisualMark: COACH_MARKS.guardiola,
    corePrinciples: [
      { ar: 'اللعب التمركزي: توزيع محسوب على الممرات الخمسة لفتح زوايا التمرير', en: 'Positional play: disciplined occupation across vertical lanes to guarantee passing angles' },
      { ar: 'التفوق العددي في البناء عبر إشراك الحارس أو دخول ظهير للعمق', en: 'Numerical superiority in build-up via goalkeeper involvement or inverted support' },
      { ar: 'مجموعات الرجل الثالث لكسر الضغط الخانق', en: 'Third-man combinations to bypass tight pressing lines' },
      { ar: 'الدفاع الوقائي (Rest Defence) أثناء الهجوم لمنع المرتدات', en: 'Structured rest defence during sustained attacks to kill counters early' },
    ],
    referenceDisclaimer: makeInspiredDisclaimer('بيب غوارديولا', 'Pep Guardiola'),
  },
  {
    coachId: 'klopp',
    displayName: { ar: 'يورغن كلوب', en: 'Jürgen Klopp' },
    philosophyName: { ar: 'الضغط العكسي والتحول العمودي', en: 'Gegenpressing & Vertical Transitions' },
    philosophySummary: {
      ar: 'أفضل صانع لعب هو استعادة الكرة فوراً في ملعب الخصم خلال 5 ثوانٍ، متبوعة بانطلاقة عمودية شرسة نحو المرمى.',
      en: 'Immediate ball-oriented counterpressing within 5 seconds of losing possession, turning turnovers into explosive vertical attacks before opponents reorganize.',
    },
    philosophyTranslationKeys: {
      titleKey: 'coach.klopp.philosophyTitle',
      summaryKey: 'coach.klopp.philosophySummary',
      principlesKey: 'coach.klopp.principles',
    },
    originalVisualMark: COACH_MARKS.klopp,
    corePrinciples: [
      { ar: 'الضغط العكسي الفوري (5 ثوانٍ) فور فقدان الكرة قبل عودة الخصم لتوازنه', en: 'Immediate 5-second counterpressing upon ball loss before the opponent stabilizes' },
      { ar: 'توجيه الخصم نحو الخط الجانبي وإغلاق زوايا التمرير للعمق', en: 'Funneling opponents toward touchline traps while sealing central passing lanes' },
      { ar: 'التحول العمودي السريع بلمسة ولمستين نحو أنصاف المساحات', en: 'Direct vertical transitions in 1–2 touches into attacking channels' },
      { ar: 'كثافة جماعية عالية وحركة متزامنة لكل الخطوط', en: 'Aggressive collective movement and synchronized squad intensity' },
    ],
    referenceDisclaimer: makeInspiredDisclaimer('يورغن كلوب', 'Jürgen Klopp'),
  },
  {
    coachId: 'flick',
    displayName: { ar: 'هانزي فليك', en: 'Hansi Flick' },
    philosophyName: { ar: 'الخط الدفاعي العالي والهجوم العمودي الخاطف', en: 'High Defensive Line & Vertical Intensity' },
    philosophySummary: {
      ar: 'كرة عالية المخاطرة وعالية الإيقاع ترفع خط الدفاع لتقليص ملعب الخصم، مع ضغط شرس واختراقات عمودية مباشرة.',
      en: 'High-risk, high-intensity football built on an aggressive high defensive line, relentless forward pressing, and direct vertical penetrations.',
    },
    philosophyTranslationKeys: {
      titleKey: 'coach.flick.philosophyTitle',
      summaryKey: 'coach.flick.philosophySummary',
      principlesKey: 'coach.flick.principles',
    },
    originalVisualMark: COACH_MARKS.flick,
    corePrinciples: [
      { ar: 'رفع الخط الدفاعي لتضييق المساحة بين الخطوط وإجبار الخصم على التشتيت', en: 'High defensive line compressing pitch length and forcing hurried clearances' },
      { ar: 'ضغط أمامي شجاع يقفل زاوية التمرير الخلفي والعمقي معاً', en: 'Aggressive front-foot pressing denying both central progression and safe resets' },
      { ar: 'تحولات عمودية فائقة السرعة نحو العمق خلف دفاع الخصم', en: 'Rapid vertical transitions attacking space behind the opponent line' },
      { ar: 'حارس متقدّم (Sweeper-Keeper) يغطي المساحة خلف الدفاع العالي', en: 'Proactive sweeper-keeper coverage managing space behind the high line' },
    ],
    referenceDisclaimer: makeInspiredDisclaimer('هانزي فليك', 'Hansi Flick'),
  },
  {
    coachId: 'wenger',
    displayName: { ar: 'أرسين فينغر', en: 'Arsène Wenger' },
    philosophyName: { ar: 'الانسيابية الهجومية والمجموعات السريعة', en: 'Fluid Attacking Movement & Quick Combinations' },
    philosophySummary: {
      ar: 'كرة هجومية انسيابية تحتفي بالتمرير السريع من لمسة واحدة (خذ وهات)، تبادل المراكز الهجومي، والانطلاقات المتزامنة بدون كرة.',
      en: 'Expressive, fluid attacking football powered by rapid one-touch wall passes, wide-and-deep balance, and intelligent coordinated off-ball runs.',
    },
    philosophyTranslationKeys: {
      titleKey: 'coach.wenger.philosophyTitle',
      summaryKey: 'coach.wenger.philosophySummary',
      principlesKey: 'coach.wenger.principles',
    },
    originalVisualMark: COACH_MARKS.wenger,
    corePrinciples: [
      { ar: 'مجموعات تمرير سريعة (1-2 وخذ وهات) لكسر الدفاع المتكتل', en: 'Rapid one-two combinations and give-and-go triangles through compact blocks' },
      { ar: 'توازن دقيق بين العرض على الأطراف والعمق داخل الصندوق', en: 'Harmonic width on the flanks paired with penetrating runs in depth' },
      { ar: 'انطلاقات متزامنة بدون كرة في الزاوية العمياء للمدافعين', en: 'Coordinated off-ball runs exploiting defenders’ blind sides' },
      { ar: 'حرية إبداعية منظّمة لصانع اللعب في الثلث الأخير', en: 'Structured creative freedom for playmakers in the final third' },
    ],
    referenceDisclaimer: makeInspiredDisclaimer('أرسين فينغر', 'Arsène Wenger'),
  },
  {
    coachId: 'simeone',
    displayName: { ar: 'دييغو سيميوني', en: 'Diego Simeone' },
    philosophyName: { ar: 'التماسك الدفاعي والمرتدات الحاسمة', en: 'Compact Defensive Blocks & Clinical Counters' },
    philosophySummary: {
      ar: 'انضباط دفاعي حديدي يغلق العمق بالكامل، يضاعف الرقابة على الأطراف، ثم يعاقب الخصم بمرتدات منظمة وسريعة.',
      en: 'Disciplined defensive compactness protecting central zones with narrow organized lines, doubling wide threats, and punishing space with efficient counterattacks.',
    },
    philosophyTranslationKeys: {
      titleKey: 'coach.simeone.philosophyTitle',
      summaryKey: 'coach.simeone.philosophySummary',
      principlesKey: 'coach.simeone.principles',
    },
    originalVisualMark: COACH_MARKS.simeone,
    corePrinciples: [
      { ar: 'إغلاق العمق وأنصاف المساحات تماماً ودفع الخصم للأطراف', en: 'Sealing central lanes and half-spaces to force opponents harmlessly wide' },
      { ar: 'تلاحم صارم بين خطوط الدفاع والوسط وتغطية متبادلة بلا ثغرات', en: 'Tight vertical and horizontal compactness between defensive and midfield banks' },
      { ar: 'انضباط دفاعي جماعي والتزام كل لاعب بموقعه عند فقدان الكرة', en: 'Collective defensive discipline and immediate recovery runs behind the ball' },
      { ar: 'مرتدات منظّمة سريعة بـ 3–4 تمريرات حاسمة فور افتكاك الكرة', en: 'Efficient, rehearsed 3–4 pass counterattacks immediately after ball recovery' },
    ],
    referenceDisclaimer: makeInspiredDisclaimer('دييغو سيميوني', 'Diego Simeone'),
  },
  {
    coachId: 'mourinho',
    displayName: { ar: 'جوزيه مورينيو', en: 'José Mourinho' },
    philosophyName: { ar: 'التنظيم البراغماتي واستغلال التحولات', en: 'Pragmatic Organization & Transition Exploitation' },
    philosophySummary: {
      ar: 'خطة عملية مصمّمة حسب نقاط ضعف الخصم، تجمع بين تنظيم دفاعي ذكي، مصائد متوسطة، وتحولات جراحية قاتلة.',
      en: 'Opponent-specific pragmatic game plans combining compact defensive structure, selective mid-block traps, and surgical exploitation of transition spaces.',
    },
    philosophyTranslationKeys: {
      titleKey: 'coach.mourinho.philosophyTitle',
      summaryKey: 'coach.mourinho.philosophySummary',
      principlesKey: 'coach.mourinho.principles',
    },
    originalVisualMark: COACH_MARKS.mourinho,
    corePrinciples: [
      { ar: 'خطط عملية مخصّصة لتحييد أخطر مفاتيح الخصم', en: 'Pragmatic match-specific organization neutralizing opponent key threats' },
      { ar: 'دفاع متماسك ومصائد ضغط ذكية في منتصف الملعب', en: 'Compact defending paired with selective mid-block pressing traps' },
      { ar: 'التمريرة الأولى الحاسمة فور الاستخلاص نحو المساحة الفارغة', en: 'Immediate decisive first vertical pass after recovery into open space' },
      { ar: 'إدارة ذكية للإيقاع وحماية التقدم بتأمين المساحات الخلفية', en: 'Clinical game management protecting leads through spatial control' },
    ],
    referenceDisclaimer: makeInspiredDisclaimer('جوزيه مورينيو', 'José Mourinho'),
  },
  {
    coachId: 'bielsa',
    displayName: { ar: 'مارسيلو بيلسا', en: 'Marcelo Bielsa' },
    philosophyName: { ar: 'الضغط الفردي والعمودية عالية الكثافة', en: 'Man-Oriented Pressing & High-Intensity Verticality' },
    philosophySummary: {
      ar: 'كثافة بدنية وذهنية قصوى، رقابة فردية موجّهة مع مدافع زائد للتأمين، ودورات عمودية لا تتوقف لخلق تفوق على الأطراف.',
      en: 'Relentless high-intensity football built on man-oriented defensive references with a spare cover defender, aggressive pressing, and non-stop vertical rotations.',
    },
    philosophyTranslationKeys: {
      titleKey: 'coach.bielsa.philosophyTitle',
      summaryKey: 'coach.bielsa.philosophySummary',
      principlesKey: 'coach.bielsa.principles',
    },
    originalVisualMark: COACH_MARKS.bielsa,
    corePrinciples: [
      { ar: 'مراجع رقابة فردية واضحة (1 ضد 1) مع بقاء مدافع إضافي للتغطية', en: 'Clear man-oriented pressing references while maintaining a +1 spare defender' },
      { ar: 'عمودية حادة وتبادل مراكز مستمر على الخطوط الجانبية', en: 'Relentless verticality and rapid touchline/half-space positional rotations' },
      { ar: 'كثافة عالية ومجهود جماعي متواصل لإرباك بناء الخصم', en: 'Sustained high intensity disrupting opponent rhythm across all zones' },
      { ar: 'تمريرات سريعة تكسر الخطوط مع ركضات مساندة متواصلة', en: 'Fast line-breaking passes backed by continuous third-man support runs' },
    ],
    referenceDisclaimer: makeInspiredDisclaimer('مارسيلو بيلسا', 'Marcelo Bielsa'),
  },
  {
    coachId: 'sacchi',
    displayName: { ar: 'أريغو ساكي', en: 'Arrigo Sacchi' },
    philosophyName: { ar: 'الدفاع المناطقي المتزامن وتقارب الخطوط', en: 'Synchronized Zonal Defending & Compact Lines' },
    philosophySummary: {
      ar: 'يتحرك الفريق ككتلة واحدة متزامنة تبعاً لحركة الكرة، بمسافات قصيرة جداً بين الخطوط وضغط جماعي منظّم يخنق المساحات.',
      en: 'Collective synchronized movement where the entire team shifts as one compact zonal unit relative to the ball, compressing distances between lines and pressing together.',
    },
    philosophyTranslationKeys: {
      titleKey: 'coach.sacchi.philosophyTitle',
      summaryKey: 'coach.sacchi.philosophySummary',
      principlesKey: 'coach.sacchi.principles',
    },
    originalVisualMark: COACH_MARKS.sacchi,
    corePrinciples: [
      { ar: 'الدفاع المناطقي المتزامن: المرجع هو الكرة والمساحة والزميل قبل الخصم', en: 'Coordinated zonal defending anchored to ball, space, and teammates' },
      { ar: 'تقارب شديد بين خط الدفاع وخط الهجوم لتقليص ملعب الخصم', en: 'Extreme compactness between defensive and attacking lines' },
      { ar: 'ترحيل جماعي منضبط نحو جهة الكرة لإغلاق كل زوايا التمرير', en: 'Collective lateral shifting toward the ball side to choke passing lanes' },
      { ar: 'ضغط متزامن ومصيدة تسلل منظّمة في ملاعب 11v11', en: 'Synchronized collective pressing and coordinated offside compression in 11v11' },
    ],
    referenceDisclaimer: makeInspiredDisclaimer('أريغو ساكي', 'Arrigo Sacchi'),
  },
  {
    coachId: 'ancelotti',
    displayName: { ar: 'كارلو أنشيلوتي', en: 'Carlo Ancelotti' },
    philosophyName: { ar: 'المرونة التكتيكية وتوازن الوسط وإدارة المباراة', en: 'Tactical Adaptability & Midfield Balance' },
    philosophySummary: {
      ar: 'تكيّف ذكي يضع اللاعبين في أفضل مناطق تألقهم، مع توازن راقٍ في خط الوسط، هياكل مرنة تتبدّل بسلاسة، وإدارة هادئة للمباراة.',
      en: 'Smart adaptability maximizing player strengths through composed midfield balance, fluid structural shifts, and calm game management across match states.',
    },
    philosophyTranslationKeys: {
      titleKey: 'coach.ancelotti.philosophyTitle',
      summaryKey: 'coach.ancelotti.philosophySummary',
      principlesKey: 'coach.ancelotti.principles',
    },
    originalVisualMark: COACH_MARKS.ancelotti,
    corePrinciples: [
      { ar: 'مرونة تكتيكية تتكيّف مع قدرات اللاعبين وظروف المباراة', en: 'Tactical adaptability tailored to player profiles and live match states' },
      { ar: 'توازن خط الوسط بين التأمين الخلفي والربط الإبداعي الحر', en: 'Midfield balance uniting defensive protection with creative freedom' },
      { ar: 'علاقات ثنائية وثلاثية متقاربة في أنصاف المساحات (Relationism)', en: 'Close relational overloads and natural link-up play around the ball' },
      { ar: 'إدارة ذكية للإيقاع: التهدئة عند الحاجة والتسريع الخاطف عند الانفتاح', en: 'Composed tempo control: calming play when ahead, accelerating into open transitions' },
    ],
    referenceDisclaimer: makeInspiredDisclaimer('كارلو أنشيلوتي', 'Carlo Ancelotti'),
  },
];

export function getCoachProfile(coachId: CoachId): CoachProfile {
  return COACH_PROFILES.find((c) => c.coachId === coachId) || COACH_PROFILES[0];
}

/**
 * Bilingual UI dictionary for the Coach Identity & Tactical Philosophy system.
 * Zero hardcoded UI strings in either Arabic or English.
 */
export const COACH_UI_STRINGS: Record<string, LocalizedText> = {
  hubTitle: { ar: 'فلسفة المدربين والهوية التكتيكية', en: 'Coach Philosophy & Tactical Identity' },
  hubSubtitle: { ar: 'التشكيلة هي الهيكل • الهوية التكتيكية هي طريقة التنفيذ', en: 'Formation is the structure • Tactical Identity is how it plays' },
  routeFormationFirst: { ar: 'التشكيلة أولاً', en: 'Formation First' },
  routeCoachFirst: { ar: 'المدرب أولاً', en: 'Coach First' },
  labelFormation: { ar: 'التشكيلة', en: 'Formation' },
  labelCoachReference: { ar: 'المرجع التدريبي', en: 'Coach Reference' },
  labelPhilosophy: { ar: 'الفلسفة التكتيكية', en: 'Tactical Philosophy' },
  labelFormatImpl: { ar: 'التطبيق حسب النظام', en: 'Format-Specific Implementation' },
  labelVariation: { ar: 'النسخة التكتيكية', en: 'Tactical Variation' },
  labelActiveIdentity: { ar: 'الهوية المفعّلة على الملعب', en: 'Active Board Identity' },
  labelBaseFormationMode: { ar: 'وضع التشكيلة القياسي (بدون هوية)', en: 'Standard Formation Mode' },
  btnApplyToBoard: { ar: '⚡ طبّق على الملعب وشغّل الخطة', en: '⚡ Apply & Play on Board' },
  btnPreviewPlan: { ar: '▶ معاينة الحركة', en: '▶ Preview Motion' },
  btnClearIdentity: { ar: '✕ العودة للتشكيلة القياسية', en: '✕ Standard Formation' },
  btnNarrateStep: { ar: '🔊 شرح هذه الخطوة', en: '🔊 Narrate Step' },
  btnViewSlotRole: { ar: '🎯 عرض الدور على الملعب', en: '🎯 Spotlight Role' },
  phaseAttack: { ar: 'مع الكرة (الهجوم)', en: 'In Possession' },
  phaseDefend: { ar: 'بدون كرة (الدفاع)', en: 'Out of Possession' },
  phaseTransition: { ar: 'التحول والضغط', en: 'Transitions' },
  secOverview: { ar: 'نظرة عامة', en: 'Overview' },
  secInPossession: { ar: 'مع الكرة', en: 'In Possession' },
  secOutPossession: { ar: 'بدون كرة', en: 'Out of Possession' },
  secTransitions: { ar: 'التحولات', en: 'Transitions' },
  secPlayerRoles: { ar: 'تعليمات اللاعبين', en: 'Player Roles' },
  secStrengths: { ar: 'القوة والضعف', en: 'Strengths & Fixes' },
  secCoaching: { ar: 'التدريب والقيادة', en: 'Coaching & Drills' },
  emptyNoIdentities: { ar: 'لا توجد هوية مخصّصة لهذا النظام — جرّب أنظمة 6v6 أو 7v7 أو 11v11.', en: 'No curated identity for this format yet — explore 6v6, 7v7, or 11v11.' },
  badgeEducational: { ar: 'مرجع تعليمي', en: 'Educational Reference' },
  badgeApplied: { ar: 'مُطبّق على الملعب ✓', en: 'Active on Board ✓' },
  badgeSecondaryInfluence: { ar: 'تأثير ثانوي', en: 'Secondary Influence' },
  lblCorePrinciples: { ar: 'المبادئ الأساسية للفلسفة', en: 'Core Philosophical Principles' },
  lblAdaptedFormats: { ar: 'الأنظمة المتاحة لهذه الفلسفة', en: 'Adapted Formats for This Philosophy' },
  lblCompatibleIdentities: { ar: 'الهويات التكتيكية المتوافقة مع التشكيلة', en: 'Compatible Tactical Identities for This Formation' },
  lblChooseFormat: { ar: 'اختر نظام اللعب', en: 'Select Game Format' },
  lblChooseFormation: { ar: 'اختر التشكيلة', en: 'Select Formation' },
  lblChooseCoach: { ar: 'اختر مرجع المدرب', en: 'Select Coach Reference' },
  lblBehaviorProfile: { ar: 'الملف السلوكي في هذه الهوية', en: 'Behavior Profile in This Identity' },
  lblBasePosition: { ar: 'المركز الأساسي', en: 'Base Position' },
  lblSlotId: { ar: 'معرّف الخانة', en: 'Slot ID' },
  lblStartingZone: { ar: 'منطقة البداية', en: 'Starting Zone' },
  lblWithBall: { ar: 'التحرك مع الكرة', en: 'Movement With Ball' },
  lblWithoutBall: { ar: 'التحرك بدون كرة', en: 'Movement Without Ball' },
  lblAttackDuties: { ar: 'الواجبات الهجومية', en: 'Attacking Responsibilities' },
  lblDefenseDuties: { ar: 'الواجبات الدفاعية', en: 'Defensive Responsibilities' },
  lblSupportRel: { ar: 'علاقات المساندة والتغطية', en: 'Support Relationships' },
  lblDecisionCues: { ar: 'إشارات اتخاذ القرار', en: 'Decision-Making Cues' },
  lblCommonMistakes: { ar: 'الأخطاء الشائعة', en: 'Common Mistakes' },
  lblCorrection: { ar: 'التصحيح والتوجيه التدريبي', en: 'Correction & Coaching Cue' },
  lblIntendedContext: { ar: 'سياق المباراة المناسب', en: 'Intended Game Context' },
  lblMainObjective: { ar: 'الهدف التكتيكي الرئيسي', en: 'Main Tactical Objective' },
  lblSuitablePlayers: { ar: 'مواصفات اللاعبين المناسبة', en: 'Suitable Player Characteristics' },
  lblStartingPos: { ar: 'التمركز الابتدائي', en: 'Starting Positions' },
  lblBuildUp: { ar: 'خيارات البناء', en: 'Build-Up Options' },
  lblPassingCombos: { ar: 'مجموعات التمرير', en: 'Passing Combinations' },
  lblWidthDepth: { ar: 'العرض والعمق', en: 'Width & Depth' },
  lblSupportAngles: { ar: 'زوايا المساندة', en: 'Support Angles' },
  lblRotations: { ar: 'الحركات التبادلية', en: 'Rotational Movements' },
  lblProgression: { ar: 'التدرّج للهجوم', en: 'Attacking Progression' },
  lblFinishing: { ar: 'أنماط الإنهاء', en: 'Finishing Patterns' },
  lblDefPos: { ar: 'التمركز الدفاعي', en: 'Defensive Positions' },
  lblCompactness: { ar: 'تماسك الخطوط', en: 'Team Compactness' },
  lblPressOrg: { ar: 'تنظيم الضغط', en: 'Pressing Organization' },
  lblCoverResp: { ar: 'مسؤوليات التغطية', en: 'Covering Responsibilities' },
  lblMarkingSpace: { ar: 'الرقابة وحماية المساحة', en: 'Marking & Space Protection' },
  lblPressTriggers: { ar: 'محفّزات الضغط', en: 'Pressing Triggers' },
  lblDefRecovery: { ar: 'الارتداد الدفاعي', en: 'Defensive Recovery' },
  lblOnLoss: { ar: 'رد الفعل فور فقدان الكرة', en: 'Immediate Response on Ball Loss' },
  lblCounterpress: { ar: 'سلوك الضغط العكسي', en: 'Counterpressing Behavior' },
  lblOnWin: { ar: 'رد الفعل فور استعادة الكرة', en: 'Immediate Response on Ball Win' },
  lblForwardRuns: { ar: 'الانطلاقات الأمامية', en: 'Forward Runs' },
  lblTransSupport: { ar: 'المساندة والتأمين بالتحول', en: 'Transition Support & Cover' },
  lblTransDecision: { ar: 'اتخاذ القرار في التحول', en: 'Transition Decision-Making' },
  lblAdvantages: { ar: 'نقاط القوة والمزايا', en: 'Tactical Advantages' },
  lblVulnerabilities: { ar: 'الثغرات ونقاط الضعف', en: 'Vulnerabilities' },
  lblOpponentExploits: { ar: 'كيف يحاول الخصم استغلالها', en: 'Opponent Exploits' },
  lblSolutions: { ar: 'الحلول العملية', en: 'Practical Solutions' },
  lblWhenLeading: { ar: 'التعديل عند التقدم بالنتيجة', en: 'Adjustments When Leading' },
  lblWhenTrailing: { ar: 'التعديل عند التأخر بالنتيجة', en: 'Adjustments When Trailing' },
  lblVsStronger: { ar: 'التعديل ضد خصم أقوى', en: 'Adjustments vs Stronger Opponents' },
  lblCoachingPoints: { ar: 'نقاط التدريب الأساسية', en: 'Key Coaching Points' },
  lblMustUnderstand: { ar: 'ما يجب أن يفهمه اللاعبون', en: 'What Players Must Understand' },
  lblCaptainComms: { ar: 'ما يجب أن يوجّهه الكابتن', en: 'Captain Communication Cues' },
  lblCommonErrors: { ar: 'أخطاء تكتيكية شائعة', en: 'Common Tactical Errors' },
  lblCorrectiveInst: { ar: 'التعليمات التصحيحية', en: 'Corrective Instructions' },
  lblExercises: { ar: 'تمارين عملية قصيرة', en: 'Short Practical Exercises' },
  toastIdentityApplied: { ar: 'تم تفعيل الهوية التكتيكية على الملعب ✓', en: 'Tactical Identity applied to the live board ✓' },
  toastIdentityCleared: { ar: 'تمت العودة لوضع التشكيلة القياسي', en: 'Returned to standard formation mode' },
  langSwitchAr: { ar: 'العربية', en: 'AR' },
  langSwitchEn: { ar: 'EN', en: 'English' },
};

export function tCoach(key: keyof typeof COACH_UI_STRINGS, lang: TacticsLang): string {
  const entry = COACH_UI_STRINGS[key];
  return entry ? pickLoc(entry, lang) : String(key);
}
