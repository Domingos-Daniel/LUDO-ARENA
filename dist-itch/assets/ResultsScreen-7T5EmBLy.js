import{c as ce}from"./Player-BtvuLmjj.js";import{A as le,N as oe,a0 as ue,a1 as de,c as me,a2 as pe,t as s,d as he,a3 as ve,g as z,Y as ge,a as V,f as ye,a4 as be,a5 as fe,k as $e,S as Se,l as Me,E as Ae}from"./index-DRkTan1V.js";import{H as Te}from"./HapticService-D9LgbBet.js";import{R as Ce}from"./RandomService-CZ9HQ4Sc.js";const ke=`
  <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm0 2h14v2H5v-2z"/>
  </svg>
`;function Ie(i){var F,B,O,q,G,W,U,_;const o=document.createElement("div");o.className="screen-view results-screen active",o.id="screen-results";const g=le.getInstance(),y=Te.getInstance(),M=oe.getInstance(),m=Se.getInstance(),E=Array.isArray(i==null?void 0:i.allPlayers)?i.allPlayers.filter(e=>!!e):[],R=Array.isArray(i==null?void 0:i.rankings)?i.rankings.filter(e=>!!e):[],f=[...E.length>0?E:R].sort((e,n)=>{var l,a;if(e.rank&&n.rank)return e.rank-n.rank;if(e.rank)return-1;if(n.rank)return 1;const r=(e.pieces||[]).reduce((v,d)=>v+((d==null?void 0:d.progress)||0),0),c=(n.pieces||[]).reduce((v,d)=>v+((d==null?void 0:d.progress)||0),0);return c!==r?c-r:(((l=n.stats)==null?void 0:l.piecesCaptured)||0)-(((a=e.stats)==null?void 0:a.piecesCaptured)||0)}),p=(i==null?void 0:i.winner)||R[0]||f[0],j=p?p.type==="HUMAN":!1,Y=(i==null?void 0:i.totalTurns)??0,u=f.find(e=>e.type==="HUMAN")||f[0],Q=((F=u==null?void 0:u.stats)==null?void 0:F.piecesCaptured)??((B=p==null?void 0:p.stats)==null?void 0:B.piecesCaptured)??0,J=((O=u==null?void 0:u.stats)==null?void 0:O.piecesLost)??0,K=typeof(i==null?void 0:i.elapsedMs)=="number"?i.elapsedMs:0,X=Array.isArray(i==null?void 0:i.diceRolls)&&i.diceRolls.length===6?i.diceRolls:[0,0,0,0,0,f.reduce((e,n)=>{var r;return e+(((r=n.stats)==null?void 0:r.sixesRolled)??0)},0)],b=ue(X),Z=m.getGuardianMastery().records||{},w=Object.entries(Z).filter(([,e])=>e&&e.gamesPlayed>0).sort((e,n)=>{const r=e[1].wins/Math.max(1,e[1].gamesPlayed),c=n[1].wins/Math.max(1,n[1].gamesPlayed);return c!==r?c-r:n[1].gamesPlayed-e[1].gamesPlayed});let t=((q=i==null?void 0:i.config)==null?void 0:q.mode)==="Tournament"?m.getTournamentState():null;const P=new Set(Array.isArray(i==null?void 0:i.unlockedAchievements)?i.unlockedAchievements:[]);t&&t.status==="IN_PROGRESS"&&(t=de(t,f,u==null?void 0:u.id).nextState,m.saveTournamentState(t),t.status==="CHAMPION"&&m.recordTournamentChampionAchievement().forEach(r=>P.add(r.id)));const L=Array.from(P).map(e=>me(e)).filter(e=>!!e),$=!!t,ee=(t==null?void 0:t.lastHumanRank)??Math.max(1,f.findIndex(e=>e.id===(u==null?void 0:u.id))+1),I=(t==null?void 0:t.lastStepsMissingToThrone)??0,N=(t==null?void 0:t.status)==="CHAMPION",k=(t==null?void 0:t.status)==="ADVANCE_READY",D=(t==null?void 0:t.status)==="REPESCAGEM_OFFERED",se=(t?pe(t.stage):null)==="FINAL"?s("tourneyStageFinal"):s("tourneyStageSemi"),x=(t==null?void 0:t.stage)==="FINAL"?2:(t==null?void 0:t.stage)==="SEMIFINAL"?1:0,te=$?N?s("tourneyChampionTitle"):k?s("resultsVictoryTitle"):s("resultsGameOverTitle"):j?s("resultsVictoryTitle"):s("resultsGameOverTitle"),ne=$?N?s("tourneyChampionSub"):k?s("tourneyQualifiedSub"):s("tourneyEliminatedSub"):p!=null&&p.name?s("resultsWinnerSub",{name:p.name}):s("resultsFallbackSub"),ae=$?`
      <div class="tourney-results-stepper">
        <span class="tourney-step ${x===0?"active":"done"}">${s("tourneyStep1Short")}</span>
        <span class="tourney-step-dot" aria-hidden="true">·</span>
        <span class="tourney-step ${x===1?"active":x>1?"done":""}">${s("tourneyStep2Short")}</span>
        <span class="tourney-step-dot" aria-hidden="true">·</span>
        <span class="tourney-step ${x===2?"active":""}">${s("tourneyStep3Short")}</span>
      </div>
      ${ee>1&&I>0?`<div class="tourney-missing-pill" id="tourney-missing-pill">${s("tourneyMissingSteps",{steps:I})}</div>`:""}
    `:"",ie=$&&D?`
      <div class="tourney-second-chance-card" id="tourney-second-chance-box">
        <h3 class="tourney-sc-title">${s("tourneySecondChanceTitle")}</h3>
        <p class="tourney-sc-desc">${s("tourneySecondChanceDesc")}</p>
        <div class="tourney-duel-readout" id="tourney-duel-readout" hidden></div>
        <div class="tourney-sc-actions" id="tourney-sc-actions">
          <button type="button" class="btn-primary" id="btn-second-chance-roll">
            <span>${s("tourneySecondChanceRollBtn")}</span>
          </button>
          <button type="button" class="btn-secondary" id="btn-second-chance-exit">
            <span>${s("tourneySecondChanceExitBtn")}</span>
          </button>
        </div>
      </div>
    `:"",re=L.length>0?`
      <div class="results-achievements-card" id="results-achievements-card" role="region" aria-label="${s("resultsAchievementsTitle")}">
        <div class="results-achievements-head">
          <h3 class="ranking-title">${s("resultsAchievementsTitle")}</h3>
          <button type="button" class="results-achievements-link" id="btn-results-profile">${s("resultsViewProfileBtn")}</button>
        </div>
        <div class="results-achievements-list">
          ${L.map(e=>{const n=he(e.id);return`
                <div class="results-achievement-chip" style="--badge-accent: ${e.accentColor};">
                  <span class="results-achievement-icon">${e.iconSvg}</span>
                  <div class="results-achievement-copy">
                    <span class="results-achievement-tier">${ve(e.tier)}</span>
                    <strong class="results-achievement-name">${n.title}</strong>
                    <span class="results-achievement-desc">${n.desc}</span>
                  </div>
                </div>
              `}).join("")}
        </div>
      </div>
    `:"";o.innerHTML=`
    <canvas class="results-confetti-canvas" id="results-confetti-canvas" aria-hidden="true"></canvas>
    <div class="results-inner">
      <header class="results-header">
        <div class="trophy-badge">
          ${ke}
        </div>
        ${ae}
        <h1 class="results-headline">${te}</h1>
        <p class="results-sub">${ne}</p>
      </header>

      <main class="results-body">
        ${ie}
        ${re}

        <div class="ranking-card">
          <h3 class="ranking-title">${s("resultsStandings")}</h3>
          <div class="ranking-list" id="ranking-list">
            ${f.map((e,n)=>{var a,v,d;const r=p?e.id===p.id:n===0,c=((a=e.pieces)==null?void 0:a.length)||4,l=z(e.pieceStyle);return`
                  <div class="ranking-item ${r?"winner":""}">
                    <div class="ranking-pos tabular-nums">${ge(n+1)}</div>
                    <div class="ranking-avatar" style="border-color: var(--${e.color.toLowerCase()}-player);">
                      <img src="${V(e.pieceStyle)}" alt="${l.name}" />
                    </div>
                    <div class="ranking-name-group">
                      <span class="ranking-player-name">${e.name}</span>
                      <span class="ranking-player-type">${e.type==="HUMAN"?s("resultsHumanLabel"):s("resultsBotLabel")} · ${s("resultsCapturesInline",{count:((v=e.stats)==null?void 0:v.piecesCaptured)??0})}</span>
                    </div>
                    <div class="ranking-stats-mini tabular-nums">
                      <span>${s("resultsPiecesInline",{done:((d=e.stats)==null?void 0:d.piecesFinished)??0,total:c})}</span>
                    </div>
                  </div>
                `}).join("")}
          </div>
        </div>

        <div class="match-stats-grid">
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${ye(K)}</span>
            <span class="stat-lbl">${s("resultsTime")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${Y}</span>
            <span class="stat-lbl">${s("resultsTurns")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums stat-num-kills">${Q}</span>
            <span class="stat-lbl">${s("resultsCaptures")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums stat-num-deaths">${J}</span>
            <span class="stat-lbl">${s("resultsDeaths")}</span>
          </div>
        </div>

        <section class="results-detail-card" aria-label="${s("resultsDiceTitle")}">
          <div class="results-detail-header">
            <h3 class="ranking-title">${s("resultsDiceTitle")}</h3>
            <div class="dice-summary-pills tabular-nums">
              <span>${s("resultsTotalRolls",{count:b.total})}</span>
              <span>${s("resultsAvgRoll",{avg:b.average.toFixed(1)})}</span>
              <span>${s("resultsSixesLabel",{count:b.sixes})}</span>
            </div>
          </div>
          <div class="dice-hist-grid" role="img" aria-label="${s("resultsDiceTitle")}">
            ${b.counts.map((e,n)=>{const r=n+1,c=b.total>0?Math.round(e/b.total*100):0,l=b.total>0?Math.max(8,Math.round(e/b.maxCount*100)):6;return`
                  <div class="dice-hist-col ${r===6?"is-six":""}">
                    <span class="dice-hist-count tabular-nums">${e}</span>
                    <div class="dice-hist-track">
                      <div class="dice-hist-bar" style="height: ${l}%;"></div>
                    </div>
                    <span class="dice-hist-face tabular-nums">${r}</span>
                    <span class="dice-hist-pct tabular-nums">${c}%</span>
                  </div>
                `}).join("")}
          </div>
        </section>

        <section class="results-detail-card" aria-label="${s("resultsGuardianTitle")}">
          <h3 class="ranking-title">${s("resultsGuardianTitle")}</h3>
          ${w.length===0?`<p class="guardian-mastery-empty">${s("resultsGuardianEmpty")}</p>`:`
            <div class="guardian-mastery-list">
              ${w.map(([e,n])=>{const r=Math.round(n.wins/Math.max(1,n.gamesPlayed)*100),c=z(e);return`
                    <div class="guardian-mastery-row ${(u==null?void 0:u.pieceStyle)===e?"is-current":""}">
                      <img class="guardian-mastery-icon" src="${V(e)}" alt="${c.name}" />
                      <div class="guardian-mastery-meta">
                        <div class="guardian-mastery-top">
                          <span class="guardian-mastery-name">${c.name}</span>
                          <span class="guardian-mastery-pct tabular-nums">${s("resultsWinRate",{pct:r})}</span>
                        </div>
                        <div class="guardian-mastery-bar-track">
                          <div class="guardian-mastery-bar-fill" style="width: ${r}%;"></div>
                        </div>
                        <span class="guardian-mastery-sub tabular-nums">${s("resultsRecordInline",{wins:n.wins,matches:n.gamesPlayed})} · ${s("resultsCapturesShort",{count:n.captures})}</span>
                      </div>
                    </div>
                  `}).join("")}
            </div>
          `}
        </section>
      </main>

      <footer class="results-footer">
        ${$?`
          <button class="btn-primary" id="btn-tourney-advance" ${k?"":"hidden"}>
            <span id="btn-tourney-advance-label">${s("tourneyAdvanceBtn",{stage:se})}</span>
          </button>
          <button class="btn-primary" id="btn-results-rematch" ${k||D?"hidden":""}>
            <span>${s("tourneyRematchBtn")}</span>
          </button>
        `:`
          <button class="btn-primary" id="btn-results-rematch">
            <span>${s("resultsPlayAgain")}</span>
          </button>
        `}
        <button class="btn-secondary" id="btn-results-menu" style="width: 100%;">
          <span>${s("resultsMainMenu")}</span>
        </button>
      </footer>
    </div>
  `;const h=o.querySelector("#results-confetti-canvas");let A=0;const S=()=>{A&&(cancelAnimationFrame(A),A=0)};if(h){const e=h.getContext("2d"),n=()=>{h.width=o.clientWidth||window.innerWidth,h.height=o.clientHeight||window.innerHeight};setTimeout(n,40);const r=["#f4da7e","#d4af37","#e63946","#22c55e","#3b82f6","#fbf7ee"],c=Array.from({length:85},()=>({x:Math.random()*(window.innerWidth||800),y:-Math.random()*500,w:6+Math.random()*6,h:10+Math.random()*9,vy:1.6+Math.random()*2.5,vx:(Math.random()-.5)*1.4,rot:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.14,flip:Math.random()*Math.PI*2,vFlip:.08+Math.random()*.1,color:r[Math.floor(Math.random()*r.length)]})),l=()=>{if(!e||!document.body.contains(o)){S();return}h.width!==o.clientWidth&&o.clientWidth>0&&n(),e.clearRect(0,0,h.width,h.height),c.forEach(a=>{a.x+=a.vx+Math.sin(a.flip)*.6,a.y+=a.vy,a.rot+=a.vRot,a.flip+=a.vFlip,a.y>h.height+24&&(a.y=-20,a.x=Math.random()*h.width),e.save(),e.translate(a.x,a.y),e.rotate(a.rot),e.scale(1,Math.cos(a.flip)),e.fillStyle=a.color,e.fillRect(-a.w/2,-a.h/2,a.w,a.h),e.restore()}),A=requestAnimationFrame(l)};A=requestAnimationFrame(l)}setTimeout(()=>{g.playSfx("confettiPop"),y.success()},150);const H=e=>{const n=Me(e),r=m.getPowerHand(),c=e.seats.map((l,a)=>ce(`player-${l.color.toLowerCase()}`,l.name,l.color,l.type,n.piecesPerPlayer,l.pieceStyle,l.type==="HUMAN"?r:Ae(a)));S(),M.navigate("GAME",{config:n,players:c,forceReload:!0})},T=o.querySelector("#btn-tourney-advance"),C=o.querySelector("#btn-results-rematch");return(G=o.querySelector("#btn-second-chance-roll"))==null||G.addEventListener("click",()=>{if(!t)return;y.medium();const e=Ce.getInstance(),n=e.rollDie(),r=e.rollDie(),{won:c,nextState:l}=be(t,n,r);t=l,m.saveTournamentState(l);const a=o.querySelector("#tourney-duel-readout"),v=o.querySelector("#tourney-sc-actions");if(v&&(v.hidden=!0),a&&(a.hidden=!1,a.className=`tourney-duel-readout ${c?"won":"lost"}`,a.innerHTML=`
        <strong>${s("tourneyDiceCompare",{you:n,bot:r})}</strong>
        <span>${c?s("tourneySecondChanceWin"):s("tourneySecondChanceLoss")}</span>
      `),c){g.playSfx("victory"),y.success();const d=o.querySelector("#btn-tourney-advance-label");d&&(d.textContent=s("tourneyAdvanceBtn",{stage:s("tourneyStageSemi")})),T&&(T.hidden=!1)}else g.playSfx("button"),C&&(C.hidden=!1)}),(W=o.querySelector("#btn-second-chance-exit"))==null||W.addEventListener("click",()=>{S(),g.playSfx("button"),y.light(),m.clearTournamentState(),M.navigate("MODE_SELECT")}),T==null||T.addEventListener("click",()=>{if(!t)return;g.playSfx("button"),y.medium();let e=t;e.status==="ADVANCE_READY"&&(e=fe(e),m.saveTournamentState(e)),H(e)}),C==null||C.addEventListener("click",()=>{var e;if(S(),g.playSfx("button"),y.medium(),$&&t){const n=$e({playerCount:t.playerCount,seats:t.seats,powersEnabled:t.powersEnabled});m.saveTournamentState(n),H(n);return}M.navigate("PLAYER_SETUP",{mode:((e=i==null?void 0:i.config)==null?void 0:e.mode)||"Classic"})}),(U=o.querySelector("#btn-results-profile"))==null||U.addEventListener("click",()=>{S(),g.playSfx("button"),y.light(),t&&(t.status==="CHAMPION"||t.status==="ELIMINATED")&&m.clearTournamentState(),M.navigate("PROFILE")}),(_=o.querySelector("#btn-results-menu"))==null||_.addEventListener("click",()=>{S(),g.playSfx("button"),y.light(),t&&(t.status==="CHAMPION"||t.status==="ELIMINATED")&&m.clearTournamentState(),M.navigate("MAIN_MENU")}),o}export{Ie as createResultsScreen};
