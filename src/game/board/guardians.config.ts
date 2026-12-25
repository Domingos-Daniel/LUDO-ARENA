import type { PieceStyleId } from './PieceCatalog';

export type GuardianId =
  | 'chrono-scarab'
  | 'void-leviathan'
  | 'solar-phoenix'
  | 'shadow-oni'
  | 'astral-golem'
  | 'venomous-wyrm';

export type AnimationState =
  | 'idle'
  | 'offArena'
  | 'moveTile'
  | 'victoryCenter'
  | 'allyJubilee'
  | 'fatality';

export interface AnimationStripConfig {
  /** Nome da faixa no atlas / chave da animação no motor */
  key: string;
  /** Duração estimada em milissegundos */
  durationMs: number;
  /** Define se a animação repete em loop */
  loop: boolean;
  /** Quantidade de frames principais na folha gerada */
  frames: number;
  /** Chave de efeito sonoro opcional */
  sfxKey?: string;
}

export type FacingDirection = 'left' | 'right';

export interface StripMetrics {
  /** Largura da célula no atlas (192 base / 256 fatality) */
  cellWidth: number;
  /** Altura da célula no atlas (192 base / 208 fatality) */
  cellHeight: number;
  /** Altura média útil (bounding box alfa) do personagem em pixels */
  contentHeight: number;
  /** Largura média útil (bounding box alfa) do personagem em pixels */
  contentWidth: number;
  /** Posição normalizada Y dos pés/pedestal (0..1) */
  footOriginY: number;
}

export interface SpriteMetrics {
  /** Direção natural para a qual a arte do guardião olha */
  defaultFacing: FacingDirection;
  /** Altura visual alvo uniforme no tabuleiro (720px lógico) */
  targetHeightPx: number;
  /** Altura visual alvo nos pedestais do pátio (offArena) */
  yardHeightPx: number;
  /** Altura visual alvo no Trono Central (victoryCenter) */
  centerHeightPx: number;
  /** Pivot fixo horizontal (0.5 = centro) */
  originX: number;
  /** Pivot fixo vertical ancorado na base dos pés */
  originY: number;
  /** Métricas medidas por faixa para normalização sem encolhimento */
  strips: Record<AnimationState, StripMetrics>;
}

export interface GuardianManifest {
  id: GuardianId;
  name: string;
  realm: string;
  rarity: 'Rara' | 'Épica' | 'Mítica';
  colors: {
    primary: string;
    secondary: string;
    vfx: string;
  };
  assets: {
    baseAtlas: string;
    fatalitySheet: string;
  };
  defaultFacing: FacingDirection;
  animations: Record<AnimationState, AnimationStripConfig>;
  fatality: {
    id: string;
    name: string;
    durationMs: number;
    hitstopMs: number;
    cameraPreset: 'zoom-pan' | 'dramatic-shake' | 'top-vortex' | 'vertical-pillar';
    vfxLayers: string[];
    sfxKey: string;
  };
}

export const GUARDIANS_MANIFEST: Record<GuardianId, GuardianManifest> = {
  'chrono-scarab': {
    id: 'chrono-scarab',
    name: 'Chrono-Scarab',
    realm: 'Temporal',
    rarity: 'Épica',
    colors: {
      primary: '#2B6CB0',
      secondary: '#D69E2E',
      vfx: '#63B3ED',
    },
    assets: {
      baseAtlas: './assets/sprites/guardians/chrono-scarab-atlas.webp',
      fatalitySheet: './assets/sprites/fatalities/chrono-scarab-fatality.png',
    },
    defaultFacing: 'right',
    animations: {
      idle: { key: 'scarab_idle', durationMs: 1150, loop: true, frames: 4 },
      offArena: { key: 'scarab_yard_wait', durationMs: 1550, loop: true, frames: 4 },
      moveTile: { key: 'scarab_temporal_dash', durationMs: 360, loop: false, frames: 4, sfxKey: 'sfx_scarab_dash' },
      victoryCenter: { key: 'scarab_victory_ascension', durationMs: 1350, loop: true, frames: 4, sfxKey: 'sfx_scarab_win' },
      allyJubilee: { key: 'scarab_ally_cheer', durationMs: 900, loop: false, frames: 4, sfxKey: 'sfx_jubilee_chime' },
      fatality: { key: 'scarab_fatality', durationMs: 2660, loop: false, frames: 4, sfxKey: 'sfx_scarab_beam' },
    },
    fatality: {
      id: 'temporal-disintegration',
      name: 'Temporal Disintegration',
      durationMs: 2660,
      hitstopMs: 135,
      cameraPreset: 'zoom-pan',
      vfxLayers: ['temporal_beam', 'clockwork_ring', 'golden_gears_dust'],
      sfxKey: 'sfx_fatality_temporal',
    },
  },

  'void-leviathan': {
    id: 'void-leviathan',
    name: 'Void Leviathan',
    realm: 'Abismo',
    rarity: 'Épica',
    colors: {
      primary: '#0F766E',
      secondary: '#1E293B',
      vfx: '#38BDF8',
    },
    assets: {
      baseAtlas: './assets/sprites/guardians/void-leviathan-atlas.webp',
      fatalitySheet: './assets/sprites/fatalities/void-leviathan-fatality.png',
    },
    defaultFacing: 'right',
    animations: {
      idle: { key: 'leviathan_idle', durationMs: 1250, loop: true, frames: 4 },
      offArena: { key: 'leviathan_submerged_ripple', durationMs: 1650, loop: true, frames: 4 },
      moveTile: { key: 'leviathan_wave_surge', durationMs: 410, loop: false, frames: 4, sfxKey: 'sfx_leviathan_wave' },
      victoryCenter: { key: 'leviathan_abyssal_crown', durationMs: 1400, loop: true, frames: 4, sfxKey: 'sfx_leviathan_win' },
      allyJubilee: { key: 'leviathan_splash_celebration', durationMs: 950, loop: false, frames: 4, sfxKey: 'sfx_jubilee_splash' },
      fatality: { key: 'leviathan_fatality', durationMs: 2700, loop: false, frames: 4, sfxKey: 'sfx_leviathan_whirlpool' },
    },
    fatality: {
      id: 'abyssal-whirlpool',
      name: 'Abyssal Whirlpool',
      durationMs: 2700,
      hitstopMs: 140,
      cameraPreset: 'top-vortex',
      vfxLayers: ['abyss_vortex', 'water_surge', 'dark_shards'],
      sfxKey: 'sfx_fatality_abyss',
    },
  },

  'solar-phoenix': {
    id: 'solar-phoenix',
    name: 'Solar Phoenix',
    realm: 'Solar',
    rarity: 'Mítica',
    colors: {
      primary: '#EA580C',
      secondary: '#FACC15',
      vfx: '#FB923C',
    },
    assets: {
      baseAtlas: './assets/sprites/guardians/solar-phoenix-atlas.webp',
      fatalitySheet: './assets/sprites/fatalities/solar-phoenix-fatality.png',
    },
    defaultFacing: 'right',
    animations: {
      idle: { key: 'phoenix_idle', durationMs: 980, loop: true, frames: 4 },
      offArena: { key: 'phoenix_ember_roost', durationMs: 1320, loop: true, frames: 4 },
      moveTile: { key: 'phoenix_winged_glide', durationMs: 360, loop: false, frames: 4, sfxKey: 'sfx_phoenix_flap' },
      victoryCenter: { key: 'phoenix_solar_ascension', durationMs: 1300, loop: true, frames: 4, sfxKey: 'sfx_phoenix_win' },
      allyJubilee: { key: 'phoenix_firework_roar', durationMs: 950, loop: false, frames: 4, sfxKey: 'sfx_jubilee_firework' },
      fatality: { key: 'phoenix_fatality', durationMs: 2680, loop: false, frames: 4, sfxKey: 'sfx_phoenix_supernova' },
    },
    fatality: {
      id: 'supernova-incineration',
      name: 'Supernova Incineration',
      durationMs: 2680,
      hitstopMs: 135,
      cameraPreset: 'vertical-pillar',
      vfxLayers: ['fire_tornado', 'solar_pillar', 'ember_sparks'],
      sfxKey: 'sfx_fatality_supernova',
    },
  },

  'shadow-oni': {
    id: 'shadow-oni',
    name: 'Shadow Oni',
    realm: 'Sombrio',
    rarity: 'Épica',
    colors: {
      primary: '#16A34A',
      secondary: '#7E22CE',
      vfx: '#A855F7',
    },
    assets: {
      baseAtlas: './assets/sprites/guardians/shadow-oni-atlas.webp',
      fatalitySheet: './assets/sprites/fatalities/shadow-oni-fatality.png',
    },
    defaultFacing: 'right',
    animations: {
      idle: { key: 'oni_idle', durationMs: 1150, loop: true, frames: 4 },
      offArena: { key: 'oni_crouch_taunt', durationMs: 1550, loop: true, frames: 4 },
      moveTile: { key: 'oni_heavy_leap', durationMs: 420, loop: false, frames: 4, sfxKey: 'sfx_oni_stomp' },
      victoryCenter: { key: 'oni_war_banner', durationMs: 1350, loop: true, frames: 4, sfxKey: 'sfx_oni_win' },
      allyJubilee: { key: 'oni_kanabo_raise', durationMs: 900, loop: false, frames: 4, sfxKey: 'sfx_jubilee_roar' },
      fatality: { key: 'oni_fatality', durationMs: 2720, loop: false, frames: 4, sfxKey: 'sfx_oni_slam' },
    },
    fatality: {
      id: 'kanabo-slam',
      name: 'Kanabo Slam',
      durationMs: 2720,
      hitstopMs: 155,
      cameraPreset: 'dramatic-shake',
      vfxLayers: ['purple_lightning', 'ground_crack', 'shockwave_ring'],
      sfxKey: 'sfx_fatality_kanabo',
    },
  },

  'astral-golem': {
    id: 'astral-golem',
    name: 'Astral Golem',
    realm: 'Astral',
    rarity: 'Mítica',
    colors: {
      primary: '#9333EA',
      secondary: '#64748B',
      vfx: '#C084FC',
    },
    assets: {
      baseAtlas: './assets/sprites/guardians/astral-golem-atlas.webp',
      fatalitySheet: './assets/sprites/fatalities/astral-golem-fatality.png',
    },
    defaultFacing: 'right',
    animations: {
      idle: { key: 'golem_idle', durationMs: 1300, loop: true, frames: 4 },
      offArena: { key: 'golem_dormant_core', durationMs: 1700, loop: true, frames: 4 },
      moveTile: { key: 'golem_gravity_hop', durationMs: 430, loop: false, frames: 4, sfxKey: 'sfx_golem_thud' },
      victoryCenter: { key: 'golem_astral_crown', durationMs: 1450, loop: true, frames: 4, sfxKey: 'sfx_golem_win' },
      allyJubilee: { key: 'golem_crystal_cheer', durationMs: 950, loop: false, frames: 4, sfxKey: 'sfx_jubilee_crystal' },
      fatality: { key: 'golem_fatality', durationMs: 2720, loop: false, frames: 4, sfxKey: 'sfx_golem_implosion' },
    },
    fatality: {
      id: 'gravity-implosion',
      name: 'Gravity Implosion',
      durationMs: 2720,
      hitstopMs: 150,
      cameraPreset: 'zoom-pan',
      vfxLayers: ['gravity_vortex', 'amethyst_shards', 'stone_rupture'],
      sfxKey: 'sfx_fatality_gravity',
    },
  },

  'venomous-wyrm': {
    id: 'venomous-wyrm',
    name: 'Venomous Wyrm',
    realm: 'Pantanal',
    rarity: 'Rara',
    colors: {
      primary: '#65A30D',
      secondary: '#A855F7',
      vfx: '#84CC16',
    },
    assets: {
      baseAtlas: './assets/sprites/guardians/venomous-wyrm-atlas.webp',
      fatalitySheet: './assets/sprites/fatalities/venomous-wyrm-fatality.png',
    },
    defaultFacing: 'right',
    animations: {
      idle: { key: 'wyrm_idle', durationMs: 1180, loop: true, frames: 4 },
      offArena: { key: 'wyrm_vine_coil', durationMs: 1580, loop: true, frames: 4 },
      moveTile: { key: 'wyrm_slither_dash', durationMs: 360, loop: false, frames: 4, sfxKey: 'sfx_wyrm_slither' },
      victoryCenter: { key: 'wyrm_emerald_bloom', durationMs: 1380, loop: true, frames: 4, sfxKey: 'sfx_wyrm_win' },
      allyJubilee: { key: 'wyrm_venom_roar', durationMs: 900, loop: false, frames: 4, sfxKey: 'sfx_jubilee_hiss' },
      fatality: { key: 'wyrm_fatality', durationMs: 2640, loop: false, frames: 4, sfxKey: 'sfx_wyrm_acid' },
    },
    fatality: {
      id: 'toxic-constriction-breath',
      name: 'Toxic Constriction & Breath',
      durationMs: 2640,
      hitstopMs: 135,
      cameraPreset: 'zoom-pan',
      vfxLayers: ['acid_stream', 'toxic_puddle', 'green_fumes'],
      sfxKey: 'sfx_fatality_acid',
    },
  },
};

export const GUARDIAN_IDS = Object.keys(GUARDIANS_MANIFEST) as GuardianId[];

export type GuardianRarity = GuardianManifest['rarity'] | 'Exótico' | 'Lendário';

export type FatalitySfxKey =
  | 'killScarab'
  | 'killLeviathan'
  | 'killPhoenix'
  | 'killOni'
  | 'killGolem'
  | 'killWyrm'
  | 'sfx_fatality_temporal'
  | 'sfx_fatality_abyss'
  | 'sfx_fatality_supernova'
  | 'sfx_fatality_kanabo'
  | 'sfx_fatality_gravity'
  | 'sfx_fatality_acid';

export interface GuardianStatesManifest {
  idle: string;
  attack1: string;
  attack2: string;
  skill: string;
  hero: string;
}

export interface FatalityFrameSpec {
  key: string;
  path: string;
  durationMs: number;
  label: string;
}

export interface FatalityCameraPreset {
  zoom: number;
  shakeIntensity: number;
  shakeDurationMs: number;
  vignetteAlpha: number;
}

export interface GuardianConfig {
  id: GuardianId;
  styleId: PieceStyleId;
  nome: string;
  subtitulo: string;
  realm: string;
  raridade: GuardianRarity;
  corPrimaria: string;
  corSecundaria: string;
  corVfx: string;
  corPrimariaHex: number;
  corSecundariaHex: number;
  estados: GuardianStatesManifest;
  assets: GuardianManifest['assets'];
  animations: Record<AnimationState, AnimationStripConfig>;
  spriteMetrics: SpriteMetrics;
  fatalityFrames: FatalityFrameSpec[];
  fatalityId: string;
  fatalityNome: string;
  fatalityDesc: string;
  duracaoMs: number;
  cameraPreset: FatalityCameraPreset;
  hitstopMs: number;
  sfxKey: FatalitySfxKey;
}

const GUARDIAN_TO_STYLE: Record<GuardianId, PieceStyleId> = {
  'chrono-scarab': 'SCARAB',
  'void-leviathan': 'LEVIATHAN',
  'solar-phoenix': 'PHOENIX',
  'shadow-oni': 'ONI',
  'astral-golem': 'GOLEM',
  'venomous-wyrm': 'WYRM',
};

const STYLE_TO_GUARDIAN_ID: Record<PieceStyleId, GuardianId> = {
  SCARAB: 'chrono-scarab',
  LEVIATHAN: 'void-leviathan',
  PHOENIX: 'solar-phoenix',
  ONI: 'shadow-oni',
  GOLEM: 'astral-golem',
  WYRM: 'venomous-wyrm',
};

const GUARDIAN_SUBTITLES: Record<GuardianId, string> = {
  'chrono-scarab': 'Guardião Temporal',
  'void-leviathan': 'Soberano do Abismo',
  'solar-phoenix': 'Incineradora Celeste',
  'shadow-oni': 'Colosso das Sombras',
  'astral-golem': 'Titã de Ametista',
  'venomous-wyrm': 'Serpente Cáustica',
};

const GUARDIAN_FATALITY_DESCS: Record<GuardianId, string> = {
  'chrono-scarab': 'Dispara feixe temporal azul e dourado que desintegra o alvo em engrenagens e poeira.',
  'void-leviathan': 'Invoca erupção aquática e redemoinho abissal que suga o inimigo entre estilhaços escuros.',
  'solar-phoenix': 'Ergue um tornado de fogo culminando em um pilar supernova e explosão radial de brasas.',
  'shadow-oni': 'Golpe sísmico colossal com clava Kanabo, raios roxos e rachaduras brutais no piso.',
  'astral-golem': 'Anéis gravitacionais comprimem o oponente antes de estilhaçá-lo em cristais de ametista.',
  'venomous-wyrm': 'Esmaga o inimigo em constrição e o dissolve com baforada ácida em névoa verde.',
};

const GUARDIAN_FATALITY_LABELS: Record<GuardianId, string[]> = {
  'chrono-scarab': [
    'Abertura de Asas Temporais',
    'Mira Cronológica',
    'Feixe Temporal Azul & Dourado',
    'Desintegração em Engrenagens',
    'Pouso Soberano',
  ],
  'void-leviathan': [
    'Singularidade Abissal',
    'Enlace dos Tentáculos',
    'Erupção das Marés',
    'Redemoinho Abissal',
    'Submersão Profunda',
    'Rugido das Águas',
  ],
  'solar-phoenix': [
    'Ascensão Solar',
    'Chama Radiante',
    'Vórtice Incandescente',
    'Tornado de Fogo',
    'Pilar Supernova',
    'Brasas da Fênix',
  ],
  'shadow-oni': [
    'Fúria Espectral',
    'Salto de Kanabo',
    'Impacto Sísmico',
    'Ruptura de Raios Púrpura',
  ],
  'astral-golem': [
    'Singularidade Gravitacional',
    'Sobrecarga de Ametista',
    'Aprisionamento Astral',
    'Implosão Cristalina',
    'Estilhaçamento Gravitacional',
    'Estabilização do Núcleo',
  ],
  'venomous-wyrm': [
    'Avanço Peçonhento',
    'Constrição Tóxica',
    'Pressão Venenosa',
    'Baforada Corrosiva',
    'Dissolução Ácida',
    'Domínio do Pantanal',
  ],
};

function parseHexColor(hex: string): number {
  return Number.parseInt(hex.replace('#', ''), 16);
}

function mapCameraPreset(preset: GuardianManifest['fatality']['cameraPreset']): FatalityCameraPreset {
  switch (preset) {
    case 'top-vortex':
      return { zoom: 2.45, shakeIntensity: 0.024, shakeDurationMs: 460, vignetteAlpha: 0.8 };
    case 'vertical-pillar':
      return { zoom: 2.5, shakeIntensity: 0.026, shakeDurationMs: 480, vignetteAlpha: 0.8 };
    case 'dramatic-shake':
      return { zoom: 2.55, shakeIntensity: 0.028, shakeDurationMs: 520, vignetteAlpha: 0.84 };
    case 'zoom-pan':
    default:
      return { zoom: 2.38, shakeIntensity: 0.022, shakeDurationMs: 420, vignetteAlpha: 0.78 };
  }
}

/**
 * Exact measured visible alpha bounding boxes per guardian & animation strip
 * so every state (idle, offArena, moveTile, victoryCenter, allyJubilee, fatality)
 * keeps uniform visual height & grounded feet without shrinking or vertical jumps.
 */
export const GUARDIAN_SPRITE_METRICS: Record<GuardianId, SpriteMetrics> = {
  'chrono-scarab': {
    defaultFacing: 'right',
    targetHeightPx: 62,
    yardHeightPx: 54,
    centerHeightPx: 56,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 136.2, contentWidth: 180.0, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 136.2, contentWidth: 180.0, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 145.8, contentWidth: 180.0, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 155.0, contentWidth: 180.0, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 155.0, contentWidth: 180.0, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 154.2, contentWidth: 179.0, footOriginY: 0.958 },
    },
  },
  'void-leviathan': {
    defaultFacing: 'right',
    targetHeightPx: 66,
    yardHeightPx: 58,
    centerHeightPx: 58,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 175.5, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 175.5, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 127.2, contentWidth: 180.0, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 167.0, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 167.0, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 156.2, contentWidth: 178.2, footOriginY: 0.958 },
    },
  },
  'solar-phoenix': {
    defaultFacing: 'right',
    targetHeightPx: 68,
    yardHeightPx: 62,
    centerHeightPx: 58,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 149.8, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 149.8, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 144.5, contentWidth: 166.5, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 167.8, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 167.8, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 168.5, footOriginY: 0.958 },
    },
  },
  'shadow-oni': {
    defaultFacing: 'right',
    targetHeightPx: 66,
    yardHeightPx: 60,
    centerHeightPx: 58,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 161.5, contentWidth: 180.0, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 161.5, contentWidth: 180.0, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 167.0, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 136.2, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 136.2, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 153.2, footOriginY: 0.958 },
    },
  },
  'astral-golem': {
    defaultFacing: 'right',
    targetHeightPx: 68,
    yardHeightPx: 62,
    centerHeightPx: 58,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 167.5, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 167.5, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 177.2, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 165.8, contentWidth: 179.8, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 165.8, contentWidth: 179.8, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 157.2, footOriginY: 0.958 },
    },
  },
  'venomous-wyrm': {
    defaultFacing: 'right',
    targetHeightPx: 66,
    yardHeightPx: 60,
    centerHeightPx: 58,
    originX: 0.5,
    originY: 0.958,
    strips: {
      idle: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 130.8, footOriginY: 0.958 },
      offArena: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 130.8, footOriginY: 0.958 },
      moveTile: { cellWidth: 192, cellHeight: 192, contentHeight: 103.8, contentWidth: 180.0, footOriginY: 0.958 },
      victoryCenter: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 145.0, footOriginY: 0.958 },
      allyJubilee: { cellWidth: 192, cellHeight: 192, contentHeight: 166.0, contentWidth: 145.0, footOriginY: 0.958 },
      fatality: { cellWidth: 192, cellHeight: 192, contentHeight: 164.8, contentWidth: 166.0, footOriginY: 0.958 },
    },
  },
};

/** Returns a mobile target height tied to the board cell instead of CSS viewport size. */
export function getMobilePieceTargetHeightPx(
  guardian: GuardianId,
  area: 'track' | 'yard' | 'center',
  cellSize: number
): number {
  const metrics = GUARDIAN_SPRITE_METRICS[guardian];
  const prominence = guardian === 'solar-phoenix' || guardian === 'astral-golem' || guardian === 'shadow-oni' ? 1.05 : 1;
  const cellRatio = Math.max(0.75, Math.min(1.4, cellSize / 48));
  // BoardModel applies the alcove stack scale to finished pieces later.
  // Keep the target at its authored center size here so it is not shrunk twice.
  if (area === 'center') return Math.round(metrics.centerHeightPx * cellRatio);
  if (area === 'yard') return Math.round(metrics.yardHeightPx * 1.02 * prominence * cellRatio);
  return Math.round(metrics.targetHeightPx * 0.9 * prominence * cellRatio);
}

/**
 * Pure scale normalizer: scales an atlas cell proportionally so the character's
 * actual visible bounding-box height matches `targetContentHeightPx` identically
 * across every state (`idle`, `moveTile`, `allyJubilee`, `victoryCenter`, `fatality`).
 */
export function computeNormalizedSpriteSize(
  strip: StripMetrics,
  targetContentHeightPx: number,
  maxWidthRatio: number = 1.9
): { displayWidth: number; displayHeight: number; scale: number; originY: number } {
  const safeContentH = Math.max(1, strip.contentHeight);
  let scale = targetContentHeightPx / safeContentH;
  const maxWidth = targetContentHeightPx * maxWidthRatio;
  if (strip.contentWidth * scale > maxWidth) {
    scale = maxWidth / Math.max(1, strip.contentWidth);
  }
  return {
    displayWidth: Math.round(strip.cellWidth * scale),
    displayHeight: Math.round(strip.cellHeight * scale),
    scale,
    originY: strip.footOriginY,
  };
}

/**
 * Pure horizontal orientation helper: ensures a piece never walks backwards
 * or attacks away from its victim while avoiding jitter on pure vertical steps.
 */
export function resolveFlipXForTarget(
  defaultFacing: FacingDirection,
  currentX: number,
  targetX: number,
  currentFlipX: boolean,
  epsilon: number = 2
): boolean {
  const dx = targetX - currentX;
  if (Math.abs(dx) <= epsilon) {
    return currentFlipX;
  }
  const desiredFacing: FacingDirection = dx > 0 ? 'right' : 'left';
  return desiredFacing !== defaultFacing;
}

/**
 * Single source of truth for step-by-step cell hop duration shared by GameEngine and BoardScene.
 * 1x: 215ms/cell for brisk tabletop pacing, base exit 300ms; 2x scales proportionally.
 */
export function getStepHopDurationMs(isBaseExit: boolean, speedMultiplier: number = 1): number {
  const speed = Math.max(0.5, Math.min(3, speedMultiplier || 1));
  return Math.round((isBaseExit ? 300 : 215) / speed);
}

/**
 * Shared dramatic scale factor for Fatality showdown staging (1.35x-1.55x).
 */
export function getFatalityStageScale(reduced: boolean): number {
  return reduced ? 1.24 : 1.54;
}

export type LocomotionMode = 'slither' | 'glide' | 'hover' | 'swoop' | 'stomp' | 'levitate';

export interface LocomotionProfile {
  mode: LocomotionMode;
  /** Peak vertical lift during a normal tile step (0 = stays grounded, e.g., serpent slither) */
  hopApex: number;
  /** Peak vertical lift when exiting the yard onto the starting square */
  baseExitApex: number;
  /** Lateral sinusoidal wave amplitude during slither/glide */
  wiggleAmp: number;
  /** Accent particle trail color hex */
  trailColor: number;
}

/**
 * Distinct per-guardian locomotion physics so serpents slither along the tiles
 * instead of hopping, Leviathan glides on water, Scarab hovers, Phoenix swoops,
 * and Oni/Golem stomp heavily.
 */
export const GUARDIAN_LOCOMOTION: Record<GuardianId, LocomotionProfile> = {
  'venomous-wyrm': { mode: 'slither', hopApex: 0, baseExitApex: -16, wiggleAmp: 6.5, trailColor: 0x84cc16 },
  'void-leviathan': { mode: 'glide', hopApex: -5, baseExitApex: -22, wiggleAmp: 4.0, trailColor: 0x38bdf8 },
  'chrono-scarab': { mode: 'hover', hopApex: -12, baseExitApex: -34, wiggleAmp: 2.2, trailColor: 0xfacc15 },
  'solar-phoenix': { mode: 'swoop', hopApex: -30, baseExitApex: -52, wiggleAmp: 0, trailColor: 0xf97316 },
  'shadow-oni': { mode: 'stomp', hopApex: -3, baseExitApex: -8, wiggleAmp: 0, trailColor: 0xa855f7 },
  'astral-golem': { mode: 'levitate', hopApex: -16, baseExitApex: -32, wiggleAmp: 1.8, trailColor: 0xc084fc },
};

/**
 * Maps a single cell step (`segment`, `segmentProgress` 0..1) into the
 * grounded 4-frame Shadow Oni walk cycle so each foot lands squarely on each tile.
 */
export function sampleOniWalkStep(
  segment: number,
  segmentProgress: number,
  isLastSegment: boolean = false
): {
  frameName: 'moveTile_0' | 'moveTile_1' | 'moveTile_2' | 'moveTile_3';
  easedProgress: number;
  liftY: number;
  rollDeg: number;
  squashX: number;
  squashY: number;
} {
  const t = Math.max(0, Math.min(1, segmentProgress));
  const even = Math.abs(segment) % 2 === 0;
  // Brief push-off then crisp planted footfall at the end of every cell
  const easedProgress = t < 0.78 ? (t / 0.78) * 0.88 : 0.88 + ((t - 0.78) / 0.22) * 0.12;
  const frameName = even
    ? (t < 0.5 ? 'moveTile_0' : 'moveTile_1')
    : (t < 0.5 ? 'moveTile_2' : 'moveTile_3');
  const strideArc = Math.sin(Math.PI * t);
  const plantPulse = t >= 0.74 ? Math.sin(Math.PI * ((t - 0.74) / 0.26)) : 0;
  const squashMag = isLastSegment ? 0.1 : 0.042;
  const compressMag = isLastSegment ? 0.115 : 0.055;
  return {
    frameName,
    easedProgress,
    // Keep feet grounded: only a subtle 2.2px lift as the knee swings through mid-step
    liftY: -2.2 * strideArc,
    rollDeg: (even ? 1 : -1) * 2.8 * strideArc,
    squashX: 1 + squashMag * plantPulse - 0.015 * strideArc,
    squashY: 1 - compressMag * plantPulse + 0.018 * strideArc,
  };
}

export interface CleanFatalityStageFrames {
  /** Frame from baseAtlas for wind-up / anticipation (no baked pawn victim) */
  windup: string;
  /** Frame from baseAtlas for active strike / lunge / beam charge */
  strike: string;
  /** Frame from baseAtlas for impact climax / victory roar */
  climax: string;
  /** Matching StripMetrics key in GUARDIAN_SPRITE_METRICS */
  windupStrip: AnimationState;
  strikeStrip: AnimationState;
  climaxStrip: AnimationState;
}

/**
 * Clean 3-beat coherent Fatality choreography frames selected exclusively from
 * baseAtlas strips that contain ZERO baked-in chess pawns and ZERO missing-attacker
 * frames, ensuring the real attacker stays visible & grounded against the real victim.
 */
export const GUARDIAN_FATALITY_STAGES: Record<GuardianId, CleanFatalityStageFrames> = {
  'shadow-oni': {
    windup: 'strike_0',
    strike: 'strike_2',
    climax: 'strike_3',
    windupStrip: 'victoryCenter',
    strikeStrip: 'victoryCenter',
    climaxStrip: 'victoryCenter',
  },
  'venomous-wyrm': {
    windup: 'strike_0',
    strike: 'strike_2',
    climax: 'victoryCenter_2',
    windupStrip: 'victoryCenter',
    strikeStrip: 'victoryCenter',
    climaxStrip: 'victoryCenter',
  },
  'solar-phoenix': {
    windup: 'strike_0',
    strike: 'strike_1',
    climax: 'victoryCenter_2',
    windupStrip: 'victoryCenter',
    strikeStrip: 'victoryCenter',
    climaxStrip: 'victoryCenter',
  },
  'chrono-scarab': {
    windup: 'strike_0',
    strike: 'strike_2',
    climax: 'victoryCenter_2',
    windupStrip: 'victoryCenter',
    strikeStrip: 'victoryCenter',
    climaxStrip: 'victoryCenter',
  },
  'void-leviathan': {
    windup: 'strike_0',
    strike: 'strike_2',
    climax: 'victoryCenter_2',
    windupStrip: 'victoryCenter',
    strikeStrip: 'victoryCenter',
    climaxStrip: 'victoryCenter',
  },
  'astral-golem': {
    windup: 'strike_0',
    strike: 'strike_2',
    climax: 'victoryCenter_2',
    windupStrip: 'victoryCenter',
    strikeStrip: 'victoryCenter',
    climaxStrip: 'victoryCenter',
  },
};

export type FatalityBeatMotion =
  | 'crouch'
  | 'charge'
  | 'leap'
  | 'slam'
  | 'roar'
  | 'grin'
  | 'hover'
  | 'swoop'
  | 'dive'
  | 'ascend'
  | 'beam'
  | 'slither'
  | 'lunge'
  | 'coil'
  | 'emerge'
  | 'whirlpool'
  | 'crown';

export type FatalityFxCue = 'windup' | 'approach' | 'apex' | 'impact' | 'show' | 'triumph';

export interface FatalityBeat {
  /** Frame name in baseAtlas (or logical key when customTexture is set) */
  frame: string;
  /** Matching StripMetrics key in GUARDIAN_SPRITE_METRICS */
  strip: AnimationState;
  /** Normalized share of the Fatality duration (all beats sum to 1.0) */
  durationRatio: number;
  /** Short Portuguese label for preview / debug UI */
  label: string;
  /** Choreography motion cue */
  motion: FatalityBeatMotion;
  /** Optional screen shake intensity triggered when entering this beat */
  shake?: number;
  /** Optional custom pedestal-free texture strip (used by Solar Phoenix) */
  customTexture?: 'phoenix-nobase';
  /** Frame index (0..5) inside the custom texture strip */
  customFrameIndex?: number;
  /** Elemental FX phase cue */
  fxCue: FatalityFxCue;
}

export const PHOENIX_NOBASE_TEXTURE_KEY = 'guardian-phoenix-nobase-strip';
export const PHOENIX_NOBASE_STRIP_PATH = './assets/sprites/fatalities/nobase/phoenix-nobase-strip.png';
export const PHOENIX_NOBASE_FRAME_WIDTH = 192;
export const PHOENIX_NOBASE_FRAME_HEIGHT = 150;

export const GUARDIAN_FATALITY_PORTRAIT_PATHS: Record<GuardianId, string> = {
  'shadow-oni': './assets/sprites/fatalities/portraits/shadow-oni-face.png',
  'void-leviathan': './assets/sprites/fatalities/portraits/void-leviathan-face.png',
  'venomous-wyrm': './assets/sprites/fatalities/portraits/venomous-wyrm-face.png',
  'solar-phoenix': './assets/sprites/fatalities/portraits/solar-phoenix-face.png',
  'astral-golem': './assets/sprites/fatalities/portraits/astral-golem-face.png',
  'chrono-scarab': './assets/sprites/fatalities/portraits/chrono-scarab-face.png',
};

/**
 * Full 6-beat cinematic Fatality choreography for every guardian.
 * Every frame comes from baseAtlas (or pedestal-free Phoenix strip), with zero baked chess pawns
 * and zero missing-attacker frames.
 */
export const GUARDIAN_FATALITY_BEATS: Record<GuardianId, FatalityBeat[]> = {
  'shadow-oni': [
    { frame: 'strike_0', strip: 'victoryCenter', durationRatio: 0.14, label: 'Prepara agachado', motion: 'crouch', fxCue: 'windup' },
    { frame: 'moveTile_2', strip: 'moveTile', durationRatio: 0.16, label: 'Avança com o Kanabo', motion: 'charge', fxCue: 'approach' },
    { frame: 'strike_1', strip: 'victoryCenter', durationRatio: 0.16, label: 'Salta para o golpe', motion: 'leap', fxCue: 'apex' },
    { frame: 'strike_2', strip: 'victoryCenter', durationRatio: 0.22, label: 'Impacto sísmico!', motion: 'slam', shake: 0.032, fxCue: 'impact' },
    { frame: 'victoryCenter_1', strip: 'victoryCenter', durationRatio: 0.16, label: 'Ruge após o abate', motion: 'roar', shake: 0.014, fxCue: 'show' },
    { frame: 'strike_3', strip: 'victoryCenter', durationRatio: 0.16, label: 'Sorriso tenebroso', motion: 'grin', fxCue: 'triumph' },
  ],
  'astral-golem': [
    { frame: 'idle_0', strip: 'idle', durationRatio: 0.14, label: 'Núcleo selado', motion: 'coil', fxCue: 'windup' },
    { frame: 'strike_0', strip: 'victoryCenter', durationRatio: 0.15, label: 'Fissura astral', motion: 'crouch', fxCue: 'approach' },
    { frame: 'strike_1', strip: 'victoryCenter', durationRatio: 0.16, label: 'Fragmentos em órbita', motion: 'hover', shake: 0.01, fxCue: 'apex' },
    { frame: 'victoryCenter_2', strip: 'victoryCenter', durationRatio: 0.17, label: 'Coroa de cristais', motion: 'crown', fxCue: 'apex' },
    { frame: 'strike_2', strip: 'victoryCenter', durationRatio: 0.22, label: 'Feixe gravitacional!', motion: 'beam', shake: 0.034, fxCue: 'impact' },
    { frame: 'strike_3', strip: 'victoryCenter', durationRatio: 0.16, label: 'Ruptura cristalina', motion: 'roar', shake: 0.015, fxCue: 'triumph' },
  ],
  'void-leviathan': [
    { frame: 'idle_0', strip: 'idle', durationRatio: 0.14, label: 'Maré desperta', motion: 'emerge', fxCue: 'windup' },
    { frame: 'moveTile_1', strip: 'moveTile', durationRatio: 0.17, label: 'Onda crescente', motion: 'charge', fxCue: 'approach' },
    { frame: 'strike_1', strip: 'victoryCenter', durationRatio: 0.16, label: 'Ataque do tsunami', motion: 'lunge', fxCue: 'apex' },
    { frame: 'strike_2', strip: 'victoryCenter', durationRatio: 0.2, label: 'Inundação abissal!', motion: 'whirlpool', shake: 0.028, fxCue: 'impact' },
    { frame: 'victoryCenter_2', strip: 'victoryCenter', durationRatio: 0.17, label: 'Coroa das marés', motion: 'crown', shake: 0.018, fxCue: 'show' },
    { frame: 'victoryCenter_3', strip: 'victoryCenter', durationRatio: 0.16, label: 'Soberano do oceano', motion: 'roar', fxCue: 'triumph' },
  ],
  'venomous-wyrm': [
    { frame: 'strike_0', strip: 'victoryCenter', durationRatio: 0.14, label: 'Enrodilha no bote', motion: 'coil', fxCue: 'windup' },
    { frame: 'moveTile_1', strip: 'moveTile', durationRatio: 0.16, label: 'Rastejo tóxico', motion: 'slither', fxCue: 'approach' },
    { frame: 'strike_1', strip: 'victoryCenter', durationRatio: 0.15, label: 'Presas abertas', motion: 'lunge', fxCue: 'apex' },
    { frame: 'strike_2', strip: 'victoryCenter', durationRatio: 0.23, label: 'Ácido derrete tudo!', motion: 'beam', shake: 0.024, fxCue: 'impact' },
    { frame: 'victoryCenter_2', strip: 'victoryCenter', durationRatio: 0.16, label: 'Capuz venenoso', motion: 'crown', shake: 0.012, fxCue: 'show' },
    { frame: 'victoryCenter_3', strip: 'victoryCenter', durationRatio: 0.16, label: 'Névoa corrosiva', motion: 'roar', fxCue: 'triumph' },
  ],
  'chrono-scarab': [
    { frame: 'strike_0', strip: 'victoryCenter', durationRatio: 0.14, label: 'Carapaça temporal', motion: 'crouch', fxCue: 'windup' },
    { frame: 'moveTile_1', strip: 'moveTile', durationRatio: 0.16, label: 'Asas douradas abrem', motion: 'hover', fxCue: 'approach' },
    { frame: 'strike_1', strip: 'victoryCenter', durationRatio: 0.17, label: 'Núcleo cronológico', motion: 'charge', fxCue: 'apex' },
    { frame: 'strike_2', strip: 'victoryCenter', durationRatio: 0.2, label: 'Feixe temporal!', motion: 'beam', shake: 0.028, fxCue: 'impact' },
    { frame: 'victoryCenter_2', strip: 'victoryCenter', durationRatio: 0.17, label: 'Halo de engrenagens', motion: 'whirlpool', shake: 0.022, fxCue: 'show' },
    { frame: 'strike_3', strip: 'victoryCenter', durationRatio: 0.16, label: 'Triunfo temporal', motion: 'roar', fxCue: 'triumph' },
  ],
  'solar-phoenix': [
    { frame: 'moveTile_0', strip: 'moveTile', durationRatio: 0.14, label: 'Alça voo solar', motion: 'hover', customTexture: 'phoenix-nobase', customFrameIndex: 0, fxCue: 'windup' },
    { frame: 'moveTile_1', strip: 'moveTile', durationRatio: 0.16, label: 'Rasante flamejante', motion: 'swoop', customTexture: 'phoenix-nobase', customFrameIndex: 1, fxCue: 'approach' },
    { frame: 'moveTile_2', strip: 'moveTile', durationRatio: 0.15, label: 'Giro incandescente', motion: 'swoop', customTexture: 'phoenix-nobase', customFrameIndex: 2, fxCue: 'apex' },
    { frame: 'moveTile_3', strip: 'moveTile', durationRatio: 0.18, label: 'Mergulho meteoro!', motion: 'dive', shake: 0.026, customTexture: 'phoenix-nobase', customFrameIndex: 3, fxCue: 'impact' },
    { frame: 'victoryCenter_2', strip: 'victoryCenter', durationRatio: 0.18, label: 'Mar de fogo!', motion: 'ascend', shake: 0.02, customTexture: 'phoenix-nobase', customFrameIndex: 4, fxCue: 'show' },
    { frame: 'victoryCenter_3', strip: 'victoryCenter', durationRatio: 0.19, label: 'Supernova celestial!', motion: 'roar', shake: 0.032, customTexture: 'phoenix-nobase', customFrameIndex: 5, fxCue: 'triumph' },
  ],
};

export interface GuardianShowcasePoseSpec {
  idleFrame: string;
  highlightFrame: string;
  idleStrip: AnimationState;
  highlightStrip: AnimationState;
  footOriginY: number;
}

/**
 * Menu showcase poses drawn exclusively from each Guardian's single sharp baseAtlas
 * so idle and highlight share the exact same design, size, and grounded foot origin.
 */
export const GUARDIAN_SHOWCASE_POSES: Record<GuardianId, GuardianShowcasePoseSpec> = {
  'chrono-scarab': {
    idleFrame: 'idle_0',
    highlightFrame: 'allyJubilee_1',
    idleStrip: 'idle',
    highlightStrip: 'allyJubilee',
    footOriginY: 0.958,
  },
  'void-leviathan': {
    idleFrame: 'idle_0',
    highlightFrame: 'allyJubilee_1',
    idleStrip: 'idle',
    highlightStrip: 'allyJubilee',
    footOriginY: 0.958,
  },
  'solar-phoenix': {
    idleFrame: 'idle_0',
    highlightFrame: 'strike_3',
    idleStrip: 'idle',
    highlightStrip: 'fatality',
    footOriginY: 0.958,
  },
  'shadow-oni': {
    idleFrame: 'idle_0',
    highlightFrame: 'allyJubilee_1',
    idleStrip: 'idle',
    highlightStrip: 'allyJubilee',
    footOriginY: 0.958,
  },
  'astral-golem': {
    idleFrame: 'idle_0',
    highlightFrame: 'allyJubilee_1',
    idleStrip: 'idle',
    highlightStrip: 'allyJubilee',
    footOriginY: 0.958,
  },
  'venomous-wyrm': {
    idleFrame: 'idle_0',
    highlightFrame: 'allyJubilee_1',
    idleStrip: 'idle',
    highlightStrip: 'allyJubilee',
    footOriginY: 0.958,
  },
};

export function getAtlasTextureKey(id: GuardianId): string {
  return `guardian-atlas-${id}`;
}

export function getFatalitySheetTextureKey(id: GuardianId): string {
  return `guardian-fatality-sheet-${id}`;
}

export function getAtlasJsonPath(imagePath: string): string {
  return imagePath.replace(/\.(?:png|webp)$/i, '.json');
}

function buildLegacyConfig(manifest: GuardianManifest): GuardianConfig {
  const id = manifest.id;
  const frameCount = manifest.animations.fatality.frames;
  const stepDuration = Math.max(180, Math.round(manifest.fatality.durationMs / frameCount));
  const labels = GUARDIAN_FATALITY_LABELS[id];

  const fatalityFrames: FatalityFrameSpec[] = Array.from({ length: frameCount }, (_, idx) => ({
    key: `fatality-${id}-${idx + 1}`,
    path: `./assets/sprites/fatalities/${id}_frame_${idx + 1}.png`,
    durationMs: stepDuration,
    label: labels[idx] || `Etapa ${idx + 1}`,
  }));

  return {
    id,
    styleId: GUARDIAN_TO_STYLE[id],
    nome: manifest.name,
    subtitulo: GUARDIAN_SUBTITLES[id],
    realm: manifest.realm,
    raridade: manifest.rarity,
    corPrimaria: manifest.colors.primary,
    corSecundaria: manifest.colors.secondary,
    corVfx: manifest.colors.vfx,
    corPrimariaHex: parseHexColor(manifest.colors.vfx || manifest.colors.primary),
    corSecundariaHex: parseHexColor(manifest.colors.secondary),
    estados: {
      idle: `./assets/sprites/guardians/${id}_idle.png`,
      attack1: `./assets/sprites/guardians/${id}_idle.png`,
      attack2: `./assets/sprites/guardians/${id}_idle.png`,
      skill: `./assets/sprites/guardians/${id}_idle.png`,
      hero: `./assets/sprites/guardians/${id}_hero.png`,
    },
    assets: manifest.assets,
    animations: manifest.animations,
    spriteMetrics: GUARDIAN_SPRITE_METRICS[id],
    fatalityFrames,
    fatalityId: manifest.fatality.id,
    fatalityNome: manifest.fatality.name,
    fatalityDesc: GUARDIAN_FATALITY_DESCS[id],
    duracaoMs: manifest.fatality.durationMs,
    cameraPreset: mapCameraPreset(manifest.fatality.cameraPreset),
    hitstopMs: manifest.fatality.hitstopMs,
    sfxKey: manifest.fatality.sfxKey as FatalitySfxKey,
  };
}

export const GUARDIANS_CONFIG: GuardianConfig[] = GUARDIAN_IDS.map((id) =>
  buildLegacyConfig(GUARDIANS_MANIFEST[id])
);

export const GUARDIANS_BY_ID: Record<GuardianId, GuardianConfig> = GUARDIANS_CONFIG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GuardianId, GuardianConfig>
);

export const GUARDIANS_BY_STYLE: Record<PieceStyleId, GuardianConfig> = GUARDIANS_CONFIG.reduce(
  (acc, item) => {
    acc[item.styleId] = item;
    return acc;
  },
  {} as Record<PieceStyleId, GuardianConfig>
);

export function normalizeGuardianId(raw?: string | null): GuardianId {
  if (!raw) return 'chrono-scarab';
  const trimmed = raw.trim();
  if (trimmed in GUARDIANS_MANIFEST) {
    return trimmed as GuardianId;
  }
  const upper = trimmed.toUpperCase() as PieceStyleId;
  if (upper in STYLE_TO_GUARDIAN_ID) {
    return STYLE_TO_GUARDIAN_ID[upper];
  }
  return 'chrono-scarab';
}

export function toPieceStyleId(guardianOrStyle?: string | null): PieceStyleId {
  const gid = normalizeGuardianId(guardianOrStyle);
  return GUARDIAN_TO_STYLE[gid];
}

export function getGuardianManifest(guardianOrStyle?: string | null): GuardianManifest {
  const gid = normalizeGuardianId(guardianOrStyle);
  return GUARDIANS_MANIFEST[gid];
}

export function getGuardianConfig(guardianOrStyle?: string | null): GuardianConfig {
  const gid = normalizeGuardianId(guardianOrStyle);
  return GUARDIANS_BY_ID[gid];
}
