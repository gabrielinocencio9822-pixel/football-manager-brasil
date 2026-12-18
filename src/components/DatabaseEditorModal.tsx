import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  Coins,
  Database,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Club,
  CrestPattern,
  CrestShape,
  Player,
  PlayerStarTier,
  PositionCode,
} from '../types/game';
import {
  COUNTRIES,
  DIVISIONS,
  NATIONALITIES,
} from '../data/countriesAndLeagues';
import {
  computeAverageTicketPrice,
  getDefaultStadiumSectors,
  getNextAvailableShirtNumber,
  getSuggestedTicketPrices,
} from '../data/clubsAndPlayers';
import {
  deleteCustomClub,
  deleteCustomPlayer,
  loadCustomDatabase,
  resetCustomDatabase,
  upsertCustomClub,
  upsertCustomPlayer,
} from '../utils/customDatabase';
import { formatCurrency } from '../utils/formatters';
import {
  computeRealisticMarketValueBRL,
  computeWeeklySalaryBRL,
  resolveInitialStarTier,
} from '../utils/playerEvolution';
import { ClubBadge } from './ClubBadge';
import { PlayerStarBadge } from './PlayerStarBadge';

interface DatabaseEditorModalProps {
  clubs: Club[];
  players: Player[];
  onDatabaseChanged: () => void;
  onClose: () => void;
  initialTab?: 'clubs' | 'players';
  inCareerMode?: boolean;
  onSaveClubInCareer?: (club: Club, isNew: boolean) => void;
  onSavePlayerInCareer?: (player: Player, isNew: boolean) => void;
  onDeleteCustomPlayerInCareer?: (playerId: string) => void;
}

const POSITIONS: PositionCode[] = ['GOL', 'LD', 'LE', 'ZAG', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA'];

const POSITION_LABELS: Record<PositionCode, string> = {
  GOL: 'Goleiro',
  LD: 'Lat. Dir.',
  LE: 'Lat. Esq.',
  ZAG: 'Zagueiro',
  VOL: 'Volante',
  MC: 'Meio-Campo',
  MEI: 'Meia Arm.',
  PD: 'Ponta Dir.',
  PE: 'Ponta Esq.',
  ATA: 'Atacante',
};

const STRENGTH_PRESETS: {
  label: string;
  ovr: number;
  pot: number;
  starTier: PlayerStarTier;
  btnClass: string;
}[] = [
  {
    label: 'Fraquinho · 40',
    ovr: 40,
    pot: 55,
    starTier: 'none',
    btnClass: 'border-slate-700 bg-[#0B1117] text-slate-300 hover:border-slate-500',
  },
  {
    label: 'Base · 58',
    ovr: 58,
    pot: 74,
    starTier: 'none',
    btnClass: 'border-slate-600 bg-slate-900/70 text-slate-200 hover:border-slate-400',
  },
  {
    label: 'Titular · 78',
    ovr: 78,
    pot: 82,
    starTier: 'none',
    btnClass: 'border-sky-500/40 bg-sky-950/40 text-sky-200 hover:border-sky-400',
  },
  {
    label: 'Craque · 88',
    ovr: 88,
    pot: 92,
    starTier: 'gold',
    btnClass: 'border-amber-500/50 bg-amber-950/40 text-amber-300 hover:border-amber-400',
  },
  {
    label: 'Máximo · 99',
    ovr: 99,
    pot: 99,
    starTier: 'red',
    btnClass: 'border-red-500/60 bg-red-950/50 text-red-300 hover:border-red-400',
  },
];

function computeSyncedAttributes(ovr: number, pos: PositionCode): Player['attributes'] {
  const isGk = pos === 'GOL';
  return {
    technical: {
      passing: Math.min(99, Math.max(30, ovr + (pos === 'MC' || pos === 'MEI' ? 4 : -2))),
      finishing: Math.min(99, Math.max(25, ovr + (['ATA', 'PD', 'PE'].includes(pos) ? 5 : -8))),
      dribbling: Math.min(99, Math.max(30, ovr + 1)),
      marking: Math.min(99, Math.max(25, ovr + (['ZAG', 'VOL', 'LD', 'LE'].includes(pos) ? 5 : -12))),
      crossing: Math.min(99, Math.max(25, ovr)),
      goalkeeping: isGk ? Math.min(99, ovr + 4) : 15,
    },
    physical: {
      pace: Math.min(99, ovr + 2),
      stamina: Math.min(99, ovr + 2),
      strength: Math.min(99, ovr),
      agility: Math.min(99, ovr + 2),
    },
    mental: {
      vision: Math.min(99, ovr),
      positioning: Math.min(99, ovr + 1),
      composure: Math.min(99, ovr),
      workRate: 78,
    },
  };
}

function buildEmptyClubTemplate(): Club {
  const sectors = getDefaultStadiumSectors(22000);
  const prices = getSuggestedTicketPrices({ countryId: 'bra', reputation: 72 });
  return {
    id: `custom_db_club_${Date.now()}`,
    name: 'Novo Clube FC',
    shortName: 'NVC',
    countryId: 'bra',
    divisionId: 'bra_a',
    city: 'São Paulo',
    stadiumName: 'Arena Municipal',
    stadiumCapacity: 22000,
    fanbaseSize: 55,
    fanCount: 1_500_000,
    budget: 15_000_000,
    wageBudgetWeekly: 250_000,
    reputation: 72,
    crest: {
      shape: 'shield',
      pattern: 'vertical',
      primaryColor: '#059669',
      secondaryColor: '#FFFFFF',
      accentColor: '#FACC15',
    },
    kits: {
      home: { pattern: 'vertical', primaryColor: '#059669', secondaryColor: '#FFFFFF', accentColor: '#FACC15' },
      away: { pattern: 'solid', primaryColor: '#FFFFFF', secondaryColor: '#059669', accentColor: '#111827' },
      third: { pattern: 'sash', primaryColor: '#111827', secondaryColor: '#10B981', accentColor: '#FFFFFF' },
    },
    isCustom: true,
    rivals: [],
    realTitles: [],
    simulatedTitles: [],
    boardExpectation: 'Fazer campanha sólida e buscar títulos na temporada',
    boardConfidence: 82,
    ticketPrice: computeAverageTicketPrice(sectors, prices),
    stadiumSectors: sectors,
    ticketPrices: prices,
  };
}

function buildEmptyPlayerTemplate(defaultClubId: string | null): Player {
  const ovr = 74;
  const starTier: PlayerStarTier = 'silver';
  const marketValue = computeRealisticMarketValueBRL({
    overall: ovr,
    potential: 84,
    age: 22,
    primaryPosition: 'MEI',
    starTier,
    clubId: defaultClubId,
  });
  const weeklySalary = computeWeeklySalaryBRL(marketValue, ovr, starTier);
  return {
    id: `custom_db_player_${Date.now()}`,
    name: 'Novo Craque',
    age: 22,
    birthDate: '2004-04-12',
    nationality: 'Brasil',
    heightCm: 179,
    preferredFoot: 'Direito',
    primaryPosition: 'MEI',
    secondaryPositions: ['MC'],
    overall: ovr,
    potential: 84,
    clubId: defaultClubId,
    marketValue,
    weeklySalary,
    contractEndYear: 2029,
    morale: 85,
    fitness: 100,
    injuryDaysLeft: 0,
    suspendedMatches: 0,
    attributes: {
      technical: {
        passing: ovr + 4,
        finishing: ovr - 2,
        dribbling: ovr + 3,
        marking: ovr - 12,
        crossing: ovr,
        goalkeeping: 15,
      },
      physical: {
        pace: ovr + 3,
        stamina: ovr + 2,
        strength: ovr - 4,
        agility: ovr + 4,
      },
      mental: {
        vision: ovr + 4,
        positioning: ovr,
        composure: ovr + 1,
        workRate: 78,
      },
    },
    personality: {
      leadership: 65,
      professionalism: 80,
      discipline: 76,
      ambition: 84,
      loyalty: 72,
      temperament: 74,
    },
    isGenerated: false,
    squadRole: 'Titular',
    shirtNumber: 10,
    starTier,
    evolutionXp: 0,
  };
}

export const DatabaseEditorModal: React.FC<DatabaseEditorModalProps> = ({
  clubs,
  players,
  onDatabaseChanged,
  onClose,
  initialTab = 'players',
  inCareerMode = false,
  onSaveClubInCareer,
  onSavePlayerInCareer,
  onDeleteCustomPlayerInCareer,
}) => {
  const [tab, setTab] = useState<'clubs' | 'players'>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Clubs state
  const [clubSearch, setClubSearch] = useState('');
  const deferredClubSearch = useDeferredValue(clubSearch);
  const [clubCountryFilter, setClubCountryFilter] = useState<string>('bra');
  const [editingClub, setEditingClub] = useState<Club>(() => ({
    ...(clubs.find((c) => c.divisionId === 'bra_a') || clubs[0]),
  }));
  const [isNewClub, setIsNewClub] = useState(false);
  const [clubPanelMode, setClubPanelMode] = useState<'detail' | 'edit'>('detail');
  const [clubDetailTab, setClubDetailTab] = useState<'info' | 'squad'>('info');

  // Players state
  const [playerSearch, setPlayerSearch] = useState('');
  const deferredPlayerSearch = useDeferredValue(playerSearch);
  const [playerClubFilter, setPlayerClubFilter] = useState<string>('ALL');
  const [playerPosFilter, setPlayerPosFilter] = useState<string>('ALL');
  const [editingPlayer, setEditingPlayer] = useState<Player>(() => ({
    ...(players.find((p) => p.clubId === 'fla') || players[0]),
  }));
  const [isNewPlayer, setIsNewPlayer] = useState(false);
  const [autoSyncAttributes, setAutoSyncAttributes] = useState(true);

  const customDbStats = useMemo(() => {
    const db = loadCustomDatabase();
    return {
      clubsModified: Object.keys(db.editedClubs).length + db.createdClubs.length,
      playersModified: Object.keys(db.editedPlayers).length + db.createdPlayers.length,
    };
  }, [clubs, players]);

  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);
  const sortedClubs = useMemo(
    () => [...clubs].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [clubs]
  );

  const editingClubRoster = useMemo(() => {
    if (isNewClub) return [];
    return players
      .filter((p) => p.clubId === editingClub.id)
      .sort((a, b) => b.overall - a.overall);
  }, [players, editingClub.id, isNewClub]);

  const applyStrengthToPlayer = (
    prev: Player,
    rawOvr: number,
    rawPot: number,
    forcedTier?: PlayerStarTier,
    nextPos?: PositionCode
  ): Player => {
    const ovr = Math.max(40, Math.min(99, Math.round(rawOvr || 40)));
    const pot = Math.max(ovr, Math.min(99, Math.round(rawPot || ovr)));
    const pos = nextPos || prev.primaryPosition;
    const starTier: PlayerStarTier =
      forcedTier !== undefined
        ? forcedTier
        : ovr >= 91
        ? 'red'
        : ovr >= 83
        ? 'gold'
        : prev.age <= 23 && pot >= 82
        ? 'silver'
        : 'none';
    const marketValue = computeRealisticMarketValueBRL({
      overall: ovr,
      potential: pot,
      age: prev.age,
      primaryPosition: pos,
      starTier,
      clubId: prev.clubId,
    });
    const weeklySalary = computeWeeklySalaryBRL(marketValue, ovr, starTier);
    return {
      ...prev,
      primaryPosition: pos,
      overall: ovr,
      potential: pot,
      starTier,
      marketValue,
      weeklySalary,
      attributes: autoSyncAttributes ? computeSyncedAttributes(ovr, pos) : prev.attributes,
    };
  };

  const handleCreatePlayerForClub = (clubId: string) => {
    const template = buildEmptyPlayerTemplate(clubId);
    template.shirtNumber = getNextAvailableShirtNumber(
      players.filter((p) => p.clubId === clubId),
      template.primaryPosition
    );
    setPlayerClubFilter(clubId);
    setEditingPlayer(template);
    setAutoSyncAttributes(true);
    setIsNewPlayer(true);
    setTab('players');
    setNotice(`Criando novo jogador para ${clubsMap.get(clubId)?.name || 'o clube selecionado'}.`);
  };

  const filteredClubs = useMemo(() => {
    const q = deferredClubSearch.trim().toLowerCase();
    return clubs
      .filter((c) => {
        if (clubCountryFilter !== 'ALL' && c.countryId !== clubCountryFilter) return false;
        if (q) {
          return (
            c.name.toLowerCase().includes(q) ||
            c.shortName.toLowerCase().includes(q) ||
            c.city.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.reputation - a.reputation)
      .slice(0, 180);
  }, [clubs, clubCountryFilter, deferredClubSearch]);

  const filteredPlayers = useMemo(() => {
    const q = deferredPlayerSearch.trim().toLowerCase();
    return players
      .filter((p) => {
        if (playerClubFilter === 'FREE' && p.clubId !== null) return false;
        if (playerClubFilter !== 'ALL' && playerClubFilter !== 'FREE' && p.clubId !== playerClubFilter) {
          return false;
        }
        if (playerPosFilter !== 'ALL' && p.primaryPosition !== playerPosFilter) return false;
        if (q) {
          const cname = p.clubId ? clubsMap.get(p.clubId)?.name.toLowerCase() || '' : 'livre';
          return p.name.toLowerCase().includes(q) || cname.includes(q);
        }
        return true;
      })
      .sort((a, b) => b.overall - a.overall)
      .slice(0, 180);
  }, [players, playerClubFilter, playerPosFilter, deferredPlayerSearch, clubsMap]);

  const shirtNumberConflict = useMemo(() => {
    if (!editingPlayer.clubId || !editingPlayer.shirtNumber) return null;
    return (
      players.find(
        (p) =>
          p.clubId === editingPlayer.clubId &&
          p.id !== editingPlayer.id &&
          p.shirtNumber === editingPlayer.shirtNumber
      ) || null
    );
  }, [editingPlayer.clubId, editingPlayer.id, editingPlayer.shirtNumber, players]);

  const handleSaveClub = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingClub.name.trim().length < 2) {
      setNotice('Informe um nome válido para o clube.');
      return;
    }
    const cleaned: Club = {
      ...editingClub,
      name: editingClub.name.trim(),
      shortName: (editingClub.shortName.trim() || editingClub.name.slice(0, 3)).toUpperCase().slice(0, 3),
      kits: {
        ...editingClub.kits,
        home: {
          ...editingClub.kits.home,
          primaryColor: editingClub.crest.primaryColor,
          secondaryColor: editingClub.crest.secondaryColor,
        },
      },
    };
    upsertCustomClub(cleaned, isNewClub);
    onSaveClubInCareer?.(cleaned, isNewClub);
    setIsNewClub(false);
    setEditingClub(cleaned);
    setClubPanelMode('detail');
    onDatabaseChanged();
    setNotice(
      inCareerMode
        ? `Clube "${cleaned.name}" atualizado nesta carreira e na base!`
        : `Clube "${cleaned.name}" salvo na base de entrada!`
    );
  };

  const handleSavePlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPlayer.name.trim().length < 2) {
      setNotice('Informe o nome do jogador.');
      return;
    }
    const ovr = Math.max(40, Math.min(99, editingPlayer.overall));
    const pot = Math.max(ovr, Math.min(99, editingPlayer.potential));
    const rawShirt = Math.max(1, Math.min(99, Math.round(editingPlayer.shirtNumber ?? 10)));
    const resolvedShirt =
      editingPlayer.clubId && shirtNumberConflict
        ? getNextAvailableShirtNumber(
            players.filter((p) => p.clubId === editingPlayer.clubId && p.id !== editingPlayer.id),
            editingPlayer.primaryPosition
          )
        : rawShirt;

    const computedAttributes = autoSyncAttributes
      ? computeSyncedAttributes(ovr, editingPlayer.primaryPosition)
      : editingPlayer.attributes;

    const starTier =
      editingPlayer.starTier ||
      resolveInitialStarTier({
        id: editingPlayer.id,
        name: editingPlayer.name.trim(),
        age: editingPlayer.age,
        overall: ovr,
        potential: pot,
      });

    const cleaned: Player = {
      ...editingPlayer,
      name: editingPlayer.name.trim(),
      overall: ovr,
      potential: pot,
      shirtNumber: resolvedShirt,
      starTier,
      evolutionXp: editingPlayer.evolutionXp ?? 0,
      attributes: computedAttributes,
    };
    upsertCustomPlayer(cleaned, isNewPlayer);
    onSavePlayerInCareer?.(cleaned, isNewPlayer);
    setIsNewPlayer(false);
    setEditingPlayer(cleaned);
    onDatabaseChanged();
    const clubLabel = cleaned.clubId ? clubsMap.get(cleaned.clubId)?.shortName || '' : 'Livre';
    setNotice(
      inCareerMode
        ? `Jogador "${cleaned.name}" (#${resolvedShirt}${clubLabel ? ` · ${clubLabel}` : ''}) adicionado/atualizado na carreira!`
        : `Jogador "${cleaned.name}" (#${resolvedShirt}${clubLabel ? ` · ${clubLabel}` : ''}) salvo na base!`
    );
  };

  const handleDeleteCustomPlayer = () => {
    if (isNewPlayer || !editingPlayer.id.startsWith('custom_db_player_')) return;
    deleteCustomPlayer(editingPlayer.id);
    onDeleteCustomPlayerInCareer?.(editingPlayer.id);
    onDatabaseChanged();
    const fallback = players.find((p) => p.id !== editingPlayer.id) || buildEmptyPlayerTemplate(clubs[0]?.id || null);
    setEditingPlayer({ ...fallback });
    setIsNewPlayer(false);
    setNotice('Jogador personalizado removido.');
  };

  const handleDeleteCustomClub = () => {
    if (isNewClub || !editingClub.id.startsWith('custom_db_club_')) return;
    deleteCustomClub(editingClub.id);
    onDatabaseChanged();
    const fallback = clubs.find((c) => c.id !== editingClub.id) || buildEmptyClubTemplate();
    setEditingClub({ ...fallback });
    setIsNewClub(false);
    setNotice('Clube personalizado removido.');
  };

  const handleResetAll = () => {
    resetCustomDatabase();
    setConfirmReset(false);
    onDatabaseChanged();
    setNotice('Base restaurada para os elencos e clubes originais de 2027.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5">
      <div className="ps2-panel club-workspace-bg w-full max-w-6xl rounded-sm text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[93vh]">
        {/* Header */}
        <div className="ps2-header-bar flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="rounded-sm club-btn-soft club-border-accent border p-2 club-text-accent">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black uppercase italic text-white">
                {inCareerMode
                  ? 'Editor da Carreira · Criar Jogadores e Clubes'
                  : 'Editor de Base · Clubes, Elencos e Ligas'}
              </h2>
              <p className="text-xs text-slate-300">
                {inCareerMode
                  ? 'Crie jogadores novos com camisa, atributos e posição e coloque em qualquer clube do mundo imediatamente.'
                  : `Edite clubes, finanças, escudos e crie ou altere atletas antes de iniciar sua carreira (${customDbStats.clubsModified} clubes e ${customDbStats.playersModified} jogadores customizados).`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!inCareerMode && (confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="rounded-sm bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
                >
                  Confirmar Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="ps2-panel-dark rounded-sm px-2.5 py-1.5 text-xs text-slate-300 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="ps2-panel-dark inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar Base Original
              </button>
            ))}
            <button
              type="button"
              onClick={onClose}
              className="ps2-panel-dark rounded-sm p-2 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Subtabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 club-card-header px-5 py-2.5">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setTab('clubs');
                setNotice(null);
              }}
              className={`inline-flex items-center gap-2 rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                tab === 'clubs'
                  ? 'ps2-action-primary text-white'
                  : 'ps2-panel-dark text-slate-300 hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Clubes ({clubs.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('players');
                setNotice(null);
              }}
              className={`inline-flex items-center gap-2 rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                tab === 'players'
                  ? 'ps2-action-primary text-white'
                  : 'ps2-panel-dark text-slate-300 hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Jogadores ({players.length})
            </button>
          </div>

          {notice && (
            <span className="rounded-sm border border-emerald-500/40 bg-emerald-950/50 px-3 py-1.5 text-xs font-semibold text-emerald-300">
              {notice}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 club-workspace-bg">
          {tab === 'clubs' ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left list */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={clubSearch}
                      onChange={(e) => setClubSearch(e.target.value)}
                      placeholder="Buscar clube..."
                      className="w-full rounded-lg border border-slate-800 club-card py-2 pl-8 pr-3 text-xs text-white club-focus focus:outline-none"
                    />
                  </div>
                  <select
                    value={clubCountryFilter}
                    onChange={(e) => setClubCountryFilter(e.target.value)}
                    className="rounded-lg border border-slate-800 club-card px-2.5 py-2 text-xs text-white"
                  >
                    <option value="ALL">Todos Países</option>
                    {COUNTRIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingClub(buildEmptyClubTemplate());
                    setIsNewClub(true);
                    setClubPanelMode('edit');
                    setNotice(null);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border club-btn-soft py-2 text-xs font-bold cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Criar Novo Clube na Base
                </button>

                <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-800 rounded-xl border border-slate-800 club-card">
                  {filteredClubs.map((c) => {
                    const selected = !isNewClub && editingClub.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setEditingClub({ ...c });
                          setIsNewClub(false);
                          setClubPanelMode('detail');
                          setNotice(null);
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs cursor-pointer ${
                          selected ? 'club-bg-soft text-white' : 'hover:bg-slate-800/40 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ClubBadge crest={c.crest} shortName={c.shortName} clubId={c.id} size={24} />
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate">{c.name}</p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {c.city} · {DIVISIONS.find((d) => d.id === c.divisionId)?.shortName || 'Regional'}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono club-text-accent font-bold shrink-0">
                          Rep {c.reputation}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right club details OR club editor form */}
              {!isNewClub && clubPanelMode === 'detail' ? (
                <div className="lg:col-span-7 rounded-xl border border-slate-800 club-card p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <ClubBadge
                        crest={editingClub.crest}
                        shortName={editingClub.shortName || 'CLB'}
                        clubId={editingClub.id}
                        size={52}
                      />
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase club-text-accent">
                          Detalhes do Clube · {editingClub.shortName}
                        </span>
                        <h3 className="font-display text-xl font-bold text-white truncate">
                          {editingClub.name}
                        </h3>
                        <p className="text-xs text-slate-400 truncate">
                          {editingClub.city} · {COUNTRIES.find((c) => c.id === editingClub.countryId)?.name || ''} ·{' '}
                          {DIVISIONS.find((d) => d.id === editingClub.divisionId)?.name || 'Regional'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCreatePlayerForClub(editingClub.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg club-btn-primary px-3 py-2 text-xs font-bold cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        + Criar Meu Jogador neste Time
                      </button>
                      <button
                        type="button"
                        onClick={() => setClubPanelMode('edit')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Editar Clube
                      </button>
                    </div>
                  </div>

                  {/* Detail Subtabs */}
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
                    <button
                      type="button"
                      onClick={() => setClubDetailTab('info')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        clubDetailTab === 'info'
                          ? 'club-btn-primary'
                          : 'border border-slate-800 club-workspace-bg text-slate-300 hover:text-white'
                      }`}
                    >
                      <Building2 className="h-3.5 w-3.5" />
                      Informações
                    </button>
                    <button
                      type="button"
                      onClick={() => setClubDetailTab('squad')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        clubDetailTab === 'squad'
                          ? 'club-btn-primary'
                          : 'border border-slate-800 club-workspace-bg text-slate-300 hover:text-white'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      Elenco ({editingClubRoster.length})
                    </button>
                  </div>

                  {clubDetailTab === 'info' ? (
                    <div className="space-y-4 text-xs">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border border-slate-800 club-workspace-bg p-3">
                          <p className="text-[11px] text-slate-400">Estádio &amp; Capacidade</p>
                          <p className="font-bold text-white mt-0.5">{editingClub.stadiumName}</p>
                          <p className="font-mono club-text-accent mt-0.5 tabular-nums">
                            {editingClub.stadiumCapacity.toLocaleString('pt-BR')} lugares
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-800 club-workspace-bg p-3">
                          <p className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Coins className="h-3.5 w-3.5 text-emerald-400" />
                            Finanças do Clube
                          </p>
                          <p className="font-mono font-bold text-emerald-400 mt-0.5 tabular-nums">
                            Caixa: {formatCurrency(editingClub.budget)}
                          </p>
                          <p className="font-mono text-slate-300 mt-0.5 tabular-nums">
                            Folha/mês: {formatCurrency(editingClub.wageBudgetWeekly)}
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-800 club-workspace-bg p-3">
                          <p className="text-[11px] text-slate-400">Reputação &amp; Torcida</p>
                          <p className="font-mono font-bold text-amber-300 mt-0.5">
                            Reputação {editingClub.reputation}/99
                          </p>
                          <p className="text-slate-300 mt-0.5 tabular-nums">
                            Torcedores estimados: {(editingClub.fanCount || 0).toLocaleString('pt-BR')}
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-800 club-workspace-bg p-3">
                          <p className="text-[11px] text-slate-400">Resumo do Elenco</p>
                          <p className="font-bold text-white mt-0.5 tabular-nums">
                            {editingClubRoster.length} atletas cadastrados
                          </p>
                          <p className="font-mono club-text-accent mt-0.5 tabular-nums">
                            Média OVR:{' '}
                            {editingClubRoster.length > 0
                              ? Math.round(
                                  editingClubRoster.reduce((acc, p) => acc + p.overall, 0) /
                                    editingClubRoster.length
                                )
                              : '--'}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-800 club-workspace-bg p-3">
                        <p className="text-[11px] text-slate-400">Objetivo / Expectativa da Diretoria</p>
                        <p className="text-slate-200 font-medium mt-0.5">{editingClub.boardExpectation}</p>
                      </div>

                      <div className="rounded-lg border border-slate-800 club-workspace-bg p-3 space-y-2">
                        <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                          <Trophy className="h-3.5 w-3.5 text-amber-400" />
                          Títulos Registrados
                        </p>
                        {editingClub.realTitles.length + editingClub.simulatedTitles.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {[...editingClub.realTitles, ...editingClub.simulatedTitles].map((t, i) => (
                              <span
                                key={`${t.competition}-${i}`}
                                className="rounded border border-amber-500/30 bg-amber-950/30 px-2 py-0.5 text-[11px] font-medium text-amber-200"
                              >
                                {t.competition} ({t.count}x)
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-slate-500">Nenhum título registrado na galeria.</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[11px] text-slate-400">
                        Clique em qualquer jogador para editar sua força, posição ou detalhes.
                      </p>
                      <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-800 rounded-lg border border-slate-800 club-workspace-bg">
                        {editingClubRoster.length === 0 ? (
                          <div className="p-6 text-center text-xs text-slate-400">
                            Nenhum jogador encontrado neste elenco. Use &ldquo;+ Criar Meu Jogador neste Time&rdquo;.
                          </div>
                        ) : (
                          editingClubRoster.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setEditingPlayer({ ...p });
                                setPlayerClubFilter(editingClub.id);
                                setIsNewPlayer(false);
                                setTab('players');
                                setNotice(null);
                              }}
                              className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-slate-800/50 cursor-pointer"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-6 font-mono text-[11px] text-amber-300 font-bold shrink-0">
                                  #{p.shirtNumber ?? '-'}
                                </span>
                                <span className="w-9 font-mono font-bold club-text-accent shrink-0">
                                  {p.primaryPosition}
                                </span>
                                <PlayerStarBadge tier={p.starTier} size={12} />
                                <span className="font-semibold text-white truncate">{p.name}</span>
                              </div>
                              <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                                <span className="text-[11px] text-slate-400">{p.age}a</span>
                                <span className="text-[11px] text-emerald-400">{formatCurrency(p.marketValue)}</span>
                                <span className="font-bold text-white w-12 text-right">OVR {p.overall}</span>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
              <form
                onSubmit={handleSaveClub}
                className="lg:col-span-7 rounded-xl border border-slate-800 club-card p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <ClubBadge
                      crest={editingClub.crest}
                      shortName={editingClub.shortName || 'CLB'}
                      clubId={isNewClub ? undefined : editingClub.id}
                      size={44}
                    />
                    <div>
                      <span className="text-[11px] font-bold uppercase club-text-accent">
                        {isNewClub ? 'Criando Novo Clube' : 'Editando Clube'}
                      </span>
                      <h3 className="font-display text-xl font-bold text-white">{editingClub.name}</h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!isNewClub && (
                      <button
                        type="button"
                        onClick={() => setClubPanelMode('detail')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Detalhes
                      </button>
                    )}
                    {!isNewClub && editingClub.id.startsWith('custom_db_club_') && !inCareerMode && (
                      <button
                        type="button"
                        onClick={handleDeleteCustomClub}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs font-bold text-red-300 hover:bg-red-950/60 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Excluir
                      </button>
                    )}
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg club-btn-primary px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Salvar Clube
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-400 mb-1">Nome do Clube</label>
                    <input
                      type="text"
                      value={editingClub.name}
                      onChange={(e) => setEditingClub({ ...editingClub, name: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Sigla (3)</label>
                    <input
                      type="text"
                      maxLength={3}
                      value={editingClub.shortName}
                      onChange={(e) => setEditingClub({ ...editingClub, shortName: e.target.value.toUpperCase() })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 font-mono uppercase text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">País</label>
                    <select
                      value={editingClub.countryId}
                      onChange={(e) => {
                        const cid = e.target.value;
                        const firstDiv = DIVISIONS.find((d) => d.countryId === cid)?.id || 'reserve_pool';
                        setEditingClub({ ...editingClub, countryId: cid, divisionId: firstDiv });
                      }}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-white"
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Divisão</label>
                    <select
                      value={editingClub.divisionId}
                      onChange={(e) => setEditingClub({ ...editingClub, divisionId: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-white"
                    >
                      {DIVISIONS.filter((d) => d.countryId === editingClub.countryId).map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                      <option value="reserve_pool">Regional / Acesso</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Cidade</label>
                    <input
                      type="text"
                      value={editingClub.city}
                      onChange={(e) => setEditingClub({ ...editingClub, city: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-400 mb-1">Estádio</label>
                    <input
                      type="text"
                      value={editingClub.stadiumName}
                      onChange={(e) => setEditingClub({ ...editingClub, stadiumName: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Capacidade</label>
                    <input
                      type="number"
                      min={1000}
                      max={120000}
                      step={500}
                      value={editingClub.stadiumCapacity}
                      onChange={(e) => setEditingClub({ ...editingClub, stadiumCapacity: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 font-mono text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Reputação (30–99)</label>
                    <input
                      type="number"
                      min={30}
                      max={99}
                      value={editingClub.reputation}
                      onChange={(e) =>
                        setEditingClub({
                          ...editingClub,
                          reputation: Math.max(30, Math.min(99, Number(e.target.value))),
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 font-mono text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-400 mb-1">
                      Orçamento ({formatCurrency(editingClub.budget)})
                    </label>
                    <input
                      type="number"
                      min={100000}
                      step={500000}
                      value={editingClub.budget}
                      onChange={(e) => setEditingClub({ ...editingClub, budget: Math.max(0, Number(e.target.value)) })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 font-mono text-emerald-400"
                    />
                  </div>
                </div>

                {/* Crest Colors & Shape */}
                <div className="border-t border-slate-800 pt-3 grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                  <div>
                    <label className="block text-slate-400 mb-1">Escudo</label>
                    <select
                      value={editingClub.crest.shape}
                      onChange={(e) =>
                        setEditingClub({
                          ...editingClub,
                          crest: { ...editingClub.crest, shape: e.target.value as CrestShape, customImageUrl: undefined },
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-2 py-1.5 text-white"
                    >
                      <option value="shield">Escudo</option>
                      <option value="classic">Clássico</option>
                      <option value="circle">Circular</option>
                      <option value="diamond">Losango</option>
                      <option value="banner">Flâmula</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Padrão</label>
                    <select
                      value={editingClub.crest.pattern}
                      onChange={(e) =>
                        setEditingClub({
                          ...editingClub,
                          crest: { ...editingClub.crest, pattern: e.target.value as CrestPattern, customImageUrl: undefined },
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-2 py-1.5 text-white"
                    >
                      <option value="vertical">Vertical</option>
                      <option value="horizontal">Horizontal</option>
                      <option value="solid">Liso</option>
                      <option value="halves">Meio a Meio</option>
                      <option value="diagonal">Diagonal</option>
                      <option value="tricolor_vertical">Tricolor V</option>
                    </select>
                  </div>
                  <label className="flex items-center justify-between rounded-lg border border-slate-700 club-workspace-bg px-2.5 py-1.5">
                    <span className="text-slate-400">Cor 1</span>
                    <input
                      type="color"
                      value={editingClub.crest.primaryColor}
                      onChange={(e) =>
                        setEditingClub({
                          ...editingClub,
                          crest: { ...editingClub.crest, primaryColor: e.target.value },
                        })
                      }
                      className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-lg border border-slate-700 club-workspace-bg px-2.5 py-1.5">
                    <span className="text-slate-400">Cor 2</span>
                    <input
                      type="color"
                      value={editingClub.crest.secondaryColor}
                      onChange={(e) =>
                        setEditingClub({
                          ...editingClub,
                          crest: { ...editingClub.crest, secondaryColor: e.target.value },
                        })
                      }
                      className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-lg border border-slate-700 club-workspace-bg px-2.5 py-1.5">
                    <span className="text-slate-400">Borda</span>
                    <input
                      type="color"
                      value={editingClub.crest.accentColor}
                      onChange={(e) =>
                        setEditingClub({
                          ...editingClub,
                          crest: { ...editingClub.crest, accentColor: e.target.value },
                        })
                      }
                      className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                </div>
              </form>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left player list */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={playerSearch}
                      onChange={(e) => setPlayerSearch(e.target.value)}
                      placeholder="Buscar jogador ou clube..."
                      className="w-full rounded-lg border border-slate-800 club-card py-2 pl-8 pr-3 text-xs text-white club-focus focus:outline-none"
                    />
                  </div>
                  <select
                    value={playerPosFilter}
                    onChange={(e) => setPlayerPosFilter(e.target.value)}
                    className="rounded-lg border border-slate-800 club-card px-2.5 py-2 text-xs text-white"
                  >
                    <option value="ALL">Posição</option>
                    {POSITIONS.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>

                <select
                  value={playerClubFilter}
                  onChange={(e) => setPlayerClubFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 club-card px-3 py-2 text-xs text-white"
                >
                  <option value="ALL">Todos os Clubes ({clubs.length})</option>
                  <option value="FREE">Livres no Mercado</option>
                  {sortedClubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.shortName})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    const targetClub =
                      playerClubFilter !== 'ALL' && playerClubFilter !== 'FREE'
                        ? playerClubFilter
                        : clubs[0]?.id || null;
                    const template = buildEmptyPlayerTemplate(targetClub);
                    if (targetClub) {
                      template.shirtNumber = getNextAvailableShirtNumber(
                        players.filter((p) => p.clubId === targetClub),
                        template.primaryPosition
                      );
                    }
                    setEditingPlayer(template);
                    setAutoSyncAttributes(true);
                    setIsNewPlayer(true);
                    setNotice(null);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border club-btn-soft py-2 text-xs font-bold cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Criar Novo Jogador na Base
                </button>

                <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-800 rounded-xl border border-slate-800 club-card">
                  {filteredPlayers.map((p) => {
                    const selected = !isNewPlayer && editingPlayer.id === p.id;
                    const cl = p.clubId ? clubsMap.get(p.clubId) : null;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setEditingPlayer({ ...p });
                          setIsNewPlayer(false);
                          setNotice(null);
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs cursor-pointer ${
                          selected ? 'club-bg-soft text-white' : 'hover:bg-slate-800/40 text-slate-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono club-text-accent shrink-0">{p.primaryPosition}</span>
                            <PlayerStarBadge tier={p.starTier} size={12} />
                            <p className="font-bold text-white truncate">{p.name}</p>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">
                            {cl?.name || 'Livre no Mercado'} · {p.age} anos
                          </p>
                        </div>
                        <span className="font-mono font-bold text-white shrink-0">OVR {p.overall}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right player editor form */}
              <form
                onSubmit={handleSavePlayer}
                className="lg:col-span-7 rounded-xl border border-slate-800 club-card p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase club-text-accent">
                      {isNewPlayer ? 'Criando Novo Jogador' : 'Editando Jogador'}
                    </span>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-xl font-bold text-white">
                        #{editingPlayer.shirtNumber ?? '-'} · {editingPlayer.name}
                      </h3>
                      <PlayerStarBadge tier={editingPlayer.starTier} size={15} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!isNewPlayer && editingPlayer.id.startsWith('custom_db_player_') && (
                      <button
                        type="button"
                        onClick={handleDeleteCustomPlayer}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs font-bold text-red-300 hover:bg-red-950/60 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Excluir
                      </button>
                    )}
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg club-btn-primary px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Salvar Jogador
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-400 mb-1">Nome Completo</label>
                    <input
                      type="text"
                      value={editingPlayer.name}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, name: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400">Camisa (1–99)</label>
                      {editingPlayer.clubId && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPlayer({
                              ...editingPlayer,
                              shirtNumber: getNextAvailableShirtNumber(
                                players.filter(
                                  (p) => p.clubId === editingPlayer.clubId && p.id !== editingPlayer.id
                                ),
                                editingPlayer.primaryPosition
                              ),
                            })
                          }
                          className="text-[10px] font-semibold club-text-accent hover:underline cursor-pointer"
                        >
                          Auto Nº Livre
                        </button>
                      )}
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={editingPlayer.shirtNumber ?? 10}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, shirtNumber: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 font-mono text-amber-300"
                    />
                    {shirtNumberConflict && (
                      <p className="mt-1 text-[10px] text-amber-300">
                        Em uso por {shirtNumberConflict.name} (será ajustado ao salvar).
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-slate-400 mb-1.5">Posição Principal</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {POSITIONS.map((pos) => {
                        const active = editingPlayer.primaryPosition === pos;
                        return (
                          <button
                            key={pos}
                            type="button"
                            onClick={() =>
                              setEditingPlayer((prev) =>
                                applyStrengthToPlayer(
                                  prev,
                                  prev.overall,
                                  prev.potential,
                                  prev.starTier || 'none',
                                  pos
                                )
                              )
                            }
                            className={`rounded-lg border px-2 py-1.5 text-center transition-colors cursor-pointer ${
                              active
                                ? 'club-btn-primary club-border-accent'
                                : 'border-slate-700 club-workspace-bg text-slate-300 hover:border-slate-500 hover:text-white'
                            }`}
                          >
                            <span className="block font-mono font-bold text-xs">{pos}</span>
                            <span className="block text-[10px] opacity-80 truncate">
                              {POSITION_LABELS[pos]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sm:col-span-3 rounded-lg border border-slate-800 club-workspace-bg p-3 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">
                        Nível de Força (Fraquinho até Máximo)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {STRENGTH_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() =>
                              setEditingPlayer((prev) =>
                                applyStrengthToPlayer(prev, preset.ovr, preset.pot, preset.starTier)
                              )
                            }
                            className={`rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${preset.btnClass}`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-slate-400">Força (OVR 40–99)</label>
                          <input
                            type="number"
                            min={40}
                            max={99}
                            value={editingPlayer.overall}
                            onChange={(e) =>
                              setEditingPlayer((prev) =>
                                applyStrengthToPlayer(
                                  prev,
                                  Number(e.target.value),
                                  Math.max(prev.potential, Number(e.target.value))
                                )
                              )
                            }
                            className="w-16 rounded border border-slate-700 club-card px-2 py-1 text-center font-mono font-bold text-white"
                          />
                        </div>
                        <input
                          type="range"
                          min={40}
                          max={99}
                          value={editingPlayer.overall}
                          onChange={(e) =>
                            setEditingPlayer((prev) =>
                              applyStrengthToPlayer(
                                prev,
                                Number(e.target.value),
                                Math.max(prev.potential, Number(e.target.value))
                              )
                            )
                          }
                          className="w-full club-range cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-slate-400">Potencial (POT 40–99)</label>
                          <input
                            type="number"
                            min={40}
                            max={99}
                            value={editingPlayer.potential}
                            onChange={(e) =>
                              setEditingPlayer((prev) =>
                                applyStrengthToPlayer(
                                  prev,
                                  prev.overall,
                                  Number(e.target.value),
                                  prev.starTier
                                )
                              )
                            }
                            className="w-16 rounded border border-slate-700 club-card px-2 py-1 text-center font-mono font-bold club-text-accent"
                          />
                        </div>
                        <input
                          type="range"
                          min={40}
                          max={99}
                          value={editingPlayer.potential}
                          onChange={(e) =>
                            setEditingPlayer((prev) =>
                              applyStrengthToPlayer(
                                prev,
                                prev.overall,
                                Number(e.target.value),
                                prev.starTier
                              )
                            )
                          }
                          className="w-full club-range cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Idade</label>
                    <input
                      type="number"
                      min={15}
                      max={45}
                      value={editingPlayer.age}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, age: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 font-mono text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Nacionalidade</label>
                    <select
                      value={editingPlayer.nationality}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, nationality: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-white"
                    >
                      {NATIONALITIES.map((nat) => (
                        <option key={nat} value={nat}>
                          {nat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Pé Dominante</label>
                    <select
                      value={editingPlayer.preferredFoot}
                      onChange={(e) =>
                        setEditingPlayer({
                          ...editingPlayer,
                          preferredFoot: e.target.value as Player['preferredFoot'],
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-white"
                    >
                      <option value="Direito">Direito</option>
                      <option value="Esquerdo">Esquerdo</option>
                      <option value="Ambidestro">Ambidestro</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-slate-400 mb-1">Clube Atual (qualquer clube do mundo)</label>
                    <select
                      value={editingPlayer.clubId || ''}
                      onChange={(e) => {
                        const nextClubId = e.target.value || null;
                        let nextShirt = editingPlayer.shirtNumber ?? 10;
                        if (nextClubId) {
                          const conflict = players.some(
                            (p) => p.clubId === nextClubId && p.id !== editingPlayer.id && p.shirtNumber === nextShirt
                          );
                          if (conflict || isNewPlayer) {
                            nextShirt = getNextAvailableShirtNumber(
                              players.filter((p) => p.clubId === nextClubId && p.id !== editingPlayer.id),
                              editingPlayer.primaryPosition
                            );
                          }
                        }
                        setEditingPlayer({
                          ...editingPlayer,
                          clubId: nextClubId,
                          shirtNumber: nextShirt,
                        });
                      }}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-white"
                    >
                      <option value="">Sem Clube (Livre no Mercado)</option>
                      {sortedClubs.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.shortName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Nível de Estrela</label>
                    <select
                      value={editingPlayer.starTier || 'none'}
                      onChange={(e) => {
                        const nextTier = e.target.value as PlayerStarTier;
                        const nextVal = computeRealisticMarketValueBRL({
                          overall: editingPlayer.overall,
                          potential: editingPlayer.potential,
                          age: editingPlayer.age,
                          primaryPosition: editingPlayer.primaryPosition,
                          starTier: nextTier,
                          clubId: editingPlayer.clubId,
                        });
                        setEditingPlayer({
                          ...editingPlayer,
                          starTier: nextTier,
                          marketValue: nextVal,
                          weeklySalary: computeWeeklySalaryBRL(nextVal, editingPlayer.overall, nextTier),
                        });
                      }}
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 text-white"
                    >
                      <option value="none">Sem Estrela (Comum)</option>
                      <option value="silver">Estrela Prata (Promessa)</option>
                      <option value="gold">Estrela Amarela (Craque / Ídolo)</option>
                      <option value="red">Estrela Vermelha (Lenda Máxima)</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400">
                        Valor ({formatCurrency(editingPlayer.marketValue, 'R$')})
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const tier = editingPlayer.starTier || 'none';
                          const nextVal = computeRealisticMarketValueBRL({
                            overall: editingPlayer.overall,
                            potential: editingPlayer.potential,
                            age: editingPlayer.age,
                            primaryPosition: editingPlayer.primaryPosition,
                            starTier: tier,
                            clubId: editingPlayer.clubId,
                          });
                          setEditingPlayer({
                            ...editingPlayer,
                            marketValue: nextVal,
                            weeklySalary: computeWeeklySalaryBRL(nextVal, editingPlayer.overall, tier),
                          });
                        }}
                        className="text-[10px] font-semibold club-text-accent hover:underline cursor-pointer"
                      >
                        Calc. R$ Real
                      </button>
                    </div>
                    <input
                      type="number"
                      min={20000}
                      step={100000}
                      value={editingPlayer.marketValue}
                      onChange={(e) =>
                        setEditingPlayer({ ...editingPlayer, marketValue: Math.max(0, Number(e.target.value)) })
                      }
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 font-mono text-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Salário Semanal (R$)</label>
                    <input
                      type="number"
                      min={1000}
                      step={1000}
                      value={editingPlayer.weeklySalary}
                      onChange={(e) =>
                        setEditingPlayer({ ...editingPlayer, weeklySalary: Math.max(1000, Number(e.target.value)) })
                      }
                      className="w-full rounded-lg border border-slate-700 club-workspace-bg px-3 py-2 font-mono text-white"
                    />
                  </div>
                </div>

                {/* Detailed Attributes Toggle */}
                <div className="border-t border-slate-800 pt-3 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-300">Atributos Técnicos &amp; Físicos</span>
                    <label className="inline-flex items-center gap-2 text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoSyncAttributes}
                        onChange={(e) => setAutoSyncAttributes(e.target.checked)}
                        className="club-range"
                      />
                      Ajustar atributos automaticamente pelo OVR
                    </label>
                  </div>

                  {!autoSyncAttributes && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          ['Passe', 'technical', 'passing', editingPlayer.attributes.technical.passing],
                          ['Finalização', 'technical', 'finishing', editingPlayer.attributes.technical.finishing],
                          ['Drible', 'technical', 'dribbling', editingPlayer.attributes.technical.dribbling],
                          ['Marcação', 'technical', 'marking', editingPlayer.attributes.technical.marking],
                          ['Cruzamento', 'technical', 'crossing', editingPlayer.attributes.technical.crossing],
                          ['Goleiro', 'technical', 'goalkeeping', editingPlayer.attributes.technical.goalkeeping],
                          ['Velocidade', 'physical', 'pace', editingPlayer.attributes.physical.pace],
                          ['Resistência', 'physical', 'stamina', editingPlayer.attributes.physical.stamina],
                        ] as const
                      ).map(([label, group, key, val]) => (
                        <div key={key} className="rounded-lg border border-slate-800 club-workspace-bg px-2.5 py-1.5">
                          <label className="block text-[10px] text-slate-400 mb-0.5">{label}</label>
                          <input
                            type="number"
                            min={10}
                            max={99}
                            value={val}
                            onChange={(e) => {
                              const n = Math.max(10, Math.min(99, Number(e.target.value)));
                              if (group === 'technical') {
                                setEditingPlayer({
                                  ...editingPlayer,
                                  attributes: {
                                    ...editingPlayer.attributes,
                                    technical: {
                                      ...editingPlayer.attributes.technical,
                                      [key]: n,
                                    },
                                  },
                                });
                              } else {
                                setEditingPlayer({
                                  ...editingPlayer,
                                  attributes: {
                                    ...editingPlayer.attributes,
                                    physical: {
                                      ...editingPlayer.attributes.physical,
                                      [key]: n,
                                    },
                                  },
                                });
                              }
                            }}
                            className="w-full bg-transparent font-mono font-bold text-white focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
