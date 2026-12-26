/**
 * Audio Asset Manifest — Maps SFX keys to OGG/MP3 file paths
 * Fallback: Web Audio synthesis if file not found
 * All paths relative to public/assets/audio/
 */

export interface AudioAsset {
  ogg: string; // Primary format (better compression)
  mp3: string; // Fallback for older browsers
  duration: number; // ms
  volume: number; // 0..1
}

export const AUDIO_MANIFEST: Record<string, AudioAsset> = {
  // UI/Gameplay
  button: {
    ogg: 'sfx/button.ogg',
    mp3: 'sfx/button.mp3',
    duration: 120,
    volume: 0.7,
  },
  diceRoll: {
    ogg: 'sfx/dice-roll.ogg',
    mp3: 'sfx/dice-roll.mp3',
    duration: 440,
    volume: 0.94,
  },
  diceResult: {
    ogg: 'sfx/dice-result.ogg',
    mp3: 'sfx/dice-result.mp3',
    duration: 240,
    volume: 0.86,
  },
  pieceMove: {
    ogg: 'sfx/piece-move.ogg',
    mp3: 'sfx/piece-move.mp3',
    duration: 300,
    volume: 0.6,
  },
  pieceLand: {
    ogg: 'sfx/piece-land.ogg',
    mp3: 'sfx/piece-land.mp3',
    duration: 200,
    volume: 0.7,
  },
  safeTile: {
    ogg: 'sfx/safe-tile.ogg',
    mp3: 'sfx/safe-tile.mp3',
    duration: 350,
    volume: 0.6,
  },
  capture: {
    ogg: 'sfx/capture.ogg',
    mp3: 'sfx/capture.mp3',
    duration: 400,
    volume: 0.85,
  },

  // Guardian Movement/Idle
  sfx_scarab_dash: {
    ogg: 'guardians/scarab-dash.ogg',
    mp3: 'guardians/scarab-dash.mp3',
    duration: 360,
    volume: 0.75,
  },
  sfx_leviathan_wave: {
    ogg: 'guardians/leviathan-wave.ogg',
    mp3: 'guardians/leviathan-wave.mp3',
    duration: 410,
    volume: 0.8,
  },
  sfx_phoenix_flap: {
    ogg: 'guardians/phoenix-flap.ogg',
    mp3: 'guardians/phoenix-flap.mp3',
    duration: 360,
    volume: 0.7,
  },
  sfx_oni_stomp: {
    ogg: 'guardians/oni-stomp.ogg',
    mp3: 'guardians/oni-stomp.mp3',
    duration: 380,
    volume: 0.8,
  },
  sfx_golem_thud: {
    ogg: 'guardians/golem-thud.ogg',
    mp3: 'guardians/golem-thud.mp3',
    duration: 400,
    volume: 0.85,
  },
  sfx_wyrm_slither: {
    ogg: 'guardians/wyrm-slither.ogg',
    mp3: 'guardians/wyrm-slither.mp3',
    duration: 420,
    volume: 0.65,
  },

  // Victory/Celebration
  sfx_scarab_win: {
    ogg: 'guardians/scarab-win.ogg',
    mp3: 'guardians/scarab-win.mp3',
    duration: 1350,
    volume: 0.9,
  },
  sfx_leviathan_win: {
    ogg: 'guardians/leviathan-win.ogg',
    mp3: 'guardians/leviathan-win.mp3',
    duration: 1400,
    volume: 0.9,
  },
  sfx_phoenix_win: {
    ogg: 'guardians/phoenix-win.ogg',
    mp3: 'guardians/phoenix-win.mp3',
    duration: 1300,
    volume: 0.9,
  },
  sfx_oni_win: {
    ogg: 'guardians/oni-win.ogg',
    mp3: 'guardians/oni-win.mp3',
    duration: 1280,
    volume: 0.9,
  },
  sfx_golem_win: {
    ogg: 'guardians/golem-win.ogg',
    mp3: 'guardians/golem-win.mp3',
    duration: 1420,
    volume: 0.9,
  },
  sfx_wyrm_win: {
    ogg: 'guardians/wyrm-win.ogg',
    mp3: 'guardians/wyrm-win.mp3',
    duration: 1350,
    volume: 0.9,
  },

  // Fatality/Ultimate
  sfx_fatality_temporal: {
    ogg: 'fatalities/temporal-disintegration.ogg',
    mp3: 'fatalities/temporal-disintegration.mp3',
    duration: 2950,
    volume: 0.98,
  },
  sfx_fatality_abyss: {
    ogg: 'fatalities/abyssal-whirlpool.ogg',
    mp3: 'fatalities/abyssal-whirlpool.mp3',
    duration: 2950,
    volume: 0.98,
  },
  sfx_fatality_supernova: {
    ogg: 'fatalities/supernova-incineration.ogg',
    mp3: 'fatalities/supernova-incineration.mp3',
    duration: 2950,
    volume: 0.98,
  },
  sfx_fatality_kanabo: {
    ogg: 'fatalities/kanabo-devastation.ogg',
    mp3: 'fatalities/kanabo-devastation.mp3',
    duration: 2950,
    volume: 0.98,
  },
  sfx_fatality_gravity: {
    ogg: 'fatalities/gravity-collapse.ogg',
    mp3: 'fatalities/gravity-collapse.mp3',
    duration: 2950,
    volume: 0.98,
  },
  sfx_fatality_acid: {
    ogg: 'fatalities/acid-dissolution.ogg',
    mp3: 'fatalities/acid-dissolution.mp3',
    duration: 2950,
    volume: 0.98,
  },

  // Jubilee/Cheer
  sfx_jubilee_chime: {
    ogg: 'sfx/jubilee-chime.ogg',
    mp3: 'sfx/jubilee-chime.mp3',
    duration: 900,
    volume: 0.8,
  },
  sfx_jubilee_splash: {
    ogg: 'sfx/jubilee-splash.ogg',
    mp3: 'sfx/jubilee-splash.mp3',
    duration: 950,
    volume: 0.8,
  },
  sfx_jubilee_firework: {
    ogg: 'sfx/jubilee-firework.ogg',
    mp3: 'sfx/jubilee-firework.mp3',
    duration: 950,
    volume: 0.85,
  },
  sfx_jubilee_roar: {
    ogg: 'sfx/jubilee-roar.ogg',
    mp3: 'sfx/jubilee-roar.mp3',
    duration: 1100,
    volume: 0.9,
  },
  sfx_jubilee_crystal: {
    ogg: 'sfx/jubilee-crystal.ogg',
    mp3: 'sfx/jubilee-crystal.mp3',
    duration: 920,
    volume: 0.8,
  },
  sfx_jubilee_hiss: {
    ogg: 'sfx/jubilee-hiss.ogg',
    mp3: 'sfx/jubilee-hiss.mp3',
    duration: 880,
    volume: 0.75,
  },

  // Power/Status Effects
  shield: {
    ogg: 'sfx/shield.ogg',
    mp3: 'sfx/shield.mp3',
    duration: 350,
    volume: 0.8,
  },
  boost: {
    ogg: 'sfx/boost.ogg',
    mp3: 'sfx/boost.mp3',
    duration: 400,
    volume: 0.8,
  },
  reroll: {
    ogg: 'sfx/reroll.ogg',
    mp3: 'sfx/reroll.mp3',
    duration: 450,
    volume: 0.85,
  },
  freeze: {
    ogg: 'sfx/freeze.ogg',
    mp3: 'sfx/freeze.mp3',
    duration: 380,
    volume: 0.7,
  },
  powerUse: {
    ogg: 'sfx/power-use.ogg',
    mp3: 'sfx/power-use.mp3',
    duration: 500,
    volume: 0.85,
  },
  powerShieldBlock: {
    ogg: 'sfx/power-shield-block.ogg',
    mp3: 'sfx/power-shield-block.mp3',
    duration: 420,
    volume: 0.8,
  },
  powerSwap: {
    ogg: 'sfx/power-swap.ogg',
    mp3: 'sfx/power-swap.mp3',
    duration: 380,
    volume: 0.75,
  },

  // Game States
  timer: {
    ogg: 'sfx/timer.ogg',
    mp3: 'sfx/timer.mp3',
    duration: 150,
    volume: 0.6,
  },
  finish: {
    ogg: 'sfx/finish.ogg',
    mp3: 'sfx/finish.mp3',
    duration: 1200,
    volume: 0.9,
  },
  victory: {
    ogg: 'sfx/victory.ogg',
    mp3: 'sfx/victory.mp3',
    duration: 2000,
    volume: 1.0,
  },
  confettiPop: {
    ogg: 'sfx/confetti-pop.ogg',
    mp3: 'sfx/confetti-pop.mp3',
    duration: 500,
    volume: 0.8,
  },

  // Beam/Impact (Fatality specific)
  sfx_scarab_beam: {
    ogg: 'guardians/scarab-beam.ogg',
    mp3: 'guardians/scarab-beam.mp3',
    duration: 2200,
    volume: 0.92,
  },
  sfx_leviathan_whirlpool: {
    ogg: 'guardians/leviathan-whirlpool.ogg',
    mp3: 'guardians/leviathan-whirlpool.mp3',
    duration: 2200,
    volume: 0.92,
  },
  sfx_phoenix_supernova: {
    ogg: 'guardians/phoenix-supernova.ogg',
    mp3: 'guardians/phoenix-supernova.mp3',
    duration: 2200,
    volume: 0.95,
  },
  sfx_oni_slam: {
    ogg: 'guardians/oni-slam.ogg',
    mp3: 'guardians/oni-slam.mp3',
    duration: 2200,
    volume: 0.92,
  },
  sfx_golem_implosion: {
    ogg: 'guardians/golem-implosion.ogg',
    mp3: 'guardians/golem-implosion.mp3',
    duration: 2200,
    volume: 0.95,
  },
  sfx_wyrm_acid: {
    ogg: 'guardians/wyrm-acid.ogg',
    mp3: 'guardians/wyrm-acid.mp3',
    duration: 2200,
    volume: 0.88,
  },
};

export function getAudioAssetPath(key: string, format: 'ogg' | 'mp3' = 'ogg'): string | null {
  const asset = AUDIO_MANIFEST[key];
  if (!asset) return null;
  return `./assets/audio/${format === 'ogg' ? asset.ogg : asset.mp3}`;
}

export function getAudioAssetDuration(key: string): number {
  return AUDIO_MANIFEST[key]?.duration || 0;
}

export function getAudioAssetVolume(key: string): number {
  return AUDIO_MANIFEST[key]?.volume || 0.8;
}
