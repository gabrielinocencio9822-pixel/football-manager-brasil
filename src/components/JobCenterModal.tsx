import React, { useMemo, useState } from 'react';
import { Briefcase, RefreshCw, Search, X } from 'lucide-react';
import { Club, CoachProfile, JobOffer } from '../types/game';
import { COUNTRIES, DIVISIONS } from '../data/countriesAndLeagues';
import { formatCurrency } from '../utils/formatters';
import { ClubBadge } from './ClubBadge';

interface JobCenterModalProps {
  coach: CoachProfile;
  currentClubId: string | null;
  clubs: Club[];
  jobOffers: JobOffer[];
  currentDate: string;
  onRefreshOffers: () => void;
  onSelectJobOffer: (offer: JobOffer) => void;
  onClose: () => void;
}

export const JobCenterModal: React.FC<JobCenterModalProps> = ({
  coach,
  currentClubId,
  clubs,
  jobOffers,
  currentDate,
  onRefreshOffers,
  onSelectJobOffer,
  onClose,
}) => {
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [confirmOffer, setConfirmOffer] = useState<JobOffer | null>(null);

  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);

  // Combine formal offers + realistic open vacancies from clubs compatible with coach reputation
  const allVacancies = useMemo(() => {
    const offerClubIds = new Set(jobOffers.map((o) => o.clubId));
    const playableCountryIds = new Set(COUNTRIES.filter((c) => c.playable).map((c) => c.id));

    const extraVacancies: JobOffer[] = clubs
      .filter(
        (c) =>
          playableCountryIds.has(c.countryId) &&
          c.divisionId !== 'reserve_pool' &&
          c.id !== currentClubId &&
          !offerClubIds.has(c.id) &&
          c.reputation <= coach.reputationScore + 14
      )
      .sort((a, b) => b.reputation - a.reputation)
      .slice(0, 18)
      .map((club) => {
        const country = COUNTRIES.find((c) => c.id === club.countryId);
        const division = DIVISIONS.find((d) => d.id === club.divisionId);
        return {
          id: `vacancy_${club.id}`,
          clubId: club.id,
          clubName: club.name,
          countryName: country?.name || 'Brasil',
          divisionName: division?.name || club.divisionId,
          weeklySalary: Math.max(8000, Math.round((club.reputation * 720) / 500) * 500),
          transferBudget: club.budget,
          objective: club.boardExpectation,
          date: currentDate,
        };
      });

    return [...jobOffers, ...extraVacancies].filter((v) => {
      const club = clubsMap.get(v.clubId);
      if (!club) return false;
      if (countryFilter !== 'ALL' && club.countryId !== countryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          v.clubName.toLowerCase().includes(q) ||
          v.divisionName.toLowerCase().includes(q) ||
          v.countryName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [jobOffers, clubs, currentClubId, coach.reputationScore, currentDate, clubsMap, countryFilter, search]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-xl border border-white/15 club-workspace-bg text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="border-b border-white/10 club-card-header px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg club-bg-soft p-2 club-text-accent">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Central de Empregos
              </h2>
              <p className="text-xs text-slate-400">
                Clubes abertos a proposta · Reputação atual: {coach.reputationTier} ({coach.reputationScore})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefreshOffers}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 club-card px-3 py-1.5 text-xs font-semibold text-slate-200 hover:brightness-125 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 club-text-accent" />
              Atualizar Vagas
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 club-card p-2 text-slate-300 hover:brightness-125 hover:text-white cursor-pointer"
              aria-label="Fechar Central de Empregos"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="border-b border-white/10 club-card px-5 py-3 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar clube ou divisão..."
              className="w-full rounded-lg border border-white/15 club-workspace-bg club-focus py-1.5 pl-8 pr-3 text-xs text-white"
            />
          </div>
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="rounded-lg border border-white/15 club-workspace-bg px-3 py-1.5 text-xs text-white"
          >
            <option value="ALL">Todos os Países</option>
            {COUNTRIES.filter((c) => c.playable).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Confirmation Banner if switching clubs while employed */}
        {confirmOffer && (
          <div className="border-b border-amber-500/40 bg-amber-950/35 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="text-amber-100">
              Você está atualmente empregado. Deseja deixar seu clube atual e assumir o{' '}
              <strong>{confirmOffer.clubName}</strong>?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSelectJobOffer(confirmOffer);
                  setConfirmOffer(null);
                  onClose();
                }}
                className="rounded-lg club-btn-primary px-3.5 py-1.5 font-bold cursor-pointer"
              >
                Confirmar Mudança
              </button>
              <button
                type="button"
                onClick={() => setConfirmOffer(null)}
                className="rounded-lg border border-white/15 club-card px-3 py-1.5 text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Vacancy Cards */}
        <div className="overflow-y-auto p-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {allVacancies.length === 0 ? (
            <p className="col-span-2 py-8 text-center text-sm text-slate-400">
              Nenhum clube encontrado com esses filtros.
            </p>
          ) : (
            allVacancies.map((offer) => {
              const clubObj = clubsMap.get(offer.clubId);
              const country = clubObj ? COUNTRIES.find((c) => c.id === clubObj.countryId) : undefined;
              return (
                <div
                  key={offer.id}
                  className="rounded-xl border border-white/10 club-card p-4 flex flex-col justify-between gap-3 club-hover-border transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {clubObj && (
                      <ClubBadge
                        crest={clubObj.crest}
                        shortName={clubObj.shortName}
                        clubId={clubObj.id}
                        size={44}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-white truncate">{offer.clubName}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {offer.countryName} · {offer.divisionName}
                      </p>
                      <p className="text-xs text-slate-300 mt-1 line-clamp-1">{offer.objective}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
                    <div className="font-mono tabular-nums">
                      <span className="text-emerald-400 font-bold block">
                        Caixa: {formatCurrency(offer.transferBudget, country?.currencySymbol)}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Salário: {formatCurrency(offer.weeklySalary, country?.currencySymbol)}/mês
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (currentClubId) {
                          setConfirmOffer(offer);
                        } else {
                          onSelectJobOffer(offer);
                          onClose();
                        }
                      }}
                      className="rounded-lg club-btn-primary px-3.5 py-2 text-xs font-bold cursor-pointer shrink-0"
                    >
                      Assumir Clube
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
