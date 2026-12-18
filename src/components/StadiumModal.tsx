import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Coins, Wrench, X } from 'lucide-react';
import { Club, Country } from '../types/game';
import {
  computeAverageTicketPrice,
  getDefaultStadiumSectors,
  getSuggestedTicketPrices,
} from '../data/clubsAndPlayers';
import { formatCurrency } from '../utils/formatters';
import { soundEngine } from '../utils/soundEngine';
import stadiumBackdrop from '../assets/images/stadium_hero_backdrop_1797031003799.jpg';

interface StadiumModalProps {
  club: Club;
  country?: Country;
  weeklyWageTotal: number;
  isModal?: boolean;
  onSaveClub: (updatedClub: Club, notice?: string) => void;
  onClose?: () => void;
}

type SectorKey = 'geral' | 'arquibancada' | 'cadeira' | 'camarote';

const SECTOR_META: { key: SectorKey; label: string; costPerSeat: number }[] = [
  { key: 'geral', label: 'Geral', costPerSeat: 420 },
  { key: 'arquibancada', label: 'Arquibancada', costPerSeat: 680 },
  { key: 'cadeira', label: 'Cadeira', costPerSeat: 1200 },
  { key: 'camarote', label: 'Camarote', costPerSeat: 2600 },
];

const EXPAND_STEPS = [1000, 2500, 5000, 10000];

export const StadiumModal: React.FC<StadiumModalProps> = ({
  club,
  country,
  weeklyWageTotal,
  isModal = false,
  onSaveClub,
  onClose,
}) => {
  const [showExpander, setShowExpander] = useState(false);
  const [expandSector, setExpandSector] = useState<SectorKey>('arquibancada');
  const [expandSeats, setExpandSeats] = useState<number>(2500);

  const currencySymbol = country?.currencySymbol || 'R$';

  const sectors = useMemo(
    () => club.stadiumSectors || getDefaultStadiumSectors(club.stadiumCapacity),
    [club.stadiumSectors, club.stadiumCapacity]
  );

  const suggestedPrices = useMemo(
    () => getSuggestedTicketPrices({ countryId: club.countryId, reputation: club.reputation }),
    [club.countryId, club.reputation]
  );

  const prices = useMemo(
    () => club.ticketPrices || { ...suggestedPrices },
    [club.ticketPrices, suggestedPrices]
  );

  const totalSeats =
    sectors.geral + sectors.arquibancada + sectors.cadeira + sectors.camarote;

  const avgTicket = computeAverageTicketPrice(sectors, prices);

  const selectedSectorMeta = SECTOR_META.find((s) => s.key === expandSector)!;
  const expandCost = selectedSectorMeta.costPerSeat * expandSeats;
  const canAffordExpand = club.budget >= expandCost;

  const handleUpdatePrice = (key: SectorKey, nextVal: number) => {
    const clamped = Math.max(1, Math.min(1500, Math.round(nextVal)));
    const nextPrices = {
      ...prices,
      [key]: clamped,
      useSuggested: false,
    };
    const nextAvg = computeAverageTicketPrice(sectors, nextPrices);
    onSaveClub({
      ...club,
      ticketPrices: nextPrices,
      ticketPrice: nextAvg,
    });
  };

  const handleToggleSuggested = (checked: boolean) => {
    soundEngine.playMenuConfirm();
    const nextPrices = checked
      ? { ...suggestedPrices, useSuggested: true }
      : { ...prices, useSuggested: false };
    const nextAvg = computeAverageTicketPrice(sectors, nextPrices);
    onSaveClub(
      {
        ...club,
        ticketPrices: nextPrices,
        ticketPrice: nextAvg,
      },
      checked ? 'Preços sugeridos aplicados aos setores do estádio.' : undefined
    );
  };

  const handleConfirmExpand = () => {
    if (!canAffordExpand) return;
    soundEngine.playMenuConfirm();
    const nextSectors = {
      ...sectors,
      [expandSector]: sectors[expandSector] + expandSeats,
    };
    const nextCap =
      nextSectors.geral +
      nextSectors.arquibancada +
      nextSectors.cadeira +
      nextSectors.camarote;
    const nextAvg = computeAverageTicketPrice(nextSectors, prices);
    onSaveClub(
      {
        ...club,
        budget: club.budget - expandCost,
        stadiumSectors: nextSectors,
        stadiumCapacity: nextCap,
        ticketPrice: nextAvg,
      },
      `Obra concluída: +${expandSeats.toLocaleString('pt-BR')} lugares em ${selectedSectorMeta.label}!`
    );
    setShowExpander(false);
  };

  const content = (
    <div className="ps2-panel w-full max-w-3xl overflow-hidden rounded-sm shadow-2xl">
      {/* PS2 Broadcast Stadium Header */}
      <div className="ps2-header-bar flex items-center justify-between px-4 py-2.5">
        <h2 className="font-display text-lg sm:text-xl font-black uppercase italic text-amber-300 tracking-wide truncate">
          {club.stadiumName} · {totalSeats.toLocaleString('pt-BR')} lugares
        </h2>
        {onClose && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuBack();
              onClose();
            }}
            className="h-7 px-3 flex items-center justify-center rounded-sm border border-slate-500/70 bg-slate-900/80 text-xs font-extrabold uppercase text-slate-200 hover:bg-slate-800 hover:text-white cursor-pointer shrink-0"
            aria-label="Fechar janela do estádio"
          >
            Fechar
          </button>
        )}
      </div>

      {/* Classic Stadium Photo Backdrop Body */}
      <div className="relative p-4 sm:p-6">
        <img
          src={stadiumBackdrop}
          alt={club.stadiumName}
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 club-workspace-bg opacity-80" />

        <div className="relative z-10 space-y-4">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* LEFT: CAPACIDADE ATUAL */}
            <div className="ps2-panel-dark rounded-sm p-4 flex flex-col justify-between space-y-4">
              <div>
                <h3 className="font-display text-base font-extrabold tracking-wider text-amber-300 uppercase border-b border-white/15 pb-1.5 mb-3">
                  CAPACIDADE ATUAL
                </h3>
                <div className="space-y-2 text-sm font-bold">
                  {SECTOR_META.map((sec) => (
                    <div key={sec.key} className="flex items-center justify-between">
                      <span className="text-slate-100">{sec.label}:</span>
                      <span className="font-mono text-amber-300 tabular-nums">
                        {sectors[sec.key].toLocaleString('pt-BR')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuHover();
                  setShowExpander((v) => !v);
                }}
                className="ps2-action-gold w-full inline-flex items-center justify-center gap-2 rounded-sm px-3 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
              >
                <Wrench className="h-3.5 w-3.5" />
                {showExpander ? 'Ocultar Expansão' : 'Expandir Estádio'}
              </button>
            </div>

            {/* RIGHT: PREÇO DOS INGRESSOS */}
            <div className="ps2-panel-dark rounded-sm p-4 flex flex-col justify-between space-y-4">
              <div>
                <h3 className="font-display text-base font-extrabold tracking-wider club-text-accent uppercase border-b border-white/15 pb-1.5 mb-3">
                  PREÇO DOS INGRESSOS
                </h3>
                <div className="space-y-2">
                  {SECTOR_META.map((sec) => {
                    const val = prices[sec.key];
                    return (
                      <div key={sec.key} className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-100">{sec.label}:</span>
                        <div className="flex items-center border border-slate-500 bg-white rounded-sm overflow-hidden">
                          <input
                            type="number"
                            min={1}
                            max={1500}
                            value={val}
                            onChange={(e) => handleUpdatePrice(sec.key, Number(e.target.value))}
                            className="w-12 px-1.5 py-0.5 text-right font-mono text-xs font-bold text-[#0F172A] focus:outline-none"
                          />
                          <div className="flex flex-col border-l border-slate-300 bg-slate-100">
                            <button
                              type="button"
                              onClick={() => handleUpdatePrice(sec.key, val + 1)}
                              className="px-1 py-0 text-[#0F172A] hover:bg-slate-200 cursor-pointer leading-none"
                              aria-label={`Aumentar ${sec.label}`}
                            >
                              <ChevronUp className="h-2.5 w-2.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdatePrice(sec.key, val - 1)}
                              className="px-1 py-0 text-[#0F172A] hover:bg-slate-200 border-t border-slate-300 cursor-pointer leading-none"
                              aria-label={`Diminuir ${sec.label}`}
                            >
                              <ChevronDown className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 text-right border-t border-white/15 pt-2.5">
                <p className="text-[11px] font-semibold text-slate-200 font-mono">
                  Preços sugeridos: G:{suggestedPrices.geral}; A:{suggestedPrices.arquibancada}; Cd:
                  {suggestedPrices.cadeira}; Cm:{suggestedPrices.camarote}
                </p>
                <label className="inline-flex items-center justify-end gap-2 text-xs font-semibold text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prices.useSuggested}
                    onChange={(e) => handleToggleSuggested(e.target.checked)}
                    className="h-3.5 w-3.5 accent-emerald-500 cursor-pointer"
                  />
                  Usar sempre os preços sugeridos
                </label>
              </div>
            </div>
          </div>

          {/* Interactive Stadium Sector Expansion Builder */}
          {showExpander && (
            <div className="ps2-panel rounded-sm border-amber-400/50 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2">
                <span className="font-bold text-amber-300">
                  Projeto de Ampliação · Caixa Atual:{' '}
                  <span className={`font-mono ${club.budget >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatCurrency(club.budget, currencySymbol)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowExpander(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-slate-300 font-semibold mb-1.5">Setor para ampliar:</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SECTOR_META.map((sec) => (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuHover();
                          setExpandSector(sec.key);
                        }}
                        className={`rounded-sm px-2.5 py-1.5 font-semibold cursor-pointer ${
                          expandSector === sec.key
                            ? 'ps2-action-gold font-bold'
                            : 'ps2-panel-dark text-slate-300 hover:text-white'
                        }`}
                      >
                        {sec.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-slate-300 font-semibold mb-1.5">Novos assentos:</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {EXPAND_STEPS.map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuHover();
                          setExpandSeats(qty);
                        }}
                        className={`rounded-sm px-2 py-1.5 font-mono font-bold cursor-pointer ${
                          expandSeats === qty
                            ? 'ps2-action-primary text-white'
                            : 'ps2-panel-dark text-slate-300 hover:text-white'
                        }`}
                      >
                        +{(qty / 1000).toFixed(qty === 2500 ? 1 : 0)}k
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
                <div>
                  <span className="text-slate-400">Custo da obra: </span>
                  <span
                    className={`font-mono font-bold ${
                      canAffordExpand ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {formatCurrency(expandCost, currencySymbol)}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!canAffordExpand}
                  onClick={handleConfirmExpand}
                  className="ps2-action-primary inline-flex items-center gap-1.5 rounded-sm px-4 py-2 font-extrabold uppercase tracking-wider text-white disabled:opacity-45 cursor-pointer"
                >
                  <Coins className="h-3.5 w-3.5" />
                  {canAffordExpand ? 'Confirmar Ampliação' : 'Caixa Insuficiente'}
                </button>
              </div>
            </div>
          )}

          {/* Compact Financial Footer */}
          <div className="ps2-panel-dark rounded-sm grid grid-cols-2 gap-2 sm:grid-cols-4 px-3 py-2.5 text-[11px]">
            <div>
              <span className="text-slate-400 block">Caixa do Clube</span>
              <span className={`font-mono font-bold tabular-nums ${club.budget >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {formatCurrency(club.budget, currencySymbol)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Folha / Teto Mensal</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {formatCurrency(weeklyWageTotal, currencySymbol)} /{' '}
                {formatCurrency(club.wageBudgetWeekly, currencySymbol)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Ticket Médio Ponderado</span>
              <span className="font-mono font-bold text-amber-300 tabular-nums">
                {currencySymbol} {avgTicket}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Torcida Estimada</span>
              <span className="font-mono font-semibold text-slate-200 tabular-nums">
                {club.fanCount.toLocaleString('pt-BR')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 overflow-y-auto">
        {content}
      </div>
    );
  }

  return <div className="flex justify-center">{content}</div>;
};
