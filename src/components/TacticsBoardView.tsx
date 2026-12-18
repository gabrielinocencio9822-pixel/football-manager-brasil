import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Play,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Club,
  MatchFixture,
  Player,
  PlayerIndividualInstruction,
  PositionCode,
  SavedTacticPreset,
  TacticalSlot,
  TacticsConfig,
} from '../types/game';
import {
  evaluatePositionAdaptation,
  mapCoordinatesToPosition,
  POSITION_LABELS,
  sanitizeTacticsForMatch,
} from '../utils/tacticsHelpers';
import { getPlayerAvailabilityStatus } from '../utils/financeAndTraining';
import { formatCurrency } from '../utils/formatters';
import { getStarTierLabel } from '../utils/playerEvolution';
import { soundEngine } from '../utils/soundEngine';
import { KitPreview } from './KitPreview';
import { ClubBadge } from './ClubBadge';
import { PlayerStarBadge } from './PlayerStarBadge';

interface TacticsBoardViewProps {
  club: Club | null;
  squad: Player[];
  tactics: TacticsConfig;
  selectedKit?: 'home' | 'away' | 'third';
  nextMatch?: MatchFixture | null;
  nextOpponent?: Club | null;
  currencySymbol?: string;
  onSelectKit?: (kit: 'home' | 'away' | 'third') => void;
  onPlayNextMatch?: () => void;
  onBackToClub?: () => void;
  onUpdateTactics: (next: TacticsConfig) => void;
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

function getFootCode(foot: Player['preferredFoot']): string {
  if (foot === 'Esquerdo') return 'E';
  if (foot === 'Ambidestro') return 'A';
  return 'D';
}

function getShortPitchName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 2) return fullName;
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

export const TacticsBoardView: React.FC<TacticsBoardViewProps> = ({
  club,
  squad,
  tactics,
  selectedKit = 'home',
  nextMatch = null,
  nextOpponent = null,
  currencySymbol = 'R$',
  onSelectKit,
  onPlayNextMatch,
  onBackToClub,
  onUpdateTactics,
}) => {
  const pitchRef = useRef<HTMLDivElement>(null);
  const [draggingPlayerId, setDraggingPlayerId] = useState<string | null>(null);
  const [dragSourceId, setDragSourceId] = useState<string | null>(null);
  const [dragTargetId, setDragTargetId] = useState<string | null>(null);
  const pointerOriginRef = useRef<{
    playerId: string;
    x: number;
    y: number;
    assignedRole: PositionCode;
  } | null>(null);
  const [didDragRef] = useState<{ moved: boolean }>({ moved: false });
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(
    tactics.starters[0]?.playerId || null
  );
  const [useDefaultFormationLock, setUseDefaultFormationLock] = useState<boolean>(false);
  const [showAdvancedTactics, setShowAdvancedTactics] = useState<boolean>(true);
  const [presetNameInput, setPresetNameInput] = useState<string>('');

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    squad.forEach((p) => map.set(p.id, p));
    return map;
  }, [squad]);

  if (!club) {
    return (
      <div className="rounded-xl border border-white/10 club-card p-10 text-center space-y-2">
        <Users className="mx-auto h-9 w-9 text-slate-500" />
        <h2 className="font-display text-2xl font-bold text-white">Sem Clube Ativo</h2>
        <p className="text-sm text-slate-400">
          Aceite uma proposta na Visão Geral para montar a escalação e o posicionamento tático da sua equipe.
        </p>
      </div>
    );
  }

  const starterSlots = tactics.starters
    .map((slot) => {
      const player = playerMap.get(slot.playerId);
      if (!player) return null;
      const evaluation = evaluatePositionAdaptation(player, slot.assignedRole);
      return { slot, player, evaluation };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const starterIds = new Set(tactics.starters.map((s) => s.playerId));
  const benchPlayers = tactics.benchIds
    .map((id) => playerMap.get(id))
    .filter((p): p is Player => Boolean(p && !starterIds.has(p.id)));
  const benchIdSet = new Set(benchPlayers.map((p) => p.id));
  const availablePlayers = squad.filter((p) => !starterIds.has(p.id) && !benchIdSet.has(p.id));

  const activeKitDesign = club.kits[selectedKit] || club.kits.home;

  const selectedPlayer =
    (selectedPlayerId ? playerMap.get(selectedPlayerId) : null) ||
    starterSlots[0]?.player ||
    null;
  const selectedStarterInfo = selectedPlayer
    ? starterSlots.find((s) => s.player.id === selectedPlayer.id) || null
    : null;

  const unavailableStarterIds = new Set(
    starterSlots
      .filter((s) => getPlayerAvailabilityStatus(s.player, nextMatch?.competitionId).unavailable)
      .map((s) => s.player.id)
  );
  const outOfPositionCount = starterSlots.filter((s) => s.evaluation.outOfPositionWarning).length;
  const teamEffectiveAvg =
    starterSlots.length > 0
      ? Math.round(
          starterSlots.reduce((acc, s) => acc + s.evaluation.effectiveOverall, 0) /
            starterSlots.length
        )
      : 0;

  const swapPlayersDirectly = (sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;

    const aIsStarter = starterIds.has(sourceId);
    const bIsStarter = starterIds.has(targetId);
    const aIsBench = benchIdSet.has(sourceId);
    const bIsBench = benchIdSet.has(targetId);

    // Swap two starters directly on the pitch
    if (aIsStarter && bIsStarter) {
      const nextStarters = tactics.starters.map((s) => {
        if (s.playerId === sourceId) return { ...s, playerId: targetId };
        if (s.playerId === targetId) return { ...s, playerId: sourceId };
        return s;
      });
      onUpdateTactics({ ...tactics, starters: nextStarters });
      setSelectedPlayerId(targetId);
      return;
    }

    // Swap starter <-> bench or available
    if (aIsStarter && !bIsStarter) {
      const nextStarters = tactics.starters.map((s) =>
        s.playerId === sourceId ? { ...s, playerId: targetId } : s
      );
      const nextBench = bIsBench
        ? tactics.benchIds.map((id) => (id === targetId ? sourceId : id))
        : tactics.benchIds;
      onUpdateTactics({
        ...tactics,
        starters: nextStarters,
        benchIds: nextBench,
        captainId: tactics.captainId === sourceId ? targetId : tactics.captainId,
        penaltyTakerId: tactics.penaltyTakerId === sourceId ? targetId : tactics.penaltyTakerId,
        freeKickTakerId: tactics.freeKickTakerId === sourceId ? targetId : tactics.freeKickTakerId,
        cornerTakerId: tactics.cornerTakerId === sourceId ? targetId : tactics.cornerTakerId,
      });
      setSelectedPlayerId(targetId);
      return;
    }

    if (!aIsStarter && bIsStarter) {
      const nextStarters = tactics.starters.map((s) =>
        s.playerId === targetId ? { ...s, playerId: sourceId } : s
      );
      const nextBench = aIsBench
        ? tactics.benchIds.map((id) => (id === sourceId ? targetId : id))
        : tactics.benchIds;
      onUpdateTactics({
        ...tactics,
        starters: nextStarters,
        benchIds: nextBench,
        captainId: tactics.captainId === targetId ? sourceId : tactics.captainId,
        penaltyTakerId: tactics.penaltyTakerId === targetId ? sourceId : tactics.penaltyTakerId,
        freeKickTakerId: tactics.freeKickTakerId === targetId ? sourceId : tactics.freeKickTakerId,
        cornerTakerId: tactics.cornerTakerId === targetId ? sourceId : tactics.cornerTakerId,
      });
      setSelectedPlayerId(sourceId);
      return;
    }

    // Swap two bench players positions
    if (aIsBench && bIsBench) {
      const nextBench = tactics.benchIds.map((id) => {
        if (id === sourceId) return targetId;
        if (id === targetId) return sourceId;
        return id;
      });
      onUpdateTactics({ ...tactics, benchIds: nextBench });
      setSelectedPlayerId(targetId);
      return;
    }

    // Swap bench <-> available
    if (aIsBench && !bIsBench) {
      const nextBench = tactics.benchIds.map((id) => (id === sourceId ? targetId : id));
      onUpdateTactics({ ...tactics, benchIds: nextBench });
      setSelectedPlayerId(targetId);
      return;
    }
    if (!aIsBench && bIsBench) {
      const nextBench = tactics.benchIds.map((id) => (id === targetId ? sourceId : id));
      onUpdateTactics({ ...tactics, benchIds: nextBench });
      setSelectedPlayerId(sourceId);
      return;
    }

    setSelectedPlayerId(targetId);
  };

  const handlePointerDown = (playerId: string, e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    didDragRef.moved = false;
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

    // Detect hover over another starter for quick drag-and-drop swap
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
    if (hoverTarget) {
      didDragRef.moved = true;
    }

    if (useDefaultFormationLock) return;

    const x = Math.max(8, Math.min(92, Math.round(rawX)));
    const y = Math.max(9, Math.min(91, Math.round(rawY)));

    const currentSlot = tactics.starters.find((s) => s.playerId === draggingPlayerId);
    if (currentSlot && (Math.abs(currentSlot.x - x) > 1 || Math.abs(currentSlot.y - y) > 1)) {
      didDragRef.moved = true;
    }

    const mappedRole = mapCoordinatesToPosition(x, y);
    const nextStarters: TacticalSlot[] = tactics.starters.map((s) =>
      s.playerId === draggingPlayerId ? { ...s, x, y, assignedRole: mappedRole } : s
    );
    onUpdateTactics({
      ...tactics,
      name: tactics.name.includes('Personalizado') ? tactics.name : `${tactics.name} (Personalizado)`,
      starters: nextStarters,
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
      setSelectedPlayerId(dragTargetId);
    } else if (draggingPlayerId && !didDragRef.moved && playerId) {
      handleSelectOrSwapAnyPlayer(playerId);
    }
    pointerOriginRef.current = null;
    setDragTargetId(null);
    setDraggingPlayerId(null);
  };

  const handleSelectOrSwapAnyPlayer = (clickedId: string) => {
    if (!selectedPlayerId) {
      setSelectedPlayerId(clickedId);
      return;
    }
    if (selectedPlayerId === clickedId) {
      setSelectedPlayerId(null);
      return;
    }
    swapPlayersDirectly(selectedPlayerId, clickedId);
  };

  const applyPreset = (presetName: string) => {
    const coords = FORMATION_PRESETS[presetName];
    if (!coords) return;
    const nextStarters = tactics.starters.map((s, idx) => {
      const target = coords[idx];
      if (!target) return s;
      return {
        ...s,
        x: target.x,
        y: target.y,
        assignedRole: target.role,
      };
    });
    onUpdateTactics({
      ...tactics,
      name: presetName,
      formation: presetName as TacticsConfig['formation'],
      starters: nextStarters,
    });
  };

  const handleSaveCustomPreset = () => {
    const label = presetNameInput.trim() || `${tactics.name} (${tactics.mentality})`;
    const newPreset: SavedTacticPreset = {
      id: `preset_${Date.now()}`,
      name: label,
      config: {
        name: tactics.name,
        formation: tactics.formation,
        mentality: tactics.mentality,
        playFocus: tactics.playFocus,
        pressing: tactics.pressing,
        marking: tactics.marking,
        defensiveLine: tactics.defensiveLine,
        tempo: tactics.tempo,
        attackingBehavior: tactics.attackingBehavior,
        defensiveBehavior: tactics.defensiveBehavior,
        width: tactics.width,
        offsideTrap: tactics.offsideTrap,
        playerInstructions: tactics.playerInstructions,
        slotLayout: tactics.starters.map((s) => ({
          x: s.x,
          y: s.y,
          assignedRole: s.assignedRole,
        })),
      },
    };
    const nextPresets = [newPreset, ...(tactics.savedPresets || [])].slice(0, 6);
    onUpdateTactics({ ...tactics, savedPresets: nextPresets });
    setPresetNameInput('');
  };

  const handleApplySavedPreset = (preset: SavedTacticPreset) => {
    const layout = preset.config.slotLayout;
    const nextStarters = layout && layout.length === tactics.starters.length
      ? tactics.starters.map((s, idx) => ({
          ...s,
          x: layout[idx].x,
          y: layout[idx].y,
          assignedRole: layout[idx].assignedRole,
        }))
      : tactics.starters;
    onUpdateTactics({
      ...tactics,
      ...preset.config,
      starters: nextStarters,
      savedPresets: tactics.savedPresets,
    });
  };

  const handleDeleteSavedPreset = (id: string) => {
    onUpdateTactics({
      ...tactics,
      savedPresets: (tactics.savedPresets || []).filter((p) => p.id !== id),
    });
  };

  const handleAutoSelectBestXI = (formationKey?: string) => {
    const baseName =
      formationKey ||
      Object.keys(FORMATION_PRESETS).find((f) => tactics.name.startsWith(f)) ||
      '4-3-3';
    const coords = FORMATION_PRESETS[baseName] || FORMATION_PRESETS['4-3-3'];
    const pool = [...squad].sort((a, b) => {
      const aUnavail = getPlayerAvailabilityStatus(a, nextMatch?.competitionId).unavailable ? 1 : 0;
      const bUnavail = getPlayerAvailabilityStatus(b, nextMatch?.competitionId).unavailable ? 1 : 0;
      if (aUnavail !== bUnavail) return aUnavail - bUnavail;
      const scoreA = a.overall * (0.7 + (a.fitness / 100) * 0.3);
      const scoreB = b.overall * (0.7 + (b.fitness / 100) * 0.3);
      return scoreB - scoreA;
    });

    const used = new Set<string>();
    const nextStarters: TacticalSlot[] = coords.map((slotTarget) => {
      let best: Player | null = null;
      let bestScore = -1;
      for (const candidate of pool) {
        if (used.has(candidate.id)) continue;
        const evalRes = evaluatePositionAdaptation(candidate, slotTarget.role);
        const weighted = evalRes.effectiveOverall * (0.75 + (candidate.fitness / 100) * 0.25);
        if (weighted > bestScore) {
          bestScore = weighted;
          best = candidate;
        }
      }
      if (!best) {
        best = pool.find((p) => !used.has(p.id)) || squad[0];
      }
      used.add(best.id);
      return {
        playerId: best.id,
        assignedRole: slotTarget.role,
        x: slotTarget.x,
        y: slotTarget.y,
      };
    });

    const remaining = pool.filter((p) => !used.has(p.id));
    const benchGk = remaining.find((p) => p.primaryPosition === 'GOL');
    const benchOthers = remaining.filter((p) => p.id !== benchGk?.id).slice(0, benchGk ? 10 : 11);
    const nextBenchIds = [...(benchGk ? [benchGk] : []), ...benchOthers].map((p) => p.id);

    const bestOutfieldCaptain =
      nextStarters
        .map((s) => playerMap.get(s.playerId))
        .filter((p): p is Player => Boolean(p && p.primaryPosition !== 'GOL'))
        .sort((a, b) => b.overall - a.overall)[0]?.id || nextStarters[0]?.playerId || null;

    const bestForward =
      nextStarters
        .map((s) => playerMap.get(s.playerId))
        .filter((p): p is Player => Boolean(p))
        .sort((a, b) => b.attributes.technical.finishing - a.attributes.technical.finishing)[0]?.id ||
      bestOutfieldCaptain;

    const bestPlaymaker =
      nextStarters
        .map((s) => playerMap.get(s.playerId))
        .filter((p): p is Player => Boolean(p))
        .sort((a, b) => b.attributes.technical.passing - a.attributes.technical.passing)[0]?.id ||
      bestOutfieldCaptain;

    onUpdateTactics({
      ...tactics,
      name: baseName,
      starters: nextStarters,
      benchIds: nextBenchIds,
      captainId: bestOutfieldCaptain,
      penaltyTakerId: bestForward,
      freeKickTakerId: bestPlaymaker,
      cornerTakerId: bestPlaymaker,
    });
    setSelectedPlayerId(nextStarters[0]?.playerId || null);
  };

  const activePresetKey =
    Object.keys(FORMATION_PRESETS).find((f) => tactics.name.startsWith(f)) || '4-3-3';

  return (
    <div className="space-y-4">
      {/* Compact Top Summary Strip */}
      <div className="ps2-panel rounded-sm flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <ClubBadge crest={club.crest} shortName={club.shortName} clubId={club.id} size={28} />
          <div>
            <h1 className="font-display text-lg font-black uppercase italic text-white leading-tight">
              Escalação & Sistema Tático · {club.name}
            </h1>
            <p className="text-[11px] text-slate-400">
              Arraste uma camisa sobre outra para substituir na hora, ou clique para trocar de lugar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span className="text-slate-400">
            Esquema: <strong className="text-white">{tactics.name}</strong>
          </span>
          <span className="text-slate-400">
            Força Efetiva:{' '}
            <strong className="font-mono club-text-accent tabular-nums">{teamEffectiveAvg}</strong>
          </span>
          {unavailableStarterIds.size > 0 && (
            <button
              type="button"
              onClick={() => {
                const res = sanitizeTacticsForMatch(tactics, squad, nextMatch?.competitionId);
                onUpdateTactics(res.tactics);
              }}
              className="inline-flex items-center gap-1.5 rounded-sm border border-rose-500/50 bg-rose-950/50 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-900/60 cursor-pointer"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              {unavailableStarterIds.size} indisponível(eis) — Trocar automaticamente
            </button>
          )}
          {outOfPositionCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-amber-400 font-medium">
              <AlertTriangle className="h-3.5 w-3.5" />
              {outOfPositionCount}{' '}
              {outOfPositionCount === 1 ? 'fora de posição' : 'fora de posição'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 club-text-accent font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Time encaixado
            </span>
          )}
        </div>
      </div>

      {/* Main Blended Brasfoot + Tactical Board Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        {/* LEFT: Mowed Striped Pitch with Club Kit Tokens */}
        <div className="lg:col-span-5 space-y-2.5">
          <div
            ref={pitchRef}
            onPointerMove={handlePointerMove}
            onPointerUp={() => handlePointerUp()}
            onPointerCancel={() => handlePointerUp()}
            className="relative aspect-[4/5] w-full max-w-[540px] mx-auto select-none overflow-hidden rounded-sm border-2 border-emerald-950 bg-[#1B5E20] shadow-lg touch-none"
          >
            {/* Uniform Single-Color Grass & White Field Lines */}
            <svg viewBox="0 0 100 125" className="absolute inset-0 h-full w-full pointer-events-none">
              <rect x="0" y="0" width="100" height="125" fill="#276922" />
              {/* Outer boundary */}
              <rect x="3.5" y="3.5" width="93" height="118" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.7" />
              {/* Halfway line & center circle */}
              <line x1="3.5" y1="62.5" x2="96.5" y2="62.5" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
              <circle cx="50" cy="62.5" r="11.5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
              <circle cx="50" cy="62.5" r="0.9" fill="#FFFFFF" />
              {/* Top Penalty Area */}
              <rect x="23" y="3.5" width="54" height="17" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
              <rect x="36" y="3.5" width="28" height="6.2" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
              <path d="M40,20.5 A12,12 0 0 0 60,20.5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.6" />
              {/* Bottom Penalty Area */}
              <rect x="23" y="104.5" width="54" height="17" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
              <rect x="36" y="115.3" width="28" height="6.2" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.65" />
              <path d="M40,104.5 A12,12 0 0 1 60,104.5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.6" />
              {/* Corner arcs */}
              <path d="M3.5,6 A2.5,2.5 0 0 0 6,3.5" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.6" />
              <path d="M94,3.5 A2.5,2.5 0 0 0 96.5,6" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.6" />
              <path d="M3.5,119 A2.5,2.5 0 0 1 6,121.5" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.6" />
              <path d="M96.5,119 A2.5,2.5 0 0 0 94,121.5" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.6" />
            </svg>

            {/* Draggable Starter Kit Tokens */}
            {starterSlots.map(({ slot, player, evaluation }) => {
              const isSelected = selectedPlayerId === player.id;
              const isDropTarget = dragTargetId === player.id;
              const isCaptain = tactics.captainId === player.id;
              const isPenalty = tactics.penaltyTakerId === player.id;
              const isGk = slot.assignedRole === 'GOL' || player.primaryPosition === 'GOL';

              return (
                <div
                  key={player.id}
                  role="button"
                  tabIndex={0}
                  data-gp-item="true"
                  aria-label={`${player.name} (${slot.assignedRole})`}
                  onPointerDown={(e) => handlePointerDown(player.id, e)}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    handlePointerUp(player.id);
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) {
                      handleSelectOrSwapAnyPlayer(player.id);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectOrSwapAnyPlayer(player.id);
                    }
                  }}
                  onDragOver={(e) => {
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
                    const src = e.dataTransfer.getData('text/plain') || dragSourceId;
                    setDragSourceId(null);
                    setDragTargetId(null);
                    if (src && src !== player.id) {
                      swapPlayersDirectly(src, player.id);
                    }
                  }}
                  style={{
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute z-10 flex flex-col items-center cursor-grab active:cursor-grabbing transition-transform ${
                    isDropTarget
                      ? 'z-30 scale-115'
                      : isSelected
                        ? 'z-20 scale-110'
                        : 'hover:scale-105'
                  }`}
                >
                  <div
                    className={`relative rounded-lg p-0.5 transition-all ${
                      isDropTarget
                        ? 'club-ring-active scale-105'
                        : isSelected
                          ? 'ring-2 ring-amber-300 bg-amber-400/20'
                          : ''
                    }`}
                  >
                    <KitPreview
                      kit={activeKitDesign}
                      hideLabel
                      size={40}
                      isGoalkeeper={isGk}
                      shirtNumber={player.shirtNumber}
                    />
                    {player.starTier && player.starTier !== 'none' && (
                      <span className="absolute -right-1 -top-1 rounded-full bg-slate-950/90 p-0.5 border border-slate-700">
                        <PlayerStarBadge tier={player.starTier} size={11} />
                      </span>
                    )}
                    {isCaptain && (
                      <span
                        title="Capitão"
                        className="absolute -left-1.5 -top-1 rounded bg-amber-400 px-1 text-[8px] font-black text-slate-950 shadow"
                      >
                        C
                      </span>
                    )}
                    {isPenalty && !isCaptain && (
                      <span
                        title="Batedor de Pênaltis"
                        className="absolute -left-1.5 -top-1 rounded ps2-action-primary px-1 text-[8px] font-black shadow"
                      >
                        P
                      </span>
                    )}
                    {evaluation.outOfPositionWarning && (
                      <span
                        title={`Improvisado em ${slot.assignedRole} (orig ${player.primaryPosition})`}
                        className="absolute -bottom-0.5 -right-1 rounded-full bg-amber-500 p-0.5 text-slate-950 shadow"
                      >
                        <AlertTriangle className="h-2.5 w-2.5" />
                      </span>
                    )}
                    {unavailableStarterIds.has(player.id) && (
                      <span
                        title={getPlayerAvailabilityStatus(player, nextMatch?.competitionId).description || 'Indisponível'}
                        className="absolute -bottom-0.5 -left-1 rounded bg-rose-600 px-1 text-[8px] font-black text-white shadow"
                      >
                        {getPlayerAvailabilityStatus(player, nextMatch?.competitionId).shortTag?.split(' ')[0]}
                      </span>
                    )}
                  </div>

                  {/* Crisp Brasfoot-style dark plate below shirt */}
                  <div className="mt-0.5 rounded bg-[#0A1014]/88 px-1.5 py-0.5 text-center shadow border border-white/15">
                    <p className="max-w-[92px] truncate text-[10px] font-bold text-white leading-tight">
                      {getShortPitchName(player.name)}
                    </p>
                    <p className="font-mono tabular-nums text-[9px] font-semibold club-text-accent leading-tight">
                      {getCompactPosLetter(slot.assignedRole)} - F:{evaluation.effectiveOverall} E:{player.fitness}
                    </p>
                  </div>
                </div>
              );
            })}

            {/* Bottom-right "Escalação padrão" lock toggle (from reference esca.png) */}
            <label className="absolute bottom-2 right-2 z-20 flex items-center gap-1.5 rounded bg-slate-950/80 px-2 py-1 text-[11px] font-medium text-white border border-white/20 cursor-pointer">
              <input
                type="checkbox"
                checked={useDefaultFormationLock}
                onChange={(e) => setUseDefaultFormationLock(e.target.checked)}
                className="club-range rounded"
              />
              escalação padrão
            </label>
          </div>
        </div>

        {/* RIGHT: Banco de Reservas + Jogadores Disponíveis + Inspector & Tática */}
        <div className="lg:col-span-7 space-y-3">
          {/* Banco de Reservas Grid */}
          <section className="ps2-panel overflow-hidden rounded-sm">
            <div className="ps2-header-bar flex items-center justify-between px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
              <span>Banco de reservas ({benchPlayers.length})</span>
              <span className="text-[11px] font-normal normal-case club-text-accent">
                Arraste sobre um titular ou clique para trocar
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 p-2.5 club-card-header">
              {benchPlayers.map((bp) => {
                const isSelected = selectedPlayerId === bp.id;
                const isDropTarget = dragTargetId === bp.id;
                const isGk = bp.primaryPosition === 'GOL';
                return (
                  <button
                    key={bp.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', bp.id);
                      e.dataTransfer.effectAllowed = 'move';
                      setDragSourceId(bp.id);
                    }}
                    onDragEnd={() => {
                      setDragSourceId(null);
                      setDragTargetId(null);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragSourceId && dragSourceId !== bp.id) {
                        setDragTargetId(bp.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragTargetId === bp.id) setDragTargetId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const src = e.dataTransfer.getData('text/plain') || dragSourceId;
                      setDragSourceId(null);
                      setDragTargetId(null);
                      if (src && src !== bp.id) {
                        swapPlayersDirectly(src, bp.id);
                      }
                    }}
                    onClick={() => handleSelectOrSwapAnyPlayer(bp.id)}
                    className={`flex flex-col items-center rounded-sm p-1.5 text-center transition-all cursor-grab active:cursor-grabbing ${
                      isDropTarget
                        ? 'club-ring-active scale-105'
                        : isSelected
                          ? 'bg-amber-500/20 ring-2 ring-amber-400'
                          : 'hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="relative">
                      <KitPreview
                        kit={activeKitDesign}
                        hideLabel
                        size={36}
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
                      {getCompactPosLetter(bp.primaryPosition)} - F:{bp.overall} E:{bp.fitness}
                    </p>
                    {(() => {
                      const st = getPlayerAvailabilityStatus(bp, nextMatch?.competitionId);
                      return st.unavailable && st.shortTag ? (
                        <span className="mt-0.5 rounded bg-rose-600/90 px-1 text-[8px] font-bold text-white">
                          {st.shortTag}
                        </span>
                      ) : null;
                    })()}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Jogadores Disponíveis Grid */}
          <section className="ps2-panel overflow-hidden rounded-sm">
            <div className="ps2-header-bar flex items-center justify-between px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
              <span>Jogadores disponíveis ({availablePlayers.length})</span>
              <span className="text-[11px] font-normal normal-case text-slate-300">
                Arraste para o campo ou banco · L = Pé (D/E/A)
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 p-2.5 max-h-[210px] overflow-y-auto club-card-header">
              {availablePlayers.length === 0 ? (
                <p className="col-span-full py-3 text-center text-xs text-slate-400">
                  Todos os atletas do elenco já estão entre titulares e banco de reservas.
                </p>
              ) : (
                availablePlayers.map((ap) => {
                  const isSelected = selectedPlayerId === ap.id;
                  const isDropTarget = dragTargetId === ap.id;
                  const isGk = ap.primaryPosition === 'GOL';
                  return (
                    <button
                      key={ap.id}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', ap.id);
                        e.dataTransfer.effectAllowed = 'move';
                        setDragSourceId(ap.id);
                      }}
                      onDragEnd={() => {
                        setDragSourceId(null);
                        setDragTargetId(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragSourceId && dragSourceId !== ap.id) {
                          setDragTargetId(ap.id);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragTargetId === ap.id) setDragTargetId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const src = e.dataTransfer.getData('text/plain') || dragSourceId;
                        setDragSourceId(null);
                        setDragTargetId(null);
                        if (src && src !== ap.id) {
                          swapPlayersDirectly(src, ap.id);
                        }
                      }}
                      onClick={() => handleSelectOrSwapAnyPlayer(ap.id)}
                      className={`relative flex flex-col items-center rounded-sm p-1.5 text-center transition-all cursor-grab active:cursor-grabbing ${
                        isDropTarget
                          ? 'club-ring-active scale-105'
                          : isSelected
                            ? 'bg-amber-500/20 ring-2 ring-amber-400'
                            : 'hover:bg-slate-800/70'
                      }`}
                    >
                      <span className="self-start font-mono text-[9px] font-bold text-slate-300 leading-none mb-0.5">
                        {getCompactPosLetter(ap.primaryPosition)}
                      </span>
                      <div className="relative">
                        <KitPreview
                          kit={activeKitDesign}
                          hideLabel
                          size={34}
                          isGoalkeeper={isGk}
                          shirtNumber={ap.shirtNumber}
                        />
                        {ap.starTier && ap.starTier !== 'none' && (
                          <span className="absolute -right-1 -top-1 rounded-full bg-slate-950/90 p-0.5 border border-slate-700">
                            <PlayerStarBadge tier={ap.starTier} size={10} />
                          </span>
                        )}
                      </div>
                      <p className="mt-1 w-full truncate text-[10px] font-semibold text-white leading-tight">
                        {getShortPitchName(ap.name)}
                      </p>
                      <p className="font-mono tabular-nums text-[9px] text-slate-300 leading-tight">
                        F:{ap.overall} E:{ap.fitness} L:{getFootCode(ap.preferredFoot)}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Compact Selected Player Dossier + Tactical Finetuning */}
          <section className="ps2-panel rounded-sm p-3.5 space-y-3">
            {selectedPlayer && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b club-border-accent pb-3">
                <div className="flex items-center gap-2.5">
                  <KitPreview
                    kit={activeKitDesign}
                    hideLabel
                    size={40}
                    isGoalkeeper={selectedPlayer.primaryPosition === 'GOL'}
                    shirtNumber={selectedPlayer.shirtNumber}
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display text-lg font-bold text-white leading-tight">
                        {selectedPlayer.name}
                      </h2>
                      <PlayerStarBadge tier={selectedPlayer.starTier} size={14} showLabel />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {selectedPlayer.primaryPosition} ({POSITION_LABELS[selectedPlayer.primaryPosition]}) · {selectedPlayer.age} anos · Valor:{' '}
                      <span className="font-mono tabular-nums club-text-accent">
                        {formatCurrency(selectedPlayer.marketValue, currencySymbol)}
                      </span>
                      {selectedPlayer.starTier && selectedPlayer.starTier !== 'none'
                        ? ` · ${getStarTierLabel(selectedPlayer.starTier)}`
                        : ''}
                    </p>
                  </div>
                </div>

                {selectedStarterInfo ? (
                  <div
                    className={`rounded-sm border px-2.5 py-1.5 text-[11px] font-semibold ${
                      selectedStarterInfo.evaluation.outOfPositionWarning
                        ? 'border-amber-500/40 bg-amber-950/30 text-amber-200'
                        : 'club-border-accent club-bg-soft text-slate-100'
                    }`}
                  >
                    Em campo: {selectedStarterInfo.slot.assignedRole} · Adaptação{' '}
                    <span className="font-mono tabular-nums">
                      {selectedStarterInfo.evaluation.adaptationPercent}%
                    </span>{' '}
                    (Efetivo {selectedStarterInfo.evaluation.effectiveOverall})
                  </div>
                ) : (
                  <div className="ps2-panel-dark rounded-sm px-2.5 py-1.5 text-[11px] text-slate-300">
                    Clique em qualquer titular no campo para colocá-lo em jogo
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowAdvancedTactics((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                {showAdvancedTactics ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                Instruções Avançadas & Bolas Paradas
              </button>
              <button
                type="button"
                onClick={() => applyPreset('4-3-3')}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Resetar 4-3-3
              </button>
            </div>

            {showAdvancedTactics && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 text-xs">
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
                      className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white"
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
                      className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white"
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
                      className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white"
                    >
                      <option value="Lento">Lento</option>
                      <option value="Controlado">Controlado</option>
                      <option value="Rápido">Rápido</option>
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
                      className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white"
                    >
                      <option value="Fechado">Fechado</option>
                      <option value="Normal">Normal</option>
                      <option value="Aberto">Aberto</option>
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
                      className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white"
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
                      className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white"
                    >
                      <option value="Compacto">Compacto</option>
                      <option value="Pressão Alta">Pressão Alta</option>
                      <option value="Bloco Médio">Bloco Médio</option>
                      <option value="Bloco Baixo">Bloco Baixo</option>
                      <option value="Linha Alta">Linha Alta</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Capitão</label>
                    <select
                      value={tactics.captainId || ''}
                      onChange={(e) => onUpdateTactics({ ...tactics, captainId: e.target.value || null })}
                      className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white"
                    >
                      {starterSlots.map((s) => (
                        <option key={s.player.id} value={s.player.id}>
                          {s.player.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Pênaltis</label>
                    <select
                      value={tactics.penaltyTakerId || ''}
                      onChange={(e) =>
                        onUpdateTactics({ ...tactics, penaltyTakerId: e.target.value || null })
                      }
                      className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white"
                    >
                      {starterSlots.map((s) => (
                        <option key={s.player.id} value={s.player.id}>
                          {s.player.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Faltas</label>
                    <select
                      value={tactics.freeKickTakerId || ''}
                      onChange={(e) =>
                        onUpdateTactics({ ...tactics, freeKickTakerId: e.target.value || null })
                      }
                      className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white"
                    >
                      {starterSlots.map((s) => (
                        <option key={s.player.id} value={s.player.id}>
                          {s.player.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Escanteios</label>
                    <select
                      value={tactics.cornerTakerId || ''}
                      onChange={(e) =>
                        onUpdateTactics({ ...tactics, cornerTakerId: e.target.value || null })
                      }
                      className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white"
                    >
                      {starterSlots.map((s) => (
                        <option key={s.player.id} value={s.player.id}>
                          {s.player.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedStarterInfo && (
                    <div className="col-span-2">
                      <label className="block text-[11px] text-amber-300 mb-1">
                        Função de {getShortPitchName(selectedStarterInfo.player.name)}
                      </label>
                      <select
                        value={tactics.playerInstructions?.[selectedStarterInfo.player.id] || 'Padrão'}
                        onChange={(e) =>
                          onUpdateTactics({
                            ...tactics,
                            playerInstructions: {
                              ...(tactics.playerInstructions || {}),
                              [selectedStarterInfo.player.id]: e.target.value as PlayerIndividualInstruction,
                            },
                          })
                        }
                        className="w-full rounded-sm border border-amber-500/40 club-card-header club-focus px-2 py-1.5 text-white"
                      >
                        <option value="Padrão">Padrão</option>
                        <option value="Avançar Mais">Avançar Mais</option>
                        <option value="Guardar Posição">Guardar Posição</option>
                        <option value="Marcar Pressão">Marcar Pressão</option>
                        <option value="Criar Jogo">Criar Jogo</option>
                        <option value="Chegar na Área">Chegar na Área</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
                  <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(tactics.offsideTrap)}
                      onChange={(e) => onUpdateTactics({ ...tactics, offsideTrap: e.target.checked })}
                      className="rounded"
                    />
                    Armadilha de Impedimento
                  </label>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={presetNameInput}
                      onChange={(e) => setPresetNameInput(e.target.value)}
                      placeholder="Nome do esquema..."
                      className="w-36 rounded-sm border border-white/15 club-card-header px-2 py-1 text-[11px] text-white"
                    />
                    <button
                      type="button"
                      onClick={handleSaveCustomPreset}
                      className="rounded-sm border club-btn-soft px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                    >
                      Salvar Esquema
                    </button>
                  </div>
                </div>

                {(tactics.savedPresets || []).length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                    <span className="text-slate-400">Salvos:</span>
                    {(tactics.savedPresets || []).map((preset) => (
                      <div
                        key={preset.id}
                        className="inline-flex items-center gap-1 rounded-sm border border-white/15 bg-slate-900/70 px-2 py-0.5 text-slate-200"
                      >
                        <button
                          type="button"
                          onClick={() => handleApplySavedPreset(preset)}
                          className="font-semibold hover:text-amber-300 cursor-pointer"
                        >
                          {preset.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSavedPreset(preset.id)}
                          className="text-slate-500 hover:text-rose-400 cursor-pointer ml-1"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* BOTTOM BAR: Formation, Style, Marking, Attack Focus, Opponent + 1º/2º/3º Kits, Voltar & Jogar */}
      <div className="ps2-panel rounded-sm p-3.5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Left Match & Kit Strip */}
          <div className="flex flex-wrap items-center gap-4 border-b border-slate-800 pb-3 xl:border-b-0 xl:pb-0">
            <div className="flex items-center gap-2.5">
              <ClubBadge
                crest={(nextOpponent || club).crest}
                shortName={(nextOpponent || club).shortName}
                clubId={(nextOpponent || club).id}
                size={36}
              />
              <div className="text-xs">
                <p className="text-slate-400">
                  {nextOpponent ? 'Adversário:' : 'Clube:'}{' '}
                  <strong className="text-white">
                    {nextOpponent ? nextOpponent.name : club.name}
                  </strong>
                </p>
                <p className="text-slate-400">
                  Condição do gramado: <strong className="text-emerald-400">Muito Boa</strong>
                </p>
              </div>
            </div>

            {/* 1º / 2º / 3º Kits Selector */}
            <div className="ps2-panel-dark flex items-center gap-1.5 rounded-sm px-2.5 py-1.5">
              {(['home', 'away', 'third'] as const).map((kitKey, idx) => {
                const active = selectedKit === kitKey;
                return (
                  <button
                    key={kitKey}
                    type="button"
                    onClick={() => onSelectKit?.(kitKey)}
                    title={`${idx + 1}º Uniforme`}
                    className={`flex flex-col items-center rounded-sm px-1.5 py-1 transition-all cursor-pointer ${
                      active
                        ? 'club-ring-active'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <KitPreview kit={club.kits[kitKey] || club.kits.home} hideLabel size={28} />
                    <span className="font-mono text-[9px] font-bold text-slate-200">{idx + 1}º</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center Tactical Selectors */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs flex-1">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Seleção Automática
              </label>
              <div className="flex items-center gap-1">
                <select
                  value={activePresetKey}
                  onChange={(e) => applyPreset(e.target.value)}
                  className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white font-semibold"
                >
                  {Object.keys(FORMATION_PRESETS).map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleAutoSelectBestXI(activePresetKey)}
                  title="Escalar melhores titulares automaticamente"
                  className="shrink-0 rounded-sm border club-btn-soft px-2 py-1.5 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Estilo de jogo
              </label>
              <select
                value={tactics.mentality}
                onChange={(e) =>
                  onUpdateTactics({
                    ...tactics,
                    mentality: e.target.value as TacticsConfig['mentality'],
                  })
                }
                className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white font-semibold"
              >
                <option value="Ofensivo">Ofensivo</option>
                <option value="Equilibrado">Equilibrado</option>
                <option value="Defensivo">Defensivo</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Marcação
              </label>
              <select
                value={tactics.marking}
                onChange={(e) =>
                  onUpdateTactics({
                    ...tactics,
                    marking: e.target.value as TacticsConfig['marking'],
                  })
                }
                className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white font-semibold"
              >
                <option value="Zona">Leve / Zona</option>
                <option value="Individual">Pesada / Individual</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Concentrar ataques
              </label>
              <select
                value={tactics.playFocus}
                onChange={(e) =>
                  onUpdateTactics({
                    ...tactics,
                    playFocus: e.target.value as TacticsConfig['playFocus'],
                  })
                }
                className="w-full rounded-sm border border-white/15 club-card-header club-focus px-2 py-1.5 text-white font-semibold"
              >
                <option value="Misto">Misto</option>
                <option value="Pelas Laterais">Pelas laterais</option>
                <option value="Pelo Meio">Pelo meio</option>
              </select>
            </div>
          </div>

          {/* Right Navigation Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
            {onBackToClub && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuBack();
                  onBackToClub();
                }}
                className="ps2-panel-dark inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar ao time
              </button>
            )}
            {nextMatch && onPlayNextMatch && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuConfirm();
                  onPlayNextMatch();
                }}
                className="ps2-action-primary inline-flex items-center gap-1.5 rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Jogar &gt;&gt;
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
