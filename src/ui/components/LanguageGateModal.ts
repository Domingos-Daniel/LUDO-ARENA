import {
  AppLanguage,
  FLAG_EN_SVG,
  FLAG_PT_SVG,
  applyDocumentLanguage,
  setLanguage,
} from '../../services/I18nService';
import { StorageService } from '../../services/StorageService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { detectPreferredLanguage } from '../../game/core/ArenaTutorialSteps';

export interface LanguageGateOptions {
  onConfirmed: (language: AppLanguage) => void;
}

const GLOBE_SVG = `
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10"/>
    <path d="M2 12h20"/>
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
  </svg>
`;

const CHECK_SVG = `
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
`;

/**
 * First-launch bilingual language selector modal.
 * Auto-detects the browser/device language, lets users preview & pick PT-BR or EN-US,
 * persists the selection, and never interrupts returning players.
 */
export function showLanguageGateModal(options: LanguageGateOptions): () => void {
  const existing = document.getElementById('language-gate-modal');
  if (existing) existing.remove();

  const detectedLang: AppLanguage = detectPreferredLanguage(
    typeof navigator !== 'undefined' ? navigator.language : undefined
  );
  let selectedLang: AppLanguage = detectedLang;

  const backdrop = document.createElement('div');
  backdrop.className = 'lang-gate-backdrop';
  backdrop.id = 'language-gate-modal';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'lang-gate-title');

  const getCtaCopy = (lang: AppLanguage) =>
    lang === 'en-US' ? 'Continue' : 'Continuar';
  const getNoteCopy = (lang: AppLanguage) =>
    lang === 'en-US'
      ? 'You can change this anytime in Settings.'
      : 'Você pode alterar depois em Ajustes.';

  backdrop.innerHTML = `
    <div class="lang-gate-card">
      <div class="lang-gate-emblem">${GLOBE_SVG}</div>
      <div class="lang-gate-head">
        <span class="lang-gate-brand">Ludo Exotic Realms</span>
        <h2 class="lang-gate-title" id="lang-gate-title">
          Escolha seu idioma<br/>Choose your language
        </h2>
        <p class="lang-gate-subtitle">
          Português &amp; English
        </p>
      </div>

      <div class="lang-gate-options" role="radiogroup" aria-label="Language / Idioma">
        <button
          type="button"
          class="lang-gate-option ${selectedLang === 'pt-BR' ? 'active' : ''}"
          id="btn-lang-gate-pt"
          data-lang="pt-BR"
          role="radio"
          aria-checked="${selectedLang === 'pt-BR'}"
        >
          ${FLAG_PT_SVG}
          <span class="lang-gate-option-copy">
            <span class="lang-gate-option-name">Português</span>
            <span class="lang-gate-option-sub">
              <span>PT</span>
              ${detectedLang === 'pt-BR' ? '<span class="lang-gate-detected">Detectado</span>' : ''}
            </span>
          </span>
          <span class="lang-gate-check">${CHECK_SVG}</span>
        </button>

        <button
          type="button"
          class="lang-gate-option ${selectedLang === 'en-US' ? 'active' : ''}"
          id="btn-lang-gate-en"
          data-lang="en-US"
          role="radio"
          aria-checked="${selectedLang === 'en-US'}"
        >
          ${FLAG_EN_SVG}
          <span class="lang-gate-option-copy">
            <span class="lang-gate-option-name">English</span>
            <span class="lang-gate-option-sub">
              <span>EN</span>
              ${detectedLang === 'en-US' ? '<span class="lang-gate-detected">Detected</span>' : ''}
            </span>
          </span>
          <span class="lang-gate-check">${CHECK_SVG}</span>
        </button>
      </div>

      <button type="button" class="btn-primary lang-gate-confirm" id="btn-lang-gate-confirm">
        ${getCtaCopy(selectedLang)}
      </button>
      <p class="lang-gate-note" id="lang-gate-note">${getNoteCopy(selectedLang)}</p>
    </div>
  `;

  const confirmBtn = backdrop.querySelector('#btn-lang-gate-confirm') as HTMLButtonElement;
  const noteEl = backdrop.querySelector('#lang-gate-note') as HTMLElement;
  const optionButtons = Array.from(backdrop.querySelectorAll<HTMLButtonElement>('.lang-gate-option'));

  const syncSelectionUI = (lang: AppLanguage) => {
    selectedLang = lang;
    applyDocumentLanguage(lang);
    optionButtons.forEach((btn) => {
      const isMatch = btn.dataset.lang === lang;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-checked', String(isMatch));
    });
    confirmBtn.textContent = getCtaCopy(lang);
    noteEl.textContent = getNoteCopy(lang);
  };

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const storage = StorageService.getInstance();

  optionButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = (btn.dataset.lang as AppLanguage) || 'pt-BR';
      audio.playSfx('button');
      haptic.light();
      syncSelectionUI(nextLang);
    });
  });

  let closed = false;
  const destroy = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
  };

  const confirmAndClose = () => {
    if (closed) return;
    audio.playSfx('button');
    haptic.medium();
    setLanguage(selectedLang);
    storage.markLanguageSelected();
    window.removeEventListener('keydown', onKeyDown);
    backdrop.classList.remove('is-open');
    backdrop.classList.add('is-closing');
    window.setTimeout(() => {
      destroy();
      options.onConfirmed(selectedLang);
    }, 180);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Enter' || e.code === 'Space') {
      if (document.activeElement && optionButtons.includes(document.activeElement as HTMLButtonElement)) {
        return;
      }
      e.preventDefault();
      confirmAndClose();
    } else if (e.code === 'ArrowDown' || e.code === 'ArrowRight') {
      e.preventDefault();
      syncSelectionUI('en-US');
    } else if (e.code === 'ArrowUp' || e.code === 'ArrowLeft') {
      e.preventDefault();
      syncSelectionUI('pt-BR');
    }
  };

  confirmBtn.addEventListener('click', confirmAndClose);
  window.addEventListener('keydown', onKeyDown);

  document.body.appendChild(backdrop);
  requestAnimationFrame(() => backdrop.classList.add('is-open'));
  // Focus primary button for keyboard accessibility without scrolling mobile viewports
  try {
    confirmBtn.focus({ preventScroll: true });
  } catch {
    confirmBtn.focus();
  }

  return destroy;
}
