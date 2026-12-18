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
      baseAtlas: '/assets/sprites/guardians/chrono-scarab-atlas.png',
      fatalitySheet: '/assets/sprites/fatalities/chrono-scarab-fatality.png',
    },
    animations: {
      idle: { key: 'scarab_idle', durationMs: 1200, loop: true, frames: 4 },
      offArena: { key: 'scarab_yard_wait', durationMs: 1400, loop: true, frames: 4 },
      moveTile: { key: 'scarab_temporal_dash', durationMs: 420, loop: false, frames: 5, sfxKey: 'sfx_scarab_dash' },
      victoryCenter: { key: 'scarab_victory_ascension', durationMs: 1800, loop: false, frames: 4, sfxKey: 'sfx_scarab_win' },
      allyJubilee: { key: 'scarab_ally_cheer', durationMs: 900, loop: false, frames: 4, sfxKey: 'sfx_jubilee_chime' },
      fatality: { key: 'scarab_fatality', durationMs: 2200, loop: false, frames: 5, sfxKey: 'sfx_scarab_beam' },
    },
    fatality: {
      id: 'temporal-disintegration',
      name: 'Temporal Disintegration',
      durationMs: 2200,
      hitstopMs: 120,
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
      baseAtlas: '/assets/sprites/guardians/void-leviathan-atlas.png',
      fatalitySheet: '/assets/sprites/fatalities/void-leviathan-fatality.png',
    },
    animations: {
      idle: { key: 'leviathan_idle', durationMs: 1300, loop: true, frames: 4 },
      offArena: { key: 'leviathan_submerged_ripple', durationMs: 1500, loop: true, frames: 4 },
      moveTile: { key: 'leviathan_wave_surge', durationMs: 460, loop: false, frames: 4, sfxKey: 'sfx_leviathan_wave' },
      victoryCenter: { key: 'leviathan_abyssal_crown', durationMs: 1900, loop: false, frames: 4, sfxKey: 'sfx_leviathan_win' },
      allyJubilee: { key: 'leviathan_splash_celebration', durationMs: 950, loop: false, frames: 4, sfxKey: 'sfx_jubilee_splash' },
      fatality: { key: 'leviathan_fatality', durationMs: 2400, loop: false, frames: 6, sfxKey: 'sfx_leviathan_whirlpool' },
    },
    fatality: {
      id: 'abyssal-whirlpool',
      name: 'Abyssal Whirlpool',
      durationMs: 2400,
      hitstopMs: 130,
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
      baseAtlas: '/assets/sprites/guardians/solar-phoenix-atlas.png',
      fatalitySheet: '/assets/sprites/fatalities/solar-phoenix-fatality.png',
    },
    animations: {
      idle: { key: 'phoenix_idle', durationMs: 1100, loop: true, frames: 5 },
      offArena: { key: 'phoenix_ember_roost', durationMs: 1400, loop: true, frames: 4 },
      moveTile: { key: 'phoenix_winged_glide', durationMs: 400, loop: false, frames: 4, sfxKey: 'sfx_phoenix_flap' },
      victoryCenter: { key: 'phoenix_solar_ascension', durationMs: 2000, loop: false, frames: 4, sfxKey: 'sfx_phoenix_win' },
      allyJubilee: { key: 'phoenix_firework_roar', durationMs: 950, loop: false, frames: 4, sfxKey: 'sfx_jubilee_firework' },
      fatality: { key: 'phoenix_fatality', durationMs: 2500, loop: false, frames: 6, sfxKey: 'sfx_phoenix_supernova' },
    },
    fatality: {
      id: 'supernova-incineration',
      name: 'Supernova Incineration',
      durationMs: 2500,
      hitstopMs: 120,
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
      baseAtlas: '/assets/sprites/guardians/shadow-oni-atlas.png',
      fatalitySheet: '/assets/sprites/fatalities/shadow-oni-fatality.png',
    },
    animations: {
      idle: { key: 'oni_idle', durationMs: 1200, loop: true, frames: 3 },
      offArena: { key: 'oni_crouch_taunt', durationMs: 1450, loop: true, frames: 3 },
      moveTile: { key: 'oni_heavy_leap', durationMs: 480, loop: false, frames: 4, sfxKey: 'sfx_oni_stomp' },
      victoryCenter: { key: 'oni_war_banner', durationMs: 1850, loop: false, frames: 3, sfxKey: 'sfx_oni_win' },
      allyJubilee: { key: 'oni_kanabo_raise', durationMs: 900, loop: false, frames: 4, sfxKey: 'sfx_jubilee_roar' },
      fatality: { key: 'oni_fatality', durationMs: 2100, loop: false, frames: 4, sfxKey: 'sfx_oni_slam' },
    },
    fatality: {
      id: 'kanabo-slam',
      name: 'Kanabo Slam',
      durationMs: 2100,
      hitstopMs: 150,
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
      baseAtlas: '/assets/sprites/guardians/astral-golem-atlas.png',
      fatalitySheet: '/assets/sprites/fatalities/astral-golem-fatality.png',
    },
    animations: {
      idle: { key: 'golem_idle', durationMs: 1400, loop: true, frames: 4 },
      offArena: { key: 'golem_dormant_core', durationMs: 1600, loop: true, frames: 4 },
      moveTile: { key: 'golem_gravity_hop', durationMs: 500, loop: false, frames: 4, sfxKey: 'sfx_golem_thud' },
      victoryCenter: { key: 'golem_astral_crown', durationMs: 2100, loop: false, frames: 4, sfxKey: 'sfx_golem_win' },
      allyJubilee: { key: 'golem_crystal_cheer', durationMs: 950, loop: false, frames: 4, sfxKey: 'sfx_jubilee_crystal' },
      fatality: { key: 'golem_fatality', durationMs: 2350, loop: false, frames: 6, sfxKey: 'sfx_golem_implosion' },
    },
    fatality: {
      id: 'gravity-implosion',
      name: 'Gravity Implosion',
      durationMs: 2350,
      hitstopMs: 140,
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
      baseAtlas: '/assets/sprites/guardians/venomous-wyrm-atlas.png',
      fatalitySheet: '/assets/sprites/fatalities/venomous-wyrm-fatality.png',
    },
    animations: {
      idle: { key: 'wyrm_idle', durationMs: 1250, loop: true, frames: 4 },
      offArena: { key: 'wyrm_vine_coil', durationMs: 1550, loop: true, frames: 4 },
      moveTile: { key: 'wyrm_slither_dash', durationMs: 410, loop: false, frames: 5, sfxKey: 'sfx_wyrm_slither' },
      victoryCenter: { key: 'wyrm_emerald_bloom', durationMs: 1850, loop: false, frames: 4, sfxKey: 'sfx_wyrm_win' },
      allyJubilee: { key: 'wyrm_venom_roar', durationMs: 900, loop: false, frames: 4, sfxKey: 'sfx_jubilee_hiss' },
      fatality: { key: 'wyrm_fatality', durationMs: 2300, loop: false, frames: 6, sfxKey: 'sfx_wyrm_acid' },
    },
    fatality: {
      id: 'toxic-constriction-breath',
      name: 'Toxic Constriction & Breath',
      durationMs: 2300,
      hitstopMs: 110,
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
      return { zoom: 1.4, shakeIntensity: 0.024, shakeDurationMs: 460, vignetteAlpha: 0.76 };
    case 'vertical-pillar':
      return { zoom: 1.42, shakeIntensity: 0.025, shakeDurationMs: 480, vignetteAlpha: 0.72 };
    case 'dramatic-shake':
      return { zoom: 1.44, shakeIntensity: 0.028, shakeDurationMs: 500, vignetteAlpha: 0.78 };
    case 'zoom-pan':
    default:
      return { zoom: 1.38, shakeIntensity: 0.022, shakeDurationMs: 420, vignetteAlpha: 0.72 };
  }
}

export function getAtlasTextureKey(id: GuardianId): string {
  return `guardian-atlas-${id}`;
}

export function getFatalitySheetTextureKey(id: GuardianId): string {
  return `guardian-fatality-sheet-${id}`;
}

export function getAtlasJsonPath(pngPath: string): string {
  return pngPath.replace(/\.png$/i, '.json');
}

function buildLegacyConfig(manifest: GuardianManifest): GuardianConfig {
  const id = manifest.id;
  const frameCount = manifest.animations.fatality.frames;
  const stepDuration = Math.max(180, Math.round(manifest.fatality.durationMs / frameCount));
  const labels = GUARDIAN_FATALITY_LABELS[id];

  const fatalityFrames: FatalityFrameSpec[] = Array.from({ length: frameCount }, (_, idx) => ({
    key: `fatality-${id}-${idx + 1}`,
    path: `/assets/sprites/fatalities/${id}_frame_${idx + 1}.png`,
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
      idle: `/assets/sprites/guardians/${id}_idle.png`,
      attack1: `/assets/sprites/guardians/${id}_idle.png`,
      attack2: `/assets/sprites/guardians/${id}_idle.png`,
      skill: `/assets/sprites/guardians/${id}_idle.png`,
      hero: `/assets/sprites/guardians/${id}_hero.png`,
    },
    assets: manifest.assets,
    animations: manifest.animations,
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
