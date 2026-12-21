import{t,n as w,j as o,D as G,b as se,A as ne,N as ce,k as ie,l as le,S as re,g as U,a as _,P as X,m as ue}from"./index-DRkTan1V.js";import{p as pe,r as x,c as D,s as de,g as me}from"./playerNames-BjUG8QpW.js";import{c as Z}from"./Player-BtvuLmjj.js";import{H as ye}from"./HapticService-D9LgbBet.js";function he(g="Classic"){var F,J;const i=document.createElement("div");i.className="screen-view player-setup-screen active",i.id="screen-player-setup";const S=re.getInstance(),f=S.getPlayerName().trim(),q=f.length>0&&f!=="Jogador 1"&&f!=="Player 1";let E=q?f:t("you");const Y=w(S.getPieceStyle());let d=4;const Q=["WYRM","SCARAB","LEVIATHAN","PHOENIX","ONI","GOLEM"],H=new Set([Y]),T=a=>{const s=H.has(a)&&Q.find(c=>!H.has(c))||a;return H.add(s),s},M=pe(3,[E]),h={[o.BLUE]:{color:o.BLUE,name:E,type:"HUMAN",pieceStyle:Y,customName:q},[o.RED]:{color:o.RED,name:M[0],type:"BOT_NORMAL",pieceStyle:T(G[o.RED])},[o.GREEN]:{color:o.GREEN,name:M[1],type:"BOT_NORMAL",pieceStyle:T(G[o.GREEN])},[o.YELLOW]:{color:o.YELLOW,name:M[2],type:"BOT_NORMAL",pieceStyle:T(G[o.YELLOW])}},$=a=>a===2?[o.BLUE,o.GREEN]:a===3?[o.BLUE,o.RED,o.GREEN]:[o.BLUE,o.RED,o.GREEN,o.YELLOW],I=a=>me(a.pieceStyle).primary,W={[o.RED]:t("colorRed"),[o.GREEN]:t("colorGreen"),[o.YELLOW]:t("colorYellow"),[o.BLUE]:t("colorBlue")},A=g==="Tournament",ee=g!=="Power"&&g!=="Tournament";i.innerHTML=`
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-setup-back" aria-label="${t("back")}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${t("setupTitle")}</h2>
        <span class="screen-subtitle">${t("setupSubtitle",{mode:se(g)})}</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="setup-scroll-container">
      <section class="setup-section">
        <label class="setup-section-title">${t("setupParticipants")}</label>
        <div class="player-count-tabs" id="player-count-tabs">
          <button class="count-tab-btn" data-count="2">${t("setupPlayersCount",{count:2})}</button>
          <button class="count-tab-btn" data-count="3">${t("setupPlayersCount",{count:3})}</button>
          <button class="count-tab-btn active" data-count="4">${t("setupPlayersCount",{count:4})}</button>
        </div>
      </section>

      ${g==="Power"?`<p class="setup-power-terrain-note">${t("setupPowerTerrainHint")}</p>`:""}

      <section class="setup-section">
        <label class="setup-section-title">${t("setupSeatsTitle")}</label>
        <div class="slots-container" id="slots-list"></div>
      </section>
    </main>

    <div class="guardian-choice-backdrop" id="guardian-choice-modal" hidden>
      <section class="guardian-choice-dialog" role="dialog" aria-modal="true" aria-labelledby="guardian-choice-title">
        <header class="guardian-choice-header">
          <div>
            <h3 id="guardian-choice-title">${t("setupSelectGuardian")}</h3>
            <p id="guardian-choice-seat"></p>
          </div>
          <button type="button" class="guardian-choice-close" id="btn-close-guardian-choice" aria-label="${t("close")}">✕</button>
        </header>
        <div class="guardian-choice-grid" id="guardian-choice-grid"></div>
      </section>
    </div>

    <footer class="mode-select-footer">
      <button class="btn-primary" id="btn-start-game">
        <span>${A?t("setupStartTourney"):t("setupStartMatch")}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5 3 19 12 5 21 5 3"/>
        </svg>
      </button>
    </footer>
  `;const v=ne.getInstance(),b=ye.getInstance(),k=ce.getInstance(),j=i.querySelector("#slots-list"),z=i.querySelectorAll(".count-tab-btn"),O=i.querySelector("#btn-start-game"),L=i.querySelector("#guardian-choice-modal"),P=i.querySelector("#guardian-choice-grid"),te=i.querySelector("#guardian-choice-seat"),B=()=>{L.hidden=!0,P.innerHTML=""},ae=a=>{te.textContent=`${W[a.color]} · ${a.name}`,P.innerHTML=X.map(s=>{const c=U(s.id),e=a.pieceStyle===s.id;return`
        <button type="button" class="guardian-choice-option ${e?"selected":""}" data-style-id="${s.id}" aria-pressed="${e}">
          <img src="${_(s.id)}" alt="" />
          <span>${c.name}</span>
          <small>${c.fatalityName}</small>
        </button>
      `}).join(""),L.hidden=!1,P.querySelectorAll(".guardian-choice-option").forEach(s=>{s.addEventListener("click",()=>{a.pieceStyle=w(s.dataset.styleId),a.color===o.BLUE&&a.type==="HUMAN"&&S.savePieceStyle(a.pieceStyle),v.playSfx("button"),b.light(),B(),N()})})},N=()=>{j.innerHTML="",$(d).forEach((s,c)=>{var y;const e=h[s],n=U(e.pieceStyle),u=document.createElement("div");u.className="slot-card slot-card-expanded";const R=A?c===0?`<option value="HUMAN" selected>${t("setupHuman")}</option>`:`
            <option value="BOT_EASY" ${e.type==="BOT_EASY"?"selected":""}>${t("setupBotEasy")}</option>
            <option value="BOT_NORMAL" ${e.type==="BOT_NORMAL"?"selected":""}>${t("setupBotNormal")}</option>
            <option value="BOT_HARD" ${e.type==="BOT_HARD"?"selected":""}>${t("setupBotHard")}</option>
          `:`
            <option value="HUMAN" ${e.type==="HUMAN"?"selected":""}>${t("setupHuman")}</option>
            <option value="BOT_EASY" ${e.type==="BOT_EASY"?"selected":""}>${t("setupBotEasy")}</option>
            <option value="BOT_NORMAL" ${e.type==="BOT_NORMAL"?"selected":""}>${t("setupBotNormal")}</option>
            <option value="BOT_HARD" ${e.type==="BOT_HARD"?"selected":""}>${t("setupBotHard")}</option>
          `;u.innerHTML=`
        <div class="slot-main-row">
          <div class="slot-creature-hero-box" style="--team-color: ${I(e)};" title="${n.name}">
            <img class="slot-creature-hero-img" src="${_(e.pieceStyle)}" alt="${n.name}" />
          </div>
          <div class="slot-details">
            <div class="slot-header-row">
              <span class="slot-color-pip-mini" style="background: ${I(e)};"></span>
              <span class="slot-color-name">${W[e.color]}</span>
            </div>
            <input type="text" class="slot-name-input" value="${e.name}" maxlength="16" aria-label="${t("setupPlayerNameLabel")}" />
            <span class="slot-selected-guardian">${n.name}</span>
            ${ee?`<span class="slot-kill-badge">
              <strong>${n.name}</strong> · ${t("setupKillPrefix")}: <strong>${n.fatalityName}</strong> — ${n.fatalityDesc}
            </span>`:""}
          </div>
          <div class="slot-controls-col">
            <select class="slot-select slot-type-select" aria-label="${t("setupPlayerTypeLabel")}" ${A&&c===0?"disabled":""}>
              ${R}
            </select>
            <button type="button" class="slot-guardian-picker-btn" aria-label="${t("setupSelectGuardian")}: ${n.name}" title="${t("setupSelectGuardian")}">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 14.6 9.4 22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z"/></svg>
            </button>
          </div>
        </div>

        <div class="creature-picker-strip" role="radiogroup" aria-label="${t("setupSelectGuardian")}">
          ${X.map(r=>{const l=U(r.id);return`
              <button
                type="button"
                class="creature-pick-btn ${e.pieceStyle===r.id?"active":""}"
                data-style-id="${r.id}"
                title="${l.name} · ${l.fatalityName}"
              >
                <img class="creature-pick-thumb" src="${_(r.id)}" alt="${l.name}" loading="lazy" />
                <span class="creature-pick-name">${l.name}</span>
              </button>
            `}).join("")}
        </div>
      `,u.querySelector(".slot-name-input").addEventListener("change",r=>{const l=r.target;let p=l.value.trim();e.type==="HUMAN"&&D(p)&&(p=de(p));const V=$(d).map(C=>h[C]),oe=V.find(C=>C.type==="HUMAN")===e;p?(e.name=p,e.customName=!0,l.value=p,oe&&(E=p,S.savePlayerName(p))):(e.customName=!1,e.name="",x(V,E),l.value=e.name)}),u.querySelector(".slot-type-select").addEventListener("change",r=>{e.type=r.target.value,e.type==="HUMAN"&&D(e.name)?(e.name="",e.customName=!1):e.type!=="HUMAN"&&!D(e.name)&&(e.customName=!1);const l=$(d).map(p=>h[p]);x(l,E),v.playSfx("button"),b.light(),N()}),(y=u.querySelector(".slot-guardian-picker-btn"))==null||y.addEventListener("click",()=>{v.playSfx("button"),b.light(),ae(e)}),u.querySelectorAll(".creature-pick-btn").forEach(r=>{r.addEventListener("click",()=>{const l=w(r.getAttribute("data-style-id"));e.pieceStyle=l,c===0&&e.type==="HUMAN"&&S.savePieceStyle(l),v.playSfx("button"),b.light(),N()})}),j.appendChild(u)})};return N(),(F=i.querySelector("#btn-close-guardian-choice"))==null||F.addEventListener("click",B),L.addEventListener("click",a=>{a.target===L&&B()}),i.addEventListener("keydown",a=>{a.key==="Escape"&&!L.hidden&&B()}),z.forEach(a=>{a.addEventListener("click",()=>{v.playSfx("button"),b.light(),z.forEach(c=>c.classList.remove("active")),a.classList.add("active"),d=Number(a.getAttribute("data-count"));const s=$(d).map(c=>h[c]);x(s,E),N()})}),(J=i.querySelector("#btn-setup-back"))==null||J.addEventListener("click",()=>{v.playSfx("button"),b.light(),k.goBack()}),O==null||O.addEventListener("click",()=>{v.playSfx("button"),b.medium();const a=$(d);if(A){const e=a.map((m,K)=>{const y=h[m];return{color:y.color,name:y.name,type:K===0?"HUMAN":y.type==="HUMAN"?"BOT_NORMAL":y.type,pieceStyle:y.pieceStyle}}),n=ie({playerCount:d,seats:e,powersEnabled:!1});S.saveTournamentState(n);const u=le(n),R=n.seats.map(m=>Z(`player-${m.color.toLowerCase()}`,m.name,m.color,m.type,u.piecesPerPlayer,m.pieceStyle,void 0));k.navigate("GAME",{config:u,players:R,forceReload:!0});return}const s=ue(g,d);g==="Power"&&(s.powersEnabled=!1);const c=a.map(e=>{const n=h[e];return Z(`player-${n.color.toLowerCase()}`,n.name,n.color,n.type,s.piecesPerPlayer,n.pieceStyle,void 0)});k.navigate("GAME",{config:s,players:c,forceReload:!0})}),i}export{he as createPlayerSetup};
