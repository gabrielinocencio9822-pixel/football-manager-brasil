export interface CompetitionRegulation {
  id: string;
  name: string;
  scope: 'Nacional (Brasil)' | 'Regionais do Brasil' | 'Continental' | 'Mundial' | 'América do Sul' | 'Ligas Mundiais';
  participants: number;
  stages: string[];
  qualificationAndRelegation: string;
  tiebreakers: string[];
}

export const REAL_COMPETITION_REGULATIONS_2027: CompetitionRegulation[] = [
  {
    id: 'reg_bra_a',
    name: 'Campeonato Brasileiro Série A 2027',
    scope: 'Nacional (Brasil)',
    participants: 20,
    stages: [
      'Fase Única: 20 clubes se enfrentam em pontos corridos (turno e returno com alternância casa/fora), totalizando 38 rodadas.',
    ],
    qualificationAndRelegation:
      'Campeão garante vaga na Libertadores e Supercopa Rei. G4 vai direto à fase de grupos da Libertadores; 5º e 6º disputam a Pré-Libertadores; 7º ao 12º vão à Sul-Americana; 17º ao 20º caem para a Série B.',
    tiebreakers: ['Maior número de vitórias', 'Saldo de gols', 'Gols pró', 'Confronto direto', 'Menor número de cartões'],
  },
  {
    id: 'reg_bra_b',
    name: 'Campeonato Brasileiro Série B 2027',
    scope: 'Nacional (Brasil)',
    participants: 20,
    stages: [
      'Fase Única: 20 clubes em pontos corridos (turno e returno), totalizando 38 rodadas.',
    ],
    qualificationAndRelegation:
      'Os 4 primeiros colocados sobem para a Série A 2028. Os 4 últimos colocados (17º ao 20º) são rebaixados para a Série C.',
    tiebreakers: ['Maior número de vitórias', 'Saldo de gols', 'Gols pró', 'Confronto direto'],
  },
  {
    id: 'reg_bra_c',
    name: 'Campeonato Brasileiro Série C 2027',
    scope: 'Nacional (Brasil)',
    participants: 20,
    stages: [
      '1ª Fase: Grupo único com 20 clubes em turno único (19 rodadas).',
      '2ª Fase (Quadrangulares do Acesso): 8 melhores divididos em 2 chaves de 4 clubes (Chave 1: 1º, 4º, 5º, 8º · Chave 2: 2º, 3º, 6º, 7º) em 6 rodadas de ida e volta.',
      'Final: Os líderes de cada quadrangular disputam o título em ida e volta.',
    ],
    qualificationAndRelegation:
      'Os 2 melhores de cada quadrangular (4 clubes no total) sobem para a Série B. Os 2 últimos da 1ª fase (19º e 20º) caem para a Série D.',
    tiebreakers: ['Maior número de vitórias', 'Saldo de gols', 'Gols pró', 'Confronto direto'],
  },
  {
    id: 'reg_bra_d',
    name: 'Campeonato Brasileiro Série D 2027',
    scope: 'Nacional (Brasil)',
    participants: 96,
    stages: [
      '1ª Fase (Grupos): 96 clubes divididos em 16 grupos regionalizados de 6 clubes (A1 a A16), turno e returno (10 rodadas).',
      '2ª Fase (64-avos de final) até Final: Os 4 melhores de cada grupo (64 equipes) disputam mata-mata em jogos de ida e volta.',
      'Playoffs de Repescagem: Eliminados das quartas disputam as 2 vagas extras de acesso.',
    ],
    qualificationAndRelegation:
      'Promove 6 clubes para a Série C (os 4 semifinalistas + 2 vencedores dos playoffs de acesso).',
    tiebreakers: ['Maior número de vitórias', 'Saldo de gols', 'Gols pró', 'Confronto direto'],
  },
  {
    id: 'reg_cdb',
    name: 'Copa do Brasil 2027 (126 Clubes)',
    scope: 'Nacional (Brasil)',
    participants: 126,
    stages: [
      'Calendário Real CBF (Fev a Dez): 1ª Fase (28 clubes) e 2ª Fase (+74 clubes = 88) em jogo único eliminatório.',
      '3ª Fase (+4 campeões = 48 clubes) e 4ª Fase (24 clubes) em jogo único eliminatório.',
      '5ª Fase / 16-avos (+20 clubes da Série A = 32 clubes), Oitavas, Quartas e Semifinais: Confrontos de ida e volta.',
      'Final (9ª Fase): Jogo único em campo neutro.',
    ],
    qualificationAndRelegation:
      'Garante 2 vagas na Libertadores: o Campeão vai direto à Fase de Grupos (e disputa a Supercopa Rei) e o Vice-Campeão conquista vaga na Pré-Libertadores.',
    tiebreakers: ['Placar agregado (fases 5 a 8)', 'Disputa por pênaltis'],
  },
  {
    id: 'reg_cne',
    name: 'Copa do Nordeste 2027',
    scope: 'Regionais do Brasil',
    participants: 20,
    stages: [
      'Fase de Grupos: 20 clubes em 4 grupos de 5 (A, B, C, D). Grupo A enfrenta Grupo B e Grupo C enfrenta Grupo D em turno único (5 rodadas).',
      'Quartas de Final: Os 2 melhores de cada grupo em jogo único (1ºA x 2ºB, 1ºB x 2ºA, 1ºC x 2ºD, 1ºD x 2ºC).',
      'Semifinais e Final: Jogos de ida e volta.',
    ],
    qualificationAndRelegation:
      'Campeão regional garante vaga direta na 3ª Fase da Copa do Brasil seguinte e premiação recorde da CBF.',
    tiebreakers: ['Pontos', 'Vitórias', 'Saldo de gols', 'Gols pró'],
  },
  {
    id: 'reg_cv',
    name: 'Copa Verde 2027 (Copa Norte + Centro-Oeste)',
    scope: 'Regionais do Brasil',
    participants: 24,
    stages: [
      'Chave Copa Norte: 12 clubes divididos em 2 grupos de 6 (Norte A e B), turno único -> Semifinais e Final Regional em jogo único.',
      'Chave Copa Centro-Oeste (incl. ES): 12 clubes divididos em 2 grupos de 6 (CO A e B), turno único -> Semifinais e Final Regional em jogo único.',
      'Final da Copa Verde: Campeão da Copa Norte x Campeão da Copa Centro-Oeste em jogo único.',
    ],
    qualificationAndRelegation:
      'Campeão da Copa Verde assegura vaga na 3ª Fase da Copa do Brasil.',
    tiebreakers: ['Pontos', 'Vitórias', 'Saldo de gols', 'Gols pró'],
  },
  {
    id: 'reg_css',
    name: 'Copa Sul-Sudeste 2027',
    scope: 'Regionais do Brasil',
    participants: 12,
    stages: [
      'Participantes: 12 clubes do segundo escalão nacional (Séries B, C e D — 2 por estado: PR, SC, RS, SP, RJ, MG). Clubes da Série A não disputam.',
      'Fase de Grupos: 2 grupos de 6 (A e B) com jogos cruzados A x B em turno único (6 rodadas).',
      'Semifinais e Final: Confrontos eliminatórios em ida e volta.',
    ],
    qualificationAndRelegation:
      'Campeão conquista vaga na 3ª Fase da Copa do Brasil.',
    tiebreakers: ['Pontos', 'Vitórias', 'Saldo de gols', 'Gols pró'],
  },
  {
    id: 'reg_lib',
    name: 'Pré-Libertadores & Copa Libertadores 2027',
    scope: 'Continental',
    participants: 48,
    stages: [
      'Pré-Libertadores (Fev–Mar · 3 Fases): Fase 1 (6 clubes → 3), Fase 2 (16 clubes → 8), Fase 3 (8 clubes → 4 vão aos Grupos da Libertadores e 4 seguem para a Sul-Americana).',
      'Fase de Grupos (Abr–Mai): 32 clubes de todos os 10 países da CONMEBOL em 8 grupos (A a H) por sorteio em potes com proteção nacional.',
      'Mata-mata (Ago–Nov): Oitavas, Quartas e Semifinais em ida e volta; Final Única em campo neutro no fim de novembro.',
    ],
    qualificationAndRelegation:
      '3º colocados de cada grupo disputam os Playoffs da Copa Sul-Americana. Campeão garante vaga na Copa Intercontinental FIFA, Mundial de Clubes FIFA e Recopa Sul-Americana.',
    tiebreakers: ['Saldo de gols', 'Gols pró', 'Gols fora de casa', 'Ranking CONMEBOL'],
  },
  {
    id: 'reg_conmebol',
    name: 'Ligas Nacionais CONMEBOL 2027 (10 Países)',
    scope: 'América do Sul',
    participants: 188,
    stages: [
      'Todas as 10 primeiras divisões da América do Sul estão ativas em 2027: Argentina, Colômbia, Peru, Uruguai, Chile, Equador, Bolívia, Venezuela, Paraguai e Brasil (Séries A, B, C e D).',
      'Os campeões e melhores colocados de cada país disputam a Copa Libertadores.',
    ],
    qualificationAndRelegation:
      'Os campeões nacionais coroam o título da temporada e garantem classificação continental.',
    tiebreakers: ['Pontos', 'Vitórias', 'Saldo de gols', 'Gols pró'],
  },
  {
    id: 'reg_mls_spl_wor',
    name: 'MLS, Saudi Pro League & Liga Outros do Mundo 2027',
    scope: 'Ligas Mundiais',
    participants: 58,
    stages: [
      'Major League Soccer (EUA · 20 clubes): Turno e returno em 38 rodadas.',
      'Saudi Pro League (Arábia Saudita · 18 clubes): Turno e returno em 34 rodadas.',
      'Liga Outros do Mundo (20 clubes · África, Ásia, México e Oceania): Turno e returno em 38 rodadas.',
    ],
    qualificationAndRelegation:
      'Campeão da MLS (liga do Messi) enfrenta o campeão da Libertadores na semifinal da Copa Intercontinental; campeão da Saudi Pro League (liga do Cristiano Ronaldo) enfrenta o campeão da Champions League na outra semifinal.',
    tiebreakers: ['Pontos', 'Vitórias', 'Saldo de gols', 'Gols pró'],
  },
  {
    id: 'reg_ucl',
    name: 'UEFA Champions League 2027 (Formato Oficial 36 Clubes)',
    scope: 'Continental',
    participants: 36,
    stages: [
      'Fase de Liga Única (Set–Jan): 36 clubes disputam 8 rodadas contra 8 adversários distintos em tabela geral única (cota real UEFA: Inglaterra 5, Espanha 5, Itália 4, Alemanha 4, França 4, Portugal 2 + restantes europeus).',
      'Classificação: 1º ao 8º avançam direto às Oitavas de Final; 9º ao 24º disputam Playoffs (16-avos em ida e volta: 9º–16º x 17º–24º); 25º ao 36º são eliminados.',
      'Mata-mata (Fev–Mai): Oitavas, Quartas e Semifinais em ida e volta; Final Única em campo neutro no fim de maio.',
    ],
    qualificationAndRelegation:
      'Campeão disputa a Copa Intercontinental FIFA (contra o campeão da Saudi Pro League) e garante vaga no Mundial de Clubes FIFA.',
    tiebreakers: ['Pontos', 'Saldo de gols', 'Gols marcados', 'Vitórias'],
  },
  {
    id: 'reg_sul',
    name: 'Copa Sul-Americana 2027',
    scope: 'Continental',
    participants: 32,
    stages: [
      'Fase de Grupos: 32 clubes da CONMEBOL em 8 grupos (A a H), incluindo os 4 eliminados da 3ª Fase da Pré-Libertadores.',
      'Playoffs (16-avos): Os 8 vice-líderes dos grupos da Sul-Americana enfrentam os 8 terceiros colocados dos grupos da Libertadores em ida e volta.',
      'Mata-mata: Os 8 campeões de grupo entram nas Oitavas contra os 8 vencedores dos Playoffs → Quartas, Semifinais e Final Única.',
    ],
    qualificationAndRelegation:
      'Campeão garante vaga na Copa Libertadores seguinte e disputa a Recopa Sul-Americana.',
    tiebreakers: ['Saldo de gols', 'Gols pró', 'Gols fora de casa'],
  },
  {
    id: 'reg_recopas',
    name: 'Supercopas & Recopas Oficiais (Brasil, CONMEBOL e Europa)',
    scope: 'Continental',
    participants: 24,
    stages: [
      'Supercopa Rei (Brasil), Recopa Sul-Americana, Supercopa Argentina, Trofeo de Campeones e Supercopa da UEFA.',
      'Supercopas Europeias: FA Community Shield (Inglaterra), DFL-Supercup (Alemanha), Trophée des Champions (França), Supertaça de Portugal, Johan Cruyff Schaal (Países Baixos) e formatos 4 clubes em Espanha e Itália.',
    ],
    qualificationAndRelegation:
      'Confronto entre campeão nacional da liga e campeão da copa; em caso de dobradinha, o vice-campeão da liga assume a segunda vaga automaticamente.',
    tiebreakers: ['Prorrogação / Pênaltis em caso de empate'],
  },
  {
    id: 'reg_uel_uecl',
    name: 'UEFA Europa League & Conference League 2027 (36 Clubes)',
    scope: 'Continental',
    participants: 72,
    stages: [
      'UEFA Europa League (Set–Mai · 36 clubes): Fase de Liga Única com 8 rodadas → Top 8 às Oitavas, 9º ao 24º aos Playoffs (ida/volta) → Oitavas, Quartas, Semis e Final Única em maio.',
      'UEFA Conference League (Set–Mai · 36 clubes): Fase de Liga Única com 6 rodadas → Top 8 às Oitavas, 9º ao 24º aos Playoffs (ida/volta) → Oitavas, Quartas, Semis e Final Única em maio.',
    ],
    qualificationAndRelegation:
      'Campeão da Europa League garante vaga na Champions League e disputa a Supercopa da UEFA.',
    tiebreakers: ['Pontos', 'Saldo de gols', 'Gols pró', 'Vitórias'],
  },
  {
    id: 'reg_paulista',
    name: 'Estaduais do Brasil 2027 (Paulista A1/A2 e Estaduais)',
    scope: 'Regionais do Brasil',
    participants: 32,
    stages: [
      'Paulistão Série A1 & A2 (Jan–Mar): Fase classificatória + Quartas, Semis e Final com os 8 melhores.',
      'Demais Estaduais (Carioca, Mineiro, Gaúcho, Baiano, Cearense, Paranaense, Pernambucano, etc.) abrindo a temporada.',
    ],
    qualificationAndRelegation:
      'Campeões estaduais asseguram títulos oficiais e vagas nacionais.',
    tiebreakers: ['Pontos', 'Vitórias', 'Saldo de gols', 'Gols pró'],
  },
  {
    id: 'reg_intercontinental',
    name: 'Copa Intercontinental da FIFA (Jogo Único)',
    scope: 'Mundial',
    participants: 4,
    stages: [
      'Semifinal 1 (Jogo Único): Campeão da Major League Soccer (MLS) x Campeão da Copa Libertadores.',
      'Semifinal 2 (Jogo Único): Campeão da Saudi Pro League (SPL) x Campeão da UEFA Champions League.',
      'Final Única: Os dois vencedores das semifinais disputam o título mundial anual em jogo único.',
    ],
    qualificationAndRelegation:
      'Torneio anual de fim de temporada com confrontos diretos em jogo único.',
    tiebreakers: ['Prorrogação / Pênaltis em caso de empate'],
  },
  {
    id: 'reg_cwc',
    name: 'Mundial de Clubes FIFA (Quadrienal · 32 Clubes)',
    scope: 'Mundial',
    participants: 32,
    stages: [
      'Periodicidade Oficial (de 4 em 4 anos): Edições em 2025, 2029, 2033... reunindo 32 clubes de UEFA, CONMEBOL, AFC, CAF, CONCACAF e OFC.',
      'Fase de Grupos: 8 grupos (A a H) de 4 clubes em turno único; os 2 melhores de cada grupo avançam.',
      'Mata-mata: Oitavas de Final, Quartas de Final, Semifinais e Final em jogo único.',
    ],
    qualificationAndRelegation:
      'Próxima edição oficial marcada para a temporada 2029.',
    tiebreakers: ['Pontos', 'Saldo de gols', 'Gols pró'],
  },
];

export const REAL_COMPETITION_REGULATIONS_2026 = REAL_COMPETITION_REGULATIONS_2027;

export interface EffectiveCompetitionRules {
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
  maxSubstitutions: number;
  extraTimeSubBonus: number;
  yellowAccumulationSuspend: number;
  extraTimeOnKnockoutTie: boolean;
}

export function getEffectiveCompetitionRules(
  competitionId: string,
  customRegulations?: Record<string, Record<string, string | number | boolean>>
): EffectiveCompetitionRules {
  const custom = customRegulations?.[competitionId] || {};
  const isBrazilLeague = competitionId.startsWith('bra_') || competitionId === 'copa_brasil';
  return {
    pointsWin: Number(custom.pointsWin ?? 3),
    pointsDraw: Number(custom.pointsDraw ?? 1),
    pointsLoss: Number(custom.pointsLoss ?? 0),
    maxSubstitutions: Number(custom.maxSubstitutions ?? 5),
    extraTimeSubBonus: Number(custom.extraTimeSubBonus ?? 1),
    yellowAccumulationSuspend: Number(custom.yellowAccumulationSuspend ?? (isBrazilLeague ? 3 : 3)),
    extraTimeOnKnockoutTie: Boolean(custom.extraTimeOnKnockoutTie ?? true),
  };
}

