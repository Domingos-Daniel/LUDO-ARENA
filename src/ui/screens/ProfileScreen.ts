import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import {
  getLanguage,
  getLocalizedAchievement,
  getLocalizedAchievementTier,
  getLocalizedGuardian,
  t,
} from '../../services/I18nService';
import { PIECE_STYLES, getCreatureHeroPath } from '../../game/board/PieceCatalog';
import {
  AchievementCategory,
  AchievementId,
  EvaluatedAchievement,
  evaluateAchievements,
  getAchievementDefinition,
} from '../../game/progression/Achievements';
import { COSMETIC_MILESTONES, awardXp, getRankForLevel, getXpProgress } from '../../game/progression/PlayerProgression';
import { MODE_TROPHIES_CATALOG, POWER_RUNES_CATALOG } from '../../game/progression/Collection';
import { DailyMissionId, claimMissionReward } from '../../game/progression/DailyMissions';
import { showLevelUpModal } from '../components/LevelUpModal';

type ProfileTab = 'OVERVIEW' | 'BADGES' | 'GUARDIANS';
type AchievementFilter = 'ALL' | 'UNLOCKED' | 'LOCKED';
type CategoryFilter = 'ALL' | AchievementCategory;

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
  container.className = 'screen-view player-setup-screen profile-hub-screen active';
  container.id = 'screen-profile';

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const storage = StorageService.getInstance();

  storage.syncAchievements();

  const stats = storage.getStats();
  const masteryRecords = storage.getGuardianMastery().records || {};
  const winRate = stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;

  let activeTab: ProfileTab = 'OVERVIEW';
  let activeFilter: AchievementFilter = 'ALL';
  let activeCategory: CategoryFilter = 'ALL';
  let isEditingName = false;

  const getEvaluated = () => {
    const achState = storage.getAchievementsState();
    return evaluateAchievements(achState, stats, masteryRecords);
  };

  const renderHeroHeader = () => {
    const headerSlot = container.querySelector('#profile-hero-card') as HTMLElement | null;
    if (!headerSlot) return;
    const achState = storage.getAchievementsState();
    const equippedDef = getAchievementDefinition(achState.equippedBadgeId);
    const equippedLoc = equippedDef ? getLocalizedAchievement(equippedDef.id) : null;
    const prog = storage.getProgression();
    const xpInfo = getXpProgress(prog);
    const rank = getRankForLevel(prog.level);
    const lang = getLanguage();
    const rankName = lang === 'en-US' ? rank.nameEn : rank.name;
    const currentName = storage.getPlayerName();
    const displayName =
      currentName === 'Jogador 1' || currentName === 'Player 1'
        ? t('defaultPlayerName')
        : currentName;
    const safeName = escapeHtml(displayName);
    const currentInitials =
      displayName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('') || 'LA';

    headerSlot.innerHTML = `
      <div class="profile-hero-top">
        <div class="profile-avatar-wrap" id="profile-avatar-wrap">
          <div class="avatar-circle profile-hero-avatar">${escapeHtml(currentInitials)}</div>
          ${
            equippedDef && equippedLoc
              ? `<span class="profile-equipped-crest tier-${equippedDef.tier.toLowerCase()}" style="--badge-accent: ${equippedDef.accentColor};" title="${equippedLoc.title}">
                   <img src="${getCreatureHeroPath(equippedDef.guardianStyle)}" alt="${equippedLoc.title}" class="crest-guardian-img" />
                 </span>`
              : ''
          }
        </div>
        <div class="profile-hero-identity">
          <div class="profile-hero-name-row">
            <h2 class="profile-hero-name" id="profile-hero-name">${safeName}</h2>
            <button type="button" class="profile-edit-pill" id="btn-toggle-edit-name">${t('profileEditNameBtn')}</button>
          </div>
          <p class="profile-equipped-caption ${equippedLoc ? 'has-badge' : ''}" id="profile-equipped-caption">
            ${equippedLoc ? t('profileEquippedLabel', { title: equippedLoc.title }) : t('profileEquippedNone')}
          </p>
          <div class="meta-inline profile-hero-meta">
            <span class="profile-rank-tag" style="--rank-accent:${rank.accent};">${rank.glyph} ${rankName}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span class="tabular-nums profile-crowns-tag">👑 ${t('resultsCrownsTotal', { count: prog.crowns || 0 })}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span class="tabular-nums">${t('profileWinRate', { pct: winRate })}</span>
            ${
              prog.bestWinStreak >= 2
                ? `<span class="meta-sep" aria-hidden="true">·</span><span class="tabular-nums">🔥 ${t('resultsBestStreakInline', { count: prog.bestWinStreak })}</span>`
                : ''
            }
          </div>
        </div>
      </div>

      ${
        isEditingName
          ? `
        <div class="profile-inline-edit">
          <input
            type="text"
            id="profile-name-input"
            class="slot-name-input"
            value="${safeName}"
            maxlength="16"
            autocomplete="nickname"
            enterkeyhint="done"
            placeholder="${t('setupPlayerNameLabel')}"
            aria-label="${t('setupPlayerNameLabel')}"
          />
          <button type="button" class="btn-primary profile-save-btn" id="btn-save-profile-name">${t('save')}</button>
        </div>`
          : ''
      }

      <div class="profile-hero-xp" id="profile-xp-section">
        <div class="profile-xp-row">
          <span class="results-xp-level">${t('resultsLevelShort', { level: prog.level })}</span>
          <span class="profile-xp-nums tabular-nums">${
            xpInfo.xpRequired > 0
              ? t('resultsXpProgress', { xp: xpInfo.xp, next: xpInfo.xpRequired })
              : t('resultsXpMax')
          }</span>
        </div>
        <div class="results-xp-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${xpInfo.percent}">
          <div class="results-xp-fill" style="width: ${xpInfo.percent}%;"></div>
        </div>
      </div>

      <div class="profile-kpi-strip">
        <div class="profile-kpi-cell">
          <span class="profile-kpi-val tabular-nums">${stats.gamesPlayed}</span>
          <span class="profile-kpi-lbl">${t('profileMatches')}</span>
        </div>
        <div class="profile-kpi-cell">
          <span class="profile-kpi-val tabular-nums">${stats.gamesWon}</span>
          <span class="profile-kpi-lbl">${t('profileWins')}</span>
        </div>
        <div class="profile-kpi-cell">
          <span class="profile-kpi-val tabular-nums">${stats.captures}</span>
          <span class="profile-kpi-lbl">${t('profileCaptures')}</span>
        </div>
      </div>
    `;

    headerSlot.querySelector('#btn-toggle-edit-name')?.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.light();
      isEditingName = !isEditingName;
      renderHeroHeader();
      if (isEditingName) {
        (headerSlot.querySelector('#profile-name-input') as HTMLInputElement | null)?.focus();
      }
    });

    const saveProfileName = () => {
      const input = headerSlot.querySelector('#profile-name-input') as HTMLInputElement | null;
      if (!input) return;
      audio.playSfx('button');
      haptic.light();
      storage.savePlayerName(input.value);
      isEditingName = false;
      renderHeroHeader();
      showToast(t('profileSavedToast'));
    };

    headerSlot.querySelector('#btn-save-profile-name')?.addEventListener('click', saveProfileName);
    headerSlot.querySelector('#profile-name-input')?.addEventListener('keydown', (ev) => {
      const key = (ev as KeyboardEvent).key;
      if (key === 'Enter') {
        ev.preventDefault();
        saveProfileName();
      } else if (key === 'Escape') {
        ev.preventDefault();
        isEditingName = false;
        renderHeroHeader();
      }
    });
  };

  const renderOverviewPane = (pane: HTMLElement) => {
    const state = storage.getDailyMissions();
    const prog = storage.getProgression();
    const achState = storage.getAchievementsState();
    const { evaluated } = getEvaluated();
    const unlockedGuardians = PIECE_STYLES.filter((s) => (masteryRecords[s.id]?.gamesPlayed || 0) > 0).length;
    const unlockedBadges = evaluated.filter((e) => e.unlocked).length;
    const unlockedCosmetics = COSMETIC_MILESTONES.filter((c) => prog.level >= c.level).length;
    const unlockedTrophies =
      (achState.counters.tournamentChampionships > 0 ? 1 : 0) +
      (stats.gamesWon >= 5 ? 1 : 0) +
      (achState.counters.quickWins > 0 ? 1 : 0) +
      (achState.counters.powerWins > 0 ? 1 : 0) +
      (achState.counters.blitzWins > 0 ? 1 : 0) +
      (unlockedGuardians >= PIECE_STYLES.length ? 1 : 0);

    const labels: Record<string, string> = {
      CAPTURE_2: t('dailyMissionCapture2'),
      WIN_1: t('dailyMissionWin1'),
      FATALITY_1: t('dailyMissionFatality1'),
    };

    pane.innerHTML = `
      <section class="profile-panel" id="profile-daily-missions">
        <div class="achievements-section-header">
          <h3 class="setup-section-title">${t('dailyMissionsTitle')}</h3>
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
      </section>

      <section class="profile-panel profile-vault-card">
        <div class="achievements-section-header">
          <h3 class="setup-section-title">${t('collectionTitle')}</h3>
          <span class="achievements-counter-pill tabular-nums">${unlockedBadges}/${evaluated.length}</span>
        </div>
        <p class="profile-vault-sub">${t('profileVaultSubtitle')}</p>
        <div class="profile-vault-grid">
          <button type="button" class="profile-vault-chip" data-open-collection="guardians">
            <span class="vault-chip-icon">🛡️</span>
            <strong class="tabular-nums">${unlockedGuardians}/${PIECE_STYLES.length}</strong>
            <span>${t('collectionGuardians')}</span>
          </button>
          <button type="button" class="profile-vault-chip" data-open-collection="emblems">
            <span class="vault-chip-icon">⭐</span>
            <strong class="tabular-nums">${unlockedBadges}/${evaluated.length}</strong>
            <span>${t('profileTabBadges')}</span>
          </button>
          <button type="button" class="profile-vault-chip" data-open-collection="cosmetics">
            <span class="vault-chip-icon">✨</span>
            <strong class="tabular-nums">${unlockedCosmetics}/${COSMETIC_MILESTONES.length}</strong>
            <span>${t('collectionCosmetics')}</span>
          </button>
          <button type="button" class="profile-vault-chip" data-open-collection="trophies">
            <span class="vault-chip-icon">🏆</span>
            <strong class="tabular-nums">${unlockedTrophies}/${MODE_TROPHIES_CATALOG.length}</strong>
            <span>${t('collectionTrophies')}</span>
          </button>
        </div>
        <button type="button" class="btn-primary profile-open-vault-btn" id="btn-profile-collection">
          ${t('profileOpenVaultBtn')} · ${POWER_RUNES_CATALOG.length} ${t('collectionRunes')}
        </button>
      </section>
    `;

    pane.querySelectorAll<HTMLButtonElement>('.daily-mission-claim').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.missionId as DailyMissionId;
        const res = claimMissionReward(storage.getDailyMissions(), id);
        if (!res.reward) return;
        const prevProg = storage.getProgression();
        const {
          nextProgression,
          levelsGained,
          milestoneUnlocked,
          milestonesUnlocked,
          perksUnlocked,
          rankUps,
          crownsAwarded,
        } = awardXp(prevProg, res.reward.amount);
        storage.saveProgression(nextProgression);
        storage.saveDailyMissions(res.nextState);
        showToast(t('dailyMissionToast', { xp: res.reward.amount }));
        renderHeroHeader();
        renderActivePane();
        if (levelsGained > 0) {
          showLevelUpModal({
            oldLevel: prevProg.level,
            newLevel: nextProgression.level,
            milestoneUnlocked,
            milestonesUnlocked,
            perksUnlocked,
            rankUps,
            crownsAwarded,
            xpGained: res.reward.amount,
            xpPercentAfter: getXpProgress(nextProgression).percent,
            onViewCollection: () => nav.navigate('COLLECTION', { initialTab: 'cosmetics' }),
          });
        } else {
          audio.playSfx('button');
          haptic.light();
        }
      });
    });

    pane.querySelectorAll<HTMLButtonElement>('[data-open-collection]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const initialTab = chip.dataset.openCollection || 'guardians';
        audio.playSfx('button');
        haptic.light();
        nav.navigate('COLLECTION', { initialTab });
      });
    });

    pane.querySelector('#btn-profile-collection')?.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.light();
      nav.navigate('COLLECTION', { initialTab: 'guardians' });
    });
  };

  const handleEquipBadge = (targetId: AchievementId) => {
    const currentState = storage.getAchievementsState();
    const isAlreadyEquipped = currentState.equippedBadgeId === targetId;
    const ok = storage.equipBadge(isAlreadyEquipped ? null : targetId);
    if (!ok) return;
    audio.playSfx('button');
    haptic.light();
    renderHeroHeader();
    renderActivePane();
    if (isAlreadyEquipped) {
      showToast(t('achievementUnequippedToast'));
    } else {
      const loc = getLocalizedAchievement(targetId);
      showToast(t('achievementEquippedToast', { title: loc.title }));
    }
  };

  const renderBadgesPane = (pane: HTMLElement) => {
    const { evaluated } = getEvaluated();
    const unlockedCount = evaluated.filter((item) => item.unlocked).length;
    const totalCount = evaluated.length;
    const overallPct = Math.round((unlockedCount / Math.max(1, totalCount)) * 100);

    const inCategory = evaluated.filter(
      (item) => activeCategory === 'ALL' || item.definition.category === activeCategory
    );
    const unlockedInCategory = inCategory.filter((item) => item.unlocked).length;
    const lockedInCategory = inCategory.length - unlockedInCategory;

    const filtered: EvaluatedAchievement[] = inCategory.filter((item) => {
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

    pane.innerHTML = `
      <div class="achievements-summary-card">
        <div class="achievements-section-header">
          <span class="setup-section-title">${t('profileAchievementsSection')}</span>
          <span class="achievements-counter-pill tabular-nums">${t('profileAchievementsProgress', {
            unlocked: unlockedCount,
            total: totalCount,
          })}</span>
        </div>
        <div class="achievements-summary-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${totalCount}" aria-valuenow="${unlockedCount}">
          <div class="achievements-summary-fill" style="width: ${overallPct}%;"></div>
        </div>
        <div class="achievements-filter-tabs" role="tablist" aria-label="${t('profileAchievementsSection')}">
          <button type="button" role="tab" aria-selected="${activeCategory === 'ALL'}" class="achievements-tab-btn ${activeCategory === 'ALL' ? 'active' : ''}" data-category="ALL">${t('profileCategoryAll')}</button>
          <button type="button" role="tab" aria-selected="${activeCategory === 'GENERAL'}" class="achievements-tab-btn ${activeCategory === 'GENERAL' ? 'active' : ''}" data-category="GENERAL">${t('profileCategoryGeneral')}</button>
          <button type="button" role="tab" aria-selected="${activeCategory === 'GUARDIAN'}" class="achievements-tab-btn ${activeCategory === 'GUARDIAN' ? 'active' : ''}" data-category="GUARDIAN">${t('profileCategoryGuardian')}</button>
        </div>
        <div class="achievements-status-row" role="group">
          <button type="button" class="achievements-status-chip ${activeFilter === 'UNLOCKED' ? 'active' : ''}" data-filter="UNLOCKED" aria-pressed="${activeFilter === 'UNLOCKED'}">
            <span>✓ ${t('achievementFilterUnlocked')}</span>
            <strong class="tabular-nums">${unlockedInCategory}</strong>
            ${activeFilter === 'UNLOCKED' ? '<span class="status-chip-clear" aria-hidden="true">×</span>' : ''}
          </button>
          <button type="button" class="achievements-status-chip ${activeFilter === 'LOCKED' ? 'active' : ''}" data-filter="LOCKED" aria-pressed="${activeFilter === 'LOCKED'}">
            <span>${t('achievementFilterLocked')}</span>
            <strong class="tabular-nums">${lockedInCategory}</strong>
            ${activeFilter === 'LOCKED' ? '<span class="status-chip-clear" aria-hidden="true">×</span>' : ''}
          </button>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="achievements-empty-state" id="achievements-empty-state">${emptyCopy}</div>`
          : `
        <div class="emblems-compact-grid" id="achievements-grid">
          ${filtered
            .map((item) => {
              const loc = getLocalizedAchievement(item.definition.id);
              const tierLabel = getLocalizedAchievementTier(item.definition.tier);
              const tierClass = `tier-${item.definition.tier.toLowerCase()}`;
              const guardianLoc = getLocalizedGuardian(item.definition.guardianStyle);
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
                <article class="emblem-mini-card ${stateClass} ${tierClass}" style="--badge-accent: ${item.definition.accentColor};">
                  <div class="emblem-mini-head">
                    <div class="emblem-mini-icon">
                      <img src="${getCreatureHeroPath(item.definition.guardianStyle)}" alt="${guardianLoc.name}" loading="lazy" decoding="async" />
                      <span class="achievement-emblem-sigil" aria-hidden="true">${item.definition.iconSvg}</span>
                    </div>
                    <span class="emblem-mini-tier">${tierLabel}</span>
                  </div>
                  <h4 class="emblem-mini-title">${loc.title}</h4>
                  <p class="emblem-mini-desc">${loc.desc}</p>
                  <div class="emblem-mini-prog">
                    <div class="achievement-progress-track">
                      <div class="achievement-progress-fill" style="width: ${item.percent}%;"></div>
                    </div>
                    <span class="tabular-nums">${item.current}/${item.target}</span>
                  </div>
                  <button
                    type="button"
                    class="achievement-equip-btn ${item.equipped ? 'is-equipped' : ''}"
                    data-equip-id="${item.definition.id}"
                    aria-pressed="${item.equipped}"
                    ${item.unlocked ? '' : 'disabled'}
                  >
                    ${actionText}
                  </button>
                </article>
              `;
            })
            .join('')}
        </div>
      `
      }
    `;

    pane.querySelectorAll<HTMLButtonElement>('[data-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextCat = btn.dataset.category as CategoryFilter;
        if (!nextCat || nextCat === activeCategory) return;
        audio.playSfx('button');
        haptic.light();
        activeCategory = nextCat;
        renderBadgesPane(pane);
      });
    });

    pane.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextFilter = btn.dataset.filter as AchievementFilter;
        if (!nextFilter) return;
        audio.playSfx('button');
        haptic.light();
        activeFilter = activeFilter === nextFilter ? 'ALL' : nextFilter;
        renderBadgesPane(pane);
      });
    });

    pane.querySelectorAll<HTMLButtonElement>('[data-equip-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.equipId as AchievementId | undefined;
        if (targetId) handleEquipBadge(targetId);
      });
    });
  };

  const renderGuardiansPane = (pane: HTMLElement) => {
    const { evaluated } = getEvaluated();
    pane.innerHTML = `
      <div class="profile-guardians-list">
        ${PIECE_STYLES.map((style) => {
          const loc = getLocalizedGuardian(style.id);
          const rec = masteryRecords[style.id] || { gamesPlayed: 0, wins: 0, captures: 0 };
          const wr = rec.gamesPlayed > 0 ? Math.round((rec.wins / rec.gamesPlayed) * 100) : 0;
          const trio = evaluated.filter(
            (e) => e.definition.category === 'GUARDIAN' && e.definition.guardianStyle === style.id
          );
          const trioUnlocked = trio.filter((e) => e.unlocked).length;
          return `
            <article class="profile-guardian-card">
              <div class="profile-guardian-top">
                <img class="profile-guardian-hero" src="${getCreatureHeroPath(style.id)}" alt="${loc.name}" loading="lazy" decoding="async" />
                <div class="profile-guardian-meta">
                  <div class="profile-guardian-head">
                    <h3>${loc.name}</h3>
                    <span class="achievements-counter-pill tabular-nums">${trioUnlocked}/3</span>
                  </div>
                  <span class="profile-guardian-sub tabular-nums">${loc.rarity} · ${rec.wins}/${rec.gamesPlayed} (${wr}%) · ${rec.captures} ${t('resultsCaptures').toLowerCase()}</span>
                  <div class="guardian-mastery-bar-track">
                    <div class="guardian-mastery-bar-fill" style="width: ${wr}%;"></div>
                  </div>
                </div>
              </div>
              <div class="profile-guardian-emblems">
                ${trio
                  .map((item) => {
                    const aLoc = getLocalizedAchievement(item.definition.id);
                    const stateCls = item.equipped
                      ? 'is-unlocked is-equipped'
                      : item.unlocked
                        ? 'is-unlocked'
                        : 'is-locked';
                    return `
                      <button
                        type="button"
                        class="guardian-emblem-pill ${stateCls} tier-${item.definition.tier.toLowerCase()}"
                        style="--badge-accent: ${item.definition.accentColor};"
                        data-equip-id="${item.definition.id}"
                        title="${aLoc.desc}"
                        ${item.unlocked ? '' : 'disabled'}
                      >
                        <span class="guardian-emblem-pill-sigil">${item.definition.iconSvg}</span>
                        <span class="guardian-emblem-pill-name">${aLoc.title}</span>
                        <span class="guardian-emblem-pill-prog tabular-nums">${
                          item.equipped ? '✓' : `${item.current}/${item.target}`
                        }</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    pane.querySelectorAll<HTMLButtonElement>('[data-equip-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.equipId as AchievementId | undefined;
        if (targetId) handleEquipBadge(targetId);
      });
    });
  };

  const renderActivePane = () => {
    const pane = container.querySelector('#profile-tab-pane') as HTMLElement | null;
    if (!pane) return;
    if (activeTab === 'OVERVIEW') {
      renderOverviewPane(pane);
    } else if (activeTab === 'BADGES') {
      renderBadgesPane(pane);
    } else {
      renderGuardiansPane(pane);
    }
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

    <main class="setup-scroll-container profile-hub-scroll">
      <section class="profile-hero-card" id="profile-hero-card"></section>

      <nav class="profile-main-tabs" role="tablist" aria-label="${t('profileTitle')}">
        <button type="button" role="tab" class="profile-main-tab active" data-profile-tab="OVERVIEW" aria-selected="true">${t('profileTabOverview')}</button>
        <button type="button" role="tab" class="profile-main-tab" data-profile-tab="BADGES" aria-selected="false">${t('profileTabBadges')}</button>
        <button type="button" role="tab" class="profile-main-tab" data-profile-tab="GUARDIANS" aria-selected="false">${t('profileTabGuardians')}</button>
      </nav>

      <div class="profile-tab-pane" id="profile-tab-pane"></div>
    </main>
  `;

  container.querySelectorAll<HTMLButtonElement>('.profile-main-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTab = btn.dataset.profileTab as ProfileTab;
      if (!nextTab || nextTab === activeTab) return;
      audio.playSfx('button');
      haptic.light();
      activeTab = nextTab;
      container.querySelectorAll<HTMLButtonElement>('.profile-main-tab').forEach((tabEl) => {
        const selected = tabEl === btn;
        tabEl.classList.toggle('active', selected);
        tabEl.setAttribute('aria-selected', String(selected));
      });
      renderActivePane();
    });
  });

  container.querySelector('#btn-profile-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  renderHeroHeader();
  renderActivePane();

  return container;
}
