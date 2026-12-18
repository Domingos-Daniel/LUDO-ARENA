import { StorageService } from './StorageService';

export type SoundEffect =
  | 'button'
  | 'diceRoll'
  | 'diceResult'
  | 'pieceMove'
  | 'pieceLand'
  | 'capture'
  | 'killScarab'
  | 'killLeviathan'
  | 'killPhoenix'
  | 'killOni'
  | 'killGolem'
  | 'killWyrm'
  | 'sfx_scarab_dash'
  | 'sfx_scarab_win'
  | 'sfx_jubilee_chime'
  | 'sfx_scarab_beam'
  | 'sfx_fatality_temporal'
  | 'sfx_leviathan_wave'
  | 'sfx_leviathan_win'
  | 'sfx_jubilee_splash'
  | 'sfx_leviathan_whirlpool'
  | 'sfx_fatality_abyss'
  | 'sfx_phoenix_flap'
  | 'sfx_phoenix_win'
  | 'sfx_jubilee_firework'
  | 'sfx_phoenix_supernova'
  | 'sfx_fatality_supernova'
  | 'sfx_oni_stomp'
  | 'sfx_oni_win'
  | 'sfx_jubilee_roar'
  | 'sfx_oni_slam'
  | 'sfx_fatality_kanabo'
  | 'sfx_golem_thud'
  | 'sfx_golem_win'
  | 'sfx_jubilee_crystal'
  | 'sfx_golem_implosion'
  | 'sfx_fatality_gravity'
  | 'sfx_wyrm_slither'
  | 'sfx_wyrm_win'
  | 'sfx_jubilee_hiss'
  | 'sfx_wyrm_acid'
  | 'sfx_fatality_acid'
  | 'confettiPop'
  | 'shield'
  | 'boost'
  | 'reroll'
  | 'freeze'
  | 'timer'
  | 'finish'
  | 'victory';

export type MusicTheme = 'MENU' | 'ARENA';

// Driving 8-Bar (128-step x 16th note) Heroic Exotic Realms D-Minor / Phrygian Soundtrack
const PROGRESSION_ROOTS_8 = [
  73.42, // Bar 1: D2
  65.41, // Bar 2: C2
  58.27, // Bar 3: Bb1
  55.0,  // Bar 4: A1
  73.42, // Bar 5: D2
  87.31, // Bar 6: F2
  98.0,  // Bar 7: G2
  55.0,  // Bar 8: A1 (turnaround)
];

const BAR_CHORDS_8: number[][] = [
  [146.83, 220.0, 261.63, 349.23], // Dm7
  [130.81, 196.0, 233.08, 293.66], // C7sus / Cm
  [116.54, 174.61, 220.0, 293.66], // Bbmaj7
  [110.0, 164.81, 220.0, 277.18],  // A7
  [146.83, 220.0, 293.66, 349.23], // Dm
  [174.61, 220.0, 261.63, 349.23], // Fmaj
  [196.0, 233.08, 293.66, 392.0],  // Gm7
  [110.0, 164.81, 220.0, 277.18],  // A7 tension turnaround
];

// Evolving 128-step (8-bar) High-Energy Arena Battle Lead Melody (0 = rest)
const ARENA_LEAD_128: number[] = [
  // Bar 1 (Dm) - fierce battle motif
  587.33, 0, 698.46, 0, 659.25, 587.33, 0, 880.0, 0, 783.99, 698.46, 0, 659.25, 0, 523.25, 0,
  // Bar 2 (C) - syncopated answer
  523.25, 0, 659.25, 0, 587.33, 523.25, 0, 783.99, 0, 698.46, 659.25, 0, 587.33, 0, 440.0, 0,
  // Bar 3 (Bb) - climbing tension
  466.16, 0, 587.33, 0, 698.46, 0, 880.0, 0, 783.99, 0, 698.46, 659.25, 587.33, 0, 659.25, 0,
  // Bar 4 (A7) - heroic spike
  554.37, 0, 659.25, 0, 880.0, 0, 1046.5, 880.0, 783.99, 698.46, 659.25, 0, 554.37, 0, 440.0, 0,
  // Bar 5 (Dm lift) - energetic octave leap
  587.33, 0, 880.0, 0, 783.99, 0, 698.46, 659.25, 587.33, 0, 698.46, 0, 880.0, 0, 1046.5, 0,
  // Bar 6 (F) - triumphant crest
  880.0, 0, 1046.5, 0, 1174.66, 1046.5, 0, 880.0, 0, 783.99, 698.46, 0, 659.25, 0, 587.33, 0,
  // Bar 7 (Gm) - driving momentum
  783.99, 0, 698.46, 587.33, 783.99, 0, 932.33, 0, 880.0, 0, 783.99, 698.46, 587.33, 0, 698.46, 0,
  // Bar 8 (A7 turnaround) - fierce climax cascade
  880.0, 0, 1108.73, 0, 1046.5, 880.0, 783.99, 0, 698.46, 659.25, 587.33, 554.37, 440.0, 554.37, 659.25, 0,
];

// Exotic Realms sparkling marimba/harp counter-arpeggio (plays offbeat 16ths in Arena)
const ARENA_ARP_PATTERN = [0, 2, 1, 3, 0, 2, 3, 1];

// Adventurous rhythmic Menu Arpeggio + Hook (64-step)
const MENU_LEAD_64: number[] = [
  587.33, 0, 440.0, 523.25, 587.33, 0, 698.46, 0, 659.25, 0, 587.33, 0, 523.25, 0, 440.0, 0,
  523.25, 0, 392.0, 440.0, 523.25, 0, 659.25, 0, 587.33, 0, 523.25, 0, 440.0, 0, 392.0, 0,
  466.16, 0, 349.23, 440.0, 587.33, 0, 698.46, 0, 659.25, 0, 587.33, 0, 523.25, 440.0, 523.25, 0,
  554.37, 0, 440.0, 554.37, 659.25, 0, 880.0, 0, 783.99, 0, 659.25, 0, 554.37, 0, 440.0, 0,
];

export class AudioService {
  private static instance: AudioService;
  private ctx: AudioContext | null = null;
  private isInitialized = false;

  // Master & Bus Nodes (DynamicsCompressor eliminates clipping & keeps mix balanced)
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Web Audio Lookahead Scheduler State (prevents UI/Phaser frame jitter & audio stalls)
  private currentTheme: MusicTheme = 'MENU';
  private isMusicPlaying = false;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private nextNoteTime = 0;

  public static getInstance(): AudioService {
    if (!AudioService.instance) {
      AudioService.instance = new AudioService();
    }
    return AudioService.instance;
  }

  public init(): void {
    if (this.isInitialized) return;
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();

      this.setupAudioGraph();

      if (this.ctx.state === 'suspended') {
        const resume = () => {
          this.ctx?.resume().then(() => {
            if (!this.isMusicPlaying && !this.isMusicMuted()) {
              this.startMusic(this.currentTheme);
            }
          });
          window.removeEventListener('click', resume);
          window.removeEventListener('touchstart', resume);
        };
        window.addEventListener('click', resume);
        window.addEventListener('touchstart', resume);
      }

      this.isInitialized = true;
    } catch (e) {
      console.warn('Web Audio not supported or failed to initialize', e);
    }
  }

  private getNoiseBuffer(durationSec = 1.2): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer && this.noiseBuffer.duration >= durationSec) return this.noiseBuffer;

    const length = Math.floor(this.ctx.sampleRate * Math.max(1.2, durationSec));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private setupAudioGraph(): void {
    if (!this.ctx || this.musicBus) return;

    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
    compressor.knee.setValueAtTime(14, this.ctx.currentTime);
    compressor.ratio.setValueAtTime(4.5, this.ctx.currentTime);
    compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
    compressor.release.setValueAtTime(0.18, this.ctx.currentTime);
    compressor.connect(this.ctx.destination);

    const sfxBus = this.ctx.createGain();
    sfxBus.gain.setValueAtTime(1.0, this.ctx.currentTime);
    sfxBus.connect(compressor);
    this.sfxBus = sfxBus;

    const musicBus = this.ctx.createGain();
    const vol = StorageService.getInstance().getSettings().musicVolume;
    musicBus.gain.setValueAtTime(Math.max(0, vol) * 0.34, this.ctx.currentTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(5200, this.ctx.currentTime);
    filter.Q.setValueAtTime(0.9, this.ctx.currentTime);

    // Tempo-synced stereo-feel echo delay for lush arena atmosphere
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.227, this.ctx.currentTime); // Dotted 8th @ 132 BPM

    const feedback = this.ctx.createGain();
    feedback.gain.setValueAtTime(0.18, this.ctx.currentTime);

    const wetGain = this.ctx.createGain();
    wetGain.gain.setValueAtTime(0.18, this.ctx.currentTime);

    filter.connect(musicBus);
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
    wetGain.connect(musicBus);
    musicBus.connect(compressor);

    this.musicBus = musicBus;
    this.musicFilter = filter;
  }

  private getSfxTarget(): AudioNode {
    return this.sfxBus || this.ctx!.destination;
  }

  public isMusicMuted(): boolean {
    return StorageService.getInstance().getSettings().musicVolume <= 0;
  }

  public toggleMusic(): boolean {
    const storage = StorageService.getInstance();
    const currentlyMuted = this.isMusicMuted();
    const nextVol = currentlyMuted ? 0.65 : 0;
    storage.saveSettings({ musicVolume: nextVol });
    this.refreshMusicVolume();

    if (nextVol > 0) {
      this.startMusic(this.currentTheme);
    } else {
      this.stopMusic();
    }
    return nextVol > 0;
  }

  public refreshMusicVolume(): void {
    if (!this.ctx || !this.musicBus) return;
    const vol = StorageService.getInstance().getSettings().musicVolume;
    const target = Math.max(0, vol) * 0.34;
    this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  private duckMusicTemporarily(durationSec = 1.2): void {
    if (!this.ctx || !this.musicBus || this.isMusicMuted()) return;
    const vol = StorageService.getInstance().getSettings().musicVolume;
    const normal = Math.max(0, vol) * 0.34;
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(normal * 0.28, now, 0.04);
    this.musicBus.gain.setTargetAtTime(normal, now + durationSec * 0.72, 0.22);
  }

  public startMusic(theme: MusicTheme = this.currentTheme): void {
    const themeChanged = this.currentTheme !== theme;
    this.currentTheme = theme;

    if (this.isMusicMuted()) {
      this.stopMusic();
      return;
    }

    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;

    this.setupAudioGraph();
    this.refreshMusicVolume();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.isMusicPlaying && !themeChanged) {
      return;
    }

    this.stopMusic();
    this.isMusicPlaying = true;
    this.musicStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.04;

    // 25ms lookahead scheduler schedules sample-accurate Web Audio notes 150ms ahead
    // so Phaser animations/GC never cause stuttering or drift.
    this.scheduleLookaheadNotes();
    this.musicTimer = setInterval(() => this.scheduleLookaheadNotes(), 25);
  }

  public stopMusic(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.isMusicPlaying = false;
  }

  private scheduleLookaheadNotes(): void {
    if (!this.ctx || !this.musicFilter || !this.isMusicPlaying || this.isMusicMuted()) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    // Recover gracefully if browser tab was suspended/throttled
    if (this.nextNoteTime < now - 0.25) {
      this.nextNoteTime = now + 0.03;
    }

    const bpm = this.currentTheme === 'MENU' ? 116 : 132;
    const stepSec = 60 / bpm / 4; // 16th note duration
    const scheduleAheadSec = 0.15;

    let guard = 0;
    while (this.nextNoteTime < now + scheduleAheadSec && guard < 8) {
      if (this.currentTheme === 'MENU') {
        this.scheduleMenuStep(this.musicStep, this.nextNoteTime, stepSec);
      } else {
        this.scheduleArenaStep(this.musicStep, this.nextNoteTime, stepSec);
      }
      this.nextNoteTime += stepSec;
      this.musicStep++;
      guard++;
    }
  }

  private scheduleMenuStep(rawStep: number, when: number, stepSec: number): void {
    const step = rawStep % 64;
    const stepInBar = step % 16;
    const bar = Math.floor(step / 16);
    const root = PROGRESSION_ROOTS_8[bar];
    const chord = BAR_CHORDS_8[bar];

    // Warm rhythmic pad pulses
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
      chord.slice(0, 3).forEach((freq) => {
        this.playSynthVoice(freq, when, stepInBar === 0 ? stepSec * 4.2 : stepSec * 2.2, 0.055, 'triangle', 1700);
      });
    }

    // Gentle adventure kick
    if (stepInBar === 0 || stepInBar === 8 || stepInBar === 10) {
      this.playPunchyKick(when, stepInBar === 0 ? 0.34 : 0.24);
    }

    // Crisp backbeat
    if (stepInBar === 4 || stepInBar === 12) {
      this.playCrispSnare(when, 0.14);
    }

    // Crisp shaker groove
    if (step % 2 === 0 || stepInBar === 15) {
      this.playHiHat(when, stepInBar % 4 === 2 ? 0.075 : 0.036, stepInBar % 4 === 2 ? 0.065 : 0.026);
    }

    // Bouncy octave bassline
    if (stepInBar % 2 === 0) {
      const bassHz = stepInBar % 4 === 2 ? root * 2 : root;
      this.playBassNote(bassHz, when, stepSec * 1.5, 0.16);
    }

    // Crystalline menu melody hook
    const leadHz = MENU_LEAD_64[step];
    if (leadHz > 0) {
      this.playSynthVoice(leadHz, when, stepSec * 1.85, 0.11, 'sawtooth', 3000);
      this.playSynthVoice(leadHz * 1.003, when, stepSec * 1.85, 0.055, 'triangle', 4000);
    }
  }

  private scheduleArenaStep(rawStep: number, when: number, stepSec: number): void {
    const step = rawStep % 128;
    const stepInBar = step % 16;
    const bar = Math.floor(step / 16);
    const root = PROGRESSION_ROOTS_8[bar];
    const chord = BAR_CHORDS_8[bar];

    // 1) Driving four-on-the-floor battle kick + syncopated action pickups
    if (
      stepInBar % 4 === 0 ||
      ((bar === 1 || bar === 5) && stepInBar === 10) ||
      ((bar === 3 || bar === 7) && stepInBar === 14)
    ) {
      this.playPunchyKick(when, stepInBar === 0 ? 0.44 : 0.34);
    }

    // 2) Snappy Arena snare + energetic bar-4 / bar-8 drum fill
    if (stepInBar === 4 || stepInBar === 12) {
      this.playCrispSnare(when, 0.21);
    } else if (bar === 7 && (stepInBar === 14 || stepInBar === 15)) {
      this.playCrispSnare(when, stepInBar === 14 ? 0.13 : 0.18);
    } else if (stepInBar === 15 && bar % 2 === 1) {
      this.playCrispSnare(when, 0.08);
    }

    // 3) Tight 16th-note hi-hats with accented offbeats
    const isOffbeat = stepInBar % 4 === 2;
    this.playHiHat(when, isOffbeat ? 0.09 : 0.04, isOffbeat ? 0.065 : 0.025);

    // 4) Rolling octave synth bass (clean punchy groove without mud)
    if (step % 2 === 0 || stepInBar === 11 || stepInBar === 15) {
      const octaveBoost = stepInBar % 4 === 2 || stepInBar === 11 ? 2 : 1;
      const gain = step % 2 === 0 ? 0.22 : 0.15;
      this.playBassNote(root * octaveBoost, when, stepSec * 1.35, gain);
    }

    // 5) Exotic Realms marimba/crystal counter-arpeggio on 16th offbeats
    if (stepInBar % 2 === 1) {
      const chordIdx = ARENA_ARP_PATTERN[(stepInBar >> 1) % ARENA_ARP_PATTERN.length];
      const arpHz = chord[chordIdx % chord.length] * 2;
      this.playSynthVoice(arpHz, when, stepSec * 1.1, 0.062, 'triangle', 4600);
    }

    // 6) Syncopated arena power chord stabs
    if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
      chord.slice(0, 3).forEach((freq) => {
        this.playSynthVoice(freq, when, stepSec * 1.5, 0.055, 'sawtooth', 2300);
      });
    }

    // 7) Dynamic 8-bar battle lead melody
    const leadHz = ARENA_LEAD_128[step];
    if (leadHz > 0) {
      this.playSynthVoice(leadHz, when, stepSec * 1.9, 0.125, 'sawtooth', 3900);
      this.playSynthVoice(leadHz * 0.5, when, stepSec * 1.6, 0.055, 'square', 2200);
    }
  }

  private playSynthVoice(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    wave: OscillatorType,
    cutoffHz: number
  ): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cutoffHz, startTime);
    filt.frequency.exponentialRampToValueAtTime(Math.max(420, cutoffHz * 0.35), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.025);
  }

  private playBassNote(freq: number, startTime: number, duration: number, peakGain: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(980, startTime);
    filt.frequency.exponentialRampToValueAtTime(185, startTime + duration);
    filt.Q.setValueAtTime(3.0, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playPunchyKick(startTime: number, peakGain: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.1);

    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.16);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + 0.17);
  }

  private playCrispSnare(startTime: number, peakGain: number): void {
    if (!this.ctx || !this.musicBus) return;
    const buf = this.getNoiseBuffer(0.3);
    if (buf) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2350, startTime);
      filter.Q.setValueAtTime(0.85, startTime);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(peakGain, startTime);
      nGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.12);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.musicBus);
      noise.start(startTime);
      noise.stop(startTime + 0.13);
    }

    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(215, startTime);
    body.frequency.exponentialRampToValueAtTime(108, startTime + 0.055);
    bGain.gain.setValueAtTime(peakGain * 0.65, startTime);
    bGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.075);
    body.connect(bGain);
    bGain.connect(this.musicBus);
    body.start(startTime);
    body.stop(startTime + 0.085);
  }

  private playHiHat(startTime: number, peakGain: number, duration: number): void {
    if (!this.ctx || !this.musicBus) return;
    const buf = this.getNoiseBuffer(0.2);
    if (!buf) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7600, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    noise.start(startTime);
    noise.stop(startTime + duration + 0.01);
  }

  private scheduleTone(
    startTime: number,
    duration: number,
    freqStart: number,
    freqEnd: number,
    peakGain: number,
    wave: OscillatorType = 'sine',
    filterFreq?: number,
    filterType: BiquadFilterType = 'lowpass',
    filterQ = 1.5
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + Math.max(0.015, duration));

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peakGain), startTime + Math.min(0.025, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    if (filterFreq) {
      const filt = this.ctx.createBiquadFilter();
      filt.type = filterType;
      filt.frequency.setValueAtTime(filterFreq, startTime);
      filt.Q.setValueAtTime(filterQ, startTime);
      osc.connect(filt);
      filt.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(this.getSfxTarget());
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private scheduleNoiseSweep(
    startTime: number,
    duration: number,
    freqStart: number,
    freqEnd: number,
    peakGain: number,
    filterType: BiquadFilterType = 'bandpass',
    Q = 1.6
  ): void {
    if (!this.ctx) return;
    const buf = this.getNoiseBuffer(duration + 0.05);
    if (!buf) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filt = this.ctx.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(Math.max(40, freqStart), startTime);
    filt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + Math.max(0.02, duration));
    filt.Q.setValueAtTime(Q, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peakGain), startTime + Math.min(0.03, duration * 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.getSfxTarget());
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  public playSfx(effect: SoundEffect): void {
    const settings = StorageService.getInstance().getSettings();
    if (settings.sfxVolume <= 0) return;

    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;

    this.setupAudioGraph();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    try {
      const v = settings.sfxVolume;
      const now = this.ctx.currentTime;
      const target = this.getSfxTarget();

      switch (effect) {
        case 'button': {
          this.scheduleTone(now, 0.08, 460, 880, 0.14 * v, 'sine');
          break;
        }
        case 'diceRoll': {
          const clicks = [0, 0.04, 0.09, 0.15, 0.22, 0.3];
          clicks.forEach((timeOffset, idx) => {
            const pitch = 210 + Math.random() * 280;
            this.scheduleTone(
              now + timeOffset,
              0.035,
              pitch,
              85,
              (idx === clicks.length - 1 ? 0.34 : 0.18) * v,
              'triangle',
              850 + Math.random() * 550,
              'bandpass',
              3.5
            );
          });
          break;
        }
        case 'diceResult': {
          this.scheduleTone(now, 0.08, 587.33, 587.33, 0.2 * v, 'sine');
          this.scheduleTone(now + 0.05, 0.22, 880, 880, 0.22 * v, 'triangle');
          break;
        }
        case 'pieceMove':
        case 'sfx_scarab_dash':
        case 'sfx_leviathan_wave':
        case 'sfx_phoenix_flap':
        case 'sfx_oni_stomp':
        case 'sfx_golem_thud':
        case 'sfx_wyrm_slither': {
          const pitch = effect === 'sfx_oni_stomp' || effect === 'sfx_golem_thud' ? 190 : 360;
          const endPitch = effect === 'sfx_oni_stomp' || effect === 'sfx_golem_thud' ? 75 : 560;
          this.scheduleTone(now, 0.07, pitch, endPitch, 0.18 * v, 'triangle');
          break;
        }
        case 'pieceLand': {
          this.scheduleTone(now, 0.06, 240, 110, 0.16 * v, 'sine');
          break;
        }
        case 'capture': {
          this.triggerBoomNoise(now, v, 1400, 0.28);
          this.scheduleTone(now, 0.22, 680, 140, 0.26 * v, 'sawtooth', 1600);
          break;
        }

        // ==================== GUARDIAN SIGNATURE FATALITIES ====================

        // 1) SHADOW ONI — Kanabo Slam: Guttural monster war-roar + heavy club whoosh + earth-shattering slam + spiked metal crunch
        case 'killOni':
        case 'sfx_oni_slam':
        case 'sfx_fatality_kanabo': {
          this.duckMusicTemporarily(1.25);
          // Stage 1: Dual-formant monstrous guttural war-roar as Oni leaps
          this.scheduleTone(now, 0.44, 138, 86, 0.34 * v, 'sawtooth', 520, 'bandpass', 3.8);
          this.scheduleTone(now, 0.42, 142, 92, 0.24 * v, 'sawtooth', 1140, 'bandpass', 4.2);
          this.scheduleTone(now, 0.46, 72, 46, 0.32 * v, 'triangle', 220, 'lowpass', 1.2);
          this.scheduleNoiseSweep(now, 0.4, 580, 310, 0.22 * v, 'bandpass', 2.4);

          // Stage 2: Heavy spiked Kanabo downward air whoosh
          this.scheduleNoiseSweep(now + 0.22, 0.17, 320, 1750, 0.28 * v, 'bandpass', 1.6);

          // Stage 3: Earth-shattering Kanabo SLAM + metallic spike ring + debris rumble
          const slamT = now + 0.37;
          this.triggerBoomNoise(slamT, v * 1.15, 340, 0.56);
          this.scheduleTone(slamT, 0.42, 135, 30, 0.52 * v, 'sine');
          this.scheduleTone(slamT, 0.14, 340, 62, 0.34 * v, 'square', 680);
          // Spiked iron crunch harmonics
          this.scheduleTone(slamT + 0.01, 0.22, 620, 410, 0.14 * v, 'triangle');
          this.scheduleTone(slamT + 0.02, 0.2, 980, 640, 0.11 * v, 'sawtooth', 2400);
          this.scheduleNoiseSweep(slamT + 0.06, 0.36, 1800, 320, 0.22 * v, 'lowpass', 1.1);
          break;
        }

        // 2) SOLAR PHOENIX — Supernova Incineration: Piercing phoenix screech + roaring fire vortex + solar blast
        case 'killPhoenix':
        case 'sfx_phoenix_supernova':
        case 'sfx_fatality_supernova': {
          this.duckMusicTemporarily(1.25);
          // Stage 1: Piercing mythic phoenix cry with harmonic fifth
          this.scheduleTone(now, 0.36, 1480, 2240, 0.22 * v, 'sawtooth', 3200, 'bandpass', 2.4);
          this.scheduleTone(now + 0.03, 0.38, 2220, 1180, 0.16 * v, 'triangle', 3800);
          // Stage 2: Swirling fire tornado roar
          this.scheduleNoiseSweep(now + 0.16, 0.34, 420, 2800, 0.3 * v, 'bandpass', 2.0);
          this.scheduleTone(now + 0.18, 0.3, 190, 520, 0.24 * v, 'sawtooth', 1200);
          // Stage 3: Supernova explosion + golden radiant chime
          const blastT = now + 0.44;
          this.triggerBoomNoise(blastT, v * 1.1, 1400, 0.56);
          this.scheduleTone(blastT, 0.44, 165, 36, 0.46 * v, 'sine');
          this.scheduleTone(blastT + 0.02, 0.38, 880, 880, 0.13 * v, 'sine');
          this.scheduleTone(blastT + 0.04, 0.42, 1318.5, 1318.5, 0.1 * v, 'triangle');
          break;
        }

        // 3) CHRONO-SCARAB — Temporal Disintegration: Accelerating clockwork ratchet + FM chrono-beam + time-glass shatter
        case 'killScarab':
        case 'sfx_scarab_beam':
        case 'sfx_fatality_temporal': {
          this.duckMusicTemporarily(1.2);
          // Stage 1: Rapidly accelerating clockwork gears winding up
          [0, 0.065, 0.12, 0.165, 0.205, 0.24].forEach((offset, idx) => {
            const f = 1050 + idx * 240;
            this.scheduleTone(now + offset, 0.04, f, f * 0.72, 0.17 * v, 'square', 3600);
          });
          // Stage 2: High-energy Temporal Beam firing
          const beamT = now + 0.27;
          this.scheduleTone(beamT, 0.34, 1680, 420, 0.26 * v, 'sawtooth', 4200, 'bandpass', 2.2);
          this.scheduleTone(beamT, 0.34, 840, 210, 0.22 * v, 'triangle');
          this.scheduleNoiseSweep(beamT, 0.3, 3600, 950, 0.2 * v, 'bandpass', 2.0);
          // Stage 3: Time crystal shatter + deep chrono gong
          const hitT = now + 0.52;
          this.triggerBoomNoise(hitT, v, 2400, 0.42);
          this.scheduleTone(hitT, 0.45, 140, 44, 0.38 * v, 'sine');
          [2100, 2790, 3520].forEach((f, idx) => {
            this.scheduleTone(hitT + idx * 0.03, 0.18, f, f * 0.85, 0.1 * v, 'triangle');
          });
          break;
        }

        // 4) VOID LEVIATHAN — Abyssal Whirlpool: Deep sea-monster bellow + swirling water surge + bubbles + tidal crash
        case 'killLeviathan':
        case 'sfx_leviathan_whirlpool':
        case 'sfx_fatality_abyss': {
          this.duckMusicTemporarily(1.25);
          // Stage 1: Massive abyssal Leviathan bellow
          this.scheduleTone(now, 0.44, 112, 54, 0.36 * v, 'sawtooth', 320, 'lowpass', 2.8);
          this.scheduleTone(now, 0.46, 76, 40, 0.34 * v, 'triangle');
          // Stage 2: Swirling whirlpool + submerged bubbles
          this.scheduleNoiseSweep(now + 0.18, 0.38, 240, 1550, 0.32 * v, 'bandpass', 2.4);
          [0.24, 0.3, 0.36, 0.41].forEach((tOff, idx) => {
            this.scheduleTone(now + tOff, 0.06, 360 + idx * 95, 760 + idx * 110, 0.14 * v, 'sine');
          });
          // Stage 3: Tidal vortex crash
          const crashT = now + 0.5;
          this.triggerBoomNoise(crashT, v * 1.1, 880, 0.54);
          this.scheduleTone(crashT, 0.44, 140, 34, 0.44 * v, 'sine');
          break;
        }

        // 5) ASTRAL GOLEM — Gravity Implosion: Singularity suction sweep + vacuum snap + crushing amethyst implosion
        case 'killGolem':
        case 'sfx_golem_implosion':
        case 'sfx_fatality_gravity': {
          this.duckMusicTemporarily(1.25);
          // Stage 1: Gravity vortex sucking inward (rising pitch + rumble)
          this.scheduleTone(now, 0.34, 68, 520, 0.28 * v, 'sawtooth', 920);
          this.scheduleTone(now, 0.34, 136, 780, 0.18 * v, 'sine');
          this.scheduleNoiseSweep(now, 0.33, 180, 1900, 0.22 * v, 'bandpass', 2.6);
          // Stage 2: Brief 45ms vacuum beat, then HUGE Singularity Implosion + crystal shatter
          const boomT = now + 0.39;
          this.triggerBoomNoise(boomT, v * 1.15, 620, 0.52);
          this.scheduleTone(boomT, 0.46, 175, 29, 0.5 * v, 'sine');
          this.scheduleTone(boomT, 0.18, 280, 58, 0.26 * v, 'square', 520);
          [1318.5, 1760, 2349.3].forEach((hz, idx) => {
            this.scheduleTone(boomT + 0.03 + idx * 0.035, 0.26, hz, hz * 0.96, 0.11 * v, 'triangle');
          });
          break;
        }

        // 6) VENOMOUS WYRM — Toxic Constriction & Acid: Serpent hiss + acid spray + bubbling corrosive melt
        case 'killWyrm':
        case 'sfx_wyrm_acid':
        case 'sfx_fatality_acid': {
          this.duckMusicTemporarily(1.2);
          // Stage 1: Sharp serpent hiss + fang strike
          this.scheduleNoiseSweep(now, 0.28, 4200, 6400, 0.28 * v, 'highpass', 1.8);
          this.scheduleTone(now + 0.04, 0.18, 540, 210, 0.2 * v, 'sawtooth', 1200);
          // Stage 2: Acid breath spray + corrosive sizzle
          this.scheduleNoiseSweep(now + 0.2, 0.36, 2600, 1100, 0.32 * v, 'bandpass', 1.4);
          // Stage 3: Bubbling toxic melt blips + heavy tail smash
          [0.34, 0.39, 0.44, 0.49, 0.54].forEach((tOff, idx) => {
            const startF = 440 + (idx % 3) * 160;
            this.scheduleTone(now + tOff, 0.055, startF, startF * 1.65, 0.14 * v, 'sine');
          });
          this.scheduleTone(now + 0.42, 0.34, 150, 44, 0.34 * v, 'sine');
          break;
        }

        case 'sfx_jubilee_chime':
        case 'sfx_jubilee_splash':
        case 'sfx_jubilee_firework':
        case 'sfx_jubilee_roar':
        case 'sfx_jubilee_crystal':
        case 'sfx_jubilee_hiss': {
          if (effect === 'sfx_jubilee_roar') {
            this.scheduleTone(now, 0.24, 175, 115, 0.22 * v, 'sawtooth', 780, 'bandpass', 2.8);
          }
          this.scheduleTone(now, 0.12, 523.25, 523.25, 0.16 * v, 'triangle');
          this.scheduleTone(now + 0.07, 0.14, 659.25, 659.25, 0.18 * v, 'triangle');
          this.scheduleTone(now + 0.14, 0.22, 783.99, 1046.5, 0.18 * v, 'sine');
          break;
        }
        case 'confettiPop': {
          this.triggerBoomNoise(now, v, 1200, 0.22);
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
            this.scheduleTone(now + idx * 0.08, 0.24, f, f, 0.22 * v, 'triangle');
          });
          break;
        }
        case 'victory':
        case 'sfx_scarab_win':
        case 'sfx_leviathan_win':
        case 'sfx_phoenix_win':
        case 'sfx_oni_win':
        case 'sfx_golem_win':
        case 'sfx_wyrm_win': {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
            this.scheduleTone(now + idx * 0.11, 0.34, f, f, 0.24 * v, 'triangle');
          });
          break;
        }
        default: {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now);
          gain.gain.setValueAtTime(0.1 * v, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          osc.connect(gain);
          gain.connect(target);
          osc.start(now);
          osc.stop(now + 0.05);
          break;
        }
      }
    } catch {
      // Audio fallback fail-safe
    }
  }

  private triggerBoomNoise(now: number, masterVol: number, cutoffHz: number, duration: number): void {
    if (!this.ctx) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.32));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoffHz * 0.25), now + duration);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.38 * masterVol, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.getSfxTarget());
    noise.start(now);
    noise.stop(now + duration);
  }
}

