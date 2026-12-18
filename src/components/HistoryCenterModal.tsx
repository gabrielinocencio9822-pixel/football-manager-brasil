import React, { useMemo, useState } from 'react';
import { Award, History, X } from 'lucide-react';
import { CareerSave, Club, Player, SeasonState } from '../types/game';
import { formatCurrency, formatDateBR } from '../utils/formatters';
import { getClubTheme } from '../utils/clubTheme';
import {
  ALL_TIME_BRAZIL_SCORERS,
  ALL_TIME_WORLD_SCORERS,
  BALLON_DOR_HISTORY,
  buildLiveHistoricalArchive,
  HISTORICAL_CHAMPIONS_ARCHIVE,
} from '../data/historicalRecords';
import { ClubBadge } from './ClubBadge';
import { TrophyArt } from './TrophyArt';
import { HistoricalClubBadge } from '../utils/historicalClubBadge';
import { buildClubTrophyGallery, getClubTotalTitleCount } from '../utils/trophyHelpers';
import {
  GOAL_MILESTONES,
  getPlayerCareerTotalGoals,
  getPlayerCareerTotalMatches,
} from '../engine/careerRecordsEngine';

export type HistoryCenterTab =
  | 'champions'
  | 'club_ranking'
  | 'scorers'
  | 'assists'
  | 'trophies'
  | 'totw'
  | 'toty'
  | 'ballon_dor'
  | 'transfers'
  | 'h2h';

interface HistoryCenterModalProps {
  save: CareerSave;
  clubs: Club[];
  players: Player[];
  seasonState: SeasonState;
  initialTab: HistoryCenterTab;
  currencySymbol: string;
  onOpenClubHistory?: (clubId: string) => void;
  onOpenAnnualAwards?: (year?: number) => void;
  onClose: () => void;
}

const HISTORY_TABS: { id: HistoryCenterTab; label: string; shortcut?: string }[] = [
  { id: 'champions', label: 'Campeões', shortcut: 'F10' },
  { id: 'club_ranking', label: 'Ranking Clubes' },
  { id: 'scorers', label: 'Artilheiros', shortcut: 'F11' },
  { id: 'assists', label: 'Assistências' },
  { id: 'trophies', label: 'Galeria de Troféus' },
  { id: 'totw', label: 'Time da Rodada' },
  { id: 'toty', label: 'Time do Ano' },
  { id: 'ballon_dor', label: 'Bola de Ouro' },
  { id: 'transfers', label: 'Transferências' },
  { id: 'h2h', label: 'Confrontos' },
];

export const HistoryCenterModal: React.FC<HistoryCenterModalProps> = ({
  save,
  clubs,
  players,
  seasonState,
  initialTab,
  currencySymbol,
  onOpenClubHistory,
  onOpenAnnualAwards,
  onClose,
}) => {
  const [tab, setTab] = useState<HistoryCenterTab>(initialTab);
  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);
  const playersMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const userClub = save.currentClubId ? clubsMap.get(save.currentClubId) || null : null;
  const theme = useMemo(() => getClubTheme(userClub), [userClub]);

  const [h2hOpponentId, setH2hOpponentId] = useState<string>(() => {
    const firstRival = clubs.find((c) => c.id !== save.currentClubId && c.divisionId !== 'reserve_pool');
    return firstRival?.id || '';
  });
  const [selectedArchiveId, setSelectedArchiveId] = useState<string>(
    HISTORICAL_CHAMPIONS_ARCHIVE[0]?.id || 'brasileirao_a'
  );
  const [trophyClubId, setTrophyClubId] = useState<string>(save.currentClubId || clubs[0]?.id || '');
  const [scorersScope, setScorersScope] = useState<
    'save_career' | 'milestones' | 'season' | 'all_time_world' | 'all_time_brazil'
  >('save_career');
  const [selectedSaveChampYear, setSelectedSaveChampYear] = useState<number | 'all'>('all');

  const selectedArchive = useMemo(() => {
    if (tab !== 'champions') return null;
    const base =
      HISTORICAL_CHAMPIONS_ARCHIVE.find((a) => a.id === selectedArchiveId) ||
      HISTORICAL_CHAMPIONS_ARCHIVE[0];
    return base ? buildLiveHistoricalArchive(base, clubs, seasonState) : null;
  }, [tab, selectedArchiveId, clubs, seasonState]);

  const sortedClubOptions = useMemo(() => {
    if (tab !== 'trophies' && tab !== 'h2h') return [];
    return clubs
      .filter((c) => c.divisionId !== 'reserve_pool')
      .sort((a, b) => b.reputation - a.reputation)
      .slice(0, 120);
  }, [tab, clubs]);

  const ballonDorTitleCounts = useMemo(() => {
    if (tab !== 'ballon_dor') return [];
    const counts = new Map<string, { winner: string; nationality: string; titles: number }>();
    BALLON_DOR_HISTORY.forEach((b) => {
      const prev = counts.get(b.winner);
      if (prev) prev.titles += 1;
      else counts.set(b.winner, { winner: b.winner, nationality: b.nationality, titles: 1 });
    });
    (seasonState.annualAwards || []).forEach((aw) => {
      const w = aw.ballonDor.playerName;
      if (!w || w === 'Sem registro') return;
      const prev = counts.get(w);
      if (prev) prev.titles += 1;
      else counts.set(w, { winner: w, nationality: aw.ballonDor.nationality, titles: 1 });
    });
    return Array.from(counts.values()).sort((a, b) => b.titles - a.titles);
  }, [tab, seasonState.annualAwards]);

  const saveChampionYears = useMemo(() => {
    const years = new Set<number>();
    (seasonState.careerChampionHistory || []).forEach((c) => years.add(c.year));
    return Array.from(years).sort((a, b) => b - a);
  }, [seasonState.careerChampionHistory]);

  const filteredSaveChampions = useMemo(() => {
    const list = [...(seasonState.careerChampionHistory || [])].sort(
      (a, b) => b.year - a.year || b.date.localeCompare(a.date)
    );
    if (selectedSaveChampYear === 'all') return list;
    return list.filter((c) => c.year === selectedSaveChampYear);
  }, [seasonState.careerChampionHistory, selectedSaveChampYear]);

  const clubRanking = useMemo(() => {
    if (tab !== 'club_ranking') return [];
    return [...clubs]
      .filter((c) => c.divisionId !== 'reserve_pool')
      .map((c) => {
        const totalTitles = getClubTotalTitleCount(c);
        const hist = seasonState.clubHistories?.[c.id];
        const seasonsCount = hist?.seasons?.length || 0;
        const promotionsCount = (hist?.promoRelegations || []).filter((p) => p.type === 'Acesso').length;
        return {
          club: c,
          titles: totalTitles,
          seasonsCount,
          promotionsCount,
          points: c.reputation * 35 + totalTitles * 85,
        };
      })
      .sort((a, b) => b.points - a.points)
      .slice(0, 50);
  }, [tab, clubs, seasonState.clubHistories]);

  const topScorers = useMemo(() => {
    if (tab !== 'scorers') return [];
    return Object.values(seasonState.playerStats)
      .filter((st) => st.goals > 0)
      .sort((a, b) => b.goals - a.goals || b.assists - a.assists)
      .slice(0, 35);
  }, [tab, seasonState.playerStats]);

  const careerTopScorers = useMemo(() => {
    if (tab !== 'scorers') return [];
    return Object.values(seasonState.careerPlayerRecords || {})
      .filter((r) => getPlayerCareerTotalGoals(r) > 0 || r.goals > 0)
      .sort(
        (a, b) =>
          getPlayerCareerTotalGoals(b) - getPlayerCareerTotalGoals(a) ||
          b.goals - a.goals ||
          b.assists - a.assists
      )
      .slice(0, 50);
  }, [tab, seasonState.careerPlayerRecords]);

  const careerMilestonesList = useMemo(() => {
    if (tab !== 'scorers') return [];
    const list: {
      playerId: string;
      playerName: string;
      clubName: string;
      retired: boolean;
      highestMilestone: number;
      milestonesReached: number[];
      totalGoals: number;
      saveGoals: number;
    }[] = [];

    Object.values(seasonState.careerPlayerRecords || {}).forEach((r) => {
      const totalGoals = getPlayerCareerTotalGoals(r);
      const reached = GOAL_MILESTONES.filter((m) => totalGoals >= m);
      if (reached.length === 0) return;
      list.push({
        playerId: r.playerId,
        playerName: r.name,
        clubName: r.lastClubName,
        retired: Boolean(r.retired),
        highestMilestone: reached[reached.length - 1],
        milestonesReached: reached,
        totalGoals,
        saveGoals: r.goals,
      });
    });

    return list
      .sort((a, b) => b.totalGoals - a.totalGoals || b.saveGoals - a.saveGoals)
      .slice(0, 60);
  }, [tab, seasonState.careerPlayerRecords]);

  const dynamicAllTimeWorldScorers = useMemo(() => {
    if (tab !== 'scorers' || scorersScope !== 'all_time_world') return ALL_TIME_WORLD_SCORERS;
    const saveDeltaByNormName = new Map<string, number>();
    Object.values(seasonState.careerPlayerRecords || {}).forEach((r) => {
      if (r.goals > 0) {
        const key = r.name
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim();
        saveDeltaByNormName.set(key, (saveDeltaByNormName.get(key) || 0) + r.goals);
      }
    });
    return ALL_TIME_WORLD_SCORERS.map((entry) => {
      const key = entry.player
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
      const extra = entry.active ? saveDeltaByNormName.get(key) || 0 : 0;
      return {
        ...entry,
        active: Boolean(entry.active),
        goals: entry.goals + extra,
        saveAdded: extra,
      };
    })
      .sort((a, b) => b.goals - a.goals)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [tab, scorersScope, seasonState.careerPlayerRecords]);

  const topAssists = useMemo(() => {
    if (tab !== 'assists') return [];
    return Object.values(seasonState.playerStats)
      .filter((st) => st.assists > 0)
      .sort((a, b) => b.assists - a.assists || b.goals - a.goals)
      .slice(0, 35);
  }, [tab, seasonState.playerStats]);

  const bestEleven = useMemo(() => {
    if (tab !== 'totw' && tab !== 'toty') return [];
    const sorted = [...players]
      .filter((p) => p.clubId !== null)
      .sort((a, b) => {
        const stA = seasonState.playerStats[a.id];
        const stB = seasonState.playerStats[b.id];
        const scoreA = a.overall + (stA ? stA.goals * 2 + stA.assists * 1.5 : 0);
        const scoreB = b.overall + (stB ? stB.goals * 2 + stB.assists * 1.5 : 0);
        return scoreB - scoreA;
      });
    const pick = (posList: string[], count: number) =>
      sorted.filter((p) => posList.includes(p.primaryPosition)).slice(0, count);
    return [
      ...pick(['GOL'], 1),
      ...pick(['LD', 'ZAG', 'LE'], 4),
      ...pick(['VOL', 'MC', 'MEI'], 3),
      ...pick(['PD', 'PE', 'ATA'], 3),
    ];
  }, [tab, players, seasonState.playerStats]);

  const ballonDorTop = useMemo(() => {
    if (tab !== 'ballon_dor') return [];
    return [...players]
      .filter((p) => p.clubId !== null)
      .map((p) => {
        const st = seasonState.playerStats[p.id];
        const score = p.overall * 10 + (st ? st.goals * 16 + st.assists * 11 : 0);
        return { player: p, score, stats: st };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
  }, [tab, players, seasonState.playerStats]);

  const h2hData = useMemo(() => {
    if (tab !== 'h2h' || !userClub || !h2hOpponentId) {
      return { matches: [], wins: 0, draws: 0, losses: 0, gf: 0, ga: 0 };
    }
    const matches = seasonState.fixtures.filter(
      (f) =>
        f.played &&
        ((f.homeClubId === userClub.id && f.awayClubId === h2hOpponentId) ||
          (f.awayClubId === userClub.id && f.homeClubId === h2hOpponentId))
    );
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let gf = 0;
    let ga = 0;
    matches.forEach((f) => {
      const isHome = f.homeClubId === userClub.id;
      const ug = (isHome ? f.homeGoals : f.awayGoals) ?? 0;
      const og = (isHome ? f.awayGoals : f.homeGoals) ?? 0;
      gf += ug;
      ga += og;
      if (ug > og) wins++;
      else if (ug === og) draws++;
      else losses++;
    });
    return { matches, wins, draws, losses, gf, ga };
  }, [tab, userClub, h2hOpponentId, seasonState.fixtures]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="w-full max-w-5xl border-2 border-white/20 club-workspace-bg text-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header Bar */}
        <div
          className="flex items-center justify-between px-4 py-2 border-b border-black/40"
          style={{ backgroundColor: theme.headerBarBg, color: theme.headerBarText }}
        >
          <div className="flex items-center gap-2 text-sm font-bold">
            <History className="h-4 w-4 text-amber-300" />
            <span>História do Futebol &amp; Recordes</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-6 w-10 flex items-center justify-center rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-300 text-xs font-bold text-[#0F172A] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 11-Item Submenu matching is_d7755d1b.png */}
        <div className="club-card-header px-3 py-2 flex flex-wrap gap-1 border-b border-white/15 text-[11px]">
          {HISTORY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-2.5 py-1 rounded-sm font-bold cursor-pointer ${
                tab === t.id
                  ? 'bg-white text-[#0F172A]'
                  : 'club-card text-slate-200 hover:brightness-125'
              }`}
            >
              {t.label}
              {t.shortcut ? ` (${t.shortcut})` : ''}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 bg-white text-[#0F172A] text-xs">
          {tab === 'champions' && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900">
                  Campeões da Temporada {seasonState.seasonYear} (Save Atual)
                </h3>
                {(seasonState.championRecords || []).length === 0 ? (
                  <p className="py-5 text-center text-slate-500 border border-slate-200 bg-slate-50">
                    Nenhum campeão foi coroado ainda em {seasonState.seasonYear}. Avance os campeonatos para registrar os vencedores!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {(seasonState.championRecords || []).map((rec) => {
                      const c = clubsMap.get(rec.clubId);
                      return (
                        <div
                          key={rec.competitionId}
                          className="border border-amber-300 bg-amber-50 p-2.5 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {c && (
                              <ClubBadge crest={c.crest} shortName={c.shortName} clubId={c.id} size={32} />
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">{rec.competitionName}</p>
                              <p className="font-bold text-sm truncate">{c?.name || rec.clubId}</p>
                              <p className="text-[11px] text-slate-600">{formatDateBR(rec.date)}</p>
                            </div>
                          </div>
                          <TrophyArt competitionName={rec.competitionName} size={34} isSim />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Multi-Season Persistent Champion History Across Save */}
              <div className="border-t border-slate-300 pt-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Todos os Campeões da Carreira no Save ({filteredSaveChampions.length})
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Registro permanente de todos os títulos temporada por temporada
                    </p>
                  </div>
                  {saveChampionYears.length > 0 && (
                    <select
                      value={selectedSaveChampYear}
                      onChange={(e) =>
                        setSelectedSaveChampYear(
                          e.target.value === 'all' ? 'all' : Number(e.target.value)
                        )
                      }
                      className="rounded-sm border border-slate-400 bg-white px-2.5 py-1 text-xs font-bold text-[#0F172A]"
                    >
                      <option value="all">Todas as Temporadas ({saveChampionYears.length})</option>
                      {saveChampionYears.map((yr) => (
                        <option key={yr} value={yr}>
                          Temporada {yr}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {filteredSaveChampions.length === 0 ? (
                  <p className="py-4 text-center text-slate-500 border border-slate-200 bg-slate-50">
                    Os campeões de cada competição serão arquivados aqui permanentemente ao término de cada torneio.
                  </p>
                ) : (
                  <div className="max-h-64 overflow-y-auto border border-slate-300">
                    <table className="w-full border-collapse text-left">
                      <thead className="sticky top-0 ps2-header-bar text-white font-bold">
                        <tr>
                          <th className="px-2.5 py-2 w-16 text-center">Ano</th>
                          <th className="px-2.5 py-2">Competição</th>
                          <th className="px-2.5 py-2">Campeão</th>
                          <th className="px-2.5 py-2 text-right">Data</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredSaveChampions.map((ch, idx) => {
                          const cl = clubsMap.get(ch.clubId);
                          return (
                            <tr
                              key={`${ch.year}_${ch.competitionId}_${ch.clubId}_${idx}`}
                              className={`border-b border-slate-200 ${
                                idx % 2 === 0 ? 'bg-white' : 'bg-[#F1F5F9]'
                              }`}
                            >
                              <td className="px-2.5 py-1.5 text-center font-mono font-bold text-slate-900 tabular-nums">
                                {ch.year}
                              </td>
                              <td className="px-2.5 py-1.5 font-semibold text-slate-800">
                                {ch.competitionName}
                              </td>
                              <td className="px-2.5 py-1.5 font-bold">
                                <div className="flex items-center gap-2">
                                  {cl && (
                                    <ClubBadge
                                      crest={cl.crest}
                                      shortName={cl.shortName}
                                      clubId={cl.id}
                                      size={18}
                                    />
                                  )}
                                  {onOpenClubHistory && cl ? (
                                    <button
                                      type="button"
                                      onClick={() => onOpenClubHistory(cl.id)}
                                      className="hover:underline cursor-pointer text-left"
                                    >
                                      {cl.name}
                                    </button>
                                  ) : (
                                    <span>{cl?.name || ch.clubId}</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono text-slate-600">
                                {formatDateBR(ch.date)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {selectedArchive && (
                <div className="border-t border-slate-300 pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <TrophyArt competitionName={selectedArchive.name} size={38} />
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Histórico Oficial de Campeões (Desde {selectedArchive.foundedYear})
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Todos os campeões históricos e ranking de títulos já adquiridos por clube
                        </p>
                      </div>
                    </div>
                    <select
                      value={selectedArchive.id}
                      onChange={(e) => setSelectedArchiveId(e.target.value)}
                      className="rounded-sm border border-slate-400 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A]"
                    >
                      {HISTORICAL_CHAMPIONS_ARCHIVE.map((arch) => (
                        <option key={arch.id} value={arch.id}>
                          {arch.scope} · {arch.name} (desde {arch.foundedYear})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Ranking de Quantidade de Títulos já Adquiridos */}
                  <div className="border border-slate-300 bg-[#F8FAFC] p-3">
                    <h4 className="text-xs font-bold text-slate-900 mb-2 uppercase tracking-wide">
                      Quantidade de Títulos por Clube — {selectedArchive.name}
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {selectedArchive.clubTitleCounts.map((ct, i) => (
                        <div
                          key={ct.club}
                          className="flex items-center justify-between border border-slate-200 bg-white px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <HistoricalClubBadge
                              clubName={ct.club}
                              clubsById={clubsMap}
                              clubsList={clubs}
                              size={20}
                            />
                            <span className="truncate font-semibold text-[#0F172A]">
                              {i + 1}. {ct.club}
                            </span>
                          </div>
                          <span
                            className="ml-2 shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums"
                            style={{ backgroundColor: theme.headerBarBg, color: theme.headerBarText }}
                          >
                            {ct.titles}x
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tabela Ano a Ano */}
                  <div className="max-h-72 overflow-y-auto border border-slate-300">
                    <table className="w-full border-collapse text-left">
                      <thead className="sticky top-0 ps2-header-bar text-white font-bold">
                        <tr>
                          <th className="px-2.5 py-2 w-16 text-center">Ano</th>
                          <th className="px-2.5 py-2">Campeão</th>
                          <th className="px-2.5 py-2">Vice-Campeão</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedArchive.entries.map((entry, idx) => (
                          <tr
                            key={`${selectedArchive.id}_${entry.year}`}
                            className={`border-b border-slate-200 ${
                              idx % 2 === 0 ? 'bg-white' : 'bg-[#F1F5F9]'
                            }`}
                          >
                            <td className="px-2.5 py-1.5 text-center font-mono font-bold text-slate-900 tabular-nums">
                              {entry.year}
                            </td>
                            <td className="px-2.5 py-1.5 font-bold">
                              <div className="flex items-center gap-2">
                                <HistoricalClubBadge
                                  clubName={entry.champion}
                                  clubsById={clubsMap}
                                  clubsList={clubs}
                                  size={20}
                                />
                                <span>{entry.champion}</span>
                              </div>
                            </td>
                            <td className="px-2.5 py-1.5 text-slate-600">
                              {entry.runnerUp && entry.runnerUp !== '-' ? (
                                <div className="flex items-center gap-2">
                                  <HistoricalClubBadge
                                    clubName={entry.runnerUp}
                                    clubsById={clubsMap}
                                    clubsList={clubs}
                                    size={18}
                                  />
                                  <span>{entry.runnerUp}</span>
                                </div>
                              ) : (
                                '-'
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'club_ranking' && (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="ps2-header-bar text-white font-bold">
                  <th className="px-2.5 py-2 w-10 text-center">#</th>
                  <th className="px-2.5 py-2">Clube</th>
                  <th className="px-2.5 py-2 text-center">Reputação</th>
                  <th className="px-2.5 py-2 text-center">Temp.</th>
                  <th className="px-2.5 py-2 text-center">Acessos</th>
                  <th className="px-2.5 py-2 text-center">Títulos</th>
                  <th className="px-2.5 py-2 text-right">Pontos</th>
                  {onOpenClubHistory && <th className="px-2.5 py-2 text-center">Arquivo</th>}
                </tr>
              </thead>
              <tbody>
                {clubRanking.map((r, idx) => (
                  <tr
                    key={r.club.id}
                    style={
                      r.club.id === userClub?.id
                        ? { backgroundColor: theme.headerBarBg, color: theme.headerBarText }
                        : undefined
                    }
                    className={`border-b border-slate-200 ${
                      r.club.id === userClub?.id
                        ? 'font-bold'
                        : idx % 2 === 0
                        ? 'bg-white'
                        : 'bg-[#F1F5F9]'
                    }`}
                  >
                    <td className="px-2.5 py-1.5 text-center font-mono font-bold">{idx + 1}</td>
                    <td className="px-2.5 py-1.5">
                      <div className="flex items-center gap-2">
                        <ClubBadge
                          crest={r.club.crest}
                          shortName={r.club.shortName}
                          clubId={r.club.id}
                          size={16}
                        />
                        <span className="font-semibold">{r.club.name}</span>
                      </div>
                    </td>
                    <td className="px-2.5 py-1.5 text-center font-mono">{r.club.reputation}</td>
                    <td className="px-2.5 py-1.5 text-center font-mono">{r.seasonsCount}</td>
                    <td className="px-2.5 py-1.5 text-center font-mono">{r.promotionsCount}</td>
                    <td className="px-2.5 py-1.5 text-center font-mono">{r.titles}</td>
                    <td className="px-2.5 py-1.5 text-right font-mono font-bold">{r.points}</td>
                    {onOpenClubHistory && (
                      <td className="px-2.5 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => onOpenClubHistory(r.club.id)}
                          className="rounded-sm border border-slate-400 bg-white px-2 py-0.5 text-[10px] font-bold text-[#0F172A] hover:bg-slate-200 cursor-pointer"
                        >
                          História
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {(tab === 'scorers' || tab === 'assists') && (
            <div className="space-y-3">
              {tab === 'scorers' && (
                <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-300 bg-[#F1F5F9] p-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        ['save_career', 'Carreira no Save'],
                        ['milestones', 'Marcos (50–1.000G)'],
                        ['season', `Temporada ${seasonState.seasonYear || 2027}`],
                        ['all_time_world', 'Maiores da História (Mundo)'],
                        ['all_time_brazil', 'Maiores do Brasileirão'],
                      ] as const
                    ).map(([scId, label]) => (
                      <button
                        key={scId}
                        type="button"
                        onClick={() => setScorersScope(scId)}
                        style={
                          scorersScope === scId
                            ? { backgroundColor: theme.headerBarBg, color: theme.headerBarText }
                            : undefined
                        }
                        className={`px-3 py-1.5 rounded-sm text-xs font-bold cursor-pointer ${
                          scorersScope === scId
                            ? ''
                            : 'bg-white border border-slate-300 text-[#0F172A] hover:bg-slate-100'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600">
                    {scorersScope === 'save_career'
                      ? 'Totais acumulados na carreira (pré-save oficial + partidas do save)'
                      : scorersScope === 'milestones'
                      ? 'Jogadores que atingiram 50, 100, 200, 300, 500, 700 ou 1.000 gols'
                      : scorersScope === 'all_time_world'
                      ? 'Recordes oficiais atualizados em tempo real com os gols do save'
                      : scorersScope === 'all_time_brazil'
                      ? 'Maiores goleadores da história do Campeonato Brasileiro'
                      : 'Estatísticas computadas na temporada atual do save'}
                  </span>
                </div>
              )}

              {tab === 'scorers' && scorersScope === 'save_career' ? (
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="ps2-header-bar text-white font-bold">
                      <th className="px-2.5 py-2 w-10 text-center">#</th>
                      <th className="px-2.5 py-2">Jogador</th>
                      <th className="px-2.5 py-2">Clube (Último)</th>
                      <th className="px-2.5 py-2 text-center">Jogos</th>
                      <th className="px-2.5 py-2 text-center">Assist.</th>
                      <th className="px-2.5 py-2 text-center">Títulos</th>
                      <th className="px-2.5 py-2 text-center">No Save</th>
                      <th className="px-2.5 py-2 text-right">Gols Carreira</th>
                    </tr>
                  </thead>
                  <tbody>
                    {careerTopScorers.map((r, idx) => {
                      const totalGoals = getPlayerCareerTotalGoals(r);
                      const totalMatches = getPlayerCareerTotalMatches(r);
                      return (
                        <tr
                          key={r.playerId}
                          className={`border-b border-slate-200 ${
                            idx === 0
                              ? 'bg-amber-100 font-bold'
                              : idx % 2 === 0
                              ? 'bg-white'
                              : 'bg-[#F1F5F9]'
                          }`}
                        >
                          <td className="px-2.5 py-1.5 text-center font-mono font-bold text-slate-900">
                            {idx + 1}
                          </td>
                          <td className="px-2.5 py-1.5 font-bold">
                            <span>{r.name}</span>
                            {r.retired && (
                              <span className="ml-1.5 rounded-sm bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-700">
                                Aposentado
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-1.5 text-slate-700">{r.lastClubName}</td>
                          <td className="px-2.5 py-1.5 text-center font-mono tabular-nums">
                            {totalMatches.toLocaleString('pt-BR')}
                          </td>
                          <td className="px-2.5 py-1.5 text-center font-mono tabular-nums">
                            {r.assists}
                          </td>
                          <td className="px-2.5 py-1.5 text-center font-mono tabular-nums">
                            {r.titlesWon}
                          </td>
                          <td className="px-2.5 py-1.5 text-center font-mono text-emerald-700 font-bold tabular-nums">
                            {r.goals}
                          </td>
                          <td className="px-2.5 py-1.5 text-right font-mono font-extrabold text-slate-900 tabular-nums">
                            {totalGoals.toLocaleString('pt-BR')}
                          </td>
                        </tr>
                      );
                    })}
                    {careerTopScorers.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-500">
                          Nenhum gol registrado no save ainda. Disputando partidas os recordes serão contabilizados automaticamente!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : tab === 'scorers' && scorersScope === 'milestones' ? (
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="ps2-header-bar text-white font-bold">
                      <th className="px-2.5 py-2">Jogador</th>
                      <th className="px-2.5 py-2">Clube</th>
                      <th className="px-2.5 py-2 text-center">Maior Marco</th>
                      <th className="px-2.5 py-2">Marcos Alcançados</th>
                      <th className="px-2.5 py-2 text-right">Total Carreira</th>
                    </tr>
                  </thead>
                  <tbody>
                    {careerMilestonesList.map((m, idx) => (
                      <tr
                        key={m.playerId}
                        className={`border-b border-slate-200 ${
                          idx % 2 === 0 ? 'bg-white' : 'bg-[#F1F5F9]'
                        }`}
                      >
                        <td className="px-2.5 py-1.5 font-bold">
                          {m.playerName}
                          {m.retired && (
                            <span className="ml-1.5 rounded-sm bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-700">
                              Aposentado
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-1.5 text-slate-700">{m.clubName}</td>
                        <td className="px-2.5 py-1.5 text-center">
                          <span className="rounded-sm bg-amber-600 px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                            {m.highestMilestone.toLocaleString('pt-BR')}G
                          </span>
                        </td>
                        <td className="px-2.5 py-1.5 font-mono text-[11px] text-slate-700">
                          {m.milestonesReached.map((v) => v.toLocaleString('pt-BR')).join(' · ')}
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-mono font-extrabold text-slate-900 tabular-nums">
                          {m.totalGoals.toLocaleString('pt-BR')}
                        </td>
                      </tr>
                    ))}
                    {careerMilestonesList.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          Nenhum marco de gols alcançado ainda. Os marcos de 50 a 1.000 gols aparecerão aqui conforme forem batidos!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : tab === 'scorers' && (scorersScope === 'all_time_world' || scorersScope === 'all_time_brazil') ? (
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="ps2-header-bar text-white font-bold">
                      <th className="px-2.5 py-2 w-10 text-center">#</th>
                      <th className="px-2.5 py-2">Jogador</th>
                      <th className="px-2.5 py-2">País</th>
                      <th className="px-2.5 py-2">Período</th>
                      <th className="px-2.5 py-2">Principais Clubes</th>
                      <th className="px-2.5 py-2 text-right">Gols Oficiais</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(scorersScope === 'all_time_world'
                      ? dynamicAllTimeWorldScorers
                      : ALL_TIME_BRAZIL_SCORERS
                    ).map((item, idx) => (
                      <tr
                        key={`${scorersScope}_${item.rank}_${item.player}`}
                        className={`border-b border-slate-200 ${
                          idx === 0
                            ? 'bg-amber-100 font-bold'
                            : idx % 2 === 0
                            ? 'bg-white'
                            : 'bg-[#F1F5F9]'
                        }`}
                      >
                        <td className="px-2.5 py-1.5 text-center font-mono font-bold text-slate-900">
                          {item.rank}
                        </td>
                        <td className="px-2.5 py-1.5 font-bold">
                          {item.player}
                          {item.active && (
                            <span className="ml-2 rounded-sm bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              Em atividade
                            </span>
                          )}
                          {'saveAdded' in item && (item as { saveAdded?: number }).saveAdded ? (
                            <span className="ml-1.5 rounded-sm bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800">
                              +{(item as { saveAdded?: number }).saveAdded} no save
                            </span>
                          ) : null}
                        </td>
                        <td className="px-2.5 py-1.5 text-slate-700">{item.nationality}</td>
                        <td className="px-2.5 py-1.5 font-mono text-slate-600">{item.era}</td>
                        <td className="px-2.5 py-1.5 text-slate-700">{item.clubs}</td>
                        <td className="px-2.5 py-1.5 text-right font-mono font-extrabold text-slate-900 tabular-nums">
                          {item.goals.toLocaleString('pt-BR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="ps2-header-bar text-white font-bold">
                      <th className="px-2.5 py-2 w-10 text-center">#</th>
                      <th className="px-2.5 py-2">Jogador</th>
                      <th className="px-2.5 py-2">Clube</th>
                      <th className="px-2.5 py-2 text-center">Jogos</th>
                      <th className="px-2.5 py-2 text-right">
                        {tab === 'scorers' ? 'Gols' : 'Assistências'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(tab === 'scorers' ? topScorers : topAssists).map((st, idx) => {
                      const p = playersMap.get(st.playerId);
                      const c = clubsMap.get(st.clubId);
                      if (!p) return null;
                      return (
                        <tr
                          key={st.playerId}
                          className={`border-b border-slate-200 ${idx % 2 === 0 ? 'bg-white' : 'bg-[#F1F5F9]'}`}
                        >
                          <td className="px-2.5 py-1.5 text-center font-mono font-bold">{idx + 1}</td>
                          <td className="px-2.5 py-1.5 font-bold">{p.name}</td>
                          <td className="px-2.5 py-1.5 text-slate-700">{c?.name || '-'}</td>
                          <td className="px-2.5 py-1.5 text-center font-mono">{st.matches}</td>
                          <td className="px-2.5 py-1.5 text-right font-mono font-bold text-slate-900">
                            {tab === 'scorers' ? st.goals : st.assists}
                          </td>
                        </tr>
                      );
                    })}
                    {(tab === 'scorers' ? topScorers : topAssists).length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          Nenhum registro estatístico computado até esta data.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'trophies' && (() => {
            const targetClub = clubsMap.get(trophyClubId) || userClub || clubs[0];
            const allTrophies = targetClub ? buildClubTrophyGallery(targetClub, seasonState) : [];
            const totalCount = allTrophies.reduce((s, t) => s + t.count, 0);
            return (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-300 bg-[#F1F5F9] p-3">
                  <div className="flex items-center gap-2.5">
                    {targetClub && (
                      <ClubBadge
                        crest={targetClub.crest}
                        shortName={targetClub.shortName}
                        clubId={targetClub.id}
                        size={30}
                      />
                    )}
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Galeria de Troféus — {targetClub ? targetClub.name : save.coach.name}
                      </h3>
                      <p className="text-[11px] text-slate-600">
                        Total acumulado: <strong className="font-mono text-slate-900 tabular-nums">{totalCount} títulos</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={targetClub?.id || ''}
                      onChange={(e) => setTrophyClubId(e.target.value)}
                      className="rounded-sm border border-slate-400 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A]"
                    >
                      {sortedClubOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    {onOpenClubHistory && targetClub && (
                      <button
                        type="button"
                        onClick={() => onOpenClubHistory(targetClub.id)}
                        className="rounded-sm border border-amber-500 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                      >
                        História Completa do Clube
                      </button>
                    )}
                  </div>
                </div>

                {allTrophies.length === 0 ? (
                  <p className="py-8 text-center text-slate-500 border border-slate-200">
                    Nenhum título registrado para este clube ainda.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {allTrophies.map((t, i) => (
                      <div
                        key={`${t.title}_${i}`}
                        className={`border bg-[#F8FAFC] p-3.5 flex flex-col items-center justify-between text-center gap-2 rounded-sm transition-colors ${
                          t.isSimulated
                            ? 'border-emerald-500 ring-1 ring-emerald-200'
                            : 'border-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <p className="font-bold text-[#0F172A] line-clamp-2 min-h-[2rem] flex items-center">
                          {t.title}
                        </p>
                        <div className="my-0.5 flex items-center justify-center rounded-md bg-gradient-to-b from-slate-100 to-slate-200/70 px-4 py-2 border border-slate-200/90">
                          <TrophyArt
                            competitionName={t.title}
                            size={66}
                            isSim={t.isSimulated}
                          />
                        </div>
                        <div>
                          <span className="font-mono text-base font-extrabold text-slate-900 block tabular-nums">
                            {t.count}x
                          </span>
                          {t.years.length > 0 && (
                            <span className="font-mono text-[10px] text-slate-600 block">
                              {t.years.slice(-5).join(', ')}
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-semibold ${
                              t.isSimulated ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {t.hasMixed
                              ? `Histórico + ${t.simCount} no Save`
                              : t.isSimulated
                              ? 'Conquista no Save'
                              : 'Histórico Oficial'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {(tab === 'totw' || tab === 'toty') && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                {tab === 'totw'
                  ? 'Time da Rodada (4-3-3)'
                  : `Time do Ano ${seasonState.seasonYear || 2027}`}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {bestEleven.map((p) => {
                  const c = p.clubId ? clubsMap.get(p.clubId) : null;
                  return (
                    <div
                      key={p.id}
                      className="border border-slate-300 bg-[#F8FAFC] px-3 py-2 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 w-9">
                          {p.primaryPosition}
                        </span>
                        <div>
                          <p className="font-bold">{p.name}</p>
                          <p className="text-[11px] text-slate-600">{c?.name || '-'}</p>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-sm">F:{p.overall}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'ballon_dor' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-amber-700 font-bold">
                  <Award className="h-4 w-4" />
                  <span>Corrida pela Bola de Ouro {seasonState.seasonYear}</span>
                </div>
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="ps2-header-bar text-white font-bold">
                      <th className="px-2.5 py-2 w-10 text-center">#</th>
                      <th className="px-2.5 py-2">Jogador</th>
                      <th className="px-2.5 py-2">Clube</th>
                      <th className="px-2.5 py-2 text-center">G / A</th>
                      <th className="px-2.5 py-2 text-right">Índice</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ballonDorTop.slice(0, 10).map((item, idx) => {
                      const c = item.player.clubId ? clubsMap.get(item.player.clubId) : null;
                      return (
                        <tr
                          key={item.player.id}
                          className={`border-b border-slate-200 ${
                            idx === 0 ? 'bg-amber-100 font-bold' : idx % 2 === 0 ? 'bg-white' : 'bg-[#F1F5F9]'
                          }`}
                        >
                          <td className="px-2.5 py-1.5 text-center font-mono font-bold">{idx + 1}</td>
                          <td className="px-2.5 py-1.5 font-semibold">{item.player.name}</td>
                          <td className="px-2.5 py-1.5 text-slate-700">{c?.name || '-'}</td>
                          <td className="px-2.5 py-1.5 text-center font-mono">
                            {item.stats?.goals || 0} / {item.stats?.assists || 0}
                          </td>
                          <td className="px-2.5 py-1.5 text-right font-mono font-bold">
                            {item.score}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Save Annual Awards & Ballon d'Or Gallery */}
              <div className="border-t border-slate-300 pt-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                      Premiações Anuais do Save (Bola de Ouro &amp; Melhores da Temporada)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Vencedores oficiais apurados ao final de cada temporada da sua carreira
                    </p>
                  </div>
                  {onOpenAnnualAwards && (seasonState.annualAwards || []).length > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenAnnualAwards()}
                      className="rounded-sm border border-amber-500 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                    >
                      Abrir Galeria Completa (11 Prêmios)
                    </button>
                  )}
                </div>
                {(seasonState.annualAwards || []).length === 0 ? (
                  <p className="py-4 text-center text-slate-500 border border-slate-200 bg-slate-50">
                    Conclua a primeira temporada para registrar o vencedor da Bola de Ouro e os 11 prêmios anuais.
                  </p>
                ) : (
                  <div className="max-h-64 overflow-y-auto border border-slate-300">
                    <table className="w-full border-collapse text-left">
                      <thead className="sticky top-0 ps2-header-bar text-white font-bold">
                        <tr>
                          <th className="px-2.5 py-2 w-16 text-center">Ano</th>
                          <th className="px-2.5 py-2">Bola de Ouro</th>
                          <th className="px-2.5 py-2">Melhor Brasileirão</th>
                          <th className="px-2.5 py-2">Artilheiro</th>
                          <th className="px-2.5 py-2">Melhor Técnico</th>
                          {onOpenAnnualAwards && <th className="px-2.5 py-2 text-center">Cerimônia</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {(seasonState.annualAwards || []).map((aw, idx) => (
                          <tr
                            key={aw.year}
                            className={`border-b border-slate-200 ${
                              idx === 0
                                ? 'bg-amber-50'
                                : idx % 2 === 0
                                ? 'bg-white'
                                : 'bg-[#F1F5F9]'
                            }`}
                          >
                            <td className="px-2.5 py-1.5 text-center font-mono font-bold text-slate-900">
                              {aw.year}
                            </td>
                            <td className="px-2.5 py-1.5">
                              <strong className="text-slate-900">{aw.ballonDor.playerName}</strong>
                              <span className="block text-[10px] text-slate-500">
                                {aw.ballonDor.clubName} ({aw.ballonDor.goals}G/{aw.ballonDor.assists}A)
                              </span>
                            </td>
                            <td className="px-2.5 py-1.5 text-slate-700">
                              {aw.bestSerieA ? (
                                <>
                                  <span className="font-semibold">{aw.bestSerieA.playerName}</span>
                                  <span className="block text-[10px] text-slate-500">
                                    {aw.bestSerieA.clubName}
                                  </span>
                                </>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td className="px-2.5 py-1.5 text-slate-700">
                              <span className="font-semibold">{aw.topScorer.playerName}</span>
                              <span className="block font-mono text-[10px] text-emerald-700 font-bold">
                                {aw.topScorer.goals} gols
                              </span>
                            </td>
                            <td className="px-2.5 py-1.5 text-slate-700">
                              <span className="font-semibold">{aw.bestCoach.coachName}</span>
                              <span className="block text-[10px] text-slate-500">
                                {aw.bestCoach.clubName}
                              </span>
                            </td>
                            {onOpenAnnualAwards && (
                              <td className="px-2.5 py-1.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => onOpenAnnualAwards(aw.year)}
                                  className="rounded-sm border border-amber-400 bg-white px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                                >
                                  Ver 11 Prêmios
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Maiores Vencedores da História */}
              <div className="border-t border-slate-300 pt-4 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Maiores Vencedores da Bola de Ouro (1956–2025)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ballonDorTitleCounts.slice(0, 12).map((bw) => (
                    <div
                      key={bw.winner}
                      className="flex items-center justify-between border border-amber-300 bg-amber-50 px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#0F172A] truncate">{bw.winner}</p>
                        <p className="text-[10px] text-slate-600">{bw.nationality}</p>
                      </div>
                      <span className="ml-2 shrink-0 rounded-sm bg-amber-600 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                        {bw.titles}x
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lista Completa 1956-2025 */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Todos os Vencedores Desde a Criação (1956–2025)
                </h4>
                <div className="max-h-72 overflow-y-auto border border-slate-300">
                  <table className="w-full border-collapse text-left">
                    <thead className="sticky top-0 ps2-header-bar text-white font-bold">
                      <tr>
                        <th className="px-2.5 py-2 w-16 text-center">Ano</th>
                        <th className="px-2.5 py-2">Vencedor</th>
                        <th className="px-2.5 py-2">Nacionalidade</th>
                        <th className="px-2.5 py-2">Clube</th>
                      </tr>
                    </thead>
                    <tbody>
                      {BALLON_DOR_HISTORY.map((b, idx) => (
                        <tr
                          key={b.year}
                          className={`border-b border-slate-200 ${
                            idx % 2 === 0 ? 'bg-white' : 'bg-[#F1F5F9]'
                          }`}
                        >
                          <td className="px-2.5 py-1.5 text-center font-mono font-bold text-slate-900">
                            {b.year}
                          </td>
                          <td className="px-2.5 py-1.5 font-bold">{b.winner}</td>
                          <td className="px-2.5 py-1.5 text-slate-700">{b.nationality}</td>
                          <td className="px-2.5 py-1.5 text-slate-700">{b.club}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'transfers' && (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="ps2-header-bar text-white font-bold">
                  <th className="px-2.5 py-2">Data</th>
                  <th className="px-2.5 py-2">Atleta</th>
                  <th className="px-2.5 py-2">Origem</th>
                  <th className="px-2.5 py-2">Destino</th>
                  <th className="px-2.5 py-2 text-right">Valor</th>
                </tr>
              </thead>
              <tbody>
                {seasonState.transfers.slice(0, 50).map((t) => (
                  <tr key={t.id} className="border-b border-slate-200">
                    <td className="px-2.5 py-1.5 font-mono">{formatDateBR(t.date)}</td>
                    <td className="px-2.5 py-1.5 font-bold">{t.playerName}</td>
                    <td className="px-2.5 py-1.5 text-slate-600">{t.fromClubName}</td>
                    <td className="px-2.5 py-1.5 font-semibold text-slate-900">{t.toClubName}</td>
                    <td className="px-2.5 py-1.5 text-right font-mono font-bold">
                      {formatCurrency(t.fee, currencySymbol)}
                    </td>
                  </tr>
                ))}
                {seasonState.transfers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      Nenhuma transferência registrada nesta temporada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {tab === 'h2h' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 border border-slate-300 bg-[#F1F5F9] p-3">
                <span className="font-bold">Adversário para comparar contra {userClub?.shortName || 'seu clube'}:</span>
                <select
                  value={h2hOpponentId}
                  onChange={(e) => setH2hOpponentId(e.target.value)}
                  className="rounded-sm border border-slate-400 bg-white px-2.5 py-1.5 font-semibold"
                >
                  {sortedClubOptions
                    .filter((c) => c.id !== userClub?.id)
                    .slice(0, 80)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-4 gap-3 text-center">
                <div className="border border-slate-300 p-3 bg-emerald-50">
                  <span className="text-slate-600 block">Vitórias</span>
                  <strong className="font-mono text-xl text-emerald-700">{h2hData.wins}</strong>
                </div>
                <div className="border border-slate-300 p-3 bg-slate-50">
                  <span className="text-slate-600 block">Empates</span>
                  <strong className="font-mono text-xl">{h2hData.draws}</strong>
                </div>
                <div className="border border-slate-300 p-3 bg-red-50">
                  <span className="text-slate-600 block">Derrotas</span>
                  <strong className="font-mono text-xl text-red-700">{h2hData.losses}</strong>
                </div>
                <div className="border border-slate-300 p-3 bg-slate-100">
                  <span className="text-slate-600 block">Gols (GP - GC)</span>
                  <strong className="font-mono text-xl text-slate-900">
                    {h2hData.gf} - {h2hData.ga}
                  </strong>
                </div>
              </div>

              {h2hData.matches.length === 0 ? (
                <p className="py-6 text-center text-slate-500 border border-slate-200">
                  Ainda não houve confrontos disputados contra este adversário neste save.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {h2hData.matches.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between border border-slate-200 px-3 py-1.5"
                    >
                      <span className="font-mono text-slate-500">{formatDateBR(m.date)}</span>
                      <span className="font-semibold">
                        {clubsMap.get(m.homeClubId)?.shortName} {m.homeGoals} x {m.awayGoals}{' '}
                        {clubsMap.get(m.awayClubId)?.shortName}
                      </span>
                      <span className="text-slate-600">{m.competitionName}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
