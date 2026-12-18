import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Calendar,
  ChevronDown,
  ChevronRight,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { Club, Player, SeasonState } from '../types/game';
import { COUNTRIES, DIVISIONS } from '../data/countriesAndLeagues';
import { formatCurrency, formatDateBR } from '../utils/formatters';
import { getClubTheme } from '../utils/clubTheme';
import { resolveClubManager } from '../data/realYouthAndManagers2026';
import { evaluateLoanRequest } from '../utils/transferEngine';
import { ClubBadge } from './ClubBadge';
import { TrophyArt } from './TrophyArt';
import { buildClubTrophyGallery } from '../utils/trophyHelpers';
import { TransferNegotiationModal } from './TransferNegotiationModal';
import { PlayerStarBadge } from './PlayerStarBadge';
import { PlayerDetailsModal } from './PlayerDetailsModal';

interface ClubsDirectoryModalProps {
  clubs: Club[];
  players: Player[];
  seasonState: SeasonState;
  userClub: Club | null;
  userCoachName: string;
  currencySymbol: string;
  onBuyPlayer: (player: Player, fee: number, weeklySalary: number) => void;
  onLoanPlayer: (player: Player, fee: number) => void;
  onOpenMarket: () => void;
  onOpenClubHistory?: (clubId: string) => void;
  onClose: () => void;
  onRejectedBid?: (playerId: string, reason: string) => void;
}

type ClubRightMode = 'squad' | 'agenda' | 'stats';

function getFootInitial(foot: Player['preferredFoot']): string {
  if (foot === 'Esquerdo') return 'E';
  if (foot === 'Ambidestro') return 'A';
  return 'D';
}

function getPosLetter(pos: Player['primaryPosition']): string {
  if (pos === 'GOL') return 'G';
  if (pos === 'LD' || pos === 'LE') return 'L';
  if (pos === 'ZAG') return 'Z';
  if (pos === 'VOL' || pos === 'MC' || pos === 'MEI') return 'M';
  return 'A';
}

function getTopChars(p: Player): string {
  const traits: { label: string; score: number }[] = [
    { label: 'Pas', score: p.attributes.technical.passing },
    { label: 'Fin', score: p.attributes.technical.finishing },
    { label: 'Dri', score: p.attributes.technical.dribbling },
    { label: 'Mar', score: p.attributes.technical.marking },
    { label: 'Cru', score: p.attributes.technical.crossing },
    { label: 'Vel', score: p.attributes.physical.pace },
    { label: 'Res', score: p.attributes.physical.stamina },
  ];
  if (p.primaryPosition === 'GOL') {
    return 'DPe/Col';
  }
  traits.sort((a, b) => b.score - a.score);
  return `${traits[0].label}/${traits[1].label}`;
}

function getFlagTag(nationality: string): string {
  const n = nationality.toLowerCase();
  if (n.includes('brasil')) return 'BRA';
  if (n.includes('argentin')) return 'ARG';
  if (n.includes('urugu')) return 'URU';
  if (n.includes('paragu')) return 'PAR';
  if (n.includes('colômb') || n.includes('colomb')) return 'COL';
  if (n.includes('chile')) return 'CHI';
  if (n.includes('equad')) return 'EQU';
  if (n.includes('portug')) return 'POR';
  if (n.includes('espanh')) return 'ESP';
  if (n.includes('franç') || n.includes('franc')) return 'FRA';
  if (n.includes('aleman')) return 'ALE';
  if (n.includes('inglat')) return 'ING';
  if (n.includes('itál') || n.includes('ital')) return 'ITA';
  if (n.includes('rúss') || n.includes('russ')) return 'RUS';
  return nationality.slice(0, 3).toUpperCase();
}

export const ClubsDirectoryModal: React.FC<ClubsDirectoryModalProps> = ({
  clubs,
  players,
  seasonState,
  userClub,
  userCoachName,
  currencySymbol,
  onBuyPlayer,
  onLoanPlayer,
  onOpenMarket,
  onOpenClubHistory,
  onClose,
  onRejectedBid,
}) => {
  const initialClub = userClub || clubs.find((c) => c.divisionId !== 'reserve_pool') || clubs[0];
  const [selectedClubId, setSelectedClubId] = useState<string>(initialClub?.id || '');
  const [expandedCountries, setExpandedCountries] = useState<Record<string, boolean>>({
    [initialClub?.countryId || 'bra']: true,
  });
  const [expandedLeagues, setExpandedLeagues] = useState<Record<string, boolean>>({
    [initialClub?.divisionId || 'bra_a']: true,
  });
  const [treeSearch, setTreeSearch] = useState('');
  const deferredTreeSearch = useDeferredValue(treeSearch);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [rightMode, setRightMode] = useState<ClubRightMode>('squad');
  const [showTrophyGallery, setShowTrophyGallery] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [negotiationModalMode, setNegotiationModalMode] = useState<'buy' | 'offer' | null>(null);
  const [detailsPlayerId, setDetailsPlayerId] = useState<string | null>(null);

  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);
  const playersMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const playersByClubMap = useMemo(() => {
    const map = new Map<string, Player[]>();
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (!p.clubId) continue;
      let list = map.get(p.clubId);
      if (!list) {
        list = [];
        map.set(p.clubId, list);
      }
      list.push(p);
    }
    return map;
  }, [players]);

  const selectedClub = clubsMap.get(selectedClubId) || initialClub;
  const theme = useMemo(() => getClubTheme(selectedClub || userClub), [selectedClub, userClub]);

  const directoryTree = useMemo(() => {
    const q = deferredTreeSearch.trim().toLowerCase();
    const clubsByDiv = new Map<string, Club[]>();
    clubs.forEach((c) => {
      if (q && !c.name.toLowerCase().includes(q) && !c.shortName.toLowerCase().includes(q)) {
        return;
      }
      const list = clubsByDiv.get(c.divisionId) || [];
      list.push(c);
      clubsByDiv.set(c.divisionId, list);
    });

    return COUNTRIES.map((country) => {
      const countryDivs = DIVISIONS.filter((d) => d.countryId === country.id)
        .map((div) => ({
          division: div,
          clubs: (clubsByDiv.get(div.id) || []).sort((a, b) => b.reputation - a.reputation),
        }))
        .filter((entry) => entry.clubs.length > 0);

      const reserveClubs = (clubsByDiv.get('reserve_pool') || [])
        .filter((c) => c.countryId === country.id)
        .sort((a, b) => b.reputation - a.reputation);

      if (reserveClubs.length > 0) {
        countryDivs.push({
          division: {
            id: `${country.id}_regionais`,
            countryId: country.id,
            name: 'Regionais / Acesso',
            shortName: 'Regionais',
            tier: 9,
            maxTeams: reserveClubs.length,
            promotionSpots: 0,
            relegationSpots: 0,
            prizeChampion: 0,
            formatSummary: 'Clubes estaduais e regionais',
          },
          clubs: reserveClubs,
        });
      }

      return { country, divisions: countryDivs };
    }).filter((item) => item.divisions.length > 0);
  }, [clubs, deferredTreeSearch]);

  const clubSquad = useMemo(() => {
    if (!selectedClub) return [];
    const posOrder: Record<string, number> = {
      GOL: 0,
      LD: 1,
      LE: 1,
      ZAG: 2,
      VOL: 3,
      MC: 3,
      MEI: 3,
      PD: 4,
      PE: 4,
      ATA: 4,
    };
    const raw = playersByClubMap.get(selectedClub.id) || [];
    return [...raw].sort(
      (a, b) =>
        (posOrder[a.primaryPosition] ?? 9) - (posOrder[b.primaryPosition] ?? 9) ||
        b.overall - a.overall
    );
  }, [playersByClubMap, selectedClub]);

  const selectedPlayer = useMemo(() => {
    if (selectedPlayerId) {
      const found = clubSquad.find((p) => p.id === selectedPlayerId);
      if (found) return found;
    }
    return clubSquad[0] || null;
  }, [clubSquad, selectedPlayerId]);

  const squadTotalValue = useMemo(
    () => clubSquad.reduce((acc, p) => acc + p.marketValue, 0),
    [clubSquad]
  );

  const selectedClubMatches = useMemo(() => {
    if (!selectedClub || rightMode !== 'agenda') return [];
    return seasonState.fixtures
      .filter((f) => f.homeClubId === selectedClub.id || f.awayClubId === selectedClub.id)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 28);
  }, [seasonState.fixtures, selectedClub, rightMode]);

  const selectedClubCoach = useMemo(() => {
    if (!selectedClub) return null;
    return resolveClubManager(
      selectedClub,
      userClub
        ? {
            currentClubId: userClub.id,
            coach: {
              name: userCoachName,
              nationality: 'Brasil',
              reputationScore: 70,
              careerStats: { titles: 0 },
            },
          }
        : null,
      seasonState
    );
  }, [selectedClub, userClub, userCoachName, seasonState]);

  const selectedClubCountry = selectedClub
    ? COUNTRIES.find((c) => c.id === selectedClub.countryId)
    : null;
  const selectedClubDiv = selectedClub
    ? DIVISIONS.find((d) => d.id === selectedClub.divisionId)
    : null;

  const isOwnClub = Boolean(userClub && selectedClub && userClub.id === selectedClub.id);
  const transferListedSet = useMemo(
    () => new Set(seasonState.transferListedIds),
    [seasonState.transferListedIds]
  );

  const handleAction = (mode: 'loan' | 'buy' | 'offer') => {
    if (!selectedPlayer || !userClub || !selectedClub) return;
    if (isOwnClub) {
      setFeedback('Este jogador já pertence ao seu clube.');
      return;
    }
    if (mode === 'loan') {
      const loanRes = evaluateLoanRequest({
        player: selectedPlayer,
        buyingClub: userClub,
        sellingClub: selectedClub,
        allPlayers: players,
      });
      if (!loanRes.accepted) {
        setFeedback(loanRes.reason);
        return;
      }
      onLoanPlayer(selectedPlayer, loanRes.fee);
      setFeedback(
        `Empréstimo de ${selectedPlayer.name} concluído por ${formatCurrency(loanRes.fee, currencySymbol)}!`
      );
      return;
    }

    setFeedback(null);
    setNegotiationModalMode(mode === 'buy' ? 'buy' : 'offer');
  };

  const combinedTrophies = useMemo(() => {
    if (!selectedClub) return [];
    return buildClubTrophyGallery(selectedClub, seasonState);
  }, [selectedClub, seasonState]);

  const totalTrophiesCount = useMemo(
    () => combinedTrophies.reduce((acc, t) => acc + t.count, 0),
    [combinedTrophies]
  );

  const fanConfidence = selectedClub ? Math.min(100, Math.max(25, selectedClub.boardConfidence - 6)) : 70;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="relative w-full max-w-6xl border-2 border-white/20 club-workspace-bg text-white shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Overlaid "Galeria de Troféus - <Club>" modal */}
        {showTrophyGallery && selectedClub && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-4xl border-2 border-white/20 club-workspace-bg shadow-2xl overflow-hidden flex flex-col max-h-[84vh]">
              <div
                className="flex items-center justify-between px-3 py-2 border-b border-white/15 shrink-0"
                style={{ backgroundColor: theme.headerBarBg, color: theme.headerBarText }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ClubBadge
                    crest={selectedClub.crest}
                    shortName={selectedClub.shortName}
                    clubId={selectedClub.id}
                    size={22}
                  />
                  <span className="text-sm font-bold truncate">
                    Galeria de Troféus - {selectedClub.name} ({totalTrophiesCount} títulos)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTrophyGallery(false)}
                  className="h-6 w-11 flex items-center justify-center rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-300 text-xs font-bold text-[#0F172A] cursor-pointer shrink-0"
                >
                  X
                </button>
              </div>

              <div className="p-4 overflow-y-auto club-workspace-bg">
                {combinedTrophies.length === 0 ? (
                  <div className="h-48 bg-white border border-slate-300 p-4 flex flex-col items-center justify-center text-center text-slate-500">
                    <Trophy className="h-12 w-12 opacity-30 mb-2" />
                    <span className="text-xs font-semibold">
                      Este clube ainda não possui troféus registrados na galeria.
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {combinedTrophies.map((trophy, idx) => (
                      <div
                        key={`${trophy.title}_${idx}`}
                        className={`min-h-[12.5rem] bg-white border p-3 flex flex-col items-center justify-between text-center text-[#0F172A] rounded-sm ${
                          trophy.isSimulated
                            ? 'border-emerald-500 ring-1 ring-emerald-200'
                            : 'border-slate-300'
                        }`}
                      >
                        <span className="text-[11px] font-bold text-slate-900 line-clamp-2 min-h-[1.8rem] flex items-center">
                          {trophy.title}
                        </span>
                        <div className="my-1 flex items-center justify-center rounded-md bg-gradient-to-b from-slate-50 to-slate-200/75 px-4 py-2 border border-slate-200">
                          <TrophyArt
                            competitionName={trophy.title}
                            size={64}
                            isSim={trophy.isSimulated}
                          />
                        </div>
                        <div className="space-y-0.5">
                          <p className="font-mono text-lg font-extrabold text-slate-900 tabular-nums">
                            {trophy.count}x
                          </p>
                          {trophy.years.length > 0 && (
                            <p className="text-[10px] font-mono text-slate-600 line-clamp-1">
                              {trophy.years.slice(-6).join(', ')}
                            </p>
                          )}
                          <p
                            className={`text-[10px] font-semibold ${
                              trophy.isSimulated ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {trophy.hasMixed
                              ? `Histórico + ${trophy.simCount} no Save`
                              : trophy.isSimulated
                              ? 'Conquista no Save'
                              : 'Histórico Oficial'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal Top Title Bar */}
        <div
          className="flex items-center justify-between px-3 py-1.5 border-b border-black/40 text-xs font-bold"
          style={{ backgroundColor: theme.headerBarBg, color: theme.headerBarText }}
        >
          <span>Times &amp; Elencos Mundiais {seasonState.seasonYear || 2027}</span>
          <button
            type="button"
            onClick={onClose}
            className="h-6 w-10 flex items-center justify-center rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-300 text-xs font-bold text-[#0F172A] cursor-pointer"
            aria-label="Fechar janela de times"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Main 2-Column Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 overflow-y-auto lg:overflow-hidden">
          {/* LEFT COLUMN: Country -> League Tree + Selected Player Mini Inspector */}
          <div className="lg:col-span-4 flex flex-col gap-3 min-h-0">
            <div className="flex-1 min-h-[220px] border border-slate-600 bg-white text-[#0F172A] flex flex-col overflow-hidden">
              <div className="border-b border-slate-300 bg-[#F1F5F9] p-1.5">
                <input
                  type="text"
                  value={treeSearch}
                  onChange={(e) => setTreeSearch(e.target.value)}
                  placeholder="Filtrar clube na árvore..."
                  className="w-full rounded-sm border border-slate-400 bg-white px-2 py-1 text-xs text-[#0F172A] club-focus"
                />
              </div>
              <div className="flex-1 overflow-y-auto p-1.5 text-xs space-y-0.5">
                {directoryTree.map(({ country, divisions }) => {
                  const isCountryOpen = Boolean(treeSearch.trim()) || Boolean(expandedCountries[country.id]);
                  return (
                    <div key={country.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCountries((prev) => ({ ...prev, [country.id]: !isCountryOpen }))
                        }
                        className="w-full flex items-center gap-1 px-1 py-0.5 text-left font-semibold hover:bg-slate-100 cursor-pointer"
                      >
                        {isCountryOpen ? (
                          <ChevronDown className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                        )}
                        <span className="truncate">{country.name}</span>
                      </button>

                      {isCountryOpen && (
                        <div className="pl-4 space-y-0.5">
                          {divisions.map(({ division, clubs: divClubs }) => {
                            const isDivOpen =
                              Boolean(treeSearch.trim()) || Boolean(expandedLeagues[division.id]);
                            return (
                              <div key={division.id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedLeagues((prev) => ({ ...prev, [division.id]: !isDivOpen }))
                                  }
                                  className="w-full flex items-center gap-1 px-1 py-0.5 text-left text-[11px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
                                >
                                  {isDivOpen ? (
                                    <ChevronDown className="h-3 w-3 text-slate-500 shrink-0" />
                                  ) : (
                                    <ChevronRight className="h-3 w-3 text-slate-500 shrink-0" />
                                  )}
                                  <span className="truncate">
                                    {country.name} - {division.name}
                                  </span>
                                </button>

                                {isDivOpen && (
                                  <div className="pl-4 space-y-0.5">
                                    {divClubs.map((c) => {
                                      const active = c.id === selectedClub?.id;
                                      return (
                                        <button
                                          key={c.id}
                                          type="button"
                                          onClick={() => {
                                            setSelectedClubId(c.id);
                                            setSelectedPlayerId(null);
                                            setFeedback(null);
                                          }}
                                          style={
                                            active
                                              ? {
                                                  backgroundColor: theme.headerBarBg,
                                                  color: theme.headerBarText,
                                                }
                                              : undefined
                                          }
                                          className={`w-full flex items-center gap-1.5 px-1.5 py-0.5 text-left text-[11px] cursor-pointer ${
                                            active
                                              ? 'font-bold'
                                              : 'hover:bg-slate-100 text-slate-800'
                                          }`}
                                        >
                                          <ClubBadge
                                            crest={c.crest}
                                            shortName={c.shortName}
                                            clubId={c.id}
                                            size={14}
                                          />
                                          <span className="truncate">{c.name}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom-Left Selected Player Info Card (gal_2a782855.png) */}
            <div className="border border-slate-400 bg-slate-100 text-[#0F172A] p-2.5 text-xs space-y-2 shrink-0">
              {selectedPlayer ? (
                <>
                  <div className="flex items-center justify-between gap-2 border-b border-slate-400 pb-1.5">
                    <span className="inline-flex items-center gap-1 font-bold min-w-0">
                      <span className="font-mono text-[10px] mr-0.5 px-1 bg-slate-200 border border-slate-400 shrink-0">
                        {getFlagTag(selectedPlayer.nationality)}
                      </span>
                      <PlayerStarBadge tier={selectedPlayer.starTier} size={12} />
                      <span className="truncate">{selectedPlayer.name}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900">
                      #{selectedPlayer.shirtNumber ?? '-'}
                    </span>
                  </div>
                  <div className="border border-slate-400 bg-white p-2 space-y-1">
                    <div className="flex justify-between">
                      <span className="font-semibold">
                        Força: <strong className="font-mono">{selectedPlayer.overall}</strong>
                      </span>
                      <span>
                        Idade: <strong className="font-mono">{selectedPlayer.age}</strong>
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        Jogos:{' '}
                        <strong className="font-mono">
                          {seasonState.playerStats[selectedPlayer.id]?.matches || 0}
                        </strong>
                      </span>
                      <span>
                        Gols:{' '}
                        <strong className="font-mono">
                          {seasonState.playerStats[selectedPlayer.id]?.goals || 0}
                        </strong>
                      </span>
                    </div>
                    <p>
                      Passe:{' '}
                      <strong className="font-mono">
                        {formatCurrency(selectedPlayer.marketValue, currencySymbol)}
                      </strong>
                    </p>
                    <p>
                      Salário:{' '}
                      <strong className="font-mono">
                        {formatCurrency(selectedPlayer.weeklySalary, currencySymbol)}
                      </strong>
                    </p>
                    <p className="font-semibold text-slate-800 pt-0.5">
                      {getTopChars(selectedPlayer)} · {selectedPlayer.primaryPosition}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-slate-600 text-center py-4">Selecione um atleta</p>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Club Header + Confidence + 5 Icon Buttons + Squad Table + Action Footer */}
          <div className="lg:col-span-8 flex flex-col gap-2.5 min-h-0">
            {selectedClub && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 shrink-0">
                {/* Club Header Banner */}
                <div className="md:col-span-7 border border-white/15 club-card p-3 flex items-center gap-3">
                  <ClubBadge
                    crest={selectedClub.crest}
                    shortName={selectedClub.shortName}
                    clubId={selectedClub.id}
                    size={54}
                  />
                  <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                    <p className="text-base font-bold text-white truncate">{selectedClub.name}</p>
                    <p className="font-semibold truncate" style={{ color: theme.uiAccent }}>
                      Téc: {selectedClubCoach ? `${selectedClubCoach.name} (${selectedClubCoach.nationality})` : '-'}
                    </p>
                    <p className="text-slate-300 truncate">
                      {selectedClubDiv?.shortName || 'Regional'} ·{' '}
                      {selectedClubCountry?.name || 'Brasil'}
                      {selectedClub.stateCode ? ` (${selectedClub.stateCode})` : ''}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <p className="text-amber-300 font-mono font-bold">
                        Valor do elenco: {formatCurrency(squadTotalValue, currencySymbol)}
                      </p>
                      {onOpenClubHistory && (
                        <button
                          type="button"
                          onClick={() => onOpenClubHistory(selectedClub.id)}
                          className="rounded-sm border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                        >
                          História Completa
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Confidence Meters + 5 Action Icons */}
                <div className="md:col-span-5 flex flex-col justify-between gap-2">
                  <div className="border border-white/15 club-card p-2.5 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-28 text-slate-200 font-semibold shrink-0">
                        Confiança Diretoria:
                      </span>
                      <div className="flex-1 h-3.5 border border-white/20 bg-black/40 overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${selectedClub.boardConfidence}%`,
                            backgroundColor: theme.uiAccent,
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-28 text-slate-200 font-semibold shrink-0">
                        Confiança Torcida:
                      </span>
                      <div className="flex-1 h-3.5 border border-white/20 bg-black/40 overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${fanConfidence}%`,
                            backgroundColor: theme.uiAccentSecondary,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 5 Square Icon Buttons */}
                  <div className="grid grid-cols-5 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRightMode('squad')}
                      title="Elenco"
                      style={
                        rightMode === 'squad'
                          ? { backgroundColor: theme.primaryButtonBg, color: theme.primaryButtonText }
                          : undefined
                      }
                      className={`h-11 flex items-center justify-center rounded-sm border cursor-pointer ${
                        rightMode === 'squad'
                          ? 'border-amber-300 font-bold'
                          : 'border-white/15 club-card text-white hover:brightness-125'
                      }`}
                    >
                      <Users className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightMode('agenda')}
                      title="Agenda de Jogos"
                      style={
                        rightMode === 'agenda'
                          ? { backgroundColor: theme.primaryButtonBg, color: theme.primaryButtonText }
                          : undefined
                      }
                      className={`h-11 flex items-center justify-center rounded-sm border cursor-pointer ${
                        rightMode === 'agenda'
                          ? 'border-amber-300 font-bold'
                          : 'border-white/15 club-card text-white hover:brightness-125'
                      }`}
                    >
                      <Calendar className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTrophyGallery(true)}
                      title="Galeria de Troféus"
                      className="h-11 flex items-center justify-center rounded-sm border border-white/15 bg-slate-100 text-amber-600 hover:bg-white cursor-pointer"
                    >
                      <Trophy className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightMode('stats')}
                      title="Estatísticas do Clube"
                      style={
                        rightMode === 'stats'
                          ? { backgroundColor: theme.primaryButtonBg, color: theme.primaryButtonText }
                          : undefined
                      }
                      className={`h-11 flex items-center justify-center rounded-sm border cursor-pointer ${
                        rightMode === 'stats'
                          ? 'border-amber-300 font-bold'
                          : 'border-white/15 club-card text-white hover:brightness-125'
                      }`}
                    >
                      <BarChart3 className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMarket();
                      }}
                      title="Mercado & Leilões"
                      className="h-11 flex items-center justify-center rounded-sm border border-white/15 club-card text-emerald-300 hover:brightness-125 cursor-pointer"
                    >
                      <ArrowLeftRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Main Right Table / Panel */}
            <div className="flex-1 min-h-[240px] border border-slate-600 bg-white text-[#0F172A] overflow-auto">
              {rightMode === 'squad' && (
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-[#E2E8F0] border-b border-slate-400 text-[#0F172A]">
                    <tr>
                      <th className="px-2 py-1 border-r border-slate-300 text-center w-7">P</th>
                      <th className="px-2 py-1 border-r border-slate-300 text-center w-11">País</th>
                      <th className="px-2 py-1 border-r border-slate-300">Nome</th>
                      <th className="px-1.5 py-1 border-r border-slate-300 text-center w-7">L</th>
                      <th className="px-1.5 py-1 border-r border-slate-300 text-center w-8">F</th>
                      <th className="px-2 py-1 border-r border-slate-300 text-right">Salário</th>
                      <th className="px-2 py-1 border-r border-slate-300 text-right">Valor</th>
                      <th className="px-2 py-1 border-r border-slate-300">Car.</th>
                      <th className="px-1.5 py-1 border-r border-slate-300 text-center">GC</th>
                      <th className="px-1.5 py-1 border-r border-slate-300 text-center">A</th>
                      <th className="px-1.5 py-1 border-r border-slate-300 text-center">Idade</th>
                      <th className="px-1.5 py-1 border-r border-slate-300 text-center">V</th>
                      <th className="px-1.5 py-1 text-center">E</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clubSquad.map((p) => {
                      const isSel = selectedPlayer?.id === p.id;
                      const stats = seasonState.playerStats[p.id];
                      const isForSale = transferListedSet.has(p.id);
                      return (
                        <tr
                          key={p.id}
                          onClick={() => setSelectedPlayerId(p.id)}
                          onDoubleClick={() => {
                            setSelectedPlayerId(p.id);
                            setDetailsPlayerId(p.id);
                          }}
                          title="Clique duas vezes para ver ficha completa do jogador"
                          className={`border-b border-slate-200 cursor-pointer ${
                            isSel ? 'bg-[#FFFF00] font-semibold' : 'hover:bg-slate-100'
                          }`}
                        >
                          <td className="px-2 py-1 text-center font-mono font-bold">
                            {getPosLetter(p.primaryPosition)}
                          </td>
                          <td className="px-2 py-1 text-center font-mono text-[10px]">
                            {getFlagTag(p.nationality)}
                          </td>
                          <td className="px-2 py-1 max-w-[170px]">
                            <div className="flex items-center gap-1 min-w-0">
                              <PlayerStarBadge tier={p.starTier} size={12} />
                              <span className="truncate">{p.name}</span>
                            </div>
                          </td>
                          <td className="px-1.5 py-1 text-center font-mono">
                            {getFootInitial(p.preferredFoot)}
                          </td>
                          <td className="px-1.5 py-1 text-center font-mono font-bold">
                            {p.overall}
                          </td>
                          <td className="px-2 py-1 text-right font-mono tabular-nums">
                            {formatCurrency(p.weeklySalary, currencySymbol)}
                          </td>
                          <td className="px-2 py-1 text-right font-mono tabular-nums">
                            {formatCurrency(p.marketValue, currencySymbol)}
                          </td>
                          <td className="px-2 py-1 font-mono text-[11px]">{getTopChars(p)}</td>
                          <td className="px-1.5 py-1 text-center font-mono">
                            {stats?.goals || 0}
                          </td>
                          <td className="px-1.5 py-1 text-center font-mono">
                            {stats?.assists || 0}
                          </td>
                          <td className="px-1.5 py-1 text-center font-mono">{p.age}</td>
                          <td className="px-1.5 py-1 text-center font-mono">
                            {isForSale ? 'S' : ''}
                          </td>
                          <td className="px-1.5 py-1 text-center font-mono" />
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {rightMode === 'agenda' && (
                <div className="p-3 space-y-2">
                  <h4 className="text-xs font-bold text-slate-900 border-b border-slate-300 pb-1">
                    Jogos de {selectedClub?.name}
                  </h4>
                  <div className="space-y-1">
                    {selectedClubMatches.map((fx) => {
                      const h = clubsMap.get(fx.homeClubId);
                      const a = clubsMap.get(fx.awayClubId);
                      return (
                        <div
                          key={fx.id}
                          className="flex items-center justify-between border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                        >
                          <span className="font-mono text-[11px] text-slate-600 w-20">
                            {formatDateBR(fx.date).slice(0, 5)}
                          </span>
                          <span className="truncate flex-1 text-right font-semibold">
                            {h?.shortName}
                          </span>
                          <span className="font-mono font-bold px-2">
                            {fx.played ? `${fx.homeGoals}-${fx.awayGoals}` : 'x'}
                          </span>
                          <span className="truncate flex-1 font-semibold">{a?.shortName}</span>
                          <span className="text-[10px] text-slate-500 w-28 truncate text-right">
                            {fx.competitionName}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {rightMode === 'stats' && selectedClub && (
                <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="border border-slate-300 bg-slate-50 p-3">
                    <span className="text-slate-500 block">Orçamento</span>
                    <strong
                      className={`font-mono text-sm ${
                        selectedClub.budget < 0 ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {formatCurrency(selectedClub.budget, currencySymbol)}
                    </strong>
                  </div>
                  <div className="border border-slate-300 bg-slate-50 p-3">
                    <span className="text-slate-500 block">Estádio</span>
                    <strong className="text-sm">
                      {selectedClub.stadiumName} ({selectedClub.stadiumCapacity.toLocaleString('pt-BR')})
                    </strong>
                  </div>
                  <div className="border border-slate-300 bg-slate-50 p-3">
                    <span className="text-slate-500 block">Força Média</span>
                    <strong className="font-mono text-sm">
                      {clubSquad.length
                        ? Math.round(
                            clubSquad.reduce((s, p) => s + p.overall, 0) / clubSquad.length
                          )
                        : selectedClub.reputation}
                    </strong>
                  </div>
                  <div className="border border-slate-300 bg-slate-50 p-3 col-span-2 sm:col-span-3">
                    <span className="text-slate-500 block">Expectativa da Diretoria</span>
                    <strong className="text-sm">{selectedClub.boardExpectation}</strong>
                  </div>
                </div>
              )}
            </div>

            {feedback && (
              <div className="border border-amber-400 bg-amber-100 px-3 py-1.5 text-xs font-bold text-[#0F172A]">
                {feedback}
              </div>
            )}

            {/* Bottom Action Bar matching gal_2a782855.png */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 shrink-0">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <span
                  className={`px-2 py-1 rounded-sm font-mono ${
                    userClub && userClub.budget < 0 ? 'bg-rose-700' : 'bg-emerald-700'
                  }`}
                >
                  Caixa: {userClub ? formatCurrency(userClub.budget, currencySymbol) : '-'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!selectedPlayer || isOwnClub || !userClub}
                  onClick={() => handleAction('loan')}
                  className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-200 px-4 py-1.5 text-xs font-bold text-[#0F172A] shadow hover:to-slate-300 disabled:opacity-45 cursor-pointer"
                >
                  Empréstimo
                </button>
                <button
                  type="button"
                  disabled={!selectedPlayer || isOwnClub || !userClub}
                  onClick={() => handleAction('buy')}
                  className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-200 px-4 py-1.5 text-xs font-bold text-[#0F172A] shadow hover:to-slate-300 disabled:opacity-45 cursor-pointer"
                >
                  Comprar
                </button>
                <button
                  type="button"
                  disabled={!selectedPlayer || isOwnClub || !userClub}
                  onClick={() => handleAction('offer')}
                  className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-200 px-4 py-1.5 text-xs font-bold text-[#0F172A] shadow hover:to-slate-300 disabled:opacity-45 cursor-pointer"
                >
                  Fazer oferta
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-300 px-5 py-1.5 text-xs font-bold text-[#0F172A] shadow hover:to-slate-400 cursor-pointer ml-2"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {detailsPlayerId && (() => {
        const detailPl = playersMap.get(detailsPlayerId);
        if (!detailPl) return null;
        const detailClub = detailPl.clubId ? clubsMap.get(detailPl.clubId) || null : null;
        return (
          <PlayerDetailsModal
            player={detailPl}
            club={detailClub}
            userClub={userClub}
            stats={seasonState.playerStats[detailPl.id]}
            careerRecord={seasonState.careerPlayerRecords?.[detailPl.id]}
            currencySymbol={currencySymbol}
            isTransferListed={transferListedSet.has(detailPl.id)}
            onBuyOrOffer={(mode) => {
              setSelectedPlayerId(detailPl.id);
              setDetailsPlayerId(null);
              handleAction(mode);
            }}
            onLoan={() => {
              setSelectedPlayerId(detailPl.id);
              setDetailsPlayerId(null);
              handleAction('loan');
            }}
            onClose={() => setDetailsPlayerId(null)}
          />
        );
      })()}

      {negotiationModalMode && selectedPlayer && userClub && (
        <TransferNegotiationModal
          player={selectedPlayer}
          buyingClub={userClub}
          sellingClub={selectedClub || null}
          allPlayers={players}
          seasonState={seasonState}
          currencySymbol={currencySymbol}
          initialMode={negotiationModalMode}
          onCompleteDeal={(pl, agreedFee, agreedWage) => {
            onBuyPlayer(pl, agreedFee, agreedWage);
            setFeedback(
              `${pl.name} contratado por ${formatCurrency(agreedFee, currencySymbol)}!`
            );
          }}
          onRejectedBid={onRejectedBid}
          onClose={() => setNegotiationModalMode(null)}
        />
      )}
    </div>
  );
};
