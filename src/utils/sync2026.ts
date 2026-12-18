import { CareerSave, Club, Player, SeasonState } from '../types/game';
import {
  MIN_CLUB_SQUAD_SIZE,
  computeAverageTicketPrice,
  createInitialUniverse,
  ensureAllPlayersHaveShirtNumbers,
  generateSquadPlayersForClub,
  getDefaultStadiumSectors,
  getSuggestedTicketPrices,
} from '../data/clubsAndPlayers';
import {
  ACTIVE_ESTADUAIS_CONFIG,
  buildContinentalAndCupFixtures2026,
  createInitialSeasonState,
  ensureSeasonState,
  isClubWorldCupYear,
  NATIONAL_CUPS_CONFIG,
} from '../engine/seasonEngine';
import {
  computeRealisticMarketValueBRL,
  computeWeeklySalaryBRL,
  resolveInitialStarTier,
} from './playerEvolution';

export interface Sync2026Options {
  updateVisuals: boolean;
  updateSquadsAndCompetitions: boolean;
}

export interface Sync2026Result {
  updatedSave: CareerSave;
  summary: string;
}

export function syncSaveWith2026Database(
  save: CareerSave,
  options: Sync2026Options
): Sync2026Result {
  const fresh = createInitialUniverse();
  const freshClubsMap = new Map(fresh.clubs.map((c) => [c.id, c]));

  let clubsUpdatedCount = 0;
  let clubsAddedCount = 0;
  let playersMergedCount = 0;
  let competitionsAddedCount = 0;

  let nextClubs: Club[] = save.clubs.map((club) => {
    const ref = !club.isCustom ? freshClubsMap.get(club.id) : undefined;
    const stadiumSectors = club.stadiumSectors || getDefaultStadiumSectors(club.stadiumCapacity);
    const useSuggested = !club.ticketPrices || club.ticketPrices.useSuggested;
    const ticketPrices = useSuggested ? getSuggestedTicketPrices(club) : club.ticketPrices!;
    const mergedRealTitles =
      ref && ref.realTitles.length > (club.realTitles?.length || 0)
        ? ref.realTitles
        : club.realTitles;

    const enrichedClub: Club = {
      ...club,
      budget:
        !club.isCustom && ref && club.countryId !== 'bra' && club.budget < ref.budget * 0.65
          ? ref.budget
          : club.budget,
      realTitles: mergedRealTitles,
      stadiumSectors,
      ticketPrices,
      ticketPrice: useSuggested ? computeAverageTicketPrice(stadiumSectors, ticketPrices) : club.ticketPrice,
    };
    if (!options.updateVisuals || !ref) return enrichedClub;
    clubsUpdatedCount++;
    return {
      ...enrichedClub,
      crest: {
        ...ref.crest,
        customImageUrl: club.crest.customImageUrl || ref.crest.customImageUrl,
      },
      kits: {
        home: {
          ...ref.kits.home,
          customImageUrl: club.kits.home.customImageUrl,
        },
        away: {
          ...ref.kits.away,
          customImageUrl: club.kits.away.customImageUrl,
        },
        third: {
          ...ref.kits.third,
          customImageUrl: club.kits.third.customImageUrl,
        },
      },
    };
  });

  let nextPlayers: Player[] = [...save.players];
  let nextSeasonState: SeasonState = ensureSeasonState(save);

  if (options.updateSquadsAndCompetitions) {
    const existingClubIds = new Set(nextClubs.map((c) => c.id));
    const newlyAddedClubIds = new Set<string>();

    fresh.clubs.forEach((fc) => {
      if (!existingClubIds.has(fc.id)) {
        nextClubs = [...nextClubs, fc];
        newlyAddedClubIds.add(fc.id);
        clubsAddedCount++;
      }
    });

    const transferredPlayerIds = new Set(
      (nextSeasonState.transfers || []).map((t) => t.playerId)
    );
    const protectedPlayerIds = new Set([
      ...(save.tactics?.starters || []).map((s) => s.playerId),
      ...(save.tactics?.benchIds || []),
      ...Array.from(transferredPlayerIds),
    ]);

    const existingPlayerIds = new Set(nextPlayers.map((p) => p.id));
    const existingNameAtClub = new Set(
      nextPlayers.map((p) => `${p.clubId || 'free'}::${p.name.toLowerCase()}`)
    );

    // 1. Add full squads for newly added clubs (e.g. CONMEBOL 2026 leagues)
    if (newlyAddedClubIds.size > 0) {
      const newClubSquads = fresh.players.filter(
        (fp) => fp.clubId && newlyAddedClubIds.has(fp.clubId) && !existingPlayerIds.has(fp.id)
      );
      if (newClubSquads.length > 0) {
        nextPlayers = [...nextPlayers, ...newClubSquads];
        newClubSquads.forEach((p) => {
          existingPlayerIds.add(p.id);
          existingNameAtClub.add(`${p.clubId}::${p.name.toLowerCase()}`);
        });
        playersMergedCount += newClubSquads.length;
      }
    }

    // 2. Sync verified real players on existing clubs safely
    const verifiedFresh = fresh.players.filter((p) => !p.isGenerated && p.clubId);
    const verifiedCountByClub = new Map<string, number>();
    verifiedFresh.forEach((p) => {
      if (p.clubId) {
        verifiedCountByClub.set(p.clubId, (verifiedCountByClub.get(p.clubId) || 0) + 1);
      }
    });

    const missingVerified = verifiedFresh.filter(
      (fp) =>
        !existingPlayerIds.has(fp.id) &&
        !existingNameAtClub.has(`${fp.clubId}::${fp.name.toLowerCase()}`)
    );

    const removeFillerIds = new Set<string>();
    const missingByClub = new Map<string, Player[]>();
    missingVerified.forEach((p) => {
      if (!p.clubId) return;
      const arr = missingByClub.get(p.clubId) || [];
      arr.push(p);
      missingByClub.set(p.clubId, arr);
    });

    // For clubs with a full verified squad (>= MIN_CLUB_SQUAD_SIZE), strip all non-protected fictional players
    verifiedCountByClub.forEach((verifiedCount, clubId) => {
      if (verifiedCount >= MIN_CLUB_SQUAD_SIZE) {
        nextPlayers.forEach((p) => {
          if (p.clubId === clubId && p.isGenerated && !protectedPlayerIds.has(p.id)) {
            removeFillerIds.add(p.id);
          }
        });
      }
    });

    missingByClub.forEach((additions, clubId) => {
      const removableFiller = nextPlayers.filter(
        (p) =>
          p.clubId === clubId &&
          p.isGenerated &&
          !protectedPlayerIds.has(p.id) &&
          !removeFillerIds.has(p.id)
      );
      removableFiller.slice(0, additions.length).forEach((rf) => {
        removeFillerIds.add(rf.id);
      });
    });

    if (missingVerified.length > 0 || removeFillerIds.size > 0) {
      nextPlayers = [
        ...nextPlayers.filter((p) => !removeFillerIds.has(p.id)),
        ...missingVerified,
      ];
      playersMergedCount += missingVerified.length;
    }

    // 2b. Calibrate 2027 shirt numbers for existing non-custom real players
    const freshShirtById = new Map<string, number>();
    const freshShirtByClubName = new Map<string, number>();
    fresh.players.forEach((fp) => {
      if (!fp.isGenerated && fp.shirtNumber) {
        freshShirtById.set(fp.id, fp.shirtNumber);
        if (fp.clubId) {
          freshShirtByClubName.set(`${fp.clubId}::${fp.name.toLowerCase()}`, fp.shirtNumber);
        }
      }
    });
    nextPlayers = nextPlayers.map((p) => {
      if (p.id.startsWith('custom_db_player_') || p.isGenerated) return p;
      const desired =
        freshShirtById.get(p.id) ||
        (p.clubId ? freshShirtByClubName.get(`${p.clubId}::${p.name.toLowerCase()}`) : undefined);
      if (desired && desired !== p.shirtNumber) {
        return { ...p, shirtNumber: desired };
      }
      return p;
    });

    // 3. Add missing South American & European leagues, Estaduais, Regionais, Continental Cups & National Cups
    const freshSeasonRef = createInitialSeasonState(nextClubs, save.currentClubId, save.currentDate);
    const extra = buildContinentalAndCupFixtures2026(
      nextClubs,
      save.currentClubId,
      save.currentDate
    );

    const existingFixtureCompIds = new Set(nextSeasonState.fixtures.map((f) => f.competitionId));
    const missingStandings = { ...nextSeasonState.standings };
    const missingFixtures: typeof nextSeasonState.fixtures = [];
    const missingNationalCupsStage = { ...(nextSeasonState.nationalCupsStage || {}) };

    const yr = nextSeasonState.seasonYear || Number(save.season) || 2027;
    const allMainDivs = [
      'arg_1', 'arg_2', 'uru_1', 'uru_2', 'col_1', 'col_2', 'chi_1', 'chi_2',
      'ecu_1', 'ecu_2', 'par_1', 'par_2', 'per_1', 'per_2', 'bol_1', 'bol_2', 'ven_1', 'ven_2',
      'eng_1', 'eng_2', 'esp_1', 'esp_2', 'ita_1', 'ita_2', 'ger_1', 'ger_2',
      'fra_1', 'fra_2', 'por_1', 'por_2', 'eur_1', 'eur_2',
      'usa_1', 'usa_2', 'ksa_1', 'ksa_2', 'wor_1', 'wor_2',
    ];
    allMainDivs.forEach((did) => {
      if (!existingFixtureCompIds.has(did) && freshSeasonRef.standings[did]) {
        missingStandings[did] = freshSeasonRef.standings[did];
        missingFixtures.push(...freshSeasonRef.fixtures.filter((f) => f.competitionId === did));
        competitionsAddedCount++;
      }
    });

    const extraStandingsAndCups = [
      'copa_nordeste',
      'copa_verde',
      'copa_sul_sudeste',
      'pre_libertadores',
      'libertadores',
      'sul_americana',
      'champions',
      'europa_league',
      'conference_league',
      ...(isClubWorldCupYear(yr) ? ['mundial'] : []),
      'est_sp_a1',
      'est_sp_a2',
      ...ACTIVE_ESTADUAIS_CONFIG.map((e) => e.id),
      'supercopa_brasil',
      'recopa_sulamericana',
      'uefa_supercup',
      ...NATIONAL_CUPS_CONFIG.map((c) => c.id),
    ];

    extraStandingsAndCups.forEach((cid) => {
      if (!existingFixtureCompIds.has(cid)) {
        const compFixtures = extra.fixtures.filter((f) => f.competitionId === cid);
        if (extra.standings[cid]) {
          missingStandings[cid] = extra.standings[cid];
        }
        if (compFixtures.length > 0) {
          missingFixtures.push(...compFixtures);
          competitionsAddedCount++;
        }
        if (extra.nationalCupsStage[cid]) {
          missingNationalCupsStage[cid] = extra.nationalCupsStage[cid];
        }
      }
    });

    if (missingFixtures.length > 0 || newlyAddedClubIds.size > 0) {
      nextSeasonState = {
        ...nextSeasonState,
        standings: missingStandings,
        fixtures: [...nextSeasonState.fixtures, ...missingFixtures].sort((a, b) =>
          a.date.localeCompare(b.date)
        ),
        copaBrasilEntrants: nextSeasonState.copaBrasilEntrants || extra.copaBrasilEntrants,
        copaNordesteStage: nextSeasonState.copaNordesteStage ?? (missingStandings['copa_nordeste'] ? 1 : 0),
        copaVerdeStage: nextSeasonState.copaVerdeStage ?? (missingStandings['copa_verde'] ? 1 : 0),
        copaSulSudesteStage: nextSeasonState.copaSulSudesteStage ?? (missingStandings['copa_sul_sudeste'] ? 1 : 0),
        preLibertadoresStage:
          nextSeasonState.preLibertadoresStage ??
          (missingFixtures.some((f) => f.competitionId === 'pre_libertadores') ? 1 : 0),
        libertadoresStage: nextSeasonState.libertadoresStage ?? 0,
        sulAmericanaStage: nextSeasonState.sulAmericanaStage ?? 0,
        championsStage: nextSeasonState.championsStage ?? (missingStandings['champions'] ? 1 : 0),
        europaLeagueStage: nextSeasonState.europaLeagueStage ?? (missingStandings['europa_league'] ? 1 : 0),
        conferenceLeagueStage: nextSeasonState.conferenceLeagueStage ?? (missingStandings['conference_league'] ? 1 : 0),
        recopaStage: nextSeasonState.recopaStage ?? (missingFixtures.some((f) => f.competitionId === 'recopa_sulamericana') ? 1 : 0),
        supercopaBrasilStage: nextSeasonState.supercopaBrasilStage ?? (missingFixtures.some((f) => f.competitionId === 'supercopa_brasil') ? 1 : 0),
        uefaSuperCupStage: nextSeasonState.uefaSuperCupStage ?? (missingFixtures.some((f) => f.competitionId === 'uefa_supercup') ? 1 : 0),
        paulistaA1Stage: nextSeasonState.paulistaA1Stage ?? (missingStandings['est_sp_a1'] ? 1 : 0),
        paulistaA2Stage: nextSeasonState.paulistaA2Stage ?? (missingStandings['est_sp_a2'] ? 1 : 0),
        estaduaisStage: nextSeasonState.estaduaisStage ?? 1,
        nationalCupsStage: missingNationalCupsStage,
        intercontinentalStage: nextSeasonState.intercontinentalStage ?? 0,
        mundialStage: nextSeasonState.mundialStage ?? (isClubWorldCupYear(yr) && missingStandings['mundial'] ? 1 : 0),
      };
    }
  }

  // 4. Garantir mínimo de 25 atletas em cada clube ativo (preservando 100% dos atuais)
  const squadByClubMap = new Map<string, Player[]>();
  nextPlayers.forEach((p) => {
    if (!p.clubId) return;
    const arr = squadByClubMap.get(p.clubId) || [];
    arr.push(p);
    squadByClubMap.set(p.clubId, arr);
  });
  const paddedSquadPlayers: Player[] = [];
  nextClubs.forEach((club) => {
    if (club.divisionId === 'reserve_pool') return;
    const curSquad = squadByClubMap.get(club.id) || [];
    if (curSquad.length < MIN_CLUB_SQUAD_SIZE) {
      const targetAvg = Math.max(58, Math.min(86, club.reputation - 5));
      const extras = generateSquadPlayersForClub(
        club.id,
        club.countryId,
        targetAvg,
        curSquad,
        800 + curSquad.length
      );
      if (extras.length > 0) {
        paddedSquadPlayers.push(...extras);
        playersMergedCount += extras.length;
      }
    }
  });
  if (paddedSquadPlayers.length > 0) {
    nextPlayers = [...nextPlayers, ...paddedSquadPlayers];
  }

  const parts: string[] = [];
  if (clubsUpdatedCount > 0) parts.push(`${clubsUpdatedCount} escudos/uniformes 2027 atualizados`);
  if (clubsAddedCount > 0) parts.push(`${clubsAddedCount} clubes adicionados`);
  if (playersMergedCount > 0) parts.push(`${playersMergedCount} atletas sincronizados`);
  if (competitionsAddedCount > 0) parts.push(`${competitionsAddedCount} ligas/estaduais/copas adicionadas`);

  const summary =
    parts.length > 0
      ? `Sincronização concluída sem alterar seu progresso: ${parts.join(', ')}.`
      : 'Seu save já está 100% atualizado com a base 2027.';

  const clubsById = new Map(nextClubs.map((c) => [c.id, c]));
  const calibratedPlayers = nextPlayers.map((p) => {
    if (p.starTier) return p;
    const starTier = resolveInitialStarTier(p);
    if (p.id.startsWith('custom_db_player_')) {
      return { ...p, starTier, evolutionXp: p.evolutionXp ?? 0 };
    }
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
    const pClub = p.clubId ? clubsById.get(p.clubId) : undefined;
    const weeklySalary = computeWeeklySalaryBRL(marketValue, p.overall, starTier, pClub);
    return {
      ...p,
      starTier,
      evolutionXp: p.evolutionXp ?? 0,
      marketValue,
      weeklySalary,
    };
  });

  return {
    updatedSave: {
      ...save,
      selectedKit: save.selectedKit || 'home',
      clubs: nextClubs,
      players: ensureAllPlayersHaveShirtNumbers(calibratedPlayers),
      seasonState: nextSeasonState,
      updatedAt: new Date().toISOString(),
    },
    summary,
  };
}
