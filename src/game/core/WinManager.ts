import { PieceState } from '../board/PieceState';
import { Player } from '../players/Player';

export class WinManager {
  /**
   * Check if a player has successfully brought all their pieces to FINISHED state
   */
  public checkPlayerWin(player: Player): boolean {
    if (player.pieces.length === 0) return false;
    return player.pieces.every((piece) => piece.state === PieceState.FINISHED);
  }

  /**
   * Update ranks for winners
   */
  public registerWinner(player: Player, finishRankings: string[]): number {
    if (!player.isWinner) {
      player.isWinner = true;
      finishRankings.push(player.id);
      player.rank = finishRankings.length;
    }
    return player.rank!;
  }

  /**
   * Check if game should terminate (only 1 or fewer players still unfinished)
   */
  public isGameComplete(players: Player[], finishRankings: string[]): boolean {
    if (players.length <= 1) return finishRankings.length >= 1;
    const unfinishedCount = players.filter((p) => !p.isWinner).length;
    return unfinishedCount <= 1;
  }
}
