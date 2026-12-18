import React, { useMemo, useState } from 'react';
import { Maximize2, Minimize2, Trophy, X } from 'lucide-react';
import { Club, LeagueStandingRow, MatchFixture } from '../types/game';
import { ClubBadge } from './ClubBadge';
import { TrophyArt } from './TrophyArt';
import { formatDateBR } from '../utils/formatters';

export interface KnockoutBracketTreeProps {
  fixtures: MatchFixture[];
  clubsMap: Map<string, Club>;
  currentClubId: string | null;
  competitionTitle: string;
  subtitle?: string;
  competitionId?: string;
  standings?: LeagueStandingRow[];
  copaBrasilEntrants?: {
    f1: string[];
    f2: string[];
    f3: string[];
    f5: string[];
  };
  preLibertadoresF2Seeds?: string[];
  allClubs?: Club[];
}

interface BracketTie {
  key: string;
  round: number;
  roundLabel: string;
  clubAId: string;
  clubBId: string;
  goalsA: number | null;
  goalsB: number | null;
  leg1Text?: string;
  leg2Text?: string;
  penaltyText?: string;
  played: boolean;
  winnerId: string | null;
  legsCount: number;
  date: string;
  rawFixtures: MatchFixture[];
}

type BracketModelKind =
  | 'copa_brasil'
  | 'pre_libertadores'
  | 'champions'
  | 'europa'
  | 'conference'
  | 'libertadores'
  | 'sul_americana'
  | 'mundial'
  | 'brazil_regional'
  | 'cup_default';

interface BracketTheme {
  kind: BracketModelKind;
  containerStyle: React.CSSProperties;
  lineColor: string;
  headerTextClass: string;
  subHeaderTextClass: string;
  nodeShape: 'circle' | 'square' | 'shield';
  ringBorderColor: string;
  nodeBg: string;
  accentColor: string;
  showStarGeometry?: boolean;
  showGoldRibs?: boolean;
  showXBadge?: boolean;
}

function naturalTieSort(aKey: string, bKey: string): number {
  const numA = aKey.match(/(\d+)$/);
  const numB = bKey.match(/(\d+)$/);
  if (numA && numB) {
    const prefixA = aKey.slice(0, aKey.length - numA[0].length);
    const prefixB = bKey.slice(0, bKey.length - numB[0].length);
    if (prefixA === prefixB) {
      return Number(numA[1]) - Number(numB[1]);
    }
  }
  return aKey.localeCompare(bKey);
}

function resolveModelKind(competitionId: string | undefined, title: string): BracketModelKind {
  const cid = (competitionId || '').toLowerCase();
  const low = title.toLowerCase();

  if (cid === 'copa_brasil' || low.includes('copa do brasil')) return 'copa_brasil';
  if (cid === 'pre_libertadores' || low.includes('pré-libertadores') || low.includes('pre-libertadores')) {
    return 'pre_libertadores';
  }
  if (cid.startsWith('champions') || low.includes('champions league')) return 'champions';
  if (cid.startsWith('europa_league') || low.includes('europa league')) return 'europa';
  if (cid.startsWith('conference_league') || low.includes('conference league')) return 'conference';
  if (cid.startsWith('libertadores') || cid === 'recopa_sulamericana' || low.includes('libertadores') || low.includes('recopa')) {
    return 'libertadores';
  }
  if (cid.startsWith('sul_americana') || low.includes('sul-americana') || low.includes('sulamericana')) {
    return 'sul_americana';
  }
  if (cid.startsWith('mundial') || cid === 'intercontinental' || low.includes('mundial') || low.includes('intercontinental')) {
    return 'mundial';
  }
  if (
    cid.startsWith('est_') ||
    cid.startsWith('copa_nordeste') ||
    cid.startsWith('copa_verde') ||
    cid.startsWith('copa_sul_sudeste') ||
    cid.startsWith('bra_') ||
    cid.includes('supercopa_brasil') ||
    low.includes('paulist') ||
    low.includes('carioca') ||
    low.includes('mineiro') ||
    low.includes('gaúcho') ||
    low.includes('nordeste') ||
    low.includes('copa verde') ||
    low.includes('sul-sudeste') ||
    low.includes('série ')
  ) {
    return 'brazil_regional';
  }
  return 'cup_default';
}

function getBracketTheme(kind: BracketModelKind): BracketTheme {
  switch (kind) {
    case 'copa_brasil':
      return {
        kind,
        containerStyle: {
          background:
            'radial-gradient(ellipse 75% 42% at 50% 96%, rgba(250, 204, 21, 0.34), transparent 65%), linear-gradient(180deg, #022468 0%, #04439B 55%, #06386B 100%)',
          borderColor: 'rgba(250, 204, 21, 0.55)',
        },
        lineColor: 'rgba(255, 255, 255, 0.88)',
        headerTextClass: 'text-white',
        subHeaderTextClass: 'text-[#FACC15]',
        nodeShape: 'circle',
        ringBorderColor: '#FACC15',
        nodeBg: '#041C4A',
        accentColor: '#FACC15',
      };
    case 'pre_libertadores':
      return {
        kind,
        containerStyle: {
          background:
            'radial-gradient(ellipse 65% 55% at 50% 50%, rgba(198, 156, 70, 0.14), transparent 72%), linear-gradient(180deg, #050507 0%, #0B0A08 100%)',
          borderColor: 'rgba(198, 156, 70, 0.65)',
        },
        lineColor: 'rgba(198, 156, 70, 0.85)',
        headerTextClass: 'text-[#E8C56E]',
        subHeaderTextClass: 'text-[#C69C46]',
        nodeShape: 'square',
        ringBorderColor: '#C69C46',
        nodeBg: '#0B0B0F',
        accentColor: '#D9B15F',
        showGoldRibs: true,
      };
    case 'champions':
      return {
        kind,
        containerStyle: {
          background:
            'radial-gradient(ellipse 70% 60% at 50% 45%, rgba(29, 78, 216, 0.35), transparent 70%), linear-gradient(180deg, #02093A 0%, #04196E 50%, #020A3D 100%)',
          borderColor: 'rgba(147, 197, 253, 0.45)',
        },
        lineColor: 'rgba(255, 255, 255, 0.9)',
        headerTextClass: 'text-white',
        subHeaderTextClass: 'text-sky-300',
        nodeShape: 'circle',
        ringBorderColor: 'rgba(255, 255, 255, 0.85)',
        nodeBg: '#051554',
        accentColor: '#93C5FD',
        showStarGeometry: true,
      };
    case 'europa':
      return {
        kind,
        containerStyle: {
          background:
            'radial-gradient(ellipse 65% 55% at 50% 50%, rgba(249, 115, 22, 0.16), transparent 68%), linear-gradient(180deg, #0C0D12 0%, #161218 100%)',
          borderColor: 'rgba(249, 115, 22, 0.5)',
        },
        lineColor: 'rgba(249, 115, 22, 0.88)',
        headerTextClass: 'text-white',
        subHeaderTextClass: 'text-orange-400',
        nodeShape: 'circle',
        ringBorderColor: '#F97316',
        nodeBg: '#12131A',
        accentColor: '#FB923C',
      };
    case 'conference':
      return {
        kind,
        containerStyle: {
          background:
            'radial-gradient(ellipse 65% 55% at 50% 50%, rgba(16, 185, 129, 0.16), transparent 68%), linear-gradient(180deg, #061311 0%, #0C231D 100%)',
          borderColor: 'rgba(16, 185, 129, 0.5)',
        },
        lineColor: 'rgba(52, 211, 153, 0.88)',
        headerTextClass: 'text-white',
        subHeaderTextClass: 'text-emerald-300',
        nodeShape: 'circle',
        ringBorderColor: '#10B981',
        nodeBg: '#091A16',
        accentColor: '#34D399',
      };
    case 'libertadores':
      return {
        kind,
        containerStyle: {
          background:
            'radial-gradient(circle at 50% 52%, rgba(212, 175, 55, 0.2), transparent 62%), linear-gradient(180deg, #060608 0%, #0D0B07 100%)',
          borderColor: 'rgba(212, 175, 55, 0.65)',
        },
        lineColor: 'rgba(212, 175, 55, 0.9)',
        headerTextClass: 'text-white',
        subHeaderTextClass: 'text-[#E8C56E]',
        nodeShape: 'circle',
        ringBorderColor: '#D4AF37',
        nodeBg: '#0A0908',
        accentColor: '#D4AF37',
        showGoldRibs: true,
        showXBadge: true,
      };
    case 'sul_americana':
      return {
        kind,
        containerStyle: {
          background:
            'radial-gradient(circle at 50% 52%, rgba(56, 189, 248, 0.16), transparent 64%), linear-gradient(180deg, #060A14 0%, #0C1526 100%)',
          borderColor: 'rgba(56, 189, 248, 0.5)',
        },
        lineColor: 'rgba(148, 163, 184, 0.88)',
        headerTextClass: 'text-white',
        subHeaderTextClass: 'text-sky-300',
        nodeShape: 'circle',
        ringBorderColor: '#38BDF8',
        nodeBg: '#0A1220',
        accentColor: '#38BDF8',
        showXBadge: true,
      };
    case 'mundial':
      return {
        kind,
        containerStyle: {
          background:
            'radial-gradient(circle at 50% 50%, rgba(245, 158, 11, 0.22), transparent 64%), linear-gradient(180deg, #07080D 0%, #11131D 100%)',
          borderColor: 'rgba(251, 191, 36, 0.6)',
        },
        lineColor: 'rgba(251, 191, 36, 0.9)',
        headerTextClass: 'text-white',
        subHeaderTextClass: 'text-amber-300',
        nodeShape: 'circle',
        ringBorderColor: '#F59E0B',
        nodeBg: '#0C0E16',
        accentColor: '#FBBF24',
        showGoldRibs: true,
        showXBadge: true,
      };
    case 'brazil_regional':
      return {
        kind,
        containerStyle: {
          background:
            'radial-gradient(ellipse 70% 55% at 50% 50%, rgba(16, 185, 129, 0.18), transparent 70%), linear-gradient(180deg, #04171A 0%, #082722 100%)',
          borderColor: 'rgba(250, 204, 21, 0.45)',
        },
        lineColor: 'rgba(250, 204, 21, 0.86)',
        headerTextClass: 'text-white',
        subHeaderTextClass: 'text-[#FACC15]',
        nodeShape: 'circle',
        ringBorderColor: '#34D399',
        nodeBg: '#061D1C',
        accentColor: '#FACC15',
      };
    default:
      return {
        kind,
        containerStyle: {
          background:
            'radial-gradient(ellipse 70% 55% at 50% 50%, rgba(56, 189, 248, 0.12), transparent 70%), linear-gradient(180deg, #0A101C 0%, #111B2E 100%)',
          borderColor: 'rgba(148, 163, 184, 0.35)',
        },
        lineColor: 'rgba(203, 213, 225, 0.8)',
        headerTextClass: 'text-white',
        subHeaderTextClass: 'text-amber-300',
        nodeShape: 'square',
        ringBorderColor: '#CBD5E1',
        nodeBg: '#0D1524',
        accentColor: '#F59E0B',
      };
  }
}

function buildBracketTiesFromFixtures(fixtures: MatchFixture[]): BracketTie[] {
  const nonThird = fixtures.filter((f) => !f.roundLabel.toLowerCase().includes('3º'));
  const grouped = new Map<string, MatchFixture[]>();
  nonThird.forEach((fx) => {
    const k = fx.tieId || fx.id;
    const arr = grouped.get(k);
    if (arr) arr.push(fx);
    else grouped.set(k, [fx]);
  });

  const list: BracketTie[] = [];
  grouped.forEach((legs, key) => {
    const sortedLegs = [...legs].sort(
      (a, b) => (a.leg || 1) - (b.leg || 1) || a.date.localeCompare(b.date)
    );
    const first = sortedLegs[0];
    const clubAId = first.homeClubId;
    const clubBId = first.awayClubId;
    const allPlayed = sortedLegs.every((l) => l.played);
    const anyPlayed = sortedLegs.some((l) => l.played);

    let gA = 0;
    let gB = 0;
    sortedLegs.forEach((l) => {
      if (!l.played) return;
      if (l.homeClubId === clubAId) {
        gA += l.homeGoals ?? 0;
        gB += l.awayGoals ?? 0;
      } else {
        gB += l.homeGoals ?? 0;
        gA += l.awayGoals ?? 0;
      }
    });

    let winnerId: string | null = null;
    if (allPlayed) {
      if (gA > gB) winnerId = clubAId;
      else if (gB > gA) winnerId = clubBId;
      else {
        const penLeg = sortedLegs.find((l) => l.penaltyWinnerClubId);
        if (penLeg?.penaltyWinnerClubId) {
          winnerId = penLeg.penaltyWinnerClubId;
        }
      }
    }

    const leg1 = sortedLegs[0];
    const leg2 = sortedLegs[1];
    const leg1Text =
      leg1 && leg1.played ? `${leg1.homeGoals ?? 0}-${leg1.awayGoals ?? 0}` : undefined;
    const leg2Text =
      leg2 && leg2.played ? `${leg2.homeGoals ?? 0}-${leg2.awayGoals ?? 0}` : undefined;
    const penLeg = sortedLegs.find((l) => l.penaltyWinnerClubId);
    const penaltyText =
      penLeg && penLeg.homePenalties !== undefined && penLeg.awayPenalties !== undefined
        ? `${penLeg.homePenalties}×${penLeg.awayPenalties}`
        : penLeg?.penaltyWinnerClubId
        ? 'Pên.'
        : undefined;

    list.push({
      key,
      round: first.round,
      roundLabel: first.roundLabel,
      clubAId,
      clubBId,
      goalsA: anyPlayed ? gA : null,
      goalsB: anyPlayed ? gB : null,
      leg1Text,
      leg2Text,
      penaltyText,
      played: allPlayed,
      winnerId,
      legsCount: sortedLegs.length,
      date: first.date,
      rawFixtures: sortedLegs,
    });
  });

  list.sort((a, b) => a.round - b.round || naturalTieSort(a.key, b.key));
  return list;
}

function inferTieWinnersFromNextRounds(ties: BracketTie[]): void {
  const byRound = new Map<number, BracketTie[]>();
  ties.forEach((t) => {
    const arr = byRound.get(t.round) || [];
    arr.push(t);
    byRound.set(t.round, arr);
  });
  const rounds = Array.from(byRound.keys()).sort((a, b) => a - b);

  for (let i = 0; i < rounds.length - 1; i++) {
    const curTies = byRound.get(rounds[i]) || [];
    const nextTies = byRound.get(rounds[i + 1]) || [];
    const nextClubs = new Set<string>();
    nextTies.forEach((nt) => {
      nextClubs.add(nt.clubAId);
      nextClubs.add(nt.clubBId);
    });
    curTies.forEach((ct) => {
      if (ct.played && !ct.winnerId) {
        if (nextClubs.has(ct.clubAId) && !nextClubs.has(ct.clubBId)) ct.winnerId = ct.clubAId;
        else if (nextClubs.has(ct.clubBId) && !nextClubs.has(ct.clubAId)) ct.winnerId = ct.clubBId;
      }
    });
  }
}

/**
 * Align earlier rounds backward so every tie's winner flows directly
 * into the next round's matching slot.
 */
function alignStageTiesBackward(stagesAscending: BracketTie[][]): BracketTie[][] {
  if (stagesAscending.length <= 1) return stagesAscending;
  const aligned: BracketTie[][] = stagesAscending.map((s) => [...s]);

  for (let s = aligned.length - 2; s >= 0; s--) {
    const nextRoundTies = aligned[s + 1];
    const curRoundTies = aligned[s];
    if (nextRoundTies.length === 0 || curRoundTies.length === 0) continue;

    // Only align 2:1 or 1:1 feeder relationships cleanly
    const used = new Set<string>();
    const ordered: BracketTie[] = [];

    const findTieForClub = (clubId: string): BracketTie | undefined => {
      const exactWinner = curRoundTies.find(
        (t) => !used.has(t.key) && t.winnerId === clubId
      );
      if (exactWinner) return exactWinner;
      return curRoundTies.find(
        (t) => !used.has(t.key) && (t.clubAId === clubId || t.clubBId === clubId)
      );
    };

    nextRoundTies.forEach((nt) => {
      const tA = findTieForClub(nt.clubAId);
      if (tA) {
        used.add(tA.key);
        ordered.push(tA);
      }
      const tB = findTieForClub(nt.clubBId);
      if (tB) {
        used.add(tB.key);
        ordered.push(tB);
      }
    });

    curRoundTies.forEach((t) => {
      if (!used.has(t.key)) {
        ordered.push(t);
      }
    });

    aligned[s] = ordered;
  }

  return aligned;
}

interface SlotNodeData {
  clubId: string | null;
  secondaryClubId?: string | null;
  score: number | null;
  isWinner: boolean;
  tie?: BracketTie;
  placeholder?: string;
}

/**
 * Orthogonal SVG connector column between Column K and Column K+1.
 * For `mode === 'merge'`, pairs of slots in K merge into 1 slot in K+1.
 * For `mode === 'bridge'`, 1 slot merges straight across to Center Final.
 * For `mode === 'playoff_to_r16'`, 4 Playoff pairs (8 slots) step into the 4 challenger slots of Oitavas (8 slots).
 */
const BracketConnectorColumn: React.FC<{
  pairCount: number;
  direction: 'ltr' | 'rtl';
  mode: 'merge' | 'bridge' | 'playoff_to_r16';
  lineColor: string;
  widthClass?: string;
}> = ({ pairCount, direction, mode, lineColor, widthClass = 'w-5 sm:w-7' }) => {
  const paths: string[] = [];

  if (mode === 'bridge') {
    paths.push('M 0 50 H 28');
  } else if (mode === 'playoff_to_r16') {
    for (let i = 0; i < pairCount; i++) {
      const yTop = ((4 * i + 1) / (4 * pairCount)) * 100;
      const yBot = ((4 * i + 3) / (4 * pairCount)) * 100;
      const yMid = ((2 * i + 1) / (2 * pairCount)) * 100;
      const yTarget = yTop; // challenger occupies top slot of each Oitavas tie
      if (direction === 'ltr') {
        paths.push(`M 0 ${yTop} H 11 V ${yBot} H 0 M 11 ${yMid} H 18 V ${yTarget} H 28`);
      } else {
        paths.push(`M 28 ${yTop} H 17 V ${yBot} H 28 M 17 ${yMid} H 10 V ${yTarget} H 0`);
      }
    }
  } else {
    for (let i = 0; i < pairCount; i++) {
      const yTop = ((4 * i + 1) / (4 * pairCount)) * 100;
      const yBot = ((4 * i + 3) / (4 * pairCount)) * 100;
      const yMid = ((2 * i + 1) / (2 * pairCount)) * 100;
      if (direction === 'ltr') {
        paths.push(`M 0 ${yTop} H 14 V ${yBot} H 0 M 14 ${yMid} H 28`);
      } else {
        paths.push(`M 28 ${yTop} H 14 V ${yBot} H 28 M 14 ${yMid} H 0`);
      }
    }
  }

  return (
    <div className={`${widthClass} shrink-0 relative self-stretch pointer-events-none`}>
      <svg
        viewBox="0 0 28 100"
        preserveAspectRatio="none"
        className="w-full h-full block overflow-visible"
      >
        {paths.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke={lineColor}
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        ))}
      </svg>
    </div>
  );
};

const ClubSlotNode: React.FC<{
  slot: SlotNodeData;
  side: 'left' | 'right';
  theme: BracketTheme;
  clubsMap: Map<string, Club>;
  currentClubId: string | null;
  compact?: boolean;
  onSelectTie?: (tie: BracketTie) => void;
  selectedTieKey?: string | null;
}> = ({
  slot,
  side,
  theme,
  clubsMap,
  currentClubId,
  compact = false,
  onSelectTie,
  selectedTieKey,
}) => {
  const club = slot.clubId ? clubsMap.get(slot.clubId) : undefined;
  const secondaryClub = slot.secondaryClubId ? clubsMap.get(slot.secondaryClubId) : undefined;
  const isUser = Boolean(currentClubId && slot.clubId === currentClubId);
  const isSelected = Boolean(slot.tie && selectedTieKey === slot.tie.key);
  const circleSize = compact ? 28 : 34;

  const badgeShapeClass =
    theme.nodeShape === 'circle'
      ? 'rounded-full'
      : theme.nodeShape === 'shield'
      ? 'rounded-md'
      : 'rounded-sm';

  const borderCol = isUser
    ? '#34D399'
    : slot.isWinner
    ? theme.accentColor
    : theme.ringBorderColor;

  const nodeCircle = (
    <div
      className={`shrink-0 flex items-center justify-center border-2 transition-transform duration-150 ${badgeShapeClass} ${
        slot.tie ? 'group-hover:scale-105' : ''
      }`}
      style={{
        width: compact ? 36 : 42,
        height: compact ? 36 : 42,
        borderColor: borderCol,
        backgroundColor: theme.nodeBg,
        boxShadow: isUser
          ? '0 0 12px rgba(52, 211, 153, 0.45)'
          : slot.isWinner
          ? `0 0 10px color-mix(in srgb, ${theme.accentColor} 35%, transparent)`
          : '0 2px 6px rgba(0, 0, 0, 0.5)',
      }}
    >
      {club && secondaryClub ? (
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden p-0.5">
          <div className="absolute top-0.5 left-0.5">
            <ClubBadge crest={club.crest} shortName={club.shortName} clubId={club.id} size={16} />
          </div>
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(135deg, transparent 48%, ${borderCol} 49%, ${borderCol} 51%, transparent 52%)`,
            }}
          />
          <div className="absolute bottom-0.5 right-0.5">
            <ClubBadge
              crest={secondaryClub.crest}
              shortName={secondaryClub.shortName}
              clubId={secondaryClub.id}
              size={16}
            />
          </div>
        </div>
      ) : club ? (
        <ClubBadge
          crest={club.crest}
          shortName={club.shortName}
          clubId={club.id}
          size={circleSize}
        />
      ) : (
        <span className="text-[10px] font-bold opacity-45" style={{ color: theme.accentColor }}>
          ?
        </span>
      )}
    </div>
  );

  const labelBlock = (
    <div
      className={`min-w-0 flex flex-col justify-center ${
        side === 'left' ? 'items-start text-left' : 'items-end text-right'
      }`}
    >
      <div
        className={`flex items-center gap-1 ${
          side === 'right' ? 'flex-row-reverse' : ''
        }`}
      >
        <span
          className={`text-[11px] leading-tight truncate max-w-[74px] sm:max-w-[92px] ${
            isUser
              ? 'font-extrabold text-emerald-300'
              : slot.isWinner
              ? 'font-extrabold text-white'
              : club
              ? 'font-semibold text-slate-200'
              : 'font-medium text-slate-400/80'
          }`}
        >
          {club && secondaryClub
            ? `${club.shortName}/${secondaryClub.shortName}`
            : club?.shortName || slot.placeholder || 'A definir'}
        </span>
        {slot.score !== null && (
          <span
            className={`font-mono text-[11px] font-extrabold tabular-nums px-1 rounded-sm ${
              slot.isWinner
                ? 'bg-amber-400/20 text-amber-300'
                : 'bg-black/40 text-slate-300'
            }`}
          >
            {slot.score}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <button
      type="button"
      onClick={() => {
        if (slot.tie && onSelectTie) onSelectTie(slot.tie);
      }}
      disabled={!slot.tie}
      className={`group w-full flex items-center gap-1.5 px-1 py-0.5 rounded-sm transition-colors ${
        side === 'left' ? 'justify-end' : 'justify-start'
      } ${slot.tie ? 'cursor-pointer hover:bg-white/5' : 'cursor-default'} ${
        isSelected ? 'bg-white/10 ring-1 ring-amber-400/60' : ''
      }`}
    >
      {side === 'left' ? (
        <>
          {labelBlock}
          {nodeCircle}
        </>
      ) : (
        <>
          {nodeCircle}
          {labelBlock}
        </>
      )}
    </button>
  );
};

// ============================================================================
// SPECIALIZED MODEL 1: COPA DO BRASIL PRELIMINARY & SORTEIO (Image 1)
// ============================================================================
const CopaDoBrasilPrelimView: React.FC<{
  tiesByRound: Map<number, BracketTie[]>;
  clubsMap: Map<string, Club>;
  currentClubId: string | null;
  copaBrasilEntrants?: {
    f1: string[];
    f2: string[];
    f3: string[];
    f5: string[];
  };
  allClubs?: Club[];
  competitionTitle: string;
  theme: BracketTheme;
  onSelectTie: (tie: BracketTie) => void;
}> = ({
  tiesByRound,
  clubsMap,
  currentClubId,
  copaBrasilEntrants,
  allClubs,
  competitionTitle,
  theme,
  onSelectTie,
}) => {
  const f3Ties = tiesByRound.get(3) || [];
  const f4Ties = tiesByRound.get(4) || [];
  const f5Ties = tiesByRound.get(5) || [];

  const alignedF3 = useMemo(() => {
    if (f4Ties.length === 0) return f3Ties;
    return alignStageTiesBackward([f3Ties, f4Ties])[0];
  }, [f3Ties, f4Ties]);

  // 20 Série A clubs awaiting or entered in 5ª Fase
  const serieAClubs = useMemo(() => {
    if (copaBrasilEntrants?.f5 && copaBrasilEntrants.f5.length > 0) {
      return copaBrasilEntrants.f5.map((id) => clubsMap.get(id)).filter(Boolean) as Club[];
    }
    if (allClubs && allClubs.length > 0) {
      return allClubs
        .filter((c) => c.divisionId === 'bra_a')
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 20);
    }
    return Array.from(clubsMap.values())
      .filter((c) => c.divisionId === 'bra_a')
      .slice(0, 20);
  }, [copaBrasilEntrants, allClubs, clubsMap]);

  // 12 winners from 4ª Fase
  const f4Winners: (Club | null)[] = useMemo(() => {
    const out: (Club | null)[] = [];
    for (let i = 0; i < 12; i++) {
      const tie = f4Ties[i];
      out.push(tie?.winnerId ? clubsMap.get(tie.winnerId) || null : null);
    }
    return out;
  }, [f4Ties, clubsMap]);

  const leftF3 = alignedF3.slice(0, 12);
  const rightF3 = alignedF3.slice(12, 24);
  const leftF4 = f4Ties.slice(0, 6);
  const rightF4 = f4Ties.slice(6, 12);

  const renderF3F4Wing = (
    wingF3: BracketTie[],
    wingF4: BracketTie[],
    side: 'left' | 'right'
  ) => {
    const rows = Array.from({ length: 6 }, (_, idx) => {
      const f3Top = wingF3[idx * 2];
      const f3Bot = wingF3[idx * 2 + 1];
      const f4 = wingF4[idx];
      const f4WinClub = f4?.winnerId ? clubsMap.get(f4.winnerId) : null;

      const renderMiniTie = (tie?: BracketTie) => {
        if (!tie) {
          return (
            <div className="h-[36px] flex items-center justify-center px-1.5 rounded-sm bg-black/25 border border-white/15 text-[9px] text-white/45">
              A definir
            </div>
          );
        }
        const cA = clubsMap.get(tie.clubAId);
        const cB = clubsMap.get(tie.clubBId);
        const isUser = currentClubId && (tie.clubAId === currentClubId || tie.clubBId === currentClubId);
        return (
          <button
            type="button"
            onClick={() => onSelectTie(tie)}
            className={`w-full rounded-sm px-1.5 py-0.5 border text-left transition-colors cursor-pointer ${
              isUser
                ? 'bg-emerald-500/25 border-emerald-300 text-white'
                : 'bg-[#031B4E]/90 border-white/25 hover:border-amber-300/70 text-slate-100'
            }`}
          >
            <div className="flex items-center justify-between gap-1 text-[10px] leading-tight">
              <span className={`truncate flex items-center gap-1 ${tie.winnerId === tie.clubAId ? 'font-extrabold text-amber-300' : ''}`}>
                {cA && <ClubBadge crest={cA.crest} shortName={cA.shortName} clubId={cA.id} size={13} />}
                {cA?.shortName || tie.clubAId}
              </span>
              <span className="font-mono font-bold tabular-nums">{tie.goalsA ?? '-'}</span>
            </div>
            <div className="flex items-center justify-between gap-1 text-[10px] leading-tight mt-0.5">
              <span className={`truncate flex items-center gap-1 ${tie.winnerId === tie.clubBId ? 'font-extrabold text-amber-300' : ''}`}>
                {cB && <ClubBadge crest={cB.crest} shortName={cB.shortName} clubId={cB.id} size={13} />}
                {cB?.shortName || tie.clubBId}
              </span>
              <span className="font-mono font-bold tabular-nums">{tie.goalsB ?? '-'}</span>
            </div>
          </button>
        );
      };

      const f4Box = (
        <div className="flex items-center gap-1.5">
          <div className="w-[116px]">
            {f4 ? (
              renderMiniTie(f4)
            ) : (
              <div className="h-[36px] flex items-center justify-center rounded-sm bg-black/25 border border-amber-300/30 text-[9px] font-bold text-amber-200/70">
                4ª Fase
              </div>
            )}
          </div>
          <div
            className="h-7 w-7 rounded-full shrink-0 flex items-center justify-center border border-amber-200 shadow"
            style={{
              backgroundColor: f4WinClub ? '#07225C' : '#FACC15',
              color: f4WinClub ? '#FFFFFF' : '#081B44',
            }}
          >
            {f4WinClub ? (
              <ClubBadge
                crest={f4WinClub.crest}
                shortName={f4WinClub.shortName}
                clubId={f4WinClub.id}
                size={20}
              />
            ) : (
              <span className="text-xs font-extrabold">?</span>
            )}
          </div>
        </div>
      );

      return (
        <div
          key={idx}
          className={`flex items-center gap-1.5 ${side === 'right' ? 'flex-row-reverse' : ''}`}
        >
          <div className="w-[116px] space-y-1">
            {renderMiniTie(f3Top)}
            {renderMiniTie(f3Bot)}
          </div>
          <div className="w-4 h-[76px] shrink-0">
            <svg viewBox="0 0 16 100" preserveAspectRatio="none" className="w-full h-full">
              <path
                d={
                  side === 'left'
                    ? 'M 0 25 H 8 V 75 H 0 M 8 50 H 16'
                    : 'M 16 25 H 8 V 75 H 16 M 8 50 H 0'
                }
                fill="none"
                stroke={theme.lineColor}
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
          {f4Box}
        </div>
      );
    });

    return <div className="space-y-2">{rows}</div>;
  };

  return (
    <div className="min-w-[920px] flex items-center justify-center gap-3 py-1">
      {/* Left Wing: 3ª -> 4ª */}
      <div>
        <div className="flex items-center justify-between px-2 mb-2 text-[10px] font-extrabold uppercase tracking-widest text-amber-200">
          <span>3ª Fase</span>
          <span>4ª Fase</span>
        </div>
        {renderF3F4Wing(leftF3, leftF4, 'left')}
      </div>

      {/* Center Yellow Draw Box (5ª Fase · Sorteio) */}
      <div className="w-[260px] shrink-0 flex flex-col items-center">
        <div className="mb-2 flex flex-col items-center text-center">
          <TrophyArt competitionName={competitionTitle} size={52} />
          <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#FACC15] mt-1">
            5ª Fase · Sorteio
          </p>
          <p className="text-[10px] text-sky-100/85">
            20 clubes Série A + 12 da 4ª Fase
          </p>
        </div>

        <div className="w-full rounded-sm border-2 border-[#FDE047] bg-gradient-to-b from-[#FACC15] to-[#EAB308] p-2.5 shadow-xl">
          <div className="grid grid-cols-5 gap-1.5 justify-items-center">
            {serieAClubs.map((cl) => (
              <div
                key={cl.id}
                title={cl.name}
                className={`h-9 w-9 rounded-full flex items-center justify-center bg-[#061A46]/90 border ${
                  currentClubId === cl.id
                    ? 'border-emerald-300 ring-2 ring-emerald-400'
                    : 'border-amber-100/70'
                }`}
              >
                <ClubBadge crest={cl.crest} shortName={cl.shortName} clubId={cl.id} size={26} />
              </div>
            ))}
          </div>

          <div className="my-2 border-t border-[#713F12]/35" />

          <div className="grid grid-cols-4 gap-1.5 justify-items-center">
            {f4Winners.map((cl, i) => (
              <div
                key={`slot_${i}`}
                title={cl?.name || 'Classificado da 4ª Fase'}
                className="h-9 w-9 rounded-md flex items-center justify-center bg-[#081F52] border border-[#FDE047]/70 text-[#FACC15] shadow-sm"
              >
                {cl ? (
                  <ClubBadge crest={cl.crest} shortName={cl.shortName} clubId={cl.id} size={24} />
                ) : (
                  <span className="text-xs font-black">?</span>
                )}
              </div>
            ))}
          </div>

          {f5Ties.length > 0 && (
            <p className="mt-2 text-center text-[10px] font-extrabold uppercase tracking-wider text-[#081B44]">
              Sorteio da 5ª Fase realizado · Veja o Mata-Mata
            </p>
          )}
        </div>
      </div>

      {/* Right Wing: 4ª <- 3ª */}
      <div>
        <div className="flex items-center justify-between px-2 mb-2 text-[10px] font-extrabold uppercase tracking-widest text-amber-200">
          <span>4ª Fase</span>
          <span>3ª Fase</span>
        </div>
        {renderF3F4Wing(rightF3, rightF4, 'right')}
      </div>
    </div>
  );
};

// ============================================================================
// SPECIALIZED MODEL 2: PRÉ-LIBERTADORES VAGA 1..4 (Image 2)
// ============================================================================
const PreLibertadoresBracketView: React.FC<{
  tiesByRound: Map<number, BracketTie[]>;
  clubsMap: Map<string, Club>;
  currentClubId: string | null;
  preLibertadoresF2Seeds?: string[];
  competitionTitle: string;
  theme: BracketTheme;
  onSelectTie: (tie: BracketTie) => void;
  selectedTieKey: string | null;
}> = ({
  tiesByRound,
  clubsMap,
  currentClubId,
  preLibertadoresF2Seeds,
  competitionTitle,
  theme,
  onSelectTie,
  selectedTieKey,
}) => {
  const f1Ties = tiesByRound.get(1) || [];
  const f2Ties = tiesByRound.get(2) || [];
  const f3Ties = tiesByRound.get(3) || [];

  // Map each club that entered F2 from F1 to its F1 tie so we can show the dual-crest box
  const f1TieByWinner = useMemo(() => {
    const map = new Map<string, BracketTie>();
    f1Ties.forEach((t) => {
      if (t.winnerId) map.set(t.winnerId, t);
    });
    return map;
  }, [f1Ties]);

  // Align F2 backward from F3 (if F3 exists), so each F3 tie receives its 2 F2 ties
  const alignedF2 = useMemo(() => {
    if (f3Ties.length > 0 && f2Ties.length > 0) {
      return alignStageTiesBackward([f2Ties, f3Ties])[0];
    }
    return f2Ties;
  }, [f2Ties, f3Ties]);

  // If F2 hasn't been drawn yet (still in F1), synthesize 8 preview slots from F1 ties + F2 seeds
  const effectiveF2: (BracketTie | { previewA?: string; previewB?: string; previewTieA?: BracketTie })[] =
    useMemo(() => {
      if (alignedF2.length > 0) return alignedF2;
      const seeds = preLibertadoresF2Seeds || [];
      const items: { previewA?: string; previewB?: string; previewTieA?: BracketTie }[] = [];
      for (let i = 0; i < 8; i++) {
        items.push({
          previewA: seeds[i * 2],
          previewB: seeds[i * 2 + 1] || undefined,
          previewTieA: i < f1Ties.length ? f1Ties[i] : undefined,
        });
      }
      return items;
    }, [alignedF2, preLibertadoresF2Seeds, f1Ties]);

  // 4 Vagas: VAGA 1 (top-left), VAGA 2 (bottom-left), VAGA 3 (top-right), VAGA 4 (bottom-right)
  const renderSquareSlot = (
    clubId: string | null,
    tie: BracketTie | undefined,
    dualFromF1: BracketTie | undefined,
    score: number | null,
    isWinner: boolean,
    side: 'left' | 'right',
    placeholder?: string
  ) => {
    const club = clubId ? clubsMap.get(clubId) : undefined;
    const f1A = dualFromF1 ? clubsMap.get(dualFromF1.clubAId) : undefined;
    const f1B = dualFromF1 ? clubsMap.get(dualFromF1.clubBId) : undefined;
    const isUser = Boolean(currentClubId && (clubId === currentClubId || (dualFromF1 && (dualFromF1.clubAId === currentClubId || dualFromF1.clubBId === currentClubId))));
    const isSelected = Boolean(tie && selectedTieKey === tie.key);

    return (
      <button
        type="button"
        onClick={() => tie && onSelectTie(tie)}
        disabled={!tie}
        className={`flex items-center gap-1.5 px-1 py-0.5 rounded-sm transition-colors ${
          side === 'left' ? 'justify-end' : 'justify-start'
        } ${tie ? 'cursor-pointer hover:bg-white/5' : 'cursor-default'} ${
          isSelected ? 'bg-amber-400/15 ring-1 ring-amber-400/60' : ''
        }`}
      >
        {side === 'left' && (
          <div className="text-right min-w-0">
            <span
              className={`text-[11px] block truncate max-w-[78px] ${
                isUser
                  ? 'font-extrabold text-emerald-300'
                  : isWinner
                  ? 'font-extrabold text-amber-200'
                  : 'font-semibold text-slate-200'
              }`}
            >
              {dualFromF1 && !club
                ? `${f1A?.shortName || '?'}/${f1B?.shortName || '?'}`
                : club?.shortName || placeholder || 'A definir'}
            </span>
            {score !== null && (
              <span className="font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                {score}
              </span>
            )}
          </div>
        )}

        <div
          className="h-11 w-11 shrink-0 rounded-sm border flex items-center justify-center relative overflow-hidden"
          style={{
            borderColor: isUser ? '#34D399' : isWinner ? '#FBBF24' : '#C69C46',
            backgroundColor: '#0A0A0E',
            boxShadow: isWinner ? '0 0 10px rgba(212, 175, 55, 0.35)' : undefined,
          }}
        >
          {dualFromF1 && !club && f1A && f1B ? (
            <>
              <div className="absolute top-1 left-1">
                <ClubBadge crest={f1A.crest} shortName={f1A.shortName} clubId={f1A.id} size={17} />
              </div>
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(135deg, transparent 48%, #C69C46 49%, #C69C46 51%, transparent 52%)',
                }}
              />
              <div className="absolute bottom-1 right-1">
                <ClubBadge crest={f1B.crest} shortName={f1B.shortName} clubId={f1B.id} size={17} />
              </div>
            </>
          ) : club ? (
            <ClubBadge crest={club.crest} shortName={club.shortName} clubId={club.id} size={30} />
          ) : (
            <span className="text-[10px] font-bold text-[#C69C46]/55">?</span>
          )}
        </div>

        {side === 'right' && (
          <div className="text-left min-w-0">
            <span
              className={`text-[11px] block truncate max-w-[78px] ${
                isUser
                  ? 'font-extrabold text-emerald-300'
                  : isWinner
                  ? 'font-extrabold text-amber-200'
                  : 'font-semibold text-slate-200'
              }`}
            >
              {dualFromF1 && !club
                ? `${f1A?.shortName || '?'}/${f1B?.shortName || '?'}`
                : club?.shortName || placeholder || 'A definir'}
            </span>
            {score !== null && (
              <span className="font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                {score}
              </span>
            )}
          </div>
        )}
      </button>
    );
  };

  const renderVagaPath = (vagaIndex: number, side: 'left' | 'right') => {
    const f2Pair = [effectiveF2[vagaIndex * 2], effectiveF2[vagaIndex * 2 + 1]];
    const f3Tie = f3Ties[vagaIndex];
    const vagaWinnerClub = f3Tie?.winnerId ? clubsMap.get(f3Tie.winnerId) : undefined;

    const f2Nodes: React.ReactNode[] = [];
    f2Pair.forEach((entry, pIdx) => {
      if (entry && 'round' in entry) {
        f2Nodes.push(
          <React.Fragment key={`a_${pIdx}`}>
            {renderSquareSlot(
              entry.clubAId,
              entry,
              f1TieByWinner.get(entry.clubAId),
              entry.goalsA,
              entry.winnerId === entry.clubAId,
              side
            )}
          </React.Fragment>
        );
        f2Nodes.push(
          <React.Fragment key={`b_${pIdx}`}>
            {renderSquareSlot(
              entry.clubBId,
              entry,
              f1TieByWinner.get(entry.clubBId),
              entry.goalsB,
              entry.winnerId === entry.clubBId,
              side
            )}
          </React.Fragment>
        );
      } else {
        const prev = entry as { previewA?: string; previewB?: string; previewTieA?: BracketTie } | undefined;
        f2Nodes.push(
          <React.Fragment key={`pa_${pIdx}`}>
            {renderSquareSlot(
              prev?.previewA || null,
              prev?.previewTieA,
              prev?.previewTieA,
              null,
              false,
              side,
              '2ª Fase'
            )}
          </React.Fragment>
        );
        f2Nodes.push(
          <React.Fragment key={`pb_${pIdx}`}>
            {renderSquareSlot(
              prev?.previewB || null,
              undefined,
              undefined,
              null,
              false,
              side,
              '2ª Fase'
            )}
          </React.Fragment>
        );
      }
    });

    const f3Nodes = [
      renderSquareSlot(
        f3Tie?.clubAId || (f2Pair[0] && 'round' in f2Pair[0] ? f2Pair[0].winnerId : null),
        f3Tie,
        undefined,
        f3Tie ? f3Tie.goalsA : null,
        Boolean(f3Tie?.winnerId && f3Tie.winnerId === f3Tie.clubAId),
        side,
        '3ª Fase'
      ),
      renderSquareSlot(
        f3Tie?.clubBId || (f2Pair[1] && 'round' in f2Pair[1] ? f2Pair[1].winnerId : null),
        f3Tie,
        undefined,
        f3Tie ? f3Tie.goalsB : null,
        Boolean(f3Tie?.winnerId && f3Tie.winnerId === f3Tie.clubBId),
        side,
        '3ª Fase'
      ),
    ];

    const vagaBox = (
      <div className="flex flex-col items-center justify-center gap-1">
        <div
          className="h-14 w-14 rounded-sm border-2 flex items-center justify-center shadow-lg"
          style={{
            borderColor: vagaWinnerClub ? '#FBBF24' : '#C69C46',
            backgroundColor: '#0A0A0E',
            boxShadow: vagaWinnerClub ? '0 0 16px rgba(212, 175, 55, 0.35)' : undefined,
          }}
        >
          {vagaWinnerClub ? (
            <ClubBadge
              crest={vagaWinnerClub.crest}
              shortName={vagaWinnerClub.shortName}
              clubId={vagaWinnerClub.id}
              size={38}
            />
          ) : (
            <Trophy className="h-5 w-5 text-[#C69C46]/45" />
          )}
        </div>
        <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#D9B15F]">
          VAGA {vagaIndex + 1}
        </span>
        {vagaWinnerClub && (
          <span className="text-[10px] font-bold text-emerald-300 truncate max-w-[78px]">
            {vagaWinnerClub.shortName}
          </span>
        )}
      </div>
    );

    return (
      <div
        className={`flex items-stretch gap-1 ${side === 'right' ? 'flex-row-reverse' : ''}`}
      >
        <div className="flex flex-col justify-around gap-1.5 w-[132px]">{f2Nodes}</div>
        <BracketConnectorColumn
          pairCount={2}
          direction={side === 'left' ? 'ltr' : 'rtl'}
          mode="merge"
          lineColor={theme.lineColor}
          widthClass="w-5"
        />
        <div className="flex flex-col justify-around gap-4 w-[132px]">{f3Nodes}</div>
        <BracketConnectorColumn
          pairCount={1}
          direction={side === 'left' ? 'ltr' : 'rtl'}
          mode="merge"
          lineColor={theme.lineColor}
          widthClass="w-5"
        />
        <div className="flex items-center justify-center w-[76px]">{vagaBox}</div>
      </div>
    );
  };

  return (
    <div className="min-w-[880px] flex items-center justify-between gap-2 py-2">
      {/* Left Vagas 1 & 2 */}
      <div className="space-y-6">
        {renderVagaPath(0, 'left')}
        {renderVagaPath(1, 'left')}
      </div>

      {/* Center CONMEBOL Title */}
      <div className="w-[180px] shrink-0 flex flex-col items-center justify-center text-center px-2">
        <TrophyArt competitionName={competitionTitle} size={76} />
        <p className="font-display text-xl font-extrabold uppercase tracking-wider text-[#D9B15F] mt-2 leading-none">
          Chaveamento
        </p>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-100 mt-1">
          Pré-Libertadores
        </p>
        <p className="text-[10px] text-amber-200/70 mt-2 leading-snug">
          4 vencedores avançam à Fase de Grupos
        </p>
        {f1Ties.length > 0 && (
          <div className="mt-3 w-full border-t border-[#C69C46]/30 pt-2 space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-widest text-[#C69C46] block">
              1ª Fase
            </span>
            {f1Ties.map((t) => {
              const cA = clubsMap.get(t.clubAId);
              const cB = clubsMap.get(t.clubBId);
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => onSelectTie(t)}
                  className="w-full flex items-center justify-between text-[10px] px-1.5 py-0.5 rounded-sm bg-black/40 border border-[#C69C46]/30 hover:border-amber-300 text-slate-200 cursor-pointer"
                >
                  <span className={t.winnerId === t.clubAId ? 'font-bold text-amber-300' : ''}>
                    {cA?.shortName}
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {t.goalsA ?? '-'}×{t.goalsB ?? '-'}
                  </span>
                  <span className={t.winnerId === t.clubBId ? 'font-bold text-amber-300' : ''}>
                    {cB?.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Vagas 3 & 4 */}
      <div className="space-y-6">
        {renderVagaPath(2, 'right')}
        {renderVagaPath(3, 'right')}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN SYMMETRICAL BROADCAST BRACKET ENGINE (Images 3, 4, 5 & All Cups)
// ============================================================================
interface ColumnSpec {
  label: string;
  ties: BracketTie[];
  slotCount: number;
  slotsLeft: SlotNodeData[];
  slotsRight: SlotNodeData[];
  connectorMode: 'merge' | 'playoff_to_r16';
}

export const KnockoutBracketTree: React.FC<KnockoutBracketTreeProps> = ({
  fixtures,
  clubsMap,
  currentClubId,
  competitionTitle,
  subtitle,
  competitionId,
  standings,
  copaBrasilEntrants,
  preLibertadoresF2Seeds,
  allClubs,
}) => {
  const [selectedTie, setSelectedTie] = useState<BracketTie | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copaViewMode, setCopaViewMode] = useState<'auto' | 'prelim' | 'knockout'>('auto');
  const [serieDViewMode, setSerieDViewMode] = useState<'auto' | 'early' | 'main'>('auto');

  const modelKind = useMemo(
    () => resolveModelKind(competitionId, competitionTitle),
    [competitionId, competitionTitle]
  );
  const theme = useMemo(() => getBracketTheme(modelKind), [modelKind]);

  const allTies = useMemo(() => {
    const built = buildBracketTiesFromFixtures(fixtures);
    inferTieWinnersFromNextRounds(built);
    return built;
  }, [fixtures]);

  const tiesByRound = useMemo(() => {
    const map = new Map<number, BracketTie[]>();
    allTies.forEach((t) => {
      const arr = map.get(t.round) || [];
      arr.push(t);
      map.set(t.round, arr);
    });
    return map;
  }, [allTies]);

  // Special mode resolution for Copa do Brasil
  const maxCopaRound = useMemo(
    () => allTies.reduce((acc, t) => Math.max(acc, t.round), 0),
    [allTies]
  );
  const showCopaPrelim =
    modelKind === 'copa_brasil' &&
    (copaViewMode === 'prelim' || (copaViewMode === 'auto' && maxCopaRound < 5));

  // Build symmetrical columns for standard knockout trees (UEFA, Libertadores, Mundial, Estaduais, Copa do Brasil F5-F9, etc.)
  const symmetricalLayout = useMemo(() => {
    if (modelKind === 'pre_libertadores' || showCopaPrelim) return null;

    let relevantTies = allTies;
    let playoffAccessTies: BracketTie[] = [];

    // Copa do Brasil main bracket: Fases 5..9 (16-avos -> Oitavas -> Quartas -> Semis -> Final)
    if (modelKind === 'copa_brasil') {
      relevantTies = allTies.filter((t) => t.round >= 5);
    }

    // Série D: separate Playoff de Acesso (5ª/6ª vaga) from main bracket, and allow toggling 64/32-avos vs Oitavas->Final
    const isSerieD =
      (competitionId || '').includes('bra_d') || competitionTitle.toLowerCase().includes('série d');
    if (isSerieD) {
      playoffAccessTies = allTies.filter((t) => t.key.includes('bra_d_po'));
      const mainD = allTies.filter((t) => !t.key.includes('bra_d_po'));
      const maxD = mainD.reduce((acc, t) => Math.max(acc, t.round), 0);
      const useEarly =
        serieDViewMode === 'early' || (serieDViewMode === 'auto' && maxD <= 2);
      relevantTies = useEarly
        ? mainD.filter((t) => t.round <= 2)
        : mainD.filter((t) => t.round >= 3);
    }

    // Copa Verde special ordering: Norte ties first (left), CO ties second (right)
    const isCopaVerde =
      (competitionId || '').includes('copa_verde') ||
      competitionTitle.toLowerCase().includes('copa verde');

    const roundMap = new Map<number, BracketTie[]>();
    relevantTies.forEach((t) => {
      const arr = roundMap.get(t.round) || [];
      arr.push(t);
      roundMap.set(t.round, arr);
    });

    const roundNums = Array.from(roundMap.keys()).sort((a, b) => a - b);
    if (roundNums.length === 0) return null;

    // Identify if the earliest round is a Playoff feeding into an equal-sized Oitavas (UEFA / Sul-Americana)
    const hasPlayoffToR16 =
      roundNums.length >= 1 &&
      roundMap.get(roundNums[0])!.length === 8 &&
      (roundMap.get(roundNums[0])![0].roundLabel.toLowerCase().includes('playoff') ||
        roundMap.get(roundNums[0])![0].key.includes('_po_'));

    // Determine Final Tie (only if a tie actually has roundLabel containing 'final' without semi/quarta/oitava/16/32/64)
    const lastRoundNum = roundNums[roundNums.length - 1];
    const lastRoundTies = roundMap.get(lastRoundNum) || [];
    const lastIsFinal =
      lastRoundTies.length === 1 &&
      lastRoundTies[0].roundLabel.toLowerCase().includes('final') &&
      !lastRoundTies[0].roundLabel.toLowerCase().includes('semi') &&
      !lastRoundTies[0].roundLabel.toLowerCase().includes('quarta') &&
      !lastRoundTies[0].roundLabel.toLowerCase().includes('oitava');

    // Align stages backward from the latest round
    const stageArrays = roundNums.map((r) => {
      const list = [...(roundMap.get(r) || [])];
      if (isCopaVerde && (r === 2 || r === 3)) {
        list.sort((a, b) => {
          const aNorte = a.key.includes('norte') || a.roundLabel.toLowerCase().includes('norte');
          const bNorte = b.key.includes('norte') || b.roundLabel.toLowerCase().includes('norte');
          if (aNorte !== bNorte) return aNorte ? -1 : 1;
          return naturalTieSort(a.key, b.key);
        });
      }
      return list;
    });

    const alignedStages = alignStageTiesBackward(stageArrays);

    // Build expected total rounds leading to Final (1 tie)
    // E.g. if earliest round has 8 ties:
    // - If Playoff-to-R16: [Playoffs(8), Oitavas(8), Quartas(4), Semis(2), Final(1)]
    // - Otherwise: [Round(8), Quartas(4), Semis(2), Final(1)]
    // If earliest round has 16 ties (e.g. Copa do Brasil 5ª Fase): [16-avos(16), Oitavas(8), Quartas(4), Semis(2), Final(1)]
    // If earliest round has 4 ties: [Quartas(4), Semis(2), Final(1)]
    // If earliest round has 2 ties: [Semis(2), Final(1)]
    // If 1 tie Final only: [Final(1)]
    const earliestCount = alignedStages[0].length;
    const isSingleFinalOnly = lastIsFinal && alignedStages.length === 1;

    if (isSingleFinalOnly) {
      return {
        isSingleFinalOnly: true,
        finalTie: lastRoundTies[0],
        columns: [] as ColumnSpec[],
        playoffAccessTies,
      };
    }

    // Build full target ladder from earliest stage to Final
    interface LadderStep {
      label: string;
      expectedTies: number;
      ties: BracketTie[];
      isPlayoffStep?: boolean;
    }
    const ladder: LadderStep[] = [];

    const stageLabelForSize = (size: number, fallback?: string): string => {
      if (fallback) {
        const clean = fallback
          .replace(/\s*·\s*Jogo Único.*/i, '')
          .replace(/\s*·\s*Campo Neutro.*/i, '')
          .replace(/\s*\(Vale Acesso\)/i, '')
          .trim();
        if (clean.length <= 22) return clean;
      }
      if (size >= 16) return '16-avos';
      if (size === 8) return 'Oitavas';
      if (size === 4) return 'Quartas';
      if (size === 2) return 'Semifinais';
      return 'Final';
    };

    if (hasPlayoffToR16) {
      const poTies = alignedStages[0];
      const r16Ties = alignedStages[1] || [];
      const qfTies = alignedStages[2] || [];
      const sfTies = alignedStages[3] || [];
      const finTies = alignedStages[4] || [];
      ladder.push({ label: 'Playoffs', expectedTies: 8, ties: poTies, isPlayoffStep: true });
      ladder.push({ label: 'Oitavas', expectedTies: 8, ties: r16Ties });
      ladder.push({ label: 'Quartas', expectedTies: 4, ties: qfTies });
      ladder.push({ label: 'Semifinal', expectedTies: 2, ties: sfTies });
      ladder.push({ label: 'Final', expectedTies: 1, ties: finTies });
    } else {
      // Standard power-of-2 reduction down to Final (1)
      let curSize =
        earliestCount > 8 ? 16 : earliestCount > 4 ? 8 : earliestCount > 2 ? 4 : earliestCount > 1 ? 2 : 1;
      let idx = 0;
      while (curSize >= 1) {
        const stTies = alignedStages[idx] || [];
        ladder.push({
          label: stageLabelForSize(curSize, stTies[0]?.roundLabel),
          expectedTies: curSize,
          ties: stTies,
        });
        idx++;
        if (curSize === 1) break;
        curSize = curSize / 2;
      }
    }

    const finalStep = ladder[ladder.length - 1];
    const finalTie = finalStep.ties[0];
    const outerSteps = ladder.slice(0, ladder.length - 1);

    // Precompute seeded waiting clubs if UEFA/Sul-Americana Playoffs -> Oitavas & Oitavas not yet drawn
    const top8SeedIds: string[] = [];
    if (hasPlayoffToR16 && standings && standings.length >= 8) {
      const sorted = [...standings].sort(
        (a, b) =>
          b.points - a.points ||
          b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
          b.goalsFor - a.goalsFor
      );
      for (let i = 0; i < 8; i++) {
        if (sorted[i]) top8SeedIds.push(sorted[i].clubId);
      }
    }

    // Build Left & Right SlotNodeData per outer step
    const poClubSet = new Set<string>();
    if (hasPlayoffToR16) {
      ladder[0].ties.forEach((t) => {
        poClubSet.add(t.clubAId);
        poClubSet.add(t.clubBId);
      });
    }

    const columns: ColumnSpec[] = outerSteps.map((step, sIdx) => {
      const halfTies = Math.max(1, step.expectedTies / 2);
      const slotsLeft: SlotNodeData[] = [];
      const slotsRight: SlotNodeData[] = [];

      const prevStep = sIdx > 0 ? outerSteps[sIdx - 1] : null;

      const pushTiePair = (
        targetArr: SlotNodeData[],
        tie: BracketTie | undefined,
        globalTieIdx: number
      ) => {
        if (tie) {
          // If this is Oitavas right after Playoffs, place Playoff-side club in TOP slot so connector meets it cleanly!
          if (prevStep?.isPlayoffStep) {
            const feederTie = prevStep.ties[globalTieIdx];
            const aFromPo =
              feederTie &&
              (tie.clubAId === feederTie.clubAId ||
                tie.clubAId === feederTie.clubBId ||
                tie.clubAId === feederTie.winnerId);
            const bFromPo =
              feederTie &&
              (tie.clubBId === feederTie.clubAId ||
                tie.clubBId === feederTie.clubBId ||
                tie.clubBId === feederTie.winnerId);
            const putBFirst = !aFromPo && bFromPo;
            const firstId = putBFirst ? tie.clubBId : tie.clubAId;
            const secondId = putBFirst ? tie.clubAId : tie.clubBId;
            const firstGoals = putBFirst ? tie.goalsB : tie.goalsA;
            const secondGoals = putBFirst ? tie.goalsA : tie.goalsB;
            targetArr.push({
              clubId: firstId,
              score: firstGoals,
              isWinner: tie.winnerId === firstId,
              tie,
            });
            targetArr.push({
              clubId: secondId,
              score: secondGoals,
              isWinner: tie.winnerId === secondId,
              tie,
            });
          } else {
            targetArr.push({
              clubId: tie.clubAId,
              score: tie.goalsA,
              isWinner: tie.winnerId === tie.clubAId,
              tie,
            });
            targetArr.push({
              clubId: tie.clubBId,
              score: tie.goalsB,
              isWinner: tie.winnerId === tie.clubBId,
              tie,
            });
          }
          return;
        }

        // Tie not generated yet: infer waiting winners from previous step!
        if (prevStep?.isPlayoffStep) {
          const feederTie = prevStep.ties[globalTieIdx];
          const challengerId = feederTie?.winnerId || null;
          const seedId = top8SeedIds[globalTieIdx] || null;
          targetArr.push({
            clubId: challengerId,
            score: null,
            isWinner: false,
            placeholder: feederTie ? 'Venc. Playoff' : step.label,
          });
          targetArr.push({
            clubId: seedId,
            score: null,
            isWinner: false,
            placeholder: 'Top 8',
          });
        } else if (prevStep) {
          const feederA = prevStep.ties[globalTieIdx * 2];
          const feederB = prevStep.ties[globalTieIdx * 2 + 1];
          targetArr.push({
            clubId: feederA?.winnerId || null,
            score: null,
            isWinner: false,
            placeholder: step.label,
          });
          targetArr.push({
            clubId: feederB?.winnerId || null,
            score: null,
            isWinner: false,
            placeholder: step.label,
          });
        } else {
          targetArr.push({
            clubId: null,
            score: null,
            isWinner: false,
            placeholder: step.label,
          });
          targetArr.push({
            clubId: null,
            score: null,
            isWinner: false,
            placeholder: step.label,
          });
        }
      };

      for (let i = 0; i < halfTies; i++) {
        pushTiePair(slotsLeft, step.ties[i], i);
      }
      for (let i = halfTies; i < halfTies * 2; i++) {
        pushTiePair(slotsRight, step.ties[i], i);
      }

      return {
        label: step.label,
        ties: step.ties,
        slotCount: halfTies * 2,
        slotsLeft,
        slotsRight,
        connectorMode: step.isPlayoffStep ? 'playoff_to_r16' : 'merge',
      };
    });

    return {
      isSingleFinalOnly: false,
      finalTie,
      columns,
      playoffAccessTies,
    };
  }, [
    allTies,
    modelKind,
    showCopaPrelim,
    competitionId,
    competitionTitle,
    serieDViewMode,
    standings,
  ]);

  if (fixtures.length === 0) {
    return null;
  }

  const finalTie = symmetricalLayout?.finalTie;
  const championClub = finalTie?.winnerId ? clubsMap.get(finalTie.winnerId) : null;

  // Finalists inferred from Semi winners if Final isn't generated yet
  const lastOuterCol = symmetricalLayout?.columns[symmetricalLayout.columns.length - 1];
  const leftFinalistId = finalTie?.clubAId || lastOuterCol?.ties[0]?.winnerId || null;
  const rightFinalistId = finalTie?.clubBId || lastOuterCol?.ties[1]?.winnerId || null;
  const leftFinalistClub = leftFinalistId ? clubsMap.get(leftFinalistId) : undefined;
  const rightFinalistClub = rightFinalistId ? clubsMap.get(rightFinalistId) : undefined;

  const isSerieD =
    (competitionId || '').includes('bra_d') || competitionTitle.toLowerCase().includes('série d');
  const hasCopaPrelimTies = modelKind === 'copa_brasil' && allTies.some((t) => t.round <= 4);
  const hasCopaMainTies = modelKind === 'copa_brasil' && allTies.some((t) => t.round >= 5);

  const renderBracketBody = () => (
    <div
      className="relative rounded-sm border p-3 sm:p-5 text-white shadow-2xl overflow-x-auto"
      style={theme.containerStyle}
    >
      {/* Subtle geometric UEFA star backdrop (pure geometry, zero ghost text) */}
      {theme.showStarGeometry && (
        <svg
          viewBox="0 0 200 200"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] opacity-[0.07]"
          aria-hidden="true"
        >
          <polygon
            points="100,10 123,72 190,72 136,112 156,176 100,138 44,176 64,112 10,72 77,72"
            fill="currentColor"
            className="text-sky-200"
          />
        </svg>
      )}

      {/* Subtle architectural gold ribs (Libertadores / Mundial) */}
      {theme.showGoldRibs && (
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent, transparent 48px, rgba(212,175,55,0.45) 48px, rgba(212,175,55,0.45) 50px)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Top Broadcast Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-white/15">
        <div className="flex items-center gap-2.5 min-w-0">
          <TrophyArt competitionName={competitionTitle} size={34} />
          <div className="min-w-0">
            {subtitle && (
              <p className={`text-[10px] font-extrabold uppercase tracking-[0.2em] ${theme.subHeaderTextClass}`}>
                {subtitle}
              </p>
            )}
            <h4 className={`font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide truncate ${theme.headerTextClass}`}>
              {competitionTitle}
            </h4>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {modelKind === 'copa_brasil' && (hasCopaPrelimTies || hasCopaMainTies) && (
            <div className="flex items-center gap-1 bg-black/35 p-0.5 rounded-sm border border-white/15">
              <button
                type="button"
                onClick={() => setCopaViewMode('prelim')}
                className={`px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider rounded-sm cursor-pointer transition-colors ${
                  showCopaPrelim
                    ? 'bg-[#FACC15] text-[#071A45]'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                Preliminares (3ª–5ª)
              </button>
              <button
                type="button"
                onClick={() => setCopaViewMode('knockout')}
                className={`px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider rounded-sm cursor-pointer transition-colors ${
                  !showCopaPrelim
                    ? 'bg-[#FACC15] text-[#071A45]'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                Mata-Mata (16-avos → Final)
              </button>
            </div>
          )}

          {isSerieD && allTies.some((t) => t.round >= 3) && (
            <div className="flex items-center gap-1 bg-black/35 p-0.5 rounded-sm border border-white/15">
              <button
                type="button"
                onClick={() => setSerieDViewMode('early')}
                className={`px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider rounded-sm cursor-pointer ${
                  serieDViewMode === 'early'
                    ? 'bg-[#FACC15] text-[#071A45]'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                64/32-avos
              </button>
              <button
                type="button"
                onClick={() => setSerieDViewMode('main')}
                className={`px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider rounded-sm cursor-pointer ${
                  serieDViewMode !== 'early'
                    ? 'bg-[#FACC15] text-[#071A45]'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                Oitavas → Final
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-sm bg-black/40 border border-white/20 text-slate-100 hover:bg-white/10 cursor-pointer"
            title={isFullscreen ? 'Reduzir chaveamento' : 'Expandir chaveamento em tela cheia'}
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {isFullscreen ? 'Reduzir' : 'Expandir'}
          </button>
        </div>
      </div>

      {/* BODY */}
      <div className="relative z-10 overflow-x-auto pb-1">
        {modelKind === 'pre_libertadores' ? (
          <PreLibertadoresBracketView
            tiesByRound={tiesByRound}
            clubsMap={clubsMap}
            currentClubId={currentClubId}
            preLibertadoresF2Seeds={preLibertadoresF2Seeds}
            competitionTitle={competitionTitle}
            theme={theme}
            onSelectTie={setSelectedTie}
            selectedTieKey={selectedTie?.key || null}
          />
        ) : showCopaPrelim ? (
          <CopaDoBrasilPrelimView
            tiesByRound={tiesByRound}
            clubsMap={clubsMap}
            currentClubId={currentClubId}
            copaBrasilEntrants={copaBrasilEntrants}
            allClubs={allClubs}
            competitionTitle={competitionTitle}
            theme={theme}
            onSelectTie={setSelectedTie}
          />
        ) : symmetricalLayout?.isSingleFinalOnly && finalTie ? (
          /* Single Final Duel Showcase (Recopa, Supercopa, UEFA Super Cup, Série C Final) */
          <div className="py-6 flex flex-col items-center justify-center gap-4">
            <span className={`text-[11px] font-extrabold uppercase tracking-[0.22em] ${theme.subHeaderTextClass}`}>
              Final Única
            </span>
            <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
              {[
                { id: finalTie.clubAId, goals: finalTie.goalsA },
                { id: finalTie.clubBId, goals: finalTie.goalsB },
              ].map((side, idx) => {
                const cl = clubsMap.get(side.id);
                const isWinner = finalTie.winnerId === side.id;
                const isUser = currentClubId === side.id;
                return (
                  <React.Fragment key={side.id}>
                    {idx === 1 && (
                      <div className="flex flex-col items-center gap-2">
                        <TrophyArt competitionName={competitionTitle} size={74} />
                        {finalTie.played ? (
                          <span className="font-mono text-2xl font-black tracking-wider text-white tabular-nums">
                            {finalTie.goalsA ?? 0} × {finalTie.goalsB ?? 0}
                          </span>
                        ) : (
                          <span className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                            {formatDateBR(finalTie.date)}
                          </span>
                        )}
                        {finalTie.penaltyText && (
                          <span className="text-[10px] font-bold text-amber-300">
                            Pênaltis: {finalTie.penaltyText}
                          </span>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedTie(finalTie)}
                      className="flex flex-col items-center gap-2 cursor-pointer group"
                    >
                      <div
                        className="h-20 w-20 rounded-full border-2 flex items-center justify-center transition-transform group-hover:scale-105"
                        style={{
                          borderColor: isWinner ? theme.accentColor : theme.ringBorderColor,
                          backgroundColor: theme.nodeBg,
                          boxShadow: isWinner
                            ? `0 0 22px color-mix(in srgb, ${theme.accentColor} 45%, transparent)`
                            : undefined,
                        }}
                      >
                        {cl && (
                          <ClubBadge
                            crest={cl.crest}
                            shortName={cl.shortName}
                            clubId={cl.id}
                            size={56}
                          />
                        )}
                      </div>
                      <span
                        className={`font-display text-base font-extrabold uppercase tracking-wide ${
                          isUser ? 'text-emerald-300' : isWinner ? 'text-amber-300' : 'text-white'
                        }`}
                      >
                        {cl?.name || side.id}
                      </span>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
            {championClub && (
              <div className="text-center pt-1">
                <span className={`text-[10px] font-extrabold uppercase tracking-[0.2em] ${theme.subHeaderTextClass}`}>
                  Campeão · {championClub.name}
                </span>
              </div>
            )}
          </div>
        ) : symmetricalLayout ? (
          <>
            {(() => {
              const cols = symmetricalLayout.columns;
              const maxSlots = cols.reduce((m, c) => Math.max(m, c.slotCount), 2);
              const bodyHeightPx = Math.max(220, maxSlots * 48);
              const minWidthPx = Math.max(700, cols.length * 2 * 155 + 210);

              return (
                <div
                  className="mx-auto flex items-stretch justify-center"
                  style={{ minWidth: minWidthPx }}
                >
                  {/* LEFT SIDE COLUMNS (Outermost -> Semifinal) */}
                  {cols.map((col, idx) => (
                    <React.Fragment key={`L_${idx}`}>
                      <div className="w-[144px] sm:w-[156px] shrink-0 flex flex-col">
                        <div
                          className={`text-center text-[10px] font-extrabold uppercase tracking-[0.16em] mb-2 ${theme.subHeaderTextClass}`}
                        >
                          {col.label}
                        </div>
                        <div
                          className="flex-1 flex flex-col justify-around"
                          style={{ minHeight: bodyHeightPx }}
                        >
                          {col.slotsLeft.map((slot, sIdx) => (
                            <ClubSlotNode
                              key={`ls_${idx}_${sIdx}`}
                              slot={slot}
                              side="left"
                              theme={theme}
                              clubsMap={clubsMap}
                              currentClubId={currentClubId}
                              compact={maxSlots >= 12}
                              onSelectTie={setSelectedTie}
                              selectedTieKey={selectedTie?.key || null}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-col">
                        <div className="h-[22px]" />
                        <div className="flex-1 flex" style={{ minHeight: bodyHeightPx }}>
                          <BracketConnectorColumn
                            pairCount={
                              idx === cols.length - 1
                                ? 0
                                : Math.max(1, col.slotCount / 2)
                            }
                            direction="ltr"
                            mode={idx === cols.length - 1 ? 'bridge' : col.connectorMode}
                            lineColor={theme.lineColor}
                          />
                        </div>
                      </div>
                    </React.Fragment>
                  ))}

                  {/* CENTER FINAL & TROPHY */}
                  <div className="w-[196px] sm:w-[216px] shrink-0 flex flex-col items-center justify-center px-1">
                    <div
                      className={`text-center text-[11px] font-extrabold uppercase tracking-[0.22em] mb-2 ${theme.subHeaderTextClass}`}
                    >
                      Final
                    </div>
                    <div
                      className="flex-1 w-full flex flex-col items-center justify-center gap-2.5"
                      style={{ minHeight: bodyHeightPx }}
                    >
                      {/* Trophy Showcase */}
                      <div className="relative flex flex-col items-center">
                        <TrophyArt competitionName={competitionTitle} size={86} />
                      </div>

                      {/* Two Finalist Nodes flanking (X) or VS */}
                      <div className="w-full flex items-center justify-between gap-1.5 px-1">
                        {/* Left Finalist */}
                        <button
                          type="button"
                          onClick={() => finalTie && setSelectedTie(finalTie)}
                          disabled={!finalTie}
                          className="flex-1 flex flex-col items-center gap-1 cursor-pointer disabled:cursor-default group"
                        >
                          <div
                            className={`h-11 w-11 flex items-center justify-center border-2 transition-transform group-hover:scale-105 ${
                              theme.nodeShape === 'square' ? 'rounded-sm' : 'rounded-full'
                            }`}
                            style={{
                              borderColor:
                                finalTie?.winnerId && finalTie.winnerId === leftFinalistId
                                  ? theme.accentColor
                                  : theme.ringBorderColor,
                              backgroundColor: theme.nodeBg,
                            }}
                          >
                            {leftFinalistClub ? (
                              <ClubBadge
                                crest={leftFinalistClub.crest}
                                shortName={leftFinalistClub.shortName}
                                clubId={leftFinalistClub.id}
                                size={30}
                              />
                            ) : (
                              <span className="text-[10px] font-bold opacity-50">?</span>
                            )}
                          </div>
                          <span className="text-[10px] font-bold text-white truncate max-w-[68px]">
                            {leftFinalistClub?.shortName || 'Finalista'}
                          </span>
                        </button>

                        {/* Center X / Score */}
                        <div className="flex flex-col items-center shrink-0">
                          {finalTie?.played ? (
                            <span className="font-mono text-sm font-black text-amber-300 tabular-nums px-1.5 py-0.5 rounded-sm bg-black/50 border border-amber-400/40">
                              {finalTie.goalsA ?? 0}-{finalTie.goalsB ?? 0}
                            </span>
                          ) : theme.showXBadge ? (
                            <div
                              className="h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-black text-[#080705]"
                              style={{ backgroundColor: theme.accentColor }}
                            >
                              ×
                            </div>
                          ) : (
                            <span className="text-xs font-black opacity-75">×</span>
                          )}
                          {finalTie?.penaltyText && (
                            <span className="text-[9px] font-bold text-amber-300 mt-0.5">
                              ({finalTie.penaltyText})
                            </span>
                          )}
                        </div>

                        {/* Right Finalist */}
                        <button
                          type="button"
                          onClick={() => finalTie && setSelectedTie(finalTie)}
                          disabled={!finalTie}
                          className="flex-1 flex flex-col items-center gap-1 cursor-pointer disabled:cursor-default group"
                        >
                          <div
                            className={`h-11 w-11 flex items-center justify-center border-2 transition-transform group-hover:scale-105 ${
                              theme.nodeShape === 'square' ? 'rounded-sm' : 'rounded-full'
                            }`}
                            style={{
                              borderColor:
                                finalTie?.winnerId && finalTie.winnerId === rightFinalistId
                                  ? theme.accentColor
                                  : theme.ringBorderColor,
                              backgroundColor: theme.nodeBg,
                            }}
                          >
                            {rightFinalistClub ? (
                              <ClubBadge
                                crest={rightFinalistClub.crest}
                                shortName={rightFinalistClub.shortName}
                                clubId={rightFinalistClub.id}
                                size={30}
                              />
                            ) : (
                              <span className="text-[10px] font-bold opacity-50">?</span>
                            )}
                          </div>
                          <span className="text-[10px] font-bold text-white truncate max-w-[68px]">
                            {rightFinalistClub?.shortName || 'Finalista'}
                          </span>
                        </button>
                      </div>

                      {championClub ? (
                        <div className="text-center px-2 py-1 rounded-sm bg-black/45 border border-amber-400/50">
                          <span className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-amber-300 block">
                            Campeão
                          </span>
                          <span className="font-display text-sm font-extrabold text-white">
                            {championClub.name}
                          </span>
                        </div>
                      ) : finalTie ? (
                        <span className="text-[10px] font-semibold text-slate-300">
                          {formatDateBR(finalTie.date)}
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-300/75">
                          Aguardando finalistas
                        </span>
                      )}
                    </div>
                  </div>

                  {/* RIGHT SIDE COLUMNS (Semifinal -> Outermost) */}
                  {[...cols].reverse().map((col, revIdx) => {
                    const origIdx = cols.length - 1 - revIdx;
                    return (
                      <React.Fragment key={`R_${origIdx}`}>
                        <div className="flex flex-col">
                          <div className="h-[22px]" />
                          <div className="flex-1 flex" style={{ minHeight: bodyHeightPx }}>
                            <BracketConnectorColumn
                              pairCount={
                                origIdx === cols.length - 1
                                  ? 0
                                  : Math.max(1, col.slotCount / 2)
                              }
                              direction="rtl"
                              mode={origIdx === cols.length - 1 ? 'bridge' : col.connectorMode}
                              lineColor={theme.lineColor}
                            />
                          </div>
                        </div>
                        <div className="w-[144px] sm:w-[156px] shrink-0 flex flex-col">
                          <div
                            className={`text-center text-[10px] font-extrabold uppercase tracking-[0.16em] mb-2 ${theme.subHeaderTextClass}`}
                          >
                            {col.label}
                          </div>
                          <div
                            className="flex-1 flex flex-col justify-around"
                            style={{ minHeight: bodyHeightPx }}
                          >
                            {col.slotsRight.map((slot, sIdx) => (
                              <ClubSlotNode
                                key={`rs_${origIdx}_${sIdx}`}
                                slot={slot}
                                side="right"
                                theme={theme}
                                clubsMap={clubsMap}
                                currentClubId={currentClubId}
                                compact={maxSlots >= 12}
                                onSelectTie={setSelectedTie}
                                selectedTieKey={selectedTie?.key || null}
                              />
                            ))}
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
              );
            })()}

            {/* Série D Playoffs de Acesso (5ª e 6ª vaga) */}
            {symmetricalLayout.playoffAccessTies.length > 0 && (
              <div className="mt-4 pt-3 border-t border-white/15">
                <p className={`text-[10px] font-extrabold uppercase tracking-[0.18em] mb-2 text-center ${theme.subHeaderTextClass}`}>
                  Playoff de Acesso à Série C (5ª e 6ª vagas)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-2xl mx-auto">
                  {symmetricalLayout.playoffAccessTies.map((t) => {
                    const cA = clubsMap.get(t.clubAId);
                    const cB = clubsMap.get(t.clubBId);
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setSelectedTie(t)}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-sm bg-black/35 border border-white/20 hover:border-amber-300 text-xs cursor-pointer"
                      >
                        <span className={`flex items-center gap-1.5 font-semibold ${t.winnerId === t.clubAId ? 'text-amber-300 font-extrabold' : 'text-white'}`}>
                          {cA && <ClubBadge crest={cA.crest} shortName={cA.shortName} clubId={cA.id} size={16} />}
                          {cA?.shortName || t.clubAId}
                        </span>
                        <span className="font-mono font-bold tabular-nums text-amber-200">
                          {t.goalsA ?? '-'} × {t.goalsB ?? '-'}
                        </span>
                        <span className={`flex items-center gap-1.5 font-semibold ${t.winnerId === t.clubBId ? 'text-amber-300 font-extrabold' : 'text-white'}`}>
                          {cB?.shortName || t.clubBId}
                          {cB && <ClubBadge crest={cB.crest} shortName={cB.shortName} clubId={cB.id} size={16} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="py-6 text-center text-xs text-slate-300">
            Confrontos eliminatórios em preparação.
          </p>
        )}
      </div>

      {/* Selected Tie Detail Strip */}
      {selectedTie && (
        <div className="relative z-10 mt-3 pt-2.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-bold uppercase tracking-wider text-[10px] ${theme.subHeaderTextClass}`}>
              {selectedTie.roundLabel}
            </span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span className="font-bold text-white">
              {clubsMap.get(selectedTie.clubAId)?.name || selectedTie.clubAId}
            </span>
            <span className="font-mono font-extrabold text-amber-300 tabular-nums">
              {selectedTie.goalsA !== null ? `${selectedTie.goalsA} × ${selectedTie.goalsB}` : '×'}
            </span>
            <span className="font-bold text-white">
              {clubsMap.get(selectedTie.clubBId)?.name || selectedTie.clubBId}
            </span>
            {selectedTie.legsCount === 2 && (selectedTie.leg1Text || selectedTie.leg2Text) && (
              <>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                  Ida: {selectedTie.leg1Text || '-'} / Volta: {selectedTie.leg2Text || '-'}
                </span>
              </>
            )}
            {selectedTie.penaltyText && (
              <>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className="font-mono text-[11px] text-amber-300">
                  Pênaltis: {selectedTie.penaltyText}
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSelectedTie(null)}
            className="text-slate-300 hover:text-white inline-flex items-center gap-1 text-[11px] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" /> Fechar detalhe
          </button>
        </div>
      )}
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm p-3 sm:p-6 overflow-auto flex items-start justify-center">
        <div className="w-full max-w-[1400px] my-auto">{renderBracketBody()}</div>
      </div>
    );
  }

  return renderBracketBody();
};
