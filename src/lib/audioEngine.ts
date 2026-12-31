/**
 * Synthesized Web Audio API sound engine for tactile scratch-off feedback,
 * foil/paper package tearing sounds, match chimes, and mega jackpot fanfare.
 */

import { WinTier } from '../types/ticket';

class ScratchAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private scratchGain: GainNode | null = null;
  private scratchFilter: BiquadFilterNode | null = null;
  private scratchSource: AudioBufferSourceNode | null = null;
  private isScratchPlaying = false;
  private tearGain: GainNode | null = null;
  private tearFilter: BiquadFilterNode | null = null;
  private tearSource: AudioBufferSourceNode | null = null;
  private isTearPlaying = false;
  private enabled = true;
  private lastScratchMoveAt = 0;
  private lastTearMoveAt = 0;
  private stopTimer: number | null = null;
  private tearStopTimer: number | null = null;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopScratch();
      this.stopTear();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      const gritty = Math.random() > 0.88 ? white * 1.45 : white * 0.72;
      lastOut = (lastOut + 0.35 * gritty) / 1.35;
      data[i] = Math.max(-1, Math.min(1, white * 0.55 + lastOut * 0.65));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /** Modulated continuous coin-on-foil scratch noise based on swipe speed */
  public updateScratch(speed: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.lastScratchMoveAt = performance.now();

    if (!this.isScratchPlaying) {
      const source = ctx.createBufferSource();
      source.buffer = this.ensureNoiseBuffer(ctx);
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2400, now);
      filter.Q.setValueAtTime(1.6, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.scratchSource = source;
      this.scratchFilter = filter;
      this.scratchGain = gain;
      this.isScratchPlaying = true;
    }

    const clamped = Math.min(1, Math.max(0.08, speed / 28));
    const targetGain = 0.045 + clamped * 0.095;
    const targetFreq = 1900 + clamped * 1900;

    this.scratchGain?.gain.setTargetAtTime(targetGain, now, 0.015);
    this.scratchFilter?.frequency.setTargetAtTime(targetFreq, now, 0.02);

    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
    }
    this.stopTimer = window.setTimeout(() => {
      if (performance.now() - this.lastScratchMoveAt > 65) {
        this.stopScratch();
      }
    }, 75);
  }

  public stopScratch(): void {
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (!this.isScratchPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;
    const source = this.scratchSource;
    const gain = this.scratchGain;
    this.scratchSource = null;
    this.scratchFilter = null;
    this.scratchGain = null;
    this.isScratchPlaying = false;

    if (gain) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.02);
    }
    if (source) {
      window.setTimeout(() => {
        try {
          source.stop();
          source.disconnect();
        } catch {
          // ignore
        }
      }, 90);
    }
  }

  /** Realistic crinkly paper/foil packaging tear sound modulated by drag progress/speed */
  public updateTear(speed: number, progress: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.lastTearMoveAt = performance.now();

    if (!this.isTearPlaying) {
      const source = ctx.createBufferSource();
      source.buffer = this.ensureNoiseBuffer(ctx);
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.setValueAtTime(0.9, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.tearSource = source;
      this.tearFilter = filter;
      this.tearGain = gain;
      this.isTearPlaying = true;
    }

    const clamped = Math.min(1, Math.max(0.15, speed / 22));
    // Ripping pitch climbs slightly as the seal gets close to snapping free
    const targetFreq = 1100 + progress * 1400 + clamped * 900;
    const targetGain = 0.09 + clamped * 0.14;

    this.tearFilter?.frequency.setTargetAtTime(targetFreq, now, 0.015);
    this.tearGain?.gain.setTargetAtTime(targetGain, now, 0.012);

    if (this.tearStopTimer !== null) {
      window.clearTimeout(this.tearStopTimer);
    }
    this.tearStopTimer = window.setTimeout(() => {
      if (performance.now() - this.lastTearMoveAt > 80) {
        this.stopTear();
      }
    }, 95);
  }

  public stopTear(): void {
    if (this.tearStopTimer !== null) {
      window.clearTimeout(this.tearStopTimer);
      this.tearStopTimer = null;
    }
    if (!this.isTearPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;
    const source = this.tearSource;
    const gain = this.tearGain;
    this.tearSource = null;
    this.tearFilter = null;
    this.tearGain = null;
    this.isTearPlaying = false;

    if (gain) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.025);
    }
    if (source) {
      window.setTimeout(() => {
        try {
          source.stop();
          source.disconnect();
        } catch {
          // ignore
        }
      }, 95);
    }
  }

  /** Crisp foil rip snap + gentle chime when the packaging bag finishes tearing open */
  public playTearComplete(): void {
    this.stopTear();
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Final crisp zip-rip burst
    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(4200, now + 0.16);
    filter.Q.setValueAtTime(0.85, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.24);

    // Subtle sparkle reveal chord
    this.playChimeNote(ctx, 659.25, now + 0.11, 0.28, 0.075);
    this.playChimeNote(ctx, 880, now + 0.18, 0.34, 0.085);
    this.playChimeNote(ctx, 1318.5, now + 0.25, 0.42, 0.09);
  }

  /** Crisp paper snap when picking/buying a new ticket */
  public playTicketDeal(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.08);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.13);
  }

  /** Subtle pop when an individual scratch cell finishes revealing */
  public playRevealPop(pitchStep = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 520 + (pitchStep % 6) * 45;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.38, now + 0.06);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /** Bright bell ding the instant a winning match is uncovered */
  public playMatchDing(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs = [1046.5, 1318.5];
    freqs.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const harmonic = ctx.createOscillator();
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);

      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.03, t);
      hGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

      osc.connect(gain);
      harmonic.connect(hGain);
      hGain.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      harmonic.start(t);
      osc.stop(t + 0.4);
      harmonic.stop(t + 0.22);
    });
  }

  /** Gentle downward tone for non-winning ticket completion */
  public playNoWin(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [330, 261.6];
    notes.forEach((freq, i) => {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  /** Celebratory fanfare tiered by win magnitude including dramatic mega jackpot */
  public playWinFanfare(tier: Exclude<WinTier, 'none'>): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (tier === 'small') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        this.playChimeNote(ctx, freq, now + idx * 0.085, 0.34, 0.11);
      });
      this.playCoinRattle(ctx, now + 0.22, 4);
      return;
    }

    if (tier === 'big') {
      const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
      const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52, 0.65];
      melody.forEach((freq, idx) => {
        this.playChimeNote(ctx, freq, now + times[idx], 0.5, 0.13);
      });
      this.playChimeNote(ctx, 261.63, now + 0.65, 0.9, 0.1, 'triangle');
      this.playCoinRattle(ctx, now + 0.26, 9);
      return;
    }

    if (tier === 'jackpot') {
      const chord1 = [523.25, 659.25, 783.99];
      const chord2 = [659.25, 783.99, 1046.5];
      const chord3 = [783.99, 1046.5, 1318.5, 1567.98];
      const seq = [
        { time: 0.0, notes: [523.25], dur: 0.22 },
        { time: 0.11, notes: [659.25], dur: 0.22 },
        { time: 0.22, notes: [783.99], dur: 0.25 },
        { time: 0.36, notes: chord1, dur: 0.45 },
        { time: 0.62, notes: chord2, dur: 0.45 },
        { time: 0.88, notes: chord3, dur: 1.1 },
      ];
      seq.forEach((step) => {
        step.notes.forEach((freq) => {
          this.playChimeNote(ctx, freq, now + step.time, step.dur, 0.11);
        });
      });
      this.playCoinRattle(ctx, now + 0.32, 16);
      return;
    }

    // Mega Jackpot triumphant symphony!
    const riser = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    riser.forEach((f, i) => {
      this.playChimeNote(ctx, f, now + i * 0.055, 0.25, 0.1 + i * 0.005);
    });
    const fanfare = [
      { time: 0.48, notes: [261.63, 523.25, 659.25, 783.99], dur: 0.38 },
      { time: 0.78, notes: [293.66, 587.33, 739.99, 880], dur: 0.38 },
      { time: 1.08, notes: [392, 783.99, 987.77, 1174.66], dur: 0.52 },
      { time: 1.48, notes: [261.63, 523.25, 783.99, 1046.5, 1318.5, 1567.98], dur: 1.45 },
    ];
    fanfare.forEach((step) => {
      step.notes.forEach((freq) => {
        this.playChimeNote(ctx, freq, now + step.time, step.dur, 0.1, freq < 400 ? 'triangle' : 'sine');
      });
    });
    this.playCoinRattle(ctx, now + 0.45, 26);
    this.playCoinRattle(ctx, now + 1.35, 20);
  }

  public playButtonClick(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  private playChimeNote(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'triangle'
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(volume * 0.25, startTime);
    oGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.6);

    osc.connect(gain);
    overtone.connect(oGain);
    oGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.03);
    overtone.stop(startTime + duration + 0.03);
  }

  private playCoinRattle(ctx: AudioContext, startTime: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const t = startTime + i * 0.055 + Math.random() * 0.025;
      const freq = 2500 + Math.random() * 1600;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.045);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.036, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    }
  }
}

export const audioEngine = new ScratchAudioEngine();
