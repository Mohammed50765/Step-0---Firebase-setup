/**
 * MAYDAN 6V6 — OPTIONAL TACTICAL STUDIO WEB AUDIO SFX
 * 100% code-generated ultra-subtle Web Audio sound effects (0 KB external audio files):
 * - Short frame-change tick
 * - Soft ball-pass whoosh
 * - Soft start / end tactical whistle
 *
 * Strictly created ONLY after explicit user interaction, muted cleanly on demand,
 * and automatically disabled in Data Saver (⚡) and prefers-reduced-motion: reduce.
 */

import { getSharedAudioContext } from './ui/entryAudio';

export class TacticalSfxEngine {
  private unlocked = false;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = Boolean(enabled);
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Must be called inside a user gesture (click/tap) before any SFX can play.
   */
  public unlockFromGesture(): void {
    if (this.isSuppressedByEnvironment()) return;
    this.unlocked = true;
    try {
      const ctx = getSharedAudioContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
    } catch {
      // Fail silently
    }
  }

  private isSuppressedByEnvironment(): boolean {
    if (typeof document !== 'undefined' && document.body.classList.contains('data-saver')) {
      return true;
    }
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          return true;
        }
      } catch {
        // Ignore matchMedia issues
      }
    }
    return false;
  }

  private getReadyContext(): AudioContext | null {
    if (!this.enabled || !this.unlocked || this.isSuppressedByEnvironment()) {
      return null;
    }
    const ctx = getSharedAudioContext();
    if (!ctx || ctx.state === 'closed') return null;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  }

  /**
   * 1. Crisp, ultra-soft 18ms click on frame change.
   */
  public playFrameClick(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1120, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.018);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.03, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.026);
    } catch {
      // Silent no-op
    }
  }

  /**
   * 2. Gentle 120ms filtered air "whoosh" when the ball moves along a pass trajectory.
   */
  public playBallWhoosh(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dur = 0.12;
      const sampleRate = ctx.sampleRate || 44100;
      const frameCount = Math.max(128, Math.floor(sampleRate * dur));
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        // Soft shaped noise envelope
        const env = Math.sin((i / frameCount) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.35;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1350, now + dur * 0.65);
      filter.frequency.exponentialRampToValueAtTime(620, now + dur);
      filter.Q.setValueAtTime(1.6, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.038, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.01);
    } catch {
      // Silent no-op
    }
  }

  /**
   * 3. Low-volume referee-style whistle at start (single crisp note) or end (short double note).
   */
  public playWhistle(kind: 'start' | 'end'): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const playBlast = (offsetSec: number, durationSec: number) => {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'sine';
        osc2.type = 'sine';
        // Classic soft whistle pair (~2780Hz + slight beat frequency)
        osc1.frequency.setValueAtTime(2760, now + offsetSec);
        osc2.frequency.setValueAtTime(2815, now + offsetSec);

        gain.gain.setValueAtTime(0.0001, now + offsetSec);
        gain.gain.linearRampToValueAtTime(0.022, now + offsetSec + 0.015);
        gain.gain.setValueAtTime(0.02, now + offsetSec + Math.max(0.02, durationSec - 0.03));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offsetSec + durationSec);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);

        osc1.start(now + offsetSec);
        osc2.start(now + offsetSec);
        osc1.stop(now + offsetSec + durationSec + 0.01);
        osc2.stop(now + offsetSec + durationSec + 0.01);
      };

      if (kind === 'start') {
        playBlast(0, 0.13);
      } else {
        playBlast(0, 0.09);
        playBlast(0.13, 0.16);
      }
    } catch {
      // Silent no-op
    }
  }
}
