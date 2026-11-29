/**
 * MAYDAN 6V6 — RECORDED ARABIC NARRATION AUDIO ENGINE
 *
 * Plays genuine pre-recorded Arabic narration MP3 files using native HTMLAudioElement
 * with strict manifest validation, single-channel overlap prevention, sequential queueing,
 * duplicate trigger suppression, clean listener teardown, and honest text-only fallback
 * when an audio recording is missing or blocked by browser autoplay policy.
 *
 * Strictly guarantees:
 * - Zero use of window.speechSynthesis or SpeechSynthesisUtterance
 * - Zero Web Audio tones/beeps pretending to be spoken voice narration
 * - Zero fabricated or placeholder audio playback when clips are missing
 * - Zero Firestore reads/writes or external paid TTS calls
 */

import { prepareArabicNarrationText } from '../tacticsVoice';

export type NarrationClipStatus = 'available' | 'missing';

export type NarrationPlaybackMode = 'idle' | 'audio' | 'paused' | 'text-fallback';

export type NarrationFallbackReason =
  | 'missing_asset'
  | 'manifest_unavailable'
  | 'autoplay_blocked'
  | 'playback_error'
  | 'muted'
  | 'disabled'
  | null;

export type NarrationClipCategory =
  | 'blackbox'
  | 'comparison'
  | 'scenario'
  | 'formation'
  | 'general';

export interface NarrationManifestEntry {
  id: string;
  category: NarrationClipCategory;
  source: string;
  titleAr: string;
  textAr: string;
  expectedPath: string;
  file: string | null;
  available: boolean;
  status: NarrationClipStatus;
}

export interface NarrationManifest {
  version: number;
  basePath: string;
  voiceProfileNote?: string;
  clips: NarrationManifestEntry[];
}

export interface NarrationPlayResult {
  clipId: string | null;
  playedAudio: boolean;
  playbackMode: NarrationPlaybackMode;
  fallbackReason: NarrationFallbackReason;
  deduplicated?: boolean;
  cancelled?: boolean;
}

export interface NarrationQueueItem {
  clipId?: string;
  text: string;
  eventKey?: string;
  playbackRate?: number;
  onComplete?: (result: NarrationPlayResult) => void;
}

export interface NarrationAudioState {
  manifestLoaded: boolean;
  availableClipCount: number;
  totalClipCount: number;
  playbackMode: NarrationPlaybackMode;
  isPlayingAudio: boolean;
  isPaused: boolean;
  muted: boolean;
  volume: number;
  playbackRate: number;
  currentClipId: string | null;
  currentText: string;
  queueLength: number;
  fallbackReason: NarrationFallbackReason;
  lastError: string | null;
}

export interface AudioElementLike {
  src: string;
  currentTime: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  preload: string;
  paused: boolean;
  play(): Promise<void> | void;
  pause(): void;
  load?(): void;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

export interface NarrationAudioManagerOptions {
  manifestUrl?: string;
  createAudio?: (src: string) => AudioElementLike;
  fetcher?: typeof fetch;
  now?: () => number;
  duplicateWindowMs?: number;
}

export const DEFAULT_NARRATION_MANIFEST_URL = '/assets/audio/narration/manifest.json';

const VALID_CATEGORIES = new Set<NarrationClipCategory>([
  'blackbox',
  'comparison',
  'scenario',
  'formation',
  'general',
]);

/**
 * Normalizes Arabic narration text for deterministic manifest lookup when no explicit clipId is passed.
 */
export function normalizeNarrationLookupText(raw: string): string {
  return prepareArabicNarrationText(raw)
    .replace(/[،؛.,!؟?:«»"()\-—–]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSafeMp3Path(filePath: unknown): filePath is string {
  if (typeof filePath !== 'string') return false;
  const trimmed = filePath.trim();
  if (!trimmed || trimmed.includes('..') || /\s/.test(trimmed)) return false;
  if (!trimmed.toLowerCase().endsWith('.mp3')) return false;
  return trimmed.startsWith('/') || trimmed.startsWith('assets/');
}

/**
 * Strictly validates and normalizes a narration manifest JSON payload.
 * Any clip claiming available=true without a valid safe .mp3 path is downgraded to missing.
 */
export function parseNarrationManifest(raw: unknown): NarrationManifest {
  const empty: NarrationManifest = {
    version: 1,
    basePath: '/assets/audio/narration',
    clips: [],
  };

  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;
  const version = typeof obj.version === 'number' && Number.isFinite(obj.version) ? obj.version : 1;
  const basePath =
    typeof obj.basePath === 'string' && obj.basePath.trim().startsWith('/')
      ? obj.basePath.trim().replace(/\/+$/, '')
      : '/assets/audio/narration';
  const voiceProfileNote =
    typeof obj.voiceProfileNote === 'string' ? obj.voiceProfileNote.trim() : undefined;

  const rawClips = Array.isArray(obj.clips) ? obj.clips : [];
  const seenIds = new Set<string>();
  const clips: NarrationManifestEntry[] = [];

  for (const item of rawClips) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const rawCategory = typeof rec.category === 'string' ? rec.category.trim() : 'general';
    const category: NarrationClipCategory = VALID_CATEGORIES.has(rawCategory as NarrationClipCategory)
      ? (rawCategory as NarrationClipCategory)
      : 'general';
    const source = typeof rec.source === 'string' ? rec.source.trim() : 'app';
    const titleAr = typeof rec.titleAr === 'string' ? rec.titleAr.trim() : id;
    const textAr = typeof rec.textAr === 'string' ? rec.textAr.trim() : '';
    const expectedPath =
      typeof rec.expectedPath === 'string' && rec.expectedPath.trim().length > 0
        ? rec.expectedPath.trim()
        : `${basePath}/${id.replace(/[^a-zA-Z0-9._-]/g, '_')}.mp3`;

    const validFile = isSafeMp3Path(rec.file) ? rec.file.trim() : null;
    const declaredAvailable = rec.available === true && rec.status === 'available';
    const available = validFile !== null && declaredAvailable;

    clips.push({
      id,
      category,
      source,
      titleAr,
      textAr,
      expectedPath,
      file: available ? validFile : null,
      available,
      status: available ? 'available' : 'missing',
    });
  }

  return {
    version,
    basePath,
    ...(voiceProfileNote ? { voiceProfileNote } : {}),
    clips,
  };
}

interface InternalQueueTask {
  item: NarrationQueueItem;
  resolve: (result: NarrationPlayResult) => void;
}

function defaultCreateAudio(src: string): AudioElementLike {
  if (typeof Audio === 'undefined') {
    throw new Error('HTMLAudioElement is unavailable in this environment.');
  }
  const el = new Audio(src);
  el.preload = 'none';
  return el as unknown as AudioElementLike;
}

export class NarrationAudioManager {
  private readonly manifestUrl: string;
  private readonly createAudioFn: (src: string) => AudioElementLike;
  private readonly fetcher: typeof fetch | null;
  private readonly nowFn: () => number;
  private readonly duplicateWindowMs: number;

  private manifest: NarrationManifest = {
    version: 1,
    basePath: '/assets/audio/narration',
    clips: [],
  };
  private clipById = new Map<string, NarrationManifestEntry>();
  private clipByText = new Map<string, NarrationManifestEntry>();
  private manifestLoadPromise: Promise<NarrationManifest> | null = null;
  private manifestLoadFailed = false;

  private activeAudio: AudioElementLike | null = null;
  private activeCleanup: (() => void) | null = null;
  private activeResolve: ((result: NarrationPlayResult) => void) | null = null;
  private queue: InternalQueueTask[] = [];
  private isProcessingQueue = false;
  private playbackEpoch = 0;

  private lastEventKey: string | null = null;
  private lastEventAt = 0;
  private disposed = false;

  private listeners = new Set<(state: NarrationAudioState) => void>();

  private state: NarrationAudioState = {
    manifestLoaded: false,
    availableClipCount: 0,
    totalClipCount: 0,
    playbackMode: 'idle',
    isPlayingAudio: false,
    isPaused: false,
    muted: false,
    volume: 0.9,
    playbackRate: 1,
    currentClipId: null,
    currentText: '',
    queueLength: 0,
    fallbackReason: null,
    lastError: null,
  };

  constructor(options: NarrationAudioManagerOptions = {}) {
    this.manifestUrl = options.manifestUrl || DEFAULT_NARRATION_MANIFEST_URL;
    this.createAudioFn = options.createAudio || defaultCreateAudio;
    this.fetcher =
      options.fetcher !== undefined
        ? options.fetcher
        : typeof fetch === 'function'
          ? fetch.bind(globalThis)
          : null;
    this.nowFn = options.now || (() => Date.now());
    this.duplicateWindowMs =
      typeof options.duplicateWindowMs === 'number' && options.duplicateWindowMs >= 0
        ? options.duplicateWindowMs
        : 350;
  }

  public getState(): NarrationAudioState {
    return { ...this.state };
  }

  public getManifest(): NarrationManifest {
    return {
      ...this.manifest,
      clips: this.manifest.clips.map((c) => ({ ...c })),
    };
  }

  public subscribe(listener: (state: NarrationAudioState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    if (this.disposed) return;
    const snapshot = this.getState();
    this.listeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch {
        // Isolate subscriber exceptions
      }
    });
  }

  public setManifest(rawManifest: NarrationManifest | unknown): void {
    const parsed = parseNarrationManifest(rawManifest);
    this.manifest = parsed;
    this.manifestLoadFailed = false;
    this.clipById.clear();
    this.clipByText.clear();

    let availableCount = 0;
    for (const entry of parsed.clips) {
      this.clipById.set(entry.id, entry);
      if (entry.available) availableCount += 1;
      const normText = normalizeNarrationLookupText(entry.textAr);
      if (normText && !this.clipByText.has(normText)) {
        this.clipByText.set(normText, entry);
      }
    }

    this.state.manifestLoaded = true;
    this.state.availableClipCount = availableCount;
    this.state.totalClipCount = parsed.clips.length;
    this.emit();
  }

  /**
   * Loads the narration manifest JSON once (idempotent). Never throws on offline/404.
   */
  public async loadManifest(forceReload = false): Promise<NarrationManifest> {
    if (this.disposed) return this.getManifest();
    if (this.state.manifestLoaded && !forceReload) {
      return this.getManifest();
    }
    if (this.manifestLoadPromise && !forceReload) {
      return this.manifestLoadPromise;
    }
    if (!this.fetcher) {
      this.manifestLoadFailed = true;
      return this.getManifest();
    }

    let reqPromise: Promise<NarrationManifest> | null = null;
    reqPromise = (async () => {
      try {
        const res = await this.fetcher!(this.manifestUrl, { cache: 'no-cache' });
        if (!res.ok) {
          this.manifestLoadFailed = true;
          this.state.manifestLoaded = false;
          this.emit();
          return this.getManifest();
        }
        const json = await res.json();
        this.setManifest(json);
        return this.getManifest();
      } catch {
        this.manifestLoadFailed = true;
        this.state.manifestLoaded = false;
        this.emit();
        return this.getManifest();
      } finally {
        if (this.manifestLoadPromise === reqPromise) {
          this.manifestLoadPromise = null;
        }
      }
    })();

    this.manifestLoadPromise = reqPromise;
    return reqPromise;
  }

  public resolveClip(query: { clipId?: string; text?: string }): NarrationManifestEntry | null {
    if (query.clipId) {
      const byId = this.clipById.get(query.clipId.trim());
      if (byId) return byId;
    }
    if (query.text) {
      const norm = normalizeNarrationLookupText(query.text);
      if (norm) {
        const byText = this.clipByText.get(norm);
        if (byText) return byText;
      }
    }
    return null;
  }

  public hasAvailableClip(query: { clipId?: string; text?: string }): boolean {
    const entry = this.resolveClip(query);
    return Boolean(entry && entry.available && entry.file);
  }

  public setMuted(muted: boolean): void {
    const next = Boolean(muted);
    this.state.muted = next;
    if (this.activeAudio) {
      this.activeAudio.muted = next;
    }
    if (next && this.state.playbackMode === 'audio') {
      this.stopInternal(false);
    } else {
      this.emit();
    }
  }

  public setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.9));
    this.state.volume = clamped;
    if (this.activeAudio) {
      this.activeAudio.volume = clamped;
    }
    this.emit();
  }

  public setPlaybackRate(rate: number): void {
    const clamped = Math.max(0.5, Math.min(2, Number.isFinite(rate) ? rate : 1));
    this.state.playbackRate = Number(clamped.toFixed(2));
    if (this.activeAudio) {
      this.activeAudio.playbackRate = this.state.playbackRate;
    }
    this.emit();
  }

  /**
   * Immediately plays a single narration item, stopping any currently playing clip
   * and clearing any queued clips so narration audio can never overlap.
   */
  public play(item: NarrationQueueItem): Promise<NarrationPlayResult> {
    if (this.disposed) {
      const res: NarrationPlayResult = {
        clipId: item.clipId || null,
        playedAudio: false,
        playbackMode: 'idle',
        fallbackReason: 'disabled',
        cancelled: true,
      };
      item.onComplete?.(res);
      return Promise.resolve(res);
    }

    const eventKey = this.computeEventKey(item);
    const now = this.nowFn();
    const isSameActiveAudio =
      this.state.playbackMode === 'audio' &&
      this.lastEventKey !== null &&
      this.lastEventKey === eventKey;
    const isRapidDuplicate =
      this.lastEventKey !== null &&
      this.lastEventKey === eventKey &&
      now - this.lastEventAt <= this.duplicateWindowMs;

    if (isSameActiveAudio || isRapidDuplicate) {
      const dedupRes: NarrationPlayResult = {
        clipId: this.state.currentClipId,
        playedAudio: this.state.isPlayingAudio,
        playbackMode: this.state.playbackMode,
        fallbackReason: this.state.fallbackReason,
        deduplicated: true,
      };
      item.onComplete?.(dedupRes);
      return Promise.resolve(dedupRes);
    }

    this.stopInternal(true);
    this.lastEventKey = eventKey;
    this.lastEventAt = now;

    return this.enqueueInternal(item);
  }

  /**
   * Appends a narration item to the single controlled sequential queue.
   * Items are played strictly in FIFO order without overlapping.
   */
  public enqueue(item: NarrationQueueItem): Promise<NarrationPlayResult> {
    if (this.disposed) {
      const res: NarrationPlayResult = {
        clipId: item.clipId || null,
        playedAudio: false,
        playbackMode: 'idle',
        fallbackReason: 'disabled',
        cancelled: true,
      };
      item.onComplete?.(res);
      return Promise.resolve(res);
    }
    return this.enqueueInternal(item);
  }

  /**
   * Cancels any active narration and plays the supplied items strictly one after another.
   */
  public playSequence(items: ReadonlyArray<NarrationQueueItem>): Promise<NarrationPlayResult[]> {
    this.stopInternal(true);
    if (this.disposed || items.length === 0) {
      return Promise.resolve([]);
    }
    const promises = items.map((item) => this.enqueueInternal(item));
    return Promise.all(promises);
  }

  public pause(): void {
    if (this.disposed) return;
    if (this.activeAudio && this.state.playbackMode === 'audio') {
      try {
        this.activeAudio.pause();
      } catch {
        // Ignore browser pause errors
      }
      this.state.playbackMode = 'paused';
      this.state.isPlayingAudio = false;
      this.state.isPaused = true;
      this.emit();
    }
  }

  public async resume(): Promise<boolean> {
    if (this.disposed) return false;
    if (!this.activeAudio || this.state.playbackMode !== 'paused') {
      return false;
    }
    if (this.state.muted) {
      return false;
    }

    const epoch = this.playbackEpoch;
    try {
      const maybePromise = this.activeAudio.play();
      if (maybePromise && typeof (maybePromise as Promise<void>).then === 'function') {
        await maybePromise;
      }
      if (this.disposed || epoch !== this.playbackEpoch) return false;
      this.state.playbackMode = 'audio';
      this.state.isPlayingAudio = true;
      this.state.isPaused = false;
      this.state.fallbackReason = null;
      this.emit();
      return true;
    } catch (err) {
      if (this.disposed || epoch !== this.playbackEpoch) return false;
      this.failActiveAudioToTextFallback(err);
      return false;
    }
  }

  public stop(): void {
    this.stopInternal(true);
  }

  public cancelAll(): void {
    this.stopInternal(true);
  }

  public dispose(): void {
    this.stopInternal(true);
    this.disposed = true;
    this.listeners.clear();
  }

  private computeEventKey(item: NarrationQueueItem): string {
    if (item.eventKey && item.eventKey.trim()) return item.eventKey.trim();
    if (item.clipId && item.clipId.trim()) return `id:${item.clipId.trim()}`;
    return `txt:${normalizeNarrationLookupText(item.text)}`;
  }

  private enqueueInternal(item: NarrationQueueItem): Promise<NarrationPlayResult> {
    return new Promise<NarrationPlayResult>((resolve) => {
      this.queue.push({ item, resolve });
      this.state.queueLength = this.queue.length;
      this.emit();
      if (!this.isProcessingQueue) {
        void this.drainQueue();
      }
    });
  }

  private async drainQueue(): Promise<void> {
    if (this.isProcessingQueue) return;
    this.isProcessingQueue = true;

    try {
      while (this.queue.length > 0 && !this.disposed) {
        const task = this.queue.shift()!;
        this.state.queueLength = this.queue.length;
        const result = await this.executeSingleItem(task.item);
        task.item.onComplete?.(result);
        task.resolve(result);
      }
    } finally {
      this.isProcessingQueue = false;
      this.state.queueLength = this.queue.length;
      if (
        !this.disposed &&
        !this.activeAudio &&
        this.state.playbackMode === 'audio'
      ) {
        this.state.playbackMode = 'idle';
        this.state.isPlayingAudio = false;
        this.state.isPaused = false;
        this.emit();
      }
    }
  }

  private async executeSingleItem(item: NarrationQueueItem): Promise<NarrationPlayResult> {
    const epoch = ++this.playbackEpoch;
    const cleanText = prepareArabicNarrationText(item.text);

    if (!this.state.manifestLoaded && !this.manifestLoadFailed && this.fetcher) {
      await this.loadManifest();
      if (this.disposed || epoch !== this.playbackEpoch) {
        return {
          clipId: item.clipId || null,
          playedAudio: false,
          playbackMode: 'idle',
          fallbackReason: null,
          cancelled: true,
        };
      }
    }

    const entry = this.resolveClip({ clipId: item.clipId, text: cleanText });
    const resolvedId = entry?.id || item.clipId || null;

    if (this.state.muted) {
      this.applyTextFallbackState(resolvedId, cleanText, 'muted', null);
      return {
        clipId: resolvedId,
        playedAudio: false,
        playbackMode: 'text-fallback',
        fallbackReason: 'muted',
      };
    }

    if (!entry || !entry.available || !entry.file) {
      const reason: NarrationFallbackReason =
        this.manifestLoadFailed && !this.state.manifestLoaded
          ? 'manifest_unavailable'
          : 'missing_asset';
      this.applyTextFallbackState(resolvedId, cleanText, reason, null);
      return {
        clipId: resolvedId,
        playedAudio: false,
        playbackMode: 'text-fallback',
        fallbackReason: reason,
      };
    }

    return new Promise<NarrationPlayResult>((resolve) => {
      let audio: AudioElementLike;
      try {
        audio = this.createAudioFn(entry.file!);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to create audio element';
        this.applyTextFallbackState(resolvedId, cleanText, 'playback_error', msg);
        resolve({
          clipId: resolvedId,
          playedAudio: false,
          playbackMode: 'text-fallback',
          fallbackReason: 'playback_error',
        });
        return;
      }

      if (this.disposed || epoch !== this.playbackEpoch) {
        resolve({
          clipId: resolvedId,
          playedAudio: false,
          playbackMode: 'idle',
          fallbackReason: null,
          cancelled: true,
        });
        return;
      }

      const rate =
        typeof item.playbackRate === 'number' && Number.isFinite(item.playbackRate)
          ? Math.max(0.5, Math.min(2, item.playbackRate))
          : this.state.playbackRate;

      audio.volume = this.state.volume;
      audio.muted = this.state.muted;
      audio.playbackRate = Number(rate.toFixed(2));

      let settled = false;
      const finish = (result: NarrationPlayResult) => {
        if (settled) return;
        settled = true;
        this.detachActiveAudio();
        this.activeResolve = null;
        resolve(result);
      };

      const onEnded = () => {
        if (epoch !== this.playbackEpoch) return;
        this.state.playbackMode = 'idle';
        this.state.isPlayingAudio = false;
        this.state.isPaused = false;
        this.state.fallbackReason = null;
        this.state.lastError = null;
        this.emit();
        finish({
          clipId: resolvedId,
          playedAudio: true,
          playbackMode: 'idle',
          fallbackReason: null,
        });
      };

      const onError = () => {
        if (epoch !== this.playbackEpoch) return;
        this.applyTextFallbackState(
          resolvedId,
          cleanText,
          'playback_error',
          `Audio playback failed for ${entry.id}`
        );
        finish({
          clipId: resolvedId,
          playedAudio: false,
          playbackMode: 'text-fallback',
          fallbackReason: 'playback_error',
        });
      };

      audio.addEventListener('ended', onEnded);
      audio.addEventListener('error', onError);

      this.activeAudio = audio;
      this.activeResolve = finish;
      this.activeCleanup = () => {
        try {
          audio.removeEventListener('ended', onEnded);
          audio.removeEventListener('error', onError);
          audio.pause();
          audio.currentTime = 0;
          audio.src = '';
        } catch {
          // Ignore teardown errors
        }
      };

      this.state.currentClipId = resolvedId;
      this.state.currentText = cleanText;
      this.state.playbackMode = 'audio';
      this.state.isPlayingAudio = true;
      this.state.isPaused = false;
      this.state.fallbackReason = null;
      this.state.lastError = null;
      this.emit();

      try {
        const playReturn = audio.play();
        if (playReturn && typeof (playReturn as Promise<void>).then === 'function') {
          (playReturn as Promise<void>).catch((err) => {
            if (epoch !== this.playbackEpoch || settled) return;
            const reason = this.classifyPlayError(err);
            const msg = err instanceof Error ? err.message : String(err || 'Playback rejected');
            this.applyTextFallbackState(resolvedId, cleanText, reason, msg);
            finish({
              clipId: resolvedId,
              playedAudio: false,
              playbackMode: 'text-fallback',
              fallbackReason: reason,
            });
          });
        }
      } catch (err) {
        const reason = this.classifyPlayError(err);
        const msg = err instanceof Error ? err.message : String(err || 'Playback threw');
        this.applyTextFallbackState(resolvedId, cleanText, reason, msg);
        finish({
          clipId: resolvedId,
          playedAudio: false,
          playbackMode: 'text-fallback',
          fallbackReason: reason,
        });
      }
    });
  }

  private failActiveAudioToTextFallback(err: unknown): void {
    const reason = this.classifyPlayError(err);
    const msg = err instanceof Error ? err.message : String(err || 'Resume failed');
    const clipId = this.state.currentClipId;
    const text = this.state.currentText;
    const resolver = this.activeResolve;
    this.detachActiveAudio();
    this.activeResolve = null;
    this.applyTextFallbackState(clipId, text, reason, msg);
    resolver?.({
      clipId,
      playedAudio: false,
      playbackMode: 'text-fallback',
      fallbackReason: reason,
    });
  }

  private classifyPlayError(err: unknown): NarrationFallbackReason {
    const name =
      err && typeof err === 'object' && 'name' in err
        ? String((err as { name?: unknown }).name || '')
        : '';
    const msg =
      err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message || '')
        : String(err || '');
    if (
      name === 'NotAllowedError' ||
      /notallowed|autoplay|user gesture|interact/i.test(msg)
    ) {
      return 'autoplay_blocked';
    }
    return 'playback_error';
  }

  private applyTextFallbackState(
    clipId: string | null,
    text: string,
    reason: NarrationFallbackReason,
    errorMsg: string | null
  ): void {
    this.state.currentClipId = clipId;
    this.state.currentText = text;
    this.state.playbackMode = 'text-fallback';
    this.state.isPlayingAudio = false;
    this.state.isPaused = false;
    this.state.fallbackReason = reason;
    this.state.lastError = errorMsg;
    this.emit();
  }

  private detachActiveAudio(): void {
    if (this.activeCleanup) {
      const cleanup = this.activeCleanup;
      this.activeCleanup = null;
      cleanup();
    }
    this.activeAudio = null;
  }

  private stopInternal(resetDedup: boolean): void {
    this.playbackEpoch += 1;
    if (resetDedup) {
      this.lastEventKey = null;
      this.lastEventAt = 0;
    }

    const activeResolver = this.activeResolve;
    const prevClipId = this.state.currentClipId;
    this.activeResolve = null;
    this.detachActiveAudio();

    if (activeResolver) {
      activeResolver({
        clipId: prevClipId,
        playedAudio: false,
        playbackMode: 'idle',
        fallbackReason: null,
        cancelled: true,
      });
    }

    if (this.queue.length > 0) {
      const pending = this.queue.splice(0, this.queue.length);
      for (const task of pending) {
        const res: NarrationPlayResult = {
          clipId: task.item.clipId || null,
          playedAudio: false,
          playbackMode: 'idle',
          fallbackReason: null,
          cancelled: true,
        };
        task.item.onComplete?.(res);
        task.resolve(res);
      }
    }

    this.state.playbackMode = 'idle';
    this.state.isPlayingAudio = false;
    this.state.isPaused = false;
    this.state.currentClipId = null;
    this.state.queueLength = 0;
    this.state.fallbackReason = null;
    this.emit();
  }
}

let sharedNarrationAudioManager: NarrationAudioManager | null = null;

/**
 * Single shared narration audio controller across Black Box Cinema and Tactical Studio
 * so spoken narration clips from different modules can never overlap.
 */
export function getSharedNarrationAudioManager(): NarrationAudioManager {
  if (!sharedNarrationAudioManager) {
    sharedNarrationAudioManager = new NarrationAudioManager();
  }
  return sharedNarrationAudioManager;
}
