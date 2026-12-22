import{A as x,N as L,a7 as $,a8 as k,a9 as M,t as e,aa as E,S as w}from"./index-BwCjdIpQ.js";import{H as V}from"./HapticService-SnhIgEC5.js";function A(){var b,h,f,y,S;const a=document.createElement("div");a.className="screen-view player-setup-screen active",a.id="screen-settings";const n=x.getInstance(),c=V.getInstance(),o=w.getInstance(),u=L.getInstance(),l=o.getSettings(),d=$();a.innerHTML=`
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-settings-back" aria-label="${e("back")}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${e("settingsTitle")}</h2>
        <span class="screen-subtitle">${e("settingsSubtitle")}</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="setup-scroll-container">
      <div class="setup-section">
        <label class="setup-section-title">${e("settingsLanguageSection")}</label>
        <div class="slot-card">
          <div class="slot-details" style="margin-bottom: 8px;">
            <span class="ranking-player-name">${e("settingsLanguageTitle")}</span>
            <span class="slot-color-name">${e("settingsLanguageDesc")}</span>
          </div>
          <div class="language-flag-grid" role="radiogroup" aria-label="${e("settingsLanguageTitle")}">
            <button
              type="button"
              class="language-flag-btn ${d==="pt-BR"?"active":""}"
              id="btn-lang-pt"
              data-lang="pt-BR"
              aria-pressed="${d==="pt-BR"}"
            >
              ${k}
              <div class="language-flag-meta">
                <span class="language-flag-name">Português</span>
                <span class="language-flag-code">PT</span>
              </div>
            </button>

            <button
              type="button"
              class="language-flag-btn ${d==="en-US"?"active":""}"
              id="btn-lang-en"
              data-lang="en-US"
              aria-pressed="${d==="en-US"}"
            >
              ${M}
              <div class="language-flag-meta">
                <span class="language-flag-name">English</span>
                <span class="language-flag-code">EN</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title">${e("settingsAudioSection")}</label>
        <div class="slots-container">
          <div class="slot-card audio-music-card">
            <label class="slot-toggle-row audio-music-toggle-row" for="toggle-music">
              <div class="slot-details">
                <span class="ranking-player-name">${e("settingsMusicTitle")}</span>
                <span class="slot-color-name">${e("settingsMusicDesc")}</span>
              </div>
              <input type="checkbox" class="realms-switch" id="toggle-music" ${l.musicVolume>0?"checked":""} />
            </label>
            <div class="audio-volume-row">
              <div class="audio-volume-header">
                <label class="slot-color-name" for="slider-music-volume">${e("settingsMusicVolumeLabel")}</label>
                <span class="audio-volume-value" id="music-volume-value">${Math.round(Math.max(0,Math.min(1,l.musicVolume))*100)}%</span>
              </div>
              <input
                type="range"
                class="audio-volume-slider"
                id="slider-music-volume"
                min="0"
                max="100"
                step="5"
                value="${Math.round(Math.max(0,Math.min(1,l.musicVolume))*100)}"
                aria-label="${e("settingsMusicVolumeLabel")}"
              />
            </div>
          </div>

          <label class="slot-card slot-toggle-row" for="toggle-sfx">
            <div class="slot-details">
              <span class="ranking-player-name">${e("settingsSfxTitle")}</span>
              <span class="slot-color-name">${e("settingsSfxDesc")}</span>
            </div>
            <input type="checkbox" class="realms-switch" id="toggle-sfx" ${l.sfxVolume>0?"checked":""} />
          </label>

          <label class="slot-card slot-toggle-row" for="toggle-haptic">
            <div class="slot-details">
              <span class="ranking-player-name">${e("settingsHapticTitle")}</span>
              <span class="slot-color-name">${e("settingsHapticDesc")}</span>
            </div>
            <input type="checkbox" class="realms-switch" id="toggle-haptic" ${l.hapticsEnabled?"checked":""} />
          </label>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title" for="select-fatality-mode">${e("settingsFatalitySection")}</label>
        <div class="slots-container">
          <div class="slot-card slot-toggle-row">
            <div class="slot-details">
              <span class="ranking-player-name">${e("settingsFatalityTitle")}</span>
              <span class="slot-color-name">${e("settingsFatalityDesc")}</span>
            </div>
            <select class="slot-select" id="select-fatality-mode" aria-label="${e("settingsFatalityTitle")}">
              <option value="ALWAYS" ${l.fatalityMode==="ALWAYS"?"selected":""}>${e("settingsFatalityAlways")}</option>
              <option value="CRITICAL_ONLY" ${l.fatalityMode==="CRITICAL_ONLY"?"selected":""}>${e("settingsFatalityCritical")}</option>
              <option value="REDUCED" ${l.fatalityMode==="REDUCED"?"selected":""}>${e("settingsFatalityReduced")}</option>
              <option value="OFF" ${l.fatalityMode==="OFF"?"selected":""}>${e("settingsFatalityOff")}</option>
            </select>
          </div>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title">${e("settingsLocalSection")}</label>
        <div class="slot-card slot-toggle-row">
          <div class="slot-details">
            <span class="ranking-player-name">${e("settingsResetTitle")}</span>
            <span class="slot-color-name">${e("settingsResetDesc")}</span>
          </div>
          <button class="btn-secondary" id="btn-reset-stats">${e("settingsResetBtn")}</button>
        </div>
      </div>
    </main>
  `,(b=a.querySelector("#btn-settings-back"))==null||b.addEventListener("click",()=>{n.playSfx("button"),c.light(),u.goBack()}),a.querySelectorAll(".language-flag-btn").forEach(s=>{s.addEventListener("click",()=>{const t=s.getAttribute("data-lang");!t||t===$()||(n.playSfx("button"),c.light(),E(t),u.refreshCurrentScreen())})});const g=a.querySelector("#toggle-music"),r=a.querySelector("#slider-music-volume"),p=a.querySelector("#music-volume-value");let v=l.musicVolume>0?l.musicVolume:.85;const m=s=>{const t=Math.round(Math.max(0,Math.min(1,s))*100);g&&(g.checked=t>0),r&&(r.value=String(t)),p&&(p.textContent=`${t}%`)};return g==null||g.addEventListener("change",s=>{const t=s.target.checked,i=t?v:0;n.setMusicVolume(i),m(i),t&&n.playSfx("button")}),r==null||r.addEventListener("input",s=>{const t=Number(s.target.value),i=Math.max(0,Math.min(1,t/100));i>0&&(v=i),n.setMusicVolume(i),m(i)}),(h=a.querySelector("#toggle-sfx"))==null||h.addEventListener("change",s=>{const t=s.target.checked;o.saveSettings({sfxVolume:t?.8:0}),n.refreshSettings(),t&&n.playSfx("button")}),(f=a.querySelector("#toggle-haptic"))==null||f.addEventListener("change",s=>{const t=s.target.checked;o.saveSettings({hapticsEnabled:t}),t&&c.light()}),(y=a.querySelector("#select-fatality-mode"))==null||y.addEventListener("change",s=>{const t=s.target.value;o.saveSettings({fatalityMode:t}),n.playSfx("button"),c.light()}),(S=a.querySelector("#btn-reset-stats"))==null||S.addEventListener("click",()=>{n.playSfx("button"),c.light(),o.saveStats({gamesPlayed:0,gamesWon:0,gamesLost:0,captures:0,piecesFinished:0,sixesRolled:0});const s=document.createElement("div");s.className="quick-toast",s.textContent=e("settingsResetToast"),document.body.appendChild(s),setTimeout(()=>s.remove(),2200)}),a}export{A as createSettingsScreen};
