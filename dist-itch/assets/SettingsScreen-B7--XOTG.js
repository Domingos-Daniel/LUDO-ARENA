import{A as f,N as y,a3 as m,a4 as S,a5 as h,t,a6 as $,S as k}from"./index-DDOI5TmU.js";import{H as L}from"./HapticService-C89mT0WB.js";function T(){var r,d,p,u,v,b;const a=document.createElement("div");a.className="screen-view player-setup-screen active",a.id="screen-settings";const l=f.getInstance(),c=L.getInstance(),i=k.getInstance(),g=y.getInstance(),n=i.getSettings(),o=m();return a.innerHTML=`
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-settings-back" aria-label="${t("back")}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${t("settingsTitle")}</h2>
        <span class="screen-subtitle">${t("settingsSubtitle")}</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="setup-scroll-container">
      <div class="setup-section">
        <label class="setup-section-title">${t("settingsLanguageSection")}</label>
        <div class="slot-card">
          <div class="slot-details" style="margin-bottom: 8px;">
            <span class="ranking-player-name">${t("settingsLanguageTitle")}</span>
            <span class="slot-color-name">${t("settingsLanguageDesc")}</span>
          </div>
          <div class="language-flag-grid" role="radiogroup" aria-label="${t("settingsLanguageTitle")}">
            <button
              type="button"
              class="language-flag-btn ${o==="pt-BR"?"active":""}"
              id="btn-lang-pt"
              data-lang="pt-BR"
              aria-pressed="${o==="pt-BR"}"
            >
              ${S}
              <div class="language-flag-meta">
                <span class="language-flag-name">Português</span>
                <span class="language-flag-code">PT</span>
              </div>
            </button>

            <button
              type="button"
              class="language-flag-btn ${o==="en-US"?"active":""}"
              id="btn-lang-en"
              data-lang="en-US"
              aria-pressed="${o==="en-US"}"
            >
              ${h}
              <div class="language-flag-meta">
                <span class="language-flag-name">English</span>
                <span class="language-flag-code">EN</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title">${t("settingsAudioSection")}</label>
        <div class="slots-container">
          <label class="slot-card slot-toggle-row" for="toggle-music">
            <div class="slot-details">
              <span class="ranking-player-name">${t("settingsMusicTitle")}</span>
              <span class="slot-color-name">${t("settingsMusicDesc")}</span>
            </div>
            <input type="checkbox" class="realms-switch" id="toggle-music" ${n.musicVolume>0?"checked":""} />
          </label>

          <label class="slot-card slot-toggle-row" for="toggle-sfx">
            <div class="slot-details">
              <span class="ranking-player-name">${t("settingsSfxTitle")}</span>
              <span class="slot-color-name">${t("settingsSfxDesc")}</span>
            </div>
            <input type="checkbox" class="realms-switch" id="toggle-sfx" ${n.sfxVolume>0?"checked":""} />
          </label>

          <label class="slot-card slot-toggle-row" for="toggle-haptic">
            <div class="slot-details">
              <span class="ranking-player-name">${t("settingsHapticTitle")}</span>
              <span class="slot-color-name">${t("settingsHapticDesc")}</span>
            </div>
            <input type="checkbox" class="realms-switch" id="toggle-haptic" ${n.hapticsEnabled?"checked":""} />
          </label>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title" for="select-fatality-mode">${t("settingsFatalitySection")}</label>
        <div class="slots-container">
          <div class="slot-card slot-toggle-row">
            <div class="slot-details">
              <span class="ranking-player-name">${t("settingsFatalityTitle")}</span>
              <span class="slot-color-name">${t("settingsFatalityDesc")}</span>
            </div>
            <select class="slot-select" id="select-fatality-mode" aria-label="${t("settingsFatalityTitle")}">
              <option value="ALWAYS" ${n.fatalityMode==="ALWAYS"?"selected":""}>${t("settingsFatalityAlways")}</option>
              <option value="CRITICAL_ONLY" ${n.fatalityMode==="CRITICAL_ONLY"?"selected":""}>${t("settingsFatalityCritical")}</option>
              <option value="REDUCED" ${n.fatalityMode==="REDUCED"?"selected":""}>${t("settingsFatalityReduced")}</option>
              <option value="OFF" ${n.fatalityMode==="OFF"?"selected":""}>${t("settingsFatalityOff")}</option>
            </select>
          </div>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title">${t("settingsLocalSection")}</label>
        <div class="slot-card slot-toggle-row">
          <div class="slot-details">
            <span class="ranking-player-name">${t("settingsResetTitle")}</span>
            <span class="slot-color-name">${t("settingsResetDesc")}</span>
          </div>
          <button class="btn-secondary" id="btn-reset-stats">${t("settingsResetBtn")}</button>
        </div>
      </div>
    </main>
  `,(r=a.querySelector("#btn-settings-back"))==null||r.addEventListener("click",()=>{l.playSfx("button"),c.light(),g.goBack()}),a.querySelectorAll(".language-flag-btn").forEach(e=>{e.addEventListener("click",()=>{const s=e.getAttribute("data-lang");!s||s===m()||(l.playSfx("button"),c.light(),$(s),g.refreshCurrentScreen())})}),(d=a.querySelector("#toggle-music"))==null||d.addEventListener("change",e=>{const s=e.target.checked;i.saveSettings({musicVolume:s?.65:0}),l.refreshSettings(),s?(l.startMusic("MENU"),l.playSfx("button")):l.stopMusic()}),(p=a.querySelector("#toggle-sfx"))==null||p.addEventListener("change",e=>{const s=e.target.checked;i.saveSettings({sfxVolume:s?.8:0}),l.refreshSettings(),s&&l.playSfx("button")}),(u=a.querySelector("#toggle-haptic"))==null||u.addEventListener("change",e=>{const s=e.target.checked;i.saveSettings({hapticsEnabled:s}),s&&c.light()}),(v=a.querySelector("#select-fatality-mode"))==null||v.addEventListener("change",e=>{const s=e.target.value;i.saveSettings({fatalityMode:s}),l.playSfx("button"),c.light()}),(b=a.querySelector("#btn-reset-stats"))==null||b.addEventListener("click",()=>{l.playSfx("button"),c.light(),i.saveStats({gamesPlayed:0,gamesWon:0,gamesLost:0,captures:0,piecesFinished:0,sixesRolled:0});const e=document.createElement("div");e.className="quick-toast",e.textContent=t("settingsResetToast"),document.body.appendChild(e),setTimeout(()=>e.remove(),2200)}),a}export{T as createSettingsScreen};
