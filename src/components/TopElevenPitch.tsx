import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Maximize2, Minimize2 } from 'lucide-react';
import { Club, MatchEvent, Player, TacticsConfig } from '../types/game';
import { computeMinuteStaminaPercent } from '../engine/pesGameplayPhysics';
import { KitPreview } from './KitPreview';

export interface LiveMatchTelemetry {
  possessionHome: number;
  possessionAway: number;
  shotsHome: number;
  shotsAway: number;
  shotsOnTargetHome: number;
  shotsOnTargetAway: number;
  shotsOffTargetHome: number;
  shotsOffTargetAway: number;
  tacklesHome: number;
  tacklesAway: number;
  passErrorsHome: number;
  passErrorsAway: number;
  cornersHome: number;
  cornersAway: number;
  momentumHome: number; // 0..100 (50 = balanced)
}

export function computeLiveMatchTelemetry(params: {
  homeClub: Club;
  awayClub: Club;
  userClubId: string;
  minute: number;
  homeGoals: number;
  awayGoals: number;
  mentality: TacticsConfig['mentality'];
  events: MatchEvent[];
}): LiveMatchTelemetry {
  const { homeClub, awayClub, userClubId, minute, homeGoals, awayGoals, mentality, events } = params;
  const userIsHome = homeClub.id === userClubId;

  const repDiff = (homeClub.reputation - awayClub.reputation) * 0.38;
  const mentShift =
    mentality === 'Ofensivo'
      ? userIsHome
        ? 5
        : -5
      : mentality === 'Defensivo'
        ? userIsHome
          ? -5
          : 5
        : 0;
  const goalWave = (homeGoals - awayGoals) * 1.4;
  const liveOscillation = minute > 0 ? Math.round(Math.sin(minute * 0.22) * 3) : 0;
  const possessionHome = Math.max(
    30,
    Math.min(72, Math.round(51 + repDiff + mentShift + goalWave * 0.4 + liveOscillation))
  );
  const possessionAway = 100 - possessionHome;

  const homeChances = events.filter((e) => e.teamSide === 'home' && e.type === 'chance').length;
  const awayChances = events.filter((e) => e.teamSide === 'away' && e.type === 'chance').length;

  const progress = Math.max(0, minute) / 90;
  const shotsOnTargetHome = Math.max(
    homeGoals,
    homeGoals + homeChances + Math.floor(progress * (3 + Math.max(0, (possessionHome - 45) * 0.08)))
  );
  const shotsOnTargetAway = Math.max(
    awayGoals,
    awayGoals + awayChances + Math.floor(progress * (2.6 + Math.max(0, (possessionAway - 45) * 0.08)))
  );

  const shotsOffTargetHome = Math.floor(
    progress * (4.2 + Math.max(0, (possessionHome - 42) * 0.1)) + homeGoals * 0.5
  );
  const shotsOffTargetAway = Math.floor(
    progress * (3.8 + Math.max(0, (possessionAway - 42) * 0.1)) + awayGoals * 0.5
  );

  const shotsHome = shotsOnTargetHome + shotsOffTargetHome;
  const shotsAway = shotsOnTargetAway + shotsOffTargetAway;

  const tacklesHome = Math.floor(progress * (11 + (possessionAway - 45) * 0.18));
  const tacklesAway = Math.floor(progress * (11 + (possessionHome - 45) * 0.18));

  const passErrorsHome = Math.floor(progress * (7 + Math.max(0, (55 - possessionHome) * 0.18)));
  const passErrorsAway = Math.floor(progress * (7 + Math.max(0, (55 - possessionAway) * 0.18)));

  const cornersHome = Math.floor(progress * 5.2 + homeGoals * 0.5);
  const cornersAway = Math.floor(progress * 4.5 + awayGoals * 0.5);

  const recentMomentumDelta = events
    .filter((e) => minute - e.minute <= 8)
    .reduce((acc, e) => {
      const weight = e.type === 'goal' ? 14 : e.type === 'chance' ? 7 : 0;
      return acc + (e.teamSide === 'home' ? weight : -weight);
    }, 0);
  const momentumHome = Math.max(
    18,
    Math.min(82, Math.round(possessionHome + recentMomentumDelta + Math.sin(minute * 0.45) * 6))
  );

  return {
    possessionHome,
    possessionAway,
    shotsHome,
    shotsAway,
    shotsOnTargetHome,
    shotsOnTargetAway,
    shotsOffTargetHome,
    shotsOffTargetAway,
    tacklesHome,
    tacklesAway,
    passErrorsHome,
    passErrorsAway,
    cornersHome,
    cornersAway,
    momentumHome,
  };
}

interface TopElevenPitchProps {
  homeClub: Club;
  awayClub: Club;
  userClubId: string;
  selectedKit: 'home' | 'away' | 'third';
  homeLineup: Player[];
  awayLineup: Player[];
  userTactics?: TacticsConfig;
  awayTactics?: TacticsConfig;
  liveStaminaById?: Record<string, number>;
  lastGoalSide?: 'home' | 'away' | null;
  subsUsed?: number;
  maxSubs?: number;
  minute: number;
  homeGoals: number;
  awayGoals: number;
  matchStarted: boolean;
  finished: boolean;
  isPaused: boolean;
  speed: 'paused' | '1x' | '2x' | '4x';
  mentality: TacticsConfig['mentality'];
  events: MatchEvent[];
  telemetry?: LiveMatchTelemetry;
  compact?: boolean;
  isFullscreen?: boolean;
  sentOffPlayerIds?: string[];
  onToggleFullscreen?: () => void;
  onOpenQuickSub?: () => void;
  onStartMatch: () => void;
}

interface PitchNode {
  playerId: string;
  x: number;
  y: number;
  shirt: number;
  label: string;
  isGk: boolean;
  stamina: number;
}

const HOME_SLOTS_433: [number, number][] = [
  [6, 50],
  [21, 16],
  [18, 38],
  [18, 62],
  [21, 84],
  [37, 26],
  [34, 50],
  [37, 74],
  [47, 19],
  [48, 50],
  [47, 81],
];

const AWAY_SLOTS_433: [number, number][] = [
  [94, 50],
  [79, 84],
  [82, 62],
  [82, 38],
  [79, 16],
  [63, 74],
  [66, 50],
  [63, 26],
  [53, 81],
  [52, 50],
  [53, 19],
];

function hexClose(a: string, b: string): boolean {
  const clean = (s: string) => s.replace('#', '');
  const ca = clean(a);
  const cb = clean(b);
  if (ca.length !== 6 || cb.length !== 6) return false;
  const r1 = parseInt(ca.slice(0, 2), 16);
  const g1 = parseInt(ca.slice(2, 4), 16);
  const b1 = parseInt(ca.slice(4, 6), 16);
  const r2 = parseInt(cb.slice(0, 2), 16);
  const g2 = parseInt(cb.slice(2, 4), 16);
  const b2 = parseInt(cb.slice(4, 6), 16);
  const dist = Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
  return dist < 130;
}

function mapTacticsSlotsToHorizontal(tactics: TacticsConfig, isHome: boolean): [number, number][] {
  return tactics.starters.slice(0, 11).map((slot, idx) => {
    if (idx === 0 || slot.assignedRole === 'GOL') {
      return isHome ? [6, 50] : [94, 50];
    }
    // TacticsBoardView has y=88 (defense) -> y=16 (attack), x=14..86 (left-to-right width)
    const depthRatio = Math.max(0, Math.min(1, (90 - slot.y) / 76));
    if (isHome) {
      return [
        Math.round(14 + depthRatio * 34),
        Math.round(Math.max(10, Math.min(90, slot.x))),
      ];
    }
    return [
      Math.round(86 - depthRatio * 34),
      Math.round(Math.max(10, Math.min(90, 100 - slot.x))),
    ];
  });
}

export const TopElevenPitch: React.FC<TopElevenPitchProps> = ({
  homeClub,
  awayClub,
  userClubId,
  selectedKit,
  homeLineup,
  awayLineup,
  userTactics,
  awayTactics,
  liveStaminaById,
  lastGoalSide = null,
  subsUsed = 0,
  maxSubs = 5,
  minute,
  homeGoals,
  awayGoals,
  matchStarted,
  finished,
  isPaused,
  speed,
  mentality,
  events,
  telemetry: externalTelemetry,
  compact = false,
  isFullscreen = false,
  sentOffPlayerIds = [],
  onToggleFullscreen,
  onOpenQuickSub,
  onStartMatch,
}) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!matchStarted || finished || isPaused) return;
    const ms = speed === '4x' ? 85 : speed === '2x' ? 130 : 220;
    const id = window.setInterval(() => {
      setTick((t) => (t + 1) % 10000);
    }, ms);
    return () => window.clearInterval(id);
  }, [matchStarted, finished, isPaused, speed]);

  const userIsHome = homeClub.id === userClubId;
  const userKitObj =
    (userIsHome ? homeClub : awayClub).kits[selectedKit] ||
    (userIsHome ? homeClub : awayClub).kits.home;
  const oppClub = userIsHome ? awayClub : homeClub;
  const oppKitObj = hexClose(userKitObj.primaryColor, oppClub.kits.home.primaryColor)
    ? oppClub.kits.away
    : oppClub.kits.home;

  const homeKitObj = userIsHome ? userKitObj : oppKitObj;
  const awayKitObj = !userIsHome ? userKitObj : oppKitObj;

  const telemetry = useMemo(
    () =>
      externalTelemetry ||
      computeLiveMatchTelemetry({
        homeClub,
        awayClub,
        userClubId,
        minute,
        homeGoals,
        awayGoals,
        mentality,
        events,
      }),
    [externalTelemetry, homeClub, awayClub, userClubId, minute, homeGoals, awayGoals, mentality, events]
  );

  const latestEvent = events[0];
  const recentGoal =
    latestEvent && latestEvent.type === 'goal' && minute - latestEvent.minute <= 2
      ? latestEvent
      : null;
  const recentChance =
    latestEvent && latestEvent.type === 'chance' && minute - latestEvent.minute <= 2
      ? latestEvent
      : null;
  const recentCard =
    latestEvent && (latestEvent.type === 'yellow' || latestEvent.type === 'red') && minute - latestEvent.minute <= 1
      ? latestEvent
      : null;

  const phase = tick * 0.35 + minute * 0.9;

  let ballX = 50;
  let ballY = 50;
  let actionLabel = 'Preparando saída de bola';
  let activeSide: 'home' | 'away' = 'home';

  if (!matchStarted) {
    ballX = 50;
    ballY = 50;
    actionLabel = 'Equipes posicionadas no gramado · Escolha o uniforme e dê o pontapé inicial';
  } else if (finished) {
    ballX = 50;
    ballY = 50;
    actionLabel = 'Apito final! Partida encerrada';
  } else if (recentGoal) {
    activeSide = recentGoal.teamSide;
    ballX = recentGoal.teamSide === 'home' ? 95 : 5;
    ballY = 50;
    actionLabel = `GOOOOL! ${recentGoal.playerName} balança as redes!`;
  } else if (recentChance) {
    activeSide = recentChance.teamSide;
    ballX = recentChance.teamSide === 'home' ? 88 : 12;
    ballY = 44 + Math.sin(phase) * 12;
    actionLabel = `Perigo! ${recentChance.playerName} finaliza no alvo`;
  } else if (recentCard) {
    activeSide = recentCard.teamSide === 'home' ? 'away' : 'home';
    ballX = Math.max(18, Math.min(82, 50 + Math.sin(phase * 0.5) * 20));
    ballY = Math.max(18, Math.min(82, 50 + Math.cos(phase * 0.7) * 22));
    actionLabel = `Jogo parado · Falta dura e cartão para ${recentCard.playerName}`;
  } else {
    const wave = Math.sin(phase * 0.7) * 27 + Math.cos(phase * 0.31) * 12;
    const bias = (telemetry.possessionHome - 50) * 0.48;
    ballX = Math.max(10, Math.min(90, 50 + wave + bias));
    ballY = Math.max(14, Math.min(86, 50 + Math.sin(phase * 1.15) * 27));
    activeSide = ballX >= 50 || Math.sin(phase * 0.4) > -0.1 ? 'home' : 'away';
    const attackingTeam = activeSide === 'home' ? homeClub.shortName : awayClub.shortName;
    if (ballX > 76 || ballX < 24) {
      actionLabel = `Pressão no terço final · ${attackingTeam} ronda a área adversária`;
    } else if (Math.abs(ballY - 50) > 25) {
      actionLabel = `Jogada pela ponta · ${attackingTeam} busca o cruzamento`;
    } else {
      actionLabel = `Troca de passes no meio-campo · ${attackingTeam} trabalha a posse`;
    }
  }

  const homeBaseSlots = useMemo(
    () =>
      userIsHome && userTactics && userTactics.starters.length >= 11
        ? mapTacticsSlotsToHorizontal(userTactics, true)
        : !userIsHome && awayTactics && awayTactics.starters.length >= 11
          ? mapTacticsSlotsToHorizontal(awayTactics, true)
          : HOME_SLOTS_433,
    [userIsHome, userTactics, awayTactics]
  );
  const awayBaseSlots = useMemo(
    () =>
      !userIsHome && userTactics && userTactics.starters.length >= 11
        ? mapTacticsSlotsToHorizontal(userTactics, false)
        : userIsHome && awayTactics && awayTactics.starters.length >= 11
          ? mapTacticsSlotsToHorizontal(awayTactics, false)
          : AWAY_SLOTS_433,
    [userIsHome, userTactics, awayTactics]
  );

  const sentOffSet = useMemo(() => new Set(sentOffPlayerIds), [sentOffPlayerIds]);

  const buildNodes = (
    lineup: Player[],
    slots: [number, number][],
    isHome: boolean
  ): PitchNode[] => {
    const teamTactics = isHome === userIsHome ? userTactics : awayTactics;
    const pressingShift =
      isHome === userIsHome && userTactics?.pressing === 'Alta'
        ? 4
        : isHome === userIsHome && userTactics?.pressing === 'Baixa'
          ? -3
          : 0;
    const mentalityShift =
      isHome === userIsHome
        ? mentality === 'Ofensivo'
          ? 5
          : mentality === 'Defensivo'
            ? -5
            : 0
        : 0;
    const teamSentOffCount = lineup.slice(0, 11).filter((p) => p && sentOffSet.has(p.id)).length;
    const redCompactShift = teamSentOffCount > 0 ? -3.5 * teamSentOffCount : 0;
    const shiftX = !matchStarted
      ? 0
      : (ballX - 50) * 0.34 + (mentalityShift + pressingShift + redCompactShift) * (isHome ? 1 : -1);

    const hasExplicitGkSlot = Boolean(
      teamTactics?.starters.some((s) => s.assignedRole === 'GOL' && !sentOffSet.has(s.playerId))
    );

    const nodes: PitchNode[] = [];
    slots.forEach(([sx, sy], idx) => {
      const p = lineup[idx];
      if (p && sentOffSet.has(p.id)) return;
      const tSlot = teamTactics?.starters[idx];
      const isGk = hasExplicitGkSlot
        ? tSlot?.assignedRole === 'GOL'
        : idx === 0 || (p?.primaryPosition === 'GOL' && !teamTactics);
      const jitterX = !matchStarted || isGk ? 0 : Math.sin(phase * 0.9 + idx * 1.3) * 2.4;
      const jitterY = !matchStarted || isGk ? 0 : Math.cos(phase * 0.8 + idx * 1.7) * 3.2;
      const nx = isGk ? (isHome ? 6 : 94) : Math.max(10, Math.min(90, sx + shiftX + jitterX));
      const ny = isGk
        ? Math.max(41, Math.min(59, 50 + (ballY - 50) * 0.16))
        : Math.max(8, Math.min(92, sy + (ballY - 50) * 0.15 + jitterY));
      const baseFitness = p?.fitness ?? 95;
      const liveStam = p && liveStaminaById ? liveStaminaById[p.id] : undefined;
      const stamina =
        liveStam !== undefined
          ? Math.max(10, Math.min(100, Math.round(liveStam)))
          : computeMinuteStaminaPercent(
              baseFitness,
              minute,
              isGk,
              p?.attributes?.physical?.stamina ?? 72
            );
      nodes.push({
        playerId: p?.id || `${isHome ? 'h' : 'a'}_${idx}`,
        x: nx,
        y: ny,
        shirt: p?.shirtNumber ?? idx + 1,
        label: p ? p.name.split(' ').slice(-1)[0] : `#${idx + 1}`,
        isGk,
        stamina,
      });
    });

    // Fallback safety: if goalkeeper was expelled and no outfielder was moved yet, guard goal visually
    if (nodes.length > 0 && !nodes.some((n) => n.isGk)) {
      nodes[0] = {
        ...nodes[0],
        isGk: true,
        x: isHome ? 6 : 94,
        y: Math.max(41, Math.min(59, 50 + (ballY - 50) * 0.16)),
      };
    }

    return nodes;
  };

  const homeNodes = buildNodes(homeLineup, homeBaseSlots, true);
  const awayNodes = buildNodes(awayLineup, awayBaseSlots, false);

  // Determine ball carrier & pass target for tactical pass vector line
  const { carrierTeam, carrierIndex, targetIndex } = useMemo(() => {
    if (!matchStarted || finished || recentGoal) {
      return { carrierTeam: null as 'home' | 'away' | null, carrierIndex: -1, targetIndex: -1 };
    }
    const pool = activeSide === 'home' ? homeNodes : awayNodes;
    let bestIdx = 1;
    let bestDist = Infinity;
    for (let i = 1; i < pool.length; i++) {
      const d = Math.hypot(pool[i].x - ballX, pool[i].y - ballY);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const offset = 1 + (Math.floor(tick / 4) % Math.max(1, pool.length - 2));
    const tIdx = bestIdx === offset ? Math.min(pool.length - 1, offset + 1) : offset;
    return {
      carrierTeam: activeSide,
      carrierIndex: bestIdx,
      targetIndex: tIdx,
    };
  }, [matchStarted, finished, recentGoal, activeSide, homeNodes, awayNodes, ballX, ballY, tick]);

  const carrierNode =
    carrierTeam === 'home'
      ? homeNodes[carrierIndex]
      : carrierTeam === 'away'
        ? awayNodes[carrierIndex]
        : null;
  const targetNode =
    carrierTeam === 'home'
      ? homeNodes[targetIndex]
      : carrierTeam === 'away'
        ? awayNodes[targetIndex]
        : null;

  return (
    <div className="space-y-3">
      {/* Top Eleven Broadcast Live Action Bar + Tactical Momentum */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 club-card px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className={`inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase shrink-0 ${
              !matchStarted
                ? 'bg-amber-500/20 text-amber-300'
                : finished
                  ? 'bg-slate-700 text-slate-200'
                  : 'club-btn-soft club-text-accent'
            }`}
          >
            {!matchStarted ? 'Pré' : finished ? 'Fim' : '2D'}
          </span>
          <span className="font-semibold text-slate-200 truncate">{actionLabel}</span>
          {carrierNode && matchStarted && !finished && (
            <span className="hidden sm:inline-flex items-center rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300 shrink-0">
              Com a bola: #{carrierNode.shirt} {carrierNode.label}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-300 shrink-0 tabular-nums">
          {(() => {
            const activeGoalSide = recentGoal?.teamSide ?? lastGoalSide;
            const scoringClub =
              activeGoalSide === 'home'
                ? homeClub
                : activeGoalSide === 'away'
                  ? awayClub
                  : null;
            const possColorA = homeClub.crest.primaryColor || '#10B981';
            const possColorB =
              awayClub.crest.primaryColor.toLowerCase() === possColorA.toLowerCase()
                ? awayClub.crest.secondaryColor || '#38BDF8'
                : awayClub.crest.primaryColor || '#0EA5E9';
            return (
              <div
                className="flex items-center gap-1.5 rounded-md border px-2 py-0.5 transition-colors"
                style={
                  scoringClub
                    ? {
                        borderColor: scoringClub.crest.primaryColor || '#10B981',
                        boxShadow: `inset 0 0 0 1px ${scoringClub.crest.secondaryColor || '#FDE047'}44`,
                        backgroundColor: `${scoringClub.crest.primaryColor || '#0F172A'}22`,
                      }
                    : { borderColor: 'rgb(51 65 85)' }
                }
                title={
                  scoringClub
                    ? `Posse de bola (cores do ${scoringClub.shortName} após o gol)`
                    : 'Posse de bola ao vivo'
                }
              >
                <span
                  className="font-sans text-[10px] font-bold uppercase tracking-wider"
                  style={scoringClub ? { color: scoringClub.crest.secondaryColor || '#FDE047' } : undefined}
                >
                  Posse:
                </span>
                <span className="font-bold text-white">
                  {homeClub.shortName} {telemetry.possessionHome}%
                </span>
                <div className="w-16 sm:w-20 h-2 rounded-full bg-slate-800 overflow-hidden flex border border-slate-700">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${telemetry.possessionHome}%`,
                      backgroundColor: possColorA,
                    }}
                  />
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${telemetry.possessionAway}%`,
                      backgroundColor: possColorB,
                    }}
                  />
                </div>
                <span className="font-bold text-white">
                  {telemetry.possessionAway}% {awayClub.shortName}
                </span>
              </div>
            );
          })()}
          {onOpenQuickSub && matchStarted && !finished && (
            <button
              type="button"
              onClick={onOpenQuickSub}
              className="inline-flex items-center gap-1 rounded-md border club-btn-soft px-2 py-1 text-[11px] font-sans font-bold cursor-pointer"
              title="Pausar e realizar substituição rápida"
            >
              <ArrowLeftRight className="h-3 w-3" />
              <span className="hidden sm:inline">Subs</span> ({subsUsed}/{maxSubs})
            </button>
          )}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Sair da Tela Cheia (Esc)' : 'Ver Campo 2D em Tela Cheia'}
              className="ml-0.5 inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-950/50 px-2 py-1 text-[11px] font-sans font-semibold text-emerald-200 hover:bg-emerald-900/70 cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sair da Tela Cheia</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Tela Cheia</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* 2D Top Eleven Broadcast Pitch */}
      <div
        className={`relative w-full aspect-[16/9] ${
          isFullscreen ? 'max-h-[calc(100vh-170px)]' : 'max-h-[300px]'
        } rounded-xl border-2 border-emerald-500/35 overflow-hidden shadow-inner select-none bg-[#0F4D2A]`}
      >
        {/* Uniform Single-Color Grass */}
        <div className="absolute inset-0 bg-[#135D33]" aria-hidden="true" />

        {/* Stadium Pitch Lines + Tactical Pass Vector SVG */}
        <svg
          viewBox="0 0 1000 560"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full pointer-events-none"
        >
          {/* Outer boundary */}
          <rect
            x="28"
            y="24"
            width="944"
            height="512"
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="3"
          />
          {/* Halfway line & center circle */}
          <line x1="500" y1="24" x2="500" y2="536" stroke="rgba(255,255,255,0.65)" strokeWidth="3" />
          <circle cx="500" cy="280" r="68" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="3" />
          <circle cx="500" cy="280" r="5" fill="rgba(255,255,255,0.8)" />
          {/* Left penalty box + 6 yard + goal */}
          <rect x="28" y="132" width="138" height="296" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="3" />
          <rect x="28" y="204" width="50" height="152" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="3" />
          <rect x="12" y="238" width="16" height="84" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.85)" strokeWidth="3" />
          {/* Right penalty box + 6 yard + goal */}
          <rect x="834" y="132" width="138" height="296" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="3" />
          <rect x="922" y="204" width="50" height="152" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="3" />
          <rect x="972" y="238" width="16" height="84" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.85)" strokeWidth="3" />

          {/* Pass Trajectory Line */}
          {carrierNode && targetNode && matchStarted && !finished && (
            <g>
              <line
                x1={carrierNode.x * 10}
                y1={carrierNode.y * 5.6}
                x2={targetNode.x * 10}
                y2={targetNode.y * 5.6}
                stroke="rgba(253, 224, 71, 0.72)"
                strokeWidth="2.5"
                strokeDasharray="8 6"
              />
              <circle
                cx={targetNode.x * 10}
                cy={targetNode.y * 5.6}
                r="14"
                fill="none"
                stroke="rgba(253, 224, 71, 0.45)"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>

        {/* Home Players */}
        {homeNodes.map((node, i) => {
          const isCarrier = carrierTeam === 'home' && carrierIndex === i;
          return (
            <div
              key={`h_${i}`}
              style={{
                left: `${node.x}%`,
                top: `${node.y}%`,
                transition: 'left 220ms linear, top 220ms linear',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
            >
              <div
                className={`relative rounded-md p-0.5 transition-transform ${
                  isCarrier ? 'ring-2 ring-amber-300 bg-amber-400/20 scale-110' : ''
                }`}
              >
                <KitPreview
                  kit={homeKitObj}
                  hideLabel
                  size={28}
                  isGoalkeeper={node.isGk}
                  shirtNumber={node.shirt}
                />
              </div>
              {matchStarted && (
                <div className="mt-0.5 h-0.5 w-5 rounded-full bg-black/60 overflow-hidden">
                  <div
                    className={`h-full ${
                      node.stamina >= 70
                        ? 'bg-emerald-400'
                        : node.stamina >= 50
                          ? 'bg-amber-400'
                          : 'bg-red-400'
                    }`}
                    style={{ width: `${node.stamina}%` }}
                  />
                </div>
              )}
              {(i === 0 || i >= 7 || isCarrier) && (
                <span className="mt-0.5 rounded bg-black/65 px-1 text-[9px] font-semibold text-white leading-tight whitespace-nowrap">
                  {node.label}
                </span>
              )}
            </div>
          );
        })}

        {/* Away Players */}
        {awayNodes.map((node, i) => {
          const isCarrier = carrierTeam === 'away' && carrierIndex === i;
          return (
            <div
              key={`a_${i}`}
              style={{
                left: `${node.x}%`,
                top: `${node.y}%`,
                transition: 'left 220ms linear, top 220ms linear',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
            >
              <div
                className={`relative rounded-md p-0.5 transition-transform ${
                  isCarrier ? 'ring-2 ring-amber-300 bg-amber-400/20 scale-110' : ''
                }`}
              >
                <KitPreview
                  kit={awayKitObj}
                  hideLabel
                  size={28}
                  isGoalkeeper={node.isGk}
                  shirtNumber={node.shirt}
                />
              </div>
              {matchStarted && (
                <div className="mt-0.5 h-0.5 w-5 rounded-full bg-black/60 overflow-hidden">
                  <div
                    className={`h-full ${
                      node.stamina >= 70
                        ? 'bg-emerald-400'
                        : node.stamina >= 50
                          ? 'bg-amber-400'
                          : 'bg-red-400'
                    }`}
                    style={{ width: `${node.stamina}%` }}
                  />
                </div>
              )}
              {(i === 0 || i >= 7 || isCarrier) && (
                <span className="mt-0.5 rounded bg-black/65 px-1 text-[9px] font-semibold text-white leading-tight whitespace-nowrap">
                  {node.label}
                </span>
              )}
            </div>
          );
        })}

        {/* Animated Ball */}
        <div
          style={{
            left: `${ballX}%`,
            top: `${ballY}%`,
            transition: 'left 200ms ease-out, top 200ms ease-out',
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10"
        >
          <div className="h-3.5 w-3.5 rounded-full bg-white border-2 border-slate-900 shadow-[0_0_10px_rgba(255,255,255,0.9)]" />
        </div>

        {/* Pre-kickoff Overlay CTA */}
        {!matchStarted && !finished && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/60 p-4 text-center">
            <p className="text-xs font-semibold text-amber-200 mb-2">
              Defina seu uniforme e postura antes do apito inicial
            </p>
            <button
              type="button"
              onClick={onStartMatch}
              className="rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-lg hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              Iniciar Partida
            </button>
          </div>
        )}

        {/* Goal Celebration Banner */}
        {recentGoal && matchStarted && (() => {
          const scoringClub = recentGoal.teamSide === 'home' ? homeClub : awayClub;
          const bgHex = scoringClub.crest.primaryColor || '#10B981';
          const borderHex = scoringClub.crest.secondaryColor || '#FDE047';
          return (
            <div className="absolute inset-x-0 top-3 z-20 flex justify-center pointer-events-none">
              <div
                className="rounded-full border-2 px-5 py-1.5 text-xs font-extrabold tracking-wide text-white shadow-xl"
                style={{
                  backgroundColor: bgHex,
                  borderColor: borderHex,
                  textShadow: '0 1px 3px rgba(0,0,0,0.85)',
                }}
              >
                GOOOOL! {recentGoal.playerName.toUpperCase()} ({recentGoal.minute}&apos;)
              </div>
            </div>
          );
        })()}
      </div>

      {/* Top Eleven Live Match Stats Strip (hidden in compact 3-column mode) */}
      {!compact && (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 rounded-lg border border-slate-800 club-card px-3 py-2 text-center text-[11px]">
          <div>
            <p className="text-slate-400">Posse de Bola</p>
            <p className="font-mono font-bold text-white tabular-nums mt-0.5">
              {telemetry.possessionHome}% - {telemetry.possessionAway}%
            </p>
          </div>
          <div>
            <p className="text-slate-400">Finalizações</p>
            <p className="font-mono font-bold text-white tabular-nums mt-0.5">
              {telemetry.shotsHome} - {telemetry.shotsAway}
            </p>
          </div>
          <div>
            <p className="text-slate-400">No Gol / Fora</p>
            <p className="font-mono font-bold text-emerald-400 tabular-nums mt-0.5">
              {telemetry.shotsOnTargetHome}/{telemetry.shotsOffTargetHome} - {telemetry.shotsOnTargetAway}/{telemetry.shotsOffTargetAway}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Desarmes</p>
            <p className="font-mono font-bold club-text-accent tabular-nums mt-0.5">
              {telemetry.tacklesHome} - {telemetry.tacklesAway}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Erros de Passe</p>
            <p className="font-mono font-bold text-slate-300 tabular-nums mt-0.5">
              {telemetry.passErrorsHome} - {telemetry.passErrorsAway}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Escanteios</p>
            <p className="font-mono font-bold text-amber-300 tabular-nums mt-0.5">
              {telemetry.cornersHome} - {telemetry.cornersAway}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
