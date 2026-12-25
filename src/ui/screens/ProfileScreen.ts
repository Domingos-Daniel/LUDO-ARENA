import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import {
  getLocalizedAchievement,
  getLocalizedAchievementTier,
  getLocalizedGuardian,
  t,
} from '../../services/I18nService';
import { getCreatureHeroPath } from '../../game/board/PieceCatalog';
import {
  AchievementId,
  EvaluatedAchievement,
  evaluateAchievements,
  getAchievementDefinition,
} from '../../game/progression/Achievements';
import { awardXp, getXpProgress } from '../../game/progression/PlayerProgression';
import {
  DailyMissionId,
  claimMissionReward,
} from '../../game/progression/DailyMissions';

type AchievementFilter = 'ALL' | 'UNLOCKED' | 'LOCKED';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message: string): void {
  const toast = document.createElement('div');
  toast.className = 'quick-toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2200);
}

export function createProfileScreen(): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view player-setup-screen active';
  container.id = 'screen-profile';

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const storage = StorageService.getInstance();

  storage.syncAchievements();

  const stats = storage.getStats();
  const masteryRecords = storage.getGuardianMastery().records || {};
  const rawSavedName = storage.getPlayerName();
  const playerName =
    rawSavedName === 'Jogador 1' || rawSavedName === 'Player 1'
      ? t('defaultPlayerName')
      : rawSavedName;
  const safePlayerName = escapeHtml(playerName);
  const initials =
    playerName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'LA';
  const winRate = stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;

  let activeFilter: AchievementFilter = 'ALL';

  const renderXpSection = () => {
    const section = container.querySelector('#profile-xp-section') as HTMLElement | null;
    if (!section) return;
    const prog = storage.getProgression();
    const info = getXpProgress(prog);
    section.innerHTML = `
      <label class="setup-section-title">${t('resultsXpTitle')}</label>
      <div class="results-xp-card">
        <div class="results-xp-head">
          <span class="results-xp-level">${t('resultsLevelShort', { level: prog.level })}</span>
          <span class="results-xp-gain tabular-nums">${prog.totalXp} XP</span>
        </div>
        <div class="results-xp-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${info.percent}">
          <div class="results-xp-fill" style="width: ${info.percent}%;"></div>
        </div>
        <span class="results-xp-progress tabular-nums">${
          info.xpRequired > 0
            ? t('resultsXpProgress', { xp: info.xp, next: info.xpRequired })
            : t('resultsXpMax')
        }</span>
      </div>
    `;
  };

  const renderDailyMissions = () => {
    const section = container.querySelector('#profile-daily-missions') as HTMLElement | null;
    if (!section) return;
    const state = storage.getDailyMissions();
    const labels: Record<string, string> = {
      CAPTURE_2: t('dailyMissionCapture2'),
      WIN_1: t('dailyMissionWin1'),
      FATALITY_1: t('dailyMissionFatality1'),
    };
    section.innerHTML = `
      <div class="achievements-section-header">
        <label class="setup-section-title">${t('dailyMissionsTitle')}</label>
        <span class="achievements-counter-pill">${t('dailyMissionsSubtitle')}</span>
      </div>
      <div class="daily-missions-list">
        ${state.missions
          .map((m) => {
            const pct = Math.min(100, Math.round((m.current / Math.max(1, m.target)) * 100));
            const canClaim = m.current >= m.target && !m.claimed;
            return `
              <div class="daily-mission-row ${m.current >= m.target ? 'is-done' : ''}">
                <div class="daily-mission-meta">
                  <span class="daily-mission-name">${labels[m.id] || m.id}</span>
                  <span class="daily-mission-progress tabular-nums">${t('dailyMissionProgress', { current: m.current, target: m.target })}</span>
                </div>
                <div class="daily-mission-bar"><div style="width:${pct}%"></div></div>
                <div class="daily-mission-reward-row">
                  <span class="daily-mission-reward">${t('dailyMissionReward', { xp: m.rewardAmount })}</span>
                  <button type="button" class="daily-mission-claim" data-mission-id="${m.id}" ${canClaim ? '' : 'disabled'}>
                    ${m.claimed ? t('dailyMissionClaimed') : t('dailyMissionClaim')}
                  </button>
                </div>
              </div>`;
          })
          .join('')}
      </div>
    `;
    section.querySelectorAll<HTMLButtonElement>('.daily-mission-claim').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.missionId as DailyMissionId;
        const res = claimMissionReward(storage.getDailyMissions(), id);
        if (!res.reward) return;
        const { nextProgression } = awardXp(storage.getProgression(), res.reward.amount);
        storage.saveProgression(nextProgression);
        storage.saveDailyMissions(res.nextState);
        audio.playSfx('button');
        haptic.light();
        showToast(t('dailyMissionToast', { xp: res.reward.amount }));
        renderDailyMissions();
        renderXpSection();
      });
    });
  };

  const renderHeroEquipped = () => {
    const heroAvatarWrap = container.querySelector('#profile-avatar-wrap') as HTMLElement | null;
    const equippedLine = container.querySelector('#profile-equipped-caption') as HTMLElement | null;
    const achState = storage.getAchievementsState();
    const equippedDef = getAchievementDefinition(achState.equippedBadgeId);

    if (heroAvatarWrap) {
      const existingCrest = heroAvatarWrap.querySelector('.profile-equipped-crest');
      existingCrest?.remove();
      if (equippedDef) {
        const loc = getLocalizedAchievement(equippedDef.id);
        const crest = document.createElement('span');
        crest.className = `profile-equipped-crest tier-${equippedDef.tier.toLowerCase()}`;
        crest.style.setProperty('--badge-accent', equippedDef.accentColor);
        crest.title = loc.title;
        crest.setAttribute('aria-label', t('profileEquippedLabel', { title: loc.title }));
        crest.innerHTML = `<img src="${getCreatureHeroPath(equippedDef.guardianStyle)}" alt="${loc.title}" class="crest-guardian-img" />`;
        heroAvatarWrap.appendChild(crest);
      }
    }

    if (equippedLine) {
      if (equippedDef) {
        const loc = getLocalizedAchievement(equippedDef.id);
        equippedLine.textContent = t('profileEquippedLabel', { title: loc.title });
        equippedLine.classList.add('has-badge');
      } else {
        equippedLine.textContent = t('profileEquippedNone');
        equippedLine.classList.remove('has-badge');
      }
    }
  };

  const renderAchievementsSection = () => {
    const section = container.querySelector('#profile-achievements-section') as HTMLElement | null;
    if (!section) return;

    const achState = storage.getAchievementsState();
    const { evaluated } = evaluateAchievements(achState, stats, masteryRecords);
    const unlockedCount = evaluated.filter((item) => item.unlocked).length;
    const totalCount = evaluated.length;
    const overallPct = Math.round((unlockedCount / Math.max(1, totalCount)) * 100);

    const filtered: EvaluatedAchievement[] = evaluated.filter((item) => {
      if (activeFilter === 'UNLOCKED') return item.unlocked;
      if (activeFilter === 'LOCKED') return !item.unlocked;
      return true;
    });

    const emptyCopy =
      activeFilter === 'UNLOCKED'
        ? t('achievementEmptyUnlocked')
        : activeFilter === 'LOCKED'
          ? t('achievementEmptyLocked')
          : '';

    section.innerHTML = `
      <div class="achievements-section-header">
        <label class="setup-section-title">${t('profileAchievementsSection')}</label>
        <span class="achievements-counter-pill tabular-nums">${t('profileAchievementsProgress', {
          unlocked: unlockedCount,
          total: totalCount,
        })}</span>
      </div>

      <div class="achievements-summary-card">
        <div class="achievements-summary-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${totalCount}" aria-valuenow="${unlockedCount}">
          <div class="achievements-summary-fill" style="width: ${overallPct}%;"></div>
        </div>
        <div class="achievements-filter-tabs" role="tablist" aria-label="${t('profileAchievementsSection')}">
          <button type="button" role="tab" class="achievements-tab-btn ${activeFilter === 'ALL' ? 'active' : ''}" data-filter="ALL" aria-selected="${activeFilter === 'ALL'}">${t('achievementFilterAll')}</button>
          <button type="button" role="tab" class="achievements-tab-btn ${activeFilter === 'UNLOCKED' ? 'active' : ''}" data-filter="UNLOCKED" aria-selected="${activeFilter === 'UNLOCKED'}">${t('achievementFilterUnlocked')}</button>
          <button type="button" role="tab" class="achievements-tab-btn ${activeFilter === 'LOCKED' ? 'active' : ''}" data-filter="LOCKED" aria-selected="${activeFilter === 'LOCKED'}">${t('achievementFilterLocked')}</button>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="achievements-empty-state" id="achievements-empty-state">${emptyCopy}</div>`
          : `
        <div class="achievements-grid" id="achievements-grid">
          ${filtered
            .map((item) => {
              const loc = getLocalizedAchievement(item.definition.id);
              const tierLabel = getLocalizedAchievementTier(item.definition.tier);
              const tierClass = `tier-${item.definition.tier.toLowerCase()}`;
              const guardianLoc = getLocalizedGuardian(item.definition.guardianStyle);
              const guardianHero = getCreatureHeroPath(item.definition.guardianStyle);
              const stateClass = item.equipped
                ? 'is-unlocked is-equipped'
                : item.unlocked
                  ? 'is-unlocked'
                  : 'is-locked';
              const actionText = item.equipped
                ? t('achievementEquippedBtn')
                : item.unlocked
                  ? t('achievementEquipBtn')
                  : t('achievementLockedBtn');
              return `
                <article
                  class="achievement-card ${stateClass} ${tierClass}"
                  data-achievement-id="${item.definition.id}"
                  style="--badge-accent: ${item.definition.accentColor};"
                >
                  <span class="achievement-card-sheen" aria-hidden="true"></span>
                  <div class="achievement-card-top">
                    <div class="achievement-emblem-box">
                      <img src="${guardianHero}" alt="${guardianLoc.name}" class="achievement-guardian-img" loading="lazy" decoding="async" />
                      <span class="achievement-emblem-sigil" aria-hidden="true">${item.definition.iconSvg}</span>
                    </div>
                    <div class="achievement-card-meta">
                      <div class="achievement-tier-row">
                        <span class="achievement-tier-label">${tierLabel}</span>
                        <span class="achievement-guardian-name">${guardianLoc.name}</span>
                      </div>
                      <h3 class="achievement-title">${loc.title}</h3>
                    </div>
                  </div>
                  <p class="achievement-desc">${loc.desc}</p>
                  <div class="achievement-progress-row">
                    <div class="achievement-progress-track">
                      <div class="achievement-progress-fill" style="width: ${item.percent}%;"></div>
                    </div>
                    <span class="achievement-progress-nums tabular-nums">${item.current}/${item.target}</span>
                  </div>
                  <div class="achievement-card-actions">
                    <button
                      type="button"
                      class="achievement-equip-btn ${item.equipped ? 'is-equipped' : ''}"
                      data-equip-id="${item.definition.id}"
                      aria-pressed="${item.equipped}"
                      ${item.unlocked ? '' : 'disabled'}
                    >
                      ${actionText}
                    </button>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      `
      }
    `;

    section.querySelectorAll<HTMLButtonElement>('.achievements-tab-btn').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const nextFilter = tabBtn.dataset.filter as AchievementFilter;
        if (!nextFilter || nextFilter === activeFilter) return;
        audio.playSfx('button');
        haptic.light();
        activeFilter = nextFilter;
        renderAchievementsSection();
      });
    });

    section.querySelectorAll<HTMLButtonElement>('.achievement-equip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.equipId as AchievementId | undefined;
        if (!targetId) return;
        const currentState = storage.getAchievementsState();
        const isAlreadyEquipped = currentState.equippedBadgeId === targetId;
        const ok = storage.equipBadge(isAlreadyEquipped ? null : targetId);
        if (!ok) return;

        audio.playSfx('button');
        haptic.light();
        renderHeroEquipped();
        renderAchievementsSection();

        if (isAlreadyEquipped) {
          showToast(t('achievementUnequippedToast'));
        } else {
          const loc = getLocalizedAchievement(targetId);
          showToast(t('achievementEquippedToast', { title: loc.title }));
        }
      });
    });
  };

  container.innerHTML = `
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-profile-back" aria-label="${t('back')}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${t('profileTitle')}</h2>
        <span class="screen-subtitle">${t('profileSubtitle')}</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="setup-scroll-container">
      <div class="results-header" style="margin-top: 8px;">
        <div class="profile-avatar-wrap" id="profile-avatar-wrap">
          <div class="avatar-circle" style="width: 72px; height: 72px; font-size: 1.5rem;">
            ${escapeHtml(initials)}
          </div>
        </div>
        <h2 class="screen-title" id="profile-hero-name" style="margin-top: 10px;">${safePlayerName}</h2>
        <p class="profile-equipped-caption" id="profile-equipped-caption"></p>
        <div class="meta-inline" style="margin-top: 4px;">
          <span class="tabular-nums">${t('profileWinRate', { pct: winRate })}</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span class="tabular-nums">${t('profilePiecesFinished', { count: stats.piecesFinished })}</span>
        </div>
      </div>

      <section class="setup-section" style="margin-top: 12px;">
        <label class="setup-section-title" for="profile-name-input">${t('profileTableName')}</label>
        <div class="slot-card slot-toggle-row">
          <input
            type="text"
            id="profile-name-input"
            class="slot-name-input"
            value="${safePlayerName}"
            maxlength="16"
            aria-label="${t('setupPlayerNameLabel')}"
          />
          <button class="btn-secondary" id="btn-save-profile-name">${t('save')}</button>
        </div>
      </section>

      <section class="setup-section">
        <label class="setup-section-title">${t('profileStatsSection')}</label>
        <div class="match-stats-grid">
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${stats.gamesPlayed}</span>
            <span class="stat-lbl">${t('profileMatches')}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${stats.gamesWon}</span>
            <span class="stat-lbl">${t('profileWins')}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${stats.captures}</span>
            <span class="stat-lbl">${t('profileCaptures')}</span>
          </div>
        </div>
      </section>

      <section class="setup-section" id="profile-xp-section"></section>

      <section class="setup-section" id="profile-daily-missions"></section>

      <button type="button" class="btn-secondary profile-collection-btn" id="btn-profile-collection">${t('collectionTitle')}</button>

      <section class="setup-section profile-achievements-section" id="profile-achievements-section"></section>
    </main>
  `;

  renderHeroEquipped();
  renderDailyMissions();
  renderXpSection();
  renderAchievementsSection();

  container.querySelector('#btn-profile-collection')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('COLLECTION');
  });

  container.querySelector('#btn-profile-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  const nameInput = container.querySelector('#profile-name-input') as HTMLInputElement;
  const heroNameEl = container.querySelector('#profile-hero-name') as HTMLElement | null;
  container.querySelector('#btn-save-profile-name')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    storage.savePlayerName(nameInput.value);
    const updatedName = storage.getPlayerName();
    if (heroNameEl) {
      heroNameEl.textContent =
        updatedName === 'Jogador 1' || updatedName === 'Player 1'
          ? t('defaultPlayerName')
          : updatedName;
    }
    showToast(t('profileSavedToast'));
  });

  return container;
}
