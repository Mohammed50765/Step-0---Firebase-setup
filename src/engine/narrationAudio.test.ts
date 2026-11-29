import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  NarrationAudioManager,
  parseNarrationManifest,
  normalizeNarrationLookupText,
  type AudioElementLike,
  type NarrationManifest,
} from './narrationAudio';

class FakeAudioElement implements AudioElementLike {
  public src: string;
  public currentTime = 0;
  public volume = 1;
  public muted = false;
  public playbackRate = 1;
  public preload = 'none';
  public paused = true;

  public playCalls = 0;
  public pauseCalls = 0;
  public listeners = new Map<string, Set<() => void>>();
  public nextPlayError: Error | null = null;

  constructor(src: string) {
    this.src = src;
  }

  public play(): Promise<void> {
    this.playCalls += 1;
    if (this.nextPlayError) {
      const err = this.nextPlayError;
      this.nextPlayError = null;
      return Promise.reject(err);
    }
    this.paused = false;
    return Promise.resolve();
  }

  public pause(): void {
    this.pauseCalls += 1;
    this.paused = true;
  }

  public addEventListener(type: string, listener: () => void): void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(listener);
  }

  public removeEventListener(type: string, listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  public emit(type: 'ended' | 'error'): void {
    const handlers = Array.from(this.listeners.get(type) || []);
    for (const fn of handlers) {
      fn();
    }
  }

  public listenerCount(type?: string): number {
    if (type) return this.listeners.get(type)?.size || 0;
    let total = 0;
    for (const set of this.listeners.values()) total += set.size;
    return total;
  }
}

function buildTestManifest(): NarrationManifest {
  return {
    version: 1,
    basePath: '/assets/audio/narration',
    clips: [
      {
        id: 'clip.one',
        category: 'blackbox',
        source: 'test',
        titleAr: 'المقطع الأول',
        textAr: 'افتح زاوية التمرير نحو الطرف الأيمن.',
        expectedPath: '/assets/audio/narration/clip_one.mp3',
        file: '/assets/audio/narration/clip_one.mp3',
        available: true,
        status: 'available',
      },
      {
        id: 'clip.two',
        category: 'blackbox',
        source: 'test',
        titleAr: 'المقطع الثاني',
        textAr: 'اضغط على حامل الكرة فوراً.',
        expectedPath: '/assets/audio/narration/clip_two.mp3',
        file: '/assets/audio/narration/clip_two.mp3',
        available: true,
        status: 'available',
      },
      {
        id: 'clip.three',
        category: 'scenario',
        source: 'test',
        titleAr: 'المقطع الثالث',
        textAr: 'مرّر للقادم من الخلف بلمسة واحدة.',
        expectedPath: '/assets/audio/narration/clip_three.mp3',
        file: '/assets/audio/narration/clip_three.mp3',
        available: true,
        status: 'available',
      },
      {
        id: 'clip.missing',
        category: 'comparison',
        source: 'test',
        titleAr: 'مقطع غير متوفر',
        textAr: 'هذا المقطع لم يُسجّل صوتياً بعد.',
        expectedPath: '/assets/audio/narration/clip_missing.mp3',
        file: null,
        available: false,
        status: 'missing',
      },
    ],
  };
}

test('parseNarrationManifest validates real mp3 paths and downgrades fake/invalid entries to missing', () => {
  const parsed = parseNarrationManifest({
    version: 1,
    basePath: '/assets/audio/narration',
    clips: [
      {
        id: 'valid.clip',
        category: 'blackbox',
        source: 'unit',
        titleAr: 'صالح',
        textAr: 'شرح صحيح.',
        expectedPath: '/assets/audio/narration/valid.mp3',
        file: '/assets/audio/narration/valid.mp3',
        available: true,
        status: 'available',
      },
      {
        id: 'fake.traversal',
        category: 'blackbox',
        source: 'unit',
        titleAr: 'مسار غير آمن',
        textAr: 'مسار مرفوض',
        file: '/assets/audio/narration/../secret.mp3',
        available: true,
        status: 'available',
      },
      {
        id: 'fake.empty',
        category: 'scenario',
        source: 'unit',
        titleAr: 'ملف فارغ',
        textAr: 'بدون ملف',
        file: null,
        available: true,
        status: 'available',
      },
      {
        id: 'fake.wrong_ext',
        category: 'scenario',
        source: 'unit',
        titleAr: 'امتداد خاطئ',
        textAr: 'ليس MP3',
        file: '/assets/audio/narration/clip.txt',
        available: true,
        status: 'available',
      },
    ],
  });

  assert.equal(parsed.clips.length, 4);
  assert.equal(parsed.clips[0].available, true);
  assert.equal(parsed.clips[0].status, 'available');
  assert.equal(parsed.clips[0].file, '/assets/audio/narration/valid.mp3');

  for (const idx of [1, 2, 3]) {
    assert.equal(parsed.clips[idx].available, false);
    assert.equal(parsed.clips[idx].status, 'missing');
    assert.equal(parsed.clips[idx].file, null);
  }
});

test('repository public/assets/audio/narration/manifest.json is valid JSON with zero fabricated available MP3s', () => {
  const manifestPath = path.resolve('public/assets/audio/narration/manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'manifest.json must exist in public/assets/audio/narration/');
  const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const parsed = parseNarrationManifest(raw);

  assert.ok(parsed.clips.length >= 70, 'Manifest must catalog all Black Box, comparison, and scenario clips');
  assert.ok(
    parsed.clips.some((c) => c.id === 'blackbox.buildup_under_pressure.setup'),
    'Manifest must include Black Box cinema clips'
  );
  assert.ok(
    parsed.clips.some((c) => c.id === 'comparison.buildup_bunching.mistake.0'),
    'Manifest must include tactical comparison clips'
  );
  assert.ok(
    parsed.clips.some((c) => c.id === 'scenario.build_up_gk.0'),
    'Manifest must include tactical scenario clips'
  );

  // Every clip declared available must genuinely exist on disk
  for (const clip of parsed.clips) {
    if (clip.available && clip.file) {
      const diskPath = path.resolve('public', clip.file.replace(/^\/+/, ''));
      assert.ok(fs.existsSync(diskPath), `Declared available clip must exist on disk: ${clip.file}`);
    }
  }
});

test('NarrationAudioManager plays genuine MP3 audio, updates state, and cleans up listeners on ended', async () => {
  const created: FakeAudioElement[] = [];
  const manager = new NarrationAudioManager({
    createAudio: (src) => {
      const el = new FakeAudioElement(src);
      created.push(el);
      return el;
    },
    fetcher: null as unknown as typeof fetch,
  });
  manager.setManifest(buildTestManifest());
  manager.setVolume(0.75);

  const playPromise = manager.play({
    clipId: 'clip.one',
    text: 'افتح زاوية التمرير نحو الطرف الأيمن.',
    playbackRate: 1.05,
  });

  await Promise.resolve();
  assert.equal(created.length, 1);
  assert.equal(created[0].src, '/assets/audio/narration/clip_one.mp3');
  assert.equal(created[0].volume, 0.75);
  assert.equal(created[0].playbackRate, 1.05);
  assert.equal(manager.getState().playbackMode, 'audio');
  assert.equal(manager.getState().isPlayingAudio, true);
  assert.equal(manager.getState().currentClipId, 'clip.one');

  created[0].emit('ended');
  const result = await playPromise;

  assert.equal(result.playedAudio, true);
  assert.equal(result.playbackMode, 'idle');
  assert.equal(manager.getState().playbackMode, 'idle');
  assert.equal(manager.getState().isPlayingAudio, false);
  assert.equal(created[0].listenerCount(), 0, 'All listeners must be detached after playback ends');
});

test('NarrationAudioManager plays queued clips strictly sequentially without overlapping', async () => {
  const created: FakeAudioElement[] = [];
  const order: string[] = [];

  const manager = new NarrationAudioManager({
    createAudio: (src) => {
      const el = new FakeAudioElement(src);
      created.push(el);
      order.push(src);
      return el;
    },
    fetcher: null as unknown as typeof fetch,
  });
  manager.setManifest(buildTestManifest());

  const seqPromise = manager.playSequence([
    { clipId: 'clip.one', text: '1' },
    { clipId: 'clip.two', text: '2' },
    { clipId: 'clip.three', text: '3' },
  ]);

  await Promise.resolve();
  assert.equal(created.length, 1, 'Second clip must not start until first finishes');
  assert.equal(manager.getState().currentClipId, 'clip.one');

  created[0].emit('ended');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(created.length, 2, 'Second clip should start right after first ends');
  assert.equal(manager.getState().currentClipId, 'clip.two');
  assert.equal(created[0].listenerCount(), 0);

  created[1].emit('ended');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(created.length, 3, 'Third clip should start right after second ends');
  assert.equal(manager.getState().currentClipId, 'clip.three');

  created[2].emit('ended');
  const results = await seqPromise;

  assert.equal(results.length, 3);
  assert.ok(results.every((r) => r.playedAudio));
  assert.deepEqual(order, [
    '/assets/audio/narration/clip_one.mp3',
    '/assets/audio/narration/clip_two.mp3',
    '/assets/audio/narration/clip_three.mp3',
  ]);
  assert.equal(created[2].listenerCount(), 0);
});

test('NarrationAudioManager prevents overlap when a new clip interrupts active audio and pending queue', async () => {
  const created: FakeAudioElement[] = [];
  const manager = new NarrationAudioManager({
    createAudio: (src) => {
      const el = new FakeAudioElement(src);
      created.push(el);
      return el;
    },
    fetcher: null as unknown as typeof fetch,
  });
  manager.setManifest(buildTestManifest());

  const firstSeq = manager.playSequence([
    { clipId: 'clip.one', text: 'الأول' },
    { clipId: 'clip.two', text: 'الثاني' },
  ]);

  await Promise.resolve();
  assert.equal(created.length, 1);

  // Interrupt immediately with clip.three
  const interruptPromise = manager.play({ clipId: 'clip.three', text: 'الثالث' });
  await Promise.resolve();

  const firstResults = await firstSeq;
  assert.equal(firstResults[0].cancelled, true);
  assert.equal(firstResults[1].cancelled, true);
  assert.equal(created[0].pauseCalls, 1, 'Previous audio must be paused immediately');
  assert.equal(created[0].listenerCount(), 0, 'Previous audio listeners must be detached');

  assert.equal(created.length, 2);
  assert.equal(manager.getState().currentClipId, 'clip.three');

  created[1].emit('ended');
  const interruptResult = await interruptPromise;
  assert.equal(interruptResult.playedAudio, true);
  assert.equal(interruptResult.clipId, 'clip.three');
});

test('NarrationAudioManager supports pause, resume, and stop/cancel cleanly', async () => {
  const created: FakeAudioElement[] = [];
  const manager = new NarrationAudioManager({
    createAudio: (src) => {
      const el = new FakeAudioElement(src);
      created.push(el);
      return el;
    },
    fetcher: null as unknown as typeof fetch,
  });
  manager.setManifest(buildTestManifest());

  const playPromise = manager.play({ clipId: 'clip.one', text: 'اختبار الإيقاف المؤقت' });
  await Promise.resolve();

  manager.pause();
  assert.equal(manager.getState().playbackMode, 'paused');
  assert.equal(manager.getState().isPaused, true);
  assert.equal(manager.getState().isPlayingAudio, false);
  assert.equal(created[0].paused, true);

  const resumed = await manager.resume();
  assert.equal(resumed, true);
  assert.equal(manager.getState().playbackMode, 'audio');
  assert.equal(manager.getState().isPaused, false);
  assert.equal(manager.getState().isPlayingAudio, true);
  assert.equal(created[0].paused, false);

  manager.stop();
  const result = await playPromise;
  assert.equal(result.cancelled, true);
  assert.equal(manager.getState().playbackMode, 'idle');
  assert.equal(manager.getState().isPlayingAudio, false);
  assert.equal(created[0].listenerCount(), 0);
});

test('NarrationAudioManager falls back honestly to text-fallback for missing clips without creating audio elements', async () => {
  let createAudioCalls = 0;
  const manager = new NarrationAudioManager({
    createAudio: (src) => {
      createAudioCalls += 1;
      return new FakeAudioElement(src);
    },
    fetcher: null as unknown as typeof fetch,
  });
  manager.setManifest(buildTestManifest());

  const res = await manager.play({
    clipId: 'clip.missing',
    text: 'هذا المقطع لم يُسجّل صوتياً بعد.',
  });

  assert.equal(createAudioCalls, 0, 'Must never instantiate HTMLAudioElement for a missing clip');
  assert.equal(res.playedAudio, false);
  assert.equal(res.playbackMode, 'text-fallback');
  assert.equal(res.fallbackReason, 'missing_asset');
  assert.equal(manager.getState().playbackMode, 'text-fallback');
  assert.equal(manager.getState().isPlayingAudio, false);
  assert.equal(manager.getState().currentText, 'هذا المقطع لم يُسجّل صوتياً بعد.');
});

test('NarrationAudioManager handles autoplay rejection and audio element errors gracefully', async () => {
  const created: FakeAudioElement[] = [];
  let pendingPlayError: Error | null = null;
  const manager = new NarrationAudioManager({
    createAudio: (src) => {
      const el = new FakeAudioElement(src);
      if (pendingPlayError) {
        el.nextPlayError = pendingPlayError;
        pendingPlayError = null;
      }
      created.push(el);
      return el;
    },
    fetcher: null as unknown as typeof fetch,
  });
  manager.setManifest(buildTestManifest());

  // 1. Autoplay blocked (NotAllowedError)
  const autoplayErr = new Error('The play() request was interrupted by browser autoplay policy');
  autoplayErr.name = 'NotAllowedError';
  pendingPlayError = autoplayErr;

  const blockedRes = await manager.play({ clipId: 'clip.one', text: 'اختبار الحظر التلقائي' });
  assert.equal(blockedRes.playedAudio, false);
  assert.equal(blockedRes.playbackMode, 'text-fallback');
  assert.equal(blockedRes.fallbackReason, 'autoplay_blocked');
  assert.equal(manager.getState().isPlayingAudio, false);
  assert.equal(created[0].listenerCount(), 0);

  // 2. Runtime audio decode/network error event
  const errPromise = manager.play({ clipId: 'clip.two', text: 'اختبار خطأ الملف' });
  await Promise.resolve();
  created[1].emit('error');

  const errRes = await errPromise;
  assert.equal(errRes.playedAudio, false);
  assert.equal(errRes.playbackMode, 'text-fallback');
  assert.equal(errRes.fallbackReason, 'playback_error');
  assert.equal(manager.getState().isPlayingAudio, false);
  assert.equal(created[1].listenerCount(), 0);
});

test('NarrationAudioManager suppresses duplicate triggers for the same eventKey and allows replay after stop', async () => {
  let nowMs = 1000;
  const created: FakeAudioElement[] = [];
  const manager = new NarrationAudioManager({
    createAudio: (src) => {
      const el = new FakeAudioElement(src);
      created.push(el);
      return el;
    },
    fetcher: null as unknown as typeof fetch,
    now: () => nowMs,
    duplicateWindowMs: 400,
  });
  manager.setManifest(buildTestManifest());

  const first = manager.play({ clipId: 'clip.one', eventKey: 'phase:setup', text: 'مقطع مكرر' });
  await Promise.resolve();
  assert.equal(created.length, 1);

  nowMs = 1100;
  const dup = await manager.play({ clipId: 'clip.one', eventKey: 'phase:setup', text: 'مقطع مكرر' });
  assert.equal(dup.deduplicated, true);
  assert.equal(created.length, 1, 'Duplicate trigger must not restart or spawn a second audio element');

  manager.stop();
  await first;

  // Replay after explicit stop must succeed
  const replay = manager.play({ clipId: 'clip.one', eventKey: 'phase:setup', text: 'مقطع مكرر' });
  await Promise.resolve();
  assert.equal(created.length, 2);
  created[1].emit('ended');
  const replayRes = await replay;
  assert.equal(replayRes.playedAudio, true);
});

test('normalizeNarrationLookupText matches Arabic scripts regardless of punctuation spacing', () => {
  const a = normalizeNarrationLookupText('افتح زاوية التمرير، نحو الطرف الأيمن!');
  const b = normalizeNarrationLookupText('  افتح   زاوية التمرير   نحو الطرف الأيمن ');
  assert.equal(a, b);
});
