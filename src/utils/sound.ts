import type { SoundPackId } from '../types/chess';

class ChessSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private soundPack: SoundPackId = 'wood';

  constructor() {
    try {
      const saved = localStorage.getItem('crownboard_muted');
      if (saved === 'true') {
        this.muted = true;
      }
      const savedPack = localStorage.getItem('crownboard_sound_pack') as SoundPackId | null;
      if (savedPack === 'wood' || savedPack === 'marble' || savedPack === 'minimal') {
        this.soundPack = savedPack;
      }
    } catch {
      // ignore storage errors
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      localStorage.setItem('crownboard_muted', String(mute));
    } catch {
      // ignore
    }
  }

  public getSoundPack(): SoundPackId {
    return this.soundPack;
  }

  public setSoundPack(pack: SoundPackId): void {
    this.soundPack = pack;
    try {
      localStorage.setItem('crownboard_sound_pack', pack);
    } catch {
      // ignore
    }
  }

  private playWoodTap(freqStart: number, freqEnd: number, duration: number, gainPeak: number, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    if (this.soundPack === 'marble') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqStart * 2.15, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd * 1.45, now + duration * 0.72);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1650, now);
      filter.Q.setValueAtTime(2.4, now);
    } else if (this.soundPack === 'minimal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqStart * 1.2, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd * 1.1, now + duration * 0.65);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, now);
      gainPeak *= 0.6;
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playMove(): void {
    this.playWoodTap(210, 95, 0.065, 0.28);
  }

  public playPremove(): void {
    this.playWoodTap(320, 240, 0.045, 0.14);
  }

  public playCapture(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    // Crisp impact transient + woody body
    this.playWoodTap(340, 110, 0.075, 0.36);

    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.035);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playCastle(): void {
    this.playWoodTap(215, 95, 0.06, 0.26, 0);
    this.playWoodTap(245, 110, 0.06, 0.25, 0.085);
  }

  public playCheck(): void {
    this.playWoodTap(230, 105, 0.07, 0.25);
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playPromote(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    });
  }

  public playGameStart(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const notes = [392, 523.25];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    });
  }

  public playGameEnd(isWin: boolean): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const notes = isWin ? [392, 493.88, 587.33, 783.99] : [392, 349.23, 311.13];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }

  public playLowTime(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const chessSound = new ChessSoundEngine();
