import { c as createPlayer } from "./Player-B7lpTbqt.js";
import { A as AudioService, N as NavigationService, Z as computeDiceRollStats, $ as resolveTournamentMatchResult, a0 as getNextTournamentStage, t, g as getLocalizedGuardian, W as formatOrdinalRank, a as getCreatureHeroPath, f as formatMatchDuration, a1 as resolveSecondChanceDuel, a2 as advanceTournamentStage, i as createTournamentState, S as StorageService, j as buildTournamentMatchConfig, B as createBotPowerHand } from "./index-CdmhU4g6.js";
import { H as HapticService } from "./HapticService-CPKpKV-k.js";
import { R as RandomService } from "./RandomService-SrMpc7YZ.js";
const CROWN_SVG = `
  <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm0 2h14v2H5v-2z"/>
  </svg>
`;
function createResultsScreen(data) {
  var _a, _b, _c, _d, _e, _f, _g;
  const container = document.createElement("div");
  container.className = "screen-view results-screen active";
  container.id = "screen-results";
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const storage = StorageService.getInstance();
  const allPlayers = Array.isArray(data == null ? void 0 : data.allPlayers) ? data.allPlayers.filter((p) => Boolean(p)) : [];
  const rankings = Array.isArray(data == null ? void 0 : data.rankings) ? data.rankings.filter((p) => Boolean(p)) : [];
  const sortedPlayers = [...allPlayers.length > 0 ? allPlayers : rankings].sort((a, b) => {
    var _a2, _b2;
    if (a.rank && b.rank) return a.rank - b.rank;
    if (a.rank) return -1;
    if (b.rank) return 1;
    const progA = (a.pieces || []).reduce((sum, p) => sum + ((p == null ? void 0 : p.progress) || 0), 0);
    const progB = (b.pieces || []).reduce((sum, p) => sum + ((p == null ? void 0 : p.progress) || 0), 0);
    if (progB !== progA) return progB - progA;
    return (((_a2 = b.stats) == null ? void 0 : _a2.piecesCaptured) || 0) - (((_b2 = a.stats) == null ? void 0 : _b2.piecesCaptured) || 0);
  });
  const winner = (data == null ? void 0 : data.winner) || rankings[0] || sortedPlayers[0];
  const isHumanWinner = winner ? winner.type === "HUMAN" : false;
  const totalTurns = (data == null ? void 0 : data.totalTurns) ?? 0;
  const primaryHuman = sortedPlayers.find((p) => p.type === "HUMAN") || sortedPlayers[0];
  const humanCaptures = ((_a = primaryHuman == null ? void 0 : primaryHuman.stats) == null ? void 0 : _a.piecesCaptured) ?? ((_b = winner == null ? void 0 : winner.stats) == null ? void 0 : _b.piecesCaptured) ?? 0;
  const humanDeaths = ((_c = primaryHuman == null ? void 0 : primaryHuman.stats) == null ? void 0 : _c.piecesLost) ?? 0;
  const elapsedMs = typeof (data == null ? void 0 : data.elapsedMs) === "number" ? data.elapsedMs : 0;
  const rawDiceRolls = Array.isArray(data == null ? void 0 : data.diceRolls) && data.diceRolls.length === 6 ? data.diceRolls : [0, 0, 0, 0, 0, sortedPlayers.reduce((sum, p) => {
    var _a2;
    return sum + (((_a2 = p.stats) == null ? void 0 : _a2.sixesRolled) ?? 0);
  }, 0)];
  const diceStats = computeDiceRollStats(rawDiceRolls);
  const masteryRecords = storage.getGuardianMastery().records || {};
  const playedGuardians = Object.entries(masteryRecords).filter(([, rec]) => rec && rec.gamesPlayed > 0).sort((a, b) => {
    const rateA = a[1].wins / Math.max(1, a[1].gamesPlayed);
    const rateB = b[1].wins / Math.max(1, b[1].gamesPlayed);
    if (rateB !== rateA) return rateB - rateA;
    return b[1].gamesPlayed - a[1].gamesPlayed;
  });
  const savedTourney = ((_d = data == null ? void 0 : data.config) == null ? void 0 : _d.mode) === "Tournament" ? storage.getTournamentState() : null;
  let tourneyState = savedTourney;
  if (tourneyState && tourneyState.status === "IN_PROGRESS") {
    const resolved = resolveTournamentMatchResult(tourneyState, sortedPlayers, primaryHuman == null ? void 0 : primaryHuman.id);
    tourneyState = resolved.nextState;
    storage.saveTournamentState(tourneyState);
  }
  const isTournament = Boolean(tourneyState);
  const humanRank = (tourneyState == null ? void 0 : tourneyState.lastHumanRank) ?? Math.max(1, sortedPlayers.findIndex((p) => p.id === (primaryHuman == null ? void 0 : primaryHuman.id)) + 1);
  const stepsMissing = (tourneyState == null ? void 0 : tourneyState.lastStepsMissingToThrone) ?? 0;
  const isChampion = (tourneyState == null ? void 0 : tourneyState.status) === "CHAMPION";
  const canAdvance = (tourneyState == null ? void 0 : tourneyState.status) === "ADVANCE_READY";
  const canSecondChance = (tourneyState == null ? void 0 : tourneyState.status) === "REPESCAGEM_OFFERED";
  const nextStage = tourneyState ? getNextTournamentStage(tourneyState.stage) : null;
  const nextStageLabel = nextStage === "FINAL" ? t("tourneyStageFinal") : t("tourneyStageSemi");
  const stageIdx = (tourneyState == null ? void 0 : tourneyState.stage) === "FINAL" ? 2 : (tourneyState == null ? void 0 : tourneyState.stage) === "SEMIFINAL" ? 1 : 0;
  const headlineText = isTournament ? isChampion ? t("tourneyChampionTitle") : canAdvance ? t("resultsVictoryTitle") : t("resultsGameOverTitle") : isHumanWinner ? t("resultsVictoryTitle") : t("resultsGameOverTitle");
  const subtitleText = isTournament ? isChampion ? t("tourneyChampionSub") : canAdvance ? t("tourneyQualifiedSub") : t("tourneyEliminatedSub") : (winner == null ? void 0 : winner.name) ? t("resultsWinnerSub", { name: winner.name }) : t("resultsFallbackSub");
  const tourneyHeaderHtml = isTournament ? `
      <div class="tourney-results-stepper">
        <span class="tourney-step ${stageIdx === 0 ? "active" : "done"}">${t("tourneyStep1Short")}</span>
        <span class="tourney-step-dot" aria-hidden="true">·</span>
        <span class="tourney-step ${stageIdx === 1 ? "active" : stageIdx > 1 ? "done" : ""}">${t("tourneyStep2Short")}</span>
        <span class="tourney-step-dot" aria-hidden="true">·</span>
        <span class="tourney-step ${stageIdx === 2 ? "active" : ""}">${t("tourneyStep3Short")}</span>
      </div>
      ${humanRank > 1 && stepsMissing > 0 ? `<div class="tourney-missing-pill" id="tourney-missing-pill">${t("tourneyMissingSteps", { steps: stepsMissing })}</div>` : ""}
    ` : "";
  const secondChanceHtml = isTournament && canSecondChance ? `
      <div class="tourney-second-chance-card" id="tourney-second-chance-box">
        <h3 class="tourney-sc-title">${t("tourneySecondChanceTitle")}</h3>
        <p class="tourney-sc-desc">${t("tourneySecondChanceDesc")}</p>
        <div class="tourney-duel-readout" id="tourney-duel-readout" hidden></div>
        <div class="tourney-sc-actions" id="tourney-sc-actions">
          <button type="button" class="btn-primary" id="btn-second-chance-roll">
            <span>${t("tourneySecondChanceRollBtn")}</span>
          </button>
          <button type="button" class="btn-secondary" id="btn-second-chance-exit">
            <span>${t("tourneySecondChanceExitBtn")}</span>
          </button>
        </div>
      </div>
    ` : "";
  container.innerHTML = `
    <canvas class="results-confetti-canvas" id="results-confetti-canvas" aria-hidden="true"></canvas>
    <div class="results-inner">
      <header class="results-header">
        <div class="trophy-badge">
          ${CROWN_SVG}
        </div>
        ${tourneyHeaderHtml}
        <h1 class="results-headline">${headlineText}</h1>
        <p class="results-sub">${subtitleText}</p>
      </header>

      <main class="results-body">
        ${secondChanceHtml}

        <div class="ranking-card">
          <h3 class="ranking-title">${t("resultsStandings")}</h3>
          <div class="ranking-list" id="ranking-list">
            ${sortedPlayers.map((player, idx) => {
    var _a2, _b2, _c2;
    const isWin = winner ? player.id === winner.id : idx === 0;
    const totalPieces = ((_a2 = player.pieces) == null ? void 0 : _a2.length) || 4;
    const guardianMeta = getLocalizedGuardian(player.pieceStyle);
    return `
                  <div class="ranking-item ${isWin ? "winner" : ""}">
                    <div class="ranking-pos tabular-nums">${formatOrdinalRank(idx + 1)}</div>
                    <div class="ranking-avatar" style="border-color: var(--${player.color.toLowerCase()}-player);">
                      <img src="${getCreatureHeroPath(player.pieceStyle)}" alt="${guardianMeta.name}" />
                    </div>
                    <div class="ranking-name-group">
                      <span class="ranking-player-name">${player.name}</span>
                      <span class="ranking-player-type">${player.type === "HUMAN" ? t("resultsHumanLabel") : t("resultsBotLabel")} · ${t("resultsCapturesInline", { count: ((_b2 = player.stats) == null ? void 0 : _b2.piecesCaptured) ?? 0 })}</span>
                    </div>
                    <div class="ranking-stats-mini tabular-nums">
                      <span>${t("resultsPiecesInline", {
      done: ((_c2 = player.stats) == null ? void 0 : _c2.piecesFinished) ?? 0,
      total: totalPieces
    })}</span>
                    </div>
                  </div>
                `;
  }).join("")}
          </div>
        </div>

        <div class="match-stats-grid">
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${formatMatchDuration(elapsedMs)}</span>
            <span class="stat-lbl">${t("resultsTime")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${totalTurns}</span>
            <span class="stat-lbl">${t("resultsTurns")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums stat-num-kills">${humanCaptures}</span>
            <span class="stat-lbl">${t("resultsCaptures")}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums stat-num-deaths">${humanDeaths}</span>
            <span class="stat-lbl">${t("resultsDeaths")}</span>
          </div>
        </div>

        <section class="results-detail-card" aria-label="${t("resultsDiceTitle")}">
          <div class="results-detail-header">
            <h3 class="ranking-title">${t("resultsDiceTitle")}</h3>
            <div class="dice-summary-pills tabular-nums">
              <span>${t("resultsTotalRolls", { count: diceStats.total })}</span>
              <span>${t("resultsAvgRoll", { avg: diceStats.average.toFixed(1) })}</span>
              <span>${t("resultsSixesLabel", { count: diceStats.sixes })}</span>
            </div>
          </div>
          <div class="dice-hist-grid" role="img" aria-label="${t("resultsDiceTitle")}">
            ${diceStats.counts.map((count, i) => {
    const face = i + 1;
    const pct = diceStats.total > 0 ? Math.round(count / diceStats.total * 100) : 0;
    const heightPct = diceStats.total > 0 ? Math.max(8, Math.round(count / diceStats.maxCount * 100)) : 6;
    return `
                  <div class="dice-hist-col ${face === 6 ? "is-six" : ""}">
                    <span class="dice-hist-count tabular-nums">${count}</span>
                    <div class="dice-hist-track">
                      <div class="dice-hist-bar" style="height: ${heightPct}%;"></div>
                    </div>
                    <span class="dice-hist-face tabular-nums">${face}</span>
                    <span class="dice-hist-pct tabular-nums">${pct}%</span>
                  </div>
                `;
  }).join("")}
          </div>
        </section>

        <section class="results-detail-card" aria-label="${t("resultsGuardianTitle")}">
          <h3 class="ranking-title">${t("resultsGuardianTitle")}</h3>
          ${playedGuardians.length === 0 ? `<p class="guardian-mastery-empty">${t("resultsGuardianEmpty")}</p>` : `
            <div class="guardian-mastery-list">
              ${playedGuardians.map(([styleId, rec]) => {
    const pct = Math.round(rec.wins / Math.max(1, rec.gamesPlayed) * 100);
    const loc = getLocalizedGuardian(styleId);
    const isCurrent = (primaryHuman == null ? void 0 : primaryHuman.pieceStyle) === styleId;
    return `
                    <div class="guardian-mastery-row ${isCurrent ? "is-current" : ""}">
                      <img class="guardian-mastery-icon" src="${getCreatureHeroPath(styleId)}" alt="${loc.name}" />
                      <div class="guardian-mastery-meta">
                        <div class="guardian-mastery-top">
                          <span class="guardian-mastery-name">${loc.name}</span>
                          <span class="guardian-mastery-pct tabular-nums">${t("resultsWinRate", { pct })}</span>
                        </div>
                        <div class="guardian-mastery-bar-track">
                          <div class="guardian-mastery-bar-fill" style="width: ${pct}%;"></div>
                        </div>
                        <span class="guardian-mastery-sub tabular-nums">${t("resultsRecordInline", {
      wins: rec.wins,
      matches: rec.gamesPlayed
    })} · ${t("resultsCapturesShort", { count: rec.captures })}</span>
                      </div>
                    </div>
                  `;
  }).join("")}
            </div>
          `}
        </section>
      </main>

      <footer class="results-footer">
        ${isTournament ? `
          <button class="btn-primary" id="btn-tourney-advance" ${canAdvance ? "" : "hidden"}>
            <span id="btn-tourney-advance-label">${t("tourneyAdvanceBtn", { stage: nextStageLabel })}</span>
          </button>
          <button class="btn-primary" id="btn-results-rematch" ${canAdvance || canSecondChance ? "hidden" : ""}>
            <span>${t("tourneyRematchBtn")}</span>
          </button>
        ` : `
          <button class="btn-primary" id="btn-results-rematch">
            <span>${t("resultsPlayAgain")}</span>
          </button>
        `}
        <button class="btn-secondary" id="btn-results-menu" style="width: 100%;">
          <span>${t("resultsMainMenu")}</span>
        </button>
      </footer>
    </div>
  `;
  const canvas = container.querySelector("#results-confetti-canvas");
  let confettiRaf = 0;
  const stopConfetti = () => {
    if (confettiRaf) {
      cancelAnimationFrame(confettiRaf);
      confettiRaf = 0;
    }
  };
  if (canvas) {
    const ctx = canvas.getContext("2d");
    const resize = () => {
      canvas.width = container.clientWidth || window.innerWidth;
      canvas.height = container.clientHeight || window.innerHeight;
    };
    setTimeout(resize, 40);
    const palette = ["#f4da7e", "#d4af37", "#e63946", "#22c55e", "#3b82f6", "#fbf7ee"];
    const ribbons = Array.from({ length: 85 }, () => ({
      x: Math.random() * (window.innerWidth || 800),
      y: -Math.random() * 500,
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 9,
      vy: 1.6 + Math.random() * 2.5,
      vx: (Math.random() - 0.5) * 1.4,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      flip: Math.random() * Math.PI * 2,
      vFlip: 0.08 + Math.random() * 0.1,
      color: palette[Math.floor(Math.random() * palette.length)]
    }));
    const loop = () => {
      if (!ctx || !document.body.contains(container)) {
        stopConfetti();
        return;
      }
      if (canvas.width !== container.clientWidth && container.clientWidth > 0) {
        resize();
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ribbons.forEach((r) => {
        r.x += r.vx + Math.sin(r.flip) * 0.6;
        r.y += r.vy;
        r.rot += r.vRot;
        r.flip += r.vFlip;
        if (r.y > canvas.height + 24) {
          r.y = -20;
          r.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.rot);
        ctx.scale(1, Math.cos(r.flip));
        ctx.fillStyle = r.color;
        ctx.fillRect(-r.w / 2, -r.h / 2, r.w, r.h);
        ctx.restore();
      });
      confettiRaf = requestAnimationFrame(loop);
    };
    confettiRaf = requestAnimationFrame(loop);
  }
  setTimeout(() => {
    audio.playSfx("confettiPop");
    haptic.success();
  }, 150);
  const launchTournamentStageMatch = (stateToRun) => {
    const config = buildTournamentMatchConfig(stateToRun);
    const humanHand = storage.getPowerHand();
    const players = stateToRun.seats.map(
      (seat, idx) => createPlayer(
        `player-${seat.color.toLowerCase()}`,
        seat.name,
        seat.color,
        seat.type,
        config.piecesPerPlayer,
        seat.pieceStyle,
        seat.type === "HUMAN" ? humanHand : createBotPowerHand(idx)
      )
    );
    stopConfetti();
    nav.navigate("GAME", { config, players, forceReload: true });
  };
  const advanceBtn = container.querySelector("#btn-tourney-advance");
  const rematchBtn = container.querySelector("#btn-results-rematch");
  (_e = container.querySelector("#btn-second-chance-roll")) == null ? void 0 : _e.addEventListener("click", () => {
    if (!tourneyState) return;
    haptic.medium();
    const rng = RandomService.getInstance();
    const humanRoll = rng.rollDie();
    const botRoll = rng.rollDie();
    const { won, nextState } = resolveSecondChanceDuel(tourneyState, humanRoll, botRoll);
    tourneyState = nextState;
    storage.saveTournamentState(nextState);
    const duelReadout = container.querySelector("#tourney-duel-readout");
    const scActions = container.querySelector("#tourney-sc-actions");
    if (scActions) scActions.hidden = true;
    if (duelReadout) {
      duelReadout.hidden = false;
      duelReadout.className = `tourney-duel-readout ${won ? "won" : "lost"}`;
      duelReadout.innerHTML = `
        <strong>${t("tourneyDiceCompare", { you: humanRoll, bot: botRoll })}</strong>
        <span>${won ? t("tourneySecondChanceWin") : t("tourneySecondChanceLoss")}</span>
      `;
    }
    if (won) {
      audio.playSfx("victory");
      haptic.success();
      const advLabel = container.querySelector("#btn-tourney-advance-label");
      if (advLabel) advLabel.textContent = t("tourneyAdvanceBtn", { stage: t("tourneyStageSemi") });
      if (advanceBtn) advanceBtn.hidden = false;
    } else {
      audio.playSfx("button");
      if (rematchBtn) rematchBtn.hidden = false;
    }
  });
  (_f = container.querySelector("#btn-second-chance-exit")) == null ? void 0 : _f.addEventListener("click", () => {
    stopConfetti();
    audio.playSfx("button");
    haptic.light();
    storage.clearTournamentState();
    nav.navigate("MODE_SELECT");
  });
  advanceBtn == null ? void 0 : advanceBtn.addEventListener("click", () => {
    if (!tourneyState) return;
    audio.playSfx("button");
    haptic.medium();
    let targetState = tourneyState;
    if (targetState.status === "ADVANCE_READY") {
      targetState = advanceTournamentStage(targetState);
      storage.saveTournamentState(targetState);
    }
    launchTournamentStageMatch(targetState);
  });
  rematchBtn == null ? void 0 : rematchBtn.addEventListener("click", () => {
    var _a2;
    stopConfetti();
    audio.playSfx("button");
    haptic.medium();
    if (isTournament && tourneyState) {
      const freshCup = createTournamentState({
        playerCount: tourneyState.playerCount,
        seats: tourneyState.seats,
        powersEnabled: tourneyState.powersEnabled
      });
      storage.saveTournamentState(freshCup);
      launchTournamentStageMatch(freshCup);
      return;
    }
    nav.navigate("PLAYER_SETUP", { mode: ((_a2 = data == null ? void 0 : data.config) == null ? void 0 : _a2.mode) || "Classic" });
  });
  (_g = container.querySelector("#btn-results-menu")) == null ? void 0 : _g.addEventListener("click", () => {
    stopConfetti();
    audio.playSfx("button");
    haptic.light();
    if (tourneyState && (tourneyState.status === "CHAMPION" || tourneyState.status === "ELIMINATED")) {
      storage.clearTournamentState();
    }
    nav.navigate("MAIN_MENU");
  });
  return container;
}
export {
  createResultsScreen
};
