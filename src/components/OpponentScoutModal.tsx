import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  Crosshair,
  Shield,
  Sparkles,
  Swords,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Club,
  MatchFixture,
  Player,
  PositionCode,
  SeasonState,
  TacticsConfig,
} from '../types/game';
import { DIVISIONS } from '../data/countriesAndLeagues';
import { formatCurrency } from '../utils/formatters';
import { sortStandingsRows } from '../engine/seasonEngine';
import { resolveClubManager } from '../data/realYouthAndManagers2026';
import { ClubBadge } from './ClubBadge';

interface OpponentScoutModalProps {
  userClub: Club;
  opponentClub: Club;
  userPlayers: Player[];
  opponentPlayers: Player[];
  userTactics: TacticsConfig;
  seasonState: SeasonState;
  fixture?: MatchFixture | null;
  currencySymbol?: string;
  onApplyTacticalPlan?: (patch: Partial<TacticsConfig>, planTitle: string) => void;
  onClose: () => void;
}

interface TacticalRecommendation {
  id: string;
  title: string;
  subtitle: string;
  reason: string;
  patch: Partial<TacticsConfig>;
}

function getSectorGroup(pos: PositionCode): 'GOL' | 'DEF' | 'MEI' | 'ATA' {
  if (pos === 'GOL') return 'GOL';
  if (pos === 'ZAG' || pos === 'LD' || pos === 'LE') return 'DEF';
  if (pos === 'VOL' || pos === 'MC' || pos === 'MEI') return 'MEI';
  return 'ATA';
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

export const OpponentScoutModal: React.FC<OpponentScoutModalProps> = ({
  userClub,
  opponentClub,
  userPlayers,
  opponentPlayers,
  userTactics,
  seasonState,
  fixture,
  currencySymbol = 'R$',
  onApplyTacticalPlan,
  onClose,
}) => {
  const division = DIVISIONS.find((d) => d.id === opponentClub.divisionId);
  const opponentManager = useMemo(
    () => resolveClubManager(opponentClub, null, seasonState),
    [opponentClub, seasonState]
  );

  // Opponent league standing & position
  const standingInfo = useMemo(() => {
    const raw = seasonState.standings[opponentClub.divisionId] || [];
    const sameGroup =
      opponentClub.divisionId === 'bra_d' && opponentClub.groupName
        ? raw.filter((r) => r.groupName === opponentClub.groupName)
        : raw;
    const sorted = sortStandingsRows(sameGroup, new Map());
    const idx = sorted.findIndex((r) => r.clubId === opponentClub.id);
    return {
      position: idx >= 0 ? idx + 1 : null,
      total: sorted.length,
      row: idx >= 0 ? sorted[idx] : null,
    };
  }, [seasonState.standings, opponentClub]);

  // Opponent recent fixtures & Home/Away splits
  const matchHistoryStats = useMemo(() => {
    const played = seasonState.fixtures
      .filter(
        (f) =>
          f.played &&
          (f.homeClubId === opponentClub.id || f.awayClubId === opponentClub.id)
      )
      .sort((a, b) => b.date.localeCompare(a.date));

    let homeW = 0;
    let homeD = 0;
    let homeL = 0;
    let awayW = 0;
    let awayD = 0;
    let awayL = 0;
    let gf = 0;
    let ga = 0;

    played.forEach((fx) => {
      const isHome = fx.homeClubId === opponentClub.id;
      const og = (isHome ? fx.homeGoals : fx.awayGoals) ?? 0;
      const cg = (isHome ? fx.awayGoals : fx.homeGoals) ?? 0;
      gf += og;
      ga += cg;
      if (isHome) {
        if (og > cg) homeW++;
        else if (og === cg) homeD++;
        else homeL++;
      } else {
        if (og > cg) awayW++;
        else if (og === cg) awayD++;
        else awayL++;
      }
    });

    return {
      playedCount: played.length,
      recent: played.slice(0, 5),
      avgGf: played.length > 0 ? (gf / played.length).toFixed(2) : '0.00',
      avgGa: played.length > 0 ? (ga / played.length).toFixed(2) : '0.00',
      homeRecord: `${homeW}V-${homeD}E-${homeL}D`,
      awayRecord: `${awayW}V-${awayD}E-${awayL}D`,
    };
  }, [seasonState.fixtures, opponentClub.id]);

  // Probable Opponent Starting XI (best available per sector)
  const opponentProbableXI = useMemo(() => {
    const available = opponentPlayers
      .filter((p) => p.injuryDaysLeft <= 0 && p.suspendedMatches <= 0)
      .sort((a, b) => b.overall - a.overall);
    const picked: Player[] = [];
    const used = new Set<string>();

    const pickRole = (predicate: (p: Player) => boolean, count: number) => {
      for (const p of available) {
        if (picked.length >= 11) break;
        if (!used.has(p.id) && predicate(p)) {
          picked.push(p);
          used.add(p.id);
          count--;
          if (count <= 0) break;
        }
      }
    };

    pickRole((p) => p.primaryPosition === 'GOL', 1);
    pickRole((p) => getSectorGroup(p.primaryPosition) === 'DEF', 4);
    pickRole((p) => getSectorGroup(p.primaryPosition) === 'MEI', 3);
    pickRole((p) => getSectorGroup(p.primaryPosition) === 'ATA', 3);
    pickRole(() => true, 11 - picked.length);

    return picked;
  }, [opponentPlayers]);

  // User active Starting XI
  const userXI = useMemo(() => {
    const map = new Map(userPlayers.map((p) => [p.id, p]));
    const starters = userTactics.starters
      .map((s) => map.get(s.playerId))
      .filter((p): p is Player => Boolean(p));
    return starters.length > 0 ? starters : userPlayers.slice(0, 11);
  }, [userPlayers, userTactics.starters]);

  // Sector averages comparison
  const sectors = useMemo(() => {
    const calc = (list: Player[]) => {
      const gk = avg(list.filter((p) => getSectorGroup(p.primaryPosition) === 'GOL').map((p) => p.overall));
      const def = avg(list.filter((p) => getSectorGroup(p.primaryPosition) === 'DEF').map((p) => p.overall));
      const mid = avg(list.filter((p) => getSectorGroup(p.primaryPosition) === 'MEI').map((p) => p.overall));
      const att = avg(list.filter((p) => getSectorGroup(p.primaryPosition) === 'ATA').map((p) => p.overall));
      const overall = avg(list.map((p) => p.overall));
      const avgFitness = avg(list.map((p) => p.fitness));
      const avgPace = avg(list.map((p) => p.attributes.physical.pace));
      return { gk, def, mid, att, overall, avgFitness, avgPace };
    };
    return {
      user: calc(userXI),
      opp: calc(opponentProbableXI),
    };
  }, [userXI, opponentProbableXI]);

  // Key Threats & Weaknesses
  const insights = useMemo(() => {
    const stats = seasonState.playerStats || {};
    const keyThreats = [...opponentProbableXI]
      .sort((a, b) => {
        const gA = (stats[a.id]?.goals || 0) * 3 + a.overall;
        const gB = (stats[b.id]?.goals || 0) * 3 + b.overall;
        return gB - gA;
      })
      .slice(0, 3);

    const strengths: string[] = [];
    const weaknesses: string[] = [];

    if (sectors.opp.att >= sectors.user.def + 2) {
      strengths.push(`Ataque perigoso (OVR ${sectors.opp.att} vs sua defesa ${sectors.user.def}).`);
    }
    if (sectors.opp.mid >= sectors.user.mid + 2) {
      strengths.push(`Meio-campo dominante na criação e posse (OVR ${sectors.opp.mid}).`);
    }
    if (sectors.opp.def >= 76) {
      strengths.push(`Sistema defensivo sólido (Defesa ${sectors.opp.def} / Goleiro ${sectors.opp.gk}).`);
    }
    if (strengths.length === 0) {
      strengths.push(`Time equilibrado na tabela (${opponentClub.reputation} de reputação).`);
    }

    if (sectors.opp.def <= sectors.user.att - 1) {
      weaknesses.push(`Zaga vulnerável ao seu ataque (Sua linha ofensiva ${sectors.user.att} vs Defesa ${sectors.opp.def}).`);
    }
    if (sectors.opp.avgFitness < 86) {
      weaknesses.push(`Desgaste físico elevado (Energia média ${sectors.opp.avgFitness}% — ideal pressionar alto).`);
    }
    if (sectors.opp.gk <= sectors.opp.def - 3) {
      weaknesses.push(`Goleiro com nível inferior ao setor defensivo (${sectors.opp.gk}) — chute de média distância.`);
    }
    const wideDefAvg = avg(
      opponentProbableXI
        .filter((p) => p.primaryPosition === 'LD' || p.primaryPosition === 'LE')
        .map((p) => p.overall)
    );
    const centralDefAvg = avg(
      opponentProbableXI
        .filter((p) => p.primaryPosition === 'ZAG')
        .map((p) => p.overall)
    );
    if (wideDefAvg > 0 && wideDefAvg < centralDefAvg - 1) {
      weaknesses.push(`Laterais são o ponto fraco (${wideDefAvg} vs miolo ${centralDefAvg}) — explore as pontas.`);
    } else if (centralDefAvg > 0 && centralDefAvg < wideDefAvg) {
      weaknesses.push(`Zagueiros centrais mais lentos/vulneráveis — ataque pelo meio com infiltrações.`);
    }
    if (weaknesses.length === 0) {
      weaknesses.push(`Poucas brechas naturais: ritmo intenso e bola parada podem decidir.`);
    }

    const recommendations: TacticalRecommendation[] = [];

    // Plan 1: Optimal counter / exploit plan
    if (sectors.user.overall >= sectors.opp.overall + 2) {
      recommendations.push({
        id: 'plan_dominate',
        title: 'Domínio Ofensivo & Pressão Alta',
        subtitle: wideDefAvg < centralDefAvg ? 'Ofensivo · Pelas Laterais · Pressão Alta' : 'Ofensivo · Pelo Meio · Ritmo Rápido',
        reason: `Seu elenco é superior (${sectors.user.overall} vs ${sectors.opp.overall}). Imponha ritmo forte desde o início para sufocar o adversário.`,
        patch: {
          mentality: 'Ofensivo',
          playFocus: wideDefAvg < centralDefAvg ? 'Pelas Laterais' : 'Pelo Meio',
          pressing: 'Alta',
          defensiveLine: 'Adiantada',
          tempo: 'Rápido',
          marking: 'Zona',
        },
      });
    } else if (sectors.opp.att > sectors.user.def) {
      recommendations.push({
        id: 'plan_counter',
        title: 'Bloco Baixo & Contra-Ataque Letal',
        subtitle: 'Defensivo · Marcação Individual · Ritmo Rápido',
        reason: `O ataque deles (${sectors.opp.att}) leva vantagem sobre sua zaga (${sectors.user.def}). Feche os espaços e saia em transição rápida.`,
        patch: {
          mentality: 'Defensivo',
          playFocus: wideDefAvg < centralDefAvg ? 'Pelas Laterais' : 'Misto',
          pressing: 'Baixa',
          defensiveLine: 'Recuada',
          tempo: 'Rápido',
          marking: 'Individual',
        },
      });
    } else {
      recommendations.push({
        id: 'plan_balanced_press',
        title: 'Controle Tático & Transição Segura',
        subtitle: 'Equilibrado · Pressão Média · Foco Direcionado',
        reason: `Confronto parelho (${sectors.user.overall} vs ${sectors.opp.overall}). Controle o meio e explore o ponto mais fraco da defesa rival.`,
        patch: {
          mentality: 'Equilibrado',
          playFocus: wideDefAvg < centralDefAvg ? 'Pelas Laterais' : 'Pelo Meio',
          pressing: 'Média',
          defensiveLine: 'Equilibrada',
          tempo: 'Controlado',
          marking: 'Zona',
        },
      });
    }

    // Plan 2: Alternative tactical angle
    recommendations.push({
      id: 'plan_alt_stamina',
      title: sectors.opp.avgFitness < 88 ? 'Asfixia Física no Adversário' : 'Equilíbrio Tático e Posse Segura',
      subtitle: sectors.opp.avgFitness < 88 ? 'Pressão Alta · Linha Adiantada · Ritmo Rápido' : 'Equilibrado · Misto · Linha Equilibrada',
      reason:
        sectors.opp.avgFitness < 88
          ? `Adversário vem desgastado (${sectors.opp.avgFitness}% energia). Pressionar a saída de bola força erros.`
          : `Evita exposição atrás enquanto mantém boa posse de bola e compactação entre os setores.`,
      patch:
        sectors.opp.avgFitness < 88
          ? {
              mentality: 'Equilibrado',
              pressing: 'Alta',
              defensiveLine: 'Adiantada',
              tempo: 'Rápido',
              playFocus: 'Misto',
            }
          : {
              mentality: 'Equilibrado',
              pressing: 'Média',
              defensiveLine: 'Equilibrada',
              tempo: 'Controlado',
              marking: 'Zona',
              playFocus: 'Misto',
            },
    });

    return { keyThreats, strengths, weaknesses, recommendations };
  }, [opponentProbableXI, sectors, seasonState.playerStats, opponentClub.reputation]);

  const userIsHome = fixture ? fixture.homeClubId === userClub.id : true;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-2xl club-workspace-bg text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="border-b border-slate-800 club-card-header px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <ClubBadge
              crest={opponentClub.crest}
              shortName={opponentClub.shortName}
              clubId={opponentClub.id}
              size={52}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs club-text-accent font-semibold">
                <Crosshair className="h-3.5 w-3.5" />
                <span>Relatório de Análise & Planejamento Tático</span>
                {fixture && (
                  <span className="text-slate-400">
                    · {fixture.competitionName} ({userIsHome ? 'Casa' : 'Fora'})
                  </span>
                )}
              </div>
              <h2 className="font-display text-2xl font-bold text-white truncate">
                {opponentClub.name}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Téc: <strong className="text-slate-200">{opponentManager.name}</strong> ·{' '}
                {division?.name || opponentClub.divisionId}
                {standingInfo.position ? ` · ${standingInfo.position}º lugar` : ''} · Rep{' '}
                {opponentClub.reputation} · Caixa{' '}
                {formatCurrency(opponentClub.budget, currencySymbol)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 club-card-header p-2 text-slate-300 hover:brightness-125 hover:text-white cursor-pointer shrink-0"
            aria-label="Fechar análise do adversário"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 space-y-5">
          {/* Row 1: Numbers & Form */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-xs">
            <div className="rounded-xl club-card p-3">
              <span className="text-slate-400 block">Campanha na Liga</span>
              <span className="mt-1 font-mono text-base font-bold text-white tabular-nums block">
                {standingInfo.row
                  ? `${standingInfo.row.points} pts (${standingInfo.row.wins}V-${standingInfo.row.draws}E-${standingInfo.row.losses}D)`
                  : `${matchHistoryStats.playedCount} jogos`}
              </span>
            </div>
            <div className="rounded-xl club-card p-3">
              <span className="text-slate-400 block">Média Gols Pró / Contra</span>
              <span className="mt-1 font-mono text-base font-bold text-emerald-400 tabular-nums block">
                {matchHistoryStats.avgGf} / <span className="text-amber-300">{matchHistoryStats.avgGa}</span>
              </span>
            </div>
            <div className="rounded-xl club-card p-3">
              <span className="text-slate-400 block">Desempenho Casa / Fora</span>
              <span className="mt-1 font-mono text-xs font-bold text-slate-200 tabular-nums block">
                C: {matchHistoryStats.homeRecord} · F: {matchHistoryStats.awayRecord}
              </span>
            </div>
            <div className="rounded-xl club-card p-3">
              <span className="text-slate-400 block">Energia Média XI</span>
              <span
                className={`mt-1 font-mono text-base font-bold tabular-nums block ${
                  sectors.opp.avgFitness >= 88 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {sectors.opp.avgFitness}%
              </span>
            </div>
            <div className="rounded-xl club-card p-3">
              <span className="text-slate-400 block">Últimos 5 Jogos</span>
              <div className="mt-1.5 flex items-center gap-1">
                {standingInfo.row && standingInfo.row.form.length > 0 ? (
                  standingInfo.row.form.map((f, i) => (
                    <span
                      key={i}
                      className={`inline-flex h-5 w-5 items-center justify-center rounded font-mono text-[11px] font-bold ${
                        f === 'V'
                          ? 'bg-emerald-600 text-white'
                          : f === 'E'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-red-600 text-white'
                      }`}
                    >
                      {f}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-500 font-mono">Início de temporada</span>
                )}
              </div>
            </div>
          </div>

          {/* Row 2: Sector Comparison + Key Threats + Insights */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Sector Comparison */}
            <section className="lg:col-span-5 rounded-xl club-card p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="font-display text-lg font-bold text-white flex items-center gap-1.5">
                  <Swords className="h-4 w-4 club-text-accent" />
                  Duelo de Setores
                </h3>
                <span className="text-[11px] font-mono text-slate-400">
                  {userClub.shortName} vs {opponentClub.shortName}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                {(
                  [
                    ['Goleiro', sectors.user.gk, sectors.opp.gk],
                    ['Defesa', sectors.user.def, sectors.opp.def],
                    ['Meio-Campo', sectors.user.mid, sectors.opp.mid],
                    ['Ataque', sectors.user.att, sectors.opp.att],
                    ['Média Titular', sectors.user.overall, sectors.opp.overall],
                  ] as [string, number, number][]
                ).map(([label, uVal, oVal]) => {
                  const diff = uVal - oVal;
                  return (
                    <div key={label} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold club-text-accent tabular-nums w-10">
                          {uVal}
                        </span>
                        <span className="text-slate-300 font-semibold">
                          {label}{' '}
                          <span
                            className={`font-mono text-[10px] ${
                              diff > 0
                                ? 'text-emerald-400'
                                : diff < 0
                                ? 'text-red-400'
                                : 'text-slate-400'
                            }`}
                          >
                            ({diff > 0 ? `+${diff}` : diff})
                          </span>
                        </span>
                        <span className="font-mono font-bold text-amber-300 tabular-nums w-10 text-right">
                          {oVal}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1 h-2">
                        <div className="club-card-header rounded-l overflow-hidden flex justify-end">
                          <div
                            className="club-bar-fill h-full"
                            style={{ width: `${Math.min(100, uVal)}%` }}
                          />
                        </div>
                        <div className="club-card-header rounded-r overflow-hidden">
                          <div
                            className="bg-amber-400 h-full"
                            style={{ width: `${Math.min(100, oVal)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Key Threats */}
              <div className="border-t border-slate-800 pt-3 space-y-2">
                <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Principais Ameaças do {opponentClub.shortName}
                </p>
                <div className="space-y-1.5">
                  {insights.keyThreats.map((p) => {
                    const st = seasonState.playerStats?.[p.id];
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg club-card-header px-3 py-1.5 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] font-bold text-amber-400 w-7">
                            #{p.shirtNumber ?? '-'}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400 w-8">
                            {p.primaryPosition}
                          </span>
                          <span className="truncate font-semibold text-white">{p.name}</span>
                        </div>
                        <div className="font-mono text-[11px] tabular-nums shrink-0 text-slate-300">
                          OVR <strong className="text-white">{p.overall}</strong>
                          {st && (st.goals > 0 || st.assists > 0)
                            ? ` · ${st.goals}G ${st.assists}A`
                            : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Right: Diagnostic + Tactical Recommendations */}
            <section className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-amber-500/30 club-card p-4 space-y-2">
                  <p className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Shield className="h-4 w-4" />
                    Pontos Fortes do Rival
                  </p>
                  <ul className="space-y-1.5 text-slate-300 leading-relaxed">
                    {insights.strengths.map((s, idx) => (
                      <li key={idx}>• {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl club-card club-border-accent p-4 space-y-2">
                  <p className="font-bold club-text-accent flex items-center gap-1.5">
                    <Target className="h-4 w-4" />
                    Como Vencer (Pontos Fracos)
                  </p>
                  <ul className="space-y-1.5 text-slate-300 leading-relaxed">
                    {insights.weaknesses.map((w, idx) => (
                      <li key={idx}>• {w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Tactical Plans to Apply */}
              <div className="rounded-xl club-card p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="font-display text-lg font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 club-text-accent" />
                    Planejamento Técnico Recomendado
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Atual: {userTactics.mentality} · {userTactics.playFocus} · Pressão {userTactics.pressing}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {insights.recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-lg border border-white/10 club-card-header p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-bold text-white">{rec.title}</p>
                        <p className="text-[11px] font-mono club-text-accent">{rec.subtitle}</p>
                        <p className="text-xs text-slate-300 leading-relaxed">{rec.reason}</p>
                      </div>
                      {onApplyTacticalPlan && (
                        <button
                          type="button"
                          onClick={() => onApplyTacticalPlan(rec.patch, rec.title)}
                          className="inline-flex items-center gap-1.5 rounded-lg club-btn-primary px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Aplicar Plano
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Row 3: Probable Opponent Lineup Table */}
          <section className="rounded-xl club-card overflow-hidden">
            <div className="border-b border-slate-800 club-card-header px-4 py-3 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-1.5">
                <Activity className="h-4 w-4 club-text-accent" />
                Provável Escalação do {opponentClub.name}
              </h3>
              <span className="text-xs text-slate-400">
                11 atletas mais bem avaliados disponíveis
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 club-card-header text-slate-400">
                  <tr>
                    <th className="px-3 py-2 text-center w-12">Nº</th>
                    <th className="px-3 py-2 w-14">Pos</th>
                    <th className="px-3 py-2">Jogador</th>
                    <th className="px-3 py-2 text-center">Idade</th>
                    <th className="px-3 py-2 text-right">OVR</th>
                    <th className="px-3 py-2 text-right">Energia</th>
                    <th className="px-3 py-2 text-right">Gols / Assist.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {opponentProbableXI.map((p) => {
                    const st = seasonState.playerStats?.[p.id];
                    return (
                      <tr key={p.id} className="hover:bg-slate-800/35">
                        <td className="px-3 py-2 text-center font-mono font-bold text-slate-300">
                          {p.shirtNumber ?? '-'}
                        </td>
                        <td className="px-3 py-2 font-mono font-bold text-amber-400">
                          {p.primaryPosition}
                        </td>
                        <td className="px-3 py-2 font-semibold text-white">{p.name}</td>
                        <td className="px-3 py-2 text-center font-mono text-slate-300 tabular-nums">
                          {p.age}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-white tabular-nums">
                          {p.overall}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          <span className={p.fitness >= 80 ? 'text-emerald-400' : 'text-amber-400'}>
                            {p.fitness}%
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-slate-300 tabular-nums">
                          {st ? `${st.goals}G / ${st.assists}A` : '0G / 0A'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {matchHistoryStats.recent.length > 0 && (
            <section className="rounded-xl club-card p-4 space-y-2.5">
              <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 club-text-accent" />
                Últimas Partidas Disputadas pelo {opponentClub.shortName}
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                {matchHistoryStats.recent.map((fx) => (
                  <div
                    key={fx.id}
                    className="rounded-lg border border-white/10 club-card-header px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="text-slate-400 truncate">{fx.competitionName}</span>
                    <span className="font-mono font-bold text-white shrink-0">
                      {fx.homeClubId === opponentClub.id ? 'C' : 'F'} {fx.homeGoals}x{fx.awayGoals}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
