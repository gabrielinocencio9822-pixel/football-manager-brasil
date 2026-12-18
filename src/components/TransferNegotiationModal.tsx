import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, MessageSquare, Send, X } from 'lucide-react';
import { Club, Player, SeasonState } from '../types/game';
import { formatCurrency } from '../utils/formatters';
import {
  computeDifficultyRequirements,
  evaluatePurchaseOffer,
} from '../utils/transferEngine';
import { ClubBadge } from './ClubBadge';
import { PlayerStarBadge } from './PlayerStarBadge';

interface NegotiationEntry {
  id: string;
  sender: 'user' | 'club' | 'system';
  title: string;
  body: string;
  counterOffer?: {
    fee: number;
    salary: number;
  };
}

interface TransferNegotiationModalProps {
  player: Player;
  buyingClub: Club;
  sellingClub: Club | null;
  allPlayers: Player[];
  seasonState: SeasonState;
  currencySymbol: string;
  initialMode?: 'buy' | 'offer';
  onCompleteDeal: (player: Player, fee: number, weeklySalary: number) => void;
  onRejectedBid?: (playerId: string, reason: string) => void;
  onClose: () => void;
}

export const TransferNegotiationModal: React.FC<TransferNegotiationModalProps> = ({
  player,
  buyingClub,
  sellingClub,
  allPlayers,
  seasonState,
  currencySymbol,
  initialMode = 'offer',
  onCompleteDeal,
  onRejectedBid,
  onClose,
}) => {
  const isFreeAgent = !sellingClub;
  const isListed = Boolean(seasonState.transferListedIds?.includes(player.id));

  const hints = useMemo(
    () =>
      computeDifficultyRequirements(
        player,
        buyingClub,
        sellingClub,
        allPlayers,
        isListed
      ),
    [player, buyingClub, sellingClub, allPlayers, isListed]
  );

  const [offeredFee, setOfferedFee] = useState<number>(() => {
    if (isFreeAgent) return 0;
    if (initialMode === 'buy') return hints.minimumFee;
    return Math.max(50000, Math.round((player.marketValue * 0.95) / 50000) * 50000);
  });

  const [offeredSalary, setOfferedSalary] = useState<number>(() => {
    if (initialMode === 'buy') return hints.demandedSalary;
    return Math.max(2000, Math.round((player.weeklySalary * 1.1) / 500) * 500);
  });

  const [dealClosed, setDealClosed] = useState(false);
  const [lockedOut, setLockedOut] = useState(false);
  const [latestCounter, setLatestCounter] = useState<{ fee: number; salary: number } | null>(null);
  const [history, setHistory] = useState<NegotiationEntry[]>([
    {
      id: 'init',
      sender: 'system',
      title: isFreeAgent ? 'Negociação de Passe Livre' : `Mesa aberta com ${sellingClub?.name}`,
      body: isFreeAgent
        ? `${player.name} está sem clube. Defina o salário mensal e envie a proposta de contrato.`
        : `Defina o valor de transferência e salário mensal que deseja enviar para ${sellingClub?.shortName}.`,
    },
  ]);

  const sellerLabel = sellingClub ? sellingClub.shortName : 'Estafe do Atleta';

  const sendProposal = (feeToTry: number, salaryToTry: number) => {
    if (dealClosed || lockedOut) return;

    const cleanFee = isFreeAgent ? 0 : Math.max(0, Math.round(feeToTry));
    const cleanSalary = Math.max(1500, Math.round(salaryToTry));

    const userMsg: NegotiationEntry = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      title: `Proposta enviada por ${buyingClub.shortName}`,
      body: isFreeAgent
        ? `Salário mensal: ${formatCurrency(cleanSalary, currencySymbol)}/mês (Passe livre)`
        : `Passe: ${formatCurrency(cleanFee, currencySymbol)} · Salário: ${formatCurrency(cleanSalary, currencySymbol)}/mês`,
    };

    if (cleanFee > buyingClub.budget) {
      setHistory((prev) => [
        ...prev,
        userMsg,
        {
          id: `sys_${Date.now()}`,
          sender: 'system',
          title: 'Bloqueio Financeiro',
          body: `Seu caixa atual (${formatCurrency(buyingClub.budget, currencySymbol)}) não cobre o valor de ${formatCurrency(cleanFee, currencySymbol)}. Reduza o valor para enviar.`,
        },
      ]);
      return;
    }

    const res = evaluatePurchaseOffer({
      player,
      buyingClub,
      sellingClub,
      allPlayers,
      offeredFee: cleanFee,
      offeredSalary: cleanSalary,
      seasonState,
      currentDate: `${seasonState.seasonYear || 2027}-02-01`,
    });

    if (res.accepted) {
      setDealClosed(true);
      setLatestCounter(null);
      setHistory((prev) => [
        ...prev,
        userMsg,
        {
          id: `c_${Date.now()}`,
          sender: 'club',
          title: `${sellerLabel} aceitou a proposta`,
          body: `${res.reason} ${player.name} assina com o ${buyingClub.shortName} por ${formatCurrency(cleanFee, currencySymbol)} (${formatCurrency(cleanSalary, currencySymbol)}/mês).`,
        },
      ]);
      onCompleteDeal(player, cleanFee, cleanSalary);
      return;
    }

    onRejectedBid?.(player.id, res.reason);
    if (res.lockedOut) {
      setLockedOut(true);
    }

    setLatestCounter(res.counterOffer && !res.lockedOut ? res.counterOffer : null);
    setHistory((prev) => [
      ...prev,
      userMsg,
      {
        id: `c_${Date.now()}`,
        sender: 'club',
        title: res.lockedOut
          ? `${sellerLabel} encerrou as conversas`
          : `Resposta de ${sellerLabel}`,
        body: res.reason,
        counterOffer: res.counterOffer && !res.lockedOut ? res.counterOffer : undefined,
      },
    ]);
  };

  const handleAcceptCounter = () => {
    if (!latestCounter || dealClosed) return;
    const nextFee = isFreeAgent ? 0 : latestCounter.fee;
    const nextSal = latestCounter.salary;
    setOfferedFee(nextFee);
    setOfferedSalary(nextSal);
    sendProposal(nextFee, nextSal);
  };

  const applyFeePreset = (mult: number) => {
    if (isFreeAgent) return;
    const base = player.marketValue || 500_000;
    const val = Math.max(50_000, Math.round((base * mult) / 50_000) * 50_000);
    setOfferedFee(val);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 sm:p-5">
      <div className="w-full max-w-2xl rounded-xl border border-white/15 club-workspace-bg text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 club-card-header px-5 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            {sellingClub && (
              <ClubBadge
                crest={sellingClub.crest}
                shortName={sellingClub.shortName}
                clubId={sellingClub.id}
                size={28}
              />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold club-text-accent">
                Negociação Oficial · {player.primaryPosition} · OVR {player.overall}
              </p>
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-display text-xl font-bold text-white truncate">
                  {player.name} ({sellingClub ? sellingClub.name : 'Passe Livre'})
                </h2>
                <PlayerStarBadge tier={player.starTier} size={15} />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 club-card p-1.5 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Fechar negociação"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          {/* Financial Summary Row */}
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-lg border border-white/10 club-card px-3 py-2">
              <span className="text-[11px] text-slate-400 block">Seu Caixa</span>
              <strong className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                {formatCurrency(buyingClub.budget, currencySymbol)}
              </strong>
            </div>
            <div className="rounded-lg border border-white/10 club-card px-3 py-2">
              <span className="text-[11px] text-slate-400 block">Valor de Mercado</span>
              <strong className="font-mono text-sm font-bold text-white tabular-nums">
                {isFreeAgent ? 'Livre' : formatCurrency(player.marketValue, currencySymbol)}
              </strong>
            </div>
            <div className="rounded-lg border border-white/10 club-card px-3 py-2">
              <span className="text-[11px] text-slate-400 block">Salário Atual</span>
              <strong className="font-mono text-sm font-bold text-slate-200 tabular-nums">
                {formatCurrency(player.weeklySalary, currencySymbol)}/mês
              </strong>
            </div>
          </div>

          {/* Hints */}
          {(hints.isKeyStarter || hints.isRival || hints.isUntouchableWonderkid || isListed) && (
            <div className="rounded-lg border border-white/10 club-card px-3.5 py-2 text-xs text-slate-300 flex flex-wrap gap-x-4 gap-y-1">
              {isListed && <span className="text-emerald-300 font-semibold">Listado para venda</span>}
              {hints.isKeyStarter && <span className="text-amber-300 font-semibold">Titular importante</span>}
              {hints.isRival && <span className="text-red-300 font-semibold">Rival direto (ágio aplicado)</span>}
              {hints.isUntouchableWonderkid && (
                <span className="text-amber-400 font-semibold">Joia da base (alta exigência)</span>
              )}
            </div>
          )}

          {/* Offer Inputs */}
          {!dealClosed && !lockedOut && (
            <div className="rounded-lg border border-white/10 club-card p-4 space-y-3.5">
              {!isFreeAgent && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-200">
                      Valor da Transferência ({currencySymbol})
                    </label>
                    <span className="font-mono text-xs font-bold club-text-accent tabular-nums">
                      {formatCurrency(offeredFee, currencySymbol)}
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={offeredFee}
                    onChange={(e) => setOfferedFee(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-lg border border-white/15 club-workspace-bg club-focus px-3 py-2 font-mono text-sm font-bold text-white tabular-nums"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {[
                      { label: '-15%', mult: 0.85 },
                      { label: 'Mercado', mult: 1.0 },
                      { label: '+15%', mult: 1.15 },
                      { label: '+35%', mult: 1.35 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => applyFeePreset(p.mult)}
                        className="rounded border border-white/15 club-workspace-bg px-2.5 py-1 text-[11px] font-semibold text-slate-200 club-hover-border hover:text-white cursor-pointer"
                      >
                        {p.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setOfferedFee(hints.minimumFee)}
                      className="rounded border club-btn-soft px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                    >
                      Pedida estimada ({formatCurrency(hints.minimumFee, currencySymbol)})
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-200">
                    Salário Mensal Oferecido ({currencySymbol})
                  </label>
                  <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                    {formatCurrency(offeredSalary, currencySymbol)}/mês
                  </span>
                </div>
                <input
                  type="number"
                  min={1500}
                  step={1000}
                  value={offeredSalary}
                  onChange={(e) => setOfferedSalary(Math.max(1500, Number(e.target.value)))}
                  className="w-full rounded-lg border border-white/15 club-workspace-bg club-focus px-3 py-2 font-mono text-sm font-bold text-white tabular-nums"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {[
                    { label: 'Atual', mult: 1.0 },
                    { label: '+15%', mult: 1.15 },
                    { label: '+30%', mult: 1.3 },
                  ].map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() =>
                        setOfferedSalary(
                          Math.max(1500, Math.round((player.weeklySalary * s.mult) / 500) * 500)
                        )
                      }
                      className="rounded border border-white/15 club-workspace-bg px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-amber-500/60 hover:text-white cursor-pointer"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => sendProposal(offeredFee, offeredSalary)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg club-btn-primary px-4 py-2.5 text-xs font-bold cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {isFreeAgent ? 'Enviar Proposta de Contrato' : `Enviar Proposta ao ${sellingClub?.shortName}`}
              </button>
            </div>
          )}

          {/* Counter-Offer Quick Action */}
          {latestCounter && !dealClosed && !lockedOut && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 text-xs">
                <p className="font-bold text-amber-300 flex items-center gap-1.5">
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Contraproposta recebida de {sellerLabel}
                </p>
                <p className="text-slate-200 font-mono tabular-nums">
                  {isFreeAgent
                    ? `Salário pedido: ${formatCurrency(latestCounter.salary, currencySymbol)}/mês`
                    : `Passe: ${formatCurrency(latestCounter.fee, currencySymbol)} · Salário: ${formatCurrency(latestCounter.salary, currencySymbol)}/mês`}
                </p>
              </div>
              <button
                type="button"
                disabled={!isFreeAgent && latestCounter.fee > buyingClub.budget}
                onClick={handleAcceptCounter}
                className="rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-amber-400 disabled:opacity-45 cursor-pointer"
              >
                Aceitar Contraproposta
              </button>
            </div>
          )}

          {/* Negotiation Thread / Club Responses */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              Histórico da Negociação e Respostas
            </h3>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {[...history].reverse().map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                    entry.sender === 'user'
                      ? 'club-border-accent club-bg-soft text-slate-100'
                      : entry.sender === 'club'
                      ? dealClosed && entry.id === history[history.length - 1]?.id
                        ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-100'
                        : 'border-amber-500/30 club-card text-slate-200'
                      : 'border-white/10 club-workspace-bg text-slate-300'
                  }`}
                >
                  <p className="font-bold text-white mb-0.5">{entry.title}</p>
                  <p className="leading-relaxed">{entry.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 club-card-header px-5 py-3 text-xs">
          {dealClosed ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Transferência confirmada no elenco!
            </span>
          ) : (
            <span className="text-slate-400">
              Ajuste os valores e envie uma proposta para receber a resposta do clube.
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 club-card px-4 py-1.5 font-bold text-white hover:brightness-125 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
