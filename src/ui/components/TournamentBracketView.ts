import { getCreatureHeroPath } from '../../game/board/PieceCatalog';
import {
  TournamentBracketMatch,
  TournamentStage,
  TournamentState,
  getTournamentBracketSummary,
} from '../../game/modes/TournamentManager';
import { getLocalizedGuardian, t } from '../../services/I18nService';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderEntrantRow(
  state: TournamentState,
  entrantIdx: number | null,
  match: TournamentBracketMatch
): string {
  const bracket = state.bracket!;
  if (entrantIdx == null) {
    return `
      <div class="tourney-entrant is-tbd">
        <span class="tourney-entrant-avatar-placeholder" aria-hidden="true">?</span>
        <span class="tourney-entrant-name">${t('tourneyMatchPending')}</span>
      </div>
    `;
  }
  const entrant = bracket.entrants[entrantIdx];
  const isHuman = entrantIdx === bracket.humanIndex;
  const isWinner = match.winner === entrantIdx;
  const isLoser = match.winner != null && match.winner !== entrantIdx;
  const loc = getLocalizedGuardian(entrant.pieceStyle);
  const label = isHuman
    ? escapeHtml(entrant.name || t('you'))
    : escapeHtml(entrant.name || loc.name);

  return `
    <div class="tourney-entrant ${isHuman ? 'is-human' : ''} ${isWinner ? 'is-winner' : ''} ${isLoser ? 'is-loser' : ''}">
      <img class="tourney-entrant-avatar" src="${getCreatureHeroPath(entrant.pieceStyle)}" alt="${escapeHtml(loc.name)}" loading="lazy" decoding="async" />
      <span class="tourney-entrant-name">${label}</span>
      ${isWinner ? '<span class="tourney-entrant-mark is-win" aria-hidden="true">✓</span>' : isLoser ? '<span class="tourney-entrant-mark is-loss" aria-hidden="true">✕</span>' : ''}
    </div>
  `;
}

function renderMatchCard(state: TournamentState, match: TournamentBracketMatch): string {
  const humanIdx = state.bracket!.humanIndex;
  const involvesHuman = match.a === humanIdx || match.b === humanIdx;
  const isActiveStage = match.round === state.stage && match.winner == null;
  const isNextDuel =
    involvesHuman &&
    ((state.status === 'IN_PROGRESS' && match.round === state.stage && match.winner == null) ||
      (state.status === 'ADVANCE_READY' && match.winner == null && match.a != null && match.b != null));

  return `
    <div class="tourney-match-card ${involvesHuman ? 'is-human-path' : ''} ${isNextDuel ? 'is-next' : ''} ${isActiveStage ? 'is-active-round' : ''} ${match.winner != null ? 'is-done' : ''}">
      ${renderEntrantRow(state, match.a, match)}
      ${renderEntrantRow(state, match.b, match)}
    </div>
  `;
}

export interface TournamentBracketOptions {
  trophiesCount?: number;
}

/**
 * Renders the visual 8-entrant Tournament bracket (Quarters → Semis → Final)
 * plus a VS spotlight card for the human player's next clash.
 */
export function renderTournamentBracketHtml(
  state: TournamentState,
  options: TournamentBracketOptions = {}
): string {
  if (!state.bracket) return '';
  const summary = getTournamentBracketSummary(state);
  if (!summary) return '';

  const bracket = state.bracket;
  const human = bracket.entrants[bracket.humanIndex];
  const humanGuardian = getLocalizedGuardian(human.pieceStyle);
  const nextOpp = summary.nextOpponent;
  const nextOppGuardian = nextOpp ? getLocalizedGuardian(nextOpp.pieceStyle) : null;
  const trophies = options.trophiesCount ?? 0;

  const byRound = (round: TournamentStage) =>
    bracket.matches.filter((m) => m.round === round);

  const spotlightHtml =
    (state.status === 'ADVANCE_READY' || state.status === 'IN_PROGRESS') && nextOpp && nextOppGuardian
      ? `
      <div class="tourney-vs-spotlight" id="tourney-vs-spotlight">
        <span class="tourney-vs-kicker">${t('tourneyNextDuelTitle')}</span>
        <div class="tourney-vs-row">
          <div class="tourney-vs-fighter is-human">
            <img src="${getCreatureHeroPath(human.pieceStyle)}" alt="${escapeHtml(humanGuardian.name)}" />
            <strong>${escapeHtml(human.name || t('you'))}</strong>
          </div>
          <span class="tourney-vs-emblem" aria-hidden="true">VS</span>
          <div class="tourney-vs-fighter is-rival">
            <img src="${getCreatureHeroPath(nextOpp.pieceStyle)}" alt="${escapeHtml(nextOppGuardian.name)}" />
            <strong>${escapeHtml(nextOppGuardian.name)}</strong>
          </div>
        </div>
      </div>
    `
      : '';

  return `
    <section class="tourney-bracket-panel" id="tourney-bracket-panel" aria-label="${t('tourneyBracketTitle')}">
      <div class="tourney-bracket-head">
        <div class="tourney-bracket-title-wrap">
          <h3 class="ranking-title">${t('tourneyBracketTitle')}</h3>
          <span class="tourney-bracket-progress tabular-nums">${t('tourneyWinsProgress', {
            won: summary.matchesWonByHuman,
            total: summary.totalMatchesToCrown,
          })}</span>
        </div>
        <span class="tourney-trophy-pill tabular-nums">🏆 ${t('tourneyTrophiesCount', { count: trophies })}</span>
      </div>

      ${spotlightHtml}

      <div class="tourney-bracket-scroll">
        <div class="tourney-bracket">
          <div class="tourney-round-col ${state.stage === 'ROUND_1' ? 'is-current' : ''}">
            <span class="tourney-round-label">${t('tourneyRoundQF')}</span>
            <div class="tourney-round-matches">
              ${byRound('ROUND_1').map((m) => renderMatchCard(state, m)).join('')}
            </div>
          </div>
          <div class="tourney-round-col ${state.stage === 'SEMIFINAL' ? 'is-current' : ''}">
            <span class="tourney-round-label">${t('tourneyRoundSF')}</span>
            <div class="tourney-round-matches">
              ${byRound('SEMIFINAL').map((m) => renderMatchCard(state, m)).join('')}
            </div>
          </div>
          <div class="tourney-round-col ${state.stage === 'FINAL' ? 'is-current' : ''}">
            <span class="tourney-round-label">${t('tourneyRoundFinal')}</span>
            <div class="tourney-round-matches is-final">
              ${byRound('FINAL').map((m) => renderMatchCard(state, m)).join('')}
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}
