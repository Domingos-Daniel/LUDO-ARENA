import Phaser from 'phaser';
import { GameEngine } from '../../game/core/GameEngine';
import { GameEventType } from '../../game/core/GameEvents';
import { PlayerColor, PieceModel, PieceState } from '../../game/board/PieceState';
import { COLOR_PATHS, MAIN_PATH_GRID_COORDS, SAFE_CELL_INDICES } from '../../game/board/BoardPath';
import {
  PAWN_PALETTES,
  DEFAULT_BOT_STYLES,
  PieceStyleId,
  normalizePieceStyleId,
} from '../../game/board/PieceCatalog';
import {
  AnimationState,
  GUARDIANS_MANIFEST,
  GUARDIAN_IDS,
  GuardianConfig,
  GuardianId,
  getAtlasJsonPath,
  getAtlasTextureKey,
  getFatalitySheetTextureKey,
  getGuardianConfig,
  normalizeGuardianId,
} from '../../game/board/guardians.config';
import { ActiveFatalitySequence } from '../../game/fatality/FatalityDirector';
import { AudioService, SoundEffect } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';

interface PieceVisual {
  pieceId: string;
  styleId: PieceStyleId;
  color: PlayerColor;
  container: Phaser.GameObjects.Container;
  pawnBody: Phaser.GameObjects.Container;
  pawnSprite: Phaser.GameObjects.Sprite;
  teamBase: Phaser.GameObjects.Graphics;
  shadow: Phaser.GameObjects.Ellipse;
  glowRing: Phaser.GameObjects.Arc;
  restX: number;
  restY: number;
  restScale: number;
  activeAnimState?: AnimationState;
  activeBoxSize?: number;
  livingTween?: Phaser.Tweens.Tween;
  shadowTween?: Phaser.Tweens.Tween;
  pieceIndex: number;
  badge?: Phaser.GameObjects.Container;
  badgeText?: Phaser.GameObjects.Text;
  shieldGraphic?: Phaser.GameObjects.Graphics;
}

export class BoardScene extends Phaser.Scene {
  private engine!: GameEngine;
  private boardLayer!: Phaser.GameObjects.Container;
  private piecesLayer!: Phaser.GameObjects.Container;
  private effectsLayer!: Phaser.GameObjects.Container;
  private pieceVisuals: Map<string, PieceVisual> = new Map();
  private previewDots: Phaser.GameObjects.GameObject[] = [];
  private reachableMarkers: Phaser.GameObjects.GameObject[] = [];
  private boardSize = 720;
  private cellSize = 48;
  private baseCameraZoom = 1;

  // Active Fatality tracking for clean skip/cancel restoration
  private fatalityVignette: Phaser.GameObjects.Rectangle | null = null;
  private fatalityNodes: Phaser.GameObjects.GameObject[] = [];
  private fatalityTimers: Phaser.Time.TimerEvent[] = [];
  private activeFatalityAttackerId?: string;
  private activeFatalityOriginalStyle?: PieceStyleId;
  private activeFatalityVictimId?: string;
  private activeFatalityJubileeIds: string[] = [];
  private activeFatalityImpactCoord: { x: number; y: number } | null = null;
  private climaxVisualPlayed = false;

  constructor() {
    super({ key: 'BoardScene' });
  }

  public init(data: { engine: GameEngine }): void {
    this.engine = data.engine;
    this.boardSize = this.engine.getBoardModel().size;
    this.cellSize = this.boardSize / 15;
  }

  public preload(): void {
    GUARDIAN_IDS.forEach((gid) => {
      const manifest = GUARDIANS_MANIFEST[gid];
      const baseAtlasKey = getAtlasTextureKey(gid);
      if (!this.textures.exists(baseAtlasKey)) {
        this.load.atlas(baseAtlasKey, manifest.assets.baseAtlas, getAtlasJsonPath(manifest.assets.baseAtlas));
      }

      const fatalitySheetKey = getFatalitySheetTextureKey(gid);
      if (!this.textures.exists(fatalitySheetKey)) {
        this.load.atlas(
          fatalitySheetKey,
          manifest.assets.fatalitySheet,
          getAtlasJsonPath(manifest.assets.fatalitySheet)
        );
      }

      const legacyCfg = getGuardianConfig(gid);
      legacyCfg.fatalityFrames.forEach((frame) => {
        if (!this.textures.exists(frame.key)) {
          this.load.image(frame.key, frame.path);
        }
      });
    });
  }

  public create(): void {
    this.boardLayer = this.add.container(0, 0);
    this.effectsLayer = this.add.container(0, 0);
    this.piecesLayer = this.add.container(0, 0);

    this.ensureProceduralTextures();
    this.drawBoardBackground();
    this.drawBases();
    this.drawMainPathCells();
    this.drawHomeColumns();
    this.drawCenterVictoryTriangle();
    this.createGuardianArenaAmbience();

    this.registerGuardianAnimations();
    this.createPieces();
    this.updateAllPiecePositions();
    this.setupEngineEventListeners();

    this.scale.on('resize', this.handleResize, this);
    this.handleResize();
  }

  private handleResize(): void {
    const cam = this.cameras.main;
    if (!cam) return;

    const width = this.scale.width;
    const height = this.scale.height;
    const frameSpan = this.boardSize + 52;
    const availW = Math.max(200, width - 12);
    const availH = Math.max(200, height - 12);
    const scale = Math.min(availW / frameSpan, availH / frameSpan);

    this.baseCameraZoom = scale;
    if (!this.engine?.isInputBlocked()) {
      cam.setZoom(scale);
      cam.centerOn(this.boardSize / 2, this.boardSize / 2);
    }
  }

  /**
   * Generates supersampled Canvas2D textures for Exotic Realms obsidian bed, themed guardian courtyards, and center vortex
   */
  private ensureProceduralTextures(): void {
    this.createAstralBedTexture();
    this.createCenterVortexTexture();
    GUARDIAN_IDS.forEach((gid) => this.createRealmCourtyardTextureForGuardian(gid));
  }

  private createAstralBedTexture(): void {
    const key = 'ludo-astral-bed';
    if (this.textures.exists(key)) return;

    const tex = this.textures.createCanvas(key, this.boardSize, this.boardSize);
    if (!tex) return;
    const ctx = tex.getContext();

    // Deep sculpted slate-obsidian stone bed behind all cells
    const baseGrad = ctx.createRadialGradient(
      this.boardSize * 0.5,
      this.boardSize * 0.5,
      this.boardSize * 0.06,
      this.boardSize * 0.5,
      this.boardSize * 0.5,
      this.boardSize * 0.78
    );
    baseGrad.addColorStop(0, '#162338');
    baseGrad.addColorStop(0.55, '#0e1728');
    baseGrad.addColorStop(1, '#080e1a');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, this.boardSize, this.boardSize);

    // Subtle stone slab grain
    for (let y = 0; y < this.boardSize; y += 5) {
      const alpha = ((y * 17) % 10) / 320;
      ctx.fillStyle = y % 10 === 0 ? `rgba(212, 175, 55, ${alpha})` : `rgba(2, 6, 14, ${alpha * 2.2})`;
      ctx.fillRect(0, y, this.boardSize, 1.5);
    }

    tex.refresh();
  }

  private createCenterVortexTexture(): void {
    const key = 'ludo-center-vortex';
    if (this.textures.exists(key)) return;

    const size = 160;
    const cx = size / 2;
    const cy = size / 2;
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();

    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
    grad.addColorStop(0, '#e0f2fe');
    grad.addColorStop(0.22, '#38bdf8');
    grad.addColorStop(0.56, '#0369a1');
    grad.addColorStop(0.84, '#0c2340');
    grad.addColorStop(1, 'rgba(6, 15, 32, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Swirling arcane energy ribbons
    for (let arm = 0; arm < 4; arm++) {
      const baseAngle = (arm * Math.PI) / 2;
      ctx.strokeStyle = arm % 2 === 0 ? 'rgba(186, 230, 253, 0.72)' : 'rgba(253, 230, 138, 0.42)';
      ctx.lineWidth = arm % 2 === 0 ? 2.6 : 1.6;
      ctx.beginPath();
      for (let t = 0; t <= 24; t++) {
        const p = t / 24;
        const r = 10 + p * (size * 0.34);
        const angle = baseAngle + p * Math.PI * 1.45;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Concentric arcane ripples
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.3;
    [24, 38, 52].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    tex.refresh();
  }

  private createRealmCourtyardTextureForGuardian(gid: GuardianId): void {
    const key = `ludo-courtyard-${gid}`;
    if (this.textures.exists(key)) return;

    const size = Math.round(this.cellSize * 6);
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    const cx = size * 0.5;
    const cy = size * 0.5;

    if (gid === 'solar-phoenix') {
      // Scorched volcanic basalt cracked with glowing molten magma rivers + 4 corner braziers
      const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, size * 0.7);
      bg.addColorStop(0, '#3f1508');
      bg.addColorStop(0.55, '#1d0d08');
      bg.addColorStop(1, '#0e0706');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Lava cracks radiating across obsidian plates
      const cracks = [
        [[0.08, 0.52], [0.28, 0.46], [0.5, 0.5], [0.74, 0.56], [0.94, 0.48]],
        [[0.52, 0.06], [0.46, 0.3], [0.5, 0.5], [0.54, 0.72], [0.48, 0.94]],
        [[0.16, 0.16], [0.34, 0.36], [0.5, 0.5], [0.68, 0.66], [0.84, 0.84]],
        [[0.84, 0.16], [0.64, 0.35], [0.5, 0.5], [0.32, 0.68], [0.15, 0.84]],
      ];
      cracks.forEach((pts) => {
        ctx.strokeStyle = 'rgba(234, 88, 12, 0.45)';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        pts.forEach(([rx, ry], i) => (i === 0 ? ctx.moveTo(rx * size, ry * size) : ctx.lineTo(rx * size, ry * size)));
        ctx.stroke();

        ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });

      // Central ember ring
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.5)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.25, 0, Math.PI * 2);
      ctx.stroke();

      // 4 glowing corner temple braziers
      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const bx = rx * size;
        const by = ry * size;
        const glow = ctx.createRadialGradient(bx, by, 2, bx, by, 22);
        glow.addColorStop(0, '#fef08a');
        glow.addColorStop(0.35, 'rgba(249, 115, 22, 0.85)');
        glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (gid === 'venomous-wyrm') {
      // Mossy jade temple courtyard with carved circular steps & glowing corner lotus blossoms
      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.72);
      bg.addColorStop(0, '#224c35');
      bg.addColorStop(0.55, '#153223');
      bg.addColorStop(1, '#0b1c14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Stone paver blocks + mossy mortar
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.13)';
      ctx.lineWidth = 1.4;
      for (let i = Math.round(size / 4); i < size; i += Math.round(size / 4)) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
      }

      // Carved temple sanctum rings
      ctx.strokeStyle = 'rgba(134, 239, 172, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.15, 0, Math.PI * 2);
      ctx.stroke();

      // Corner glowing lotus blossoms
      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const lx = rx * size;
        const ly = ry * size;
        const lotusGlow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
        lotusGlow.addColorStop(0, 'rgba(187, 247, 208, 0.9)');
        lotusGlow.addColorStop(0.45, 'rgba(52, 211, 153, 0.45)');
        lotusGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = lotusGlow;
        ctx.beginPath();
        ctx.arc(lx, ly, 24, 0, Math.PI * 2);
        ctx.fill();

        for (let p = 0; p < 6; p++) {
          const ang = (p * Math.PI) / 3;
          ctx.fillStyle = 'rgba(167, 243, 208, 0.72)';
          ctx.beginPath();
          ctx.ellipse(
            lx + Math.cos(ang) * 6,
            ly + Math.sin(ang) * 6,
            6.5,
            3.2,
            ang,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      });
    } else if (gid === 'void-leviathan') {
      // Abyssal deep-ocean sanctum with luminous cyan mist rings & central spiral whirlpool
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, '#164568');
      bg.addColorStop(0.5, '#0d2942');
      bg.addColorStop(1, '#071626');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Abyssal water swirl in center
      for (let arm = 0; arm < 3; arm++) {
        const base = (arm * Math.PI * 2) / 3;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let t = 0; t <= 22; t++) {
          const p = t / 22;
          const r = 6 + p * (size * 0.24);
          const ang = base + p * Math.PI * 1.6;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Outer sunken pool ring
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
      ctx.stroke();

      // Corner aqua mist orbs
      [[0.12, 0.5], [0.88, 0.5], [0.5, 0.12], [0.5, 0.88]].forEach(([rx, ry]) => {
        const wx = rx * size;
        const wy = ry * size;
        const mist = ctx.createRadialGradient(wx, wy, 1, wx, wy, 18);
        mist.addColorStop(0, 'rgba(165, 243, 252, 0.72)');
        mist.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = mist;
        ctx.beginPath();
        ctx.arc(wx, wy, 18, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (gid === 'chrono-scarab') {
      // Interlocking antique bronze & gold clockwork gears over obsidian brass plate
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, '#362712');
      bg.addColorStop(0.55, '#21170b');
      bg.addColorStop(1, '#100b06');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      const drawGear = (gx: number, gy: number, r: number, teeth: number, strokeCol: string, fillCol: string) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
          const ang = (i * Math.PI) / teeth;
          const rad = i % 2 === 0 ? r + 4.5 : r - 1.5;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      };

      drawGear(cx, cy, size * 0.25, 16, 'rgba(217, 166, 62, 0.55)', 'rgba(120, 82, 24, 0.35)');
      drawGear(size * 0.14, size * 0.14, 18, 10, 'rgba(217, 166, 62, 0.5)', 'rgba(92, 60, 16, 0.38)');
      drawGear(size * 0.86, size * 0.14, 18, 10, 'rgba(217, 166, 62, 0.5)', 'rgba(92, 60, 16, 0.38)');
      drawGear(size * 0.14, size * 0.86, 18, 10, 'rgba(217, 166, 62, 0.5)', 'rgba(92, 60, 16, 0.38)');
      drawGear(size * 0.86, size * 0.86, 18, 10, 'rgba(217, 166, 62, 0.5)', 'rgba(92, 60, 16, 0.38)');

      // Temporal cyan filigree ring
      ctx.strokeStyle = 'rgba(99, 179, 237, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.33, 0, Math.PI * 2);
      ctx.stroke();
    } else if (gid === 'shadow-oni') {
      // Twilight shadow-shrine stone with purple lightning fissures & shrine lanterns
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, '#2a1a45');
      bg.addColorStop(0.55, '#19102b');
      bg.addColorStop(1, '#0c0817');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = 'rgba(168, 85, 247, 0.42)';
      ctx.lineWidth = 2.4;
      [[[0.1, 0.5], [0.35, 0.44], [0.65, 0.56], [0.9, 0.5]], [[0.5, 0.1], [0.44, 0.36], [0.56, 0.64], [0.5, 0.9]]].forEach((pts) => {
        ctx.beginPath();
        pts.forEach(([rx, ry], idx) => (idx === 0 ? ctx.moveTo(rx * size, ry * size) : ctx.lineTo(rx * size, ry * size)));
        ctx.stroke();
      });

      ctx.strokeStyle = 'rgba(74, 222, 128, 0.25)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Astral Golem: Deep cosmic slate with glowing amethyst rune circle & crystal corner shards
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, '#291c47');
      bg.addColorStop(0.55, '#18122d');
      bg.addColorStop(1, '#0b0818');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = 'rgba(192, 132, 252, 0.36)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.27, 0, Math.PI * 2);
      ctx.stroke();

      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const kx = rx * size;
        const ky = ry * size;
        const glow = ctx.createRadialGradient(kx, ky, 1, kx, ky, 20);
        glow.addColorStop(0, 'rgba(233, 213, 255, 0.85)');
        glow.addColorStop(0.5, 'rgba(147, 51, 234, 0.4)');
        glow.addColorStop(1, 'rgba(147, 51, 234, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(kx, ky, 20, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    tex.refresh();
  }

  private registerGuardianAnimations(): void {
    const baseStates: AnimationState[] = ['idle', 'offArena', 'moveTile', 'victoryCenter', 'allyJubilee'];

    GUARDIAN_IDS.forEach((gid: GuardianId) => {
      const manifest = GUARDIANS_MANIFEST[gid];
      const baseAtlasKey = getAtlasTextureKey(gid);
      const fatalitySheetKey = getFatalitySheetTextureKey(gid);

      baseStates.forEach((state) => {
        const animSpec = manifest.animations[state];
        if (!this.anims.exists(animSpec.key) && this.textures.exists(baseAtlasKey)) {
          const frames = Array.from({ length: animSpec.frames }, (_, i) => ({
            key: baseAtlasKey,
            frame: `${state}_${i}`,
          }));
          this.anims.create({
            key: animSpec.key,
            frames,
            frameRate: Math.max(2, Math.round((animSpec.frames * 1000) / animSpec.durationMs)),
            repeat: animSpec.loop ? -1 : 0,
          });
        }
      });

      const fatSpec = manifest.animations.fatality;
      if (!this.anims.exists(fatSpec.key) && this.textures.exists(fatalitySheetKey)) {
        const frames = Array.from({ length: fatSpec.frames }, (_, i) => ({
          key: fatalitySheetKey,
          frame: `fatality_${i}`,
        }));
        this.anims.create({
          key: fatSpec.key,
          frames,
          frameRate: Math.max(2, Math.round((fatSpec.frames * 1000) / fatSpec.durationMs)),
          repeat: 0,
        });
      }
    });
  }

  private sizeSpriteToBox(
    sprite: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite,
    maxW: number,
    maxH: number
  ): void {
    const frame = sprite.frame;
    if (!frame) return;
    const fw = Math.max(1, frame.realWidth || frame.width || 192);
    const fh = Math.max(1, frame.realHeight || frame.height || 192);
    const ratio = Math.min(maxW / fw, maxH / fh);
    sprite.setDisplaySize(Math.round(fw * ratio), Math.round(fh * ratio));
  }

  private getBoxSizeForState(state: PieceState): number {
    if (state === PieceState.BASE) return 72;
    if (state === PieceState.FINISHED) return 50;
    return 54;
  }

  private getRestingAnimationState(pieceId: string): AnimationState {
    const piece = this.engine
      .getState()
      .players.flatMap((p) => p.pieces)
      .find((p) => p.id === pieceId);
    if (!piece) return 'idle';
    if (piece.state === PieceState.BASE) return 'offArena';
    if (piece.state === PieceState.FINISHED) return 'victoryCenter';
    return 'idle';
  }

  private getCoherentStaticFrame(
    gid: GuardianId,
    animState: AnimationState
  ): string {
    const atlasKey = getAtlasTextureKey(gid);
    const tex = this.textures.exists(atlasKey) ? this.textures.get(atlasKey) : null;
    const hasFrame = (name: string) => Boolean(tex && tex.has(name));

    if (animState === 'offArena') {
      // Pick the emerged, unmistakable resting stance in the yard so creatures never flicker into sub-frames
      if (hasFrame('offArena_3')) return 'offArena_3';
      if (hasFrame('offArena_2')) return 'offArena_2';
      return 'idle_0';
    }
    if (animState === 'victoryCenter') {
      if (hasFrame('victoryCenter_2')) return 'victoryCenter_2';
      if (hasFrame('victoryCenter_1')) return 'victoryCenter_1';
      return 'idle_0';
    }
    if (animState === 'allyJubilee') {
      if (hasFrame('allyJubilee_1')) return 'allyJubilee_1';
      if (hasFrame('allyJubilee_2')) return 'allyJubilee_2';
      return 'idle_0';
    }
    return 'idle_0';
  }

  private stopLivingIdleAnimation(visual: PieceVisual): void {
    if (visual.livingTween) {
      visual.livingTween.stop();
      visual.livingTween.remove();
      visual.livingTween = undefined;
    }
    if (visual.shadowTween) {
      visual.shadowTween.stop();
      visual.shadowTween.remove();
      visual.shadowTween = undefined;
    }
    visual.pawnBody.setScale(1, 1);
    visual.pawnBody.setAngle(0);
    visual.pawnBody.y = 0;
  }

  private startLivingIdleAnimation(visual: PieceVisual, animState: AnimationState): void {
    this.stopLivingIdleAnimation(visual);

    const gid = normalizeGuardianId(visual.styleId);
    const isInYard = animState === 'offArena';
    const isFloating = gid === 'solar-phoenix' || gid === 'astral-golem';
    const isAquatic = gid === 'void-leviathan';
    const liftY = isFloating ? (isInYard ? -6.5 : -4.5) : isInYard ? -3.4 : -2.2;
    const breathDuration = (isInYard ? 920 : 820) + (visual.pieceIndex % 4) * 115;
    const phaseDelay = (visual.pieceIndex * 190) % 720;

    visual.livingTween = this.tweens.add({
      targets: visual.pawnBody,
      y: liftY,
      scaleX: isInYard ? 1.055 : 1.04,
      scaleY: isInYard ? 0.955 : 0.965,
      angle: isAquatic || isFloating ? 2.2 : 1.6,
      yoyo: true,
      repeat: -1,
      delay: phaseDelay,
      duration: breathDuration,
      ease: 'Sine.easeInOut',
    });

    const baseShadowScale = isInYard ? 1.24 : 1.05;
    visual.shadow.setScale(baseShadowScale, baseShadowScale);
    visual.shadowTween = this.tweens.add({
      targets: visual.shadow,
      scaleX: baseShadowScale * 0.9,
      scaleY: baseShadowScale * 0.9,
      alpha: 0.34,
      yoyo: true,
      repeat: -1,
      delay: phaseDelay,
      duration: breathDuration,
      ease: 'Sine.easeInOut',
    });
  }

  private setPieceAnimationState(
    visual: PieceVisual,
    animState: AnimationState,
    boxSize: number = 54,
    forceRestart: boolean = false
  ): void {
    const gid = normalizeGuardianId(visual.styleId);
    const manifest = GUARDIANS_MANIFEST[gid];
    const animSpec = manifest.animations[animState];
    const baseAtlas = getAtlasTextureKey(gid);
    const isRestingLoop = animState === 'idle' || animState === 'offArena' || animState === 'victoryCenter';

    // Keep yard sprites cleanly seated on single sculpted pedestals without double discs
    const isYardSize = boxSize >= 64;
    const isCenterSize = boxSize <= 51;
    visual.teamBase.setAlpha(isYardSize || isCenterSize ? 0 : 0.9);
    visual.glowRing.setScale(isYardSize ? 1.24 : 1.0);
    visual.pawnSprite.y = isYardSize ? -9 : -7;

    if (isRestingLoop) {
      if (!forceRestart && visual.activeAnimState === animState && visual.livingTween?.isPlaying()) {
        if (visual.activeBoxSize !== boxSize) {
          visual.activeBoxSize = boxSize;
          this.sizeSpriteToBox(visual.pawnSprite, boxSize, boxSize);
        }
        return;
      }

      visual.activeAnimState = animState;
      visual.activeBoxSize = boxSize;
      visual.pawnSprite.anims?.stop();

      if (this.textures.exists(baseAtlas)) {
        const frameName = this.getCoherentStaticFrame(gid, animState);
        visual.pawnSprite.setTexture(baseAtlas, frameName);
        this.sizeSpriteToBox(visual.pawnSprite, boxSize, boxSize);
      }
      this.startLivingIdleAnimation(visual, animState);
      return;
    }

    // Active one-shot clips (moveTile / allyJubilee / fatality)
    this.stopLivingIdleAnimation(visual);

    if (!forceRestart && visual.activeAnimState === animState && visual.pawnSprite.anims?.isPlaying) {
      if (visual.activeBoxSize !== boxSize) {
        visual.activeBoxSize = boxSize;
        this.sizeSpriteToBox(visual.pawnSprite, boxSize, boxSize);
      }
      return;
    }

    visual.activeAnimState = animState;
    visual.activeBoxSize = boxSize;

    if (animState === 'allyJubilee' && this.textures.exists(baseAtlas)) {
      visual.pawnSprite.anims?.stop();
      visual.pawnSprite.setTexture(baseAtlas, this.getCoherentStaticFrame(gid, 'allyJubilee'));
      this.sizeSpriteToBox(visual.pawnSprite, boxSize, boxSize);
    } else if (animState === 'moveTile' && this.anims.exists(animSpec.key)) {
      visual.pawnSprite.play({
        key: animSpec.key,
        frameRate: Math.max(8, Math.round((animSpec.frames * 1000) / Math.max(260, animSpec.durationMs))),
        repeat: 0,
      });
      this.sizeSpriteToBox(visual.pawnSprite, boxSize, boxSize);
    } else if (this.textures.exists(baseAtlas)) {
      visual.pawnSprite.anims?.stop();
      visual.pawnSprite.setTexture(baseAtlas, 'idle_0');
      this.sizeSpriteToBox(visual.pawnSprite, boxSize, boxSize);
    }
  }

  /**
   * Exotic Realms carved antique bronze-gold outer frame with engraved runic border & diamond amethyst clasps
   */
  private drawBoardBackground(): void {
    const g = this.add.graphics();
    const pad = 24;

    // Outer dark bronze shadow lip
    g.fillStyle(0x1f170d, 1);
    g.fillRoundedRect(-pad - 2, -pad - 2, this.boardSize + (pad + 2) * 2, this.boardSize + (pad + 2) * 2, 16);

    // Sculpted antique bronze-gold frame body
    g.fillStyle(0x6e5324, 1);
    g.fillRoundedRect(-pad, -pad, this.boardSize + pad * 2, this.boardSize + pad * 2, 14);
    g.lineStyle(2.4, 0xd4af37, 0.92);
    g.strokeRoundedRect(-pad, -pad, this.boardSize + pad * 2, this.boardSize + pad * 2, 14);

    // Recessed runic engraving channel along all 4 rails
    g.fillStyle(0x281f13, 1);
    g.fillRoundedRect(-pad + 5, -pad + 5, this.boardSize + (pad - 5) * 2, this.boardSize + (pad - 5) * 2, 11);
    g.lineStyle(1.4, 0xb88f34, 0.8);
    g.strokeRoundedRect(-pad + 5, -pad + 5, this.boardSize + (pad - 5) * 2, this.boardSize + (pad - 5) * 2, 11);

    // Engraved subtle runic markings along top, bottom, left, right borders
    g.lineStyle(1.2, 0xc79c3c, 0.42);
    for (let i = 34; i < this.boardSize - 34; i += 24) {
      // Skip near midpoint clasps
      if (Math.abs(i - this.boardSize / 2) < 28) continue;
      // Top & Bottom runes
      g.lineBetween(i, -16, i + 6, -11);
      g.lineBetween(i + 6, -16, i + 6, -10);
      g.lineBetween(i, this.boardSize + 11, i + 6, this.boardSize + 16);
      g.lineBetween(i + 3, this.boardSize + 10, i + 3, this.boardSize + 17);
      // Left & Right runes
      g.lineBetween(-16, i, -10, i + 5);
      g.lineBetween(-14, i + 6, -11, i + 1);
      g.lineBetween(this.boardSize + 10, i, this.boardSize + 16, i + 5);
      ctxDrawDiamondTick(g, this.boardSize + 13, i + 9, 2.2);
    }

    // Inner recessed obsidian moat framing the playing board
    g.fillStyle(0x09101d, 1);
    g.fillRoundedRect(-5, -5, this.boardSize + 10, this.boardSize + 10, 10);

    // Brushed antique-gold inner fillet
    g.lineStyle(2.4, 0xd4af37, 0.96);
    g.strokeRoundedRect(-2, -2, this.boardSize + 4, this.boardSize + 4, 8);

    this.boardLayer.add(g);

    // Sculpted obsidian-slate stone bed beneath all cells
    const bedImage = this.add.image(this.boardSize / 2, this.boardSize / 2, 'ludo-astral-bed');
    bedImage.setDisplaySize(this.boardSize, this.boardSize);
    this.boardLayer.add(bedImage);

    // 4 Corner + 4 Midpoint Diamond Amethyst & Gold Clasps
    const clasps = this.add.graphics();
    const edgeOffset = -12;
    const claspSpots = [
      { x: edgeOffset, y: edgeOffset, r: 10 },
      { x: this.boardSize - edgeOffset, y: edgeOffset, r: 10 },
      { x: edgeOffset, y: this.boardSize - edgeOffset, r: 10 },
      { x: this.boardSize - edgeOffset, y: this.boardSize - edgeOffset, r: 10 },
      { x: this.boardSize / 2, y: edgeOffset, r: 9.5 },
      { x: this.boardSize / 2, y: this.boardSize - edgeOffset, r: 9.5 },
      { x: edgeOffset, y: this.boardSize / 2, r: 9.5 },
      { x: this.boardSize - edgeOffset, y: this.boardSize / 2, r: 9.5 },
    ];

    claspSpots.forEach((spot) => {
      const r = spot.r;
      const diamond = [
        new Phaser.Math.Vector2(spot.x, spot.y - r),
        new Phaser.Math.Vector2(spot.x + r, spot.y),
        new Phaser.Math.Vector2(spot.x, spot.y + r),
        new Phaser.Math.Vector2(spot.x - r, spot.y),
      ];
      clasps.fillStyle(0xd4af37, 1);
      clasps.fillPoints(diamond, true);
      clasps.lineStyle(1.4, 0x451a03, 0.95);
      clasps.strokePoints(diamond, true);

      const innerGem = [
        new Phaser.Math.Vector2(spot.x, spot.y - r * 0.56),
        new Phaser.Math.Vector2(spot.x + r * 0.56, spot.y),
        new Phaser.Math.Vector2(spot.x, spot.y + r * 0.56),
        new Phaser.Math.Vector2(spot.x - r * 0.56, spot.y),
      ];
      clasps.fillStyle(0x7dd3fc, 0.94);
      clasps.fillPoints(innerGem, true);
    });
    this.boardLayer.add(clasps);

    function ctxDrawDiamondTick(gr: Phaser.GameObjects.Graphics, dx: number, dy: number, s: number): void {
      gr.strokeRect(dx - s, dy - s, s * 2, s * 2);
    }
  }

  /**
   * 4 Elemental Guardian Courtyards with bespoke realm terrain & clean single sunken stone pedestals (zero double discs!)
   */
  private drawBases(): void {
    const players = this.engine.getState().players;
    const quadrants: Array<{
      color: PlayerColor;
      x: number;
      y: number;
      hex: number;
      lightHex: number;
      darkHex: number;
    }> = [
      { color: PlayerColor.RED, x: 0, y: 0, hex: 0xc81e3a, lightHex: 0xfb923c, darkHex: 0x5c111d },
      { color: PlayerColor.GREEN, x: this.cellSize * 9, y: 0, hex: 0x15803d, lightHex: 0x4ade80, darkHex: 0x0a381b },
      { color: PlayerColor.YELLOW, x: this.cellSize * 9, y: this.cellSize * 9, hex: 0xd97706, lightHex: 0xfbbf24, darkHex: 0x63300c },
      { color: PlayerColor.BLUE, x: 0, y: this.cellSize * 9, hex: 0x1d4ed8, lightHex: 0x38bdf8, darkHex: 0x112a68 },
    ];

    quadrants.forEach((q) => {
      const assignedPlayer = players.find((p) => p.color === q.color);
      const styleId = normalizePieceStyleId(assignedPlayer?.pieceStyle || DEFAULT_BOT_STYLES[q.color]);
      const gid = normalizeGuardianId(styleId);
      const courtyardKey = `ludo-courtyard-${gid}`;

      const g = this.add.graphics();
      const baseW = this.cellSize * 6;
      const baseH = this.cellSize * 6;
      const outerPad = 3;
      const wallPad = 11;

      // Subtle carved dark stone border & antique bronze-gold inlay framing the courtyard
      g.fillStyle(q.darkHex, 1);
      g.fillRoundedRect(q.x + outerPad, q.y + outerPad, baseW - outerPad * 2, baseH - outerPad * 2, 10);
      g.lineStyle(1.6, q.hex, 0.72);
      g.strokeRoundedRect(q.x + outerPad + 1, q.y + outerPad + 1, baseW - (outerPad + 1) * 2, baseH - (outerPad + 1) * 2, 9);

      // Recessed inner stone moat
      g.fillStyle(0x070d18, 1);
      g.fillRoundedRect(q.x + wallPad - 2, q.y + wallPad - 2, baseW - (wallPad - 2) * 2, baseH - (wallPad - 2) * 2, 8);
      this.boardLayer.add(g);

      // Bespoke Guardian elemental courtyard terrain
      const innerSize = baseW - wallPad * 2;
      const courtyard = this.add.image(
        q.x + baseW / 2,
        q.y + baseH / 2,
        this.textures.exists(courtyardKey) ? courtyardKey : 'ludo-astral-bed'
      );
      courtyard.setDisplaySize(innerSize, innerSize);
      this.boardLayer.add(courtyard);

      // Antique bronze-gold mitered border inside courtyard
      const trim = this.add.graphics();
      trim.lineStyle(2, 0xc79c3c, 0.94);
      trim.strokeRoundedRect(q.x + wallPad, q.y + wallPad, innerSize, innerSize, 7);
      trim.lineStyle(1, q.lightHex, 0.35);
      trim.strokeRoundedRect(q.x + wallPad + 3, q.y + wallPad + 3, innerSize - 6, innerSize - 6, 5);
      this.boardLayer.add(trim);

      // 4 Clean Single Sunken Stone Pedestals (zero double medallions!)
      const pathInfo = COLOR_PATHS[q.color];
      pathInfo.baseCoords.forEach((coord) => {
        const px = (coord.gridX + 0.5) * this.cellSize;
        const py = (coord.gridY + 0.5) * this.cellSize;

        const pod = this.add.graphics();
        // Ground contact ambient recess
        pod.fillStyle(0x040812, 0.72);
        pod.fillCircle(px, py + 3, 29.5);

        // Single sculpted dark-bronze & gold stone pedestal rim
        pod.fillStyle(0x523c1a, 1);
        pod.fillCircle(px, py + 2, 27.5);
        pod.fillStyle(0xb68d3a, 1);
        pod.fillCircle(px, py, 27);

        // Single sunken slate socket plate directly beneath the Guardian
        pod.fillStyle(0x111c2e, 1);
        pod.fillCircle(px, py, 23.5);
        pod.fillStyle(q.hex, 0.14);
        pod.fillCircle(px, py, 23);
        pod.lineStyle(1.3, 0xfde68a, 0.45);
        pod.strokeCircle(px, py, 25);

        this.boardLayer.add(pod);
      });
    });
  }

  /**
   * 52-Cell Main Track with light 3D isometric stone relief, sculpted golden safe stars, and recessed enamel start tiles
   */
  private drawMainPathCells(): void {
    const g = this.add.graphics();
    this.boardLayer.add(g);

    MAIN_PATH_GRID_COORDS.forEach((coord, index) => {
      const cx = coord.gridX * this.cellSize;
      const cy = coord.gridY * this.cellSize;
      const isSafe = SAFE_CELL_INDICES.includes(index);

      // Sculpted warm temple limestone with extruded 3D stone depth
      let fillHex = 0xdad0bd;
      let innerWarmHex = 0xe9e0ce;
      let bevelLightHex = 0xfaf6ec;
      let extrudeDarkHex = 0x5c5345;
      let borderHex = 0x3b3328;

      if (isSafe && index % 13 !== 0) {
        // Dark slate-amethyst recessed safe sanctuary tile
        fillHex = 0x373145;
        innerWarmHex = 0x453e56;
        bevelLightHex = 0x9f92b8;
        extrudeDarkHex = 0x1a1524;
        borderHex = 0xd4af37;
      }

      if (index === 0) {
        fillHex = 0xb91c34;
        innerWarmHex = 0xd42642;
        bevelLightHex = 0xfda4af;
        extrudeDarkHex = 0x5e0a18;
        borderHex = 0xeab308;
      } else if (index === 13) {
        fillHex = 0x15803d;
        innerWarmHex = 0x1c994b;
        bevelLightHex = 0x86efac;
        extrudeDarkHex = 0x073b1a;
        borderHex = 0xeab308;
      } else if (index === 26) {
        fillHex = 0xc87a19;
        innerWarmHex = 0xde8e23;
        bevelLightHex = 0xfde68a;
        extrudeDarkHex = 0x5c3405;
        borderHex = 0xfde68a;
      } else if (index === 39) {
        fillHex = 0x1d4ed8;
        innerWarmHex = 0x2960eb;
        bevelLightHex = 0x93c5fd;
        extrudeDarkHex = 0x0d2568;
        borderHex = 0xeab308;
      }

      const inset = 1.6;
      const tileW = this.cellSize - inset * 2;
      const lipDepth = 3.2;

      // 3D isometric lower bevel extrusion lip
      g.fillStyle(extrudeDarkHex, 1);
      g.fillRoundedRect(cx + inset, cy + inset + 1.5, tileW, tileW - 0.5, 5);

      // Main stone face
      g.fillStyle(fillHex, 1);
      g.fillRoundedRect(cx + inset, cy + inset, tileW, tileW - lipDepth, 5);

      // Recessed inner face highlight
      g.fillStyle(innerWarmHex, 0.92);
      g.fillRoundedRect(cx + inset + 3, cy + inset + 2.5, tileW - 6, tileW - lipDepth - 5, 3);

      // Top & left carved edge specular highlight
      g.lineStyle(1.1, bevelLightHex, 0.72);
      g.lineBetween(cx + inset + 4, cy + inset + 1.5, cx + inset + tileW - 4, cy + inset + 1.5);
      g.lineBetween(cx + inset + 1.5, cy + inset + 4, cx + inset + 1.5, cy + inset + tileW - lipDepth - 3);

      // Crisp mortar outline
      g.lineStyle(1.2, borderHex, 0.92);
      g.strokeRoundedRect(cx + inset, cy + inset, tileW, tileW - 1, 5);

      // Directional chevron on Start squares
      if (index % 13 === 0) {
        const centerX = (coord.gridX + 0.5) * this.cellSize;
        const centerY = (coord.gridY + 0.5) * this.cellSize - 1;
        const arrow = this.add.graphics();
        arrow.fillStyle(0xfdf7e7, 0.96);
        arrow.lineStyle(1.2, 0x160f08, 0.72);
        if (index === 0) {
          arrow.fillTriangle(centerX + 9, centerY, centerX - 5, centerY - 7, centerX - 5, centerY + 7);
        } else if (index === 13) {
          arrow.fillTriangle(centerX, centerY + 9, centerX - 7, centerY - 5, centerX + 7, centerY - 5);
        } else if (index === 26) {
          arrow.fillTriangle(centerX - 9, centerY, centerX + 5, centerY - 7, centerX + 5, centerY + 7);
        } else if (index === 39) {
          arrow.fillTriangle(centerX, centerY - 9, centerX - 7, centerY + 5, centerX + 7, centerY + 5);
        }
        this.boardLayer.add(arrow);
      }

      // Sculpted Metallic-Gold Star on Safe Cells
      if (isSafe && index % 13 !== 0) {
        const sx = (coord.gridX + 0.5) * this.cellSize;
        const sy = (coord.gridY + 0.5) * this.cellSize - 1;
        const starG = this.add.graphics();
        starG.fillStyle(0x140e1f, 0.65);
        starG.fillCircle(sx, sy + 0.5, 16);
        starG.lineStyle(1.2, 0xc79c3c, 0.8);
        starG.strokeCircle(sx, sy, 15.5);
        this.drawVectorStar(starG, sx, sy + 1.2, 5, 12.2, 5.4, 0x78350f, 0x451a03);
        this.drawVectorStar(starG, sx, sy, 5, 11.8, 5.2, 0xfde047, 0xb45309);
        this.boardLayer.add(starG);
      }
    });
  }

  private drawVectorStar(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    points: number,
    outerR: number,
    innerR: number,
    fillHex: number,
    strokeHex: number
  ): void {
    const step = Math.PI / points;
    const verts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = i * step - Math.PI / 2;
      verts.push(
        new Phaser.Math.Vector2(
          cx + Math.cos(angle) * r,
          cy + Math.sin(angle) * r
        )
      );
    }
    g.fillStyle(fillHex, 1);
    g.fillPoints(verts, true);
    g.lineStyle(1.3, strokeHex, 0.9);
    g.strokePoints(verts, true);
  }

  /**
   * Extruded Elemental Home Columns with antique gold borders & crisp stone numerals
   */
  private drawHomeColumns(): void {
    const homeConfig: Array<{
      color: PlayerColor;
      hex: number;
      innerHex: number;
      lightHex: number;
      darkHex: number;
    }> = [
      { color: PlayerColor.RED, hex: 0xb91c34, innerHex: 0xd12c47, lightHex: 0xfca5a5, darkHex: 0x5c0b18 },
      { color: PlayerColor.GREEN, hex: 0x15803d, innerHex: 0x1e964b, lightHex: 0x86efac, darkHex: 0x073b1a },
      { color: PlayerColor.YELLOW, hex: 0xc27719, innerHex: 0xd68924, lightHex: 0xfde68a, darkHex: 0x5c3405 },
      { color: PlayerColor.BLUE, hex: 0x1d4ed8, innerHex: 0x2c62e8, lightHex: 0x93c5fd, darkHex: 0x0c2463 },
    ];

    const g = this.add.graphics();
    this.boardLayer.add(g);

    homeConfig.forEach((cfg) => {
      const pathInfo = COLOR_PATHS[cfg.color];
      pathInfo.homePathGridCoords.forEach((coord, stepIdx) => {
        const cx = coord.gridX * this.cellSize;
        const cy = coord.gridY * this.cellSize;
        const inset = 1.6;
        const tileW = this.cellSize - inset * 2;
        const lipDepth = 3.2;

        g.fillStyle(cfg.darkHex, 1);
        g.fillRoundedRect(cx + inset, cy + inset + 1.5, tileW, tileW - 0.5, 5);

        g.fillStyle(cfg.hex, 1);
        g.fillRoundedRect(cx + inset, cy + inset, tileW, tileW - lipDepth, 5);

        g.fillStyle(cfg.innerHex, 0.92);
        g.fillRoundedRect(cx + inset + 3, cy + inset + 2.5, tileW - 6, tileW - lipDepth - 5, 3);

        g.lineStyle(1, cfg.lightHex, 0.7);
        g.lineBetween(cx + inset + 4, cy + inset + 1.5, cx + inset + tileW - 4, cy + inset + 1.5);

        g.lineStyle(1.3, 0xeab308, 0.88);
        g.strokeRoundedRect(cx + inset, cy + inset, tileW, tileW - 1, 5);

        const center = (coord.gridX + 0.5) * this.cellSize;
        const centerY = (coord.gridY + 0.5) * this.cellSize - 1;
        const stepText = this.add.text(center, centerY, `${stepIdx + 1}`, {
          fontSize: '15px',
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontStyle: 'bold',
          color: '#fdf6e3',
          stroke: '#0b1220',
          strokeThickness: 3,
        }).setOrigin(0.5).setAlpha(0.95);
        this.boardLayer.add(stepText);
      });
    });
  }

  /**
   * Center Victory Sanctuary: Circular Swirling Arcane Energy Portal & Sculpted Golden Crown Dais
   */
  private drawCenterVictoryTriangle(): void {
    const g = this.add.graphics();
    const cx = 7.5 * this.cellSize;
    const cy = 7.5 * this.cellSize;
    const half = 1.5 * this.cellSize;

    // Subtle carved stone corner backing triangles matching each home lane
    g.fillStyle(0x7c1527, 1);
    g.fillTriangle(cx - half, cy - half, cx - half, cy + half, cx, cy);
    g.fillStyle(0x11592c, 1);
    g.fillTriangle(cx - half, cy - half, cx + half, cy - half, cx, cy);
    g.fillStyle(0x875112, 1);
    g.fillTriangle(cx + half, cy - half, cx + half, cy + half, cx, cy);
    g.fillStyle(0x15358a, 1);
    g.fillTriangle(cx - half, cy + half, cx + half, cy + half, cx, cy);

    // Beveled stone frame & diagonal seams
    g.lineStyle(2.4, 0xc79c3c, 0.94);
    g.strokeRect(cx - half, cy - half, half * 2, half * 2);
    g.lineBetween(cx - half, cy - half, cx + half, cy + half);
    g.lineBetween(cx - half, cy + half, cx + half, cy - half);
    this.boardLayer.add(g);

    // Outer circular stone & bronze portal housing
    const portalRadius = Math.round(half * 0.84);
    const housing = this.add.graphics();
    housing.fillStyle(0x091326, 1);
    housing.fillCircle(cx, cy, portalRadius);
    housing.lineStyle(6.5, 0x8a6523, 1);
    housing.strokeCircle(cx, cy, portalRadius - 1);
    housing.lineStyle(2.2, 0xfde68a, 0.95);
    housing.strokeCircle(cx, cy, portalRadius + 2);
    housing.lineStyle(1.4, 0x38bdf8, 0.55);
    housing.strokeCircle(cx, cy, portalRadius - 7);
    this.boardLayer.add(housing);

    // Swirling Arcane Sapphire Vortex Image (slow continuous spin)
    const vortex = this.add.image(cx, cy, 'ludo-center-vortex');
    vortex.setDisplaySize(portalRadius * 1.72, portalRadius * 1.72);
    this.boardLayer.add(vortex);
    this.tweens.add({
      targets: vortex,
      angle: 360,
      duration: 18000,
      repeat: -1,
      ease: 'Linear',
    });

    // 4 Cardinal Elemental Gem Studs around the gold portal ring
    const ringOverlay = this.add.graphics();
    const cardinalGems = [
      { x: cx - portalRadius + 1, y: cy, col: 0xf43f5e },
      { x: cx, y: cy - portalRadius + 1, col: 0x4ade80 },
      { x: cx + portalRadius - 1, y: cy, col: 0xfbbf24 },
      { x: cx, y: cy + portalRadius - 1, col: 0x60a5fa },
    ];
    cardinalGems.forEach((gem) => {
      ringOverlay.fillStyle(0x3b2609, 1);
      ringOverlay.fillCircle(gem.x, gem.y, 5.5);
      ringOverlay.fillStyle(gem.col, 1);
      ringOverlay.fillCircle(gem.x, gem.y, 3.6);
    });
    this.boardLayer.add(ringOverlay);

    // Center Golden Dais Pedestal & Sculpted Crown
    const crownGroup = this.add.container(cx, cy);
    const crownG = this.add.graphics();

    // Dais shadow & bronze base ring
    crownG.fillStyle(0x061326, 0.72);
    crownG.fillCircle(0, 3, 25);
    crownG.fillStyle(0xb68d3a, 1);
    crownG.fillCircle(0, 0, 22);
    crownG.fillStyle(0x0f2747, 1);
    crownG.fillCircle(0, 0, 17.5);
    crownG.lineStyle(1.6, 0xfde68a, 0.92);
    crownG.strokeCircle(0, 0, 21);

    // Sculpted 3D Golden Crown body
    const crownBack = [
      new Phaser.Math.Vector2(-12, 8),
      new Phaser.Math.Vector2(-14, -5),
      new Phaser.Math.Vector2(-6, 0),
      new Phaser.Math.Vector2(0, -11),
      new Phaser.Math.Vector2(6, 0),
      new Phaser.Math.Vector2(14, -5),
      new Phaser.Math.Vector2(12, 8),
    ];
    crownG.fillStyle(0xb45309, 1);
    crownG.fillPoints(crownBack, true);

    const crownFront = [
      new Phaser.Math.Vector2(-11, 7),
      new Phaser.Math.Vector2(-12.5, -4),
      new Phaser.Math.Vector2(-5.5, 1),
      new Phaser.Math.Vector2(0, -9.5),
      new Phaser.Math.Vector2(5.5, 1),
      new Phaser.Math.Vector2(12.5, -4),
      new Phaser.Math.Vector2(11, 7),
    ];
    crownG.fillStyle(0xfde047, 1);
    crownG.fillPoints(crownFront, true);
    crownG.lineStyle(1.3, 0x713f12, 1);
    crownG.strokePoints(crownFront, true);

    // Crown headband & jewel dots
    crownG.fillStyle(0xd97706, 1);
    crownG.fillRoundedRect(-11, 4, 22, 4, 2);
    crownG.fillStyle(0x38bdf8, 1);
    crownG.fillCircle(0, -9.5, 2.2);
    crownG.fillStyle(0xf43f5e, 1);
    crownG.fillCircle(-12.5, -4, 1.8);
    crownG.fillCircle(12.5, -4, 1.8);

    crownGroup.add(crownG);
    this.boardLayer.add(crownGroup);
    this.tweens.add({
      targets: crownGroup,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 1900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /**
   * Connects the active Guardian selected in MainMenu to the Arena lighting, border aura, and ambient motes
   */
  private createGuardianArenaAmbience(): void {
    const activeStyle = StorageService.getInstance().getPieceStyle();
    const guardian = getGuardianConfig(activeStyle);
    const cx = this.boardSize / 2;
    const cy = this.boardSize / 2;

    // Subtle guardian realm aura ring around the board perimeter & center sanctum
    const aura = this.add.graphics();
    aura.lineStyle(3, guardian.corPrimariaHex, 0.36);
    aura.strokeRoundedRect(-12, -12, this.boardSize + 24, this.boardSize + 24, 20);
    aura.lineStyle(2.2, guardian.corPrimariaHex, 0.42);
    aura.strokeCircle(cx, cy, 32);
    this.boardLayer.add(aura);

    // Gentle pulsing center sanctum glow in the Guardian's primary elemental color
    const sanctumGlow = this.add.circle(cx, cy, 29, guardian.corPrimariaHex, 0.14);
    this.boardLayer.add(sanctumGlow);
    this.tweens.add({
      targets: sanctumGlow,
      alpha: 0.28,
      scale: 1.12,
      yoyo: true,
      repeat: -1,
      duration: 2100,
      ease: 'Sine.easeInOut',
    });

    // Ambient floating elemental motes drifting along board perimeter
    const perimeterSpots = [
      { x: -12, y: this.boardSize * 0.22 },
      { x: -12, y: this.boardSize * 0.78 },
      { x: this.boardSize + 12, y: this.boardSize * 0.22 },
      { x: this.boardSize + 12, y: this.boardSize * 0.78 },
      { x: this.boardSize * 0.24, y: -12 },
      { x: this.boardSize * 0.76, y: -12 },
      { x: this.boardSize * 0.24, y: this.boardSize + 12 },
      { x: this.boardSize * 0.76, y: this.boardSize + 12 },
    ];

    perimeterSpots.forEach((spot, idx) => {
      const color = idx % 2 === 0 ? guardian.corPrimariaHex : guardian.corSecundariaHex;
      const mote = this.add.circle(spot.x, spot.y, idx % 2 === 0 ? 3.2 : 2.4, color, 0.65);
      this.boardLayer.add(mote);
      this.tweens.add({
        targets: mote,
        y: spot.y - 12,
        alpha: 0.15,
        yoyo: true,
        repeat: -1,
        duration: 1800 + idx * 240,
        ease: 'Sine.easeInOut',
      });
    });
  }

  /**
   * Creates mythic Guardian pieces with soft ground shadows and crisp low-profile track team rings (no double discs in yard!)
   */
  private createPieces(): void {
    const state = this.engine.getState();
    const allPieces = state.players.flatMap((p) => p.pieces);

    state.players.forEach((player) => {
      const styleId = normalizePieceStyleId(player.pieceStyle);
      player.pieces.forEach((piece) => {
        const pal = PAWN_PALETTES[piece.color];
        const container = this.add.container(0, 0);

        // Selection golden halo under piece
        const glowRing = this.add.arc(0, 9, 22, 0, 360, false, pal.glowHex, 0.28);
        glowRing.setStrokeStyle(3.5, 0xfde68a, 0);
        glowRing.setAlpha(0);

        // Soft sculpted ground shadow directly beneath the Guardian
        const shadow = this.add.ellipse(0, 14, 34, 12, 0x000000, 0.54);

        // Crisp subtle team rim ring (visible ONLY on shared board/home track, hidden in yard pedestals to avoid double medallions)
        const teamBase = this.add.graphics();
        teamBase.fillStyle(pal.darkHex, 0.32);
        teamBase.fillEllipse(0, 12, 32, 11);
        teamBase.lineStyle(2.2, pal.glowHex, 0.94);
        teamBase.strokeEllipse(0, 12, 32, 11);
        teamBase.lineStyle(1, 0xfde68a, 0.55);
        teamBase.strokeEllipse(0, 12, 34, 12.5);
        teamBase.setAlpha(piece.state === PieceState.BASE || piece.state === PieceState.FINISHED ? 0 : 0.9);

        // Animated Guardian sprite wrapped inside pawnBody for smooth 60fps breathing/hop/squash/jubilee/fatality
        const pawnBody = this.add.container(0, 0);
        const gid = normalizeGuardianId(styleId);
        const baseAtlasKey = getAtlasTextureKey(gid);
        const initialState: AnimationState = piece.state === PieceState.BASE ? 'offArena' : 'idle';
        const initialFrame = this.getCoherentStaticFrame(gid, initialState);
        const boxSize = this.getBoxSizeForState(piece.state);
        const pawnSprite = this.add.sprite(0, piece.state === PieceState.BASE ? -9 : -7, baseAtlasKey, initialFrame);
        this.sizeSpriteToBox(pawnSprite, boxSize, boxSize);
        pawnBody.add(pawnSprite);

        // Multi-piece stack badge (sapphire-obsidian & antique gold)
        const badge = this.add.container(16, -24);
        const badgeBg = this.add.graphics();
        badgeBg.fillStyle(0x0c172b, 0.96);
        badgeBg.fillRoundedRect(-10, -8, 20, 16, 5);
        badgeBg.lineStyle(1.4, 0xeab308, 1);
        badgeBg.strokeRoundedRect(-10, -8, 20, 16, 5);
        const badgeText = this.add.text(0, 0, 'x2', {
          fontSize: '10px',
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontStyle: 'bold',
          color: '#fde68a',
        }).setOrigin(0.5);
        badge.add([badgeBg, badgeText]);
        badge.setAlpha(0);

        // Subtle gold shield indicator on safe cells
        const shieldGraphic = this.add.graphics();
        shieldGraphic.fillStyle(0xeab308, 1);
        shieldGraphic.fillRoundedRect(-20, -25, 10, 11, 3);
        shieldGraphic.lineStyle(1.2, 0x0c172b, 0.95);
        shieldGraphic.strokeRoundedRect(-20, -25, 10, 11, 3);
        shieldGraphic.setAlpha(0);

        container.add([glowRing, shadow, teamBase, pawnBody, badge, shieldGraphic]);
        container.setSize(68, 72);
        container.setInteractive({ useHandCursor: true });

        const pos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
        container.setPosition(pos.x, pos.y);
        container.setScale(pos.scale);

        container.on('pointerover', () => {
          this.showPreviewForPiece(piece);
        });

        container.on('pointerout', () => {
          this.clearPreviewDots();
        });

        container.on('pointerdown', () => {
          this.handlePieceClick(piece);
        });

        this.piecesLayer.add(container);

        const visual: PieceVisual = {
          pieceId: piece.id,
          styleId,
          color: piece.color,
          container,
          pawnBody,
          pawnSprite,
          teamBase,
          shadow,
          glowRing,
          restX: pos.x,
          restY: pos.y,
          restScale: pos.scale,
          pieceIndex: piece.index,
          badge,
          badgeText,
          shieldGraphic,
        };
        this.pieceVisuals.set(piece.id, visual);
        this.setPieceAnimationState(visual, initialState, boxSize, true);
      });
    });
  }

  private showPreviewForPiece(piece: PieceModel): void {
    this.clearPreviewDots();
    const state = this.engine.getState();
    const activePlayer = this.engine.getActivePlayer();
    if (activePlayer.type !== 'HUMAN') return;
    if (!state.validPieceIds.includes(piece.id)) return;

    const targetPixel = this.engine.getMoveTargetPixel(piece.id);
    if (!targetPixel) return;

    const ring = this.add.circle(targetPixel.x, targetPixel.y, 18, 0xd4af37, 0.22);
    ring.setStrokeStyle(2.8, 0xf7e396, 0.98);
    this.effectsLayer.add(ring);
    this.previewDots.push(ring);

    this.tweens.add({
      targets: ring,
      scaleX: 1.15,
      scaleY: 1.15,
      yoyo: true,
      repeat: -1,
      duration: 420,
      ease: 'Sine.easeInOut',
    });
  }

  private handlePieceClick(piece: PieceModel): void {
    if (this.engine.isInputBlocked()) return;
    const state = this.engine.getState();
    const activePlayer = this.engine.getActivePlayer();

    if (activePlayer.type !== 'HUMAN') return;
    if (!state.validPieceIds.includes(piece.id)) return;

    AudioService.getInstance().playSfx('button');
    HapticService.getInstance().medium();

    this.engine.movePiece(piece.id);
  }

  private setupEngineEventListeners(): void {
    const events = this.engine.getEvents();

    events.on(GameEventType.VALID_MOVES_UPDATED, (data: { validPieceIds: string[]; player: { type: string } }) => {
      if (data.player.type === 'HUMAN') {
        this.highlightValidPieces(data.validPieceIds);
      } else {
        this.clearHighlights();
      }
    });

    events.on(GameEventType.PIECE_MOVED, (data: any) => {
      this.clearHighlights();
      this.clearPreviewDots();
      this.animatePieceSteps(
        data.piece.id,
        data.steps,
        data.targetState === PieceState.FINISHED,
        data.previousState === PieceState.BASE
      );
    });

    events.on(GameEventType.FATALITY_STARTED, (data: {
      sequence: ActiveFatalitySequence;
      guardian: GuardianConfig;
      attackerPieceId?: string;
      attackerStyle: PieceStyleId;
      attackerAnimationKey?: string;
      allyJubileeAnimationKey?: string;
      allyJubileePieceIds?: string[];
      actingPlayer?: { color: PlayerColor };
      capturedPiece: PieceModel;
      impactCoord?: { x: number; y: number };
      reduced?: boolean;
    }) => {
      this.playFatalitySequence(data);
    });

    events.on(GameEventType.FATALITY_CLIMAX, (data: {
      sequence: ActiveFatalitySequence;
      capturedPiece: PieceModel;
    }) => {
      this.executeClimaxRespawn(data.capturedPiece.id, data.sequence);
    });

    events.on(GameEventType.FATALITY_ENDED, () => {
      this.restoreCameraAndArena();
    });

    events.on(GameEventType.PIECE_CAPTURED, (data: any) => {
      if (!data.fatalityHandled) {
        this.playQuickCapturePop(
          data.capturedPiece.id,
          normalizePieceStyleId(data.attackerStyle),
          data.impactCoord
        );
      }
    });

    events.on(GameEventType.GAME_FINISHED, (data: any) => {
      this.launchGrandVictoryConfetti(data.winner?.color || PlayerColor.RED);
    });

    events.on(GameEventType.NO_VALID_MOVES, () => {
      this.clearHighlights();
      this.clearPreviewDots();
    });

    events.on(GameEventType.TURN_ENDED, () => {
      this.clearHighlights();
      this.clearPreviewDots();
      this.updateAllPiecePositions();
    });
  }

  private highlightValidPieces(validIds: string[]): void {
    this.clearHighlights();
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    const seenTargets = new Set<string>();

    validIds.forEach((id) => {
      const visual = this.pieceVisuals.get(id);
      const piece = allPieces.find((p) => p.id === id);
      if (visual && piece) {
        const natural = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
        visual.restX = natural.x;
        visual.restY = natural.y;
        visual.restScale = natural.scale;
        visual.container.setPosition(natural.x, natural.y);
        visual.container.setScale(natural.scale);

        this.piecesLayer.bringToTop(visual.container);
        visual.glowRing.setAlpha(1);
        visual.glowRing.setStrokeStyle(3.8, 0xfde68a, 1);
        const boxSize = this.getBoxSizeForState(piece.state);
        this.setPieceAnimationState(visual, this.getRestingAnimationState(piece.id), boxSize);

        this.tweens.add({
          targets: visual.container,
          y: natural.y - 6,
          scaleX: natural.scale * 1.1,
          scaleY: natural.scale * 1.1,
          yoyo: true,
          repeat: -1,
          duration: 380,
          ease: 'Sine.easeInOut',
        });

        // Highlight every reachable destination tile on the board cleanly
        const targetPixel = this.engine.getMoveTargetPixel(id);
        if (targetPixel) {
          const coordKey = `${Math.round(targetPixel.x)}:${Math.round(targetPixel.y)}`;
          if (!seenTargets.has(coordKey)) {
            seenTargets.add(coordKey);
            const tileHighlight = this.add.rectangle(
              targetPixel.x,
              targetPixel.y - 1,
              this.cellSize - 4,
              this.cellSize - 6,
              0x38bdf8,
              0.34
            );
            tileHighlight.setStrokeStyle(3, 0xfde047, 0.98);
            this.effectsLayer.add(tileHighlight);
            this.reachableMarkers.push(tileHighlight);

            const targetRing = this.add.circle(targetPixel.x, targetPixel.y - 1, 14, 0xfde047, 0.28);
            targetRing.setStrokeStyle(2.4, 0xe0f2fe, 0.98);
            this.effectsLayer.add(targetRing);
            this.reachableMarkers.push(targetRing);

            this.tweens.add({
              targets: [tileHighlight, targetRing],
              alpha: 0.72,
              scaleX: 1.09,
              scaleY: 1.09,
              yoyo: true,
              repeat: -1,
              duration: 480,
              ease: 'Sine.easeInOut',
            });
          }
        }
      }
    });
  }

  private clearHighlights(): void {
    this.clearReachableMarkers();
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    this.pieceVisuals.forEach((visual) => {
      visual.glowRing.setAlpha(0);
      this.tweens.killTweensOf(visual.container);
      visual.container.setPosition(visual.restX, visual.restY);
      visual.container.setScale(visual.restScale);
      if (
        visual.pieceId !== this.activeFatalityAttackerId &&
        !this.activeFatalityJubileeIds.includes(visual.pieceId)
      ) {
        const piece = allPieces.find((p) => p.id === visual.pieceId);
        const boxSize = this.getBoxSizeForState(piece?.state ?? PieceState.BOARD);
        this.setPieceAnimationState(visual, this.getRestingAnimationState(visual.pieceId), boxSize);
      }
    });
  }

  private clearReachableMarkers(): void {
    this.reachableMarkers.forEach((marker) => {
      this.tweens.killTweensOf(marker);
      marker.destroy();
    });
    this.reachableMarkers = [];
  }

  private clearPreviewDots(): void {
    this.previewDots.forEach((dot) => {
      this.tweens.killTweensOf(dot);
      dot.destroy();
    });
    this.previewDots = [];
  }

  private animatePieceSteps(
    pieceId: string,
    steps: Array<{ x: number; y: number }>,
    isFinish: boolean,
    isBaseExit: boolean = false
  ): void {
    const visual = this.pieceVisuals.get(pieceId);
    if (!visual || steps.length === 0) {
      this.updateAllPiecePositions();
      return;
    }

    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();
    const speed = this.engine.getSpeedMultiplier();
    const gid = normalizeGuardianId(visual.styleId);
    const manifest = GUARDIANS_MANIFEST[gid];

    this.stopLivingIdleAnimation(visual);
    this.tweens.killTweensOf(visual.container);
    this.tweens.killTweensOf(visual.pawnBody);
    this.tweens.killTweensOf(visual.shadow);

    this.piecesLayer.bringToTop(visual.container);
    visual.container.setScale(Math.max(visual.restScale, 0.96));

    // Trigger cell-to-cell moveTile animation clip
    this.setPieceAnimationState(visual, 'moveTile', 56, true);

    let currentStep = 0;

    const finishMoveSequence = () => {
      haptic.light();
      audio.playSfx('pieceLand');

      this.tweens.add({
        targets: visual.pawnBody,
        scaleX: 1.14,
        scaleY: 0.86,
        duration: Math.round(70 / speed),
        yoyo: true,
        ease: 'Sine.easeOut',
        onComplete: () => {
          visual.pawnBody.setScale(1, 1);
          visual.pawnBody.y = 0;
          visual.shadow.setScale(1, 1);
          visual.shadow.setAlpha(0.38);

          if (isFinish) {
            audio.playSfx((manifest.animations.victoryCenter.sfxKey as SoundEffect) || 'victory');
            haptic.success();
            this.setPieceAnimationState(visual, 'victoryCenter', 56, true);
            this.spawnVictoryConfetti(visual.container.x, visual.container.y);
          } else {
            this.setPieceAnimationState(visual, this.getRestingAnimationState(pieceId), 54, true);
          }

          this.updateAllPiecePositions();
        },
      });
    };

    const runHop = () => {
      if (currentStep >= steps.length) {
        finishMoveSequence();
        return;
      }

      const startX = visual.container.x;
      const startY = visual.container.y;
      const target = steps[currentStep];
      const isLastStep = currentStep === steps.length - 1;
      currentStep++;

      const hopDuration = isBaseExit
        ? Math.round(310 / speed)
        : Math.round(135 / speed);
      const hopApex = isBaseExit ? -38 : -22;

      if (!visual.pawnSprite.anims?.isPlaying || isBaseExit) {
        this.setPieceAnimationState(visual, 'moveTile', 48, isBaseExit);
      }

      // Flip horizontally toward direction of travel (reset cleanly on land)
      const dx = target.x - startX;
      if (Math.abs(dx) > 4) {
        visual.pawnSprite.setFlipX(dx < 0);
      }

      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: hopDuration,
        ease: 'Linear',
        onUpdate: (tween) => {
          const t = tween.getValue() ?? 0;
          const travelEase = isBaseExit
            ? Phaser.Math.Easing.Cubic.InOut(t)
            : Phaser.Math.Easing.Sine.InOut(t);

          const curX = Phaser.Math.Linear(startX, target.x, travelEase);
          const curY = Phaser.Math.Linear(startY, target.y, travelEase);
          visual.container.setPosition(curX, curY);

          // Continuous parabolic lift curve
          const arc = Math.sin(t * Math.PI);
          visual.pawnBody.y = hopApex * arc;
          visual.pawnBody.setScale(1 - 0.06 * arc, 1 + 0.08 * arc);

          visual.shadow.setScale(1 - 0.45 * arc, 1 - 0.45 * arc);
          visual.shadow.setAlpha(0.42 - 0.24 * arc);
        },
        onComplete: () => {
          visual.container.setPosition(target.x, target.y);
          visual.restX = target.x;
          visual.restY = target.y;
          visual.pawnBody.y = 0;
          visual.pawnBody.setScale(1, 1);
          visual.shadow.setScale(1, 1);
          visual.shadow.setAlpha(0.42);

          if (!isLastStep) {
            audio.playSfx((manifest.animations.moveTile.sfxKey as SoundEffect) || 'pieceMove');
            haptic.light();
          } else {
            visual.pawnSprite.setFlipX(false);
          }

          runHop();
        },
      });
    };

    runHop();
  }

  private updateAllPiecePositions(): void {
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);

    const cellGroups = new Map<number, PieceModel[]>();
    allPieces.forEach((piece) => {
      if (piece.state === PieceState.BOARD && piece.boardPosition >= 0) {
        const list = cellGroups.get(piece.boardPosition) || [];
        list.push(piece);
        cellGroups.set(piece.boardPosition, list);
      }
    });

    allPieces.forEach((piece) => {
      const visual = this.pieceVisuals.get(piece.id);
      if (!visual) return;

      const targetPos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
      visual.restX = targetPos.x;
      visual.restY = targetPos.y;
      visual.restScale = targetPos.scale;

      this.tweens.add({
        targets: visual.container,
        x: targetPos.x,
        y: targetPos.y,
        scaleX: targetPos.scale,
        scaleY: targetPos.scale,
        duration: 180,
        ease: 'Cubic.easeOut',
      });

      const isInActiveFatality =
        piece.id === this.activeFatalityAttackerId ||
        this.activeFatalityJubileeIds.includes(piece.id);
      if (!isInActiveFatality) {
        const restingState: AnimationState =
          piece.state === PieceState.BASE
            ? 'offArena'
            : piece.state === PieceState.FINISHED
              ? 'victoryCenter'
              : 'idle';
        const boxSize = this.getBoxSizeForState(piece.state);
        this.setPieceAnimationState(visual, restingState, boxSize);
      }

      if (piece.state === PieceState.BOARD && piece.boardPosition >= 0) {
        const group = cellGroups.get(piece.boardPosition) || [];
        const isFirstInGroup = group[0]?.id === piece.id;

        if (group.length > 1 && isFirstInGroup && visual.badge && visual.badgeText) {
          visual.badgeText.setText(`x${group.length}`);
          visual.badge.setAlpha(1);
        } else if (visual.badge) {
          visual.badge.setAlpha(0);
        }

        const isSafe = SAFE_CELL_INDICES.includes(piece.boardPosition) || piece.shielded;
        if (visual.shieldGraphic) {
          visual.shieldGraphic.setAlpha(isSafe ? 0.95 : 0);
        }
      } else {
        if (visual.badge) visual.badge.setAlpha(0);
        if (visual.shieldGraphic) visual.shieldGraphic.setAlpha(0);
      }
    });
  }

  private trackFatalityNode<T extends Phaser.GameObjects.GameObject>(node: T): T {
    this.fatalityNodes.push(node);
    return node;
  }

  private clearFatalityVisuals(): void {
    this.fatalityTimers.forEach((t) => t.remove(false));
    this.fatalityTimers = [];
    this.fatalityNodes.forEach((n) => {
      this.tweens.killTweensOf(n);
      if (n.scene) n.destroy();
    });
    this.fatalityNodes = [];
    if (this.fatalityVignette) {
      this.tweens.killTweensOf(this.fatalityVignette);
      this.fatalityVignette.destroy();
      this.fatalityVignette = null;
    }
  }

  /**
   * Quick subtle respawn when Fatalities are set to OFF or skipped by CRITICAL_ONLY threshold
   */
  private playQuickCapturePop(
    capturedPieceId: string,
    attackerStyle: PieceStyleId,
    impactCoord?: { x: number; y: number }
  ): void {
    const victimVisual = this.pieceVisuals.get(capturedPieceId);
    if (!victimVisual) return;

    const guardian = getGuardianConfig(attackerStyle);
    const ix = impactCoord ? impactCoord.x : victimVisual.container.x;
    const iy = impactCoord ? impactCoord.y : victimVisual.container.y;

    AudioService.getInstance().playSfx('capture');
    HapticService.getInstance().medium();
    this.spawnRadialBurst(ix, iy, 12, [guardian.corPrimariaHex, guardian.corSecundariaHex, 0xffffff], 80, this.engine.getSpeedMultiplier());

    const piece = this.engine
      .getState()
      .players.flatMap((p) => p.pieces)
      .find((p) => p.id === capturedPieceId);
    if (!piece) return;

    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    const basePos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
    victimVisual.restX = basePos.x;
    victimVisual.restY = basePos.y;
    victimVisual.restScale = basePos.scale;
    this.setPieceAnimationState(victimVisual, 'offArena', this.getBoxSizeForState(PieceState.BASE), true);

    this.tweens.add({
      targets: victimVisual.container,
      x: basePos.x,
      y: basePos.y,
      scaleX: basePos.scale,
      scaleY: basePos.scale,
      duration: 280,
      ease: 'Cubic.easeOut',
    });
  }

  /**
   * Full Mortal-Kombat-inspired Fatality pipeline:
   * 1) Hitstop freeze + dark vignette + camera focus zoom
   * 2) Multi-frame Guardian `fatality` sheet choreography on attacker + parallel `allyJubilee` on allied board pieces
   * 3) Climax respawn & clean camera/turn restoration (safe under skip/cancel)
   */
  private playFatalitySequence(data: {
    sequence: ActiveFatalitySequence;
    guardian: GuardianConfig;
    attackerPieceId?: string;
    attackerStyle: PieceStyleId;
    attackerAnimationKey?: string;
    allyJubileeAnimationKey?: string;
    allyJubileePieceIds?: string[];
    actingPlayer?: { color: PlayerColor };
    capturedPiece: PieceModel;
    impactCoord?: { x: number; y: number };
    reduced?: boolean;
  }): void {
    this.clearFatalityVisuals();

    const { sequence, guardian, attackerPieceId, capturedPiece, impactCoord, allyJubileePieceIds } = data;
    const victimVisual = this.pieceVisuals.get(capturedPiece.id);
    if (!victimVisual) return;

    const attackerVisual = attackerPieceId ? this.pieceVisuals.get(attackerPieceId) : undefined;
    const manifest = GUARDIANS_MANIFEST[guardian.id];
    const speed = this.engine.getSpeedMultiplier();
    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();

    const ix = impactCoord ? impactCoord.x : victimVisual.container.x;
    const iy = impactCoord ? impactCoord.y : victimVisual.container.y;

    this.activeFatalityAttackerId = attackerPieceId;
    this.activeFatalityOriginalStyle = attackerVisual?.styleId;
    this.activeFatalityVictimId = capturedPiece.id;
    this.activeFatalityJubileeIds = allyJubileePieceIds ? [...allyJubileePieceIds] : [];
    this.activeFatalityImpactCoord = { x: ix, y: iy };
    this.climaxVisualPlayed = false;
    this.spawnFatalityDecal(ix, iy, guardian.corPrimaria);

    // 1. Hitstop Wind-up Anticipation & Background Vignette
    const vignette = this.add.rectangle(
      this.boardSize / 2,
      this.boardSize / 2,
      this.boardSize + 180,
      this.boardSize + 180,
      0x030712,
      0
    );
    this.effectsLayer.add(vignette);
    this.fatalityVignette = vignette;

    const targetAlpha = sequence.reduced ? 0.36 : guardian.cameraPreset.vignetteAlpha;
    this.tweens.add({
      targets: vignette,
      alpha: targetAlpha,
      duration: Math.max(90, sequence.hitstopMs),
      ease: 'Quad.easeOut',
    });

    // Subtle impact freeze-flash on victim (Phaser 4 TintModes.FILL)
    this.stopLivingIdleAnimation(victimVisual);
    victimVisual.pawnSprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.fatalityTimers.push(
      this.time.delayedCall(sequence.hitstopMs, () => {
        if (victimVisual.pawnSprite.scene) {
          victimVisual.pawnSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      })
    );

    // Wind-up crouch on Attacker right during hitstop
    if (attackerVisual) {
      this.stopLivingIdleAnimation(attackerVisual);
      this.tweens.killTweensOf(attackerVisual.container);
      this.tweens.killTweensOf(attackerVisual.pawnBody);
      attackerVisual.styleId = guardian.styleId;
      this.piecesLayer.bringToTop(attackerVisual.container);
      this.setPieceAnimationState(attackerVisual, 'moveTile', 64, true);
      attackerVisual.pawnBody.setAlpha(1);
      this.tweens.add({
        targets: attackerVisual.pawnBody,
        scaleX: 1.18,
        scaleY: 0.84,
        angle: -10,
        y: 4,
        duration: Math.max(75, Math.round(sequence.hitstopMs / speed)),
        ease: 'Sine.easeOut',
      });
    }

    // Camera zoom + pan on full mode (skipped on REDUCED for motion comfort)
    const cam = this.cameras.main;
    if (cam && !sequence.reduced) {
      const targetZoom = this.baseCameraZoom * guardian.cameraPreset.zoom;
      cam.pan(ix, iy, Math.round(220 / speed), 'Cubic.easeOut', true);
      cam.zoomTo(targetZoom, Math.round(240 / speed), 'Cubic.easeOut', true);
    }

    // Begin real 60fps combat choreography right after hitstop freeze
    const hitstopTimer = this.time.delayedCall(sequence.hitstopMs, () => {
      audio.playSfx(guardian.sfxKey as SoundEffect);
      haptic.heavy();
      if (cam) {
        const shakeIntensity = sequence.reduced
          ? guardian.cameraPreset.shakeIntensity * 0.4
          : guardian.cameraPreset.shakeIntensity;
        cam.shake(
          Math.round(guardian.cameraPreset.shakeDurationMs / speed),
          shakeIntensity
        );
      }

      // Attacker 60fps real-time signature strike choreography (keeps attacker fully solid & alive!)
      if (attackerVisual) {
        this.playGuardianCombatChoreography(attackerVisual, victimVisual, ix, iy, guardian, sequence, speed);
      } else {
        this.spawnFatalityCallout(ix, iy, guardian, sequence);
      }

      // Parallel 60fps Ally Jubilee on remaining allied pieces currently on the board
      if (this.activeFatalityJubileeIds.length > 0) {
        if (manifest.animations.allyJubilee.sfxKey) {
          audio.playSfx(manifest.animations.allyJubilee.sfxKey as SoundEffect);
        }
        this.activeFatalityJubileeIds.forEach((allyId, idx) => {
          const allyVisual = this.pieceVisuals.get(allyId);
          if (!allyVisual) return;
          this.piecesLayer.bringToTop(allyVisual.container);
          this.stopLivingIdleAnimation(allyVisual);
          this.tweens.killTweensOf(allyVisual.pawnBody);
          this.setPieceAnimationState(allyVisual, 'allyJubilee', 58, true);

          this.tweens.add({
            targets: allyVisual.pawnBody,
            y: -15,
            scaleX: 1.18,
            scaleY: 1.14,
            angle: idx % 2 === 0 ? 7 : -7,
            yoyo: true,
            repeat: sequence.reduced ? 1 : 2,
            delay: idx * 50,
            duration: Math.round(210 / speed),
            ease: 'Back.easeOut',
          });

          if (!sequence.reduced) {
            this.spawnRadialBurst(
              allyVisual.container.x,
              allyVisual.container.y - 14,
              7,
              [0xfde68a, guardian.corPrimariaHex, 0xffffff],
              38,
              speed
            );
          }
        });
      }

      this.spawnGuardianElementalVFX(ix, iy, guardian, speed, sequence.reduced);
    });

    this.fatalityTimers.push(hitstopTimer);
  }

  private spawnFatalityCallout(
    ix: number,
    iy: number,
    guardian: GuardianConfig,
    sequence: ActiveFatalitySequence
  ): void {
    const callout = this.trackFatalityNode(
      this.add.text(ix, iy - 58, `${guardian.fatalityNome.toUpperCase()}!`, {
        fontSize: '15px',
        fontFamily: 'Fraunces, Georgia, serif',
        fontStyle: 'bold',
        color: '#fde68a',
        stroke: '#090d16',
        strokeThickness: 5,
      }).setOrigin(0.5)
    );
    this.effectsLayer.add(callout);
    this.tweens.add({
      targets: callout,
      y: iy - 98,
      scaleX: 1.16,
      scaleY: 1.16,
      alpha: 0,
      duration: Math.max(460, sequence.totalDurationMs - sequence.hitstopMs),
      ease: 'Cubic.easeOut',
    });
  }

  /**
   * True 60fps real-time Guardian Fatality choreography on the board (zero slideshow frames!)
   */
  private playGuardianCombatChoreography(
    attackerVisual: PieceVisual,
    victimVisual: PieceVisual,
    ix: number,
    iy: number,
    guardian: GuardianConfig,
    sequence: ActiveFatalitySequence,
    speed: number
  ): void {
    const gid = guardian.id;
    const baseAtlas = getAtlasTextureKey(gid);
    const attackStartX = attackerVisual.container.x;
    const attackStartY = attackerVisual.container.y;
    const dx = ix - attackStartX;
    if (Math.abs(dx) > 4) {
      attackerVisual.pawnSprite.setFlipX(dx < 0);
    }

    this.spawnFatalityCallout(ix, iy, guardian, sequence);

    if (sequence.reduced) {
      this.tweens.add({
        targets: attackerVisual.pawnBody,
        scaleX: 1.32,
        scaleY: 1.32,
        y: -12,
        angle: 0,
        alpha: 1,
        duration: Math.round(180 / speed),
        ease: 'Back.easeOut',
      });
      return;
    }

    const totalActionMs = Math.max(650, sequence.totalDurationMs - sequence.hitstopMs);
    const strikeMs = Math.round(Math.min(540, totalActionMs * 0.42));

    // Switch attacker smoothly to triumphant attack/victory sprite pose while keeping solid visibility
    if (this.textures.exists(baseAtlas)) {
      const strikeFrame =
        this.textures.get(baseAtlas).has('victoryCenter_1')
          ? 'victoryCenter_1'
          : this.textures.get(baseAtlas).has('moveTile_2')
            ? 'moveTile_2'
            : 'idle_0';
      attackerVisual.pawnSprite.anims?.stop();
      attackerVisual.pawnSprite.setTexture(baseAtlas, strikeFrame);
      this.sizeSpriteToBox(attackerVisual.pawnSprite, 68, 68);
    }

    if (gid === 'shadow-oni') {
      // High parabolic Kanabo leap straight onto victim with purple shadow afterimages
      let ghostCount = 0;
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: strikeMs,
        ease: 'Linear',
        onUpdate: (tw) => {
          if (!attackerVisual.container.scene) return;
          const p = tw.getValue() ?? 0;
          const pe = Phaser.Math.Easing.Cubic.Out(p);
          const curX = Phaser.Math.Linear(attackStartX, ix - (dx >= 0 ? 18 : -18), pe);
          const curY = Phaser.Math.Linear(attackStartY, iy, pe);
          const arc = Math.sin(p * Math.PI);
          attackerVisual.container.setPosition(curX, curY);
          attackerVisual.pawnBody.y = -74 * arc;
          attackerVisual.pawnBody.setScale(1.24 + 0.14 * arc, 1.24 + 0.14 * arc);
          attackerVisual.pawnBody.angle = Phaser.Math.Linear(-12, 14, pe);

          if (p > 0.12 && p < 0.88 && Math.floor(p * 8) > ghostCount) {
            ghostCount++;
            const ghost = this.trackFatalityNode(
              this.add.circle(curX, curY + attackerVisual.pawnBody.y - 10, 14, 0xa855f7, 0.45)
            );
            this.effectsLayer.add(ghost);
            this.tweens.add({
              targets: ghost,
              scale: 0.2,
              alpha: 0,
              duration: Math.round(240 / speed),
              onComplete: () => ghost.destroy(),
            });
          }
        },
        onComplete: () => {
          if (!attackerVisual.container.scene) return;
          attackerVisual.pawnBody.y = 0;
          attackerVisual.pawnBody.angle = 0;
          this.tweens.add({
            targets: attackerVisual.pawnBody,
            scaleX: 1.42,
            scaleY: 1.14,
            duration: Math.round(90 / speed),
            yoyo: true,
            ease: 'Quad.easeOut',
          });
        },
      });
    } else if (gid === 'solar-phoenix') {
      // Soaring fiery swoop right over victim igniting a roaring supernova flare
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: strikeMs,
        ease: 'Linear',
        onUpdate: (tw) => {
          if (!attackerVisual.container.scene) return;
          const p = tw.getValue() ?? 0;
          const arc = Math.sin(p * Math.PI);
          attackerVisual.pawnBody.y = -52 * arc;
          attackerVisual.pawnBody.setScale(1.28 + 0.18 * arc, 1.28 + 0.18 * arc);
          attackerVisual.pawnBody.angle = Math.sin(p * Math.PI * 2) * 8;
        },
        onComplete: () => {
          if (!attackerVisual.container.scene) return;
          attackerVisual.pawnBody.setScale(1.32, 1.32);
          attackerVisual.pawnBody.angle = 0;
        },
      });
    } else if (gid === 'chrono-scarab') {
      // Winged temporal hover + crisp laser beam connecting Scarab directly to victim
      this.tweens.add({
        targets: attackerVisual.pawnBody,
        y: -26,
        scaleX: 1.34,
        scaleY: 1.34,
        angle: 0,
        duration: Math.round(strikeMs * 0.65),
        ease: 'Back.easeOut',
      });
      const beam = this.trackFatalityNode(
        this.add.line(0, 0, attackStartX, attackStartY - 22, ix, iy - 12, 0x38bdf8, 0.95)
      );
      beam.setOrigin(0, 0);
      beam.setLineWidth(11, 4);
      this.effectsLayer.add(beam);
      this.tweens.add({
        targets: beam,
        alpha: 0,
        duration: Math.round(480 / speed),
        delay: Math.round(140 / speed),
        ease: 'Quad.easeOut',
      });
    } else {
      // Leviathan surge / Golem levitation / Wyrm serpentine strike
      const lungeDist = gid === 'astral-golem' ? 14 : 26;
      const dirX = Math.abs(dx) > 1 ? Math.sign(dx) * lungeDist : 0;
      const dirY = Math.abs(iy - attackStartY) > 1 ? Math.sign(iy - attackStartY) * lungeDist : 0;
      this.tweens.add({
        targets: attackerVisual.pawnBody,
        x: dirX,
        y: dirY - (gid === 'astral-golem' ? 28 : 14),
        scaleX: 1.36,
        scaleY: 1.36,
        angle: 0,
        duration: Math.round(strikeMs * 0.55),
        ease: 'Back.easeOut',
        yoyo: true,
      });
      // Subtle victim tremble before climax blast
      this.tweens.add({
        targets: victimVisual.pawnBody,
        x: 4,
        yoyo: true,
        repeat: 4,
        duration: Math.round(45 / speed),
      });
    }
  }

  private spawnGuardianElementalVFX(
    x: number,
    y: number,
    guardian: GuardianConfig,
    speed: number,
    reduced: boolean
  ): void {
    const flash = this.trackFatalityNode(this.add.circle(x, y, 16, 0xffffff, 0.92));
    this.effectsLayer.add(flash);
    this.tweens.add({
      targets: flash,
      radius: reduced ? 42 : 68,
      alpha: 0,
      duration: Math.round(240 / speed),
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    });

    if (reduced) {
      this.spawnRadialBurst(x, y, 14, [guardian.corPrimariaHex, guardian.corSecundariaHex, 0xffffff], 95, speed);
      return;
    }

    const id = guardian.id;
    if (id === 'chrono-scarab') {
      const beam = this.trackFatalityNode(this.add.rectangle(x - 36, y - 16, 138, 14, 0x7dd3fc, 0.95));
      beam.setAngle(22);
      beam.setStrokeStyle(2, 0xfde68a, 1);
      this.effectsLayer.add(beam);
      this.tweens.add({
        targets: beam,
        scaleX: 1.4,
        scaleY: 0.15,
        alpha: 0,
        duration: Math.round(480 / speed),
        ease: 'Quad.easeOut',
      });

      for (let i = 0; i < 16; i++) {
        const gear = this.trackFatalityNode(this.add.circle(x, y, Phaser.Math.Between(5, 8), 0xeab308, 1));
        gear.setStrokeStyle(2, 0x38bdf8, 0.95);
        this.effectsLayer.add(gear);
        const rad = Phaser.Math.DegToRad(i * 22.5 + Phaser.Math.Between(-5, 5));
        const dist = Phaser.Math.Between(60, 145);
        this.tweens.add({
          targets: gear,
          x: x + Math.cos(rad) * dist,
          y: y + Math.sin(rad) * dist,
          scale: 0.2,
          alpha: 0,
          duration: Math.round(580 / speed),
          ease: 'Quad.easeOut',
        });
      }
      this.spawnRadialBurst(x, y, 26, [0x38bdf8, 0xe0f2fe, 0xfacc15, 0xffffff], 145, speed);
    } else if (id === 'void-leviathan') {
      [0x0f766e, 0x2dd4bf, 0x67e8f9].forEach((cHex, idx) => {
        const swirl = this.trackFatalityNode(this.add.circle(x, y, 16 + idx * 6, cHex, 0.18));
        swirl.setStrokeStyle(5 - idx, cHex, 0.95);
        this.effectsLayer.add(swirl);
        this.tweens.add({
          targets: swirl,
          scale: 5.5 + idx * 0.9,
          alpha: 0,
          duration: Math.round((520 + idx * 120) / speed),
          ease: 'Cubic.easeOut',
        });
      });
      this.spawnRadialBurst(x, y, 30, [0x2dd4bf, 0xa5f3fc, 0x0e7490, 0x0f172a], 150, speed);
    } else if (id === 'solar-phoenix') {
      [0xf97316, 0xfacc15].forEach((cHex, idx) => {
        const ring = this.trackFatalityNode(this.add.circle(x, y, 16, cHex, 0.24));
        ring.setStrokeStyle(5.5 - idx * 1.5, cHex, 1);
        this.effectsLayer.add(ring);
        this.tweens.add({
          targets: ring,
          scale: 5.4 + idx * 1.3,
          alpha: 0,
          duration: Math.round((480 + idx * 130) / speed),
          ease: 'Cubic.easeOut',
        });
      });
      // Rising solar embers
      for (let i = 0; i < 20; i++) {
        const ember = this.trackFatalityNode(
          this.add.circle(x + Phaser.Math.Between(-36, 36), y + 12, Phaser.Math.Between(3, 6), i % 2 === 0 ? 0xf97316 : 0xfde047)
        );
        this.effectsLayer.add(ember);
        this.tweens.add({
          targets: ember,
          y: y - Phaser.Math.Between(90, 170),
          x: ember.x + Phaser.Math.Between(-30, 30),
          alpha: 0,
          scale: 0.2,
          duration: Math.round(Phaser.Math.Between(520, 820) / speed),
          ease: 'Quad.easeOut',
        });
      }
      this.spawnRadialBurst(x, y, 30, [0xff3b00, 0xf97316, 0xfacc15, 0xffffff], 155, speed);
    } else if (id === 'shadow-oni') {
      [-32, 0, 32].forEach((deg) => {
        const bolt = this.trackFatalityNode(this.add.rectangle(x, y - 36, 7, 130, 0xd8b4fe, 0.96));
        bolt.setAngle(deg);
        bolt.setStrokeStyle(2, 0x7e22ce, 1);
        this.effectsLayer.add(bolt);
        this.tweens.add({
          targets: bolt,
          scaleX: 0.1,
          alpha: 0,
          duration: Math.round(420 / speed),
          ease: 'Quad.easeOut',
        });
      });
      const crack = this.trackFatalityNode(this.add.circle(x, y + 6, 18, 0x9333ea, 0.28));
      crack.setStrokeStyle(5, 0xe9d5ff, 1);
      this.effectsLayer.add(crack);
      this.tweens.add({
        targets: crack,
        scale: 5.2,
        alpha: 0,
        duration: Math.round(520 / speed),
        ease: 'Quad.easeOut',
      });
      this.spawnRadialBurst(x, y, 28, [0xa855f7, 0xe9d5ff, 0x22c55e, 0x64748b], 150, speed);
    } else if (id === 'astral-golem') {
      const gravPulse = this.trackFatalityNode(this.add.circle(x, y, 76, 0xa855f7, 0.22));
      gravPulse.setStrokeStyle(4, 0xe9d5ff, 0.95);
      this.effectsLayer.add(gravPulse);
      this.tweens.add({
        targets: gravPulse,
        scale: 0.18,
        duration: Math.round(220 / speed),
        ease: 'Quad.easeIn',
        onComplete: () => {
          if (!gravPulse.scene) return;
          gravPulse.destroy();
          for (let i = 0; i < 18; i++) {
            const shard = this.trackFatalityNode(
              this.add.rectangle(
                x,
                y,
                Phaser.Math.Between(6, 11),
                Phaser.Math.Between(12, 22),
                Phaser.Utils.Array.GetRandom([0xffffff, 0xc084fc, 0x9333ea, 0xe9d5ff])
              )
            );
            shard.setAngle(i * 20);
            this.effectsLayer.add(shard);
            const rad = Phaser.Math.DegToRad(i * 20 + Phaser.Math.Between(-8, 8));
            const dist = Phaser.Math.Between(62, 150);
            this.tweens.add({
              targets: shard,
              x: x + Math.cos(rad) * dist,
              y: y + Math.sin(rad) * dist,
              angle: shard.angle + 240,
              scale: 0.15,
              alpha: 0,
              duration: Math.round(580 / speed),
              ease: 'Quad.easeOut',
            });
          }
        },
      });
    } else {
      // venomous-wyrm
      [0x84cc16, 0x4ade80].forEach((cHex, idx) => {
        const acidRing = this.trackFatalityNode(this.add.circle(x, y, 14, cHex, 0.28));
        acidRing.setStrokeStyle(4.5 - idx, 0xd9f99d, 1);
        this.effectsLayer.add(acidRing);
        this.tweens.add({
          targets: acidRing,
          scale: 5.1 + idx * 1.1,
          alpha: 0,
          duration: Math.round((480 + idx * 110) / speed),
          ease: 'Quad.easeOut',
        });
      });
      this.spawnRadialBurst(x, y, 28, [0x84cc16, 0xbef264, 0x22c55e, 0xd9f99d], 145, speed);
    }
  }

  /**
   * Executes climax blast & respawn back to base (guaranteed on natural climax OR skip/cancel)
   */
  private executeClimaxRespawn(capturedPieceId: string, sequence: ActiveFatalitySequence): void {
    if (this.climaxVisualPlayed) return;
    this.climaxVisualPlayed = true;

    const victimVisual = this.pieceVisuals.get(capturedPieceId);
    if (!victimVisual) return;

    const speed = this.engine.getSpeedMultiplier();
    const guardian = sequence.guardian;
    const ix = this.activeFatalityImpactCoord?.x ?? victimVisual.container.x;
    const iy = this.activeFatalityImpactCoord?.y ?? victimVisual.container.y;

    this.spawnRadialBurst(ix, iy, 22, [guardian.corPrimariaHex, guardian.corSecundariaHex, 0xffffff], 140, speed);
    this.piecesLayer.bringToTop(victimVisual.container);
    this.tweens.killTweensOf(victimVisual.container);
    this.tweens.killTweensOf(victimVisual.pawnBody);

    const blastHeight = guardian.styleId === 'GOLEM' ? -68 : -52;
    this.tweens.add({
      targets: victimVisual.pawnBody,
      y: blastHeight,
      angle: 720,
      scaleX: 0.4,
      scaleY: 0.4,
      alpha: 0.25,
      duration: Math.round(280 / speed),
      ease: 'Quad.easeOut',
      onComplete: () => {
        const piece = this.engine
          .getState()
          .players.flatMap((p) => p.pieces)
          .find((p) => p.id === capturedPieceId);
        if (!piece) return;

        const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
        const basePos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
        victimVisual.restX = basePos.x;
        victimVisual.restY = basePos.y;
        victimVisual.restScale = basePos.scale;
        this.setPieceAnimationState(victimVisual, 'offArena', this.getBoxSizeForState(PieceState.BASE), true);

        this.tweens.add({
          targets: victimVisual.container,
          x: basePos.x,
          y: basePos.y,
          scaleX: basePos.scale,
          scaleY: basePos.scale,
          duration: Math.round(340 / speed),
          ease: 'Cubic.easeInOut',
        });

        this.tweens.add({
          targets: victimVisual.pawnBody,
          y: 0,
          angle: 0,
          scaleX: 1,
          scaleY: 1,
          alpha: 1,
          duration: Math.round(340 / speed),
          ease: 'Back.easeOut',
        });
      },
    });
  }

  /**
   * Restores camera zoom/pan, vignette, attacker/ally/victim animations, and piece positions on complete or skip/cancel
   */
  private restoreCameraAndArena(): void {
    this.clearFatalityVisuals();

    const cam = this.cameras.main;
    if (cam) {
      cam.pan(this.boardSize / 2, this.boardSize / 2, 200, 'Cubic.easeOut', true);
      cam.zoomTo(this.baseCameraZoom, 220, 'Cubic.easeOut', true);
    }

    if (this.activeFatalityAttackerId) {
      const attackerVisual = this.pieceVisuals.get(this.activeFatalityAttackerId);
      if (attackerVisual) {
        this.stopLivingIdleAnimation(attackerVisual);
        this.tweens.killTweensOf(attackerVisual.pawnBody);
        attackerVisual.pawnBody.setPosition(0, 0);
        attackerVisual.pawnBody.setScale(1, 1);
        attackerVisual.pawnBody.angle = 0;
        attackerVisual.pawnBody.alpha = 1;
        attackerVisual.pawnSprite.setFlipX(false);
        if (this.activeFatalityOriginalStyle) {
          attackerVisual.styleId = this.activeFatalityOriginalStyle;
        }
        this.setPieceAnimationState(attackerVisual, 'idle', this.getBoxSizeForState(PieceState.BOARD), true);
      }
    }

    if (this.activeFatalityJubileeIds.length > 0) {
      const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
      this.activeFatalityJubileeIds.forEach((allyId) => {
        const allyVisual = this.pieceVisuals.get(allyId);
        if (!allyVisual) return;
        this.stopLivingIdleAnimation(allyVisual);
        this.tweens.killTweensOf(allyVisual.pawnBody);
        allyVisual.pawnBody.setPosition(0, 0);
        allyVisual.pawnBody.setScale(1, 1);
        allyVisual.pawnBody.angle = 0;
        const piece = allPieces.find((p) => p.id === allyId);
        const boxSize = this.getBoxSizeForState(piece?.state ?? PieceState.BOARD);
        this.setPieceAnimationState(allyVisual, this.getRestingAnimationState(allyId), boxSize, true);
      });
    }

    if (this.activeFatalityVictimId) {
      const victimVisual = this.pieceVisuals.get(this.activeFatalityVictimId);
      if (victimVisual) {
        this.stopLivingIdleAnimation(victimVisual);
        victimVisual.pawnSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        victimVisual.pawnBody.setPosition(0, 0);
        victimVisual.pawnBody.setScale(1, 1);
        victimVisual.pawnBody.angle = 0;
        victimVisual.pawnBody.alpha = 1;
        this.setPieceAnimationState(victimVisual, 'offArena', this.getBoxSizeForState(PieceState.BASE), true);
      }
    }

    this.activeFatalityAttackerId = undefined;
    this.activeFatalityOriginalStyle = undefined;
    this.activeFatalityVictimId = undefined;
    this.activeFatalityJubileeIds = [];
    this.activeFatalityImpactCoord = null;
    this.updateAllPiecePositions();
  }

  private spawnRadialBurst(
    x: number,
    y: number,
    count: number,
    colors: number[],
    maxDist: number,
    speed: number
  ): void {
    for (let i = 0; i < count; i++) {
      const spark = this.add.circle(
        x,
        y,
        Phaser.Math.Between(3, 6.5),
        Phaser.Utils.Array.GetRandom(colors)
      );
      this.effectsLayer.add(spark);
      const rad = Phaser.Math.DegToRad(Phaser.Math.Between(0, 360));
      const dist = Phaser.Math.Between(36, maxDist);

      this.tweens.add({
        targets: spark,
        x: x + Math.cos(rad) * dist,
        y: y + Math.sin(rad) * dist,
        scale: 0.15,
        alpha: 0,
        duration: Math.round(Phaser.Math.Between(320, 560) / speed),
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }

  /**
   * Triumphant multi-wave arena fireworks & fluttering confetti ribbons when a winner is crowned
   */
  private launchGrandVictoryConfetti(winnerColor: PlayerColor): void {
    const pal = PAWN_PALETTES[winnerColor];
    const center = this.boardSize / 2;
    const colors = [0xf4da7e, 0xd4af37, pal.glowHex, 0xffffff, 0x22c55e, 0xe63946, 0x3b82f6];

    this.cameras.main.shake(320, 0.01);

    const origins = [
      { x: center, y: center, delay: 0 },
      { x: this.boardSize * 0.22, y: this.boardSize * 0.22, delay: 220 },
      { x: this.boardSize * 0.78, y: this.boardSize * 0.22, delay: 380 },
      { x: this.boardSize * 0.22, y: this.boardSize * 0.78, delay: 540 },
      { x: this.boardSize * 0.78, y: this.boardSize * 0.78, delay: 700 },
      { x: center, y: center * 0.85, delay: 920 },
    ];

    origins.forEach((o) => {
      this.time.delayedCall(o.delay, () => {
        const ring = this.add.circle(o.x, o.y, 12, pal.glowHex, 0.2);
        ring.setStrokeStyle(3.5, 0xf4da7e, 1);
        this.effectsLayer.add(ring);
        this.tweens.add({
          targets: ring,
          scale: 6,
          alpha: 0,
          duration: 620,
          ease: 'Quad.easeOut',
          onComplete: () => ring.destroy(),
        });

        for (let i = 0; i < 34; i++) {
          const ribbon = this.add.rectangle(
            o.x,
            o.y,
            Phaser.Math.Between(6, 11),
            Phaser.Math.Between(10, 16),
            Phaser.Utils.Array.GetRandom(colors)
          );
          ribbon.setAngle(Phaser.Math.Between(0, 360));
          this.effectsLayer.add(ribbon);

          const rad = Phaser.Math.DegToRad(Phaser.Math.Between(0, 360));
          const dist = Phaser.Math.Between(80, 260);
          this.tweens.add({
            targets: ribbon,
            x: o.x + Math.cos(rad) * dist,
            y: o.y + Math.sin(rad) * dist + 55,
            angle: ribbon.angle + Phaser.Math.Between(-320, 320),
            scaleY: 0.25,
            alpha: 0,
            duration: Phaser.Math.Between(900, 1450),
            ease: 'Cubic.easeOut',
            onComplete: () => ribbon.destroy(),
          });
        }
      });
    });
  }

  private spawnVictoryConfetti(x: number, y: number): void {
    const colors = [0xf2d572, 0xd4af37, 0xc82333, 0x15803d, 0x1d4ed8, 0xfbf7ee];
    for (let i = 0; i < 36; i++) {
      const ribbon = this.add.rectangle(
        x,
        y,
        Phaser.Math.Between(5, 9),
        Phaser.Math.Between(8, 14),
        Phaser.Utils.Array.GetRandom(colors)
      );
      ribbon.setAngle(Phaser.Math.Between(0, 360));
      this.effectsLayer.add(ribbon);

      const rad = Phaser.Math.DegToRad(Phaser.Math.Between(0, 360));
      const dist = Phaser.Math.Between(50, 155);

      this.tweens.add({
        targets: ribbon,
        x: x + Math.cos(rad) * dist,
        y: y + Math.sin(rad) * dist + 22,
        angle: ribbon.angle + Phaser.Math.Between(-240, 240),
        alpha: 0,
        scale: 0.25,
        duration: Phaser.Math.Between(550, 980),
        ease: 'Quad.easeOut',
        onComplete: () => ribbon.destroy(),
      });
    }
  }

  private fatalityDecals: Phaser.GameObjects.GameObject[] = [];

  private spawnFatalityDecal(x: number, y: number, colorHex: string = '#eab308'): void {
    if (!this.effectsLayer) return;
    const decal = this.add.circle(x, y, 22, Phaser.Display.Color.HexStringToColor(colorHex).color, 0.45);
    decal.setStrokeStyle(2.5, 0xfde68a, 0.85);
    this.effectsLayer.add(decal);
    this.effectsLayer.sendToBack(decal);
    this.fatalityDecals.push(decal);

    if (this.fatalityDecals.length > 6) {
      const old = this.fatalityDecals.shift();
      if (old && (old as any).scene) (old as any).destroy();
    }

    this.tweens.add({
      targets: decal,
      scaleX: 1.25,
      scaleY: 1.25,
      alpha: 0.25,
      yoyo: true,
      repeat: -1,
      duration: 900,
      ease: 'Sine.easeInOut',
    });
  }
}
