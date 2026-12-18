import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Calendar,
  Flag,
  Ruler,
  Shield,
  Sparkles,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { Club, Player, PlayerCareerRecord, PlayerSeasonStats } from '../types/game';
import { formatCurrency, formatDateBR } from '../utils/formatters';
import { getStarTierLabel } from '../utils/playerEvolution';
import { getCompetitionCardRule } from '../data/referees';
import { getPlayerAvailabilityStatus } from '../utils/financeAndTraining';
import {
  GOAL_MILESTONES,
  getPlayerCareerTotalGoals,
  getPlayerCareerTotalMatches,
} from '../engine/careerRecordsEngine';
import { ClubBadge } from './ClubBadge';
import { KitPreview } from './KitPreview';
import { PlayerStarBadge } from './PlayerStarBadge';

interface PlayerDetailsModalProps {
  player: Player;
  club: Club | null;
  userClub: Club | null;
  stats?: PlayerSeasonStats;
  careerRecord?: PlayerCareerRecord;
  currencySymbol?: string;
  isTransferListed?: boolean;
  isStarter?: boolean;
  onChangeShirtNumber?: (num: number) => void;
  onToggleTransferList?: () => void;
  onPersuadeStay?: () => void;
  onConvinceTransferStay?: () => void;
  onRetirePlayer?: () => void;
  onBuyOrOffer?: (mode: 'buy' | 'offer') => void;
  onLoan?: () => void;
  onClose: () => void;
}

const POSITION_FULL_NAMES: Record<string, string> = {
  GOL: 'Goleiro',
  ZAG: 'Zagueiro',
  LD: 'Lateral Direito',
  LE: 'Lateral Esquerdo',
  VOL: 'Volante',
  MC: 'Meio-Campista',
  MEI: 'Meia-Atacante',
  PD: 'Ponta Direita',
  PE: 'Ponta Esquerda',
  ATA: 'Atacante',
};

function getAttrColor(val: number): string {
  if (val >= 82) return 'club-bar-fill';
  if (val >= 72) return 'bg-sky-400';
  if (val >= 60) return 'bg-amber-400';
  return 'bg-slate-500';
}

function getAttrText(val: number): string {
  if (val >= 82) return 'club-text-accent';
  if (val >= 72) return 'club-text-secondary';
  if (val >= 60) return 'text-amber-300';
  return 'text-slate-300';
}

export const PlayerDetailsModal: React.FC<PlayerDetailsModalProps> = ({
  player,
  club,
  userClub,
  stats,
  careerRecord,
  currencySymbol = 'R$',
  isTransferListed = false,
  isStarter,
  onChangeShirtNumber,
  onToggleTransferList,
  onPersuadeStay,
  onConvinceTransferStay,
  onRetirePlayer,
  onBuyOrOffer,
  onLoan,
  onClose,
}) => {
  const [confirmRetire, setConfirmRetire] = useState(false);

  useEffect(() => {
    setConfirmRetire(false);
  }, [player.id]);

  const isOwnClub = Boolean(userClub && player.clubId === userClub.id);
  const canNegotiateOther = Boolean(userClub && !isOwnClub);
  const availability = getPlayerAvailabilityStatus(player);
  const yellowEntries = Object.entries(player.yellowCardsByComp || {}).filter(([, count]) => count > 0);
  const banEntries = Object.entries(player.suspendedByComp || {}).filter(([, count]) => count > 0);
  const avgRating =
    stats && stats.matches > 0
      ? (
          6.4 +
          Math.min(
            2.3,
            (stats.goals * 0.45 + stats.assists * 0.3) / stats.matches +
              (player.morale - 65) / 80
          )
        )
          .toFixed(2)
          .replace('.', ',')
      : '--';

  const techAttrs: [string, number][] = [
    ['Passe', player.attributes.technical.passing],
    ['Finalização', player.attributes.technical.finishing],
    ['Drible', player.attributes.technical.dribbling],
    ['Marcação', player.attributes.technical.marking],
    ['Cruzamento', player.attributes.technical.crossing],
    ['Goleiro', player.attributes.technical.goalkeeping],
  ];

  const physMentalAttrs: [string, number][] = [
    ['Velocidade', player.attributes.physical.pace],
    ['Resistência', player.attributes.physical.stamina],
    ['Força', player.attributes.physical.strength],
    ['Agilidade', player.attributes.physical.agility],
    ['Visão de Jogo', player.attributes.mental.vision],
    ['Posicionamento', player.attributes.mental.positioning],
    ['Frieza', player.attributes.mental.composure],
    ['Dedicação', player.attributes.mental.workRate],
  ];

  const personalityTraits: [string, number][] = [
    ['Liderança', player.personality.leadership],
    ['Profissionalismo', player.personality.professionalism],
    ['Disciplina', player.personality.discipline],
    ['Ambição', player.personality.ambition],
  ];

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/82 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-xl border club-border-accent club-workspace-bg text-slate-100 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hero Header */}
        <div className="ps2-header-bar px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {club ? (
              <div className="flex items-center gap-2 shrink-0">
                <ClubBadge
                  crest={club.crest}
                  shortName={club.shortName}
                  clubId={club.id}
                  size={48}
                />
                <KitPreview
                  kit={club.kits.home}
                  hideLabel
                  size={40}
                  isGoalkeeper={player.primaryPosition === 'GOL'}
                  shirtNumber={player.shirtNumber}
                />
              </div>
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-700 club-card shrink-0">
                <User className="h-6 w-6 text-slate-300" />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded club-bg-soft px-2 py-0.5 font-mono text-xs font-bold club-text-accent border club-border-accent">
                  #{player.shirtNumber ?? '-'} · {player.primaryPosition}
                </span>
                {player.secondaryPositions.length > 0 && (
                  <span className="font-mono text-[11px] text-slate-300">
                    ({player.secondaryPositions.join(', ')})
                  </span>
                )}
                {isStarter !== undefined && (
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      isStarter
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                        : 'bg-slate-700/60 text-slate-300'
                    }`}
                  >
                    {isStarter ? 'Titular' : 'Elenco / Reserva'}
                  </span>
                )}
                {isTransferListed && (
                  <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300 border border-rose-500/30">
                    À venda
                  </span>
                )}
                {availability.unavailable && availability.shortTag && (
                  <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300 border border-rose-500/30">
                    {availability.shortTag}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 mt-1">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white truncate">
                  {player.name}
                </h2>
                <PlayerStarBadge tier={player.starTier} size={18} />
              </div>

              <p className="text-xs text-slate-300 truncate">
                {club ? club.name : 'Sem Clube (Livre no Mercado)'} ·{' '}
                {POSITION_FULL_NAMES[player.primaryPosition] || player.primaryPosition} ·{' '}
                {player.nationality}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <div className="rounded-lg border club-border-accent club-card-header px-3.5 py-2 text-center font-mono tabular-nums">
              <span className="block text-[10px] text-slate-400">OVR / POT</span>
              <span className="text-xl font-bold text-white">
                {player.overall} <span className="text-slate-500">/</span>{' '}
                <span className="club-text-accent">{player.potential}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar ficha do jogador"
              className="rounded-lg border border-slate-700 club-card-header p-2 text-slate-300 club-hover-border hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Top Bio + Economy + Evolution Strip */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {/* Bio & Contract */}
            <div className="md:col-span-7 rounded-xl border border-slate-800 club-card p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Idade / Nasc.
                </span>
                <p className="font-mono font-semibold text-white mt-0.5 tabular-nums">
                  {player.age} anos ({formatDateBR(player.birthDate)})
                </p>
              </div>
              <div>
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <Flag className="h-3 w-3" /> Nacionalidade
                </span>
                <p className="font-semibold text-white mt-0.5">{player.nationality}</p>
              </div>
              <div>
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <Ruler className="h-3 w-3" /> Altura / Pé
                </span>
                <p className="font-mono font-semibold text-white mt-0.5">
                  {player.unavailableFields?.includes('heightCm') ? 'Indisponível' : `${player.heightCm} cm`} ·{' '}
                  {player.unavailableFields?.includes('preferredFoot') ? 'Indisponível' : player.preferredFoot}
                </p>
              </div>
              <div>
                <span className="text-slate-400 block">Valor de Mercado</span>
                <p className="font-mono font-bold club-text-accent text-sm mt-0.5 tabular-nums">
                  {formatCurrency(player.marketValue, currencySymbol)}
                </p>
              </div>
              <div>
                <span className="text-slate-400 block">Salário Mensal</span>
                <p className="font-mono font-semibold text-slate-100 mt-0.5 tabular-nums">
                  {formatCurrency(player.weeklySalary, currencySymbol)}
                </p>
              </div>
              <div>
                <span className="text-slate-400 block">Contrato &amp; Origem</span>
                <p className="font-semibold text-amber-300 mt-0.5">
                  {player.unavailableFields?.includes('contractEndYear') ? `Até ${player.contractEndYear} (Est.)` : `Até ${player.contractEndYear}`} ·{' '}
                  {player.isGenerated ? 'Gerado' : 'Real'}
                </p>
              </div>
            </div>

            {/* Star Evolution & Condition */}
            <div className="md:col-span-5 rounded-xl border border-slate-800 club-card p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  Status &amp; Evolução
                </span>
                <PlayerStarBadge tier={player.starTier} size={13} showLabel />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400 inline-flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 club-text-accent" />
                    Progresso até próximo nível
                  </span>
                  <span className="font-mono font-bold club-text-accent tabular-nums">
                    {Math.round(player.evolutionXp ?? 0)} / 100 XP
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full club-bar-fill transition-all"
                    style={{
                      width: `${Math.max(4, Math.min(100, Math.round(player.evolutionXp ?? 0)))}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  {getStarTierLabel(player.starTier)}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-800">
                <div>
                  <span className="text-slate-400 block">Energia</span>
                  <span className="font-mono font-bold club-text-accent tabular-nums">
                    {player.fitness}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Desgaste</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      (player.accumulatedFatigue ?? 0) >= 70
                        ? 'text-rose-400'
                        : (player.accumulatedFatigue ?? 0) >= 45
                          ? 'text-amber-300'
                          : 'text-slate-200'
                    }`}
                  >
                    {player.accumulatedFatigue ?? 0}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Moral</span>
                  <span className="font-mono font-bold club-text-secondary tabular-nums">
                    {player.morale}%
                  </span>
                </div>
              </div>

              {(player.fatigueRestMatches ?? 0) > 0 && (
                <div className="rounded-lg border border-rose-500/35 bg-rose-950/25 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300">
                  Fora por cansaço acumulado: precisa descansar {player.fatigueRestMatches} jogo(s).
                </div>
              )}

              {player.positionTraining && (
                <div className="rounded-lg border club-border-accent club-bg-soft px-2.5 py-1.5 text-[11px] club-text-accent">
                  Treinando nova posição: <strong>{player.positionTraining.targetPosition}</strong> ({player.positionTraining.progress}%)
                </div>
              )}

              {player.age >= 35 && (
                <div className="flex flex-col gap-2 rounded-lg border border-amber-500/30 bg-amber-950/20 px-2.5 py-2 text-[11px] text-amber-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {player.age >= 50
                        ? 'Idade limite (50 anos): encerra a carreira no fim da temporada.'
                        : player.retirementIntent === 'aposenta_fim_temporada'
                          ? 'Anunciou aposentadoria ao término desta temporada.'
                          : 'Veterano (35+ anos): disponível para aposentadoria imediata ou fim de ciclo.'}
                    </span>
                    {isOwnClub &&
                      onPersuadeStay &&
                      player.age < 50 &&
                      player.retirementIntent === 'aposenta_fim_temporada' &&
                      !player.retirementPersuadedYear && (
                        <button
                          type="button"
                          onClick={onPersuadeStay}
                          className="rounded bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                        >
                          Convencer a jogar +1 ano
                        </button>
                      )}
                  </div>
                  {isOwnClub && onRetirePlayer && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-amber-500/25 pt-2">
                      {!confirmRetire ? (
                        <button
                          type="button"
                          onClick={() => setConfirmRetire(true)}
                          className="rounded border border-rose-500/50 bg-rose-950/40 px-2.5 py-1 text-[10px] font-bold text-rose-200 hover:bg-rose-900/60 cursor-pointer"
                        >
                          Aposentar Jogador Agora (35+)
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmRetire(false);
                              onRetirePlayer();
                            }}
                            className="rounded bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                          >
                            Confirmar Aposentadoria
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRetire(false)}
                            className="rounded border border-slate-700 club-card px-2.5 py-1 text-[10px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {player.transferRequest && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-950/25 px-2.5 py-2 text-[11px] text-rose-200">
                  <div>
                    <strong className="block text-rose-300">
                      Pedido de Saída ({player.transferRequest.urgency === 'alta' ? 'Urgente' : 'Em aberto'})
                    </strong>
                    <span>{player.transferRequest.reason}</span>
                  </div>
                  {isOwnClub && onConvinceTransferStay && (
                    <button
                      type="button"
                      onClick={onConvinceTransferStay}
                      className="rounded club-btn-primary px-2.5 py-1 text-[10px] font-bold cursor-pointer"
                    >
                      Convencer a Ficar
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Season Stats Row */}
          <div className="rounded-xl border border-slate-800 club-card p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-300 inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 club-text-accent" />
              Estatísticas na Temporada
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center font-mono tabular-nums">
              {[
                ['Jogos', stats?.matches || 0, 'text-white'],
                ['Gols', stats?.goals || 0, 'club-text-accent'],
                ['Assist.', stats?.assists || 0, 'club-text-secondary'],
                ['Cartões A.', stats?.yellowCards || 0, 'text-amber-300'],
                ['Cartões V.', stats?.redCards || 0, 'text-rose-400'],
                ['Nota Média', avgRating, 'text-amber-200'],
              ].map(([label, val, color]) => (
                <div key={String(label)} className="rounded-lg club-card-header p-2.5 border border-slate-800">
                  <span className="block text-[10px] font-sans text-slate-400">{label}</span>
                  <span className={`text-base font-bold ${color}`}>{val}</span>
                </div>
              ))}
            </div>

            {(yellowEntries.length > 0 || banEntries.length > 0) && (
              <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-2.5 text-[11px]">
                {banEntries.map(([compId, games]) => (
                  <span
                    key={`ban_${compId}`}
                    className="rounded border border-rose-500/40 bg-rose-950/35 px-2.5 py-1 font-semibold text-rose-300"
                  >
                    Suspenso ({compId.toUpperCase()}): {games} jogo(s)
                  </span>
                ))}
                {yellowEntries.map(([compId, count]) => {
                  const rule = getCompetitionCardRule(compId);
                  return (
                    <span
                      key={`yel_${compId}`}
                      className="rounded border border-amber-500/35 bg-amber-950/25 px-2.5 py-1 font-mono text-amber-200 tabular-nums"
                    >
                      {compId.toUpperCase()}: {count}/{rule.yellowThreshold} amarelos
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {/* Permanent Career History, Milestones, Club & Competition Breakdown */}
          {(() => {
            const seasonGoals = stats?.goals || 0;
            const seasonMatches = stats?.matches || 0;
            const seasonAssists = stats?.assists || 0;
            const careerTotalGoals = Math.max(
              seasonGoals,
              getPlayerCareerTotalGoals(careerRecord)
            );
            const careerTotalMatches = Math.max(
              seasonMatches,
              getPlayerCareerTotalMatches(careerRecord)
            );
            const careerTotalAssists = Math.max(seasonAssists, careerRecord?.assists || 0);
            const careerTitles = careerRecord?.titlesWon || 0;
            const reachedMilestones = GOAL_MILESTONES.filter((m) => careerTotalGoals >= m);
            const goalsByClubList = Object.values(careerRecord?.goalsByClub || {}).sort(
              (a, b) => b.goals - a.goals || b.matches - a.matches
            );
            const goalsByCompList = Object.values(careerRecord?.goalsByCompetition || {}).sort(
              (a, b) => b.goals - a.goals || b.matches - a.matches
            );
            const titleHistory = [...(careerRecord?.titleHistory || [])].sort(
              (a, b) => b.year - a.year
            );

            return (
              <div className="rounded-xl border border-slate-800 club-card p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-amber-300 inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Histórico Permanente da Carreira
                  </h3>
                  {careerRecord?.preSaveGoals ? (
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                      Pré-save oficial: {careerRecord.preSaveGoals.toLocaleString('pt-BR')} gols · No save: {careerRecord.goals} gols
                    </span>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono tabular-nums">
                  {[
                    ['Gols na Temporada', seasonGoals, 'text-white'],
                    ['Gols na Carreira', careerTotalGoals.toLocaleString('pt-BR'), 'text-emerald-300'],
                    ['Assist. Carreira', careerTotalAssists, 'text-sky-300'],
                    ['Jogos Carreira', careerTotalMatches.toLocaleString('pt-BR'), 'text-slate-100'],
                    ['Títulos Conquistados', careerTitles, 'text-amber-300'],
                  ].map(([lbl, val, cls]) => (
                    <div
                      key={String(lbl)}
                      className="rounded-lg club-card-header p-2.5 border border-slate-800"
                    >
                      <span className="block text-[10px] font-sans text-slate-400">{lbl}</span>
                      <span className={`text-base font-extrabold ${cls}`}>{val}</span>
                    </div>
                  ))}
                </div>

                {/* Career Goal Milestones */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="text-slate-400 font-semibold mr-1">Marcos de gols:</span>
                  {GOAL_MILESTONES.map((m) => {
                    const hit = reachedMilestones.includes(m);
                    return (
                      <span
                        key={m}
                        className={`rounded px-2 py-0.5 font-mono font-bold tabular-nums border ${
                          hit
                            ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                            : 'border-slate-800 bg-slate-900/60 text-slate-500'
                        }`}
                      >
                        {m.toLocaleString('pt-BR')}G {hit ? '✓' : ''}
                      </span>
                    );
                  })}
                </div>

                {(goalsByClubList.length > 0 || goalsByCompList.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-slate-800/80 text-xs">
                    <div>
                      <p className="text-[11px] font-bold text-slate-300 mb-1.5">
                        Gols por Clube (no Save)
                      </p>
                      {goalsByClubList.length === 0 ? (
                        <p className="text-[11px] text-slate-500">Sem jogos registrados ainda.</p>
                      ) : (
                        <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                          {goalsByClubList.map((gc) => (
                            <div
                              key={gc.clubId}
                              className="flex items-center justify-between rounded club-card-header px-2.5 py-1 border border-slate-800/80"
                            >
                              <span className="truncate font-semibold text-slate-200">
                                {gc.clubName}
                              </span>
                              <span className="font-mono text-[11px] text-slate-300 tabular-nums shrink-0 ml-2">
                                <strong className="text-emerald-300">{gc.goals}G</strong> · {gc.assists}A · {gc.matches}J
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-[11px] font-bold text-slate-300 mb-1.5">
                        Gols por Competição (no Save)
                      </p>
                      {goalsByCompList.length === 0 ? (
                        <p className="text-[11px] text-slate-500">Sem competições registradas ainda.</p>
                      ) : (
                        <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                          {goalsByCompList.map((gcp) => (
                            <div
                              key={gcp.competitionId}
                              className="flex items-center justify-between rounded club-card-header px-2.5 py-1 border border-slate-800/80"
                            >
                              <span className="truncate font-semibold text-slate-200">
                                {gcp.competitionName}
                              </span>
                              <span className="font-mono text-[11px] text-slate-300 tabular-nums shrink-0 ml-2">
                                <strong className="text-emerald-300">{gcp.goals}G</strong> · {gcp.assists}A · {gcp.matches}J
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {titleHistory.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/80">
                    <p className="text-[11px] font-bold text-amber-300 mb-1.5">
                      Títulos Conquistados na Carreira ({titleHistory.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {titleHistory.slice(0, 14).map((t) => (
                        <span
                          key={`${t.competitionId}_${t.year}`}
                          className="rounded border border-amber-500/35 bg-amber-950/25 px-2 py-0.5 text-amber-200"
                        >
                          {t.competitionName} ({t.year} · {t.clubName})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Attributes Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 club-card p-4 space-y-2.5">
              <h3 className="text-xs font-bold club-text-accent border-b border-slate-800 pb-2">
                Atributos Técnicos
              </h3>
              <div className="space-y-2 text-xs">
                {techAttrs.map(([label, val]) => (
                  <div key={label} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">{label}</span>
                      <span className={`font-mono font-bold tabular-nums ${getAttrText(val)}`}>
                        {val}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${getAttrColor(val)}`}
                        style={{ width: `${Math.min(100, Math.max(5, val))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 club-card p-4 space-y-2.5">
              <h3 className="text-xs font-bold club-text-secondary border-b border-slate-800 pb-2">
                Atributos Físicos &amp; Mentais
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                {physMentalAttrs.map(([label, val]) => (
                  <div key={label} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">{label}</span>
                      <span className={`font-mono font-bold tabular-nums ${getAttrText(val)}`}>
                        {val}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${getAttrColor(val)}`}
                        style={{ width: `${Math.min(100, Math.max(5, val))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {personalityTraits.map(([label, val]) => (
                  <div key={label} className="rounded club-card-header px-2 py-1 text-center">
                    <span className="block text-slate-400 truncate">{label}</span>
                    <strong className="font-mono text-white">{val}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="club-card-header px-5 py-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {isOwnClub && onChangeShirtNumber && (
              <label className="inline-flex items-center gap-2 rounded-lg border border-slate-700 club-card px-3 py-1.5 font-semibold text-slate-200">
                <span>Camisa Nº</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={player.shirtNumber ?? 99}
                  onChange={(e) => onChangeShirtNumber(Number(e.target.value))}
                  className="w-14 rounded border border-slate-700 club-card-header px-1.5 py-0.5 text-center font-mono font-bold text-amber-300"
                />
              </label>
            )}
            {isOwnClub && onToggleTransferList && (
              <button
                type="button"
                onClick={onToggleTransferList}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold cursor-pointer ${
                  isTransferListed
                    ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 club-card text-slate-200 hover:bg-slate-800'
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                {isTransferListed ? 'Remover da Lista de Vendas' : 'Colocar à Venda'}
              </button>
            )}
            {!isOwnClub && userClub && (
              <span className="font-mono club-text-accent font-bold tabular-nums">
                Caixa do clube: {formatCurrency(userClub.budget, currencySymbol)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {canNegotiateOther && onLoan && player.clubId && (
              <button
                type="button"
                onClick={onLoan}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 club-card px-3.5 py-2 text-xs font-bold text-white club-hover-border cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5 club-text-secondary" />
                Empréstimo
              </button>
            )}
            {canNegotiateOther && onBuyOrOffer && (
              <>
                <button
                  type="button"
                  onClick={() => onBuyOrOffer('buy')}
                  className="rounded-lg club-btn-primary px-3.5 py-2 text-xs font-bold cursor-pointer"
                >
                  Comprar
                </button>
                <button
                  type="button"
                  onClick={() => onBuyOrOffer('offer')}
                  className="rounded-lg border border-amber-500/60 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                >
                  Fazer Oferta
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 club-card px-4 py-2 text-xs font-bold text-white hover:brightness-125 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
