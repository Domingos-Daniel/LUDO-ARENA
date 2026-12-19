import { Player } from '../../game/players/Player';
import { GameConfig } from '../../game/core/GameConfig';
import { getCreatureHeroPath } from '../../game/board/PieceCatalog';
import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { formatOrdinalRank, getLocalizedGuardian, t } from '../../services/I18nService';

export interface ResultsScreenData {
  winner: Player;
  rankings: Player[];
  allPlayers: Player[];
  totalTurns: number;
  config?: GameConfig;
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
  const winnerCaptures = winner?.stats?.piecesCaptured ?? 0;
  const winnerSixes = winner?.stats?.sixesRolled ?? 0;

  container.innerHTML = `
    <canvas class="results-confetti-canvas" id="results-confetti-canvas" aria-hidden="true"></canvas>
    <div class="results-inner">
      <header class="results-header">
        <div class="trophy-badge">
          ${CROWN_SVG}
        </div>
        <h1 class="results-headline">${isHumanWinner ? t('resultsVictoryTitle') : t('resultsGameOverTitle')}</h1>
        <p class="results-sub">${
          winner?.name ? t('resultsWinnerSub', { name: winner.name }) : t('resultsFallbackSub')
        }</p>
      </header>

      <main class="results-body">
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

        <div class="match-stats-grid">
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${totalTurns}</span>
            <span class="stat-lbl">${t('resultsTurns')}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${winnerCaptures}</span>
            <span class="stat-lbl">${t('resultsCaptures')}</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${winnerSixes}</span>
            <span class="stat-lbl">${t('resultsSixes')}</span>
          </div>
        </div>
      </main>

      <footer class="results-footer">
        <button class="btn-primary" id="btn-results-rematch">
          <span>${t('resultsPlayAgain')}</span>
        </button>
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

  setTimeout(() => {
    audio.playSfx('confettiPop');
    haptic.success();
  }, 150);

  container.querySelector('#btn-results-rematch')?.addEventListener('click', () => {
    stopConfetti();
    audio.playSfx('button');
    haptic.medium();
    nav.navigate('PLAYER_SETUP', { mode: data?.config?.mode || 'Classic' });
  });

  container.querySelector('#btn-results-menu')?.addEventListener('click', () => {
    stopConfetti();
    audio.playSfx('button');
    haptic.light();
    nav.navigate('MAIN_MENU');
  });

  return container;
}
