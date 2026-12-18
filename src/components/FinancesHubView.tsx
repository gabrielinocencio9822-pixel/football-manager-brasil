import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  Coins,
  Landmark,
  Receipt,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { BankLoan, Club, Country, SponsorshipContract, StaffMember } from '../types/game';
import {
  BankLoanOffer,
  calculateClubWeeklyExpenses,
  generateBankLoanOffers,
  generateSponsorOffersForClub,
  SponsorOfferTemplate,
} from '../utils/financeAndTraining';
import { formatCurrency } from '../utils/formatters';
import { soundEngine } from '../utils/soundEngine';
import { StadiumModal } from './StadiumModal';

interface FinancesHubViewProps {
  club: Club;
  country?: Country;
  seasonLabel: string;
  weeklyWageTotal: number;
  staff?: StaffMember[];
  activeSponsor?: SponsorshipContract;
  loans: BankLoan[];
  initialTab?: 'stadium' | 'sponsors' | 'bank';
  onSaveClub: (updatedClub: Club, notice?: string) => void;
  onSignSponsor: (offer: SponsorOfferTemplate) => void;
  onTakeLoan: (offer: BankLoanOffer) => void;
  onPayOffLoan: (loanId: string) => void;
}

export const FinancesHubView: React.FC<FinancesHubViewProps> = ({
  club,
  country,
  seasonLabel,
  weeklyWageTotal,
  staff,
  activeSponsor,
  loans,
  initialTab = 'stadium',
  onSaveClub,
  onSignSponsor,
  onTakeLoan,
  onPayOffLoan,
}) => {
  const [tab, setTab] = useState<'stadium' | 'sponsors' | 'bank'>(initialTab);

  const sponsorOffers = useMemo(
    () => generateSponsorOffersForClub(club, seasonLabel),
    [club, seasonLabel]
  );

  const loanOffers = useMemo(() => generateBankLoanOffers(club), [club]);

  const activeLoans = loans.filter((l) => l.status === 'active' && l.remainingAmount > 0);
  const paidLoans = loans.filter((l) => l.status === 'paid' || l.remainingAmount <= 0);
  const totalDebt = activeLoans.reduce((s, l) => s + l.remainingAmount, 0);

  const hasCurrentSeasonSponsor =
    Boolean(activeSponsor && activeSponsor.seasonLabel === seasonLabel);

  const expenses = useMemo(
    () =>
      calculateClubWeeklyExpenses({
        club,
        squadWages: weeklyWageTotal,
        staff,
        loans: activeLoans,
        activeSponsor: hasCurrentSeasonSponsor ? activeSponsor : undefined,
      }),
    [club, weeklyWageTotal, staff, activeLoans, hasCurrentSeasonSponsor, activeSponsor]
  );

  return (
    <div className="space-y-4">
      {/* Alerta de Clube no Vermelho */}
      {club.budget < 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>
              <strong>Clube no Vermelho ({formatCurrency(club.budget)}):</strong> suas despesas mensais superaram o caixa disponível. Venda jogadores, feche patrocínio ou solicite crédito no Banco.
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!hasCurrentSeasonSponsor && (
              <button
                type="button"
                onClick={() => setTab('sponsors')}
                className="rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
              >
                Ver Patrocínios
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('bank')}
              className="rounded-lg bg-rose-500 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-400"
            >
              Ir ao Banco
            </button>
          </div>
        </div>
      )}

      {/* KPI Financeiro Consolidado */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="ps2-panel rounded-sm p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Caixa Disponível</div>
          <div
            className={`mt-1 font-mono text-lg font-extrabold tabular-nums ${
              club.budget >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatCurrency(club.budget)}
          </div>
          {club.budget < 0 && (
            <div className="mt-0.5 text-[10px] font-bold text-rose-400">
              Saldo negativo (em dívida)
            </div>
          )}
        </div>
        <div className="ps2-panel rounded-sm p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Despesas Totais/Mês</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-amber-300 tabular-nums">
            -{formatCurrency(expenses.totalExpenses)}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
            Líquido sem bilheteria:{' '}
            <span className={expenses.netWeeklyCashflow >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
              {expenses.netWeeklyCashflow >= 0 ? '+' : ''}
              {formatCurrency(expenses.netWeeklyCashflow)}/mês
            </span>
          </div>
        </div>
        <div className="ps2-panel rounded-sm p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Patrocínio ({seasonLabel})</div>
          <div className="mt-1 truncate text-sm font-extrabold text-white">
            {hasCurrentSeasonSponsor && activeSponsor ? activeSponsor.sponsorName : 'Sem contrato ativo'}
          </div>
          <div className="mt-0.5 font-mono text-[11px] club-text-secondary tabular-nums">
            {hasCurrentSeasonSponsor && activeSponsor
              ? `+${formatCurrency(activeSponsor.weeklyIncome)}/mês · +${formatCurrency(activeSponsor.perMatchIncome)}/jogo`
              : 'Assine na aba Patrocínios'}
          </div>
        </div>
        <div className="ps2-panel rounded-sm p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Dívida Bancária Ativa</div>
          <div
            className={`mt-1 font-mono text-lg font-extrabold tabular-nums ${
              totalDebt > 0 ? 'text-rose-400' : 'text-slate-200'
            }`}
          >
            {formatCurrency(totalDebt)}
          </div>
          <div className="mt-0.5 text-[10px] text-slate-400">
            {activeLoans.length}/3 linhas em aberto
          </div>
        </div>
      </div>

      {/* Resumo Detalhado das Despesas Mensais */}
      <div className="ps2-panel rounded-sm p-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
            <Receipt className="h-3.5 w-3.5 text-amber-400" />
            Despesas Fixas & Fluxo Mensal do Clube
          </div>
          <span className="text-[11px] text-slate-400">
            Descontado automaticamente na virada de cada mês no calendário
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div className="ps2-panel-dark rounded-sm px-3 py-2">
            <div className="text-[10px] text-slate-400">Folha do Elenco</div>
            <div className="mt-0.5 font-mono font-bold text-rose-300 tabular-nums">
              -{formatCurrency(expenses.squadWages)}
            </div>
          </div>
          <div className="ps2-panel-dark rounded-sm px-3 py-2">
            <div className="text-[10px] text-slate-400">Comissão Técnica</div>
            <div className="mt-0.5 font-mono font-bold text-rose-300 tabular-nums">
              -{formatCurrency(expenses.staffWages)}
            </div>
          </div>
          <div className="ps2-panel-dark rounded-sm px-3 py-2">
            <div className="text-[10px] text-slate-400">Estádio & CT Base</div>
            <div className="mt-0.5 font-mono font-bold text-rose-300 tabular-nums">
              -{formatCurrency(expenses.stadiumMaintenance)}
            </div>
          </div>
          <div className="ps2-panel-dark rounded-sm px-3 py-2">
            <div className="text-[10px] text-slate-400">Parcelas Banco</div>
            <div className="mt-0.5 font-mono font-bold text-amber-300 tabular-nums">
              -{formatCurrency(expenses.loanInstallments)}
            </div>
          </div>
          <div className="ps2-panel-dark rounded-sm px-3 py-2">
            <div className="text-[10px] text-slate-400">Patrocínio/Mês</div>
            <div className="mt-0.5 font-mono font-bold club-text-secondary tabular-nums">
              +{formatCurrency(expenses.sponsorWeeklyIncome)}
            </div>
          </div>
          <div className="ps2-panel-dark rounded-sm px-3 py-2">
            <div className="text-[10px] text-slate-400">Balanço Mensal</div>
            <div
              className={`mt-0.5 font-mono font-bold tabular-nums ${
                expenses.netWeeklyCashflow >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {expenses.netWeeklyCashflow >= 0 ? '+' : ''}
              {formatCurrency(expenses.netWeeklyCashflow)}
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navegação */}
      <div className="flex flex-wrap items-center gap-2 border-b club-border-accent pb-3">
        <button
          onClick={() => {
            soundEngine.playTabSwitch();
            setTab('stadium');
          }}
          className={`flex items-center gap-2 rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
            tab === 'stadium'
              ? 'ps2-action-primary'
              : 'ps2-panel-dark text-slate-300 hover:text-white'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          Estádio & Ingressos
        </button>
        <button
          onClick={() => {
            soundEngine.playTabSwitch();
            setTab('sponsors');
          }}
          className={`flex items-center gap-2 rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
            tab === 'sponsors'
              ? 'ps2-action-primary'
              : 'ps2-panel-dark text-slate-300 hover:text-white'
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          Patrocínios da Temporada
          {!hasCurrentSeasonSponsor && (
            <span className="rounded-sm bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
              Pendente
            </span>
          )}
        </button>
        <button
          onClick={() => {
            soundEngine.playTabSwitch();
            setTab('bank');
          }}
          className={`flex items-center gap-2 rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
            tab === 'bank'
              ? 'ps2-action-primary'
              : 'ps2-panel-dark text-slate-300 hover:text-white'
          }`}
        >
          <Landmark className="h-3.5 w-3.5" />
          Banco & Empréstimos
        </button>
      </div>

      {/* Tab 1: Estádio */}
      {tab === 'stadium' && (
        <StadiumModal
          club={club}
          country={country}
          weeklyWageTotal={weeklyWageTotal}
          onSaveClub={onSaveClub}
        />
      )}

      {/* Tab 2: Patrocínios */}
      {tab === 'sponsors' && (
        <div className="space-y-4">
          {hasCurrentSeasonSponsor && activeSponsor ? (
            <div className="overflow-hidden rounded-xl border club-border-accent club-card">
              <div
                className="h-1.5 w-full"
                style={{ backgroundColor: activeSponsor.primaryColor }}
              />
              <div className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider club-text-accent">
                      <CheckCircle2 className="h-4 w-4" />
                      Patrocinador Master Ativo · Temporada {activeSponsor.seasonLabel}
                    </div>
                    <h3 className="mt-1 text-2xl font-bold text-white">
                      {activeSponsor.sponsorName}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Categoria {activeSponsor.tierLabel} · {activeSponsor.sector} · Assinado em{' '}
                      {activeSponsor.signedDate}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-800 club-card-header px-4 py-2.5 text-right">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Bônus por Título
                    </div>
                    <div className="font-mono text-base font-bold text-amber-300 tabular-nums">
                      {formatCurrency(activeSponsor.titleBonus)}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-800 club-card-header p-3">
                    <div className="text-xs text-slate-400">Luvas Recebidas</div>
                    <div className="mt-1 font-mono text-base font-bold club-text-accent tabular-nums">
                      {formatCurrency(activeSponsor.signingBonus)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 club-card-header p-3">
                    <div className="text-xs text-slate-400">Repasse Mensal</div>
                    <div className="mt-1 font-mono text-base font-bold club-text-secondary tabular-nums">
                      +{formatCurrency(activeSponsor.weeklyIncome)}/mês
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 club-card-header p-3">
                    <div className="text-xs text-slate-400">Bônus por Partida</div>
                    <div className="mt-1 font-mono text-base font-bold text-slate-200 tabular-nums">
                      +{formatCurrency(activeSponsor.perMatchIncome)}/jogo
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-xs text-slate-400">
                  Novas propostas serão liberadas automaticamente na abertura da próxima temporada de acordo com a reputação e divisão alcançadas pelo clube.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                Seu clube ainda não definiu o patrocinador para a temporada {seasonLabel}. Quanto maior a reputação e a torcida, melhores cotas ficam disponíveis.
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {sponsorOffers.map((offer) => (
                  <div
                    key={offer.sponsorName}
                    className="ps2-panel flex flex-col justify-between overflow-hidden rounded-sm"
                  >
                    <div>
                      <div
                        className="h-1.5 w-full"
                        style={{ backgroundColor: offer.primaryColor }}
                      />
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {offer.tierLabel} · {offer.sector}
                            {offer.placement ? ` · ${offer.placement}` : ''}
                          </span>
                          <span className="font-mono text-[11px] club-text-accent tabular-nums">
                            Rep {offer.minRep}+
                          </span>
                        </div>
                        <h4 className="mt-1 text-lg font-bold text-white">{offer.sponsorName}</h4>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                          <div className="ps2-panel-dark rounded-sm p-2">
                            <div className="text-slate-400">Luvas</div>
                            <div className="font-mono font-bold club-text-accent tabular-nums">
                              {formatCurrency(offer.signingBonus)}
                            </div>
                          </div>
                          <div className="ps2-panel-dark rounded-sm p-2">
                            <div className="text-slate-400">Mensal</div>
                            <div className="font-mono font-bold club-text-secondary tabular-nums">
                              {formatCurrency(offer.weeklyIncome)}
                            </div>
                          </div>
                          <div className="ps2-panel-dark rounded-sm p-2">
                            <div className="text-slate-400">Por Jogo</div>
                            <div className="font-mono font-semibold text-slate-200 tabular-nums">
                              {formatCurrency(offer.perMatchIncome)}
                            </div>
                          </div>
                          <div className="ps2-panel-dark rounded-sm p-2">
                            <div className="text-slate-400">Título</div>
                            <div className="font-mono font-semibold text-amber-300 tabular-nums">
                              {formatCurrency(offer.titleBonus)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end border-t club-border-accent club-card-header px-4 py-3">
                      <button
                        onClick={() => {
                          soundEngine.playMenuConfirm();
                          onSignSponsor(offer);
                        }}
                        className="ps2-action-primary rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                      >
                        Assinar Patrocínio
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Banco & Empréstimos */}
      {tab === 'bank' && (
        <div className="space-y-5">
          {/* Contratos Ativos */}
          {activeLoans.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Empréstimos em Pagamento ({activeLoans.length}/3)
              </h3>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {activeLoans.map((loan) => {
                  const progressPct = Math.min(
                    100,
                    Math.round((loan.weeksPaid / Math.max(1, loan.weeksTotal)) * 100)
                  );
                  const canPayOff = club.budget >= loan.remainingAmount;
                  return (
                    <div
                      key={loan.id}
                      className="rounded-xl border border-slate-800 club-card p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                            {loan.lenderName}
                          </div>
                          <div className="text-base font-bold text-white">{loan.planName}</div>
                        </div>
                        <span className="font-mono text-xs text-slate-400 tabular-nums">
                          {loan.weeksPaid}/{loan.weeksTotal} meses
                        </span>
                      </div>

                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full club-bar-fill transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="text-slate-400">Saldo Devedor</div>
                          <div className="font-mono text-sm font-bold text-rose-400 tabular-nums">
                            {formatCurrency(loan.remainingAmount)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Parcela Mensal</div>
                          <div className="font-mono text-sm font-semibold text-slate-200 tabular-nums">
                            {formatCurrency(loan.weeklyInstallment)}/mês
                          </div>
                        </div>
                        <button
                          onClick={() => onPayOffLoan(loan.id)}
                          disabled={!canPayOff}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            canPayOff
                              ? 'club-btn-soft border cursor-pointer'
                              : 'cursor-not-allowed bg-slate-800 text-slate-500'
                          }`}
                        >
                          Quitar Saldo
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Linhas de Crédito Disponíveis */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Linhas de Crédito Bancário (Limite baseado no porte do clube)
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  O crédito entra na hora no orçamento. As parcelas são debitadas mensalmente na virada de cada mês.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                Máximo: 3 contratos ativos
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {loanOffers.map((offer) => {
                const limitReached = activeLoans.length >= 3;
                return (
                  <div
                    key={offer.planId}
                    className="flex flex-col justify-between rounded-xl border border-white/10 club-card p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider club-text-accent">
                            {offer.lenderName}
                          </div>
                          <h4 className="mt-0.5 text-base font-bold text-white">
                            {offer.planName}
                          </h4>
                        </div>
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300 tabular-nums">
                          Juros {(offer.interestRate * 100).toFixed(0)}%
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-400">{offer.description}</p>

                      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        <div className="rounded-lg club-card-header p-2.5">
                          <div className="flex items-center gap-1 text-slate-400">
                            <Coins className="h-3 w-3 text-emerald-400" />
                            Crédito
                          </div>
                          <div className="mt-1 font-mono font-bold text-emerald-400 tabular-nums">
                            {formatCurrency(offer.principal)}
                          </div>
                        </div>
                        <div className="rounded-lg club-card-header p-2.5">
                          <div className="flex items-center gap-1 text-slate-400">
                            <TrendingUp className="h-3 w-3 text-amber-400" />
                            Parcela
                          </div>
                          <div className="mt-1 font-mono font-bold text-slate-200 tabular-nums">
                            {formatCurrency(offer.weeklyInstallment)}
                          </div>
                        </div>
                        <div className="rounded-lg club-card-header p-2.5">
                          <div className="text-slate-400">Prazo</div>
                          <div className="mt-1 font-mono font-bold text-slate-200 tabular-nums">
                            {offer.weeksTotal} meses
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        Total c/ juros: {formatCurrency(offer.totalPayable)}
                      </span>
                      <button
                        onClick={() => onTakeLoan(offer)}
                        disabled={limitReached}
                        className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                          limitReached
                            ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                            : 'ps2-action-primary cursor-pointer'
                        }`}
                      >
                        {limitReached ? 'Limite atingido' : 'Contratar Empréstimo'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {paidLoans.length > 0 && (
            <div className="rounded-xl border border-slate-800/80 club-card p-3.5 text-xs text-slate-400">
              <div className="flex items-center gap-1.5 font-semibold club-text-accent">
                <ShieldCheck className="h-4 w-4" />
                Histórico quitado ({paidLoans.length})
              </div>
              <div className="mt-1.5 flex flex-wrap gap-3">
                {paidLoans.map((l) => (
                  <span key={l.id} className="font-mono text-[11px] text-slate-300 tabular-nums">
                    {l.planName}: {formatCurrency(l.principal)} (Quitado)
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
