import { DIVISIONS } from '../data/countriesAndLeagues';
import { Club, Player, PlayerStarTier, PositionCode } from '../types/game';

const DIVISION_BY_ID = new Map(DIVISIONS.map((d) => [d.id, d]));

const RED_LEGEND_IDS = new Set(['p_cr7', 'p_messi']);
const RED_LEGEND_NAMES = new Set(['cristiano ronaldo', 'lionel messi']);

// Craques e ídolos consagrados dos principais clubes (Estrela Amarela)
const GOLD_STAR_NAMES = new Set([
  // Mundiais / Europa
  'kylian mbappé',
  'vinícius júnior',
  'jude bellingham',
  'rodrygo',
  'federico valverde',
  'thibaut courtois',
  'lamine yamal',
  'pedri',
  'raphinha',
  'erling haaland',
  'rodri',
  'phil foden',
  'rúben dias',
  'bukayo saka',
  'viktor gyökeres',
  'martin ødegaard',
  'declan rice',
  'william saliba',
  'mohamed salah',
  'florian wirtz',
  'virgil van dijk',
  'alexis mac allister',
  'cole palmer',
  'enzo fernández',
  'bruno fernandes',
  'julián álvarez',
  'ousmane dembélé',
  'vitinha',
  'achraf hakimi',
  'harry kane',
  'jamal musiala',
  'michael olise',
  'joshua kimmich',
  'lautaro martínez',
  'nicolò barella',
  'rafael leão',
  'mike maignan',
  'gleison bremer',
  'pedro gonçalves',
  'alexander isak',
  'bruno guimarães',
  'ollie watkins',
  'emiliano martínez',
  'dejan kulusevski',
  'cristian romero',
  'jarrod bowen',
  'nico williams',
  'isco',
  'scott mctominay',
  'romelu lukaku',
  'ademola lookman',
  'paulo dybala',
  'diogo costa',
  'victor osimhen',
  'mauro icardi',
  // Arábia / MLS / América do Sul
  'sadio mané',
  'aleksandar mitrović',
  'sergej milinković-savić',
  'rúben neves',
  'joão cancelo',
  'yassine bounou',
  'karim benzema',
  "n'golo kanté",
  'moussa diaby',
  'riyad mahrez',
  'luis suárez',
  'rodrigo de paul',
  'heung-min son',
  'leandro paredes',
  'edinson cavani',
  'gonzalo montiel',
  // Brasil (Craques e Ídolos de Clubes)
  'neymar jr',
  'gabriel barbosa (gabigol)',
  'giorgian de arrascaeta',
  'lucas paquetá',
  'pedro',
  'nicolás de la cruz',
  'bruno henrique',
  'agustín rossi',
  'gustavo gómez',
  'andreas pereira',
  'jhon arias',
  'paulinho',
  'joaquín piquerez',
  'memphis depay',
  'rodrigo garro',
  'yuri alberto',
  'hugo souza',
  'lucas moura',
  'jonathan calleri',
  'luciano',
  'hulk',
  'gustavo scarpa',
  'cássio',
  'gerson',
  'matheus pereira',
  'thiago silva',
  'fábio',
  'paulo henrique ganso',
  'germán cano',
  'guilherme arana',
  'weverton',
  'mathías villasanti',
  'alan patrick',
  'sergio rochet',
  'léo jardim',
  'pablo vegetti',
  'éverton ribeiro',
  'alex telles',
  'hakim ziyech',
  'philippe coutinho',
  'danilo',
]);

// Promessas que vão virar craques ou ídolos (Estrela Prata)
const SILVER_PROSPECT_NAMES = new Set([
  'estêvão',
  'endrick',
  'pau cubarsí',
  'gavi',
  'kenan yıldız',
  'benjamin šeško',
  'xavi simons',
  'hugo ekitike',
  'vitor roque',
  'jp chermont',
  'breno bidon',
  'kaio jorge',
  'pablo maia',
  'álvaro montoro',
  'agustín giay',
  'evertton araújo',
  'facundo bernal',
  'john kennedy',
  'roberto renan',
  'robert renan',
  'matías segovia',
  'lucas ronier',
  'pedro morisco',
  'mycael',
  'marcos leonardo',
  'ângelo gabriel',
  'federico redondo',
  'murillo',
  'joão pedro',
  'rodrigo muniz',
  'marino hinestroza',
  'cuiabano',
  'alejo véliz',
  'kaio césar',
  'dyogo alves',
  'felipe longo',
  'vanderlan',
  'mateo ponte',
  'anatoliy trubin',
]);

export function resolveInitialStarTier(player: {
  id: string;
  name: string;
  age: number;
  overall: number;
  potential: number;
}): PlayerStarTier {
  const normalized = player.name.trim().toLowerCase();

  // Apenas Cristiano Ronaldo e Messi começam com Estrela Vermelha máxima
  if (RED_LEGEND_IDS.has(player.id) || RED_LEGEND_NAMES.has(normalized)) {
    return 'red';
  }

  // Jovens prodígios que ainda estão se tornando craques/ídolos começam com Estrela Prata
  if (
    SILVER_PROSPECT_NAMES.has(normalized) ||
    (player.age <= 22 && player.overall <= 83 && player.potential >= 84)
  ) {
    return 'silver';
  }

  // Craques consagrados e ídolos dos times recebem Estrela Amarela
  if (
    GOLD_STAR_NAMES.has(normalized) ||
    player.overall >= 83 ||
    (player.age >= 30 && player.overall >= 79)
  ) {
    return 'gold';
  }

  // Outras promessas jovens com alto teto recebem Estrela Prata
  if (
    player.age <= 24 &&
    (player.potential >= 82 || player.potential - player.overall >= 5)
  ) {
    return 'silver';
  }

  return 'none';
}

export function computeRealisticMarketValueBRL(params: {
  overall: number;
  potential: number;
  age: number;
  primaryPosition: PositionCode;
  starTier?: PlayerStarTier;
  clubId?: string | null;
}): number {
  if (params.clubId === null) return 0;

  const ovr = Math.max(45, Math.min(99, params.overall));
  let base: number;
  if (ovr < 65) {
    base = 380_000 * Math.pow(1.15, ovr - 55);
  } else if (ovr < 75) {
    base = 1_550_000 * Math.pow(1.21, ovr - 65);
  } else if (ovr < 83) {
    base = 10_500_000 * Math.pow(1.22, ovr - 75);
  } else if (ovr <= 88) {
    base = 52_000_000 * Math.pow(1.20, ovr - 83);
  } else {
    // Suavização acima de OVR 88 para evitar valores irreais de múltiplos bilhões
    base = 129_400_000 * Math.pow(1.11, ovr - 88);
  }

  // Posição: atacantes e meias valem um pouco mais, goleiros um pouco menos
  const posFactor =
    params.primaryPosition === 'ATA' || params.primaryPosition === 'PD' || params.primaryPosition === 'PE'
      ? 1.08
      : params.primaryPosition === 'MEI' || params.primaryPosition === 'MC'
      ? 1.04
      : params.primaryPosition === 'GOL'
      ? 0.84
      : 0.96;

  // Fator idade
  let ageFactor = 1.0;
  if (params.age <= 20) ageFactor = 1.32;
  else if (params.age <= 24) ageFactor = 1.24;
  else if (params.age <= 27) ageFactor = 1.12;
  else if (params.age <= 29) ageFactor = 0.94;
  else if (params.age <= 31) ageFactor = 0.72;
  else if (params.age <= 33) ageFactor = 0.48;
  else if (params.age <= 36) ageFactor = 0.30;
  else ageFactor = 0.19;

  // Fator potencial (jovens com teto alto valem mais, de forma controlada)
  const potDelta = Math.max(0, params.potential - ovr);
  const potFactor = params.age <= 25 ? 1 + Math.min(0.28, potDelta * 0.035) : 1.0;

  // Diferenciação clara entre estrelas e jogadores comuns
  const tier = params.starTier || 'none';
  const tierFactor =
    tier === 'red' ? 1.55 : tier === 'gold' ? 1.36 : tier === 'silver' ? 1.24 : 0.80;

  let value = base * posFactor * ageFactor * potFactor * tierFactor;

  if (tier === 'red') {
    value = Math.max(value, 85_000_000);
  } else if (tier === 'gold') {
    value = Math.max(value, 14_000_000);
  } else if (tier === 'silver') {
    value = Math.max(value, 4_500_000);
  }

  // Teto máximo realista (~€185M–€200M = ~R$ 1,15B)
  value = Math.min(value, 1_150_000_000);

  // Arredondamento limpo em R$
  if (value >= 100_000_000) return Math.round(value / 1_000_000) * 1_000_000;
  if (value >= 10_000_000) return Math.round(value / 500_000) * 500_000;
  if (value >= 1_000_000) return Math.round(value / 100_000) * 100_000;
  return Math.max(250_000, Math.round(value / 50_000) * 50_000);
}

const SALARY_COUNTRY_FACTORS: Record<string, number> = {
  eng: 1.40,
  esp: 1.24,
  ger: 1.22,
  ksa: 1.25,
  ita: 1.12,
  fra: 1.06,
  usa: 0.94,
  eur: 0.92,
  por: 0.88,
  wor: 0.85,
  bra: 0.88,
  arg: 0.64,
  col: 0.50,
  ecu: 0.48,
  chi: 0.48,
  uru: 0.46,
  par: 0.38,
  per: 0.38,
  bol: 0.35,
  ven: 0.34,
};

export interface ClubSalaryEconomyContext {
  countryId?: string;
  divisionId?: string;
  reputation?: number;
}

export function getClubSalaryScaleFactor(clubEconomy?: ClubSalaryEconomyContext): number {
  if (!clubEconomy) return 1.0;
  const cFactor = clubEconomy.countryId ? SALARY_COUNTRY_FACTORS[clubEconomy.countryId] ?? 0.52 : 0.9;
  const div = clubEconomy.divisionId ? DIVISION_BY_ID.get(clubEconomy.divisionId) : undefined;
  const tier = div?.tier ?? 1;
  const tierFactor = tier === 1 ? 1.0 : tier === 2 ? 0.62 : tier === 3 ? 0.44 : 0.34;
  const rep = clubEconomy.reputation ?? 72;
  const repFactor = rep >= 86 ? 1.20 : rep >= 80 ? 1.06 : rep >= 72 ? 0.92 : rep >= 65 ? 0.78 : 0.66;
  return Math.max(0.24, Math.min(1.55, cFactor * tierFactor * repFactor));
}

export function computeWeeklySalaryBRL(
  marketValue: number,
  overall: number,
  starTier: PlayerStarTier = 'none',
  clubEconomy?: ClubSalaryEconomyContext
): number {
  const ovr = Math.max(45, Math.min(99, overall));
  let ovrBase: number;
  if (ovr <= 65) {
    ovrBase = 4_200 * Math.pow(1.132, ovr - 55);
  } else if (ovr <= 72) {
    ovrBase = 14_500 * Math.pow(1.22, ovr - 65);
  } else if (ovr <= 80) {
    ovrBase = 58_300 * Math.pow(1.275, ovr - 72);
  } else {
    const mid = 406_000 * Math.pow(1.206, Math.min(90, ovr) - 80);
    ovrBase = ovr > 90 ? mid * Math.pow(1.12, ovr - 90) : mid;
  }

  const tierFloor =
    starTier === 'red' ? 1_450_000 : starTier === 'gold' ? 120_000 : starTier === 'silver' ? 24_000 : 4_500;
  const tierMult =
    starTier === 'red' ? 1.32 : starTier === 'gold' ? 1.16 : starTier === 'silver' ? 1.05 : 1.0;

  const fromValue = marketValue * 0.0018;
  const blended = (ovrBase * 0.72 + fromValue * 0.28) * tierMult;
  const clubScale = getClubSalaryScaleFactor(clubEconomy);
  const scaledFloor = Math.max(3_000, Math.round(tierFloor * Math.min(1.2, Math.max(0.35, clubScale))));
  const raw = Math.max(scaledFloor, blended * clubScale);

  if (raw >= 100_000) return Math.round(raw / 5_000) * 5_000;
  return Math.max(3_000, Math.round(raw / 500) * 500);
}

export function getStarTierLabel(tier?: PlayerStarTier): string {
  switch (tier) {
    case 'red':
      return 'Lenda Máxima (Estrela Vermelha)';
    case 'gold':
      return 'Craque / Ídolo (Estrela Amarela)';
    case 'silver':
      return 'Promessa (Estrela Prata)';
    default:
      return 'Jogador de Elenco';
  }
}

export function syncPlayerEconomyAndStars(players: Player[], clubs?: Club[]): Player[] {
  const clubsMap = clubs ? new Map(clubs.map((c) => [c.id, c])) : null;
  return players.map((p) => {
    const starTier = p.starTier || resolveInitialStarTier(p);
    const club = p.clubId && clubsMap ? clubsMap.get(p.clubId) : undefined;
    const marketValue =
      p.clubId === null
        ? 0
        : computeRealisticMarketValueBRL({
            overall: p.overall,
            potential: p.potential,
            age: p.age,
            primaryPosition: p.primaryPosition,
            starTier,
            clubId: p.clubId,
          });
    const weeklySalary = computeWeeklySalaryBRL(marketValue, p.overall, starTier, club);
    return {
      ...p,
      starTier,
      evolutionXp: p.evolutionXp ?? 0,
      marketValue,
      weeklySalary,
    };
  });
}

function boostAttributesOnLevelUp(player: Player): Player['attributes'] {
  const isGK = player.primaryPosition === 'GOL';
  const isDef = player.primaryPosition === 'ZAG' || player.primaryPosition === 'LD' || player.primaryPosition === 'LE';
  const isAtt = player.primaryPosition === 'ATA' || player.primaryPosition === 'PD' || player.primaryPosition === 'PE';
  const clamp = (v: number) => Math.max(20, Math.min(99, v));

  return {
    technical: {
      passing: clamp(player.attributes.technical.passing + (isGK ? 0 : 1)),
      finishing: clamp(player.attributes.technical.finishing + (isAtt ? 2 : isDef ? 0 : 1)),
      dribbling: clamp(player.attributes.technical.dribbling + (isGK ? 0 : 1)),
      marking: clamp(player.attributes.technical.marking + (isDef ? 2 : isAtt ? 0 : 1)),
      crossing: clamp(player.attributes.technical.crossing + (player.primaryPosition === 'LD' || player.primaryPosition === 'LE' || player.primaryPosition === 'PD' || player.primaryPosition === 'PE' ? 2 : isGK ? 0 : 1)),
      goalkeeping: clamp(player.attributes.technical.goalkeeping + (isGK ? 2 : 0)),
    },
    physical: {
      pace: clamp(player.attributes.physical.pace + (player.age <= 26 ? 1 : 0)),
      stamina: clamp(player.attributes.physical.stamina + 1),
      strength: clamp(player.attributes.physical.strength + 1),
      agility: clamp(player.attributes.physical.agility + (player.age <= 27 ? 1 : 0)),
    },
    mental: {
      vision: clamp(player.attributes.mental.vision + 1),
      positioning: clamp(player.attributes.mental.positioning + 1),
      composure: clamp(player.attributes.mental.composure + 1),
      workRate: clamp(player.attributes.mental.workRate + 1),
    },
  };
}

/**
 * Evolução constante dos jogadores a cada bloco de partidas/rodadas.
 * Acumula evolutionXp, sobe atributos/OVR conforme idade, potencial, moral e desempenho,
 * promove estrelas (none -> silver -> gold -> red) e recalcula o valor de mercado em R$.
 */
export function evolvePlayersAfterMatches(
  players: Player[],
  clubMatchCount: Map<string, number>,
  playerMatchPerf?: Map<string, { goals: number; assists: number }>,
  baseDaysTick = 0
): Player[] {
  if (clubMatchCount.size === 0 && baseDaysTick <= 0) return players;

  return players.map((p) => {
    const matchesPlayed = p.clubId ? clubMatchCount.get(p.clubId) || 0 : 0;
    const perf = playerMatchPerf?.get(p.id);

    if (matchesPlayed === 0 && baseDaysTick <= 0) return p;

    const currentTier: PlayerStarTier = p.starTier || resolveInitialStarTier(p);
    const currentXp = p.evolutionXp ?? 0;

    // Fator idade: jovens evoluem mais rápido de forma gradual e realista
    const ageSpeed =
      p.age <= 20
        ? 10
        : p.age <= 23
        ? 8
        : p.age <= 27
        ? 5.5
        : p.age <= 30
        ? 3.2
        : p.age <= 34
        ? 1.5
        : 0.8;

    const headroom = Math.max(0, p.potential - p.overall);
    const headroomBonus = headroom > 0 ? Math.min(10, headroom * 1.1) : 1;
    const moraleFactor = 0.75 + (p.morale / 100) * 0.50;
    const profFactor = 0.8 + (p.personality.professionalism / 100) * 0.4;
    const starBonus =
      currentTier === 'silver' ? 1.18 : currentTier === 'gold' ? 1.08 : currentTier === 'red' ? 1.04 : 1.0;

    const matchXp =
      matchesPlayed > 0
        ? matchesPlayed * (ageSpeed + headroomBonus * 0.35) * moraleFactor * profFactor * starBonus
        : 0;
    const perfXp = perf ? perf.goals * 10 + perf.assists * 7 : 0;
    const passiveTrainingXp =
      baseDaysTick > 0 && p.clubId ? baseDaysTick * (p.age <= 24 ? 0.75 : 0.38) * profFactor : 0;

    let nextXp = currentXp + matchXp + perfXp + passiveTrainingXp;
    let nextOverall = p.overall;
    let nextPotential = p.potential;
    let nextAttributes = p.attributes;
    let nextTier: PlayerStarTier = currentTier;
    let changed = false;

    const maxCap = Math.min(95, Math.max(p.potential + (p.age <= 25 && p.morale >= 84 ? 1 : 0), p.overall));

    // Sobe OVR a cada 100 de XP acumulado
    while (nextXp >= 100 && nextOverall < maxCap) {
      nextXp -= 100;
      nextOverall += 1;
      nextAttributes = boostAttributesOnLevelUp({ ...p, overall: nextOverall, attributes: nextAttributes });
      changed = true;
    }

    // Limita XP residual se já atingiu o teto
    if (nextOverall >= maxCap && nextXp > 99) {
      // Jogador no auge acumula XP para promoção de estrela máxima (red)
      if (nextTier === 'gold' && nextOverall >= 89 && nextXp >= 320) {
        nextTier = 'red';
        nextXp = 0;
        nextPotential = Math.min(98, Math.max(nextPotential, nextOverall + 1));
        changed = true;
      } else {
        nextXp = Math.min(nextXp, 350);
      }
    }

    // Promoção progressiva de estrelas
    if (nextTier === 'none') {
      if ((p.age <= 24 && (nextOverall >= 75 || nextPotential >= 82)) || nextOverall >= 79) {
        nextTier = 'silver';
        changed = true;
      }
    }
    if (nextTier === 'silver') {
      if (nextOverall >= 83 || (nextOverall >= 81 && p.age >= 23)) {
        nextTier = 'gold';
        changed = true;
      }
    }
    if (nextTier === 'gold') {
      if (nextOverall >= 91 || (nextOverall >= 89 && nextXp >= 220)) {
        nextTier = 'red';
        changed = true;
      }
    }

    const nextMarketValue = changed
      ? computeRealisticMarketValueBRL({
          overall: nextOverall,
          potential: nextPotential,
          age: p.age,
          primaryPosition: p.primaryPosition,
          starTier: nextTier,
          clubId: p.clubId,
        })
      : p.marketValue;

    const nextSalary = changed
      ? Math.max(
          3_000,
          Math.min(
            Math.round((Math.max(p.weeklySalary, 5_000) * 1.12) / 500) * 500,
            computeWeeklySalaryBRL(nextMarketValue, nextOverall, nextTier)
          )
        )
      : p.weeklySalary;

    return {
      ...p,
      overall: nextOverall,
      potential: nextPotential,
      attributes: nextAttributes,
      starTier: nextTier,
      evolutionXp: Math.round(nextXp),
      marketValue: nextMarketValue,
      weeklySalary: nextSalary,
    };
  });
}
