/**
 * MAYDAN 6V6 — TACTICAL VOICE ENGINE (Web Speech API)
 * Pure text preprocessing, ⟦...⟧ emphasis parsing, <=160-char Chrome-safe chunking,
 * voice discovery/recommendation (NO localService filter), per-voice duration calibration,
 * synchronized sentence/word highlighting, and watchdog-protected utterance scheduling.
 *
 * Key Browser Audio Reliability Fixes:
 * 1) Never blocks playback if getVoices() returns [] or 0 Arabic voices; falls back directly
 *    to SpeechSynthesisUtterance with utterance.lang = 'ar-SA', volume = 1, rate = 0.95, pitch = 0.95
 *    while listening non-blockingly to `voiceschanged`.
 * 2) Fixes Chrome's cancel()+speak() race bug: only calls cancel() + 60ms delay when speechSynthesis
 *    is actually speaking/pending, and calls the first speak() synchronously inside the user gesture
 *    when idle so mobile/desktop browsers never block audio.
 * 3) Provides a direct instant test utterance («أهلاً بك في استوديو ميدان التكتيكي») with live status.
 */

export interface SpeechVoiceLike {
  name: string;
  lang: string;
  voiceURI?: string;
  localService?: boolean;
  default?: boolean;
}

export interface SpeechBoundaryEventLike {
  charIndex?: number;
  charLength?: number;
  name?: string;
}

export interface SpeechErrorEventLike {
  error?: string;
}

export interface SpeechUtteranceLike {
  text: string;
  lang: string;
  rate: number;
  pitch: number;
  volume: number;
  voice: SpeechVoiceLike | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: SpeechErrorEventLike) => void) | null;
  onboundary: ((ev: SpeechBoundaryEventLike) => void) | null;
}

export interface SpeechSynthesisLike {
  speaking?: boolean;
  pending?: boolean;
  paused?: boolean;
  getVoices(): ReadonlyArray<SpeechVoiceLike>;
  speak(utterance: SpeechUtteranceLike): void;
  cancel(): void;
  pause?(): void;
  resume?(): void;
  addEventListener?(type: string, listener: () => void): void;
  removeEventListener?(type: string, listener: () => void): void;
}

export interface TacticalVoiceSettings {
  voiceURI: string | null;
  /** User base speech rate [0.8 .. 1.2], default 0.95 */
  rate: number;
  /** User base speech pitch [0.8 .. 1.1], default 0.95 */
  pitch: number;
  /** Optional subtle Web Audio SFX toggle */
  sfxEnabled: boolean;
}

export interface SpeechSegment {
  index: number;
  sentenceIndex: number;
  displayText: string;
  spokenText: string;
  emphasized: boolean;
  pauseAfterMs: number;
  displayStart: number;
  displayEnd: number;
}

export interface SpeechHighlightState {
  fullDisplayText: string;
  activeSegmentIndex: number;
  activeSentenceIndex: number;
  displayStart: number;
  displayEnd: number;
  /** Word range inside fullDisplayText if engine fired boundary events, otherwise null */
  wordStart: number | null;
  wordEnd: number | null;
  emphasized: boolean;
}

export interface SpeechRunResult {
  completed: boolean;
  spoken: boolean;
  cancelled: boolean;
  timedOut: boolean;
  reason: 'ok' | 'cancelled' | 'unsupported' | 'no_arabic_voice' | 'error' | 'timeout' | 'empty';
  errorMessageAr?: string;
}

export interface SpeakFrameCallbacks {
  onStart?: () => void;
  onHighlight?: (state: SpeechHighlightState | null) => void;
  onComplete?: (result: SpeechRunResult) => void;
  onError?: (messageAr: string) => void;
}

export const VOICE_SETTINGS_STORAGE_KEY = 'maydan_tac_voice_settings_v1';
export const VOICE_CALIBRATION_STORAGE_KEY = 'maydan_tac_voice_calibration_v1';
export const MAX_SPEECH_CHUNK_CHARS = 160;
export const DEFAULT_SEC_PER_CHAR = 0.072;
export const CHROME_CANCEL_SPEAK_DELAY_MS = 60;

export const DEFAULT_VOICE_SETTINGS: TacticalVoiceSettings = {
  voiceURI: null,
  rate: 0.95,
  pitch: 0.95,
  sfxEnabled: true,
};

export const QUICK_VOICE_TEST_SENTENCE_AR = 'أهلاً بك في استوديو ميدان التكتيكي';

export const SAMPLE_ARABIC_TEST_SENTENCE =
  'في خطة 2-2-1 ضمن مباريات 6v6، يفتح CB زاوية التمرير لـ GK ثم ⟦يتحرك CM في المساحة الفارغة⟧ لصناعة الهجمة.';

export const NO_ARABIC_VOICE_GUIDE_AR = {
  title: 'لا يوجد صوت عربي مسجّل في قائمة المتصفح — يتم النطق تلقائياً بمحرك النظام (ar-SA)',
  subtitle: 'يعمل النطق التلقائي والشرح النصي المتزامن مباشرة، ويمكنك تثبيت أصوات عربية إضافية من إعدادات جهازك:',
  android: 'أندرويد: إعدادات ← خدمة Google لتحويل النص إلى كلام ← تثبيت بيانات الصوت العربي.',
  iphone: 'آيفون: إعدادات ← إمكانية الوصول ← المحتوى المنطوق ← الأصوات ← العربية.',
  qualityNote: 'ملاحظة: جودة ووضوح الصوت المبرمج تختلف حسب محرّك الصوت المثبّت في كل جهاز ومتصفح.',
};

const DIGIT_AR: Record<string, string> = {
  '0': 'صفر',
  '1': 'واحد',
  '2': 'اثنين',
  '3': 'ثلاثة',
  '4': 'أربعة',
  '5': 'خمسة',
  '6': 'ستة',
  '7': 'سبعة',
  '8': 'ثمانية',
  '9': 'تسعة',
};

const POSITION_SPOKEN_AR: Record<string, string> = {
  GK: 'حارس المرمى',
  CB: 'قلب الدفاع',
  RCB: 'قلب الدفاع الأيمن',
  LCB: 'قلب الدفاع الأيسر',
  LB: 'الظهير الأيسر',
  RB: 'الظهير الأيمن',
  LWB: 'الجناح الخلفي الأيسر',
  RWB: 'الجناح الخلفي الأيمن',
  CDM: 'لاعب الارتكاز الدفاعي',
  DM: 'لاعب الارتكاز',
  CM: 'لاعب الوسط',
  LM: 'الوسط الأيسر',
  RM: 'الوسط الأيمن',
  CAM: 'صانع اللعب',
  AM: 'الوسط الهجومي',
  LW: 'الجناح الأيسر',
  RW: 'الجناح الأيمن',
  ST: 'المهاجم الصريح',
  CF: 'رأس الحربة',
  DF: 'المدافع',
  MF: 'لاعب الوسط',
  FW: 'المهاجم',
};

const MALE_ARABIC_VOICE_HINTS = [
  'majed',
  'maged',
  'tarik',
  'tariq',
  'hamed',
  'hamid',
  'naayf',
  'naif',
  'omar',
  'bassel',
  'basel',
  'shakir',
  'hamdan',
  'fahed',
  'fahad',
  'khalid',
  'khaled',
  'male',
  'ذكر',
  'ماجد',
  'طارق',
  'حامد',
  'نايف',
];

export function clampVoiceRate(val: number): number {
  const n = Number.isFinite(val) ? val : DEFAULT_VOICE_SETTINGS.rate;
  return Number(Math.max(0.8, Math.min(1.2, n)).toFixed(2));
}

export function clampVoicePitch(val: number): number {
  const n = Number.isFinite(val) ? val : DEFAULT_VOICE_SETTINGS.pitch;
  return Number(Math.max(0.8, Math.min(1.1, n)).toFixed(2));
}

/**
 * Links timeline speed (0.5x, 1x, 1.5x) with user's configured rate and emphasis modifier,
 * strictly clamped to [0.75 .. 1.3].
 */
export function computeLinkedSpeechRate(
  userBaseRate: number,
  timelineSpeed = 1,
  emphasized = false
): number {
  const base = clampVoiceRate(userBaseRate);
  const spd = Number.isFinite(timelineSpeed) ? timelineSpeed : 1;
  const speedFactor = spd <= 1 ? 1 - (1 - spd) * 0.44 : 1 + (spd - 1) * 0.44;
  const emphFactor = emphasized ? 0.92 : 1;
  const combined = base * speedFactor * emphFactor;
  return Number(Math.max(0.75, Math.min(1.3, combined)).toFixed(2));
}

/**
 * Computes utterance pitch; emphasized ⟦...⟧ spans get a subtle pitch lift (+0.07).
 */
export function computeSegmentPitch(userBasePitch: number, emphasized = false): number {
  const base = clampVoicePitch(userBasePitch);
  const adjusted = emphasized ? base + 0.07 : base;
  return Number(Math.max(0.75, Math.min(1.25, adjusted)).toFixed(2));
}

/**
 * Removes ⟦...⟧ emphasis delimiters cleanly for UI display.
 */
export function stripEmphasisMarkup(rawText: string): string {
  if (!rawText) return '';
  return rawText.replace(/[⟦⟧]/g, '');
}

/**
 * Parses a raw script containing optional ⟦...⟧ emphasis spans into ordered display pieces.
 */
export function parseEmphasisSpans(
  rawText: string
): Array<{ text: string; emphasized: boolean }> {
  if (!rawText) return [];
  const spans: Array<{ text: string; emphasized: boolean }> = [];
  const regex = /⟦([^⟦⟧]+)⟧/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(rawText)) !== null) {
    if (match.index > lastIdx) {
      const before = rawText.slice(lastIdx, match.index);
      if (before) spans.push({ text: before, emphasized: false });
    }
    if (match[1]) {
      spans.push({ text: match[1], emphasized: true });
    }
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < rawText.length) {
    const rest = rawText.slice(lastIdx);
    if (rest) spans.push({ text: rest, emphasized: false });
  }

  return spans;
}

/**
 * Converts tactical formations, pitch sizes, Latin role codes, numbers, and punctuation
 * into natural spoken Arabic suitable for Web Speech API engines.
 */
export function normalizeTacticalArabicForSpeech(rawText: string): string {
  if (!rawText) return '';

  let out = rawText
    .replace(/[⟦⟧]/g, '')
    .replace(/[\u2066-\u2069\u200E\u200F]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, ' ')
    .replace(/[⚠️✓✅❌⚡🔥🎯🛡️⚔️🔄🚩🎥👑💡📐🧤🎬🔊🔇⚙️▶⏸]/g, ' ');

  out = out.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

  out = out.replace(/\b([1-5])-([1-5])-([1-5])(?:-([1-5]))?\b/g, (_, a, b, c, d) => {
    const parts = [a, b, c, d].filter(Boolean).map((n: string) => DIGIT_AR[n] || n);
    return parts.join('، ');
  });

  out = out
    .replace(/\b6\s*v\s*6\b/gi, 'ست ضد ست')
    .replace(/\b5\s*v\s*5\b/gi, 'خمس ضد خمس')
    .replace(/\b7\s*v\s*7\b/gi, 'سبع ضد سبع')
    .replace(/\b8\s*v\s*8\b/gi, 'ثمان ضد ثمان')
    .replace(/\b11\s*v\s*11\b/gi, 'أحد عشر ضد أحد عشر')
    .replace(/\b1\s*v\s*1\b/gi, 'واحد ضد واحد')
    .replace(/\b2\s*v\s*1\b/gi, 'اثنين ضد واحد')
    .replace(/\b3\s*v\s*2\b/gi, 'ثلاثة ضد اثنين')
    .replace(/\b1\s*ضد\s*1\b/g, 'واحد ضد واحد')
    .replace(/\b2\s*ضد\s*1\b/g, 'اثنين ضد واحد')
    .replace(/\b6\s*ضد\s*5\b/g, 'ستة ضد خمسة')
    .replace(/\b6\s*ضد\s*6\b/g, 'ست ضد ست');

  out = out.replace(
    /(?<![A-Za-z])(GK|RCB|LCB|CB|LWB|RWB|LB|RB|CDM|DM|CAM|CM|LM|RM|AM|LW|RW|ST|CF|DF|MF|FW)(?![A-Za-z])/g,
    (m) => POSITION_SPOKEN_AR[m] || m
  );

  out = out
    .replace(/\bPower\s*Play\b/gi, 'اللعب باللاعب السادس')
    .replace(/\bHigh\s*Press\b/gi, 'الضغط العالي')
    .replace(/\bPressing\s*Trap\b/gi, 'فخ الضغط')
    .replace(/\bSwitch\s*of\s*Play\b/gi, 'تحويل جهة اللعب');

  out = out
    .replace(/\b10\b/g, 'عشرة')
    .replace(/\b([1-9])\s*(ثوانٍ|ثواني|ثانية|لمسات|مرات|خيارات|لاعبين|خطوات|دقائق)/g, (_, d: string, unit: string) => {
      const w = DIGIT_AR[d] || d;
      return `${w} ${unit}`;
    });

  out = out
    .replace(/[•|→←↔⇄]/g, '، ')
    .replace(/\s*[—–]\s*/g, '، ')
    .replace(/\s*:\s*/g, '، ')
    .replace(/[()«»"]/g, ' ')
    .replace(/\s*([،؛.!؟])\s*/g, '$1 ')
    .replace(/(،\s*){2,}/g, '، ')
    .replace(/\s+/g, ' ')
    .trim();

  return out;
}

/**
 * Splits a string into chunks of at most `maxLen` (default 160) characters
 * to prevent Chrome's Web Speech API mid-utterance cutoff bug.
 */
export function splitTextIntoSpeechChunks(text: string, maxLen = MAX_SPEECH_CHUNK_CHARS): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const limit = Math.max(24, Math.floor(maxLen));
  if (clean.length <= limit) return [clean];

  const rawSentences = clean
    .split(/(?<=[.!؟؛])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];

  const pushPieces = (piece: string) => {
    if (piece.length <= limit) {
      chunks.push(piece);
      return;
    }

    const clauses = piece
      .split(/(?<=[،,])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (clauses.length > 1) {
      let current = '';
      for (const clause of clauses) {
        if (clause.length > limit) {
          if (current) {
            chunks.push(current.trim());
            current = '';
          }
          pushByWords(clause);
        } else if (!current) {
          current = clause;
        } else if (current.length + 1 + clause.length <= limit) {
          current += ` ${clause}`;
        } else {
          chunks.push(current.trim());
          current = clause;
        }
      }
      if (current) chunks.push(current.trim());
      return;
    }

    pushByWords(piece);
  };

  const pushByWords = (segment: string) => {
    const words = segment.split(/\s+/).filter(Boolean);
    let current = '';
    for (const w of words) {
      if (w.length > limit) {
        if (current) {
          chunks.push(current.trim());
          current = '';
        }
        for (let i = 0; i < w.length; i += limit) {
          chunks.push(w.slice(i, i + limit));
        }
      } else if (!current) {
        current = w;
      } else if (current.length + 1 + w.length <= limit) {
        current += ` ${w}`;
      } else {
        chunks.push(current.trim());
        current = w;
      }
    }
    if (current) chunks.push(current.trim());
  };

  for (const sentence of rawSentences) {
    pushPieces(sentence);
  }

  return chunks.filter(Boolean);
}

/**
 * Builds ordered, <=160-char speech segments with emphasis flags, inter-segment pause hints,
 * and exact display-string offsets for synchronized highlighting.
 */
export function buildSpeechSegments(
  rawText: string,
  maxChunkLen = MAX_SPEECH_CHUNK_CHARS,
  lang: 'ar' | 'en' = 'ar'
): SpeechSegment[] {
  const spans = parseEmphasisSpans(rawText);
  if (spans.length === 0) return [];

  const segments: SpeechSegment[] = [];
  let displayCursor = 0;
  let sentenceIndex = 0;

  for (let sIdx = 0; sIdx < spans.length; sIdx++) {
    const span = spans[sIdx];
    const displaySpan = span.text;
    const spanStart = displayCursor;
    displayCursor += displaySpan.length;

    const trimmedDisplay = displaySpan.trim();
    if (!trimmedDisplay) continue;

    const subParts = span.emphasized
      ? [trimmedDisplay]
      : trimmedDisplay
          .split(/(?<=[.!؟؛])\s+/)
          .map((p) => p.trim())
          .filter(Boolean);

    let searchFrom = 0;
    for (let pIdx = 0; pIdx < subParts.length; pIdx++) {
      const part = subParts[pIdx];
      const localPos = displaySpan.indexOf(part, searchFrom);
      const partStart = spanStart + (localPos >= 0 ? localPos : 0);
      if (localPos >= 0) searchFrom = localPos + part.length;

      const spokenNorm =
        lang === 'en'
          ? part.replace(/[⟦⟧]/g, '').replace(/\s+/g, ' ').trim()
          : normalizeTacticalArabicForSpeech(part);
      if (!spokenNorm) continue;

      const spokenChunks = splitTextIntoSpeechChunks(spokenNorm, maxChunkLen);
      const displayChunks =
        spokenChunks.length === 1
          ? [part]
          : splitTextIntoSpeechChunks(part, Math.max(40, Math.ceil(part.length / spokenChunks.length) + 12));

      for (let cIdx = 0; cIdx < spokenChunks.length; cIdx++) {
        const spokenText = spokenChunks[cIdx];
        const dispChunk = displayChunks[cIdx] || part;
        const relOffset = part.indexOf(dispChunk);
        const displayStart = partStart + (relOffset >= 0 ? relOffset : 0);
        const displayEnd = Math.min(partStart + part.length, displayStart + dispChunk.length);

        const endsSentence = /[.!؟؛]$/.test(part) && cIdx === spokenChunks.length - 1;
        const pauseAfterMs = span.emphasized
          ? 200
          : endsSentence
          ? 180
          : cIdx < spokenChunks.length - 1
          ? 70
          : 110;

        segments.push({
          index: segments.length,
          sentenceIndex,
          displayText: dispChunk,
          spokenText,
          emphasized: span.emphasized,
          pauseAfterMs,
          displayStart,
          displayEnd,
        });
      }

      if (/[.!؟؛]$/.test(part)) {
        sentenceIndex += 1;
      }
    }
  }

  return segments;
}

/**
 * Returns ALL voices whose language starts with "ar" (never excludes remote/network voices).
 */
export function listArabicVoices<T extends SpeechVoiceLike>(voices: ReadonlyArray<T>): T[] {
  if (!voices || voices.length === 0) return [];
  return voices.filter((v) => String(v.lang || '').toLowerCase().startsWith('ar'));
}

export function isMaleArabicVoiceName(name: string): boolean {
  const low = String(name || '').toLowerCase();
  return MALE_ARABIC_VOICE_HINTS.some((hint) => low.includes(hint));
}

/**
 * Selects the user's saved voice if present; otherwise recommends a male Arabic voice
 * (Majed, Maged, Tarik, Hamed, Naayf, etc.), otherwise the first available Arabic voice.
 */
export function pickRecommendedArabicVoice<T extends SpeechVoiceLike>(
  voices: ReadonlyArray<T>,
  preferredVoiceURI?: string | null
): T | null {
  const arabic = listArabicVoices(voices);
  if (arabic.length === 0) return null;

  if (preferredVoiceURI) {
    const exact = arabic.find(
      (v) => (v.voiceURI && v.voiceURI === preferredVoiceURI) || v.name === preferredVoiceURI
    );
    if (exact) return exact;
  }

  const maleVoice = arabic.find((v) => isMaleArabicVoiceName(v.name));
  if (maleVoice) return maleVoice;

  return arabic[0];
}

/**
 * Estimates frame speech duration in milliseconds using the voice's calibrated secPerChar.
 */
export function estimateFrameSpeechDurationMs(
  rawText: string,
  secPerChar = DEFAULT_SEC_PER_CHAR,
  effectiveRate = 0.95
): number {
  const segments = buildSpeechSegments(rawText);
  if (segments.length === 0) return 0;
  const safeSpc = Math.max(0.035, Math.min(0.16, Number.isFinite(secPerChar) ? secPerChar : DEFAULT_SEC_PER_CHAR));
  const safeRate = Math.max(0.75, Math.min(1.3, Number.isFinite(effectiveRate) ? effectiveRate : 0.95));

  let totalMs = 0;
  for (const seg of segments) {
    const rate = seg.emphasized ? Math.max(0.75, safeRate * 0.92) : safeRate;
    totalMs += (seg.spokenText.length * safeSpc * 1000) / rate;
    totalMs += seg.pauseAfterMs;
  }
  return Math.max(1200, Math.round(totalMs));
}

/**
 * Renders safe HTML for Arabic narration text (no raw ⟦⟧ delimiters) with optional
 * active-segment and word-level boundary highlighting.
 */
export function renderHighlightedArabicHtml(
  rawText: string,
  highlight: SpeechHighlightState | null,
  escapeFn: (s: string) => string
): string {
  const display = stripEmphasisMarkup(rawText);
  if (!display) return '';

  if (!highlight || highlight.fullDisplayText !== display) {
    const spans = parseEmphasisSpans(rawText);
    return spans
      .map((sp) =>
        sp.emphasized
          ? `<span class="tac-emph-phrase">${escapeFn(sp.text)}</span>`
          : escapeFn(sp.text)
      )
      .join('');
  }

  const segStart = Math.max(0, Math.min(display.length, highlight.displayStart));
  const segEnd = Math.max(segStart, Math.min(display.length, highlight.displayEnd));

  const before = display.slice(0, segStart);
  const active = display.slice(segStart, segEnd);
  const after = display.slice(segEnd);

  let activeHtml = escapeFn(active);
  if (
    highlight.wordStart !== null &&
    highlight.wordEnd !== null &&
    highlight.wordStart >= segStart &&
    highlight.wordEnd <= segEnd &&
    highlight.wordEnd > highlight.wordStart
  ) {
    const relStart = highlight.wordStart - segStart;
    const relEnd = highlight.wordEnd - segStart;
    activeHtml =
      escapeFn(active.slice(0, relStart)) +
      `<mark class="tac-speech-word">${escapeFn(active.slice(relStart, relEnd))}</mark>` +
      escapeFn(active.slice(relEnd));
  }

  const segClass = highlight.emphasized
    ? 'tac-speech-sentence is-emphasized'
    : 'tac-speech-sentence';

  return `${escapeFn(before)}<mark class="${segClass}">${activeHtml}</mark>${escapeFn(after)}`;
}

export interface TacticalSpeechSchedulerOptions {
  synth?: SpeechSynthesisLike | null;
  createUtterance?: (text: string) => SpeechUtteranceLike;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimer?: (id: ReturnType<typeof setTimeout>) => void;
  watchdogBaseMs?: number;
  cancelSpeakDelayMs?: number;
}

function defaultCreateUtterance(text: string): SpeechUtteranceLike {
  if (typeof SpeechSynthesisUtterance === 'undefined') {
    throw new Error('SpeechSynthesisUtterance unavailable');
  }
  return new SpeechSynthesisUtterance(text) as unknown as SpeechUtteranceLike;
}

export class TacticalSpeechScheduler {
  private readonly synth: SpeechSynthesisLike | null;
  private readonly createUtteranceFn: (text: string) => SpeechUtteranceLike;
  private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  private readonly nowFn: () => number;
  private readonly setTimerFn: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  private readonly clearTimerFn: (id: ReturnType<typeof setTimeout>) => void;
  private readonly watchdogBaseMs: number;
  private readonly cancelSpeakDelayMs: number;

  private settings: TacticalVoiceSettings;
  private calibration: Record<string, number>;
  private epoch = 0;
  private isSpeakingActive = false;
  private activeTimers = new Set<ReturnType<typeof setTimeout>>();
  private activeResolve: ((res: SpeechRunResult) => void) | null = null;
  private activeHighlightCb: ((state: SpeechHighlightState | null) => void) | null = null;
  private voiceListeners = new Set<() => void>();
  private voicesBound = false;

  constructor(options: TacticalSpeechSchedulerOptions = {}) {
    this.synth =
      options.synth !== undefined
        ? options.synth
        : typeof window !== 'undefined' && 'speechSynthesis' in window
          ? (window.speechSynthesis as unknown as SpeechSynthesisLike)
          : null;
    this.createUtteranceFn = options.createUtterance || defaultCreateUtterance;
    this.storage =
      options.storage !== undefined
        ? options.storage
        : typeof localStorage !== 'undefined'
          ? localStorage
          : null;
    this.nowFn = options.now || (() => Date.now());
    this.setTimerFn = options.setTimer || ((fn, ms) => setTimeout(fn, ms));
    this.clearTimerFn = options.clearTimer || ((id) => clearTimeout(id));
    this.watchdogBaseMs =
      typeof options.watchdogBaseMs === 'number' && options.watchdogBaseMs > 0
        ? options.watchdogBaseMs
        : 2800;
    this.cancelSpeakDelayMs =
      typeof options.cancelSpeakDelayMs === 'number' && options.cancelSpeakDelayMs >= 0
        ? options.cancelSpeakDelayMs
        : CHROME_CANCEL_SPEAK_DELAY_MS;

    this.settings = this.loadSettings();
    this.calibration = this.loadCalibration();
    this.bindVoicesChanged();
  }

  private bindVoicesChanged(): void {
    if (this.voicesBound || !this.synth) return;
    this.voicesBound = true;
    try {
      // Warm up getVoices() non-blockingly so Chrome/Android begins populating voices
      this.synth.getVoices();
      if (typeof this.synth.addEventListener === 'function') {
        this.synth.addEventListener('voiceschanged', () => {
          this.voiceListeners.forEach((fn) => {
            try {
              fn();
            } catch {
              // Isolate subscriber errors
            }
          });
        });
      }
    } catch {
      // Ignore legacy browser differences
    }
  }

  public onVoicesChanged(listener: () => void): () => void {
    this.voiceListeners.add(listener);
    return () => {
      this.voiceListeners.delete(listener);
    };
  }

  public isSupported(): boolean {
    return Boolean(this.synth);
  }

  public getArabicVoices(): SpeechVoiceLike[] {
    if (!this.synth) return [];
    try {
      return listArabicVoices(this.synth.getVoices() || []);
    } catch {
      return [];
    }
  }

  public getSelectedVoice(): SpeechVoiceLike | null {
    return pickRecommendedArabicVoice(this.getArabicVoices(), this.settings.voiceURI);
  }

  public getSettings(): TacticalVoiceSettings {
    return { ...this.settings };
  }

  public updateSettings(patch: Partial<TacticalVoiceSettings>): TacticalVoiceSettings {
    const next: TacticalVoiceSettings = {
      voiceURI: patch.voiceURI !== undefined ? patch.voiceURI : this.settings.voiceURI,
      rate: patch.rate !== undefined ? clampVoiceRate(patch.rate) : this.settings.rate,
      pitch: patch.pitch !== undefined ? clampVoicePitch(patch.pitch) : this.settings.pitch,
      sfxEnabled: patch.sfxEnabled !== undefined ? Boolean(patch.sfxEnabled) : this.settings.sfxEnabled,
    };
    this.settings = next;
    this.saveSettings();
    return this.getSettings();
  }

  public getVoiceSecPerChar(voice?: SpeechVoiceLike | null): number {
    const key = this.getCalibrationKey(voice ?? this.getSelectedVoice());
    const stored = key ? this.calibration[key] : undefined;
    if (typeof stored === 'number' && Number.isFinite(stored) && stored >= 0.035 && stored <= 0.16) {
      return stored;
    }
    return DEFAULT_SEC_PER_CHAR;
  }

  public estimateDurationMs(rawText: string, timelineSpeed = 1): number {
    const spc = this.getVoiceSecPerChar();
    const rate = computeLinkedSpeechRate(this.settings.rate, timelineSpeed, false);
    return estimateFrameSpeechDurationMs(rawText, spc, rate);
  }

  public isSpeaking(): boolean {
    return Boolean(this.isSpeakingActive || this.synth?.speaking || this.synth?.pending);
  }

  /**
   * Immediately cancels any active or queued Web Speech utterance so voices never overlap.
   */
  public cancel(): void {
    const wasBusy = this.isSpeaking();
    this.epoch += 1;
    this.isSpeakingActive = false;
    this.clearAllTimers();

    if (this.activeHighlightCb) {
      try {
        this.activeHighlightCb(null);
      } catch {
        // Ignore callback error
      }
      this.activeHighlightCb = null;
    }

    if (this.synth && wasBusy) {
      try {
        this.synth.cancel();
      } catch {
        // Ignore browser cancel error
      }
    }

    if (this.activeResolve) {
      const resolve = this.activeResolve;
      this.activeResolve = null;
      resolve({
        completed: false,
        spoken: false,
        cancelled: true,
        timedOut: false,
        reason: 'cancelled',
      });
    }
  }

  /**
   * Direct instant test utterance («أهلاً بك في استوديو ميدان التكتيكي») triggered from
   * the «🔊 اختبر الصوت الآن» button inside Voice Settings.
   */
  public speakQuickTest(callbacks?: SpeakFrameCallbacks): Promise<SpeechRunResult> {
    const voice = this.getSelectedVoice();
    return this.speakFrameInternal(QUICK_VOICE_TEST_SENTENCE_AR, 1, voice, callbacks);
  }

  /**
   * Tests a specific Arabic voice with the sample tactical sentence.
   */
  public speakSample(voiceURI?: string | null, callbacks?: SpeakFrameCallbacks): Promise<SpeechRunResult> {
    const prevUri = this.settings.voiceURI;
    const targetVoices = this.getArabicVoices();
    const overrideVoice = voiceURI
      ? targetVoices.find((v) => v.voiceURI === voiceURI || v.name === voiceURI) || null
      : null;

    if (overrideVoice) {
      return this.speakFrameInternal(SAMPLE_ARABIC_TEST_SENTENCE, 1, overrideVoice, callbacks);
    }
    return this.speakFrameInternal(
      SAMPLE_ARABIC_TEST_SENTENCE,
      1,
      pickRecommendedArabicVoice(targetVoices, prevUri),
      callbacks
    );
  }

  /**
   * Speaks a tactical frame narration cleanly:
   * - Never blocks when getVoices() is empty (falls back to utterance.lang = 'ar-SA')
   * - Avoids Chrome's cancel()+speak() race by only calling cancel() + 60ms delay if already speaking,
   *   and calling speak() synchronously in the click event when idle
   * - Splits into <=160-char segments honoring ⟦...⟧ emphasis and inter-segment pauses
   * - Protects every segment with a watchdog timeout so playback never hangs
   */
  public getEnglishVoice(): SpeechVoiceLike | null {
    if (!this.synth) return null;
    let all: SpeechVoiceLike[] = [];
    try {
      all = Array.from(this.synth.getVoices() || []);
    } catch {
      return null;
    }
    const enVoices = all.filter((v) => String(v.lang || '').toLowerCase().startsWith('en'));
    if (enVoices.length === 0) return null;
    return (
      enVoices.find((v) => /en-gb|en-us/i.test(v.lang || '') && v.localService) ||
      enVoices.find((v) => /en-gb|en-us/i.test(v.lang || '')) ||
      enVoices[0]
    );
  }

  public speakFrame(
    rawText: string,
    timelineSpeed = 1,
    callbacks?: SpeakFrameCallbacks,
    lang: 'ar' | 'en' = 'ar'
  ): Promise<SpeechRunResult> {
    const voice = lang === 'en' ? this.getEnglishVoice() : this.getSelectedVoice();
    return this.speakFrameInternal(rawText, timelineSpeed, voice, callbacks, lang);
  }

  private speakFrameInternal(
    rawText: string,
    timelineSpeed: number,
    initialVoice: SpeechVoiceLike | null,
    callbacks?: SpeakFrameCallbacks,
    lang: 'ar' | 'en' = 'ar'
  ): Promise<SpeechRunResult> {
    const wasSpeakingBefore = Boolean(
      this.isSpeakingActive || this.synth?.speaking || this.synth?.pending
    );

    // Abort previous run state cleanly; only call synth.cancel() if it was genuinely speaking/pending
    this.epoch += 1;
    this.isSpeakingActive = false;
    this.clearAllTimers();
    if (this.activeHighlightCb) {
      try {
        this.activeHighlightCb(null);
      } catch {
        // Ignore
      }
      this.activeHighlightCb = null;
    }
    if (this.activeResolve) {
      const prevResolve = this.activeResolve;
      this.activeResolve = null;
      prevResolve({
        completed: false,
        spoken: false,
        cancelled: true,
        timedOut: false,
        reason: 'cancelled',
      });
    }
    if (wasSpeakingBefore && this.synth) {
      try {
        this.synth.cancel();
      } catch {
        // Ignore
      }
    }

    const fullDisplayText = stripEmphasisMarkup(rawText);
    const segments = buildSpeechSegments(rawText, MAX_SPEECH_CHUNK_CHARS, lang);
    if (!fullDisplayText.trim() || segments.length === 0) {
      const res: SpeechRunResult = {
        completed: true,
        spoken: false,
        cancelled: false,
        timedOut: false,
        reason: 'empty',
      };
      callbacks?.onComplete?.(res);
      return Promise.resolve(res);
    }

    if (!this.synth) {
      const msg = 'متصفحك لا يدعم النطق الصوتي — الشرح النصي يعمل بالكامل.';
      callbacks?.onError?.(msg);
      const res: SpeechRunResult = {
        completed: true,
        spoken: false,
        cancelled: false,
        timedOut: false,
        reason: 'unsupported',
        errorMessageAr: msg,
      };
      callbacks?.onComplete?.(res);
      return Promise.resolve(res);
    }

    const runEpoch = this.epoch;
    this.isSpeakingActive = true;
    this.activeHighlightCb = callbacks?.onHighlight || null;

    return new Promise<SpeechRunResult>((resolve) => {
      this.activeResolve = resolve;
      let anySpoken = false;
      let anyTimedOut = false;
      let startNotified = false;

      const finish = (res: SpeechRunResult) => {
        if (runEpoch !== this.epoch) return;
        this.isSpeakingActive = false;
        this.clearAllTimers();
        this.activeResolve = null;
        if (this.activeHighlightCb) {
          try {
            this.activeHighlightCb(null);
          } catch {
            // Ignore
          }
          this.activeHighlightCb = null;
        }
        callbacks?.onComplete?.(res);
        resolve(res);
      };

      const runSegment = (idx: number) => {
        if (runEpoch !== this.epoch) return;
        if (idx >= segments.length) {
          finish({
            completed: true,
            spoken: anySpoken,
            cancelled: false,
            timedOut: anyTimedOut,
            reason: anyTimedOut && !anySpoken ? 'timeout' : 'ok',
          });
          return;
        }

        const seg = segments[idx];
        // Re-check latest voice in case voiceschanged fired non-blockingly while running
        const activeVoice = initialVoice || (lang === 'en' ? this.getEnglishVoice() : this.getSelectedVoice());
        const segRate = computeLinkedSpeechRate(this.settings.rate, timelineSpeed, seg.emphasized);
        const segPitch = computeSegmentPitch(this.settings.pitch, seg.emphasized);

        callbacks?.onHighlight?.({
          fullDisplayText,
          activeSegmentIndex: seg.index,
          activeSentenceIndex: seg.sentenceIndex,
          displayStart: seg.displayStart,
          displayEnd: seg.displayEnd,
          wordStart: null,
          wordEnd: null,
          emphasized: seg.emphasized,
        });

        let utter: SpeechUtteranceLike;
        try {
          utter = this.createUtteranceFn(seg.spokenText);
        } catch {
          const msg = 'تعذّر بدء محرك النطق — تم الاكتفاء بالشرح النصي.';
          callbacks?.onError?.(msg);
          finish({
            completed: true,
            spoken: anySpoken,
            cancelled: false,
            timedOut: false,
            reason: 'error',
            errorMessageAr: msg,
          });
          return;
        }

        // Always set lang ('ar-SA' or 'en-US'), volume = 1, rate, pitch even if activeVoice is null
        // so the OS default TTS engine speaks directly when getVoices() is empty.
        utter.lang = activeVoice?.lang || (lang === 'en' ? 'en-US' : 'ar-SA');
        if (activeVoice) {
          utter.voice = activeVoice;
        }
        utter.rate = segRate;
        utter.pitch = segPitch;
        utter.volume = 1;

        let settled = false;
        let startedAt = this.nowFn();
        let watchdogId: ReturnType<typeof setTimeout> | null = null;

        const clearWatchdog = () => {
          if (watchdogId !== null) {
            this.clearTrackedTimer(watchdogId);
            watchdogId = null;
          }
        };

        const advanceAfterGap = () => {
          if (runEpoch !== this.epoch) return;
          if (idx + 1 >= segments.length) {
            runSegment(idx + 1);
            return;
          }
          const gapMs = Math.max(0, seg.pauseAfterMs);
          if (gapMs === 0) {
            runSegment(idx + 1);
          } else {
            this.trackTimer(() => runSegment(idx + 1), gapMs);
          }
        };

        utter.onstart = () => {
          if (runEpoch !== this.epoch || settled) return;
          startedAt = this.nowFn();
          if (!startNotified) {
            startNotified = true;
            callbacks?.onStart?.();
          }
        };

        utter.onboundary = (ev: SpeechBoundaryEventLike) => {
          if (runEpoch !== this.epoch || settled) return;
          if (typeof ev?.charIndex !== 'number' || ev.charIndex < 0) return;

          const spokenLen = Math.max(1, seg.spokenText.length);
          const dispLen = Math.max(1, seg.displayEnd - seg.displayStart);
          const ratio = Math.min(1, ev.charIndex / spokenLen);
          const approxPos = Math.floor(ratio * dispLen);
          const displaySlice = fullDisplayText.slice(seg.displayStart, seg.displayEnd);

          let wStart = approxPos;
          while (wStart > 0 && !/\s/.test(displaySlice[wStart - 1])) wStart -= 1;
          let wEnd = approxPos;
          while (wEnd < displaySlice.length && !/\s/.test(displaySlice[wEnd])) wEnd += 1;
          if (wEnd <= wStart) {
            const lenHint = typeof ev.charLength === 'number' && ev.charLength > 0 ? ev.charLength : 4;
            wEnd = Math.min(displaySlice.length, wStart + lenHint);
          }

          callbacks?.onHighlight?.({
            fullDisplayText,
            activeSegmentIndex: seg.index,
            activeSentenceIndex: seg.sentenceIndex,
            displayStart: seg.displayStart,
            displayEnd: seg.displayEnd,
            wordStart: seg.displayStart + wStart,
            wordEnd: seg.displayStart + wEnd,
            emphasized: seg.emphasized,
          });
        };

        utter.onend = () => {
          if (runEpoch !== this.epoch || settled) return;
          settled = true;
          clearWatchdog();
          anySpoken = true;

          const elapsedMs = Math.max(0, this.nowFn() - startedAt);
          if (seg.spokenText.length >= 12 && elapsedMs >= 350 && elapsedMs <= 25000) {
            const normalizedSecPerChar = (elapsedMs / 1000) * segRate / seg.spokenText.length;
            this.recordCalibration(activeVoice, normalizedSecPerChar);
          }

          advanceAfterGap();
        };

        utter.onerror = (ev: SpeechErrorEventLike) => {
          if (runEpoch !== this.epoch || settled) return;
          settled = true;
          clearWatchdog();
          const code = String(ev?.error || '').toLowerCase();
          if (code === 'canceled' || code === 'interrupted') {
            return;
          }
          const msg = 'تعذّر إكمال النطق الصوتي — يستمر الشرح النصي المتزامن تلقائياً.';
          callbacks?.onError?.(msg);
          finish({
            completed: true,
            spoken: anySpoken,
            cancelled: false,
            timedOut: false,
            reason: 'error',
            errorMessageAr: msg,
          });
        };

        const spc = this.getVoiceSecPerChar(activeVoice);
        const estMs = Math.round((seg.spokenText.length * spc * 1000) / Math.max(0.75, segRate));
        const watchdogMs = Math.max(this.watchdogBaseMs, Math.round(estMs * 2.2) + this.watchdogBaseMs);

        watchdogId = this.trackTimer(() => {
          if (runEpoch !== this.epoch || settled) return;
          settled = true;
          anyTimedOut = true;
          try {
            this.synth?.cancel();
          } catch {
            // Ignore cancel failure
          }
          advanceAfterGap();
        }, watchdogMs);

        try {
          if (this.synth?.paused && typeof this.synth.resume === 'function') {
            this.synth.resume();
          }
          this.synth!.speak(utter);
          if (!startNotified) {
            startNotified = true;
            callbacks?.onStart?.();
          }
        } catch {
          if (!settled) {
            settled = true;
            clearWatchdog();
            const msg = 'تعذّر تشغيل الصوت في المتصفح — الشرح النصي معروض بالكامل.';
            callbacks?.onError?.(msg);
            finish({
              completed: true,
              spoken: anySpoken,
              cancelled: false,
              timedOut: false,
              reason: 'error',
              errorMessageAr: msg,
            });
          }
        }
      };

      // Chrome Bug Fix: If speechSynthesis was speaking right before this call, wait 60ms after cancel()
      // before calling speak(); otherwise call runSegment(0) synchronously inside the user gesture!
      if (wasSpeakingBefore && this.cancelSpeakDelayMs > 0) {
        this.trackTimer(() => runSegment(0), this.cancelSpeakDelayMs);
      } else {
        runSegment(0);
      }
    });
  }

  private trackTimer(fn: () => void, ms: number): ReturnType<typeof setTimeout> {
    const id = this.setTimerFn(() => {
      this.activeTimers.delete(id);
      fn();
    }, ms);
    this.activeTimers.add(id);
    return id;
  }

  private clearTrackedTimer(id: ReturnType<typeof setTimeout>): void {
    this.activeTimers.delete(id);
    this.clearTimerFn(id);
  }

  private clearAllTimers(): void {
    for (const id of this.activeTimers) {
      this.clearTimerFn(id);
    }
    this.activeTimers.clear();
  }

  private getCalibrationKey(voice: SpeechVoiceLike | null): string | null {
    if (!voice) return 'default-ar-SA';
    const raw = (voice.voiceURI || voice.name || '').trim();
    return raw ? raw.slice(0, 120) : 'default-ar-SA';
  }

  private recordCalibration(voice: SpeechVoiceLike | null, measuredSecPerChar: number): void {
    const key = this.getCalibrationKey(voice);
    if (!key) return;
    const clamped = Math.max(0.035, Math.min(0.16, measuredSecPerChar));
    const prev = this.calibration[key];
    const next =
      typeof prev === 'number' && Number.isFinite(prev)
        ? Number((prev * 0.65 + clamped * 0.35).toFixed(4))
        : Number(clamped.toFixed(4));
    this.calibration[key] = next;
    this.saveCalibration();
  }

  private loadSettings(): TacticalVoiceSettings {
    try {
      const raw = this.storage?.getItem(VOICE_SETTINGS_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_VOICE_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<TacticalVoiceSettings>;
      return {
        voiceURI: typeof parsed.voiceURI === 'string' && parsed.voiceURI.trim() ? parsed.voiceURI : null,
        rate: clampVoiceRate(Number(parsed.rate)),
        pitch: clampVoicePitch(Number(parsed.pitch)),
        sfxEnabled: parsed.sfxEnabled !== false,
      };
    } catch {
      return { ...DEFAULT_VOICE_SETTINGS };
    }
  }

  private saveSettings(): void {
    try {
      this.storage?.setItem(VOICE_SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage quota errors
    }
  }

  private loadCalibration(): Record<string, number> {
    try {
      const raw = this.storage?.getItem(VOICE_CALIBRATION_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const out: Record<string, number> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0.035 && v <= 0.16) {
          out[k] = v;
        }
      }
      return out;
    } catch {
      return {};
    }
  }

  private saveCalibration(): void {
    try {
      this.storage?.setItem(VOICE_CALIBRATION_STORAGE_KEY, JSON.stringify(this.calibration));
    } catch {
      // Ignore storage quota errors
    }
  }
}
