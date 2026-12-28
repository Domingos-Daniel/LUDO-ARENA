import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import {
  AppLanguage,
  FLAG_EN_SVG,
  FLAG_PT_SVG,
  getLanguage,
  setLanguage,
  t,
} from '../../services/I18nService';

export function createSettingsScreen(): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view player-setup-screen active';
  container.id = 'screen-settings';

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const storage = StorageService.getInstance();
  const nav = NavigationService.getInstance();

  const settings = storage.getSettings();
  const currentLang = getLanguage();

  container.innerHTML = `
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-settings-back" aria-label="${t('back')}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${t('settingsTitle')}</h2>
        <span class="screen-subtitle">${t('settingsSubtitle')}</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="setup-scroll-container">
      <div class="setup-section">
        <label class="setup-section-title">${t('settingsLanguageSection')}</label>
        <div class="slot-card">
          <div class="slot-details" style="margin-bottom: 8px;">
            <span class="ranking-player-name">${t('settingsLanguageTitle')}</span>
            <span class="slot-color-name">${t('settingsLanguageDesc')}</span>
          </div>
          <div class="language-flag-grid" role="radiogroup" aria-label="${t('settingsLanguageTitle')}">
            <button
              type="button"
              class="language-flag-btn ${currentLang === 'pt-BR' ? 'active' : ''}"
              id="btn-lang-pt"
              data-lang="pt-BR"
              aria-pressed="${currentLang === 'pt-BR'}"
            >
              ${FLAG_PT_SVG}
              <div class="language-flag-meta">
                <span class="language-flag-name">Português</span>
                <span class="language-flag-code">PT</span>
              </div>
            </button>

            <button
              type="button"
              class="language-flag-btn ${currentLang === 'en-US' ? 'active' : ''}"
              id="btn-lang-en"
              data-lang="en-US"
              aria-pressed="${currentLang === 'en-US'}"
            >
              ${FLAG_EN_SVG}
              <div class="language-flag-meta">
                <span class="language-flag-name">English</span>
                <span class="language-flag-code">EN</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title">${t('settingsAudioSection')}</label>
        <div class="slots-container">
          <div class="slot-card audio-music-card">
            <label class="slot-toggle-row audio-music-toggle-row" for="toggle-music">
              <div class="slot-details">
                <span class="ranking-player-name">${t('settingsMusicTitle')}</span>
                <span class="slot-color-name">${t('settingsMusicDesc')}</span>
              </div>
              <input type="checkbox" class="realms-switch" id="toggle-music" ${settings.musicVolume > 0 ? 'checked' : ''} />
            </label>
            <div class="audio-volume-row">
              <div class="audio-volume-header">
                <label class="slot-color-name" for="slider-music-volume">${t('settingsMusicVolumeLabel')}</label>
                <span class="audio-volume-value" id="music-volume-value">${Math.round(Math.max(0, Math.min(1, settings.musicVolume)) * 100)}%</span>
              </div>
              <input
                type="range"
                class="audio-volume-slider"
                id="slider-music-volume"
                min="0"
                max="100"
                step="5"
                value="${Math.round(Math.max(0, Math.min(1, settings.musicVolume)) * 100)}"
                aria-label="${t('settingsMusicVolumeLabel')}"
              />
            </div>
          </div>

          <label class="slot-card slot-toggle-row" for="toggle-sfx">
            <div class="slot-details">
              <span class="ranking-player-name">${t('settingsSfxTitle')}</span>
              <span class="slot-color-name">${t('settingsSfxDesc')}</span>
            </div>
            <input type="checkbox" class="realms-switch" id="toggle-sfx" ${settings.sfxVolume > 0 ? 'checked' : ''} />
          </label>

          <label class="slot-card slot-toggle-row" for="toggle-haptic">
            <div class="slot-details">
              <span class="ranking-player-name">${t('settingsHapticTitle')}</span>
              <span class="slot-color-name">${t('settingsHapticDesc')}</span>
            </div>
            <input type="checkbox" class="realms-switch" id="toggle-haptic" ${settings.hapticsEnabled ? 'checked' : ''} />
          </label>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title" for="select-fatality-mode">${t('settingsFatalitySection')}</label>
        <div class="slots-container">
          <div class="slot-card slot-toggle-row">
            <div class="slot-details">
              <span class="ranking-player-name">${t('settingsFatalityTitle')}</span>
              <span class="slot-color-name">${t('settingsFatalityDesc')}</span>
            </div>
            <select class="slot-select" id="select-fatality-mode" aria-label="${t('settingsFatalityTitle')}">
              <option value="ALWAYS" ${settings.fatalityMode === 'ALWAYS' ? 'selected' : ''}>${t('settingsFatalityAlways')}</option>
              <option value="CRITICAL_ONLY" ${settings.fatalityMode === 'CRITICAL_ONLY' ? 'selected' : ''}>${t('settingsFatalityCritical')}</option>
              <option value="REDUCED" ${settings.fatalityMode === 'REDUCED' ? 'selected' : ''}>${t('settingsFatalityReduced')}</option>
              <option value="OFF" ${settings.fatalityMode === 'OFF' ? 'selected' : ''}>${t('settingsFatalityOff')}</option>
            </select>
          </div>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title">${t('settingsLocalSection')}</label>
        <div class="slots-container">
          <div class="slot-card slot-toggle-row">
            <div class="slot-details">
              <span class="ranking-player-name">${t('settingsTutorialsTitle')}</span>
              <span class="slot-color-name">${t('settingsTutorialsDesc')}</span>
            </div>
            <button class="btn-secondary" id="btn-reset-tutorials">${t('settingsTutorialsBtn')}</button>
          </div>
          <div class="slot-card slot-toggle-row">
            <div class="slot-details">
              <span class="ranking-player-name">${t('settingsResetTitle')}</span>
              <span class="slot-color-name">${t('settingsResetDesc')}</span>
            </div>
            <button class="btn-secondary" id="btn-reset-stats">${t('settingsResetBtn')}</button>
          </div>
        </div>
      </div>
    </main>
  `;

  container.querySelector('#btn-settings-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  container.querySelectorAll('.language-flag-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetLang = btn.getAttribute('data-lang') as AppLanguage;
      if (!targetLang || targetLang === getLanguage()) return;
      audio.playSfx('button');
      haptic.light();
      setLanguage(targetLang);
      nav.refreshCurrentScreen();
    });
  });

  const musicToggleEl = container.querySelector('#toggle-music') as HTMLInputElement | null;
  const musicSliderEl = container.querySelector('#slider-music-volume') as HTMLInputElement | null;
  const musicValueEl = container.querySelector('#music-volume-value') as HTMLElement | null;
  let lastNonZeroMusicVol = settings.musicVolume > 0 ? settings.musicVolume : 0.85;

  const syncMusicControls = (vol: number) => {
    const pct = Math.round(Math.max(0, Math.min(1, vol)) * 100);
    if (musicToggleEl) musicToggleEl.checked = pct > 0;
    if (musicSliderEl) musicSliderEl.value = String(pct);
    if (musicValueEl) musicValueEl.textContent = `${pct}%`;
  };

  musicToggleEl?.addEventListener('change', (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    const nextVol = enabled ? lastNonZeroMusicVol : 0;
    audio.setMusicVolume(nextVol);
    syncMusicControls(nextVol);
    if (enabled) {
      audio.playSfx('button');
    }
  });

  musicSliderEl?.addEventListener('input', (e) => {
    const pct = Number((e.target as HTMLInputElement).value);
    const vol = Math.max(0, Math.min(1, pct / 100));
    if (vol > 0) lastNonZeroMusicVol = vol;
    audio.setMusicVolume(vol);
    syncMusicControls(vol);
  });

  container.querySelector('#toggle-sfx')?.addEventListener('change', (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    storage.saveSettings({ sfxVolume: enabled ? 0.8 : 0 });
    audio.refreshSettings();
    if (enabled) audio.playSfx('button');
  });

  container.querySelector('#toggle-haptic')?.addEventListener('change', (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    storage.saveSettings({ hapticsEnabled: enabled });
    if (enabled) haptic.light();
  });

  container.querySelector('#select-fatality-mode')?.addEventListener('change', (e) => {
    const mode = (e.target as HTMLSelectElement).value as any;
    storage.saveSettings({ fatalityMode: mode });
    audio.playSfx('button');
    haptic.light();
  });

  container.querySelector('#btn-reset-stats')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    storage.saveStats({
      gamesPlayed: 0,
      gamesWon: 0,
      gamesLost: 0,
      captures: 0,
      piecesFinished: 0,
      sixesRolled: 0,
    });
    const toast = document.createElement('div');
    toast.className = 'quick-toast';
    toast.textContent = t('settingsResetToast');
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  });

  container.querySelector('#btn-reset-tutorials')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    storage.resetModeTutorials();
    const toast = document.createElement('div');
    toast.className = 'quick-toast';
    toast.textContent = t('settingsTutorialsToast');
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  });

  return container;
}
