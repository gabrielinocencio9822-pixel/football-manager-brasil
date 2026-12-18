import { GameSettings, loadGameSettings } from './gameSettings';

export type RefereeWhistleKind =
  | boolean
  | 'start'
  | 'halftime'
  | 'fulltime'
  | 'foul'
  | 'offside'
  | 'out'
  | 'penalty';

export type CrowdReactionKind =
  | 'chance'
  | 'save'
  | 'miss'
  | 'anticipation'
  | 'foul'
  | 'goal';

export function shouldAllowSoundEvent(
  lastTimestampMs: number | undefined,
  nowMs: number,
  cooldownMs: number
): boolean {
  if (lastTimestampMs === undefined) return true;
  return nowMs - lastTimestampMs >= cooldownMs;
}

/**
 * Classic PS2 Sports Broadcast & Realistic Match Audio Engine
 * - Separate gain paths for Music, Match SFX, Stadium Crowd Reactions, and pt-BR Narration
 * - Cooldown-based deduplication to eliminate overlapping/repeated audio bursts
 * - Realistic Web Audio procedural synthesis (zero external audio dependencies)
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private isMusicPlaying = false;
  private stepIndex = 0;
  private duckLevel = 1;
  private duckTimeout: number | null = null;
  private lastPlayedAt = new Map<string, number>();
  private lastGoalNarrationAt = 0;
  private settings: GameSettings = loadGameSettings();

  private canPlay(key: string, cooldownMs: number): boolean {
    const now = Date.now();
    const prev = this.lastPlayedAt.get(key);
    if (!shouldAllowSoundEvent(prev, now, cooldownMs)) {
      return false;
    }
    this.lastPlayedAt.set(key, now);
    return true;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.setValueAtTime(2350, this.ctx.currentTime);
      this.musicFilter.Q.setValueAtTime(0.55, this.ctx.currentTime);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.setValueAtTime(this.computeMusicGain(), this.ctx.currentTime);

      this.musicFilter.connect(this.musicBus);
      this.musicBus.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 2.0);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 2.0);
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuffer = b;
    return b;
  }

  private computeMusicGain(): number {
    if (!this.settings.musicEnabled) return 0;
    return Math.max(0, Math.min(0.36, this.settings.musicVolume * 0.24 * this.duckLevel));
  }

  private getSfxScale(): number {
    if (!this.settings.sfxEnabled) return 0;
    return Math.max(0, Math.min(1, this.settings.sfxVolume));
  }

  private getCrowdScale(): number {
    if (!this.settings.sfxEnabled) return 0;
    return Math.max(0, Math.min(1, this.settings.crowdVolume ?? 0.75));
  }

  private getNarrationScale(): number {
    if (!this.settings.sfxEnabled) return 0;
    return Math.max(0, Math.min(1, this.settings.narrationVolume ?? 0.85));
  }

  private updateMusicBusGain(fadeSec = 0.08): void {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const target = this.computeMusicGain();
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, now);
    this.musicBus.gain.linearRampToValueAtTime(target, now + fadeSec);
  }

  private duckMusicTemporarily(amount = 0.36, holdMs = 850): void {
    if (!this.isMusicPlaying) return;
    this.duckLevel = amount;
    this.updateMusicBusGain(0.04);
    if (this.duckTimeout !== null) {
      window.clearTimeout(this.duckTimeout);
    }
    this.duckTimeout = window.setTimeout(() => {
      this.duckLevel = 1;
      this.updateMusicBusGain(0.45);
      this.duckTimeout = null;
    }, holdMs);
  }

  public syncSettings(next: GameSettings): void {
    this.settings = next;
    this.updateMusicBusGain(0.06);
    if (!next.musicEnabled || next.musicVolume <= 0.01) {
      this.stopMenuMusic();
    }
    if (!next.sfxEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  public refreshSettings(): void {
    this.syncSettings(loadGameSettings());
  }

  public unlockAndStartMusicIfEnabled(): void {
    this.settings = loadGameSettings();
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.updateMusicBusGain(0.08);
    if (this.settings.musicEnabled && this.settings.musicVolume > 0.01 && !this.isMusicPlaying) {
      this.startMenuMusic();
    }
  }

  public startMenuMusic(): void {
    this.settings = loadGameSettings();
    if (!this.settings.musicEnabled || this.settings.musicVolume <= 0.01 || this.isMusicPlaying) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.musicFilter) return;

    this.isMusicPlaying = true;
    this.updateMusicBusGain(0.15);

    const stepMs = 121;
    const chords: number[][] = [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66, 392.0],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [164.81, 246.94, 293.66, 329.63],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [261.63, 329.63, 392.0, 523.25],
      [246.94, 293.66, 392.0, 493.88],
    ];
    const bassRoots = [
      110.0, 87.31, 130.81, 98.0, 110.0, 87.31, 73.42, 82.41,
      87.31, 98.0, 82.41, 110.0, 87.31, 98.0, 130.81, 123.47,
    ];
    const leadA1 = [523.25, 0, 659.25, 0, 783.99, 0, 659.25, 587.33, 523.25, 0, 440.0, 0, 523.25, 0, 587.33, 0];
    const leadA2 = [659.25, 0, 783.99, 0, 880.0, 0, 783.99, 659.25, 587.33, 0, 523.25, 0, 493.88, 0, 0, 0];
    const leadB1 = [698.46, 0, 783.99, 0, 880.0, 0, 783.99, 659.25, 587.33, 0, 659.25, 0, 783.99, 0, 0, 0];
    const leadB2 = [880.0, 0, 783.99, 659.25, 587.33, 0, 523.25, 0, 659.25, 0, 587.33, 0, 523.25, 0, 0, 0];

    const playStep = () => {
      if (!this.isMusicPlaying || !this.settings.musicEnabled) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const audio = this.ctx;
      const targetNode = this.musicFilter;
      if (!audio || !targetNode || audio.state !== 'running') return;

      const now = audio.currentTime;
      const bar = Math.floor(this.stepIndex / 16) % chords.length;
      const step = this.stepIndex % 16;
      const isSectionB = bar >= 8;

      if (step === 0 || step === 6 || step === 12) {
        const chord = chords[bar];
        const dur = step === 0 ? 0.56 : 0.34;
        for (let idx = 0; idx < chord.length; idx++) {
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(chord[idx], now);
          if (idx === 1) osc.detune.setValueAtTime(5, now);

          const peak = step === 0 ? 0.12 : 0.08;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(peak, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

          osc.connect(gain);
          gain.connect(targetNode);
          osc.start(now);
          osc.stop(now + dur + 0.03);
        }
      }

      if (step % 2 === 0) {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = 'triangle';
        const root = bassRoots[bar];
        const bassFreq =
          step === 2 || step === 10
            ? root * 2
            : step === 6 || step === 14
              ? root * 1.5
              : root;
        osc.frequency.setValueAtTime(bassFreq, now);
        const dur = step % 4 === 0 ? 0.19 : 0.13;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(step % 4 === 0 ? 0.23 : 0.16, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(targetNode);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }

      if (bar !== 7 && bar !== 15) {
        const phrase = isSectionB
          ? bar % 2 === 0
            ? leadB1
            : leadB2
          : bar % 2 === 0
            ? leadA1
            : leadA2;
        const leadFreq = phrase[step];
        if (leadFreq > 0) {
          const osc = audio.createOscillator();
          const osc2 = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = 'triangle';
          osc2.type = 'sine';
          osc.frequency.setValueAtTime(leadFreq, now);
          osc2.frequency.setValueAtTime(leadFreq, now);
          osc2.detune.setValueAtTime(6, now);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.078, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

          osc.connect(gain);
          osc2.connect(gain);
          gain.connect(targetNode);
          osc.start(now);
          osc2.start(now);
          osc.stop(now + 0.3);
          osc2.stop(now + 0.3);
        }
      }

      if (step === 0 || step === 4 || step === 8 || step === 12) {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(118, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        osc.connect(gain);
        gain.connect(targetNode);
        osc.start(now);
        osc.stop(now + 0.13);
      }

      if (this.noiseBuffer) {
        if (step === 4 || step === 12) {
          const src = audio.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = audio.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1850, now);
          bp.Q.setValueAtTime(0.9, now);
          const gain = audio.createGain();
          gain.gain.setValueAtTime(0.065, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
          src.connect(bp);
          bp.connect(gain);
          gain.connect(targetNode);
          src.start(now);
          src.stop(now + 0.095);
        } else if (step % 2 === 1 && (isSectionB || step % 4 === 2 || step === 7 || step === 15)) {
          const src = audio.createBufferSource();
          src.buffer = this.noiseBuffer;
          const hp = audio.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(6200, now);
          const gain = audio.createGain();
          gain.gain.setValueAtTime(0.022, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
          src.connect(hp);
          hp.connect(gain);
          gain.connect(targetNode);
          src.start(now);
          src.stop(now + 0.045);
        }
      }

      this.stepIndex = (this.stepIndex + 1) % 256;
    };

    this.musicTimer = window.setInterval(playStep, stepMs);
  }

  public stopMenuMusic(): void {
    this.isMusicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public getIsMusicPlaying(): boolean {
    return this.isMusicPlaying;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volumeScale = 1,
    delaySec = 0
  ): void {
    this.settings = loadGameSettings();
    const sfxScale = this.getSfxScale();
    if (sfxScale <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + Math.max(0, delaySec);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const vol = sfxScale * 0.16 * volumeScale;
    if (vol <= 0.001) return;

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), start + duration);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private playNoiseEnvelope(options: {
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
    attackSec: number;
    durationSec: number;
    peakGain: number;
    delaySec?: number;
  }): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (options.peakGain <= 0.0008) return;

    const now = ctx.currentTime + (options.delaySec || 0);
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = options.filterType;
    filter.frequency.setValueAtTime(options.freqStart, now);
    if (options.freqEnd !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, options.freqEnd), now + options.durationSec);
    }
    if (options.q !== undefined) {
      filter.Q.setValueAtTime(options.q, now);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(options.peakGain, now + options.attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + options.durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + options.durationSec + 0.03);
  }

  private schedulePeaWhistleBlow(
    ctx: AudioContext,
    delaySec: number,
    durationSec: number,
    baseHz: number,
    vol: number,
    trillRateHz = 40
  ): void {
    const start = ctx.currentTime + delaySec;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const masterGain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(baseHz, start);
    osc2.frequency.setValueAtTime(baseHz * 1.06, start);

    // Classic sports referee pea trill flutter
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(trillRateHz, start);
    lfoGain.gain.setValueAtTime(95, start);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    masterGain.gain.setValueAtTime(0.0001, start);
    masterGain.gain.linearRampToValueAtTime(vol, start + 0.018);
    masterGain.gain.setValueAtTime(vol * 0.94, start + Math.max(0.025, durationSec - 0.035));
    masterGain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    const osc2Atten = ctx.createGain();
    osc2Atten.gain.setValueAtTime(0.32, start);

    osc1.connect(masterGain);
    osc2.connect(osc2Atten);
    osc2Atten.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Subtle breath air burst on whistle attack
    this.playNoiseEnvelope({
      filterType: 'bandpass',
      freqStart: baseHz * 1.15,
      q: 2.2,
      attackSec: 0.015,
      durationSec: Math.min(0.18, durationSec),
      peakGain: vol * 0.24,
      delaySec,
    });

    lfo.start(start);
    osc1.start(start);
    osc2.start(start);
    lfo.stop(start + durationSec + 0.02);
    osc1.stop(start + durationSec + 0.02);
    osc2.stop(start + durationSec + 0.02);
  }

  public playMenuHover(): void {
    this.playTone(580, 740, 0.04, 'sine', 0.42);
  }

  public playMenuConfirm(): void {
    this.playTone(523.25, 783.99, 0.085, 'triangle', 0.85);
    this.playTone(783.99, 1046.5, 0.11, 'sine', 0.72, 0.055);
  }

  public playMenuBack(): void {
    this.playTone(440, 260, 0.085, 'triangle', 0.62);
  }

  public playTabSwitch(): void {
    this.playTone(620, 740, 0.05, 'sine', 0.48);
  }

  public playCoinToss(): void {
    this.duckMusicTemporarily(0.35, 1100);
    [880, 1174.66, 1396.91].forEach((freq, idx) => {
      this.playTone(freq, freq * 1.04, 0.09, 'sine', 0.65, idx * 0.095);
    });
  }

  public playKick(power = 0.7): void {
    if (!this.canPlay('kick', 95)) return;
    this.settings = loadGameSettings();
    const sfx = this.getSfxScale();
    if (sfx <= 0.001) return;
    const p = Math.max(0.25, Math.min(1.2, power));
    this.playTone(150 + p * 48, 46, 0.09, 'sine', 0.92 * p);
    this.playNoiseEnvelope({
      filterType: 'lowpass',
      freqStart: 1350 + p * 600,
      freqEnd: 280,
      attackSec: 0.004,
      durationSec: 0.065,
      peakGain: sfx * 0.09 * p,
    });
  }

  public playPostHit(): void {
    if (!this.canPlay('post', 320)) return;
    this.playTone(640, 320, 0.28, 'triangle', 1.0);
    this.playTone(960, 465, 0.22, 'sine', 0.48, 0.014);
    this.playTone(1420, 780, 0.14, 'sine', 0.22, 0.02);
  }

  public playNetImpact(power = 0.85): void {
    if (!this.canPlay('net_hit', 240)) return;
    this.settings = loadGameSettings();
    const sfx = this.getSfxScale();
    if (sfx <= 0.001) return;
    const p = Math.max(0.35, Math.min(1.3, power));

    // Distinct rope-mesh thwack + fabric rustle sweep as net billows
    this.playTone(115 + p * 25, 42, 0.11, 'triangle', 0.62 * p);
    this.playNoiseEnvelope({
      filterType: 'bandpass',
      freqStart: 1450,
      freqEnd: 390,
      q: 1.15,
      attackSec: 0.012,
      durationSec: 0.34,
      peakGain: sfx * 0.16 * p,
    });
    // Secondary trailing mesh sway rustle
    this.playNoiseEnvelope({
      filterType: 'bandpass',
      freqStart: 620,
      freqEnd: 260,
      q: 1.4,
      attackSec: 0.04,
      durationSec: 0.28,
      peakGain: sfx * 0.075 * p,
      delaySec: 0.16,
    });
  }

  public playDuelImpact(intensity = 0.7): void {
    if (!this.canPlay('duel', 260)) return;
    this.settings = loadGameSettings();
    const sfx = this.getSfxScale();
    if (sfx <= 0.001) return;
    const p = Math.max(0.3, Math.min(1.15, intensity));

    // Shoulder / boot ball dispute contact thud
    this.playTone(108, 44, 0.075, 'triangle', 0.7 * p);
    this.playNoiseEnvelope({
      filterType: 'lowpass',
      freqStart: 920,
      freqEnd: 220,
      attackSec: 0.005,
      durationSec: 0.075,
      peakGain: sfx * 0.08 * p,
    });
  }

  public playFoulImpact(severe = false): void {
    if (!this.canPlay('foul_impact', 360)) return;
    this.settings = loadGameSettings();
    const sfx = this.getSfxScale();
    if (sfx <= 0.001) return;
    const mult = severe ? 1.15 : 0.85;

    // Heavier tackle collision + turf cleat scrape
    this.playTone(96, 36, 0.11, 'triangle', 0.88 * mult);
    this.playNoiseEnvelope({
      filterType: 'bandpass',
      freqStart: 1200,
      freqEnd: 260,
      q: 0.85,
      attackSec: 0.008,
      durationSec: 0.16,
      peakGain: sfx * 0.11 * mult,
    });
  }

  public playInjuryAlert(): void {
    if (!this.canPlay('injury', 1800)) return;
    this.settings = loadGameSettings();
    const sfx = this.getSfxScale();
    if (sfx <= 0.001) return;

    this.duckMusicTemporarily(0.42, 1100);
    // Double referee stoppage whistle + gentle medical attention chime
    this.playWhistle('foul');
    this.playTone(587.33, 523.25, 0.14, 'sine', 0.55, 0.34);
    this.playTone(440, 440, 0.18, 'triangle', 0.45, 0.49);
  }

  public playWhistle(mode: RefereeWhistleKind = false): void {
    const key =
      mode === 'start' || mode === 'halftime' || mode === 'fulltime' || mode === 'penalty'
        ? `whistle_${mode}`
        : 'whistle_std';
    const minCd =
      mode === 'start' || mode === 'halftime' || mode === 'fulltime' ? 650 : 340;
    if (!this.canPlay(key, minCd)) return;

    this.settings = loadGameSettings();
    const sfx = this.getSfxScale();
    if (sfx <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.duckMusicTemporarily(0.32, 950);
    const vol = sfx * 0.085;

    if (mode === 'fulltime') {
      this.schedulePeaWhistleBlow(ctx, 0, 0.16, 2760, vol, 40);
      this.schedulePeaWhistleBlow(ctx, 0.22, 0.16, 2760, vol, 40);
      this.schedulePeaWhistleBlow(ctx, 0.44, 0.54, 2810, vol * 1.08, 43);
      return;
    }
    if (mode === 'halftime') {
      this.schedulePeaWhistleBlow(ctx, 0, 0.16, 2740, vol, 39);
      this.schedulePeaWhistleBlow(ctx, 0.22, 0.44, 2790, vol * 1.05, 42);
      return;
    }
    if (mode === 'penalty') {
      this.schedulePeaWhistleBlow(ctx, 0, 0.18, 2840, vol * 1.08, 44);
      this.schedulePeaWhistleBlow(ctx, 0.24, 0.46, 2880, vol * 1.12, 45);
      return;
    }
    if (mode === 'start') {
      this.schedulePeaWhistleBlow(ctx, 0, 0.4, 2770, vol * 1.04, 41);
      return;
    }
    if (mode === 'foul' || mode === true) {
      this.schedulePeaWhistleBlow(ctx, 0, 0.32, 2810, vol * 1.06, 44);
      return;
    }
    if (mode === 'offside') {
      this.schedulePeaWhistleBlow(ctx, 0, 0.22, 2750, vol * 0.94, 39);
      return;
    }
    if (mode === 'out') {
      this.schedulePeaWhistleBlow(ctx, 0, 0.13, 2700, vol * 0.78, 36);
      return;
    }
    this.schedulePeaWhistleBlow(ctx, 0, 0.18, 2740, vol * 0.92, 39);
  }

  public playCrowdReaction(kind: CrowdReactionKind): void {
    const cooldownMs =
      kind === 'goal' ? 3000 : kind === 'anticipation' ? 1150 : 950;
    if (!this.canPlay(`crowd_${kind}`, cooldownMs)) return;

    this.settings = loadGameSettings();
    const crowd = this.getCrowdScale();
    if (crowd <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (kind === 'goal') {
      this.duckMusicTemporarily(0.18, 2400);
      // Deep stadium roar bed + high cheer presence surge
      this.playNoiseEnvelope({
        filterType: 'bandpass',
        freqStart: 420,
        freqEnd: 780,
        q: 0.65,
        attackSec: 0.14,
        durationSec: 1.85,
        peakGain: crowd * 0.22,
      });
      this.playNoiseEnvelope({
        filterType: 'bandpass',
        freqStart: 1250,
        freqEnd: 1650,
        q: 0.85,
        attackSec: 0.2,
        durationSec: 1.65,
        peakGain: crowd * 0.12,
        delaySec: 0.06,
      });
      return;
    }

    if (kind === 'anticipation') {
      this.playNoiseEnvelope({
        filterType: 'bandpass',
        freqStart: 500,
        freqEnd: 920,
        q: 0.95,
        attackSec: 0.12,
        durationSec: 0.58,
        peakGain: crowd * 0.085,
      });
      return;
    }

    if (kind === 'save') {
      // Surprised gasp followed by applause swell
      this.playNoiseEnvelope({
        filterType: 'bandpass',
        freqStart: 980,
        freqEnd: 620,
        q: 1.05,
        attackSec: 0.05,
        durationSec: 0.55,
        peakGain: crowd * 0.13,
      });
      this.playNoiseEnvelope({
        filterType: 'highpass',
        freqStart: 1650,
        attackSec: 0.08,
        durationSec: 0.45,
        peakGain: crowd * 0.045,
        delaySec: 0.18,
      });
      return;
    }

    if (kind === 'chance') {
      this.playNoiseEnvelope({
        filterType: 'bandpass',
        freqStart: 620,
        freqEnd: 1080,
        q: 0.85,
        attackSec: 0.08,
        durationSec: 0.72,
        peakGain: crowd * 0.115,
      });
      return;
    }

    if (kind === 'miss') {
      // Collective stadium sigh / "OOOH!" falling off
      this.playNoiseEnvelope({
        filterType: 'bandpass',
        freqStart: 880,
        freqEnd: 340,
        q: 1.15,
        attackSec: 0.06,
        durationSec: 0.75,
        peakGain: crowd * 0.11,
      });
      return;
    }

    // 'foul' -> tense protest / whistle reaction murmur
    this.playNoiseEnvelope({
      filterType: 'bandpass',
      freqStart: 540,
      freqEnd: 410,
      q: 0.9,
      attackSec: 0.07,
      durationSec: 0.6,
      peakGain: crowd * 0.09,
    });
  }

  public playGoalCheer(): void {
    if (!this.canPlay('goal_cheer', 2800)) return;
    this.settings = loadGameSettings();
    const sfx = this.getSfxScale();
    const crowd = this.getCrowdScale();
    if (sfx <= 0.001 && crowd <= 0.001) return;

    this.playCrowdReaction('goal');
    if (sfx > 0.001) {
      // Classic stadium goal celebration fanfare triad
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        this.playTone(freq, freq * 1.01, 0.3, 'triangle', 0.72, idx * 0.075);
      });
    }
  }

  public playGoalNarration(
    scorerName?: string,
    clubShortName?: string,
    forcePreview = false
  ): void {
    this.settings = loadGameSettings();
    if (!this.settings.sfxEnabled) return;

    const nowMs = Date.now();
    if (!forcePreview && nowMs - this.lastGoalNarrationAt < 3800) {
      return;
    }
    this.lastGoalNarrationAt = nowMs;

    this.duckMusicTemporarily(0.14, 3400);
    this.playGoalCheer();

    const narVol = this.getNarrationScale();
    if (narVol <= 0.02) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
      const cleanScorer = scorerName ? scorerName.trim().split(/\s+/).slice(-1)[0] : '';
      const cleanClub = clubShortName ? clubShortName.trim() : '';
      const callText = cleanScorer
        ? `GOOOOOOOL! É GOOOL${cleanClub ? ` do ${cleanClub}` : ''}! Marca ${cleanScorer}!`
        : 'GOOOOOOOL! QUE GOLAÇO!';

      const utter = new SpeechSynthesisUtterance(callText);
      utter.lang = 'pt-BR';
      utter.rate = 1.08;
      utter.pitch = 1.22;
      utter.volume = Math.min(1, narVol);

      const voices = synth.getVoices();
      const ptVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('pt-br')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
      if (ptVoice) utter.voice = ptVoice;

      synth.speak(utter);
    } catch {
      // Ignore speech synthesis errors on restricted browsers
    }
  }

  public playMatchCallout(text: string, cooldownMs = 4500): void {
    this.settings = loadGameSettings();
    const narVol = this.getNarrationScale();
    if (narVol <= 0.04) return;
    if (!this.canPlay('match_callout', cooldownMs)) return;
    // Never cut off an ongoing goal celebration call!
    if (Date.now() - this.lastGoalNarrationAt < 3400) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) return;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'pt-BR';
      utter.rate = 1.05;
      utter.pitch = 1.06;
      utter.volume = Math.min(1, narVol * 0.9);
      const voices = synth.getVoices();
      const ptVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('pt-br')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
      if (ptVoice) utter.voice = ptVoice;
      synth.speak(utter);
    } catch {
      // Ignore
    }
  }
}

export const soundEngine = new SoundEngine();
