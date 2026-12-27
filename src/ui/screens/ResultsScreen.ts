import { Player, createPlayer } from '../../game/players/Player';
import { GameConfig } from '../../game/core/GameConfig';
import { getCreatureHeroPath } from '../../game/board/PieceCatalog';
import {
  TournamentState,
  advanceTournamentStage,
  buildTournamentMatchConfig,
  createTournamentRematchState,
  getNextTournamentStage,
  getTournamentDefeatedOpponents,
  resolveSecondChanceDuel,
  resolveTournamentMatchResult,
} from '../../game/modes/TournamentManager';
import { showLevelUpModal } from '../components/LevelUpModal';
import { renderTournamentBracketHtml } from '../components/TournamentBracketView';
import { showTournamentVictoryMontage, TournamentMontageController } from '../components/TournamentVictoryMontage';
import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import { RandomService } from '../../services/RandomService';
import {
  formatOrdinalRank,
  getLanguage,
  getLocalizedAchievement,
  getLocalizedAchievementTier,
  getLocalizedGuardian,
  t,
} from '../../services/I18nService';
import type { DiceRollHistogram } from '../../game/core/GameState';
import { computeDiceRollStats, formatMatchDuration } from '../../game/core/SavedMatch';
import {
  AchievementDefinition,
  AchievementId,
  getAchievementDefinition,
} from '../../game/progression/Achievements';
import {
  awardXp,
  calculateMatchRewards,
  getNextRewardAfterLevel,
  getRankForLevel,
  getXpProgress,
} from '../../game/progression/PlayerProgression';
import {
  DailyMissionId,
  claimMissionReward,
  incrementMissionProgress,
} from '../../game/progression/DailyMissions';
import { recordExperimentEvent } from '../../game/analytics/ABTesting';

export interface ResultsScreenData {
  winner: Player;
  rankings: Player[];
  allPlayers: Player[];
  totalTurns: number;
  config?: GameConfig;
  elapsedMs?: number;
  diceRolls?: DiceRollHistogram;
  unlockedAchievements?: AchievementId[];
  dailyCapturesLogged?: number;
}

const CROWN_SVG = `
  <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm0 2h14v2H5v-2z"/>
  </svg>
`;

export function createResultsScreen(data?: Partial<ResultsScreenData>): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view results-screen active';
  container.id = 'screen-results';

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const storage = StorageService.getInstance();

  const allPlayers = Array.isArray(data?.allPlayers)
    ? data.allPlayers.filter((p): p is Player => Boolean(p))
    : [];
  const rankings = Array.isArray(data?.rankings)
    ? data.rankings.filter((p): p is Player => Boolean(p))
    : [];

  const sortedPlayers = [...(allPlayers.length > 0 ? allPlayers : rankings)].sort((a, b) => {
    if (a.rank && b.rank) return a.rank - b.rank;
    if (a.rank) return -1;
    if (b.rank) return 1;
    const progA = (a.pieces || []).reduce((sum, p) => sum + (p?.progress || 0), 0);
    const progB = (b.pieces || []).reduce((sum, p) => sum + (p?.progress || 0), 0);
    if (progB !== progA) return progB - progA;
    return (b.stats?.piecesCaptured || 0) - (a.stats?.piecesCaptured || 0);
  });

  const winner: Player | undefined = data?.winner || rankings[0] || sortedPlayers[0];
  const isHumanWinner = winner ? winner.type === 'HUMAN' : false;
  const totalTurns = data?.totalTurns ?? 0;
  const primaryHuman = sortedPlayers.find((p) => p.type === 'HUMAN') || sortedPlayers[0];
  const humanCaptures = primaryHuman?.stats?.piecesCaptured ?? winner?.stats?.piecesCaptured ?? 0;
  const humanDeaths = primaryHuman?.stats?.piecesLost ?? 0;
  const elapsedMs = typeof data?.elapsedMs === 'number' ? data.elapsedMs : 0;
  const rawDiceRolls: DiceRollHistogram =
    Array.isArray(data?.diceRolls) && data.diceRolls.length === 6
      ? (data.diceRolls as DiceRollHistogram)
      : [0, 0, 0, 0, 0, sortedPlayers.reduce((sum, p) => sum + (p.stats?.sixesRolled ?? 0), 0)];
  const diceStats = computeDiceRollStats(rawDiceRolls);
  const masteryRecords = storage.getGuardianMastery().records || {};
  const playedGuardians = Object.entries(masteryRecords)
    .filter(([, rec]) => rec && rec.gamesPlayed > 0)
    .sort((a, b) => {
      const rateA = a[1].wins / Math.max(1, a[1].gamesPlayed);
      const rateB = b[1].wins / Math.max(1, b[1].gamesPlayed);
      if (rateB !== rateA) return rateB - rateA;
      return b[1].gamesPlayed - a[1].gamesPlayed;
    });

  const savedTourney = data?.config?.mode === 'Tournament' ? storage.getTournamentState() : null;
  let tourneyState: TournamentState | null = savedTourney;
  const newlyUnlockedSet = new Set<AchievementId>(
    Array.isArray(data?.unlockedAchievements) ? data.unlockedAchievements : []
  );

  if (tourneyState && tourneyState.status === 'IN_PROGRESS') {
    const resolved = resolveTournamentMatchResult(tourneyState, sortedPlayers, primaryHuman?.id);
    tourneyState = resolved.nextState;
    storage.saveTournamentState(tourneyState);
    if (tourneyState.status === 'CHAMPION') {
      const champUnlocks = storage.recordTournamentChampionAchievement();
      champUnlocks.forEach((a) => newlyUnlockedSet.add(a.id));
    }
  }

  const newlyUnlockedDefs: AchievementDefinition[] = Array.from(newlyUnlockedSet)
    .map((id) => getAchievementDefinition(id))
    .filter((def): def is AchievementDefinition => Boolean(def));

  const isTournament = Boolean(tourneyState);
  const humanRank =
    tourneyState?.lastHumanRank ??
    Math.max(1, sortedPlayers.findIndex((p) => p.id === primaryHuman?.id) + 1);

  // Award XP, Coroas, streak, and daily first-win bonus based on match result
  const progression = storage.getProgression();
  const oldLevel = progression.level;
  const oldXpInfo = getXpProgress(progression);
  const humanStats = sortedPlayers.find((p) => p.id === primaryHuman?.id)?.stats;
  const captures = humanStats?.piecesCaptured || 0;

  const rewardCalc = calculateMatchRewards({
    progression,
    isHumanWinner,
    humanRank,
    captures,
    mode: data?.config?.mode,
  });
  const xpAwarded = rewardCalc.totalXp;
  const progressionWithStreak = {
    ...progression,
    crowns: (progression.crowns || 0) + rewardCalc.crownsEarned,
    winStreak: rewardCalc.nextWinStreak,
    bestWinStreak: rewardCalc.bestWinStreak,
    lastDailyWinDate: rewardCalc.lastDailyWinDate,
  };

  const {
    nextProgression,
    levelsGained,
    milestoneUnlocked,
    milestonesUnlocked,
    perksUnlocked,
    rankUps,
    crownsAwarded,
  } = awardXp(progressionWithStreak, xpAwarded);
  storage.saveProgression(nextProgression);
  const xpInfo = getXpProgress(nextProgression);
  const totalCrownsThisMatch = rewardCalc.crownsEarned + crownsAwarded;
  const currentRank = getRankForLevel(nextProgression.level);

  // Update daily missions without double-counting captures already logged live in GameScreen.
  let dailyMissions = storage.getDailyMissions();
  if (isHumanWinner) {
    dailyMissions = incrementMissionProgress(dailyMissions, 'WIN_1', 1);
  }
  const loggedLive = typeof data?.dailyCapturesLogged === 'number' ? data.dailyCapturesLogged : 0;
  const remainingCaptures = Math.max(0, captures - loggedLive);
  if (remainingCaptures > 0) {
    dailyMissions = incrementMissionProgress(dailyMissions, 'CAPTURE_2', Math.min(remainingCaptures, 2));
  }
  storage.saveDailyMissions(dailyMissions);

  // Record A/B test event
  const experiment = storage.getExperiment();
  const updatedExperiment = recordExperimentEvent(experiment, {
    type: 'level_up',
    value: xpAwarded,
    metadata: { isWin: isHumanWinner, captures, levelsGained },
  });
  storage.saveExperiment(updatedExperiment);

  const stepsMissing = tourneyState?.lastStepsMissingToThrone ?? 0;
  const isChampion = tourneyState?.status === 'CHAMPION';
  const canAdvance = tourneyState?.status === 'ADVANCE_READY';
  const canSecondChance = tourneyState?.status === 'REPESCAGEM_OFFERED';

  const nextStage = tourneyState ? getNextTournamentStage(tourneyState.stage) : null;
  const nextStageLabel =
    nextStage === 'FINAL' ? t('tourneyStageFinal') : t('tourneyStageSemi');
  const stageIdx =
    tourneyState?.stage === 'FINAL' ? 2 : tourneyState?.stage === 'SEMIFINAL' ? 1 : 0;

  const headlineText = isTournament
    ? isChampion
      ? t('tourneyChampionTitle')
      : canAdvance
        ? t('resultsVictoryTitle')
        : t('resultsGameOverTitle')
    : isHumanWinner
      ? t('resultsVictoryTitle')
      : t('resultsGameOverTitle');

  const subtitleText = isTournament
    ? isChampion
      ? t('tourneyChampionSub')
      : canAdvance
        ? t('tourneyQualifiedSub')
        : t('tourneyEliminatedSub')
    : winner?.name
      ? t('resultsWinnerSub', { name: winner.name })
      : t('resultsFallbackSub');

  const trophiesCount = storage.getAchievementsState().counters.tournamentChampionships || 0;
  const defeatedOpponents =
    isTournament && isChampion && tourneyState
      ? getTournamentDefeatedOpponents(tourneyState)
      : [];
  const tourneyBracketHtml =
    isTournament && tourneyState
      ? renderTournamentBracketHtml(tourneyState, { trophiesCount })
      : '';
  const tourneyMontageReplayHtml =
    defeatedOpponents.length > 0
      ? `<button type="button" class="tourney-montage-replay-btn" id="btn-replay-tourney-montage">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          <span>${t('tourneyMontageReplayBtn')}</span>
        </button>`
      : '';

  const tourneyHeaderHtml = isTournament
    ? `
      <div class="tourney-results-stepper">
        <span class="tourney-step ${stageIdx === 0 ? 'active' : 'done'}">${t('tourneyStep1Short')}</span>
        <span class="tourney-step-dot" aria-hidden="true">·</span>
        <span class="tourney-step ${stageIdx === 1 ? 'active' : stageIdx > 1 ? 'done' : ''}">${t('tourneyStep2Short')}</span>
        <span class="tourney-step-dot" aria-hidden="true">·</span>
        <span class="tourney-step ${stageIdx === 2 ? 'active' : ''}">${t('tourneyStep3Short')}</span>
      </div>
      ${
        humanRank > 1 && stepsMissing > 0
          ? `<div class="tourney-missing-pill" id="tourney-missing-pill">${t('tourneyMissingSteps', { steps: stepsMissing })}</div>`
          : ''
      }
    `
    : '';

  const secondChanceHtml =
    isTournament && canSecondChance
      ? `
      <div class="tourney-second-chance-card" id="tourney-second-chance-box">
        <h3 class="tourney-sc-title">${t('tourneySecondChanceTitle')}</h3>
        <p class="tourney-sc-desc">${t('tourneySecondChanceDesc')}</p>
        <div class="tourney-duel-readout" id="tourney-duel-readout" hidden></div>
        <div class="tourney-sc-actions" id="tourney-sc-actions">
          <button type="button" class="btn-primary" id="btn-second-chance-roll">
            <span>${t('tourneySecondChanceRollBtn')}</span>
          </button>
          <button type="button" class="btn-secondary" id="btn-second-chance-exit">
            <span>${t('tourneySecondChanceExitBtn')}</span>
          </button>
        </div>
      </div>
    `
      : '';

  const lang = getLanguage();
  const nextReward = getNextRewardAfterLevel(nextProgression.level);
  const xpRemaining = xpInfo.xpRequired > 0 ? Math.max(0, xpInfo.xpRequired - xpInfo.xp) : 0;
  const goalText =
    xpInfo.xpRequired > 0
      ? t('resultsMotivationNextLevel', { xp: xpRemaining, level: nextProgression.level + 1 })
      : t('resultsMotivationMax');
  const nextMilestoneInline = nextReward
    ? `${nextReward.glyph} ${lang === 'en-US' ? nextReward.nameEn : nextReward.name} · Nv.${nextReward.level}`
    : '';

  const missionLabels: Record<string, string> = {
    CAPTURE_2: t('dailyMissionCapture2'),
    WIN_1: t('dailyMissionWin1'),
    FATALITY_1: t('dailyMissionFatality1'),
  };

  const renderDailyQuestsBody = () => {
    const state = storage.getDailyMissions();
    const readyCount = state.missions.filter((m) => m.current >= m.target && !m.claimed).length;
    const allClaimed = state.missions.every((m) => m.claimed);
    const badgeText = allClaimed
      ? t('resultsQuestsAllDone')
      : readyCount > 0
        ? t('resultsQuestsReady', { count: readyCount })
        : t('dailyMissionsSubtitle');
    return `
      <div class="results-quests-head">
        <h3 class="ranking-title">${t('resultsQuestsTitle')}</h3>
        <span class="results-quests-badge ${readyCount > 0 ? 'is-ready' : ''}">${badgeText}</span>
      </div>
      <div class="results-quests-list">
        ${state.missions
          .map((m) => {
            const pct = Math.min(100, Math.round((m.current / Math.max(1, m.target)) * 100));
            const isDone = m.current >= m.target;
            const canClaim = isDone && !m.claimed;
            return `
              <div class="results-quest-row ${isDone ? 'is-done' : ''} ${m.claimed ? 'is-claimed' : ''}">
                <div class="results-quest-main">
                  <div class="results-quest-top">
                    <span class="results-quest-name">${missionLabels[m.id] || m.id}</span>
                    <span class="results-quest-progress tabular-nums">${m.current}/${m.target}</span>
                  </div>
                  <div class="results-quest-bar"><div style="width:${pct}%"></div></div>
                </div>
                <button type="button" class="results-quest-btn" data-mission-id="${m.id}" ${canClaim ? '' : 'disabled'}>
                  ${m.claimed ? '✓' : canClaim ? `+${m.rewardAmount} XP` : `${m.rewardAmount} XP`}
                </button>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  };

  const unlockedBadgesHtml =
    newlyUnlockedDefs.length > 0
      ? `
      <div class="results-achievements-card" id="results-achievements-card" role="region" aria-label="${t('resultsAchievementsTitle')}">
        <div class="results-achievements-head">
          <h3 class="ranking-title">${t('resultsAchievementsTitle')}</h3>
          <button type="button" class="results-achievements-link" id="btn-results-profile">${t('resultsViewProfileBtn')}</button>
        </div>
        <div class="results-achievements-list">
          ${newlyUnlockedDefs
            .map((ach) => {
              const loc = getLocalizedAchievement(ach.id);
              const guardianLoc = getLocalizedGuardian(ach.guardianStyle);
              const guardianHero = getCreatureHeroPath(ach.guardianStyle);
              return `
                <div class="results-achievement-chip tier-${ach.tier.toLowerCase()}" style="--badge-accent: ${ach.accentColor};">
                  <span class="results-achievement-icon">
                    <img src="${guardianHero}" alt="${guardianLoc.name}" class="achievement-guardian-img" />
                    <span class="achievement-emblem-sigil" aria-hidden="true">${ach.iconSvg}</span>
                  </span>
                  <div class="results-achievement-copy">
                    <span class="results-achievement-tier">${getLocalizedAchievementTier(ach.tier)} · ${guardianLoc.name}</span>
                    <strong class="results-achievement-name">${loc.title}</strong>
                    <span class="results-achievement-desc">${loc.desc}</span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `
      : '';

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
        ${tourneyMontageReplayHtml}
        ${tourneyBracketHtml}
        ${secondChanceHtml}

        <div class="ranking-card">
          <h3 class="ranking-title">${t('resultsStandings')}</h3>
          <div class="ranking-list" id="ranking-list">
            ${sortedPlayers
              .map((player, idx) => {
                const isWin = winner ? player.id === winner.id : idx === 0;
                const totalPieces = player.pieces?.length || 4;
                const guardianMeta = getLocalizedGuardian(player.pieceStyle);
                return `
                  <div class="ranking-item ${isWin ? 'winner' : ''}">
                    <div class="ranking-pos tabular-nums">${formatOrdinalRank(idx + 1)}</div>
                    <div class="ranking-avatar" style="border-color: var(--${player.color.toLowerCase()}-player);">
                      <img src="${getCreatureHeroPath(player.pieceStyle)}" alt="${guardianMeta.name}" />
                    </div>
                    <div class="ranking-name-group">
                      <span class="ranking-player-name">${player.name}</span>
                      <span class="ranking-player-type">${
                        player.type === 'HUMAN' ? t('resultsHumanLabel') : t('resultsBotLabel')
                      } · ${t('resultsCapturesInline', { count: player.stats?.piecesCaptured ?? 0 })}</span>
                    </div>
                    <div class="ranking-stats-mini tabular-nums">
                      <span>${t('resultsPiecesInline', {
                        done: player.stats?.piecesFinished ?? 0,
                        total: totalPieces,
                      })}</span>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="results-col-right">
          <section class="results-xp-card ${levelsGained > 0 ? 'has-levelup' : ''}" aria-label="${t('resultsXpTitle')}">
            <div class="results-xp-head">
              <h3 class="ranking-title">${t('resultsXpTitle')}</h3>
              <span class="results-xp-gain tabular-nums" id="results-xp-gain" data-target="${xpAwarded}">${t('resultsXpGain', { xp: 0 })}</span>
            </div>

            <div class="results-rewards-pills">
              <span class="results-crowns-pill tabular-nums" id="results-crowns-gain">👑 ${t('resultsCrownsGain', { count: totalCrownsThisMatch })}</span>
              ${
                rewardCalc.nextWinStreak >= 2
                  ? `<span class="results-streak-pill tabular-nums">${t('resultsStreakBadge', { count: rewardCalc.nextWinStreak })}</span>`
                  : ''
              }
              ${
                rewardCalc.isFirstDailyWin
                  ? `<span class="results-daily-pill">★ ${t('resultsFirstDailyWin')}</span>`
                  : ''
              }
            </div>

            <div class="results-xp-breakdown" aria-label="${t('resultsXpTitle')}">
              ${rewardCalc.breakdown
                .map(
                  (item) =>
                    `<span class="results-xp-chip tabular-nums"><span>${t(item.labelKey as Parameters<typeof t>[0], item.params)}</span><strong>+${item.amount}</strong></span>`
                )
                .join('')}
            </div>

            <div class="results-xp-level-row">
              <span class="results-xp-level" id="results-xp-level">${t('resultsLevelShort', { level: nextProgression.level })}</span>
              <span class="results-rank-chip" id="results-rank-chip" style="--rank-accent:${currentRank.accent};">
                <span aria-hidden="true">${currentRank.glyph}</span>
                <span>${lang === 'en-US' ? currentRank.nameEn : currentRank.name}</span>
              </span>
              ${levelsGained > 0 ? `<span class="results-xp-levelup">${t('resultsLevelUp')}</span>` : ''}
            </div>
            <div class="results-xp-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${xpInfo.percent}">
              <div class="results-xp-fill" id="results-xp-fill" style="width: ${oldXpInfo.percent}%;"></div>
            </div>
            <div class="results-xp-foot">
              <span class="results-xp-progress tabular-nums" id="results-xp-progress">${
                xpInfo.xpRequired > 0
                  ? t('resultsXpProgress', { xp: xpInfo.xp, next: xpInfo.xpRequired })
                  : t('resultsXpMax')
              }</span>
              <span class="results-xp-goal tabular-nums" id="results-xp-goal">${
                nextMilestoneInline ? `${goalText} · ${nextMilestoneInline}` : goalText
              }</span>
            </div>
          </section>

          <section class="results-quests-card" id="results-quests-card" aria-label="${t('resultsQuestsTitle')}">
            ${renderDailyQuestsBody()}
          </section>
        </div>

        ${unlockedBadgesHtml}

        <details class="results-details-accordion" id="results-details-accordion">
          <summary class="results-details-summary">
            <span class="results-details-summary-copy">
              <strong>${t('resultsDetailsToggle')}</strong>
              <span>${t('resultsDetailsSummary')}</span>
            </span>
            <span class="results-details-chevron" aria-hidden="true">▾</span>
          </summary>

          <div class="results-details-body">
            <div class="results-details-tabs" role="tablist" aria-label="${t('resultsDetailsToggle')}">
              <button type="button" class="results-detail-tab is-active" role="tab" aria-selected="true" data-detail-tab="stats">${t('resultsTabStats')}</button>
              <button type="button" class="results-detail-tab" role="tab" aria-selected="false" data-detail-tab="dice">${t('resultsTabDice')}</button>
              <button type="button" class="results-detail-tab" role="tab" aria-selected="false" data-detail-tab="guardians">${t('resultsTabGuardians')}</button>
            </div>

            <div class="results-detail-pane" data-detail-pane="stats">
              <div class="match-stats-grid">
                <div class="stat-metric-card">
                  <span class="stat-num tabular-nums">${formatMatchDuration(elapsedMs)}</span>
                  <span class="stat-lbl">${t('resultsTime')}</span>
                </div>
                <div class="stat-metric-card">
                  <span class="stat-num tabular-nums" id="results-stat-turns" data-target="${totalTurns}">${totalTurns}</span>
                  <span class="stat-lbl">${totalTurns === 1 ? t('resultsTurnSingular') : t('resultsTurns')}</span>
                </div>
                <div class="stat-metric-card">
                  <span class="stat-num tabular-nums stat-num-kills" id="results-stat-captures" data-target="${humanCaptures}">${humanCaptures}</span>
                  <span class="stat-lbl">${t('resultsCaptures')}</span>
                </div>
                <div class="stat-metric-card">
                  <span class="stat-num tabular-nums stat-num-deaths" id="results-stat-deaths" data-target="${humanDeaths}">${humanDeaths}</span>
                  <span class="stat-lbl">${t('resultsDeaths')}</span>
                </div>
              </div>
            </div>

            <div class="results-detail-pane" data-detail-pane="dice" hidden>
              <div class="results-detail-header">
                <h3 class="ranking-title">${t('resultsDiceTitle')}</h3>
                <div class="dice-summary-pills tabular-nums">
                  <span>${t('resultsTotalRolls', { count: diceStats.total })}</span>
                  <span>${t('resultsAvgRoll', { avg: diceStats.average.toFixed(1) })}</span>
                  <span>${t('resultsSixesLabel', { count: diceStats.sixes })}</span>
                </div>
              </div>
              <div class="dice-hist-grid" role="img" aria-label="${t('resultsDiceTitle')}">
                ${diceStats.counts
                  .map((count, i) => {
                    const face = i + 1;
                    const pct = diceStats.total > 0 ? Math.round((count / diceStats.total) * 100) : 0;
                    const heightPct = diceStats.total > 0 ? Math.max(8, Math.round((count / diceStats.maxCount) * 100)) : 6;
                    return `
                      <div class="dice-hist-col ${face === 6 ? 'is-six' : ''}">
                        <span class="dice-hist-count tabular-nums">${count}</span>
                        <div class="dice-hist-track">
                          <div class="dice-hist-bar" style="height: ${heightPct}%;"></div>
                        </div>
                        <span class="dice-hist-face tabular-nums">${face}</span>
                        <span class="dice-hist-pct tabular-nums">${pct}%</span>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <div class="results-detail-pane" data-detail-pane="guardians" hidden>
              ${
                playedGuardians.length === 0
                  ? `<p class="guardian-mastery-empty">${t('resultsGuardianEmpty')}</p>`
                  : `
                <div class="guardian-mastery-list">
                  ${playedGuardians
                    .map(([styleId, rec]) => {
                      const pct = Math.round((rec.wins / Math.max(1, rec.gamesPlayed)) * 100);
                      const loc = getLocalizedGuardian(styleId);
                      const isCurrent = primaryHuman?.pieceStyle === styleId;
                      return `
                        <div class="guardian-mastery-row ${isCurrent ? 'is-current' : ''}">
                          <img class="guardian-mastery-icon" src="${getCreatureHeroPath(styleId)}" alt="${loc.name}" />
                          <div class="guardian-mastery-meta">
                            <div class="guardian-mastery-top">
                              <span class="guardian-mastery-name">${loc.name}</span>
                              <span class="guardian-mastery-pct tabular-nums">${t('resultsWinRate', { pct })}</span>
                            </div>
                            <div class="guardian-mastery-bar-track">
                              <div class="guardian-mastery-bar-fill" style="width: ${pct}%;"></div>
                            </div>
                            <span class="guardian-mastery-sub tabular-nums">${t('resultsRecordInline', {
                              wins: rec.wins,
                              matches: rec.gamesPlayed,
                            })} · ${t('resultsCapturesShort', { count: rec.captures })}</span>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              `
              }
            </div>
          </div>
        </details>
      </main>

      <footer class="results-footer">
        ${
          isTournament
            ? `
          <button class="btn-primary" id="btn-tourney-advance" ${canAdvance ? '' : 'hidden'}>
            <span id="btn-tourney-advance-label">${t('tourneyAdvanceBtn', { stage: nextStageLabel })}</span>
          </button>
          <button class="btn-primary" id="btn-results-rematch" ${canAdvance || canSecondChance ? 'hidden' : ''}>
            <span>${t('tourneyRematchBtn')}</span>
          </button>
        `
            : `
          <button class="btn-primary" id="btn-results-rematch">
            <span>${t('resultsPlayAgain')}</span>
          </button>
        `
        }
        <button class="btn-secondary" id="btn-results-menu" style="width: 100%;">
          <span>${t('resultsMainMenu')}</span>
        </button>
      </footer>
    </div>
  `;

  // Continuous fluttering confetti ribbon celebration on the Results screen
  const canvas = container.querySelector('#results-confetti-canvas') as HTMLCanvasElement;
  let confettiRaf = 0;

  const stopConfetti = () => {
    if (confettiRaf) {
      cancelAnimationFrame(confettiRaf);
      confettiRaf = 0;
    }
  };

  if (canvas) {
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = container.clientWidth || window.innerWidth;
      canvas.height = container.clientHeight || window.innerHeight;
    };
    setTimeout(resize, 40);

    const palette = ['#f4da7e', '#d4af37', '#e63946', '#22c55e', '#3b82f6', '#fbf7ee'];
    const ribbons = Array.from({ length: 56 }, () => ({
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
      color: palette[Math.floor(Math.random() * palette.length)],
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

  let closeLevelUpModal: (() => void) | null = null;
  const xpFillEl = container.querySelector('#results-xp-fill') as HTMLElement | null;
  const animateXpBar = () => {
    if (!xpFillEl) return;
    if (levelsGained > 0) {
      xpFillEl.style.transition = 'width 460ms cubic-bezier(0.22, 1, 0.36, 1)';
      xpFillEl.style.width = '100%';
      setTimeout(() => {
        if (!document.body.contains(container)) return;
        xpFillEl.style.transition = 'none';
        xpFillEl.style.width = '0%';
        requestAnimationFrame(() => {
          xpFillEl.style.transition = 'width 620ms cubic-bezier(0.22, 1, 0.36, 1)';
          xpFillEl.style.width = `${xpInfo.percent}%`;
        });
      }, 480);
    } else {
      xpFillEl.style.transition = 'width 760ms cubic-bezier(0.22, 1, 0.36, 1)';
      xpFillEl.style.width = `${xpInfo.percent}%`;
    }
  };

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const animateCountUp = (el: HTMLElement | null, target: number, format: (v: number) => string, duration = 680) => {
    if (!el) return;
    if (prefersReducedMotion || target <= 0) {
      el.textContent = format(target);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      if (!document.body.contains(container)) return;
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = format(Math.round(target * eased));
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = format(target);
      }
    };
    requestAnimationFrame(tick);
  };

  setTimeout(() => {
    if (!document.body.contains(container)) return;
    animateXpBar();
    animateCountUp(
      container.querySelector('#results-xp-gain') as HTMLElement | null,
      xpAwarded,
      (v) => t('resultsXpGain', { xp: v }),
      760
    );
    animateCountUp(
      container.querySelector('#results-stat-turns') as HTMLElement | null,
      totalTurns,
      (v) => String(v),
      640
    );
    animateCountUp(
      container.querySelector('#results-stat-captures') as HTMLElement | null,
      humanCaptures,
      (v) => String(v),
      620
    );
    animateCountUp(
      container.querySelector('#results-stat-deaths') as HTMLElement | null,
      humanDeaths,
      (v) => String(v),
      620
    );
    if (isTournament) {
      if (isChampion) {
        audio.playSfx('confettiPop');
        haptic.success();
      } else if (canAdvance) {
        audio.playSfx('bracketAdvance');
        haptic.success();
      } else if (!canSecondChance) {
        audio.playSfx('tourneyEliminated');
      } else {
        audio.playSfx('confettiPop');
      }
    } else {
      audio.playSfx('confettiPop');
      if (isHumanWinner) haptic.success();
    }
  }, 160);

  if (levelsGained > 0) {
    setTimeout(() => {
      if (!document.body.contains(container)) return;
      closeLevelUpModal = showLevelUpModal({
        oldLevel,
        newLevel: nextProgression.level,
        milestoneUnlocked,
        milestonesUnlocked,
        perksUnlocked,
        rankUps,
        crownsAwarded,
        xpGained: xpAwarded,
        xpPercentAfter: xpInfo.percent,
        onViewCollection: () => {
          stopConfetti();
          closeActiveMontage();
          if (tourneyState && (tourneyState.status === 'CHAMPION' || tourneyState.status === 'ELIMINATED')) {
            storage.clearTournamentState();
          }
          nav.navigate('COLLECTION', { initialTab: 'cosmetics' });
        },
      });
    }, 640);
  }

  let activeMontage: TournamentMontageController | null = null;
  const closeActiveMontage = () => {
    if (!activeMontage) return;
    const ref = activeMontage;
    activeMontage = null;
    ref.dismiss();
  };

  const launchChampionMontage = () => {
    if (defeatedOpponents.length === 0 || !document.body.contains(container)) return;
    closeActiveMontage();
    activeMontage = showTournamentVictoryMontage({
      victories: defeatedOpponents,
      onComplete: () => {
        activeMontage = null;
      },
    });
  };

  if (isTournament && isChampion && defeatedOpponents.length > 0) {
    window.setTimeout(() => {
      if (!document.body.contains(container)) return;
      launchChampionMontage();
    }, 320);
  }

  container.querySelector('#btn-replay-tourney-montage')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    launchChampionMontage();
  });

  const launchTournamentStageMatch = (stateToRun: TournamentState) => {
    closeActiveMontage();
    const config = buildTournamentMatchConfig(stateToRun);
    const players = stateToRun.seats.map((seat) =>
      createPlayer(
        `player-${seat.color.toLowerCase()}`,
        seat.name,
        seat.color,
        seat.type,
        config.piecesPerPlayer,
        seat.pieceStyle,
        undefined
      )
    );
    stopConfetti();
    nav.navigate('GAME', { config, players, forceReload: true });
  };

  const advanceBtn = container.querySelector('#btn-tourney-advance') as HTMLButtonElement | null;
  const rematchBtn = container.querySelector('#btn-results-rematch') as HTMLButtonElement | null;

  container.querySelector('#btn-second-chance-roll')?.addEventListener('click', () => {
    if (!tourneyState) return;
    haptic.medium();
    const rng = RandomService.getInstance();
    const humanRoll = rng.rollDie();
    const botRoll = rng.rollDie();
    const { won, nextState } = resolveSecondChanceDuel(tourneyState, humanRoll, botRoll);
    tourneyState = nextState;
    storage.saveTournamentState(nextState);

    const duelReadout = container.querySelector('#tourney-duel-readout') as HTMLElement | null;
    const scActions = container.querySelector('#tourney-sc-actions') as HTMLElement | null;
    if (scActions) scActions.hidden = true;
    if (duelReadout) {
      duelReadout.hidden = false;
      duelReadout.className = `tourney-duel-readout ${won ? 'won' : 'lost'}`;
      duelReadout.innerHTML = `
        <strong>${t('tourneyDiceCompare', { you: humanRoll, bot: botRoll })}</strong>
        <span>${won ? t('tourneySecondChanceWin') : t('tourneySecondChanceLoss')}</span>
      `;
    }

    if (won) {
      audio.playSfx('victory');
      haptic.success();
      const advLabel = container.querySelector('#btn-tourney-advance-label');
      if (advLabel) advLabel.textContent = t('tourneyAdvanceBtn', { stage: t('tourneyStageSemi') });
      if (advanceBtn) advanceBtn.hidden = false;
    } else {
      audio.playSfx('button');
      if (rematchBtn) rematchBtn.hidden = false;
    }
  });

  container.querySelector('#btn-second-chance-exit')?.addEventListener('click', () => {
    stopConfetti();
    audio.playSfx('button');
    haptic.light();
    storage.clearTournamentState();
    nav.navigate('MODE_SELECT');
  });

  advanceBtn?.addEventListener('click', () => {
    if (!tourneyState) return;
    audio.playSfx('button');
    haptic.medium();
    let targetState = tourneyState;
    if (targetState.status === 'ADVANCE_READY') {
      targetState = advanceTournamentStage(targetState);
      storage.saveTournamentState(targetState);
    }
    launchTournamentStageMatch(targetState);
  });

  rematchBtn?.addEventListener('click', () => {
    stopConfetti();
    closeActiveMontage();
    closeLevelUpModal?.();
    audio.playSfx('button');
    haptic.medium();
    if (isTournament && tourneyState) {
      const freshCup = createTournamentRematchState(tourneyState);
      storage.saveTournamentState(freshCup);
      launchTournamentStageMatch(freshCup);
      return;
    }
    if (data?.config && allPlayers.length >= 2) {
      const freshPlayers = allPlayers.map((p) =>
        createPlayer(
          p.id,
          p.name,
          p.color,
          p.type,
          data.config!.piecesPerPlayer,
          p.pieceStyle,
          undefined
        )
      );
      nav.navigate('GAME', {
        config: { ...data.config },
        players: freshPlayers,
        forceReload: true,
      });
      return;
    }
    nav.navigate('PLAYER_SETUP', { mode: data?.config?.mode || 'Classic' });
  });

  container.querySelector('#btn-results-profile')?.addEventListener('click', () => {
    stopConfetti();
    closeActiveMontage();
    closeLevelUpModal?.();
    audio.playSfx('button');
    haptic.light();
    if (tourneyState && (tourneyState.status === 'CHAMPION' || tourneyState.status === 'ELIMINATED')) {
      storage.clearTournamentState();
    }
    nav.navigate('PROFILE');
  });

  container.querySelector('#btn-results-menu')?.addEventListener('click', () => {
    stopConfetti();
    closeActiveMontage();
    closeLevelUpModal?.();
    audio.playSfx('button');
    haptic.light();
    if (tourneyState && (tourneyState.status === 'CHAMPION' || tourneyState.status === 'ELIMINATED')) {
      storage.clearTournamentState();
    }
    nav.navigate('MAIN_MENU');
  });

  // Details accordion tabs (Resumo / Dados / Guardiões)
  const detailTabs = Array.from(container.querySelectorAll<HTMLButtonElement>('.results-detail-tab'));
  const detailPanes = Array.from(container.querySelectorAll<HTMLElement>('.results-detail-pane'));
  detailTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.detailTab;
      if (!target) return;
      audio.playSfx('button');
      haptic.light();
      detailTabs.forEach((btn) => {
        const active = btn.dataset.detailTab === target;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      detailPanes.forEach((pane) => {
        pane.hidden = pane.dataset.detailPane !== target;
      });
    });
  });

  // Live Daily Quest claim right from Results
  const questsCard = container.querySelector('#results-quests-card') as HTMLElement | null;
  const bindQuestClaimButtons = () => {
    questsCard?.querySelectorAll<HTMLButtonElement>('.results-quest-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.missionId as DailyMissionId;
        const res = claimMissionReward(storage.getDailyMissions(), id);
        if (!res.reward) return;
        const prevProg = storage.getProgression();
        const awarded = awardXp(prevProg, res.reward.amount);
        storage.saveProgression(awarded.nextProgression);
        storage.saveDailyMissions(res.nextState);
        audio.playSfx('confettiPop');
        haptic.success();

        const updatedXp = getXpProgress(awarded.nextProgression);
        const updatedRank = getRankForLevel(awarded.nextProgression.level);
        const levelEl = container.querySelector('#results-xp-level');
        const rankEl = container.querySelector('#results-rank-chip') as HTMLElement | null;
        const progEl = container.querySelector('#results-xp-progress');
        const fillEl = container.querySelector('#results-xp-fill') as HTMLElement | null;
        const goalEl = container.querySelector('#results-xp-goal');
        if (levelEl) levelEl.textContent = t('resultsLevelShort', { level: awarded.nextProgression.level });
        if (rankEl) {
          rankEl.style.setProperty('--rank-accent', updatedRank.accent);
          rankEl.innerHTML = `<span aria-hidden="true">${updatedRank.glyph}</span><span>${lang === 'en-US' ? updatedRank.nameEn : updatedRank.name}</span>`;
        }
        if (progEl) {
          progEl.textContent =
            updatedXp.xpRequired > 0
              ? t('resultsXpProgress', { xp: updatedXp.xp, next: updatedXp.xpRequired })
              : t('resultsXpMax');
        }
        if (fillEl) fillEl.style.width = `${updatedXp.percent}%`;
        if (goalEl) {
          const nextRew = getNextRewardAfterLevel(awarded.nextProgression.level);
          const rem = updatedXp.xpRequired > 0 ? Math.max(0, updatedXp.xpRequired - updatedXp.xp) : 0;
          const baseGoal =
            updatedXp.xpRequired > 0
              ? t('resultsMotivationNextLevel', { xp: rem, level: awarded.nextProgression.level + 1 })
              : t('resultsMotivationMax');
          const nextM = nextRew
            ? `${nextRew.glyph} ${lang === 'en-US' ? nextRew.nameEn : nextRew.name} · Nv.${nextRew.level}`
            : '';
          goalEl.textContent = nextM ? `${baseGoal} · ${nextM}` : baseGoal;
        }

        if (questsCard) {
          questsCard.innerHTML = renderDailyQuestsBody();
          bindQuestClaimButtons();
        }

        const toast = document.createElement('div');
        toast.className = 'quick-toast';
        toast.textContent = t('dailyMissionToast', { xp: res.reward.amount });
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2400);

        if (awarded.levelsGained > 0) {
          closeLevelUpModal = showLevelUpModal({
            oldLevel: prevProg.level,
            newLevel: awarded.nextProgression.level,
            milestoneUnlocked: awarded.milestoneUnlocked,
            milestonesUnlocked: awarded.milestonesUnlocked,
            perksUnlocked: awarded.perksUnlocked,
            rankUps: awarded.rankUps,
            crownsAwarded: awarded.crownsAwarded,
            xpGained: res.reward.amount,
            xpPercentAfter: updatedXp.percent,
            onViewCollection: () => {
              stopConfetti();
              closeActiveMontage();
              nav.navigate('COLLECTION', { initialTab: 'cosmetics' });
            },
          });
        }
      });
    });
  };
  bindQuestClaimButtons();

  return container;
}
