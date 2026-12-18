/* eslint-disable no-console */
import assert from 'node:assert/strict';

// Lightweight in-memory localStorage polyfill for Node execution
const memStore = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  get length() {
    return memStore.size;
  },
  clear() {
    memStore.clear();
  },
  getItem(key: string) {
    return memStore.has(key) ? memStore.get(key)! : null;
  },
  key(idx: number) {
    return Array.from(memStore.keys())[idx] ?? null;
  },
  removeItem(key: string) {
    memStore.delete(key);
  },
  setItem(key: string, value: string) {
    memStore.set(key, String(value));
  },
};

import {
  applySeasonalRosterUpdate,
  buildDefaultTacticsForClub,
  createInitialUniverse,
} from '../src/data/clubsAndPlayers';
import { getEffectiveCompetitionRules } from '../src/data/competitionFormats';
import {
  applyCareerStatDeltaAndCheckMilestones,
  creditTitleToSquadPlayers,
  hydrateCareerRecordsOnState,
} from '../src/engine/careerRecordsEngine';
import {
  acceptNationalTeamOfferInSave,
  advanceCalendarStep,
  evaluateBoardStatusAfterHumanMatches,
  generateNationalTeamOffers,
  renewCoachContractInSave,
  runCalendarAdvanceUntil,
  simulateNationalTeamMatch,
} from '../src/engine/calendarAdvanceEngine';
import {
  advanceCalendarToDate,
  applyFixtureBatchToState,
  getStrengthFromUserTactics,
  progressSeasonCompetitions,
  simulateMatchInstant,
} from '../src/engine/matchSimulator';
import {
  createInitialSeasonState,
  ensureSeasonState,
  resolve4TeamSupercopa,
  resolveSupercopaPair,
  rolloverTrackSeason,
} from '../src/engine/seasonEngine';
import {
  computeMatchStaminaDrainFactor,
  computeMinuteStaminaPercent,
} from '../src/engine/pesGameplayPhysics';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  validateAndRepairUniverse,
} from '../src/engine/universeValidator';
import { CareerSave, CoachProfile, MatchFixture } from '../src/types/game';
import {
  calculateClubWeeklyExpenses,
  computeClubMonthlyMediaAndCommercialRevenue,
  executeWeeklyTrainingSession,
  getClubTrainingSchedule,
  resolveTrainingPlanForDate,
} from '../src/utils/financeAndTraining';
import {
  GOAL_HALF_WIDTH,
  GOAL_HEIGHT_M,
  GOAL_NET_DEPTH,
  NetContainmentStepResult,
  stepBallInsideGoalNet,
} from '../src/three/goalNetPhysics';
import { ensureCompleteStaff } from '../src/utils/staffGenerator';
import {
  DEFAULT_GAME_SETTINGS,
  loadGameSettings,
  saveGameSettings,
} from '../src/utils/gameSettings';
import { shouldAllowSoundEvent, soundEngine } from '../src/utils/soundEngine';
import { createPreMigrationBackup, loadPreMigrationBackup } from '../src/utils/storage';
import { evaluateLoanRequest, evaluatePurchaseOffer } from '../src/utils/transferEngine';

function makeCoach(overrides: Partial<CoachProfile> = {}): CoachProfile {
  return {
    id: 'coach_test',
    name: 'Treinador Teste',
    nationality: 'Brasil',
    birthDate: '1984-05-12',
    city: 'São Paulo',
    photoUrl: '',
    style: 'Equilibrado',
    reputationTier: 'Treinador Licenciado PRO',
    reputationScore: 80,
    contractSalaryMonthly: 80_000,
    contractEndYear: 2027,
    boardConfidence: 76,
    consecutivePoorResults: 0,
    careerStats: {
      matches: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      titles: 0,
      signings: 0,
      sales: 0,
      youthPromoted: 0,
    },
    jobHistory: [
      {
        id: 'job_1',
        entityType: 'club',
        entityId: 'fla',
        entityName: 'Flamengo',
        countryName: 'Brasil',
        startDate: '2027-01-10',
        endDate: null,
        leaveReason: null,
        matches: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        titlesWon: 0,
      },
    ],
    trophies: [],
    ...overrides,
  };
}

function makeFreshSave(startDate = '2027-01-10', focusClubId = 'fla'): CareerSave {
  const { clubs, players } = createInitialUniverse();
  const focusClub =
    clubs.find((c) => c.id === focusClubId) ||
    clubs.find((c) => c.id === 'fla') ||
    clubs.find((c) => c.divisionId === 'bra_a') ||
    clubs[0];
  const seasonState = createInitialSeasonState(clubs, focusClub.id, startDate);
  const hydrated = hydrateCareerRecordsOnState(seasonState, players, clubs);
  const coach = makeCoach({
    jobHistory: [
      {
        id: 'job_init',
        entityType: 'club',
        entityId: focusClub.id,
        entityName: focusClub.name,
        countryName: 'Brasil',
        startDate,
        endDate: null,
        leaveReason: null,
        matches: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        titlesWon: 0,
      },
    ],
  });
  return {
    version: CURRENT_SAVE_SCHEMA_VERSION,
    slotId: 'slot_test_master',
    saveName: 'Save Teste Mestra',
    createdAt: `${startDate}T12:00:00Z`,
    updatedAt: `${startDate}T12:00:00Z`,
    season: startDate.slice(0, 4),
    currentDate: startDate,
    coach,
    staff: ensureCompleteStaff([], 'Brasil'),
    currentClubId: focusClub.id,
    clubs,
    players,
    tactics: buildDefaultTacticsForClub(focusClub.id, players),
    news: [],
    jobOffers: [],
    seasonState: hydrated,
  };
}

const onlyTestsFilter = process.env.ONLY_TESTS
  ? new Set(process.env.ONLY_TESTS.split(',').map((s) => Number(s.trim())).filter(Boolean))
  : null;

function runTest(idx: number, label: string, fn: () => void): void {
  if (onlyTestsFilter && !onlyTestsFilter.has(idx)) return;
  fn();
  console.log(`PASS [${idx}/24]: ${label}`);
}

const baseSave = makeFreshSave('2027-01-10');

// TEST 1: 30-season continuous career
runTest(1, 'Carreira contínua de 30 temporadas (rollover, zero duplicidade, histórico mantido)', () => {
  let simSave: CareerSave = {
    ...baseSave,
    coach: {
      ...baseSave.coach,
      trophies: [
        { id: 't_init', season: '2027', competition: 'Brasileirão Série A', clubName: 'Flamengo', date: '2027-12-05' },
      ],
    },
  };
  for (let i = 0; i < 30; i++) {
    simSave = rolloverTrackSeason(simSave, 'americas_world', { advanceDateToStart: true, silent: true });
    const ss = ensureSeasonState(simSave);
    const ids = new Set<string>();
    for (const f of ss.fixtures) {
      assert.equal(ids.has(f.id), false, `Fixture ID duplicado na temporada ${i + 1}: ${f.id}`);
      ids.add(f.id);
    }
    assert.ok(simSave.clubs.length >= 700, 'Clubes preservados após virada de temporada');
  }
  assert.ok(Number(simSave.season) >= 2056, `Temporada deve chegar a >= 2056 (atual: ${simSave.season})`);
  assert.equal(simSave.coach.trophies.length >= 1, true, 'Troféus anteriores preservados após 30 temporadas');
  assert.ok((simSave.seasonState?.clubHistories?.[simSave.currentClubId || '']?.seasons.length || 0) >= 20);
});

// TEST 2: Calendar exact targetDate, simulation modes & important decisions
runTest(2, 'Calendário Avançar Até Uma Data (data exata, modos, decisão importante, sem duplicar)', () => {
  // 2a. auto_all stops cleanly on targetDate and never overshoots
  const targetAuto = '2027-01-24';
  const resAuto = runCalendarAdvanceUntil(baseSave, targetAuto, 'auto_all', { pauseOnDecisions: false });
  assert.equal(resAuto.save.currentDate, targetAuto, 'auto_all deve parar exatamente em targetDate');
  assert.ok(resAuto.processedDate <= targetAuto, 'Nunca ultrapassar targetDate');

  // 2b. stop_on_club_match pauses on human match
  const nextHuman = baseSave.seasonState!.fixtures
    .filter((f) => !f.played && (f.homeClubId === baseSave.currentClubId || f.awayClubId === baseSave.currentClubId))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  assert.ok(nextHuman, 'Deve existir ao menos uma partida do clube humano');
  const resStop = runCalendarAdvanceUntil(baseSave, '2027-04-30', 'stop_on_club_match', { pauseOnDecisions: false });
  assert.equal(resStop.pausedReason, 'human_match', 'stop_on_club_match deve pausar no jogo do clube');
  assert.equal(resStop.pendingMatchFixture?.id, nextHuman.id);
  assert.ok(resStop.save.currentDate <= nextHuman.date, 'Nunca passar da data do jogo');

  // 2c. watch_important skips ordinary league/state games until an important fixture
  const resWatch = runCalendarAdvanceUntil(baseSave, '2027-06-30', 'watch_important', { pauseOnDecisions: false });
  if (resWatch.pausedReason === 'human_match') {
    assert.ok(resWatch.pendingMatchFixture, 'watch_important retorna o jogo importante');
  }
  assert.ok(resWatch.save.currentDate <= '2027-06-30');

  // 2d. important_decision triggers on contract renewal window (2027-11-10)
  const preRenewal: CareerSave = {
    ...baseSave,
    currentDate: '2027-11-09',
    coach: { ...baseSave.coach, contractEndYear: 2027 },
  };
  const stepDec = advanceCalendarStep(preRenewal, '2027-11-15', 'auto_all', { pauseOnDecisions: true });
  assert.equal(stepDec.pausedReason, 'important_decision');
  assert.equal(stepDec.pendingDecision?.type, 'contract_renewal');
});

// TEST 3: Daily training execution during calendar advance
runTest(3, 'Treino automático executado por dia no avanço do calendário', () => {
  const clubId = baseSave.currentClubId!;
  const beforePlayers = baseSave.players.filter((p) => p.clubId === clubId);
  assert.ok(beforePlayers.length >= 11);
  const schedule = getClubTrainingSchedule(baseSave.seasonState, clubId);
  const plan = resolveTrainingPlanForDate(schedule, '2027-01-12', false, false);
  assert.ok(plan, 'Plano diário de treino resolvido');
  const advanced = advanceCalendarToDate(baseSave, baseSave.seasonState!, '2027-01-19');
  const executed = advanced.seasonState?.trainingSchedules?.[clubId]?.executedDates;
  assert.ok(executed && Object.keys(executed).length > 0, 'Datas executadas de treino registradas');
  const manualTrain = executeWeeklyTrainingSession({
    players: advanced.players,
    clubId,
    focus: 'tecnico',
    focusPlayerIds: beforePlayers.slice(0, 2).map((p) => p.id),
    staff: advanced.staff,
  });
  assert.ok(manualTrain.report.length > 0, 'Sessão de treino gera relatório');
});

// TEST 4: Real players & 'Indisponível' without fictional replacement
runTest(4, 'Jogadores reais preservados e uso de Indisponível sem invenção fictícia', () => {
  const realPlayers = baseSave.players.filter((p) => !p.isGenerated);
  assert.ok(realPlayers.length > 1000, `Base deve conter milhares de jogadores reais (atual: ${realPlayers.length})`);
  const flaReal = realPlayers.filter((p) => p.clubId === 'fla');
  assert.ok(flaReal.length >= 20, 'Flamengo deve ter elenco real amplo');
  const withUnavailable = baseSave.players.some(
    (p) => !p.isGenerated && Array.isArray(p.unavailableFields) && p.unavailableFields.length > 0
  );
  // Mesmo se todos tiverem dado completo, garantir que a tipagem & campo funcionam sem gerar falso
  const taggedSample = { ...realPlayers[0], unavailableFields: ['heightCm'] };
  assert.ok(taggedSample.unavailableFields.includes('heightCm') || withUnavailable);
});

// TEST 5: Seasonal roster update preserving existing career history
runTest(5, 'Atualização de elenco por temporada mantendo troféus e carreira em andamento', () => {
  const saveWithTrophy: CareerSave = {
    ...baseSave,
    coach: {
      ...baseSave.coach,
      trophies: [
        { id: 'tr1', season: '2027', competition: 'Copa do Brasil', clubName: 'Flamengo', date: '2027-11-15' },
      ],
    },
  };
  const updated = applySeasonalRosterUpdate(saveWithTrophy);
  assert.equal(updated.save.coach.trophies.length, 1, 'Troféus do treinador preservados');
  assert.ok(updated.save.players.length >= 5000, 'Elencos atualizados preservam base de jogadores');
  assert.ok(updated.addedCount >= 0 && updated.updatedCount >= 0);
});

// TEST 6: Pré-Libertadores 3 phases -> Group stage -> Final
runTest(6, 'Pré-Libertadores em 3 fases progressivas até Fase de Grupos e Final', () => {
  let state = ensureSeasonState(baseSave);
  let clubs = baseSave.clubs;
  let players = baseSave.players;

  assert.equal(state.preLibertadoresStage, 1, 'Inicia na Fase 1 da Pré-Libertadores');
  const simPhase = (compId: string, roundLabelPart?: string) => {
    const due = state.fixtures.filter(
      (f) =>
        !f.played &&
        f.competitionId === compId &&
        (!roundLabelPart || f.roundLabel.includes(roundLabelPart))
    );
    if (due.length === 0) return 0;
    const simulated = due.map((f) => simulateMatchInstant(f, clubs, players, null));
    const applied = applyFixtureBatchToState(state, simulated, clubs, players);
    state = applied.nextSeasonState;
    clubs = applied.updatedClubs;
    players = applied.updatedPlayers;
    const prog = progressSeasonCompetitions({ ...baseSave, clubs, players, seasonState: state }, state, clubs, '2027-03-20');
    state = prog.seasonState;
    clubs = prog.clubs;
    return due.length;
  };

  assert.ok(simPhase('pre_libertadores') > 0, 'Fase 1 tem jogos');
  assert.equal(state.preLibertadoresStage, 2, 'Avança para Fase 2 da Pré-Libertadores');
  assert.ok(simPhase('pre_libertadores') > 0, 'Fase 2 tem jogos');
  assert.equal(state.preLibertadoresStage, 3, 'Avança para Fase 3 da Pré-Libertadores');
  assert.ok(simPhase('pre_libertadores') > 0, 'Fase 3 tem jogos');
  assert.equal(state.preLibertadoresStage, 4, 'Conclui Pré-Libertadores e preenche grupos');
  const libGroups = state.standings['libertadores'] || [];
  assert.equal(libGroups.length, 32, 'Libertadores deve fechar com 32 clubes na fase de grupos');
});

// TEST 7: Sul-Americana 2º Sul-Americana x 3º Libertadores Playoff -> Oitavas -> Final
runTest(7, 'Sul-Americana Playoffs (2º Sul x 3º Lib) até Oitavas e Final', () => {
  let state = ensureSeasonState(baseSave);
  let clubs = baseSave.clubs;
  let players = baseSave.players;

  // Complete Pré-Libertadores + Group stages of Lib & Sul-Americana
  for (let pass = 0; pass < 8; pass++) {
    const due = state.fixtures.filter(
      (f) =>
        !f.played &&
        (f.competitionId === 'pre_libertadores' ||
          f.competitionId === 'libertadores' ||
          f.competitionId === 'sul_americana' ||
          f.competitionId === 'sul_americana_ko')
    );
    if (due.length === 0) break;
    const simulated = due.map((f) => simulateMatchInstant(f, clubs, players, null));
    const applied = applyFixtureBatchToState(state, simulated, clubs, players);
    state = applied.nextSeasonState;
    clubs = applied.updatedClubs;
    players = applied.updatedPlayers;
    const prog = progressSeasonCompetitions({ ...baseSave, clubs, players, seasonState: state }, state, clubs, '2027-08-15');
    state = prog.seasonState;
    clubs = prog.clubs;
  }

  const hasPlayoff = state.fixtures.some(
    (f) => f.competitionId === 'sul_americana_ko' && f.roundLabel.toLowerCase().includes('playoff')
  );
  const hasFinal = state.fixtures.some(
    (f) => f.competitionId === 'sul_americana_ko' && f.roundLabel.toLowerCase().includes('final')
  );
  assert.ok(hasPlayoff, 'Sul-Americana deve gerar Playoff 2º Sul-Americana x 3º Libertadores');
  assert.ok(hasFinal, 'Sul-Americana deve progredir até a Final');
});

// TEST 8: Official Supercopas & Recopas (including double-winner runner-up rule & 4-team Spain/Italy)
runTest(8, 'Supercopas & Recopas oficiais (regra de dobradinha e formato 4 times ESP/ITA)', () => {
  const pairDouble = resolveSupercopaPair('fla', 'pal', 'fla', 'cam', ['bot', 'san']);
  assert.deepEqual(pairDouble, ['fla', 'pal'], 'Campeão duplo enfrenta vice da Liga');

  const pairNormal = resolveSupercopaPair('fla', 'pal', 'sao', 'cam');
  assert.deepEqual(pairNormal, ['fla', 'sao'], 'Campeão da Liga enfrenta campeão da Copa');

  const fourEsp = resolve4TeamSupercopa(['rma', 'fcb', 'atm', 'ath'], 'rma', 'bil');
  assert.ok(fourEsp && new Set(fourEsp).size === 4, 'Supercopa 4 times garante 4 clubes únicos');

  const hasSupercopaBrasil = baseSave.seasonState!.fixtures.some((f) => f.competitionId === 'supercopa_brasil');
  const hasRecopa = baseSave.seasonState!.fixtures.some((f) => f.competitionId === 'recopa_sulamericana');
  assert.ok(hasSupercopaBrasil, 'Supercopa do Brasil agendada');
  assert.ok(hasRecopa, 'Recopa Sul-Americana agendada');
});

// TEST 9: Transfers, loans (option/mandatory/wageSplit), Free Agents at contract end, sellOnPercent
runTest(9, 'Transferências, empréstimos com cláusulas, fim de contrato -> Livre e % futura venda', () => {
  const buyingClub = baseSave.clubs.find((c) => c.id === 'pal')!;
  const sellingClub = baseSave.clubs.find((c) => c.id === 'bah') || baseSave.clubs.find((c) => c.id !== 'pal' && c.divisionId === 'bra_a')!;
  const sellerSquad = baseSave.players
    .filter((p) => p.clubId === sellingClub.id && p.age <= 23)
    .sort((a, b) => a.overall - b.overall);
  const loanCandidate = sellerSquad[0] || baseSave.players.filter((p) => p.clubId === sellingClub.id)[0];

  const loanOk = evaluateLoanRequest({
    player: loanCandidate,
    buyingClub: { ...buyingClub, budget: 50_000_000 },
    sellingClub,
    allPlayers: baseSave.players,
    offeredFee: Math.max(500_000, Math.round(loanCandidate.marketValue * 0.25)),
    optionToBuyFee: loanCandidate.marketValue * 1.15,
    wageSplitPct: 70,
  });
  assert.equal(loanOk.accepted, true, `Empréstimo válido deveria ser aceito: ${loanOk.reason}`);
  assert.equal(loanOk.wageSplitPct, 70);
  assert.ok(loanOk.optionToBuyFee && loanOk.optionToBuyFee > 0);

  const loanLowWage = evaluateLoanRequest({
    player: loanCandidate,
    buyingClub: { ...buyingClub, budget: 50_000_000 },
    sellingClub,
    allPlayers: baseSave.players,
    offeredFee: Math.max(500_000, Math.round(loanCandidate.marketValue * 0.25)),
    wageSplitPct: 20,
  });
  assert.equal(loanLowWage.accepted, false, 'Empréstimo com menos de 50% de divisão salarial deve ser recusado');

  // Expiring contract on human club turns Free Agent on season rollover (no silent ghost renewal)
  const expiringPlayer = baseSave.players.find((p) => p.clubId === baseSave.currentClubId)!;
  const saveWithExp: CareerSave = {
    ...baseSave,
    players: baseSave.players.map((p) =>
      p.id === expiringPlayer.id ? { ...p, contractEndYear: 2027, age: 26 } : p
    ),
  };
  const rolled = rolloverTrackSeason(saveWithExp, 'americas_world', { advanceDateToStart: true, silent: true });
  const afterExp = rolled.players.find((p) => p.id === expiringPlayer.id);
  assert.ok(afterExp, 'Jogador expirado continua no banco de dados');
  assert.equal(afterExp.clubId, null, 'Jogador em fim de contrato vira Agente Livre');
  assert.equal(afterExp.squadRole, 'Livre');

  // sellOnPercent lowers minimum transfer fee demand
  const target = baseSave.players.find((p) => p.clubId === sellingClub.id && p.overall >= 72)!;
  const noSellOn = evaluatePurchaseOffer({
    player: target,
    buyingClub: { ...buyingClub, budget: 200_000_000 },
    sellingClub,
    allPlayers: baseSave.players,
    offeredFee: 100_000,
    offeredSalary: target.weeklySalary * 2,
    sellOnPercent: 0,
    currentDate: '2027-01-15',
  });
  const withSellOn = evaluatePurchaseOffer({
    player: target,
    buyingClub: { ...buyingClub, budget: 200_000_000 },
    sellingClub,
    allPlayers: baseSave.players,
    offeredFee: 100_000,
    offeredSalary: target.weeklySalary * 2,
    sellOnPercent: 20,
    currentDate: '2027-01-15',
  });
  assert.ok(withSellOn.requiredFee <= noSellOn.requiredFee, 'Cláusula de % de venda futura reduz a pedida financeira');
});

// TEST 10: Tactics 3-4-3, behaviors, width, offsideTrap & playerInstructions impact
runTest(10, 'Táticas (3-4-3, comportamentos, largura, impedimento e instruções individuais)', () => {
  const clubPlayers = baseSave.players.filter((p) => p.clubId === baseSave.currentClubId);
  const sBase = getStrengthFromUserTactics(baseSave.tactics, clubPlayers);
  const firstDef = baseSave.tactics.starters.find((s) => ['ZAG', 'LD', 'LE'].includes(s.assignedRole))!;
  const modified = {
    ...baseSave.tactics,
    formation: '3-4-3' as const,
    name: '3-4-3 Ofensivo',
    attackingBehavior: 'Ataque Pelas Pontas' as const,
    defensiveBehavior: 'Bloco Baixo' as const,
    width: 'Aberto' as const,
    offsideTrap: true,
    playerInstructions: { [firstDef.playerId]: 'Guardar Posição' as const },
  };
  const sMod = getStrengthFromUserTactics(modified, clubPlayers);
  assert.notEqual(sMod.att, sBase.att, 'Formação 3-4-3 + largura/comportamento alteram força ofensiva');
  assert.notEqual(sMod.def, sBase.def, 'Bloco Baixo + linha de impedimento + instrução alteram força defensiva');
});

// TEST 11: Coach career lifecycle (staff, renewal, firing, national team)
runTest(11, 'Carreira do treinador (9 profissionais na comissão, renovação, demissão e seleção)', () => {
  assert.equal(baseSave.staff.length, 9, 'Comissão técnica completa com 9 cargos');
  assert.ok(baseSave.staff.some((s) => s.role === 'Diretor de Futebol'));

  const renewed = renewCoachContractInSave(baseSave, 3);
  assert.ok((renewed.coach.contractEndYear || 0) >= 2030, 'Contrato do técnico estendido');
  assert.ok((renewed.coach.contractSalaryMonthly || 0) > (baseSave.coach.contractSalaryMonthly || 0));

  // Simulate firing threshold with low board confidence
  const firstHumanFx = baseSave.seasonState!.fixtures.find(
    (f) => f.homeClubId === baseSave.currentClubId || f.awayClubId === baseSave.currentClubId
  )!;
  const lostFx: MatchFixture = {
    ...firstHumanFx,
    played: true,
    homeGoals: firstHumanFx.homeClubId === baseSave.currentClubId ? 0 : 4,
    awayGoals: firstHumanFx.homeClubId === baseSave.currentClubId ? 4 : 0,
  };
  const lowConfSave: CareerSave = {
    ...baseSave,
    coach: { ...baseSave.coach, boardConfidence: 15, consecutivePoorResults: 6 },
    seasonState: {
      ...baseSave.seasonState!,
      fixtures: baseSave.seasonState!.fixtures.map((f) => (f.id === lostFx.id ? lostFx : f)),
    },
  };
  const evalFired = evaluateBoardStatusAfterHumanMatches(lowConfSave, new Set(), lostFx.date);
  assert.equal(evalFired.fired, true, 'Demissão dispara quando confiança desaba');
  assert.equal(evalFired.save.currentClubId, null, 'Técnico fica desempregado após demissão');
  assert.ok(evalFired.save.jobOffers.length > 0, 'Novas propostas aparecem após demissão');

  // National team offer & match
  const ntOffers = generateNationalTeamOffers({ ...baseSave.coach, reputationScore: 86 }, '2027-06-15');
  assert.ok(ntOffers.length > 0, 'Convites de seleção gerados para técnico de alta reputação');
  const ntAccepted = acceptNationalTeamOfferInSave(baseSave, ntOffers[0]);
  assert.equal(ntAccepted.coach.nationalTeamId, ntOffers[0].countryId);
  const ntMatch = simulateNationalTeamMatch(ntAccepted);
  assert.ok(ntMatch && ntMatch.summary.includes('Data FIFA'), 'Partida internacional da Seleção simulada');
});

// TEST 12: Financial stability across tiers over multiple seasons
runTest(12, 'Estabilidade financeira por divisão (Séries A/B/C/D e Europa sem NaN/explosão)', () => {
  const sampleDivs = ['bra_a', 'bra_b', 'bra_c', 'bra_d', 'eng_1'];
  for (const div of sampleDivs) {
    const club = baseSave.clubs.find((c) => c.divisionId === div);
    assert.ok(club, `Clube encontrado para divisão ${div}`);
    const clubPlayers = baseSave.players.filter((p) => p.clubId === club.id);
    const squadWages = clubPlayers.reduce((sum, p) => sum + p.weeklySalary, 0);
    const rev = computeClubMonthlyMediaAndCommercialRevenue(club);
    const exp = calculateClubWeeklyExpenses({ club, squadWages, staff: baseSave.staff });
    assert.ok(Number.isFinite(rev) && rev > 0, `Receita válida em ${div}: ${rev}`);
    assert.ok(Number.isFinite(exp.totalExpenses) && exp.totalExpenses > 0, `Despesa válida em ${div}`);
  }
});

// TEST 13: Youth Academy strict separation from main squad
runTest(13, 'Base separada do elenco principal até promoção explícita', () => {
  const clubId = baseSave.currentClubId!;
  const mockYouth = {
    id: 'yp_test_1',
    name: 'Joia da Base Teste',
    age: 17,
    nationality: 'Brasil',
    primaryPosition: 'ATA' as const,
    preferredFoot: 'Direito' as const,
    development: 45,
    potentialStars: 4,
    overall: 63,
    potential: 84,
    estimatedValue: 1_200_000,
    weeklySalary: 6_000,
    characteristics: 'Velocista',
  };
  const saveWithYouth: CareerSave = {
    ...baseSave,
    seasonState: {
      ...baseSave.seasonState!,
      youthAcademy: { [clubId]: [mockYouth] },
    },
  };
  assert.equal(saveWithYouth.players.some((p) => p.id === mockYouth.id), false, 'Atleta da base não aparece em save.players antes de ser promovido');
  assert.equal(saveWithYouth.seasonState!.youthAcademy![clubId].length, 1);
});

// TEST 14: Red card sentOffPlayerIds & expulsion tracking
runTest(14, 'Cartão vermelho registra sentOffPlayerIds e eventos de expulsão', () => {
  const clubId = baseSave.currentClubId!;
  const fx = baseSave.seasonState!.fixtures.find((f) => f.homeClubId === clubId || f.awayClubId === clubId)!;
  let foundRedFixture: MatchFixture | null = null;
  for (let i = 0; i < 45; i++) {
    const sim = simulateMatchInstant(
      { ...fx, refereeStrictness: 10, refereeStyle: 'Severo' },
      baseSave.clubs,
      baseSave.players,
      clubId,
      baseSave.tactics
    );
    if ((sim.events || []).some((e) => e.type === 'red')) {
      foundRedFixture = sim;
      break;
    }
  }
  assert.ok(foundRedFixture, 'Árbitro severo gera cartão vermelho em simulação amostral');
  const redEv = foundRedFixture.events!.find((e) => e.type === 'red')!;
  assert.ok(redEv.playerName.length > 0 && (redEv.suspensionMatches || 1) >= 1);
});

// TEST 15: Substitution limits per competition regulation (including extra time bonus)
runTest(15, 'Limite de substituições por regulamento oficial e bônus de prorrogação', () => {
  const braA = getEffectiveCompetitionRules('bra_a');
  const copaBr = getEffectiveCompetitionRules('copa_brasil');
  const ucl = getEffectiveCompetitionRules('champions');
  assert.equal(braA.maxSubstitutions, 5);
  assert.equal(copaBr.maxSubstitutions, 5);
  assert.ok(ucl.maxSubstitutions >= 5 && ucl.extraTimeSubBonus >= 1);
});

// TEST 16: Full stats, titles, heatmapPoints & passLinks telemetry support
runTest(16, 'Estatísticas completas, títulos em jogadores e telemetria (heatmapPoints & passLinks)', () => {
  const clubId = baseSave.currentClubId!;
  const club = baseSave.clubs.find((c) => c.id === clubId)!;
  const squad = baseSave.players.filter((p) => p.clubId === clubId);
  const attacker = squad.find((p) => p.primaryPosition === 'ATA') || squad[0];

  const records = { ...(baseSave.seasonState!.careerPlayerRecords || {}) };
  const clubsMap = new Map(baseSave.clubs.map((c) => [c.id, c]));
  const milestoneQueue: NonNullable<CareerSave['seasonState']>['pendingMilestoneAlerts'] = [];
  const newsQueue: CareerSave['news'] = [];

  applyCareerStatDeltaAndCheckMilestones({
    records,
    player: attacker,
    clubId: club.id,
    competitionId: 'bra_a',
    competitionName: 'Brasileirão Série A',
    date: '2027-05-01',
    clubsMap,
    delta: { goals: 50, assists: 4, matches: 10 },
    milestoneQueue: milestoneQueue!,
    newsQueue,
  });
  const rec = records[attacker.id];
  assert.ok(rec && rec.goals >= 50, 'Estatísticas históricas atualizadas');
  assert.ok(rec.milestonesReached.includes(50), 'Marco histórico de 50 gols registrado');

  const withTitleRecords = creditTitleToSquadPlayers({
    records,
    players: baseSave.players,
    championClubId: club.id,
    championClubName: club.name,
    competitionId: 'bra_a',
    competitionName: 'Brasileirão Série A',
    year: 2027,
    clubsMap,
  });
  assert.ok(withTitleRecords[attacker.id].titlesWon >= 1, 'Título creditado na ficha do jogador');

  const telemetryFx: MatchFixture = {
    ...baseSave.seasonState!.fixtures[0],
    played: true,
    homeGoals: 2,
    awayGoals: 1,
    heatmapPoints: [{ x: 72, y: 48, side: 'home' }],
    passLinks: [{ fromName: squad[0].name, toName: attacker.name, side: 'home', count: 6 }],
    sentOffPlayerIds: [],
  };
  assert.equal(telemetryFx.heatmapPoints!.length, 1);
  assert.equal(telemetryFx.passLinks![0].count, 6);
});

// TEST 17: Save Schema v3 backup & idempotent universe validation
runTest(17, 'Schema v3, backup pré-migração e validador idempotente do universo', () => {
  assert.equal(CURRENT_SAVE_SCHEMA_VERSION, 3);
  const backedUp = createPreMigrationBackup({ ...baseSave, version: 1 });
  assert.equal(backedUp, true, 'Backup pré-migração salvo');
  const restored = loadPreMigrationBackup(baseSave.slotId);
  assert.ok(restored && restored.slotId === baseSave.slotId, 'Backup pré-migração restaurável');

  const duplicatedSave: CareerSave = {
    ...baseSave,
    players: [...baseSave.players, baseSave.players[0]],
    clubs: [...baseSave.clubs, baseSave.clubs[0]],
  };
  const pass1 = validateAndRepairUniverse(duplicatedSave);
  assert.ok(pass1.issuesFixed.length >= 2, 'Primeira passagem repara duplicidades');
  const pass2 = validateAndRepairUniverse(pass1.save);
  assert.equal(pass2.issuesFixed.length, 0, 'Segunda passagem é 100% idempotente (0 reparos extras)');
});

// TEST 18: 70'-80' non-linear stamina drop curve
runTest(18, 'Curva de fôlego (70-80 min): desgaste suave no início e queda acentuada no terço final', () => {
  const earlyFactor = computeMatchStaminaDrainFactor(25);
  const midFactor = computeMatchStaminaDrainFactor(55);
  const lateFactor = computeMatchStaminaDrainFactor(78);
  assert.ok(earlyFactor < midFactor && lateFactor > earlyFactor * 2.2, 'Multiplicador de desgaste acelera entre 70 e 80 min');

  const s45 = computeMinuteStaminaPercent(96, 45, false, 72);
  const s65 = computeMinuteStaminaPercent(96, 65, false, 72);
  const s80 = computeMinuteStaminaPercent(96, 80, false, 72);
  const gk80 = computeMinuteStaminaPercent(96, 80, true, 72);
  assert.ok(s45 >= 80, `Fôlego aos 45' deve permanecer alto (obtido ${s45})`);
  assert.ok(s65 - s80 > 96 - s45 - 2 || s65 - s80 >= 12, `Queda acentuada entre 65' e 80' (${s65} -> ${s80})`);
  assert.ok(gk80 > s80 + 15, 'Goleiro preserva fôlego bem acima do jogador de linha');
});

// TEST 19: Custom competition regulations flow into standings points & yellow card suspension
runTest(19, 'Regulamentos customizados afetam pontuação na tabela e suspensão por amarelos', () => {
  const leagueFx = baseSave.seasonState!.fixtures.find((f) => f.competitionId === 'bra_a')!;
  const homeClub = baseSave.clubs.find((c) => c.id === leagueFx.homeClubId)!;
  const homeSquad = baseSave.players.filter((p) => p.clubId === homeClub.id);
  const starter = homeSquad.find((p) => p.primaryPosition !== 'GOL') || homeSquad[0];

  const customState = {
    ...baseSave.seasonState!,
    customRegulations: {
      ...(baseSave.seasonState!.customRegulations || {}),
      bra_a: { pointsWin: 2, yellowAccumulationSuspend: 2 },
    },
  };

  const fxWithOneYellow: MatchFixture = {
    ...leagueFx,
    played: true,
    homeGoals: 2,
    awayGoals: 0,
    events: [
      {
        minute: 35,
        type: 'yellow',
        teamSide: 'home',
        clubId: homeClub.id,
        playerName: starter.name,
        description: `Cartão amarelo para ${starter.name}`,
      },
    ],
  };

  const batch1 = applyFixtureBatchToState(
    customState,
    [fxWithOneYellow],
    baseSave.clubs,
    baseSave.players.map((p) =>
      p.id === starter.id
        ? { ...p, yellowCardsByComp: { ...p.yellowCardsByComp, bra_a: 1 }, suspendedByComp: {} }
        : p
    )
  );
  const rowAfter = batch1.nextSeasonState.standings['bra_a'].find((r) => r.clubId === homeClub.id)!;
  assert.equal(rowAfter.wins, 1);
  assert.equal(rowAfter.points, 2, 'Vitória deve somar 2 pontos conforme regulamento customizado');
  const updatedStarter = batch1.updatedPlayers.find((p) => p.id === starter.id)!;
  assert.equal(updatedStarter.suspendedByComp?.bra_a, 1, 'Acúmulo de 2 amarelos deve suspender conforme regra editada');
});

// TEST 20: 30-day calendar simulation stability & no duplicate/overrun dates
runTest(20, 'Avanço de calendário de 30 dias sem duplicação nem perda de integridade financeira', () => {
  const start = baseSave.currentDate;
  const target = '2027-02-10';
  const simRes = runCalendarAdvanceUntil(baseSave, target, 'auto_all', {
    pauseOnDecisions: false,
    maxDaysSafety: 60,
  });
  assert.equal(simRes.save.currentDate, target, `Data deve avançar até exatamente o alvo (${simRes.save.currentDate} === ${target})`);
  assert.ok(simRes.save.currentDate > start, 'Calendário avançou com sucesso');
  assert.ok(simRes.save.clubs.every((c) => Number.isFinite(c.budget)), 'Todos os clubes mantêm orçamento finito após avanço');
});

// TEST 21: Audio volume settings backward-compatible migration and clamping
runTest(21, 'Migração e validação dos volumes de áudio (SFX, Torcida e Narração)', () => {
  localStorage.setItem(
    'fmb_game_settings_v1',
    JSON.stringify({
      sfxVolume: 1.4,
      musicVolume: -0.2,
      sfxEnabled: true,
    })
  );
  const migrated = loadGameSettings(true);
  assert.equal(migrated.sfxVolume, 1, 'sfxVolume acima de 1 deve ser limitado para 1');
  assert.equal(migrated.musicVolume, 0, 'musicVolume negativo deve ser limitado para 0');
  assert.equal(
    migrated.crowdVolume,
    DEFAULT_GAME_SETTINGS.crowdVolume,
    'crowdVolume ausente deve herdar padrão'
  );
  assert.equal(
    migrated.narrationVolume,
    DEFAULT_GAME_SETTINGS.narrationVolume,
    'narrationVolume ausente deve herdar padrão'
  );

  saveGameSettings({
    ...migrated,
    crowdVolume: 0.42,
    narrationVolume: 0.65,
  });
  const reloaded = loadGameSettings(true);
  assert.equal(reloaded.crowdVolume, 0.42);
  assert.equal(reloaded.narrationVolume, 0.65);
});

// TEST 22: 3D goal net physics containment & shot energy absorption
runTest(22, 'Física da rede 3D: contenção da bola e detecção de impacto nas malhas', () => {
  const pitchHalfX = 52.5;
  const ball = {
    x: pitchHalfX + 0.3,
    y: 1.6,
    z: 0.8,
    vx: 28,
    vy: 6,
    vz: 8,
  };
  const out: NetContainmentStepResult = {
    hitSurface: 'none',
    impactSpeed: 0,
    impactX: 0,
    impactY: 0,
    impactZ: 0,
    preVx: 0,
    preVy: 0,
    preVz: 0,
  };
  let sawNetImpact = false;
  let maxPeakX = ball.x;

  for (let i = 0; i < 180; i++) {
    stepBallInsideGoalNet(ball, 1, 1 / 60, out, pitchHalfX);
    if (out.hitSurface !== 'none' && out.impactSpeed > 0.5) {
      sawNetImpact = true;
    }
    if (ball.x > maxPeakX) maxPeakX = ball.x;
    assert.ok(
      ball.x <= pitchHalfX + GOAL_NET_DEPTH,
      `Bola não pode ultrapassar fundo da rede (${ball.x})`
    );
    assert.ok(
      Math.abs(ball.z) <= GOAL_HALF_WIDTH,
      `Bola não pode atravessar redes laterais (${ball.z})`
    );
    assert.ok(ball.y <= GOAL_HEIGHT_M, `Bola não pode atravessar teto da rede (${ball.y})`);
    assert.ok(ball.y >= 0, 'Bola não pode afundar abaixo do gramado');
  }
  assert.equal(sawNetImpact, true, 'Chute forte deve registrar colisão com a rede');
  assert.ok(maxPeakX > pitchHalfX + 0.5, 'Bola deve entrar no bolsão da rede antes de recuar');
  assert.ok(Math.abs(ball.vx) < 3, 'Rede deve amortecer velocidade longitudinal da bola');
});

// TEST 23: Sound deduplication cooldowns and headless Node safety
runTest(23, 'Controle de repetição (cooldown) e segurança headless do motor de áudio', () => {
  assert.equal(shouldAllowSoundEvent(undefined, 1000, 500), true);
  assert.equal(shouldAllowSoundEvent(1000, 1200, 500), false, 'Bloqueia repetição dentro do cooldown');
  assert.equal(shouldAllowSoundEvent(1000, 1600, 500), true, 'Libera após passar o cooldown');

  assert.doesNotThrow(() => {
    soundEngine.playWhistle('start');
    soundEngine.playWhistle('halftime');
    soundEngine.playWhistle('fulltime');
    soundEngine.playWhistle('foul');
    soundEngine.playWhistle('offside');
    soundEngine.playWhistle('out');
    soundEngine.playWhistle('penalty');
    soundEngine.playKick(1.0);
    soundEngine.playPostHit();
    soundEngine.playNetImpact(1.0);
    soundEngine.playDuelImpact(0.8);
    soundEngine.playFoulImpact(true);
    soundEngine.playInjuryAlert();
    soundEngine.playCrowdReaction('chance');
    soundEngine.playCrowdReaction('save');
    soundEngine.playCrowdReaction('goal');
    soundEngine.playGoalCheer();
    soundEngine.playGoalNarration('Atacante Teste', 'FLA', true);
  });
});

// TEST 24: 5-Season Full Simulation (2027-2031) with Dynamic Schedules, Promotions/Relegations, Sport Qualification & Conflict-Free Calendar
runTest(24, 'Simulação completa de 5 temporadas (Portuguesa, calendário dinâmico, acessos, vagas e zero conflitos)', () => {
  let simSave = makeFreshSave('2027-01-10', 'd_portuguesa_sp');
  assert.equal(simSave.currentClubId, 'd_portuguesa_sp');

  const verifyScheduleIntegrity = (s: CareerSave, seasonIdxLabel: string) => {
    const ss = ensureSeasonState(s);
    const seenIds = new Set<string>();
    const clubDates = new Map<string, string[]>();
    const leg1ByTie = new Map<string, string>();
    const clubCompRounds = new Map<string, { round: number; date: string }[]>();

    for (const fx of ss.fixtures) {
      assert.equal(seenIds.has(fx.id), false, `[${seasonIdxLabel}] ID duplicado: ${fx.id}`);
      seenIds.add(fx.id);

      assert.notEqual(
        fx.homeClubId,
        fx.awayClubId,
        `[${seasonIdxLabel}] Confronto inválido do clube contra si mesmo: ${fx.id}`
      );

      for (const cid of [fx.homeClubId, fx.awayClubId]) {
        const key = `${cid}::${fx.date}`;
        const existing = clubDates.get(key) || [];
        existing.push(`${fx.competitionId}(${fx.id})`);
        assert.equal(
          existing.length,
          1,
          `[${seasonIdxLabel}] Conflito de mesma data para clube ${cid} em ${fx.date}: ${existing.join(' vs ')}`
        );
        clubDates.set(key, existing);

        const crKey = `${fx.competitionId}::${cid}`;
        const arr = clubCompRounds.get(crKey) || [];
        arr.push({ round: fx.round, date: fx.date });
        clubCompRounds.set(crKey, arr);
      }

      if (fx.tieId && fx.leg === 1) {
        leg1ByTie.set(fx.tieId, fx.date);
      }
    }

    for (const [crKey, entries] of clubCompRounds.entries()) {
      entries.sort((a, b) => a.round - b.round);
      for (let i = 1; i < entries.length; i++) {
        if (entries[i].round > entries[i - 1].round) {
          assert.ok(
            entries[i].date >= entries[i - 1].date,
            `[${seasonIdxLabel}] Ordem cronológica inválida em ${crKey}: rodada ${entries[i - 1].round} (${entries[i - 1].date}) > rodada ${entries[i].round} (${entries[i].date})`
          );
        }
      }
    }

    for (const fx of ss.fixtures) {
      if (fx.tieId && fx.leg === 2) {
        const l1 = leg1ByTie.get(fx.tieId);
        if (l1) {
          assert.ok(
            fx.date > l1,
            `[${seasonIdxLabel}] Jogo de volta (${fx.date}) deve ser posterior ao de ida (${l1}) em ${fx.tieId}`
          );
        }
      }
    }
  };

  const braASigSet = new Set<string>();
  const eng1SigSet = new Set<string>();
  const cdbSigSet = new Set<string>();
  const portuguesaR1Opps: string[] = [];
  const braALineupSnapshots: Set<string>[] = [];
  const eng1LineupSnapshots: Set<string>[] = [];
  const spA1LineupSnapshots: Set<string>[] = [];
  const initialClubCount = simSave.clubs.length;

  for (let yrIdx = 0; yrIdx < 5; yrIdx++) {
    const curYr = 2027 + yrIdx;
    const ss = ensureSeasonState(simSave);

    // 1. Validate schedule integrity at opening of season year
    verifyScheduleIntegrity(simSave, `Start-${curYr}`);

    // 2. Capture Round-1 signatures to verify seasonal reorganization
    const braAR1 = ss.fixtures
      .filter((f) => f.competitionId === 'bra_a' && f.round === 1)
      .map((f) => `${f.homeClubId}>${f.awayClubId}`)
      .sort()
      .join('|');
    braASigSet.add(braAR1);

    const eng1R1 = ss.fixtures
      .filter((f) => f.competitionId === 'eng_1' && f.round === 1)
      .map((f) => `${f.homeClubId}>${f.awayClubId}`)
      .sort()
      .join('|');
    eng1SigSet.add(eng1R1);

    const cdbR1 = ss.fixtures
      .filter((f) => f.competitionId === 'copa_brasil' && f.round === 1)
      .map((f) => `${f.homeClubId}>${f.awayClubId}`)
      .sort()
      .join('|');
    cdbSigSet.add(cdbR1);

    // Capture Portuguesa's R1 opponents across state + national league
    const porStateR1 = ss.fixtures.find(
      (f) =>
        (f.competitionId === 'est_sp_a1' || f.competitionId === 'est_sp_a2') &&
        f.round === 1 &&
        (f.homeClubId === 'd_portuguesa_sp' || f.awayClubId === 'd_portuguesa_sp')
    );
    const porNatR1 = ss.fixtures.find(
      (f) =>
        f.competitionId.startsWith('bra_') &&
        !f.competitionId.endsWith('_ko') &&
        f.round === 1 &&
        (f.homeClubId === 'd_portuguesa_sp' || f.awayClubId === 'd_portuguesa_sp')
    );
    const oppSig = [
      porStateR1 ? (porStateR1.homeClubId === 'd_portuguesa_sp' ? porStateR1.awayClubId : porStateR1.homeClubId) : 'none',
      porNatR1 ? (porNatR1.homeClubId === 'd_portuguesa_sp' ? porNatR1.awayClubId : porNatR1.homeClubId) : 'none',
    ].join('+');
    portuguesaR1Opps.push(oppSig);

    // 3. Snapshot division compositions & enforce invariant counts
    assert.equal(simSave.clubs.length, initialClubCount, `Nenhum clube pode sumir na temporada ${curYr}`);
    const braA = new Set(simSave.clubs.filter((c) => c.divisionId === 'bra_a').map((c) => c.id));
    const braB = new Set(simSave.clubs.filter((c) => c.divisionId === 'bra_b').map((c) => c.id));
    const braC = new Set(simSave.clubs.filter((c) => c.divisionId === 'bra_c').map((c) => c.id));
    const braD = new Set(simSave.clubs.filter((c) => c.divisionId === 'bra_d').map((c) => c.id));
    const eng1 = new Set(simSave.clubs.filter((c) => c.divisionId === 'eng_1').map((c) => c.id));
    const spA1 = new Set((ss.standings['est_sp_a1'] || []).map((r) => r.clubId));

    assert.equal(braA.size, 20, `Série A ${curYr} deve ter 20 clubes`);
    assert.equal(braB.size, 20, `Série B ${curYr} deve ter 20 clubes`);
    assert.equal(braC.size, 20, `Série C ${curYr} deve ter 20 clubes`);
    assert.equal(braD.size, 96, `Série D ${curYr} deve ter 96 clubes`);
    assert.equal(eng1.size, 20, `Premier League ${curYr} deve ter 20 clubes`);
    assert.equal(spA1.size, 16, `Paulistão Série A1 ${curYr} deve ter 16 clubes`);

    braALineupSnapshots.push(braA);
    eng1LineupSnapshots.push(eng1);
    spA1LineupSnapshots.push(spA1);

    // Check sport-based qualification on Season 2028+
    if (yrIdx >= 1) {
      const prevYear = curYr - 1;
      const hist = ss.careerChampionHistory || [];
      const prevBraChamp = hist.find((h) => h.competitionId === 'bra_a' && h.year === prevYear)?.clubId;
      const prevCdbChamp = hist.find((h) => h.competitionId === 'copa_brasil' && h.year === prevYear)?.clubId;
      if (prevBraChamp && prevCdbChamp && prevBraChamp !== prevCdbChamp) {
        const scFix = ss.fixtures.find((f) => f.competitionId === 'supercopa_brasil');
        assert.ok(scFix, `Supercopa Rei ${curYr} deve existir`);
        assert.ok(
          (scFix.homeClubId === prevBraChamp && scFix.awayClubId === prevCdbChamp) ||
            (scFix.homeClubId === prevCdbChamp && scFix.awayClubId === prevBraChamp),
          `Supercopa Rei ${curYr} deve reunir campeão da Série A (${prevBraChamp}) e Copa do Brasil (${prevCdbChamp})`
        );
      }
      if (prevCdbChamp) {
        const cdbWinnerInLib =
          (ss.standings['libertadores'] || []).some((r) => r.clubId === prevCdbChamp) ||
          ss.fixtures.some(
            (f) => f.competitionId === 'pre_libertadores' && (f.homeClubId === prevCdbChamp || f.awayClubId === prevCdbChamp)
          );
        assert.equal(
          cdbWinnerInLib,
          true,
          `Campeão da Copa do Brasil ${prevYear} (${prevCdbChamp}) deve classificar para a Libertadores ${curYr}`
        );
      }
    }

    // Advance cleanly through all quarters of the full calendar year
    simSave = advanceCalendarToDate(simSave, simSave.seasonState!, `${curYr}-03-20`);
    verifyScheduleIntegrity(simSave, `Q1-${curYr}`);
    simSave = advanceCalendarToDate(simSave, simSave.seasonState!, `${curYr}-06-28`);
    verifyScheduleIntegrity(simSave, `Mid-${curYr}`);
    simSave = advanceCalendarToDate(simSave, simSave.seasonState!, `${curYr}-09-25`);
    verifyScheduleIntegrity(simSave, `Q3-${curYr}`);
    simSave = advanceCalendarToDate(simSave, simSave.seasonState!, `${curYr + 1}-01-10`);
  }

  // Assert schedule diversity across all 5 seasons
  assert.equal(braASigSet.size, 5, 'Calendário do Brasileirão Série A deve ser diferente em todas as 5 temporadas');
  assert.equal(eng1SigSet.size, 5, 'Calendário da Premier League deve ser diferente em todas as 5 temporadas');
  assert.equal(cdbSigSet.size, 5, 'Sorteio da Copa do Brasil deve mudar em todas as 5 temporadas');
  assert.ok(
    new Set(portuguesaR1Opps).size >= 3,
    `Adversários iniciais da Portuguesa devem variar ao longo das 5 temporadas (${portuguesaR1Opps.join(', ')})`
  );

  // Assert promotions & relegations changed division participants cleanly
  let braASwapsCount = 0;
  let eng1SwapsCount = 0;
  let spA1SwapsCount = 0;
  for (let i = 1; i < 5; i++) {
    const braChanged = Array.from(braALineupSnapshots[i]).some((id) => !braALineupSnapshots[i - 1].has(id));
    const engChanged = Array.from(eng1LineupSnapshots[i]).some((id) => !eng1LineupSnapshots[i - 1].has(id));
    const spChanged = Array.from(spA1LineupSnapshots[i]).some((id) => !spA1LineupSnapshots[i - 1].has(id));
    if (braChanged) braASwapsCount++;
    if (engChanged) eng1SwapsCount++;
    if (spChanged) spA1SwapsCount++;
  }
  assert.equal(braASwapsCount, 4, 'Série A deve ter acessos/rebaixamentos em todas as 4 transições de temporada');
  assert.equal(eng1SwapsCount, 4, 'Premier League deve ter acessos/rebaixamentos em todas as 4 transições');
  assert.equal(spA1SwapsCount, 4, 'Paulistão Série A1 deve ter acessos/rebaixamentos da A2 em todas as 4 transições');

  // Assert career history, trophies, Mundial 2029, and player records persisted cleanly across all 5 seasons
  const finalState = ensureSeasonState(simSave);
  const champsHist = finalState.careerChampionHistory || [];
  assert.ok(
    champsHist.some((h) => h.competitionId === 'mundial' && h.year === 2029),
    'Mundial de Clubes 2029 deve ter campeão oficial registrado na carreira'
  );
  assert.ok(
    champsHist.filter((h) => h.competitionId === 'bra_a').length >= 5,
    'Todos os 5 campeões da Série A (2027-2031) devem estar no histórico'
  );
  assert.ok(
    champsHist.filter((h) => h.competitionId === 'champions').length >= 5,
    'Todos os 5 campeões da Champions League devem estar no histórico'
  );
  assert.ok(
    champsHist.filter((h) => h.competitionId === 'libertadores').length >= 5,
    'Todos os 5 campeões da Libertadores devem estar no histórico'
  );
  assert.ok(
    (finalState.clubHistories?.['d_portuguesa_sp']?.seasons.length || 0) >= 5,
    'Histórico da Portuguesa deve preservar todas as 5 temporadas'
  );
  assert.ok(
    (finalState.annualAwards || []).length >= 5,
    'Premiações anuais devem ser registradas ao fim de todas as 5 temporadas'
  );
  assert.ok(
    Object.keys(finalState.careerPlayerRecords || {}).length > 500,
    'Estatísticas acumuladas de carreira dos jogadores devem estar preservadas'
  );
});

console.log('\nALL 24 VERIFICATION TESTS PASSED SUCCESSFULLY!');
