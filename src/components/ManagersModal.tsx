import React, { useMemo, useState } from 'react';
import { Award, Plus, Trash2, Trophy, Users, X } from 'lucide-react';
import { CareerSave, Club, CustomAIManager, SeasonState } from '../types/game';
import { formatDateBR } from '../utils/formatters';
import { getClubTheme } from '../utils/clubTheme';
import { getRealManagerForClub, resolveClubManager } from '../data/realYouthAndManagers2026';
import { COUNTRIES } from '../data/countriesAndLeagues';
import { getActiveCoachIndex, getHumanCoaches, MAX_HUMAN_COACHES } from '../utils/multiCoach';
import { ClubBadge } from './ClubBadge';

export type ManagersModalTab = 'ranking' | 'manage' | 'switches' | 'trophies';

interface ManagersModalProps {
  save: CareerSave;
  clubs: Club[];
  seasonState: SeasonState;
  initialTab?: ManagersModalTab;
  onAddAIManager: (manager: CustomAIManager) => void;
  onRemoveAIManager: (managerId: string) => void;
  onAddHumanCoach?: (name: string, nationality: string, clubId: string | null) => void;
  onSwitchHumanCoach?: (index: number) => void;
  onRemoveHumanCoach?: (coachId: string) => void;
  onOpenStaffSection: () => void;
  onClose: () => void;
}

export const ManagersModal: React.FC<ManagersModalProps> = ({
  save,
  clubs,
  seasonState,
  initialTab = 'ranking',
  onAddAIManager,
  onRemoveAIManager,
  onAddHumanCoach,
  onSwitchHumanCoach,
  onRemoveHumanCoach,
  onOpenStaffSection,
  onClose,
}) => {
  const [tab, setTab] = useState<ManagersModalTab>(initialTab);
  const [createKind, setCreateKind] = useState<'human' | 'ai'>('human');
  const [newName, setNewName] = useState('');
  const [newNat, setNewNat] = useState('Brasil');
  const [newClubId, setNewClubId] = useState<string>('');
  const [newRep, setNewRep] = useState(75);
  const [rankingSearch, setRankingSearch] = useState('');
  const [rankingCountryFilter, setRankingCountryFilter] = useState('ALL');

  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);
  const userClub = save.currentClubId ? clubsMap.get(save.currentClubId) || null : null;
  const theme = useMemo(() => getClubTheme(userClub), [userClub]);

  const humanCoaches = useMemo(() => getHumanCoaches(save), [save]);
  const activeCoachIdx = useMemo(() => getActiveCoachIndex(save), [save]);
  const customManagers = useMemo(() => seasonState.aiManagers || [], [seasonState.aiManagers]);

  const rankedManagers = useMemo(() => {
    const humanClubIds = new Set(humanCoaches.map((h) => h.currentClubId).filter(Boolean) as string[]);
    const customClubIds = new Set(customManagers.map((m) => m.clubId).filter(Boolean) as string[]);
    const allLeagueClubs = clubs
      .filter(
        (c) =>
          !humanClubIds.has(c.id) &&
          c.divisionId !== 'reserve_pool' &&
          !customClubIds.has(c.id)
      )
      .sort((a, b) => b.reputation - a.reputation);

    const rows: {
      id: string;
      name: string;
      nationality: string;
      club: Club | null;
      reputation: number;
      titles: number;
      isUser?: boolean;
      isHuman?: boolean;
      isCustom?: boolean;
    }[] = [
      ...humanCoaches.map((slot, i) => ({
        id: slot.id,
        name: slot.coach.name,
        nationality: slot.coach.nationality,
        club: slot.currentClubId ? clubsMap.get(slot.currentClubId) || null : null,
        reputation: slot.coach.reputationScore,
        titles: slot.coach.careerStats.titles,
        isUser: i === activeCoachIdx,
        isHuman: true,
      })),
      ...customManagers.map((m) => ({
        id: m.id,
        name: m.name,
        nationality: m.nationality,
        club: m.clubId ? clubsMap.get(m.clubId) || null : null,
        reputation: m.reputation,
        titles: m.titles,
        isCustom: true,
      })),
    ];

    allLeagueClubs.forEach((club) => {
      const resolved = resolveClubManager(club, null, seasonState);
      const realMgr = resolved || getRealManagerForClub(club);
      const simWins = club.simulatedTitles.reduce((s, t) => s + t.count, 0);
      rows.push({
        id: `real_mgr_${club.id}`,
        name: realMgr.name,
        nationality: realMgr.nationality,
        club,
        reputation: realMgr.rep,
        titles: realMgr.titles + simWins,
      });
    });

    return rows.sort((a, b) => b.reputation - a.reputation || b.titles - a.titles);
  }, [activeCoachIdx, clubs, clubsMap, customManagers, humanCoaches, seasonState]);

  const filteredRankedManagers = useMemo(() => {
    const q = rankingSearch.trim().toLowerCase();
    return rankedManagers.filter((m) => {
      if (rankingCountryFilter !== 'ALL' && m.club?.countryId !== rankingCountryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        (m.club?.name.toLowerCase().includes(q) ?? false) ||
        (m.club?.shortName.toLowerCase().includes(q) ?? false) ||
        m.nationality.toLowerCase().includes(q)
      );
    });
  }, [rankedManagers, rankingCountryFilter, rankingSearch]);

  const switchHistory = useMemo(() => {
    const saved = seasonState.managerSwitches || [];
    const fromCoach = save.coach.jobHistory.map((j) => ({
      id: `job_sw_${j.id}`,
      date: j.startDate,
      coachName: save.coach.name,
      fromClubName: j.leaveReason || 'Mercado Livre',
      toClubName: j.entityName,
      reason: 'Contratação oficial',
    }));
    return [...saved, ...fromCoach].sort((a, b) => b.date.localeCompare(a.date));
  }, [seasonState.managerSwitches, save.coach]);

  const handleCreateManager = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    if (createKind === 'human' && onAddHumanCoach) {
      if (humanCoaches.length >= MAX_HUMAN_COACHES) return;
      onAddHumanCoach(newName.trim(), newNat.trim() || 'Brasil', newClubId || null);
      setNewName('');
      return;
    }
    onAddAIManager({
      id: `ai_mgr_${Date.now()}`,
      name: newName.trim(),
      nationality: newNat.trim() || 'Brasil',
      clubId: newClubId || null,
      reputation: newRep,
      titles: 0,
    });
    setNewName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="w-full max-w-4xl border-2 border-white/20 club-workspace-bg text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header Bar */}
        <div
          className="flex items-center justify-between px-4 py-2 border-b border-black/40"
          style={{ backgroundColor: theme.headerBarBg, color: theme.headerBarText }}
        >
          <div className="flex items-center gap-2 text-sm font-bold">
            <Award className="h-4 w-4 text-amber-300" />
            <span>Técnicos</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-6 w-10 flex items-center justify-center rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-300 text-xs font-bold text-[#0F172A] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Classic Brasfoot Sub-Menu Tabs matching t_a47fad38.png */}
        <div className="club-card-header px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/15">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                ['ranking', 'Ranking de técnicos'],
                ['manage', 'Adicionar/remover técnicos'],
                ['switches', 'Últimas trocas de técnicos'],
                ['trophies', 'Troféus do Técnico'],
              ] as [ManagersModalTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-sm font-bold cursor-pointer ${
                  tab === id
                    ? 'bg-white text-[#0F172A]'
                    : 'club-card text-slate-200 hover:brightness-125'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenStaffSection();
            }}
            className="inline-flex items-center gap-1.5 rounded-sm border border-amber-300/60 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/25 cursor-pointer"
          >
            <Users className="h-3.5 w-3.5" />
            Minha Comissão Técnica
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 bg-white text-[#0F172A]">
          {tab === 'ranking' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="text"
                  value={rankingSearch}
                  onChange={(e) => setRankingSearch(e.target.value)}
                  placeholder="Buscar técnico ou clube (ex: Abel, Flamengo, Real Madrid)..."
                  className="flex-1 min-w-[220px] rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A] club-focus"
                />
                <select
                  value={rankingCountryFilter}
                  onChange={(e) => setRankingCountryFilter(e.target.value)}
                  className="rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                >
                  <option value="ALL">Todos os Países ({rankedManagers.length})</option>
                  {COUNTRIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                  Exibindo {filteredRankedManagers.length}
                </span>
              </div>
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="ps2-header-bar text-white font-bold">
                    <th className="px-2.5 py-2 w-10 text-center">#</th>
                    <th className="px-2.5 py-2">Técnico</th>
                    <th className="px-2.5 py-2">Nacionalidade</th>
                    <th className="px-2.5 py-2">Clube Atual</th>
                    <th className="px-2.5 py-2 text-center">Títulos</th>
                    <th className="px-2.5 py-2 text-right">Pontuação</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRankedManagers.map((m, idx) => (
                    <tr
                      key={m.id}
                      style={
                        m.isUser
                          ? { backgroundColor: theme.headerBarBg, color: theme.headerBarText }
                          : undefined
                      }
                      className={`border-b border-slate-200 ${
                        m.isUser
                          ? 'font-bold'
                          : m.isHuman
                          ? 'bg-emerald-50 font-semibold text-emerald-900'
                          : idx % 2 === 0
                          ? 'bg-white'
                          : 'bg-[#F1F5F9]'
                      }`}
                    >
                      <td className="px-2.5 py-2 text-center font-mono font-bold tabular-nums">{idx + 1}</td>
                      <td className="px-2.5 py-2 font-semibold">
                        {m.name}{' '}
                        {m.isUser ? '(Ativo)' : m.isHuman ? '(Humano)' : m.isCustom ? '(Editado)' : ''}
                      </td>
                      <td className="px-2.5 py-2 text-slate-700">{m.nationality}</td>
                      <td className="px-2.5 py-2">
                        {m.club ? (
                          <div className="flex items-center gap-1.5">
                            <ClubBadge
                              crest={m.club.crest}
                              shortName={m.club.shortName}
                              clubId={m.club.id}
                              size={16}
                            />
                            <span>{m.club.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-500">Livre</span>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-center font-mono font-bold tabular-nums">{m.titles}</td>
                      <td className="px-2.5 py-2 text-right font-mono font-bold tabular-nums">
                        {m.reputation * 25 + m.titles * 120}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'manage' && (
            <div className="space-y-4">
              {/* Human Coaches (Up to 10 in same save) */}
              <div className="border border-slate-300 bg-slate-100 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    Técnicos Jogáveis neste Save ({humanCoaches.length}/{MAX_HUMAN_COACHES})
                  </h4>
                  <span className="text-[11px] text-slate-600">
                    Alterne ou adicione até 10 treinadores humanos no mesmo save
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {humanCoaches.map((slot, idx) => {
                    const cl = slot.currentClubId ? clubsMap.get(slot.currentClubId) : null;
                    const isActive = idx === activeCoachIdx;
                    return (
                      <div
                        key={slot.id}
                        className={`flex items-center justify-between gap-2 rounded-sm border px-3 py-2 text-xs ${
                          isActive
                            ? 'border-slate-800 bg-white shadow-sm'
                            : 'border-slate-300 bg-white/80'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {cl && (
                            <ClubBadge
                              crest={cl.crest}
                              shortName={cl.shortName}
                              clubId={cl.id}
                              size={22}
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-[#0F172A] truncate">
                              {slot.coach.name}{' '}
                              {isActive && (
                                <span className="text-[10px] font-mono text-emerald-700">
                                  [ATIVO]
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-600 truncate">
                              {cl ? cl.name : 'Sem Clube'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {!isActive && onSwitchHumanCoach && (
                            <button
                              type="button"
                              onClick={() => onSwitchHumanCoach(idx)}
                              style={{ backgroundColor: theme.headerBarBg, color: theme.headerBarText }}
                              className="rounded-sm px-2 py-1 text-[11px] font-bold hover:brightness-110 cursor-pointer"
                            >
                              Assumir
                            </button>
                          )}
                          {humanCoaches.length > 1 && onRemoveHumanCoach && (
                            <button
                              type="button"
                              onClick={() => onRemoveHumanCoach(slot.id)}
                              className="rounded-sm border border-red-300 bg-red-50 p-1 text-red-700 hover:bg-red-100 cursor-pointer"
                              title="Remover Técnico Humano"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={handleCreateManager}
                className="border border-slate-300 bg-[#F1F5F9] p-3 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#0F172A]">Tipo de Técnico:</span>
                  {onAddHumanCoach && (
                    <button
                      type="button"
                      onClick={() => setCreateKind('human')}
                      style={
                        createKind === 'human'
                          ? { backgroundColor: theme.headerBarBg, color: theme.headerBarText }
                          : undefined
                      }
                      className={`px-2.5 py-1 rounded-sm font-bold cursor-pointer ${
                        createKind === 'human'
                          ? ''
                          : 'bg-white border border-slate-300 text-slate-700'
                      }`}
                    >
                      Humano Jogável ({humanCoaches.length}/{MAX_HUMAN_COACHES})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCreateKind('ai')}
                    style={
                      createKind === 'ai'
                        ? { backgroundColor: theme.headerBarBg, color: theme.headerBarText }
                        : undefined
                    }
                    className={`px-2.5 py-1 rounded-sm font-bold cursor-pointer ${
                      createKind === 'ai'
                        ? ''
                        : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    Técnico IA (Rival)
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-4">
                    <label className="block font-bold mb-1">Nome do Técnico</label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Ex: Muricy Ramalho"
                      className="w-full rounded-sm border border-slate-400 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold mb-1">Nacionalidade</label>
                    <input
                      type="text"
                      value={newNat}
                      onChange={(e) => setNewNat(e.target.value)}
                      className="w-full rounded-sm border border-slate-400 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-bold mb-1">Clube Designado</label>
                    <select
                      value={newClubId}
                      onChange={(e) => setNewClubId(e.target.value)}
                      className="w-full rounded-sm border border-slate-400 bg-white px-2 py-1.5"
                    >
                      <option value="">Sem Clube</option>
                      {[...clubs]
                        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.shortName})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block font-bold mb-1">Rep.</label>
                    <input
                      type="number"
                      min={40}
                      max={99}
                      disabled={createKind === 'human'}
                      value={createKind === 'human' ? 68 : newRep}
                      onChange={(e) => setNewRep(Number(e.target.value))}
                      className="w-full rounded-sm border border-slate-400 bg-white px-2 py-1.5 font-mono disabled:opacity-60"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={createKind === 'human' && humanCoaches.length >= MAX_HUMAN_COACHES}
                      style={{ backgroundColor: theme.headerBarBg, color: theme.headerBarText }}
                      className="w-full inline-flex items-center justify-center gap-1 rounded-sm px-3 py-1.5 font-bold hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Adicionar
                    </button>
                  </div>
                </div>
              </form>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900">
                  Técnicos IA Adicionados neste Save ({customManagers.length})
                </h4>
                {customManagers.length === 0 ? (
                  <p className="text-xs text-slate-600 py-4 border border-slate-200 text-center">
                    Nenhum técnico IA adicional cadastrado.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 border border-slate-300">
                    {customManagers.map((m) => {
                      const cl = m.clubId ? clubsMap.get(m.clubId) : null;
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between px-3 py-2 text-xs bg-white"
                        >
                          <div>
                            <strong className="text-[#0F172A]">{m.name}</strong>{' '}
                            <span className="text-slate-500">
                              ({m.nationality} · Rep {m.reputation})
                            </span>
                            <p className="text-[11px] text-slate-600">
                              Clube: {cl ? cl.name : 'Sem Clube'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveAIManager(m.id)}
                            className="inline-flex items-center gap-1 rounded-sm border border-red-300 bg-red-50 px-2.5 py-1 font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remover
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'switches' && (
            <div className="space-y-2 text-xs">
              {switchHistory.length === 0 ? (
                <p className="py-8 text-center text-slate-500">
                  Nenhuma troca recente de técnicos registrada nesta temporada.
                </p>
              ) : (
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="ps2-header-bar text-white font-bold">
                      <th className="px-2.5 py-2">Data</th>
                      <th className="px-2.5 py-2">Técnico</th>
                      <th className="px-2.5 py-2">Saída / Origem</th>
                      <th className="px-2.5 py-2">Novo Clube</th>
                      <th className="px-2.5 py-2">Motivo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {switchHistory.map((sw) => (
                      <tr key={sw.id} className="border-b border-slate-200">
                        <td className="px-2.5 py-2 font-mono">{formatDateBR(sw.date)}</td>
                        <td className="px-2.5 py-2 font-bold">{sw.coachName}</td>
                        <td className="px-2.5 py-2 text-slate-600">{sw.fromClubName}</td>
                        <td className="px-2.5 py-2 font-semibold text-slate-900">{sw.toClubName}</td>
                        <td className="px-2.5 py-2 text-slate-600">{sw.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'trophies' && (
            <div className="space-y-4">
              <div className="border border-slate-300 bg-[#F1F5F9] p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{save.coach.name}</h3>
                  <p className="text-xs text-slate-600">
                    {save.coach.reputationTier} · {save.coach.careerStats.matches} jogos ·{' '}
                    {save.coach.careerStats.wins} vitórias
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 block">Total de Títulos</span>
                  <strong className="font-mono text-2xl text-amber-600">
                    {save.coach.careerStats.titles}
                  </strong>
                </div>
              </div>

              {save.coach.trophies.length === 0 ? (
                <div className="border border-slate-200 p-8 text-center text-xs text-slate-500">
                  <Trophy className="mx-auto h-10 w-10 text-amber-400 opacity-50 mb-2" />
                  Sua sala de troféus pessoal ainda está vazia. Conquiste títulos estaduais, nacionais ou continentais!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {save.coach.trophies.map((t) => (
                    <div
                      key={t.id}
                      className="border border-amber-300 bg-amber-50 p-3 flex items-center gap-3"
                    >
                      <Trophy className="h-8 w-8 text-amber-600 shrink-0" />
                      <div className="text-xs">
                        <p className="font-bold text-[#0F172A]">{t.competition}</p>
                        <p className="text-slate-700">{t.clubName}</p>
                        <p className="font-mono text-[11px] text-slate-500">{t.season}</p>
                      </div>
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
