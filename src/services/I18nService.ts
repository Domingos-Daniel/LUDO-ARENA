import { GuardianId, normalizeGuardianId } from '../game/board/guardians.config';
import { GameModeType } from '../game/core/GameConfig';
import { StorageService } from './StorageService';

export type AppLanguage = 'pt-BR' | 'en-US';

export interface LocalizedGuardianCopy {
  name: string;
  subtitle: string;
  realm: string;
  rarity: string;
  fatalityName: string;
  fatalityDesc: string;
  beatLabels: string[];
}

export const FLAG_PT_SVG = `
  <svg class="lang-flag-svg" width="28" height="20" viewBox="0 0 28 20" aria-hidden="true">
    <defs>
      <clipPath id="clip-pt-flag">
        <rect width="28" height="20" rx="3" ry="3"/>
      </clipPath>
    </defs>
    <g clip-path="url(#clip-pt-flag)">
      <rect width="11" height="20" x="0" y="0" fill="#15803d"/>
      <rect width="17" height="20" x="11" y="0" fill="#dc2626"/>
      <circle cx="11" cy="10" r="4.6" fill="#facc15" stroke="#ca8a04" stroke-width="0.8"/>
      <path d="M9.2 8.1h3.6v2.2c0 1.2-.8 2.1-1.8 2.5-1-.4-1.8-1.3-1.8-2.5V8.1z" fill="#ffffff" stroke="#1e3a8a" stroke-width="0.7"/>
      <circle cx="11" cy="10.2" r="0.7" fill="#1e3a8a"/>
    </g>
    <rect width="27" height="19" x="0.5" y="0.5" rx="2.8" fill="none" stroke="rgba(255,255,255,0.28)"/>
  </svg>
`;

export const FLAG_EN_SVG = `
  <svg class="lang-flag-svg" width="28" height="20" viewBox="0 0 28 20" aria-hidden="true">
    <defs>
      <clipPath id="clip-en-flag">
        <rect width="28" height="20" rx="3" ry="3"/>
      </clipPath>
    </defs>
    <g clip-path="url(#clip-en-flag)">
      <rect width="28" height="20" fill="#1e3a8a"/>
      <path d="M0 0L28 20M28 0L0 20" stroke="#ffffff" stroke-width="3.6"/>
      <path d="M0 0L28 20M28 0L0 20" stroke="#dc2626" stroke-width="1.6"/>
      <path d="M14 0V20M0 10H28" stroke="#ffffff" stroke-width="5.2"/>
      <path d="M14 0V20M0 10H28" stroke="#dc2626" stroke-width="3"/>
    </g>
    <rect width="27" height="19" x="0.5" y="0.5" rx="2.8" fill="none" stroke="rgba(255,255,255,0.28)"/>
  </svg>
`;

const GUARDIAN_TRANSLATIONS: Record<AppLanguage, Record<GuardianId, LocalizedGuardianCopy>> = {
  'pt-BR': {
    'chrono-scarab': {
      name: 'Escaravelho Cronos',
      subtitle: 'Guardião Temporal',
      realm: 'Temporal',
      rarity: 'Épica',
      fatalityName: 'Desintegração Temporal',
      fatalityDesc: 'Dispara feixe temporal azul e dourado que desintegra o alvo em engrenagens e poeira.',
      beatLabels: [
        'Carapaça temporal',
        'Asas douradas abrem',
        'Tempestade de areia',
        'Poeira & engrenagens!',
        'Feixes cronológicos',
        'Triunfo temporal',
      ],
    },
    'void-leviathan': {
      name: 'Leviatã do Abismo',
      subtitle: 'Soberano do Abismo',
      realm: 'Abismo',
      rarity: 'Épica',
      fatalityName: 'Redemoinho Abissal',
      fatalityDesc: 'Invoca erupção aquática e redemoinho abissal que suga o inimigo entre estilhaços escuros.',
      beatLabels: [
        'Maré desperta',
        'Onda crescente',
        'Ataque do tsunami',
        'Inundação abissal!',
        'Coroa das marés',
        'Soberano do oceano',
      ],
    },
    'solar-phoenix': {
      name: 'Fênix Solar',
      subtitle: 'Incineradora Celeste',
      realm: 'Solar',
      rarity: 'Mítica',
      fatalityName: 'Incineração Supernova',
      fatalityDesc: 'Ergue um tornado de fogo culminando em um pilar supernova e explosão radial de brasas.',
      beatLabels: [
        'Alça voo solar',
        'Rasante flamejante',
        'Giro incandescente',
        'Mergulho meteoro!',
        'Mar de fogo!',
        'Supernova celestial!',
      ],
    },
    'shadow-oni': {
      name: 'Oni das Sombras',
      subtitle: 'Colosso das Sombras',
      realm: 'Sombrio',
      rarity: 'Épica',
      fatalityName: 'Golpe Kanabo Sísmico',
      fatalityDesc: 'Golpe sísmico colossal com clava Kanabo, raios roxos e rachaduras brutais no piso.',
      beatLabels: [
        'Prepara agachado',
        'Corre erguendo o Kanabo',
        'Salta para o golpe',
        'Impacto sísmico!',
        'Ruge após o abate',
        'Sorriso tenebroso',
      ],
    },
    'astral-golem': {
      name: 'Golem Astral',
      subtitle: 'Titã de Ametista',
      realm: 'Astral',
      rarity: 'Mítica',
      fatalityName: 'Implosão Gravitacional',
      fatalityDesc: 'Anéis gravitacionais comprimem o oponente antes de estilhaçá-lo em cristais de ametista.',
      beatLabels: [
        'Núcleo selado',
        'Fissura astral',
        'Fragmentos em órbita',
        'Coroa de cristais',
        'Feixe gravitacional!',
        'Ruptura cristalina',
      ],
    },
    'venomous-wyrm': {
      name: 'Serpe Venenosa',
      subtitle: 'Serpente Cáustica',
      realm: 'Pantanal',
      rarity: 'Rara',
      fatalityName: 'Constrição & Baforada Ácida',
      fatalityDesc: 'Esmaga o inimigo em constrição e o dissolve com baforada ácida em névoa verde.',
      beatLabels: [
        'Enrodilha no bote',
        'Rastejo tóxico',
        'Presas abertas',
        'Ácido derrete tudo!',
        'Lótus venenoso',
        'Névoa corrosiva',
      ],
    },
  },
  'en-US': {
    'chrono-scarab': {
      name: 'Chrono-Scarab',
      subtitle: 'Temporal Guardian',
      realm: 'Temporal',
      rarity: 'Epic',
      fatalityName: 'Temporal Disintegration',
      fatalityDesc: 'Fires a blue-and-gold temporal beam that disintegrates the target into gears and sand.',
      beatLabels: [
        'Temporal carapace',
        'Golden wings unfurl',
        'Chrono sandstorm',
        'Dust & clockwork!',
        'Chronological beams',
        'Temporal triumph',
      ],
    },
    'void-leviathan': {
      name: 'Void Leviathan',
      subtitle: 'Sovereign of the Abyss',
      realm: 'Abyss',
      rarity: 'Epic',
      fatalityName: 'Abyssal Whirlpool',
      fatalityDesc: 'Summons a hydro eruption and abyssal whirlpool that drags the enemy into dark shards.',
      beatLabels: [
        'Tide awakens',
        'Rising surge',
        'Tsunami strike',
        'Abyssal flood!',
        'Crown of tides',
        'Ocean sovereign',
      ],
    },
    'solar-phoenix': {
      name: 'Solar Phoenix',
      subtitle: 'Celestial Incinerator',
      realm: 'Solar',
      rarity: 'Mythic',
      fatalityName: 'Supernova Incineration',
      fatalityDesc: 'Raises a vortex of fire culminating in a supernova pillar and radial ember burst.',
      beatLabels: [
        'Solar takeoff',
        'Blazing swoop',
        'Incandescent spin',
        'Meteor dive!',
        'Sea of fire!',
        'Celestial supernova!',
      ],
    },
    'shadow-oni': {
      name: 'Shadow Oni',
      subtitle: 'Shadow Colossus',
      realm: 'Shadow',
      rarity: 'Epic',
      fatalityName: 'Kanabo Slam',
      fatalityDesc: 'Colossal seismic strike with a Kanabo club, purple lightning, and brutal floor cracks.',
      beatLabels: [
        'Crouched windup',
        'Charging with Kanabo',
        'Leaping strike',
        'Seismic impact!',
        'Post-kill roar',
        'Sinister grin',
      ],
    },
    'astral-golem': {
      name: 'Astral Golem',
      subtitle: 'Amethyst Titan',
      realm: 'Astral',
      rarity: 'Mythic',
      fatalityName: 'Gravity Implosion',
      fatalityDesc: 'Gravitational rings crush the opponent before shattering them into amethyst crystals.',
      beatLabels: [
        'Core sealed',
        'Astral rift',
        'Orbiting shards',
        'Crystal crown',
        'Gravity beam!',
        'Crystal rupture',
      ],
    },
    'venomous-wyrm': {
      name: 'Venomous Wyrm',
      subtitle: 'Caustic Serpent',
      realm: 'Mire',
      rarity: 'Rare',
      fatalityName: 'Toxic Constriction & Breath',
      fatalityDesc: 'Crushes the target in constriction and dissolves them with acid breath in green mist.',
      beatLabels: [
        'Coiling ambush',
        'Toxic slither',
        'Fangs bared',
        'Acid melts everything!',
        'Venomous lotus',
        'Corrosive mist',
      ],
    },
  },
};

const DICTIONARIES = {
  'pt-BR': {
    // Common
    back: 'Voltar',
    save: 'Salvar',
    close: 'Fechar',
    continue: 'Continuar',
    defaultPlayerName: 'Jogador 1',
    you: 'Você',
    bot: 'Bot',
    winsShort: 'vitórias',
    matchesShort: 'partidas',
    // Main Menu
    menuTagline: 'Batalha dos Seis Guardiões',
    menuPlay: 'Jogar',
    menuModes: 'Modos',
    menuGuardians: 'Guardiões',
    menuProfile: 'Perfil',
    menuSettings: 'Ajustes',
    menuMusicOnAria: 'Silenciar trilha sonora',
    menuMusicOffAria: 'Ativar trilha sonora',
    menuMusicTitle: 'Trilha Sonora',
    menuProfileAria: 'Abrir perfil e estatísticas',
    menuSettingsAria: 'Configurações',
    menuGuardianCurrent: 'Guardião Atual',
    menuTapToAnimate: 'Toque no guardião para animar',
    menuPrevGuardian: 'Guardião anterior',
    menuNextGuardian: 'Próximo guardião',
    menuChooseGuardian: 'Escolher guardião ativo',
    menuPreviewFatality: 'Despertar golpe supremo',
    fatalityRevealTitle: 'GOLPE SUPREMO',
    menuReplayFatality: 'Reiniciar Golpe',
    menuPhaseLabel: 'Fase',
    // Mode Select
    modesTitle: 'Modos de Jogo',
    modesSubtitle: 'Escolha o formato da partida',
    modeClassicTitle: 'Clássico',
    modeClassicSub: 'Regras tradicionais completas',
    modeClassicDesc: '4 peões por jogador, saída com 6, barreiras duplas, 8 casas seguras, capturas e chegada exata ao centro.',
    modeClassicTag: 'Recomendado',
    modeQuickTitle: 'Rápido',
    modeQuickSub: 'Partidas ágeis',
    modeQuickDesc: '2 peões por jogador para confrontos diretos e dinâmicos em menos tempo, mantendo todas as regras.',
    modeQuickTag: 'Disponível',
    modeBlitzTitle: 'Blitz',
    modeBlitzSub: 'Turnos cronometrados',
    modeBlitzDesc: 'Relógio de 15 segundos por jogada para decisões rápidas sob pressão na mesa.',
    modeBlitzTag: 'Disponível',
    modePowerTitle: 'Poderes',
    modePowerSub: 'Casas arcanas dos Guardiões',
    modePowerDesc: 'Cada território tem 3 casas especiais. Algumas ajudam; outras atrasam qualquer jogador, até o dono do território.',
    modePowerTag: 'Disponível',
    modeTournamentTitle: 'Torneio',
    modeTournamentSub: 'Copa em 3 fases',
    modeTournamentDesc: 'Vença para avançar. Em mesas de 3 ou 4, os 2 primeiros passam; em duelos, passa o vencedor. O último da primeira fase tem uma segunda chance.',
    modeTournamentTag: 'Novo',
    modeResumeTournamentBtn: 'Retomar Torneio ({stage})',
    modeResumeTournamentSub: 'Você tem uma copa em andamento salva neste dispositivo.',
    modeSoonToast: 'O modo {mode} será desbloqueado na próxima fase.',
    // Player Setup & Power Selector
    setupTitle: 'Configurar Mesa',
    setupSubtitle: 'Modo {mode} · Escolha jogadores e guardiões',
    setupParticipants: 'Participantes na Mesa',
    setupPlayersCount: '{count} Jogadores',
    setupSeatsTitle: 'Jogadores e Guardiões',
    setupPowerHandTitle: 'Casas especiais',
    setupPowerHandSub: 'Não há escolhas antes da partida. Os efeitos acontecem ao parar numa casa especial.',
    setupPowerTerrainHint: 'Há 3 casas especiais em cada território. Podem ajudar ou atrasar qualquer jogador, até o dono.',
    powerTerrainNameBOOST: 'Impulso',
    powerTerrainNameSHIELD: 'Escudo',
    powerTerrainNameWALL: 'Muralha',
    powerTerrainNameTRAP: 'Armadilha',
    powerTerrainNamePOISON: 'Veneno',
    powerTerrainNamePORTAL: 'Portal sombra',
    powerTerrainHelpBOOST: 'Avança mais 2 casas. Afeta qualquer peça que parar aqui.',
    powerTerrainHelpSHIELD: 'Bloqueia uma captura. Afeta qualquer peça que parar aqui.',
    powerTerrainHelpWALL: 'Bloqueia a passagem dos rivais até à próxima vez do dono da peça.',
    powerTerrainHelpTRAP: 'Recua 2 casas. Pode atingir qualquer jogador, até o dono do território.',
    powerTerrainHelpPOISON: 'Na próxima vez, esta peça não pode avançar. Podes mover outra peça.',
    powerTerrainHelpPORTAL: 'Teleporta a peça para outro ponto da arena. Pode avançar ou recuar.',
    setupStartMatch: 'Iniciar Partida',
    setupStartTourney: 'Iniciar Copa',
    setupPlayerNameLabel: 'Nome do jogador',
    setupPlayerTypeLabel: 'Tipo de jogador',
    setupSelectGuardian: 'Selecionar guardião',
    setupHuman: 'Humano',
    setupBotEasy: 'Bot Fácil',
    setupBotNormal: 'Bot Normal',
    setupBotHard: 'Bot Difícil',
    setupKillPrefix: 'Fatality',
    colorRed: 'Rubi · Canto Superior Esquerdo',
    colorGreen: 'Esmeralda · Canto Superior Direito',
    colorYellow: 'Âmbar · Canto Inferior Direito',
    colorBlue: 'Safira · Canto Inferior Esquerdo',
    // Powers Catalog (Plain Language, 1 Sentence Max)
    powerIMPULSEName: 'Impulso +2',
    powerIMPULSEDesc: 'Soma +2 casas ao valor do seu dado nesta jogada.',
    powerIMPULSECallout: 'IMPULSO +2!',
    powerWALLName: 'Muralha',
    powerWALLDesc: 'Transforma uma peça sua em barreira que bloqueia rivais até sua próxima vez.',
    powerWALLCallout: 'MURALHA ATIVA!',
    powerMIST_SHIELDName: 'Escudo de Bruma',
    powerMIST_SHIELDDesc: 'Protege uma peça sua contra 1 tentativa de captura.',
    powerMIST_SHIELDCallout: 'ESCUDO DE BRUMA!',
    powerSWAPName: 'Troca-Troca',
    powerSWAPDesc: 'Troca uma peça sua de lugar com uma peça rival fora de casa segura.',
    powerSWAPCallout: 'TROCA-TROCA!',
    powerYARD_MAGNETName: 'Imã do Pátio',
    powerYARD_MAGNETDesc: 'Tira 1 peça sua do pátio para a casa inicial sem precisar tirar 6.',
    powerYARD_MAGNETCallout: 'SAÍDA MAGNÉTICA!',
    powerGUARDIAN_FURYName: 'Fúria do Guardião',
    powerGUARDIAN_FURYDesc: 'Garante animação especial de Fatality na sua próxima captura.',
    powerGUARDIAN_FURYCallout: 'FÚRIA ARMADA!',
    powerShieldAbsorbedCallout: 'ESCUDO BLOQUEOU!',
    powerDockLabel: 'Poderes',
    powerHintReady: 'Use até 1 poder por turno. Cada poder tem 1 carga por partida.',
    gamePowerTerrainHint: '3 casas especiais por território · toca num símbolo para saber mais',
    gameArenaLoading: 'Preparando a arena…',
    gameOverdriveLabel: 'GOLPE',
    powerTerrainCalloutBOOST: 'Impulso: +2 casas',
    powerTerrainCalloutSHIELD: 'Escudo: bloqueia 1 captura',
    powerTerrainCalloutWALL: 'Muralha erguida',
    powerTerrainCalloutTRAP: 'Armadilha: recua {steps} casas',
    powerTerrainCalloutPOISON: 'Veneno: esta peça fica presa por uma vez',
    powerTerrainCalloutPORTAL: 'Portal sombra: transporte!',
    powerHintUsed: 'Você já usou um poder neste turno.',
    powerHintWaitTurn: 'Aguarde sua vez para usar poderes.',
    powerPassTurnBtn: 'Passar Vez',
    powerSwapPickLabel: 'Escolha o alvo da troca:',
    powerSwapCancelBtn: 'Cancelar',
    // Tournament HUD & Results
    tourneyStageRound1: '1.ª Rodada',
    tourneyStageSemi: 'Semifinal',
    tourneyStageFinal: 'Final do Trono',
    tourneyStep1Short: '1/3',
    tourneyStep2Short: '2/3',
    tourneyStep3Short: 'Final',
    tourneyBadgeTop2: 'Top 2 passam',
    tourneyBadgeTop1: '1.º avança + bônus',
    tourneyBadgeDuel: 'Vença cada duelo para avançar',
    tourneyBadgeFinalBoost: 'Final · Saída Avançada',
    tourneyMissingSteps: 'Faltaram {steps} casas para o Trono!',
    tourneyQualifiedSub: 'Classificado para a próxima fase da Copa!',
    tourneyEliminatedSub: 'Você ficou pelo caminho nesta etapa da Copa.',
    tourneyChampionTitle: 'Campeão do Trono!',
    tourneyChampionSub: 'Você venceu a Final do Torneio e conquistou a Coroa!',
    tourneyAdvanceBtn: 'Ir para {stage}',
    tourneySecondChanceTitle: 'Segunda Chance Relâmpago',
    tourneySecondChanceDesc: 'Você terminou em último na 1.ª Rodada. Role 1 dado contra o Bot: empate ou maior coloca você na Semifinal!',
    tourneySecondChanceRollBtn: 'Rolar Duelo (1 Dado)',
    tourneySecondChanceExitBtn: 'Sair do Torneio',
    tourneySecondChanceWin: 'Venceu o duelo! Você garantiu vaga na Semifinal!',
    tourneySecondChanceLoss: 'Não foi desta vez. Fim de Copa na 1.ª Rodada.',
    tourneyDiceCompare: 'Você tirou {you} × {bot} Bot',
    tourneyRematchBtn: 'Revanche',
    tourneyNewCupBtn: 'Novo Torneio',
    // Settings
    settingsTitle: 'Ajustes da Mesa',
    settingsSubtitle: 'Idioma, trilha sonora, efeitos e vibração',
    settingsLanguageSection: 'Idioma Global / Language',
    settingsLanguageTitle: 'Idioma do Jogo',
    settingsLanguageDesc: 'Altera menus, HUD, nomes dos guardiões e Fatalities em todo o jogo',
    settingsAudioSection: 'Trilha Sonora & Efeitos',
    settingsMusicTitle: 'Trilha Sonora Exotic Realms',
    settingsMusicDesc: 'Música temática mística no menu e batalha épica na arena',
    settingsSfxTitle: 'Efeitos Sonoros',
    settingsSfxDesc: 'Dado, casas seguras, saltos, Fatalities e vitória',
    settingsHapticTitle: 'Resposta Tátil',
    settingsHapticDesc: 'Vibração leve nos movimentos e impactos',
    settingsFatalitySection: 'Fatalities & Acessibilidade',
    settingsFatalityTitle: 'Modo de Fatalities',
    settingsFatalityDesc: 'Controle a intensidade cinematográfica das capturas',
    settingsFatalityAlways: 'Sempre',
    settingsFatalityCritical: 'Apenas Captura Crítica',
    settingsFatalityReduced: 'Reduzido',
    settingsFatalityOff: 'Desativado',
    settingsLocalSection: 'Dados Locais',
    settingsResetTitle: 'Zerar Histórico de Partidas',
    settingsResetDesc: 'Reinicia contadores de vitórias e capturas',
    settingsResetBtn: 'Limpar',
    settingsResetToast: 'Estatísticas reiniciadas.',
    // Profile
    profileTitle: 'Perfil e Histórico',
    profileSubtitle: 'Desempenho salvo localmente',
    profileWinRate: '{pct}% aproveitamento',
    profilePiecesFinished: '{count} peças finalizadas',
    profileTableName: 'Nome na Mesa',
    profileStatsSection: 'Estatísticas Gerais',
    profileMatches: 'Partidas',
    profileWins: 'Vitórias',
    profileCaptures: 'Capturas',
    profileSavedToast: 'Nome salvo com sucesso.',
    // Game HUD & Controls
    gamePreparing: 'Preparando mesa',
    gameLoading: 'Carregando...',
    gameRoll: 'Rolar',
    gameReroll: '⟳ Re-roll',
    gameRerollTitle: 'Re-rolar dado',
    gameMinusTitle: 'Ajustar -1',
    gamePlusTitle: 'Ajustar +1',
    gamePlayersPieces: '{players} jogadores · {pieces} peças',
    gameTurnTimer: 'Tempo do turno',
    gamePause: 'Pausar',
    gamePauseAria: 'Pausar ou sair da partida',
    gameSpeedAria: 'Alternar velocidade do jogo',
    gameMoreOptions: 'Mais opções',
    gameGuardianDiceOptions: 'Dados do Guardião',
    gameMusicAria: 'Alternar música de fundo',
    gameDebugAria: 'Abrir menu Debug',
    gameBadgeYourTurn: 'SUA VEZ',
    gameBadgeTurn: 'VEZ',
    gameBadgeRolling: 'ROLANDO',
    gameTrayHumanTurn: '{name} · Sua vez',
    gameTrayBotTurn: '{name} · Automático',
    gameTrayRolling: '{name} · Rolando',
    gameTapToRoll: 'Toque para rolar',
    gameWaitingRoll: 'Aguardando rolagem...',
    gameRollingDice: 'Rolando dado...',
    gameRolledValue: 'Tirou {value}',
    gameAutoMove: 'Dado {value} · Avanço automático',
    gameSelectPiece: 'Dado {value} · Selecione a peça',
    gameNoValidMoves: 'Dado {value} · Sem jogadas válidas',
    gameExtraTurn: 'Turno extra · {reason}',
    gameSkip: 'Pular',
    gameSkipAria: 'Pular animação de Fatality',
    diceRollAria: 'Rolar dado',
    diceFaceAria: 'Dado face {value}',
    gameDiceTrayAria: 'Bandeja do Dado',
    gameMatchControlsAria: 'Controles da Partida',
    gameRankSuffix: 'º LUGAR',
    gamePlayerWonRank: '{name} venceu em {rank}º!',
    gamePlayerWon: '{name} venceu!',
    gameWinnerContinueDesc: 'Todas as peças alcançaram o Trono Central! Ainda restam {count} jogadores na disputa.',
    gameWinnerContinueBtn: 'Continuar sem {name}',
    gameWinnerPodiumDesc: 'Todas as peças alcançaram o Trono Central! Indo para o pódio final...',
    gameViewResults: 'Ver Resultados',
    gamePauseTitle: 'Partida Pausada',
    gamePauseDesc: 'Deseja continuar na mesa ou retornar ao menu principal?',
    gameResumeBtn: 'Continuar Jogo',
    gameAbandonBtn: 'Abandonar Partida',
    gameCapturesTitle: 'Capturas',
    gameFinishedTitle: 'Peças finalizadas',
    gameOverdriveTitle: 'Carga de Fatality / Overdrive',
    // Engine Reasons
    reasonLivingYardFury: 'Pátio Vivo · Fúria ativada! Saída garantida!',
    reasonThreeSixesLost: 'Três 6 seguidos! Turno perdido.',
    reasonThreeSixesPenalty: 'Penalidade: três 6 seguidos!',
    reasonRolledSix: 'Rolou 6',
    reasonCaptureOrFinish: 'Captura / Peça finalizada',
    reasonContinueNoWinner: 'Partida continua sem o vencedor!',
    reasonTimeout: 'Tempo esgotado',
    // Board floating callouts
    boardSafeCallout: 'CASA SEGURA!',
    // Results
    resultsVictoryTitle: 'Vitória na Mesa',
    resultsGameOverTitle: 'Fim de Partida',
    resultsWinnerSub: '{name} conquistou o centro do tabuleiro.',
    resultsFallbackSub: 'Resumo da partida concluída.',
    resultsStandings: 'Classificação Final',
    resultsHumanLabel: 'Jogador Local',
    resultsBotLabel: 'CPU Bot',
    resultsCapturesInline: '{count} capturas',
    resultsPiecesInline: '{done}/{total} peças',
    resultsTurns: 'Turnos',
    resultsCaptures: 'Capturas',
    resultsSixes: 'Dados 6',
    resultsPlayAgain: 'Jogar Novamente',
    resultsMainMenu: 'Menu Principal',
    // Debug
    debugTitle: 'Debug Ludo · Exotic Realms',
    debugForceRoll: 'Forçar Próximo Dado',
    debugTestStack: 'Testar Pilha na Célula (1–4 peões)',
    debugPowerTerrain: 'Testar casas Power',
    debugPowerOwnRune: 'Testar casa própria 1',
    debugPowerOwnRune2: 'Testar casa própria 2',
    debugPowerOwnRune3: 'Testar casa própria 3',
    debugPowerRivalRune: 'Testar casa rival 1',
    debugPowerRivalRune2: 'Testar casa rival 2',
    debugPowerRivalRune3: 'Testar casa rival 3',
    debugPowerRuneFail: 'Não foi possível preparar esta casa.',
    debugPowerRunePrepared: 'Peão preparado para a runa {cell}; jogada iniciada.',
    debugTestKill: 'Testar Kill Forçada (Todos os 6 Guardiões)',
    debugKillActive: 'Kill Forçada (Atual)',
    debugThreeSixes: '3x Seis',
    debugTestWin: 'Testar Vitória',
    debugHint: 'Toque em um guardião acima para ver a animação de Fatality na arena.',
    debugForcedRollStatus: 'Próximo dado forçado para: {val}',
    debugStackStatus: 'Pilha de {count} peão(ões) colocada na célula #{cell}.',
    debugKillFail: 'Não foi possível forçar Kill agora.',
    debugKillOff: 'Kill forçada ({name}) — Fatalities estão Desativadas em Ajustes.',
    debugKillOk: 'Fatality forçada [{mode}]: {name} ({move})!',
    debugGameAlreadyOver: 'Partida já terminou.',
    debugWinTriggered: 'Vitória acionada para {name}!',
    debugThreeSixesStatus: 'Próximos 3 dados forçados para [6, 6, 6]!',
    debugPowersSection: 'Poderes & Torneio (QA)',
    debugGrantPowers: 'Recarregar Poderes',
    debugGrantedPowersStatus: 'Poderes recarregados (1/1) e desbloqueados para este turno.',
    debugForceRound1: '1.ª Rodada',
    debugForceSemi: 'Semifinal',
    debugForceFinal: 'Final',
    debugSimSecondChance: 'Simular 2.ª Chance',
    debugStageForcedStatus: 'Abrindo fase do Torneio: {stage}...',
  },
  'en-US': {
    // Common
    back: 'Back',
    save: 'Save',
    close: 'Close',
    continue: 'Continue',
    defaultPlayerName: 'Player 1',
    you: 'You',
    bot: 'Bot',
    winsShort: 'wins',
    matchesShort: 'matches',
    // Main Menu
    menuTagline: 'Battle of the Six Guardians',
    menuPlay: 'Play',
    menuModes: 'Modes',
    menuGuardians: 'Guardians',
    menuProfile: 'Profile',
    menuSettings: 'Settings',
    menuMusicOnAria: 'Mute soundtrack',
    menuMusicOffAria: 'Enable soundtrack',
    menuMusicTitle: 'Soundtrack',
    menuProfileAria: 'Open profile and stats',
    menuSettingsAria: 'Settings',
    menuGuardianCurrent: 'Active Guardian',
    menuTapToAnimate: 'Tap guardian to animate',
    menuPrevGuardian: 'Previous guardian',
    menuNextGuardian: 'Next guardian',
    menuChooseGuardian: 'Choose active guardian',
    menuPreviewFatality: 'Awaken ultimate finisher',
    fatalityRevealTitle: 'ULTIMATE FINISHER',
    menuReplayFatality: 'Replay Strike',
    menuPhaseLabel: 'Stage',
    // Mode Select
    modesTitle: 'Game Modes',
    modesSubtitle: 'Choose your match format',
    modeClassicTitle: 'Classic',
    modeClassicSub: 'Full traditional rules',
    modeClassicDesc: '4 pawns per player, roll 6 to deploy, double barriers, 8 safe stars, captures, and exact throne finish.',
    modeClassicTag: 'Recommended',
    modeQuickTitle: 'Quick',
    modeQuickSub: 'Fast-paced matches',
    modeQuickDesc: '2 pawns per player for brisk, tactical battles in less time while keeping all core rules.',
    modeQuickTag: 'Available',
    modeBlitzTitle: 'Blitz',
    modeBlitzSub: 'Timed turns',
    modeBlitzDesc: '15-second turn clock for sharp decisions under pressure at the table.',
    modeBlitzTag: 'Available',
    modePowerTitle: 'Powers',
    modePowerSub: 'Guardian Arcane Tiles',
    modePowerDesc: 'Each territory has 3 special spaces. Some help; others slow down any player, even the territory owner.',
    modePowerTag: 'Available',
    modeTournamentTitle: 'Tournament',
    modeTournamentSub: '3-stage cup',
    modeTournamentDesc: 'Win to advance. With 3 or 4 players, the top 2 advance; in duels, the winner advances. Last place in the first stage gets a second chance.',
    modeTournamentTag: 'New',
    modeResumeTournamentBtn: 'Resume Cup ({stage})',
    modeResumeTournamentSub: 'You have an active tournament saved on this device.',
    modeSoonToast: '{mode} mode will unlock in an upcoming update.',
    // Player Setup & Power Selector
    setupTitle: 'Match Setup',
    setupSubtitle: '{mode} mode · choose players and guardians',
    setupParticipants: 'Table Players',
    setupPlayersCount: '{count} Players',
    setupSeatsTitle: 'Players and guardians',
    setupPowerHandTitle: 'Special spaces',
    setupPowerHandSub: 'No choices before the match. Effects happen when you land on a special space.',
    setupPowerTerrainHint: 'Each territory has 3 special spaces. They can help or slow down any player, even the owner.',
    powerTerrainNameBOOST: 'Boost',
    powerTerrainNameSHIELD: 'Shield',
    powerTerrainNameWALL: 'Wall',
    powerTerrainNameTRAP: 'Trap',
    powerTerrainNamePOISON: 'Poison',
    powerTerrainNamePORTAL: 'Shadow portal',
    powerTerrainHelpBOOST: 'Move forward 2 extra spaces. Affects any piece that lands here.',
    powerTerrainHelpSHIELD: 'Blocks one capture. Affects any piece that lands here.',
    powerTerrainHelpWALL: 'Blocks rivals until the piece owner takes another turn.',
    powerTerrainHelpTRAP: 'Move back 2 spaces. Can hit anyone, even the territory owner.',
    powerTerrainHelpPOISON: 'This piece cannot move on its next turn. You can move another piece.',
    powerTerrainHelpPORTAL: 'Teleports the piece to another point on the board. It may move forward or back.',
    setupStartMatch: 'Start Match',
    setupStartTourney: 'Start Cup',
    setupPlayerNameLabel: 'Player name',
    setupPlayerTypeLabel: 'Player type',
    setupSelectGuardian: 'Select guardian',
    setupHuman: 'Human',
    setupBotEasy: 'Bot Easy',
    setupBotNormal: 'Bot Normal',
    setupBotHard: 'Bot Hard',
    setupKillPrefix: 'Fatality',
    colorRed: 'Ruby · Top Left Corner',
    colorGreen: 'Emerald · Top Right Corner',
    colorYellow: 'Amber · Bottom Right Corner',
    colorBlue: 'Sapphire · Bottom Left Corner',
    // Powers Catalog (Plain Language, 1 Sentence Max)
    powerIMPULSEName: 'Impulse +2',
    powerIMPULSEDesc: 'Adds +2 steps to your dice roll for this move.',
    powerIMPULSECallout: 'IMPULSE +2!',
    powerWALLName: 'Barrier Wall',
    powerWALLDesc: 'Turns your piece into a temporary wall that blocks rivals until your next turn.',
    powerWALLCallout: 'WALL ERECTED!',
    powerMIST_SHIELDName: 'Mist Shield',
    powerMIST_SHIELDDesc: 'Protects one piece against 1 capture attempt.',
    powerMIST_SHIELDCallout: 'MIST SHIELD!',
    powerSWAPName: 'Swap',
    powerSWAPDesc: 'Swaps one of your board pieces with a rival outside safe stars.',
    powerSWAPCallout: 'POSITION SWAP!',
    powerYARD_MAGNETName: 'Yard Magnet',
    powerYARD_MAGNETDesc: 'Deploys 1 piece from base to start without rolling a 6.',
    powerYARD_MAGNETCallout: 'MAGNET DEPLOY!',
    powerGUARDIAN_FURYName: 'Guardian Fury',
    powerGUARDIAN_FURYDesc: 'Arms your next capture to trigger a guaranteed Fatality.',
    powerGUARDIAN_FURYCallout: 'FURY ARMED!',
    powerShieldAbsorbedCallout: 'SHIELD BLOCKED!',
    powerDockLabel: 'Powers',
    powerHintReady: 'Use up to 1 power per turn. Each power has 1 match charge.',
    gamePowerTerrainHint: '3 special spaces per territory · tap a symbol to learn more',
    gameArenaLoading: 'Preparing the arena…',
    gameOverdriveLabel: 'POWER',
    powerTerrainCalloutBOOST: 'Boost: +2 spaces',
    powerTerrainCalloutSHIELD: 'Shield: blocks 1 capture',
    powerTerrainCalloutWALL: 'Wall raised',
    powerTerrainCalloutTRAP: 'Trap: move back {steps} spaces',
    powerTerrainCalloutPOISON: 'Poison: this piece is stuck for one turn',
    powerTerrainCalloutPORTAL: 'Shadow portal: transport!',
    powerHintUsed: 'You already used a power this turn.',
    powerHintWaitTurn: 'Wait for your turn to use powers.',
    powerPassTurnBtn: 'Pass Turn',
    powerSwapPickLabel: 'Pick rival piece to swap:',
    powerSwapCancelBtn: 'Cancel',
    // Tournament HUD & Results
    tourneyStageRound1: 'Round 1',
    tourneyStageSemi: 'Semifinal',
    tourneyStageFinal: 'Throne Final',
    tourneyStep1Short: '1/3',
    tourneyStep2Short: '2/3',
    tourneyStep3Short: 'Final',
    tourneyBadgeTop2: 'Top 2 advance',
    tourneyBadgeTop1: '1st advances + bonus',
    tourneyBadgeDuel: 'Win each duel to advance',
    tourneyBadgeFinalBoost: 'Final · Head Start',
    tourneyMissingSteps: '{steps} steps short of the Throne!',
    tourneyQualifiedSub: 'Qualified for the next stage of the Cup!',
    tourneyEliminatedSub: 'Eliminated in this stage of the Cup.',
    tourneyChampionTitle: 'Throne Champion!',
    tourneyChampionSub: 'You conquered the Tournament Final and claimed the Crown!',
    tourneyAdvanceBtn: 'Advance to {stage}',
    tourneySecondChanceTitle: 'Sudden Second Chance',
    tourneySecondChanceDesc: 'You finished last in Round 1. Roll 1 die vs the Bot: tie or win sends you to the Semifinal!',
    tourneySecondChanceRollBtn: 'Roll Duel (1 Die)',
    tourneySecondChanceExitBtn: 'Leave Cup',
    tourneySecondChanceWin: 'Duel won! You secured a spot in the Semifinal!',
    tourneySecondChanceLoss: 'No luck this time. Knocked out in Round 1.',
    tourneyDiceCompare: 'You rolled {you} × {bot} Bot',
    tourneyRematchBtn: 'Rematch',
    tourneyNewCupBtn: 'New Tournament',
    // Settings
    settingsTitle: 'Table Settings',
    settingsSubtitle: 'Language, soundtrack, SFX & haptics',
    settingsLanguageSection: 'Global Language / Idioma',
    settingsLanguageTitle: 'Game Language',
    settingsLanguageDesc: 'Updates menus, HUD, guardian names & Fatalities globally',
    settingsAudioSection: 'Soundtrack & SFX',
    settingsMusicTitle: 'Exotic Realms Soundtrack',
    settingsMusicDesc: 'Mystic theme in menus and heroic battle music in the arena',
    settingsSfxTitle: 'Sound Effects',
    settingsSfxDesc: 'Dice, safe tiles, hops, Fatalities & victory cues',
    settingsHapticTitle: 'Haptic Feedback',
    settingsHapticDesc: 'Subtle vibration on movement and impacts',
    settingsFatalitySection: 'Fatalities & Accessibility',
    settingsFatalityTitle: 'Fatality Mode',
    settingsFatalityDesc: 'Control cinematic intensity during captures',
    settingsFatalityAlways: 'Always',
    settingsFatalityCritical: 'Critical Captures Only',
    settingsFatalityReduced: 'Reduced',
    settingsFatalityOff: 'Disabled',
    settingsLocalSection: 'Local Data',
    settingsResetTitle: 'Reset Match History',
    settingsResetDesc: 'Clears win counters and capture stats',
    settingsResetBtn: 'Reset',
    settingsResetToast: 'Stats cleared.',
    // Profile
    profileTitle: 'Profile & History',
    profileSubtitle: 'Saved locally on this device',
    profileWinRate: '{pct}% win rate',
    profilePiecesFinished: '{count} pieces finished',
    profileTableName: 'Display Name',
    profileStatsSection: 'Overall Stats',
    profileMatches: 'Matches',
    profileWins: 'Wins',
    profileCaptures: 'Captures',
    profileSavedToast: 'Name saved.',
    // Game HUD & Controls
    gamePreparing: 'Preparing table',
    gameLoading: 'Loading...',
    gameRoll: 'Roll',
    gameReroll: '⟳ Re-roll',
    gameRerollTitle: 'Re-roll dice',
    gameMinusTitle: 'Nudge -1',
    gamePlusTitle: 'Nudge +1',
    gamePlayersPieces: '{players} players · {pieces} pieces',
    gameTurnTimer: 'Turn clock',
    gamePause: 'Pause',
    gamePauseAria: 'Pause or leave match',
    gameSpeedAria: 'Toggle match speed',
    gameMoreOptions: 'More options',
    gameGuardianDiceOptions: 'Guardian Dice',
    gameMusicAria: 'Toggle background music',
    gameDebugAria: 'Open Debug panel',
    gameBadgeYourTurn: 'YOUR TURN',
    gameBadgeTurn: 'TURN',
    gameBadgeRolling: 'ROLLING',
    gameTrayHumanTurn: '{name} · Your turn',
    gameTrayBotTurn: '{name} · Auto',
    gameTrayRolling: '{name} · Rolling',
    gameTapToRoll: 'Tap to roll',
    gameWaitingRoll: 'Waiting for roll...',
    gameRollingDice: 'Rolling dice...',
    gameRolledValue: 'Rolled {value}',
    gameAutoMove: 'Rolled {value} · Auto-moving',
    gameSelectPiece: 'Rolled {value} · Select piece',
    gameNoValidMoves: 'Rolled {value} · No valid moves',
    gameExtraTurn: 'Extra turn · {reason}',
    gameSkip: 'Skip',
    gameSkipAria: 'Skip Fatality animation',
    diceRollAria: 'Roll dice',
    diceFaceAria: 'Dice face {value}',
    gameDiceTrayAria: 'Dice Tray',
    gameMatchControlsAria: 'Match Controls',
    gameRankSuffix: ' PLACE',
    gamePlayerWonRank: '{name} finished #{rank}!',
    gamePlayerWon: '{name} won!',
    gameWinnerContinueDesc: 'All pieces reached the Center Throne! {count} players remain in the match.',
    gameWinnerContinueBtn: 'Continue without {name}',
    gameWinnerPodiumDesc: 'All pieces reached the Center Throne! Heading to final podium...',
    gameViewResults: 'View Results',
    gamePauseTitle: 'Match Paused',
    gamePauseDesc: 'Continue playing or return to the main menu?',
    gameResumeBtn: 'Resume Match',
    gameAbandonBtn: 'Leave Match',
    gameCapturesTitle: 'Captures',
    gameFinishedTitle: 'Pieces finished',
    gameOverdriveTitle: 'Fatality / Overdrive Charge',
    // Engine Reasons
    reasonLivingYardFury: 'Living Yard · Fury triggered! Free deploy!',
    reasonThreeSixesLost: 'Three 6s in a row! Turn lost.',
    reasonThreeSixesPenalty: 'Penalty: three 6s in a row!',
    reasonRolledSix: 'Rolled 6',
    reasonCaptureOrFinish: 'Capture / Piece finished',
    reasonContinueNoWinner: 'Match continues without the winner!',
    reasonTimeout: 'Time expired',
    // Board floating callouts
    boardSafeCallout: 'SAFE ZONE!',
    // Results
    resultsVictoryTitle: 'Table Victory',
    resultsGameOverTitle: 'Match Complete',
    resultsWinnerSub: '{name} conquered the center throne.',
    resultsFallbackSub: 'Completed match summary.',
    resultsStandings: 'Final Standings',
    resultsHumanLabel: 'Local Player',
    resultsBotLabel: 'CPU Bot',
    resultsCapturesInline: '{count} captures',
    resultsPiecesInline: '{done}/{total} pieces',
    resultsTurns: 'Turns',
    resultsCaptures: 'Captures',
    resultsSixes: 'Sixes',
    resultsPlayAgain: 'Play Again',
    resultsMainMenu: 'Main Menu',
    // Debug
    debugTitle: 'Debug Ludo · Exotic Realms',
    debugForceRoll: 'Force Next Roll',
    debugTestStack: 'Test Cell Stack (1–4 pawns)',
    debugPowerTerrain: 'Test Power tiles',
    debugPowerOwnRune: 'Test own space 1',
    debugPowerOwnRune2: 'Test own space 2',
    debugPowerOwnRune3: 'Test own space 3',
    debugPowerRivalRune: 'Test rival space 1',
    debugPowerRivalRune2: 'Test rival space 2',
    debugPowerRivalRune3: 'Test rival space 3',
    debugPowerRuneFail: 'Could not prepare this tile.',
    debugPowerRunePrepared: 'Pawn staged for rune {cell}; move started.',
    debugTestKill: 'Test Forced Fatality (All 6 Guardians)',
    debugKillActive: 'Force Kill (Active)',
    debugThreeSixes: '3x Sixes',
    debugTestWin: 'Test Victory',
    debugHint: 'Tap a guardian above to preview their Fatality animation in the arena.',
    debugForcedRollStatus: 'Next die forced to: {val}',
    debugStackStatus: 'Placed stack of {count} pawn(s) on tile #{cell}.',
    debugKillFail: 'Cannot force a kill right now.',
    debugKillOff: 'Forced kill ({name}) — Fatalities are Disabled in Settings.',
    debugKillOk: 'Forced Fatality [{mode}]: {name} ({move})!',
    debugGameAlreadyOver: 'Match is already over.',
    debugWinTriggered: 'Victory triggered for {name}!',
    debugThreeSixesStatus: 'Next 3 rolls forced to [6, 6, 6]!',
    debugPowersSection: 'Powers & Tournament (QA)',
    debugGrantPowers: 'Refill Powers',
    debugGrantedPowersStatus: 'Powers refilled (1/1) and enabled for this turn.',
    debugForceRound1: 'Round 1',
    debugForceSemi: 'Semifinal',
    debugForceFinal: 'Final',
    debugSimSecondChance: 'Sim 2nd Chance',
    debugStageForcedStatus: 'Loading Tournament stage: {stage}...',
  },
} as const;

export type TranslationKey = keyof typeof DICTIONARIES['pt-BR'];

export function getLanguage(): AppLanguage {
  try {
    const lang = StorageService.getInstance().getSettings().language;
    return lang === 'en-US' ? 'en-US' : 'pt-BR';
  } catch {
    return 'pt-BR';
  }
}

export function applyDocumentLanguage(lang: AppLanguage = getLanguage()): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang === 'en-US' ? 'en' : 'pt-BR';
  const desc =
    lang === 'en-US'
      ? 'Ludo Exotic Realms — Battle of the Six Guardians across floating realms with cinematic Fatality finishers.'
      : 'Ludo Exotic Realms — Batalha dos Seis Guardiões em reinos flutuantes com habilidades especiais de captura.';
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', desc);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', desc);
}

export function setLanguage(lang: AppLanguage): void {
  try {
    StorageService.getInstance().saveSettings({ language: lang });
  } catch {
    // Ignore when running outside browser storage
  }
  applyDocumentLanguage(lang);
}

export function t(key: TranslationKey, vars?: Record<string, string | number>, langOverride?: AppLanguage): string {
  const lang = langOverride || getLanguage();
  const dict = DICTIONARIES[lang] || DICTIONARIES['pt-BR'];
  let text: string = dict[key] ?? DICTIONARIES['pt-BR'][key] ?? String(key);
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

export function getLocalizedGuardian(
  idOrStyle: string | null | undefined,
  langOverride?: AppLanguage
): LocalizedGuardianCopy {
  const gid = normalizeGuardianId(idOrStyle);
  const lang = langOverride || getLanguage();
  return GUARDIAN_TRANSLATIONS[lang][gid] || GUARDIAN_TRANSLATIONS['pt-BR'][gid];
}

export function getLocalizedModeName(mode: GameModeType, langOverride?: AppLanguage): string {
  const map: Record<GameModeType, TranslationKey> = {
    Classic: 'modeClassicTitle',
    Quick: 'modeQuickTitle',
    Blitz: 'modeBlitzTitle',
    Power: 'modePowerTitle',
    Tournament: 'modeTournamentTitle',
  };
  return t(map[mode] || 'modeClassicTitle', undefined, langOverride);
}

export function formatOrdinalRank(rank: number, langOverride?: AppLanguage): string {
  const lang = langOverride || getLanguage();
  if (lang === 'en-US') {
    const mod100 = rank % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${rank}TH`;
    switch (rank % 10) {
      case 1:
        return `${rank}ST`;
      case 2:
        return `${rank}ND`;
      case 3:
        return `${rank}RD`;
      default:
        return `${rank}TH`;
    }
  }
  return `${rank}º`;
}
