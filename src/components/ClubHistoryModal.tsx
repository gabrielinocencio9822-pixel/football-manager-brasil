import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Crown,
  Landmark,
  Shield,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { Club, Player, PlayerCareerRecord, SeasonState } from '../types/game';
import { COUNTRIES, DIVISIONS } from '../data/countriesAndLeagues';
import { resolveClubManager } from '../data/realYouthAndManagers2026';
import { getClubTheme } from '../utils/clubTheme';
import { formatCurrency } from '../utils/formatters';
import { buildClubTrophyGallery } from '../utils/trophyHelpers';
import { getPlayerCareerTotalGoals } from '../engine/careerRecordsEngine';
import { ClubBadge } from './ClubBadge';
import { TrophyArt } from './TrophyArt';
import { PlayerStarBadge } from './PlayerStarBadge';

interface ClubHistoryModalProps {
  clubs: Club[];
  players: Player[];
  seasonState: SeasonState;
  initialClubId: string;
  userClubId?: string | null;
  userCoachName?: string;
  currencySymbol?: string;
  onSelectPlayer?: (playerId: string) => void;
  onClose: () => void;
}

type ClubHistoryTab = 'trophies' | 'seasons' | 'legends';

export const ClubHistoryModal: React.FC<ClubHistoryModalProps> = ({
  clubs,
  players,
  seasonState,
  initialClubId,
  userClubId,
  userCoachName = 'Técnico',
  currencySymbol = 'R$',
  onSelectPlayer,
  onClose,
}) => {
  const [selectedClubId, setSelectedClubId] = useState<string>(
    initialClubId || userClubId || clubs[0]?.id || ''
  );
  const [tab, setTab] = useState<ClubHistoryTab>('trophies');
  const [clubFilter, setClubFilter] = useState('');

  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);
  const activePlayersMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const selectedClub = clubsMap.get(selectedClubId) || clubs[0];
  const theme = useMemo(() => getClubTheme(selectedClub), [selectedClub]);

  const sortedClubs = useMemo(() => {
    const q = clubFilter.trim().toLowerCase();
    return clubs
      .filter((c) => {
        if (!q) return c.divisionId !== 'reserve_pool' || c.id === userClubId;
        return c.name.toLowerCase().includes(q) || c.shortName.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (a.id === userClubId) return -1;
        if (b.id === userClubId) return 1;
        return b.reputation - a.reputation;
      })
      .slice(0, 160);
  }, [clubs, clubFilter, userClubId]);

  const clubHistory = useMemo(
    () => (selectedClub ? seasonState.clubHistories?.[selectedClub.id] : undefined),
    [seasonState.clubHistories, selectedClub]
  );

  const trophyGallery = useMemo(
    () => (selectedClub ? buildClubTrophyGallery(selectedClub, seasonState) : []),
    [selectedClub, seasonState]
  );

  const totalTitles = useMemo(
    () => trophyGallery.reduce((acc, t) => acc + t.count, 0),
    [trophyGallery]
  );

  const participations = useMemo(() => {
    if (!clubHistory) return [];
    return Object.values(clubHistory.participations || {}).sort(
      (a, b) => b.count - a.count || a.competitionName.localeCompare(b.competitionName)
    );
  }, [clubHistory]);

  const seasonsSorted = useMemo(() => {
    if (!clubHistory) return [];
    return [...(clubHistory.seasons || [])].sort((a, b) => b.year - a.year);
  }, [clubHistory]);

  const promoRelegationsSorted = useMemo(() => {
    if (!clubHistory) return [];
    return [...(clubHistory.promoRelegations || [])].sort((a, b) => b.year - a.year);
  }, [clubHistory]);

  // All-time scorers & most-capped players specifically for this club (active + transferred + retired)
  const clubPlayerRecords = useMemo(() => {
    if (!selectedClub) return [];
    const records = Object.values(seasonState.careerPlayerRecords || {});
    const list: {
      record: PlayerCareerRecord;
      clubGoals: number;
      clubAssists: number;
      clubMatches: number;
      isCurrentSquad: boolean;
    }[] = [];

    for (const rec of records) {
      const clubStat = rec.goalsByClub?.[selectedClub.id];
      const activePl = activePlayersMap.get(rec.playerId);
      const isCurrent = Boolean(activePl && activePl.clubId === selectedClub.id);
      if (!clubStat && !isCurrent) continue;
      const g = clubStat?.goals || 0;
      const a = clubStat?.assists || 0;
      const m = clubStat?.matches || 0;
      if (g === 0 && a === 0 && m === 0 && !isCurrent) continue;
      list.push({
        record: rec,
        clubGoals: g,
        clubAssists: a,
        clubMatches: m,
        isCurrentSquad: isCurrent,
      });
    }

    return list;
  }, [selectedClub, seasonState.careerPlayerRecords, activePlayersMap]);

  const clubTopScorers = useMemo(() => {
    return [...clubPlayerRecords]
      .filter((item) => item.clubGoals > 0)
      .sort(
        (a, b) =>
          b.clubGoals - a.clubGoals ||
          b.clubAssists - a.clubAssists ||
          b.clubMatches - a.clubMatches
      )
      .slice(0, 30);
  }, [clubPlayerRecords]);

  const clubIdols = useMemo(() => {
    const scored = clubPlayerRecords.map((item) => {
      const titlesWithClub = (item.record.titleHistory || []).filter(
        (t) => t.clubId === selectedClub?.id
      ).length;
      const tierBonus =
        item.record.starTier === 'red'
          ? 70
          : item.record.starTier === 'gold'
            ? 45
            : item.record.starTier === 'silver'
              ? 20
              : 0;
      const idolScore =
        item.clubGoals * 3.5 +
        item.clubAssists * 2.2 +
        item.clubMatches * 0.9 +
        titlesWithClub * 40 +
        tierBonus +
        (item.record.overall >= 80 ? item.record.overall - 70 : 0);
      return { ...item, titlesWithClub, idolScore };
    });

    return scored
      .filter((i) => i.idolScore > 0)
      .sort((a, b) => b.idolScore - a.idolScore)
      .slice(0, 12);
  }, [clubPlayerRecords, selectedClub?.id]);

  const currentSquad = useMemo(() => {
    if (!selectedClub) return [];
    return players.filter((p) => p.clubId === selectedClub.id).sort((a, b) => b.overall - a.overall);
  }, [players, selectedClub]);

  const bestSeasonFinish = useMemo(() => {
    const withPos = seasonsSorted.filter((s) => s.position > 0);
    if (withPos.length === 0) return null;
    return withPos.reduce((best, cur) => {
      if (cur.divisionId === 'bra_a' && best.divisionId !== 'bra_a') return cur;
      if (cur.divisionId !== 'bra_a' && best.divisionId === 'bra_a') return best;
      return cur.position < best.position ? cur : best;
    });
  }, [seasonsSorted]);

  const clubManager = useMemo(() => {
    if (!selectedClub) return null;
    return resolveClubManager(
      selectedClub,
      userClubId === selectedClub.id
        ? {
            currentClubId: userClubId,
            coach: {
              name: userCoachName,
              nationality: 'Brasil',
              reputationScore: 75,
              careerStats: { titles: 0 },
            },
          }
        : null,
      seasonState
    );
  }, [selectedClub, userClubId, userCoachName, seasonState]);

  const divisionObj = selectedClub
    ? DIVISIONS.find((d) => d.id === selectedClub.divisionId)
    : undefined;
  const countryObj = selectedClub
    ? COUNTRIES.find((c) => c.id === selectedClub.countryId)
    : undefined;

  if (!selectedClub) return null;

  return (
    <div
      className="fixed inset-0 z-[72] flex items-center justify-center bg-black/80 p-2 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[93vh] overflow-hidden rounded-xl border club-border-accent club-workspace-bg text-slate-100 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Title Bar */}
        <div
          className="ps2-header-bar px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b"
          style={{ borderBottomColor: theme.uiAccent }}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <ClubBadge
              crest={selectedClub.crest}
              shortName={selectedClub.shortName}
              clubId={selectedClub.id}
              size={50}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white truncate">
                  História do Clube · {selectedClub.name}
                </h2>
                <span className="rounded club-bg-soft border club-border-accent px-2 py-0.5 text-[11px] font-bold club-text-accent">
                  {divisionObj?.shortName || 'Regional'} · {countryObj?.name || 'Mundo'}
                </span>
              </div>
              <p className="text-xs text-slate-300 truncate">
                Estádio {selectedClub.stadiumName} (Cap.{' '}
                {selectedClub.stadiumCapacity.toLocaleString('pt-BR')}) · Técnico:{' '}
                <strong className="text-white">{clubManager?.name || '-'}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <input
              type="text"
              value={clubFilter}
              onChange={(e) => setClubFilter(e.target.value)}
              placeholder="Filtrar clube..."
              className="w-36 rounded-sm border border-slate-700 club-card-header px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
            />
            <select
              value={selectedClub.id}
              onChange={(e) => setSelectedClubId(e.target.value)}
              aria-label="Selecionar clube"
              className="max-w-[220px] rounded-sm border border-slate-700 club-card-header px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              {sortedClubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id === userClubId ? `★ ${c.name}` : c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar história do clube"
              className="rounded-lg border border-slate-700 club-card-header p-2 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Summary KPIs + Tabs */}
        <div className="club-card-header px-5 py-3 border-b border-slate-800 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="ps2-panel-dark rounded-sm px-3 py-2 border border-slate-800">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                Total de Títulos
              </span>
              <strong className="font-mono text-lg font-extrabold text-amber-300 tabular-nums">
                {totalTitles}
              </strong>
            </div>
            <div className="ps2-panel-dark rounded-sm px-3 py-2 border border-slate-800">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                Temporadas Arquivadas
              </span>
              <strong className="font-mono text-lg font-extrabold text-white tabular-nums">
                {seasonsSorted.length}
              </strong>
            </div>
            <div className="ps2-panel-dark rounded-sm px-3 py-2 border border-slate-800">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                Melhor Campanha no Save
              </span>
              <strong className="font-mono text-sm font-bold club-text-accent tabular-nums">
                {bestSeasonFinish
                  ? `${bestSeasonFinish.position}º (${bestSeasonFinish.divisionName} ${bestSeasonFinish.year})`
                  : '1ª Temporada'}
              </strong>
            </div>
            <div className="ps2-panel-dark rounded-sm px-3 py-2 border border-slate-800">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                Acessos / Rebaixamentos
              </span>
              <strong className="font-mono text-sm font-bold text-slate-100 tabular-nums">
                {promoRelegationsSorted.filter((p) => p.type === 'Acesso').length} acessos ·{' '}
                {promoRelegationsSorted.filter((p) => p.type === 'Rebaixamento').length} quedas
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['trophies', 'Galeria de Troféus & Competições', Trophy],
                ['seasons', 'Histórico por Temporada & Divisões', BarChart3],
                ['legends', 'Artilheiros, Ídolos & Recordes', Crown],
              ] as const
            ).map(([tId, label, Icon]) => {
              const active = tab === tId;
              return (
                <button
                  key={tId}
                  type="button"
                  onClick={() => setTab(tId)}
                  style={
                    active
                      ? { backgroundColor: theme.primaryButtonBg, color: theme.primaryButtonText }
                      : undefined
                  }
                  className={`inline-flex items-center gap-2 rounded-sm px-3.5 py-2 text-xs font-bold cursor-pointer border ${
                    active
                      ? 'border-amber-300/60'
                      : 'border-slate-700 club-card text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'trophies' && (
            <>
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 inline-flex items-center gap-1.5">
                    <Trophy className="h-4 w-4" />
                    Galeria Permanente de Troféus ({totalTitles} conquistas)
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Orçamento atual: {formatCurrency(selectedClub.budget, currencySymbol)}
                  </span>
                </div>

                {trophyGallery.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 club-card p-8 text-center text-xs text-slate-400">
                    Nenhum troféu oficial registrado para {selectedClub.name} até o momento.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {trophyGallery.map((t, idx) => (
                      <div
                        key={`${t.title}_${idx}`}
                        className={`rounded-lg border p-3.5 flex flex-col items-center justify-between text-center gap-2 ${
                          t.isSimulated
                            ? 'border-emerald-500/60 bg-emerald-950/20'
                            : 'border-slate-700/80 club-card'
                        }`}
                      >
                        <p className="text-xs font-bold text-white line-clamp-2 min-h-[2rem] flex items-center">
                          {t.title}
                        </p>
                        <div className="rounded-md bg-slate-900/80 border border-slate-800 px-4 py-2">
                          <TrophyArt competitionName={t.title} size={58} isSim={t.isSimulated} />
                        </div>
                        <div className="space-y-0.5 w-full">
                          <span className="font-mono text-lg font-extrabold text-amber-300 block tabular-nums">
                            {t.count}x
                          </span>
                          {t.years.length > 0 && (
                            <p className="font-mono text-[10px] text-slate-300 break-words leading-tight">
                              {t.years.join(', ')}
                            </p>
                          )}
                          <span
                            className={`block text-[10px] font-semibold ${
                              t.isSimulated ? 'text-emerald-300' : 'text-slate-400'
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
              </section>

              <section className="space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 inline-flex items-center gap-1.5">
                  <Landmark className="h-4 w-4 club-text-accent" />
                  Participações em Competições no Save
                </h3>
                {participations.length === 0 ? (
                  <p className="rounded-lg border border-slate-800 club-card p-4 text-xs text-slate-400">
                    As participações são registradas automaticamente ao final de cada temporada.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {participations.map((part) => (
                      <div
                        key={part.competitionId}
                        className="ps2-panel-dark rounded-sm border border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{part.competitionName}</p>
                          <p className="font-mono text-[10px] text-slate-400 truncate">
                            Anos: {part.years.join(', ')}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-extrabold club-text-accent tabular-nums shrink-0">
                          {part.count}x
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {tab === 'seasons' && (
            <div className="space-y-5">
              <section className="space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Histórico Temporada a Temporada ({seasonsSorted.length})
                </h3>
                {seasonsSorted.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 club-card p-8 text-center text-xs text-slate-400">
                    Nenhuma temporada encerrada ainda para {selectedClub.name}. Conclua a temporada atual para arquivar a campanha.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-800">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="ps2-header-bar text-slate-200 font-bold">
                          <th className="px-3 py-2 text-center">Ano</th>
                          <th className="px-3 py-2">Divisão</th>
                          <th className="px-3 py-2 text-center">Pos.</th>
                          <th className="px-2.5 py-2 text-center">J</th>
                          <th className="px-2.5 py-2 text-center">V</th>
                          <th className="px-2.5 py-2 text-center">E</th>
                          <th className="px-2.5 py-2 text-center">D</th>
                          <th className="px-2.5 py-2 text-center">GP:GC</th>
                          <th className="px-3 py-2 text-center">Pts</th>
                          <th className="px-3 py-2">Desfecho</th>
                        </tr>
                      </thead>
                      <tbody>
                        {seasonsSorted.map((s) => (
                          <tr
                            key={`${s.year}_${s.divisionId}`}
                            className="border-t border-slate-800/80 club-card hover:brightness-110"
                          >
                            <td className="px-3 py-2 text-center font-mono font-bold text-white tabular-nums">
                              {s.year}
                            </td>
                            <td className="px-3 py-2 font-semibold text-slate-200">
                              {s.divisionName}
                            </td>
                            <td className="px-3 py-2 text-center font-mono font-extrabold text-amber-300 tabular-nums">
                              {s.position > 0 ? `${s.position}º/${s.totalTeams}` : '-'}
                            </td>
                            <td className="px-2.5 py-2 text-center font-mono tabular-nums">
                              {s.played}
                            </td>
                            <td className="px-2.5 py-2 text-center font-mono text-emerald-300 tabular-nums">
                              {s.wins}
                            </td>
                            <td className="px-2.5 py-2 text-center font-mono text-slate-300 tabular-nums">
                              {s.draws}
                            </td>
                            <td className="px-2.5 py-2 text-center font-mono text-rose-300 tabular-nums">
                              {s.losses}
                            </td>
                            <td className="px-2.5 py-2 text-center font-mono tabular-nums">
                              {s.goalsFor}:{s.goalsAgainst}
                            </td>
                            <td className="px-3 py-2 text-center font-mono font-bold text-white tabular-nums">
                              {s.points}
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                                  s.outcome === 'Campeão'
                                    ? 'bg-amber-500/25 text-amber-300 border border-amber-400/40'
                                    : s.outcome === 'Acesso'
                                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                                      : s.outcome === 'Rebaixado'
                                        ? 'bg-rose-500/25 text-rose-300 border border-rose-400/40'
                                        : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {s.outcome}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Histórico de Acessos e Rebaixamentos
                </h3>
                {promoRelegationsSorted.length === 0 ? (
                  <p className="rounded-lg border border-slate-800 club-card p-4 text-xs text-slate-400">
                    Sem movimentações de divisão registradas neste save até o momento.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {promoRelegationsSorted.map((pr, idx) => (
                      <div
                        key={`${pr.year}_${pr.fromDivisionId}_${pr.toDivisionId}_${idx}`}
                        className={`rounded-sm border p-3 flex items-center justify-between gap-3 text-xs ${
                          pr.type === 'Acesso'
                            ? 'border-emerald-500/40 bg-emerald-950/25'
                            : 'border-rose-500/40 bg-rose-950/25'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {pr.type === 'Acesso' ? (
                            <ArrowUpRight className="h-4 w-4 text-emerald-400 shrink-0" />
                          ) : (
                            <ArrowDownRight className="h-4 w-4 text-rose-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-white">
                              {pr.type} · {pr.year}
                            </p>
                            <p className="text-[11px] text-slate-300 truncate">
                              {pr.fromDivisionName} → {pr.toDivisionName}
                            </p>
                          </div>
                        </div>
                        {pr.position > 0 && (
                          <span className="font-mono font-bold text-slate-200 tabular-nums shrink-0">
                            {pr.position}º lugar
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {tab === 'legends' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* All-Time Club Top Scorers */}
              <section className="lg:col-span-7 space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 inline-flex items-center gap-1.5">
                  <Target className="h-4 w-4" />
                  Maiores Artilheiros do Clube no Save
                </h3>
                {clubTopScorers.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 club-card p-6 text-center text-xs text-slate-400">
                    Nenhum gol computado ainda pelo {selectedClub.name}.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-800">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="ps2-header-bar text-slate-200 font-bold">
                          <th className="px-2.5 py-2 text-center w-9">#</th>
                          <th className="px-2.5 py-2">Jogador</th>
                          <th className="px-2 py-2 text-center">Pos</th>
                          <th className="px-2 py-2 text-center">Jogos</th>
                          <th className="px-2 py-2 text-center">Assist.</th>
                          <th className="px-2.5 py-2 text-right">Gols</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clubTopScorers.map((item, idx) => {
                          const canInspect = Boolean(
                            onSelectPlayer && activePlayersMap.has(item.record.playerId)
                          );
                          return (
                            <tr
                              key={item.record.playerId}
                              className="border-t border-slate-800/80 club-card"
                            >
                              <td className="px-2.5 py-2 text-center font-mono font-bold text-amber-300">
                                {idx + 1}
                              </td>
                              <td className="px-2.5 py-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <PlayerStarBadge tier={item.record.starTier} size={12} />
                                  <button
                                    type="button"
                                    disabled={!canInspect}
                                    onClick={() => canInspect && onSelectPlayer?.(item.record.playerId)}
                                    className={`font-bold text-white truncate text-left ${
                                      canInspect ? 'hover:underline cursor-pointer' : ''
                                    }`}
                                  >
                                    {item.record.name}
                                  </button>
                                  {item.record.retired && (
                                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-400 shrink-0">
                                      Aposentado
                                    </span>
                                  )}
                                  {!item.record.retired && !item.isCurrentSquad && (
                                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-400 shrink-0">
                                      Ex-atleta
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-2 py-2 text-center font-mono text-slate-300">
                                {item.record.primaryPosition}
                              </td>
                              <td className="px-2 py-2 text-center font-mono tabular-nums">
                                {item.clubMatches}
                              </td>
                              <td className="px-2 py-2 text-center font-mono text-sky-300 tabular-nums">
                                {item.clubAssists}
                              </td>
                              <td className="px-2.5 py-2 text-right font-mono font-extrabold text-emerald-300 tabular-nums">
                                {item.clubGoals}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Club Idols & Records */}
              <section className="lg:col-span-5 space-y-4">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-200 inline-flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-amber-400" />
                    Ídolos &amp; Referências do Clube
                  </h3>
                  {clubIdols.length === 0 ? (
                    <div className="rounded-lg border border-slate-800 club-card p-4 text-xs text-slate-400 space-y-2">
                      <p>Principais destaques atuais do elenco:</p>
                      {currentSquad.slice(0, 5).map((pl) => (
                        <div key={pl.id} className="flex items-center justify-between text-white">
                          <span className="font-semibold">{pl.name}</span>
                          <span className="font-mono text-amber-300">OVR {pl.overall}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {clubIdols.map((item) => (
                        <div
                          key={`idol_${item.record.playerId}`}
                          className="ps2-panel-dark rounded-sm border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <PlayerStarBadge tier={item.record.starTier} size={13} />
                            <div className="min-w-0">
                              <p className="font-bold text-white truncate">
                                {item.record.name}
                                {item.record.retired ? ' (Lenda)' : ''}
                              </p>
                              <p className="text-[10px] text-slate-400 font-mono tabular-nums">
                                {item.clubMatches}J · {item.clubGoals}G · {item.clubAssists}A ·{' '}
                                {item.titlesWithClub} título(s) aqui
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[11px] font-bold club-text-accent shrink-0">
                            {getPlayerCareerTotalGoals(item.record)}G carr.
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Records Card */}
                <div className="ps2-panel rounded-sm p-3.5 space-y-2 text-xs">
                  <h4 className="font-bold text-white inline-flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5 club-text-accent" />
                    Recordes &amp; Dados Históricos
                  </h4>
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Reputação Mundial</span>
                      <strong className="font-mono text-white">{selectedClub.reputation}/100</strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Torcida Estimada</span>
                      <strong className="font-mono text-white">
                        {selectedClub.fanCount.toLocaleString('pt-BR')}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Artilheiro pelo Clube</span>
                      <strong className="text-amber-300 truncate">
                        {clubTopScorers[0]
                          ? `${clubTopScorers[0].record.name} (${clubTopScorers[0].clubGoals}G)`
                          : '-'}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Mais Jogos pelo Clube</span>
                      <strong className="text-white truncate">
                        {(() => {
                          const topCap = [...clubPlayerRecords].sort(
                            (a, b) => b.clubMatches - a.clubMatches
                          )[0];
                          return topCap ? `${topCap.record.name} (${topCap.clubMatches}J)` : '-';
                        })()}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <Users className="h-3 w-3" /> Elenco Atual
                      </span>
                      <strong className="font-mono text-white">{currentSquad.length} atletas</strong>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
