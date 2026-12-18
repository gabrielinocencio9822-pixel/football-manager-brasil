import { Club, Player } from '../types/game';

const CUSTOM_DB_KEY = 'fmb_custom_db_v1';

export interface CustomDatabaseOverrides {
  editedClubs: Record<string, Club>;
  createdClubs: Club[];
  editedPlayers: Record<string, Player>;
  createdPlayers: Player[];
}

export function loadCustomDatabase(): CustomDatabaseOverrides {
  try {
    const raw = localStorage.getItem(CUSTOM_DB_KEY);
    if (!raw) {
      return {
        editedClubs: {},
        createdClubs: [],
        editedPlayers: {},
        createdPlayers: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<CustomDatabaseOverrides>;
    return {
      editedClubs: parsed.editedClubs || {},
      createdClubs: Array.isArray(parsed.createdClubs) ? parsed.createdClubs : [],
      editedPlayers: parsed.editedPlayers || {},
      createdPlayers: Array.isArray(parsed.createdPlayers) ? parsed.createdPlayers : [],
    };
  } catch {
    return {
      editedClubs: {},
      createdClubs: [],
      editedPlayers: {},
      createdPlayers: [],
    };
  }
}

export function saveCustomDatabase(data: CustomDatabaseOverrides): void {
  try {
    localStorage.setItem(CUSTOM_DB_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota issues
  }
}

export function upsertCustomClub(club: Club, isNew: boolean): CustomDatabaseOverrides {
  const current = loadCustomDatabase();
  if (isNew) {
    const existsIdx = current.createdClubs.findIndex((c) => c.id === club.id);
    if (existsIdx >= 0) {
      current.createdClubs[existsIdx] = club;
    } else {
      current.createdClubs = [club, ...current.createdClubs];
    }
  } else {
    const isCreated = current.createdClubs.some((c) => c.id === club.id);
    if (isCreated) {
      current.createdClubs = current.createdClubs.map((c) => (c.id === club.id ? club : c));
    } else {
      current.editedClubs[club.id] = club;
    }
  }
  saveCustomDatabase(current);
  return current;
}

export function upsertCustomPlayer(player: Player, isNew: boolean): CustomDatabaseOverrides {
  const current = loadCustomDatabase();
  if (isNew) {
    const existsIdx = current.createdPlayers.findIndex((p) => p.id === player.id);
    if (existsIdx >= 0) {
      current.createdPlayers[existsIdx] = player;
    } else {
      current.createdPlayers = [player, ...current.createdPlayers];
    }
  } else {
    const isCreated = current.createdPlayers.some((p) => p.id === player.id);
    if (isCreated) {
      current.createdPlayers = current.createdPlayers.map((p) => (p.id === player.id ? player : p));
    } else {
      current.editedPlayers[player.id] = player;
    }
  }
  saveCustomDatabase(current);
  return current;
}

export function deleteCustomClub(clubId: string): CustomDatabaseOverrides {
  const current = loadCustomDatabase();
  current.createdClubs = current.createdClubs.filter((c) => c.id !== clubId);
  delete current.editedClubs[clubId];
  saveCustomDatabase(current);
  return current;
}

export function deleteCustomPlayer(playerId: string): CustomDatabaseOverrides {
  const current = loadCustomDatabase();
  current.createdPlayers = current.createdPlayers.filter((p) => p.id !== playerId);
  delete current.editedPlayers[playerId];
  saveCustomDatabase(current);
  return current;
}

export function resetCustomDatabase(): CustomDatabaseOverrides {
  const empty: CustomDatabaseOverrides = {
    editedClubs: {},
    createdClubs: [],
    editedPlayers: {},
    createdPlayers: [],
  };
  saveCustomDatabase(empty);
  return empty;
}

export function applyCustomDatabase(
  baseClubs: Club[],
  basePlayers: Player[]
): { clubs: Club[]; players: Player[] } {
  const db = loadCustomDatabase();
  const hasAny =
    Object.keys(db.editedClubs).length > 0 ||
    db.createdClubs.length > 0 ||
    Object.keys(db.editedPlayers).length > 0 ||
    db.createdPlayers.length > 0;

  if (!hasAny) {
    return { clubs: baseClubs, players: basePlayers };
  }

  const mergedClubs = [
    ...db.createdClubs,
    ...baseClubs.map((club) => db.editedClubs[club.id] || club),
  ];

  const mergedPlayers = [
    ...db.createdPlayers,
    ...basePlayers.map((player) => db.editedPlayers[player.id] || player),
  ];

  return { clubs: mergedClubs, players: mergedPlayers };
}
