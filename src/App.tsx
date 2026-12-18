import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CareerSave,
  CoachProfile,
  HumanCoachSlot,
  NewsItem,
  SaveSlotMetadata,
  StaffMember,
} from './types/game';
import { getActiveCoachIndex, getHumanCoaches, MAX_HUMAN_COACHES } from './utils/multiCoach';
import { COUNTRIES } from './data/countriesAndLeagues';
import {
  MIN_CLUB_SQUAD_SIZE,
  buildDefaultTacticsForClub,
  computeAverageTicketPrice,
  createInitialUniverse,
  ensureAllPlayersHaveShirtNumbers,
  generateSquadPlayersForClub,
  getDefaultStadiumSectors,
  getSuggestedTicketPrices,
} from './data/clubsAndPlayers';
import { resolveRealisticClubKits } from './data/officialKits2026';
import {
  createPreMigrationBackup,
  deleteCareerSave,
  flushIdbSaves,
  getActiveSlotId,
  listSaveSlots,
  loadCareerSaveAsync,
  saveCareerDetailed,
  setActiveSlotId,
  setStorageAsyncErrorListener,
} from './utils/storage';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  validateAndRepairUniverse,
} from './engine/universeValidator';
import { generateJobOffersForCoach } from './utils/jobOffers';
import { syncPlayerEconomyAndStars } from './utils/playerEvolution';
import { evaluateRetirementDecisionForAge } from './utils/financeAndTraining';
import { createInitialSeasonState, isEuroSaudiCountry } from './engine/seasonEngine';
import { bootstrapSeasonAIControl } from './engine/aiClubDirector';
import { advanceCalendarToDate } from './engine/matchSimulator';
import { upsertCustomClub, upsertCustomPlayer } from './utils/customDatabase';
import { MainMenu } from './components/MainMenu';
import { IntroStartScreen } from './components/IntroStartScreen';
import { CoachCreator } from './components/CoachCreator';
import { ClubSelectionResult, ClubSelector } from './components/ClubSelector';
import { CareerWorkspace } from './components/CareerWorkspace';
import { GlobalGamepadOverlay } from './components/GlobalGamepadOverlay';
import { applyClubThemeToRoot } from './utils/clubTheme';
import { getDesktopBridge } from './utils/appUpdater';

type AppScreen =
  | 'intro'
  | 'menu'
  | 'create_coach'
  | 'create_coach_standalone'
  | 'select_club'
  | 'create_club_standalone'
  | 'career';

const INITIAL_DATE = '2027-01-10';
const INITIAL_SEASON = '2027';

interface DraftCoachEntry {
  coach: CoachProfile;
  staff: StaffMember[];
  selection: ClubSelectionResult;
}

export default function App() {
  const [saveSlots, setSaveSlots] = useState<SaveSlotMetadata[]>(() => listSaveSlots());
  const [activeSlotId, setActiveSlotState] = useState<string | null>(() => getActiveSlotId());
  const [screen, setScreen] = useState<AppScreen>('intro');

  // Draft state during new career creation (supports up to 10 human coaches)
  const [draftCoachEntries, setDraftCoachEntries] = useState<DraftCoachEntry[]>([]);
  const [draftCoach, setDraftCoach] = useState<CoachProfile | null>(null);
  const [draftStaff, setDraftStaff] = useState<StaffMember[]>([]);
  const [draftSaveName, setDraftSaveName] = useState<string>('Carreira Brasil 2027');
  const [pendingCustomSelection, setPendingCustomSelection] = useState<ClubSelectionResult | null>(null);
  const [dbRevision, setDbRevision] = useState(0);
  const needsDraftUniverse = screen !== 'intro' && screen !== 'career';
  const draftUniverse = useMemo(
    () => (needsDraftUniverse ? createInitialUniverse() : { clubs: [], players: [] }),
    [dbRevision, needsDraftUniverse]
  );

  // Active loaded career
  const [activeCareer, setActiveCareer] = useState<CareerSave | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);

  // Pending background persistence refs to keep every click/render 0ms lag-free while guaranteeing 100% save durability
  const pendingSaveRef = useRef<CareerSave | null>(null);
  const persistTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setStorageAsyncErrorListener((msg) => setStorageError(msg));
    const bridge = getDesktopBridge();
    if (bridge?.notifyAppReady) {
      void bridge.notifyAppReady();
    }
    return () => setStorageAsyncErrorListener(null);
  }, []);

  // Automatically adapt global club colors when loading, switching, or exiting to main menu
  useEffect(() => {
    if (screen === 'intro') {
      applyClubThemeToRoot(null);
      return;
    }

    if (screen === 'career' && activeCareer) {
      const activeClub = activeCareer.currentClubId
        ? activeCareer.clubs.find((c) => c.id === activeCareer.currentClubId) || null
        : null;
      applyClubThemeToRoot(activeClub);
      return;
    }

    if (screen === 'menu' || screen === 'create_coach' || screen === 'create_coach_standalone') {
      const latestSave =
        saveSlots.find((s) => s.slotId === activeSlotId) || saveSlots[0] || null;
      const menuClub = latestSave && !latestSave.isUnemployed
        ? draftUniverse.clubs.find(
            (c) =>
              (latestSave.clubId && c.id === latestSave.clubId) ||
              c.name === latestSave.clubName
          ) || null
        : null;
      applyClubThemeToRoot(menuClub);
    }
  }, [
    screen,
    activeCareer,
    activeSlotId,
    saveSlots,
    draftUniverse.clubs,
  ]);

  const persistCareerSync = (save: CareerSave, flushNow = false): boolean => {
    const res = saveCareerDetailed(save, flushNow);
    if (!res.ok) {
      setStorageError(res.error || 'Falha ao salvar carreira no armazenamento local.');
      return false;
    }
    setStorageError(null);
    return true;
  };

  const flushPendingSaveAsync = async (): Promise<boolean> => {
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    if (pendingSaveRef.current) {
      const toWrite = pendingSaveRef.current;
      pendingSaveRef.current = null;
      const ok = persistCareerSync(toWrite, true);
      const idbOk = await flushIdbSaves();
      return ok && idbOk;
    }
    return flushIdbSaves();
  };

  const flushPendingSave = () => {
    void flushPendingSaveAsync();
  };

  useEffect(() => {
    const handleBeforeUnload = () => {
      flushPendingSave();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSave();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      flushPendingSave();
    };
  }, []);

  const schedulePersistCareer = (save: CareerSave) => {
    pendingSaveRef.current = save;
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      persistTimerRef.current = null;
      const toWrite = pendingSaveRef.current;
      if (!toWrite) return;
      pendingSaveRef.current = null;
      persistCareerSync(toWrite, false);
    }, 1400);
  };

  const refreshSlotsIndex = () => {
    setSaveSlots(listSaveSlots());
    setActiveSlotState(getActiveSlotId());
  };

  const migrateLoadedSave = (rawSave: CareerSave): CareerSave => {
    const schemaVer = rawSave.seasonState?.saveSchemaVersion || 1;
    if (schemaVer < CURRENT_SAVE_SCHEMA_VERSION) {
      createPreMigrationBackup(rawSave);
    }

    const needsShirtNumbers = rawSave.players.some((p) => !p.shirtNumber);
    let migratedPlayers = needsShirtNumbers
      ? ensureAllPlayersHaveShirtNumbers(rawSave.players)
      : rawSave.players;

    const needsStarBackfill = migratedPlayers.some(
      (p) => !p.starTier || p.evolutionXp === undefined
    );
    if (needsStarBackfill) {
      migratedPlayers = migratedPlayers.map((p) =>
        !p.starTier || p.evolutionXp === undefined ? syncPlayerEconomyAndStars([p])[0] : p
      );
    }

    const needsVeteranBackfill = migratedPlayers.some(
      (p) => (p.age >= 35 && !p.retirementIntent) || p.age > 50
    );
    if (needsVeteranBackfill) {
      migratedPlayers = migratedPlayers
        .filter((p) => p.age <= 50)
        .map((p) =>
          p.age >= 35 && !p.retirementIntent
            ? { ...p, retirementIntent: evaluateRetirementDecisionForAge(p) }
            : p
        );
    }

    // Garantir mínimo jogável (14 atletas apenas para clubes que ficarem abaixo do mínimo de partida), preservando 100% os elencos reais existentes
    const squadByClub = new Map<string, typeof migratedPlayers>();
    migratedPlayers.forEach((p) => {
      if (!p.clubId) return;
      const arr = squadByClub.get(p.clubId) || [];
      arr.push(p);
      squadByClub.set(p.clubId, arr);
    });
    const extraSquadPlayers: typeof migratedPlayers = [];
    const MIN_PLAYABLE_SAFETY = Math.min(14, MIN_CLUB_SQUAD_SIZE);
    rawSave.clubs.forEach((c) => {
      if (c.divisionId === 'reserve_pool') return;
      const curSquad = squadByClub.get(c.id) || [];
      if (curSquad.length < MIN_PLAYABLE_SAFETY) {
        const targetAvg = Math.max(58, Math.min(86, c.reputation - 5));
        const generated = generateSquadPlayersForClub(
          c.id,
          c.countryId,
          targetAvg,
          curSquad,
          900 + curSquad.length
        ).slice(0, Math.max(0, MIN_PLAYABLE_SAFETY - curSquad.length));
        if (generated.length > 0) {
          extraSquadPlayers.push(...syncPlayerEconomyAndStars(generated));
        }
      }
    });
    if (extraSquadPlayers.length > 0) {
      migratedPlayers = ensureAllPlayersHaveShirtNumbers([...migratedPlayers, ...extraSquadPlayers]);
    }

    const base: CareerSave = {
      ...rawSave,
      selectedKit: rawSave.selectedKit || 'home',
      clubs: rawSave.clubs.map((c) => {
        const sectors = c.stadiumSectors || getDefaultStadiumSectors(c.stadiumCapacity);
        const useSuggested = !c.ticketPrices || c.ticketPrices.useSuggested;
        const prices = useSuggested ? getSuggestedTicketPrices(c) : c.ticketPrices!;
        const realisticKits = c.isCustom ? c.kits : resolveRealisticClubKits(c.id, c.kits);
        return {
          ...c,
          kits: realisticKits,
          stadiumSectors: sectors,
          ticketPrices: prices,
          ticketPrice: useSuggested ? computeAverageTicketPrice(sectors, prices) : c.ticketPrice,
        };
      }),
      players: migratedPlayers,
      news: (rawSave.news || []).map((n) => ({
        ...n,
        read: n.read ?? true,
      })),
    };
    const withCoaches: CareerSave = {
      ...base,
      humanCoaches: getHumanCoaches(base),
      activeCoachIndex: getActiveCoachIndex(base),
    };
    return validateAndRepairUniverse(withCoaches).save;
  };

  const handleLoadCareer = async (slotId: string) => {
    await flushPendingSaveAsync();
    const loaded = await loadCareerSaveAsync(slotId);
    if (!loaded) {
      setStorageError('Não foi possível localizar os dados desta carreira.');
      return;
    }
    const migrated = migrateLoadedSave(loaded);
    setActiveSlotId(slotId);
    setActiveCareer(migrated);
    refreshSlotsIndex();
    setScreen('career');
  };

  const handleDeleteSave = (slotId: string) => {
    deleteCareerSave(slotId);
    refreshSlotsIndex();
  };

  const handleImportSave = (imported: CareerSave) => {
    const migrated = migrateLoadedSave(imported);
    persistCareerSync(migrated, true);
    setActiveCareer(migrated);
    refreshSlotsIndex();
    setScreen('career');
  };

  const handleCoachComplete = (
    coach: CoachProfile,
    staff: StaffMember[],
    saveName: string
  ) => {
    setDraftCoach(coach);
    setDraftStaff(staff);
    if (draftCoachEntries.length === 0) {
      setDraftSaveName(saveName);
    }
    if (pendingCustomSelection) {
      const sel = pendingCustomSelection;
      setPendingCustomSelection(null);
      handleStartCareerWithCoach(coach, staff, saveName, sel);
      return;
    }
    setScreen('select_club');
  };

  const handleSaveCustomClubToDb = (club: import('./types/game').Club, newPlayers: import('./types/game').Player[]) => {
    upsertCustomClub(club, true);
    newPlayers.forEach((p) => {
      upsertCustomPlayer(p, true);
    });
    setDbRevision((r) => r + 1);
  };

  const handleAddAnotherCoach = (selection: ClubSelectionResult) => {
    if (!draftCoach) return;
    if (draftCoachEntries.length >= MAX_HUMAN_COACHES - 1) return;
    setDraftCoachEntries((prev) => [
      ...prev,
      {
        coach: draftCoach,
        staff: draftStaff,
        selection,
      },
    ]);
    setDraftCoach(null);
    setDraftStaff([]);
    setScreen('create_coach');
  };

  const handleStartCareerWithCoach = (
    coachOverride: CoachProfile,
    staffOverride: StaffMember[],
    saveNameOverride: string,
    selection: ClubSelectionResult
  ) => {
    const allEntries: DraftCoachEntry[] = [
      ...draftCoachEntries,
      { coach: coachOverride, staff: staffOverride, selection },
    ].slice(0, MAX_HUMAN_COACHES);
    startCareerFromEntries(allEntries, saveNameOverride);
  };

  const handleStartCareer = (selection: ClubSelectionResult) => {
    if (!draftCoach) return;
    const allEntries: DraftCoachEntry[] = [
      ...draftCoachEntries,
      { coach: draftCoach, staff: draftStaff, selection },
    ].slice(0, MAX_HUMAN_COACHES);
    startCareerFromEntries(allEntries, draftSaveName);
  };

  const startCareerFromEntries = (allEntries: DraftCoachEntry[], saveTitle: string) => {

    const freshUniverse = createInitialUniverse();
    let clubs = freshUniverse.clubs;
    let players = freshUniverse.players;
    const news: NewsItem[] = [];
    let displacedClubNote: string | undefined;

    const primarySel = allEntries[0]?.selection;
    const primaryClubCountry =
      primarySel?.type === 'existing'
        ? clubs.find((c) => c.id === primarySel.clubId)?.countryId
        : primarySel?.type === 'custom'
          ? primarySel.newClub.countryId
          : null;
    const primaryInEuro = isEuroSaudiCountry(primaryClubCountry);
    const careerStartDate = primaryInEuro ? '2027-07-15' : INITIAL_DATE;
    const careerSeason = primaryInEuro ? '2027/28' : INITIAL_SEASON;

    const builtSlots: HumanCoachSlot[] = allEntries.map((entry, idx) => {
      const entryCoach: CoachProfile = {
        ...entry.coach,
        id: `${entry.coach.id}_${idx}`,
      };
      let entryClubId: string | null = null;
      const sel = entry.selection;

      if (sel.type === 'existing') {
        entryClubId = sel.clubId;
        const chosenClub = clubs.find((c) => c.id === entryClubId);
        const chosenCountry = COUNTRIES.find((c) => c.id === chosenClub?.countryId);
        if (chosenClub) {
          entryCoach.jobHistory = [
            {
              id: `job_${Date.now()}_${idx}`,
              entityType: 'club',
              entityId: chosenClub.id,
              entityName: chosenClub.name,
              countryName: chosenCountry?.name || 'Brasil',
              startDate: careerStartDate,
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
          ];
          news.push({
            id: `news_${Date.now()}_${idx}`,
            date: careerStartDate,
            category: 'Carreira',
            title: `${chosenClub.name} apresenta ${entryCoach.name} para a temporada ${careerSeason}`,
            summary: `O treinador inicia os trabalhos com sua comissão técnica própria visando cumprir a meta: ${chosenClub.boardExpectation}.`,
            read: false,
          });
        }
      } else if (sel.type === 'custom') {
        const { newClub, newPlayers, displacedClubId, divisionName } = sel;
        if (displacedClubId) {
          const displacedClub = clubs.find((c) => c.id === displacedClubId);
          clubs = clubs.map((c) =>
            c.id === displacedClubId ? { ...c, divisionId: 'reserve_pool' } : c
          );
          if (displacedClub && !displacedClubNote) {
            displacedClubNote = `${newClub.name} ingressou na ${divisionName}, ocupando a vaga de ${displacedClub.name} (acomodado no sistema regional de acesso para preservar o número de participantes).`;
          }
        }
        clubs = [newClub, ...clubs];
        players = [...newPlayers, ...players];
        entryClubId = newClub.id;
        const chosenCountry = COUNTRIES.find((c) => c.id === newClub.countryId);

        entryCoach.jobHistory = [
          {
            id: `job_${Date.now()}_${idx}`,
            entityType: 'club',
            entityId: newClub.id,
            entityName: newClub.name,
            countryName: chosenCountry?.name || 'Brasil',
            startDate: careerStartDate,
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
        ];

        news.push({
          id: `news_${Date.now()}_${idx}`,
          date: careerStartDate,
          category: 'Clube',
          title: `${newClub.name} inicia projeto na ${divisionName} com ${entryCoach.name}`,
          summary: displacedClubNote || `Novo clube fundado em ${newClub.city} estreia oficialmente na temporada ${careerSeason}.`,
          read: false,
        });
      } else {
        news.push({
          id: `news_${Date.now()}_${idx}`,
          date: careerStartDate,
          category: 'Carreira',
          title: `${entryCoach.name} entra livre no mercado da bola`,
          summary: `Com comissão técnica formada por 8 profissionais, o treinador aguarda propostas oficiais para a temporada ${careerSeason}.`,
          read: false,
        });
      }

      return {
        id: entryCoach.id,
        coach: entryCoach,
        staff: entry.staff,
        currentClubId: entryClubId,
        tactics: buildDefaultTacticsForClub(entryClubId, players),
        selectedKit: 'home',
      };
    });

    const primarySlot = builtSlots[0];
    const humanClubIds = builtSlots
      .map((s) => s.currentClubId)
      .filter((id): id is string => Boolean(id));

    const jobOffers =
      primarySlot.currentClubId === null
        ? generateJobOffersForCoach(primarySlot.coach, clubs, careerStartDate)
        : [];

    const seasonState = createInitialSeasonState(clubs, humanClubIds, careerStartDate);

    let newSave: CareerSave = bootstrapSeasonAIControl(
      {
        version: 1,
        slotId: `slot_${Date.now()}`,
        saveName: saveTitle,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        season: careerSeason,
        currentDate: careerStartDate,
        coach: primarySlot.coach,
        staff: primarySlot.staff,
        currentClubId: primarySlot.currentClubId,
        selectedKit: 'home',
        clubs,
        players,
        tactics: primarySlot.tactics,
        news,
        jobOffers,
        displacedClubNote,
        seasonState,
        humanCoaches: builtSlots,
        activeCoachIndex: 0,
      },
      { track: 'all', includeOpeningMarketWave: true }
    );

    const humanClubIdSet = new Set(humanClubIds);
    const hasPreStartAiFixtures = Boolean(
      newSave.seasonState?.fixtures.some(
        (f) =>
          !f.played &&
          f.date < careerStartDate &&
          !humanClubIdSet.has(f.homeClubId) &&
          !humanClubIdSet.has(f.awayClubId)
      )
    );
    if (hasPreStartAiFixtures && newSave.seasonState) {
      newSave = advanceCalendarToDate(newSave, newSave.seasonState, careerStartDate, undefined, {
        skipSameDate: true,
      });
    }

    persistCareerSync(newSave, true);
    setDraftCoachEntries([]);
    setDraftCoach(null);
    setDraftStaff([]);
    setActiveCareer(newSave);
    refreshSlotsIndex();
    setScreen('career');
  };

  const handleUpdateSave = (next: CareerSave, immediate = false) => {
    setActiveCareer(next);
    if (immediate) {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
      pendingSaveRef.current = null;
      persistCareerSync(next, true);
    } else {
      schedulePersistCareer(next);
    }
  };

  const handleSaveAsNewSlot = (save: CareerSave, newSlotName: string) => {
    flushPendingSave();
    const cloned: CareerSave = {
      ...save,
      slotId: `slot_${Date.now()}`,
      saveName: newSlotName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    persistCareerSync(cloned, true);
    setActiveCareer(cloned);
    refreshSlotsIndex();
  };

  const errorBanner = storageError ? (
    <div className="fixed bottom-4 right-4 z-50 max-w-md rounded-xl border border-amber-500/40 bg-[#1B160B] px-4 py-3 text-xs text-amber-200 shadow-2xl flex items-start justify-between gap-3">
      <span>{storageError}</span>
      <button
        type="button"
        onClick={() => setStorageError(null)}
        className="shrink-0 font-semibold text-amber-300 hover:text-white cursor-pointer"
      >
        Fechar
      </button>
    </div>
  ) : null;

  const existingDraftBadges = useMemo(() => {
    const clubsMap = new Map(draftUniverse.clubs.map((c) => [c.id, c]));
    return draftCoachEntries.map((entry) => {
      if (entry.selection.type === 'existing') {
        const c = clubsMap.get(entry.selection.clubId);
        return {
          coachName: entry.coach.name,
          clubLabel: c?.shortName || c?.name || 'Clube',
          clubId: entry.selection.clubId,
        };
      }
      if (entry.selection.type === 'custom') {
        return {
          coachName: entry.coach.name,
          clubLabel: entry.selection.newClub.shortName,
          clubId: entry.selection.newClub.id,
        };
      }
      return {
        coachName: entry.coach.name,
        clubLabel: 'Desempregado',
        clubId: null,
      };
    });
  }, [draftCoachEntries, draftUniverse.clubs]);

  const draftExtraClubsAndPlayers = useMemo(() => {
    let clubs = [...draftUniverse.clubs];
    let players = [...draftUniverse.players];
    draftCoachEntries.forEach((entry) => {
      const sel = entry.selection;
      if (sel.type === 'custom') {
        if (sel.displacedClubId) {
          clubs = clubs.map((c) =>
            c.id === sel.displacedClubId ? { ...c, divisionId: 'reserve_pool' } : c
          );
        }
        clubs = [sel.newClub, ...clubs];
        players = [...sel.newPlayers, ...players];
      }
    });
    return { clubs, players };
  }, [draftUniverse, draftCoachEntries]);

  if (screen === 'intro') {
    return (
      <>
        <GlobalGamepadOverlay />
        {errorBanner}
        <IntroStartScreen onStart={() => setScreen('menu')} />
      </>
    );
  }

  if (screen === 'create_coach' || screen === 'create_coach_standalone') {
    return (
      <>
        <GlobalGamepadOverlay />
        {errorBanner}
        <CoachCreator
          coachNumber={draftCoachEntries.length + 1}
          initialSaveName={draftSaveName}
          standaloneMode={screen === 'create_coach_standalone'}
          onCancel={() => {
            setDraftCoachEntries([]);
            setDraftCoach(null);
            setPendingCustomSelection(null);
            setScreen('menu');
          }}
          onComplete={handleCoachComplete}
        />
      </>
    );
  }

  if (screen === 'create_club_standalone') {
    return (
      <>
        <GlobalGamepadOverlay />
        {errorBanner}
        <ClubSelector
          coach={null}
          clubs={draftUniverse.clubs}
          players={draftUniverse.players}
          standaloneClubMode
          initialMode="custom"
          onBack={() => {
            setPendingCustomSelection(null);
            setScreen('menu');
          }}
          onSaveCustomClubToDatabase={handleSaveCustomClubToDb}
          onStartCareer={(selection) => {
            setPendingCustomSelection(selection);
            setDraftCoachEntries([]);
            setDraftCoach(null);
            setScreen('create_coach');
          }}
        />
      </>
    );
  }

  if (screen === 'select_club' && draftCoach) {
    return (
      <>
        <GlobalGamepadOverlay />
        {errorBanner}
        <ClubSelector
          coach={draftCoach}
          clubs={draftExtraClubsAndPlayers.clubs}
          players={draftExtraClubsAndPlayers.players}
          existingDraftCoaches={existingDraftBadges}
          onBack={() => setScreen('create_coach')}
          onAddAnotherCoach={handleAddAnotherCoach}
          onStartCareer={handleStartCareer}
        />
      </>
    );
  }

  if (screen === 'career' && activeCareer) {
    return (
      <>
        <GlobalGamepadOverlay />
        {errorBanner}
        <CareerWorkspace
          save={activeCareer}
          onUpdateSave={handleUpdateSave}
          onSaveAsNewSlot={handleSaveAsNewSlot}
          onExitToMenu={() => {
            void flushPendingSaveAsync().then(() => {
              refreshSlotsIndex();
              setScreen('menu');
            });
          }}
        />
      </>
    );
  }

  return (
    <>
      <GlobalGamepadOverlay />
      {errorBanner}
      <MainMenu
        saveSlots={saveSlots}
        activeSlotId={activeSlotId}
        databaseClubs={draftUniverse.clubs}
        databasePlayers={draftUniverse.players}
        onDatabaseChanged={() => setDbRevision((r) => r + 1)}
        onContinueCareer={handleLoadCareer}
        onStartNewCareer={() => {
          setPendingCustomSelection(null);
          setDraftCoachEntries([]);
          setDraftCoach(null);
          setScreen('create_coach');
        }}
        onOpenCreateCoach={() => {
          setPendingCustomSelection(null);
          setDraftCoachEntries([]);
          setDraftCoach(null);
          setScreen('create_coach_standalone');
        }}
        onOpenCreateClub={() => {
          setPendingCustomSelection(null);
          setDraftCoachEntries([]);
          setDraftCoach(null);
          setScreen('create_club_standalone');
        }}
        onLoadSave={handleLoadCareer}
        onDeleteSave={handleDeleteSave}
        onImportSave={handleImportSave}
      />
    </>
  );
}
