import { MatchFixture, Referee, RefereeFederation } from '../types/game';

export interface CompetitionCardRule {
  competitionId: string;
  label: string;
  yellowThreshold: number; // yellow cards needed for automatic 1-match ban
  twoYellowsIsRed: boolean;
  directRedBanMatches: number; // base suspension for straight red
  resetAfterStage?: string;
}

export const REAL_REFEREES: Referee[] = [
  // ===== BRASIL (CBF / FIFA) =====
  { id: 'ref_wilton', name: 'Wilton Pereira Sampaio', nationality: 'Brasil (GO)', federation: 'CBF', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_claus', name: 'Raphael Claus', nationality: 'Brasil (SP)', federation: 'CBF', strictness: 8, style: 'Rigoroso' },
  { id: 'ref_daronco', name: 'Anderson Daronco', nationality: 'Brasil (RS)', federation: 'CBF', strictness: 6, style: 'Dialogador' },
  { id: 'ref_arleu', name: 'Bruno Arleu de Araújo', nationality: 'Brasil (RJ)', federation: 'CBF', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_flavio', name: 'Flávio Rodrigues de Souza', nationality: 'Brasil (SP)', federation: 'CBF', strictness: 8, style: 'Rigoroso' },
  { id: 'ref_abatti', name: 'Ramon Abatti Abel', nationality: 'Brasil (SC)', federation: 'CBF', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_edina', name: 'Edina Alves Batista', nationality: 'Brasil (SP)', federation: 'CBF', strictness: 7, style: 'Rigoroso' },
  { id: 'ref_braulio', name: 'Bráulio da Silva Machado', nationality: 'Brasil (SC)', federation: 'CBF', strictness: 8, style: 'Rigoroso' },
  { id: 'ref_rodrigo_lima', name: 'Rodrigo José Pereira de Lima', nationality: 'Brasil (PE)', federation: 'CBF', strictness: 9, style: 'Severo' },
  { id: 'ref_zanovelli', name: 'Paulo Cesar Zanovelli', nationality: 'Brasil (MG)', federation: 'CBF', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_candancan', name: 'Matheus Delgado Candançan', nationality: 'Brasil (SP)', federation: 'CBF', strictness: 6, style: 'Dialogador' },
  { id: 'ref_klein', name: 'Rafael Rodrigo Klein', nationality: 'Brasil (RS)', federation: 'CBF', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_savio', name: 'Sávio Pereira Sampaio', nationality: 'Brasil (DF)', federation: 'CBF', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_wagner', name: 'Wagner do Nascimento Magalhães', nationality: 'Brasil (RJ)', federation: 'CBF', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_marcelo_lima', name: 'Marcelo de Lima Henrique', nationality: 'Brasil (CE)', federation: 'CBF', strictness: 6, style: 'Dialogador' },
  { id: 'ref_felipe_lima', name: 'Felipe Fernandes de Lima', nationality: 'Brasil (MG)', federation: 'CBF', strictness: 6, style: 'Dialogador' },
  { id: 'ref_alex_stefano', name: 'Alex Gomes Stefano', nationality: 'Brasil (RJ)', federation: 'CBF', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_lucas_torezin', name: 'Lucas Paulo Torezin', nationality: 'Brasil (PR)', federation: 'CBF', strictness: 7, style: 'Equilibrado' },

  // ===== CONMEBOL (América do Sul) =====
  { id: 'ref_tello', name: 'Facundo Tello', nationality: 'Argentina', federation: 'CONMEBOL', strictness: 8, style: 'Rigoroso' },
  { id: 'ref_herrera', name: 'Darío Herrera', nationality: 'Argentina', federation: 'CONMEBOL', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_falcon', name: 'Yael Falcón Pérez', nationality: 'Argentina', federation: 'CONMEBOL', strictness: 8, style: 'Rigoroso' },
  { id: 'ref_maza', name: 'Piero Maza', nationality: 'Chile', federation: 'CONMEBOL', strictness: 8, style: 'Rigoroso' },
  { id: 'ref_valenzuela', name: 'Jesús Valenzuela', nationality: 'Venezuela', federation: 'CONMEBOL', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_ostojich', name: 'Esteban Ostojich', nationality: 'Uruguai', federation: 'CONMEBOL', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_matonte', name: 'Andrés Matonte', nationality: 'Uruguai', federation: 'CONMEBOL', strictness: 8, style: 'Rigoroso' },
  { id: 'ref_roldan', name: 'Wilmar Roldán', nationality: 'Colômbia', federation: 'CONMEBOL', strictness: 9, style: 'Severo' },
  { id: 'ref_benitez', name: 'Juan Gabriel Benítez', nationality: 'Paraguai', federation: 'CONMEBOL', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_aragon', name: 'Augusto Aragón', nationality: 'Equador', federation: 'CONMEBOL', strictness: 7, style: 'Equilibrado' },

  // ===== UEFA (Europa) =====
  { id: 'ref_marciniak', name: 'Szymon Marciniak', nationality: 'Polônia', federation: 'UEFA', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_turpin', name: 'Clément Turpin', nationality: 'França', federation: 'UEFA', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_letexier', name: 'François Letexier', nationality: 'França', federation: 'UEFA', strictness: 8, style: 'Rigoroso' },
  { id: 'ref_oliver', name: 'Michael Oliver', nationality: 'Inglaterra', federation: 'UEFA', strictness: 6, style: 'Dialogador' },
  { id: 'ref_taylor', name: 'Anthony Taylor', nationality: 'Inglaterra', federation: 'UEFA', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_vincic', name: 'Slavko Vinčić', nationality: 'Eslovênia', federation: 'UEFA', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_mariani', name: 'Maurizio Mariani', nationality: 'Itália', federation: 'UEFA', strictness: 8, style: 'Rigoroso' },
  { id: 'ref_zwayer', name: 'Felix Zwayer', nationality: 'Alemanha', federation: 'UEFA', strictness: 8, style: 'Rigoroso' },
  { id: 'ref_makkelie', name: 'Danny Makkelie', nationality: 'Holanda', federation: 'UEFA', strictness: 6, style: 'Dialogador' },
  { id: 'ref_sanchez', name: 'José María Sánchez Martínez', nationality: 'Espanha', federation: 'UEFA', strictness: 9, style: 'Severo' },
  { id: 'ref_pinheiro', name: 'João Pinheiro', nationality: 'Portugal', federation: 'UEFA', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_kovacs', name: 'István Kovács', nationality: 'Romênia', federation: 'UEFA', strictness: 9, style: 'Severo' },

  // ===== FIFA / MUNDIAL / OUTRAS CONFEDERAÇÕES =====
  { id: 'ref_ramos', name: 'César Arturo Ramos', nationality: 'México', federation: 'FIFA', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_faghani', name: 'Alireza Faghani', nationality: 'Austrália', federation: 'FIFA', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_elfath', name: 'Ismail Elfath', nationality: 'Estados Unidos', federation: 'FIFA', strictness: 6, style: 'Dialogador' },
  { id: 'ref_beida', name: 'Dahane Beida', nationality: 'Mauritânia', federation: 'FIFA', strictness: 7, style: 'Equilibrado' },
  { id: 'ref_al_hoish', name: 'Mohammed Al-Hoish', nationality: 'Arábia Saudita', federation: 'FIFA', strictness: 7, style: 'Equilibrado' },
];

export function resolveRefereeFederation(competitionId: string): RefereeFederation {
  const id = (competitionId || '').toLowerCase();
  if (
    id.startsWith('bra_') ||
    id.startsWith('copa_brasil') ||
    id.startsWith('copa_nordeste') ||
    id.startsWith('copa_verde') ||
    id.startsWith('copa_sul_sudeste') ||
    id.startsWith('supercopa_brasil') ||
    id.startsWith('est_')
  ) {
    return 'CBF';
  }
  if (
    id.includes('libertadores') ||
    id.includes('sul_americana') ||
    id.includes('recopa') ||
    id.startsWith('supercopa_arg') ||
    id.startsWith('trofeo_campeones_arg') ||
    id.startsWith('arg_') ||
    id.startsWith('uru_') ||
    id.startsWith('col_') ||
    id.startsWith('chi_') ||
    id.startsWith('ecu_') ||
    id.startsWith('par_') ||
    id.startsWith('per_') ||
    id.startsWith('bol_') ||
    id.startsWith('ven_') ||
    id.startsWith('cup_arg') ||
    id.startsWith('cup_col') ||
    id.startsWith('cup_chi')
  ) {
    return 'CONMEBOL';
  }
  if (
    id.startsWith('champions') ||
    id.startsWith('europa_league') ||
    id.startsWith('conference_league') ||
    id.startsWith('uefa_') ||
    id.startsWith('community_shield') ||
    id.startsWith('supercopa_esp') ||
    id.startsWith('supercoppa_ita') ||
    id.startsWith('dfl_supercup') ||
    id.startsWith('trophee_champions') ||
    id.startsWith('supertaca_por') ||
    id.startsWith('johan_cruyff_schaal') ||
    id.startsWith('eng_') ||
    id.startsWith('esp_') ||
    id.startsWith('ita_') ||
    id.startsWith('ger_') ||
    id.startsWith('fra_') ||
    id.startsWith('por_') ||
    id.startsWith('eur_') ||
    id.startsWith('cup_eng') ||
    id.startsWith('cup_esp') ||
    id.startsWith('cup_ita') ||
    id.startsWith('cup_ger') ||
    id.startsWith('cup_fra') ||
    id.startsWith('cup_por')
  ) {
    return 'UEFA';
  }
  return 'FIFA';
}

const REFEREES_BY_ID = new Map<string, Referee>(REAL_REFEREES.map((r) => [r.id, r]));
const REFEREES_BY_FED: Record<RefereeFederation, Referee[]> = {
  CBF: REAL_REFEREES.filter((r) => r.federation === 'CBF'),
  CONMEBOL: REAL_REFEREES.filter((r) => r.federation === 'CONMEBOL'),
  UEFA: REAL_REFEREES.filter((r) => r.federation === 'UEFA'),
  FIFA: REAL_REFEREES.filter((r) => r.federation === 'FIFA' || r.strictness >= 7),
};

export function getRefereeForFixture(fixture: Pick<MatchFixture, 'id' | 'competitionId' | 'refereeId' | 'refereeName' | 'refereeCountry' | 'refereeStrictness' | 'refereeStyle'>): Referee {
  if (fixture.refereeId) {
    const found = REFEREES_BY_ID.get(fixture.refereeId);
    if (found) return found;
  }
  if (fixture.refereeName) {
    return {
      id: fixture.refereeId || 'ref_custom',
      name: fixture.refereeName,
      nationality: fixture.refereeCountry || 'FIFA',
      federation: resolveRefereeFederation(fixture.competitionId),
      strictness: fixture.refereeStrictness ?? 7,
      style: fixture.refereeStyle ?? 'Equilibrado',
    };
  }

  const fed = resolveRefereeFederation(fixture.competitionId);
  const pool = REFEREES_BY_FED[fed];
  const finalPool = pool.length > 0 ? pool : REAL_REFEREES;

  let hash = 0;
  for (let i = 0; i < fixture.id.length; i++) {
    hash = (hash * 31 + fixture.id.charCodeAt(i)) >>> 0;
  }
  return finalPool[hash % finalPool.length];
}

export function attachRefereeToFixture(fixture: MatchFixture): MatchFixture {
  if (fixture.refereeName) return fixture;
  const ref = getRefereeForFixture(fixture);
  return {
    ...fixture,
    refereeId: ref.id,
    refereeName: ref.name,
    refereeCountry: ref.nationality,
    refereeStrictness: ref.strictness,
    refereeStyle: ref.style,
  };
}

/**
 * Regras oficiais de acúmulo de cartões amarelos e suspensões por competição.
 */
export function getCompetitionCardRule(competitionId: string): CompetitionCardRule {
  const id = (competitionId || '').toLowerCase().replace(/_ko$/, '');

  // Brasil (CBF): 3 amarelos = 1 jogo de suspensão automática
  if (id.startsWith('bra_') || id === 'copa_brasil' || id.startsWith('copa_nordeste') || id.startsWith('copa_verde') || id.startsWith('copa_sul_sudeste') || id.startsWith('est_')) {
    return {
      competitionId: id,
      label: 'Regra CBF/Estaduais (3 amarelos = suspensão)',
      yellowThreshold: 3,
      twoYellowsIsRed: true,
      directRedBanMatches: 1,
    };
  }

  // CONMEBOL (Libertadores / Sul-Americana): 3 amarelos acumulados = 1 jogo (zera nas semis na vida real)
  if (id.includes('libertadores') || id.includes('sul_americana')) {
    return {
      competitionId: id,
      label: 'Regra CONMEBOL (3 amarelos = suspensão)',
      yellowThreshold: 3,
      twoYellowsIsRed: true,
      directRedBanMatches: 1,
      resetAfterStage: 'Quartas de Final',
    };
  }

  // UEFA (Champions / Europa / Conference): 3 amarelos = 1 jogo (regra oficial UEFA)
  if (id === 'champions' || id === 'europa_league' || id === 'conference_league') {
    return {
      competitionId: id,
      label: 'Regra UEFA (3 amarelos = suspensão)',
      yellowThreshold: 3,
      twoYellowsIsRed: true,
      directRedBanMatches: 1,
      resetAfterStage: 'Quartas de Final',
    };
  }

  // França (Ligue 1 / 2 / Copa): 3 amarelos = 1 jogo
  if (id.startsWith('fra_') || id === 'cup_fra') {
    return {
      competitionId: id,
      label: 'Regra FFF/LFP (3 amarelos = suspensão)',
      yellowThreshold: 3,
      twoYellowsIsRed: true,
      directRedBanMatches: 1,
    };
  }

  // Torneios Curtos / Mundiais: 2 amarelos = 1 jogo
  if (id === 'mundial' || id === 'intercontinental') {
    return {
      competitionId: id,
      label: 'Regra FIFA Torneio Curto (2 amarelos = suspensão)',
      yellowThreshold: 2,
      twoYellowsIsRed: true,
      directRedBanMatches: 1,
      resetAfterStage: 'Quartas de Final',
    };
  }

  // Supercopas / Amistosos: apenas expulsão gera gancho imediato
  if (
    id === 'supercopa_brasil' ||
    id === 'uefa_supercup' ||
    id === 'recopa_sulamericana' ||
    id === 'supercopa_arg' ||
    id === 'trofeo_campeones_arg' ||
    id === 'community_shield' ||
    id === 'supercopa_esp' ||
    id === 'supercoppa_ita' ||
    id === 'dfl_supercup' ||
    id === 'trophee_champions' ||
    id === 'supertaca_por' ||
    id === 'johan_cruyff_schaal' ||
    id === 'friendly'
  ) {
    return {
      competitionId: id,
      label: id === 'friendly' ? 'Amistoso (sem acúmulo de amarelos)' : 'Jogo Único / Supercopa',
      yellowThreshold: 99,
      twoYellowsIsRed: true,
      directRedBanMatches: id === 'friendly' ? 0 : 1,
    };
  }

  // Premier League, La Liga, Serie A Itália, Bundesliga, Portugal, MLS, Arábia, Liga Argentina etc.: 5 amarelos = 1 jogo
  return {
    competitionId: id,
    label: 'Regra Ligas Internacionais (5 amarelos = suspensão)',
    yellowThreshold: 5,
    twoYellowsIsRed: true,
    directRedBanMatches: 1,
  };
}
