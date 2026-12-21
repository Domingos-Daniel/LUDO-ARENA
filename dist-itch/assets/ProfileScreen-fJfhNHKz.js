import{A as U,N as B,t as e,S as M,c as F,d as b,aa as H,a3 as W}from"./index-DRkTan1V.js";import{H as j}from"./HapticService-D9LgbBet.js";function N(a){return a.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function $(a){const r=document.createElement("div");r.className="quick-toast",r.textContent=a,document.body.appendChild(r),setTimeout(()=>r.remove(),2200)}function J(){var E,A;const a=document.createElement("div");a.className="screen-view player-setup-screen active",a.id="screen-profile";const r=U.getInstance(),m=j.getInstance(),w=B.getInstance(),c=M.getInstance();c.syncAchievements();const p=c.getStats(),P=c.getGuardianMastery().records||{},g=c.getPlayerName(),q=g==="Jogador 1"||g==="Player 1"?e("defaultPlayerName"):g,S=N(q),D=q.split(" ").filter(Boolean).slice(0,2).map(s=>s[0].toUpperCase()).join("")||"LA",T=p.gamesPlayed>0?Math.round(p.gamesWon/p.gamesPlayed*100):0;let i="ALL";const L=()=>{const s=a.querySelector("#profile-avatar-wrap"),u=a.querySelector("#profile-equipped-caption"),v=c.getAchievementsState(),l=F(v.equippedBadgeId);if(s){const o=s.querySelector(".profile-equipped-crest");if(o==null||o.remove(),l){const h=b(l.id),d=document.createElement("span");d.className="profile-equipped-crest",d.style.setProperty("--badge-accent",l.accentColor),d.title=h.title,d.setAttribute("aria-label",e("profileEquippedLabel",{title:h.title})),d.innerHTML=l.iconSvg,s.appendChild(d)}}if(u)if(l){const o=b(l.id);u.textContent=e("profileEquippedLabel",{title:o.title}),u.classList.add("has-badge")}else u.textContent=e("profileEquippedNone"),u.classList.remove("has-badge")},y=()=>{const s=a.querySelector("#profile-achievements-section");if(!s)return;const u=c.getAchievementsState(),{evaluated:v}=H(u,p,P),l=v.filter(t=>t.unlocked).length,o=v.length,h=Math.round(l/Math.max(1,o)*100),d=v.filter(t=>i==="UNLOCKED"?t.unlocked:i==="LOCKED"?!t.unlocked:!0),O=i==="UNLOCKED"?e("achievementEmptyUnlocked"):i==="LOCKED"?e("achievementEmptyLocked"):"";s.innerHTML=`
      <div class="achievements-section-header">
        <label class="setup-section-title">${e("profileAchievementsSection")}</label>
        <span class="achievements-counter-pill tabular-nums">${e("profileAchievementsProgress",{unlocked:l,total:o})}</span>
      </div>

      <div class="achievements-summary-card">
        <div class="achievements-summary-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${o}" aria-valuenow="${l}">
          <div class="achievements-summary-fill" style="width: ${h}%;"></div>
        </div>
        <div class="achievements-filter-tabs" role="tablist" aria-label="${e("profileAchievementsSection")}">
          <button type="button" role="tab" class="achievements-tab-btn ${i==="ALL"?"active":""}" data-filter="ALL" aria-selected="${i==="ALL"}">${e("achievementFilterAll")}</button>
          <button type="button" role="tab" class="achievements-tab-btn ${i==="UNLOCKED"?"active":""}" data-filter="UNLOCKED" aria-selected="${i==="UNLOCKED"}">${e("achievementFilterUnlocked")}</button>
          <button type="button" role="tab" class="achievements-tab-btn ${i==="LOCKED"?"active":""}" data-filter="LOCKED" aria-selected="${i==="LOCKED"}">${e("achievementFilterLocked")}</button>
        </div>
      </div>

      ${d.length===0?`<div class="achievements-empty-state" id="achievements-empty-state">${O}</div>`:`
        <div class="achievements-grid" id="achievements-grid">
          ${d.map(t=>{const n=b(t.definition.id),C=W(t.definition.tier),f=t.equipped?"is-unlocked is-equipped":t.unlocked?"is-unlocked":"is-locked",x=t.equipped?e("achievementEquippedBtn"):t.unlocked?e("achievementEquipBtn"):e("achievementLockedBtn");return`
                <article
                  class="achievement-card ${f}"
                  data-achievement-id="${t.definition.id}"
                  style="--badge-accent: ${t.definition.accentColor};"
                >
                  <div class="achievement-card-top">
                    <div class="achievement-emblem-box">
                      ${t.definition.iconSvg}
                    </div>
                    <div class="achievement-card-meta">
                      <span class="achievement-tier-label">${C}</span>
                      <h3 class="achievement-title">${n.title}</h3>
                    </div>
                  </div>
                  <p class="achievement-desc">${n.desc}</p>
                  <div class="achievement-progress-row">
                    <div class="achievement-progress-track">
                      <div class="achievement-progress-fill" style="width: ${t.percent}%;"></div>
                    </div>
                    <span class="achievement-progress-nums tabular-nums">${t.current}/${t.target}</span>
                  </div>
                  <div class="achievement-card-actions">
                    <button
                      type="button"
                      class="achievement-equip-btn ${t.equipped?"is-equipped":""}"
                      data-equip-id="${t.definition.id}"
                      aria-pressed="${t.equipped}"
                      ${t.unlocked?"":"disabled"}
                    >
                      ${x}
                    </button>
                  </div>
                </article>
              `}).join("")}
        </div>
      `}
    `,s.querySelectorAll(".achievements-tab-btn").forEach(t=>{t.addEventListener("click",()=>{const n=t.dataset.filter;!n||n===i||(r.playSfx("button"),m.light(),i=n,y())})}),s.querySelectorAll(".achievement-equip-btn").forEach(t=>{t.addEventListener("click",()=>{const n=t.dataset.equipId;if(!n)return;const f=c.getAchievementsState().equippedBadgeId===n;if(c.equipBadge(f?null:n))if(r.playSfx("button"),m.light(),L(),y(),f)$(e("achievementUnequippedToast"));else{const I=b(n);$(e("achievementEquippedToast",{title:I.title}))}})})};a.innerHTML=`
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
        <div class="profile-avatar-wrap" id="profile-avatar-wrap">
          <div class="avatar-circle" style="width: 72px; height: 72px; font-size: 1.5rem;">
            ${N(D)}
          </div>
        </div>
        <h2 class="screen-title" id="profile-hero-name" style="margin-top: 10px;">${S}</h2>
        <p class="profile-equipped-caption" id="profile-equipped-caption"></p>
        <div class="meta-inline" style="margin-top: 4px;">
          <span class="tabular-nums">${e("profileWinRate",{pct:T})}</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span class="tabular-nums">${e("profilePiecesFinished",{count:p.piecesFinished})}</span>
        </div>
      </div>

      <section class="setup-section" style="margin-top: 12px;">
        <label class="setup-section-title" for="profile-name-input">${e("profileTableName")}</label>
        <div class="slot-card slot-toggle-row">
          <input
            type="text"
            id="profile-name-input"
            class="slot-name-input"
            value="${S}"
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
            <span class="stat-num tabular-nums">${p.gamesPlayed}</span>
            <span class="stat-lbl">${e("profileMatches")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${p.gamesWon}</span>
            <span class="stat-lbl">${e("profileWins")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${p.captures}</span>
            <span class="stat-lbl">${e("profileCaptures")}</span>
          </div>
        </div>
      </section>

      <section class="setup-section profile-achievements-section" id="profile-achievements-section"></section>
    </main>
  `,L(),y(),(E=a.querySelector("#btn-profile-back"))==null||E.addEventListener("click",()=>{r.playSfx("button"),m.light(),w.goBack()});const K=a.querySelector("#profile-name-input"),k=a.querySelector("#profile-hero-name");return(A=a.querySelector("#btn-save-profile-name"))==null||A.addEventListener("click",()=>{r.playSfx("button"),m.light(),c.savePlayerName(K.value);const s=c.getPlayerName();k&&(k.textContent=s==="Jogador 1"||s==="Player 1"?e("defaultPlayerName"):s),$(e("profileSavedToast"))}),a}export{J as createProfileScreen};
