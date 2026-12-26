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
import { AchievementId, evaluateAchievements } from '../../game/progression/Achievements';
import { COSMETIC_MILESTONES } from '../../game/progression/PlayerProgression';
import { MODE_TROPHIES_CATALOG, POWER_RUNES_CATALOG } from '../../game/progression/Collection';

type CollectionTab = 'guardians' | 'general' | 'emblems' | 'cosmetics' | 'trophies' | 'runes';

function showToast(message: string): void {
  const toast = document.createElement('div');
  toast.className = 'quick-toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}

const VALID_COLLECTION_TABS: ReadonlyArray<CollectionTab> = [
  'guardians',
  'general',
  'emblems',
  'cosmetics',
  'trophies',
  'runes',
];

export function createCollectionScreen(initialTab?: string): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view collection-screen active';
  container.id = 'screen-collection';

  const storage = StorageService.getInstance();
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const lang = getLanguage();

  storage.syncAchievements();

  const mastery = storage.getGuardianMastery().records || {};
  const stats = storage.getStats();
  const progression = storage.getProgression();

  let activeTab: CollectionTab = VALID_COLLECTION_TABS.includes(initialTab as CollectionTab)
    ? (initialTab as CollectionTab)
    : 'guardians';

  const isTrophyUnlocked = (id: string, counters: ReturnType<typeof storage.getAchievementsState>['counters'], unlockedG: number): boolean => {
    switch (id) {
      case 'TROPHY_CUP': return counters.tournamentChampionships > 0;
      case 'TROPHY_CLASSIC': return stats.gamesWon >= 5;
      case 'TROPHY_QUICK': return counters.quickWins > 0;
      case 'TROPHY_POWER': return counters.powerWins > 0;
      case 'TROPHY_BLITZ': return counters.blitzWins > 0;
      case 'TROPHY_COLLECTOR': return unlockedG >= PIECE_STYLES.length;
      default: return false;
    }
  };

  const renderAll = () => {
    const achState = storage.getAchievementsState();
    const { evaluated } = evaluateAchievements(achState, stats, mastery);

    const generalAch = evaluated.filter((e) => e.definition.category === 'GENERAL');
    const guardianAch = evaluated.filter((e) => e.definition.category === 'GUARDIAN');

    const unlockedGuardians = PIECE_STYLES.filter((st) => (mastery[st.id]?.gamesPlayed || 0) > 0).length;
    const unlockedGeneral = generalAch.filter((e) => e.unlocked).length;
    const unlockedEmblems = guardianAch.filter((e) => e.unlocked).length;
    const unlockedCosmetics = COSMETIC_MILESTONES.filter((c) => progression.level >= c.level).length;
    const unlockedTrophies = MODE_TROPHIES_CATALOG.filter((tr) =>
      isTrophyUnlocked(tr.id, achState.counters, unlockedGuardians)
    ).length;

    const totalItems =
      PIECE_STYLES.length +
      generalAch.length +
      guardianAch.length +
      COSMETIC_MILESTONES.length +
      MODE_TROPHIES_CATALOG.length +
      POWER_RUNES_CATALOG.length;
    const totalUnlocked =
      unlockedGuardians +
      unlockedGeneral +
      unlockedEmblems +
      unlockedCosmetics +
      unlockedTrophies +
      POWER_RUNES_CATALOG.length;
    const overallPct = Math.round((totalUnlocked / Math.max(1, totalItems)) * 100);

    const tabs: Array<{ id: CollectionTab; label: string; count: string }> = [
      { id: 'guardians', label: `🛡️ ${t('collectionGuardians')}`, count: `${unlockedGuardians}/${PIECE_STYLES.length}` },
      { id: 'general', label: `⭐ ${t('collectionAchievements')}`, count: `${unlockedGeneral}/${generalAch.length}` },
      { id: 'emblems', label: `👑 ${t('collectionGuardianEmblems')}`, count: `${unlockedEmblems}/${guardianAch.length}` },
      { id: 'cosmetics', label: `✨ ${t('collectionCosmetics')}`, count: `${unlockedCosmetics}/${COSMETIC_MILESTONES.length}` },
      { id: 'trophies', label: `🏆 ${t('collectionTrophies')}`, count: `${unlockedTrophies}/${MODE_TROPHIES_CATALOG.length}` },
      { id: 'runes', label: `✦ ${t('collectionRunes')}`, count: `${POWER_RUNES_CATALOG.length}` },
    ];

    const guardiansHtml = PIECE_STYLES.map((style) => {
      const rec = mastery[style.id];
      const unlocked = (rec?.gamesPlayed || 0) > 0;
      const loc = getLocalizedGuardian(style.id);
      const stars =
        (rec?.gamesPlayed || 0) >= 1 ? ((rec?.wins || 0) >= 3 ? ((rec?.captures || 0) >= 15 ? '★★★' : '★★☆') : '★☆☆') : '☆☆☆';
      return `
        <article class="collection-item ${unlocked ? 'unlocked' : 'locked'}">
          <img class="collection-item-hero" src="${getCreatureHeroPath(style.id)}" alt="${loc.name}" loading="lazy" decoding="async" />
          <span class="collection-item-stars" aria-hidden="true">${stars}</span>
          <span class="collection-item-name">${loc.name}</span>
          <span class="collection-item-sub tabular-nums">${
            unlocked ? `${rec.wins}/${rec.gamesPlayed} · ${loc.rarity}` : t('collectionUnlockPlay')
          }</span>
        </article>
      `;
    }).join('');

    const renderAchCard = (item: (typeof evaluated)[number]) => {
      const loc = getLocalizedAchievement(item.definition.id);
      return `
        <article class="collection-item collection-badge-card ${item.unlocked ? 'unlocked' : 'locked'} ${item.equipped ? 'is-equipped' : ''}" style="--badge-accent: ${item.definition.accentColor};">
          <div class="collection-badge-avatar">
            <img src="${getCreatureHeroPath(item.definition.guardianStyle)}" alt="" loading="lazy" decoding="async" />
            <span class="achievement-emblem-sigil" aria-hidden="true">${item.definition.iconSvg}</span>
          </div>
          <span class="collection-item-name">${loc.title}</span>
          <span class="collection-item-sub tabular-nums">${item.current}/${item.target} · ${getLocalizedAchievementTier(item.definition.tier)}</span>
          ${
            item.unlocked
              ? `<button type="button" class="collection-equip-chip ${item.equipped ? 'is-equipped' : ''}" data-equip-id="${item.definition.id}">
                   ${item.equipped ? t('achievementEquippedBtn') : t('achievementEquipBtn')}
                 </button>`
              : ''
          }
        </article>
      `;
    };

    const generalHtml = `<div class="collection-grid">${generalAch.map(renderAchCard).join('')}</div>`;

    const emblemsGroupedHtml = PIECE_STYLES.map((style) => {
      const loc = getLocalizedGuardian(style.id);
      const trio = guardianAch.filter((e) => e.definition.guardianStyle === style.id);
      const unlockedTrio = trio.filter((e) => e.unlocked).length;
      return `
        <section class="collection-guardian-group">
          <header class="collection-group-header">
            <img src="${getCreatureHeroPath(style.id)}" alt="${loc.name}" />
            <strong>${loc.name}</strong>
            <span class="achievements-counter-pill tabular-nums">${unlockedTrio}/3</span>
          </header>
          <div class="collection-grid collection-grid-trio">
            ${trio.map(renderAchCard).join('')}
          </div>
        </section>
      `;
    }).join('');

    const cosmeticsHtml = COSMETIC_MILESTONES.map((c) => {
      const unlocked = progression.level >= c.level;
      const label = lang === 'en-US' ? c.nameEn : c.name;
      return `
        <article class="collection-item ${unlocked ? 'unlocked' : 'locked'}">
          <span class="collection-item-glyph">${c.glyph}</span>
          <span class="collection-item-name">${label}</span>
          <span class="collection-item-sub">${t('resultsLevelShort', { level: c.level })}</span>
        </article>
      `;
    }).join('');

    const trophiesHtml = MODE_TROPHIES_CATALOG.map((tr) => {
      const unlocked = isTrophyUnlocked(tr.id, achState.counters, unlockedGuardians);
      const title = lang === 'en-US' ? tr.nameEn : tr.namePt;
      const goal = lang === 'en-US' ? tr.goalEn : tr.goalPt;
      return `
        <article class="collection-item ${unlocked ? 'unlocked' : 'locked'}">
          <span class="collection-item-glyph">${tr.glyph}</span>
          <span class="collection-item-name">${title}</span>
          <span class="collection-item-sub">${goal}</span>
        </article>
      `;
    }).join('');

    const runesHtml = POWER_RUNES_CATALOG.map((rune) => {
      const title = lang === 'en-US' ? rune.nameEn : rune.namePt;
      const desc = lang === 'en-US' ? rune.descEn : rune.descPt;
      return `
        <article class="collection-item unlocked collection-rune-card" style="--badge-accent: ${rune.accent};">
          <span class="collection-item-glyph">${rune.glyph}</span>
          <span class="collection-item-name">${title}</span>
          <span class="collection-item-sub">${desc}</span>
        </article>
      `;
    }).join('');

    container.innerHTML = `
      <header class="screen-top-nav">
        <button class="btn-icon" id="btn-collection-back" aria-label="${t('back')}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <div class="screen-title-group">
          <h2 class="screen-title">${t('collectionTitle')}</h2>
          <span class="screen-subtitle tabular-nums">${t('resultsLevelShort', { level: progression.level })} · ${totalUnlocked}/${totalItems} (${overallPct}%)</span>
        </div>
        <div style="width: 44px;"></div>
      </header>

      <div class="collection-tabs-rail" role="tablist">
        ${tabs
          .map(
            (tab) => `
          <button type="button" class="collection-tab ${tab.id === activeTab ? 'active' : ''}" data-tab="${tab.id}" role="tab" aria-selected="${tab.id === activeTab}">
            ${tab.label}<span class="tab-badge">${tab.count}</span>
          </button>`
          )
          .join('')}
      </div>

      <main class="collection-content">
        <section class="collection-pane" data-pane="guardians" ${activeTab === 'guardians' ? '' : 'hidden'}>
          <div class="collection-grid">${guardiansHtml}</div>
        </section>
        <section class="collection-pane" data-pane="general" ${activeTab === 'general' ? '' : 'hidden'}>
          ${generalHtml}
        </section>
        <section class="collection-pane" data-pane="emblems" ${activeTab === 'emblems' ? '' : 'hidden'}>
          <div class="collection-groups-stack">${emblemsGroupedHtml}</div>
        </section>
        <section class="collection-pane" data-pane="cosmetics" ${activeTab === 'cosmetics' ? '' : 'hidden'}>
          <div class="collection-grid">${cosmeticsHtml}</div>
        </section>
        <section class="collection-pane" data-pane="trophies" ${activeTab === 'trophies' ? '' : 'hidden'}>
          <div class="collection-grid">${trophiesHtml}</div>
        </section>
        <section class="collection-pane" data-pane="runes" ${activeTab === 'runes' ? '' : 'hidden'}>
          <div class="collection-grid">${runesHtml}</div>
        </section>
      </main>
    `;

    container.querySelectorAll<HTMLButtonElement>('.collection-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const nextTab = tab.getAttribute('data-tab') as CollectionTab | null;
        if (!nextTab || nextTab === activeTab) return;
        audio.playSfx('button');
        haptic.light();
        activeTab = nextTab;
        renderAll();
        const nextBtn = container.querySelector<HTMLButtonElement>(`.collection-tab[data-tab="${activeTab}"]`);
        nextBtn?.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
      });
    });

    const centerActiveTab = () => {
      const rail = container.querySelector<HTMLElement>('.collection-tabs-rail');
      const activeEl = container.querySelector<HTMLButtonElement>(`.collection-tab[data-tab="${activeTab}"]`);
      if (!rail || !activeEl) return;
      const targetLeft = activeEl.offsetLeft - rail.clientWidth / 2 + activeEl.offsetWidth / 2;
      rail.scrollLeft = Math.max(0, targetLeft);
    };
    requestAnimationFrame(centerActiveTab);

    container.querySelectorAll<HTMLButtonElement>('[data-equip-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.equipId as AchievementId | undefined;
        if (!targetId) return;
        const curr = storage.getAchievementsState();
        const isEquipped = curr.equippedBadgeId === targetId;
        if (!storage.equipBadge(isEquipped ? null : targetId)) return;
        audio.playSfx('button');
        haptic.light();
        showToast(
          isEquipped
            ? t('achievementUnequippedToast')
            : t('achievementEquippedToast', { title: getLocalizedAchievement(targetId).title })
        );
        renderAll();
      });
    });

    container.querySelector('#btn-collection-back')?.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.light();
      nav.goBack();
    });
  };

  renderAll();
  return container;
}
