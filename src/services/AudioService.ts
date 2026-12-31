import { App as CapacitorApp } from '@capacitor/app';
import { StorageService, UserSettings } from './StorageService';
import { DICE_IMPACT_RATIO, getDiceRollDurationMs } from '../game/core/diceTiming';
import { getRuntimeArenaPerformanceProfile } from '../game/core/ArenaPerformanceProfile';
import { getAudioAssetPath, getAudioAssetVolume } from '../game/audio/AudioManifest';

export type SoundEffect =
  | 'button'
  | 'diceRoll'
  | 'diceResult'
  | 'pieceMove'
  | 'pieceLand'
  | 'safeTile'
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
  | 'victory'
  | 'powerUse'
  | 'powerShieldBlock'
  | 'powerSwap'
  | 'powerChain'
  | 'levelUp'
  | 'bracketAdvance'
  | 'tourneyEliminated';

export type MusicTheme = 'MENU' | 'ARENA';

const MUSIC_ASSET_PATHS: Record<MusicTheme, string> = {
  MENU: './assets/audio/music/menu-theme.ogg',
  ARENA: './assets/audio/music/arena-theme.ogg',
};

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

const VICTORY_FANFARE_EFFECTS = new Set<SoundEffect>([
  'victory',
  'sfx_scarab_win',
  'sfx_leviathan_win',
  'sfx_phoenix_win',
  'sfx_oni_win',
  'sfx_golem_win',
  'sfx_wyrm_win',
]);

const FATALITY_EFFECTS = new Set<SoundEffect>([
  'killScarab',
  'killLeviathan',
  'killPhoenix',
  'killOni',
  'killGolem',
  'killWyrm',
  'sfx_scarab_beam',
  'sfx_fatality_temporal',
  'sfx_leviathan_whirlpool',
  'sfx_fatality_abyss',
  'sfx_phoenix_supernova',
  'sfx_fatality_supernova',
  'sfx_oni_slam',
  'sfx_fatality_kanabo',
  'sfx_golem_implosion',
  'sfx_fatality_gravity',
  'sfx_wyrm_acid',
  'sfx_fatality_acid',
]);

const GUARDIAN_MOVE_EFFECTS = new Set<SoundEffect>([
  'sfx_scarab_dash',
  'sfx_leviathan_wave',
  'sfx_phoenix_flap',
  'sfx_oni_stomp',
  'sfx_golem_thud',
  'sfx_wyrm_slither',
]);

const JUBILEE_EFFECTS = new Set<SoundEffect>([
  'sfx_jubilee_chime',
  'sfx_jubilee_splash',
  'sfx_jubilee_firework',
  'sfx_jubilee_roar',
  'sfx_jubilee_crystal',
  'sfx_jubilee_hiss',
]);

export type SfxChannel = 'dice' | 'bonus' | 'move' | 'fatality' | 'fanfare' | 'ui';

export interface PlaySfxOptions {
  speedMultiplier?: number;
}

export const MAX_ACTIVE_SFX_VOICES = 10;

export function getSfxChannel(effect: SoundEffect): SfxChannel {
  if (effect === 'diceRoll' || effect === 'diceResult') return 'dice';
  if (effect === 'boost' || effect === 'powerChain') return 'bonus';
  if (
    VICTORY_FANFARE_EFFECTS.has(effect) ||
    effect === 'confettiPop' ||
    effect === 'levelUp' ||
    effect === 'bracketAdvance' ||
    effect === 'tourneyEliminated'
  ) return 'fanfare';
  if (FATALITY_EFFECTS.has(effect) || effect === 'capture' || JUBILEE_EFFECTS.has(effect)) {
    return 'fatality';
  }
  if (
    effect === 'pieceMove' ||
    effect === 'pieceLand' ||
    effect === 'safeTile' ||
    effect === 'finish' ||
    GUARDIAN_MOVE_EFFECTS.has(effect)
  ) {
    return 'move';
  }
  return 'ui';
}

export function getDiceRollClickOffsetsSec(speedMultiplier: number = 1): number[] {
  const rollSec = getDiceRollDurationMs(speedMultiplier) / 1000;
  const impactSec = rollSec * DICE_IMPACT_RATIO;
  return [0, 0.16, 0.36, 0.58].map((ratio) => Number((impactSec * ratio).toFixed(4)));
}

export function getSfxDedupBucket(effect: SoundEffect): string {
  if (VICTORY_FANFARE_EFFECTS.has(effect)) return 'victory_fanfare';
  if (FATALITY_EFFECTS.has(effect)) return 'fatality_fx';
  if (GUARDIAN_MOVE_EFFECTS.has(effect)) return 'guardian_move_fx';
  if (JUBILEE_EFFECTS.has(effect)) return 'jubilee_fx';
  return effect;
}

export function getDefaultSfxCooldownMs(effect: SoundEffect): number {
  if (VICTORY_FANFARE_EFFECTS.has(effect)) return 900;
  if (FATALITY_EFFECTS.has(effect)) return 650;
  if (GUARDIAN_MOVE_EFFECTS.has(effect)) return 180;
  if (JUBILEE_EFFECTS.has(effect)) return 260;
  switch (effect) {
    case 'pieceLand':
      return 95;
    case 'pieceMove':
      return 75;
    case 'safeTile':
      return 240;
    case 'boost':
      return 220;
    case 'diceRoll':
      return 95;
    case 'diceResult':
      return 95;
    case 'capture':
      return 180;
    case 'confettiPop':
      return 500;
    case 'button':
      return 55;
    case 'powerUse':
    case 'powerShieldBlock':
    case 'powerSwap':
    case 'powerChain':
      return 140;
    case 'levelUp':
    case 'bracketAdvance':
    case 'tourneyEliminated':
      return 450;
    default:
      return 50;
  }
}

export function shouldAllowSfx(
  lastPlayedMap: Map<string, number>,
  effect: SoundEffect,
  nowMs: number = Date.now(),
  cooldownMs: number = getDefaultSfxCooldownMs(effect)
): boolean {
  const bucket = getSfxDedupBucket(effect);
  const prev = lastPlayedMap.get(bucket);
  if (typeof prev === 'number' && nowMs - prev < cooldownMs) {
    return false;
  }
  lastPlayedMap.set(bucket, nowMs);
  return true;
}

interface TrackedChannelVoice {
  source: AudioScheduledSourceNode;
  gain: GainNode;
  cleanup: () => void;
}

export class AudioService {
  private static instance: AudioService;
  private ctx: AudioContext | null = null;
  private isInitialized = false;
  private lifecycleListenersInstalled = false;
  private isAppActive = true;
  private resumeMusicAfterForeground = false;

  // Master & Bus Nodes (DynamicsCompressor eliminates clipping & keeps mix balanced)
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private audioBufferCache: Map<string, AudioBuffer | null> = new Map();
  private audioBufferLoads: Map<string, Promise<AudioBuffer | null>> = new Map();
  private lastSfxAtMs: Map<string, number> = new Map();
  private activeSfxVoices = 0;
  private activeChannel: SfxChannel = 'ui';
  private channelVoices: Map<SfxChannel, Set<TrackedChannelVoice>> = new Map();
  private cachedSettings: UserSettings | null = null;
  private settingsFetchedAt = 0;

  // Web Audio Lookahead Scheduler State (prevents UI/Phaser frame jitter & audio stalls)
  private currentTheme: MusicTheme = 'MENU';
  private static readonly MUSIC_BUS_GAIN = 0.58;
  private isMusicPlaying = false;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private nextNoteTime = 0;
  private arenaTempoScale = 1;
  private platformAudioEnabled = true;
  private musicBuffers: Partial<Record<MusicTheme, AudioBuffer>> = {};
  private musicBufferLoading: Partial<Record<MusicTheme, boolean>> = {};
  private musicSourceNode: AudioBufferSourceNode | null = null;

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
      this.installLifecycleListeners();
      this.loadMusicAssets();
      this.preloadCoreSfx();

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

  private installLifecycleListeners(): void {
    if (this.lifecycleListenersInstalled) return;
    this.lifecycleListenersInstalled = true;
    this.isAppActive = document.visibilityState !== 'hidden';

    document.addEventListener('visibilitychange', () => {
      this.setAppActive(document.visibilityState !== 'hidden');
    });
    window.addEventListener('pagehide', () => this.setAppActive(false));
    window.addEventListener('pageshow', () => {
      if (document.visibilityState !== 'hidden') this.setAppActive(true);
    });

    // Native appStateChange covers Android Activity backgrounding even when
    // the WebView does not dispatch visibilitychange consistently.
    void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      this.setAppActive(isActive);
    }).catch(() => {
      // The browser visibility and page lifecycle listeners remain the fallback.
    });
  }

  private setAppActive(isActive: boolean): void {
    if (this.isAppActive === isActive) return;
    this.isAppActive = isActive;

    if (!isActive) {
      this.resumeMusicAfterForeground = this.isMusicPlaying && !this.isMusicMuted();
      this.stopMusic();
      if (this.ctx?.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
      return;
    }

    const shouldResumeMusic = this.resumeMusicAfterForeground && !this.isMusicMuted();
    this.resumeMusicAfterForeground = false;
    if (shouldResumeMusic && this.ctx?.state === 'suspended') {
      void this.ctx.resume().then(() => {
        if (this.isAppActive && !this.isMusicMuted()) this.startMusic(this.currentTheme);
      }).catch(() => {});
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

  private getCachedSettings(): UserSettings {
    const now = Date.now();
    if (!this.cachedSettings || now - this.settingsFetchedAt > 250) {
      this.cachedSettings = StorageService.getInstance().getSettings();
      this.settingsFetchedAt = now;
    }
    return this.cachedSettings;
  }

  public refreshSettings(): void {
    this.cachedSettings = StorageService.getInstance().getSettings();
    this.settingsFetchedAt = Date.now();
    this.refreshMusicVolume();
  }

  private setupAudioGraph(): void {
    if (!this.ctx || this.musicBus) return;

    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-10, this.ctx.currentTime);
    compressor.knee.setValueAtTime(12, this.ctx.currentTime);
    compressor.ratio.setValueAtTime(3.2, this.ctx.currentTime);
    compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
    compressor.release.setValueAtTime(0.16, this.ctx.currentTime);
    compressor.connect(this.ctx.destination);

    const sfxBus = this.ctx.createGain();
    sfxBus.gain.setValueAtTime(0.9, this.ctx.currentTime);
    sfxBus.connect(compressor);
    this.sfxBus = sfxBus;

    const musicBus = this.ctx.createGain();
    const vol = this.getCachedSettings().musicVolume;
    musicBus.gain.setValueAtTime(Math.max(0, vol) * AudioService.MUSIC_BUS_GAIN, this.ctx.currentTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(5200, this.ctx.currentTime);
    filter.Q.setValueAtTime(0.9, this.ctx.currentTime);

    // Tempo-synced stereo-feel echo delay for lush arena atmosphere
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.227, this.ctx.currentTime); // Dotted 8th @ 132 BPM

    const feedback = this.ctx.createGain();
    feedback.gain.setValueAtTime(0.16, this.ctx.currentTime);

    const wetGain = this.ctx.createGain();
    wetGain.gain.setValueAtTime(0.16, this.ctx.currentTime);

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
    return this.getCachedSettings().musicVolume <= 0;
  }

  /** Playgama platform audio state: when false the game must stay silent. */
  public setPlatformAudioEnabled(enabled: boolean): void {
    const next = Boolean(enabled);
    if (this.platformAudioEnabled === next) return;
    this.platformAudioEnabled = next;
    if (!next) {
      this.stopMusic();
      this.stopFatalityAudio();
      this.stopDiceAudio();
      this.stopMoveAudio();
    } else if (this.isAppActive && !this.isMusicMuted()) {
      this.startMusic(this.currentTheme);
    }
  }

  public toggleMusic(): boolean {
    const currentlyMuted = this.isMusicMuted();
    const nextVol = currentlyMuted ? 0.85 : 0;
    this.setMusicVolume(nextVol);
    return nextVol > 0;
  }

  public setMusicVolume(volume: number): void {
    const safeVol = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.85));
    const storage = StorageService.getInstance();
    storage.saveSettings({ musicVolume: safeVol });
    this.cachedSettings = storage.getSettings();
    this.settingsFetchedAt = Date.now();
    this.refreshMusicVolume();

    if (safeVol > 0) {
      if (!this.isMusicPlaying) {
        this.startMusic(this.currentTheme);
      }
    } else {
      this.stopMusic();
    }
  }

  public setArenaTempoScale(scale: number): void {
    const safe = Number.isFinite(scale) ? scale : 1;
    this.arenaTempoScale = Math.max(1, Math.min(1.18, safe));
    this.applyMusicTempo();
  }
  private applyMusicTempo(): void {
    if (this.musicSourceNode && this.currentTheme === 'ARENA') {
      try {
        this.musicSourceNode.playbackRate.value = this.arenaTempoScale;
      } catch {
        // ignore
      }
    }
  }

  public refreshMusicVolume(): void {
    if (!this.ctx || !this.musicBus) return;
    const vol = this.getCachedSettings().musicVolume;
    const target = Math.max(0, vol) * AudioService.MUSIC_BUS_GAIN;
    this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  private duckMusicTemporarily(durationSec = 1.2, duckRatio = 0.28): void {
    if (!this.ctx || !this.musicBus || this.isMusicMuted()) return;
    const vol = this.getCachedSettings().musicVolume;
    const normal = Math.max(0, vol) * AudioService.MUSIC_BUS_GAIN;
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(normal * duckRatio, now, 0.03);
    this.musicBus.gain.setTargetAtTime(normal, now + durationSec * 0.72, 0.18);
  }

  public startMusic(theme: MusicTheme = this.currentTheme): void {
    if (!this.isAppActive) return;
    if (!this.platformAudioEnabled) return;
    const themeChanged = this.currentTheme !== theme;
    this.currentTheme = theme;
    const liteMusic = getRuntimeArenaPerformanceProfile().liteWebAudioMusic;

    if (this.isMusicMuted()) {
      this.stopMusic();
      return;
    }

    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;

    this.setupAudioGraph();
    if (this.musicFilter) {
      this.musicFilter.frequency.setValueAtTime(liteMusic ? 3400 : 5200, this.ctx.currentTime);
    }
    this.refreshMusicVolume();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.isMusicPlaying && !themeChanged) {
      return;
    }

    // Prefer the real OGG track; fall back to the Web Audio sequencer while it loads.
    if (this.musicBuffers[theme]) {
      this.startMusicBuffer(theme);
      return;
    }
    this.loadMusicAssets();

    this.stopMusic();
    this.isMusicPlaying = true;
    this.musicStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.04;

    // 50ms lookahead scheduler schedules Web Audio notes 180ms ahead with low main-thread wakeups.
    this.scheduleLookaheadNotes();
    this.musicTimer = setInterval(() => this.scheduleLookaheadNotes(), 50);
  }

  private loadMusicAssets(): void {
    if (!this.ctx) return;
    (Object.keys(MUSIC_ASSET_PATHS) as MusicTheme[]).forEach((theme) => {
      if (this.musicBuffers[theme] || this.musicBufferLoading[theme]) return;
      this.musicBufferLoading[theme] = true;
      const ctx = this.ctx as AudioContext;
      fetch(MUSIC_ASSET_PATHS[theme])
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data.slice(0)))
        .then((buf) => {
          this.musicBuffers[theme] = buf;
          this.musicBufferLoading[theme] = false;
          if (this.isMusicPlaying && this.currentTheme === theme && !this.musicSourceNode && !this.isMusicMuted()) {
            this.startMusicBuffer(theme);
          }
        })
        .catch(() => {
          this.musicBufferLoading[theme] = false;
        });
    });
  }

  private startMusicBuffer(theme: MusicTheme): void {
    const ctx = this.ctx;
    const buf = this.musicBuffers[theme];
    if (!ctx || !buf || !this.musicFilter) return;
    this.stopMusic();
    this.currentTheme = theme;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = theme === 'ARENA' ? Math.max(0.85, Math.min(1.2, this.arenaTempoScale)) : 1;
    src.connect(this.musicFilter);
    src.start();
    this.musicSourceNode = src;
    this.isMusicPlaying = true;
    this.refreshMusicVolume();
  }

  public stopMusic(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicSourceNode) {
      try {
        this.musicSourceNode.stop();
      } catch {
        // already stopped
      }
      try {
        this.musicSourceNode.disconnect();
      } catch {
        // already disconnected
      }
      this.musicSourceNode = null;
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

    const bpm = this.currentTheme === 'MENU' ? 116 : Math.round(132 * this.arenaTempoScale);
    const stepSec = 60 / bpm / 4; // 16th note duration
    const scheduleAheadSec = 0.18;
    const liteMusic = getRuntimeArenaPerformanceProfile().liteWebAudioMusic;

    let guard = 0;
    while (this.nextNoteTime < now + scheduleAheadSec && guard < 8) {
      if (this.currentTheme === 'MENU') {
        this.scheduleMenuStep(this.musicStep, this.nextNoteTime, stepSec, liteMusic);
      } else {
        this.scheduleArenaStep(this.musicStep, this.nextNoteTime, stepSec, liteMusic);
      }
      this.nextNoteTime += stepSec;
      this.musicStep++;
      guard++;
    }
  }

  private scheduleMenuStep(rawStep: number, when: number, stepSec: number, liteMusic: boolean): void {
    const step = rawStep % 64;
    const stepInBar = step % 16;
    const bar = Math.floor(step / 16);
    const root = PROGRESSION_ROOTS_8[bar];
    const chord = BAR_CHORDS_8[bar];

    // Warm rhythmic pad pulses
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
      chord.slice(0, liteMusic ? 2 : 3).forEach((freq) => {
        this.playSynthVoice(freq, when, stepInBar === 0 ? stepSec * 4.2 : stepSec * 2.2, 0.055, 'triangle', 1700, liteMusic);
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
    if (step % 2 === 0 || (!liteMusic && stepInBar === 15)) {
      this.playHiHat(when, stepInBar % 4 === 2 ? 0.075 : 0.036, stepInBar % 4 === 2 ? 0.065 : 0.026);
    }

    // Bouncy octave bassline
    if (stepInBar % 2 === 0) {
      const bassHz = stepInBar % 4 === 2 ? root * 2 : root;
      this.playBassNote(bassHz, when, stepSec * 1.5, 0.16, liteMusic);
    }

    // Crystalline menu melody hook
    const leadHz = MENU_LEAD_64[step];
    if (leadHz > 0) {
      this.playSynthVoice(leadHz, when, stepSec * 1.85, 0.11, liteMusic ? 'triangle' : 'sawtooth', 3000, liteMusic);
      if (!liteMusic) {
        this.playSynthVoice(leadHz * 1.003, when, stepSec * 1.85, 0.055, 'triangle', 4000, false);
      }
    }
  }

  private scheduleArenaStep(rawStep: number, when: number, stepSec: number, liteMusic: boolean): void {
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

    // 3) Tight hi-hats (8th-note on mobile lite mode to halve noise+filter node churn)
    if (!liteMusic || step % 2 === 0) {
      const isOffbeat = stepInBar % 4 === 2;
      this.playHiHat(when, isOffbeat ? 0.09 : 0.04, isOffbeat ? 0.065 : 0.025);
    }

    // 4) Rolling octave synth bass (clean punchy groove without mud)
    if (step % 2 === 0 || stepInBar === 11 || stepInBar === 15) {
      const octaveBoost = stepInBar % 4 === 2 || stepInBar === 11 ? 2 : 1;
      const gain = step % 2 === 0 ? 0.22 : 0.15;
      this.playBassNote(root * octaveBoost, when, stepSec * 1.35, gain, liteMusic);
    }

    // 5) Exotic Realms marimba/crystal counter-arpeggio on 16th offbeats
    if (stepInBar % 2 === 1) {
      const chordIdx = ARENA_ARP_PATTERN[(stepInBar >> 1) % ARENA_ARP_PATTERN.length];
      const arpHz = chord[chordIdx % chord.length] * 2;
      this.playSynthVoice(arpHz, when, stepSec * 1.1, 0.062, 'triangle', 4600, liteMusic);
    }

    // 6) Syncopated arena power chord stabs
    const chordBeat = liteMusic
      ? stepInBar === 0 || stepInBar === 6 || stepInBar === 10
      : stepInBar === 0 || stepInBar === 3 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14;
    if (chordBeat) {
      chord.slice(0, liteMusic ? 2 : 3).forEach((freq) => {
        this.playSynthVoice(freq, when, stepSec * 1.5, 0.055, liteMusic ? 'triangle' : 'sawtooth', 2300, liteMusic);
      });
    }

    // 7) Dynamic 8-bar battle lead melody
    const leadHz = ARENA_LEAD_128[step];
    if (leadHz > 0) {
      this.playSynthVoice(leadHz, when, stepSec * 1.9, 0.12, liteMusic ? 'triangle' : 'sawtooth', 3900, liteMusic);
      if (!liteMusic) {
        this.playSynthVoice(leadHz * 0.5, when, stepSec * 1.6, 0.055, 'square', 2200, false);
      }
    }
  }

  private playSynthVoice(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    wave: OscillatorType,
    cutoffHz: number,
    skipLocalFilter = false
  ): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    if (skipLocalFilter) {
      osc.connect(gain);
      gain.connect(this.musicFilter);
    } else {
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(cutoffHz, startTime);
      filt.frequency.exponentialRampToValueAtTime(Math.max(420, cutoffHz * 0.35), startTime + duration);

      osc.connect(filt);
      filt.connect(gain);
      gain.connect(this.musicFilter);
    }

    osc.start(startTime);
    osc.stop(startTime + duration + 0.025);
  }

  private playBassNote(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    liteMusic = false
  ): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    if (liteMusic) {
      osc.type = 'triangle';
      osc.connect(gain);
      gain.connect(this.musicBus);
    } else {
      const filt = this.ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(980, startTime);
      filt.frequency.exponentialRampToValueAtTime(185, startTime + duration);
      filt.Q.setValueAtTime(3.0, startTime);

      osc.connect(filt);
      filt.connect(gain);
      gain.connect(this.musicBus);
    }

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

  private canSpawnSfxVoice(priority: boolean = false): boolean {
    const cap = priority ? MAX_ACTIVE_SFX_VOICES + 4 : MAX_ACTIVE_SFX_VOICES;
    return this.activeSfxVoices < cap;
  }

  private trackSfxNode(
    source: AudioScheduledSourceNode,
    gain: GainNode,
    nodesToDisconnect: AudioNode[],
    channel: SfxChannel = this.activeChannel
  ): void {
    this.activeSfxVoices++;
    let set = this.channelVoices.get(channel);
    if (!set) {
      set = new Set();
      this.channelVoices.set(channel, set);
    }

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      set?.delete(entry);
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
      for (const n of nodesToDisconnect) {
        try {
          n.disconnect();
        } catch {
          // Ignore already disconnected nodes
        }
      }
    };
    const entry: TrackedChannelVoice = { source, gain, cleanup };
    set.add(entry);
    source.onended = cleanup;
  }

  public stopChannel(channel: SfxChannel, fadeSec: number = 0.018): void {
    if (!this.ctx) return;
    const set = this.channelVoices.get(channel);
    if (!set || set.size === 0) return;

    const now = this.ctx.currentTime;
    const safeFade = Math.max(0.008, fadeSec);
    const snapshot = Array.from(set);
    set.clear();

    snapshot.forEach((voice) => {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value || 0.02), now);
        voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + safeFade);
        voice.source.stop(now + safeFade + 0.008);
      } catch {
        voice.cleanup();
      }
    });
  }

  public stopFatalityAudio(): void {
    this.stopChannel('fatality', 0.065);
  }

  public stopDiceAudio(): void {
    this.stopChannel('dice', 0.012);
  }

  public stopMoveAudio(): void {
    this.stopChannel('move', 0.02);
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
    filterQ = 1.5,
    priority = false
  ): void {
    if (!this.ctx || !this.canSpawnSfxVoice(priority)) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + Math.max(0.015, duration));

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peakGain), startTime + Math.min(0.025, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const nodes: AudioNode[] = [osc, gain];
    if (filterFreq) {
      const filt = this.ctx.createBiquadFilter();
      filt.type = filterType;
      filt.frequency.setValueAtTime(filterFreq, startTime);
      filt.Q.setValueAtTime(filterQ, startTime);
      osc.connect(filt);
      filt.connect(gain);
      nodes.push(filt);
    } else {
      osc.connect(gain);
    }

    gain.connect(this.getSfxTarget());
    this.trackSfxNode(osc, gain, nodes);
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
    Q = 1.6,
    priority = false
  ): void {
    if (!this.ctx || !this.canSpawnSfxVoice(priority)) return;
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
    this.trackSfxNode(src, gain, [src, filt, gain]);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  public playSfx(effect: SoundEffect, options: PlaySfxOptions = {}): void {
    if (!this.isAppActive) return;
    if (!this.platformAudioEnabled) return;
    const settings = this.getCachedSettings();
    if (settings.sfxVolume <= 0) return;

    // Prevent rapid double-triggers or overlapping piece-entry/victory cues
    if (!shouldAllowSfx(this.lastSfxAtMs, effect, Date.now())) {
      return;
    }

    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;

    this.setupAudioGraph();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const channel = getSfxChannel(effect);
    this.activeChannel = channel;

    // Prefer the real OGG/MP3 asset once decoded; while loading or on failure fall back to synth.
    const audioPath = getAudioAssetPath(effect, 'ogg');
    const mp3FallbackPath = getAudioAssetPath(effect, 'mp3');
    if (audioPath) {
      const cached = this.audioBufferCache.get(audioPath);
      if (cached) {
        if (this.canSpawnSfxVoice(channel === 'fanfare' || channel === 'fatality')) {
          // Enforce clean voice isolation so real OGG/MP3 SFX never collide or clip.
          if (effect === 'diceRoll') {
            this.stopChannel('dice', 0.012);
            this.stopChannel('move', 0.02);
            this.duckMusicTemporarily(0.4, 0.56);
          } else if (effect === 'diceResult') {
            this.stopChannel('dice', 0.01);
          } else if (FATALITY_EFFECTS.has(effect)) {
            this.stopChannel('fatality', 0.025);
            this.stopChannel('dice', 0.018);
            this.stopChannel('move', 0.02);
            this.duckMusicTemporarily(0.18, 2.85 / Math.max(0.75, Math.min(2.5, options.speedMultiplier ?? 1)));
          }
          const isSpeedSynced = effect === 'diceRoll' || FATALITY_EFFECTS.has(effect);
          const rate = isSpeedSynced
            ? Math.max(0.8, Math.min(3, options.speedMultiplier ?? 1))
            : 1;
          this.playAudioBuffer(cached, getAudioAssetVolume(effect) * settings.sfxVolume, rate);
        }
        return;
      }
      if (!this.audioBufferCache.has(audioPath) && !this.audioBufferLoads.has(audioPath)) {
        void this.loadAudioBuffer(audioPath, mp3FallbackPath || undefined);
      }
    }

    // Enforce clean voice-stealing & channel isolation so mobile WebAudio never collides or clips
    if (effect === 'diceRoll') {
      this.stopChannel('dice', 0.012);
      this.stopChannel('bonus', 0.025);
      this.stopChannel('fatality', 0.055);
      this.stopChannel('move', 0.025);
      this.duckMusicTemporarily(0.42, 0.54);
    } else if (effect === 'diceResult') {
      this.stopChannel('dice', 0.01);
    } else if (effect === 'pieceLand' || effect === 'safeTile') {
      this.stopChannel('move', 0.02);
    } else if (channel === 'fatality') {
      if (!JUBILEE_EFFECTS.has(effect)) {
        this.stopChannel('fatality', 0.025);
      }
      this.stopChannel('dice', 0.018);
      this.stopChannel('move', 0.02);
      this.stopChannel('bonus', 0.02);
    } else if (effect === 'boost') {
      this.stopChannel('bonus', 0.02);
      this.stopChannel('fatality', 0.05);
    } else if (channel === 'fanfare') {
      this.stopChannel('fanfare', 0.03);
      this.stopChannel('fatality', 0.045);
      this.stopChannel('move', 0.025);
      this.stopChannel('dice', 0.02);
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
          const clicks = getDiceRollClickOffsetsSec(options.speedMultiplier ?? 1);
          clicks.forEach((timeOffset, idx) => {
            const pitch = 230 + idx * 45 + Math.random() * 140;
            this.scheduleTone(
              now + timeOffset,
              0.026,
              pitch,
              92,
              (idx === clicks.length - 1 ? 0.28 : 0.17) * v,
              'triangle',
              920 + Math.random() * 420,
              'bandpass',
              3.0
            );
          });
          break;
        }
        case 'diceResult': {
          this.scheduleTone(now, 0.075, 587.33, 587.33, 0.19 * v, 'sine', undefined, 'lowpass', 1.5, true);
          this.scheduleTone(now + 0.042, 0.18, 880, 880, 0.21 * v, 'triangle', undefined, 'lowpass', 1.5, true);
          break;
        }
        // 1) Crisp 0.2s wooden & stone tabletop tap (dry transient + subtle room tone)
        case 'pieceMove':
        case 'pieceLand': {
          const isLand = effect === 'pieceLand';
          // Dry wooden transient knock
          this.scheduleNoiseSweep(now, 0.022, isLand ? 1850 : 2400, isLand ? 780 : 1100, (isLand ? 0.34 : 0.24) * v, 'bandpass', 2.6);
          // Hardwood & carved stone body resonance
          this.scheduleTone(now, 0.065, isLand ? 290 : 390, isLand ? 115 : 165, (isLand ? 0.28 : 0.2) * v, 'triangle', 1200, 'lowpass', 1.2);
          this.scheduleTone(now, 0.04, isLand ? 920 : 1240, isLand ? 480 : 620, 0.09 * v, 'sine');
          // Subtle short tabletop room tone decay (~0.18s)
          this.scheduleNoiseSweep(now + 0.015, 0.16, 620, 260, 0.045 * v, 'bandpass', 0.9);
          break;
        }
        // Engaging crystalline sanctuary bell-chord when landing on a Safe star tile
        case 'safeTile': {
          // Warm protective low shimmer + ascending D-major/F# crystalline chimes
          this.scheduleTone(now, 0.22, 293.66, 293.66, 0.14 * v, 'triangle', 1400);
          [
            { offset: 0.0, freq: 587.33, dur: 0.28, gain: 0.2 },   // D5
            { offset: 0.055, freq: 880.0, dur: 0.3, gain: 0.21 },  // A5
            { offset: 0.11, freq: 1174.66, dur: 0.36, gain: 0.22 }, // D6
            { offset: 0.165, freq: 1479.98, dur: 0.44, gain: 0.18 }, // F#6 sparkle
          ].forEach((n) => {
            this.scheduleTone(now + n.offset, n.dur, n.freq, n.freq * 1.004, n.gain * v, 'sine');
            this.scheduleTone(now + n.offset, n.dur * 0.6, n.freq * 2, n.freq * 2, n.gain * 0.28 * v, 'triangle');
          });
          this.scheduleNoiseSweep(now + 0.04, 0.32, 3400, 6800, 0.065 * v, 'highpass', 1.5);
          break;
        }
        // 2) Short 0.8s fantasy guardian elemental cues (punchy mid-range, clean ending)
        case 'sfx_scarab_dash': {
          // Metallic shield chime + crisp clockwork tick
          this.scheduleTone(now, 0.42, 880, 1320, 0.18 * v, 'triangle', 3200, 'bandpass', 2.4);
          this.scheduleTone(now + 0.06, 0.52, 1320, 1318.5, 0.14 * v, 'sine');
          this.scheduleTone(now, 0.12, 540, 280, 0.16 * v, 'square', 1800, 'lowpass', 1.4);
          this.scheduleNoiseSweep(now, 0.28, 2200, 900, 0.12 * v, 'bandpass', 2.2);
          break;
        }
        case 'sfx_phoenix_flap': {
          // Arcane ember whoosh + bright solar ping
          this.scheduleNoiseSweep(now, 0.55, 380, 2400, 0.24 * v, 'bandpass', 1.5);
          this.scheduleNoiseSweep(now + 0.2, 0.45, 1900, 620, 0.16 * v, 'bandpass', 1.8);
          this.scheduleTone(now + 0.08, 0.48, 659.25, 987.77, 0.14 * v, 'triangle', 2600);
          break;
        }
        case 'sfx_leviathan_wave': {
          // Frost-crystal ping + deep hydro glide
          this.scheduleNoiseSweep(now, 0.62, 260, 1450, 0.2 * v, 'bandpass', 1.9);
          this.scheduleTone(now, 0.42, 1480, 1468, 0.12 * v, 'sine');
          this.scheduleTone(now + 0.12, 0.5, 987.77, 739.99, 0.13 * v, 'triangle', 2400);
          break;
        }
        case 'sfx_oni_stomp':
        case 'sfx_golem_thud': {
          // Thunderous mid-range drum hit + stone resonance
          this.scheduleTone(now, 0.48, 175, 48, 0.36 * v, 'sine');
          this.scheduleTone(now, 0.2, 310, 86, 0.22 * v, 'triangle', 920);
          this.scheduleNoiseSweep(now, 0.34, 980, 240, 0.18 * v, 'lowpass', 1.2);
          this.scheduleTone(now + 0.06, 0.58, 440, 329.63, 0.1 * v, 'triangle', 1600);
          break;
        }
        case 'sfx_wyrm_slither': {
          // Subtle serpentine grass/stone rasp + soft emerald venom ping
          this.scheduleNoiseSweep(now, 0.52, 2400, 4200, 0.11 * v, 'bandpass', 2.4);
          this.scheduleNoiseSweep(now + 0.14, 0.48, 1400, 620, 0.09 * v, 'bandpass', 1.6);
          this.scheduleTone(now + 0.08, 0.36, 523.25, 440, 0.08 * v, 'sine');
          break;
        }
        case 'capture': {
          this.triggerBoomNoise(now, v, 1400, 0.28);
          this.scheduleTone(now, 0.22, 680, 140, 0.26 * v, 'sawtooth', 1600);
          break;
        }

        // ==================== 3) 1.4s TWO-BEAT GUARDIAN FATALITIES ====================
        // Brief tension slice -> deep sub-bass impact + shattering stone & metallic slash + crisp tail

        case 'killOni':
        case 'sfx_oni_slam':
        case 'sfx_fatality_kanabo': {
          this.duckMusicTemporarily(1.45);
          // Beat 1: Brief tension slice + monstrous roar
          this.scheduleNoiseSweep(now, 0.28, 3200, 780, 0.26 * v, 'bandpass', 2.8);
          this.scheduleTone(now, 0.34, 145, 88, 0.3 * v, 'sawtooth', 540, 'bandpass', 3.4);
          this.scheduleTone(now, 0.34, 72, 46, 0.28 * v, 'triangle', 220, 'lowpass', 1.2);
          // Beat 2: Deep sub-bass impact + shattering stone & metallic slash + crisp tail
          const slamT = now + 0.34;
          this.triggerBoomNoise(slamT, v * 1.15, 520, 0.85);
          this.scheduleTone(slamT, 0.85, 130, 28, 0.56 * v, 'sine');
          this.scheduleNoiseSweep(slamT, 0.22, 4200, 960, 0.3 * v, 'highpass', 1.8); // metallic slash
          [0.02, 0.08, 0.16, 0.25].forEach((off, idx) => {
            this.scheduleNoiseSweep(slamT + off, 0.18, 1900 - idx * 240, 420, 0.16 * v, 'bandpass', 2.2);
          });
          this.scheduleTone(slamT + 0.02, 0.72, 620, 380, 0.12 * v, 'triangle');
          break;
        }

        case 'killPhoenix':
        case 'sfx_phoenix_supernova':
        case 'sfx_fatality_supernova': {
          this.duckMusicTemporarily(1.45);
          // Beat 1: Tension slice + mythic phoenix cry
          this.scheduleNoiseSweep(now, 0.3, 620, 3400, 0.24 * v, 'bandpass', 2.0);
          this.scheduleTone(now, 0.34, 1480, 2240, 0.2 * v, 'sawtooth', 3200, 'bandpass', 2.4);
          // Beat 2: Deep sub-bass supernova + shattering embers & bright metallic ring
          const blastT = now + 0.35;
          this.triggerBoomNoise(blastT, v * 1.12, 1300, 0.88);
          this.scheduleTone(blastT, 0.88, 155, 32, 0.52 * v, 'sine');
          this.scheduleNoiseSweep(blastT, 0.28, 4600, 1200, 0.24 * v, 'highpass', 1.6);
          this.scheduleTone(blastT + 0.03, 0.85, 880, 880, 0.12 * v, 'sine');
          this.scheduleTone(blastT + 0.06, 0.9, 1318.5, 1318.5, 0.09 * v, 'triangle');
          break;
        }

        case 'killScarab':
        case 'sfx_scarab_beam':
        case 'sfx_fatality_temporal': {
          this.duckMusicTemporarily(1.4);
          // Beat 1: Clockwork tension ratchet slice
          [0, 0.055, 0.11, 0.16, 0.21, 0.26].forEach((offset, idx) => {
            const f = 1080 + idx * 240;
            this.scheduleTone(now + offset, 0.04, f, f * 0.72, 0.16 * v, 'square', 3600);
          });
          this.scheduleNoiseSweep(now + 0.12, 0.22, 1800, 4800, 0.2 * v, 'bandpass', 2.4);
          // Beat 2: Sub-bass temporal impact + metallic slash + shattering time-glass tail
          const hitT = now + 0.34;
          this.triggerBoomNoise(hitT, v * 1.05, 1900, 0.82);
          this.scheduleTone(hitT, 0.78, 145, 36, 0.48 * v, 'sine');
          this.scheduleTone(hitT, 0.36, 1680, 420, 0.24 * v, 'sawtooth', 4200, 'bandpass', 2.2);
          [2100, 2790, 3520, 1760].forEach((f, idx) => {
            this.scheduleTone(hitT + 0.04 + idx * 0.055, 0.32, f, f * 0.86, 0.1 * v, 'triangle');
          });
          break;
        }

        case 'killLeviathan':
        case 'sfx_leviathan_whirlpool':
        case 'sfx_fatality_abyss': {
          this.duckMusicTemporarily(1.45);
          // Beat 1: Abyssal slice + deep monster bellow
          this.scheduleNoiseSweep(now, 0.32, 320, 1950, 0.24 * v, 'bandpass', 2.4);
          this.scheduleTone(now, 0.36, 112, 52, 0.34 * v, 'sawtooth', 320, 'lowpass', 2.8);
          // Beat 2: Sub-bass tidal crash + stone shatter + crisp tail
          const crashT = now + 0.36;
          this.triggerBoomNoise(crashT, v * 1.12, 920, 0.9);
          this.scheduleTone(crashT, 0.84, 140, 30, 0.52 * v, 'sine');
          [0.05, 0.13, 0.21, 0.29].forEach((tOff, idx) => {
            this.scheduleTone(crashT + tOff, 0.09, 360 + idx * 105, 780 + idx * 110, 0.12 * v, 'sine');
          });
          this.scheduleNoiseSweep(crashT + 0.04, 0.65, 2200, 480, 0.2 * v, 'bandpass', 1.4);
          break;
        }

        case 'killGolem':
        case 'sfx_golem_implosion':
        case 'sfx_fatality_gravity': {
          this.duckMusicTemporarily(1.45);
          // Beat 1: Tension gravity suction slice
          this.scheduleTone(now, 0.32, 70, 560, 0.26 * v, 'sawtooth', 980);
          this.scheduleNoiseSweep(now, 0.3, 200, 2600, 0.24 * v, 'bandpass', 2.6);
          // Beat 2: Sub-bass singularity implosion + shattering crystal/stone + metallic ring
          const boomT = now + 0.35;
          this.triggerBoomNoise(boomT, v * 1.16, 680, 0.88);
          this.scheduleTone(boomT, 0.86, 170, 27, 0.56 * v, 'sine');
          this.scheduleNoiseSweep(boomT, 0.22, 4000, 880, 0.26 * v, 'highpass', 1.8);
          [1318.5, 1760, 2349.3, 2960].forEach((hz, idx) => {
            this.scheduleTone(boomT + 0.04 + idx * 0.045, 0.42, hz, hz * 0.94, 0.1 * v, 'triangle');
          });
          break;
        }

        case 'killWyrm':
        case 'sfx_wyrm_acid':
        case 'sfx_fatality_acid': {
          this.duckMusicTemporarily(1.4);
          // Beat 1: Sharp serpent hiss + fang slice
          this.scheduleNoiseSweep(now, 0.28, 4200, 6600, 0.28 * v, 'highpass', 1.8);
          this.scheduleTone(now + 0.04, 0.22, 580, 200, 0.22 * v, 'sawtooth', 1400);
          // Beat 2: Deep sub-bass strike + metallic slash + bubbling corrosive stone sizzle
          const acidT = now + 0.34;
          this.triggerBoomNoise(acidT, v * 1.05, 1100, 0.8);
          this.scheduleTone(acidT, 0.78, 150, 34, 0.46 * v, 'sine');
          this.scheduleNoiseSweep(acidT, 0.72, 2900, 860, 0.26 * v, 'bandpass', 1.4);
          [0.06, 0.14, 0.22, 0.32, 0.42].forEach((tOff, idx) => {
            const startF = 440 + (idx % 3) * 165;
            this.scheduleTone(acidT + tOff, 0.08, startF, startF * 1.6, 0.12 * v, 'sine');
          });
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
        case 'boost': {
          // Crisp, light ascending sparkle for Extra Turn without overpowering piece-entry or victory cues
          this.scheduleTone(now, 0.14, 659.25, 880, 0.14 * v, 'triangle', 2600);
          this.scheduleTone(now + 0.065, 0.2, 987.77, 1318.5, 0.14 * v, 'sine');
          break;
        }
        case 'confettiPop': {
          this.triggerBoomNoise(now, v, 1200, 0.22);
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
            this.scheduleTone(now + idx * 0.08, 0.24, f, f, 0.22 * v, 'triangle');
          });
          break;
        }
        // 4) Triumphant 2.5s ascending brass & bell victory stinger with shimmering tail
        case 'victory':
        case 'sfx_scarab_win':
        case 'sfx_leviathan_win':
        case 'sfx_phoenix_win':
        case 'sfx_oni_win':
        case 'sfx_golem_win':
        case 'sfx_wyrm_win': {
          this.duckMusicTemporarily(2.6);
          const fanfare = [
            { t: 0.0, f: 523.25, d: 0.36 }, // C5
            { t: 0.18, f: 659.25, d: 0.36 }, // E5
            { t: 0.36, f: 783.99, d: 0.38 }, // G5
            { t: 0.58, f: 1046.5, d: 1.85 }, // C6 triumphant hold
          ];
          fanfare.forEach(({ t, f, d }) => {
            this.scheduleTone(now + t, d, f, f, 0.19 * v, 'sawtooth', 2600, 'lowpass', 1.4);
            this.scheduleTone(now + t, d * 1.05, f * 0.5, f * 0.5, 0.14 * v, 'triangle', 1400);
          });
          // Radiant victory brass chord bed + crystalline bells
          const chordT = now + 0.58;
          [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
            this.scheduleTone(chordT, 1.85, f, f, 0.09 * v, 'triangle', 2200);
            this.scheduleTone(chordT + 0.04, 1.65, f * 2, f * 2, 0.045 * v, 'sine');
          });
          // Shimmering high-hat / chime cascade tail
          this.scheduleNoiseSweep(chordT, 1.35, 5800, 8200, 0.075 * v, 'highpass', 1.4);
          break;
        }
        case 'powerUse': {
          this.scheduleTone(now, 0.14, 523.25, 783.99, 0.18 * v, 'triangle', 2800);
          this.scheduleTone(now + 0.06, 0.24, 783.99, 1174.66, 0.18 * v, 'sine');
          this.scheduleNoiseSweep(now, 0.22, 1600, 4200, 0.09 * v, 'bandpass', 1.8);
          break;
        }
        case 'powerShieldBlock': {
          this.scheduleTone(now, 0.12, 920, 460, 0.24 * v, 'triangle', 2400);
          this.scheduleTone(now + 0.04, 0.28, 660, 880, 0.16 * v, 'sine');
          this.scheduleNoiseSweep(now, 0.26, 3200, 900, 0.14 * v, 'bandpass', 2.0);
          break;
        }
        case 'powerSwap': {
          this.scheduleTone(now, 0.16, 440, 880, 0.18 * v, 'sine');
          this.scheduleTone(now + 0.1, 0.2, 987.77, 523.25, 0.18 * v, 'triangle', 2600);
          this.scheduleNoiseSweep(now + 0.02, 0.25, 800, 3200, 0.12 * v, 'bandpass', 1.5);
          break;
        }
        case 'powerChain': {
          // Exciting ascending combo chime for chained rune triggers
          [587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
            this.scheduleTone(now + idx * 0.055, 0.2, f, f * 1.04, 0.16 * v, 'triangle', 3200);
            this.scheduleTone(now + idx * 0.055 + 0.015, 0.16, f * 1.5, f * 1.5, 0.07 * v, 'sine');
          });
          this.scheduleNoiseSweep(now, 0.26, 2200, 5600, 0.09 * v, 'bandpass', 2.0);
          break;
        }
        case 'levelUp': {
          // Celebratory orchestral-feeling Level-Up fanfare with initial slam impact & sparkling arpeggio
          this.duckMusicTemporarily(2.4, 0.2);
          this.triggerBoomNoise(now, v * 0.55, 420, 0.22);
          this.scheduleTone(now, 0.26, 130.81, 65.41, 0.22 * v, 'sine');
          const arp = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
          arp.forEach((f, idx) => {
            const t = now + idx * 0.075;
            this.scheduleTone(t, 0.42, f, f, 0.17 * v, 'triangle', 3400);
            this.scheduleTone(t, 0.36, f * 2, f * 2, 0.06 * v, 'sine');
          });
          // Warm triumphant foundation chord under peak note
          const peakT = now + 0.46;
          [261.63, 392.0, 523.25, 659.25, 1046.5].forEach((f) => {
            this.scheduleTone(peakT, 1.45, f, f, 0.11 * v, 'sawtooth', 1800, 'lowpass', 1.4);
          });
          this.triggerBoomNoise(peakT, v * 0.65, 1600, 0.32);
          this.scheduleNoiseSweep(peakT, 1.1, 4800, 8800, 0.08 * v, 'highpass', 1.5);
          break;
        }
        case 'bracketAdvance': {
          this.duckMusicTemporarily(1.2, 0.35);
          this.triggerBoomNoise(now, v * 0.6, 980, 0.24);
          this.scheduleTone(now, 0.2, 392.0, 392.0, 0.2 * v, 'triangle', 1900);
          this.scheduleTone(now + 0.14, 0.48, 587.33, 587.33, 0.22 * v, 'sawtooth', 2400, 'lowpass', 1.5);
          this.scheduleTone(now + 0.18, 0.56, 880.0, 880.0, 0.14 * v, 'sine');
          break;
        }
        case 'tourneyEliminated': {
          this.duckMusicTemporarily(1.4, 0.35);
          [329.63, 293.66, 261.63, 196.0].forEach((f, idx) => {
            this.scheduleTone(now + idx * 0.16, 0.38, f, f * 0.96, 0.16 * v, 'triangle', 1100);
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
    if (!this.ctx || !this.canSpawnSfxVoice(true)) return;
    // Reuse pre-baked shared noise buffer so captures/fatalities never stall the main thread
    const buffer = this.getNoiseBuffer(Math.max(1.0, duration));
    if (!buffer) return;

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
    this.trackSfxNode(noise, nGain, [noise, filter, nGain]);
    noise.start(now);
    noise.stop(now + duration);
  }

  private preloadCoreSfx(): void {
    const coreKeys: SoundEffect[] = [
      'diceRoll',
      'diceResult',
      'sfx_fatality_temporal',
      'sfx_fatality_abyss',
      'sfx_fatality_supernova',
      'sfx_fatality_kanabo',
      'sfx_fatality_gravity',
      'sfx_fatality_acid',
    ];
    for (const key of coreKeys) {
      const ogg = getAudioAssetPath(key, 'ogg');
      const mp3 = getAudioAssetPath(key, 'mp3');
      if (ogg && !this.audioBufferCache.has(ogg) && !this.audioBufferLoads.has(ogg)) {
        void this.loadAudioBuffer(ogg, mp3 || undefined);
      }
    }
  }

  private loadAudioBuffer(path: string, fallbackPath?: string): Promise<AudioBuffer | null> {
    const existing = this.audioBufferLoads.get(path);
    if (existing) return existing;
    const ctx = this.ctx;
    if (!ctx) return Promise.resolve(null);
    const tryDecode = (url: string): Promise<AudioBuffer> =>
      fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data.slice(0)));

    const pending = tryDecode(path)
      .catch(() => {
        if (fallbackPath && fallbackPath !== path) {
          return tryDecode(fallbackPath);
        }
        throw new Error('decode failed');
      })
      .then((decoded) => {
        this.audioBufferCache.set(path, decoded);
        return decoded;
      })
      .catch(() => {
        // Remember the failure so we never re-fetch the same missing asset.
        this.audioBufferCache.set(path, null);
        return null;
      })
      .finally(() => {
        this.audioBufferLoads.delete(path);
      });
    this.audioBufferLoads.set(path, pending);
    return pending;
  }

  private playAudioBuffer(buffer: AudioBuffer, volume: number, playbackRate: number = 1): void {
    if (!this.ctx) return;
    try {
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      if (playbackRate !== 1) source.playbackRate.setValueAtTime(playbackRate, this.ctx.currentTime);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime);
      source.connect(gain);
      gain.connect(this.getSfxTarget());
      this.trackSfxNode(source, gain, [source, gain]);
      source.start();
    } catch {
      // Ignore playback failures; synth fallback remains available on the next trigger.
    }
  }
}

