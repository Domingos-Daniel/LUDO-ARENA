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
import { PIECE_STYLES, getCreatureHeroPath } from '../../game/board/PieceCatalog';
import { evaluateAchievements } from '../../game/progression/Achievements';
import { getXpProgress } from '../../game/progression/PlayerProgression';

type CollectionTab = 'guardians' | 'achievements' | 'cosmetics' | 'trophies';

const COSMETIC_MILESTONES: Array<{ level: number; name: string; glyph: string }> = [
  { level: 5, name: 'Aura de Bronze', glyph: '✦' },
  { level: 10, name: 'Selo de Prata', glyph: '❖' },
  { level: 15, name: 'Coroa de Ouro', glyph: '♛' },
  { level: 20, name: 'Manto Estelar', glyph: '✧' },
  { level: 25, name: 'Chama Astral', glyph: '✹' },
  { level: 30, name: 'Relíquia do Trono', glyph: '❂' },
  { level: 35, name: 'Lenda dos Reinos', glyph: '★' },
];

export function createCollectionScreen(): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view collection-screen active';
  container.id = 'screen-collection';

  const storage = StorageService.getInstance();
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();

  const mastery = storage.getGuardianMastery().records || {};
  const stats = storage.getStats();
  const achState = storage.getAchievementsState();
  const { evaluated } = evaluateAchievements(achState, stats, mastery);
  const progression = storage.getProgression();
  const xpInfo = getXpProgress(progression);

  const unlockedGuardians = PIECE_STYLES.filter((st) => (mastery[st.id]?.gamesPlayed || 0) > 0).length;
  const unlockedAch = evaluated.filter((e) => e.unlocked).length;
  const unlockedCosmetics = COSMETIC_MILESTONES.filter((c) => progression.level >= c.level).length;
  const trophiesCount = achState.counters.tournamentChampionships || 0;

  const tabs: Array<{ id: CollectionTab; label: string; count: string }> = [
    { id: 'guardians', label: `🛡️ ${t('collectionGuardians')}`, count: `${unlockedGuardians}/${PIECE_STYLES.length}` },
    { id: 'achievements', label: `⭐ ${t('collectionAchievements')}`, count: `${unlockedAch}/${evaluated.length}` },
    { id: 'cosmetics', label: `✨ ${t('collectionCosmetics')}`, count: `${unlockedCosmetics}/${COSMETIC_MILESTONES.length}` },
    { id: 'trophies', label: `🏆 ${t('collectionTrophies')}`, count: `${trophiesCount}` },
  ];

  const guardiansHtml = PIECE_STYLES.map((style) => {
    const rec = mastery[style.id];
    const unlocked = (rec?.gamesPlayed || 0) > 0;
    const loc = getLocalizedGuardian(style.id);
    return `
      <article class="collection-item ${unlocked ? 'unlocked' : 'locked'}">
        <img class="collection-item-hero" src="${getCreatureHeroPath(style.id)}" alt="${loc.name}" loading="lazy" decoding="async" />
        <span class="collection-item-name">${loc.name}</span>
        <span class="collection-item-sub tabular-nums">${unlocked ? `${rec.wins}/${rec.gamesPlayed} · ${loc.rarity}` : '—'}</span>
      </article>
    `;
  }).join('');

  const achievementsHtml = evaluated.map((item) => {
    const loc = getLocalizedAchievement(item.definition.id);
    return `
      <article class="collection-item ${item.unlocked ? 'unlocked' : 'locked'}" style="--badge-accent: ${item.definition.accentColor};">
        <span class="collection-item-glyph">${item.unlocked ? '★' : '☆'}</span>
        <span class="collection-item-name">${loc.title}</span>
        <span class="collection-item-sub tabular-nums">${item.current}/${item.target} · ${getLocalizedAchievementTier(item.definition.tier)}</span>
      </article>
    `;
  }).join('');

  const cosmeticsHtml = COSMETIC_MILESTONES.map((c) => {
    const unlocked = progression.level >= c.level;
    return `
      <article class="collection-item ${unlocked ? 'unlocked' : 'locked'}">
        <span class="collection-item-glyph">${c.glyph}</span>
        <span class="collection-item-name">${c.name}</span>
        <span class="collection-item-sub">${t('resultsLevelShort', { level: c.level })}</span>
      </article>
    `;
  }).join('');

  const trophiesHtml = `
    <article class="collection-item ${trophiesCount > 0 ? 'unlocked' : 'locked'}">
      <span class="collection-item-glyph">🏆</span>
      <span class="collection-item-name">Campeão do Torneio</span>
      <span class="collection-item-sub tabular-nums">${trophiesCount}</span>
    </article>
  `;

  container.innerHTML = `
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-collection-back" aria-label="${t('back')}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${t('collectionTitle')}</h2>
        <span class="screen-subtitle">${t('resultsLevelShort', { level: progression.level })} · ${xpInfo.percent}%</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <div class="collection-tabs" role="tablist">
      ${tabs
        .map(
          (tab, i) => `
        <button type="button" class="collection-tab ${i === 0 ? 'active' : ''}" data-tab="${tab.id}" role="tab" aria-selected="${i === 0}">
          ${tab.label}<span class="tab-badge">${tab.count}</span>
        </button>`
        )
        .join('')}
    </div>

    <main class="collection-content">
      <section class="collection-pane" data-pane="guardians">
        <div class="collection-grid">${guardiansHtml}</div>
      </section>
      <section class="collection-pane" data-pane="achievements" hidden>
        <div class="collection-grid">${achievementsHtml}</div>
      </section>
      <section class="collection-pane" data-pane="cosmetics" hidden>
        <div class="collection-grid">${cosmeticsHtml}</div>
      </section>
      <section class="collection-pane" data-pane="trophies" hidden>
        <div class="collection-grid">${trophiesHtml}</div>
      </section>
    </main>
  `;

  container.querySelectorAll<HTMLButtonElement>('.collection-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.light();

      container.querySelectorAll('.collection-tab').forEach((el) => {
        el.classList.remove('active');
        el.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      const paneType = tab.getAttribute('data-tab');
      container.querySelectorAll('.collection-pane').forEach((pane) => pane.setAttribute('hidden', ''));
      container.querySelector(`[data-pane="${paneType}"]`)?.removeAttribute('hidden');
    });
  });

  container.querySelector('#btn-collection-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  return container;
}
