/**
 * Playgama Bridge integration (Playgama Web SDK v2).
 *
 * Required steps implemented:
 *  1. playgama-bridge-config.json shipped next to index.html (public/).
 *  2. The SDK script is loaded first in <head>; bridge.initialize() is awaited before the app boots.
 *  3. platform.language drives the initial localization.
 *  4. Progress is read (one storage.get([...]) call) and written through Bridge Storage on Playgama.
 *  5. platform.isAudioEnabled / PAUSE_STATE_CHANGED / AUDIO_STATE_CHANGED are handled.
 *  6. platform.sendMessage('game_ready') is sent when the first playable screen is on.
 *  7. Interstitial ads are requested at natural pauses (results screen).
 *
 * On any other host (itch.io, localhost, Android) the Bridge runs in its mock platform or is
 * absent: the game then keeps using its normal localStorage persistence.
 */
import { AppLanguage, setLanguage } from './I18nService';
import { StorageService } from './StorageService';
import { AudioService } from './AudioService';

type BridgeLike = any;

let bridgeRef: BridgeLike | null = null;
let playgamaActive = false;
let platformAudioEnabled = true;
let platformPaused = false;
let gameReadySent = false;

let bridgeStorageActive = false;
let bridgeStorageCache: Record<string, string | null> = {};
let pendingWrites: Record<string, string> = {};
let pendingFlush: number | null = null;
let pendingDeletes: string[] = [];

export function isPlaygamaActive(): boolean {
  return playgamaActive;
}

export function isPlatformAudioEnabled(): boolean {
  return platformAudioEnabled;
}

export function isPlatformPaused(): boolean {
  return platformPaused;
}

function mapPlatformLanguage(lang: unknown): AppLanguage | null {
  const code = String(lang ?? '').toLowerCase();
  if (code.startsWith('pt')) return 'pt-BR';
  if (code.startsWith('en')) return 'en-US';
  return null;
}

function applyAudioState(): void {
  try {
    AudioService.getInstance().setPlatformAudioEnabled(platformAudioEnabled);
  } catch {
    // AudioService not ready yet — its default is enabled.
  }
}

/**
 * Must be awaited before the app (App) is constructed: nothing of the game is loaded yet.
 */
export async function initPlaygamaBridge(): Promise<void> {
  const b: BridgeLike | undefined = (window as any).bridge;
  if (!b || typeof b.initialize !== 'function') return;

  try {
    await Promise.race([
      b.initialize(),
      new Promise((resolve) => window.setTimeout(resolve, 5000)),
    ]);
    bridgeRef = b;
    const platformId = b.platform?.id;
    playgamaActive = typeof platformId === 'string' && platformId.length > 0 && platformId !== 'mock';

    // Every other host (itch.io, localhost) keeps the standard localStorage game.
    if (!playgamaActive) return;

    // 3. Localization source: platform.language (only when the player has not chosen a language).
    try {
      const storage = StorageService.getInstance();
      const mapped = mapPlatformLanguage(b.platform?.language);
      if (mapped && !storage.hasSelectedLanguage()) {
        setLanguage(mapped);
        storage.markLanguageSelected();
      }
    } catch {
      // keep the stored language
    }

    // 5. Audio state at startup.
    platformAudioEnabled = b.platform?.isAudioEnabled !== false;
    applyAudioState();

    // 5. Pause / audio state events.
    try {
      const ev = b.EVENT_NAME || {};
      b.platform.on(ev.PAUSE_STATE_CHANGED ?? 'pause_state_changed', (paused: boolean) => {
        platformPaused = Boolean(paused);
        window.dispatchEvent(new CustomEvent('playgama:pause', { detail: platformPaused }));
      });
      b.platform.on(ev.AUDIO_STATE_CHANGED ?? 'audio_state_changed', (enabled: boolean) => {
        platformAudioEnabled = Boolean(enabled);
        applyAudioState();
        window.dispatchEvent(new CustomEvent('playgama:audio', { detail: platformAudioEnabled }));
      });
    } catch {
      // events unsupported on this platform
    }

    setPlaygamaLoadingProgress(10);
  } catch (err) {
    console.warn('Playgama Bridge init failed — continuing without platform integration', err);
  }
}

export function setPlaygamaLoadingProgress(percent: number): void {
  if (!bridgeRef || !playgamaActive) return;
  try {
    bridgeRef.setGameLoadingProgress?.(Math.max(0, Math.min(100, Math.round(percent))));
  } catch {
    // ignore
  }
}

/** 6. Tell the platform the first playable screen is ready (after the loading screen is gone). */
export function notifyPlaygamaGameReady(): void {
  if (gameReadySent) return;
  gameReadySent = true;
  if (!bridgeRef || !playgamaActive) return;
  try {
    setPlaygamaLoadingProgress(100);
    bridgeRef.platform?.sendMessage?.('game_ready');
  } catch {
    // ignore
  }
}

/** 7. Interstitial at a natural pause (results screen). The Bridge decides frequency. */
export function showPlaygamaInterstitial(): void {
  if (!bridgeRef || !playgamaActive) return;
  try {
    if (bridgeRef.advertisement?.isInterstitialSupported === false) return;
    bridgeRef.advertisement?.showInterstitial?.();
  } catch {
    // ignore
  }
}

// ---------------------------------------------------------------------------
// 4. Storage: preload every key once, then write through Bridge in batches.
// ---------------------------------------------------------------------------

export function isBridgeStorageActive(): boolean {
  return bridgeStorageActive;
}

export function bridgeStorageGet(key: string): string | null {
  return bridgeStorageCache[key] ?? null;
}

export async function initPlaygamaStorage(keys: string[]): Promise<void> {
  if (!bridgeRef || !playgamaActive) return;
  try {
    const data = await bridgeRef.storage.get(keys);
    const cache: Record<string, string | null> = {};
    keys.forEach((key, index) => {
      let value: unknown;
      if (Array.isArray(data)) value = data[index];
      else if (data && typeof data === 'object') value = (data as Record<string, unknown>)[key];
      cache[key] = value === null || value === undefined ? null : String(value);
    });
    bridgeStorageCache = cache;
    bridgeStorageActive = true;
  } catch {
    bridgeStorageActive = false;
  }
}

function flushBridgeWrites(): void {
  pendingFlush = null;
  if (!bridgeRef || !bridgeStorageActive) return;
  try {
    const keys = Object.keys(pendingWrites);
    if (keys.length > 0) {
      const values = keys.map((k) => pendingWrites[k]);
      bridgeRef.storage.set(keys, values).catch(() => {});
    }
    pendingWrites = {};
    if (pendingDeletes.length > 0) {
      const toDelete = pendingDeletes;
      pendingDeletes = [];
      bridgeRef.storage.delete(toDelete).catch(() => {});
    }
  } catch {
    pendingWrites = {};
    pendingDeletes = [];
  }
}

export function bridgeStorageSet(key: string, value: string): void {
  bridgeStorageCache[key] = value;
  pendingWrites[key] = value;
  if (pendingFlush === null) pendingFlush = window.setTimeout(flushBridgeWrites, 0);
}

export function bridgeStorageDelete(key: string): void {
  delete bridgeStorageCache[key];
  delete pendingWrites[key];
  pendingDeletes.push(key);
  if (pendingFlush === null) pendingFlush = window.setTimeout(flushBridgeWrites, 0);
}
