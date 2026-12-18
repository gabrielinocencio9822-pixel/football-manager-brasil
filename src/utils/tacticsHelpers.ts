import { Player, PositionCode, TacticsConfig } from '../types/game';

export interface PositionAdaptationResult {
  currentPosition: PositionCode;
  adaptationPercent: number;
  status: 'Natural' | 'Adaptável' | 'Improvisado' | 'Fora de Posição';
  effectiveOverall: number;
  outOfPositionWarning: boolean;
}

export function mapCoordinatesToPosition(x: number, y: number): PositionCode {
  // y: 0 = top (attack), 100 = bottom (GK)
  // x: 0 = left, 100 = right
  if (y >= 84) return 'GOL';
  if (y >= 64) {
    if (x <= 26) return 'LE';
    if (x >= 74) return 'LD';
    return 'ZAG';
  }
  if (y >= 49) {
    if (x <= 22) return 'LE';
    if (x >= 78) return 'LD';
    return 'VOL';
  }
  if (y >= 34) {
    if (x <= 22) return 'PE';
    if (x >= 78) return 'PD';
    return 'MC';
  }
  if (y >= 24) {
    if (x <= 26) return 'PE';
    if (x >= 74) return 'PD';
    return 'MEI';
  }
  if (x <= 28) return 'PE';
  if (x >= 72) return 'PD';
  return 'ATA';
}

const ADJACENT_GROUPS: Record<PositionCode, PositionCode[]> = {
  GOL: [],
  ZAG: ['VOL', 'LD', 'LE'],
  LD: ['ZAG', 'PD', 'VOL', 'MC'],
  LE: ['ZAG', 'PE', 'VOL', 'MC'],
  VOL: ['MC', 'ZAG'],
  MC: ['VOL', 'MEI'],
  MEI: ['MC', 'PD', 'PE', 'ATA'],
  PD: ['MEI', 'PE', 'ATA', 'LD'],
  PE: ['MEI', 'PD', 'ATA', 'LE'],
  ATA: ['PD', 'PE', 'MEI'],
};

export function evaluatePositionAdaptation(player: Player, targetPos: PositionCode): PositionAdaptationResult {
  if (player.primaryPosition === targetPos) {
    return {
      currentPosition: targetPos,
      adaptationPercent: 100,
      status: 'Natural',
      effectiveOverall: player.overall,
      outOfPositionWarning: false,
    };
  }

  if (player.secondaryPositions.includes(targetPos)) {
    return {
      currentPosition: targetPos,
      adaptationPercent: 92,
      status: 'Adaptável',
      effectiveOverall: Math.max(40, Math.round(player.overall * 0.95)),
      outOfPositionWarning: false,
    };
  }

  // Goalkeepers out of goal or outfielders in goal suffer heavy penalty
  if (player.primaryPosition === 'GOL' || targetPos === 'GOL') {
    return {
      currentPosition: targetPos,
      adaptationPercent: 25,
      status: 'Fora de Posição',
      effectiveOverall: Math.max(25, Math.round(player.overall * 0.45)),
      outOfPositionWarning: true,
    };
  }

  if (ADJACENT_GROUPS[player.primaryPosition].includes(targetPos)) {
    const mentalBonus = Math.round((player.attributes.mental.vision + player.attributes.mental.positioning) / 40);
    const pct = Math.min(84, 72 + mentalBonus);
    return {
      currentPosition: targetPos,
      adaptationPercent: pct,
      status: 'Improvisado',
      effectiveOverall: Math.max(40, Math.round(player.overall * (pct / 100))),
      outOfPositionWarning: true,
    };
  }

  return {
    currentPosition: targetPos,
    adaptationPercent: 52,
    status: 'Fora de Posição',
    effectiveOverall: Math.max(35, Math.round(player.overall * 0.68)),
    outOfPositionWarning: true,
  };
}

export const POSITION_LABELS: Record<PositionCode, string> = {
  GOL: 'Goleiro',
  ZAG: 'Zagueiro',
  LD: 'Lateral Direito',
  LE: 'Lateral Esquerdo',
  VOL: 'Volante',
  MC: 'Meio-Campista',
  MEI: 'Meia Atacante',
  PD: 'Ponta Direita',
  PE: 'Ponta Esquerda',
  ATA: 'Centroavante',
};

export function sanitizeTacticsForMatch(
  tactics: TacticsConfig,
  squad: Player[],
  competitionId?: string | null
): {
  tactics: TacticsConfig;
  replacedNames: { outName: string; inName: string; reason: string }[];
} {
  const playerMap = new Map(squad.map((p) => [p.id, p]));
  const isAvail = (p: Player) => {
    if (p.injuryDaysLeft > 0) return false;
    if ((p.fatigueRestMatches ?? 0) > 0) return false;
    if (competitionId) {
      const canon = competitionId.startsWith('bra_c_')
        ? 'bra_c'
        : competitionId === 'bra_d_ko'
          ? 'bra_d'
          : competitionId.endsWith('_ko')
            ? competitionId.slice(0, -3)
            : competitionId;
      if ((p.suspendedByComp?.[canon] ?? 0) > 0) return false;
      if (!p.suspendedByComp && p.suspendedMatches > 0) return false;
    } else if (p.suspendedMatches > 0) {
      return false;
    }
    return true;
  };

  const reasonOf = (p: Player) => {
    if (p.injuryDaysLeft > 0) return 'Lesão';
    if ((p.fatigueRestMatches ?? 0) > 0) return 'Cansaço acumulado';
    return 'Suspensão';
  };

  const usedIds = new Set(tactics.starters.map((s) => s.playerId));
  const replacedNames: { outName: string; inName: string; reason: string }[] = [];
  let nextBench = [...tactics.benchIds];

  const nextStarters = tactics.starters.map((slot) => {
    const p = playerMap.get(slot.playerId);
    if (!p || isAvail(p)) return slot;

    // Pick best available replacement (bench first, then reserves)
    const benchCandidates = nextBench
      .map((id) => playerMap.get(id))
      .filter((c): c is Player => Boolean(c && !usedIds.has(c.id) && isAvail(c)));
    const reserveCandidates = squad
      .filter((c) => !usedIds.has(c.id) && isAvail(c))
      .sort((a, b) => b.overall - a.overall);
    const allPool = [...benchCandidates, ...reserveCandidates];

    const replacement =
      allPool.find((c) => c.primaryPosition === slot.assignedRole) ||
      allPool.find((c) => c.secondaryPositions.includes(slot.assignedRole)) ||
      (slot.assignedRole === 'GOL'
        ? allPool.find((c) => c.primaryPosition === 'GOL')
        : allPool.find((c) => c.primaryPosition !== 'GOL')) ||
      allPool[0];

    if (!replacement) return slot;

    usedIds.add(replacement.id);
    nextBench = nextBench.filter((id) => id !== replacement.id);
    if (!nextBench.includes(p.id) && nextBench.length < 7) {
      nextBench.push(p.id);
    }
    replacedNames.push({
      outName: p.name,
      inName: replacement.name,
      reason: reasonOf(p),
    });

    return {
      ...slot,
      playerId: replacement.id,
    };
  });

  if (replacedNames.length === 0) {
    return { tactics, replacedNames };
  }

  return {
    tactics: {
      ...tactics,
      starters: nextStarters,
      benchIds: nextBench,
    },
    replacedNames,
  };
}

