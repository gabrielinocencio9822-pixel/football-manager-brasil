import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  Club,
  Player,
  PositionCode,
  TacticalSlot,
  TacticsConfig,
} from '../types/game';
import {
  evaluatePositionAdaptation,
  mapCoordinatesToPosition,
  POSITION_LABELS,
} from '../utils/tacticsHelpers';
import { ClubBadge } from './ClubBadge';
import { KitPreview } from './KitPreview';
import { PlayerStarBadge } from './PlayerStarBadge';

interface HalftimeTacticsModalProps {
  homeClub: Club;
  awayClub: Club;
  userClubId: string;
  homeGoals: number;
  awayGoals: number;
  phaseTitle: string;
  resumeButtonLabel: string;
  tactics: TacticsConfig;
  selectedKit: 'home' | 'away' | 'third';
  players: Player[];
  subsUsed: number;
  maxSubs: number;
  subbedOutIds: string[];
  sentOffIds?: string[];
  onMakeSubstitution: (benchPlayer: Player, outStarterId: string) => void;
  onUpdateTactics: (next: TacticsConfig) => void;
  onResumeMatch: () => void;
}

const FORMATION_PRESETS: Record<string, { role: PositionCode; x: number; y: number }[]> = {
  '4-3-3': [
    { role: 'GOL', x: 50, y: 90 },
    { role: 'LD', x: 84, y: 72 },
    { role: 'ZAG', x: 63, y: 75 },
    { role: 'ZAG', x: 37, y: 75 },
    { role: 'LE', x: 16, y: 72 },
    { role: 'VOL', x: 50, y: 56 },
    { role: 'MC', x: 68, y: 44 },
    { role: 'MEI', x: 34, y: 40 },
    { role: 'PD', x: 80, y: 24 },
    { role: 'ATA', x: 50, y: 16 },
    { role: 'PE', x: 20, y: 24 },
  ],
  '4-4-2': [
    { role: 'GOL', x: 50, y: 90 },
    { role: 'LD', x: 84, y: 72 },
    { role: 'ZAG', x: 63, y: 75 },
    { role: 'ZAG', x: 37, y: 75 },
    { role: 'LE', x: 16, y: 72 },
    { role: 'PD', x: 82, y: 47 },
    { role: 'MC', x: 60, y: 50 },
    { role: 'VOL', x: 40, y: 52 },
    { role: 'PE', x: 18, y: 47 },
    { role: 'ATA', x: 60, y: 19 },
    { role: 'ATA', x: 40, y: 19 },
  ],
  '4-2-3-1': [
    { role: 'GOL', x: 50, y: 90 },
    { role: 'LD', x: 84, y: 73 },
    { role: 'ZAG', x: 63, y: 76 },
    { role: 'ZAG', x: 37, y: 76 },
    { role: 'LE', x: 16, y: 73 },
    { role: 'VOL', x: 62, y: 56 },
    { role: 'VOL', x: 38, y: 56 },
    { role: 'PD', x: 80, y: 34 },
    { role: 'MEI', x: 50, y: 35 },
    { role: 'PE', x: 20, y: 34 },
    { role: 'ATA', x: 50, y: 15 },
  ],
  '3-5-2': [
    { role: 'GOL', x: 50, y: 90 },
    { role: 'ZAG', x: 72, y: 74 },
    { role: 'ZAG', x: 50, y: 76 },
    { role: 'ZAG', x: 28, y: 74 },
    { role: 'PD', x: 86, y: 48 },
    { role: 'VOL', x: 62, y: 54 },
    { role: 'VOL', x: 38, y: 54 },
    { role: 'MEI', x: 50, y: 38 },
    { role: 'PE', x: 14, y: 48 },
    { role: 'ATA', x: 60, y: 18 },
    { role: 'ATA', x: 40, y: 18 },
  ],
  '3-4-3': [
    { role: 'GOL', x: 50, y: 90 },
    { role: 'ZAG', x: 73, y: 75 },
    { role: 'ZAG', x: 50, y: 77 },
    { role: 'ZAG', x: 27, y: 75 },
    { role: 'LD', x: 85, y: 49 },
    { role: 'VOL', x: 61, y: 54 },
    { role: 'MC', x: 39, y: 50 },
    { role: 'LE', x: 15, y: 49 },
    { role: 'PD', x: 78, y: 22 },
    { role: 'ATA', x: 50, y: 16 },
    { role: 'PE', x: 22, y: 22 },
  ],
};

function getCompactPosLetter(pos: PositionCode): string {
  if (pos === 'GOL') return 'G';
  if (pos === 'LD' || pos === 'LE') return 'L';
  if (pos === 'ZAG') return 'Z';
  if (pos === 'VOL' || pos === 'MC' || pos === 'MEI') return 'M';
  return 'A';
}

function getShortPitchName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 2) return fullName;
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

export const HalftimeTacticsModal: React.FC<HalftimeTacticsModalProps> = ({
  homeClub,
  awayClub,
  userClubId,
  homeGoals,
  awayGoals,
  phaseTitle,
  resumeButtonLabel,
  tactics,
  selectedKit,
  players,
  subsUsed,
  maxSubs,
  subbedOutIds,
  sentOffIds,
  onMakeSubstitution,
  onUpdateTactics,
  onResumeMatch,
}) => {
  const userClub = homeClub.id === userClubId ? homeClub : awayClub;
  const activeKit = userClub.kits[selectedKit] || userClub.kits.home;
  const pitchRef = useRef<HTMLDivElement>(null);
  const [draggingPlayerId, setDraggingPlayerId] = useState<string | null>(null);
  const [dragSourceId, setDragSourceId] = useState<string | null>(null);
  const [dragTargetId, setDragTargetId] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [lockFormation, setLockFormation] = useState<boolean>(false);
  const pointerOriginRef = useRef<{
    playerId: string;
    x: number;
    y: number;
    assignedRole: PositionCode;
  } | null>(null);
  const didDragRef = useRef<{ moved: boolean }>({ moved: false });

  const playerMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const subbedOutSet = useMemo(() => new Set(subbedOutIds), [subbedOutIds]);
  const sentOffSet = useMemo(() => new Set(sentOffIds || []), [sentOffIds]);
  const starterIds = useMemo(() => new Set(tactics.starters.map((s) => s.playerId)), [tactics.starters]);

  const starterSlots = useMemo(
    () =>
      tactics.starters
        .map((slot) => {
          const player = playerMap.get(slot.playerId);
          if (!player) return null;
          return {
            slot,
            player,
            evaluation: evaluatePositionAdaptation(player, slot.assignedRole),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [tactics.starters, playerMap]
  );

  const benchPlayers = useMemo(
    () =>
      tactics.benchIds
        .map((id) => playerMap.get(id))
        .filter((p): p is Player => Boolean(p && !starterIds.has(p.id))),
    [tactics.benchIds, playerMap, starterIds]
  );

  const benchIdSet = useMemo(() => new Set(benchPlayers.map((p) => p.id)), [benchPlayers]);
  const subsExhausted = subsUsed >= maxSubs;

  const selectedPlayer = selectedPlayerId ? playerMap.get(selectedPlayerId) || null : null;
  const selectedIsBench = Boolean(selectedPlayer && benchIdSet.has(selectedPlayer.id) && !subbedOutSet.has(selectedPlayer.id));

  const teamEffectiveAvg =
    starterSlots.length > 0
      ? Math.round(
          starterSlots.reduce((acc, s) => acc + s.evaluation.effectiveOverall, 0) /
            starterSlots.length
        )
      : 0;
  const outOfPositionCount = starterSlots.filter((s) => s.evaluation.outOfPositionWarning).length;

  const swapOrSub = (sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const aStarter = starterIds.has(sourceId);
    const bStarter = starterIds.has(targetId);
    const aBench = benchIdSet.has(sourceId);
    const bBench = benchIdSet.has(targetId);

    if (aStarter && bStarter) {
      if (sentOffSet.has(sourceId) || sentOffSet.has(targetId)) return;
      const nextStarters = tactics.starters.map((s) => {
        if (s.playerId === sourceId) return { ...s, playerId: targetId };
        if (s.playerId === targetId) return { ...s, playerId: sourceId };
        return s;
      });
      onUpdateTactics({ ...tactics, starters: nextStarters });
      setSelectedPlayerId(null);
      return;
    }

    if (aBench && bStarter) {
      if (subsExhausted || subbedOutSet.has(sourceId) || sentOffSet.has(targetId)) return;
      const bp = playerMap.get(sourceId);
      if (bp) onMakeSubstitution(bp, targetId);
      setSelectedPlayerId(null);
      return;
    }

    if (aStarter && bBench) {
      if (subsExhausted || subbedOutSet.has(targetId) || sentOffSet.has(sourceId)) return;
      const bp = playerMap.get(targetId);
      if (bp) onMakeSubstitution(bp, sourceId);
      setSelectedPlayerId(null);
    }
  };

  const handleClickPlayer = (clickedId: string) => {
    if (subbedOutSet.has(clickedId) || sentOffSet.has(clickedId)) return;
    if (!selectedPlayerId) {
      setSelectedPlayerId(clickedId);
      return;
    }
    if (selectedPlayerId === clickedId) {
      setSelectedPlayerId(null);
      return;
    }
    swapOrSub(selectedPlayerId, clickedId);
  };

  const handlePointerDown = (playerId: string, e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    didDragRef.current.moved = false;
    const slot = tactics.starters.find((s) => s.playerId === playerId);
    pointerOriginRef.current = slot
      ? { playerId, x: slot.x, y: slot.y, assignedRole: slot.assignedRole }
      : null;
    setDragTargetId(null);
    setDraggingPlayerId(playerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingPlayerId || !pitchRef.current) return;
    const rect = pitchRef.current.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;

    let hoverTarget: string | null = null;
    let bestDist = 9;
    for (const s of tactics.starters) {
      if (s.playerId === draggingPlayerId) continue;
      const dist = Math.hypot(s.x - rawX, s.y - rawY);
      if (dist < bestDist) {
        bestDist = dist;
        hoverTarget = s.playerId;
      }
    }
    setDragTargetId(hoverTarget);
    if (hoverTarget) didDragRef.current.moved = true;

    if (lockFormation) return;

    const x = Math.max(8, Math.min(92, Math.round(rawX)));
    const y = Math.max(9, Math.min(91, Math.round(rawY)));
    const cur = tactics.starters.find((s) => s.playerId === draggingPlayerId);
    if (cur && (Math.abs(cur.x - x) > 1 || Math.abs(cur.y - y) > 1)) {
      didDragRef.current.moved = true;
    }
    const mappedRole = mapCoordinatesToPosition(x, y);
    onUpdateTactics({
      ...tactics,
      starters: tactics.starters.map((s) =>
        s.playerId === draggingPlayerId ? { ...s, x, y, assignedRole: mappedRole } : s
      ),
    });
  };

  const handlePointerUp = (playerId?: string) => {
    const origin = pointerOriginRef.current;
    if (draggingPlayerId && dragTargetId && dragTargetId !== draggingPlayerId) {
      const nextStarters = tactics.starters.map((s) => {
        if (s.playerId === draggingPlayerId) {
          return {
            ...(origin && origin.playerId === draggingPlayerId
              ? { ...s, x: origin.x, y: origin.y, assignedRole: origin.assignedRole }
              : s),
            playerId: dragTargetId,
          };
        }
        if (s.playerId === dragTargetId) {
          return { ...s, playerId: draggingPlayerId };
        }
        return s;
      });
      onUpdateTactics({ ...tactics, starters: nextStarters });
      setSelectedPlayerId(null);
    } else if (draggingPlayerId && !didDragRef.current.moved && playerId) {
      handleClickPlayer(playerId);
    }
    pointerOriginRef.current = null;
    setDragTargetId(null);
    setDraggingPlayerId(null);
  };

  const applyFormationPreset = (presetName: string) => {
    const coords = FORMATION_PRESETS[presetName];
    if (!coords) return;
    const nextStarters: TacticalSlot[] = tactics.starters.map((s, idx) => {
      const target = coords[idx];
      if (!target) return s;
      return { ...s, x: target.x, y: target.y, assignedRole: target.role };
    });
    onUpdateTactics({
      ...tactics,
      name: presetName,
      formation: presetName as TacticsConfig['formation'],
      starters: nextStarters,
    });
  };

  const activePresetKey =
    Object.keys(FORMATION_PRESETS).find((f) => tactics.name.startsWith(f)) || '4-3-3';

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/88 p-2 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-[1260px] rounded-2xl border club-border-accent club-workspace-bg text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        {/* Top Halftime Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 club-card-header px-4 py-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <ClubBadge crest={userClub.crest} shortName={userClub.shortName} clubId={userClub.id} size={36} />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                {phaseTitle}
              </p>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                Escalação &amp; Substituições · {homeClub.shortName} {homeGoals} x {awayGoals} {awayClub.shortName}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-200 font-mono tabular-nums">
              Substituições: <strong className="club-text-accent">{subsUsed}/{maxSubs}</strong>
            </span>
            <span className="text-xs text-slate-200 font-mono tabular-nums">
              Força: <strong className="club-text-accent">{teamEffectiveAvg}</strong>
            </span>
            <button
              type="button"
              data-gp-start="true"
              onClick={onResumeMatch}
              className="inline-flex items-center gap-2 rounded-lg club-btn-primary px-4 py-2 text-xs font-extrabold shadow cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {resumeButtonLabel}
            </button>
          </div>
        </div>

        {/* Instruction & Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 club-card px-4 py-2 text-xs shrink-0">
          <p className="text-slate-300">
            {selectedPlayer
              ? selectedIsBench
                ? `Selecionado no banco: ${selectedPlayer.name} — clique em qualquer titular no campo para substituir.`
                : `Selecionado em campo: ${selectedPlayer.name} — clique em um reserva para substituir ou em outro titular para trocar posição.`
              : 'Arraste uma camisa do banco sobre um titular no campo para substituir na hora, ou clique para trocar.'}
          </p>
          <div className="flex items-center gap-3 shrink-0">
            {outOfPositionCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5" />
                {outOfPositionCount} fora de posição
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 club-text-accent font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Time encaixado
              </span>
            )}
          </div>
        </div>

        {/* Main Body: Pitch (Left) + Bench & Tactical Controls (Right) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT: Mowed Striped Pitch (Same aesthetic as TacticsBoardView) */}
          <div className="lg:col-span-5">
            <div
              ref={pitchRef}
              onPointerMove={handlePointerMove}
              onPointerUp={() => handlePointerUp()}
              onPointerCancel={() => handlePointerUp()}
              className="relative aspect-[4/5] w-full max-w-[470px] mx-auto select-none overflow-hidden rounded-xl border-2 border-emerald-950 bg-[#1B5E20] shadow-lg touch-none"
            >
              <svg viewBox="0 0 100 125" className="absolute inset-0 h-full w-full pointer-events-none">
                <rect x="0" y="0" width="100" height="125" fill="#276922" />
                <rect x="3.5" y="3.5" width="93" height="118" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.7" />
                <line x1="3.5" y1="62.5" x2="96.5" y2="62.5" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
                <circle cx="50" cy="62.5" r="11.5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
                <circle cx="50" cy="62.5" r="0.9" fill="#FFFFFF" />
                <rect x="23" y="3.5" width="54" height="17" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
                <rect x="36" y="3.5" width="28" height="6.2" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
                <path d="M40,20.5 A12,12 0 0 0 60,20.5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.6" />
                <rect x="23" y="104.5" width="54" height="17" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
                <rect x="36" y="115.3" width="28" height="6.2" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
                <path d="M40,104.5 A12,12 0 0 1 60,104.5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.6" />
              </svg>

              {starterSlots.map(({ slot, player, evaluation }) => {
                const isSentOff = sentOffSet.has(player.id);
                const isSelected = selectedPlayerId === player.id;
                const isDropTarget = !isSentOff && dragTargetId === player.id;
                const highlightForBenchSub = Boolean(selectedIsBench && !subsExhausted && !isSentOff);
                const isCaptain = tactics.captainId === player.id;
                const isGk = slot.assignedRole === 'GOL' || player.primaryPosition === 'GOL';

                return (
                  <div
                    key={player.id}
                    role="button"
                    tabIndex={0}
                    data-gp-item="true"
                    aria-label={`${player.name} (${slot.assignedRole})${isSentOff ? ' - Expulso' : ''}`}
                    onPointerDown={(e) => {
                      if (isSentOff) return;
                      handlePointerDown(player.id, e);
                    }}
                    onPointerUp={(e) => {
                      if (isSentOff) return;
                      e.stopPropagation();
                      handlePointerUp(player.id);
                    }}
                    onClick={(e) => {
                      if (isSentOff) return;
                      if (e.detail === 0) {
                        handleClickPlayer(player.id);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (isSentOff) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleClickPlayer(player.id);
                      }
                    }}
                    onDragOver={(e) => {
                      if (isSentOff) return;
                      e.preventDefault();
                      if (dragSourceId && dragSourceId !== player.id) {
                        setDragTargetId(player.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragTargetId === player.id) setDragTargetId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (isSentOff) return;
                      const src = e.dataTransfer.getData('text/plain') || dragSourceId;
                      setDragSourceId(null);
                      setDragTargetId(null);
                      if (src && src !== player.id) {
                        swapOrSub(src, player.id);
                      }
                    }}
                    style={{
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute z-10 flex flex-col items-center transition-transform ${
                      isSentOff
                        ? 'opacity-45 cursor-not-allowed'
                        : isDropTarget
                          ? 'z-30 scale-115 cursor-grab active:cursor-grabbing'
                          : isSelected
                            ? 'z-20 scale-110 cursor-grab active:cursor-grabbing'
                            : 'hover:scale-105 cursor-grab active:cursor-grabbing'
                    }`}
                  >
                    <div
                      className={`relative rounded-lg p-0.5 transition-all ${
                        isSentOff
                          ? 'ring-2 ring-rose-500 bg-rose-950/50'
                          : isDropTarget
                            ? 'club-ring-active club-bg-soft shadow-lg'
                            : isSelected
                              ? 'ring-2 ring-amber-300 bg-amber-400/20'
                              : highlightForBenchSub
                                ? 'club-ring-active club-bg-soft'
                                : ''
                      }`}
                    >
                      <KitPreview
                        kit={activeKit}
                        hideLabel
                        size={38}
                        isGoalkeeper={isGk}
                        shirtNumber={player.shirtNumber}
                      />
                      {player.starTier && player.starTier !== 'none' && (
                        <span className="absolute -right-1 -top-1 rounded-full bg-slate-950/90 p-0.5 border border-slate-700">
                          <PlayerStarBadge tier={player.starTier} size={10} />
                        </span>
                      )}
                      {isCaptain && (
                        <span className="absolute -left-1.5 -top-1 rounded bg-amber-400 px-1 text-[8px] font-black text-slate-950 shadow">
                          C
                        </span>
                      )}
                      {isSentOff && (
                        <span
                          title="Expulso (não pode ser substituído)"
                          className="absolute -left-1.5 -bottom-0.5 rounded bg-rose-600 px-1 text-[8px] font-black text-white shadow"
                        >
                          🟥
                        </span>
                      )}
                      {evaluation.outOfPositionWarning && !isSentOff && (
                        <span
                          title={`Improvisado em ${slot.assignedRole} (orig ${player.primaryPosition})`}
                          className="absolute -bottom-0.5 -right-1 rounded-full bg-amber-500 p-0.5 text-slate-950 shadow"
                        >
                          <AlertTriangle className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 rounded bg-[#0A1014]/90 px-1.5 py-0.5 text-center shadow border border-white/15">
                      <p className="max-w-[88px] truncate text-[10px] font-bold text-white leading-tight">
                        {getShortPitchName(player.name)}
                      </p>
                      <p className={`font-mono tabular-nums text-[9px] font-semibold leading-tight ${isSentOff ? 'text-rose-400' : 'club-text-accent'}`}>
                        {isSentOff
                          ? 'EXPULSO'
                          : `${getCompactPosLetter(slot.assignedRole)} · F:${evaluation.effectiveOverall} E:${player.fitness}`}
                      </p>
                    </div>
                  </div>
                );
              })}

              <label className="absolute bottom-2 right-2 z-20 flex items-center gap-1.5 rounded bg-slate-950/80 px-2 py-1 text-[11px] font-medium text-white border border-white/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockFormation}
                  onChange={(e) => setLockFormation(e.target.checked)}
                  className="club-range rounded"
                />
                travar posições
              </label>
            </div>
          </div>

          {/* RIGHT: Reserve Bench & Tactical Controls */}
          <div className="lg:col-span-7 space-y-3.5">
            {/* Banco de Reservas */}
            <section className="overflow-hidden rounded-xl border border-white/15 club-card">
              <div className="flex flex-wrap items-center justify-between gap-2 club-card-header border-b border-white/10 px-3 py-2 text-xs font-bold text-white">
                <span className="inline-flex items-center gap-1.5">
                  <ArrowLeftRight className="h-3.5 w-3.5 club-text-accent" />
                  Banco de Reservas ({benchPlayers.length}) · {subsUsed}/{maxSubs} usadas
                </span>
                <span className="text-[11px] font-normal text-slate-300">
                  {subsExhausted ? 'Limite de substituições atingido' : 'Arraste para o campo ou clique para substituir'}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 p-2.5 club-card">
                {benchPlayers.map((bp) => {
                  const wasSubbedOut = subbedOutSet.has(bp.id);
                  const disabled = subsExhausted || wasSubbedOut;
                  const isSelected = selectedPlayerId === bp.id;
                  const isGk = bp.primaryPosition === 'GOL';

                  return (
                    <button
                      key={bp.id}
                      type="button"
                      draggable={!disabled}
                      disabled={disabled}
                      onDragStart={(e) => {
                        if (disabled) return;
                        e.dataTransfer.setData('text/plain', bp.id);
                        e.dataTransfer.effectAllowed = 'move';
                        setDragSourceId(bp.id);
                      }}
                      onDragEnd={() => {
                        setDragSourceId(null);
                        setDragTargetId(null);
                      }}
                      onClick={() => handleClickPlayer(bp.id)}
                      className={`relative flex flex-col items-center rounded-lg p-1.5 text-center transition-all ${
                        wasSubbedOut
                          ? 'opacity-40 bg-slate-900/60 cursor-not-allowed'
                          : subsExhausted
                            ? 'opacity-50 cursor-not-allowed'
                            : isSelected
                              ? 'club-bg-soft club-ring-active cursor-pointer'
                              : 'hover:bg-white/10 cursor-grab active:cursor-grabbing'
                      }`}
                    >
                      <div className="relative">
                        <KitPreview
                          kit={activeKit}
                          hideLabel
                          size={34}
                          isGoalkeeper={isGk}
                          shirtNumber={bp.shirtNumber}
                        />
                        {bp.starTier && bp.starTier !== 'none' && (
                          <span className="absolute -right-1 -top-1 rounded-full bg-slate-950/90 p-0.5 border border-slate-700">
                            <PlayerStarBadge tier={bp.starTier} size={10} />
                          </span>
                        )}
                      </div>
                      <p className="mt-1 w-full truncate text-[10px] font-semibold text-white leading-tight">
                        {getShortPitchName(bp.name)}
                      </p>
                      <p className="font-mono tabular-nums text-[9px] text-slate-300 leading-tight">
                        {wasSubbedOut
                          ? 'Saiu'
                          : `${getCompactPosLetter(bp.primaryPosition)} · F:${bp.overall} E:${bp.fitness}`}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Selected Starter Quick Info */}
            {selectedPlayer && (
              <section className="rounded-xl border border-white/10 club-card px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <KitPreview
                    kit={activeKit}
                    hideLabel
                    size={30}
                    isGoalkeeper={selectedPlayer.primaryPosition === 'GOL'}
                    shirtNumber={selectedPlayer.shirtNumber}
                  />
                  <div>
                    <p className="font-bold text-white">{selectedPlayer.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {selectedPlayer.primaryPosition} ({POSITION_LABELS[selectedPlayer.primaryPosition]}) · OVR {selectedPlayer.overall} · Energia {selectedPlayer.fitness}%
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPlayerId(null)}
                  className="text-[11px] font-semibold text-amber-300 hover:underline cursor-pointer"
                >
                  Limpar seleção
                </button>
              </section>
            )}

            {/* Tactical Adjustments Panel */}
            <section className="rounded-xl border border-white/10 club-card p-3.5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                <span className="font-bold text-white">Ajustes Táticos para o Próximo Tempo</span>
                <button
                  type="button"
                  onClick={() => applyFormationPreset('4-3-3')}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Resetar 4-3-3
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Esquema Tático</label>
                  <select
                    value={activePresetKey}
                    onChange={(e) => applyFormationPreset(e.target.value)}
                    className="w-full rounded-lg border border-white/15 club-card-header px-2.5 py-1.5 text-white"
                  >
                    {Object.keys(FORMATION_PRESETS).map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Postura</label>
                  <select
                    value={tactics.mentality}
                    onChange={(e) =>
                      onUpdateTactics({
                        ...tactics,
                        mentality: e.target.value as TacticsConfig['mentality'],
                      })
                    }
                    className="w-full rounded-lg border border-white/15 club-card-header px-2.5 py-1.5 text-white"
                  >
                    <option value="Defensivo">Defensivo</option>
                    <option value="Equilibrado">Equilibrado</option>
                    <option value="Ofensivo">Ofensivo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Pressão</label>
                  <select
                    value={tactics.pressing}
                    onChange={(e) =>
                      onUpdateTactics({
                        ...tactics,
                        pressing: e.target.value as TacticsConfig['pressing'],
                      })
                    }
                    className="w-full rounded-lg border border-white/15 club-card-header px-2.5 py-1.5 text-white"
                  >
                    <option value="Baixa">Baixa</option>
                    <option value="Média">Média</option>
                    <option value="Alta">Alta</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Linha Defensiva</label>
                  <select
                    value={tactics.defensiveLine}
                    onChange={(e) =>
                      onUpdateTactics({
                        ...tactics,
                        defensiveLine: e.target.value as TacticsConfig['defensiveLine'],
                      })
                    }
                    className="w-full rounded-lg border border-white/15 club-card-header px-2.5 py-1.5 text-white"
                  >
                    <option value="Recuada">Recuada</option>
                    <option value="Equilibrada">Equilibrada</option>
                    <option value="Adiantada">Adiantada</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Ritmo</label>
                  <select
                    value={tactics.tempo}
                    onChange={(e) =>
                      onUpdateTactics({
                        ...tactics,
                        tempo: e.target.value as TacticsConfig['tempo'],
                      })
                    }
                    className="w-full rounded-lg border border-white/15 club-card-header px-2.5 py-1.5 text-white"
                  >
                    <option value="Lento">Lento</option>
                    <option value="Controlado">Controlado</option>
                    <option value="Rápido">Rápido</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Marcação</label>
                  <select
                    value={tactics.marking}
                    onChange={(e) =>
                      onUpdateTactics({
                        ...tactics,
                        marking: e.target.value as TacticsConfig['marking'],
                      })
                    }
                    className="w-full rounded-lg border border-white/15 club-card-header px-2.5 py-1.5 text-white"
                  >
                    <option value="Zona">Zona</option>
                    <option value="Individual">Individual</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Comport. Ofensivo</label>
                  <select
                    value={tactics.attackingBehavior || 'Equilibrado'}
                    onChange={(e) =>
                      onUpdateTactics({
                        ...tactics,
                        attackingBehavior: e.target.value as TacticsConfig['attackingBehavior'],
                      })
                    }
                    className="w-full rounded-lg border border-white/15 club-card-header px-2.5 py-1.5 text-white"
                  >
                    <option value="Equilibrado">Equilibrado</option>
                    <option value="Posse de Bola">Posse de Bola</option>
                    <option value="Contra-Ataque">Contra-Ataque</option>
                    <option value="Ataque Pelas Pontas">Pelas Pontas</option>
                    <option value="Ataque Direto">Ataque Direto</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Comport. Defensivo</label>
                  <select
                    value={tactics.defensiveBehavior || 'Compacto'}
                    onChange={(e) =>
                      onUpdateTactics({
                        ...tactics,
                        defensiveBehavior: e.target.value as TacticsConfig['defensiveBehavior'],
                      })
                    }
                    className="w-full rounded-lg border border-white/15 club-card-header px-2.5 py-1.5 text-white"
                  >
                    <option value="Compacto">Compacto</option>
                    <option value="Pressão Alta">Pressão Alta</option>
                    <option value="Bloco Médio">Bloco Médio</option>
                    <option value="Bloco Baixo">Bloco Baixo</option>
                    <option value="Linha Alta">Linha Alta</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Largura</label>
                  <select
                    value={tactics.width || 'Normal'}
                    onChange={(e) =>
                      onUpdateTactics({
                        ...tactics,
                        width: e.target.value as TacticsConfig['width'],
                      })
                    }
                    className="w-full rounded-lg border border-white/15 club-card-header px-2.5 py-1.5 text-white"
                  >
                    <option value="Fechado">Fechado</option>
                    <option value="Normal">Normal</option>
                    <option value="Aberto">Aberto</option>
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(tactics.offsideTrap)}
                  onChange={(e) => onUpdateTactics({ ...tactics, offsideTrap: e.target.checked })}
                  className="rounded"
                />
                Armadilha de Impedimento
              </label>
            </section>

            {/* Bottom Confirm CTA */}
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onResumeMatch}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl club-btn-primary px-6 py-2.5 text-sm font-extrabold shadow-lg cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                {resumeButtonLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
