import type { GameModeType } from './GameConfig';
import type { TranslationKey } from '../../services/I18nService';

export type SupportedLanguage = 'pt-BR' | 'en-US';
export type TutorialCardPlacement = 'auto' | 'top' | 'bottom' | 'left' | 'right' | 'center';

export interface ArenaTutorialStep {
  id: string;
  selector: string;
  fallbackSelectors?: string[];
  placement: TutorialCardPlacement;
  padding?: number;
  radius?: number;
  icon: string;
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
}

export interface TutorialRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ComputedCardPlacement {
  top: number;
  left: number;
  width: number;
  placement: 'top' | 'bottom' | 'left' | 'right' | 'center';
  arrowLeft: number | null;
  arrowTop?: number | null;
}

export const ALL_GAME_MODES: readonly GameModeType[] = [
  'Classic',
  'Quick',
  'Blitz',
  'Power',
  'Tournament',
] as const;

export const ARENA_TUTORIAL_STEPS: Record<GameModeType, readonly ArenaTutorialStep[]> = {
  Classic: [
    {
      id: 'classic-board',
      selector: '#game-board-container',
      placement: 'bottom',
      padding: 4,
      radius: 14,
      icon: 'crown',
      titleKey: 'tutClassicBoardTitle',
      bodyKey: 'tutClassicBoardBody',
    },
    {
      id: 'classic-dice',
      selector: '#dice-tray-card',
      fallbackSelectors: ['#btn-roll-dice-tray'],
      placement: 'top',
      padding: 6,
      radius: 16,
      icon: 'dice',
      titleKey: 'tutClassicDiceTitle',
      bodyKey: 'tutClassicDiceBody',
    },
    {
      id: 'classic-guardian',
      selector: '#guardian-dice-bar',
      placement: 'top',
      padding: 5,
      radius: 12,
      icon: 'shield',
      titleKey: 'tutGuardianDiceTitle',
      bodyKey: 'tutGuardianDiceBody',
    },
    {
      id: 'classic-controls',
      selector: '.controls-btn-row',
      placement: 'bottom',
      padding: 6,
      radius: 12,
      icon: 'menu',
      titleKey: 'tutClassicControlsTitle',
      bodyKey: 'tutClassicControlsBody',
    },
  ],

  Quick: [
    {
      id: 'quick-board',
      selector: '#game-board-container',
      placement: 'bottom',
      padding: 4,
      radius: 14,
      icon: 'bolt',
      titleKey: 'tutQuickBoardTitle',
      bodyKey: 'tutQuickBoardBody',
    },
    {
      id: 'quick-dice',
      selector: '#dice-tray-card',
      fallbackSelectors: ['#btn-roll-dice-tray'],
      placement: 'top',
      padding: 6,
      radius: 16,
      icon: 'dice',
      titleKey: 'tutQuickDiceTitle',
      bodyKey: 'tutQuickDiceBody',
    },
    {
      id: 'quick-guardian',
      selector: '#guardian-dice-bar',
      placement: 'top',
      padding: 5,
      radius: 12,
      icon: 'shield',
      titleKey: 'tutGuardianDiceTitle',
      bodyKey: 'tutGuardianDiceBody',
    },
  ],

  Blitz: [
    {
      id: 'blitz-timer',
      selector: '#blitz-timer-row',
      placement: 'bottom',
      padding: 6,
      radius: 12,
      icon: 'timer',
      titleKey: 'tutBlitzTimerTitle',
      bodyKey: 'tutBlitzTimerBody',
    },
    {
      id: 'blitz-dice',
      selector: '#dice-tray-card',
      fallbackSelectors: ['#btn-roll-dice-tray'],
      placement: 'top',
      padding: 6,
      radius: 16,
      icon: 'dice',
      titleKey: 'tutBlitzDiceTitle',
      bodyKey: 'tutBlitzDiceBody',
    },
    {
      id: 'blitz-guardian',
      selector: '#guardian-dice-bar',
      placement: 'top',
      padding: 5,
      radius: 12,
      icon: 'shield',
      titleKey: 'tutGuardianDiceTitle',
      bodyKey: 'tutGuardianDiceBody',
    },
    {
      id: 'blitz-board',
      selector: '#game-board-container',
      placement: 'bottom',
      padding: 4,
      radius: 14,
      icon: 'flame',
      titleKey: 'tutBlitzBoardTitle',
      bodyKey: 'tutBlitzBoardBody',
    },
  ],

  Power: [
    {
      id: 'power-board',
      selector: '#game-board-container',
      placement: 'bottom',
      padding: 4,
      radius: 14,
      icon: 'spark',
      titleKey: 'tutPowerBoardTitle',
      bodyKey: 'tutPowerBoardBody',
    },
    {
      id: 'power-dock',
      selector: '#power-dock',
      placement: 'top',
      padding: 5,
      radius: 14,
      icon: 'bolt',
      titleKey: 'tutPowerDockTitle',
      bodyKey: 'tutPowerDockBody',
    },
    {
      id: 'power-surge',
      selector: '#power-surge',
      fallbackSelectors: ['.power-dock-header'],
      placement: 'top',
      padding: 6,
      radius: 12,
      icon: 'flame',
      titleKey: 'tutPowerSurgeTitle',
      bodyKey: 'tutPowerSurgeBody',
    },
    {
      id: 'power-legend',
      selector: '#btn-power-legend',
      fallbackSelectors: ['#power-dock'],
      placement: 'top',
      padding: 6,
      radius: 12,
      icon: 'book',
      titleKey: 'tutPowerGuideTitle',
      bodyKey: 'tutPowerGuideBody',
    },
    {
      id: 'power-guardian',
      selector: '#guardian-dice-bar',
      placement: 'top',
      padding: 5,
      radius: 12,
      icon: 'shield',
      titleKey: 'tutGuardianDiceTitle',
      bodyKey: 'tutGuardianDiceBody',
    },
  ],

  Tournament: [
    {
      id: 'tourney-stepper',
      selector: '.tourney-stepper',
      fallbackSelectors: ['#tournament-hud-strip'],
      placement: 'bottom',
      padding: 6,
      radius: 12,
      icon: 'trophy',
      titleKey: 'tutTourneyStepperTitle',
      bodyKey: 'tutTourneyStepperBody',
    },
    {
      id: 'tourney-cutoff',
      selector: '.tourney-cutoff-badge',
      fallbackSelectors: ['#tournament-hud-strip'],
      placement: 'bottom',
      padding: 6,
      radius: 12,
      icon: 'target',
      titleKey: 'tutTourneyCutoffTitle',
      bodyKey: 'tutTourneyCutoffBody',
    },
    {
      id: 'tourney-board',
      selector: '#game-board-container',
      placement: 'bottom',
      padding: 4,
      radius: 14,
      icon: 'crown',
      titleKey: 'tutTourneyBoardTitle',
      bodyKey: 'tutTourneyBoardBody',
    },
    {
      id: 'tourney-dice',
      selector: '#dice-tray-card',
      fallbackSelectors: ['#guardian-dice-bar'],
      placement: 'top',
      padding: 6,
      radius: 16,
      icon: 'dice',
      titleKey: 'tutTourneyDiceTitle',
      bodyKey: 'tutTourneyDiceBody',
    },
  ],
};

export function getTutorialStepsForMode(mode: GameModeType): readonly ArenaTutorialStep[] {
  return ARENA_TUTORIAL_STEPS[mode] || ARENA_TUTORIAL_STEPS.Classic;
}

/**
 * Picks the best default game language from browser/device locale string.
 * Supports `pt*` -> `pt-BR` and `en*` -> `en-US`, defaulting to `pt-BR`.
 */
export function detectPreferredLanguage(navigatorLang?: string | null): SupportedLanguage {
  const raw = (navigatorLang || '').trim().toLowerCase();
  if (raw.startsWith('en')) return 'en-US';
  if (raw.startsWith('pt')) return 'pt-BR';
  return 'pt-BR';
}

/**
 * Computes safe, non-overlapping viewport placement for the tutorial coachmark card.
 */
export function computeTutorialCardPlacement(params: {
  target: TutorialRect | null;
  viewportWidth: number;
  viewportHeight: number;
  cardHeight: number;
  preferredPlacement: TutorialCardPlacement;
  safeMargin?: number;
  gap?: number;
}): ComputedCardPlacement {
  const margin = params.safeMargin ?? 12;
  const gap = params.gap ?? 12;
  const vw = Math.max(240, params.viewportWidth);
  const vh = Math.max(320, params.viewportHeight);
  const cardWidth = Math.min(360, Math.max(240, vw - margin * 2));
  const cardHeight = Math.max(120, Math.min(vh - margin * 2, params.cardHeight));

  if (!params.target || params.preferredPlacement === 'center') {
    return {
      top: Math.max(margin, Math.round((vh - cardHeight) / 2)),
      left: Math.round((vw - cardWidth) / 2),
      width: cardWidth,
      placement: 'center',
      arrowLeft: null,
      arrowTop: null,
    };
  }

  const target = params.target;
  const spaceAbove = target.top - margin;
  const spaceBelow = vh - (target.top + target.height) - margin;
  const spaceLeft = target.left - margin;
  const spaceRight = vw - (target.left + target.width) - margin;

  const fitsAbove = spaceAbove >= cardHeight + gap;
  const fitsBelow = spaceBelow >= cardHeight + gap;
  const sideCardWidth = Math.min(320, Math.max(250, Math.max(spaceLeft, spaceRight) - gap));
  const fitsRight = spaceRight >= sideCardWidth + gap && spaceRight >= 262;
  const fitsLeft = spaceLeft >= sideCardWidth + gap && spaceLeft >= 262;

  // On wide desktop screens where a tall target (like the full board) won't fit vertically,
  // dock the card cleanly to the right or left so zero pixels of the board are covered.
  if (!fitsAbove && !fitsBelow && (fitsRight || fitsLeft)) {
    const placeRight = fitsRight && spaceRight >= spaceLeft;
    const width = Math.min(320, Math.max(250, (placeRight ? spaceRight : spaceLeft) - gap));
    const left = placeRight
      ? Math.min(vw - width - margin, Math.round(target.left + target.width + gap))
      : Math.max(margin, Math.round(target.left - gap - width));
    const targetCenterY = target.top + target.height / 2;
    const top = Math.max(margin, Math.min(vh - cardHeight - margin, Math.round(targetCenterY - cardHeight / 2)));
    const rawArrowTop = Math.round(targetCenterY - top);
    const arrowTop = Math.max(24, Math.min(cardHeight - 24, rawArrowTop));
    return {
      top,
      left,
      width,
      placement: placeRight ? 'right' : 'left',
      arrowLeft: null,
      arrowTop,
    };
  }

  let chosen: 'top' | 'bottom' = 'bottom';
  if (params.preferredPlacement === 'top') {
    chosen = fitsAbove ? 'top' : fitsBelow ? 'bottom' : spaceAbove >= spaceBelow ? 'top' : 'bottom';
  } else if (params.preferredPlacement === 'bottom') {
    chosen = fitsBelow ? 'bottom' : fitsAbove ? 'top' : spaceBelow >= spaceAbove ? 'bottom' : 'top';
  } else {
    chosen = fitsBelow || spaceBelow >= spaceAbove ? 'bottom' : 'top';
  }

  let top: number;
  if (chosen === 'top') {
    top = target.top - gap - cardHeight;
    if (top < margin) {
      top = Math.max(margin, Math.min(vh - cardHeight - margin, margin));
    }
  } else {
    top = target.top + target.height + gap;
    if (top + cardHeight > vh - margin) {
      top = Math.max(margin, vh - cardHeight - margin);
    }
  }

  const targetCenterX = target.left + target.width / 2;
  let left = Math.round(targetCenterX - cardWidth / 2);
  left = Math.max(margin, Math.min(vw - cardWidth - margin, left));

  const rawArrowLeft = Math.round(targetCenterX - left);
  const arrowLeft = Math.max(22, Math.min(cardWidth - 22, rawArrowLeft));

  const overlapTop = Math.max(top, target.top);
  const overlapBottom = Math.min(top + cardHeight, target.top + target.height);
  const overlapPx = Math.max(0, overlapBottom - overlapTop);

  return {
    top: Math.round(top),
    left,
    width: cardWidth,
    placement: overlapPx > 14 ? 'center' : chosen,
    arrowLeft: overlapPx > 14 ? null : arrowLeft,
    arrowTop: null,
  };
}
