import{A as b,N as g,t as e,S as f}from"./index-dpfubRgw.js";import{H as h}from"./HapticService-DqO1338L.js";function $(){var r,p;const t=document.createElement("div");t.className="screen-view player-setup-screen active",t.id="screen-profile";const c=b.getInstance(),o=h.getInstance(),d=g.getInstance(),n=f.getInstance(),a=n.getStats(),i=n.getPlayerName(),l=i==="Jogador 1"||i==="Player 1"?e("defaultPlayerName"):i,u=l.split(" ").filter(Boolean).slice(0,2).map(s=>s[0].toUpperCase()).join("")||"LA",m=a.gamesPlayed>0?Math.round(a.gamesWon/a.gamesPlayed*100):0;t.innerHTML=`
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-profile-back" aria-label="${e("back")}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${e("profileTitle")}</h2>
        <span class="screen-subtitle">${e("profileSubtitle")}</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="setup-scroll-container">
      <div class="results-header" style="margin-top: 8px;">
        <div class="avatar-circle" style="width: 72px; height: 72px; font-size: 1.5rem; margin-bottom: 10px;">
          ${u}
        </div>
        <h2 class="screen-title">${l}</h2>
        <div class="meta-inline" style="margin-top: 4px;">
          <span class="tabular-nums">${e("profileWinRate",{pct:m})}</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span class="tabular-nums">${e("profilePiecesFinished",{count:a.piecesFinished})}</span>
        </div>
      </div>

      <section class="setup-section" style="margin-top: 12px;">
        <label class="setup-section-title" for="profile-name-input">${e("profileTableName")}</label>
        <div class="slot-card slot-toggle-row">
          <input
            type="text"
            id="profile-name-input"
            class="slot-name-input"
            value="${l}"
            maxlength="16"
            aria-label="${e("setupPlayerNameLabel")}"
          />
          <button class="btn-secondary" id="btn-save-profile-name">${e("save")}</button>
        </div>
      </section>

      <section class="setup-section">
        <label class="setup-section-title">${e("profileStatsSection")}</label>
        <div class="match-stats-grid">
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${a.gamesPlayed}</span>
            <span class="stat-lbl">${e("profileMatches")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${a.gamesWon}</span>
            <span class="stat-lbl">${e("profileWins")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${a.captures}</span>
            <span class="stat-lbl">${e("profileCaptures")}</span>
          </div>
        </div>
      </section>
    </main>
  `,(r=t.querySelector("#btn-profile-back"))==null||r.addEventListener("click",()=>{c.playSfx("button"),o.light(),d.goBack()});const v=t.querySelector("#profile-name-input");return(p=t.querySelector("#btn-save-profile-name"))==null||p.addEventListener("click",()=>{c.playSfx("button"),o.light(),n.savePlayerName(v.value);const s=document.createElement("div");s.className="quick-toast",s.textContent=e("profileSavedToast"),document.body.appendChild(s),setTimeout(()=>s.remove(),2200)}),t}export{$ as createProfileScreen};
