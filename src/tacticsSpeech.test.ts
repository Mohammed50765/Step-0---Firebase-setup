import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHROME_CANCEL_SPEAK_DELAY_MS,
  DEFAULT_SEC_PER_CHAR,
  DEFAULT_VOICE_SETTINGS,
  MAX_SPEECH_CHUNK_CHARS,
  QUICK_VOICE_TEST_SENTENCE_AR,
  VOICE_CALIBRATION_STORAGE_KEY,
  VOICE_SETTINGS_STORAGE_KEY,
  TacticalSpeechScheduler,
  buildSpeechSegments,
  clampVoicePitch,
  clampVoiceRate,
  computeLinkedSpeechRate,
  computeSegmentPitch,
  estimateFrameSpeechDurationMs,
  isMaleArabicVoiceName,
  listArabicVoices,
  normalizeTacticalArabicForSpeech,
  parseEmphasisSpans,
  pickRecommendedArabicVoice,
  renderHighlightedArabicHtml,
  splitTextIntoSpeechChunks,
  stripEmphasisMarkup,
  type SpeechHighlightState,
  type SpeechSynthesisLike,
  type SpeechUtteranceLike,
  type SpeechVoiceLike,
} from './tacticsSpeech';
import {
  ROLE_10_SCENARIO_ID,
  TACTICS_VOICE_CANDIDATES,
  TACTICS_VOICE_MANIFEST,
  getScenarioRecordedVoiceCandidates,
  getScenarioRecordedVoiceUrl,
} from './tacticsVoiceManifest';
import {
  ROLE_10_SCENARIO,
  TACTICAL_SCENARIOS_10,
  getScenarioById,
} from './tacticsData';
import { formatFormationHtml, isolateLtrTokens } from './tacticsLayout';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
}

function makeFakeUtterance(text: string): SpeechUtteranceLike {
  return {
    text,
    lang: 'ar-SA',
    rate: 1,
    pitch: 1,
    volume: 1,
    voice: null,
    onstart: null,
    onend: null,
    onerror: null,
    onboundary: null,
  };
}

function createFakeSynth(voices: SpeechVoiceLike[]) {
  const spoken: SpeechUtteranceLike[] = [];
  let cancelCount = 0;
  let speakingState = false;
  const synth: SpeechSynthesisLike = {
    get speaking() {
      return speakingState;
    },
    getVoices: () => voices,
    speak: (u) => {
      speakingState = true;
      spoken.push(u);
    },
    cancel: () => {
      speakingState = false;
      cancelCount += 1;
    },
  };
  return {
    synth,
    spoken,
    getCancelCount: () => cancelCount,
    setSpeaking: (val: boolean) => {
      speakingState = val;
    },
  };
}

test('normalizeTacticalArabicForSpeech converts formations, match sizes, roles, numbers, and strips emphasis markers', () => {
  const input = 'في خطة 2-2-1 ضمن 6v6، يمرر GK إلى CB ثم ⟦يتحرك CM و ST بسرعة 3 ثوانٍ⟧ برقم 10!';
  const normalized = normalizeTacticalArabicForSpeech(input);

  assert.ok(normalized.includes('اثنين، اثنين، واحد'), `formation missing in: ${normalized}`);
  assert.ok(normalized.includes('ست ضد ست'), `6v6 missing in: ${normalized}`);
  assert.ok(normalized.includes('حارس المرمى'), `GK missing in: ${normalized}`);
  assert.ok(normalized.includes('قلب الدفاع'), `CB missing in: ${normalized}`);
  assert.ok(normalized.includes('لاعب الوسط'), `CM missing in: ${normalized}`);
  assert.ok(normalized.includes('المهاجم الصريح'), `ST missing in: ${normalized}`);
  assert.ok(normalized.includes('ثلاثة ثوانٍ'), `3 seconds missing in: ${normalized}`);
  assert.ok(normalized.includes('عشرة'), `10 missing in: ${normalized}`);
  assert.equal(/[⟦⟧]/.test(normalized), false, 'raw emphasis markers must not remain');
});

test('parseEmphasisSpans, stripEmphasisMarkup, renderHighlightedArabicHtml, and tacticsLayout hide raw ⟦⟧ brackets', () => {
  const raw = 'افتح زاوية التمرير ⟦وانتظر حركة الوسط⟧ قبل التمرير.';
  const spans = parseEmphasisSpans(raw);
  assert.equal(spans.length, 3);
  assert.equal(spans[0].emphasized, false);
  assert.equal(spans[1].emphasized, true);
  assert.equal(spans[1].text, 'وانتظر حركة الوسط');
  assert.equal(spans[2].emphasized, false);

  const stripped = stripEmphasisMarkup(raw);
  assert.equal(stripped.includes('⟦'), false);
  assert.equal(stripped.includes('⟧'), false);

  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const idleHtml = renderHighlightedArabicHtml(raw, null, esc);
  assert.ok(idleHtml.includes('<span class="tac-emph-phrase">وانتظر حركة الوسط</span>'));
  assert.equal(/[⟦⟧]/.test(idleHtml), false);

  const segStart = stripped.indexOf('وانتظر حركة الوسط');
  const segEnd = segStart + 'وانتظر حركة الوسط'.length;
  const wordStart = stripped.indexOf('حركة');
  const wordEnd = wordStart + 'حركة'.length;
  const activeHtml = renderHighlightedArabicHtml(
    raw,
    {
      fullDisplayText: stripped,
      activeSegmentIndex: 1,
      activeSentenceIndex: 0,
      displayStart: segStart,
      displayEnd: segEnd,
      wordStart,
      wordEnd,
      emphasized: true,
    },
    esc
  );
  assert.ok(activeHtml.includes('<mark class="tac-speech-sentence is-emphasized">'));
  assert.ok(activeHtml.includes('<mark class="tac-speech-word">حركة</mark>'));
  assert.equal(/[⟦⟧]/.test(activeHtml), false);

  assert.equal(/[⟦⟧]/.test(isolateLtrTokens('خطة 2-2-1 ⟦دفاع متماسك⟧')), false);
  const formatted = formatFormationHtml('خطة 2-2-1 ⟦دفاع متماسك⟧');
  assert.ok(formatted.includes('class="tac-emph-phrase"'));
  assert.equal(/[⟦⟧]/.test(formatted), false);
});

test('splitTextIntoSpeechChunks strictly keeps every chunk <= 160 characters', () => {
  const longText =
    'في التنظيم الدفاعي داخل ملاعب السداسي يجب أن يغلق قلبا الدفاع عمق الملعب تماماً مع ترحيل مستمر للوسط نحو جهة الكرة، وعدم الاندفاع الفردي العشوائي خلف المهاجم لأن ذلك يفتح ممر التمرير المباشر نحو المرمى، بينما يبقى الحارس متقدماً خطوتين لقراءة الكرات البينية الطويلة والتواصل الصوتي المستمر مع زملائه طوال الهجمة.';
  const chunks = splitTextIntoSpeechChunks(longText, MAX_SPEECH_CHUNK_CHARS);
  assert.ok(chunks.length >= 2, 'long script should be split into multiple chunks');
  for (const ch of chunks) {
    assert.ok(ch.length > 0 && ch.length <= MAX_SPEECH_CHUNK_CHARS, `chunk exceeded 160 chars: ${ch.length}`);
  }
});

test('listArabicVoices includes network Arabic voices (localService: false) and pickRecommendedArabicVoice prioritizes male voices', () => {
  const voices: SpeechVoiceLike[] = [
    { name: 'Google US English', lang: 'en-US', voiceURI: 'en-us', localService: false },
    { name: 'Laila', lang: 'ar-SA', voiceURI: 'ar-laila', localService: true },
    { name: 'Google العربية (Hamed)', lang: 'ar-SA', voiceURI: 'ar-hamed-net', localService: false },
    { name: 'Maged', lang: 'ar-EG', voiceURI: 'ar-maged', localService: true },
    { name: 'French', lang: 'fr-FR', voiceURI: 'fr-fr', localService: true },
  ];

  const arabic = listArabicVoices(voices);
  assert.equal(arabic.length, 3);
  assert.ok(arabic.some((v) => v.voiceURI === 'ar-hamed-net' && v.localService === false));

  const recommended = pickRecommendedArabicVoice(voices);
  assert.equal(recommended?.voiceURI, 'ar-hamed-net');
  assert.equal(isMaleArabicVoiceName('Majed'), true);
  assert.equal(isMaleArabicVoiceName('Tarik'), true);
  assert.equal(isMaleArabicVoiceName('Naayf'), true);

  const savedChoice = pickRecommendedArabicVoice(voices, 'ar-laila');
  assert.equal(savedChoice?.voiceURI, 'ar-laila');

  const onlyFemale: SpeechVoiceLike[] = [
    { name: 'Salma', lang: 'ar-EG', voiceURI: 'ar-salma', localService: false },
    { name: 'Zariyah', lang: 'ar-SA', voiceURI: 'ar-zariyah', localService: true },
  ];
  assert.equal(pickRecommendedArabicVoice(onlyFemale)?.voiceURI, 'ar-salma');

  assert.equal(pickRecommendedArabicVoice([voices[0]]), null);
});

test('computeLinkedSpeechRate stays clamped [0.75..1.3] and emphasis slows rate + raises pitch', () => {
  assert.equal(clampVoiceRate(0.5), 0.8);
  assert.equal(clampVoiceRate(1.8), 1.2);
  assert.equal(clampVoicePitch(0.5), 0.8);
  assert.equal(clampVoicePitch(1.5), 1.1);

  for (const base of [0.8, 0.95, 1.2]) {
    for (const spd of [0.5, 1, 1.5]) {
      const normalRate = computeLinkedSpeechRate(base, spd, false);
      const emphRate = computeLinkedSpeechRate(base, spd, true);
      assert.ok(normalRate >= 0.75 && normalRate <= 1.3, `normalRate out of range: ${normalRate}`);
      assert.ok(emphRate >= 0.75 && emphRate <= 1.3, `emphRate out of range: ${emphRate}`);
      assert.ok(emphRate <= normalRate, 'emphasized rate should not exceed normal rate');
    }
  }

  const normalPitch = computeSegmentPitch(0.95, false);
  const emphPitch = computeSegmentPitch(0.95, true);
  assert.ok(emphPitch > normalPitch, 'emphasized pitch should be higher');
});

test('TacticalSpeechScheduler runs sequential segments, highlights words on boundary, and calibrates secPerChar in storage', async () => {
  const storage = new MemoryStorage();
  const voices: SpeechVoiceLike[] = [
    { name: 'Majed', lang: 'ar-SA', voiceURI: 'majed-ar', localService: true },
  ];
  const fake = createFakeSynth(voices);
  let clock = 1000;

  const scheduler = new TacticalSpeechScheduler({
    synth: fake.synth,
    createUtterance: makeFakeUtterance,
    storage,
    now: () => clock,
    setTimer: (fn, ms) => setTimeout(fn, ms < 500 ? Math.min(ms, 5) : ms),
    clearTimer: (id) => clearTimeout(id),
    watchdogBaseMs: 500,
    cancelSpeakDelayMs: 5,
  });

  const highlights: Array<SpeechHighlightState | null> = [];
  const raw = 'افتح زاوية التمرير بسرعة ⟦ثم مرر إلى صانع اللعب خلف الضغط⟧.';

  const promise = scheduler.speakFrame(raw, 1, {
    onHighlight: (h) => highlights.push(h),
  });

  // When idle, Segment 0 is spoken synchronously inside the gesture without calling cancel() first!
  assert.equal(fake.getCancelCount(), 0, 'must not call cancel() before first speak() when idle');
  assert.equal(fake.spoken.length, 1);
  const u0 = fake.spoken[0];
  assert.equal(u0.voice?.voiceURI, 'majed-ar');
  u0.onstart?.();
  u0.onboundary?.({ charIndex: 6, charLength: 5 });
  clock += 1800;
  u0.onend?.();

  await new Promise((r) => setTimeout(r, 20));
  assert.equal(fake.spoken.length, 2);
  const u1 = fake.spoken[1];
  assert.ok(u1.pitch > u0.pitch, 'emphasized second segment should have higher pitch');
  assert.ok(u1.rate < u0.rate, 'emphasized second segment should have slower rate');
  u1.onstart?.();
  clock += 2200;
  u1.onend?.();

  const res = await promise;
  assert.equal(res.completed, true);
  assert.equal(res.spoken, true);
  assert.equal(res.reason, 'ok');

  assert.ok(
    highlights.some((h) => h !== null && h.wordStart !== null && h.wordEnd !== null && h.wordEnd > h.wordStart),
    'expected at least one word-level highlight from onboundary'
  );

  const calRaw = storage.getItem(VOICE_CALIBRATION_STORAGE_KEY);
  assert.ok(calRaw && calRaw.includes('majed-ar'), 'expected per-voice calibration saved in storage');
  assert.notEqual(scheduler.getVoiceSecPerChar(), DEFAULT_SEC_PER_CHAR);
  assert.ok(scheduler.estimateDurationMs(raw, 1) >= 1200);
});

test('TacticalSpeechScheduler waits 60ms after cancel() before speak() when interrupting active speech, recovers from onerror, and protects via watchdog', async () => {
  const storage = new MemoryStorage();
  const voices: SpeechVoiceLike[] = [
    { name: 'Tarik', lang: 'ar-SA', voiceURI: 'tarik-ar', localService: false },
  ];
  const fake = createFakeSynth(voices);

  const scheduler = new TacticalSpeechScheduler({
    synth: fake.synth,
    createUtterance: makeFakeUtterance,
    storage,
    watchdogBaseMs: 40,
    cancelSpeakDelayMs: 25,
  });

  assert.equal(CHROME_CANCEL_SPEAK_DELAY_MS, 60);

  // 1) First utterance while idle speaks synchronously
  const run1 = scheduler.speakFrame('الجملة الأولى في الخطة التكتيكية.', 1);
  assert.equal(fake.spoken.length, 1);

  // 2) Interrupting active speech calls cancel() and waits cancelSpeakDelayMs before calling speak()
  const run2 = scheduler.speakFrame('الجملة الثانية المقاطعة.', 1);
  const res1 = await run1;
  assert.equal(res1.cancelled, true);
  // Immediately after interrupting, speak() has NOT been called yet (waiting 25ms after cancel)
  assert.equal(fake.spoken.length, 1);
  await new Promise((r) => setTimeout(r, 35));
  assert.equal(fake.spoken.length, 2);
  scheduler.cancel();
  await run2;

  // 3) onerror never hangs and emits Arabic error message
  let errText = '';
  const run3 = scheduler.speakFrame('جملة تختبر معالجة الخطأ.', 1, {
    onError: (msg) => {
      errText = msg;
    },
  });
  const uErr = fake.spoken[fake.spoken.length - 1];
  uErr.onerror?.({ error: 'synthesis-failed' });
  const res3 = await run3;
  assert.equal(res3.completed, true);
  assert.equal(res3.reason, 'error');
  assert.ok(errText.length > 5);

  // 4) Watchdog rescues missing onend
  const watchdogScheduler = new TacticalSpeechScheduler({
    synth: createFakeSynth(voices).synth,
    createUtterance: makeFakeUtterance,
    storage,
    setTimer: (fn) => setTimeout(fn, 15),
    clearTimer: (id) => clearTimeout(id),
    watchdogBaseMs: 20,
  });
  const res4 = await watchdogScheduler.speakFrame('اختبار مهلة الحماية.', 1);
  assert.equal(res4.completed, true);
  assert.equal(res4.timedOut, true);
  assert.equal(res4.reason, 'timeout');

  // 5) Settings persistence & defaults (rate 0.95, pitch 0.95)
  assert.equal(DEFAULT_VOICE_SETTINGS.rate, 0.95);
  assert.equal(DEFAULT_VOICE_SETTINGS.pitch, 0.95);
  scheduler.updateSettings({ voiceURI: 'tarik-ar', rate: 1.05, pitch: 0.98, sfxEnabled: false });
  assert.ok(storage.getItem(VOICE_SETTINGS_STORAGE_KEY));
  const reloaded = new TacticalSpeechScheduler({
    synth: fake.synth,
    createUtterance: makeFakeUtterance,
    storage,
  });
  assert.deepEqual(reloaded.getSettings(), {
    voiceURI: 'tarik-ar',
    rate: 1.05,
    pitch: 0.98,
    sfxEnabled: false,
  });
});

test('TacticalSpeechScheduler NEVER blocks playback when getVoices() is empty or has 0 Arabic voices (speaks with lang="ar-SA", rate=0.95, pitch=0.95, volume=1)', async () => {
  const fake = createFakeSynth([]); // Empty getVoices() on initial load!
  const scheduler = new TacticalSpeechScheduler({
    synth: fake.synth,
    createUtterance: makeFakeUtterance,
    storage: new MemoryStorage(),
  });

  let started = false;
  const run = scheduler.speakQuickTest({
    onStart: () => {
      started = true;
    },
  });

  // Must speak immediately without blocking!
  assert.equal(fake.spoken.length, 1);
  const utter = fake.spoken[0];
  assert.equal(utter.lang, 'ar-SA');
  assert.equal(utter.volume, 1);
  assert.equal(utter.rate, 0.95);
  assert.equal(utter.pitch, 0.95);
  assert.ok(utter.text.includes('أهلاً بك في استوديو ميدان التكتيكي'));
  assert.equal(QUICK_VOICE_TEST_SENTENCE_AR, 'أهلاً بك في استوديو ميدان التكتيكي');
  assert.equal(started, true);

  utter.onend?.();
  const res = await run;
  assert.equal(res.completed, true);
  assert.equal(res.spoken, true);
  assert.equal(res.reason, 'ok');
});

test('Manifest maps Role 10 to public/audio/ (/audio/role-10-explainer.mp3 and /tactics-voice.mp3) and all scenarios produce clean <=160-char segments', () => {
  assert.equal(ROLE_10_SCENARIO_ID, 'role_10_playmaker');
  assert.equal(TACTICS_VOICE_MANIFEST[ROLE_10_SCENARIO_ID], '/audio/role-10-explainer.mp3');
  assert.equal(getScenarioRecordedVoiceUrl('role_10_playmaker'), '/audio/role-10-explainer.mp3');
  assert.deepEqual(getScenarioRecordedVoiceCandidates('role_10_playmaker'), [
    '/audio/role-10-explainer.mp3',
    '/tactics-voice.mp3',
  ]);
  assert.deepEqual(TACTICS_VOICE_CANDIDATES[ROLE_10_SCENARIO_ID], [
    '/audio/role-10-explainer.mp3',
    '/tactics-voice.mp3',
  ]);
  assert.equal(getScenarioRecordedVoiceUrl('s1_221_build'), null);
  assert.deepEqual(getScenarioRecordedVoiceCandidates('s1_221_build'), ['/audio/s1_221_build.mp3']);

  assert.equal(TACTICAL_SCENARIOS_10.length, 10);
  assert.equal(getScenarioById('role_10_playmaker')?.id, ROLE_10_SCENARIO.id);

  const allScenarios = [ROLE_10_SCENARIO, ...TACTICAL_SCENARIOS_10];
  for (const sc of allScenarios) {
    assert.ok(sc.frames.length >= 3, `scenario ${sc.id} has too few frames`);
    for (const f of sc.frames) {
      const segs = buildSpeechSegments(f.narration);
      assert.ok(segs.length >= 1, `frame ${f.title} produced no speech segments`);
      for (const s of segs) {
        assert.ok(
          s.spokenText.length <= MAX_SPEECH_CHUNK_CHARS,
          `spoken segment exceeded 160 chars in ${sc.id}/${f.title}: ${s.spokenText.length}`
        );
        assert.equal(/[⟦⟧]/.test(s.displayText), false);
        assert.equal(/[⟦⟧]/.test(s.spokenText), false);
      }
      assert.ok(estimateFrameSpeechDurationMs(f.narration) >= 1200);
    }
  }
});
