import React, { useMemo, useState } from 'react';
import {
  Award,
  Crown,
  Flame,
  Shield,
  Sparkles,
  Target,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AnnualAwardsRecord, AwardWinnerEntry, Club } from '../types/game';
import { formatDateBR } from '../utils/formatters';
import { getClubTheme } from '../utils/clubTheme';
import { ClubBadge } from './ClubBadge';

interface AnnualAwardsModalProps {
  awards: AnnualAwardsRecord[];
  clubs: Club[];
  initialYear?: number;
  userClubId?: string | null;
  isCeremonyPending?: boolean;
  onOpenClubHistory?: (clubId: string) => void;
  onClose: () => void;
}

const AwardCard: React.FC<{
  title: string;
  subtitle?: string;
  entry: AwardWinnerEntry | null;
  clubsMap: Map<string, Club>;
  accentClass?: string;
  icon: React.ReactNode;
  onOpenClub?: (clubId: string) => void;
}> = ({ title, subtitle, entry, clubsMap, accentClass = 'club-text-accent', icon, onOpenClub }) => {
  const club = entry?.clubId ? clubsMap.get(entry.clubId) : undefined;
  return (
    <div className="ps2-panel-dark rounded-sm border border-slate-700/80 p-3.5 flex flex-col justify-between gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className={`text-[11px] font-extrabold uppercase tracking-wider ${accentClass} truncate`}>
            {title}
          </p>
          {subtitle && <p className="text-[10px] text-slate-400 truncate">{subtitle}</p>}
        </div>
        <span className="shrink-0">{icon}</span>
      </div>

      {entry && entry.playerId !== 'none' ? (
        <>
          <div className="flex items-center gap-2.5 min-w-0">
            {club && (
              <ClubBadge crest={club.crest} shortName={club.shortName} clubId={club.id} size={34} />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-white truncate">{entry.playerName}</p>
              <button
                type="button"
                disabled={!club || !onOpenClub}
                onClick={() => club && onOpenClub?.(club.id)}
                className={`text-[11px] text-slate-300 truncate block text-left ${
                  club && onOpenClub ? 'hover:text-white hover:underline cursor-pointer' : ''
                }`}
              >
                {entry.clubName} · {entry.position} ({entry.overall})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 border-t border-slate-800 pt-2 text-center font-mono text-[11px] tabular-nums">
            <div>
              <span className="block text-[9px] font-sans text-slate-400">Gols</span>
              <strong className="text-emerald-300">{entry.goals}</strong>
            </div>
            <div>
              <span className="block text-[9px] font-sans text-slate-400">Assist.</span>
              <strong className="text-sky-300">{entry.assists}</strong>
            </div>
            <div>
              <span className="block text-[9px] font-sans text-slate-400">Jogos</span>
              <strong className="text-white">{entry.matches}</strong>
            </div>
            <div>
              <span className="block text-[9px] font-sans text-slate-400">Títulos</span>
              <strong className="text-amber-300">{entry.titlesWon}</strong>
            </div>
          </div>
        </>
      ) : (
        <p className="text-xs text-slate-500 py-3">Sem vencedor registrado nesta edição.</p>
      )}
    </div>
  );
};

export const AnnualAwardsModal: React.FC<AnnualAwardsModalProps> = ({
  awards,
  clubs,
  initialYear,
  userClubId,
  isCeremonyPending = false,
  onOpenClubHistory,
  onClose,
}) => {
  const sortedAwards = useMemo(
    () => [...awards].sort((a, b) => b.year - a.year),
    [awards]
  );

  const [selectedYear, setSelectedYear] = useState<number>(
    () => initialYear ?? sortedAwards[0]?.year ?? 2026
  );

  const currentAward = useMemo(
    () => sortedAwards.find((a) => a.year === selectedYear) || sortedAwards[0] || null,
    [sortedAwards, selectedYear]
  );

  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);
  const userClub = userClubId ? clubsMap.get(userClubId) || null : null;
  const theme = useMemo(() => getClubTheme(userClub), [userClub]);

  const ballonClub = currentAward?.ballonDor.clubId
    ? clubsMap.get(currentAward.ballonDor.clubId)
    : undefined;
  const coachClub = currentAward?.bestCoach.clubId
    ? clubsMap.get(currentAward.bestCoach.clubId)
    : undefined;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/82 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] overflow-hidden rounded-xl border border-amber-400/50 club-workspace-bg text-slate-100 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div
          className="ps2-header-bar px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/35"
          style={{ borderBottomColor: theme.uiAccent }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-400/60 bg-amber-500/20 text-amber-300 shrink-0">
              <Crown className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide text-white truncate">
                {isCeremonyPending
                  ? `Cerimônia de Premiação · Temporada ${currentAward?.year || ''}`
                  : 'Galeria Oficial · Bola de Ouro & Prêmios Anuais'}
              </h2>
              <p className="text-[11px] text-amber-200/90 truncate">
                {currentAward
                  ? `Premiação oficial apurada em ${formatDateBR(currentAward.date)} considerando desempenho, gols, assistências e títulos`
                  : 'Conclua uma temporada para inaugurar a cerimônia oficial de premiação'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            {sortedAwards.length > 1 && (
              <select
                value={currentAward?.year || ''}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                aria-label="Selecionar ano da premiação"
                className="rounded-lg border border-amber-400/50 club-card-header px-3 py-1.5 font-mono text-xs font-bold text-amber-300 cursor-pointer"
              >
                {sortedAwards.map((a) => (
                  <option key={a.year} value={a.year}>
                    Edição {a.year}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar premiações anuais"
              className="rounded-lg border border-slate-700 club-card-header p-2 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {!currentAward ? (
            <div className="rounded-xl border border-slate-800 club-card p-10 text-center space-y-2">
              <Award className="h-10 w-10 text-amber-400 mx-auto opacity-60" />
              <p className="text-sm font-bold text-white">Nenhuma cerimônia registrada ainda</p>
              <p className="text-xs text-slate-400">
                Ao final de cada temporada, os melhores jogadores, artilheiros, técnico e Seleção do Ano são eternizados aqui.
              </p>
            </div>
          ) : (
            <>
              {/* Hero: Bola de Ouro + Podium */}
              <section className="rounded-xl border border-amber-400/45 bg-gradient-to-br from-amber-500/15 via-slate-900/95 to-slate-950 p-4 sm:p-5 shadow-lg">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  <div className="lg:col-span-7 flex items-center gap-4 min-w-0">
                    {ballonClub ? (
                      <ClubBadge
                        crest={ballonClub.crest}
                        shortName={ballonClub.shortName}
                        clubId={ballonClub.id}
                        size={68}
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-full border border-amber-400/60 bg-amber-500/20 flex items-center justify-center shrink-0">
                        <Award className="h-8 w-8 text-amber-300" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        Bola de Ouro {currentAward.year} · Melhor Jogador do Mundo
                      </span>
                      <h3 className="font-display text-2xl sm:text-3xl font-black text-white truncate">
                        {currentAward.ballonDor.playerName}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-200 truncate">
                        <button
                          type="button"
                          disabled={!ballonClub || !onOpenClubHistory}
                          onClick={() => ballonClub && onOpenClubHistory?.(ballonClub.id)}
                          className={
                            ballonClub && onOpenClubHistory
                              ? 'font-bold text-amber-200 hover:underline cursor-pointer'
                              : 'font-bold text-amber-200'
                          }
                        >
                          {currentAward.ballonDor.clubName}
                        </button>{' '}
                        · {currentAward.ballonDor.position} · {currentAward.ballonDor.nationality} · OVR{' '}
                        <span className="font-mono font-bold text-white">
                          {currentAward.ballonDor.overall}
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-4 pt-1 font-mono text-xs tabular-nums">
                        <span className="text-emerald-300 font-bold">
                          {currentAward.ballonDor.goals} gols
                        </span>
                        <span className="text-sky-300 font-bold">
                          {currentAward.ballonDor.assists} assistências
                        </span>
                        <span className="text-slate-200">
                          {currentAward.ballonDor.matches} jogos
                        </span>
                        <span className="text-amber-300 font-bold">
                          {currentAward.ballonDor.titlesWon} título(s)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Top 3 Podium */}
                  <div className="lg:col-span-5 ps2-panel-dark rounded-sm border border-amber-500/25 p-3 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Pódio da Bola de Ouro {currentAward.year}
                    </p>
                    <div className="space-y-1.5">
                      {currentAward.ballonDorPodium.map((p, idx) => {
                        const cl = p.clubId ? clubsMap.get(p.clubId) : undefined;
                        return (
                          <div
                            key={`${p.playerId}_${idx}`}
                            className={`flex items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-xs ${
                              idx === 0
                                ? 'bg-amber-500/20 border border-amber-400/40'
                                : 'bg-slate-900/70 border border-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`font-mono font-black w-5 text-center ${
                                  idx === 0
                                    ? 'text-amber-300'
                                    : idx === 1
                                      ? 'text-slate-200'
                                      : 'text-amber-600'
                                }`}
                              >
                                {idx + 1}º
                              </span>
                              {cl && (
                                <ClubBadge
                                  crest={cl.crest}
                                  shortName={cl.shortName}
                                  clubId={cl.id}
                                  size={18}
                                />
                              )}
                              <div className="min-w-0">
                                <p className="font-bold text-white truncate">{p.playerName}</p>
                                <p className="text-[10px] text-slate-400 truncate">{p.clubName}</p>
                              </div>
                            </div>
                            <span className="font-mono text-[11px] font-bold text-slate-200 tabular-nums whitespace-nowrap">
                              {p.goals}G · {p.assists}A
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>

              {/* Brasileirão MVPs + Top Scorer + Best Coach */}
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <AwardCard
                  title="Melhor do Brasileirão"
                  subtitle="Série A"
                  entry={currentAward.bestSerieA}
                  clubsMap={clubsMap}
                  accentClass="text-emerald-300"
                  icon={<Trophy className="h-4 w-4 text-emerald-400" />}
                  onOpenClub={onOpenClubHistory}
                />
                <AwardCard
                  title="Melhor da Série B"
                  subtitle="Campeonato Brasileiro B"
                  entry={currentAward.bestSerieB}
                  clubsMap={clubsMap}
                  accentClass="text-sky-300"
                  icon={<Trophy className="h-4 w-4 text-sky-400" />}
                  onOpenClub={onOpenClubHistory}
                />
                <AwardCard
                  title="Artilheiro da Temporada"
                  subtitle="Chuteira de Ouro"
                  entry={currentAward.topScorer}
                  clubsMap={clubsMap}
                  accentClass="text-rose-300"
                  icon={<Target className="h-4 w-4 text-rose-400" />}
                  onOpenClub={onOpenClubHistory}
                />

                {/* Best Coach Card */}
                <div className="ps2-panel-dark rounded-sm border border-slate-700/80 p-3.5 flex flex-col justify-between gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 truncate">
                        Melhor Treinador
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">Comando Técnico do Ano</p>
                    </div>
                    <UserCheck className="h-4 w-4 text-amber-400 shrink-0" />
                  </div>
                  <div className="flex items-center gap-2.5 min-w-0">
                    {coachClub && (
                      <ClubBadge
                        crest={coachClub.crest}
                        shortName={coachClub.shortName}
                        clubId={coachClub.id}
                        size={34}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-white truncate">
                        {currentAward.bestCoach.coachName}
                      </p>
                      <p className="text-[11px] text-slate-300 truncate">
                        {currentAward.bestCoach.clubName} · {currentAward.bestCoach.nationality}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1 border-t border-slate-800 pt-2 text-center font-mono text-[11px] tabular-nums">
                    <div>
                      <span className="block text-[9px] font-sans text-slate-400">Aprov.</span>
                      <strong className="text-emerald-300">{currentAward.bestCoach.winRate}%</strong>
                    </div>
                    <div>
                      <span className="block text-[9px] font-sans text-slate-400">Jogos</span>
                      <strong className="text-white">{currentAward.bestCoach.matches}</strong>
                    </div>
                    <div>
                      <span className="block text-[9px] font-sans text-slate-400">Títulos</span>
                      <strong className="text-amber-300">{currentAward.bestCoach.titlesWon}</strong>
                    </div>
                  </div>
                </div>
              </section>

              {/* Positional & Young Player Awards */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Destaques por Posição &amp; Revelação
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <AwardCard
                    title="Melhor Goleiro"
                    entry={currentAward.bestGoalkeeper}
                    clubsMap={clubsMap}
                    accentClass="text-lime-300"
                    icon={<Shield className="h-4 w-4 text-lime-400" />}
                    onOpenClub={onOpenClubHistory}
                  />
                  <AwardCard
                    title="Melhor Defensor"
                    entry={currentAward.bestDefender}
                    clubsMap={clubsMap}
                    accentClass="text-sky-300"
                    icon={<Shield className="h-4 w-4 text-sky-400" />}
                    onOpenClub={onOpenClubHistory}
                  />
                  <AwardCard
                    title="Melhor Meio-campista"
                    entry={currentAward.bestMidfielder}
                    clubsMap={clubsMap}
                    accentClass="text-emerald-300"
                    icon={<Flame className="h-4 w-4 text-emerald-400" />}
                    onOpenClub={onOpenClubHistory}
                  />
                  <AwardCard
                    title="Melhor Atacante"
                    entry={currentAward.bestAttacker}
                    clubsMap={clubsMap}
                    accentClass="text-rose-300"
                    icon={<Target className="h-4 w-4 text-rose-400" />}
                    onOpenClub={onOpenClubHistory}
                  />
                  <AwardCard
                    title="Melhor Jovem (Sub-23)"
                    entry={currentAward.bestYoungPlayer}
                    clubsMap={clubsMap}
                    accentClass="text-amber-300"
                    icon={<Sparkles className="h-4 w-4 text-amber-400" />}
                    onOpenClub={onOpenClubHistory}
                  />
                </div>
              </section>

              {/* Team of the Season (Best XI) */}
              <section className="ps2-panel rounded-sm p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 club-text-accent" />
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                      Seleção da Temporada {currentAward.year} (11 Ideais)
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">4-3-3</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {currentAward.teamOfTheYear.map((p, i) => {
                    const cl = p.clubId ? clubsMap.get(p.clubId) : undefined;
                    return (
                      <div
                        key={`${p.playerId}_${i}`}
                        className="ps2-panel-dark rounded-sm border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] font-bold club-text-accent w-8 shrink-0">
                            {p.position}
                          </span>
                          {cl && (
                            <ClubBadge
                              crest={cl.crest}
                              shortName={cl.shortName}
                              clubId={cl.id}
                              size={20}
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate">{p.playerName}</p>
                            <p className="text-[10px] text-slate-400 truncate">{p.clubName}</p>
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <span className="block text-[11px] font-bold text-amber-300">
                            OVR {p.overall}
                          </span>
                          <span className="text-[10px] text-slate-300">
                            {p.goals}G / {p.assists}A
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="club-card-header px-5 py-3 border-t border-slate-800 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            {sortedAwards.length} temporada(s) premiada(s) no histórico permanente
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ps2-action-primary rounded-sm px-5 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            {isCeremonyPending ? 'Continuar Carreira' : 'Fechar'}
          </button>
        </div>
      </div>
    </div>
  );
};
