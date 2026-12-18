import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRightLeft,
  BatteryCharging,
  CalendarDays,
  CheckCircle2,
  Coffee,
  Dumbbell,
  Shield,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  Club,
  ClubTrainingSchedule,
  Player,
  PositionCode,
  TrainingDayPlan,
  TrainingFocus,
  TrainingWeekState,
  YouthPlayer,
} from '../types/game';
import {
  DEFAULT_WEEKDAY_TRAINING_PLAN,
  getSessionsNeededForPositionSwitch,
  TRAINING_DAY_PLAN_LABELS,
} from '../utils/financeAndTraining';

interface TrainingCenterModalProps {
  club: Club;
  players: Player[];
  youthPlayers?: YouthPlayer[];
  trainingWeek: TrainingWeekState;
  schedule: ClubTrainingSchedule;
  onUpdateSchedule: (next: ClubTrainingSchedule) => void;
  onRunTraining: (
    focus: TrainingFocus,
    focusPlayerIds: string[]
  ) => { report: string } | void;
  onStartPositionTraining: (playerId: string, targetPosition: PositionCode) => void;
  onCancelPositionTraining: (playerId: string) => void;
  onClose: () => void;
}

const WEEKDAY_ITEMS: { dow: number; short: string; full: string }[] = [
  { dow: 1, short: 'Seg', full: 'Segunda' },
  { dow: 2, short: 'Ter', full: 'Terça' },
  { dow: 3, short: 'Qua', full: 'Quarta' },
  { dow: 4, short: 'Qui', full: 'Quinta' },
  { dow: 5, short: 'Sex', full: 'Sexta' },
  { dow: 6, short: 'Sáb', full: 'Sábado' },
  { dow: 0, short: 'Dom', full: 'Domingo' },
];

const PLAN_OPTIONS: { value: TrainingDayPlan; label: string }[] = [
  { value: 'tecnico', label: 'Técnico' },
  { value: 'finalizacao', label: 'Finalização' },
  { value: 'defesa', label: 'Defesa' },
  { value: 'fisico', label: 'Físico' },
  { value: 'goleiros', label: 'Goleiros' },
  { value: 'regenerativo', label: 'Regenerativo' },
  { value: 'folga', label: 'Folga (Descanso)' },
];

const TRAINING_OPTIONS: {
  id: TrainingFocus;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'tecnico',
    label: 'Treino Técnico',
    desc: 'Evolui passe, drible e visão de jogo do elenco.',
    icon: <Sparkles className="h-4 w-4 text-sky-400" />,
  },
  {
    id: 'finalizacao',
    label: 'Finalização & Ataque',
    desc: 'Aprimora chutes, infiltração e frieza ofensiva.',
    icon: <Target className="h-4 w-4 text-rose-400" />,
  },
  {
    id: 'defesa',
    label: 'Organização Defensiva',
    desc: 'Reforça marcação, cobertura e posicionamento.',
    icon: <Shield className="h-4 w-4 text-indigo-400" />,
  },
  {
    id: 'fisico',
    label: 'Condicionamento Físico',
    desc: 'Aumenta resistência, força e explosão muscular.',
    icon: <Dumbbell className="h-4 w-4 text-amber-400" />,
  },
  {
    id: 'goleiros',
    label: 'Treino de Goleiros',
    desc: 'Trabalho específico de reflexos e saída de gol.',
    icon: <Activity className="h-4 w-4 text-cyan-400" />,
  },
  {
    id: 'regenerativo',
    label: 'Regenerativo & Descanso',
    desc: 'Reduz o cansaço acumulado e acelera a recuperação para jogos.',
    icon: <BatteryCharging className="h-4 w-4 text-emerald-400" />,
  },
];

const OUTFIELD_POSITIONS: PositionCode[] = [
  'ZAG',
  'LD',
  'LE',
  'VOL',
  'MC',
  'MEI',
  'PD',
  'PE',
  'ATA',
];

export const TrainingCenterModal: React.FC<TrainingCenterModalProps> = ({
  club,
  players,
  youthPlayers = [],
  trainingWeek,
  schedule,
  onUpdateSchedule,
  onRunTraining,
  onStartPositionTraining,
  onCancelPositionTraining,
  onClose,
}) => {
  const [tab, setTab] = useState<'weekly' | 'position'>('weekly');
  const [selectedFocus, setSelectedFocus] = useState<TrainingFocus>('tecnico');
  const [focusPlayerIds, setFocusPlayerIds] = useState<string[]>(
    schedule.focusPlayerIds || []
  );
  const [lastReport, setLastReport] = useState<string | null>(trainingWeek.lastReport || null);
  const [targetByPlayer, setTargetByPlayer] = useState<Record<string, PositionCode>>({});

  const squad = useMemo(
    () => [...players].sort((a, b) => b.overall - a.overall),
    [players]
  );

  const youthList = useMemo(
    () => [...youthPlayers].sort((a, b) => b.overall - a.overall),
    [youthPlayers]
  );

  const fatiguedCount = squad.filter(
    (p) => (p.accumulatedFatigue ?? 0) >= 65 || (p.fatigueRestMatches ?? 0) > 0
  ).length;
  const activePosCount = squad.filter((p) => Boolean(p.positionTraining)).length;

  const remainingSessions = Math.max(
    0,
    trainingWeek.maxSessionsPerWeek - trainingWeek.sessionsUsed
  );

  const maxHighlights = 4;

  const toggleFocusPlayer = (id: string) => {
    setFocusPlayerIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= maxHighlights
        ? [...prev.slice(1), id]
        : [...prev, id];
      onUpdateSchedule({
        ...schedule,
        focusPlayerIds: next,
      });
      return next;
    });
  };

  const handleSetWeekdayPlan = (dow: number, plan: TrainingDayPlan) => {
    onUpdateSchedule({
      ...schedule,
      weekdayPlan: {
        ...schedule.weekdayPlan,
        [dow]: plan,
      },
    });
  };

  const applyWeekdayPreset = (preset: 'balanced' | 'intense' | 'recovery') => {
    const nextPlan: Record<number, TrainingDayPlan> =
      preset === 'balanced'
        ? { ...DEFAULT_WEEKDAY_TRAINING_PLAN }
        : preset === 'intense'
        ? {
            0: 'folga',
            1: 'fisico',
            2: 'tecnico',
            3: 'finalizacao',
            4: 'defesa',
            5: 'tecnico',
            6: 'goleiros',
          }
        : {
            0: 'folga',
            1: 'regenerativo',
            2: 'tecnico',
            3: 'folga',
            4: 'finalizacao',
            5: 'regenerativo',
            6: 'folga',
          };
    onUpdateSchedule({
      ...schedule,
      weekdayPlan: nextPlan,
    });
  };

  const handleExecuteTraining = () => {
    if (remainingSessions <= 0) return;
    const res = onRunTraining(selectedFocus, focusPlayerIds);
    if (res?.report) setLastReport(res.report);
  };

  const folgaCount = WEEKDAY_ITEMS.filter(
    (w) => (schedule.weekdayPlan[w.dow] ?? 'tecnico') === 'folga'
  ).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-white/15 club-workspace-bg shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 club-card-header px-6 py-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider club-text-accent">
              Centro de Treinamento · {club.name}
            </div>
            <h2 className="mt-0.5 font-display text-xl font-bold text-white">
              Agenda Semanal de Treinos, Folgas &amp; Mudança de Posição
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-lg border border-white/10 club-card px-3 py-1.5 text-xs">
              <span className="text-slate-400">Semana {trainingWeek.weekKey}: </span>
              <span className="font-mono font-bold club-text-accent tabular-nums">
                {7 - folgaCount} treino(s) · {folgaCount} folga(s)
              </span>
            </div>
            <button
              onClick={onClose}
              aria-label="Fechar centro de treinamento"
              className="rounded-lg border border-slate-700/70 bg-slate-800/70 p-2 text-slate-400 transition hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 club-card px-6 py-2.5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('weekly')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                tab === 'weekly'
                  ? 'club-btn-primary'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              Agenda &amp; Treino Conjunto (Elenco + Base · {squad.length + youthList.length})
            </button>
            <button
              onClick={() => setTab('position')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                tab === 'position'
                  ? 'club-btn-primary'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Mudança de Posição ({activePosCount} em andamento)
            </button>
          </div>

          {fatiguedCount > 0 && (
            <div className="text-xs font-semibold text-amber-300">
              {fatiguedCount} atleta(s) com cansaço elevado — marque Folga ou Regenerativo
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {lastReport && (
            <div className="mb-4 flex items-start gap-2.5 rounded-lg border club-border-accent club-bg-soft px-4 py-3 text-xs text-slate-100">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 club-text-accent" />
              <span>{lastReport}</span>
            </div>
          )}

          {tab === 'weekly' ? (
            <div className="space-y-6">
              {/* PROGRAMAÇÃO SEMANAL AUTOMÁTICA (ESCOLHER DIAS DE TREINO E FOLGA) */}
              <div className="rounded-xl border border-white/10 club-card p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider club-text-accent">
                      <CalendarDays className="h-4 w-4" />
                      Programação Automática da Semana (Escolha os dias de treino e folga)
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Ao avançar <span className="text-slate-200 font-semibold">Dia por Dia (+1 Dia)</span> ou{' '}
                      <span className="text-slate-200 font-semibold">Direto pro Jogo</span>, os treinos e folgas definidos abaixo são executados automaticamente. Em dias de partida oficial, o treino é substituído pelo jogo.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyWeekdayPreset('balanced')}
                      className="rounded-md border border-white/10 club-card-header px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:brightness-125 cursor-pointer"
                    >
                      Padrão (1 Folga)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyWeekdayPreset('intense')}
                      className="rounded-md border border-amber-500/30 bg-amber-950/30 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-950/60 cursor-pointer"
                    >
                      Semana Intensa
                    </button>
                    <button
                      type="button"
                      onClick={() => applyWeekdayPreset('recovery')}
                      className="rounded-md border border-teal-500/30 bg-teal-950/30 px-2.5 py-1 text-[11px] font-semibold text-teal-200 hover:bg-teal-950/60 cursor-pointer"
                    >
                      Descanso (3 Folgas)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                  {WEEKDAY_ITEMS.map((wd) => {
                    const currentPlan =
                      schedule.weekdayPlan[wd.dow] ?? DEFAULT_WEEKDAY_TRAINING_PLAN[wd.dow];
                    const isFolga = currentPlan === 'folga';
                    const isRegen = currentPlan === 'regenerativo';
                    return (
                      <div
                        key={wd.dow}
                        className={`rounded-lg border p-2.5 transition ${
                          isFolga
                            ? 'border-sky-500/40 bg-sky-950/25'
                            : isRegen
                            ? 'border-teal-500/40 bg-teal-950/25'
                            : 'club-border-accent club-card-header'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-white">{wd.short}</span>
                          {isFolga ? (
                            <span className="inline-flex items-center gap-1 text-sky-300">
                              <Coffee className="h-3 w-3" />
                              Folga
                            </span>
                          ) : (
                            <span className="club-text-accent">
                              {TRAINING_DAY_PLAN_LABELS[currentPlan]}
                            </span>
                          )}
                        </div>

                        <select
                          aria-label={`Treino de ${wd.full}`}
                          value={currentPlan}
                          onChange={(e) =>
                            handleSetWeekdayPlan(wd.dow, e.target.value as TrainingDayPlan)
                          }
                          className="mt-2 w-full rounded border border-white/10 club-workspace-bg club-focus px-2 py-1 text-[11px] font-semibold text-slate-100 cursor-pointer"
                        >
                          {PLAN_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Seleção do Foco Manual */}
                <div className="space-y-3 lg:col-span-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      1. Treino Extra Manual Hoje (Profissional + Base)
                    </span>
                    <span className="font-mono text-[11px] font-bold club-text-accent tabular-nums">
                      {remainingSessions}/{trainingWeek.maxSessionsPerWeek} extras livres
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {TRAINING_OPTIONS.map((opt) => {
                      const active = selectedFocus === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => setSelectedFocus(opt.id)}
                          className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition cursor-pointer ${
                            active
                              ? 'club-border-accent club-bg-soft'
                              : 'border-white/10 club-card club-hover-border'
                          }`}
                        >
                          <div className="flex items-center gap-2 text-sm font-bold text-white">
                            {opt.icon}
                            {opt.label}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={handleExecuteTraining}
                      disabled={remainingSessions <= 0}
                      className={`w-full rounded-xl px-5 py-3 text-sm font-bold transition ${
                        remainingSessions > 0
                          ? 'club-btn-primary cursor-pointer'
                          : 'cursor-not-allowed bg-slate-800 text-slate-500'
                      }`}
                    >
                      {remainingSessions > 0
                        ? 'Aplicar Treinamento Extra Agora'
                        : 'Extras da semana usados — avançar data executa a agenda automática'}
                    </button>
                  </div>
                </div>

                {/* Destaques Individuais (Profissional + Base) */}
                <div className="space-y-3 lg:col-span-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      2. Destaques Foco 2x (valem nos treinos automáticos e manuais)
                    </span>
                    <span className="font-mono text-xs club-text-accent tabular-nums">
                      {focusPlayerIds.length}/{maxHighlights} · Prof {squad.length} + Base {youthList.length}
                    </span>
                  </div>

                  <div className="max-h-[340px] divide-y divide-white/10 overflow-y-auto rounded-xl border border-white/10 club-card">
                  {squad.map((p) => {
                    const checked = focusPlayerIds.includes(p.id);
                    const fatigue = p.accumulatedFatigue ?? 0;
                    const rest = p.fatigueRestMatches ?? 0;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleFocusPlayer(p.id)}
                        className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition ${
                          checked ? 'club-bg-soft' : 'hover:bg-white/5'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-slate-400">
                              {p.primaryPosition}
                            </span>
                            <span className="truncate font-semibold text-white">{p.name}</span>
                            {p.positionTraining && (
                              <span className="rounded club-bg-soft border club-border-accent px-1.5 py-0.5 font-mono text-[10px] club-text-accent">
                                → {p.positionTraining.targetPosition} {p.positionTraining.progress}%
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-3 font-mono text-[10px] text-slate-400 tabular-nums">
                            <span>{p.age}a</span>
                            <span>Energia {p.fitness}%</span>
                            <span className={fatigue >= 65 ? 'text-amber-300' : ''}>
                              Desgaste {fatigue}%
                            </span>
                            {rest > 0 && (
                              <span className="font-bold text-rose-400">Descanso {rest}j</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-sm font-bold club-text-accent tabular-nums">
                            {p.overall}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              checked
                                ? 'club-btn-primary'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {checked ? 'Foco 2x' : 'Selecionar'}
                          </span>
                        </div>
                      </button>
                    );
                  })}

                  {youthList.length > 0 && (
                    <>
                      <div className="sticky top-0 z-10 flex items-center justify-between club-card-header px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider club-text-accent">
                        <span>Base / Juniores — Treinam Juntos ({youthList.length})</span>
                        <span>Desenv. & Potencial</span>
                      </div>
                      {youthList.map((yp) => {
                        const checked = focusPlayerIds.includes(yp.id);
                        const displayName = yp.nickname ? `${yp.name} (${yp.nickname})` : yp.name;
                        return (
                          <button
                            key={yp.id}
                            type="button"
                            onClick={() => toggleFocusPlayer(yp.id)}
                            className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition ${
                              checked ? 'club-bg-soft' : 'hover:bg-white/5'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-bold club-text-accent">
                                  {yp.primaryPosition}
                                </span>
                                <span className="truncate font-semibold text-white">
                                  {displayName}
                                </span>
                                <span className="rounded club-bg-soft px-1.5 py-0.5 text-[10px] font-bold club-text-accent">
                                  Base
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center gap-3 font-mono text-[10px] text-slate-400 tabular-nums">
                                <span>{yp.age}a</span>
                                <span className="club-text-accent">Desenv. {yp.development}%</span>
                                <span>Potencial {yp.potential}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-mono text-sm font-bold club-text-accent tabular-nums">
                                {yp.overall}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                  checked
                                    ? 'club-btn-primary'
                                    : 'bg-white/10 text-slate-400'
                                }`}
                              >
                                {checked ? 'Foco 2x' : 'Selecionar'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </>
                  )}
                </div>
              </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Defina uma nova posição principal para qualquer jogador de linha. A cada treino semanal aplicado (exceto regenerativo), o atleta avança na adaptação — jogadores marcados como Foco 2x evoluem em dobro.
              </p>

              <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 club-card">
                {squad
                  .filter((p) => p.primaryPosition !== 'GOL')
                  .map((p) => {
                    const availableTargets = OUTFIELD_POSITIONS.filter(
                      (pos) => pos !== p.primaryPosition
                    );
                    const pickedTarget = targetByPlayer[p.id] || availableTargets[0];
                    const estSessions = getSessionsNeededForPositionSwitch(
                      p.primaryPosition,
                      pickedTarget,
                      p.age
                    );

                    return (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div className="min-w-[200px]">
                          <div className="flex items-center gap-2">
                            <span className="rounded club-card-header px-1.5 py-0.5 font-mono text-[11px] font-bold club-text-accent">
                              {p.primaryPosition}
                            </span>
                            <span className="font-bold text-white">{p.name}</span>
                            <span className="font-mono text-slate-400 tabular-nums">
                              OVR {p.overall} · {p.age}a
                            </span>
                          </div>
                          {p.secondaryPositions.length > 0 && (
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              Secundárias: {p.secondaryPositions.join(', ')}
                            </div>
                          )}
                        </div>

                        {p.positionTraining ? (
                          <div className="flex items-center gap-3">
                            <div className="w-44">
                              <div className="flex justify-between text-[11px] font-semibold club-text-accent tabular-nums">
                                <span>
                                  Adaptando p/ {p.positionTraining.targetPosition}
                                </span>
                                <span>
                                  {p.positionTraining.sessionsDone}/{p.positionTraining.totalSessions}
                                </span>
                              </div>
                              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                                <div
                                  className="h-full club-bar-fill"
                                  style={{ width: `${p.positionTraining.progress}%` }}
                                />
                              </div>
                            </div>
                            <button
                              onClick={() => onCancelPositionTraining(p.id)}
                              className="rounded-lg border border-slate-700 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <select
                              value={pickedTarget}
                              onChange={(e) =>
                                setTargetByPlayer((prev) => ({
                                  ...prev,
                                  [p.id]: e.target.value as PositionCode,
                                }))
                              }
                              className="rounded-lg border border-white/15 club-card-header px-2.5 py-1.5 font-mono text-xs text-white"
                            >
                              {availableTargets.map((pos) => (
                                <option key={pos} value={pos}>
                                  {pos}
                                </option>
                              ))}
                            </select>
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                              ~{estSessions} treinos
                            </span>
                            <button
                              onClick={() => onStartPositionTraining(p.id, pickedTarget)}
                              className="rounded-lg club-btn-primary px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                            >
                              Iniciar Mudança
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
