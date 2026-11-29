/**
 * MAYDAN 6V6 — OPTIONAL RECORDED SCENARIO VOICE MANIFEST
 * Supports static MP3 files placed in `public/audio/` (or `/tactics-voice.mp3`) so that if an MP3
 * is uploaded to GitHub later, it plays automatically for all visitors; if not present or if loading
 * fails, `speechSynthesis` starts immediately without waiting or hanging.
 */

export const ROLE_10_SCENARIO_ID = 'role_10_playmaker';

export const TACTICS_VOICE_MANIFEST: Readonly<Record<string, string>> = {
  [ROLE_10_SCENARIO_ID]: '/audio/role-10-explainer.mp3',
};

export const TACTICS_VOICE_CANDIDATES: Readonly<Record<string, ReadonlyArray<string>>> = {
  [ROLE_10_SCENARIO_ID]: ['/audio/role-10-explainer.mp3', '/tactics-voice.mp3'],
};

/**
 * Returns the primary optional recorded MP3 path mapped for a scenario, or null if none is configured.
 */
export function getScenarioRecordedVoiceUrl(scenarioId: string | null | undefined): string | null {
  if (!scenarioId) return null;
  const trimmed = scenarioId.trim();
  const mapped = TACTICS_VOICE_MANIFEST[trimmed];
  return typeof mapped === 'string' && mapped.trim().length > 0 ? mapped.trim() : null;
}

/**
 * Returns all candidate static MP3 URLs for a scenario (e.g. `/audio/role-10-explainer.mp3`,
 * `/tactics-voice.mp3`, plus `/audio/<scenarioId>.mp3` for any scenario placed in `public/audio/`).
 */
export function getScenarioRecordedVoiceCandidates(scenarioId: string | null | undefined): string[] {
  if (!scenarioId) return [];
  const trimmed = scenarioId.trim();
  if (!trimmed) return [];
  const explicit = TACTICS_VOICE_CANDIDATES[trimmed];
  if (explicit && explicit.length > 0) {
    return [...explicit];
  }
  return [`/audio/${trimmed}.mp3`];
}

export interface RecordedAudioPlayerCallbacks {
  onPlayStarted?: (url: string) => void;
  onEnded?: () => void;
  onFallbackToSpeech?: () => void;
}

/**
 * Lightweight single-channel optional MP3 player for static files in `public/audio/`.
 * - Never delays or blocks `speechSynthesis`: probes/plays asynchronously and caches missing URLs
 *   so missing MP3s never hold up speech synthesis.
 * - If a valid static MP3 exists in `public/audio/` ( verified via content-type audio/* ), it plays
 *   cleanly for all visitors.
 */
export class OptionalScenarioAudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private cleanupFn: (() => void) | null = null;
  private unavailableUrls = new Set<string>();
  private verifiedUrls = new Set<string>();
  private probingUrls = new Set<string>();
  private epoch = 0;

  public isUrlKnownMissing(url: string): boolean {
    return this.unavailableUrls.has(url);
  }

  public isUrlVerifiedAvailable(url: string): boolean {
    return this.verifiedUrls.has(url);
  }

  public getVerifiedScenarioUrl(scenarioId: string | null | undefined): string | null {
    const candidates = getScenarioRecordedVoiceCandidates(scenarioId);
    for (const url of candidates) {
      if (this.verifiedUrls.has(url)) return url;
    }
    return null;
  }

  /**
   * Non-blocking background probe for static MP3 files in `public/audio/`.
   * Checks `HEAD` with `Content-Type: audio/*` so SPA HTML fallbacks or 404s are immediately marked missing
   * without blocking `speechSynthesis`.
   */
  public preloadProbeScenario(scenarioId: string | null | undefined): void {
    if (typeof fetch !== 'function') return;
    const candidates = getScenarioRecordedVoiceCandidates(scenarioId);
    for (const url of candidates) {
      if (this.unavailableUrls.has(url) || this.verifiedUrls.has(url) || this.probingUrls.has(url)) {
        continue;
      }
      this.probingUrls.add(url);
      void fetch(url, { method: 'HEAD', cache: 'no-cache' })
        .then((res) => {
          this.probingUrls.delete(url);
          const ct = (res.headers?.get('content-type') || '').toLowerCase();
          if (res.ok && (ct.startsWith('audio/') || ct.includes('mpeg') || ct.includes('mp3'))) {
            this.verifiedUrls.add(url);
          } else {
            this.unavailableUrls.add(url);
          }
        })
        .catch(() => {
          this.probingUrls.delete(url);
          this.unavailableUrls.add(url);
        });
    }
  }

  public isPlaying(): boolean {
    return Boolean(this.audio && !this.audio.paused);
  }

  public stop(): void {
    this.epoch += 1;
    if (this.cleanupFn) {
      const fn = this.cleanupFn;
      this.cleanupFn = null;
      fn();
    }
    this.audio = null;
  }

  /**
   * Attempts to play an optional scenario MP3 file. Resolves `true` if audio genuinely started
   * playing, or `false` immediately if the file is missing/unavailable.
   */
  public tryPlay(
    url: string,
    playbackRate = 1,
    callbacks?: RecordedAudioPlayerCallbacks
  ): Promise<boolean> {
    this.stop();

    if (typeof Audio === 'undefined' || !url || this.unavailableUrls.has(url)) {
      callbacks?.onFallbackToSpeech?.();
      return Promise.resolve(false);
    }

    const runEpoch = this.epoch;
    return new Promise<boolean>((resolve) => {
      let settled = false;
      let audio: HTMLAudioElement;

      try {
        audio = new Audio(url);
        audio.preload = 'auto';
        audio.playbackRate = Math.max(0.75, Math.min(1.3, Number.isFinite(playbackRate) ? playbackRate : 1));
      } catch {
        this.unavailableUrls.add(url);
        callbacks?.onFallbackToSpeech?.();
        resolve(false);
        return;
      }

      const finishStart = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      const onPlaying = () => {
        if (runEpoch !== this.epoch) return;
        this.verifiedUrls.add(url);
        callbacks?.onPlayStarted?.(url);
        finishStart(true);
      };

      const onEnded = () => {
        if (runEpoch !== this.epoch) return;
        this.stop();
        callbacks?.onEnded?.();
      };

      const onError = () => {
        if (runEpoch !== this.epoch) return;
        this.unavailableUrls.add(url);
        this.verifiedUrls.delete(url);
        this.stop();
        if (!settled) {
          callbacks?.onFallbackToSpeech?.();
          finishStart(false);
        } else {
          callbacks?.onEnded?.();
        }
      };

      audio.addEventListener('playing', onPlaying);
      audio.addEventListener('ended', onEnded);
      audio.addEventListener('error', onError);

      this.audio = audio;
      this.cleanupFn = () => {
        try {
          audio.removeEventListener('playing', onPlaying);
          audio.removeEventListener('ended', onEnded);
          audio.removeEventListener('error', onError);
          audio.pause();
          audio.currentTime = 0;
          audio.src = '';
        } catch {
          // Ignore teardown errors
        }
      };

      try {
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (runEpoch !== this.epoch) return;
            this.verifiedUrls.add(url);
            callbacks?.onPlayStarted?.(url);
            finishStart(true);
          }).catch(() => {
            if (runEpoch !== this.epoch) return;
            this.unavailableUrls.add(url);
            this.stop();
            callbacks?.onFallbackToSpeech?.();
            finishStart(false);
          });
        }
      } catch {
        this.unavailableUrls.add(url);
        this.stop();
        callbacks?.onFallbackToSpeech?.();
        finishStart(false);
      }
    });
  }
}
