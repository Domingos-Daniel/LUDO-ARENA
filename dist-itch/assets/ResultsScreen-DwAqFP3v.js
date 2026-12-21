import{c as ns}from"./Player-BqT1Pd6N.js";import{A as as,N as is,a0 as rs,a1 as os,a2 as cs,t as e,g as O,W as ls,a as _,f as us,a3 as ds,a4 as ps,i as ms,S as hs,j as vs,B as gs}from"./index-dpfubRgw.js";import{H as ys}from"./HapticService-DqO1338L.js";import{R as bs}from"./RandomService-CZ9HQ4Sc.js";const fs=`
  <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm0 2h14v2H5v-2z"/>
  </svg>
`;function As(i){var I,H,F,B,G,W,q;const l=document.createElement("div");l.className="screen-view results-screen active",l.id="screen-results";const y=as.getInstance(),b=ys.getInstance(),x=is.getInstance(),m=hs.getInstance(),k=Array.isArray(i==null?void 0:i.allPlayers)?i.allPlayers.filter(s=>!!s):[],w=Array.isArray(i==null?void 0:i.rankings)?i.rankings.filter(s=>!!s):[],f=[...k.length>0?k:w].sort((s,n)=>{var c,a;if(s.rank&&n.rank)return s.rank-n.rank;if(s.rank)return-1;if(n.rank)return 1;const r=(s.pieces||[]).reduce((v,d)=>v+((d==null?void 0:d.progress)||0),0),o=(n.pieces||[]).reduce((v,d)=>v+((d==null?void 0:d.progress)||0),0);return o!==r?o-r:(((c=n.stats)==null?void 0:c.piecesCaptured)||0)-(((a=s.stats)==null?void 0:a.piecesCaptured)||0)}),p=(i==null?void 0:i.winner)||w[0]||f[0],U=p?p.type==="HUMAN":!1,j=(i==null?void 0:i.totalTurns)??0,u=f.find(s=>s.type==="HUMAN")||f[0],V=((I=u==null?void 0:u.stats)==null?void 0:I.piecesCaptured)??((H=p==null?void 0:p.stats)==null?void 0:H.piecesCaptured)??0,z=((F=u==null?void 0:u.stats)==null?void 0:F.piecesLost)??0,Y=typeof(i==null?void 0:i.elapsedMs)=="number"?i.elapsedMs:0,Q=Array.isArray(i==null?void 0:i.diceRolls)&&i.diceRolls.length===6?i.diceRolls:[0,0,0,0,0,f.reduce((s,n)=>{var r;return s+(((r=n.stats)==null?void 0:r.sixesRolled)??0)},0)],g=rs(Q),J=m.getGuardianMastery().records||{},E=Object.entries(J).filter(([,s])=>s&&s.gamesPlayed>0).sort((s,n)=>{const r=s[1].wins/Math.max(1,s[1].gamesPlayed),o=n[1].wins/Math.max(1,n[1].gamesPlayed);return o!==r?o-r:n[1].gamesPlayed-s[1].gamesPlayed});let t=((B=i==null?void 0:i.config)==null?void 0:B.mode)==="Tournament"?m.getTournamentState():null;t&&t.status==="IN_PROGRESS"&&(t=os(t,f,u==null?void 0:u.id).nextState,m.saveTournamentState(t));const $=!!t,K=(t==null?void 0:t.lastHumanRank)??Math.max(1,f.findIndex(s=>s.id===(u==null?void 0:u.id))+1),P=(t==null?void 0:t.lastStepsMissingToThrone)??0,L=(t==null?void 0:t.status)==="CHAMPION",A=(t==null?void 0:t.status)==="ADVANCE_READY",N=(t==null?void 0:t.status)==="REPESCAGEM_OFFERED",X=(t?cs(t.stage):null)==="FINAL"?e("tourneyStageFinal"):e("tourneyStageSemi"),R=(t==null?void 0:t.stage)==="FINAL"?2:(t==null?void 0:t.stage)==="SEMIFINAL"?1:0,Z=$?L?e("tourneyChampionTitle"):A?e("resultsVictoryTitle"):e("resultsGameOverTitle"):U?e("resultsVictoryTitle"):e("resultsGameOverTitle"),ss=$?L?e("tourneyChampionSub"):A?e("tourneyQualifiedSub"):e("tourneyEliminatedSub"):p!=null&&p.name?e("resultsWinnerSub",{name:p.name}):e("resultsFallbackSub"),es=$?`
      <div class="tourney-results-stepper">
        <span class="tourney-step ${R===0?"active":"done"}">${e("tourneyStep1Short")}</span>
        <span class="tourney-step-dot" aria-hidden="true">·</span>
        <span class="tourney-step ${R===1?"active":R>1?"done":""}">${e("tourneyStep2Short")}</span>
        <span class="tourney-step-dot" aria-hidden="true">·</span>
        <span class="tourney-step ${R===2?"active":""}">${e("tourneyStep3Short")}</span>
      </div>
      ${K>1&&P>0?`<div class="tourney-missing-pill" id="tourney-missing-pill">${e("tourneyMissingSteps",{steps:P})}</div>`:""}
    `:"",ts=$&&N?`
      <div class="tourney-second-chance-card" id="tourney-second-chance-box">
        <h3 class="tourney-sc-title">${e("tourneySecondChanceTitle")}</h3>
        <p class="tourney-sc-desc">${e("tourneySecondChanceDesc")}</p>
        <div class="tourney-duel-readout" id="tourney-duel-readout" hidden></div>
        <div class="tourney-sc-actions" id="tourney-sc-actions">
          <button type="button" class="btn-primary" id="btn-second-chance-roll">
            <span>${e("tourneySecondChanceRollBtn")}</span>
          </button>
          <button type="button" class="btn-secondary" id="btn-second-chance-exit">
            <span>${e("tourneySecondChanceExitBtn")}</span>
          </button>
        </div>
      </div>
    `:"";l.innerHTML=`
    <canvas class="results-confetti-canvas" id="results-confetti-canvas" aria-hidden="true"></canvas>
    <div class="results-inner">
      <header class="results-header">
        <div class="trophy-badge">
          ${fs}
        </div>
        ${es}
        <h1 class="results-headline">${Z}</h1>
        <p class="results-sub">${ss}</p>
      </header>

      <main class="results-body">
        ${ts}

        <div class="ranking-card">
          <h3 class="ranking-title">${e("resultsStandings")}</h3>
          <div class="ranking-list" id="ranking-list">
            ${f.map((s,n)=>{var a,v,d;const r=p?s.id===p.id:n===0,o=((a=s.pieces)==null?void 0:a.length)||4,c=O(s.pieceStyle);return`
                  <div class="ranking-item ${r?"winner":""}">
                    <div class="ranking-pos tabular-nums">${ls(n+1)}</div>
                    <div class="ranking-avatar" style="border-color: var(--${s.color.toLowerCase()}-player);">
                      <img src="${_(s.pieceStyle)}" alt="${c.name}" />
                    </div>
                    <div class="ranking-name-group">
                      <span class="ranking-player-name">${s.name}</span>
                      <span class="ranking-player-type">${s.type==="HUMAN"?e("resultsHumanLabel"):e("resultsBotLabel")} · ${e("resultsCapturesInline",{count:((v=s.stats)==null?void 0:v.piecesCaptured)??0})}</span>
                    </div>
                    <div class="ranking-stats-mini tabular-nums">
                      <span>${e("resultsPiecesInline",{done:((d=s.stats)==null?void 0:d.piecesFinished)??0,total:o})}</span>
                    </div>
                  </div>
                `}).join("")}
          </div>
        </div>

        <div class="match-stats-grid">
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${us(Y)}</span>
            <span class="stat-lbl">${e("resultsTime")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${j}</span>
            <span class="stat-lbl">${e("resultsTurns")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums stat-num-kills">${V}</span>
            <span class="stat-lbl">${e("resultsCaptures")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums stat-num-deaths">${z}</span>
            <span class="stat-lbl">${e("resultsDeaths")}</span>
          </div>
        </div>

        <section class="results-detail-card" aria-label="${e("resultsDiceTitle")}">
          <div class="results-detail-header">
            <h3 class="ranking-title">${e("resultsDiceTitle")}</h3>
            <div class="dice-summary-pills tabular-nums">
              <span>${e("resultsTotalRolls",{count:g.total})}</span>
              <span>${e("resultsAvgRoll",{avg:g.average.toFixed(1)})}</span>
              <span>${e("resultsSixesLabel",{count:g.sixes})}</span>
            </div>
          </div>
          <div class="dice-hist-grid" role="img" aria-label="${e("resultsDiceTitle")}">
            ${g.counts.map((s,n)=>{const r=n+1,o=g.total>0?Math.round(s/g.total*100):0,c=g.total>0?Math.max(8,Math.round(s/g.maxCount*100)):6;return`
                  <div class="dice-hist-col ${r===6?"is-six":""}">
                    <span class="dice-hist-count tabular-nums">${s}</span>
                    <div class="dice-hist-track">
                      <div class="dice-hist-bar" style="height: ${c}%;"></div>
                    </div>
                    <span class="dice-hist-face tabular-nums">${r}</span>
                    <span class="dice-hist-pct tabular-nums">${o}%</span>
                  </div>
                `}).join("")}
          </div>
        </section>

        <section class="results-detail-card" aria-label="${e("resultsGuardianTitle")}">
          <h3 class="ranking-title">${e("resultsGuardianTitle")}</h3>
          ${E.length===0?`<p class="guardian-mastery-empty">${e("resultsGuardianEmpty")}</p>`:`
            <div class="guardian-mastery-list">
              ${E.map(([s,n])=>{const r=Math.round(n.wins/Math.max(1,n.gamesPlayed)*100),o=O(s);return`
                    <div class="guardian-mastery-row ${(u==null?void 0:u.pieceStyle)===s?"is-current":""}">
                      <img class="guardian-mastery-icon" src="${_(s)}" alt="${o.name}" />
                      <div class="guardian-mastery-meta">
                        <div class="guardian-mastery-top">
                          <span class="guardian-mastery-name">${o.name}</span>
                          <span class="guardian-mastery-pct tabular-nums">${e("resultsWinRate",{pct:r})}</span>
                        </div>
                        <div class="guardian-mastery-bar-track">
                          <div class="guardian-mastery-bar-fill" style="width: ${r}%;"></div>
                        </div>
                        <span class="guardian-mastery-sub tabular-nums">${e("resultsRecordInline",{wins:n.wins,matches:n.gamesPlayed})} · ${e("resultsCapturesShort",{count:n.captures})}</span>
                      </div>
                    </div>
                  `}).join("")}
            </div>
          `}
        </section>
      </main>

      <footer class="results-footer">
        ${$?`
          <button class="btn-primary" id="btn-tourney-advance" ${A?"":"hidden"}>
            <span id="btn-tourney-advance-label">${e("tourneyAdvanceBtn",{stage:X})}</span>
          </button>
          <button class="btn-primary" id="btn-results-rematch" ${A||N?"hidden":""}>
            <span>${e("tourneyRematchBtn")}</span>
          </button>
        `:`
          <button class="btn-primary" id="btn-results-rematch">
            <span>${e("resultsPlayAgain")}</span>
          </button>
        `}
        <button class="btn-secondary" id="btn-results-menu" style="width: 100%;">
          <span>${e("resultsMainMenu")}</span>
        </button>
      </footer>
    </div>
  `;const h=l.querySelector("#results-confetti-canvas");let S=0;const M=()=>{S&&(cancelAnimationFrame(S),S=0)};if(h){const s=h.getContext("2d"),n=()=>{h.width=l.clientWidth||window.innerWidth,h.height=l.clientHeight||window.innerHeight};setTimeout(n,40);const r=["#f4da7e","#d4af37","#e63946","#22c55e","#3b82f6","#fbf7ee"],o=Array.from({length:85},()=>({x:Math.random()*(window.innerWidth||800),y:-Math.random()*500,w:6+Math.random()*6,h:10+Math.random()*9,vy:1.6+Math.random()*2.5,vx:(Math.random()-.5)*1.4,rot:Math.random()*Math.PI*2,vRot:(Math.random()-.5)*.14,flip:Math.random()*Math.PI*2,vFlip:.08+Math.random()*.1,color:r[Math.floor(Math.random()*r.length)]})),c=()=>{if(!s||!document.body.contains(l)){M();return}h.width!==l.clientWidth&&l.clientWidth>0&&n(),s.clearRect(0,0,h.width,h.height),o.forEach(a=>{a.x+=a.vx+Math.sin(a.flip)*.6,a.y+=a.vy,a.rot+=a.vRot,a.flip+=a.vFlip,a.y>h.height+24&&(a.y=-20,a.x=Math.random()*h.width),s.save(),s.translate(a.x,a.y),s.rotate(a.rot),s.scale(1,Math.cos(a.flip)),s.fillStyle=a.color,s.fillRect(-a.w/2,-a.h/2,a.w,a.h),s.restore()}),S=requestAnimationFrame(c)};S=requestAnimationFrame(c)}setTimeout(()=>{y.playSfx("confettiPop"),b.success()},150);const D=s=>{const n=vs(s),r=m.getPowerHand(),o=s.seats.map((c,a)=>ns(`player-${c.color.toLowerCase()}`,c.name,c.color,c.type,n.piecesPerPlayer,c.pieceStyle,c.type==="HUMAN"?r:gs(a)));M(),x.navigate("GAME",{config:n,players:o,forceReload:!0})},C=l.querySelector("#btn-tourney-advance"),T=l.querySelector("#btn-results-rematch");return(G=l.querySelector("#btn-second-chance-roll"))==null||G.addEventListener("click",()=>{if(!t)return;b.medium();const s=bs.getInstance(),n=s.rollDie(),r=s.rollDie(),{won:o,nextState:c}=ds(t,n,r);t=c,m.saveTournamentState(c);const a=l.querySelector("#tourney-duel-readout"),v=l.querySelector("#tourney-sc-actions");if(v&&(v.hidden=!0),a&&(a.hidden=!1,a.className=`tourney-duel-readout ${o?"won":"lost"}`,a.innerHTML=`
        <strong>${e("tourneyDiceCompare",{you:n,bot:r})}</strong>
        <span>${o?e("tourneySecondChanceWin"):e("tourneySecondChanceLoss")}</span>
      `),o){y.playSfx("victory"),b.success();const d=l.querySelector("#btn-tourney-advance-label");d&&(d.textContent=e("tourneyAdvanceBtn",{stage:e("tourneyStageSemi")})),C&&(C.hidden=!1)}else y.playSfx("button"),T&&(T.hidden=!1)}),(W=l.querySelector("#btn-second-chance-exit"))==null||W.addEventListener("click",()=>{M(),y.playSfx("button"),b.light(),m.clearTournamentState(),x.navigate("MODE_SELECT")}),C==null||C.addEventListener("click",()=>{if(!t)return;y.playSfx("button"),b.medium();let s=t;s.status==="ADVANCE_READY"&&(s=ps(s),m.saveTournamentState(s)),D(s)}),T==null||T.addEventListener("click",()=>{var s;if(M(),y.playSfx("button"),b.medium(),$&&t){const n=ms({playerCount:t.playerCount,seats:t.seats,powersEnabled:t.powersEnabled});m.saveTournamentState(n),D(n);return}x.navigate("PLAYER_SETUP",{mode:((s=i==null?void 0:i.config)==null?void 0:s.mode)||"Classic"})}),(q=l.querySelector("#btn-results-menu"))==null||q.addEventListener("click",()=>{M(),y.playSfx("button"),b.light(),t&&(t.status==="CHAMPION"||t.status==="ELIMINATED")&&m.clearTournamentState(),x.navigate("MAIN_MENU")}),l}export{As as createResultsScreen};
