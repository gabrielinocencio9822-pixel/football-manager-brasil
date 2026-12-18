import React, { useMemo } from 'react';
import { Award, CheckCircle2, Coins, Sparkles, TrendingUp, X } from 'lucide-react';
import { Club, SponsorshipContract } from '../types/game';
import {
  generateSponsorOffersForClub,
  SponsorOfferTemplate,
} from '../utils/financeAndTraining';
import { formatCurrency } from '../utils/formatters';

interface SeasonSponsorModalProps {
  club: Club;
  seasonLabel: string;
  currentContract?: SponsorshipContract;
  onSelectSponsor: (offer: SponsorOfferTemplate) => void;
  onClose: () => void;
}

export const SeasonSponsorModal: React.FC<SeasonSponsorModalProps> = ({
  club,
  seasonLabel,
  currentContract,
  onSelectSponsor,
  onClose,
}) => {
  const offers = useMemo(
    () => generateSponsorOffersForClub(club, seasonLabel),
    [club, seasonLabel]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4">
      <div className="w-full max-w-4xl overflow-hidden rounded-xl border border-white/15 club-workspace-bg shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 club-card-header px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider club-text-accent">
              <Sparkles className="h-3.5 w-3.5" />
              Patrocínio Master · Temporada {seasonLabel}
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              Escolha o Patrocinador do {club.name}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Clubes com maior reputação ({club.reputation}/100) e torcida atraem cotas Master e Globais maiores.
              O valor das luvas cai imediatamente no caixa ao assinar.
            </p>
          </div>
          <button
            type="button"
            data-gp-back="true"
            onClick={onClose}
            aria-label="Fechar janela de patrocínio"
            className="rounded-lg border border-white/15 club-card p-2 text-slate-300 transition hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[76vh] overflow-y-auto p-6">
          {currentContract && currentContract.seasonLabel === seasonLabel && (
            <div className="mb-4 flex items-center justify-between rounded-lg border club-border-accent club-bg-soft px-4 py-3 text-xs text-slate-100">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 club-text-accent" />
                <span>
                  Contrato vigente nesta temporada: <strong>{currentContract.sponsorName}</strong> ({currentContract.tierLabel}).
                </span>
              </div>
              <span className="font-mono font-semibold club-text-accent tabular-nums">
                {formatCurrency(currentContract.weeklyIncome)}/mês
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {offers.map((offer, idx) => {
              const estTotal =
                offer.signingBonus + offer.weeklyIncome * 12 + offer.perMatchIncome * 36;
              const isCurrent =
                currentContract?.seasonLabel === seasonLabel &&
                currentContract?.sponsorName === offer.sponsorName;

              return (
                <div
                  key={offer.sponsorName}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 club-card transition club-hover-border"
                >
                  <div>
                    <div
                      className="h-1.5 w-full"
                      style={{ backgroundColor: offer.primaryColor }}
                    />
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {offer.tierLabel} · {offer.sector}
                            {offer.placement ? ` · ${offer.placement}` : ''}
                          </div>
                          <h3 className="mt-0.5 text-lg font-bold text-white">
                            {offer.sponsorName}
                          </h3>
                        </div>
                        <span className="rounded club-card-header px-2 py-0.5 font-mono text-[11px] font-semibold club-text-accent tabular-nums">
                          Rep {offer.minRep}+
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                        <div className="rounded-lg border border-white/10 club-workspace-bg p-2.5">
                          <div className="flex items-center gap-1 text-slate-400">
                            <Coins className="h-3.5 w-3.5 text-emerald-400" />
                            Luvas à vista
                          </div>
                          <div className="mt-1 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                            {formatCurrency(offer.signingBonus)}
                          </div>
                        </div>

                        <div className="rounded-lg border border-white/10 club-workspace-bg p-2.5">
                          <div className="flex items-center gap-1 text-slate-400">
                            <TrendingUp className="h-3.5 w-3.5 club-text-accent" />
                            Receita Mensal
                          </div>
                          <div className="mt-1 font-mono text-sm font-bold club-text-accent tabular-nums">
                            {formatCurrency(offer.weeklyIncome)}
                          </div>
                        </div>

                        <div className="rounded-lg border border-white/10 club-workspace-bg p-2.5">
                          <div className="text-slate-400">Bônus por Jogo</div>
                          <div className="mt-1 font-mono text-sm font-semibold text-slate-200 tabular-nums">
                            {formatCurrency(offer.perMatchIncome)}
                          </div>
                        </div>

                        <div className="rounded-lg border border-white/10 club-workspace-bg p-2.5">
                          <div className="flex items-center gap-1 text-slate-400">
                            <Award className="h-3.5 w-3.5 text-amber-400" />
                            Bônus por Título
                          </div>
                          <div className="mt-1 font-mono text-sm font-semibold text-amber-300 tabular-nums">
                            {formatCurrency(offer.titleBonus)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 club-card-header px-4 py-3">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Potencial anual est.
                      </div>
                      <div className="font-mono text-xs font-bold text-slate-200 tabular-nums">
                        ~{formatCurrency(estTotal)}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-gp-default={idx === 0 ? 'true' : undefined}
                      onClick={() => onSelectSponsor(offer)}
                      disabled={Boolean(currentContract && currentContract.seasonLabel === seasonLabel)}
                      className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                        isCurrent
                          ? 'club-bg-soft club-text-accent border club-border-accent'
                          : currentContract && currentContract.seasonLabel === seasonLabel
                          ? 'cursor-not-allowed bg-white/10 text-slate-500'
                          : 'club-btn-primary cursor-pointer'
                      }`}
                    >
                      {isCurrent ? 'Contrato Ativo' : 'Assinar Contrato'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
