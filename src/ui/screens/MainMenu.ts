import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import { getLocalizedAchievement, getLocalizedGuardian, getLocalizedModeName, t } from '../../services/I18nService';
import { getAchievementDefinition } from '../../game/progression/Achievements';
import {
  PIECE_STYLES,
  PieceStyleId,
  getPieceStyleMeta,
  getCreatureHeroPath,
  normalizePieceStyleId,
} from '../../game/board/PieceCatalog';
import { getGuardianConfig, normalizeGuardianId } from '../../game/board/guardians.config';
import { createGuardianShowcaseCanvas, GuardianShowcaseController } from '../components/GuardianShowcaseCanvas';
import type { FatalityPreviewController } from '../components/FatalityPreviewCanvas';
import { formatMatchDuration } from '../../game/core/SavedMatch';
import type { GameModeType } from '../../game/core/GameConfig';
import { getXpProgress } from '../../game/progression/PlayerProgression';
import { createPlayer } from '../../game/players/Player';
import {
  advanceTournamentStage,
  buildTournamentMatchConfig,
  getNextTournamentStage,
} from '../../game/modes/TournamentManager';

const MUSIC_ON_SVG = `
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
  </svg>
`;

const MUSIC_OFF_SVG = `
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
    <line x1="3" y1="3" x2="21" y2="21"/>
  </svg>
`;

export function createMainMenu(): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view menu-screen menu-realms-screen active';
  container.id = 'screen-main-menu';

  const storage = StorageService.getInstance();
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();

  const rawSavedName = storage.getPlayerName();
  const playerName =
    rawSavedName === 'Jogador 1' || rawSavedName === 'Player 1'
      ? t('defaultPlayerName')
      : rawSavedName;
  const stats = storage.getStats();
  const progression = storage.getProgression();
  const xpInfo = getXpProgress(progression);
  let selectedStyle: PieceStyleId = normalizePieceStyleId(storage.getPieceStyle());
  let selectedMode: GameModeType = (stats.lastPlayedMode as GameModeType) || 'Power';
  const savedMatch = storage.getSavedMatch();
  const activeTourney = storage.getTournamentState();
  const hasActiveTourney = Boolean(
    activeTourney &&
      (activeTourney.status === 'IN_PROGRESS' || activeTourney.status === 'ADVANCE_READY')
  );
  const activeTourneyTargetStage = activeTourney
    ? activeTourney.status === 'ADVANCE_READY'
      ? getNextTournamentStage(activeTourney.stage) || activeTourney.stage
      : activeTourney.stage
    : null;
  const activeTourneyStageLabel =
    activeTourneyTargetStage === 'FINAL'
      ? t('tourneyStageFinal')
      : activeTourneyTargetStage === 'SEMIFINAL'
        ? t('tourneyStageSemi')
        : t('tourneyStageRound1');
  const savedHuman = savedMatch
    ? savedMatch.players.find((p) => p.type === 'HUMAN') || savedMatch.players[0]
    : null;
  const savedHumanGuardian = savedHuman ? getLocalizedGuardian(savedHuman.pieceStyle) : null;
  // Never cover the menu on entry: the resume card opens only from the "Retomar" shortcut.
  const resumeModalClass = 'modal-backdrop';
  const savedMatchModalHtml =
    savedMatch && savedHuman && savedHumanGuardian
      ? `
    <div class="${resumeModalClass}" id="resume-match-modal" role="dialog" aria-modal="true" aria-labelledby="resume-modal-title">
      <div class="modal-card resume-match-card">
        <button type="button" class="resume-close-btn" id="btn-close-resume-modal" aria-label="${t('close')}" title="${t('close')}">×</button>
        <div class="resume-match-header">
          <div class="resume-guardian-avatar">
            <img src="${getCreatureHeroPath(savedHuman.pieceStyle)}" alt="${savedHumanGuardian.name}" />
          </div>
          <div class="resume-match-head-copy">
            <h3 class="modal-title" id="resume-modal-title">${t('resumeTitle')}</h3>
            <span class="resume-mode-tag">${getLocalizedModeName(savedMatch.config.mode)} · ${savedHumanGuardian.name}</span>
          </div>
        </div>
        <p class="modal-desc resume-modal-desc">${t('resumeDesc')}</p>
        <div class="resume-stats-strip tabular-nums">
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${savedMatch.currentTurn}</span>
            <span class="resume-stat-lbl">${t('resumeTurnLabel')}</span>
          </div>
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${formatMatchDuration(savedMatch.elapsedMs)}</span>
            <span class="resume-stat-lbl">${t('resumeTimeLabel')}</span>
          </div>
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${savedHuman.stats.piecesCaptured}</span>
            <span class="resume-stat-lbl">${t('resumeKillsLabel')}</span>
          </div>
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${savedHuman.stats.piecesLost ?? 0}</span>
            <span class="resume-stat-lbl">${t('resumeDeathsLabel')}</span>
          </div>
        </div>
        <div class="modal-actions resume-modal-actions">
          <button type="button" class="btn-primary" id="btn-resume-saved-match">${t('resumeBtn')}</button>
          <button type="button" class="btn-secondary" id="btn-discard-saved-match">${t('resumeDiscardBtn')}</button>
        </div>
      </div>
    </div>
  `
      : '';

  const initials =
    playerName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'LA';

  const renderGuardianStage = (meta = getPieceStyleMeta(selectedStyle)) => {
    const guardian = getGuardianConfig(meta.id);
    const loc = getLocalizedGuardian(meta.id);
    return `
      <div class="guardian-plaque" style="--guardian-accent: ${guardian.corPrimaria};">
        <span class="guardian-plaque-title">${t('menuGuardianCurrent')} · ${loc.rarity}</span>
      </div>

      <div class="guardian-pedestal-stage" style="--guardian-accent: ${guardian.corPrimaria};">
        <div class="guardian-aura" aria-hidden="true"></div>
        <div class="menu-embers" aria-hidden="true">
          <span class="menu-ember"></span>
          <span class="menu-ember"></span>
          <span class="menu-ember"></span>
          <span class="menu-ember"></span>
          <span class="menu-ember"></span>
          <span class="menu-ember"></span>
          <span class="menu-ember"></span>
          <span class="menu-ember"></span>
          <span class="menu-ember"></span>
          <span class="menu-ember"></span>
        </div>
        <div class="guardian-canvas-slot" id="guardian-showcase-slot" title="${t('menuTapToAnimate')}"></div>
        <div class="guardian-rune-ring" aria-hidden="true"></div>
      </div>

      <div class="guardian-roster-card" style="--guardian-accent: ${guardian.corPrimaria};">
        <div class="guardian-carousel-row">
          <button class="guardian-arrow-btn" id="btn-guardian-prev" aria-label="${t('menuPrevGuardian')}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>

          <div class="guardian-mini-strip" role="radiogroup" aria-label="${t('menuChooseGuardian')}">
            ${PIECE_STYLES.map((st) => {
              const stLoc = getLocalizedGuardian(st.id);
              return `
                <button
                  type="button"
                  class="guardian-mini-tile ${st.id === selectedStyle ? 'active' : ''}"
                  data-guardian-id="${st.id}"
                  title="${stLoc.name} · ${stLoc.fatalityName}"
                >
                  <img src="${getCreatureHeroPath(st.id)}" alt="${stLoc.name}" referrerPolicy="no-referrer" />
                </button>
              `;
            }).join('')}
          </div>

          <button class="guardian-arrow-btn" id="btn-guardian-next" aria-label="${t('menuNextGuardian')}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>

        <div class="guardian-caption-box">
          <h3 class="guardian-active-name" id="menu-guardian-name">${loc.name}</h3>
          <p class="guardian-active-sub" id="menu-guardian-sub">${loc.subtitle} · Fatality: <strong>${loc.fatalityName}</strong></p>
          <button type="button" class="guardian-preview-btn" id="btn-preview-fatality">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
            <span>${t('menuPreviewFatality')}</span>
          </button>
        </div>
      </div>
    `;
  };

  const musicMuted = audio.isMusicMuted();
  const achievementsState = storage.getAchievementsState();
  const equippedBadge = getAchievementDefinition(achievementsState.equippedBadgeId);
  const equippedBadgeLoc = equippedBadge ? getLocalizedAchievement(equippedBadge.id) : null;
  const menuModes: Array<{
    id: GameModeType;
    title: string;
    meta?: string;
    summary: string;
    iconSvg: string;
    accent: string;
    featured?: boolean;
  }> = [
    {
      id: 'Power',
      title: t('modePowerTitle'),
      meta: t('menuModePowerMeta'),
      summary: t('menuModeSummaryPower'),
      accent: '#c18cff',
      featured: true,
      iconSvg: `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/>
        </svg>
      `,
    },
    {
      id: 'Classic',
      title: t('modeClassicTitle'),
      summary: t('menuModeSummaryClassic'),
      accent: '#f5c451',
      iconSvg: `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect width="18" height="18" x="3" y="3" rx="4"/>
          <circle cx="8.5" cy="8.5" r="1.4" fill="currentColor"/>
          <circle cx="15.5" cy="15.5" r="1.4" fill="currentColor"/>
          <circle cx="12" cy="12" r="1.4" fill="currentColor"/>
        </svg>
      `,
    },
    {
      id: 'Quick',
      title: t('modeQuickTitle'),
      summary: t('menuModeSummaryQuick'),
      accent: '#49d6ba',
      iconSvg: `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
        </svg>
      `,
    },
    {
      id: 'Blitz',
      title: t('modeBlitzTitle'),
      summary: t('menuModeSummaryBlitz'),
      accent: '#f97316',
      iconSvg: `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="13" r="8"/>
          <path d="M12 9v4l2.5 1.5"/>
          <path d="M9 2h6"/>
        </svg>
      `,
    },
    {
      id: 'Tournament',
      title: t('modeTournamentTitle'),
      summary: t('menuModeSummaryTournament'),
      accent: '#eab308',
      iconSvg: `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
          <path d="M4 22h16"/>
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
        </svg>
      `,
    },
  ];
  if (!menuModes.some((m) => m.id === selectedMode)) {
    selectedMode = 'Power';
  }
  const activeModeObj = menuModes.find((m) => m.id === selectedMode) || menuModes[0];

  container.innerHTML = `
    <div class="realms-menu-shell">
      <header class="realms-menu-topbar">
        <button class="realms-profile-plate" id="user-badge" aria-label="${t('menuProfileAria')}" ${
          equippedBadgeLoc ? `title="${equippedBadgeLoc.title}"` : ''
        }>
          <div class="avatar-badge-wrap">
            <div class="avatar-circle">${initials}</div>
            ${
              equippedBadge && equippedBadgeLoc
                ? `<span class="menu-equipped-crest" style="--badge-accent: ${equippedBadge.accentColor};" aria-hidden="true"><img src="${getCreatureHeroPath(equippedBadge.guardianStyle)}" alt="" class="crest-guardian-img" /></span>`
                : ''
            }
          </div>
          <div class="user-info">
            <div class="user-name-row">
              <span class="user-name">${playerName}</span>
              ${
                equippedBadge && equippedBadgeLoc
                  ? `<span class="menu-equipped-pill" style="--badge-accent: ${equippedBadge.accentColor};">${equippedBadgeLoc.title}</span>`
                  : ''
              }
              <span class="menu-xp-label tabular-nums">${t('resultsLevelShort', { level: progression.level })}</span>
            </div>
            <span class="user-level tabular-nums">${stats.gamesWon} ${t('winsShort')} · ${stats.gamesPlayed} ${t('matchesShort')}${progression.crowns > 0 ? ` · 👑 ${progression.crowns}` : ''}</span>
            <span class="menu-xp">
              <span class="menu-xp-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${xpInfo.percent}">
                <span class="menu-xp-fill" style="width:${xpInfo.percent}%"></span>
              </span>
              <span class="menu-xp-pct tabular-nums">${xpInfo.percent}%</span>
            </span>
          </div>
          <span class="profile-plate-chevron" aria-hidden="true">›</span>
        </button>

        <div class="realms-topbar-actions">
          <button
            class="btn-icon ${musicMuted ? '' : 'is-music-on'}"
            id="btn-toggle-music-menu"
            aria-label="${musicMuted ? t('menuMusicOffAria') : t('menuMusicOnAria')}"
            title="${t('menuMusicTitle')}"
          >
            ${musicMuted ? MUSIC_OFF_SVG : MUSIC_ON_SVG}
          </button>
          <button class="btn-icon" id="btn-quick-settings" aria-label="${t('menuSettingsAria')}">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          </button>
          <button class="btn-icon menu-help-trigger" id="btn-menu-help" aria-label="${t('menuHelpAria')}" title="${t('menuHelpAria')}">?</button>
        </div>
      </header>

      <div class="realms-mobile-brand" aria-hidden="true">
        <span class="realms-mobile-title">LUDO</span>
        <span class="realms-mobile-sub">EXOTIC REALMS</span>
      </div>

      <div class="realms-menu-stage">
        <aside class="realms-nav-panel">
          <div class="realms-crest-lockup">
            <svg class="realms-crest-wings" viewBox="0 0 180 42" fill="none" aria-hidden="true">
              <path d="M90 6L98 18L90 32L82 18L90 6Z" fill="#c084fc" stroke="#fde68a" stroke-width="1.6"/>
              <path d="M74 18C52 12 30 6 10 10C24 18 36 22 52 24C36 25 22 24 12 28C30 31 54 29 74 24" stroke="#eab308" stroke-width="2" stroke-linecap="round"/>
              <path d="M106 18C128 12 150 6 170 10C156 18 144 22 128 24C144 25 158 24 168 28C150 31 126 29 106 24" stroke="#eab308" stroke-width="2" stroke-linecap="round"/>
            </svg>
            <h1 class="realms-main-title">Ludo</h1>
            <p class="realms-sub-title">Exotic Realms</p>
            <span class="realms-tagline">${t('menuTagline')}</span>
          </div>

          <section class="realms-mode-picker" aria-label="${t('modesTitle')}">
            <div class="realms-mode-header">
              <h2 class="realms-mode-picker-title">${t('menuModeSelectHint')}</h2>
              <button type="button" class="realms-mode-all-btn" id="btn-modes-quick" aria-label="${t('modesTitle')}">
                <span>${t('menuModesAllLabel')}</span>
                <span aria-hidden="true">›</span>
              </button>
            </div>
            <div class="realms-mode-options" role="radiogroup" aria-label="${t('modesTitle')}">
              ${menuModes
                .map((mode) =>
                  mode.featured
                    ? `
                <button type="button" class="realms-mode-option is-featured ${mode.id === selectedMode ? 'selected' : ''}"
                  style="--mode-accent: ${mode.accent};"
                  data-mode-id="${mode.id}" role="radio" aria-checked="${mode.id === selectedMode}">
                  <span class="realms-mode-mark" aria-hidden="true">${mode.iconSvg}</span>
                  <span class="realms-mode-featured-copy">
                    <span class="realms-mode-title">${mode.title}</span>
                    ${mode.meta ? `<span class="realms-mode-meta">${mode.meta}</span>` : ''}
                  </span>
                  <span class="realms-mode-featured-tag">${t('menuModeFeaturedTag')}</span>
                </button>
              `
                    : `
                <button type="button" class="realms-mode-option ${mode.id === selectedMode ? 'selected' : ''}"
                  style="--mode-accent: ${mode.accent};"
                  data-mode-id="${mode.id}" role="radio" aria-checked="${mode.id === selectedMode}">
                  <span class="realms-mode-mark" aria-hidden="true">${mode.iconSvg}</span>
                  <span class="realms-mode-title">${mode.title}</span>
                </button>
              `
                )
                .join('')}
            </div>
            <p class="realms-mode-summary" id="menu-mode-summary" style="--mode-accent: ${activeModeObj.accent};">${activeModeObj.summary}</p>
          </section>

          <div class="realms-nav-buttons">
            <button class="btn-primary realms-play-cta" id="btn-play" aria-label="${t('menuPlay')} · ${getLocalizedModeName(selectedMode)}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              <span class="realms-play-text">${t('menuPlay')} · <span class="realms-play-mode-label">${getLocalizedModeName(selectedMode)}</span></span>
            </button>

            <button class="realms-rail-btn" id="btn-modes" aria-label="${t('menuModes')}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect width="7" height="7" x="3" y="3" rx="1"/>
                <rect width="7" height="7" x="14" y="3" rx="1"/>
                <rect width="7" height="7" x="14" y="14" rx="1"/>
                <rect width="7" height="7" x="3" y="14" rx="1"/>
              </svg>
              <span>${t('menuModes')}</span>
            </button>

            ${hasActiveTourney ? `<button class="resume-saved-shortcut resume-tourney-shortcut" id="btn-resume-tourney-menu" type="button"><span aria-hidden="true">🏆</span><span>${t('menuResumeTourneyBtn', { stage: activeTourneyStageLabel })}</span><span aria-hidden="true">›</span></button>` : ''}
            ${savedMatch ? `<button class="resume-saved-shortcut" id="btn-open-resume" type="button">↻ <span>${t('resumeReopenBtn')}</span></button>` : ''}

            <button class="realms-rail-btn" id="btn-classic-quick" aria-label="${t('menuGuardians')}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              <span>${t('menuGuardians')}</span>
            </button>

            <button class="realms-rail-btn" id="btn-menu-profile" aria-label="${t('menuProfile')}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                <path d="M4 22h16"/>
                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
              </svg>
              <span>${t('menuProfile')}</span>
            </button>

            <button class="realms-rail-btn" id="nav-settings" aria-label="${t('menuSettingsAria')}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="4" y1="21" x2="4" y2="14"/>
                <line x1="4" y1="10" x2="4" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="12"/>
                <line x1="12" y1="8" x2="12" y2="3"/>
                <line x1="20" y1="21" x2="20" y2="16"/>
                <line x1="20" y1="12" x2="20" y2="3"/>
                <line x1="1" y1="14" x2="7" y2="14"/>
                <line x1="9" y1="8" x2="15" y2="8"/>
                <line x1="17" y1="16" x2="23" y2="16"/>
              </svg>
              <span>${t('menuSettings')}</span>
            </button>
          </div>
        </aside>

        <section class="realms-guardian-showcase" id="guardian-showcase-mount">
          ${renderGuardianStage()}
        </section>
      </div>
    </div>

    <div class="modal-backdrop" id="menu-help-modal" role="dialog" aria-modal="true" aria-labelledby="menu-help-title">
      <div class="modal-card menu-help-card">
        <span class="fatality-banner-tag">LUDO EXOTIC REALMS</span>
        <h3 class="modal-title" id="menu-help-title">${t('menuHelpTitle')}</h3>
        <div class="menu-help-list">
          <p>${t('menuHelpClassic')}</p>
          <p>${t('menuHelpQuick')}</p>
          <p>${t('menuHelpPower')}</p>
          <p>${t('menuHelpDice')}</p>
          <p>${t('menuHelpKills')}</p>
          <p>${t('menuHelpSafety')}</p>
        </div>
        <div class="modal-actions"><button type="button" class="btn-primary" id="btn-close-menu-help">${t('close')}</button></div>
      </div>
    </div>

    <div class="modal-backdrop" id="fatality-preview-modal">
      <div class="modal-card fatality-preview-card" id="fatality-preview-card">
        <span class="fatality-banner-tag">${t('fatalityRevealTitle')}</span>
        <h3 class="modal-title" id="preview-guardian-title"></h3>
        <p class="fatality-preview-move" id="preview-fatality-name"></p>
        <div class="fatality-preview-stage" id="fatality-preview-stage"></div>
        <span class="fatality-preview-step" id="preview-fatality-step"></span>
        <p class="modal-desc" id="preview-fatality-desc"></p>
        <div class="modal-actions">
          <button type="button" class="btn-primary" id="btn-replay-fatality-preview">${t('menuReplayFatality')}</button>
          <button type="button" class="btn-secondary" id="btn-close-fatality-preview">${t('close')}</button>
        </div>
      </div>
    </div>
    ${savedMatchModalHtml}
  `;

  const showcaseMount = container.querySelector('#guardian-showcase-mount') as HTMLElement;
  const musicBtn = container.querySelector('#btn-toggle-music-menu') as HTMLButtonElement | null;
  const previewModal = container.querySelector('#fatality-preview-modal') as HTMLElement;
  const menuHelpModal = container.querySelector('#menu-help-modal') as HTMLElement | null;
  container.querySelector('#btn-menu-help')?.addEventListener('click', () => {
    audio.playSfx('button');
    menuHelpModal?.classList.add('open');
  });
  container.querySelector('#btn-close-menu-help')?.addEventListener('click', () => {
    audio.playSfx('button');
    menuHelpModal?.classList.remove('open');
  });
  const previewCard = container.querySelector('#fatality-preview-card') as HTMLElement;
  const previewTitle = container.querySelector('#preview-guardian-title') as HTMLElement;
  const previewMove = container.querySelector('#preview-fatality-name') as HTMLElement;
  const previewStage = container.querySelector('#fatality-preview-stage') as HTMLElement;
  const previewStep = container.querySelector('#preview-fatality-step') as HTMLElement;
  const previewDesc = container.querySelector('#preview-fatality-desc') as HTMLElement;

  let showcaseController: GuardianShowcaseController | null = null;
  const mountShowcaseCanvas = () => {
    const slot = showcaseMount.querySelector('#guardian-showcase-slot') as HTMLElement | null;
    if (!slot) return;
    if (!showcaseController) {
      showcaseController = createGuardianShowcaseCanvas(selectedStyle);
    } else {
      showcaseController.setGuardian(selectedStyle);
    }
    slot.innerHTML = '';
    slot.appendChild(showcaseController.canvas);
  };

  let fatalityPreviewPlayer: FatalityPreviewController | null = null;

  const playFatalityPreview = async () => {
    const guardian = getGuardianConfig(selectedStyle);
    const loc = getLocalizedGuardian(selectedStyle);
    previewCard?.style.setProperty('--guardian-accent', guardian.corPrimaria);
    if (previewTitle) previewTitle.textContent = `${loc.name} · ${loc.rarity}`;
    if (previewMove) previewMove.textContent = loc.fatalityName;
    if (previewDesc) previewDesc.textContent = loc.fatalityDesc;

    showcaseController?.setPaused(true);
    audio.playSfx(guardian.sfxKey);
    haptic.medium();
    if (!fatalityPreviewPlayer) {
      const { createFatalityPreviewCanvas } = await import('../components/FatalityPreviewCanvas');
      if (!container.isConnected || !previewStage) return;
      fatalityPreviewPlayer = createFatalityPreviewCanvas((label) => {
        if (previewStep) previewStep.textContent = label;
      });
      previewStage.appendChild(fatalityPreviewPlayer.canvas);
    }
    fatalityPreviewPlayer.play(selectedStyle);
  };

  container.querySelector('#btn-replay-fatality-preview')?.addEventListener('click', () => {
    void playFatalityPreview();
  });

  container.querySelector('#btn-close-fatality-preview')?.addEventListener('click', () => {
    audio.playSfx('button');
    fatalityPreviewPlayer?.stop();
    showcaseController?.setPaused(false);
    previewModal?.classList.remove('open');
  });

  musicBtn?.addEventListener('click', () => {
    haptic.light();
    const isNowPlaying = audio.toggleMusic();
    musicBtn.innerHTML = isNowPlaying ? MUSIC_ON_SVG : MUSIC_OFF_SVG;
    musicBtn.classList.toggle('is-music-on', isNowPlaying);
    musicBtn.setAttribute('aria-label', isNowPlaying ? t('menuMusicOnAria') : t('menuMusicOffAria'));
    if (isNowPlaying) audio.playSfx('button');
  });

  const updateSelectedGuardian = (newId: PieceStyleId) => {
    selectedStyle = normalizePieceStyleId(newId);
    storage.savePieceStyle(selectedStyle);
    if (showcaseMount) {
      showcaseMount.innerHTML = renderGuardianStage(getPieceStyleMeta(selectedStyle));
      bindGuardianListeners();
      mountShowcaseCanvas();
    }
  };

  const bindGuardianListeners = () => {
    showcaseMount.querySelectorAll('.guardian-mini-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gid = btn.getAttribute('data-guardian-id') as PieceStyleId;
        audio.playSfx('button');
        haptic.light();
        updateSelectedGuardian(gid);
      });
    });

    showcaseMount.querySelector('#btn-guardian-prev')?.addEventListener('click', () => {
      const idx = PIECE_STYLES.findIndex((s) => s.id === selectedStyle);
      const prev = PIECE_STYLES[(idx - 1 + PIECE_STYLES.length) % PIECE_STYLES.length];
      audio.playSfx('button');
      haptic.light();
      updateSelectedGuardian(prev.id);
    });

    showcaseMount.querySelector('#btn-guardian-next')?.addEventListener('click', () => {
      const idx = PIECE_STYLES.findIndex((s) => s.id === selectedStyle);
      const next = PIECE_STYLES[(idx + 1) % PIECE_STYLES.length];
      audio.playSfx('button');
      haptic.light();
      updateSelectedGuardian(next.id);
    });

    showcaseMount.querySelector('#btn-preview-fatality')?.addEventListener('click', () => {
      previewModal?.classList.add('open');
      void playFatalityPreview();
    });
  };

  bindGuardianListeners();
  mountShowcaseCanvas();

  // Warm only the active guardian's portrait in idle time so cold boot stays responsive
  const scheduleIdle =
    typeof window !== 'undefined' && 'requestIdleCallback' in window
      ? (cb: () => void) =>
          (window as unknown as { requestIdleCallback: (fn: () => void, opts?: { timeout: number }) => void })
            .requestIdleCallback(cb, { timeout: 1400 })
      : (cb: () => void) => window.setTimeout(cb, 900);

  scheduleIdle(() => {
    if (!container.isConnected) return;
    const gid = normalizeGuardianId(selectedStyle);
    void import('../components/FatalityPreviewCanvas')
      .then((mod) => mod.preloadFatalityAssets(selectedStyle, [gid]))
      .catch(() => undefined);
  });

  const resumeModal = container.querySelector('#resume-match-modal') as HTMLElement | null;
  if (resumeModal && savedMatch) {
    const closeResumeModal = () => resumeModal.classList.remove('open');
    container.querySelector('#btn-close-resume-modal')?.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.light();
      closeResumeModal();
    });
    container.querySelector('#btn-open-resume')?.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.light();
      resumeModal.classList.add('open');
    });
    resumeModal.addEventListener('click', (event) => {
      if (event.target === resumeModal) closeResumeModal();
    });
    container.querySelector('#btn-resume-saved-match')?.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.medium();
      resumeModal.classList.remove('open');
      nav.navigate('GAME', { resumeSnapshot: savedMatch });
    });

    container.querySelector('#btn-discard-saved-match')?.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.light();
      storage.clearSavedMatch();
      resumeModal.classList.remove('open');
      window.setTimeout(() => resumeModal.remove(), 220);
    });
  }

  container.querySelector('#btn-resume-tourney-menu')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    let st = storage.getTournamentState();
    if (!st) return;
    const midTourneyMatch = storage.getSavedMatch();
    if (
      st.status === 'IN_PROGRESS' &&
      midTourneyMatch &&
      midTourneyMatch.config.mode === 'Tournament' &&
      midTourneyMatch.config.tournamentStage === st.stage
    ) {
      nav.navigate('GAME', { resumeSnapshot: midTourneyMatch });
      return;
    }
    if (st.status === 'ADVANCE_READY') {
      st = advanceTournamentStage(st);
      storage.saveTournamentState(st);
    }
    const config = buildTournamentMatchConfig(st);
    const players = st.seats.map((seat) =>
      createPlayer(
        `player-${seat.color.toLowerCase()}`,
        seat.name,
        seat.color,
        seat.type,
        config.piecesPerPlayer,
        seat.pieceStyle,
        undefined
      )
    );
    nav.navigate('GAME', { config, players, forceReload: true });
  });

  const summaryEl = container.querySelector('#menu-mode-summary') as HTMLElement | null;

  container.querySelectorAll<HTMLButtonElement>('.realms-mode-option').forEach((button) => {
    button.addEventListener('click', () => {
      selectedMode = button.dataset.modeId as GameModeType;
      const modeObj = menuModes.find((m) => m.id === selectedMode) || menuModes[0];
      container.querySelectorAll<HTMLButtonElement>('.realms-mode-option').forEach((option) => {
        const isSelected = option === button;
        option.classList.toggle('selected', isSelected);
        option.setAttribute('aria-checked', String(isSelected));
      });
      if (summaryEl) {
        summaryEl.textContent = modeObj.summary;
        summaryEl.style.setProperty('--mode-accent', modeObj.accent);
      }
      const playModeLabel = container.querySelector('.realms-play-mode-label');
      if (playModeLabel) playModeLabel.textContent = getLocalizedModeName(selectedMode);
      container.querySelector('#btn-play')?.setAttribute('aria-label', `${t('menuPlay')} · ${getLocalizedModeName(selectedMode)}`);
      audio.playSfx('button');
      haptic.light();
    });
  });

  container.querySelector('#btn-play')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    storage.saveStats({ lastPlayedMode: selectedMode });
    if (selectedMode === 'Tournament') {
      const tourney = storage.getTournamentState();
      if (tourney && (tourney.status === 'ADVANCE_READY' || tourney.status === 'IN_PROGRESS')) {
        nav.navigate('MODE_SELECT');
        return;
      }
    }
    nav.navigate('PLAYER_SETUP', { mode: selectedMode });
  });

  container.querySelector('#btn-classic-quick')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('PLAYER_SETUP', { mode: 'Classic' });
  });

  container.querySelector('#btn-modes')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('MODE_SELECT');
  });

  container.querySelector('#btn-modes-quick')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('MODE_SELECT');
  });

  container.querySelector('#user-badge')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('PROFILE');
  });

  container.querySelector('#btn-menu-profile')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('PROFILE');
  });

  container.querySelector('#btn-quick-settings')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('SETTINGS');
  });

  container.querySelector('#nav-settings')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('SETTINGS');
  });

  return container;
}
