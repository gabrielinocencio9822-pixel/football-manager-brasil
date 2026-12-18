import { CareerSave, Club, HumanCoachSlot, Player } from '../types/game';
import { buildDefaultTacticsForClub } from '../data/clubsAndPlayers';

export const MAX_HUMAN_COACHES = 10;

export function getHumanCoaches(save: CareerSave): HumanCoachSlot[] {
  if (save.humanCoaches && save.humanCoaches.length > 0) {
    return save.humanCoaches;
  }
  return [
    {
      id: save.coach.id,
      coach: save.coach,
      staff: save.staff,
      currentClubId: save.currentClubId,
      tactics: save.tactics,
      selectedKit: save.selectedKit || 'home',
    },
  ];
}

export function getActiveCoachIndex(save: CareerSave): number {
  const list = getHumanCoaches(save);
  const idx = save.activeCoachIndex ?? 0;
  return idx >= 0 && idx < list.length ? idx : 0;
}

export function getHumanClubIds(save: CareerSave): string[] {
  const ids = getHumanCoaches(save)
    .map((slot) => slot.currentClubId)
    .filter((id): id is string => Boolean(id));
  return Array.from(new Set(ids));
}

export function syncActiveSlotToSave(save: CareerSave): CareerSave {
  const list = [...getHumanCoaches(save)];
  const idx = getActiveCoachIndex(save);
  list[idx] = {
    id: save.coach.id,
    coach: save.coach,
    staff: save.staff,
    currentClubId: save.currentClubId,
    tactics: save.tactics,
    selectedKit: save.selectedKit || 'home',
  };
  return {
    ...save,
    humanCoaches: list,
    activeCoachIndex: idx,
  };
}

export function switchActiveCoach(save: CareerSave, targetIndex: number): CareerSave {
  const synced = syncActiveSlotToSave(save);
  const list = getHumanCoaches(synced);
  if (targetIndex < 0 || targetIndex >= list.length) return synced;
  const target = list[targetIndex];
  return {
    ...synced,
    activeCoachIndex: targetIndex,
    coach: target.coach,
    staff: target.staff,
    currentClubId: target.currentClubId,
    tactics: target.tactics,
    selectedKit: target.selectedKit || 'home',
  };
}

export function addHumanCoachToSave(
  save: CareerSave,
  newSlot: HumanCoachSlot,
  switchToNew = true
): CareerSave {
  const synced = syncActiveSlotToSave(save);
  const list = [...getHumanCoaches(synced)];
  if (list.length >= MAX_HUMAN_COACHES) return synced;
  const nextList = [...list, newSlot];
  const nextSave: CareerSave = {
    ...synced,
    humanCoaches: nextList,
  };
  return switchToNew ? switchActiveCoach(nextSave, nextList.length - 1) : nextSave;
}

export function pruneMultiCoachReadyIds(save: CareerSave, candidateIds?: string[]): string[] {
  const validIds = new Set(getHumanCoaches(save).map((c) => c.id));
  return (candidateIds ?? save.multiCoachTurnReadyIds ?? []).filter((id) => validIds.has(id));
}

export function removeHumanCoachFromSave(save: CareerSave, coachId: string): CareerSave {
  const synced = syncActiveSlotToSave(save);
  const list = getHumanCoaches(synced);
  if (list.length <= 1) return synced;
  const filtered = list.filter((c) => c.id !== coachId);
  const nextIdx = Math.min(getActiveCoachIndex(synced), filtered.length - 1);
  const active = filtered[nextIdx];
  const filteredIds = new Set(filtered.map((c) => c.id));
  return {
    ...synced,
    humanCoaches: filtered,
    activeCoachIndex: nextIdx,
    multiCoachTurnReadyIds: (synced.multiCoachTurnReadyIds || []).filter((id) =>
      filteredIds.has(id)
    ),
    coach: active.coach,
    staff: active.staff,
    currentClubId: active.currentClubId,
    tactics: active.tactics,
    selectedKit: active.selectedKit || 'home',
  };
}

export function createQuickHumanCoachSlot(
  name: string,
  nationality: string,
  club: Club | null,
  players: Player[],
  currentDate: string
): HumanCoachSlot {
  const id = `coach_${Date.now()}_${Math.floor(Math.random() * 999)}`;
  const tactics = buildDefaultTacticsForClub(club?.id || null, players);
  return {
    id,
    coach: {
      id,
      name: name.trim() || 'Novo Técnico',
      nationality: nationality || 'Brasil',
      birthDate: '1984-06-15',
      city: club?.city || 'São Paulo',
      photoUrl: '',
      style: 'Equilibrado',
      reputationTier: 'Treinador Licenciado PRO',
      reputationScore: 68,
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
      jobHistory: club
        ? [
            {
              id: `job_${Date.now()}_${Math.floor(Math.random() * 999)}`,
              entityType: 'club',
              entityId: club.id,
              entityName: club.name,
              countryName: club.countryId,
              startDate: currentDate,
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
          ]
        : [],
      trophies: [],
    },
    staff: [],
    currentClubId: club?.id || null,
    tactics,
    selectedKit: 'home',
  };
}
