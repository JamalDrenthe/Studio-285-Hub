// Web Audio API synthesizer & real-time AnalyserNode engine for Studio 285
// Plays musical synth/beat loops tuned to the selected track's BPM & musical key
// and exposes live frequency + level data for 60fps canvas visualizers.

export interface PlaybackConfig {
  id: string;
  bpm: number;
  musicalKey: string;
  variant?: 'default' | 'pollA' | 'pollB' | 'voice';
  mutedTracks?: Set<string>;
  masterVolume?: number; // 0 to 1
}

const KEY_ROOT_HZ: Record<string, number> = {
  Am: 220.0,
  Dm: 146.83,
  Em: 164.81,
  Cm: 130.81,
  Fm: 174.61,
  Gm: 196.0,
};

class DemoAudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private currentConfig: PlaybackConfig | null = null;
  private active = false;
  private freqBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(128));

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.82;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.freqBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public start(config: PlaybackConfig): void {
    this.stop();
    this.currentConfig = config;
    this.active = true;
    this.stepIndex = 0;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const vol = config.masterVolume ?? 0.72;
    this.masterGain.gain.setTargetAtTime(Math.max(0.01, vol * 0.36), ctx.currentTime, 0.03);

    const sixteenthMs = Math.max(85, Math.round((60 / Math.max(60, config.bpm) / 4) * 1000));
    this.triggerStep();
    this.stepTimer = window.setInterval(() => {
      this.triggerStep();
    }, sixteenthMs);
  }

  public updateConfig(partial: Partial<PlaybackConfig>): void {
    if (!this.currentConfig) return;
    this.currentConfig = { ...this.currentConfig, ...partial };
    if (partial.masterVolume !== undefined && this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        Math.max(0.001, partial.masterVolume * 0.36),
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public stop(): void {
    this.active = false;
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this.currentConfig = null;
  }

  public isPlaying(id?: string): boolean {
    if (!this.active) return false;
    if (!id) return true;
    return this.currentConfig?.id === id;
  }

  public getCurrentId(): string | null {
    return this.active ? this.currentConfig?.id ?? null : null;
  }

  public playCalibrationClick(): number {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return 12.4;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.045);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
    const baseMs = (ctx.baseLatency || 0.0058) * 1000;
    const outMs = ((ctx as AudioContext & { outputLatency?: number }).outputLatency || 0.0084) * 1000;
    return Number((baseMs + outMs).toFixed(1));
  }

  public getFrequencyData(): Uint8Array {
    if (this.analyser && this.active) {
      this.analyser.getByteFrequencyData(this.freqBuffer);
      // Blend gentle fallback energy so headless browsers without audio hardware still show lively motion
      let sum = 0;
      for (let i = 0; i < 24; i++) sum += this.freqBuffer[i];
      if (sum > 20) {
        return this.freqBuffer;
      }
    }
    const t = performance.now() * 0.0032;
    const synthetic = new Uint8Array(128);
    const energy = this.active ? 1 : 0.24;
    for (let i = 0; i < synthetic.length; i++) {
      const wave =
        Math.sin(t * 1.4 + i * 0.24) * 0.45 +
        Math.cos(t * 2.3 - i * 0.14) * 0.35 +
        0.5;
      const taper = Math.max(0.15, 1 - i / 128);
      synthetic[i] = Math.min(255, Math.max(8, Math.round(wave * taper * 215 * energy)));
    }
    return synthetic;
  }

  private triggerStep(): void {
    if (!this.ctx || !this.masterGain || !this.currentConfig || !this.active) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const step = this.stepIndex % 16;
    const root = KEY_ROOT_HZ[this.currentConfig.musicalKey] ?? 220;
    const minorScale = [1, 1.1892, 1.3348, 1.4983, 1.7818, 2];
    const variant = this.currentConfig.variant ?? 'default';

    // Kick on 0, 4, 8, 12 (or syncopated on 10)
    if (step === 0 || step === 4 || step === 8 || step === 12 || (step === 10 && variant !== 'pollB')) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(112, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.11);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    // Crisp hi-hat tick on off-beats
    if (step % 2 === 1) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(6400 + (step % 4) * 420, now);
      filter.type = 'highpass';
      filter.frequency.value = 5000;
      gain.gain.setValueAtTime(step % 4 === 3 ? 0.06 : 0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.04);
    }

    // Atmospheric chord pad on step 0 and 8
    if (step === 0 || step === 8) {
      const chordIntervals = step === 0 ? [1, 1.1892, 1.4983] : [0.8909, 1.1892, 1.3348];
      const filterCutoff = variant === 'pollB' ? 880 : 1650;
      const decaySec = variant === 'pollB' ? 0.45 : 0.95;

      chordIntervals.forEach((ratio) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = variant === 'voice' ? 'sine' : 'sawtooth';
        osc.frequency.setValueAtTime(root * ratio, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterCutoff, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.07, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + decaySec);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now);
        osc.stop(now + decaySec + 0.05);
      });
    }

    // Melodic vocal/arp pluck accent
    if (step === 2 || step === 6 || step === 11 || step === 14) {
      const degree = minorScale[(this.stepIndex + step) % minorScale.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(root * 2 * degree, now);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    this.stepIndex += 1;
  }
}

export const demoAudioEngine = new DemoAudioEngine();
