import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  CalendarDays,
  ChevronRight,
  Coins,
  Crosshair,
  Crown,
  Dumbbell,
  FastForward,
  Gavel,
  Landmark,
  LayoutGrid,
  Link2,
  MapPin,
  MessageSquare,
  Mic,
  Play,
  RotateCcw,
  Shield,
  StepForward,
  TrendingDown,
  TrendingUp,
  Trophy,
  Upload,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  CareerSave,
  CareerSection,
  Club,
  Country,
  Division,
  MatchFixture,
  Player,
  PositionCode,
} from '../types/game';
import { formatCurrency, formatDateBR } from '../utils/formatters';
import { getClubTheme } from '../utils/clubTheme';
import {
  calculateClubWeeklyExpenses,
  getClubTrainingSchedule,
  getDayOfWeekUTC,
  getPlayerAvailabilityStatus,
  hasSponsorForSeason,
  resolveTrainingPlanForDate,
  TRAINING_DAY_PLAN_LABELS,
} from '../utils/financeAndTraining';
import { ClubBadge } from './ClubBadge';
import { KitPreview } from './KitPreview';
import { PlayerStarBadge } from './PlayerStarBadge';
import { sortStandingsRows } from '../engine/seasonEngine';
import { computeMatchdayFinancials } from '../engine/matchSimulator';
import { soundEngine } from '../utils/soundEngine';

interface BrasfootHomeScreenProps {
  save: CareerSave;
  currentClub: Club;
  currentCountry?: Country;
  currentDivision?: Division | null;
  clubSquad: Player[];
  nextMatch: MatchFixture | null;
  clubsMap: Map<string, Club>;
  showCrestEditor: boolean;
  crestUrlDraft: string;
  onSetCrestUrlDraft: (val: string) => void;
  onToggleCrestEditor: () => void;
  onTriggerCrestUpload: () => void;
  onSaveClubCrestUrl: () => void;
  onRestoreOfficialCrest: () => void;
  onPlayNextMatch: () => void;
  playButtonLabel?: string;
  onAdvanceOneDay?: () => void;
  onNavigateSection: (sec: CareerSection) => void;
  onInspectPlayerInSquad: (playerId: string) => void;
  onToggleTransferList: (playerId: string) => void;
  onConvinceTransferStay?: (playerId: string) => void;
  onRetirePlayer?: (playerId: string) => void;
  onOpenScoutModal: () => void;
  onQuickSellOrAuctionPlayer: (playerId: string) => void;
  onOpenStadiumModal: () => void;
  onOpenTrainingModal?: () => void;
  onOpenFinancesHub?: (tab?: 'stadium' | 'sponsors' | 'bank') => void;
  onOpenSponsorModal?: () => void;
  onOpenInterview: () => void;
  onOpenFullTable?: (compId: string) => void;
  onOpenClubHistory?: () => void;
  onUpdateSave: (next: CareerSave, immediate?: boolean) => void;
  onFlashSaved: (msg: string) => void;
}

const WEEKDAY_SHORT = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const WEEKDAY_FULL = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

function addIsoDays(isoDate: string, delta: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + delta));
  return d.toISOString().slice(0, 10);
}

function getMatchKickoffTime(fx: MatchFixture): string {
  const dow = getDayOfWeekUTC(fx.date);
  if (fx.competitionKind === 'cup') {
    return '21:30';
  }
  if (dow === 0) return '16:00';
  if (dow === 6) return '18:30';
  if (dow === 3 || dow === 4) return '20:00';
  return '19:00';
}

function getBrasfootPosCode(pos: PositionCode): 'G' | 'L' | 'Z' | 'M' | 'A' {
  if (pos === 'GOL') return 'G';
  if (pos === 'LD' || pos === 'LE') return 'L';
  if (pos === 'ZAG') return 'Z';
  if (pos === 'VOL' || pos === 'MC' || pos === 'MEI') return 'M';
  return 'A';
}

function getPosSortOrder(pos: PositionCode): number {
  const code = getBrasfootPosCode(pos);
  switch (code) {
    case 'G':
      return 0;
    case 'L':
      return 1;
    case 'Z':
      return 2;
    case 'M':
      return 3;
    case 'A':
      return 4;
  }
}

function getPositionRowStyle(pos: PositionCode, isSelected: boolean): string {
  const code = getBrasfootPosCode(pos);
  const ring = isSelected ? 'ring-2 ring-inset ring-white brightness-110' : 'hover:brightness-105';
  switch (code) {
    case 'G':
      return `bg-[#3C6B1E] text-white ${ring}`;
    case 'L':
      return `bg-[#ABA522] text-[#0F172A] ${ring}`;
    case 'Z':
      return `bg-[#1565C0] text-white ${ring}`;
    case 'M':
      return `bg-[#0F7B38] text-white ${ring}`;
    case 'A':
      return `bg-[#C92A2A] text-white ${ring}`;
  }
}

function getPosFullName(pos: PositionCode): string {
  switch (pos) {
    case 'GOL':
      return 'Goleiro';
    case 'LD':
      return 'Lateral Direito';
    case 'LE':
      return 'Lateral Esquerdo';
    case 'ZAG':
      return 'Zagueiro';
    case 'VOL':
      return 'Volante';
    case 'MC':
      return 'Meio-Campo';
    case 'MEI':
      return 'Meia Armador';
    case 'PD':
      return 'Ponta Direita';
    case 'PE':
      return 'Ponta Esquerda';
    case 'ATA':
      return 'Atacante';
  }
}

function getCompactCurrency(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    const b = abs / 1_000_000_000;
    return `${sign}${b.toFixed(2).replace('.', ',')}B`;
  }
  if (abs >= 1_000_000) {
    const m = abs / 1_000_000;
    return `${sign}${Number.isInteger(m) ? m : m.toFixed(1).replace('.', ',')}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)} mil`;
  }
  return `${amount}`;
}

function getFootShort(foot: Player['preferredFoot']): string {
  if (foot === 'Esquerdo') return 'E';
  if (foot === 'Ambidestro') return 'A';
  return 'D';
}

function getPlayerCharacteristics(p: Player): string {
  const t = p.attributes.technical;
  const ph = p.attributes.physical;
  const m = p.attributes.mental;

  if (p.primaryPosition === 'GOL') {
    const pairs: [string, number][] = [
      ['Ref', t.goalkeeping],
      ['Col', m.positioning],
      ['DPe', m.composure],
      ['SGo', ph.pace],
    ];
    return pairs
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map((x) => x[0])
      .join('/');
  }

  const pairs: [string, number][] = [
    ['Pas', t.passing],
    ['Fin', t.finishing],
    ['Dri', t.dribbling],
    ['Mar', t.marking],
    ['Cru', t.crossing],
    ['Vel', ph.pace],
    ['Res', ph.stamina],
    ['For', ph.strength],
    ['Arm', m.vision],
    ['Col', m.positioning],
  ];
  return pairs
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map((x) => x[0])
    .join('/');
}

function getSector(pos: PositionCode): 'GOL' | 'DEF' | 'MEI' | 'ATA' {
  if (pos === 'GOL') return 'GOL';
  if (pos === 'ZAG' || pos === 'LD' || pos === 'LE') return 'DEF';
  if (pos === 'VOL' || pos === 'MC' || pos === 'MEI') return 'MEI';
  return 'ATA';
}

export const BrasfootHomeScreen: React.FC<BrasfootHomeScreenProps> = ({
  save,
  currentClub,
  currentCountry,
  currentDivision,
  clubSquad,
  nextMatch,
  clubsMap,
  showCrestEditor,
  crestUrlDraft,
  onSetCrestUrlDraft,
  onToggleCrestEditor,
  onTriggerCrestUpload,
  onSaveClubCrestUrl,
  onRestoreOfficialCrest,
  onPlayNextMatch,
  playButtonLabel,
  onAdvanceOneDay,
  onNavigateSection,
  onInspectPlayerInSquad,
  onToggleTransferList,
  onConvinceTransferStay,
  onRetirePlayer,
  onOpenScoutModal,
  onQuickSellOrAuctionPlayer,
  onOpenStadiumModal,
  onOpenTrainingModal,
  onOpenFinancesHub,
  onOpenSponsorModal,
  onOpenInterview,
  onOpenFullTable,
  onOpenClubHistory,
  onUpdateSave,
  onFlashSaved,
}) => {
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    clubSquad[0]?.id || ''
  );
  const [showNewsDrawer, setShowNewsDrawer] = useState(false);
  const [confirmRetireId, setConfirmRetireId] = useState<string | null>(null);

  const unreadNewsCount = useMemo(
    () => save.news.filter((n) => n.read === false).length,
    [save.news]
  );

  const selectedKit = save.selectedKit || 'home';
  const theme = useMemo(() => getClubTheme(currentClub), [currentClub]);

  const starterIdSet = useMemo(
    () => new Set(save.tactics.starters.map((s) => s.playerId)),
    [save.tactics.starters]
  );

  const sortedSquad = useMemo(() => {
    return [...clubSquad].sort((a, b) => {
      const posDiff = getPosSortOrder(a.primaryPosition) - getPosSortOrder(b.primaryPosition);
      if (posDiff !== 0) return posDiff;
      const aStarter = starterIdSet.has(a.id) ? 0 : 1;
      const bStarter = starterIdSet.has(b.id) ? 0 : 1;
      if (aStarter !== bStarter) return aStarter - bStarter;
      return b.overall - a.overall;
    });
  }, [clubSquad, starterIdSet]);

  const selectedPlayer = useMemo(() => {
    return (
      sortedSquad.find((p) => p.id === selectedPlayerId) ||
      sortedSquad[0] ||
      null
    );
  }, [sortedSquad, selectedPlayerId]);

  const nextIsHome = nextMatch ? nextMatch.homeClubId === currentClub.id : true;
  const nextOpponent = nextMatch
    ? clubsMap.get(nextIsHome ? nextMatch.awayClubId : nextMatch.homeClubId) || null
    : null;

  const fanConfidence = useMemo(() => {
    const base = currentClub.boardConfidence;
    const wins = save.coach.careerStats.wins;
    const losses = save.coach.careerStats.losses;
    const delta = (wins - losses) * 2;
    return Math.max(25, Math.min(99, base - 5 + delta));
  }, [currentClub.boardConfidence, save.coach.careerStats.wins, save.coach.careerStats.losses]);

  const playerStatsMap = save.seasonState?.playerStats || {};
  const transferListedSet = useMemo(
    () => new Set(save.seasonState?.transferListedIds || []),
    [save.seasonState?.transferListedIds]
  );

  const weeklyFinance = useMemo(() => {
    const squadWages = clubSquad.reduce((sum, p) => sum + (p.weeklySalary || 0), 0);
    return calculateClubWeeklyExpenses({
      club: currentClub,
      squadWages,
      staff: save.staff,
      loans: save.seasonState?.bankLoans || [],
      activeSponsor: save.seasonState?.activeSponsors?.[currentClub.id],
    });
  }, [clubSquad, currentClub, save.staff, save.seasonState?.bankLoans, save.seasonState?.activeSponsors]);

  const estimatedMatchdayRevenue = useMemo(() => {
    const est = computeMatchdayFinancials({
      fixture: {
        competitionId: currentClub.divisionId,
        competitionKind: 'league',
        round: 1,
        roundLabel: 'Rodada',
      },
      homeClub: currentClub,
      awayClub: { id: 'avg_opp', reputation: Math.max(60, currentClub.reputation - 4) },
    });
    return est.ticketRevenue + est.homeMatchBonus;
  }, [currentClub]);

  const weeklyCalendarDays = useMemo(() => {
    const schedule = getClubTrainingSchedule(save.seasonState, currentClub.id);
    const allFixtures = save.seasonState?.fixtures || [];
    const clubFixturesByDate = new Map<string, MatchFixture>();
    for (let i = 0; i < allFixtures.length; i++) {
      const f = allFixtures[i];
      if (f.homeClubId === currentClub.id || f.awayClubId === currentClub.id) {
        clubFixturesByDate.set(f.date, f);
      }
    }

    const days: {
      isoDate: string;
      dayNum: string;
      weekdayShort: string;
      isToday: boolean;
      match: MatchFixture | null;
      opponent: Club | null;
      planLabel: string;
      isRest: boolean;
    }[] = [];

    for (let offset = -1; offset <= 5; offset++) {
      const isoDate = addIsoDays(save.currentDate, offset);
      const prevDate = addIsoDays(isoDate, -1);
      const match = clubFixturesByDate.get(isoDate) || null;
      const hadMatchYesterday = clubFixturesByDate.has(prevDate);
      const plan = resolveTrainingPlanForDate(schedule, isoDate, Boolean(match), hadMatchYesterday);
      const oppId = match
        ? match.homeClubId === currentClub.id
          ? match.awayClubId
          : match.homeClubId
        : null;
      const opponent = oppId ? clubsMap.get(oppId) || null : null;
      const dow = getDayOfWeekUTC(isoDate);
      days.push({
        isoDate,
        dayNum: isoDate.slice(8, 10),
        weekdayShort: WEEKDAY_SHORT[dow] || 'DIA',
        isToday: offset === 0,
        match,
        opponent,
        planLabel:
          plan === 'jogo'
            ? opponent
              ? `vs ${opponent.shortName}`
              : 'Dia de Jogo'
            : TRAINING_DAY_PLAN_LABELS[plan],
        isRest: plan === 'folga',
      });
    }
    return days;
  }, [save.currentDate, save.seasonState, currentClub.id, clubsMap]);

  const miniStandings = useMemo(() => {
    const raw = save.seasonState?.standings?.[currentClub.divisionId] || [];
    if (raw.length === 0) return [];
    const filtered =
      currentClub.divisionId === 'bra_d' && currentClub.groupName
        ? raw.filter((r) => clubsMap.get(r.clubId)?.groupName === currentClub.groupName)
        : raw;
    const sorted = sortStandingsRows(filtered.length > 0 ? filtered : raw, clubsMap);
    const items = sorted.slice(0, 4).map((row, idx) => ({ row, pos: idx + 1, separated: false }));
    const userIdx = sorted.findIndex((r) => r.clubId === currentClub.id);
    if (userIdx >= 4) {
      items.push({ row: sorted[userIdx], pos: userIdx + 1, separated: userIdx > 4 });
    }
    return items;
  }, [save.seasonState?.standings, currentClub.divisionId, currentClub.groupName, currentClub.id, clubsMap]);

  const handleToggleStarter = (player: Player) => {
    const starters = [...save.tactics.starters];
    const benchIds = [...save.tactics.benchIds];
    const existingIdx = starters.findIndex((s) => s.playerId === player.id);

    if (existingIdx >= 0) {
      const sector = getSector(player.primaryPosition);
      const candidates = sortedSquad.filter(
        (c) =>
          c.id !== player.id &&
          !starterIdSet.has(c.id) &&
          !getPlayerAvailabilityStatus(c, nextMatch?.competitionId).unavailable
      );
      const replacement =
        candidates.find((c) => getSector(c.primaryPosition) === sector) || candidates[0];
      if (!replacement) {
        onFlashSaved('Não há outro jogador disponível no banco para substituir.');
        return;
      }
      starters[existingIdx] = {
        ...starters[existingIdx],
        playerId: replacement.id,
      };
      const nextBench = [
        player.id,
        ...benchIds.filter((id) => id !== replacement.id && id !== player.id),
      ].slice(0, 7);
      onUpdateSave({
        ...save,
        tactics: {
          ...save.tactics,
          starters,
          benchIds: nextBench,
        },
      });
      onFlashSaved(`${replacement.name} entrou nos 11 titulares.`);
      return;
    }

    const availStatus = getPlayerAvailabilityStatus(player, nextMatch?.competitionId);
    if (availStatus.unavailable) {
      onFlashSaved(`${player.name} está indisponível: ${availStatus.description}.`);
      return;
    }

    const sector = getSector(player.primaryPosition);
    const matchingSlots = starters
      .map((s, idx) => ({
        idx,
        pl: sortedSquad.find((p) => p.id === s.playerId),
      }))
      .filter((item) => item.pl && getSector(item.pl.primaryPosition) === sector);

    const pool =
      matchingSlots.length > 0
        ? matchingSlots
        : starters.map((s, idx) => ({
            idx,
            pl: sortedSquad.find((p) => p.id === s.playerId),
          }));

    const sortedPool = [...pool].sort(
      (a, b) => (a.pl?.overall || 0) - (b.pl?.overall || 0)
    );
    const target = sortedPool[0];
    if (!target) return;

    const replacedId = starters[target.idx].playerId;
    starters[target.idx] = {
      ...starters[target.idx],
      playerId: player.id,
    };
    const nextBench = [
      replacedId,
      ...benchIds.filter((id) => id !== player.id && id !== replacedId),
    ].slice(0, 7);

    onUpdateSave({
      ...save,
      tactics: {
        ...save.tactics,
        starters,
        benchIds: nextBench,
      },
    });
    onFlashSaved(`${player.name} escalado como titular!`);
  };

  const handleSetCaptain = (player: Player) => {
    onUpdateSave({
      ...save,
      tactics: {
        ...save.tactics,
        captainId: player.id,
      },
    });
    onFlashSaved(`${player.name} definido como capitão.`);
  };

  const handleSelectKit = (kitKey: 'home' | 'away' | 'third') => {
    const label = kitKey === 'home' ? '1º Uniforme' : kitKey === 'away' ? '2º Uniforme' : '3º Uniforme';
    onUpdateSave({
      ...save,
      selectedKit: kitKey,
    });
    onFlashSaved(`${label} selecionado para o jogo!`);
  };

  const handleChangeShirtNumber = (player: Player, rawNum: number) => {
    const num = Math.max(1, Math.min(99, Math.floor(rawNum || 1)));
    const prevNum = player.shirtNumber ?? 99;
    if (num === prevNum) return;

    const conflicting = clubSquad.find((p) => p.id !== player.id && p.shirtNumber === num);
    const nextPlayers = save.players.map((p) => {
      if (p.id === player.id) return { ...p, shirtNumber: num };
      if (conflicting && p.id === conflicting.id) return { ...p, shirtNumber: prevNum };
      return p;
    });

    onUpdateSave({
      ...save,
      players: nextPlayers,
    });
    onFlashSaved(
      conflicting
        ? `Camisa #${num} atribuída a ${player.name} (trocada com ${conflicting.name} → #${prevNum}).`
        : `${player.name} agora veste a camisa #${num}.`
    );
  };

  const handleToggleNewsDrawer = () => {
    const opening = !showNewsDrawer;
    setShowNewsDrawer(opening);
    if (opening && unreadNewsCount > 0) {
      onUpdateSave({
        ...save,
        news: save.news.map((n) => (n.read === false ? { ...n, read: true } : n)),
      });
    }
  };

  const selectedStats = selectedPlayer ? playerStatsMap[selectedPlayer.id] : undefined;
  const selectedMatchRating =
    selectedPlayer && selectedStats && selectedStats.matches > 0
      ? (
          6.4 +
          Math.min(
            2.2,
            (selectedStats.goals * 0.45 + selectedStats.assists * 0.3) / selectedStats.matches +
              (selectedPlayer.morale - 65) / 80
          )
        )
          .toFixed(2)
          .replace('.', ',')
      : '--';

  const clubPrimary = theme.uiPrimary || currentClub.crest.primaryColor || '#10b981';
  const clubSecondary = theme.uiSecondary || currentClub.crest.secondaryColor || '#1e293b';
  const todayWeekday = WEEKDAY_FULL[getDayOfWeekUTC(save.currentDate)] || 'Dia de Trabalho';
  const missingSponsor = !hasSponsorForSeason(save.seasonState, currentClub.id, save.season);

  return (
    <div className="min-h-[calc(100vh-56px)] club-workspace-bg text-slate-100 p-3 sm:p-5 space-y-4">
      {/* MODALS / DRAWERS AT TOP WHEN OPENED */}
      {showCrestEditor && (
        <section className="rounded-xl border border-slate-700/80 club-card p-4 text-slate-100 space-y-3 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Personalizar Escudo · {currentClub.name}
            </p>
            <button
              type="button"
              onClick={onToggleCrestEditor}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              aria-label="Fechar editor de escudo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onTriggerCrestUpload}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 club-card-header px-3.5 py-2 text-xs font-semibold text-white club-hover-border whitespace-nowrap cursor-pointer"
            >
              <Upload className="h-4 w-4 club-text-accent" />
              Enviar Imagem (PNG/SVG/JPG)
            </button>
            {currentClub.crest.customImageUrl && (
              <button
                type="button"
                onClick={onRestoreOfficialCrest}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 club-card-header px-3.5 py-2 text-xs font-semibold text-amber-300 hover:border-amber-400/50 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Restaurar Escudo Oficial
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <input
              type="url"
              value={crestUrlDraft}
              onChange={(e) => onSetCrestUrlDraft(e.target.value)}
              placeholder="Ou cole a URL oficial do escudo (https://...)"
              className="flex-1 min-w-[240px] rounded-lg border border-slate-700 club-card-header px-3.5 py-2 text-xs text-white placeholder:text-slate-500 club-focus"
            />
            <button
              type="button"
              onClick={onSaveClubCrestUrl}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg club-btn-primary px-4 py-2 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap cursor-pointer"
            >
              <Link2 className="h-3.5 w-3.5" />
              Aplicar URL
            </button>
          </div>
        </section>
      )}

      {showNewsDrawer && (
        <section className="ps2-panel rounded-sm p-4 text-slate-100 space-y-3 shadow-lg">
          <div className="ps2-plate -mx-4 -mt-4 px-4 py-2.5 flex items-center justify-between">
            <p className="text-xs font-extrabold uppercase tracking-wider club-text-accent">
              Central de Notícias do Clube ({save.news.length})
            </p>
            <button
              type="button"
              onClick={() => setShowNewsDrawer(false)}
              className="ps2-tab rounded-sm p-1 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Fechar notícias"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 max-h-56 overflow-y-auto pr-1 pt-1">
            {save.news.slice(0, 9).map((item) => (
              <div key={item.id} className="ps2-panel-dark rounded-sm p-3 text-xs">
                <div className="flex items-center gap-1.5 text-[11px] club-text-accent">
                  <span className="font-semibold">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-400 tabular-nums">{formatDateBR(item.date)}</span>
                </div>
                <p className="font-semibold text-white mt-1">{item.title}</p>
                <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{item.summary}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {save.displacedClubNote && (
        <div className="rounded-sm border club-border-accent club-bg-soft px-4 py-2.5 text-xs text-slate-100">
          {save.displacedClubNote}
        </div>
      )}

      {/* CLUB HERO BAR — CLEAN IDENTITY, KITS, CONFIDENCE & NEWS */}
      <section
        className="ps2-panel rounded-sm p-4 shadow-md"
        style={{
          borderTopWidth: '3px',
          borderTopColor: clubPrimary,
          borderBottomWidth: '2px',
          borderBottomColor: clubSecondary,
        }}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Club Badge + Name + Coach */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <ClubBadge
                crest={currentClub.crest}
                shortName={currentClub.shortName}
                clubId={currentClub.id}
                size={60}
              />
              <button
                type="button"
                onClick={onToggleCrestEditor}
                className="text-[10px] font-semibold text-slate-400 hover:text-white hover:underline cursor-pointer whitespace-nowrap"
              >
                Alterar Escudo
              </button>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white truncate">
                  {currentClub.name}
                </h1>
                <span className="rounded-md border club-border-accent club-card-header px-2 py-0.5 text-[11px] font-semibold club-text-accent whitespace-nowrap">
                  {currentDivision?.name || 'Sem Divisão'}
                  {currentClub.groupName ? ` · ${currentClub.groupName}` : ''}
                </span>
                {onOpenClubHistory && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTabSwitch();
                      onOpenClubHistory();
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                  >
                    <Landmark className="h-3 w-3" />
                    História do Clube
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                Técnico <strong className="text-white">{save.coach.name}</strong> ·{' '}
                <span className="text-slate-400">
                  Temporada {save.season} · {save.tactics.starters.length}/11 titulares ·{' '}
                  {clubSquad.length}/35 elenco
                </span>
              </p>
            </div>
          </div>

          {/* Right Strip: Confidence Bars + Kit Selector + News Button */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            {/* Confidence Meters */}
            <div className="grid grid-cols-2 gap-3 min-w-[230px]">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mb-1">
                  <span>Diretoria</span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    {currentClub.boardConfidence}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${currentClub.boardConfidence}%`,
                      backgroundColor:
                        currentClub.boardConfidence >= 65
                          ? theme.uiAccent
                          : currentClub.boardConfidence >= 40
                            ? '#f59e0b'
                            : '#ef4444',
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mb-1">
                  <span>Torcida</span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    {fanConfidence}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${fanConfidence}%`,
                      backgroundColor:
                        fanConfidence >= 65
                          ? theme.uiAccentSecondary
                          : fanConfidence >= 40
                            ? '#f59e0b'
                            : '#ef4444',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Kit Switcher */}
            <div className="ps2-panel-dark inline-flex items-center gap-1.5 rounded-sm p-1.5">
              {(
                [
                  ['home', '1º', currentClub.kits.home],
                  ['away', '2º', currentClub.kits.away],
                  ['third', '3º', currentClub.kits.third],
                ] as const
              ).map(([kitKey, label, kitObj]) => {
                const active = selectedKit === kitKey;
                return (
                  <button
                    key={kitKey}
                    type="button"
                    onClick={() => handleSelectKit(kitKey)}
                    title={`Escolher ${label} Uniforme para a partida`}
                    className={`rounded-sm p-1 transition-all cursor-pointer ${
                      active
                        ? 'club-ring-active'
                        : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    <KitPreview kit={kitObj} label={active ? `${label} ✓` : label} size={26} />
                  </button>
                );
              })}
            </div>

            {/* News & Interview Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleNewsDrawer}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-sm border px-3 py-2 text-xs font-bold cursor-pointer transition-colors ${
                  unreadNewsCount > 0
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                    : 'ps2-tab text-slate-300 hover:text-white'
                }`}
                title="Abrir Central de Notícias do Clube"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Notícias</span>
                <span className="rounded-sm bg-slate-950/90 px-1.5 py-0.5 font-mono text-[11px] tabular-nums">
                  {unreadNewsCount}
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenInterview}
                className="ps2-tab inline-flex min-h-[42px] items-center gap-1.5 rounded-sm px-3 py-2 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                title="Coletiva de Imprensa"
              >
                <Mic className="h-4 w-4 club-text-accent" />
                <span className="hidden sm:inline">Coletiva</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CORE 3-CARD DASHBOARD: PRÓXIMO JOGO · FINANÇAS · CALENDÁRIO */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 1. PRÓXIMO JOGO */}
        <article className="lg:col-span-5 ps2-panel rounded-sm p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-md">
          <div className="ps2-plate -mx-4 sm:-mx-5 -mt-4 sm:-mt-5 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="h-4 w-4 club-text-accent shrink-0" />
              <h2 className="font-display text-base font-extrabold italic uppercase tracking-wider text-white truncate">
                Próximo Jogo
              </h2>
            </div>
            {nextMatch && (
              <span
                className={`rounded-sm px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider whitespace-nowrap ${
                  nextIsHome
                    ? 'club-bg-soft club-text-accent border club-border-accent'
                    : 'club-card-header club-text-secondary border border-slate-700'
                }`}
              >
                {nextIsHome ? 'Em Casa' : 'Fora de Casa'}
              </span>
            )}
          </div>

          {nextMatch && nextOpponent ? (
            <>
              <div className="ps2-panel-dark flex items-center justify-between gap-3 rounded-sm p-3.5">
                {/* Home / Current Club */}
                <div className="flex flex-col items-center text-center gap-1.5 flex-1 min-w-0">
                  <ClubBadge
                    crest={(nextIsHome ? currentClub : nextOpponent).crest}
                    shortName={(nextIsHome ? currentClub : nextOpponent).shortName}
                    clubId={(nextIsHome ? currentClub : nextOpponent).id}
                    size={52}
                  />
                  <p className="text-xs sm:text-sm font-bold text-white truncate w-full">
                    {(nextIsHome ? currentClub : nextOpponent).name}
                  </p>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Mandante
                  </span>
                </div>

                {/* Match Metadata Center */}
                <div className="flex flex-col items-center text-center px-2 shrink-0">
                  <span className="font-display text-xl font-black italic text-slate-400">VS</span>
                  <span className="mt-1 font-mono text-xs font-bold club-text-accent tabular-nums">
                    {formatDateBR(nextMatch.date)}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-amber-300 tabular-nums">
                    {getMatchKickoffTime(nextMatch)}h
                  </span>
                </div>

                {/* Away Club */}
                <div className="flex flex-col items-center text-center gap-1.5 flex-1 min-w-0">
                  <ClubBadge
                    crest={(nextIsHome ? nextOpponent : currentClub).crest}
                    shortName={(nextIsHome ? nextOpponent : currentClub).shortName}
                    clubId={(nextIsHome ? nextOpponent : currentClub).id}
                    size={52}
                  />
                  <p className="text-xs sm:text-sm font-bold text-white truncate w-full">
                    {(nextIsHome ? nextOpponent : currentClub).name}
                  </p>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Visitante
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 px-1">
                <span className="font-semibold text-white truncate">
                  {nextMatch.competitionName} · {nextMatch.roundLabel}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 truncate">
                  <MapPin className="h-3.5 w-3.5 club-text-accent shrink-0" />
                  {(nextIsHome ? currentClub : nextOpponent).stadiumName || 'Estádio Principal'}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuConfirm();
                    onPlayNextMatch();
                  }}
                  className="ps2-action-primary flex-1 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-sm font-extrabold uppercase tracking-wider active:scale-[0.99] whitespace-nowrap cursor-pointer"
                >
                  {nextMatch.date > save.currentDate ? (
                    <>
                      <FastForward className="h-4 w-4" />
                      {playButtonLabel || 'Ir para o Jogo'}
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      {playButtonLabel || 'Jogar Partida'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuHover();
                    onOpenScoutModal();
                  }}
                  className="ps2-tab inline-flex min-h-[46px] items-center justify-center gap-2 rounded-sm px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  <Crosshair className="h-4 w-4 club-text-accent" />
                  Analisar Rival
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTabSwitch();
                    onNavigateSection('tactics');
                  }}
                  className="ps2-tab inline-flex min-h-[46px] items-center justify-center gap-2 rounded-sm px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  <LayoutGrid className="h-4 w-4 text-amber-400" />
                  Escalar
                </button>
              </div>
            </>
          ) : (
            <div className="ps2-panel-dark flex-1 flex flex-col items-center justify-center rounded-sm p-6 text-center gap-3">
              <p className="text-sm font-semibold text-slate-300">
                Temporada ou fase atual concluída.
              </p>
              <button
                type="button"
                onClick={() => onNavigateSection('calendar')}
                className="ps2-action-primary inline-flex min-h-[42px] items-center gap-2 rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
              >
                <Calendar className="h-4 w-4" />
                Abrir Agenda da Temporada
              </button>
            </div>
          )}
        </article>

        {/* 2. FINANÇAS RESUMIDAS */}
        <article className="lg:col-span-3 ps2-panel rounded-sm p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-md">
          <div className="ps2-plate -mx-4 sm:-mx-5 -mt-4 sm:-mt-5 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 club-text-accent shrink-0" />
              <h2 className="font-display text-base font-extrabold italic uppercase tracking-wider text-white">
                Finanças
              </h2>
            </div>
            {currentClub.budget < 0 && (
              <span className="rounded-sm bg-rose-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                Negativo
              </span>
            )}
          </div>

          <div className="space-y-3">
            <div className="ps2-panel-dark rounded-sm p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Saldo em Caixa
              </p>
              <p
                className={`mt-1 font-mono text-xl sm:text-2xl font-extrabold tabular-nums truncate ${
                  currentClub.budget < 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {formatCurrency(currentClub.budget, currentCountry?.currencySymbol)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="ps2-panel-dark rounded-sm p-2.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <TrendingUp className="h-3 w-3 text-emerald-400" />
                  Receitas/Mês
                </span>
                <p className="mt-1 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                  +{getCompactCurrency(weeklyFinance.sponsorWeeklyIncome + estimatedMatchdayRevenue)}
                </p>
              </div>
              <div className="ps2-panel-dark rounded-sm p-2.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <TrendingDown className="h-3 w-3 text-rose-400" />
                  Despesas/Mês
                </span>
                <p className="mt-1 font-mono text-sm font-bold text-rose-300 tabular-nums">
                  -{getCompactCurrency(weeklyFinance.totalExpenses)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs px-1">
              <span className="text-slate-400">Folha salarial mensal</span>
              <span className="font-mono font-bold text-slate-200 tabular-nums">
                {getCompactCurrency(weeklyFinance.squadWages)}
              </span>
            </div>

            {missingSponsor && onOpenSponsorModal && (
              <button
                type="button"
                onClick={onOpenSponsorModal}
                className="w-full rounded-sm border border-amber-500/45 bg-amber-500/15 px-3 py-2 text-left text-[11px] font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
              >
                Patrocínio {save.season} em aberto — Escolher cota
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onOpenFinancesHub
                  ? onOpenFinancesHub('stadium')
                  : onNavigateSection('finances')
              }
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-sm border club-btn-soft px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <Coins className="h-4 w-4" />
              Detalhes
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenFinancesHub
                  ? onOpenFinancesHub('bank')
                  : onNavigateSection('finances')
              }
              className="ps2-tab inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-sm px-3 py-2 text-xs font-bold text-slate-200 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <Landmark className="h-4 w-4 club-text-accent" />
              Banco
            </button>
          </div>
        </article>

        {/* 3. CALENDÁRIO DA SEMANA & AVANÇAR DIA */}
        <article className="lg:col-span-4 ps2-panel rounded-sm p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-md">
          <div className="ps2-plate -mx-4 sm:-mx-5 -mt-4 sm:-mt-5 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CalendarDays className="h-4 w-4 club-text-accent shrink-0" />
              <h2 className="font-display text-base font-extrabold italic uppercase tracking-wider text-white truncate">
                Calendário
              </h2>
            </div>
            <span className="font-mono text-xs font-bold club-text-accent tabular-nums whitespace-nowrap">
              {todayWeekday} · {formatDateBR(save.currentDate)}
            </span>
          </div>

          {/* 7-Day Isolated Calendar Grid (Zero Overlaps) */}
          <div className="grid grid-cols-7 gap-1.5">
            {weeklyCalendarDays.map((d) => (
              <div
                key={d.isoDate}
                title={`${d.weekdayShort} ${formatDateBR(d.isoDate)} — ${d.planLabel}`}
                className={`flex flex-col items-center justify-between rounded-sm border px-1 py-2 text-center min-h-[82px] ${
                  d.isToday
                    ? 'club-border-accent club-bg-soft club-ring-active'
                    : d.match
                      ? 'border-amber-500/50 bg-amber-500/10'
                      : 'border-slate-800 club-card-header'
                }`}
              >
                <span
                  className={`text-[10px] font-bold uppercase ${
                    d.isToday ? 'club-text-accent' : 'text-slate-400'
                  }`}
                >
                  {d.weekdayShort}
                </span>
                <span
                  className={`font-mono text-sm font-extrabold tabular-nums ${
                    d.isToday ? 'text-white' : 'text-slate-200'
                  }`}
                >
                  {d.dayNum}
                </span>
                <span
                  className={`w-full truncate rounded-sm px-1 py-0.5 text-[9px] font-bold ${
                    d.match
                      ? 'bg-amber-400 text-slate-950'
                      : d.isRest
                        ? 'bg-slate-800 text-slate-400'
                        : 'club-bg-soft club-text-accent'
                  }`}
                >
                  {d.match ? (d.opponent?.shortName || 'JOGO') : d.planLabel.slice(0, 6)}
                </span>
              </div>
            ))}
          </div>

          {/* Dedicated Calendar Controls Below Dates */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            {onAdvanceOneDay && (!nextMatch || nextMatch.date > save.currentDate) && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuHover();
                  onAdvanceOneDay();
                }}
                title="Avança 1 dia no calendário executando o treino ou folga programado"
                className="flex-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-sm border club-btn-soft px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <StepForward className="h-4 w-4" />
                +1 Dia (Treino)
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playTabSwitch();
                onNavigateSection('calendar');
              }}
              className="ps2-tab flex-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-sm px-3 py-2 text-xs font-bold text-slate-200 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <Calendar className="h-4 w-4 club-text-accent" />
              Agenda Completa
            </button>
          </div>
        </article>
      </section>

      {/* MENU DE NAVEGAÇÃO PRINCIPAL — 8 ATALHOS ORGANIZADOS E RESPONSIVOS */}
      <section aria-label="Menu de navegação do clube">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {[
            {
              id: 'elenco',
              label: 'Elenco',
              icon: Users,
              accent: 'club-text-accent',
              action: () => onNavigateSection('squad'),
            },
            {
              id: 'taticas',
              label: 'Táticas',
              icon: LayoutGrid,
              accent: 'club-text-secondary',
              action: () => onNavigateSection('tactics'),
            },
            {
              id: 'transferencias',
              label: 'Transferências',
              icon: ArrowLeftRight,
              accent: 'text-amber-400',
              action: () => onNavigateSection('market'),
            },
            {
              id: 'financas',
              label: 'Finanças',
              icon: Coins,
              accent: 'club-text-accent',
              action: () => onNavigateSection('finances'),
            },
            {
              id: 'competicoes',
              label: 'Competições',
              icon: Trophy,
              accent: 'text-yellow-400',
              action: () => onNavigateSection('competitions'),
            },
            {
              id: 'calendario',
              label: 'Calendário',
              icon: Calendar,
              accent: 'club-text-secondary',
              action: () => onNavigateSection('calendar'),
            },
            {
              id: 'proximo_jogo',
              label: 'Próximo jogo',
              icon: Play,
              accent: 'club-text-accent',
              action: () => (nextMatch ? onPlayNextMatch() : onNavigateSection('calendar')),
            },
            {
              id: 'treinamento',
              label: 'Treinamento',
              icon: Dumbbell,
              accent: 'club-text-secondary',
              action: () =>
                onOpenTrainingModal ? onOpenTrainingModal() : onNavigateSection('staff'),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playTabSwitch();
                  item.action();
                }}
                className="ps2-tab group flex min-h-[54px] items-center justify-between gap-2 rounded-sm px-3.5 py-2.5 text-left text-xs font-bold text-slate-200 transition-colors hover:text-white cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Icon className={`h-4 w-4 shrink-0 ${item.accent}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-white shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {/* BOTTOM WORKSPACE: MINI STANDINGS + SELECTED PLAYER INSPECTOR | FULL SQUAD TABLE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <aside className="xl:col-span-4 space-y-4">
          {/* Mini Standings */}
          {miniStandings.length > 0 && (
            <div className="ps2-panel rounded-sm overflow-hidden shadow-md">
              <div className="ps2-plate flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="font-display text-sm font-extrabold italic uppercase tracking-wider text-white truncate">
                  Classificação{currentDivision ? ` · ${currentDivision.shortName}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenFullTable
                      ? onOpenFullTable(currentDivision?.id || currentClub.divisionId || 'bra_a')
                      : onNavigateSection('competitions')
                  }
                  className="text-[11px] font-bold club-text-accent hover:underline whitespace-nowrap cursor-pointer"
                >
                  Ver Tabela
                </button>
              </div>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="ps2-table-header text-slate-300 font-semibold">
                    <th className="w-8 py-2 pl-3 text-left">#</th>
                    <th className="py-2 text-left">Clube</th>
                    <th className="w-8 py-2 text-center">J</th>
                    <th className="w-9 py-2 text-center">SG</th>
                    <th className="w-10 py-2 pr-3 text-right">P</th>
                  </tr>
                </thead>
                <tbody>
                  {miniStandings.map(({ row, pos, separated }) => {
                    const cl = clubsMap.get(row.clubId);
                    const isUser = row.clubId === currentClub.id;
                    const gd = row.goalsFor - row.goalsAgainst;
                    return (
                      <tr
                        key={row.clubId}
                        className={`border-b border-slate-800/60 last:border-b-0 ${
                          separated ? 'border-t-2 border-t-slate-700' : ''
                        } ${isUser ? 'club-bg-soft font-bold text-white border-l-2 club-border-accent' : 'text-slate-300'}`}
                      >
                        <td className="py-2 pl-3 font-mono tabular-nums">{pos}</td>
                        <td className="py-2 pr-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {cl && (
                              <ClubBadge
                                crest={cl.crest}
                                shortName={cl.shortName}
                                clubId={cl.id}
                                size={16}
                              />
                            )}
                            <span className="truncate">{cl?.shortName || row.clubId}</span>
                          </div>
                        </td>
                        <td className="py-2 text-center font-mono tabular-nums">{row.played}</td>
                        <td className="py-2 text-center font-mono tabular-nums">
                          {gd > 0 ? `+${gd}` : gd}
                        </td>
                        <td className="py-2 pr-3 text-right font-mono font-bold text-white tabular-nums">
                          {row.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Selected Player Inspector */}
          {selectedPlayer && (
            <div className="ps2-panel rounded-sm overflow-hidden shadow-md">
              <div
                className="ps2-plate px-4 py-2.5 flex items-center justify-between gap-2"
                style={{ borderLeftWidth: '4px', borderLeftColor: clubPrimary }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[10px] font-bold bg-slate-900/90 text-slate-200 px-1.5 py-0.5 rounded-sm shrink-0">
                    {selectedPlayer.nationality.slice(0, 3).toUpperCase()}
                  </span>
                  <PlayerStarBadge tier={selectedPlayer.starTier} size={14} />
                  <span className="text-sm font-bold text-white truncate">
                    {selectedPlayer.name}
                  </span>
                </div>
                <span className="font-mono text-xs font-extrabold club-text-accent tabular-nums shrink-0">
                  OVR {selectedPlayer.overall}
                </span>
              </div>

              <div className="p-4 space-y-3 text-xs text-slate-200">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleStarter(selectedPlayer)}
                    className={`min-h-[36px] rounded-sm border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      starterIdSet.has(selectedPlayer.id)
                        ? 'club-pill-active'
                        : 'ps2-tab text-slate-200'
                    }`}
                  >
                    {starterIdSet.has(selectedPlayer.id) ? 'Titular ✓' : 'Escalar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleTransferList(selectedPlayer.id)}
                    title={
                      transferListedSet.has(selectedPlayer.id)
                        ? 'Remover da lista de vendas'
                        : 'Colocar à venda'
                    }
                    className={`min-h-[36px] rounded-sm border p-2 cursor-pointer ${
                      transferListedSet.has(selectedPlayer.id)
                        ? 'border-amber-500 bg-amber-500 text-slate-950'
                        : 'ps2-tab text-slate-300 hover:text-white'
                    }`}
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickSellOrAuctionPlayer(selectedPlayer.id)}
                    className="ps2-tab inline-flex min-h-[36px] items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-bold text-rose-300 hover:border-rose-400/50 cursor-pointer"
                  >
                    <Gavel className="h-3.5 w-3.5" />
                    Leiloar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetCaptain(selectedPlayer)}
                    title="Definir como Capitão"
                    className={`min-h-[36px] rounded-sm border p-2 cursor-pointer ${
                      save.tactics.captainId === selectedPlayer.id
                        ? 'border-amber-400 bg-amber-400 text-slate-950'
                        : 'ps2-tab text-slate-300 hover:text-white'
                    }`}
                  >
                    <Crown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectPlayerInSquad(selectedPlayer.id)}
                    title="Abrir Dossiê Completo"
                    className="ps2-tab min-h-[36px] rounded-sm p-2 club-text-accent cursor-pointer"
                  >
                    <User className="h-4 w-4" />
                  </button>
                  <label className="ps2-panel-dark ml-auto inline-flex min-h-[36px] items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-bold text-slate-300">
                    <span>Nº</span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={selectedPlayer.shirtNumber ?? 99}
                      onChange={(e) => handleChangeShirtNumber(selectedPlayer, Number(e.target.value))}
                      className="w-10 bg-transparent text-center font-mono font-bold text-white focus:outline-none"
                    />
                  </label>
                </div>

                <div className="space-y-1 text-slate-300">
                  <p className="font-semibold text-white">
                    {getPosFullName(selectedPlayer.primaryPosition)} · Pé:{' '}
                    {selectedPlayer.unavailableFields?.includes('preferredFoot')
                      ? 'Indisponível'
                      : selectedPlayer.preferredFoot}{' '}
                    · <span className="font-mono tabular-nums">{selectedPlayer.age}</span> anos
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Contrato até {selectedPlayer.contractEndYear}
                    {selectedPlayer.unavailableFields?.includes('contractEndYear') ? ' (Est.)' : ''} · Desgaste:{' '}
                    <span className="font-mono font-bold text-slate-200 tabular-nums">
                      {selectedPlayer.accumulatedFatigue ?? 0}%
                    </span>
                    {selectedPlayer.positionTraining
                      ? ` · Adaptando → ${selectedPlayer.positionTraining.targetPosition} (${selectedPlayer.positionTraining.progress}%)`
                      : ''}
                  </p>
                  {(() => {
                    const st = getPlayerAvailabilityStatus(selectedPlayer, nextMatch?.competitionId);
                    if (st.unavailable && st.description) {
                      return (
                        <p className="text-[11px] font-bold text-rose-400">{st.description}</p>
                      );
                    }
                    if (selectedPlayer.transferRequest) {
                      return (
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] text-amber-200">
                          <span className="font-bold">
                            Pediu para sair: {selectedPlayer.transferRequest.reason}
                          </span>
                          {onConvinceTransferStay && (
                            <button
                              type="button"
                              onClick={() => onConvinceTransferStay(selectedPlayer.id)}
                              className="rounded bg-amber-500 px-2 py-1 text-[10px] font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                            >
                              Convencer
                            </button>
                          )}
                        </div>
                      );
                    }
                    return null;
                  })()}
                  {selectedPlayer.age >= 35 && onRetirePlayer && (
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-950/20 px-2.5 py-1.5 text-[11px] text-amber-200">
                      <span className="font-semibold">
                        {selectedPlayer.retirementIntent === 'aposenta_fim_temporada'
                          ? 'Anunciou aposentadoria no fim da temporada'
                          : `Veterano (${selectedPlayer.age}a)`}
                      </span>
                      {confirmRetireId !== selectedPlayer.id ? (
                        <button
                          type="button"
                          onClick={() => setConfirmRetireId(selectedPlayer.id)}
                          className="rounded border border-rose-500/50 bg-rose-950/40 px-2 py-1 text-[10px] font-bold text-rose-200 hover:bg-rose-900/60 cursor-pointer"
                        >
                          Aposentar (35+)
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmRetireId(null);
                              onRetirePlayer(selectedPlayer.id);
                            }}
                            className="rounded bg-rose-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRetireId(null)}
                            className="rounded border border-slate-700 club-card px-2 py-1 text-[10px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5 text-[11px] font-bold">
                  <span className="font-mono club-text-accent tabular-nums">
                    Valor: {formatCurrency(selectedPlayer.marketValue, currentCountry?.currencySymbol)}
                  </span>
                  <span className="font-mono text-slate-300 tabular-nums">
                    Salário: {getCompactCurrency(selectedPlayer.weeklySalary)}
                  </span>
                </div>

                <div className="ps2-panel-dark grid grid-cols-4 gap-2 rounded-sm p-2.5 text-[11px] font-mono tabular-nums">
                  <span className="text-slate-400">Jogos</span>
                  <span className="text-right font-bold text-white">{selectedStats?.matches || 0}</span>
                  <span className="text-slate-400">Gols</span>
                  <span className="text-right font-bold text-white">{selectedStats?.goals || 0}</span>
                  <span className="text-slate-400">Assist.</span>
                  <span className="text-right font-bold text-white">{selectedStats?.assists || 0}</span>
                  <span className="text-slate-400">Nota M.</span>
                  <span className="text-right font-bold club-text-accent">{selectedMatchRating}</span>
                </div>
              </div>
            </div>
          )}

          {/* Quick Utility Strip */}
          <div className="ps2-panel flex items-center justify-between rounded-sm px-3 py-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigateSection('competitions')}
                title="Tabelas & Copas"
                className="ps2-tab min-h-[38px] min-w-[38px] flex items-center justify-center rounded-sm text-amber-400 cursor-pointer"
              >
                <Trophy className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenStadiumModal}
                title="Estádio & Ingressos"
                className="ps2-tab min-h-[38px] min-w-[38px] flex items-center justify-center rounded-sm club-text-accent cursor-pointer"
              >
                <Coins className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('calendar')}
                title="Agenda"
                className="ps2-tab min-h-[38px] min-w-[38px] flex items-center justify-center rounded-sm club-text-secondary cursor-pointer"
              >
                <Calendar className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('market')}
                title="Mercado"
                className="ps2-tab min-h-[38px] min-w-[38px] flex items-center justify-center rounded-sm text-slate-300 cursor-pointer"
              >
                <Shield className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenInterview}
                title="Coletiva de Imprensa"
                className="ps2-tab min-h-[38px] min-w-[38px] flex items-center justify-center rounded-sm club-text-secondary cursor-pointer"
              >
                <Mic className="h-4 w-4" />
              </button>
            </div>
            <span className="font-mono text-xs font-bold text-slate-300 tabular-nums">
              {save.tactics.starters.length}/11 tit.
            </span>
          </div>
        </aside>

        {/* RIGHT COLUMN — COLOR-CODED SQUAD TABLE IN CLEAN PRO CONTAINER */}
        <div className="xl:col-span-8 min-w-0 ps2-panel rounded-sm overflow-hidden shadow-md">
          <div className="ps2-plate flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <span className="font-display text-sm font-extrabold italic uppercase tracking-wider text-white">
              Plantel Principal · {clubSquad.length} Jogadores
            </span>
            <span className="text-[11px] text-slate-300">
              Clique na linha para inspecionar · Duplo clique abre o dossiê
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="ps2-table-header text-slate-200 font-semibold">
                  <th className="w-8 px-1.5 py-2 text-center border-r border-slate-800">Nº</th>
                  <th className="w-7 px-1.5 py-2 text-center border-r border-slate-800">P</th>
                  <th
                    className="w-10 px-1.5 py-2 text-center border-r border-slate-800"
                    title="Titular / Reserva (clique para alternar)"
                  >
                    Tit.
                  </th>
                  <th className="px-2.5 py-2 border-r border-slate-800 min-w-[160px]">Nome</th>
                  <th className="w-7 px-1.5 py-2 text-center border-r border-slate-800">L</th>
                  <th className="w-8 px-1.5 py-2 text-center border-r border-slate-800">F</th>
                  <th className="w-24 px-1.5 py-2 text-center border-r border-slate-800">Energia</th>
                  <th className="px-2 py-2 text-right border-r border-slate-800 whitespace-nowrap">Salário</th>
                  <th className="px-2 py-2 text-right border-r border-slate-800 whitespace-nowrap">Passe</th>
                  <th className="w-8 px-1.5 py-2 text-center border-r border-slate-800">G</th>
                  <th className="px-2 py-2 border-r border-slate-800 whitespace-nowrap">Car.</th>
                  <th className="w-10 px-1.5 py-2 text-center border-r border-slate-800">Idade</th>
                  <th className="w-8 px-1.5 py-2 text-center border-r border-slate-800">A</th>
                  <th className="w-12 px-1.5 py-2 text-center">NM</th>
                </tr>
              </thead>
              <tbody>
                {sortedSquad.map((p, idx) => {
                  const isStarter = starterIdSet.has(p.id);
                  const isCaptain = save.tactics.captainId === p.id;
                  const isSelected = selectedPlayer?.id === p.id;
                  const isListed = transferListedSet.has(p.id);
                  const pStats = playerStatsMap[p.id];
                  const nm =
                    pStats && pStats.matches > 0
                      ? (
                          6.4 +
                          Math.min(
                            2.2,
                            (pStats.goals * 0.45 + pStats.assists * 0.3) / pStats.matches +
                              (p.morale - 65) / 80
                          )
                        )
                          .toFixed(2)
                          .replace('.', ',')
                      : '--';
                  const rowClass = getPositionRowStyle(p.primaryPosition, isSelected);
                  const isLightRow = getBrasfootPosCode(p.primaryPosition) === 'L';

                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedPlayerId(p.id)}
                      onDoubleClick={() => onInspectPlayerInSquad(p.id)}
                      className={`cursor-pointer border-b border-black/25 transition-all ${rowClass}`}
                    >
                      <td
                        className="px-1.5 py-1.5 text-center font-mono font-bold tabular-nums text-[#0F172A] border-r border-black/20"
                        style={{ backgroundColor: theme.meterFill }}
                      >
                        {p.shirtNumber ?? idx + 1}
                      </td>
                      <td className="px-1.5 py-1.5 text-center font-mono font-bold border-r border-black/20">
                        {getBrasfootPosCode(p.primaryPosition)}
                      </td>
                      <td className="px-1 py-1 text-center border-r border-black/20">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleStarter(p);
                          }}
                          className={`w-full rounded px-1 py-0.5 font-mono text-[10px] font-bold cursor-pointer ${
                            isStarter
                              ? 'bg-amber-300 text-[#0F172A]'
                              : isLightRow
                                ? 'bg-black/15 text-[#0F172A] hover:bg-black/25'
                                : 'bg-black/25 text-white/90 hover:bg-black/40'
                          }`}
                          title={isStarter ? 'Titular (clique para trocar)' : 'Reserva (clique para escalar)'}
                        >
                          {isStarter ? (isCaptain ? '★C' : '★T') : 'R'}
                        </button>
                      </td>
                      <td className="px-2.5 py-1.5 font-semibold border-r border-black/20">
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <PlayerStarBadge tier={p.starTier} size={12} />
                            <span className="truncate">{p.name}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 shrink-0">
                            {(() => {
                              const av = getPlayerAvailabilityStatus(p, nextMatch?.competitionId);
                              if (av.unavailable && av.shortTag) {
                                return (
                                  <span
                                    title={av.description || av.shortTag}
                                    className="font-mono text-[9px] font-bold bg-rose-700 text-white px-1 rounded"
                                  >
                                    {av.shortTag}
                                  </span>
                                );
                              }
                              return null;
                            })()}
                            {p.positionTraining && (
                              <span
                                title={`Treinando nova posição: ${p.positionTraining.targetPosition} (${p.positionTraining.progress}%)`}
                                className="font-mono text-[9px] font-bold px-1 rounded"
                                style={{ backgroundColor: theme.headerBarBg, color: theme.headerBarText }}
                              >
                                →{p.positionTraining.targetPosition}
                              </span>
                            )}
                            {p.age >= 35 && p.retirementIntent === 'aposenta_fim_temporada' && (
                              <span
                                title="Aposentadoria anunciada para o fim da temporada"
                                className="font-mono text-[9px] font-bold bg-slate-900 text-amber-300 px-1 rounded"
                              >
                                Apos.
                              </span>
                            )}
                            {p.transferRequest && (
                              <span
                                title={`Pediu para sair: ${p.transferRequest.reason}`}
                                className="font-mono text-[9px] font-bold bg-rose-600 text-white px-1 rounded"
                              >
                                Quer sair
                              </span>
                            )}
                            {isListed && (
                              <span className="font-mono text-[10px] font-bold bg-amber-400 text-[#0F172A] px-1 rounded">
                                Venda
                              </span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-center font-mono border-r border-black/20">
                        {getFootShort(p.preferredFoot)}
                      </td>
                      <td className="px-1.5 py-1.5 text-center font-mono font-bold tabular-nums border-r border-black/20">
                        {p.overall}
                      </td>
                      <td
                        className="px-1 py-1 border-r border-black/20 text-[#0F172A]"
                        style={{ backgroundColor: theme.panelBg }}
                      >
                        <div className="relative h-4 w-full border border-slate-600/70 bg-white overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              width: `${p.fitness}%`,
                              backgroundColor:
                                p.fitness >= 80
                                  ? theme.meterFill
                                  : p.fitness >= 60
                                    ? '#FCD34D'
                                    : '#FCA5A5',
                            }}
                          />
                          <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-bold tabular-nums text-[#0F172A]">
                            {p.fitness}%
                          </span>
                        </div>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono tabular-nums whitespace-nowrap border-r border-black/20">
                        {getCompactCurrency(p.weeklySalary)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono tabular-nums whitespace-nowrap border-r border-black/20">
                        {getCompactCurrency(p.marketValue)}
                      </td>
                      <td className="px-1.5 py-1.5 text-center font-mono tabular-nums border-r border-black/20">
                        {pStats?.goals || 0}
                      </td>
                      <td className="px-2 py-1.5 font-mono text-[11px] whitespace-nowrap border-r border-black/20">
                        {getPlayerCharacteristics(p)}
                      </td>
                      <td className="px-1.5 py-1.5 text-center font-mono tabular-nums border-r border-black/20">
                        {p.age}
                      </td>
                      <td className="px-1.5 py-1.5 text-center font-mono tabular-nums border-r border-black/20">
                        {pStats?.assists || 0}
                      </td>
                      <td className="px-1.5 py-1.5 text-center font-mono font-bold tabular-nums">
                        {nm}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
