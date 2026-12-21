const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./FatalityPreviewCanvas-CE_DQJrN.js","./index-dpfubRgw.js","./index-BHk1Igg6.css","./GuardianShowcaseCanvas-UiSGOT47.js"])))=>i.map(i=>d[i]);
import{A as ve,N as be,t as e,n as ie,g as k,a as ne,b as x,f as ye,S as ge,c as le,P as v,d as re,_ as oe,e as he}from"./index-dpfubRgw.js";import{H as fe}from"./HapticService-DqO1338L.js";import{c as Se}from"./GuardianShowcaseCanvas-UiSGOT47.js";const ce=`
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
  </svg>
`,de=`
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
    <line x1="3" y1="3" x2="21" y2="21"/>
  </svg>
`;function Le(){var F,D,V,U,z,K,Q,Y,Z,J,W,X,ee,ae,te,se;const t=document.createElement("div");t.className="screen-view menu-screen menu-realms-screen active",t.id="screen-main-menu";const h=ge.getInstance(),s=ve.getInstance(),l=fe.getInstance(),p=be.getInstance(),L=h.getPlayerName(),T=L==="Jogador 1"||L==="Player 1"?e("defaultPlayerName"):L,A=h.getStats();let r=ie(h.getPieceStyle()),b="Classic";const d=h.getSavedMatch(),f=d?d.players.find(a=>a.type==="HUMAN")||d.players[0]:null,E=f?k(f.pieceStyle):null,ue=d&&f&&E?`
    <div class="modal-backdrop open" id="resume-match-modal" role="dialog" aria-modal="true" aria-labelledby="resume-modal-title">
      <div class="modal-card resume-match-card">
        <button type="button" class="resume-close-btn" id="btn-close-resume-modal" aria-label="${e("close")}" title="${e("close")}">×</button>
        <div class="resume-match-header">
          <div class="resume-guardian-avatar">
            <img src="${ne(f.pieceStyle)}" alt="${E.name}" />
          </div>
          <div class="resume-match-head-copy">
            <h3 class="modal-title" id="resume-modal-title">${e("resumeTitle")}</h3>
            <span class="resume-mode-tag">${x(d.config.mode)} · ${E.name}</span>
          </div>
        </div>
        <p class="modal-desc resume-modal-desc">${e("resumeDesc")}</p>
        <div class="resume-stats-strip tabular-nums">
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${d.currentTurn}</span>
            <span class="resume-stat-lbl">${e("resumeTurnLabel")}</span>
          </div>
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${ye(d.elapsedMs)}</span>
            <span class="resume-stat-lbl">${e("resumeTimeLabel")}</span>
          </div>
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${f.stats.piecesCaptured}</span>
            <span class="resume-stat-lbl">${e("resumeKillsLabel")}</span>
          </div>
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${f.stats.piecesLost??0}</span>
            <span class="resume-stat-lbl">${e("resumeDeathsLabel")}</span>
          </div>
        </div>
        <div class="modal-actions resume-modal-actions">
          <button type="button" class="btn-primary" id="btn-resume-saved-match">${e("resumeBtn")}</button>
          <button type="button" class="btn-secondary" id="btn-discard-saved-match">${e("resumeDiscardBtn")}</button>
        </div>
      </div>
    </div>
  `:"",pe=T.split(" ").filter(Boolean).slice(0,2).map(a=>a[0].toUpperCase()).join("")||"LA",H=(a=re(r))=>{const i=le(a.id),c=k(a.id);return`
      <div class="guardian-plaque" style="--guardian-accent: ${i.corPrimaria};">
        <span class="guardian-plaque-title">${e("menuGuardianCurrent")} · ${c.rarity}</span>
      </div>

      <div class="guardian-pedestal-stage" style="--guardian-accent: ${i.corPrimaria};">
        <div class="guardian-aura" aria-hidden="true"></div>
        <div class="guardian-canvas-slot" id="guardian-showcase-slot" title="${e("menuTapToAnimate")}"></div>
        <div class="guardian-rune-ring" aria-hidden="true"></div>
      </div>

      <div class="guardian-roster-card" style="--guardian-accent: ${i.corPrimaria};">
        <div class="guardian-carousel-row">
          <button class="guardian-arrow-btn" id="btn-guardian-prev" aria-label="${e("menuPrevGuardian")}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>

          <div class="guardian-mini-strip" role="radiogroup" aria-label="${e("menuChooseGuardian")}">
            ${v.map(n=>{const o=k(n.id);return`
                <button
                  type="button"
                  class="guardian-mini-tile ${n.id===r?"active":""}"
                  data-guardian-id="${n.id}"
                  title="${o.name} · ${o.fatalityName}"
                >
                  <img src="${ne(n.id)}" alt="${o.name}" referrerPolicy="no-referrer" />
                </button>
              `}).join("")}
          </div>

          <button class="guardian-arrow-btn" id="btn-guardian-next" aria-label="${e("menuNextGuardian")}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>

        <div class="guardian-caption-box">
          <h3 class="guardian-active-name" id="menu-guardian-name">${c.name}</h3>
          <p class="guardian-active-sub" id="menu-guardian-sub">${c.subtitle} · Fatality: <strong>${c.fatalityName}</strong></p>
          <button type="button" class="guardian-preview-btn" id="btn-preview-fatality">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
            <span>${e("menuPreviewFatality")}</span>
          </button>
        </div>
      </div>
    `},C=s.isMusicMuted(),me=[{id:"Classic",title:e("modeClassicTitle"),mark:"✦",accent:"#f5c451"},{id:"Quick",title:e("modeQuickTitle"),mark:"➤",accent:"#49d6ba"},{id:"Power",title:e("modePowerTitle"),mark:"✧",accent:"#c18cff"}];t.innerHTML=`
    <div class="realms-menu-shell">
      <header class="realms-menu-topbar">
        <button class="realms-profile-plate" id="user-badge" aria-label="${e("menuProfileAria")}">
          <div class="avatar-circle">${pe}</div>
          <div class="user-info">
            <span class="user-name">${T}</span>
            <span class="user-level tabular-nums">${A.gamesWon} ${e("winsShort")} · ${A.gamesPlayed} ${e("matchesShort")}</span>
          </div>
        </button>

        <div class="realms-topbar-actions">
          <button
            class="btn-icon ${C?"":"is-music-on"}"
            id="btn-toggle-music-menu"
            aria-label="${C?e("menuMusicOffAria"):e("menuMusicOnAria")}"
            title="${e("menuMusicTitle")}"
          >
            ${C?de:ce}
          </button>
          <button class="btn-icon" id="nav-profile" aria-label="${e("menuProfileAria")}">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="8" r="5"/>
              <path d="M20 21a8 8 0 0 0-16 0"/>
            </svg>
          </button>
          <button class="btn-icon" id="btn-quick-settings" aria-label="${e("menuSettingsAria")}">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          </button>
          <button class="btn-icon menu-help-trigger" id="btn-menu-help" aria-label="${e("menuHelpAria")}" title="${e("menuHelpAria")}">?</button>
        </div>
      </header>

      <div class="realms-mobile-brand" aria-hidden="true">
        <span class="realms-mobile-title">LUDO</span>
        <span class="realms-mobile-sub">EXOTIC REALMS</span>
      </div>

      <div class="realms-menu-stage">
        <aside class="realms-nav-panel">
          <div class="realms-crest-lockup">
            <svg class="realms-crest-wings" viewBox="0 0 180 42" fill="none" aria-hidden="true">
              <path d="M90 6L98 18L90 32L82 18L90 6Z" fill="#c084fc" stroke="#fde68a" stroke-width="1.6"/>
              <path d="M74 18C52 12 30 6 10 10C24 18 36 22 52 24C36 25 22 24 12 28C30 31 54 29 74 24" stroke="#eab308" stroke-width="2" stroke-linecap="round"/>
              <path d="M106 18C128 12 150 6 170 10C156 18 144 22 128 24C144 25 158 24 168 28C150 31 126 29 106 24" stroke="#eab308" stroke-width="2" stroke-linecap="round"/>
            </svg>
            <h1 class="realms-main-title">Ludo</h1>
            <p class="realms-sub-title">Exotic Realms</p>
            <span class="realms-tagline">${e("menuTagline")}</span>
          </div>

          <section class="realms-mode-picker" aria-label="${e("modesTitle")}">
            <h2 class="realms-mode-picker-title">${e("modesTitle")}</h2>
            <div class="realms-mode-options" role="group" aria-label="${e("modesTitle")}">
              ${me.map(a=>`
                <button type="button" class="realms-mode-option ${a.id===b?"selected":""} ${a.id==="Power"?"is-featured":""}"
                  style="--mode-accent: ${a.accent};"
                  data-mode-id="${a.id}" aria-pressed="${a.id===b}">
                  <span class="realms-mode-mark" aria-hidden="true">${a.mark}</span>
                  <span>${a.title}</span>
                  ${a.id==="Power"?`<span class="realms-mode-featured-badge">${e("modeFeaturedBadge")}</span>`:""}
                </button>
              `).join("")}
            </div>
          </section>

          <div class="realms-nav-buttons">
            <button class="btn-primary realms-play-cta" id="btn-play" aria-label="${e("menuPlay")}">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              <span>${e("menuPlay")}</span>
              <span class="realms-play-mode-label">${x(b)}</span>
            </button>

            <button class="realms-rail-btn" id="btn-modes" aria-label="${e("menuModes")}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect width="7" height="7" x="3" y="3" rx="1"/>
                <rect width="7" height="7" x="14" y="3" rx="1"/>
                <rect width="7" height="7" x="14" y="14" rx="1"/>
                <rect width="7" height="7" x="3" y="14" rx="1"/>
              </svg>
              <span>${e("menuModes")}</span>
            </button>

            ${d?`<button class="resume-saved-shortcut" id="btn-open-resume" type="button">↻ <span>${e("resumeReopenBtn")}</span></button>`:""}

            <button class="realms-rail-btn" id="btn-classic-quick" aria-label="${e("menuGuardians")}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              <span>${e("menuGuardians")}</span>
            </button>

            <button class="realms-rail-btn" id="btn-menu-profile" aria-label="${e("menuProfile")}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                <path d="M4 22h16"/>
                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
              </svg>
              <span>${e("menuProfile")}</span>
            </button>

            <button class="realms-rail-btn" id="nav-settings" aria-label="${e("menuSettingsAria")}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="4" y1="21" x2="4" y2="14"/>
                <line x1="4" y1="10" x2="4" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="12"/>
                <line x1="12" y1="8" x2="12" y2="3"/>
                <line x1="20" y1="21" x2="20" y2="16"/>
                <line x1="20" y1="12" x2="20" y2="3"/>
                <line x1="1" y1="14" x2="7" y2="14"/>
                <line x1="9" y1="8" x2="15" y2="8"/>
                <line x1="17" y1="16" x2="23" y2="16"/>
              </svg>
              <span>${e("menuSettings")}</span>
            </button>
          </div>
        </aside>

        <section class="realms-guardian-showcase" id="guardian-showcase-mount">
          ${H()}
        </section>
      </div>
    </div>

    <div class="modal-backdrop" id="menu-help-modal" role="dialog" aria-modal="true" aria-labelledby="menu-help-title">
      <div class="modal-card menu-help-card">
        <span class="fatality-banner-tag">LUDO ARENA</span>
        <h3 class="modal-title" id="menu-help-title">${e("menuHelpTitle")}</h3>
        <div class="menu-help-list">
          <p>${e("menuHelpClassic")}</p>
          <p>${e("menuHelpQuick")}</p>
          <p>${e("menuHelpPower")}</p>
          <p>${e("menuHelpDice")}</p>
          <p>${e("menuHelpKills")}</p>
          <p>${e("menuHelpSafety")}</p>
        </div>
        <div class="modal-actions"><button type="button" class="btn-primary" id="btn-close-menu-help">${e("close")}</button></div>
      </div>
    </div>

    <div class="modal-backdrop" id="fatality-preview-modal">
      <div class="modal-card fatality-preview-card" id="fatality-preview-card">
        <span class="fatality-banner-tag">${e("fatalityRevealTitle")}</span>
        <h3 class="modal-title" id="preview-guardian-title"></h3>
        <p class="fatality-preview-move" id="preview-fatality-name"></p>
        <div class="fatality-preview-stage" id="fatality-preview-stage"></div>
        <span class="fatality-preview-step" id="preview-fatality-step"></span>
        <p class="modal-desc" id="preview-fatality-desc"></p>
        <div class="modal-actions">
          <button type="button" class="btn-primary" id="btn-replay-fatality-preview">${e("menuReplayFatality")}</button>
          <button type="button" class="btn-secondary" id="btn-close-fatality-preview">${e("close")}</button>
        </div>
      </div>
    </div>
    ${ue}
  `;const y=t.querySelector("#guardian-showcase-mount"),S=t.querySelector("#btn-toggle-music-menu"),w=t.querySelector("#fatality-preview-modal"),$=t.querySelector("#menu-help-modal");(F=t.querySelector("#btn-menu-help"))==null||F.addEventListener("click",()=>{s.playSfx("button"),$==null||$.classList.add("open")}),(D=t.querySelector("#btn-close-menu-help"))==null||D.addEventListener("click",()=>{s.playSfx("button"),$==null||$.classList.remove("open")});const M=t.querySelector("#fatality-preview-card"),I=t.querySelector("#preview-guardian-title"),_=t.querySelector("#preview-fatality-name"),G=t.querySelector("#fatality-preview-stage"),N=t.querySelector("#preview-fatality-step"),B=t.querySelector("#preview-fatality-desc");let u=null;const O=()=>{const a=y.querySelector("#guardian-showcase-slot");a&&(u?u.setGuardian(r):u=Se(r),a.innerHTML="",a.appendChild(u.canvas))};let g=null;const R=async()=>{const a=le(r),i=k(r);if(M==null||M.style.setProperty("--guardian-accent",a.corPrimaria),I&&(I.textContent=`${i.name} · ${i.rarity}`),_&&(_.textContent=i.fatalityName),B&&(B.textContent=i.fatalityDesc),u==null||u.setPaused(!0),s.playSfx(a.sfxKey),l.medium(),!g){const{createFatalityPreviewCanvas:c}=await oe(async()=>{const{createFatalityPreviewCanvas:n}=await import("./FatalityPreviewCanvas-CE_DQJrN.js").then(o=>o.a);return{createFatalityPreviewCanvas:n}},__vite__mapDeps([0,1,2,3]),import.meta.url);if(!t.isConnected||!G)return;g=c(n=>{N&&(N.textContent=n)}),G.appendChild(g.canvas)}g.play(r)};(V=t.querySelector("#btn-replay-fatality-preview"))==null||V.addEventListener("click",()=>{R()}),(U=t.querySelector("#btn-close-fatality-preview"))==null||U.addEventListener("click",()=>{s.playSfx("button"),g==null||g.stop(),u==null||u.setPaused(!1),w==null||w.classList.remove("open")}),S==null||S.addEventListener("click",()=>{l.light();const a=s.toggleMusic();S.innerHTML=a?ce:de,S.classList.toggle("is-music-on",a),S.setAttribute("aria-label",a?e("menuMusicOnAria"):e("menuMusicOffAria")),a&&s.playSfx("button")});const P=a=>{r=ie(a),h.savePieceStyle(r),y&&(y.innerHTML=H(re(r)),j(),O())},j=()=>{var a,i,c;y.querySelectorAll(".guardian-mini-tile").forEach(n=>{n.addEventListener("click",()=>{const o=n.getAttribute("data-guardian-id");s.playSfx("button"),l.light(),P(o)})}),(a=y.querySelector("#btn-guardian-prev"))==null||a.addEventListener("click",()=>{const n=v.findIndex(q=>q.id===r),o=v[(n-1+v.length)%v.length];s.playSfx("button"),l.light(),P(o.id)}),(i=y.querySelector("#btn-guardian-next"))==null||i.addEventListener("click",()=>{const n=v.findIndex(q=>q.id===r),o=v[(n+1)%v.length];s.playSfx("button"),l.light(),P(o.id)}),(c=y.querySelector("#btn-preview-fatality"))==null||c.addEventListener("click",()=>{w==null||w.classList.add("open"),R()})};j(),O(),(typeof window<"u"&&"requestIdleCallback"in window?a=>window.requestIdleCallback(a,{timeout:1400}):a=>window.setTimeout(a,900))(()=>{if(!t.isConnected)return;const a=he(r);oe(()=>import("./FatalityPreviewCanvas-CE_DQJrN.js").then(i=>i.a),__vite__mapDeps([0,1,2,3]),import.meta.url).then(i=>i.preloadFatalityAssets(r,[a])).catch(()=>{})});const m=t.querySelector("#resume-match-modal");if(m&&d){const a=()=>m.classList.remove("open");(z=t.querySelector("#btn-close-resume-modal"))==null||z.addEventListener("click",()=>{s.playSfx("button"),l.light(),a()}),(K=t.querySelector("#btn-open-resume"))==null||K.addEventListener("click",()=>{s.playSfx("button"),l.light(),m.classList.add("open")}),m.addEventListener("click",i=>{i.target===m&&a()}),(Q=t.querySelector("#btn-resume-saved-match"))==null||Q.addEventListener("click",()=>{s.playSfx("button"),l.medium(),m.classList.remove("open"),p.navigate("GAME",{resumeSnapshot:d})}),(Y=t.querySelector("#btn-discard-saved-match"))==null||Y.addEventListener("click",()=>{s.playSfx("button"),l.light(),h.clearSavedMatch(),m.classList.remove("open"),window.setTimeout(()=>m.remove(),220)})}return t.querySelectorAll(".realms-mode-option").forEach(a=>{a.addEventListener("click",()=>{var c;b=a.dataset.modeId,t.querySelectorAll(".realms-mode-option").forEach(n=>{const o=n===a;n.classList.toggle("selected",o),n.setAttribute("aria-pressed",String(o))});const i=t.querySelector(".realms-play-mode-label");i&&(i.textContent=x(b)),(c=t.querySelector("#btn-play"))==null||c.setAttribute("aria-label",`${e("menuPlay")} · ${x(b)}`),s.playSfx("button"),l.light()})}),(Z=t.querySelector("#btn-play"))==null||Z.addEventListener("click",()=>{s.playSfx("button"),l.medium(),p.navigate("PLAYER_SETUP",{mode:b})}),(J=t.querySelector("#btn-classic-quick"))==null||J.addEventListener("click",()=>{s.playSfx("button"),l.light(),p.navigate("PLAYER_SETUP",{mode:"Classic"})}),(W=t.querySelector("#btn-modes"))==null||W.addEventListener("click",()=>{s.playSfx("button"),l.light(),p.navigate("MODE_SELECT")}),(X=t.querySelector("#user-badge"))==null||X.addEventListener("click",()=>{s.playSfx("button"),l.light(),p.navigate("PROFILE")}),(ee=t.querySelector("#nav-profile"))==null||ee.addEventListener("click",()=>{s.playSfx("button"),l.light(),p.navigate("PROFILE")}),(ae=t.querySelector("#btn-menu-profile"))==null||ae.addEventListener("click",()=>{s.playSfx("button"),l.light(),p.navigate("PROFILE")}),(te=t.querySelector("#btn-quick-settings"))==null||te.addEventListener("click",()=>{s.playSfx("button"),l.light(),p.navigate("SETTINGS")}),(se=t.querySelector("#nav-settings"))==null||se.addEventListener("click",()=>{s.playSfx("button"),l.light(),p.navigate("SETTINGS")}),t}export{Le as createMainMenu};
