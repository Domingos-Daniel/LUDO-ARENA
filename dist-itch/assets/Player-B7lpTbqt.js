import { n as normalizePieceStyleId, D as DEFAULT_BOT_STYLES, z as createInitialPowerSlots } from "./index-CdmhU4g6.js";
function createPlayer(id, name, color, type, piecesCount = 4, pieceStyle, powerHand) {
  const pieces = [];
  for (let i = 0; i < piecesCount; i++) {
    pieces.push({
      id: `${color.toLowerCase()}-piece-${i}`,
      playerId: id,
      color,
      index: i,
      state: "BASE",
      boardPosition: -1,
      homeProgress: -1,
      progress: 0,
      shielded: false,
      frozen: false,
      isWall: false
    });
  }
  const resolvedStyle = pieceStyle ? normalizePieceStyleId(pieceStyle) : type === "HUMAN" ? "PHOENIX" : DEFAULT_BOT_STYLES[color];
  return {
    id,
    name,
    color,
    type,
    avatar: color.toLowerCase(),
    pieceStyle: resolvedStyle,
    pieces,
    powers: createInitialPowerSlots(powerHand),
    usedPowerThisTurn: false,
    activeImpulseBonus: 0,
    furyArmed: false,
    score: 0,
    isWinner: false,
    consecutiveSixes: 0,
    consecutiveBaseMisses: 0,
    guardianDiceCharges: 3,
    pendingExtraRolls: 0,
    revengeTargetIds: [],
    energy: 100,
    overdrive: 0,
    stats: {
      sixesRolled: 0,
      piecesCaptured: 0,
      piecesLost: 0,
      piecesFinished: 0,
      turnsPlayed: 0
    }
  };
}
export {
  createPlayer as c
};
