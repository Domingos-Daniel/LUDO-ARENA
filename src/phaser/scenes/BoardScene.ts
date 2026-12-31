import Phaser from 'phaser';
import { GameEngine } from '../../game/core/GameEngine';
import { GameEventType } from '../../game/core/GameEvents';
import { PlayerColor, PieceModel, PieceState } from '../../game/board/PieceState';
import { COLOR_PATHS, MAIN_PATH_GRID_COORDS, SAFE_CELL_INDICES } from '../../game/board/BoardPath';
import {
  DEFAULT_BOT_STYLES,
  PieceStyleId,
  normalizePieceStyleId,
} from '../../game/board/PieceCatalog';
import { GuardianHomePalette, getGuardianHomePalette } from '../../game/board/guardianHomePalette';
import {
  AnimationState,
  FatalityBeat,
  GUARDIANS_MANIFEST,
  GUARDIAN_FATALITY_BEATS,
  GUARDIAN_LOCOMOTION,
  GUARDIAN_SPRITE_METRICS,
  GuardianConfig,
  GuardianId,
  PHOENIX_NOBASE_FRAME_HEIGHT,
  PHOENIX_NOBASE_FRAME_WIDTH,
  PHOENIX_NOBASE_STRIP_PATH,
  PHOENIX_NOBASE_TEXTURE_KEY,
  computeNormalizedSpriteSize,
  getAtlasJsonPath,
  getAtlasTextureKey,
  getFatalityStageScale,
  getGuardianConfig,
  getMobilePieceTargetHeightPx,
  getStepHopDurationMs,
  normalizeGuardianId,
  resolveFlipXForTarget,
  sampleOniWalkStep,
} from '../../game/board/guardians.config';
import { getForwardDirectionDx } from '../../game/board/BoardModel';
import { ActiveFatalitySequence } from '../../game/fatality/FatalityDirector';
import { computeFatalityStageFraming } from '../../game/fatality/FatalityFraming';
import { POWER_CATALOG, PowerId } from '../../game/modes/PowerCatalog';
import { GuardianTerrainEffect, GuardianTerrainMarker, getGuardianTerrainProfile } from '../../game/modes/PowerTerrain';
import { AudioService, SoundEffect } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import { getLocalizedGuardian, t } from '../../services/I18nService';
import {
  ArenaPerformanceProfile,
  getRuntimeArenaPerformanceProfile,
} from '../../game/core/ArenaPerformanceProfile';
import {
  getPieceSettleTweenMs,
  getPoisonWobbleStepMs,
  getPortalTweenHalfDurationMs,
  getPostMoveSettleMs,
} from '../../game/core/diceTiming';

interface PieceVisual {
  pieceId: string;
  styleId: PieceStyleId;
  color: PlayerColor;
  container: Phaser.GameObjects.Container;
  pawnBody: Phaser.GameObjects.Container;
  pawnSprite: Phaser.GameObjects.Sprite;
  teamBase: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  glowRing: Phaser.GameObjects.Image;
  restX: number;
  restY: number;
  restScale: number;
  facingFlipX: boolean;
  isMoving: boolean;
  activeMoveToken: number;
  activeAnimState?: AnimationState;
  activeTargetHeight?: number;
  livingTween?: Phaser.Tweens.Tween;
  positionTween?: Phaser.Tweens.Tween;
  tweenTargetX?: number;
  tweenTargetY?: number;
  tweenTargetScale?: number;
  pieceIndex: number;
  badge?: Phaser.GameObjects.Container;
  badgeText?: Phaser.GameObjects.Text;
  badgePips?: Phaser.GameObjects.Graphics;
  shieldGraphic?: Phaser.GameObjects.Image;
  powerRingSprite?: Phaser.GameObjects.Image;
  statusContainer?: Phaser.GameObjects.Container;
  lastPowerRingKey?: string;
  lastStatusKey?: string;
}

interface ActiveFatalityDecal {
  node: Phaser.GameObjects.Container;
  turnsRemaining: number;
}

export class BoardScene extends Phaser.Scene {
  private engine!: GameEngine;
  private boardLayer!: Phaser.GameObjects.Container;
  private decalsLayer!: Phaser.GameObjects.Container;
  private effectsLayer!: Phaser.GameObjects.Container;
  private piecesLayer!: Phaser.GameObjects.Container;
  private fatalityVignetteLayer!: Phaser.GameObjects.Container;
  private fatalityStageLayer!: Phaser.GameObjects.Container;
  private staticBoardRT?: Phaser.GameObjects.RenderTexture;
  private pieceVisuals: Map<string, PieceVisual> = new Map();
  private terrainMarkerVisuals = new Map<string, { container: Phaser.GameObjects.Container; cellIndex: number }>();
  private previewDots: Phaser.GameObjects.GameObject[] = [];
  private reachableMarkers: Phaser.GameObjects.GameObject[] = [];
  private boardSize = 720;
  /** Board-px of extra camera headroom above the board for top-row pieces. */
  private static readonly TOP_PIECE_HEADROOM = 60;
  private cellSize = 48;
  private baseCameraZoom = 1;
  private isCompactViewport = false;
  private perfProfile: ArenaPerformanceProfile = getRuntimeArenaPerformanceProfile();
  private debugPreviewNodes: Phaser.GameObjects.GameObject[] = [];
  private debugPreviewTimer?: Phaser.Time.TimerEvent;
  private courtyardGlowImages: Map<PlayerColor, Phaser.GameObjects.Image> = new Map();
  private activeGlowTween?: Phaser.Tweens.Tween;
  private activeCourtyardColor?: PlayerColor;
  private activeCourtyardRolling = false;
  private centerCrownGroup?: Phaser.GameObjects.Container;
  private centerSanctumPulse?: Phaser.GameObjects.Image;

  // Active Fatality tracking for clean skip/cancel restoration
  private fatalityVignette: Phaser.GameObjects.Rectangle | null = null;
  private fatalityNodes: Phaser.GameObjects.GameObject[] = [];
  private fatalityTimers: Phaser.Time.TimerEvent[] = [];
  private fatalityDecals: ActiveFatalityDecal[] = [];
  private activeFatalityAttackerId?: string;
  private activeFatalityOriginalStyle?: PieceStyleId;
  private activeFatalityVictimId?: string;
  private activeFatalityJubileeIds: string[] = [];
  private activeFatalityImpactCoord: { x: number; y: number } | null = null;
  private climaxVisualPlayed = false;
  private victoryCeremonyTimer?: Phaser.Time.TimerEvent;

  private onAmbiguousPieceTap?: (pieces: PieceModel[], onSelectOverride?: (pieceId: string) => void) => void;
  private powerTargetMode: {
    powerId: PowerId;
    targetPieceIds: string[];
    targetLabels?: Record<string, string>;
    onSelect: (pieceId: string) => void;
  } | null = null;
  private powerTargetNodes: Phaser.GameObjects.GameObject[] = [];
  private powerTargetBadgeHits: Array<{ pieceId: string; x: number; y: number }> = [];
  private moveChoiceNodes: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super({ key: 'BoardScene' });
  }

  public init(data: {
    engine: GameEngine;
    onAmbiguousPieceTap?: (pieces: PieceModel[], onSelectOverride?: (pieceId: string) => void) => void;
  }): void {
    this.engine = data.engine;
    this.onAmbiguousPieceTap = data.onAmbiguousPieceTap;
    this.boardSize = this.engine.getBoardModel().size;
    this.cellSize = this.boardSize / 15;
    this.isCompactViewport = typeof window !== 'undefined' && window.innerWidth < 700;
    this.perfProfile = getRuntimeArenaPerformanceProfile();
  }

  public preload(): void {
    const usedGuardianIds = [...new Set(this.engine.getState().players.map((player) => normalizeGuardianId(player.pieceStyle)))];
    usedGuardianIds.forEach((gid) => {
      const manifest = GUARDIANS_MANIFEST[gid];
      const baseAtlasKey = getAtlasTextureKey(gid);
      if (!this.textures.exists(baseAtlasKey)) {
        this.load.atlas(baseAtlasKey, manifest.assets.baseAtlas, getAtlasJsonPath(manifest.assets.baseAtlas));
      }
    });

    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => this.updateArenaLoading(progress));

    if (usedGuardianIds.includes('solar-phoenix') && !this.textures.exists(PHOENIX_NOBASE_TEXTURE_KEY)) {
      this.load.spritesheet(PHOENIX_NOBASE_TEXTURE_KEY, PHOENIX_NOBASE_STRIP_PATH, {
        frameWidth: PHOENIX_NOBASE_FRAME_WIDTH,
        frameHeight: PHOENIX_NOBASE_FRAME_HEIGHT,
      });
    }
  }

  public create(): void {
    this.boardLayer = this.add.container(0, 0).setDepth(0);
    this.decalsLayer = this.add.container(0, 0).setDepth(5);
    this.effectsLayer = this.add.container(0, 0).setDepth(10);
    this.piecesLayer = this.add.container(0, 0).setDepth(20);
    this.fatalityVignetteLayer = this.add.container(0, 0).setDepth(40);
    this.fatalityStageLayer = this.add.container(0, 0).setDepth(50);

    this.ensureProceduralTextures();

    const staticBoardContainer = this.add.container(0, 0);
    this.drawBoardBackground(staticBoardContainer);
    this.drawBases(staticBoardContainer, this.boardLayer);
    this.drawMainPathCells(staticBoardContainer);
    this.drawHomeColumns(staticBoardContainer);
    this.drawCenterVictoryTriangle(staticBoardContainer, this.boardLayer);
    this.createGuardianArenaAmbience(staticBoardContainer, this.boardLayer);

    // Bake all static board geometry, tiles, courtyards, text numerals, and aura rings
    // into a single GPU texture so idle & gameplay frames render 1 quad instead of 60+ Graphics/Text paths.
    const rtPad = 20;
    const rtSpan = this.boardSize + rtPad * 2;
    const staticRt = this.add.renderTexture(this.boardSize / 2, this.boardSize / 2, rtSpan, rtSpan);
    staticRt.draw(staticBoardContainer, rtPad, rtPad);
    staticRt.render();
    this.boardLayer.addAt(staticRt, 0);
    this.staticBoardRT = staticRt;
    staticBoardContainer.destroy(true);

    // Add markers after the painted board cells, otherwise their backing tiles
    // cover them on first render. Keep them below pieces and gameplay VFX.
    this.syncPowerTerrainMarkers();

    this.registerGuardianAnimations();
    this.createPieces();
    this.updateAllPiecePositions();
    this.setupEngineEventListeners();
    this.updateArenaLoading(1, true);

    const initialActive = this.engine.getActivePlayer();
    if (initialActive) {
      this.updateActiveCourtyardGlow(initialActive.color, false);
    }

    this.scale.on('resize', this.handleResize, this);
    this.input.on('pointerdown', this.handleBoardPointerDown, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleSceneShutdown, this);
    this.handleResize();
  }

  private handleSceneShutdown(): void {
    this.scale.off('resize', this.handleResize, this);
    this.input.off('pointerdown', this.handleBoardPointerDown, this);
    this.clearPowerTargetNodes();
    this.clearMoveChoiceNodes();
    this.powerTargetMode = null;
    this.clearDebugPreviewNodes();
    if (this.staticBoardRT) {
      this.staticBoardRT.destroy();
      this.staticBoardRT = undefined;
    }
  }

  private getSeatPalette(color: PlayerColor): GuardianHomePalette {
    const player = this.engine?.getState().players.find((p) => p.color === color);
    const styleId = normalizePieceStyleId(player?.pieceStyle || DEFAULT_BOT_STYLES[color]);
    return getGuardianHomePalette(styleId);
  }

  private handleResize(): void {
    const cam = this.cameras.main;
    if (!cam) return;

    const width = this.scale.width;
    const height = this.scale.height;
    const isMobileViewport = width < 700 || (typeof window !== 'undefined' && window.innerWidth < 700);
    this.isCompactViewport = isMobileViewport;
    // Top-row Guardian sprites (and their hop apex) rise above the board's top edge;
    // reserve asymmetric headroom so the camera viewport never clips them.
    const topHeadroom = BoardScene.TOP_PIECE_HEADROOM;
    const frameSpan = this.boardSize + (isMobileViewport ? 14 : 30) + topHeadroom;
    const availW = Math.max(200, width - 2);
    const availH = Math.max(200, height - 2);
    const scale = Math.min(availW / frameSpan, availH / frameSpan);

    this.baseCameraZoom = scale;
    if (!this.engine?.isInputBlocked()) {
      cam.setZoom(scale);
      cam.centerOn(this.boardSize / 2, this.boardSize / 2 - topHeadroom / 2);
    }
    this.pieceVisuals.forEach((visual) => {
      this.syncPieceHitArea(visual.container, visual.restScale);
    });
  }

  private syncPieceHitArea(container: Phaser.GameObjects.Container, scale: number): void {
    const safeZoom = Math.max(0.25, this.baseCameraZoom * Math.max(0.35, scale));
    const dprScale = Math.max(1, this.scale.displayScale?.x || 1);
    const minBoardPx = Math.round((44 * dprScale) / safeZoom);
    const hitW = Math.min(84, Math.max(52, minBoardPx));
    const hitH = Math.min(92, Math.max(58, minBoardPx));
    container.setSize(hitW, hitH);
    const hitArea = container.input?.hitArea as Phaser.Geom.Rectangle | undefined;
    if (hitArea && typeof hitArea.setTo === 'function') {
      // Phaser Container hitArea coordinates are shifted by displayOrigin (hitW/2, hitH/2),
      // so origin MUST stay (0, 0) to keep the hitbox centered on the piece instead of up-left!
      hitArea.setTo(0, 0, hitW, hitH);
    }
  }

  /**
   * Authoritative tap resolver: checks ONLY validPieceIds near the tapped world coordinate
   * so neighboring/higher bot or non-movable pieces can never swallow a player's tap.
   */
  private handleBoardPointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.engine.isInputBlocked()) return;
    const state = this.engine.getState();
    const activePlayer = this.engine.getActivePlayer();
    if (!activePlayer || activePlayer.type !== 'HUMAN') return;

    const cam = this.cameras.main;
    if (!cam) return;
    const wp = cam.getWorldPoint(pointer.x, pointer.y);
    const safeZoom = Math.max(0.28, this.baseCameraZoom || 0.5);
    const dprScale = Math.max(1, this.scale.displayScale?.x || 1);
    // Generous ~32 CSS px radius (~64 CSS px diameter) centered on each piece visual
    const maxRadius = Math.max(42, (32 * dprScale) / safeZoom);
    const maxRadiusSq = maxRadius * maxRadius;

    // Priority 1: Direct on-board targeting for Mist Shield / Wall / Swap
    if (this.powerTargetMode && this.powerTargetMode.targetPieceIds.length > 0) {
      const targetIds = this.powerTargetMode.targetPieceIds;
      const selectCb = this.powerTargetMode.onSelect;

      // 1a. Check direct tap on a floating numbered tooltip pill first (disambiguates stacks instantly!)
      let closestBadge: { pieceId: string; distSq: number } | null = null;
      const badgeRadiusSq = Math.pow(Math.max(36, (26 * dprScale) / safeZoom), 2);
      for (const hit of this.powerTargetBadgeHits) {
        const dx = wp.x - hit.x;
        const dy = wp.y - hit.y;
        const distSq = dx * dx + dy * dy;
        if (distSq <= badgeRadiusSq && (!closestBadge || distSq < closestBadge.distSq)) {
          closestBadge = { pieceId: hit.pieceId, distSq };
        }
      }
      if (closestBadge) {
        HapticService.getInstance().light();
        const visual = this.pieceVisuals.get(closestBadge.pieceId);
        if (visual) {
          visual.container.setScale(visual.restScale * 1.18);
          this.tweens.add({
            targets: visual.container,
            scale: visual.restScale,
            duration: 180,
            ease: 'Back.easeOut',
          });
        }
        this.setPowerTargetMode(null);
        selectCb(closestBadge.pieceId);
        return;
      }

      // 1b. Check direct tap on the glowing piece visual
      let closestTarget: PieceModel | null = null;
      let closestTargetDistSq = maxRadiusSq;

      for (const player of state.players) {
        for (const piece of player.pieces) {
          if (!targetIds.includes(piece.id)) continue;
          const visual = this.pieceVisuals.get(piece.id);
          if (!visual) continue;
          const cx = visual.container.x;
          const cy = visual.container.y - (piece.state === PieceState.BASE ? 4 : 10) * visual.container.scaleY;
          const dx = wp.x - cx;
          const dy = wp.y - cy;
          const distSq = dx * dx + dy * dy;
          if (distSq <= closestTargetDistSq) {
            closestTargetDistSq = distSq;
            closestTarget = piece;
          }
        }
      }

      if (closestTarget) {
        const allPieces = state.players.flatMap((p) => p.pieces);
        const sameSpotTargets = allPieces.filter((other) => {
          if (!targetIds.includes(other.id)) return false;
          if (other.id === closestTarget!.id) return true;
          if (other.state === PieceState.BOARD && closestTarget!.state === PieceState.BOARD) {
            return other.boardPosition === closestTarget!.boardPosition;
          }
          if (other.state === PieceState.HOME_PATH && closestTarget!.state === PieceState.HOME_PATH) {
            return other.color === closestTarget!.color && other.homeProgress === closestTarget!.homeProgress;
          }
          return false;
        });

        if (sameSpotTargets.length > 1 && this.onAmbiguousPieceTap) {
          HapticService.getInstance().light();
          this.onAmbiguousPieceTap(sameSpotTargets, (chosenId) => {
            this.setPowerTargetMode(null);
            selectCb(chosenId);
          });
          return;
        }

        const visual = this.pieceVisuals.get(closestTarget.id);
        if (visual) {
          visual.container.setScale(visual.restScale * 1.18);
          this.tweens.add({
            targets: visual.container,
            scale: visual.restScale,
            duration: 160,
            ease: 'Back.easeOut',
          });
        }
        HapticService.getInstance().medium();
        const chosenId = closestTarget.id;
        this.setPowerTargetMode(null);
        selectCb(chosenId);
        return;
      }
      // Swallow board taps while picking a power target so a player doesn't accidentally move instead
      return;
    }

    if (!state.validPieceIds || state.validPieceIds.length === 0) return;

    let closestPiece: PieceModel | null = null;
    let closestDistSq = maxRadiusSq;

    for (const player of state.players) {
      for (const piece of player.pieces) {
        if (!state.validPieceIds.includes(piece.id)) continue;
        const visual = this.pieceVisuals.get(piece.id);
        if (!visual) continue;
        const cx = visual.container.x;
        // Center touch target on torso/sprite midpoint (feet anchor sits near y=+6)
        const cy = visual.container.y - (piece.state === PieceState.BASE ? 4 : 10) * visual.container.scaleY;
        const dx = wp.x - cx;
        const dy = wp.y - cy;
        const distSq = dx * dx + dy * dy;
        if (distSq <= closestDistSq) {
          closestDistSq = distSq;
          closestPiece = piece;
        }
      }
    }

    if (closestPiece) {
      const visual = this.pieceVisuals.get(closestPiece.id);
      if (visual) {
        // 2.2: Immediate visual feedback on tap
        visual.container.setScale(visual.restScale * 1.15);
        this.tweens.add({
          targets: visual.container,
          scale: visual.restScale,
          duration: 160,
          ease: 'Back.easeOut',
        });
      }
      this.handlePieceClick(closestPiece);
    }
  }

  /**
   * Generates supersampled Canvas2D textures for Exotic Realms obsidian bed, themed guardian courtyards, and center vortex
   */
  private ensureProceduralTextures(): void {
    this.createAstralBedTexture();
    this.createCenterVortexTexture();
    this.createPieceOverlayTextures();
    const usedGuardianIds = [...new Set(this.engine.getState().players.map((p) => normalizeGuardianId(p.pieceStyle)))];
    usedGuardianIds.forEach((gid) => this.createRealmCourtyardTextureForGuardian(gid));
  }

  private createPieceOverlayTextures(): void {
    if (!this.textures.exists('ludo-piece-shadow')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x000000, 1);
      g.fillEllipse(24, 9, 44, 14);
      g.generateTexture('ludo-piece-shadow', 48, 18);
      g.destroy();
    }

    if (!this.textures.exists('ludo-badge-bg')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x071122, 0.96);
      g.fillRoundedRect(1, 1, 44, 16, 8);
      g.lineStyle(1.4, 0xfde68a, 0.92);
      g.strokeRoundedRect(1, 1, 44, 16, 8);
      g.generateTexture('ludo-badge-bg', 46, 18);
      g.destroy();
    }

    if (!this.textures.exists('ludo-piece-shield')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xeab308, 1);
      g.fillRoundedRect(2, 2, 11, 12, 3);
      g.lineStyle(1.2, 0x0c172b, 0.95);
      g.strokeRoundedRect(2, 2, 11, 12, 3);
      g.generateTexture('ludo-piece-shield', 15, 16);
      g.destroy();
    }

    if (!this.textures.exists('ludo-center-crown')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      const ox = 22;
      const oy = 22;
      g.fillStyle(0x040914, 0.72);
      g.fillCircle(ox, oy + 2, 19.5);
      g.lineStyle(1.2, 0xd4af37, 0.62);
      g.strokeCircle(ox, oy, 19);
      const crownBack = [
        new Phaser.Math.Vector2(ox - 12.5, oy + 8.2),
        new Phaser.Math.Vector2(ox - 14.5, oy - 5.2),
        new Phaser.Math.Vector2(ox - 6.2, oy + 0.2),
        new Phaser.Math.Vector2(ox, oy - 11.5),
        new Phaser.Math.Vector2(ox + 6.2, oy + 0.2),
        new Phaser.Math.Vector2(ox + 14.5, oy - 5.2),
        new Phaser.Math.Vector2(ox + 12.5, oy + 8.2),
      ];
      g.fillStyle(0x92400e, 1);
      g.fillPoints(crownBack, true);
      const crownFront = [
        new Phaser.Math.Vector2(ox - 11.2, oy + 7.2),
        new Phaser.Math.Vector2(ox - 12.8, oy - 4.4),
        new Phaser.Math.Vector2(ox - 5.5, oy + 1.2),
        new Phaser.Math.Vector2(ox, oy - 9.8),
        new Phaser.Math.Vector2(ox + 5.5, oy + 1.2),
        new Phaser.Math.Vector2(ox + 12.8, oy - 4.4),
        new Phaser.Math.Vector2(ox + 11.2, oy + 7.2),
      ];
      g.fillStyle(0xfde047, 1);
      g.fillPoints(crownFront, true);
      g.lineStyle(1.4, 0x713f12, 1);
      g.strokePoints(crownFront, true);
      g.fillStyle(0xd97706, 1);
      g.fillRoundedRect(ox - 11.2, oy + 4.4, 22.4, 4.2, 2);
      g.fillStyle(0xfef9c3, 1);
      g.fillCircle(ox, oy + 6.5, 1.4);
      g.fillStyle(0x38bdf8, 1);
      g.fillCircle(ox, oy - 9.8, 2.2);
      g.fillStyle(0xf43f5e, 1);
      g.fillCircle(ox - 12.8, oy - 4.4, 1.8);
      g.fillCircle(ox + 12.8, oy - 4.4, 1.8);
      g.generateTexture('ludo-center-crown', 44, 44);
      g.destroy();
    }

    this.engine.getState().players.forEach((player) => {
      const seatPal = this.getSeatPalette(player.color);
      const gid = normalizeGuardianId(player.pieceStyle);
      const needsContrastLift =
        gid === 'shadow-oni' ||
        gid === 'astral-golem' ||
        gid === 'chrono-scarab' ||
        gid === 'void-leviathan';
      const key = `ludo-team-base-${player.color}`;
      if (this.textures.exists(key)) this.textures.remove(key);
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      // Soft dark cushion behind feet for strong contrast on light or colored tiles
      g.fillStyle(0x020617, needsContrastLift ? 0.72 : 0.56);
      g.fillEllipse(28, 13, 48, 19);
      // Luminous inner rim tint matching player Guardian
      g.fillStyle(seatPal.primaryHex, needsContrastLift ? 0.36 : 0.24);
      g.fillEllipse(28, 12, 42, 15);
      g.lineStyle(3.2, seatPal.accentHex, 1);
      g.strokeEllipse(28, 12, 44, 16);
      g.lineStyle(1.3, seatPal.lightHex, 0.85);
      g.strokeEllipse(28, 12, 49, 20);
      g.generateTexture(key, 56, 26);
      g.destroy();
    });

    if (!this.textures.exists('ludo-fx-spark')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 0.35);
      g.fillCircle(8, 8, 7.5);
      g.fillStyle(0xffffff, 0.95);
      g.fillCircle(8, 8, 4.5);
      g.generateTexture('ludo-fx-spark', 16, 16);
      g.destroy();
    }

    if (!this.textures.exists('ludo-fx-ring')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.lineStyle(3.2, 0xffffff, 0.95);
      g.strokeCircle(24, 24, 20);
      g.generateTexture('ludo-fx-ring', 48, 48);
      g.destroy();
    }

    if (!this.textures.exists('ludo-fx-aura')) {
      const size = 64;
      const tex = this.textures.createCanvas('ludo-fx-aura', size, size);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
        grad.addColorStop(0, 'rgba(255,255,255,0.68)');
        grad.addColorStop(0.55, 'rgba(255,255,255,0.28)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        tex.refresh();
      }
    }

    if (!this.textures.exists('ludo-center-pulse')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xfde68a, 0.09);
      g.fillCircle(36, 36, 32);
      g.lineStyle(1.6, 0xfde68a, 0.42);
      g.strokeCircle(36, 36, 32);
      g.generateTexture('ludo-center-pulse', 72, 72);
      g.destroy();
    }

    if (!this.textures.exists('ludo-hl-piece')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 0.28);
      g.fillCircle(34, 34, 28);
      g.lineStyle(3.8, 0xfde68a, 1);
      g.strokeCircle(34, 34, 28);
      g.generateTexture('ludo-hl-piece', 68, 68);
      g.destroy();
    }

    if (!this.textures.exists('ludo-hl-tile')) {
      const tw = Math.max(24, Math.round(this.cellSize - 4));
      const th = Math.max(22, Math.round(this.cellSize - 6));
      const pad = 4;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x38bdf8, 0.32);
      g.fillRect(pad, pad, tw, th);
      g.lineStyle(3, 0xfde047, 0.98);
      g.strokeRect(pad, pad, tw, th);
      g.generateTexture('ludo-hl-tile', tw + pad * 2, th + pad * 2);
      g.destroy();
    }

    if (!this.textures.exists('ludo-hl-target')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xfde047, 0.28);
      g.fillCircle(18, 18, 14);
      g.lineStyle(2.4, 0xe0f2fe, 0.98);
      g.strokeCircle(18, 18, 14);
      g.generateTexture('ludo-hl-target', 36, 36);
      g.destroy();
    }

    if (!this.textures.exists('ludo-courtyard-glow')) {
      const baseW = Math.round(this.cellSize * 6);
      const outerPad = 3;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 0.14);
      g.fillRoundedRect(outerPad, outerPad, baseW - outerPad * 2, baseW - outerPad * 2, 10);
      g.lineStyle(8, 0xffffff, 0.48);
      g.strokeRoundedRect(outerPad + 1, outerPad + 1, baseW - (outerPad + 1) * 2, baseW - (outerPad + 1) * 2, 10);
      g.lineStyle(3.6, 0xffffff, 0.95);
      g.strokeRoundedRect(outerPad + 2, outerPad + 2, baseW - (outerPad + 2) * 2, baseW - (outerPad + 2) * 2, 9);
      g.generateTexture('ludo-courtyard-glow', baseW, baseW);
      g.destroy();
    }

    const powerRings: Array<{ key: string; draw: (g: Phaser.GameObjects.Graphics) => void }> = [
      {
        key: 'ludo-power-ring-W',
        draw: (g) => {
          g.fillStyle(0x78350f, 0.36).fillEllipse(32, 15, 52, 20);
          g.lineStyle(3.2, 0xf59e0b, 0.96).strokeEllipse(32, 15, 52, 20);
          g.lineStyle(1.6, 0xfef3c7, 0.9).strokeEllipse(32, 15, 58, 24);
        },
      },
      {
        key: 'ludo-power-ring-S',
        draw: (g) => {
          g.fillStyle(0x0284c7, 0.24).fillEllipse(32, 15, 50, 19);
          g.lineStyle(2.8, 0x38bdf8, 0.96).strokeEllipse(32, 15, 50, 19);
          g.lineStyle(1.5, 0xe0f2fe, 0.92).strokeEllipse(32, 15, 56, 23);
        },
      },
      {
        key: 'ludo-power-ring-F',
        draw: (g) => {
          g.fillStyle(0x155e75, 0.34).fillEllipse(32, 15, 52, 20);
          g.lineStyle(2.8, 0x67e8f9, 0.96).strokeEllipse(32, 15, 54, 21);
        },
      },
      {
        key: 'ludo-power-ring-I',
        draw: (g) => {
          g.lineStyle(2.4, 0xfacc15, 0.92).strokeEllipse(32, 15, 48, 18);
        },
      },
    ];
    powerRings.forEach(({ key, draw }) => {
      if (this.textures.exists(key)) return;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      draw(g);
      g.generateTexture(key, 64, 30);
      g.destroy();
    });

    const statusDefs: Array<{ key: string; kind: 'shield' | 'frozen' | 'wall'; color: number }> = [
      { key: 'ludo-status-shield', kind: 'shield', color: 0x38bdf8 },
      { key: 'ludo-status-frozen', kind: 'frozen', color: 0x67e8f9 },
      { key: 'ludo-status-wall', kind: 'wall', color: 0xfacc15 },
    ];
    statusDefs.forEach(({ key, kind, color }) => {
      if (this.textures.exists(key)) return;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      const cx = 18;
      const cy = 18;
      const radius = 13.5;
      g.fillStyle(color, 0.2).fillCircle(cx, cy, radius + 2.5);
      g.fillStyle(0x071326, 0.96).fillCircle(cx, cy, radius);
      g.lineStyle(2, color, 0.98).strokeCircle(cx, cy, radius);
      g.lineStyle(1, 0xffffff, 0.22).strokeCircle(cx, cy, radius - 2.2);
      g.lineStyle(1.4, 0xfff7dc, 0.98);
      if (kind === 'shield') {
        const points = [
          new Phaser.Math.Vector2(cx, cy - 8),
          new Phaser.Math.Vector2(cx + 6.2, cy - 5),
          new Phaser.Math.Vector2(cx + 5, cy + 2),
          new Phaser.Math.Vector2(cx, cy + 8),
          new Phaser.Math.Vector2(cx - 5, cy + 2),
          new Phaser.Math.Vector2(cx - 6.2, cy - 5),
        ];
        g.fillStyle(color, 0.36).fillPoints(points, true).strokePoints(points, true);
        g.lineStyle(1.5, 0xe0f2fe, 1);
        g.lineBetween(cx - 2.8, cy, cx - 0.4, cy + 2.4);
        g.lineBetween(cx - 0.4, cy + 2.4, cx + 3.8, cy - 2.6);
      } else if (kind === 'frozen') {
        g.fillStyle(0x67e8f9, 0.26).fillCircle(cx, cy, 5.2);
        for (let branch = 0; branch < 3; branch++) {
          const angle = (branch * Math.PI) / 3;
          const dx = Math.cos(angle) * 7.2;
          const dy = Math.sin(angle) * 7.2;
          g.lineBetween(cx - dx, cy - dy, cx + dx, cy + dy);
        }
        g.fillStyle(0xffffff, 0.98).fillCircle(cx, cy, 2.2);
      } else {
        g.fillStyle(color, 0.46);
        g.fillRoundedRect(cx - 6.5, cy - 5.5, 13, 11, 2).strokeRoundedRect(cx - 6.5, cy - 5.5, 13, 11, 2);
        g.fillStyle(0xfff7dc, 0.96);
        g.fillRoundedRect(cx - 6.5, cy - 7.5, 3.2, 2.6, 0.8);
        g.fillRoundedRect(cx - 1.6, cy - 7.5, 3.2, 2.6, 0.8);
        g.fillRoundedRect(cx + 3.3, cy - 7.5, 3.2, 2.6, 0.8);
        g.fillStyle(0x071326, 0.92).fillRoundedRect(cx - 2.2, cy - 0.5, 4.4, 6, 1.5);
      }
      g.generateTexture(key, 36, 36);
      g.destroy();
    });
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

    // Deep obsidian-sapphire sanctuary core
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
    grad.addColorStop(0, '#1e3a5f');
    grad.addColorStop(0.38, '#0c203a');
    grad.addColorStop(0.76, '#071223');
    grad.addColorStop(1, 'rgba(6, 12, 24, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Engraved astrolabe degree ring
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.56)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const major = i % 3 === 0;
      const r0 = major ? size * 0.35 : size * 0.385;
      const r1 = size * 0.42;
      ctx.strokeStyle = major ? 'rgba(253, 230, 138, 0.78)' : 'rgba(212, 175, 55, 0.38)';
      ctx.lineWidth = major ? 2.0 : 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Subtle rotating 8-point celestial star lattice
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
    ctx.lineWidth = 1.2;
    for (let rot = 0; rot < 2; rot++) {
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2 + (rot * Math.PI) / 4;
        const r = size * 0.31;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();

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
      // Sculpted dark volcanic sanctuary with carved solar crest & gentle warm ember vignette
      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.72);
      bg.addColorStop(0, '#3a160c');
      bg.addColorStop(0.55, '#1d0d0a');
      bg.addColorStop(1, '#0e0707');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Subtle carved basalt paver grid
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.1)';
      ctx.lineWidth = 1.2;
      for (let i = Math.round(size / 4); i < size; i += Math.round(size / 4)) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
      }

      // Delicate antique-gold concentric solar astrolabe rings (zero harsh laser spokes!)
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.24, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle 8-point carved sun crest silhouette in center
      ctx.fillStyle = 'rgba(180, 83, 9, 0.16)';
      ctx.beginPath();
      for (let p = 0; p < 16; p++) {
        const ang = (p * Math.PI) / 8 - Math.PI / 2;
        const r = p % 2 === 0 ? size * 0.18 : size * 0.095;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Soft warm corner ember sconces
      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const bx = rx * size;
        const by = ry * size;
        const glow = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
        glow.addColorStop(0.42, 'rgba(234, 88, 12, 0.34)');
        glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(180, 130, 50, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (gid === 'venomous-wyrm') {
      // Mossy jade temple courtyard with carved circular steps & glowing corner lotus blossoms
      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.72);
      bg.addColorStop(0, '#1e4a34');
      bg.addColorStop(0.55, '#122f21');
      bg.addColorStop(1, '#091912');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Stone paver blocks + mossy mortar
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.11)';
      ctx.lineWidth = 1.2;
      for (let i = Math.round(size / 4); i < size; i += Math.round(size / 4)) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
      }

      // Carved temple sanctum rings
      ctx.strokeStyle = 'rgba(134, 239, 172, 0.24)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.22, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle diamond emerald rune center
      ctx.fillStyle = 'rgba(52, 211, 153, 0.1)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - size * 0.14);
      ctx.lineTo(cx + size * 0.14, cy);
      ctx.lineTo(cx, cy + size * 0.14);
      ctx.lineTo(cx - size * 0.14, cy);
      ctx.closePath();
      ctx.fill();

      // Corner glowing lotus blossoms
      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const lx = rx * size;
        const ly = ry * size;
        const lotusGlow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 20);
        lotusGlow.addColorStop(0, 'rgba(187, 247, 208, 0.78)');
        lotusGlow.addColorStop(0.45, 'rgba(52, 211, 153, 0.3)');
        lotusGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = lotusGlow;
        ctx.beginPath();
        ctx.arc(lx, ly, 20, 0, Math.PI * 2);
        ctx.fill();

        for (let p = 0; p < 6; p++) {
          const ang = (p * Math.PI) / 3;
          ctx.fillStyle = 'rgba(167, 243, 208, 0.56)';
          ctx.beginPath();
          ctx.ellipse(
            lx + Math.cos(ang) * 5.2,
            ly + Math.sin(ang) * 5.2,
            5.5,
            2.6,
            ang,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      });
    } else if (gid === 'void-leviathan') {
      // Abyssal deep-ocean sanctum with luminous cyan mist rings & carved whirlpool spiral
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, '#144468');
      bg.addColorStop(0.5, '#0b2640');
      bg.addColorStop(1, '#061423');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Abyssal water swirl in center
      for (let arm = 0; arm < 3; arm++) {
        const base = (arm * Math.PI * 2) / 3;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
        ctx.lineWidth = 2.2;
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
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.28)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
      ctx.stroke();

      // Corner aqua mist orbs
      [[0.12, 0.5], [0.88, 0.5], [0.5, 0.12], [0.5, 0.88]].forEach(([rx, ry]) => {
        const wx = rx * size;
        const wy = ry * size;
        const mist = ctx.createRadialGradient(wx, wy, 1, wx, wy, 16);
        mist.addColorStop(0, 'rgba(165, 243, 252, 0.58)');
        mist.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = mist;
        ctx.beginPath();
        ctx.arc(wx, wy, 16, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (gid === 'chrono-scarab') {
      // Interlocking antique bronze & gold clockwork gears over obsidian brass plate
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, '#362712');
      bg.addColorStop(0.55, '#1f160a');
      bg.addColorStop(1, '#0f0a06');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      const drawGear = (gx: number, gy: number, r: number, teeth: number, strokeCol: string, fillCol: string) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
          const ang = (i * Math.PI) / teeth;
          const rad = i % 2 === 0 ? r + 4 : r - 1.5;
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

      drawGear(cx, cy, size * 0.24, 16, 'rgba(217, 166, 62, 0.44)', 'rgba(120, 82, 24, 0.24)');
      drawGear(size * 0.13, size * 0.13, 16, 10, 'rgba(217, 166, 62, 0.44)', 'rgba(92, 60, 16, 0.28)');
      drawGear(size * 0.87, size * 0.13, 16, 10, 'rgba(217, 166, 62, 0.44)', 'rgba(92, 60, 16, 0.28)');
      drawGear(size * 0.13, size * 0.87, 16, 10, 'rgba(217, 166, 62, 0.44)', 'rgba(92, 60, 16, 0.28)');
      drawGear(size * 0.87, size * 0.87, 16, 10, 'rgba(217, 166, 62, 0.44)', 'rgba(92, 60, 16, 0.28)');

      // Temporal gold & cyan bezel ring
      ctx.strokeStyle = 'rgba(217, 166, 62, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(99, 179, 237, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.31, 0, Math.PI * 2);
      ctx.stroke();
    } else if (gid === 'shadow-oni') {
      // Twilight shadow-shrine stone with engraved hexagram seal & soft violet edge glow
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, '#2a1945');
      bg.addColorStop(0.55, '#170f28');
      bg.addColorStop(1, '#0b0715');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Carved stone pavers
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.08)';
      ctx.lineWidth = 1.2;
      for (let i = Math.round(size / 4); i < size; i += Math.round(size / 4)) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
      }

      // Sacred shrine circle + rotated twin diamonds
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.28)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.33, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.23, 0, Math.PI * 2);
      ctx.stroke();

      for (let rot = 0; rot < 2; rot++) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2 + (rot * Math.PI) / 4;
          const r = size * 0.29;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = rot === 0 ? 'rgba(192, 132, 252, 0.22)' : 'rgba(74, 222, 128, 0.14)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      // Soft shrine corner lantern orbs
      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const sx = rx * size;
        const sy = ry * size;
        const glow = ctx.createRadialGradient(sx, sy, 1, sx, sy, 16);
        glow.addColorStop(0, 'rgba(216, 180, 254, 0.56)');
        glow.addColorStop(0.5, 'rgba(126, 34, 206, 0.26)');
        glow.addColorStop(1, 'rgba(126, 34, 206, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, 16, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // Astral Golem: Deep cosmic slate with glowing amethyst octagram rune circle & crystal corner shards
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, '#281b46');
      bg.addColorStop(0.55, '#17112b');
      bg.addColorStop(1, '#0a0716');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = 'rgba(192, 132, 252, 0.3)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.23, 0, Math.PI * 2);
      ctx.stroke();

      // Engraved octagram
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.16)';
      ctx.lineWidth = 1.2;
      for (let rot = 0; rot < 2; rot++) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2 + (rot * Math.PI) / 4;
          const px = cx + Math.cos(ang) * size * 0.29;
          const py = cy + Math.sin(ang) * size * 0.29;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }

      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const kx = rx * size;
        const ky = ry * size;
        const glow = ctx.createRadialGradient(kx, ky, 1, kx, ky, 18);
        glow.addColorStop(0, 'rgba(233, 213, 255, 0.72)');
        glow.addColorStop(0.5, 'rgba(147, 51, 234, 0.32)');
        glow.addColorStop(1, 'rgba(147, 51, 234, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(kx, ky, 18, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    tex.refresh();
  }

  private registerGuardianAnimations(): void {
    const baseStates: AnimationState[] = ['idle', 'offArena', 'moveTile', 'victoryCenter', 'allyJubilee'];

    const usedGuardianIds = [...new Set(this.engine.getState().players.map((player) => normalizeGuardianId(player.pieceStyle)))];
    usedGuardianIds.forEach((gid: GuardianId) => {
      const manifest = GUARDIANS_MANIFEST[gid];
      const baseAtlasKey = getAtlasTextureKey(gid);

      if (this.textures.exists(baseAtlasKey)) {
        const tex = this.textures.get(baseAtlasKey);
        baseStates.forEach((state) => {
          const animSpec = manifest.animations[state];
          if (this.anims.exists(animSpec.key)) return;

          const frames = Array.from({ length: animSpec.frames }, (_, i) => `${state}_${i}`)
            .filter((frameName) => tex.has(frameName))
            .map((frameName) => ({ key: baseAtlasKey, frame: frameName }));

          if (frames.length === 0) return;

          this.anims.create({
            key: animSpec.key,
            frames,
            frameRate: Math.max(4, Math.round((frames.length * 1000) / Math.max(240, animSpec.durationMs))),
            repeat: animSpec.loop ? -1 : 0,
          });
        });
      }

    });
  }

  private updateArenaLoading(progress: number, complete = false): void {
    const overlay = document.getElementById('arena-loading');
    if (!overlay) return;
    const bar = overlay.querySelector<HTMLElement>('.arena-loading-bar-fill');
    const value = Math.round(Math.max(0, Math.min(1, progress)) * 100);
    overlay.setAttribute('aria-valuenow', String(value));
    if (bar) bar.style.transform = `scaleX(${value / 100})`;
    if (complete) {
      overlay.classList.add('is-complete');
      window.setTimeout(() => overlay.remove(), 180);
    }
  }

  /**
   * Returns the uniform visible character height (in px) for a given piece state.
   */
  private getTargetHeightForState(gid: GuardianId, state: PieceState): number {
    const metrics = GUARDIAN_SPRITE_METRICS[gid];
    if (!this.isCompactViewport) {
      if (state === PieceState.BASE) return metrics.yardHeightPx;
      if (state === PieceState.FINISHED) return Math.round(metrics.centerHeightPx * 0.72);
      return metrics.targetHeightPx;
    }

    // Fit the target to the board cell; the same factor is used across animation states.
    const area = state === PieceState.BASE ? 'yard' : state === PieceState.FINISHED ? 'center' : 'track';
    return getMobilePieceTargetHeightPx(gid, area, this.cellSize);
  }

  /**
   * Normalizes a guardian sprite to its visible alpha bounding box height and
   * anchors its feet firmly onto (originX, footOriginY) so frames never shrink or jump.
   */
  private applyNormalizedSpriteSize(
    visual: PieceVisual,
    animState: AnimationState,
    targetHeightPx: number
  ): void {
    const gid = normalizeGuardianId(visual.styleId);
    const metrics = GUARDIAN_SPRITE_METRICS[gid];
    const strip = metrics.strips[animState] || metrics.strips.idle;
    const maxWidthRatio =
      animState === 'fatality'
        ? 2.15
        : animState === 'offArena'
          ? 1.22
          : 1.9;
    const norm = computeNormalizedSpriteSize(strip, targetHeightPx, maxWidthRatio);

    visual.pawnSprite.setOrigin(metrics.originX, norm.originY);
    visual.pawnSprite.setDisplaySize(norm.displayWidth, norm.displayHeight);
    visual.pawnSprite.setFlipX(visual.facingFlipX);
    // Seat feet squarely inside the lower half of courtyard pedestals on offArena, or on ground plane on board
    const footY = animState === 'offArena' ? 26 : animState === 'victoryCenter' ? 8 : 10;
    visual.pawnSprite.y = footY;
    visual.shadow.y = footY - 2;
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
      if (hasFrame('offArena_3')) return 'offArena_3';
      if (hasFrame('offArena_2')) return 'offArena_2';
      return 'idle_0';
    }
    if (animState === 'victoryCenter') {
      if (hasFrame('victoryCenter_3')) return 'victoryCenter_3';
      if (hasFrame('victoryCenter_2')) return 'victoryCenter_2';
      if (hasFrame('victoryCenter_1')) return 'victoryCenter_1';
      return 'idle_0';
    }
    if (animState === 'allyJubilee') {
      if (hasFrame('allyJubilee_2')) return 'allyJubilee_2';
      if (hasFrame('allyJubilee_1')) return 'allyJubilee_1';
      return 'idle_0';
    }
    return 'idle_0';
  }

  private updateFacing(visual: PieceVisual, currentX: number, targetX: number): void {
    const gid = normalizeGuardianId(visual.styleId);
    const metrics = GUARDIAN_SPRITE_METRICS[gid];
    visual.facingFlipX = resolveFlipXForTarget(
      metrics.defaultFacing,
      currentX,
      targetX,
      visual.facingFlipX,
      2
    );
    visual.pawnSprite.setFlipX(visual.facingFlipX);
  }

  private faceTarget(attackerVisual: PieceVisual, targetX: number): void {
    const gid = normalizeGuardianId(attackerVisual.styleId);
    const metrics = GUARDIAN_SPRITE_METRICS[gid];
    attackerVisual.facingFlipX = resolveFlipXForTarget(
      metrics.defaultFacing,
      attackerVisual.container.x,
      targetX,
      attackerVisual.facingFlipX,
      1
    );
    attackerVisual.pawnSprite.setFlipX(attackerVisual.facingFlipX);
  }

  private reparentToLayer(
    obj: Phaser.GameObjects.Container,
    layer: Phaser.GameObjects.Container
  ): void {
    if (obj.parentContainer === layer) {
      layer.bringToTop(obj);
      return;
    }
    if (obj.parentContainer) {
      obj.parentContainer.remove(obj, false);
    }
    layer.add(obj);
    layer.bringToTop(obj);
  }

  private stopLivingIdleAnimation(visual: PieceVisual): void {
    if (visual.livingTween) {
      visual.livingTween.stop();
      visual.livingTween.remove();
      visual.livingTween = undefined;
    }
    visual.pawnBody.setScale(1, 1);
    visual.pawnBody.setAngle(0);
    visual.pawnBody.y = 0;
  }

  private startLivingIdleAnimation(visual: PieceVisual, animState: AnimationState): void {
    this.stopLivingIdleAnimation(visual);

    const gid = normalizeGuardianId(visual.styleId);
    const isYard = animState === 'offArena';
    let liftY = isYard ? -1.4 : -2.2;
    let scaleX = isYard ? 1.02 : 1.028;
    let scaleY = isYard ? 0.985 : 0.978;
    let angle = 1.0;
    let baseCycleMs = isYard ? 1160 : 880;

    if (gid === 'solar-phoenix') {
      liftY = isYard ? -3.4 : -5.0;
      angle = 1.8;
      baseCycleMs = isYard ? 1120 : 940;
    } else if (gid === 'astral-golem') {
      liftY = isYard ? -3.0 : -4.4;
      angle = 1.4;
      scaleX = 1.024;
      scaleY = 0.984;
      baseCycleMs = isYard ? 1280 : 1080;
    } else if (gid === 'chrono-scarab') {
      liftY = isYard ? -2.2 : -3.2;
      angle = 1.3;
      scaleX = 1.024;
      scaleY = 0.982;
      baseCycleMs = isYard ? 1040 : 840;
    } else if (gid === 'void-leviathan') {
      liftY = isYard ? -1.8 : -2.6;
      angle = 1.6;
      scaleX = 1.028;
      scaleY = 0.978;
      baseCycleMs = isYard ? 1220 : 1020;
    } else if (gid === 'shadow-oni') {
      liftY = isYard ? -1.0 : -1.5;
      angle = 0.7;
      scaleX = isYard ? 1.024 : 1.032;
      scaleY = isYard ? 0.976 : 0.972;
      baseCycleMs = isYard ? 1240 : 1020;
    } else if (gid === 'venomous-wyrm') {
      liftY = isYard ? -0.6 : -0.9;
      angle = 1.5;
      scaleX = 1.034;
      scaleY = 0.972;
      baseCycleMs = isYard ? 1180 : 960;
    }

    const breathDuration = baseCycleMs + (visual.pieceIndex % 4) * 95;
    const phaseDelay = (visual.pieceIndex * 185) % 720;

    visual.livingTween = this.tweens.add({
      targets: visual.pawnBody,
      y: liftY,
      scaleX,
      scaleY,
      angle,
      yoyo: true,
      repeat: -1,
      delay: phaseDelay,
      duration: breathDuration,
      ease: 'Sine.easeInOut',
    });

    const baseShadowScale = isYard ? 1.12 : 1.04;
    visual.shadow.setScale(baseShadowScale, baseShadowScale).setAlpha(isYard ? 0.42 : 0.38);
  }

  private shouldRunLivingIdleForPiece(animState: AnimationState): boolean {
    if (animState === 'offArena') return this.perfProfile.animateIdleYardPieces;
    if (animState === 'victoryCenter') return this.perfProfile.animateIdleFinishedPieces;
    if (this.perfProfile.animateNonActiveBoardPieces) return true;
    return false;
  }

  private shouldAnimateRestingSprite(visual: PieceVisual, animState: AnimationState): boolean {
    if (animState === 'offArena') return this.perfProfile.animateIdleYardPieces;
    if (animState === 'victoryCenter') return this.perfProfile.animateIdleFinishedPieces;
    if (this.perfProfile.animateNonActiveBoardPieces) return true;
    if (!this.perfProfile.animateActiveBoardSprites) return false;
    const activePlayer = this.engine?.getActivePlayer();
    return Boolean(activePlayer && activePlayer.color === visual.color);
  }

  private setPieceAnimationState(
    visual: PieceVisual,
    animState: AnimationState,
    targetHeightPx?: number,
    forceRestart: boolean = false,
    options?: { loopOverride?: number; durationOverrideMs?: number }
  ): void {
    const gid = normalizeGuardianId(visual.styleId);
    const manifest = GUARDIANS_MANIFEST[gid];
    const animSpec = manifest.animations[animState];
    const baseAtlas = getAtlasTextureKey(gid);
    const resolvedHeight =
      targetHeightPx ?? GUARDIAN_SPRITE_METRICS[gid].targetHeightPx;

    const isYard = animState === 'offArena';
    const isCenter = animState === 'victoryCenter';
    const teamBaseVisible = !isYard && !isCenter;
    visual.teamBase.setVisible(teamBaseVisible).setAlpha(teamBaseVisible ? 0.92 : 0);
    visual.glowRing.setScale(isYard ? 1.24 : 1.06);

    const isRestingLoop =
      (animState === 'idle' || animState === 'offArena' || animState === 'victoryCenter') &&
      !options?.durationOverrideMs &&
      options?.loopOverride === undefined;

    if (isRestingLoop) {
      const wantLivingTween = this.shouldRunLivingIdleForPiece(animState);
      const wantSpriteLoop = this.shouldAnimateRestingSprite(visual, animState);
      const alreadyMatching =
        !forceRestart &&
        visual.activeAnimState === animState &&
        (!wantLivingTween || Boolean(visual.livingTween?.isPlaying())) &&
        (wantSpriteLoop ? Boolean(visual.pawnSprite.anims?.isPlaying) : !visual.pawnSprite.anims?.isPlaying);

      if (alreadyMatching) {
        if (visual.activeTargetHeight !== resolvedHeight) {
          visual.activeTargetHeight = resolvedHeight;
          this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
        }
        return;
      }

      visual.activeAnimState = animState;
      visual.activeTargetHeight = resolvedHeight;

      if (wantSpriteLoop && this.anims.exists(animSpec.key) && this.textures.exists(baseAtlas)) {
        const startFrameIdx = visual.pieceIndex % Math.max(1, animSpec.frames);
        const startFrameName = `${animState}_${startFrameIdx}`;
        if (this.textures.get(baseAtlas).has(startFrameName)) {
          visual.pawnSprite.setTexture(baseAtlas, startFrameName);
        }
        this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
        const isCompact = this.isCompactViewport;
        const baseFps = isYard ? (isCompact ? 2.6 : 3.4) : isCenter ? 4.4 : isCompact ? 3.0 : 4.6;
        visual.pawnSprite.play({
          key: animSpec.key,
          frameRate: baseFps,
          startFrame: startFrameIdx,
          repeat: -1,
        });
      } else if (this.textures.exists(baseAtlas)) {
        visual.pawnSprite.anims?.stop();
        visual.pawnSprite.setTexture(baseAtlas, this.getCoherentStaticFrame(gid, animState));
        this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
      }

      if (wantLivingTween) {
        this.startLivingIdleAnimation(visual, animState);
      } else {
        this.stopLivingIdleAnimation(visual);
        visual.shadow.setScale(isYard ? 1.12 : 1.04).setAlpha(isYard ? 0.42 : 0.38);
      }
      return;
    }

    // Active full-strip animations: moveTile, allyJubilee, victoryCenter (arrival), fatality
    this.stopLivingIdleAnimation(visual);

    if (
      !forceRestart &&
      visual.activeAnimState === animState &&
      visual.pawnSprite.anims?.isPlaying
    ) {
      if (visual.activeTargetHeight !== resolvedHeight) {
        visual.activeTargetHeight = resolvedHeight;
        this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
      }
      return;
    }

    visual.activeAnimState = animState;
    visual.activeTargetHeight = resolvedHeight;

    const stripDuration = Math.max(
      240,
      options?.durationOverrideMs ?? animSpec.durationMs
    );
    const repeatCount =
      options?.loopOverride !== undefined
        ? options.loopOverride
        : animState === 'moveTile'
          ? -1
          : 0;

    if (this.anims.exists(animSpec.key) && this.textures.exists(baseAtlas)) {
      const firstFrame = `${animState}_0`;
      if (this.textures.get(baseAtlas).has(firstFrame)) {
        visual.pawnSprite.setTexture(baseAtlas, firstFrame);
      }
      this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
      const frameRate = Math.max(
        4,
        (animSpec.frames * 1000) / stripDuration
      );
      visual.pawnSprite.play({
        key: animSpec.key,
        frameRate,
        repeat: repeatCount,
      });
    } else if (this.textures.exists(baseAtlas)) {
      visual.pawnSprite.anims?.stop();
      visual.pawnSprite.setTexture(baseAtlas, this.getCoherentStaticFrame(gid, animState));
      this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
    }
  }

  /**
   * Exotic Realms carved antique bronze-gold outer frame with engraved runic border & diamond amethyst clasps
   */
  private drawBoardBackground(targetLayer: Phaser.GameObjects.Container): void {
    const g = this.add.graphics();
    const pad = 13;

    // Outer dark bronze shadow lip
    g.fillStyle(0x1f170d, 1);
    g.fillRoundedRect(-pad - 2, -pad - 2, this.boardSize + (pad + 2) * 2, this.boardSize + (pad + 2) * 2, 14);

    // Sculpted antique bronze-gold frame body
    g.fillStyle(0x6e5324, 1);
    g.fillRoundedRect(-pad, -pad, this.boardSize + pad * 2, this.boardSize + pad * 2, 12);
    g.lineStyle(2.2, 0xd4af37, 0.94);
    g.strokeRoundedRect(-pad, -pad, this.boardSize + pad * 2, this.boardSize + pad * 2, 12);

    // Recessed runic engraving channel along all 4 rails
    g.fillStyle(0x281f13, 1);
    g.fillRoundedRect(-pad + 3.5, -pad + 3.5, this.boardSize + (pad - 3.5) * 2, this.boardSize + (pad - 3.5) * 2, 10);
    g.lineStyle(1.1, 0xb88f34, 0.78);
    g.strokeRoundedRect(-pad + 3.5, -pad + 3.5, this.boardSize + (pad - 3.5) * 2, this.boardSize + (pad - 3.5) * 2, 10);

    // Engraved subtle runic markings along top, bottom, left, right borders
    g.lineStyle(1, 0xc79c3c, 0.44);
    for (let i = 34; i < this.boardSize - 34; i += 24) {
      if (Math.abs(i - this.boardSize / 2) < 28) continue;
      g.lineBetween(i, -9.5, i + 5, -5.5);
      g.lineBetween(i + 5, -9.5, i + 5, -5);
      g.lineBetween(i, this.boardSize + 5.5, i + 5, this.boardSize + 9.5);
      g.lineBetween(i + 2.5, this.boardSize + 5, i + 2.5, this.boardSize + 10);
      g.lineBetween(-9.5, i, -5.5, i + 4.5);
      g.lineBetween(this.boardSize + 5.5, i, this.boardSize + 9.5, i + 4.5);
      ctxDrawDiamondTick(g, this.boardSize + 7.5, i + 8, 1.8);
    }

    // Inner recessed obsidian moat framing the playing board
    g.fillStyle(0x09101d, 1);
    g.fillRoundedRect(-3.5, -3.5, this.boardSize + 7, this.boardSize + 7, 8);

    // Brushed antique-gold inner fillet
    g.lineStyle(2.2, 0xd4af37, 0.96);
    g.strokeRoundedRect(-1.5, -1.5, this.boardSize + 3, this.boardSize + 3, 7);

    targetLayer.add(g);

    // Sculpted obsidian-slate stone bed beneath all cells
    const bedImage = this.add.image(this.boardSize / 2, this.boardSize / 2, 'ludo-astral-bed');
    bedImage.setDisplaySize(this.boardSize, this.boardSize);
    targetLayer.add(bedImage);

    // 4 Corner + 4 Midpoint Diamond Amethyst & Gold Clasps
    const clasps = this.add.graphics();
    const edgeOffset = -6.5;
    const claspSpots = [
      { x: edgeOffset, y: edgeOffset, r: 7.5 },
      { x: this.boardSize - edgeOffset, y: edgeOffset, r: 7.5 },
      { x: edgeOffset, y: this.boardSize - edgeOffset, r: 7.5 },
      { x: this.boardSize - edgeOffset, y: this.boardSize - edgeOffset, r: 7.5 },
      { x: this.boardSize / 2, y: edgeOffset, r: 7.2 },
      { x: this.boardSize / 2, y: this.boardSize - edgeOffset, r: 7.2 },
      { x: edgeOffset, y: this.boardSize / 2, r: 7.2 },
      { x: this.boardSize - edgeOffset, y: this.boardSize / 2, r: 7.2 },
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
      clasps.lineStyle(1.2, 0x451a03, 0.95);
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
    targetLayer.add(clasps);

    function ctxDrawDiamondTick(gr: Phaser.GameObjects.Graphics, dx: number, dy: number, s: number): void {
      gr.strokeRect(dx - s, dy - s, s * 2, s * 2);
    }
  }

  /**
   * 4 Elemental Guardian Courtyards with bespoke realm terrain & clean single sunken stone pedestals (zero double discs!)
   */
  private drawBases(
    staticTarget: Phaser.GameObjects.Container,
    dynamicTarget: Phaser.GameObjects.Container
  ): void {
    const players = this.engine.getState().players;
    const quadrants: Array<{
      color: PlayerColor;
      x: number;
      y: number;
    }> = [
      { color: PlayerColor.RED, x: 0, y: 0 },
      { color: PlayerColor.GREEN, x: this.cellSize * 9, y: 0 },
      { color: PlayerColor.YELLOW, x: this.cellSize * 9, y: this.cellSize * 9 },
      { color: PlayerColor.BLUE, x: 0, y: this.cellSize * 9 },
    ];

    quadrants.forEach((baseQ) => {
      const seatPal = this.getSeatPalette(baseQ.color);
      const q = {
        ...baseQ,
        hex: seatPal.primaryHex,
        lightHex: seatPal.accentHex,
        darkHex: seatPal.darkHex,
      };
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
      staticTarget.add(g);

      // Bespoke Guardian elemental courtyard terrain
      const innerSize = baseW - wallPad * 2;
      const courtyard = this.add.image(
        q.x + baseW / 2,
        q.y + baseH / 2,
        this.textures.exists(courtyardKey) ? courtyardKey : 'ludo-astral-bed'
      );
      courtyard.setDisplaySize(innerSize, innerSize);
      staticTarget.add(courtyard);

      // Antique bronze-gold mitered border inside courtyard
      const trim = this.add.graphics();
      trim.lineStyle(2, 0xc79c3c, 0.94);
      trim.strokeRoundedRect(q.x + wallPad, q.y + wallPad, innerSize, innerSize, 7);
      trim.lineStyle(1, q.lightHex, 0.35);
      trim.strokeRoundedRect(q.x + wallPad + 3, q.y + wallPad + 3, innerSize - 6, innerSize - 6, 5);
      staticTarget.add(trim);

      // 4 Clean Single Sunken Stone Pedestals (wider for heroic mobile visibility, zero double medallions!)
      const pathInfo = COLOR_PATHS[q.color];
      const pod = this.add.graphics();
      pathInfo.baseCoords.forEach((coord) => {
        const px = (coord.gridX + 0.5) * this.cellSize;
        const py = (coord.gridY + 0.5) * this.cellSize;

        // Ground contact ambient recess
        pod.fillStyle(0x040812, 0.72);
        pod.fillCircle(px, py + 3, 36.5);

        // Single sculpted dark-bronze & gold stone pedestal rim
        pod.fillStyle(0x523c1a, 1);
        pod.fillCircle(px, py + 2, 34);
        pod.fillStyle(0xb68d3a, 1);
        pod.fillCircle(px, py, 33.5);

        // Single sunken slate socket plate directly beneath the Guardian
        pod.fillStyle(0x111c2e, 1);
        pod.fillCircle(px, py, 29.5);
        pod.fillStyle(q.hex, 0.16);
        pod.fillCircle(px, py, 29);
        pod.lineStyle(1.4, 0xfde68a, 0.5);
        pod.strokeCircle(px, py, 31);
      });
      staticTarget.add(pod);

      // Dynamic active-turn & dice-rolling highlight overlay (cached texture, tinted per seat)
      const glow = this.add
        .image(q.x + baseW / 2, q.y + baseH / 2, 'ludo-courtyard-glow')
        .setTint(q.lightHex)
        .setAlpha(0)
        .setVisible(false);
      dynamicTarget.add(glow);
      this.courtyardGlowImages.set(q.color, glow);
    });
  }

  /**
   * 52-Cell Main Track with light 3D isometric stone relief, sculpted golden safe stars, and recessed enamel start tiles
   */
  private drawMainPathCells(targetLayer: Phaser.GameObjects.Container): void {
    const g = this.add.graphics();
    targetLayer.add(g);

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

      if (index === 0 || index === 13 || index === 26 || index === 39) {
        const startColor =
          index === 0
            ? PlayerColor.RED
            : index === 13
              ? PlayerColor.GREEN
              : index === 26
                ? PlayerColor.YELLOW
                : PlayerColor.BLUE;
        const startPal = this.getSeatPalette(startColor);
        fillHex = startPal.primaryHex;
        innerWarmHex = startPal.innerHex;
        bevelLightHex = startPal.lightHex;
        extrudeDarkHex = startPal.darkHex;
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
      g.fillStyle(innerWarmHex, 0.94);
      g.fillRoundedRect(cx + inset + 3, cy + inset + 2.5, tileW - 6, tileW - lipDepth - 5, 3);

      // Subtle deterministic marble mineral veining on light flagstones
      if (!isSafe && index % 13 !== 0) {
        const seed = (index * 37) % 100;
        const vx = cx + inset + 6 + (seed % 14);
        const vy = cy + inset + 5 + ((seed * 3) % 10);
        g.lineStyle(0.95, 0xb9aa8e, 0.34);
        g.lineBetween(vx, vy, Math.min(cx + tileW - 4, vx + 14), Math.min(cy + tileW - lipDepth - 4, vy + 12));
        g.lineStyle(0.8, 0x9c8b6f, 0.22);
        g.lineBetween(cx + inset + 5, cy + tileW - lipDepth - 6 - (seed % 8), cx + tileW - 8, cy + inset + 8 + (seed % 9));
      }

      // Top & left carved edge specular highlight
      g.lineStyle(1.15, bevelLightHex, 0.78);
      g.lineBetween(cx + inset + 4, cy + inset + 1.5, cx + inset + tileW - 4, cy + inset + 1.5);
      g.lineBetween(cx + inset + 1.5, cy + inset + 4, cx + inset + 1.5, cy + inset + tileW - lipDepth - 3);

      // Crisp mortar outline
      g.lineStyle(1.2, borderHex, 0.92);
      g.strokeRoundedRect(cx + inset, cy + inset, tileW, tileW - 1, 5);

      // Directional chevron on Start squares
      if (index % 13 === 0) {
        const centerX = (coord.gridX + 0.5) * this.cellSize;
        const centerY = (coord.gridY + 0.5) * this.cellSize - 1;
        g.fillStyle(0xfdf7e7, 0.96);
        g.lineStyle(1.2, 0x160f08, 0.72);
        if (index === 0) {
          g.fillTriangle(centerX + 9, centerY, centerX - 5, centerY - 7, centerX - 5, centerY + 7);
        } else if (index === 13) {
          g.fillTriangle(centerX, centerY + 9, centerX - 7, centerY - 5, centerX + 7, centerY - 5);
        } else if (index === 26) {
          g.fillTriangle(centerX - 9, centerY, centerX + 5, centerY - 7, centerX + 5, centerY + 7);
        } else if (index === 39) {
          g.fillTriangle(centerX, centerY - 9, centerX - 7, centerY + 5, centerX + 7, centerY + 5);
        }
      }

      // Sculpted Metallic-Gold Star on Safe Cells
      if (isSafe && index % 13 !== 0) {
        const sx = (coord.gridX + 0.5) * this.cellSize;
        const sy = (coord.gridY + 0.5) * this.cellSize - 1;
        g.fillStyle(0x140e1f, 0.65);
        g.fillCircle(sx, sy + 0.5, 16);
        g.lineStyle(1.2, 0xc79c3c, 0.8);
        g.strokeCircle(sx, sy, 15.5);
        this.drawVectorStar(g, sx, sy + 1.2, 5, 12.2, 5.4, 0x78350f, 0x451a03);
        this.drawVectorStar(g, sx, sy, 5, 11.8, 5.2, 0xfde047, 0xb45309);
      }

    });
  }

  private syncPowerTerrainMarkers(animateIds = new Set<string>()): void {
    const active = this.engine.getActiveGuardianTerrainMarkers();
    const byId = new Map(active.map((marker) => [marker.id, marker]));
    this.terrainMarkerVisuals.forEach((visual, id) => {
      const next = byId.get(id);
      if (!next || next.cellIndex !== visual.cellIndex) {
        visual.container.destroy(true);
        this.terrainMarkerVisuals.delete(id);
      }
    });
    active.forEach((marker) => {
      if (!this.terrainMarkerVisuals.has(marker.id)) this.createPowerTerrainMarker(marker, animateIds.has(marker.id));
    });
  }

  private getTerrainMarkerTexture(effect: GuardianTerrainEffect, mobile: boolean): string {
    const key = `ludo-terrain-rune-${effect}-${mobile ? 'm' : 'd'}`;
    if (this.textures.exists(key)) return key;

    const accents: Record<GuardianTerrainEffect, number> = {
      BOOST: 0x34d399,
      SHIELD: 0x38bdf8,
      WALL: 0xfacc15,
      TRAP: 0xf87171,
      POISON: 0xa3e635,
      PORTAL: 0xc084fc,
      FATALITY: 0xfb7185,
      KILL_TRAP: 0xf97316,
    };
    const accent = accents[effect];
    const radius = this.cellSize * (mobile ? 0.5 : 0.4);
    const pad = 7;
    const ss = 2; // supersample then downscale for a crisp mobile badge
    const logicalSize = Math.ceil((radius + pad) * 2);
    const size = logicalSize * ss;
    const ox = size * 0.5;
    const oy = size * 0.5;
    const R = radius * ss;

    const g = this.make.graphics({ x: 0, y: 0 }, false);

    const isHazard =
      effect === 'TRAP' || effect === 'POISON' || effect === 'KILL_TRAP' || effect === 'FATALITY';
    const isPortal = effect === 'PORTAL';

    // Soft halo ring
    g.lineStyle(2 * ss, accent, isHazard ? 0.36 : 0.28).strokeCircle(ox, oy, R * 1.03);

    const plateBg =
      effect === 'KILL_TRAP'
        ? 0x2a0c08
        : effect === 'FATALITY'
          ? 0x2a0a1c
          : effect === 'POISON'
            ? 0x10220a
            : effect === 'TRAP'
              ? 0x240b0e
              : isPortal
                ? 0x160b2e
                : 0x091324;

    if (isPortal) {
      // Circular vortex disc for Portals
      g.fillStyle(plateBg, 0.98).fillCircle(ox, oy, R * 0.94);
      g.lineStyle(2.4 * ss, accent, 1).strokeCircle(ox, oy, R * 0.94);
      g.fillStyle(accent, 0.22).fillCircle(ox, oy, R * 0.72);
      g.lineStyle(1.1 * ss, 0xf3e8ff, 0.42).strokeCircle(ox, oy, R * 0.72);
      [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
        g.fillStyle(0xf3e8ff, 0.9).fillCircle(ox + Math.cos(a) * R * 0.94, oy + Math.sin(a) * R * 0.94, 1.5 * ss);
      });
    } else if (isHazard) {
      // Sharp warning diamond plate for Hazards (Trap, Poison, Lethal, Execution)
      const diamond = [
        new Phaser.Math.Vector2(ox, oy - R * 1.02),
        new Phaser.Math.Vector2(ox + R * 1.02, oy),
        new Phaser.Math.Vector2(ox, oy + R * 1.02),
        new Phaser.Math.Vector2(ox - R * 1.02, oy),
      ];
      g.fillStyle(plateBg, 0.98).fillPoints(diamond, true);
      g.lineStyle(2.5 * ss, accent, 1).strokePoints(diamond, true);
      const innerDiamond = diamond.map(
        (pt) => new Phaser.Math.Vector2(ox + (pt.x - ox) * 0.76, oy + (pt.y - oy) * 0.76)
      );
      g.fillStyle(accent, 0.22).fillPoints(innerDiamond, true);
      g.lineStyle(1.1 * ss, 0xffe4e6, 0.34).strokePoints(innerDiamond, true);
      diamond.forEach((pt) => g.fillStyle(accent, 0.98).fillCircle(pt.x, pt.y, 1.8 * ss));
    } else {
      // Hexagonal shield/buff badge for Boost, Shield, Wall
      const hex: Phaser.Math.Vector2[] = [];
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 3;
        hex.push(new Phaser.Math.Vector2(ox + Math.cos(a) * R * 0.96, oy + Math.sin(a) * R * 0.96));
      }
      g.fillStyle(plateBg, 0.98).fillPoints(hex, true);
      g.lineStyle(2.4 * ss, accent, 1).strokePoints(hex, true);

      const inner = hex.map((pt) => new Phaser.Math.Vector2(ox + (pt.x - ox) * 0.78, oy + (pt.y - oy) * 0.78));
      g.fillStyle(accent, 0.2).fillPoints(inner, true);
      g.lineStyle(1.1 * ss, 0xfff7dc, 0.34).strokePoints(inner, true);
      g.fillStyle(0xffffff, 0.12).fillEllipse(ox, oy - R * 0.42, R * 1.05, R * 0.4);
      hex.forEach((pt) => g.fillStyle(accent, 0.95).fillCircle(pt.x, pt.y, 1.6 * ss));
    }

    this.drawTerrainIconInto(g, effect, R * (mobile ? 1.08 : 1.02), accent, ox, oy);

    g.generateTexture(key, size, size);
    g.destroy();
    return key;
  }

  private createPowerTerrainMarker(markerData: GuardianTerrainMarker, animateSpawn = false): void {
    const coord = MAIN_PATH_GRID_COORDS[markerData.cellIndex];
    const owner = this.engine.getState().players.find((player) => player.id === markerData.ownerId);
    if (!coord || !owner) return;
    const effect = getGuardianTerrainProfile(markerData.ownerStyle, markerData.runeIndex).effect;
    const mobile = this.isCompactViewport;
    const x = (coord.gridX + 0.5) * this.cellSize;
    const y = (coord.gridY + 0.5) * this.cellSize;
    const radius = this.cellSize * (mobile ? 0.5 : 0.4);
    const markerLogicalSize = Math.ceil((radius + 7) * 2);
    const accents: Record<GuardianTerrainEffect, number> = {
      BOOST: 0x34d399,
      SHIELD: 0x38bdf8,
      WALL: 0xfacc15,
      TRAP: 0xf87171,
      POISON: 0xa3e635,
      PORTAL: 0xc084fc,
      FATALITY: 0xfb7185,
      KILL_TRAP: 0xf97316,
    };
    const accent = accents[effect];
    const container = this.add.container(x, y).setDepth(8);
    const aura = this.add
      .image(0, 0, 'ludo-fx-aura')
      .setTint(accent)
      .setDisplaySize(radius * 2.8, radius * 2.8)
      .setAlpha(mobile ? 0.36 : 0.3);
    const chipSprite = this.add
      .image(0, 0, this.getTerrainMarkerTexture(effect, mobile))
      .setDisplaySize(markerLogicalSize, markerLogicalSize);
    const hitArea = this.add.zone(0, 0, Math.max(this.cellSize * 1.15, mobile ? 32 : this.cellSize), this.cellSize * 1.15)
      .setInteractive({ useHandCursor: true });
    hitArea.on('pointerdown', () => {
      this.engine.getEvents().emit(GameEventType.POWER_TERRAIN_INSPECTED, {
        guardian: getLocalizedGuardian(markerData.ownerStyle).name,
        effect,
        cellIndex: markerData.cellIndex,
      });
    });
    container.add([aura, chipSprite, hitArea]);
    this.boardLayer.add(container);
    this.terrainMarkerVisuals.set(markerData.id, { container, cellIndex: markerData.cellIndex });
    if (animateSpawn) {
      container.setAlpha(0).setScale(0.45);
      this.tweens.add({ targets: container, alpha: 1, scale: 1, duration: 380, ease: 'Back.easeOut' });
      this.spawnPowerRingPulse(x, y, accent);
      AudioService.getInstance().playSfx('powerUse');
    }

    // Keep terrain markers visually calm so the arena never trembles; only portals rotate slowly
    // and desktop lethal runes gently breathe in opacity.
    if (effect === 'PORTAL' && this.perfProfile.pulseTerrainMarkers) {
      this.tweens.add({ targets: chipSprite, angle: 360, duration: 6400, repeat: -1, ease: 'Linear' });
    } else if (this.perfProfile.pulseTerrainMarkers && effect === 'FATALITY') {
      this.tweens.add({
        targets: aura,
        alpha: { from: 0.24, to: 0.48 },
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private drawTerrainIconInto(
    icon: Phaser.GameObjects.Graphics,
    effect: GuardianTerrainEffect,
    size: number,
    accent = 0xfff8e8,
    ox = 0,
    oy = 0
  ): void {
    const cream = 0xfff8e8;
    const line = Math.max(1.5, size * 0.14);
    switch (effect) {
      case 'BOOST': {
        icon.fillStyle(accent, 0.42);
        icon.fillTriangle(ox - size * 0.42, oy + size * 0.42, ox, oy - size * 0.18, ox + size * 0.42, oy + size * 0.42);
        icon.fillStyle(cream, 0.98);
        icon.fillPoints([
          new Phaser.Math.Vector2(ox, oy - size * 0.58),
          new Phaser.Math.Vector2(ox + size * 0.44, oy - size * 0.04),
          new Phaser.Math.Vector2(ox + size * 0.17, oy - size * 0.04),
          new Phaser.Math.Vector2(ox + size * 0.17, oy + size * 0.36),
          new Phaser.Math.Vector2(ox - size * 0.17, oy + size * 0.36),
          new Phaser.Math.Vector2(ox - size * 0.17, oy - size * 0.04),
          new Phaser.Math.Vector2(ox - size * 0.44, oy - size * 0.04),
        ], true);
        icon.fillStyle(0xfef08a, 0.96);
        icon.fillRoundedRect(ox - size * 0.11, oy + size * 0.42, size * 0.22, size * 0.16, 1);
        break;
      }
      case 'SHIELD': {
        const shield = [
          new Phaser.Math.Vector2(ox, oy - size * 0.56),
          new Phaser.Math.Vector2(ox + size * 0.46, oy - size * 0.36),
          new Phaser.Math.Vector2(ox + size * 0.38, oy + size * 0.16),
          new Phaser.Math.Vector2(ox, oy + size * 0.56),
          new Phaser.Math.Vector2(ox - size * 0.38, oy + size * 0.16),
          new Phaser.Math.Vector2(ox - size * 0.46, oy - size * 0.36),
        ];
        icon.fillStyle(accent, 0.36).fillPoints(shield, true);
        icon.lineStyle(line, cream, 0.98).strokePoints(shield, true);
        icon.lineStyle(line * 1.05, 0xe0f2fe, 1);
        icon.lineBetween(ox - size * 0.21, oy - size * 0.05, ox - size * 0.04, oy + size * 0.14);
        icon.lineBetween(ox - size * 0.04, oy + size * 0.14, ox + size * 0.25, oy - size * 0.19);
        break;
      }
      case 'WALL': {
        icon.fillStyle(accent, 0.38);
        icon.fillRoundedRect(ox - size * 0.44, oy - size * 0.2, size * 0.88, size * 0.66, 2);
        icon.fillStyle(cream, 0.96);
        icon.fillRoundedRect(ox - size * 0.44, oy - size * 0.42, size * 0.22, size * 0.24, 1);
        icon.fillRoundedRect(ox - size * 0.11, oy - size * 0.42, size * 0.22, size * 0.24, 1);
        icon.fillRoundedRect(ox + size * 0.22, oy - size * 0.42, size * 0.22, size * 0.24, 1);
        icon.lineStyle(line, cream, 0.98);
        icon.strokeRoundedRect(ox - size * 0.44, oy - size * 0.18, size * 0.88, size * 0.62, 2);
        icon.fillStyle(0x091324, 0.92);
        icon.fillRoundedRect(ox - size * 0.14, oy + size * 0.05, size * 0.28, size * 0.38, 2);
        break;
      }
      case 'TRAP': {
        icon.fillStyle(accent, 0.3);
        icon.fillRoundedRect(ox - size * 0.46, oy - size * 0.18, size * 0.92, size * 0.5, 3);
        icon.lineStyle(line * 0.95, cream, 0.98);
        icon.lineBetween(ox - size * 0.46, oy + size * 0.34, ox + size * 0.46, oy + size * 0.34);
        icon.fillStyle(cream, 0.96);
        [-0.3, -0.1, 0.1, 0.3].forEach((tx) => {
          icon.fillTriangle(
            ox + size * (tx - 0.1),
            oy + size * 0.24,
            ox + size * tx,
            oy - size * 0.28,
            ox + size * (tx + 0.1),
            oy + size * 0.24
          );
        });
        icon.fillStyle(0xfef08a, 0.95).fillCircle(ox, oy + size * 0.34, size * 0.1);
        break;
      }
      case 'POISON': {
        icon.fillStyle(accent, 0.45);
        icon.fillCircle(ox, oy + size * 0.14, size * 0.38);
        icon.lineStyle(line, cream, 0.98);
        icon.strokeCircle(ox, oy + size * 0.14, size * 0.38);
        icon.fillStyle(cream, 0.96);
        icon.fillRoundedRect(ox - size * 0.14, oy - size * 0.46, size * 0.28, size * 0.26, 1.5);
        icon.fillStyle(0xd9f99d, 0.95);
        icon.fillCircle(ox - size * 0.12, oy + size * 0.16, size * 0.1);
        icon.fillCircle(ox + size * 0.14, oy + size * 0.1, size * 0.08);
        icon.fillCircle(ox, oy - size * 0.56, size * 0.085);
        break;
      }
      case 'PORTAL': {
        icon.lineStyle(line * 0.95, 0xf3e8ff, 0.98);
        icon.beginPath();
        icon.arc(ox, oy, size * 0.48, -0.35, Math.PI * 0.88);
        icon.strokePath();
        icon.beginPath();
        icon.arc(ox, oy, size * 0.48, Math.PI - 0.35, Math.PI * 1.88);
        icon.strokePath();
        icon.lineStyle(line * 0.8, accent, 0.92);
        icon.strokeCircle(ox, oy, size * 0.28);
        icon.fillStyle(cream, 1).fillCircle(ox, oy, size * 0.12);
        break;
      }
      case 'FATALITY': {
        icon.lineStyle(line * 1.08, cream, 0.98);
        icon.lineBetween(ox - size * 0.4, oy + size * 0.4, ox + size * 0.36, oy - size * 0.36);
        icon.lineBetween(ox - size * 0.36, oy - size * 0.36, ox + size * 0.4, oy + size * 0.4);
        icon.lineStyle(line * 0.9, 0xfef08a, 0.96);
        icon.lineBetween(ox - size * 0.45, oy + size * 0.24, ox - size * 0.22, oy + size * 0.47);
        icon.lineBetween(ox + size * 0.22, oy + size * 0.47, ox + size * 0.45, oy + size * 0.24);
        icon.fillStyle(accent, 1).fillCircle(ox, oy, size * 0.13);
        icon.lineStyle(1, cream, 0.9).strokeCircle(ox, oy, size * 0.13);
        break;
      }
      case 'KILL_TRAP': {
        icon.fillStyle(0xfef08a, 0.98);
        icon.fillCircle(ox, oy - size * 0.08, size * 0.35);
        icon.fillRoundedRect(ox - size * 0.21, oy + size * 0.12, size * 0.42, size * 0.26, 2);
        icon.fillStyle(0x240a08, 1);
        icon.fillCircle(ox - size * 0.13, oy - size * 0.1, size * 0.09);
        icon.fillCircle(ox + size * 0.13, oy - size * 0.1, size * 0.09);
        icon.fillTriangle(ox - size * 0.06, oy + size * 0.12, ox + size * 0.06, oy + size * 0.12, ox, oy + size * 0.02);
        icon.lineStyle(Math.max(1.2, line * 0.6), 0x240a08, 1);
        icon.lineBetween(ox - size * 0.08, oy + size * 0.22, ox - size * 0.08, oy + size * 0.35);
        icon.lineBetween(ox + size * 0.08, oy + size * 0.22, ox + size * 0.08, oy + size * 0.35);
        break;
      }
    }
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
  private drawHomeColumns(targetLayer: Phaser.GameObjects.Container): void {
    const colors: PlayerColor[] = [
      PlayerColor.RED,
      PlayerColor.GREEN,
      PlayerColor.YELLOW,
      PlayerColor.BLUE,
    ];

    const g = this.add.graphics();
    targetLayer.add(g);

    colors.forEach((color) => {
      const seatPal = this.getSeatPalette(color);
      const pathInfo = COLOR_PATHS[color];
      pathInfo.homePathGridCoords.forEach((coord, stepIdx) => {
        const cx = coord.gridX * this.cellSize;
        const cy = coord.gridY * this.cellSize;
        const inset = 1.6;
        const tileW = this.cellSize - inset * 2;
        const lipDepth = 3.2;

        g.fillStyle(seatPal.darkHex, 1);
        g.fillRoundedRect(cx + inset, cy + inset + 1.5, tileW, tileW - 0.5, 5);

        g.fillStyle(seatPal.primaryHex, 1);
        g.fillRoundedRect(cx + inset, cy + inset, tileW, tileW - lipDepth, 5);

        g.fillStyle(seatPal.innerHex, 0.9);
        g.fillRoundedRect(cx + inset + 3, cy + inset + 2.5, tileW - 6, tileW - lipDepth - 5, 3);

        // Final tile (#5) glows softly as the gateway into the Royal Sanctuary
        if (stepIdx === 4) {
          g.fillStyle(0xfde68a, 0.18);
          g.fillRoundedRect(cx + inset + 4, cy + inset + 3.5, tileW - 8, tileW - lipDepth - 7, 3);
        }

        g.lineStyle(1, seatPal.lightHex, 0.72);
        g.lineBetween(cx + inset + 4, cy + inset + 1.5, cx + inset + tileW - 4, cy + inset + 1.5);

        g.lineStyle(stepIdx === 4 ? 1.8 : 1.3, stepIdx === 4 ? 0xfde68a : 0xd4af37, 0.94);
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
        targetLayer.add(stepText);
      });
    });
  }

  /**
   * Royal Sanctuary Center Throne: 4 Guardian-tinted carved chamber alcoves surrounding a
   * compact sculpted antique-gold astrolabe dais & embossed 3D Crown — maximizing room and
   * clarity for finished champions on both mobile and desktop!
   */
  private drawCenterVictoryTriangle(
    staticTarget: Phaser.GameObjects.Container,
    dynamicTarget: Phaser.GameObjects.Container
  ): void {
    const cx = 7.5 * this.cellSize;
    const cy = 7.5 * this.cellSize;
    const half = 1.5 * this.cellSize; // 72px

    const redPal = this.getSeatPalette(PlayerColor.RED);
    const greenPal = this.getSeatPalette(PlayerColor.GREEN);
    const yellowPal = this.getSeatPalette(PlayerColor.YELLOW);
    const bluePal = this.getSeatPalette(PlayerColor.BLUE);

    const g = this.add.graphics();

    // Recessed obsidian sanctuary moat
    g.fillStyle(0x060c18, 1);
    g.fillRect(cx - half, cy - half, half * 2, half * 2);

    const chambers: Array<{
      pts: [number, number, number, number, number, number];
      pal: GuardianHomePalette;
      innerPts: [number, number, number, number, number, number];
      slotColor: PlayerColor;
      edgeMid: [number, number];
    }> = [
      {
        pts: [cx - half, cy - half, cx - half, cy + half, cx, cy],
        pal: redPal,
        innerPts: [cx - half + 5, cy - half + 11, cx - half + 5, cy + half - 11, cx - 10, cy],
        slotColor: PlayerColor.RED,
        edgeMid: [cx - half + 7, cy],
      },
      {
        pts: [cx - half, cy - half, cx + half, cy - half, cx, cy],
        pal: greenPal,
        innerPts: [cx - half + 11, cy - half + 5, cx + half - 11, cy - half + 5, cx, cy - 10],
        slotColor: PlayerColor.GREEN,
        edgeMid: [cx, cy - half + 7],
      },
      {
        pts: [cx + half, cy - half, cx + half, cy + half, cx, cy],
        pal: yellowPal,
        innerPts: [cx + half - 5, cy - half + 11, cx + half - 5, cy + half - 11, cx + 10, cy],
        slotColor: PlayerColor.YELLOW,
        edgeMid: [cx + half - 7, cy],
      },
      {
        pts: [cx - half, cy + half, cx + half, cy + half, cx, cy],
        pal: bluePal,
        innerPts: [cx - half + 11, cy + half - 5, cx + half - 11, cy + half - 5, cx, cy + 10],
        slotColor: PlayerColor.BLUE,
        edgeMid: [cx, cy + half - 7],
      },
    ];

    chambers.forEach((ch) => {
      // Deep carved stone base triangle
      g.fillStyle(ch.pal.darkHex, 1);
      g.fillTriangle(...ch.pts);
      // Inner illuminated guardian stone terrace
      g.fillStyle(ch.pal.triangleHex, 0.96);
      g.fillTriangle(...ch.innerPts);
      // Soft radiant outer edge glow matching player's home lane
      g.fillStyle(ch.pal.accentHex, 0.14);
      g.fillTriangle(
        ch.innerPts[0],
        ch.innerPts[1],
        ch.innerPts[2],
        ch.innerPts[3],
        ch.edgeMid[0],
        ch.edgeMid[1]
      );
      // Subtle recessed rim around inner terrace
      g.lineStyle(1, ch.pal.accentHex, 0.36);
      g.strokeTriangle(...ch.innerPts);

      // Subtle royal seat halo marker right where a single champion stands
      const heroSlot = this.engine.getBoardModel().calculateCenterOffset(ch.slotColor, 0, 1);
      const sx = cx + heroSlot.x;
      const sy = cy + heroSlot.y;
      g.fillStyle(0x050912, 0.38);
      g.fillCircle(sx, sy + 2, 13.5);
      g.lineStyle(1.1, 0xfde68a, 0.34);
      g.strokeCircle(sx, sy, 12.5);
    });

    // Sculpted antique-gold sanctuary outer frame & mitered diagonal channels
    g.lineStyle(3.2, 0x3b2609, 1);
    g.strokeRect(cx - half, cy - half, half * 2, half * 2);
    g.lineStyle(2.2, 0xd4af37, 0.96);
    g.strokeRect(cx - half + 1, cy - half + 1, half * 2 - 2, half * 2 - 2);

    // Recessed gold-trimmed diagonal dividers between chambers
    g.lineStyle(4.2, 0x1a1208, 0.9);
    g.lineBetween(cx - half, cy - half, cx + half, cy + half);
    g.lineBetween(cx - half, cy + half, cx + half, cy - half);
    g.lineStyle(1.8, 0xe5be58, 0.95);
    g.lineBetween(cx - half, cy - half, cx + half, cy + half);
    g.lineBetween(cx - half, cy + half, cx + half, cy - half);

    // 4 Corner gilded rivets
    [
      [cx - half + 5, cy - half + 5],
      [cx + half - 5, cy - half + 5],
      [cx - half + 5, cy + half - 5],
      [cx + half - 5, cy + half - 5],
    ].forEach(([rx, ry]) => {
      g.fillStyle(0x451a03, 1);
      g.fillCircle(rx, ry, 4.4);
      g.fillStyle(0xfde68a, 1);
      g.fillCircle(rx, ry, 2.6);
    });
    staticTarget.add(g);

    // Compact Sculpted Central Astrolabe Dais (radius 29px — keeps all 4 alcoves wide & clear!)
    const daisRadius = 29;
    const housing = this.add.graphics();
    housing.fillStyle(0x030712, 0.84);
    housing.fillCircle(cx, cy + 2, daisRadius + 4);
    housing.fillStyle(0x4a3412, 1);
    housing.fillCircle(cx, cy, daisRadius + 1.5);
    housing.lineStyle(2.4, 0xfde68a, 0.96);
    housing.strokeCircle(cx, cy, daisRadius + 1.5);
    housing.fillStyle(0x081326, 1);
    housing.fillCircle(cx, cy, daisRadius - 3.2);
    housing.lineStyle(1.2, 0xd4af37, 0.65);
    housing.strokeCircle(cx, cy, daisRadius - 3.8);
    staticTarget.add(housing);

    // 4 Cardinal Guardian-Tinted Gem Studs anchored on the astrolabe bezel
    const ringOverlay = this.add.graphics();
    const cardinalGems = [
      { x: cx - daisRadius - 0.5, y: cy, col: redPal.accentHex },
      { x: cx, y: cy - daisRadius - 0.5, col: greenPal.accentHex },
      { x: cx + daisRadius + 0.5, y: cy, col: yellowPal.accentHex },
      { x: cx, y: cy + daisRadius + 0.5, col: bluePal.accentHex },
    ];
    cardinalGems.forEach((gem) => {
      ringOverlay.fillStyle(0x281804, 1);
      ringOverlay.fillCircle(gem.x, gem.y, 4.8);
      ringOverlay.fillStyle(gem.col, 1);
      ringOverlay.fillCircle(gem.x, gem.y, 3.2);
      ringOverlay.fillStyle(0xffffff, 0.72);
      ringOverlay.fillCircle(gem.x - 0.9, gem.y - 0.9, 1);
    });
    staticTarget.add(ringOverlay);

    // Slowly rotating engraved astrolabe compass ring inside the dais
    const vortex = this.add.image(cx, cy, 'ludo-center-vortex');
    vortex.setDisplaySize((daisRadius - 2) * 2, (daisRadius - 2) * 2);
    vortex.setAlpha(0.95);
    dynamicTarget.add(vortex);
    if (this.perfProfile.pulseCenterSanctum) {
      this.tweens.add({
        targets: vortex,
        angle: 360,
        duration: 24000,
        repeat: -1,
        ease: 'Linear',
      });
    }

    // Ambient pulse ring behind the crown (flares up on piece finish)
    this.centerSanctumPulse = this.add.image(cx, cy, 'ludo-center-pulse');
    this.centerSanctumPulse.setDisplaySize((daisRadius + 3) * 2, (daisRadius + 3) * 2).setAlpha(0.55);
    dynamicTarget.add(this.centerSanctumPulse);
    if (this.perfProfile.pulseCenterSanctum) {
      this.tweens.add({
        targets: this.centerSanctumPulse,
        alpha: 0.9,
        scale: this.centerSanctumPulse.scaleX * 1.12,
        yoyo: true,
        repeat: -1,
        duration: 2000,
        ease: 'Sine.easeInOut',
      });
    }

    // Sculpted 3D Royal Golden Crown Centerpiece (baked texture)
    const crownGroup = this.add.container(cx, cy);
    const crownImage = this.add.image(0, 0, 'ludo-center-crown');
    crownGroup.add(crownImage);
    dynamicTarget.add(crownGroup);
    this.centerCrownGroup = crownGroup;
    if (this.perfProfile.pulseCenterSanctum) {
      this.tweens.add({
        targets: crownGroup,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 1850,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  /**
   * Connects the active Guardian selected in MainMenu to the Arena lighting, border aura, and ambient motes
   */
  private createGuardianArenaAmbience(
    staticTarget: Phaser.GameObjects.Container,
    dynamicTarget: Phaser.GameObjects.Container
  ): void {
    const activeStyle = StorageService.getInstance().getPieceStyle();
    const guardian = getGuardianConfig(activeStyle);
    const cx = this.boardSize / 2;
    const cy = this.boardSize / 2;

    // Subtle guardian realm aura ring around the board perimeter & center sanctum (baked into static board)
    const aura = this.add.graphics();
    aura.lineStyle(2.5, guardian.corPrimariaHex, 0.34);
    aura.strokeRoundedRect(-10, -10, this.boardSize + 20, this.boardSize + 20, 12);
    aura.lineStyle(2.2, guardian.corPrimariaHex, 0.46);
    aura.strokeCircle(cx, cy, 42);
    staticTarget.add(aura);

    // Gentle center sanctum glow in the Guardian's primary elemental color (batched image)
    const sanctumGlow = this.add
      .image(cx, cy, 'ludo-fx-aura')
      .setTint(guardian.corPrimariaHex)
      .setDisplaySize(76, 76)
      .setAlpha(0.32);
    dynamicTarget.add(sanctumGlow);
    if (this.perfProfile.pulseCenterSanctum) {
      const baseScale = sanctumGlow.scaleX;
      this.tweens.add({
        targets: sanctumGlow,
        alpha: 0.52,
        scaleX: baseScale * 1.12,
        scaleY: baseScale * 1.12,
        yoyo: true,
        repeat: -1,
        duration: 2100,
        ease: 'Sine.easeInOut',
      });
    }

    // Ambient floating elemental motes drifting along board perimeter (omitted on mobile_balanced)
    if (this.perfProfile.ambientBoardMotesCount <= 0) return;

    const perimeterSpots = [
      { x: -12, y: this.boardSize * 0.22 },
      { x: -12, y: this.boardSize * 0.78 },
      { x: this.boardSize + 12, y: this.boardSize * 0.22 },
      { x: this.boardSize + 12, y: this.boardSize * 0.78 },
      { x: this.boardSize * 0.24, y: -12 },
      { x: this.boardSize * 0.76, y: -12 },
      { x: this.boardSize * 0.24, y: this.boardSize + 12 },
      { x: this.boardSize * 0.76, y: this.boardSize + 12 },
    ].slice(0, this.perfProfile.ambientBoardMotesCount);

    perimeterSpots.forEach((spot, idx) => {
      const color = idx % 2 === 0 ? guardian.corPrimariaHex : guardian.corSecundariaHex;
      const mote = this.add
        .image(spot.x, spot.y, 'ludo-fx-spark')
        .setTint(color)
        .setScale(idx % 2 === 0 ? 0.55 : 0.42)
        .setAlpha(0.65);
      dynamicTarget.add(mote);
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
        const seatPal = this.getSeatPalette(piece.color);
        const container = this.add.container(0, 0);

        // Selection golden halo directly on the ground plane under feet (batched cached texture)
        const glowRing = this.add
          .image(0, 1, 'ludo-hl-piece')
          .setTint(seatPal.accentHex)
          .setAlpha(0)
          .setVisible(false);

        // Soft sculpted ground contact shadow directly beneath feet (shared cached texture)
        const shadow = this.add.image(0, 4, 'ludo-piece-shadow').setAlpha(0.72);

        // Crisp guardian-tinted team rim ring on track/home cells (courtyard pedestals already frame BASE pieces)
        const teamBaseVisible = piece.state !== PieceState.BASE && piece.state !== PieceState.FINISHED;
        const teamBase = this.add.image(0, 3, `ludo-team-base-${piece.color}`);
        teamBase.setAlpha(teamBaseVisible ? 0.98 : 0).setVisible(teamBaseVisible);

        // Animated Guardian sprite anchored by its feet inside pawnBody for smooth 60fps squash/hop/jubilee/fatality
        const pawnBody = this.add.container(0, 0);
        const gid = normalizeGuardianId(styleId);
        const baseAtlasKey = getAtlasTextureKey(gid);
        const initialState: AnimationState = piece.state === PieceState.BASE ? 'offArena' : 'idle';
        const initialFrame = this.getCoherentStaticFrame(gid, initialState);
        const targetHeight = this.getTargetHeightForState(gid, piece.state);
        const pawnSprite = this.add.sprite(0, 6, baseAtlasKey, initialFrame);
        pawnBody.add(pawnSprite);

        // Multi-piece stack badge showing each Guardian's color pip (instead of only "x4")
        const badge = this.add.container(22, -46);
        const badgeBg = this.add.image(0, 0, 'ludo-badge-bg');
        const badgePips = this.add.graphics();
        const badgeText = this.add.text(0, 0, '', {
          fontSize: '9px',
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontStyle: 'bold',
          color: '#fde68a',
        }).setOrigin(0.5);
        badge.add([badgeBg, badgePips, badgeText]);
        badge.setAlpha(0).setVisible(false);

        // Subtle gold shield indicator on safe cells (shared cached texture)
        const shieldGraphic = this.add.image(-20.5, -42, 'ludo-piece-shield');
        shieldGraphic.setAlpha(0).setVisible(false);

        const powerRingSprite = this.add.image(0, 2, 'ludo-power-ring-I');
        powerRingSprite.setAlpha(0).setVisible(false);

        const statusContainer = this.add.container(0, 0);
        statusContainer.setAlpha(0).setVisible(false);

        container.add([glowRing, shadow, teamBase, powerRingSprite, pawnBody, badge, shieldGraphic, statusContainer]);
        container.setSize(56, 62);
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

        // Clicks/taps are resolved authoritatively via handleBoardPointerDown so invalid
        // or neighboring bot pieces can never intercept a tap meant for a valid piece.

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
          facingFlipX: false,
          isMoving: false,
          activeMoveToken: 0,
          pieceIndex: piece.index,
          badge,
          badgeText,
          badgePips,
          shieldGraphic,
          powerRingSprite,
          statusContainer,
        };
        this.pieceVisuals.set(piece.id, visual);
        this.applyNormalizedSpriteSize(visual, initialState, targetHeight);
        this.setPieceAnimationState(visual, initialState, targetHeight, true);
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

    let ringFill = 0xd4af37;
    let ringStroke = 0xf7e396;
    let terrainTag: { label: string; color: string; bg: string } | null = null;

    if (this.engine.isGuardianTerrainEnabled()) {
      const marker = this.engine.getActiveGuardianTerrainMarkers().find((m) => {
        const coord = MAIN_PATH_GRID_COORDS[m.cellIndex];
        if (!coord) return false;
        const mx = (coord.gridX + 0.5) * this.cellSize;
        const my = (coord.gridY + 0.5) * this.cellSize;
        return Math.hypot(mx - targetPixel.x, my - targetPixel.y) <= 2.5;
      });
      if (marker) {
        const effect = getGuardianTerrainProfile(marker.ownerStyle, marker.runeIndex).effect;
        const effectName = t(`powerTerrainName${effect}` as Parameters<typeof t>[0]);
        if (effect === 'FATALITY' || effect === 'TRAP' || effect === 'POISON' || effect === 'KILL_TRAP') {
          ringFill = 0xef4444;
          ringStroke = 0xfca5a5;
          terrainTag = { label: `⚠ ${effectName}`, color: '#fecaca', bg: '#450a0a' };
        } else if (effect === 'PORTAL') {
          ringFill = 0xa855f7;
          ringStroke = 0xe9d5ff;
          terrainTag = { label: effectName, color: '#f3e8ff', bg: '#2e1065' };
        } else {
          ringFill = effect === 'SHIELD' ? 0x0ea5e9 : effect === 'WALL' ? 0xeab308 : 0x10b981;
          ringStroke = effect === 'SHIELD' ? 0xbae6fd : effect === 'WALL' ? 0xfef08a : 0xa7f3d0;
          terrainTag = { label: effectName, color: '#ecfdf5', bg: '#064e3b' };
        }
      }
    }

    const ring = this.add.circle(targetPixel.x, targetPixel.y, 18, ringFill, 0.24);
    ring.setStrokeStyle(2.8, ringStroke, 0.98);
    this.effectsLayer.add(ring);
    this.previewDots.push(ring);

    this.tweens.add({
      targets: ring,
      scaleX: 1.07,
      scaleY: 1.07,
      yoyo: true,
      repeat: -1,
      duration: 680,
      ease: 'Sine.easeInOut',
    });

    if (terrainTag) {
      const tagY = targetPixel.y > 42 ? targetPixel.y - 26 : targetPixel.y + 26;
      const clampedX = Math.max(48, Math.min(this.boardSize - 48, targetPixel.x));
      const tag = this.add
        .text(clampedX, tagY, terrainTag.label, {
          fontSize: this.isCompactViewport ? '12px' : '11px',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontStyle: 'bold',
          color: terrainTag.color,
          backgroundColor: terrainTag.bg,
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);
      this.effectsLayer.add(tag);
      this.previewDots.push(tag);
    }
  }

  private handlePieceClick(piece: PieceModel): void {
    if (this.engine.isInputBlocked()) return;
    const state = this.engine.getState();
    const activePlayer = this.engine.getActivePlayer();

    if (activePlayer.type !== 'HUMAN') return;
    if (!state.validPieceIds.includes(piece.id)) return;

    // Detect ambiguous overlapping valid pieces on the same tile / tight cluster on mobile
    const allPieces = state.players.flatMap((p) => p.pieces);
    const sameSpotValid = allPieces.filter((other) => {
      if (!state.validPieceIds.includes(other.id)) return false;
      if (other.id === piece.id) return true;
      if (other.state === PieceState.BOARD && piece.state === PieceState.BOARD) {
        return other.boardPosition === piece.boardPosition;
      }
      if (other.state === PieceState.HOME_PATH && piece.state === PieceState.HOME_PATH) {
        return other.color === piece.color && other.homeProgress === piece.homeProgress;
      }
      return false;
    });

    if (sameSpotValid.length > 1 && this.onAmbiguousPieceTap) {
      HapticService.getInstance().light();
      this.onAmbiguousPieceTap(sameSpotValid);
      return;
    }

    HapticService.getInstance().medium();

    this.engine.movePiece(piece.id);
  }

  private updateActiveCourtyardGlow(color: PlayerColor, isRolling: boolean): void {
    const canPulse = this.perfProfile.pulseCourtyardGlow;
    if (
      this.activeCourtyardColor === color &&
      this.activeCourtyardRolling === isRolling &&
      (!canPulse || this.activeGlowTween?.isPlaying())
    ) {
      return;
    }

    this.activeCourtyardColor = color;
    this.activeCourtyardRolling = isRolling;

    if (this.activeGlowTween) {
      this.activeGlowTween.stop();
      this.activeGlowTween.remove();
      this.activeGlowTween = undefined;
    }

    this.courtyardGlowImages.forEach((glow, col) => {
      const isTarget = col === color;
      glow.setVisible(isTarget).setAlpha(isTarget ? (isRolling ? 0.96 : 0.68) : 0);
    });

    if (!canPulse) return;

    const activeGlow = this.courtyardGlowImages.get(color);
    if (!activeGlow) return;

    this.activeGlowTween = this.tweens.add({
      targets: activeGlow,
      alpha: isRolling ? 0.36 : 0.24,
      duration: isRolling ? 240 : 880,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private spawnEntryBurst(x: number, y: number, colorHex: number, isFinish: boolean = false): void {
    const outerTargetScale = (isFinish ? 64 : 46) / 20;
    const ringOuter = this.add
      .image(x, y, 'ludo-fx-ring')
      .setTint(0xfde68a)
      .setScale(isFinish ? 0.9 : 0.55)
      .setAlpha(0.95);
    this.effectsLayer.add(ringOuter);

    const ringInner = this.add
      .image(x, y, 'ludo-fx-ring')
      .setTint(colorHex)
      .setScale(isFinish ? 0.65 : 0.38)
      .setAlpha(0.9);
    this.effectsLayer.add(ringInner);

    this.tweens.add({
      targets: ringOuter,
      scale: outerTargetScale,
      alpha: 0,
      duration: isFinish ? 540 : 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ringOuter.destroy(),
    });

    this.tweens.add({
      targets: ringInner,
      scale: outerTargetScale * 0.72,
      alpha: 0,
      duration: isFinish ? 400 : 320,
      ease: 'Quad.easeOut',
      onComplete: () => ringInner.destroy(),
    });

    const moteCount = isFinish ? 12 : this.perfProfile.entryBurstMotesCount;
    for (let i = 0; i < moteCount; i++) {
      const angle = (Math.PI * 2 * i) / moteCount + (Math.random() - 0.5) * 0.25;
      const dist = (isFinish ? 56 : 38) + Math.random() * 18;
      const mote = this.add
        .image(x, y, 'ludo-fx-spark')
        .setTint(i % 2 === 0 ? 0xfde68a : colorHex)
        .setScale(isFinish ? 0.65 : 0.5);
      this.effectsLayer.add(mote);
      this.tweens.add({
        targets: mote,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - (isFinish ? 10 : 4),
        scale: 0.15,
        alpha: 0,
        duration: isFinish ? 520 : 380,
        ease: 'Cubic.easeOut',
        onComplete: () => mote.destroy(),
      });
    }
  }

  private setupEngineEventListeners(): void {
    const events = this.engine.getEvents();

    events.on(GameEventType.TURN_STARTED, (data: { player?: { color: PlayerColor } }) => {
      if (this.powerTargetMode) {
        this.setPowerTargetMode(null);
      }
      const color = data?.player?.color ?? this.engine.getActivePlayer()?.color;
      if (color) this.updateActiveCourtyardGlow(color, false);
      this.tickFatalityDecals();
    });

    events.on(GameEventType.DICE_ROLLED, (data: { player: { color: PlayerColor } }) => {
      if (this.powerTargetMode) {
        this.setPowerTargetMode(null);
      }
      this.clearMoveChoiceNodes();
      this.updateActiveCourtyardGlow(data.player.color, true);
    });

    events.on(GameEventType.VALID_MOVES_UPDATED, (data: { validPieceIds: string[]; player: { type: string; color: PlayerColor } }) => {
      this.updateActiveCourtyardGlow(data.player.color, false);
      if (this.powerTargetMode) return;
      if (data.player.type === 'HUMAN') {
        this.highlightValidPieces(data.validPieceIds);
      } else {
        this.clearHighlights();
      }
    });

    events.on(GameEventType.PIECE_MOVED, (data: any) => {
      if (this.powerTargetMode) {
        this.setPowerTargetMode(null);
      }
      this.clearHighlights(data.piece.id);
      this.clearPreviewDots();
      const impulseSteps = Number(data.diceValue) - Number(data.baseDiceValue);
      if (impulseSteps > 0 && data.steps?.length) {
        const destination = data.steps[data.steps.length - 1];
        this.spawnPowerCallout(
          destination.x,
          destination.y,
          t('powerImpulseMoveCue', {
            rolled: Number(data.baseDiceValue),
            extra: impulseSteps,
            total: Number(data.diceValue),
          }),
          '#fbbf24',
          1180
        );
      }
      const landedOnSafeTile =
        data.targetState === PieceState.BOARD &&
        typeof data.targetPosition === 'number' &&
        SAFE_CELL_INDICES.includes(data.targetPosition);
      const targetBoardCell =
        data.targetState === PieceState.BOARD && typeof data.targetPosition === 'number'
          ? data.targetPosition
          : undefined;
      void this.moveStepByStep(
        data.piece.id,
        data.steps,
        data.targetState === PieceState.FINISHED,
        data.previousState === PieceState.BASE,
        landedOnSafeTile,
        true,
        targetBoardCell
      );
    });

    events.on(GameEventType.POWER_TERRAIN_CHANGED, (data: { markers?: GuardianTerrainMarker[] }) => {
      this.syncPowerTerrainMarkers(new Set((data.markers || []).map((marker) => marker.id)));
    });

    events.on(GameEventType.POWER_TERRAIN_TRIGGERED, (data: any) => {
      const displayCell = data.effect === 'FATALITY' && Number.isInteger(data.toPosition) && data.toPosition >= 0
        ? data.toPosition
        : data.cellIndex;
      const coord = MAIN_PATH_GRID_COORDS[displayCell];
      if (!coord) return;
      const x = (coord.gridX + 0.5) * this.cellSize;
      const y = (coord.gridY + 0.5) * this.cellSize;
      const profile = getGuardianTerrainProfile(data.owner.pieceStyle, data.runeIndex);
      const guardianName = getLocalizedGuardian(data.owner.pieceStyle).name;
      const boostSteps = Math.abs(Number(data.stepDelta) || 0);
      const calloutKey = data.effect === 'BOOST'
        ? (boostSteps === 1 ? 'powerTerrainCalloutBOOST_ONE' : 'powerTerrainCalloutBOOST_MANY')
        : `powerTerrainCallout${data.effect}`;
      const callout = t(calloutKey as Parameters<typeof t>[0], {
        guardian: guardianName,
        steps: boostSteps || profile.trapSteps,
      });

      const chainDepth = Math.max(0, Number(data.chainDepth) || 0);
      const chainOffsetY = Math.min(chainDepth, 3) * 26;

      const isHumanTerrainAffected = (pieceCandidate?: PieceModel): boolean => {
        if (!pieceCandidate) return false;
        const owner = this.engine
          .getState()
          .players.find((p) => p.pieces.some((pc) => pc.id === pieceCandidate.id));
        return owner?.type === 'HUMAN';
      };

      if (data.blockedByShield) {
        const shieldedPiece = data.shieldBlockedPiece as PieceModel | undefined;
        const allPieces = this.engine.getState().players.flatMap((candidate) => candidate.pieces);
        const blockedPosition = shieldedPiece
          ? this.engine.getBoardModel().getPiecePixelPosition(shieldedPiece, allPieces)
          : null;
        const blockedX = blockedPosition?.x ?? x;
        const blockedY = blockedPosition?.y ?? y;
        const effectName = t(`powerTerrainName${data.effect}` as Parameters<typeof t>[0]);
        AudioService.getInstance().playSfx('powerShieldBlock');
        if (isHumanTerrainAffected(shieldedPiece) || this.engine.getActivePlayer()?.type === 'HUMAN') {
          HapticService.getInstance().medium();
        }
        this.spawnPowerRingPulse(blockedX, blockedY, 0x38bdf8);
        this.spawnPowerTerrainVfx('SHIELD', blockedX, blockedY, 0x38bdf8);
        this.spawnPowerCallout(
          blockedX,
          blockedY - chainOffsetY,
          t('powerTerrainBlockedByShield', { effect: effectName }),
          '#7dd3fc',
          1180
        );
      } else {
        if (chainDepth >= 1) {
          AudioService.getInstance().playSfx('powerChain');
          this.spawnPowerCallout(
            x,
            y - chainOffsetY - 26,
            t('powerChainCallout', { count: chainDepth + 1 }),
            '#fde047',
            1240
          );
        } else {
          AudioService.getInstance().playSfx(
            data.effect === 'TRAP' || data.effect === 'POISON' || data.effect === 'KILL_TRAP'
              ? 'powerShieldBlock'
              : 'powerUse'
          );
        }
        if (isHumanTerrainAffected(data.piece)) {
          HapticService.getInstance().medium();
        }
        this.spawnPowerRingPulse(x, y, profile.accent);
        this.spawnPowerTerrainVfx(data.effect, x, y, profile.accent);
        this.spawnPowerCallout(
          x,
          y - chainOffsetY,
          callout,
          `#${profile.accent.toString(16).padStart(6, '0')}`,
          1180
        );
      }

      if (data.effect === 'PORTAL' && data.fromPosition !== data.toPosition) {
        const visual = this.pieceVisuals.get(data.piece.id);
        const effSpeed = this.engine.getEffectiveSpeedMultiplier();
        const halfPortalMs = getPortalTweenHalfDurationMs(effSpeed);
        const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
        const livePiece = allPieces.find((p) => p.id === data.piece.id) || data.piece;
        const targetPos =
          livePiece.state === PieceState.BOARD && livePiece.boardPosition >= 0
            ? this.engine.getBoardModel().getPiecePixelPosition(livePiece, allPieces)
            : null;
        const destination = MAIN_PATH_GRID_COORDS[data.toPosition];
        const destinationX = targetPos?.x ?? (destination ? (destination.gridX + 0.5) * this.cellSize : x);
        const destinationY = targetPos?.y ?? (destination ? (destination.gridY + 0.5) * this.cellSize : y);
        if (visual) {
          const destScale = targetPos?.scale ?? visual.restScale;
          const portalToken = ++visual.activeMoveToken;
          visual.isMoving = true;
          this.stopPositionTween(visual);
          // Update rest coordinates immediately so any highlight clear or sync snaps to destination, never origin
          visual.restX = destinationX;
          visual.restY = destinationY;
          visual.restScale = destScale;
          this.tweens.killTweensOf(visual.container);
          visual.container.setVisible(true).setAlpha(1);
          const finalizePortalVisual = () => {
            if (!visual.container.scene || visual.activeMoveToken !== portalToken) return;
            visual.isMoving = false;
            visual.container.setAlpha(1).setVisible(true);
            this.updateAllPiecePositions();
          };
          this.tweens.add({
            targets: visual.container,
            alpha: { from: 1, to: 0.3 },
            scaleX: { from: visual.container.scaleX, to: destScale * 0.65 },
            scaleY: { from: visual.container.scaleY, to: destScale * 0.65 },
            duration: halfPortalMs,
            yoyo: true,
            onYoyo: () => {
              if (!visual.container.scene || visual.activeMoveToken !== portalToken) return;
              visual.container.setPosition(destinationX, destinationY);
              this.spawnPowerRingPulse(destinationX, destinationY, 0xa78bfa);
            },
            onComplete: finalizePortalVisual,
          });
          // Fail-safe recovery in case another animation interrupts the tween mid-fade
          this.time.delayedCall(halfPortalMs * 2 + 120, finalizePortalVisual);
        }
        this.spawnPowerRingPulse(x, y, 0xa78bfa);
      } else if (data.effect === 'POISON') {
        const visual = this.pieceVisuals.get(data.piece.id);
        const effSpeed = this.engine.getEffectiveSpeedMultiplier();
        if (visual) {
          this.stopLivingIdleAnimation(visual);
          this.tweens.killTweensOf(visual.pawnBody);
          visual.pawnBody.angle = 0;
          this.tweens.add({
            targets: visual.pawnBody,
            angle: { from: -9, to: 9 },
            duration: getPoisonWobbleStepMs(effSpeed),
            yoyo: true,
            repeat: 1,
            onComplete: () => {
              if (visual.pawnBody.scene) {
                visual.pawnBody.angle = 0;
              }
            },
          });
        }
        this.spawnPowerRingPulse(x, y, 0x84cc16);
        this.updateAllPiecePositions();
      } else if (data.effect === 'FATALITY') {
        this.updateAllPiecePositions();
      } else if (data.stepDelta !== 0) {
        const dir = Math.sign(data.stepDelta);
        const steps = Array.from({ length: Math.abs(data.stepDelta) }, (_, i) => {
          const trackIndex = (data.fromPosition + dir * (i + 1) + 52) % 52;
          const stepCoord = MAIN_PATH_GRID_COORDS[trackIndex];
          return { x: (stepCoord.gridX + 0.5) * this.cellSize, y: (stepCoord.gridY + 0.5) * this.cellSize };
        });
        const origin = MAIN_PATH_GRID_COORDS[data.fromPosition];
        const visual = this.pieceVisuals.get(data.piece.id);
        if (origin && visual) {
          const originX = (origin.gridX + 0.5) * this.cellSize;
          const originY = (origin.gridY + 0.5) * this.cellSize;
          if (Math.hypot(visual.container.x - originX, visual.container.y - originY) > 1.5) {
            visual.container.setPosition(originX, originY);
          }
        }
        if (data.effect === 'BOOST' && steps.length > 0) {
          const destination = steps[steps.length - 1];
          this.spawnPowerRingPulse(destination.x, destination.y, profile.accent);
        }
        const toCell = typeof data.toPosition === 'number' ? data.toPosition : undefined;
        void this.moveStepByStep(data.piece.id, steps, false, false, false, false, toCell);
      } else {
        this.updateAllPiecePositions();
      }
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

    events.on(GameEventType.BOARD_SYNC, () => {
      if (this.powerTargetMode) {
        this.clearPowerTargetNodes();
        this.powerTargetMode = null;
      }
      this.clearHighlights();
      this.clearPreviewDots();
      this.updateAllPiecePositions();
    });

    events.on(GameEventType.PLAYER_FINISHED, (data: any) => {
      const winnerColor: PlayerColor = data?.player?.color || PlayerColor.RED;
      if (this.powerTargetMode) {
        this.clearPowerTargetNodes();
        this.powerTargetMode = null;
      }
      this.clearHighlights();
      this.clearPreviewDots();
      this.updateAllPiecePositions();
      this.launchGrandVictoryConfetti(winnerColor);
      this.pulseThroneCelebration(winnerColor);
    });

    events.on(GameEventType.GAME_FINISHED, (data: any) => {
      if (this.powerTargetMode) {
        this.clearPowerTargetNodes();
        this.powerTargetMode = null;
      }
      this.clearMoveChoiceNodes();
      this.launchGrandVictoryConfetti(data.winner?.color || PlayerColor.RED);
      this.pulseThroneCelebration(data.winner?.color || PlayerColor.RED);
    });

    events.on(GameEventType.NO_VALID_MOVES, (data: { player?: { color: PlayerColor } }) => {
      if (this.powerTargetMode) {
        this.clearPowerTargetNodes();
        this.powerTargetMode = null;
      }
      if (data?.player?.color) this.updateActiveCourtyardGlow(data.player.color, false);
      this.clearHighlights();
      this.clearPreviewDots();
    });

    events.on(GameEventType.TURN_ENDED, () => {
      if (this.powerTargetMode) {
        this.clearPowerTargetNodes();
        this.powerTargetMode = null;
      }
      this.clearHighlights();
      this.clearPreviewDots();
      this.updateAllPiecePositions();
    });

    events.on(
      GameEventType.POWER_USED,
      (data: {
        powerId: PowerId;
        player: { id: string; color: PlayerColor };
        piece?: PieceModel;
        secondaryPiece?: PieceModel;
      }) => {
        const audio = AudioService.getInstance();
        const haptic = HapticService.getInstance();
        audio.playSfx(data.powerId === 'SWAP' ? 'powerSwap' : 'powerUse');
        const isHumanCaster =
          this.engine.getState().players.find((p) => p.id === data.player.id)?.type === 'HUMAN';
        if (isHumanCaster) {
          haptic.medium();
        }

        const def = POWER_CATALOG[data.powerId];
        const accentHex = def?.accentHex ?? 0xfacc15;
        const calloutKey = `power${data.powerId}Callout` as Parameters<typeof t>[0];
        const calloutText = t(calloutKey);
        const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);

        const spawnBurstForPiece = (targetPiece?: PieceModel, withCallout = true) => {
          let x = this.boardSize / 2;
          let y = this.boardSize / 2;
          if (targetPiece) {
            const pPos = this.engine.getBoardModel().getPiecePixelPosition(targetPiece, allPieces);
            x = pPos.x;
            y = pPos.y;
          }
          this.spawnRadialBurst(x, y, 14, [accentHex, 0xffffff, 0xfde68a], 78, this.engine.getEffectiveSpeedMultiplier());
          this.spawnPowerRingPulse(x, y, accentHex);
          if (withCallout) {
            this.spawnPowerCallout(x, y, calloutText, def?.accentColor ?? '#fde047');
          }
        };

        if (data.powerId === 'SWAP' && data.piece && data.secondaryPiece) {
          spawnBurstForPiece(data.piece, true);
          spawnBurstForPiece(data.secondaryPiece, false);
        } else if (data.piece) {
          spawnBurstForPiece(data.piece, true);
        } else {
          spawnBurstForPiece(undefined, true);
        }

        this.updateAllPiecePositions();
      }
    );

    events.on(
      GameEventType.SHIELD_CONSUMED,
      (data: { piece?: PieceModel; reason?: string }) => {
        if (data.reason === 'TERRAIN') {
          this.updateAllPiecePositions();
          return;
        }
        AudioService.getInstance().playSfx('powerShieldBlock');
        const shieldedOwner = data.piece
          ? this.engine.getState().players.find((p) => p.pieces.some((pc) => pc.id === data.piece!.id))
          : undefined;
        if (shieldedOwner?.type === 'HUMAN' || this.engine.getActivePlayer()?.type === 'HUMAN') {
          HapticService.getInstance().medium();
        }
        const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
        let x = this.boardSize / 2;
        let y = this.boardSize / 2;
        if (data.piece) {
          const pos = this.engine.getBoardModel().getPiecePixelPosition(data.piece, allPieces);
          x = pos.x;
          y = pos.y;
        }
        this.spawnRadialBurst(x, y, 16, [0x38bdf8, 0xe0f2fe, 0xffffff], 86, this.engine.getEffectiveSpeedMultiplier());
        this.spawnPowerRingPulse(x, y, 0x38bdf8);
        this.spawnPowerCallout(x, y, t('powerShieldAbsorbedCallout'), '#7dd3fc');
        this.updateAllPiecePositions();
      }
    );
  }

  private spawnPowerRingPulse(x: number, y: number, colorHex: number): void {
    const ring = this.add.image(x, y, 'ludo-fx-ring').setTint(colorHex).setScale(0.55).setAlpha(0.95);
    this.effectsLayer.add(ring);
    this.tweens.add({
      targets: ring,
      scale: 2.2,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private spawnPowerTerrainVfx(effect: GuardianTerrainEffect, x: number, y: number, accent: number): void {
    const mobile = this.isCompactViewport;
    const scale = mobile ? 0.88 : 1.06;
    const isFull = this.perfProfile.tier === 'full';
    const graphic = this.add.graphics({ x, y });
    graphic.setScale(scale);
    this.effectsLayer.add(graphic);

    const emitBurst = (count: number, color: number, radius: number, speed: number, duration: number) => {
      const actual = isFull ? count : Math.max(4, Math.round(count * 0.65));
      for (let i = 0; i < actual; i++) {
        const ang = (Math.PI * 2 * i) / actual + (i % 2) * 0.16;
        const spark = this.add.circle(x, y, radius, color, 0.96);
        this.effectsLayer.add(spark);
        this.tweens.add({
          targets: spark,
          x: x + Math.cos(ang) * speed * scale,
          y: y + Math.sin(ang) * speed * scale,
          scale: 0.15,
          alpha: 0,
          duration: duration + (i % 3) * 55,
          ease: 'Cubic.easeOut',
          onComplete: () => spark.destroy(),
        });
      }
    };

    const spawnShockwave = (color: number, startR: number, endScale: number, duration: number, lineW = 3) => {
      const wave = this.add.circle(x, y, startR, color, 0).setStrokeStyle(lineW, color, 0.92);
      this.effectsLayer.add(wave);
      this.tweens.add({
        targets: wave,
        scale: endScale * scale,
        alpha: 0,
        duration,
        ease: 'Cubic.easeOut',
        onComplete: () => wave.destroy(),
      });
    };

    if (effect === 'BOOST') {
      spawnShockwave(0xfde047, 10, 2.8, 520, 3);
      emitBurst(8, 0xfef08a, 3.2, 42, 480);
      graphic.lineStyle(7, accent, 0.34);
      [-12, 0, 12].forEach((offset) => {
        graphic.lineBetween(offset, 18, offset, -15);
      });
      graphic.lineStyle(3.2, 0xfef08a, 0.98);
      [-12, 0, 12].forEach((offset) => {
        graphic.lineBetween(offset, 16, offset, -14);
        graphic.lineBetween(offset - 6, -6, offset, -14);
        graphic.lineBetween(offset + 6, -6, offset, -14);
      });
      this.tweens.add({
        targets: graphic,
        y: y - 44,
        alpha: 0,
        scale: 1.44 * scale,
        duration: 680,
        ease: 'Cubic.easeOut',
        onComplete: () => graphic.destroy(),
      });
      return;
    }

    if (effect === 'SHIELD') {
      const outer = this.add.circle(x, y, 14, 0x38bdf8, 0.1).setStrokeStyle(4.2, accent, 0.5);
      const dome = this.add.circle(x, y, 11, 0x38bdf8, 0.14).setStrokeStyle(2.8, 0xe0f2fe, 0.98);
      const inner = this.add.circle(x, y, 7, 0x7dd3fc, 0.22).setStrokeStyle(1.8, accent, 0.96);
      this.effectsLayer.add([outer, dome, inner]);
      emitBurst(6, 0xe0f2fe, 2.6, 36, 460);
      this.tweens.add({ targets: outer, scale: 3.1 * scale, alpha: 0, duration: 720, ease: 'Cubic.easeOut', onComplete: () => outer.destroy() });
      this.tweens.add({ targets: dome, scale: 2.55 * scale, alpha: 0, duration: 640, ease: 'Sine.easeOut', onComplete: () => dome.destroy() });
      this.tweens.add({ targets: inner, scale: 1.7 * scale, alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => inner.destroy() });
      graphic.destroy();
      return;
    }

    if (effect === 'WALL') {
      spawnShockwave(accent, 11, 2.6, 560, 3);
      emitBurst(8, 0xfff7dc, 2.8, 34, 480);
      graphic.fillStyle(accent, 0.34);
      graphic.fillRoundedRect(-22, -20, 18, 40, 5);
      graphic.fillRoundedRect(4, -20, 18, 40, 5);
      graphic.fillStyle(accent, 0.94);
      graphic.lineStyle(2.4, 0xfff7dc, 0.98);
      graphic.fillRoundedRect(-18, -16, 12, 32, 4);
      graphic.strokeRoundedRect(-18, -16, 12, 32, 4);
      graphic.fillRoundedRect(6, -16, 12, 32, 4);
      graphic.strokeRoundedRect(6, -16, 12, 32, 4);
      graphic.setScale(scale, 0.25 * scale);
      this.tweens.add({
        targets: graphic,
        scaleY: 1.48 * scale,
        duration: 240,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: graphic,
            alpha: 0,
            scaleY: 1.65 * scale,
            duration: 460,
            ease: 'Sine.easeOut',
            onComplete: () => graphic.destroy(),
          });
        },
      });
      return;
    }

    if (effect === 'TRAP') {
      this.cameras?.main?.shake?.(140, 0.0045);
      spawnShockwave(0xf87171, 10, 2.9, 540, 3.5);
      emitBurst(10, 0xfecaca, 3, 44, 520);
      graphic.lineStyle(7, accent, 0.35);
      graphic.lineBetween(-22, 0, 22, 0);
      graphic.lineStyle(3.2, 0xfecaca, 0.98);
      graphic.fillStyle(0xfff7dc, 0.96);
      [-14, -4, 6, 14].forEach((tx) => {
        graphic.fillTriangle(tx - 4, 11, tx, -12, tx + 4, 11);
      });
      this.tweens.add({
        targets: graphic,
        angle: 16,
        alpha: 0,
        scale: 1.56 * scale,
        duration: 640,
        ease: 'Cubic.easeOut',
        onComplete: () => graphic.destroy(),
      });
      return;
    }

    if (effect === 'POISON') {
      spawnShockwave(0x84cc16, 10, 2.7, 680, 2.8);
      emitBurst(10, 0xa3e635, 3.8, 38, 660);
      graphic.fillStyle(0x84cc16, 0.38);
      [[-13, 6, 8], [0, -4, 10], [13, 8, 7.5]].forEach(([bx, by, radius]) => {
        graphic.fillCircle(bx, by, radius);
      });
      graphic.fillStyle(0xd9f99d, 0.92);
      graphic.lineStyle(1.8, 0xecfccb, 0.96);
      [[-13, 6, 4.5], [0, -4, 5.5], [13, 8, 4]].forEach(([bx, by, radius]) => {
        graphic.fillCircle(bx, by, radius);
        graphic.strokeCircle(bx, by, radius);
      });
      this.tweens.add({
        targets: graphic,
        y: y - 40,
        angle: 22,
        scale: 1.32 * scale,
        alpha: 0,
        duration: 820,
        ease: 'Sine.easeOut',
        onComplete: () => graphic.destroy(),
      });
      return;
    }

    if (effect === 'PORTAL') {
      spawnShockwave(accent, 12, 3.4, 720, 3.5);
      spawnShockwave(0xf3e8ff, 8, 2.4, 560, 2.2);
      emitBurst(12, 0xe9d5ff, 2.8, 48, 640);
      graphic.lineStyle(6, accent, 0.36);
      graphic.strokeEllipse(0, 0, 30, 44);
      graphic.lineStyle(2.8, 0xf3e8ff, 0.98);
      graphic.strokeEllipse(0, 0, 24, 38);
      graphic.lineStyle(2, accent, 0.96);
      graphic.strokeEllipse(0, 0, 14, 28);
      graphic.fillStyle(0xffffff, 0.96).fillCircle(0, 0, 5);
      this.tweens.add({
        targets: graphic,
        angle: 360,
        scale: 1.92 * scale,
        alpha: 0,
        duration: 780,
        ease: 'Cubic.easeOut',
        onComplete: () => graphic.destroy(),
      });
      return;
    }

    if (effect === 'KILL_TRAP') {
      this.cameras?.main?.shake?.(220, 0.0085);
      spawnShockwave(0xff3158, 12, 3.8, 640, 4.5);
      spawnShockwave(0xfef08a, 8, 2.7, 480, 2.8);
      emitBurst(14, 0xf97316, 3.6, 56, 580);
      graphic.lineStyle(8, 0xf97316, 0.42);
      graphic.lineBetween(-22, -18, 22, 18);
      graphic.lineBetween(22, -18, -22, 18);
      graphic.lineStyle(3.8, 0xfef08a, 0.98);
      graphic.lineBetween(-19, -15, 19, 15);
      graphic.lineBetween(19, -15, -19, 15);
      const flash = this.add.circle(x, y, 11, accent, 0.68).setStrokeStyle(2.5, 0xfff7dc, 0.98);
      this.effectsLayer.add(flash);
      this.tweens.add({
        targets: [graphic, flash],
        alpha: 0,
        scale: 1.96 * scale,
        duration: 620,
        ease: 'Cubic.easeOut',
        onComplete: () => { graphic.destroy(); flash.destroy(); },
      });
      return;
    }

    // FATALITY rune
    this.cameras?.main?.shake?.(260, 0.01);
    spawnShockwave(0xff3158, 14, 4.2, 740, 5);
    emitBurst(16, 0xfef08a, 3.4, 62, 660);
    graphic.lineStyle(8, 0xfb7185, 0.44);
    graphic.lineBetween(-22, -22, 22, 22);
    graphic.lineBetween(22, -22, -22, 22);
    graphic.lineStyle(4, 0xff3158, 0.98);
    graphic.lineBetween(-19, -19, 19, 19);
    graphic.lineBetween(19, -19, -19, 19);
    graphic.lineStyle(2.4, 0xfff7dc, 0.96);
    graphic.strokeCircle(0, 0, 24);
    this.tweens.add({
      targets: graphic,
      angle: 48,
      scale: 2.24 * scale,
      alpha: 0,
      duration: 780,
      ease: 'Sine.easeOut',
      onComplete: () => graphic.destroy(),
    });
  }

  private spawnPowerCallout(x: number, y: number, text: string, colorCss: string, holdMs: number = 1120): void {
    const clampedX = Math.max(76, Math.min(this.boardSize - 76, x));
    const clampedY = Math.max(38, y - 26);
    const label = this.add
      .text(0, 0, text, {
        fontSize: `${Math.max(12, Math.min(15, this.cellSize * 0.54))}px`,
        fontFamily: 'Cinzel, Georgia, serif',
        fontStyle: 'bold',
        color: '#fff4ca',
        stroke: '#090d16',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setPadding(10, 6);
    if (this.perfProfile.tier === 'full') {
      label.setShadow(0, 2, '#000000', 5, true, true);
    }
    const accent = Number.parseInt(colorCss.replace('#', ''), 16) || 0xfbbf24;
    const badge = this.add.graphics();
    badge.fillStyle(0x071326, 0.96);
    badge.lineStyle(1.9, accent, 0.98);
    badge.fillRoundedRect(-label.width / 2 - 6, -label.height / 2 - 3, label.width + 12, label.height + 6, 12);
    badge.strokeRoundedRect(-label.width / 2 - 6, -label.height / 2 - 3, label.width + 12, label.height + 6, 12);
    const callout = this.add.container(clampedX, clampedY, [badge, label]).setDepth(12000).setScale(0.62);
    this.effectsLayer.add(callout);

    this.tweens.add({
      targets: callout,
      scale: 1.06,
      duration: 180,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: callout,
          y: clampedY - 34,
          alpha: 0,
          scale: 0.98,
          delay: Math.round(holdMs * 0.34),
          duration: Math.round(holdMs * 0.66),
          ease: 'Cubic.easeIn',
          onComplete: () => callout.destroy(),
        });
      },
    });
  }

  private highlightValidPieces(validIds: string[]): void {
    this.clearHighlights();
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    const seenTargets = new Set<string>();
    const isLite = this.perfProfile.tier === 'mobile_balanced';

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
        visual.glowRing.setVisible(true).setAlpha(1);
        const gid = normalizeGuardianId(visual.styleId);
        const targetHeight = this.getTargetHeightForState(gid, piece.state);
        this.setPieceAnimationState(visual, this.getRestingAnimationState(piece.id), targetHeight);

        this.tweens.add({
          targets: visual.container,
          y: natural.y - 3.5,
          scaleX: natural.scale * 1.04,
          scaleY: natural.scale * 1.04,
          yoyo: true,
          repeat: -1,
          duration: 720,
          ease: 'Sine.easeInOut',
        });

        // Highlight every reachable destination tile on the board cleanly (batched cached Images)
        const targetPixel = this.engine.getMoveTargetPixel(id);
        if (targetPixel) {
          const coordKey = `${Math.round(targetPixel.x)}:${Math.round(targetPixel.y)}`;
          if (!seenTargets.has(coordKey)) {
            seenTargets.add(coordKey);
            const tileHighlight = this.add.image(targetPixel.x, targetPixel.y - 1, 'ludo-hl-tile');
            this.effectsLayer.add(tileHighlight);
            this.reachableMarkers.push(tileHighlight);

            const targetRing = this.add.image(targetPixel.x, targetPixel.y - 1, 'ludo-hl-target');
            this.effectsLayer.add(targetRing);
            this.reachableMarkers.push(targetRing);

            if (!isLite) {
              this.tweens.add({
                targets: [tileHighlight, targetRing],
                alpha: 0.78,
                scaleX: 1.05,
                scaleY: 1.05,
                yoyo: true,
                repeat: -1,
                duration: 760,
                ease: 'Sine.easeInOut',
              });
            }
          }
        }
      }
    });
    // Show temporary numbered choice pills ONLY when 2+ valid pieces are stacked on the same cell
    if (validIds.length > 1) {
      const validPieces = validIds
        .map((id) => allPieces.find((p) => p.id === id))
        .filter((p): p is PieceModel => Boolean(p));
      const spotGroups = new Map<string, PieceModel[]>();
      validPieces.forEach((p) => {
        if (p.state !== PieceState.BOARD && p.state !== PieceState.HOME_PATH) return;
        const key =
          p.state === PieceState.BOARD
            ? `B:${p.boardPosition}`
            : `H:${p.color}:${p.homeProgress}`;
        const list = spotGroups.get(key) || [];
        list.push(p);
        spotGroups.set(key, list);
      });

      const moveBadgesToRaise: Phaser.GameObjects.Container[] = [];
      spotGroups.forEach((group) => {
        if (group.length < 2) return;
        group.sort((a, b) => a.index - b.index);
        const positions = group.map((p) =>
          this.engine.getBoardModel().getPiecePixelPosition(p, allPieces)
        );
        const baseCenterX = positions.reduce((acc, pos) => acc + pos.x, 0) / positions.length;
        const baseAnchorY = Math.min(...positions.map((pos) => pos.y));
        const badgeY = Math.max(16, baseAnchorY - Math.max(48, this.cellSize * 1.04));
        const badgeW = 36;
        const badgeH = 28;
        const badgeGap = 40;
        const accent = 0xfde047;

        group.forEach((p, idx) => {
          const offsetX = (idx - (group.length - 1) / 2) * badgeGap;
          const badgeX = Phaser.Math.Clamp(baseCenterX + offsetX, 24, this.boardSize - 24);
          const badge = this.add.container(badgeX, badgeY);

          const bg = this.add.graphics();
          bg.fillStyle(0x000000, 0.5);
          bg.fillRoundedRect(-badgeW / 2, -badgeH / 2 + 2.5, badgeW, badgeH, badgeH / 2);
          bg.fillStyle(0x071326, 0.95);
          bg.fillRoundedRect(-badgeW / 2, -badgeH / 2, badgeW, badgeH, badgeH / 2);
          bg.lineStyle(2.4, accent, 1);
          bg.strokeRoundedRect(-badgeW / 2, -badgeH / 2, badgeW, badgeH, badgeH / 2);

          const labelText = this.add
            .text(0, 0.5, String(p.index + 1), {
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
              fontSize: '18px',
              fontStyle: 'bold',
              color: '#fef08a',
              stroke: '#020617',
              strokeThickness: 2.5,
            })
            .setOrigin(0.5, 0.5);

          badge.add([bg, labelText]);
          this.piecesLayer.add(badge);
          moveBadgesToRaise.push(badge);
          this.moveChoiceNodes.push(badge);

          this.tweens.add({
            targets: badge,
            y: badgeY - 3,
            yoyo: true,
            repeat: -1,
            duration: 680,
            ease: 'Sine.easeInOut',
          });
        });
      });

      moveBadgesToRaise.forEach((badge) => this.piecesLayer.bringToTop(badge));
    }
  }

  private clearMoveChoiceNodes(): void {
    this.moveChoiceNodes.forEach((node) => {
      this.tweens.killTweensOf(node);
      node.destroy();
    });
    this.moveChoiceNodes = [];
  }

  private stopPositionTween(visual: PieceVisual): void {
    if (visual.positionTween) {
      visual.positionTween.stop();
      visual.positionTween.remove();
      visual.positionTween = undefined;
    }
    visual.tweenTargetX = undefined;
    visual.tweenTargetY = undefined;
    visual.tweenTargetScale = undefined;
  }

  private clearHighlights(excludePieceId?: string): void {
    this.clearReachableMarkers();
    this.clearMoveChoiceNodes();
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    this.pieceVisuals.forEach((visual) => {
      visual.glowRing.setAlpha(0).setVisible(false);
      const isInActiveFatality =
        visual.pieceId === this.activeFatalityAttackerId ||
        visual.pieceId === this.activeFatalityVictimId ||
        this.activeFatalityJubileeIds.includes(visual.pieceId);
      if (visual.isMoving || isInActiveFatality || visual.pieceId === excludePieceId) return;
      this.stopPositionTween(visual);
      this.tweens.killTweensOf(visual.container);
      visual.container.setAlpha(1).setVisible(true);
      visual.container.setPosition(visual.restX, visual.restY);
      visual.container.setScale(visual.restScale);
      const piece = allPieces.find((p) => p.id === visual.pieceId);
      const gid = normalizeGuardianId(visual.styleId);
      const targetHeight = this.getTargetHeightForState(gid, piece?.state ?? PieceState.BOARD);
      this.setPieceAnimationState(visual, this.getRestingAnimationState(visual.pieceId), targetHeight);
    });
  }

  private clearPowerTargetNodes(): void {
    this.powerTargetNodes.forEach((node) => {
      this.tweens.killTweensOf(node);
      node.destroy();
    });
    this.powerTargetNodes = [];
    this.powerTargetBadgeHits = [];
  }

  /**
   * Highlights eligible target pieces directly on the Phaser board with pulsing halos
   * and numbered floating tooltip pills directly above each piece (never on the cell ahead,
   * avoiding collisions with home-lane numbers, runes, and other pieces).
   */
  public setPowerTargetMode(
    mode: {
      powerId: PowerId;
      targetPieceIds: string[];
      targetLabels?: Record<string, string>;
      onSelect: (pieceId: string) => void;
    } | null
  ): void {
    this.clearPowerTargetNodes();
    this.powerTargetMode = mode;

    const state = this.engine.getState();
    const allPieces = state.players.flatMap((p) => p.pieces);

    if (!mode || mode.targetPieceIds.length === 0) {
      this.powerTargetMode = null;
      this.clearHighlights();
      const active = this.engine.getActivePlayer();
      if (active?.type === 'HUMAN' && state.phase === 'SELECTING_PIECE' && state.validPieceIds.length > 0) {
        this.highlightValidPieces(state.validPieceIds);
      }
      return;
    }

    // Clear normal move highlights while selecting a power target
    this.clearReachableMarkers();
    const accent =
      mode.powerId === 'MIST_SHIELD'
        ? 0x38bdf8
        : mode.powerId === 'WALL'
          ? 0xc4b5fd
          : 0xfb7185;
    const isShield = mode.powerId === 'MIST_SHIELD';
    const isWall = mode.powerId === 'WALL';
    const targetSet = new Set(mode.targetPieceIds);

    const pendingBadges: Array<{
      pieceId: string;
      label: string;
      anchorX: number;
      anchorY: number;
    }> = [];

    this.pieceVisuals.forEach((visual) => {
      visual.glowRing.setAlpha(0).setVisible(false);
      if (visual.isMoving) return;
      this.stopPositionTween(visual);
      this.tweens.killTweensOf(visual.container);
      visual.container.setPosition(visual.restX, visual.restY);
      visual.container.setScale(visual.restScale);

      if (!targetSet.has(visual.pieceId)) {
        visual.container.setAlpha(0.36);
        return;
      }

      visual.container.setAlpha(1);
      this.piecesLayer.bringToTop(visual.container);

      const piece = allPieces.find((p) => p.id === visual.pieceId);
      const natural = piece ? this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces) : null;
      const cx = natural ? natural.x : visual.restX;
      const cy = natural ? natural.y : visual.restY;
      const ringRadius = Math.max(19, this.cellSize * 0.56);

      // Pulsing ground target halo directly under the piece
      const halo = this.add.graphics();
      halo.lineStyle(5, accent, 0.3);
      halo.strokeCircle(0, 0, ringRadius + 4);
      halo.fillStyle(accent, 0.16);
      halo.fillCircle(0, 0, ringRadius + 1);
      halo.lineStyle(2.6, 0xffffff, 0.92);
      halo.strokeCircle(0, 0, ringRadius - 0.5);
      halo.lineStyle(2, accent, 1);
      halo.strokeCircle(0, 0, ringRadius + 2.5);
      halo.setPosition(cx, cy + 2);
      this.effectsLayer.add(halo);
      this.powerTargetNodes.push(halo);

      this.tweens.add({
        targets: halo,
        scaleX: 1.15,
        scaleY: 1.15,
        alpha: 0.72,
        yoyo: true,
        repeat: -1,
        duration: 560,
        ease: 'Sine.easeInOut',
      });

      this.tweens.add({
        targets: visual.container,
        y: cy - 3.5,
        scaleX: visual.restScale * 1.07,
        scaleY: visual.restScale * 1.07,
        yoyo: true,
        repeat: -1,
        duration: 560,
        ease: 'Sine.easeInOut',
      });

      // Show numbered tooltip pill only when choosing between 2+ eligible targets
      if (mode.targetPieceIds.length > 1) {
        const fallbackLabel = piece
          ? String(piece.index + 1)
          : String(mode.targetPieceIds.indexOf(visual.pieceId) + 1);
        pendingBadges.push({
          pieceId: visual.pieceId,
          label: mode.targetLabels?.[visual.pieceId] || fallbackLabel,
          anchorX: cx,
          anchorY: cy,
        });
      }
    });

    // Fan overlapping tooltips horizontally so stacked targets never cover each other
    const badgeW = 58;
    const badgeH = 34;
    const badgeGap = 62;
    const groups: Array<typeof pendingBadges> = [];
    for (const item of pendingBadges) {
      const existing = groups.find(
        (g) => Math.abs(g[0].anchorX - item.anchorX) < 42 && Math.abs(g[0].anchorY - item.anchorY) < 40
      );
      if (existing) {
        existing.push(item);
      } else {
        groups.push([item]);
      }
    }

    const badgesToRaise: Phaser.GameObjects.Container[] = [];
    for (const group of groups) {
      group.sort((a, b) => Number(a.label) - Number(b.label));
      const spread = group.length > 1;
      const baseCenterX = group.reduce((acc, g) => acc + g.anchorX, 0) / group.length;
      const baseAnchorY = Math.min(...group.map((g) => g.anchorY));
      const badgeY = Math.max(16, baseAnchorY - Math.max(52, this.cellSize * 1.12));

      group.forEach((item, idx) => {
        const offsetX = spread ? (idx - (group.length - 1) / 2) * badgeGap : 0;
        const badgeX = Phaser.Math.Clamp(baseCenterX + offsetX, 34, this.boardSize - 34);
        const badge = this.add.container(badgeX, badgeY);

        const bg = this.add.graphics();
        // Soft shadow underneath tooltip pill so it separates cleanly off light cells
        bg.fillStyle(0x000000, 0.52);
        bg.fillRoundedRect(-badgeW / 2, -badgeH / 2 + 3, badgeW, badgeH, badgeH / 2);
        if (!spread) {
          bg.fillTriangle(-7, badgeH / 2 - 1, 7, badgeH / 2 - 1, 0, badgeH / 2 + 9);
        }
        // Dark navy tooltip pill with bright accent border
        bg.fillStyle(0x061224, 0.96);
        bg.fillRoundedRect(-badgeW / 2, -badgeH / 2, badgeW, badgeH, badgeH / 2);
        if (!spread) {
          bg.fillStyle(accent, 1);
          bg.fillTriangle(-7, badgeH / 2 - 1, 7, badgeH / 2 - 1, 0, badgeH / 2 + 8);
          bg.fillStyle(0x061224, 0.96);
          bg.fillTriangle(-4.5, badgeH / 2 - 2.5, 4.5, badgeH / 2 - 2.5, 0, badgeH / 2 + 4.5);
        }
        bg.lineStyle(2.6, accent, 1);
        bg.strokeRoundedRect(-badgeW / 2, -badgeH / 2, badgeW, badgeH, badgeH / 2);

        const icon = this.add.graphics();
        icon.setPosition(-12, 0);
        if (isShield) {
          icon.fillStyle(accent, 0.98);
          icon.beginPath();
          icon.moveTo(0, -8.5);
          icon.lineTo(7.5, -4.5);
          icon.lineTo(6.8, 2.8);
          icon.lineTo(0, 8.8);
          icon.lineTo(-6.8, 2.8);
          icon.lineTo(-7.5, -4.5);
          icon.closePath();
          icon.fillPath();
          icon.lineStyle(1.3, 0xffffff, 0.92);
          icon.strokePath();
        } else if (isWall) {
          icon.fillStyle(accent, 0.98);
          icon.fillRoundedRect(-7.2, -7.2, 5.6, 14.4, 1.5);
          icon.fillRoundedRect(1.6, -7.2, 5.6, 14.4, 1.5);
        } else {
          icon.lineStyle(2.5, accent, 1);
          icon.beginPath();
          icon.moveTo(-6.8, -3.5);
          icon.lineTo(6.8, -3.5);
          icon.moveTo(3, -7);
          icon.lineTo(6.8, -3.5);
          icon.lineTo(3, 0);
          icon.moveTo(6.8, 3.5);
          icon.lineTo(-6.8, 3.5);
          icon.moveTo(-3, 0);
          icon.lineTo(-6.8, 3.5);
          icon.lineTo(-3, 7);
          icon.strokePath();
        }

        const labelText = this.add
          .text(11, 0.5, item.label, {
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#f8fafc',
            stroke: '#020617',
            strokeThickness: 3,
          })
          .setOrigin(0.5, 0.5);

        badge.add([bg, icon, labelText]);
        this.piecesLayer.add(badge);
        badgesToRaise.push(badge);
        this.powerTargetNodes.push(badge);
        this.powerTargetBadgeHits.push({ pieceId: item.pieceId, x: badgeX, y: badgeY });

        this.tweens.add({
          targets: badge,
          y: badgeY - 4,
          yoyo: true,
          repeat: -1,
          duration: 560,
          ease: 'Sine.easeInOut',
        });
      });
    }

    badgesToRaise.forEach((badge) => this.piecesLayer.bringToTop(badge));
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

  private spawnStepDust(x: number, y: number, colorHex: number, isHeavy: boolean = false, speed: number = 1): void {
    const count = isHeavy ? this.perfProfile.stepDustHeavyCount : this.perfProfile.stepDustCount;
    for (let i = 0; i < count; i++) {
      const spreadX = (Math.random() - 0.5) * (isHeavy ? 28 : 18);
      const puff = this.add
        .image(x + spreadX, y + 4, 'ludo-fx-spark')
        .setTint(i % 2 === 0 ? 0xf8fafc : colorHex)
        .setScale(isHeavy ? 0.58 : 0.42)
        .setAlpha(isHeavy ? 0.68 : 0.48);
      this.effectsLayer.add(puff);
      this.tweens.add({
        targets: puff,
        x: puff.x + spreadX * 1.4,
        y: puff.y - Phaser.Math.Between(5, isHeavy ? 18 : 12),
        scale: 0.14,
        alpha: 0,
        duration: Math.max(120, Math.round((isHeavy ? 320 : 240) / speed)),
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private spawnSafeSanctuaryEffect(x: number, y: number): void {
    const outer = this.add.image(x, y, 'ludo-fx-ring').setTint(0xfacc15).setScale(0.5).setAlpha(0.95);
    this.effectsLayer.add(outer);

    const inner = this.add.image(x, y, 'ludo-fx-ring').setTint(0xe0f2fe).setScale(0.3).setAlpha(0.95);
    this.effectsLayer.add(inner);

    this.tweens.add({
      targets: outer,
      scale: 2.2,
      alpha: 0,
      duration: 480,
      ease: 'Cubic.easeOut',
      onComplete: () => outer.destroy(),
    });

    this.tweens.add({
      targets: inner,
      scale: 1.5,
      alpha: 0,
      duration: 360,
      ease: 'Quad.easeOut',
      onComplete: () => inner.destroy(),
    });

    const label = this.add
      .text(x, y - 22, t('boardSafeCallout'), {
        fontSize: '12px',
        fontFamily: 'Cinzel, Georgia, serif',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#090d16',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    this.effectsLayer.add(label);

    this.tweens.add({
      targets: label,
      y: y - 48,
      alpha: 0,
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 720,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  /**
   * True asynchronous cell-by-cell parabolic hop movement with dynamic facing,
   * split easeOutQuad/easeInQuad vertical arc, ground shadow scaling, dust puffs, and squash & stretch.
   */
  private async moveStepByStep(
    pieceId: string,
    steps: Array<{ x: number; y: number }>,
    isFinish: boolean,
    isBaseExit: boolean = false,
    landedOnSafeTile: boolean = false,
    syncPositionsBeforeMove: boolean = true,
    targetBoardCell?: number
  ): Promise<void> {
    const visual = this.pieceVisuals.get(pieceId);
    if (!visual || steps.length === 0) {
      this.updateAllPiecePositions();
      return;
    }

    const token = ++visual.activeMoveToken;
    visual.isMoving = true;
    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();
    const speed = this.engine.getEffectiveSpeedMultiplier();
    const pal = this.getSeatPalette(visual.color);
    const gid = normalizeGuardianId(visual.styleId);
    const manifest = GUARDIANS_MANIFEST[gid];
    const loco = GUARDIAN_LOCOMOTION[gid];
    const moveHeight = this.getTargetHeightForState(gid, PieceState.BOARD);

    // Sync any non-moving pieces (e.g., victim staged by debugForceKill) without interrupting active motion
    if (syncPositionsBeforeMove) this.updateAllPiecePositions();

    this.stopPositionTween(visual);
    this.stopLivingIdleAnimation(visual);
    this.tweens.killTweensOf(visual.container);
    this.tweens.killTweensOf(visual.pawnBody);
    this.tweens.killTweensOf(visual.shadow);

    this.reparentToLayer(visual.container, this.piecesLayer);
    visual.container.setAlpha(1).setVisible(true);
    const startScale = visual.container.scaleX;
    const activeScale = Math.max(visual.restScale, 1.0);
    visual.teamBase.setVisible(true).setAlpha(0.92);

    const isStomp = loco.mode === 'stomp';
    const isSlither = loco.mode === 'slither';
    const isGlide = loco.mode === 'glide';
    const isHover = loco.mode === 'hover';
    const isLevitate = loco.mode === 'levitate';

    if (isStomp) {
      // Lock the Oni walk strip to cell steps so every stride plants cleanly on each tile
      visual.pawnSprite.anims.stop();
      visual.pawnSprite.setTexture(getAtlasTextureKey(gid), 'moveTile_0');
      this.applyNormalizedSpriteSize(visual, 'moveTile', moveHeight);
      visual.activeAnimState = 'moveTile';
      visual.activeTargetHeight = moveHeight;
    } else {
      // Keep full moveTile strip active continuously throughout the path
      this.setPieceAnimationState(visual, 'moveTile', moveHeight, false, {
        loopOverride: -1,
        // Keep each Guardian's authored movement cadence across cells rather than squeezing into one hop
        durationOverrideMs: Math.max(240, Math.round(manifest.animations.moveTile.durationMs / speed)),
      });
    }
    const moveDuration = Math.max(1, steps.length) * getStepHopDurationMs(isBaseExit, speed);
    const moveCycleDuration = Math.max(240, Math.round(manifest.animations.moveTile.durationMs / speed));
    const trailCadenceSlither = Math.max(95, Math.round(150 / speed));
    const trailCadenceGlide = Math.max(115, Math.round(180 / speed));
    const startX = visual.container.x;
    const startY = visual.container.y;
    let crossedStepCount = 0;
    let facingSegment = -1;
    let lastTrailAt = -Infinity;

    const isHumanMover =
      this.engine.getState().players.find((p) => p.pieces.some((pc) => pc.id === pieceId))?.type === 'HUMAN';

    if (isBaseExit) {
      this.spawnEntryBurst(startX, startY, pal.accentHex, false);
      if (isHumanMover) haptic.light();
    }
    // One movement cue for 2+ cell runs; 1-step hops let pieceLand/safeTile speak cleanly without overlap.
    if (steps.length > 1) {
      audio.playSfx((manifest.animations.moveTile.sfxKey as SoundEffect) || 'pieceMove');
    }

    const onCellCrossed = (index: number) => {
      const target = steps[index];
      const isLastStep = index === steps.length - 1;
      if (loco.mode === 'stomp' || (isLastStep && !isSlither && !isLevitate)) {
        this.spawnStepDust(target.x, target.y, pal.accentHex, isBaseExit || isFinish, speed);
      }
      if (isBaseExit) this.spawnEntryBurst(target.x, target.y, pal.accentHex, false);
      if (isLastStep) {
        if (!isFinish) {
          if (landedOnSafeTile && !isBaseExit) {
            audio.playSfx('safeTile');
            this.spawnSafeSanctuaryEffect(target.x, target.y);
          } else {
            audio.playSfx('pieceLand');
          }
        }
      }
    };

    await new Promise<void>((resolve) => {
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: moveDuration,
        // Ease non-stomp moves continuously; Oni stomp walks at a uniform step-by-step cadence.
        ease: isStomp ? 'Linear' : 'Sine.easeInOut',
        onUpdate: (tween) => {
          if (token !== visual.activeMoveToken || !visual.container.scene) return;
          if (pieceId === this.activeFatalityAttackerId || pieceId === this.activeFatalityVictimId) return;

          const progress = Phaser.Math.Clamp(tween.getValue() ?? 0, 0, 1);
          const routePosition = progress * steps.length;
          const segment = Math.min(steps.length - 1, Math.floor(routePosition));
          const segmentProgress = progress >= 1 ? 1 : routePosition - segment;
          const segmentStart = segment === 0 ? { x: startX, y: startY } : steps[segment - 1];
          const target = steps[segment];

          if (segment !== facingSegment) {
            this.updateFacing(visual, segmentStart.x, target.x);
            facingSegment = segment;
          }

          const stepSample = isStomp
            ? sampleOniWalkStep(segment, segmentProgress, segment === steps.length - 1)
            : null;
          const interpT = stepSample ? stepSample.easedProgress : segmentProgress;
          const curX = Phaser.Math.Linear(segmentStart.x, target.x, interpT);
          const curY = Phaser.Math.Linear(segmentStart.y, target.y, interpT);
          const scaleRamp = Math.min(1, progress * 3.2);
          const curScale = Phaser.Math.Linear(startScale, activeScale, scaleRamp);
          visual.container.setPosition(curX, curY);
          visual.container.setScale(curScale);

          // Lock animation waveform to simulation progress so frame hitches or pause/resume never jump phase.
          const simElapsed = progress * moveDuration;
          const phase = (simElapsed / moveCycleDuration) * Math.PI * 2;
          const wave = Math.sin(phase);
          const arc = Math.sin(Math.PI * progress);
          if (isSlither) {
            // Grounded undulation continues across the full route; there is no hop at cell centers.
            const stretch = Math.abs(Math.cos(phase)) * 0.035;
            visual.pawnBody.x = 0;
            visual.pawnBody.y = 0;
            visual.pawnBody.angle = wave * 4.2;
            visual.pawnBody.setScale(1 + stretch, 1 - stretch * 0.55);
            visual.shadow.setScale(1.06 + stretch * 0.5, 1.0);
            visual.shadow.setAlpha(0.56);

            if (simElapsed - lastTrailAt >= trailCadenceSlither) {
              lastTrailAt = simElapsed;
              const trail = this.add.image(curX, curY + 7, 'ludo-fx-spark').setTint(loco.trailColor).setScale(0.7).setAlpha(0.45);
              this.effectsLayer.add(trail);
              this.tweens.add({
                targets: trail,
                alpha: 0,
                scale: 0.18,
                duration: Math.max(120, Math.round(280 / speed)),
                onComplete: () => trail.destroy(),
              });
            }
          } else if (isGlide) {
            // The Leviathan rises and settles once over the move, gliding continuously between cells.
            const lift = isBaseExit ? loco.baseExitApex : loco.hopApex;
            visual.pawnBody.x = 0;
            visual.pawnBody.y = lift * arc + wave * 1.4;
            visual.pawnBody.angle = wave * 2.4;
            visual.pawnBody.setScale(1 + Math.abs(wave) * 0.018, 1 - Math.abs(wave) * 0.012);
            visual.shadow.setScale(1.06, 0.96);
            visual.shadow.setAlpha(0.5);

            if (simElapsed - lastTrailAt >= trailCadenceGlide) {
              lastTrailAt = simElapsed;
              const ripple = this.add.image(curX, curY + 6, 'ludo-fx-ring').setTint(0xbae6fd).setScale(0.38).setAlpha(0.7);
              this.effectsLayer.add(ripple);
              this.tweens.add({
                targets: ripple,
                scale: 0.85,
                alpha: 0,
                duration: Math.max(130, Math.round(320 / speed)),
                onComplete: () => ripple.destroy(),
              });
            }
          } else if (isLevitate) {
            // The Golem holds a stable floating height and gentle core pulse for the whole route.
            const entryLift = isBaseExit ? (loco.baseExitApex - loco.hopApex) * arc : 0;
            const bob = Math.sin(phase * 0.7) * loco.wiggleAmp;
            visual.pawnBody.x = 0;
            visual.pawnBody.y = loco.hopApex + entryLift + bob;
            visual.pawnBody.angle = Math.sin(phase * 0.65) * 1.1;
            visual.pawnBody.setScale(1 + wave * 0.016, 1 - wave * 0.016);
            visual.shadow.setScale(0.9, 0.84);
            visual.shadow.setAlpha(0.36);
          } else if (isHover) {
            // Scarab wings hold altitude; a small base-exit arc is followed by steady hover.
            const entryLift = isBaseExit ? (loco.baseExitApex - loco.hopApex) * arc : 0;
            visual.pawnBody.x = 0;
            visual.pawnBody.y = loco.hopApex + entryLift + wave * loco.wiggleAmp;
            visual.pawnBody.angle = wave * 3.2;
            visual.pawnBody.setScale(1 + Math.abs(wave) * 0.018, 1 - Math.abs(wave) * 0.014);
            visual.shadow.setScale(0.96, 0.88);
            visual.shadow.setAlpha(0.42);
          } else if (loco.mode === 'swoop') {
            // Phoenix performs one continuous flight arc and one final approach instead of hopping each tile.
            visual.pawnBody.x = 0;
            visual.pawnBody.y = isBaseExit
              ? loco.baseExitApex * arc
              : loco.hopApex * (0.45 + 0.55 * arc);
            visual.pawnBody.angle = progress > 0.76 ? (progress - 0.76) * 24 : 0;
            visual.pawnBody.setScale(1 + Math.abs(wave) * 0.025, 1 - Math.abs(wave) * 0.018);
            visual.shadow.setScale(1 - 0.24 * arc, 1 - 0.24 * arc);
            visual.shadow.setAlpha(0.5 - 0.18 * arc);
          } else if (stepSample) {
            // Oni walks genuinely step by step: locked frame stride, grounded weight, and alternating roll.
            if (visual.pawnSprite.frame?.name !== stepSample.frameName) {
              visual.pawnSprite.setFrame(stepSample.frameName);
            }
            visual.pawnBody.x = 0;
            visual.pawnBody.y = stepSample.liftY;
            visual.pawnBody.angle = stepSample.rollDeg;
            visual.pawnBody.setScale(stepSample.squashX, stepSample.squashY);
            visual.shadow.setScale(1.06 + (stepSample.squashX - 1) * 0.6, 1.0);
            visual.shadow.setAlpha(0.58);
          } else {
            const footfall = Math.max(0, Math.sin(phase * 1.6));
            visual.pawnBody.x = 0;
            visual.pawnBody.y = -2.4 * footfall;
            visual.pawnBody.angle = wave * 1.2;
            visual.pawnBody.setScale(1 + footfall * 0.018, 1 - footfall * 0.035);
            visual.shadow.setScale(1.05, 1.0);
            visual.shadow.setAlpha(0.56);
          }

          const completedSteps = Math.min(steps.length, Math.floor(progress * steps.length + 1e-7));
          while (crossedStepCount < completedSteps) {
            onCellCrossed(crossedStepCount++);
          }
        },
        onComplete: () => {
          if (visual.container.scene) {
            visual.restX = steps[steps.length - 1].x;
            visual.restY = steps[steps.length - 1].y;
          }
          if (
            token !== visual.activeMoveToken ||
            !visual.container.scene ||
            pieceId === this.activeFatalityAttackerId ||
            pieceId === this.activeFatalityVictimId
          ) {
            resolve();
            return;
          }
          visual.container.setPosition(steps[steps.length - 1].x, steps[steps.length - 1].y);
          visual.container.setScale(activeScale);
          while (crossedStepCount < steps.length) onCellCrossed(crossedStepCount++);
          visual.pawnBody.x = 0;
          visual.pawnBody.y = isLevitate ? loco.hopApex : 0;
          visual.pawnBody.angle = 0;
          visual.pawnBody.setScale(1, 1);
          visual.shadow.setScale(1.06, 1.06);
          visual.shadow.setAlpha(0.56);
          resolve();
        },
      });
    });

    if (token !== visual.activeMoveToken || !visual.container.scene) {
      visual.isMoving = false;
      return;
    }
    if (pieceId === this.activeFatalityAttackerId || pieceId === this.activeFatalityVictimId) {
      visual.isMoving = false;
      return;
    }

    visual.isMoving = false;

    if (isFinish) {
      this.playCenterVictoryCeremony(visual, speed);
      return;
    }

    const expectsTerrainChain =
      targetBoardCell !== undefined && this.engine.hasPendingMovementTerrainAt(targetBoardCell);

    if (expectsTerrainChain) {
      // Hold stride briefly so chained BOOST/TRAP/PORTAL motion triggers without an idle flicker;
      // fall back cleanly to resting pose if a capture or shield prevented chained movement.
      const settleGraceMs = getPostMoveSettleMs(speed) + 80;
      this.time.delayedCall(settleGraceMs, () => {
        if (
          token !== visual.activeMoveToken ||
          visual.isMoving ||
          !visual.container.scene ||
          pieceId === this.activeFatalityAttackerId ||
          pieceId === this.activeFatalityVictimId
        ) {
          return;
        }
        this.setPieceAnimationState(
          visual,
          this.getRestingAnimationState(pieceId),
          this.getTargetHeightForState(gid, PieceState.BOARD),
          false
        );
        this.updateAllPiecePositions();
      });
      return;
    }

    this.setPieceAnimationState(
      visual,
      this.getRestingAnimationState(pieceId),
      this.getTargetHeightForState(gid, PieceState.BOARD),
      false
    );
    this.updateAllPiecePositions();
  }

  /**
   * Celebrates a Guardian entering the Center Throne with pulse ring, 1.12x zoom, 1.3x spotlight scale,
   * complete victoryCenter animation strip, and golden/elemental particle rain.
   */
  private playCenterVictoryCeremony(visual: PieceVisual, speed: number): void {
    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();
    const seatPal = this.getSeatPalette(visual.color);
    const gid = normalizeGuardianId(visual.styleId);
    const manifest = GUARDIANS_MANIFEST[gid];
    const cx = this.boardSize / 2;
    const cy = this.boardSize / 2;
    const centerTargetH = this.getTargetHeightForState(gid, PieceState.FINISHED);

    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    const finishedModel = allPieces.find((p) => p.id === visual.pieceId);
    const finalSlot = finishedModel
      ? this.engine.getBoardModel().getPiecePixelPosition(finishedModel, allPieces)
      : { x: cx, y: cy + 49, scale: 0.72 };

    const isHumanFinisher =
      this.engine.getState().players.find((p) => p.pieces.some((pc) => pc.id === visual.pieceId))?.type === 'HUMAN';
    audio.playSfx((manifest.animations.victoryCenter.sfxKey as SoundEffect) || 'victory');
    if (isHumanFinisher) haptic.success();

    this.reparentToLayer(visual.container, this.piecesLayer);
    visual.teamBase.setAlpha(0).setVisible(false);

    // Expanding luminous golden & guardian-tinted Throne shockwave rings
    [0xfde047, seatPal.accentHex, 0xffffff].forEach((colHex, idx) => {
      const pulse = this.add.circle(cx, cy, 18 + idx * 6, colHex, 0.2 - idx * 0.04);
      pulse.setStrokeStyle(4 - idx * 0.9, colHex, 0.95);
      this.effectsLayer.add(pulse);
      this.tweens.add({
        targets: pulse,
        radius: 96 + idx * 18,
        alpha: 0,
        duration: Math.round((620 + idx * 120) / speed),
        delay: idx * 65,
        ease: 'Cubic.easeOut',
        onComplete: () => pulse.destroy(),
      });
    });

    // Brief radiant vertical pillar behind the crowning champion
    const pillar = this.add.rectangle(cx, cy - 28, 34, 96, seatPal.accentHex, 0.42);
    this.effectsLayer.add(pillar);
    this.tweens.add({
      targets: pillar,
      scaleX: 0.15,
      scaleY: 1.45,
      alpha: 0,
      duration: Math.round(620 / speed),
      ease: 'Cubic.easeOut',
      onComplete: () => pillar.destroy(),
    });

    // Crown dais celebratory pulse
    if (this.centerCrownGroup) {
      this.tweens.add({
        targets: this.centerCrownGroup,
        scaleX: 1.24,
        scaleY: 1.24,
        duration: Math.round(210 / speed),
        yoyo: true,
        ease: 'Back.easeOut',
      });
    }
    if (this.centerSanctumPulse) {
      this.tweens.add({
        targets: this.centerSanctumPulse,
        scale: 1.48,
        alpha: 0.56,
        duration: Math.round(260 / speed),
        yoyo: true,
        ease: 'Cubic.easeOut',
      });
    }

    // Brief triumphant camera zoom (1.10x) if no Fatality is overriding camera
    const cam = this.cameras.main;
    const canZoom = cam && !this.activeFatalityAttackerId && !this.engine.isInputBlocked();
    if (canZoom) {
      cam.pan(cx, cy, Math.round(220 / speed), 'Cubic.easeOut', true);
      cam.zoomTo(this.baseCameraZoom * 1.1, Math.round(240 / speed), 'Cubic.easeOut', true);
    }

    // Play complete victoryCenter strip at spotlight scale above the crown
    const victoryDurationMs = Math.max(900, Math.round(manifest.animations.victoryCenter.durationMs / speed));
    this.setPieceAnimationState(visual, 'victoryCenter', centerTargetH, true, {
      loopOverride: 0,
      durationOverrideMs: victoryDurationMs,
    });

    this.tweens.add({
      targets: visual.container,
      x: cx,
      y: cy - 12,
      scaleX: 1.22,
      scaleY: 1.22,
      duration: Math.round(260 / speed),
      ease: 'Back.easeOut',
    });

    this.spawnEntryBurst(cx, cy, seatPal.accentHex, true);
    this.spawnVictoryConfetti(cx, cy);

    // Fine golden stardust shimmer descending over the sanctuary
    for (let i = 0; i < 16; i++) {
      const drop = this.add.circle(
        cx + Phaser.Math.Between(-74, 74),
        cy - Phaser.Math.Between(76, 128),
        Phaser.Math.Between(2, 4.5),
        i % 3 === 0 ? 0xfde047 : i % 3 === 1 ? seatPal.accentHex : 0xffffff,
        0.92
      );
      this.effectsLayer.add(drop);
      this.tweens.add({
        targets: drop,
        y: cy + Phaser.Math.Between(24, 68),
        alpha: 0,
        scale: 0.25,
        duration: Math.round(Phaser.Math.Between(580, 920) / speed),
        delay: i * 32,
        ease: 'Quad.easeIn',
        onComplete: () => drop.destroy(),
      });
    }

    if (this.victoryCeremonyTimer) {
      this.victoryCeremonyTimer.remove(false);
    }
    this.victoryCeremonyTimer = this.time.delayedCall(
      Math.round(Math.min(1150, victoryDurationMs * 0.82)),
      () => {
        if (!this.activeFatalityAttackerId && this.cameras.main) {
          this.cameras.main.pan(this.boardSize / 2, this.boardSize / 2 - BoardScene.TOP_PIECE_HEADROOM / 2, 240, 'Cubic.easeOut', true);
          this.cameras.main.zoomTo(this.baseCameraZoom, 260, 'Cubic.easeOut', true);
        }
        if (visual.container.scene && visual.pieceId !== this.activeFatalityAttackerId) {
          // Graceful glide into the champion's exact assigned alcove pedestal
          this.tweens.add({
            targets: visual.container,
            x: finalSlot.x,
            y: finalSlot.y,
            scaleX: finalSlot.scale,
            scaleY: finalSlot.scale,
            duration: Math.round(320 / speed),
            ease: 'Cubic.easeOut',
            onComplete: () => {
              if (!visual.container.scene) return;
              const settleRing = this.add.circle(finalSlot.x, finalSlot.y + 4, 8, seatPal.accentHex, 0.25);
              settleRing.setStrokeStyle(2.2, 0xfde68a, 0.9);
              this.effectsLayer.add(settleRing);
              this.tweens.add({
                targets: settleRing,
                radius: 26,
                alpha: 0,
                duration: 380,
                ease: 'Cubic.easeOut',
                onComplete: () => settleRing.destroy(),
              });
              this.setPieceAnimationState(visual, 'victoryCenter', centerTargetH, true);
              this.updateAllPiecePositions();
            },
          });
        }
      }
    );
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

      // Never yank or teleport a piece that is currently animating step-by-step
      if (visual.isMoving) return;

      const isInActiveFatality =
        piece.id === this.activeFatalityAttackerId ||
        piece.id === this.activeFatalityVictimId ||
        this.activeFatalityJubileeIds.includes(piece.id);
      if (isInActiveFatality) return;

      const targetPos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
      visual.restX = targetPos.x;
      visual.restY = targetPos.y;
      visual.restScale = targetPos.scale;
      this.syncPieceHitArea(visual.container, targetPos.scale);
      // Guarantee resting pieces are never left ghost-faded or hidden after an interrupted tween
      if (visual.container.alpha < 0.99 || !visual.container.visible) {
        visual.container.setAlpha(1).setVisible(true);
      }

      const needsPosTween =
        Math.abs(visual.container.x - targetPos.x) > 0.4 ||
        Math.abs(visual.container.y - targetPos.y) > 0.4 ||
        Math.abs(visual.container.scaleX - targetPos.scale) > 0.005;

      if (needsPosTween) {
        const alreadyHeadingThere =
          Boolean(visual.positionTween?.isPlaying()) &&
          visual.tweenTargetX !== undefined &&
          visual.tweenTargetY !== undefined &&
          visual.tweenTargetScale !== undefined &&
          Math.abs(visual.tweenTargetX - targetPos.x) < 0.4 &&
          Math.abs(visual.tweenTargetY - targetPos.y) < 0.4 &&
          Math.abs(visual.tweenTargetScale - targetPos.scale) < 0.005;

        if (!alreadyHeadingThere) {
          this.stopPositionTween(visual);
          visual.tweenTargetX = targetPos.x;
          visual.tweenTargetY = targetPos.y;
          visual.tweenTargetScale = targetPos.scale;
          visual.positionTween = this.tweens.add({
            targets: visual.container,
            x: targetPos.x,
            y: targetPos.y,
            scaleX: targetPos.scale,
            scaleY: targetPos.scale,
            duration: getPieceSettleTweenMs(this.engine.getEffectiveSpeedMultiplier()),
            ease: 'Cubic.easeOut',
            onComplete: () => {
              visual.positionTween = undefined;
              visual.tweenTargetX = undefined;
              visual.tweenTargetY = undefined;
              visual.tweenTargetScale = undefined;
            },
          });
        }
      } else {
        this.stopPositionTween(visual);
      }

      const gid = normalizeGuardianId(visual.styleId);
      const metrics = GUARDIAN_SPRITE_METRICS[gid];
      // Always align resting pieces to face forward along their actual path direction!
      const forwardDx = getForwardDirectionDx(piece);
      if (forwardDx !== null && Math.abs(forwardDx) > 0) {
        visual.facingFlipX = resolveFlipXForTarget(
          metrics.defaultFacing,
          0,
          forwardDx,
          visual.facingFlipX,
          0.1
        );
        visual.pawnSprite.setFlipX(visual.facingFlipX);
      }

      const restingState: AnimationState =
        piece.state === PieceState.BASE
          ? 'offArena'
          : piece.state === PieceState.FINISHED
            ? 'victoryCenter'
            : 'idle';
      const targetHeight = this.getTargetHeightForState(gid, piece.state);
      this.setPieceAnimationState(visual, restingState, targetHeight);

      if (piece.state === PieceState.BOARD && piece.boardPosition >= 0) {
        const group = cellGroups.get(piece.boardPosition) || [];
        const isFirstInGroup = group[0]?.id === piece.id;

        if (group.length > 1 && isFirstInGroup && visual.badge && visual.badgeText) {
          // Render distinct color-coded pips for every Guardian in the stack (2..4)
          visual.badgeText.setText('');
          if (visual.badgePips) {
            visual.badgePips.clear();
            const count = Math.min(4, group.length);
            const spacing = count >= 4 ? 9 : 10;
            const startX = -((count - 1) * spacing) / 2;
            group.slice(0, 4).forEach((member, idx) => {
              const memberPal = this.getSeatPalette(member.color);
              const px = startX + idx * spacing;
              visual.badgePips!.fillStyle(memberPal.accentHex, 1);
              visual.badgePips!.fillCircle(px, 0, 3.8);
              visual.badgePips!.lineStyle(1.1, 0x020617, 0.95);
              visual.badgePips!.strokeCircle(px, 0, 3.8);
            });
          } else {
            visual.badgeText.setText(`x${group.length}`);
          }
          // Keep badge crisp and cell-bounded regardless of scaled piece cluster or viewport
          const invScale = 1 / Math.max(0.42, targetPos.scale);
          const cellOrigin = this.engine.getBoardModel().gridToPixel(
            MAIN_PATH_GRID_COORDS[piece.boardPosition].gridX,
            MAIN_PATH_GRID_COORDS[piece.boardPosition].gridY
          );
          const badgeOffsetX = 0;
          const badgeOffsetY = -Math.max(17, this.cellSize * 0.56);
          visual.badge.setScale(invScale);
          visual.badge.setPosition(
            (badgeOffsetX - (targetPos.x - cellOrigin.x)) * invScale,
            (badgeOffsetY - (targetPos.y - cellOrigin.y)) * invScale
          );
          visual.badge.setVisible(true).setAlpha(1);
          this.piecesLayer.bringToTop(visual.container);
        } else if (visual.badge) {
          visual.badge.setAlpha(0).setVisible(false);
        }

        const isSafe = SAFE_CELL_INDICES.includes(piece.boardPosition);
        if (visual.shieldGraphic) {
          const showSafeShield = isSafe && group.length === 1;
          visual.shieldGraphic.setVisible(showSafeShield).setAlpha(showSafeShield ? 0.95 : 0);
        }
        this.syncPieceStatusIndicator(visual, piece, targetPos.scale);

        if (visual.powerRingSprite) {
          const activePlayer = this.engine.getActivePlayer();
          const hasImpulse =
            Boolean(activePlayer && activePlayer.id === piece.playerId && activePlayer.activeImpulseBonus > 0);
          const powerKey = piece.isWall
            ? 'W'
            : piece.shielded
              ? 'S'
              : piece.frozen
                ? 'F'
                : hasImpulse
                  ? 'I'
                  : '0';

          if (visual.lastPowerRingKey !== powerKey) {
            visual.lastPowerRingKey = powerKey;
            if (powerKey === '0') {
              visual.powerRingSprite.setAlpha(0).setVisible(false);
            } else {
              visual.powerRingSprite
                .setTexture(`ludo-power-ring-${powerKey}`)
                .setVisible(true)
                .setAlpha(powerKey === 'I' ? 0.9 : 1);
            }
          }
        }
      } else {
        if (visual.badge) visual.badge.setAlpha(0).setVisible(false);
        if (visual.shieldGraphic) visual.shieldGraphic.setAlpha(0).setVisible(false);
        if (visual.powerRingSprite && visual.lastPowerRingKey !== '0') {
          visual.lastPowerRingKey = '0';
          visual.powerRingSprite.setAlpha(0).setVisible(false);
        }
        if (visual.statusContainer && visual.lastStatusKey !== '0') {
          visual.lastStatusKey = '0';
          visual.statusContainer.removeAll(true);
          visual.statusContainer.setAlpha(0).setVisible(false);
        }
      }
    });
  }

  private syncPieceStatusIndicator(visual: PieceVisual, piece: PieceModel, targetScale: number): void {
    const statusCont = visual.statusContainer;
    if (!statusCont) return;
    const statusKey = `${piece.shielded ? 1 : 0}${piece.frozen ? 1 : 0}${piece.isWall ? 1 : 0}:${targetScale.toFixed(2)}`;
    if (visual.lastStatusKey === statusKey) return;
    visual.lastStatusKey = statusKey;

    statusCont.removeAll(true);
    const statuses: string[] = [
      ...(piece.shielded ? ['ludo-status-shield'] : []),
      ...(piece.frozen ? ['ludo-status-frozen'] : []),
      ...(piece.isWall ? ['ludo-status-wall'] : []),
    ];
    if (statuses.length === 0) {
      statusCont.setAlpha(0).setVisible(false);
      return;
    }

    // Inverse-scale the badge so the status stays legible when the board is
    // reduced to a phone viewport, while the guardian art itself scales down.
    const inverseScale = 1 / Math.max(0.42, targetScale);
    const spacing = 28;
    const badgeY = -Math.max(50, this.cellSize * 1.05);
    statusCont.setPosition(0, 0).setScale(inverseScale).setVisible(true).setAlpha(1);
    statuses.forEach((texKey, index) => {
      const cx = (index - (statuses.length - 1) / 2) * spacing;
      statusCont.add(this.add.image(cx, badgeY, texKey));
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

    const piece = this.engine
      .getState()
      .players.flatMap((p) => p.pieces)
      .find((p) => p.id === capturedPieceId);
    const victimOwner = piece
      ? this.engine.getState().players.find((p) => p.pieces.some((pc) => pc.id === piece.id))
      : undefined;
    const activeIsHuman = this.engine.getActivePlayer()?.type === 'HUMAN';
    AudioService.getInstance().playSfx('capture');
    if (activeIsHuman || victimOwner?.type === 'HUMAN') {
      HapticService.getInstance().medium();
    }
    this.spawnRadialBurst(ix, iy, 12, [guardian.corPrimariaHex, guardian.corSecundariaHex, 0xffffff], 80, this.engine.getEffectiveSpeedMultiplier());

    if (!piece) return;

    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    const basePos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
    victimVisual.restX = basePos.x;
    victimVisual.restY = basePos.y;
    victimVisual.restScale = basePos.scale;
    const victimGid = normalizeGuardianId(victimVisual.styleId);
    this.stopPositionTween(victimVisual);
    this.tweens.killTweensOf(victimVisual.container);
    victimVisual.container.setAlpha(1).setVisible(true);
    this.setPieceAnimationState(victimVisual, 'offArena', this.getTargetHeightForState(victimGid, PieceState.BASE), true);

    victimVisual.tweenTargetX = basePos.x;
    victimVisual.tweenTargetY = basePos.y;
    victimVisual.tweenTargetScale = basePos.scale;
    victimVisual.positionTween = this.tweens.add({
      targets: victimVisual.container,
      x: basePos.x,
      y: basePos.y,
      scaleX: basePos.scale,
      scaleY: basePos.scale,
      duration: Math.max(120, Math.round(240 / this.engine.getEffectiveSpeedMultiplier())),
      ease: 'Cubic.easeOut',
      onComplete: () => {
        victimVisual.positionTween = undefined;
        victimVisual.tweenTargetX = undefined;
        victimVisual.tweenTargetY = undefined;
        victimVisual.tweenTargetScale = undefined;
      },
    });
  }

  /**
   * Full Mortal-Kombat-inspired Fatality pipeline:
   * 1) Dark vignette on fatalityVignetteLayer (0.65 alpha) + smooth camera zoom (1.20-1.25x)
   * 2) Attacker & Victim elevated onto fatalityStageLayer at 1.46x scale (pop 3D effect)
   * 3) Real hitstop freeze (125-155ms) with crisp white/elemental flash + facing locked BEFORE frame 0
   * 4) Complete fatality sprite sheet animation (`fatality_0..N-1`) normalized via SpriteMetrics
   * 5) Signature floor fracture/puddle/ring decal persisting for 2 full rounds on decalsLayer
   * 6) Victim shakes, launches/dissolves at climax, and Skip/2x cleanly restores everything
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
    const speed = this.engine.getEffectiveSpeedMultiplier();
    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();
    const stageScale = getFatalityStageScale(sequence.reduced);

    const ix = impactCoord ? impactCoord.x : victimVisual.container.x;
    const iy = impactCoord ? impactCoord.y : victimVisual.container.y;

    this.activeFatalityAttackerId = attackerPieceId;
    this.activeFatalityOriginalStyle = attackerVisual?.styleId;
    this.activeFatalityVictimId = capturedPiece.id;
    this.activeFatalityJubileeIds = allyJubileePieceIds ? [...allyJubileePieceIds] : [];
    this.activeFatalityImpactCoord = { x: ix, y: iy };
    this.climaxVisualPlayed = false;

    // Hide stack pip badges during zoomed Fatality so scaled pips never overlap fighters or callouts
    this.pieceVisuals.forEach((v) => {
      if (v.badge) {
        v.badge.setAlpha(0).setVisible(false);
      }
    });

    // Signature floor fracture / puddle / temporal rings persisted for 2 full rounds
    this.spawnSignatureFatalityDecal(ix, iy, guardian.id);

    // 1. Dark vignette layer ABOVE innocent board pieces, BELOW spotlight showdown stage
    // Sized well beyond board edges so ~2.5x corner zoom never exposes a bright seam.
    const vignette = this.add.rectangle(
      this.boardSize / 2,
      this.boardSize / 2,
      this.boardSize + 1200,
      this.boardSize + 1200,
      0x02050e,
      0
    );
    this.fatalityVignetteLayer.add(vignette);
    this.fatalityVignette = vignette;

    const mobile = this.isCompactViewport;
    const targetAlpha = sequence.reduced
      ? 0.42
      : mobile
        ? Math.min(0.76, guardian.cameraPreset.vignetteAlpha)
        : guardian.cameraPreset.vignetteAlpha;
    this.tweens.add({
      targets: vignette,
      alpha: targetAlpha,
      duration: Math.max(90, sequence.hitstopMs),
      ease: 'Quad.easeOut',
    });

    // Elevate Victim & Attacker onto a safely framed spotlight stage using paired
    // midpoint clamping so edge/corner captures never clip or collapse together.
    const framing = computeFatalityStageFraming({
      impactX: ix,
      impactY: iy,
      attackerX: attackerVisual?.container.x,
      boardSize: this.boardSize,
      viewportWidth: this.scale.width,
      viewportHeight: this.scale.height,
      baseCameraZoom: this.baseCameraZoom,
      requestedZoomMultiplier: guardian.cameraPreset.zoom,
      isCompactViewport: mobile,
      reduced: sequence.reduced,
    });
    const { stageCenterX, stageAttackerX, stageVictimX, stageY, verticalLiftScale } = framing;

    victimVisual.activeMoveToken++;
    this.stopLivingIdleAnimation(victimVisual);
    this.tweens.killTweensOf(victimVisual.container);
    this.tweens.killTweensOf(victimVisual.pawnBody);
    victimVisual.container.setAlpha(1).setVisible(true);
    this.reparentToLayer(victimVisual.container, this.fatalityStageLayer);
    victimVisual.container.setPosition(stageVictimX, stageY);
    victimVisual.container.setScale(stageScale * 0.78);
    victimVisual.pawnSprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.fatalityTimers.push(
      this.time.delayedCall(sequence.hitstopMs, () => {
        if (victimVisual.pawnSprite.scene) {
          victimVisual.pawnSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      })
    );

    // Elevate Attacker onto spotlight stage above Victim & lock facing BEFORE beat 1!
    // Uses clean baseAtlas 6-beat frames (zero baked chess pawns, attacker NEVER disappears/shrinks!)
    if (attackerVisual) {
      attackerVisual.activeMoveToken++;
      attackerVisual.isMoving = false;
      this.stopLivingIdleAnimation(attackerVisual);
      this.tweens.killTweensOf(attackerVisual.container);
      this.tweens.killTweensOf(attackerVisual.pawnBody);
      attackerVisual.container.setAlpha(1).setVisible(true);
      attackerVisual.styleId = guardian.styleId;
      this.reparentToLayer(attackerVisual.container, this.fatalityStageLayer);
      this.fatalityStageLayer.bringToTop(attackerVisual.container);

      attackerVisual.container.setPosition(stageAttackerX, stageY);
      attackerVisual.container.setScale(sequence.reduced ? stageScale : stageScale * 1.12);
      attackerVisual.pawnBody.setAlpha(1);
      attackerVisual.pawnBody.setPosition(0, 0);

      // Lock facing toward each other BEFORE beat 1
      this.faceTarget(attackerVisual, stageVictimX);
      this.faceTarget(victimVisual, stageAttackerX);

      // Pulsing Guardian elemental halo beneath the attacker so the fighter pops crisply
      if (!sequence.reduced) {
        const auraRing = this.trackFatalityNode(
          this.add.ellipse(stageAttackerX, stageY + 12, 64, 24, guardian.corPrimariaHex, 0.28)
        );
        auraRing.setStrokeStyle(2.4, 0xffffff, 0.7);
        this.fatalityStageLayer.add(auraRing);
        this.fatalityStageLayer.sendToBack(auraRing);
        this.tweens.add({
          targets: auraRing,
          scaleX: 1.55,
          scaleY: 1.38,
          alpha: 0.08,
          yoyo: true,
          repeat: -1,
          duration: Math.max(220, Math.round(340 / speed)),
          ease: 'Sine.easeInOut',
        });
      }

      const normH = this.getTargetHeightForState(guardian.id, PieceState.BOARD);
      const beats = GUARDIAN_FATALITY_BEATS[guardian.id];
      attackerVisual.pawnSprite.anims?.stop();
      if (beats && beats[0]) {
        this.applyFatalityBeatTexture(attackerVisual, guardian.id, beats[0], normH);
      }
      this.tweens.add({
        targets: attackerVisual.pawnBody,
        scaleX: 1.12,
        scaleY: 0.9,
        y: 3,
        duration: Math.max(70, sequence.hitstopMs),
        ease: 'Sine.easeOut',
      });
    }

    // Smooth edge-aware camera zoom + pan aimed at the fighters' visual torso center.
    const cam = this.cameras.main;
    if (cam && !sequence.reduced) {
      cam.pan(framing.panX, framing.panY, Math.round(240 / speed), 'Cubic.easeOut', true);
      cam.zoomTo(framing.zoom, Math.round(260 / speed), 'Cubic.easeOut', true);
    }

    // Resume full fatality sprite strip + strike VFX right after hitstop freeze
    const activeIsHuman = this.engine.getActivePlayer()?.type === 'HUMAN';
    const victimIsHuman =
      this.engine.getState().players.find((p) => p.pieces.some((pc) => pc.id === capturedPiece.id))?.type === 'HUMAN';
    const hitstopTimer = this.time.delayedCall(sequence.hitstopMs, () => {
      audio.playSfx(guardian.sfxKey as SoundEffect, { speedMultiplier: speed });
      if (activeIsHuman || victimIsHuman) {
        haptic.heavy();
      }

      // Attacker full normalized fatality sheet animation + dynamic strike motion
      if (attackerVisual) {
        attackerVisual.pawnSprite.anims?.resume();
        this.playGuardianCombatChoreography(
          attackerVisual,
          victimVisual,
          stageCenterX,
          stageY,
          guardian,
          sequence,
          speed,
          verticalLiftScale
        );
      } else {
        this.spawnFatalityCallout(stageCenterX, stageY, guardian, sequence);
      }

      // Parallel staggered Ally Jubilee on remaining allied pieces on the board (stagger SFX past slam beat)
      if (this.activeFatalityJubileeIds.length > 0) {
        if (manifest.animations.allyJubilee.sfxKey) {
          const jubileeSfx = manifest.animations.allyJubilee.sfxKey as SoundEffect;
          this.fatalityTimers.push(
            this.time.delayedCall(Math.round(520 / speed), () => {
              audio.playSfx(jubileeSfx);
            })
          );
        }
        const jubileeDurationMs = Math.max(700, Math.round(manifest.animations.allyJubilee.durationMs / speed));
        this.activeFatalityJubileeIds.forEach((allyId, idx) => {
          const allyVisual = this.pieceVisuals.get(allyId);
          if (!allyVisual) return;
          const allyGid = normalizeGuardianId(allyVisual.styleId);
          const allyTargetH = GUARDIAN_SPRITE_METRICS[allyGid].targetHeightPx;
          this.piecesLayer.bringToTop(allyVisual.container);
          this.stopLivingIdleAnimation(allyVisual);
          this.tweens.killTweensOf(allyVisual.pawnBody);

          const startDelay = idx * 80;
          this.fatalityTimers.push(
            this.time.delayedCall(startDelay, () => {
              if (!allyVisual.container.scene) return;
              this.setPieceAnimationState(allyVisual, 'allyJubilee', allyTargetH, true, {
                loopOverride: 0,
                durationOverrideMs: jubileeDurationMs,
              });

              this.tweens.add({
                targets: allyVisual.pawnBody,
                y: -18,
                scaleX: 1.18,
                scaleY: 1.18,
                angle: idx % 2 === 0 ? 7 : -7,
                yoyo: true,
                repeat: sequence.reduced ? 0 : 1,
                duration: Math.round(230 / speed),
                ease: 'Back.easeOut',
              });

              if (!sequence.reduced) {
                this.spawnRadialBurst(
                  allyVisual.container.x,
                  allyVisual.container.y - 16,
                  10,
                  [0xfde68a, guardian.corPrimariaHex, guardian.corSecundariaHex, 0xffffff],
                  48,
                  speed
                );
              }
            })
          );
        });
      }

      this.spawnGuardianElementalVFX(stageCenterX, stageY, guardian, speed, sequence.reduced);
    });

    this.fatalityTimers.push(hitstopTimer);
  }

  private spawnFatalityCallout(
    ix: number,
    iy: number,
    guardian: GuardianConfig,
    sequence: ActiveFatalitySequence
  ): void {
    // On mobile the slim top banner card already shows the Fatality name cleanly;
    // skipping the zoomed in-canvas duplicate prevents text from covering the attacker.
    if (this.isCompactViewport) return;
    const localized = getLocalizedGuardian(guardian.id);
    const calloutStartY = Math.max(58, iy - 92);
    const callout = this.trackFatalityNode(
      this.add.text(ix, calloutStartY, `${localized.fatalityName.toUpperCase()}!`, {
        fontSize: '15px',
        fontFamily: 'Fraunces, Georgia, serif',
        fontStyle: 'bold',
        color: '#fde68a',
        stroke: '#090d16',
        strokeThickness: 5,
      }).setOrigin(0.5)
    );
    this.fatalityStageLayer.add(callout);
    this.tweens.add({
      targets: callout,
      y: Math.max(24, calloutStartY - 38),
      scaleX: 1.12,
      scaleY: 1.12,
      alpha: 0,
      duration: Math.max(520, sequence.totalDurationMs - sequence.hitstopMs),
      ease: 'Cubic.easeOut',
    });
  }

  private applyFatalityBeatTexture(
    visual: PieceVisual,
    gid: GuardianId,
    beat: FatalityBeat,
    normH: number
  ): void {
    if (beat.customTexture === 'phoenix-nobase' && this.textures.exists(PHOENIX_NOBASE_TEXTURE_KEY)) {
      const idx = Math.max(0, Math.min(5, beat.customFrameIndex ?? 0));
      visual.pawnSprite.setTexture(PHOENIX_NOBASE_TEXTURE_KEY, idx);
      const scale = (normH * 1.18) / PHOENIX_NOBASE_FRAME_HEIGHT;
      visual.pawnSprite.setDisplaySize(
        Math.round(PHOENIX_NOBASE_FRAME_WIDTH * scale),
        Math.round(PHOENIX_NOBASE_FRAME_HEIGHT * scale)
      );
      visual.pawnSprite.setOrigin(0.5, 0.93);
      return;
    }

    const baseAtlasKey = getAtlasTextureKey(gid);
    if (!this.textures.exists(baseAtlasKey)) return;
    const tex = this.textures.get(baseAtlasKey);
    const frameKey = tex.has(beat.frame) ? beat.frame : 'idle_0';
    visual.pawnSprite.setTexture(baseAtlasKey, frameKey);
    this.applyNormalizedSpriteSize(visual, beat.strip, normH);
  }

  /**
   * True 60fps real-time 6-beat Guardian Fatality choreography.
   * Every beat plays cleanly from baseAtlas (or pedestal-free Phoenix strip),
   * with tailored locomotion, landing shockwaves, dust bursts, beams, and camera shake.
   */
  private playGuardianCombatChoreography(
    attackerVisual: PieceVisual,
    victimVisual: PieceVisual,
    ix: number,
    iy: number,
    guardian: GuardianConfig,
    sequence: ActiveFatalitySequence,
    speed: number,
    verticalLiftScale: number = 1
  ): void {
    const gid = guardian.id;
    const attackStartX = attackerVisual.container.x;
    const targetVictimX = victimVisual.container.x;
    const dirSign = attackStartX <= targetVictimX ? 1 : -1;
    this.faceTarget(attackerVisual, targetVictimX);
    this.spawnFatalityCallout(ix, iy, guardian, sequence);

    if (sequence.reduced) {
      this.tweens.add({
        targets: attackerVisual.pawnBody,
        scaleX: 1.12,
        scaleY: 1.12,
        y: -10,
        angle: 0,
        alpha: 1,
        duration: Math.round(360 / speed),
        ease: 'Back.easeOut',
      });
      return;
    }

    const totalActionMs = Math.max(1150, sequence.totalDurationMs - sequence.hitstopMs);
    const normH = GUARDIAN_SPRITE_METRICS[gid].targetHeightPx;
    const beats = GUARDIAN_FATALITY_BEATS[gid];
    const cam = this.cameras.main;

    // Subtle tension tremor on victim before climax impact
    this.tweens.add({
      targets: victimVisual.pawnBody,
      x: 3.5,
      angle: 3.5,
      yoyo: true,
      repeat: Math.max(4, Math.floor(totalActionMs / 130)),
      duration: Math.max(55, Math.round(70 / speed)),
    });

    // Walk through all 6 beats sequentially using normalized durationRatio
    let elapsedMs = 0;
    beats.forEach((beat, idx) => {
      const beatDurMs = Math.max(120, Math.round(totalActionMs * beat.durationRatio));
      const startAt = idx === 0 ? 0 : elapsedMs;
      elapsedMs += beatDurMs;

      const runBeat = () => {
        if (!attackerVisual.pawnSprite.scene || !attackerVisual.container.scene) return;
        this.applyFatalityBeatTexture(attackerVisual, gid, beat, normH);
        this.faceTarget(attackerVisual, targetVictimX);

        if (beat.fxCue === 'impact' && beat.shake && cam) {
          cam.shake(
            Math.round(Math.min(210, beatDurMs * 0.65) / speed),
            Math.min(0.0065, beat.shake)
          );
        }

        // Reactive victim flinch, recoil squash, diagonal slash flash & impact launch on heavy beats
        if (victimVisual.container.scene && (beat.shake || beat.fxCue === 'impact' || beat.fxCue === 'show')) {
          const isMainImpact = beat.fxCue === 'impact';
          if (isMainImpact) {
            // Crisp fighting-game impact flash + dual diagonal energy slashes
            const flashRect = this.trackFatalityNode(
              this.add.rectangle(this.boardSize * 0.5, this.boardSize * 0.5, this.boardSize + 900, this.boardSize + 900, 0xffffff, 0.34)
            );
            this.fatalityStageLayer.add(flashRect);
            this.tweens.add({
              targets: flashRect,
              alpha: 0,
              duration: Math.max(95, Math.round(165 / speed)),
              ease: 'Quad.easeOut',
              onComplete: () => flashRect.destroy(),
            });
            [-28, 22].forEach((deg, sIdx) => {
              const slash = this.trackFatalityNode(
                this.add.rectangle(targetVictimX, iy - 12, sIdx === 0 ? 184 : 138, sIdx === 0 ? 10 : 6, sIdx === 0 ? 0xffffff : guardian.corPrimariaHex, 0.94)
              );
              slash.setAngle(dirSign * deg);
              this.fatalityStageLayer.add(slash);
              this.tweens.add({
                targets: slash,
                scaleX: 1.75,
                scaleY: 0.12,
                alpha: 0,
                duration: Math.max(160, Math.round(280 / speed)),
                ease: 'Cubic.easeOut',
                onComplete: () => slash.destroy(),
              });
            });
            // Dramatic knockback spin + shatter burst on the victim
            this.tweens.killTweensOf(victimVisual.pawnBody);
            this.tweens.add({
              targets: victimVisual.pawnBody,
              x: dirSign * 38,
              y: -52,
              angle: dirSign * 54,
              scaleX: 0.65,
              scaleY: 0.65,
              alpha: 0.18,
              duration: Math.max(240, Math.round(480 / speed)),
              ease: 'Cubic.easeOut',
            });
            this.spawnRadialBurst(
              targetVictimX,
              iy - 14,
              18,
              [0xffffff, guardian.corPrimariaHex, guardian.corSecundariaHex, 0xfde68a],
              124,
              speed,
              this.fatalityStageLayer
            );
          } else {
            this.tweens.add({
              targets: victimVisual.pawnBody,
              x: dirSign * 9,
              scaleX: 1.16,
              scaleY: 0.82,
              angle: dirSign * 14,
              duration: Math.max(55, Math.round(90 / speed)),
              yoyo: true,
              ease: 'Quad.easeOut',
            });
          }
          victimVisual.pawnSprite.setTint(0xffccd5).setTintMode(Phaser.TintModes.FILL);
          this.fatalityTimers.push(
            this.time.delayedCall(Math.max(55, Math.round(95 / speed)), () => {
              if (victimVisual.pawnSprite.scene) {
                victimVisual.pawnSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
              }
            })
          );
        }

        // Per-guardian signature physical motion for each beat
        this.tweens.killTweensOf(attackerVisual.pawnBody);

        if (gid === 'shadow-oni') {
          if (beat.motion === 'crouch') {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              x: -dirSign * 10,
              y: 4,
              scaleX: 1.12,
              scaleY: 0.88,
              angle: -dirSign * 6,
              duration: Math.round(beatDurMs * 0.85),
              ease: 'Sine.easeOut',
            });
          } else if (beat.motion === 'charge') {
            // Running forward raising kanabo overhead
            this.tweens.add({
              targets: attackerVisual.container,
              x: Phaser.Math.Linear(attackStartX, ix - dirSign * 22, 0.55),
              y: iy,
              duration: Math.round(beatDurMs * 0.92),
              ease: 'Quad.easeIn',
            });
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              x: 0,
              y: -14,
              scaleX: 1.06,
              scaleY: 1.06,
              angle: -dirSign * 8,
              duration: Math.round(beatDurMs * 0.9),
              ease: 'Quad.easeOut',
            });
          } else if (beat.motion === 'leap') {
            // High mid-air leap slam trajectory with purple afterimages
            const startX = attackerVisual.container.x;
            let ghosts = 0;
            this.tweens.addCounter({
              from: 0,
              to: 1,
              duration: Math.round(beatDurMs * 0.96),
              ease: 'Linear',
              onUpdate: (tw) => {
                if (!attackerVisual.container.scene) return;
                const p = tw.getValue() ?? 0;
                const cx = Phaser.Math.Linear(startX, ix - dirSign * 12, p);
                const arc = Math.sin(p * Math.PI);
                attackerVisual.container.setPosition(cx, iy);
                attackerVisual.pawnBody.y = -82 * verticalLiftScale * arc;
                attackerVisual.pawnBody.angle = Phaser.Math.Linear(-10 * dirSign, 10 * dirSign, p);
                attackerVisual.pawnBody.setScale(1.1 + 0.1 * arc, 1.1 + 0.1 * arc);
                if (p > 0.15 && Math.floor(p * 6) > ghosts) {
                  ghosts++;
                  const ghost = this.trackFatalityNode(
                    this.add.circle(cx, iy + attackerVisual.pawnBody.y - 14, 16, 0xa855f7, 0.45)
                  );
                  this.fatalityStageLayer.add(ghost);
                  this.fatalityStageLayer.sendToBack(ghost);
                  this.tweens.add({
                    targets: ghost,
                    scale: 0.2,
                    alpha: 0,
                    duration: Math.round(240 / speed),
                    onComplete: () => ghost.destroy(),
                  });
                }
              },
            });
          } else if (beat.motion === 'slam') {
            // Heavy earth-cracking slam landing + shockwave + stone dust burst
            attackerVisual.container.setPosition(ix - dirSign * 12, iy);
            attackerVisual.pawnBody.setPosition(0, 0);
            attackerVisual.pawnBody.setAngle(0);
            attackerVisual.pawnBody.setScale(1.22, 0.84);
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              scaleX: 1.04,
              scaleY: 1.04,
              duration: Math.round(beatDurMs * 0.55),
              ease: 'Back.easeOut',
            });
            this.spawnRadialBurst(
              ix,
              iy + 4,
              18,
              [0xd8b4fe, 0xa855f7, 0xe7e5e4, 0x581c87],
              108,
              speed,
              this.fatalityStageLayer
            );
            this.spawnShockwaveRing(ix, iy + 6, 0xc084fc, 118, speed);
          } else if (beat.motion === 'roar') {
            // Roars arms-up showing the enemy was obliterated
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -14,
              scaleX: 1.14,
              scaleY: 1.14,
              angle: 0,
              yoyo: true,
              duration: Math.round(beatDurMs * 0.5),
              ease: 'Back.easeOut',
            });
          } else {
            // Sinister grinning taunt pointing kanabo
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: 0,
              scaleX: 1.1,
              scaleY: 1.1,
              angle: dirSign * 3,
              duration: Math.round(beatDurMs * 0.75),
              ease: 'Back.easeOut',
            });
          }
        } else if (gid === 'solar-phoenix') {
          if (beat.motion === 'hover') {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -26,
              scaleX: 1.08,
              scaleY: 1.08,
              duration: Math.round(beatDurMs * 0.9),
              ease: 'Sine.easeOut',
            });
          } else if (beat.motion === 'swoop') {
            const targetX = idx === 1 ? ix - dirSign * 26 : ix + dirSign * 22;
            this.tweens.add({
              targets: attackerVisual.container,
              x: targetX,
              y: iy,
              duration: Math.round(beatDurMs * 0.95),
              ease: 'Sine.easeInOut',
            });
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: (idx === 1 ? -62 : -44) * verticalLiftScale,
              angle: idx === 1 ? dirSign * 14 : -dirSign * 10,
              scaleX: 1.14,
              scaleY: 1.14,
              duration: Math.round(beatDurMs * 0.9),
              ease: 'Sine.easeInOut',
            });
            this.spawnRadialBurst(ix, iy - 24, 10, [0xfef08a, 0xf97316, 0xef4444], 76, speed, this.fatalityStageLayer);
          } else if (beat.motion === 'dive') {
            this.tweens.add({
              targets: attackerVisual.container,
              x: ix,
              y: iy,
              duration: Math.round(beatDurMs * 0.6),
              ease: 'Cubic.easeIn',
            });
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -8 * verticalLiftScale,
              angle: 0,
              scaleX: 1.24,
              scaleY: 1.24,
              duration: Math.round(beatDurMs * 0.55),
              ease: 'Back.easeOut',
            });
            this.spawnRadialBurst(ix, iy - 8, 22, [0xffffff, 0xfef08a, 0xf97316, 0xdc2626], 132, speed, this.fatalityStageLayer);
            this.spawnShockwaveRing(ix, iy, 0xfb923c, 134, speed);
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: (beat.motion === 'ascend' ? -52 : -62) * verticalLiftScale,
              angle: 0,
              scaleX: 1.26,
              scaleY: 1.26,
              duration: Math.round(beatDurMs * 0.8),
              ease: 'Back.easeOut',
            });
          }
        } else if (gid === 'astral-golem') {
          if (beat.motion === 'coil' || beat.motion === 'crouch') {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -6,
              scaleX: 1.05 + idx * 0.06,
              scaleY: 1.05 + idx * 0.06,
              duration: Math.round(beatDurMs * 0.85),
              ease: 'Sine.easeInOut',
            });
          } else if (beat.motion === 'hover' || beat.motion === 'crown') {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: (beat.motion === 'crown' ? -38 : -26) * verticalLiftScale,
              scaleX: 1.14,
              scaleY: 1.14,
              duration: Math.round(beatDurMs * 0.85),
              ease: 'Back.easeOut',
            });
            this.spawnShockwaveRing(ix, iy - 12, 0xc084fc, 96, speed);
          } else if (beat.motion === 'beam') {
            const pillar = this.trackFatalityNode(
              this.add.rectangle(ix, iy - 140 * verticalLiftScale, 48, 300, 0xc084fc, 0.82)
            );
            pillar.setStrokeStyle(3, 0xffffff, 0.95);
            this.fatalityStageLayer.add(pillar);
            this.tweens.add({
              targets: pillar,
              scaleX: 1.75,
              alpha: 0,
              duration: Math.round(beatDurMs * 1.15),
              ease: 'Quad.easeOut',
              onComplete: () => pillar.destroy(),
            });
            this.spawnRadialBurst(ix, iy - 14, 24, [0xffffff, 0xe9d5ff, 0xa855f7, 0x6b21a8], 140, speed, this.fatalityStageLayer);
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -46 * verticalLiftScale,
              scaleX: 1.24,
              scaleY: 1.24,
              duration: Math.round(beatDurMs * 0.4),
              yoyo: true,
              ease: 'Back.easeOut',
            });
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -22,
              scaleX: 1.16,
              scaleY: 1.16,
              duration: Math.round(beatDurMs * 0.75),
              ease: 'Back.easeOut',
            });
          }
        } else if (gid === 'void-leviathan') {
          if (beat.motion === 'emerge') {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: 6,
              scaleX: 1.04,
              scaleY: 0.96,
              duration: Math.round(beatDurMs * 0.85),
            });
          } else if (beat.motion === 'charge' || beat.motion === 'lunge') {
            this.tweens.add({
              targets: attackerVisual.container,
              x: ix - dirSign * 18,
              y: iy,
              duration: Math.round(beatDurMs * 0.9),
              ease: 'Cubic.easeOut',
            });
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: beat.motion === 'lunge' ? -18 : -8,
              scaleX: 1.14,
              scaleY: 1.1,
              duration: Math.round(beatDurMs * 0.8),
              ease: 'Sine.easeOut',
            });
            this.spawnShockwaveRing(ix, iy + 4, 0x38bdf8, 108, speed);
          } else if (beat.motion === 'whirlpool') {
            this.spawnRadialBurst(ix, iy, 22, [0xe0f2fe, 0x38bdf8, 0x0f766e, 0x0284c7], 132, speed, this.fatalityStageLayer);
            this.spawnShockwaveRing(ix, iy, 0x7dd3fc, 136, speed);
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -24,
              scaleX: 1.18,
              scaleY: 1.18,
              duration: Math.round(beatDurMs * 0.55),
              yoyo: true,
              ease: 'Back.easeOut',
            });
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -16,
              scaleX: 1.18,
              scaleY: 1.18,
              duration: Math.round(beatDurMs * 0.75),
              ease: 'Back.easeOut',
            });
          }
        } else if (gid === 'venomous-wyrm') {
          if (beat.motion === 'coil') {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: 2,
              scaleX: 1.08,
              scaleY: 0.92,
              duration: Math.round(beatDurMs * 0.85),
            });
          } else if (beat.motion === 'slither' || beat.motion === 'lunge') {
            // Strictly grounded slither strike — never bounces!
            this.tweens.add({
              targets: attackerVisual.container,
              x: ix - dirSign * (beat.motion === 'lunge' ? 26 : 36),
              y: iy,
              duration: Math.round(beatDurMs * 0.85),
              ease: 'Cubic.easeOut',
            });
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: 0,
              scaleX: 1.14,
              scaleY: 0.98,
              duration: Math.round(beatDurMs * 0.7),
              ease: 'Sine.easeOut',
            });
          } else if (beat.motion === 'beam') {
            // Thick acid stream directly from Wyrm open jaws to the real victim
            const curX = attackerVisual.container.x;
            const stream = this.trackFatalityNode(
              this.add.line(0, 0, curX + dirSign * 18, iy - 30, targetVictimX, iy - 16, 0x84cc16, 0.96)
            );
            stream.setOrigin(0, 0);
            stream.setLineWidth(18, 8);
            this.fatalityStageLayer.add(stream);
            this.tweens.add({
              targets: stream,
              alpha: 0,
              duration: Math.round(beatDurMs * 1.1),
              ease: 'Quad.easeOut',
              onComplete: () => stream.destroy(),
            });
            this.spawnRadialBurst(targetVictimX, iy - 10, 20, [0xecfccb, 0xa3e635, 0x65a30d, 0x166534], 108, speed, this.fatalityStageLayer);
            this.spawnShockwaveRing(targetVictimX, iy + 2, 0xa3e635, 114, speed);
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: 0,
              scaleX: 1.14,
              scaleY: 1.14,
              duration: Math.round(beatDurMs * 0.75),
              ease: 'Back.easeOut',
            });
          }
        } else {
          // chrono-scarab: wing flare, sandstorm dash, clockwork vortex, golden beams!
          if (beat.motion === 'hover' || beat.motion === 'charge') {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -26,
              scaleX: 1.14,
              scaleY: 1.14,
              angle: beat.motion === 'charge' ? dirSign * 8 : 0,
              duration: Math.round(beatDurMs * 0.85),
              ease: 'Back.easeOut',
            });
          } else if (beat.motion === 'whirlpool') {
            this.spawnShockwaveRing(ix, iy, 0xfde047, 126, speed);
            this.spawnRadialBurst(ix, iy - 10, 18, [0xfef08a, 0xd97706, 0x38bdf8], 112, speed, this.fatalityStageLayer);
          } else if (beat.motion === 'beam') {
            const beam = this.trackFatalityNode(
              this.add.line(0, 0, attackerVisual.container.x + dirSign * 14, iy - 32, targetVictimX, iy - 16, 0xfef08a, 0.96)
            );
            beam.setOrigin(0, 0);
            beam.setLineWidth(16, 6);
            this.fatalityStageLayer.add(beam);
            this.tweens.add({
              targets: beam,
              alpha: 0,
              duration: Math.round(beatDurMs * 1.1),
              ease: 'Quad.easeOut',
              onComplete: () => beam.destroy(),
            });
            this.spawnRadialBurst(targetVictimX, iy - 12, 22, [0xffffff, 0xfef08a, 0xd97706, 0x38bdf8], 128, speed, this.fatalityStageLayer);
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -18,
              scaleX: 1.14,
              scaleY: 1.14,
              angle: 0,
              duration: Math.round(beatDurMs * 0.75),
              ease: 'Back.easeOut',
            });
          }
        }
      };

      if (startAt === 0) {
        runBeat();
      } else {
        this.fatalityTimers.push(this.time.delayedCall(startAt, runBeat));
      }
    });
  }

  private spawnShockwaveRing(x: number, y: number, color: number, maxRadius: number, speed: number): void {
    const ring = this.trackFatalityNode(this.add.image(x, y, 'ludo-fx-ring').setTint(color).setScale(0.6).setAlpha(0.95));
    this.fatalityStageLayer.add(ring);
    this.tweens.add({
      targets: ring,
      scale: Math.max(1.2, maxRadius / 20),
      alpha: 0,
      duration: Math.round(460 / speed),
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private spawnGuardianElementalVFX(
    x: number,
    y: number,
    guardian: GuardianConfig,
    speed: number,
    reduced: boolean
  ): void {
    const targetLayer = this.fatalityStageLayer;
    const mobile = this.isCompactViewport;
    const detailScale = mobile ? 0.48 : 0.88;
    const flash = this.trackFatalityNode(
      this.add.image(x, y - 10, 'ludo-fx-spark').setTint(0xffffff).setScale(2).setAlpha(mobile ? 0.36 : 0.5)
    );
    targetLayer.add(flash);
    this.tweens.add({
      targets: flash,
      scale: reduced ? 5 : mobile ? 6.5 : 8.5,
      alpha: 0,
      duration: Math.round(220 / speed),
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    });

    if (reduced) {
      this.spawnRadialBurst(x, y, 14, [guardian.corPrimariaHex, guardian.corSecundariaHex, 0xffffff], 95, speed, targetLayer);
      return;
    }

    const id = guardian.id;
    if (id === 'chrono-scarab') {
      const auraBeam = this.trackFatalityNode(this.add.ellipse(x - 36, y - 20, 158, 22, 0x38bdf8, 0.28));
      const beam = this.trackFatalityNode(this.add.ellipse(x - 36, y - 20, 148, 10, 0xe0f2fe, 0.92));
      auraBeam.setAngle(18);
      beam.setAngle(18).setStrokeStyle(1.4, 0xfde68a, 0.9);
      targetLayer.add([auraBeam, beam]);
      this.tweens.add({
        targets: [auraBeam, beam],
        scaleX: 1.48,
        scaleY: 0.2,
        alpha: 0,
        duration: Math.round(500 / speed),
        ease: 'Sine.easeOut',
      });

      for (let i = 0; i < Math.ceil(14 * detailScale); i++) {
        const gear = this.trackFatalityNode(this.add.circle(x, y - 10, Phaser.Math.Between(4, 7), 0xfacc15, 0.94));
        gear.setStrokeStyle(1.8, 0x38bdf8, 0.92);
        targetLayer.add(gear);
        const rad = Phaser.Math.DegToRad(i * 25 + Phaser.Math.Between(-5, 5));
        const dist = Phaser.Math.Between(65, 145);
        this.tweens.add({
          targets: gear,
          x: x + Math.cos(rad) * dist,
          y: y + Math.sin(rad) * dist,
          scale: 0.2,
          alpha: 0,
          duration: Math.round(620 / speed),
          ease: 'Sine.easeOut',
        });
      }
      this.spawnRadialBurst(x, y, Math.ceil(24 * detailScale), [0x38bdf8, 0xe0f2fe, 0xfacc15, 0xffffff], 145, speed, targetLayer);
    } else if (id === 'void-leviathan') {
      [0x0f766e, 0x2dd4bf, 0x67e8f9].forEach((cHex, idx) => {
        const swirl = this.trackFatalityNode(this.add.circle(x, y, 18 + idx * 6, cHex, 0.16));
        swirl.setStrokeStyle(4 - idx * 0.6, cHex, 0.92);
        targetLayer.add(swirl);
        this.tweens.add({
          targets: swirl,
          scale: 5.4 + idx * 0.85,
          alpha: 0,
          duration: Math.round((560 + idx * 120) / speed),
          ease: 'Cubic.easeOut',
        });
      });
      this.spawnRadialBurst(x, y, Math.ceil(26 * detailScale), [0x2dd4bf, 0xa5f3fc, 0x0e7490, 0x0f172a], 150, speed, targetLayer);
    } else if (id === 'solar-phoenix') {
      [0xf97316, 0xfacc15].forEach((cHex, idx) => {
        const ring = this.trackFatalityNode(this.add.image(x, y, 'ludo-fx-ring').setTint(cHex).setScale(0.9).setAlpha(0.94));
        targetLayer.add(ring);
        this.tweens.add({
          targets: ring,
          scale: 4.8 + idx * 1.1,
          alpha: 0,
          duration: Math.round((520 + idx * 130) / speed),
          ease: 'Cubic.easeOut',
        });
      });
      for (let i = 0; i < Math.ceil(18 * detailScale); i++) {
        const ember = this.trackFatalityNode(
          this.add
            .image(x + Phaser.Math.Between(-38, 38), y + 8, 'ludo-fx-spark')
            .setTint(i % 2 === 0 ? 0xf97316 : 0xfde047)
            .setScale(Phaser.Math.FloatBetween(0.6, 1.25))
        );
        targetLayer.add(ember);
        this.tweens.add({
          targets: ember,
          y: y - Phaser.Math.Between(90, 168),
          x: ember.x + Phaser.Math.Between(-28, 28),
          alpha: 0,
          scale: 0.2,
          duration: Math.round(Phaser.Math.Between(540, 840) / speed),
          ease: 'Sine.easeOut',
        });
      }
      this.spawnRadialBurst(x, y, Math.ceil(26 * detailScale), [0xff3b00, 0xf97316, 0xfacc15, 0xffffff], 155, speed, targetLayer);
    } else if (id === 'shadow-oni') {
      (mobile ? [-22, 22] : [-32, 0, 32]).forEach((deg) => {
        const glow = this.trackFatalityNode(this.add.ellipse(x, y - 42, 16, 148, 0x9333ea, 0.28));
        const bolt = this.trackFatalityNode(this.add.ellipse(x, y - 42, 6.5, 140, 0xe9d5ff, 0.94));
        glow.setAngle(deg);
        bolt.setAngle(deg).setStrokeStyle(1.4, 0xa855f7, 0.95);
        targetLayer.add([glow, bolt]);
        this.tweens.add({
          targets: [glow, bolt],
          scaleX: 0.12,
          alpha: 0,
          duration: Math.round(480 / speed),
          ease: 'Sine.easeOut',
        });
      });
      const crack = this.trackFatalityNode(this.add.circle(x, y + 4, 20, 0x9333ea, 0.24));
      crack.setStrokeStyle(4.2, 0xe9d5ff, 0.96);
      targetLayer.add(crack);
      this.tweens.add({
        targets: crack,
        scale: 5.2,
        alpha: 0,
        duration: Math.round(540 / speed),
        ease: 'Cubic.easeOut',
      });
      this.spawnRadialBurst(x, y, Math.ceil(24 * detailScale), [0xa855f7, 0xe9d5ff, 0x22c55e, 0x64748b], 150, speed, targetLayer);
    } else if (id === 'astral-golem') {
      const gravPulse = this.trackFatalityNode(this.add.circle(x, y - 6, 80, 0xa855f7, 0.22));
      gravPulse.setStrokeStyle(3.6, 0xe9d5ff, 0.94);
      targetLayer.add(gravPulse);
      this.tweens.add({
        targets: gravPulse,
        scale: 0.2,
        duration: Math.round(240 / speed),
        ease: 'Sine.easeIn',
        onComplete: () => {
          if (!gravPulse.scene) return;
          gravPulse.destroy();
          const shardCount = mobile ? 9 : 16;
          for (let i = 0; i < shardCount; i++) {
            const shard = this.trackFatalityNode(
              this.add.polygon(
                x,
                y,
                [0, -10, 6, 0, 0, 10, -6, 0],
                Phaser.Utils.Array.GetRandom([0xffffff, 0xc084fc, 0x9333ea, 0xe9d5ff]),
                0.92
              )
            );
            shard.setAngle(i * (360 / shardCount));
            targetLayer.add(shard);
            const rad = Phaser.Math.DegToRad(i * (360 / shardCount) + Phaser.Math.Between(-8, 8));
            const dist = Phaser.Math.Between(62, 148);
            this.tweens.add({
              targets: shard,
              x: x + Math.cos(rad) * dist,
              y: y + Math.sin(rad) * dist,
              angle: shard.angle + 220,
              scale: 0.2,
              alpha: 0,
              duration: Math.round(580 / speed),
              ease: 'Sine.easeOut',
            });
          }
        },
      });
    } else {
      // venomous-wyrm
      [0x84cc16, 0x4ade80].forEach((cHex, idx) => {
        const acidRing = this.trackFatalityNode(this.add.circle(x, y, 16, cHex, 0.24));
        acidRing.setStrokeStyle(4 - idx * 0.8, 0xd9f99d, 0.96);
        targetLayer.add(acidRing);
        this.tweens.add({
          targets: acidRing,
          scale: 5.1 + idx * 1.0,
          alpha: 0,
          duration: Math.round((520 + idx * 110) / speed),
          ease: 'Sine.easeOut',
        });
      });
      this.spawnRadialBurst(x, y, Math.ceil(24 * detailScale), [0x84cc16, 0xbef264, 0x22c55e, 0xd9f99d], 148, speed, targetLayer);
    }
  }

  /**
   * Executes climax blast & launch/dissolve/shatter respawn back to base (guaranteed on climax OR skip)
   */
  private executeClimaxRespawn(capturedPieceId: string, sequence: ActiveFatalitySequence): void {
    if (this.climaxVisualPlayed) return;
    this.climaxVisualPlayed = true;

    const victimVisual = this.pieceVisuals.get(capturedPieceId);
    if (!victimVisual) return;

    const speed = this.engine.getEffectiveSpeedMultiplier();
    const guardian = sequence.guardian;
    const ix = this.activeFatalityImpactCoord?.x ?? victimVisual.container.x;
    const iy = this.activeFatalityImpactCoord?.y ?? victimVisual.container.y;

    this.spawnRadialBurst(
      ix,
      iy,
      24,
      [guardian.corPrimariaHex, guardian.corSecundariaHex, 0xffffff],
      150,
      speed,
      this.fatalityStageLayer
    );
    this.tweens.killTweensOf(victimVisual.container);
    this.tweens.killTweensOf(victimVisual.pawnBody);
    this.reparentToLayer(victimVisual.container, this.fatalityStageLayer);
    victimVisual.pawnSprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.fatalityTimers.push(
      this.time.delayedCall(90, () => {
        if (victimVisual.pawnSprite.scene) {
          victimVisual.pawnSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      })
    );

    const blastHeight = guardian.styleId === 'GOLEM' ? -84 : -68;
    this.tweens.add({
      targets: victimVisual.pawnBody,
      x: 42,
      y: blastHeight,
      angle: 540,
      scaleX: 0.25,
      scaleY: 0.25,
      alpha: 0.1,
      duration: Math.round(320 / speed),
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!victimVisual.container.scene) return;
        victimVisual.pawnSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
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
        this.reparentToLayer(victimVisual.container, this.piecesLayer);
        const vGid = normalizeGuardianId(victimVisual.styleId);
        this.setPieceAnimationState(victimVisual, 'offArena', this.getTargetHeightForState(vGid, PieceState.BASE), true);

        this.tweens.add({
          targets: victimVisual.container,
          x: basePos.x,
          y: basePos.y,
          scaleX: basePos.scale,
          scaleY: basePos.scale,
          duration: Math.round(320 / speed),
          ease: 'Cubic.easeInOut',
        });

        this.tweens.add({
          targets: victimVisual.pawnBody,
          x: 0,
          y: 0,
          angle: 0,
          scaleX: 1,
          scaleY: 1,
          alpha: 1,
          duration: Math.round(320 / speed),
          ease: 'Back.easeOut',
        });
      },
    });
  }

  /**
   * Restores camera zoom/pan, vignette, reparented stage actors, animations, and positions on complete or Skip/Cancel.
   */
  private restoreCameraAndArena(): void {
    this.clearFatalityVisuals();

    const cam = this.cameras.main;
    if (cam) {
      cam.pan(this.boardSize / 2, this.boardSize / 2 - BoardScene.TOP_PIECE_HEADROOM / 2, 200, 'Cubic.easeOut', true);
      cam.zoomTo(this.baseCameraZoom, 220, 'Cubic.easeOut', true);
    }

    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);

    if (this.activeFatalityAttackerId) {
      const attackerVisual = this.pieceVisuals.get(this.activeFatalityAttackerId);
      if (attackerVisual) {
        this.stopLivingIdleAnimation(attackerVisual);
        this.tweens.killTweensOf(attackerVisual.container);
        this.tweens.killTweensOf(attackerVisual.pawnBody);
        this.reparentToLayer(attackerVisual.container, this.piecesLayer);
        attackerVisual.pawnSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        attackerVisual.pawnBody.setPosition(0, 0);
        attackerVisual.pawnBody.setScale(1, 1);
        attackerVisual.pawnBody.angle = 0;
        attackerVisual.pawnBody.alpha = 1;
        if (this.activeFatalityOriginalStyle) {
          attackerVisual.styleId = this.activeFatalityOriginalStyle;
        }
        const aGid = normalizeGuardianId(attackerVisual.styleId);
        this.setPieceAnimationState(
          attackerVisual,
          'idle',
          this.getTargetHeightForState(aGid, PieceState.BOARD),
          true
        );
      }
    }

    if (this.activeFatalityJubileeIds.length > 0) {
      this.activeFatalityJubileeIds.forEach((allyId) => {
        const allyVisual = this.pieceVisuals.get(allyId);
        if (!allyVisual) return;
        this.stopLivingIdleAnimation(allyVisual);
        this.tweens.killTweensOf(allyVisual.pawnBody);
        allyVisual.pawnBody.setPosition(0, 0);
        allyVisual.pawnBody.setScale(1, 1);
        allyVisual.pawnBody.angle = 0;
        const piece = allPieces.find((p) => p.id === allyId);
        const allyGid = normalizeGuardianId(allyVisual.styleId);
        const targetH = this.getTargetHeightForState(allyGid, piece?.state ?? PieceState.BOARD);
        this.setPieceAnimationState(allyVisual, this.getRestingAnimationState(allyId), targetH, true);
      });
    }

    if (this.activeFatalityVictimId) {
      const victimVisual = this.pieceVisuals.get(this.activeFatalityVictimId);
      if (victimVisual) {
        this.stopLivingIdleAnimation(victimVisual);
        this.tweens.killTweensOf(victimVisual.container);
        this.tweens.killTweensOf(victimVisual.pawnBody);
        this.reparentToLayer(victimVisual.container, this.piecesLayer);
        victimVisual.pawnSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        victimVisual.pawnBody.setPosition(0, 0);
        victimVisual.pawnBody.setScale(1, 1);
        victimVisual.pawnBody.angle = 0;
        victimVisual.pawnBody.alpha = 1;
        const vGid = normalizeGuardianId(victimVisual.styleId);
        this.setPieceAnimationState(
          victimVisual,
          'offArena',
          this.getTargetHeightForState(vGid, PieceState.BASE),
          true
        );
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
    speed: number,
    layer?: Phaser.GameObjects.Container
  ): void {
    const targetLayer = layer ?? this.effectsLayer;
    const mobile = this.isCompactViewport;
    const particleCount = mobile && targetLayer === this.fatalityStageLayer ? Math.max(6, Math.ceil(count * 0.55)) : count;
    for (let i = 0; i < particleCount; i++) {
      const spark = this.add
        .image(x, y, 'ludo-fx-spark')
        .setTint(Phaser.Utils.Array.GetRandom(colors))
        .setScale(Phaser.Math.FloatBetween(0.65, 1.35));
      if (targetLayer === this.fatalityStageLayer) spark.setDepth(-1);
      targetLayer.add(spark);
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

  private pulseThroneCelebration(winnerColor: PlayerColor): void {
    const pal = this.getSeatPalette(winnerColor);
    const center = this.boardSize / 2;
    [0, 180, 380].forEach((delay, idx) => {
      this.time.delayedCall(delay, () => {
        const ring = this.add.circle(center, center, 22 + idx * 6, 0xfde047, 0.16);
        ring.setStrokeStyle(4 - idx * 0.6, idx % 2 === 0 ? 0xfef08a : pal.accentHex, 1);
        this.effectsLayer.add(ring);
        this.tweens.add({
          targets: ring,
          scale: 4.4 + idx * 0.8,
          alpha: 0,
          duration: 780,
          ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });
      });
    });
  }

  /**
   * Triumphant multi-wave arena fireworks & fluttering confetti ribbons when a winner is crowned
   */
  private launchGrandVictoryConfetti(winnerColor: PlayerColor): void {
    const pal = this.getSeatPalette(winnerColor);
    const center = this.boardSize / 2;
    const colors = [0xf4da7e, 0xd4af37, pal.accentHex, 0xffffff, 0x22c55e, 0xe63946, 0x3b82f6];

    this.cameras.main.shake(180, 0.004);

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
        const ring = this.add.circle(o.x, o.y, 12, pal.accentHex, 0.2);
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

  /**
   * Decrements deterministic TTL on active Fatality ground decals (2 full rounds = playerCount * 2 turns)
   */
  private tickFatalityDecals(): void {
    if (this.fatalityDecals.length === 0) return;
    const remaining: ActiveFatalityDecal[] = [];
    this.fatalityDecals.forEach((entry) => {
      entry.turnsRemaining -= 1;
      if (entry.turnsRemaining <= 0) {
        this.tweens.killTweensOf(entry.node);
        this.tweens.add({
          targets: entry.node,
          alpha: 0,
          scale: 0.85,
          duration: 420,
          ease: 'Quad.easeOut',
          onComplete: () => {
            if (entry.node.scene) entry.node.destroy();
          },
        });
      } else {
        remaining.push(entry);
      }
    });
    this.fatalityDecals = remaining;
  }

  /**
   * Draws signature elemental ground fracture / puddle / temporal rings beneath pieces on decalsLayer.
   * Persists for 2 full rounds (playerCount * 2 turns), capped at 6 FIFO decals.
   */
  private spawnSignatureFatalityDecal(x: number, y: number, gid: GuardianId): void {
    if (!this.decalsLayer) return;

    const container = this.add.container(x, y);
    const g = this.add.graphics();

    if (gid === 'shadow-oni') {
      // Jagged purple lightning fissures & dark Kanabo crater
      g.fillStyle(0x1e102e, 0.85);
      g.fillCircle(0, 0, 26);
      g.lineStyle(2.5, 0xa855f7, 0.92);
      const cracks = [
        [0, 0, -28, -20, -40, -10],
        [0, 0, 26, -22, 42, -8],
        [0, 0, -20, 26, -34, 34],
        [0, 0, 22, 24, 38, 30],
        [0, 0, 4, -30, -8, -42],
        [0, 0, -4, 30, 12, 42],
      ];
      cracks.forEach(([x0, y0, x1, y1, x2, y2]) => {
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.lineTo(x2, y2);
        g.strokePath();
      });
      g.lineStyle(1.4, 0xf3e8ff, 0.9);
      g.strokeCircle(0, 0, 14);
    } else if (gid === 'venomous-wyrm') {
      // Bubbling corrosive emerald-lime acid puddle
      g.fillStyle(0x1a2e05, 0.8);
      g.fillEllipse(0, 2, 58, 42);
      g.fillStyle(0x65a30d, 0.72);
      g.fillEllipse(0, 0, 50, 34);
      g.fillStyle(0xa3e635, 0.55);
      g.fillEllipse(-8, -4, 24, 15);
      g.fillCircle(14, 6, 8);
      g.lineStyle(1.8, 0xd9f99d, 0.88);
      g.strokeCircle(-10, -3, 4.5);
      g.strokeCircle(12, 5, 3.8);
      g.strokeCircle(2, -9, 3);
    } else if (gid === 'solar-phoenix') {
      // Charred magma ember crater
      g.fillStyle(0x1f0a06, 0.88);
      g.fillCircle(0, 0, 32);
      g.fillStyle(0xdc2626, 0.58);
      g.fillCircle(0, 0, 22);
      g.fillStyle(0xf97316, 0.72);
      g.fillCircle(0, 0, 13);
      g.lineStyle(2.2, 0xfde047, 0.92);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.2;
        g.lineBetween(Math.cos(a) * 10, Math.sin(a) * 10, Math.cos(a) * 34, Math.sin(a) * 34);
      }
    } else if (gid === 'void-leviathan') {
      // Swirling dark abyssal whirlpool rings
      g.fillStyle(0x041d29, 0.86);
      g.fillCircle(0, 0, 32);
      [26, 18, 10].forEach((r, idx) => {
        g.lineStyle(2.6 - idx * 0.4, idx === 0 ? 0x0f766e : idx === 1 ? 0x2dd4bf : 0xa5f3fc, 0.88);
        g.strokeCircle(0, 0, r);
      });
    } else if (gid === 'astral-golem') {
      // Shattered amethyst crystal rupture & shard ring
      g.fillStyle(0x1a0f2e, 0.86);
      g.fillCircle(0, 0, 28);
      g.lineStyle(2, 0xc084fc, 0.9);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        g.fillStyle(i % 2 === 0 ? 0xa855f7 : 0xe9d5ff, 0.76);
        g.fillTriangle(
          Math.cos(a - 0.18) * 12,
          Math.sin(a - 0.18) * 12,
          Math.cos(a + 0.18) * 12,
          Math.sin(a + 0.18) * 12,
          Math.cos(a) * 32,
          Math.sin(a) * 32
        );
      }
      g.strokeCircle(0, 0, 14);
    } else {
      // chrono-scarab: golden clockwork temporal rings & tick marks
      g.fillStyle(0x091a2e, 0.82);
      g.fillCircle(0, 0, 30);
      g.lineStyle(2.2, 0xeab308, 0.92);
      g.strokeCircle(0, 0, 28);
      g.lineStyle(1.6, 0x38bdf8, 0.9);
      g.strokeCircle(0, 0, 19);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        g.lineBetween(Math.cos(a) * 20, Math.sin(a) * 20, Math.cos(a) * 28, Math.sin(a) * 28);
      }
      g.lineBetween(0, 0, 14, -8);
      g.lineBetween(0, 0, -6, 12);
    }

    container.add(g);
    this.decalsLayer.add(container);

    const playerCount = Math.max(2, this.engine.getState().players.length || 4);
    this.fatalityDecals.push({
      node: container,
      turnsRemaining: playerCount * 2,
    });

    if (this.fatalityDecals.length > 6) {
      const old = this.fatalityDecals.shift();
      if (old && old.node.scene) {
        this.tweens.killTweensOf(old.node);
        old.node.destroy();
      }
    }

    if (this.perfProfile.pulseDecals) {
      this.tweens.add({
        targets: container,
        alpha: 0.72,
        yoyo: true,
        repeat: -1,
        duration: 1100,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private clearDebugPreviewNodes(): void {
    if (this.debugPreviewTimer) {
      this.debugPreviewTimer.remove(false);
      this.debugPreviewTimer = undefined;
    }
    this.debugPreviewNodes.forEach((node) => {
      this.tweens.killTweensOf(node);
      if (node.scene) node.destroy();
    });
    this.debugPreviewNodes = [];
  }

  public debugPreviewPowerTerrainEffects(selectedEffect: GuardianTerrainEffect | 'ALL' = 'ALL'): void {
    this.clearDebugPreviewNodes();
    const effects: GuardianTerrainEffect[] =
      selectedEffect === 'ALL'
        ? ['BOOST', 'SHIELD', 'WALL', 'TRAP', 'POISON', 'PORTAL', 'FATALITY', 'KILL_TRAP']
        : [selectedEffect];

    const accents: Record<GuardianTerrainEffect, number> = {
      BOOST: 0x34d399,
      SHIELD: 0x38bdf8,
      WALL: 0xfacc15,
      TRAP: 0xf87171,
      POISON: 0xa3e635,
      PORTAL: 0xc084fc,
      FATALITY: 0xfb7185,
      KILL_TRAP: 0xf97316,
    };

    const sampleCells = [3, 5, 8, 16, 21, 29, 34, 44];
    const mobile = this.isCompactViewport;
    const radius = this.cellSize * (mobile ? 0.5 : 0.4);
    const markerLogicalSize = Math.ceil((radius + 7) * 2);

    effects.forEach((effect, idx) => {
      const cellIdx = selectedEffect === 'ALL' ? sampleCells[idx % sampleCells.length] : 22;
      const coord = MAIN_PATH_GRID_COORDS[cellIdx] ?? MAIN_PATH_GRID_COORDS[0];
      const x = (coord.gridX + 0.5) * this.cellSize;
      const y = (coord.gridY + 0.5) * this.cellSize;
      const accent = accents[effect];

      const chip = this.add.container(x, y).setDepth(32);
      const aura = this.add
        .image(0, 0, 'ludo-fx-aura')
        .setTint(accent)
        .setDisplaySize(radius * 3.05, radius * 3.05)
        .setAlpha(0.45);
      const chipSprite = this.add
        .image(0, 0, this.getTerrainMarkerTexture(effect, mobile))
        .setDisplaySize(markerLogicalSize, markerLogicalSize);
      chip.add([aura, chipSprite]);
      this.effectsLayer.add(chip);
      this.debugPreviewNodes.push(chip);

      chip.setScale(0.4).setAlpha(0);
      this.tweens.add({
        targets: chip,
        scale: 1,
        alpha: 1,
        duration: 320,
        delay: idx * 70,
        ease: 'Back.easeOut',
      });

      this.time.delayedCall(120 + idx * 110, () => {
        if (!this.scene.isActive()) return;
        this.spawnPowerRingPulse(x, y, accent);
        this.spawnPowerTerrainVfx(effect, x, y, accent);
      });
    });

    this.debugPreviewTimer = this.time.delayedCall(3400, () => {
      this.clearDebugPreviewNodes();
    });
  }

  public debugPreviewGuardianAnimation(styleId: PieceStyleId, animState: AnimationState): void {
    this.clearDebugPreviewNodes();
    const gid = normalizeGuardianId(styleId);
    const visual =
      Array.from(this.pieceVisuals.values()).find((v) => normalizeGuardianId(v.styleId) === gid) ??
      Array.from(this.pieceVisuals.values())[0];
    if (!visual) return;

    const prevStyle = visual.styleId;
    const prevState = visual.activeAnimState ?? this.getRestingAnimationState(visual.pieceId);
    const prevScale = visual.container.scaleX;
    const targetH = this.getTargetHeightForState(gid, animState === 'offArena' ? PieceState.BASE : PieceState.BOARD);

    visual.styleId = styleId;
    this.reparentToLayer(visual.container, this.piecesLayer);
    this.tweens.killTweensOf(visual.container);
    this.tweens.killTweensOf(visual.pawnBody);

    this.setPieceAnimationState(visual, animState, targetH, true, {
      loopOverride: animState === 'moveTile' ? 2 : animState === 'allyJubilee' || animState === 'fatality' ? 0 : undefined,
    });

    const guardian = getGuardianConfig(styleId);
    this.spawnPowerRingPulse(visual.container.x, visual.container.y, guardian.corPrimariaHex);

    if (animState === 'fatality') {
      this.spawnGuardianElementalVFX(visual.container.x, visual.container.y, guardian, 1, false);
    } else if (animState === 'moveTile') {
      const shiftX = visual.container.x < this.boardSize * 0.5 ? 24 : -24;
      this.tweens.add({
        targets: visual.container,
        x: visual.restX + shiftX,
        yoyo: true,
        duration: 460,
        ease: 'Sine.easeInOut',
      });
    } else if (animState === 'allyJubilee') {
      this.tweens.add({
        targets: visual.pawnBody,
        y: -14,
        scaleX: 1.14,
        scaleY: 1.14,
        yoyo: true,
        duration: 380,
        ease: 'Sine.easeInOut',
      });
    }

    this.debugPreviewTimer = this.time.delayedCall(1900, () => {
      if (!visual.container.scene) return;
      visual.styleId = prevStyle;
      visual.container.setPosition(visual.restX, visual.restY);
      visual.container.setScale(prevScale);
      const origGid = normalizeGuardianId(prevStyle);
      this.setPieceAnimationState(
        visual,
        prevState,
        this.getTargetHeightForState(origGid, prevState === 'offArena' ? PieceState.BASE : PieceState.BOARD),
        true
      );
    });
  }
}
