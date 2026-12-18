import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  FastForward,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import {
  Club,
  KitDesign,
  MatchEvent,
  Player,
} from '../types/game';
import { ClubBadge } from './ClubBadge';
import { KitPreview } from './KitPreview';
import { PlayerStarBadge } from './PlayerStarBadge';
import { soundEngine } from '../utils/soundEngine';

interface PenaltyShootoutModalProps {
  homeClub: Club;
  awayClub: Club;
  userClubId: string;
  homeGoals: number;
  awayGoals: number;
  competitionName: string;
  roundLabel: string;
  userLineup: Player[];
  aiLineup: Player[];
  preferredPenaltyTakerId: string | null;
  userKit: KitDesign;
  aiKit: KitDesign;
  onComplete: (result: {
    homePenalties: number;
    awayPenalties: number;
    penaltyWinnerClubId: string;
    shootoutEvents: MatchEvent[];
  }) => void;
}

type KickOutcome = 'scored' | 'saved' | 'missed';
type AimZone = 'left' | 'center' | 'right';

interface ShootoutKick {
  round: number;
  side: 'home' | 'away';
  kickerName: string;
  keeperName: string;
  outcome: KickOutcome;
  aim: AimZone;
  keeperDive: AimZone;
}

function getPenaltyScore(p: Player, preferredId: string | null): number {
  const base =
    p.attributes.technical.finishing * 0.55 +
    p.attributes.mental.composure * 0.35 +
    p.overall * 0.1;
  const gkPenalty = p.primaryPosition === 'GOL' ? -40 : 0;
  const prefBonus = p.id === preferredId ? 12 : 0;
  return base + gkPenalty + prefBonus;
}

export const PenaltyShootoutModal: React.FC<PenaltyShootoutModalProps> = ({
  homeClub,
  awayClub,
  userClubId,
  homeGoals,
  awayGoals,
  competitionName,
  roundLabel,
  userLineup,
  aiLineup,
  preferredPenaltyTakerId,
  userKit,
  aiKit,
  onComplete,
}) => {
  const userIsHome = homeClub.id === userClubId;

  const sortedDefaultUserOrder = useMemo(() => {
    return [...userLineup]
      .sort(
        (a, b) =>
          getPenaltyScore(b, preferredPenaltyTakerId) -
          getPenaltyScore(a, preferredPenaltyTakerId)
      )
      .map((p) => p.id);
  }, [userLineup, preferredPenaltyTakerId]);

  const sortedAiOrder = useMemo(() => {
    return [...aiLineup].sort(
      (a, b) => getPenaltyScore(b, null) - getPenaltyScore(a, null)
    );
  }, [aiLineup]);

  const [stage, setStage] = useState<'select' | 'shootout'>('select');
  const [userOrderIds, setUserOrderIds] = useState<string[]>(sortedDefaultUserOrder);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(0);

  const [kicks, setKicks] = useState<ShootoutKick[]>([]);
  const [nextTurn, setNextTurn] = useState<'home' | 'away'>('home');
  const [winnerClubId, setWinnerClubId] = useState<string | null>(null);

  const userPlayerMap = useMemo(
    () => new Map(userLineup.map((p) => [p.id, p])),
    [userLineup]
  );

  const orderedUserPlayers = useMemo(
    () =>
      userOrderIds
        .map((id) => userPlayerMap.get(id))
        .filter((p): p is Player => Boolean(p)),
    [userOrderIds, userPlayerMap]
  );

  const homeOrder = userIsHome ? orderedUserPlayers : sortedAiOrder;
  const awayOrder = !userIsHome ? orderedUserPlayers : sortedAiOrder;

  const homeKeeper =
    homeOrder.find((p) => p.primaryPosition === 'GOL') || homeOrder[homeOrder.length - 1];
  const awayKeeper =
    awayOrder.find((p) => p.primaryPosition === 'GOL') || awayOrder[awayOrder.length - 1];

  const homeKicks = kicks.filter((k) => k.side === 'home');
  const awayKicks = kicks.filter((k) => k.side === 'away');
  const homePenScore = homeKicks.filter((k) => k.outcome === 'scored').length;
  const awayPenScore = awayKicks.filter((k) => k.outcome === 'scored').length;

  const swapOrderPositions = (idxA: number, idxB: number) => {
    if (
      idxA < 0 ||
      idxB < 0 ||
      idxA >= userOrderIds.length ||
      idxB >= userOrderIds.length ||
      idxA === idxB
    ) {
      return;
    }
    const next = [...userOrderIds];
    const tmp = next[idxA];
    next[idxA] = next[idxB];
    next[idxB] = tmp;
    setUserOrderIds(next);
  };

  const evaluateWinner = (allKicks: ShootoutKick[]): string | null => {
    const hList = allKicks.filter((k) => k.side === 'home');
    const aList = allKicks.filter((k) => k.side === 'away');
    const hTaken = hList.length;
    const aTaken = aList.length;
    const hScore = hList.filter((k) => k.outcome === 'scored').length;
    const aScore = aList.filter((k) => k.outcome === 'scored').length;

    if (hTaken <= 5 && aTaken <= 5) {
      const hRem = 5 - hTaken;
      const aRem = 5 - aTaken;
      if (hScore > aScore + aRem) return homeClub.id;
      if (aScore > hScore + hRem) return awayClub.id;
      if (hTaken === 5 && aTaken === 5 && hScore !== aScore) {
        return hScore > aScore ? homeClub.id : awayClub.id;
      }
      return null;
    }

    // Sudden death (after 5 kicks each, check only when both have equal attempts)
    if (hTaken === aTaken && hScore !== aScore) {
      return hScore > aScore ? homeClub.id : awayClub.id;
    }
    return null;
  };

  const simulateSingleKick = (
    side: 'home' | 'away',
    round: number,
    chosenAim?: AimZone
  ): ShootoutKick => {
    const list = side === 'home' ? homeOrder : awayOrder;
    const keeper = side === 'home' ? awayKeeper : homeKeeper;
    const kicker = list[(round - 1) % Math.max(1, list.length)];

    const aims: AimZone[] = ['left', 'center', 'right'];
    const aim = chosenAim || aims[Math.floor(Math.random() * 3)];
    const keeperDive = aims[Math.floor(Math.random() * 3)];

    const fin = kicker?.attributes.technical.finishing ?? 68;
    const cmp = kicker?.attributes.mental.composure ?? 70;
    const gkStat = keeper?.attributes.technical.goalkeeping ?? 72;

    const sameDirection = aim === keeperDive;
    let convertProb =
      0.77 +
      (fin - 72) * 0.0025 +
      (cmp - 72) * 0.0022 -
      (gkStat - 72) * 0.0022 -
      (sameDirection ? 0.14 : 0);
    convertProb = Math.max(0.45, Math.min(0.92, convertProb));

    const roll = Math.random();
    let outcome: KickOutcome;
    if (roll < convertProb) {
      outcome = 'scored';
    } else if (sameDirection || Math.random() < 0.62) {
      outcome = 'saved';
    } else {
      outcome = 'missed';
    }

    return {
      round,
      side,
      kickerName: kicker?.name || 'Batedor',
      keeperName: keeper?.name || 'Goleiro',
      outcome,
      aim,
      keeperDive,
    };
  };

  const handleTakeKick = (chosenAim?: AimZone) => {
    if (winnerClubId) return;
    const currentCount = nextTurn === 'home' ? homeKicks.length : awayKicks.length;
    const kick = simulateSingleKick(nextTurn, currentCount + 1, chosenAim);
    const updated = [...kicks, kick];
    setKicks(updated);

    const kickClub = nextTurn === 'home' ? homeClub : awayClub;
    soundEngine.playWhistle('penalty');
    soundEngine.playKick(0.95);
    window.setTimeout(() => {
      if (kick.outcome === 'scored') {
        soundEngine.playNetImpact(0.95);
        soundEngine.playGoalNarration(kick.kickerName, kickClub.shortName);
      } else if (kick.outcome === 'saved') {
        soundEngine.playDuelImpact(0.85);
        soundEngine.playCrowdReaction('save');
      } else {
        soundEngine.playCrowdReaction('miss');
      }
    }, 140);

    const w = evaluateWinner(updated);
    if (w) {
      setWinnerClubId(w);
      window.setTimeout(() => {
        soundEngine.playWhistle('fulltime');
        soundEngine.playGoalCheer();
      }, 450);
      return;
    }
    setNextTurn(nextTurn === 'home' ? 'away' : 'home');
  };

  const handleSimulateFullShootout = () => {
    if (winnerClubId) return;
    const acc = [...kicks];
    let turn = nextTurn;
    let decided: string | null = null;
    let guard = 0;
    while (!decided && guard < 36) {
      guard++;
      const taken = acc.filter((k) => k.side === turn).length;
      acc.push(simulateSingleKick(turn, taken + 1));
      decided = evaluateWinner(acc);
      turn = turn === 'home' ? 'away' : 'home';
    }
    setKicks(acc);
    soundEngine.playWhistle('fulltime');
    soundEngine.playGoalCheer();
    if (decided) setWinnerClubId(decided);
    else setWinnerClubId(homeClub.id);
  };

  const handleConfirmResult = () => {
    if (!winnerClubId) return;
    const winnerClub = winnerClubId === homeClub.id ? homeClub : awayClub;
    const shootoutEvents: MatchEvent[] = [
      {
        minute: 120,
        type: 'chance',
        teamSide: winnerClubId === homeClub.id ? 'home' : 'away',
        clubId: winnerClubId,
        playerName: winnerClub.shortName,
        description: `PÊNALTIS: ${homeClub.shortName} ${homePenScore} x ${awayPenScore} ${awayClub.shortName} — ${winnerClub.name} vence a disputa!`,
      },
    ];
    onComplete({
      homePenalties: homePenScore,
      awayPenalties: awayPenScore,
      penaltyWinnerClubId: winnerClubId,
      shootoutEvents,
    });
  };

  const currentRound =
    nextTurn === 'home' ? homeKicks.length + 1 : awayKicks.length + 1;
  const activeSideList = nextTurn === 'home' ? homeOrder : awayOrder;
  const currentKicker = activeSideList[(currentRound - 1) % Math.max(1, activeSideList.length)];
  const currentKeeper = nextTurn === 'home' ? awayKeeper : homeKeeper;
  const isUserTurn =
    !winnerClubId &&
    ((userIsHome && nextTurn === 'home') || (!userIsHome && nextTurn === 'away'));
  const latestKick = kicks[kicks.length - 1] || null;
  const displayRoundsCount = Math.max(5, homeKicks.length, awayKicks.length);

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/90 p-2 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-2xl club-workspace-bg club-border-accent text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 club-card-header px-5 py-3.5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider club-text-accent">
              {competitionName} · {roundLabel}
            </p>
            <h2 className="font-display text-xl font-bold text-white">
              {stage === 'select'
                ? 'Escolha dos Batedores de Pênaltis'
                : 'Disputa de Pênaltis Decisiva'}
            </h2>
          </div>

          <div className="flex items-center gap-3 rounded-lg club-card px-3.5 py-1.5">
            <ClubBadge crest={homeClub.crest} shortName={homeClub.shortName} clubId={homeClub.id} size={26} />
            <span className="font-bold text-sm text-white">{homeClub.shortName}</span>
            <span className="font-mono text-lg font-extrabold text-amber-300 tabular-nums">
              {homeGoals} x {awayGoals}
            </span>
            <span className="font-bold text-sm text-white">{awayClub.shortName}</span>
            <ClubBadge crest={awayClub.crest} shortName={awayClub.shortName} clubId={awayClub.id} size={26} />
          </div>
        </div>

        {stage === 'select' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl club-card px-4 py-2.5 text-xs">
              <p className="text-slate-300">
                Selecione e ordene os <strong>5 primeiros batedores</strong> (os demais ficam na ordem de alternadas). Clique em um número à esquerda e depois em um jogador à direita para trocar.
              </p>
              <button
                type="button"
                onClick={() => setUserOrderIds(sortedDefaultUserOrder)}
                className="inline-flex items-center gap-1.5 rounded-lg club-btn-soft px-3 py-1.5 font-bold cursor-pointer shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Auto-Selecionar Melhores
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Left: Top 5 Official Order */}
              <div className="lg:col-span-5 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Série Oficial (1º ao 5º Batedor)
                </h3>
                <div className="space-y-1.5">
                  {orderedUserPlayers.slice(0, 5).map((p, idx) => {
                    const isActive = activeSlotIdx === idx;
                    return (
                      <div
                        key={p.id}
                        onClick={() => setActiveSlotIdx(idx)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer transition-colors ${
                          isActive
                            ? 'club-border-accent club-bg-soft club-ring-active'
                            : 'club-card club-hover-border'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-amber-400 font-mono text-xs font-extrabold text-slate-950 shrink-0">
                            {idx + 1}º
                          </span>
                          <KitPreview
                            kit={userKit}
                            hideLabel
                            size={26}
                            isGoalkeeper={p.primaryPosition === 'GOL'}
                            shirtNumber={p.shirtNumber}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <PlayerStarBadge tier={p.starTier} size={11} />
                              <p className="font-bold text-white truncate">{p.name}</p>
                            </div>
                            <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                              {p.primaryPosition} · FIN {p.attributes.technical.finishing} · CMP {p.attributes.mental.composure} · E:{p.fitness}%
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              swapOrderPositions(idx, idx - 1);
                              setActiveSlotIdx(Math.max(0, idx - 1));
                            }}
                            className="rounded border border-white/15 club-card-header p-1 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                            aria-label="Subir ordem"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === 4}
                            onClick={(e) => {
                              e.stopPropagation();
                              swapOrderPositions(idx, idx + 1);
                              setActiveSlotIdx(Math.min(4, idx + 1));
                            }}
                            className="rounded border border-white/15 club-card-header p-1 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                            aria-label="Descer ordem"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: All 11 Pitch Players */}
              <div className="lg:col-span-7 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Todos em Campo ({orderedUserPlayers.length}) — clique para colocar no {activeSlotIdx + 1}º lugar
                </h3>
                <div className="rounded-xl club-card divide-y divide-slate-800 max-h-[340px] overflow-y-auto">
                  {orderedUserPlayers.map((p, idx) => {
                    const isTopFive = idx < 5;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          swapOrderPositions(activeSlotIdx, idx);
                          if (activeSlotIdx < 4) setActiveSlotIdx(activeSlotIdx + 1);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-slate-800/50 cursor-pointer ${
                          isTopFive ? 'club-bg-soft' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-8 text-center font-mono text-[11px] font-bold rounded px-1 py-0.5 shrink-0 ${
                              isTopFive
                                ? 'club-btn-primary'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {idx + 1}º
                          </span>
                          <span className="font-mono text-[11px] font-bold club-text-accent w-7 shrink-0">
                            {p.primaryPosition}
                          </span>
                          <PlayerStarBadge tier={p.starTier} size={11} />
                          <span className="font-semibold text-white truncate">{p.name}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums shrink-0">
                          <span className="text-amber-300">FIN {p.attributes.technical.finishing}</span>
                          <span className="club-text-secondary">CMP {p.attributes.mental.composure}</span>
                          <span className="text-slate-300">OVR {p.overall}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setStage('shootout')}
                className="inline-flex items-center gap-2 rounded-xl club-btn-primary px-6 py-2.5 text-sm font-extrabold shadow-lg cursor-pointer"
              >
                <Target className="h-4 w-4" />
                Confirmar Batedores &amp; Iniciar Pênaltis
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Penalty Scoreboard & 5-Round Tracker */}
            <div className="rounded-xl club-card club-border-accent p-4 space-y-3">
              <div className="grid grid-cols-12 items-center gap-2">
                <div className="col-span-5 flex items-center justify-end gap-2 min-w-0">
                  <span className="font-bold text-sm sm:text-base text-white truncate">
                    {homeClub.name}
                  </span>
                  <ClubBadge crest={homeClub.crest} shortName={homeClub.shortName} clubId={homeClub.id} size={30} />
                </div>
                <div className="col-span-2 text-center font-mono text-2xl font-extrabold text-amber-300 tabular-nums">
                  {homePenScore} - {awayPenScore}
                </div>
                <div className="col-span-5 flex items-center gap-2 min-w-0">
                  <ClubBadge crest={awayClub.crest} shortName={awayClub.shortName} clubId={awayClub.id} size={30} />
                  <span className="font-bold text-sm sm:text-base text-white truncate">
                    {awayClub.name}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="flex items-center justify-between rounded-lg border border-white/10 club-card-header px-3 py-2">
                  <span className="font-semibold text-slate-300 truncate mr-2">
                    {homeClub.shortName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: displayRoundsCount }).map((_, idx) => {
                      const k = homeKicks[idx];
                      return (
                        <span
                          key={`hk_${idx}`}
                          title={k ? `${k.kickerName}: ${k.outcome}` : `${idx + 1}ª cobrança`}
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-bold border ${
                            !k
                              ? 'border-slate-700 text-slate-500'
                              : k.outcome === 'scored'
                                ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                                : 'border-red-400 bg-red-600 text-white'
                          }`}
                        >
                          {!k ? idx + 1 : k.outcome === 'scored' ? '✓' : '✕'}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-white/10 club-card-header px-3 py-2">
                  <span className="font-semibold text-slate-300 truncate mr-2">
                    {awayClub.shortName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: displayRoundsCount }).map((_, idx) => {
                      const k = awayKicks[idx];
                      return (
                        <span
                          key={`ak_${idx}`}
                          title={k ? `${k.kickerName}: ${k.outcome}` : `${idx + 1}ª cobrança`}
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-bold border ${
                            !k
                              ? 'border-slate-700 text-slate-500'
                              : k.outcome === 'scored'
                                ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                                : 'border-red-400 bg-red-600 text-white'
                          }`}
                        >
                          {!k ? idx + 1 : k.outcome === 'scored' ? '✓' : '✕'}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Goal Frame Visual + Action Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-7 rounded-xl border border-emerald-900/70 bg-[#143D21] p-3">
                <svg viewBox="0 0 360 155" className="w-full h-auto block rounded-lg bg-[#1A4D2A]">
                  {/* Penalty Grass */}
                  <rect x="0" y="122" width="360" height="33" fill="#216335" />
                  <line x1="0" y1="122" x2="360" y2="122" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
                  {/* Net */}
                  <rect x="44" y="20" width="272" height="102" fill="rgba(255,255,255,0.06)" />
                  {[78, 112, 146, 180, 214, 248, 282].map((nx) => (
                    <line key={nx} x1={nx} y1="20" x2={nx} y2="122" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                  ))}
                  {[45, 70, 95].map((ny) => (
                    <line key={ny} x1="44" y1={ny} x2="316" y2={ny} stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                  ))}
                  {/* Goalposts & Crossbar */}
                  <polyline
                    points="44,122 44,20 316,20 316,122"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Keeper Position */}
                  {(() => {
                    const dive = latestKick?.keeperDive || 'center';
                    const kx = dive === 'left' ? 105 : dive === 'right' ? 255 : 180;
                    return (
                      <g transform={`translate(${kx}, 86)`}>
                        <circle cx="0" cy="-14" r="9" fill="#FDE047" stroke="#0F172A" strokeWidth="1.5" />
                        <rect x="-13" y="-4" width="26" height="24" rx="5" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.5" />
                        <line x1="-22" y1="2" x2="-13" y2="2" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
                        <line x1="13" y1="2" x2="22" y2="2" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
                      </g>
                    );
                  })()}

                  {/* Ball Position */}
                  {(() => {
                    if (!latestKick) {
                      return <circle cx="180" cy="138" r="7" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />;
                    }
                    const bx =
                      latestKick.aim === 'left'
                        ? 82
                        : latestKick.aim === 'right'
                          ? 278
                          : 180;
                    const by =
                      latestKick.outcome === 'missed'
                        ? 10
                        : latestKick.outcome === 'saved'
                          ? 84
                          : 48;
                    return (
                      <g>
                        <circle
                          cx={bx}
                          cy={by}
                          r="8"
                          fill={
                            latestKick.outcome === 'scored'
                              ? '#34D399'
                              : latestKick.outcome === 'saved'
                                ? '#FBBF24'
                                : '#EF4444'
                          }
                          stroke="#0F172A"
                          strokeWidth="1.8"
                        />
                      </g>
                    );
                  })()}
                </svg>

                {latestKick && (
                  <div className="mt-2.5 flex items-center justify-between rounded-lg bg-[#08150D] px-3 py-2 text-xs">
                    <span className="font-semibold text-white">
                      {latestKick.round}ª cobrança · {latestKick.kickerName} (
                      {latestKick.side === 'home' ? homeClub.shortName : awayClub.shortName})
                    </span>
                    <span
                      className={`font-extrabold ${
                        latestKick.outcome === 'scored'
                          ? 'text-emerald-400'
                          : latestKick.outcome === 'saved'
                            ? 'text-amber-300'
                            : 'text-red-400'
                      }`}
                    >
                      {latestKick.outcome === 'scored'
                        ? '⚽ GOL!'
                        : latestKick.outcome === 'saved'
                          ? `🧤 DEFENDEU ${latestKick.keeperName}!`
                          : '✕ PARA FORA!'}
                    </span>
                  </div>
                )}
              </div>

              {/* Right Turn & Kick Controls */}
              <div className="lg:col-span-5 space-y-3">
                {winnerClubId ? (
                  <div className="rounded-xl border border-amber-400/60 bg-amber-950/35 p-5 text-center space-y-3">
                    <Trophy className="mx-auto h-10 w-10 text-amber-300" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                        Vencedor nos Pênaltis
                      </p>
                      <h3 className="font-display text-2xl font-bold text-white mt-1">
                        {winnerClubId === homeClub.id ? homeClub.name : awayClub.name}
                      </h3>
                      <p className="font-mono text-sm club-text-accent mt-1 tabular-nums">
                        Placar da disputa: {homePenScore} x {awayPenScore}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleConfirmResult}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl club-btn-primary px-5 py-3 text-sm font-extrabold cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                      Confirmar Resultado
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl club-card p-4 space-y-3.5 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                      <span className="font-bold text-amber-300">
                        {currentRound}ª Rodada · {nextTurn === 'home' ? homeClub.shortName : awayClub.shortName} bate
                      </span>
                      <span className="text-slate-400">
                        {currentRound > 5 ? 'Morte Súbita' : 'Série Inicial'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 club-card-header p-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <KitPreview
                          kit={
                            (userIsHome && nextTurn === 'home') || (!userIsHome && nextTurn === 'away')
                              ? userKit
                              : aiKit
                          }
                          hideLabel
                          size={30}
                          isGoalkeeper={currentKicker?.primaryPosition === 'GOL'}
                          shirtNumber={currentKicker?.shirtNumber}
                        />
                        <div className="min-w-0">
                          <p className="text-[10px] text-slate-400">Batedor</p>
                          <p className="font-bold text-white truncate">{currentKicker?.name}</p>
                        </div>
                      </div>
                      <div className="text-right min-w-0">
                        <p className="text-[10px] text-slate-400">Goleiro</p>
                        <p className="font-semibold text-amber-300 truncate">{currentKeeper?.name}</p>
                      </div>
                    </div>

                    {isUserTurn ? (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold club-text-accent">
                          Escolha o canto para bater:
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              ['left', 'Esquerda'],
                              ['center', 'Centro'],
                              ['right', 'Direita'],
                            ] as const
                          ).map(([zone, label]) => (
                            <button
                              key={zone}
                              type="button"
                              onClick={() => handleTakeKick(zone)}
                              className="rounded-lg club-btn-primary py-2.5 px-2 font-bold cursor-pointer"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleTakeKick()}
                        className="w-full rounded-xl bg-amber-500 py-2.5 px-4 text-sm font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
                      >
                        Ver Cobrança de {awayClub.id === userClubId ? homeClub.shortName : awayClub.shortName}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSimulateFullShootout}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 club-card-header py-2 px-3 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      <FastForward className="h-3.5 w-3.5" />
                      Simular Disputa Rápida
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
