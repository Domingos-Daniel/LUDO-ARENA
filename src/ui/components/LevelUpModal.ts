import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { getLanguage, t } from '../../services/I18nService';
import {
  ArenaRank,
  LevelPerk,
  getCrownsBonusForLevel,
  getMilestoneForLevel,
  getNextRewardAfterLevel,
  getRankForLevel,
} from '../../game/progression/PlayerProgression';

export interface LevelUpModalOptions {
  oldLevel: number;
  newLevel: number;
  milestoneUnlocked?: number | null;
  milestonesUnlocked?: number[];
  perksUnlocked?: LevelPerk[];
  rankUps?: ArenaRank[];
  crownsAwarded?: number;
  xpGained?: number;
  xpPercentAfter?: number;
  onViewCollection?: () => void;
  onClose?: () => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Displays a dramatic, multi-beat Level-Up celebration overlay with golden flash,
 * expanding shockwave ring, double sunburst rays, ember burst particles, crest slam,
 * animated Coroas count-up, Rank/Perk/Cosmetic unlock cards, and next-goal hook.
 */
export function showLevelUpModal(options: LevelUpModalOptions): () => void {
  const {
    oldLevel,
    newLevel,
    xpGained = 0,
    xpPercentAfter = 0,
    perksUnlocked = [],
    rankUps = [],
    onViewCollection,
    onClose,
  } = options;
  const lang = getLanguage();
  const levelsGained = Math.max(1, newLevel - oldLevel);

  const milestoneLevels = (() => {
    if (Array.isArray(options.milestonesUnlocked) && options.milestonesUnlocked.length > 0) {
      return options.milestonesUnlocked;
    }
    if (options.milestoneUnlocked) return [options.milestoneUnlocked];
    const found: number[] = [];
    for (let lv = oldLevel + 1; lv <= newLevel; lv++) {
      if (getMilestoneForLevel(lv)) found.push(lv);
    }
    return found;
  })();

  const unlockedCosmetics = milestoneLevels
    .map((lv) => getMilestoneForLevel(lv))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const computedCrowns =
    typeof options.crownsAwarded === 'number'
      ? options.crownsAwarded
      : (() => {
          let total = 0;
          for (let lv = oldLevel + 1; lv <= newLevel; lv++) {
            total += getCrownsBonusForLevel(lv);
          }
          return total;
        })();

  const currentRank = getRankForLevel(newLevel);
  const newRank = rankUps.length > 0 ? rankUps[rankUps.length - 1] : null;
  const nextReward = getNextRewardAfterLevel(newLevel);
  const clampedXpPct = Math.max(0, Math.min(100, Math.round(xpPercentAfter)));

  const existing = document.getElementById('levelup-celebration-modal');
  existing?.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'levelup-celebration-modal';
  backdrop.className = 'levelup-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'levelup-title');

  const particlesHtml = Array.from({ length: 30 }, (_, i) => {
    const angle = Math.round((360 / 30) * i + (i % 2 === 0 ? 0 : 6));
    const dist = 112 + (i % 4) * 34;
    const delay = (i % 6) * 38;
    const size = 5 + (i % 4) * 2.5;
    const shapeClass = i % 3 === 0 ? 'is-diamond' : i % 3 === 1 ? 'is-spark' : '';
    const colors = ['#fde047', '#f59e0b', '#fef9c3', '#fbbf24', '#a855f7', '#38bdf8'];
    const color = colors[i % colors.length];
    return `<span class="levelup-particle ${shapeClass}" style="--p-angle:${angle}deg;--p-dist:${dist}px;--p-delay:${delay}ms;--p-size:${size}px;--p-color:${color};"></span>`;
  }).join('');

  const lootCards: string[] = [];

  if (computedCrowns > 0) {
    lootCards.push(`
      <div class="levelup-loot-card is-crowns">
        <span class="levelup-loot-icon" aria-hidden="true">👑</span>
        <div class="levelup-loot-copy">
          <span class="levelup-loot-kicker">${t('levelUpCrownsLabel')}</span>
          <strong class="levelup-loot-value tabular-nums" id="levelup-crowns-val" data-target="${computedCrowns}">${t('levelUpCrownsValue', { count: 0 })}</strong>
        </div>
      </div>
    `);
  }

  if (newRank) {
    const rankName = lang === 'en-US' ? newRank.nameEn : newRank.name;
    lootCards.push(`
      <div class="levelup-loot-card is-rank" style="--loot-accent:${newRank.accent};">
        <span class="levelup-loot-icon" aria-hidden="true">${newRank.glyph}</span>
        <div class="levelup-loot-copy">
          <span class="levelup-loot-kicker">${t('levelUpRankUnlocked')}</span>
          <strong class="levelup-loot-value">${escapeHtml(rankName)}</strong>
        </div>
      </div>
    `);
  }

  perksUnlocked.forEach((perk) => {
    const perkTitle = lang === 'en-US' ? perk.titleEn : perk.title;
    const perkDesc = lang === 'en-US' ? perk.descEn : perk.desc;
    lootCards.push(`
      <div class="levelup-loot-card is-perk">
        <span class="levelup-loot-icon" aria-hidden="true">${perk.glyph}</span>
        <div class="levelup-loot-copy">
          <span class="levelup-loot-kicker">${t('levelUpPerkUnlocked')}</span>
          <strong class="levelup-loot-value">${escapeHtml(perkTitle)}</strong>
          <span class="levelup-loot-desc">${escapeHtml(perkDesc)}</span>
        </div>
      </div>
    `);
  });

  unlockedCosmetics.forEach((cos) => {
    const cosName = lang === 'en-US' ? cos.nameEn : cos.name;
    lootCards.push(`
      <div class="levelup-loot-card is-cosmetic">
        <span class="levelup-loot-icon" aria-hidden="true">${cos.glyph}</span>
        <div class="levelup-loot-copy">
          <span class="levelup-loot-kicker">${t('levelUpMilestoneUnlocked')}</span>
          <strong class="levelup-loot-value">${escapeHtml(cosName)}</strong>
        </div>
      </div>
    `);
  });

  const staggeredLootHtml = lootCards
    .map((card, idx) =>
      card.replace(
        'class="levelup-loot-card',
        `style="--loot-delay:${460 + idx * 110}ms;" class="levelup-loot-card`
      )
    )
    .join('');

  const nextRewardHtml = nextReward
    ? `
      <div class="levelup-next-goal">
        <div class="levelup-next-row">
          <span class="levelup-next-text">${escapeHtml(
            t('levelUpNextReward', {
              glyph: nextReward.glyph,
              name: lang === 'en-US' ? nextReward.nameEn : nextReward.name,
              level: nextReward.level,
            })
          )}</span>
          <span class="levelup-next-pct tabular-nums">${clampedXpPct}%</span>
        </div>
        <div class="levelup-next-track" aria-hidden="true">
          <div class="levelup-next-fill" style="width:${clampedXpPct}%"></div>
        </div>
      </div>
    `
    : `<div class="levelup-next-goal is-max"><span class="levelup-next-text">${t('levelUpMaxNote')}</span></div>`;

  const titleText =
    levelsGained > 1
      ? t('levelUpMultiTitle', { count: levelsGained })
      : t('levelUpTitle');

  const currentRankName = lang === 'en-US' ? currentRank.nameEn : currentRank.name;

  backdrop.innerHTML = `
    <div class="levelup-flash" aria-hidden="true"></div>
    <div class="levelup-stage">
      <div class="levelup-sunburst" aria-hidden="true"></div>
      <div class="levelup-sunburst is-reverse" aria-hidden="true"></div>
      <div class="levelup-shockwave" aria-hidden="true"></div>
      <div class="levelup-shockwave is-delayed" aria-hidden="true"></div>
      <div class="levelup-particles" aria-hidden="true">${particlesHtml}</div>
      <section class="levelup-card">
        <div class="levelup-kicker-row">
          <span class="levelup-rank-pill" style="--rank-accent:${currentRank.accent};">
            <span aria-hidden="true">${currentRank.glyph}</span>
            <span>${escapeHtml(currentRankName)}</span>
          </span>
        </div>

        <div class="levelup-crest-stage" aria-hidden="true">
          <span class="levelup-badge-old tabular-nums">${oldLevel}</span>
          <span class="levelup-badge-arrow">›</span>
          <div class="levelup-crest-new">
            <span class="levelup-crest-num tabular-nums">${newLevel}</span>
            <span class="levelup-crest-sheen"></span>
          </div>
        </div>

        <h2 class="levelup-title" id="levelup-title">${titleText}</h2>
        <p class="levelup-sub">${t('levelUpSub')}</p>

        <div class="levelup-meta-row">
          <span class="levelup-fromto tabular-nums">${t('levelUpFromTo', { from: oldLevel, to: newLevel })}</span>
          ${xpGained > 0 ? `<span class="levelup-xp-tag tabular-nums">+${xpGained} XP</span>` : ''}
        </div>

        <div class="levelup-loot-list">
          ${staggeredLootHtml}
        </div>

        ${nextRewardHtml}

        <div class="levelup-actions">
          <button type="button" class="btn-primary levelup-continue-btn" id="btn-levelup-continue">
            <span>${t('levelUpContinue')}</span>
          </button>
          ${
            unlockedCosmetics.length > 0 && onViewCollection
              ? `<button type="button" class="btn-secondary levelup-collection-btn" id="btn-levelup-collection">
                  <span>${t('levelUpViewCollection')}</span>
                </button>`
              : ''
          }
        </div>
      </section>
    </div>
  `;

  document.body.appendChild(backdrop);

  requestAnimationFrame(() => {
    backdrop.classList.add('open');
  });

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  audio.playSfx('levelUp');
  haptic.success();

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const crownsEl = backdrop.querySelector('#levelup-crowns-val') as HTMLElement | null;
  if (crownsEl && computedCrowns > 0) {
    if (prefersReducedMotion) {
      crownsEl.textContent = t('levelUpCrownsValue', { count: computedCrowns });
    } else {
      const startDelay = 520;
      const duration = 640;
      window.setTimeout(() => {
        if (!document.body.contains(backdrop)) return;
        const start = performance.now();
        const tick = (now: number) => {
          if (!document.body.contains(backdrop)) return;
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const val = Math.round(computedCrowns * eased);
          crownsEl.textContent = t('levelUpCrownsValue', { count: val });
          if (progress < 1) {
            requestAnimationFrame(tick);
          } else {
            crownsEl.textContent = t('levelUpCrownsValue', { count: computedCrowns });
          }
        };
        requestAnimationFrame(tick);
      }, startDelay);
    }
  }

  let closed = false;
  const close = (afterClose?: () => void) => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKeyDown);
    backdrop.classList.remove('open');
    backdrop.classList.add('closing');
    setTimeout(() => backdrop.remove(), 220);
    if (afterClose) {
      afterClose();
    } else {
      onClose?.();
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' || event.key === 'Enter') {
      event.preventDefault();
      close();
    }
  };

  backdrop.querySelector('#btn-levelup-continue')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    close();
  });

  backdrop.querySelector('#btn-levelup-collection')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    close(onViewCollection);
  });

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });

  document.addEventListener('keydown', onKeyDown);

  return () => close();
}
