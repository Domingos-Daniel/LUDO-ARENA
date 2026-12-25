import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { getLanguage, t } from '../../services/I18nService';
import {
  getMilestoneForLevel,
  getNextMilestoneAfterLevel,
} from '../../game/progression/PlayerProgression';

export interface LevelUpModalOptions {
  oldLevel: number;
  newLevel: number;
  milestoneUnlocked?: number | null;
  xpGained?: number;
  onClose?: () => void;
}

/**
 * Displays a celebratory full-screen Level-Up overlay with rotating golden sunburst rays,
 * burst particles, animated level badge morph, milestone unlock reveal, and audio fanfare.
 */
export function showLevelUpModal(options: LevelUpModalOptions): () => void {
  const { oldLevel, newLevel, xpGained = 0, onClose } = options;
  const milestoneLevel =
    options.milestoneUnlocked ??
    (() => {
      for (let lv = newLevel; lv > oldLevel; lv--) {
        if (getMilestoneForLevel(lv)) return lv;
      }
      return null;
    })();
  const unlockedMilestone = milestoneLevel ? getMilestoneForLevel(milestoneLevel) : null;
  const nextMilestone = getNextMilestoneAfterLevel(newLevel);
  const lang = getLanguage();

  const existing = document.getElementById('levelup-celebration-modal');
  existing?.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'levelup-celebration-modal';
  backdrop.className = 'levelup-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'levelup-title');

  const particlesHtml = Array.from({ length: 18 }, (_, i) => {
    const angle = Math.round((360 / 18) * i);
    const dist = 108 + (i % 3) * 28;
    const delay = (i % 6) * 45;
    const size = 6 + (i % 3) * 3;
    const colors = ['#fde047', '#f59e0b', '#fef9c3', '#a855f7', '#38bdf8'];
    const color = colors[i % colors.length];
    return `<span class="levelup-particle" style="--p-angle:${angle}deg;--p-dist:${dist}px;--p-delay:${delay}ms;--p-size:${size}px;--p-color:${color};"></span>`;
  }).join('');

  const milestoneHtml = unlockedMilestone
    ? `
      <div class="levelup-milestone-box is-unlocked">
        <span class="levelup-milestone-glyph" aria-hidden="true">${unlockedMilestone.glyph}</span>
        <div class="levelup-milestone-copy">
          <span class="levelup-milestone-kicker">${t('levelUpMilestoneUnlocked')}</span>
          <strong class="levelup-milestone-name">${lang === 'en-US' ? unlockedMilestone.nameEn : unlockedMilestone.name}</strong>
        </div>
      </div>
    `
    : nextMilestone
      ? `
      <div class="levelup-milestone-box">
        <span class="levelup-milestone-glyph muted" aria-hidden="true">${nextMilestone.glyph}</span>
        <span class="levelup-milestone-next">${t('levelUpNextMilestone', {
          name: lang === 'en-US' ? nextMilestone.nameEn : nextMilestone.name,
          level: nextMilestone.level,
        })}</span>
      </div>
    `
      : `<div class="levelup-milestone-box is-unlocked"><span class="levelup-milestone-next">${t('levelUpMaxNote')}</span></div>`;

  backdrop.innerHTML = `
    <div class="levelup-stage">
      <div class="levelup-sunburst" aria-hidden="true"></div>
      <div class="levelup-particles" aria-hidden="true">${particlesHtml}</div>
      <section class="levelup-card">
        <div class="levelup-badge-wrap" aria-hidden="true">
          <span class="levelup-badge-old tabular-nums">${oldLevel}</span>
          <span class="levelup-badge-arrow">→</span>
          <span class="levelup-badge-new tabular-nums">${newLevel}</span>
        </div>
        <h2 class="levelup-title" id="levelup-title">${t('levelUpTitle')}</h2>
        <p class="levelup-sub">${t('levelUpSub')}</p>
        <div class="levelup-meta-row">
          <span class="levelup-fromto tabular-nums">${t('levelUpFromTo', { from: oldLevel, to: newLevel })}</span>
          ${xpGained > 0 ? `<span class="levelup-xp-tag tabular-nums">+${xpGained} XP</span>` : ''}
        </div>
        ${milestoneHtml}
        <button type="button" class="btn-primary levelup-continue-btn" id="btn-levelup-continue">
          <span>${t('levelUpContinue')}</span>
        </button>
      </section>
    </div>
  `;

  document.body.appendChild(backdrop);

  // Trigger open state on next frame so transitions/keyframes play cleanly
  requestAnimationFrame(() => {
    backdrop.classList.add('open');
  });

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  audio.playSfx('levelUp');
  haptic.success();

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKeyDown);
    backdrop.classList.remove('open');
    backdrop.classList.add('closing');
    setTimeout(() => backdrop.remove(), 220);
    onClose?.();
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

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });

  document.addEventListener('keydown', onKeyDown);

  return close;
}
