import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StorageService } from './StorageService';

export class HapticService {
  private static instance: HapticService;
  private lastImpactAt = 0;
  private lastHeavyAt = 0;

  public static getInstance(): HapticService {
    if (!HapticService.instance) {
      HapticService.instance = new HapticService();
    }
    return HapticService.instance;
  }

  private isEnabled(): boolean {
    return StorageService.getInstance().getSettings().hapticsEnabled;
  }

  private canPulse(minCooldownMs: number, isHeavy = false): boolean {
    const now = Date.now();
    if (isHeavy) {
      if (now - this.lastHeavyAt < minCooldownMs) return false;
      this.lastHeavyAt = now;
      this.lastImpactAt = now;
      return true;
    }
    if (now - this.lastImpactAt < minCooldownMs) return false;
    this.lastImpactAt = now;
    return true;
  }

  public async light(): Promise<void> {
    if (!this.isEnabled() || !this.canPulse(120)) return;
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(8);
      }
    }
  }

  public async medium(): Promise<void> {
    if (!this.isEnabled() || !this.canPulse(140)) return;
    try {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } catch {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(16);
      }
    }
  }

  public async heavy(): Promise<void> {
    if (!this.isEnabled() || !this.canPulse(240, true)) return;
    try {
      await Haptics.impact({ style: ImpactStyle.Heavy });
    } catch {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(30);
      }
    }
  }

  public async success(): Promise<void> {
    if (!this.isEnabled() || !this.canPulse(260, true)) return;
    try {
      await Haptics.notification({ type: NotificationType.Success });
    } catch {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([18, 36, 22]);
      }
    }
  }
}
