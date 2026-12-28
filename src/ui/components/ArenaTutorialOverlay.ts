import type { GameModeType } from '../../game/core/GameConfig';
import {
  ArenaTutorialStep,
  TutorialRect,
  computeTutorialCardPlacement,
  getTutorialStepsForMode,
} from '../../game/core/ArenaTutorialSteps';
import { getLocalizedModeName, t } from '../../services/I18nService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';

export interface ArenaTutorialOptions {
  mode: GameModeType;
  rootContainer: HTMLElement;
  onFinish: (skipped: boolean) => void;
}

export interface ArenaTutorialController {
  skip: () => void;
  destroy: () => void;
}

const ICONS: Record<string, string> = {
  crown: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg>`,
  dice: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="3"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8.5" cy="15.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/></svg>`,
  shield: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  menu: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>`,
  bolt: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  timer: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/></svg>`,
  flame: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
  spark: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`,
  book: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>`,
  trophy: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
  target: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
};

function findVisibleTarget(root: HTMLElement, step: ArenaTutorialStep): HTMLElement | null {
  const selectors = [step.selector, ...(step.fallbackSelectors || [])];
  for (const sel of selectors) {
    const el = root.querySelector<HTMLElement>(sel);
    if (!el) continue;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
      continue;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width > 4 && rect.height > 4) {
      return el;
    }
  }
  return null;
}

/**
 * Interactive, skippable spotlight/coachmark overlay tailored per game mode.
 * Works cleanly across compact phones (320×568+) and desktop viewports.
 */
export function showArenaTutorialOverlay(options: ArenaTutorialOptions): ArenaTutorialController {
  const existing = document.getElementById('arena-tutorial-overlay');
  if (existing) existing.remove();

  const steps = getTutorialStepsForMode(options.mode);
  const modeLabel = getLocalizedModeName(options.mode);
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();

  let currentIdx = 0;
  let closed = false;
  let layoutRaf = 0;

  const overlay = document.createElement('div');
  overlay.className = 'arena-tutorial-overlay';
  overlay.id = 'arena-tutorial-overlay';
  overlay.setAttribute('data-mode', options.mode);

  overlay.innerHTML = `
    <div class="arena-tutorial-scrim" aria-hidden="true"></div>
    <div class="arena-tutorial-spotlight" id="arena-tutorial-spotlight" aria-hidden="true"></div>
    <div class="arena-tutorial-card" id="arena-tutorial-card" role="dialog" aria-modal="true" aria-labelledby="tut-title" aria-describedby="tut-body" data-placement="bottom">
      <span class="arena-tutorial-arrow" id="arena-tutorial-arrow" aria-hidden="true"></span>
      <div class="tut-top-row">
        <span class="tut-mode-badge">
          <span>${modeLabel}</span>
          <span>·</span>
          <span class="tut-step-chip" id="tut-step-chip"></span>
        </span>
        <button type="button" class="tut-skip-btn" id="btn-tut-skip">${t('tutorialSkip')}</button>
      </div>
      <div class="tut-content-row">
        <span class="tut-icon-badge" id="tut-icon-badge" aria-hidden="true"></span>
        <div class="tut-copy">
          <h3 class="tut-title" id="tut-title"></h3>
          <p class="tut-body" id="tut-body"></p>
        </div>
      </div>
      <div class="tut-footer-row">
        <div class="tut-dots" id="tut-dots" aria-hidden="true"></div>
        <div class="tut-actions">
          <button type="button" class="tut-nav-btn is-back" id="btn-tut-back">${t('tutorialBack')}</button>
          <button type="button" class="tut-nav-btn is-next" id="btn-tut-next">${t('tutorialNext')}</button>
        </div>
      </div>
      <p class="tut-replay-hint">${t('tutorialReplayHint')}</p>
    </div>
  `;

  const spotlightEl = overlay.querySelector('#arena-tutorial-spotlight') as HTMLElement;
  const cardEl = overlay.querySelector('#arena-tutorial-card') as HTMLElement;
  const arrowEl = overlay.querySelector('#arena-tutorial-arrow') as HTMLElement;
  const stepChipEl = overlay.querySelector('#tut-step-chip') as HTMLElement;
  const iconBadgeEl = overlay.querySelector('#tut-icon-badge') as HTMLElement;
  const titleEl = overlay.querySelector('#tut-title') as HTMLElement;
  const bodyEl = overlay.querySelector('#tut-body') as HTMLElement;
  const dotsEl = overlay.querySelector('#tut-dots') as HTMLElement;
  const backBtn = overlay.querySelector('#btn-tut-back') as HTMLButtonElement;
  const nextBtn = overlay.querySelector('#btn-tut-next') as HTMLButtonElement;
  const skipBtn = overlay.querySelector('#btn-tut-skip') as HTMLButtonElement;

  const updateGeometry = () => {
    if (closed) return;
    const step = steps[currentIdx];
    const target = findVisibleTarget(options.rootContainer, step);
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let spotlightRect: TutorialRect | null = null;
    if (target) {
      const rect = target.getBoundingClientRect();
      const pad = step.padding ?? 5;
      const left = Math.max(2, Math.round(rect.left - pad));
      const top = Math.max(2, Math.round(rect.top - pad));
      const right = Math.min(vw - 2, Math.round(rect.right + pad));
      const bottom = Math.min(vh - 2, Math.round(rect.bottom + pad));
      const width = Math.max(20, right - left);
      const height = Math.max(20, bottom - top);
      spotlightRect = { left, top, width, height };

      overlay.classList.add('has-spotlight');
      spotlightEl.style.display = 'block';
      spotlightEl.style.left = `${left}px`;
      spotlightEl.style.top = `${top}px`;
      spotlightEl.style.width = `${width}px`;
      spotlightEl.style.height = `${height}px`;
      spotlightEl.style.borderRadius = `${step.radius ?? 14}px`;
    } else {
      overlay.classList.remove('has-spotlight');
      spotlightEl.style.display = 'none';
    }

    const cardWidthPreview = Math.min(360, Math.max(240, vw - 24));
    cardEl.style.width = `${cardWidthPreview}px`;
    const measuredHeight = cardEl.offsetHeight || 175;

    const placed = computeTutorialCardPlacement({
      target: spotlightRect,
      viewportWidth: vw,
      viewportHeight: vh,
      cardHeight: measuredHeight,
      preferredPlacement: target ? step.placement : 'center',
      safeMargin: 12,
      gap: 12,
    });

    cardEl.style.left = `${placed.left}px`;
    cardEl.style.top = `${placed.top}px`;
    cardEl.style.width = `${placed.width}px`;
    cardEl.dataset.placement = placed.placement;

    if (placed.arrowLeft !== null) {
      arrowEl.hidden = false;
      arrowEl.style.left = `${placed.arrowLeft}px`;
      arrowEl.style.top = '';
    } else if (placed.arrowTop != null) {
      arrowEl.hidden = false;
      arrowEl.style.top = `${placed.arrowTop}px`;
      arrowEl.style.left = '';
    } else {
      arrowEl.hidden = true;
    }
  };

  const scheduleGeometryUpdate = () => {
    if (layoutRaf) cancelAnimationFrame(layoutRaf);
    layoutRaf = requestAnimationFrame(() => {
      layoutRaf = 0;
      updateGeometry();
    });
  };

  const renderStep = () => {
    const step = steps[currentIdx];
    const isFirst = currentIdx === 0;
    const isLast = currentIdx === steps.length - 1;

    stepChipEl.textContent = t('tutorialStepOf', {
      current: currentIdx + 1,
      total: steps.length,
    });
    iconBadgeEl.innerHTML = ICONS[step.icon] || ICONS.spark;
    titleEl.textContent = t(step.titleKey);
    bodyEl.textContent = t(step.bodyKey);

    dotsEl.innerHTML = steps
      .map((_, i) => {
        const cls = i === currentIdx ? 'tut-dot active' : i < currentIdx ? 'tut-dot done' : 'tut-dot';
        return `<span class="${cls}"></span>`;
      })
      .join('');

    backBtn.hidden = isFirst;
    backBtn.disabled = isFirst;
    nextBtn.textContent = isLast ? t('tutorialDone') : t('tutorialNext');

    updateGeometry();
    // Re-measure once fonts/text wrapping settle
    scheduleGeometryUpdate();
  };

  const cleanupListeners = () => {
    if (layoutRaf) {
      cancelAnimationFrame(layoutRaf);
      layoutRaf = 0;
    }
    window.removeEventListener('resize', scheduleGeometryUpdate);
    window.removeEventListener('orientationchange', scheduleGeometryUpdate);
    window.removeEventListener('keydown', onKeyDown, true);
  };

  const destroy = () => {
    if (closed) return;
    closed = true;
    cleanupListeners();
    overlay.remove();
  };

  const finish = (skipped: boolean) => {
    if (closed) return;
    closed = true;
    cleanupListeners();
    overlay.classList.remove('is-open');
    overlay.classList.add('is-closing');
    window.setTimeout(() => overlay.remove(), 170);
    options.onFinish(skipped);
  };

  const goNext = () => {
    audio.playSfx('button');
    haptic.light();
    if (currentIdx >= steps.length - 1) {
      finish(false);
      return;
    }
    currentIdx += 1;
    renderStep();
  };

  const goBack = () => {
    if (currentIdx <= 0) return;
    audio.playSfx('button');
    haptic.light();
    currentIdx -= 1;
    renderStep();
  };

  const skip = () => {
    audio.playSfx('button');
    haptic.light();
    finish(true);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (closed) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      skip();
    } else if (e.code === 'ArrowRight' || e.code === 'Enter') {
      if (document.activeElement === skipBtn || document.activeElement === backBtn) return;
      e.preventDefault();
      e.stopPropagation();
      goNext();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      goBack();
    }
  };

  nextBtn.addEventListener('click', goNext);
  backBtn.addEventListener('click', goBack);
  skipBtn.addEventListener('click', skip);

  window.addEventListener('resize', scheduleGeometryUpdate);
  window.addEventListener('orientationchange', scheduleGeometryUpdate);
  window.addEventListener('keydown', onKeyDown, true);

  document.body.appendChild(overlay);
  renderStep();
  requestAnimationFrame(() => {
    overlay.classList.add('is-open');
    scheduleGeometryUpdate();
  });

  try {
    nextBtn.focus({ preventScroll: true });
  } catch {
    nextBtn.focus();
  }

  return { skip, destroy };
}
