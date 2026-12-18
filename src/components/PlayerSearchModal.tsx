import React, { useDeferredValue, useMemo, useState } from 'react';
import { Club, Player, PositionCode, SeasonState } from '../types/game';
import { COUNTRIES } from '../data/countriesAndLeagues';
import { formatCurrency } from '../utils/formatters';
import { getClubTheme } from '../utils/clubTheme';
import { evaluateLoanRequest } from '../utils/transferEngine';
import { TransferNegotiationModal } from './TransferNegotiationModal';
import { PlayerStarBadge } from './PlayerStarBadge';
import { PlayerDetailsModal } from './PlayerDetailsModal';

interface PlayerSearchModalProps {
  clubs: Club[];
  players: Player[];
  seasonState: SeasonState;
  userClub: Club | null;
  currencySymbol: string;
  onBuyPlayer: (player: Player, fee: number, weeklySalary: number) => void;
  onLoanPlayer: (player: Player, fee: number) => void;
  onOpenMarketTab: (tab: 'buy' | 'sell' | 'history') => void;
  onClose: () => void;
  onRejectedBid?: (playerId: string, reason: string) => void;
}

const CHAR_OPTIONS = [
  'Qualquer',
  'Passe',
  'Finalização',
  'Drible',
  'Marcação',
  'Cruzamento',
  'Goleiro',
  'Velocidade',
  'Resistência',
] as const;

type CharOption = (typeof CHAR_OPTIONS)[number];

function matchesCharacteristic(p: Player, ch: CharOption): boolean {
  if (ch === 'Qualquer') return true;
  if (ch === 'Passe') return p.attributes.technical.passing >= 68;
  if (ch === 'Finalização') return p.attributes.technical.finishing >= 68;
  if (ch === 'Drible') return p.attributes.technical.dribbling >= 68;
  if (ch === 'Marcação') return p.attributes.technical.marking >= 68;
  if (ch === 'Cruzamento') return p.attributes.technical.crossing >= 68;
  if (ch === 'Goleiro') return p.primaryPosition === 'GOL' && p.overall >= 60;
  if (ch === 'Velocidade') return p.attributes.physical.pace >= 72;
  if (ch === 'Resistência') return p.attributes.physical.stamina >= 72;
  return true;
}

function getPosLetter(pos: PositionCode): string {
  if (pos === 'GOL') return 'G';
  if (pos === 'LD' || pos === 'LE') return 'L';
  if (pos === 'ZAG') return 'Z';
  if (pos === 'VOL' || pos === 'MC' || pos === 'MEI') return 'M';
  return 'A';
}

function getTopCharsLabel(p: Player): string {
  if (p.primaryPosition === 'GOL') return 'DPe/Col';
  const items = [
    { k: 'Pas', v: p.attributes.technical.passing },
    { k: 'Fin', v: p.attributes.technical.finishing },
    { k: 'Dri', v: p.attributes.technical.dribbling },
    { k: 'Mar', v: p.attributes.technical.marking },
    { k: 'Cru', v: p.attributes.technical.crossing },
    { k: 'Vel', v: p.attributes.physical.pace },
  ].sort((a, b) => b.v - a.v);
  return `${items[0].k}/${items[1].k}`;
}

export const PlayerSearchModal: React.FC<PlayerSearchModalProps> = ({
  clubs,
  players,
  seasonState,
  userClub,
  currencySymbol,
  onBuyPlayer,
  onLoanPlayer,
  onOpenMarketTab,
  onClose,
  onRejectedBid,
}) => {
  const theme = useMemo(() => getClubTheme(userClub), [userClub]);
  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);

  const [nameQuery, setNameQuery] = useState('');
  const deferredNameQuery = useDeferredValue(nameQuery);
  const [positionFilter, setPositionFilter] = useState<'Qualquer' | PositionCode>('Qualquer');
  const [footFilter, setFootFilter] = useState<'Qualquer' | Player['preferredFoot']>('Qualquer');
  const [minForce, setMinForce] = useState(1);
  const [maxForce, setMaxForce] = useState(100);
  const [minAge, setMinAge] = useState(16);
  const [maxAge, setMaxAge] = useState(45);
  const [char1, setChar1] = useState<CharOption>('Qualquer');
  const [char2, setChar2] = useState<CharOption>('Qualquer');
  const [nationalityFilter, setNationalityFilter] = useState('Qualquer');
  const [countryPlayingFilter, setCountryPlayingFilter] = useState('Qualquer');
  const [valueTier, setValueTier] = useState<'Qualquer' | '5M' | '25M' | '100M' | '100M+'>('Qualquer');
  const [onlyStar, setOnlyStar] = useState(false);
  const [onlyTopWorld, setOnlyTopWorld] = useState(false);
  const [onlyForSale, setOnlyForSale] = useState(false);
  const [onlyLoanable, setOnlyLoanable] = useState(false);

  const [hasSearched, setHasSearched] = useState(true);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showNegotiation, setShowNegotiation] = useState(false);
  const [negotiationMode, setNegotiationMode] = useState<'buy' | 'offer'>('offer');
  const [detailsPlayerId, setDetailsPlayerId] = useState<string | null>(null);

  const nationalities = useMemo(() => {
    const set = new Set<string>();
    players.forEach((p) => set.add(p.nationality));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [players]);

  const transferListedSet = useMemo(
    () => new Set(seasonState.transferListedIds),
    [seasonState.transferListedIds]
  );

  const searchResults = useMemo(() => {
    if (!hasSearched) return [];
    const q = deferredNameQuery.trim().toLowerCase();
    const out: Player[] = [];
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (q && !p.name.toLowerCase().includes(q)) continue;
      if (positionFilter !== 'Qualquer' && p.primaryPosition !== positionFilter) continue;
      if (footFilter !== 'Qualquer' && p.preferredFoot !== footFilter) continue;
      if (p.overall < minForce || p.overall > maxForce) continue;
      if (p.age < minAge || (maxAge < 45 && p.age > maxAge)) continue;
      if (!matchesCharacteristic(p, char1) || !matchesCharacteristic(p, char2)) continue;
      if (nationalityFilter !== 'Qualquer' && p.nationality !== nationalityFilter) continue;
      if (countryPlayingFilter === 'LIVRE') {
        if (p.clubId !== null) continue;
      } else if (countryPlayingFilter !== 'Qualquer') {
        const club = p.clubId ? clubsMap.get(p.clubId) : null;
        if (!club || club.countryId !== countryPlayingFilter) continue;
      }
      if (valueTier === '5M' && p.marketValue > 5_000_000) continue;
      if (valueTier === '25M' && p.marketValue > 25_000_000) continue;
      if (valueTier === '100M' && p.marketValue > 100_000_000) continue;
      if (valueTier === '100M+' && p.marketValue < 100_000_000) continue;
      if (onlyStar && (!p.starTier || p.starTier === 'none')) continue;
      if (onlyTopWorld && p.overall < 82) continue;
      if (onlyForSale && !transferListedSet.has(p.id) && p.clubId !== null) continue;
      if (onlyLoanable && (p.age > 24 || p.clubId === null || p.clubId === userClub?.id)) continue;

      out.push(p);
    }
    return out.sort((a, b) => b.overall - a.overall).slice(0, 80);
  }, [
    hasSearched,
    players,
    deferredNameQuery,
    positionFilter,
    footFilter,
    minForce,
    maxForce,
    minAge,
    maxAge,
    char1,
    char2,
    nationalityFilter,
    countryPlayingFilter,
    valueTier,
    onlyStar,
    onlyTopWorld,
    onlyForSale,
    onlyLoanable,
    clubsMap,
    transferListedSet,
    userClub?.id,
  ]);

  const selectedPlayer = useMemo(
    () => searchResults.find((p) => p.id === selectedPlayerId) || searchResults[0] || null,
    [searchResults, selectedPlayerId]
  );

  const handleReset = () => {
    setNameQuery('');
    setPositionFilter('Qualquer');
    setFootFilter('Qualquer');
    setMinForce(1);
    setMaxForce(100);
    setMinAge(16);
    setMaxAge(45);
    setChar1('Qualquer');
    setChar2('Qualquer');
    setNationalityFilter('Qualquer');
    setCountryPlayingFilter('Qualquer');
    setValueTier('Qualquer');
    setOnlyStar(false);
    setOnlyTopWorld(false);
    setOnlyForSale(false);
    setOnlyLoanable(false);
    setFeedback(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="w-full max-w-5xl border-2 border-white/20 club-workspace-bg text-white shadow-2xl overflow-hidden flex flex-col max-h-[93vh]">
        {/* Top Filter Panel (procurar_87cc0cfc.png) */}
        <div className="p-4 space-y-3 border-b border-white/15 relative">
          <div className="flex items-center justify-between gap-2 pb-1">
            <span className="text-xs font-bold uppercase tracking-wide club-text-accent">
              Procurar Jogadores
            </span>
            <button
              type="button"
              onClick={onClose}
              className="h-6 w-11 flex items-center justify-center rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-300 text-xs font-bold text-[#0F172A] shadow cursor-pointer"
            >
              X
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
            {/* Left Filters (Nome, Posição, Lado, Força, Idade) */}
            <div className="md:col-span-6 space-y-2.5">
              <div>
                <label className="block font-semibold mb-1">Nome:</label>
                <input
                  type="text"
                  value={nameQuery}
                  onChange={(e) => setNameQuery(e.target.value)}
                  placeholder="Digite o nome do atleta..."
                  className="w-full rounded-sm border border-slate-500 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Posição:</label>
                  <select
                    value={positionFilter}
                    onChange={(e) => setPositionFilter(e.target.value as 'Qualquer' | PositionCode)}
                    className="w-full rounded-sm border border-slate-500 bg-white px-2 py-1 text-xs font-semibold text-[#0F172A]"
                  >
                    <option value="Qualquer">Qualquer</option>
                    {(['GOL', 'ZAG', 'LD', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA'] as PositionCode[]).map(
                      (pos) => (
                        <option key={pos} value={pos}>
                          {pos}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Lado:</label>
                  <select
                    value={footFilter}
                    onChange={(e) =>
                      setFootFilter(e.target.value as 'Qualquer' | Player['preferredFoot'])
                    }
                    className="w-full rounded-sm border border-slate-500 bg-white px-2 py-1 text-xs font-semibold text-[#0F172A]"
                  >
                    <option value="Qualquer">Qualquer</option>
                    <option value="Direito">Direito</option>
                    <option value="Esquerdo">Esquerdo</option>
                    <option value="Ambidestro">Ambidestro</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Força:</span>
                    <span className="font-mono club-text-accent">
                      {minForce} - {maxForce}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="range"
                      min={1}
                      max={99}
                      value={minForce}
                      onChange={(e) => setMinForce(Math.min(maxForce, Number(e.target.value)))}
                      className="w-full club-range"
                    />
                    <input
                      type="range"
                      min={2}
                      max={100}
                      value={maxForce}
                      onChange={(e) => setMaxForce(Math.max(minForce, Number(e.target.value)))}
                      className="w-full club-range"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Idade:</span>
                    <span className="font-mono club-text-accent">
                      {minAge} - {maxAge >= 45 ? '45+' : maxAge}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="range"
                      min={16}
                      max={44}
                      value={minAge}
                      onChange={(e) => setMinAge(Math.min(maxAge, Number(e.target.value)))}
                      className="w-full club-range"
                    />
                    <input
                      type="range"
                      min={17}
                      max={45}
                      value={maxAge}
                      onChange={(e) => setMaxAge(Math.max(minAge, Number(e.target.value)))}
                      className="w-full club-range"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Filters (Car 1, Car 2, Nacionalidade, Atuando no, Valor + 4 checkboxes) */}
            <div className="md:col-span-6 space-y-2.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Característica 1:</label>
                  <select
                    value={char1}
                    onChange={(e) => setChar1(e.target.value as CharOption)}
                    className="w-full rounded-sm border border-slate-500 bg-white px-2 py-1 text-xs font-semibold text-[#0F172A]"
                  >
                    {CHAR_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Característica 2:</label>
                  <select
                    value={char2}
                    onChange={(e) => setChar2(e.target.value as CharOption)}
                    className="w-full rounded-sm border border-slate-500 bg-white px-2 py-1 text-xs font-semibold text-[#0F172A]"
                  >
                    {CHAR_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Nacionalidade:</label>
                  <select
                    value={nationalityFilter}
                    onChange={(e) => setNationalityFilter(e.target.value)}
                    className="w-full rounded-sm border border-slate-500 bg-white px-2 py-1 text-xs font-semibold text-[#0F172A]"
                  >
                    <option value="Qualquer">Qualquer</option>
                    {nationalities.map((nat) => (
                      <option key={nat} value={nat}>
                        {nat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Atuando no:</label>
                  <select
                    value={countryPlayingFilter}
                    onChange={(e) => setCountryPlayingFilter(e.target.value)}
                    className="w-full rounded-sm border border-slate-500 bg-white px-2 py-1 text-xs font-semibold text-[#0F172A]"
                  >
                    <option value="Qualquer">Qualquer</option>
                    <option value="LIVRE">Sem Clube (Livre)</option>
                    {COUNTRIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block font-semibold mb-1">Valor:</label>
                  <select
                    value={valueTier}
                    onChange={(e) => setValueTier(e.target.value as typeof valueTier)}
                    className="w-full rounded-sm border border-slate-500 bg-white px-2 py-1 text-xs font-semibold text-[#0F172A]"
                  >
                    <option value="Qualquer">Qualquer</option>
                    <option value="5M">Até R$ 5 milhões</option>
                    <option value="25M">Até R$ 25 milhões</option>
                    <option value="100M">Até R$ 100 milhões</option>
                    <option value="100M+">Acima de R$ 100 milhões</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-semibold">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyStar}
                      onChange={(e) => setOnlyStar(e.target.checked)}
                    />
                    estrela
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyTopWorld}
                      onChange={(e) => setOnlyTopWorld(e.target.checked)}
                    />
                    Top Mundial
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyForSale}
                      onChange={(e) => setOnlyForSale(e.target.checked)}
                    />
                    À venda
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyLoanable}
                      onChange={(e) => setOnlyLoanable(e.target.checked)}
                    />
                    Empréstimo
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Resetar filtros & Procurar buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-200 px-4 py-1 text-xs font-bold text-[#0F172A] shadow cursor-pointer"
            >
              Resetar filtros
            </button>
            <button
              type="button"
              onClick={() => setHasSearched(true)}
              className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-200 px-8 py-1 text-xs font-bold text-[#0F172A] shadow cursor-pointer"
            >
              Procurar ({searchResults.length})
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMarketTab('sell');
              }}
              className="rounded-sm px-3 py-1 text-xs font-bold shadow cursor-pointer"
              style={{ backgroundColor: theme.primaryButtonBg, color: theme.primaryButtonText }}
            >
              Vender / Leiloar Jogadores
            </button>
          </div>
        </div>

        {/* White Results Table */}
        <div className="flex-1 min-h-[240px] bg-white text-[#0F172A] overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-[#E2E8F0] border-b border-slate-400 text-[#0F172A]">
              <tr>
                <th className="px-2 py-1 border-r border-slate-300 text-center w-7">P</th>
                <th className="px-2 py-1 border-r border-slate-300 text-center w-14">País</th>
                <th className="px-2 py-1 border-r border-slate-300">Nome</th>
                <th className="px-2 py-1 border-r border-slate-300">Time</th>
                <th className="px-1.5 py-1 border-r border-slate-300 text-center">L</th>
                <th className="px-1.5 py-1 border-r border-slate-300 text-center">F</th>
                <th className="px-2 py-1 border-r border-slate-300 text-right">Salário</th>
                <th className="px-2 py-1 border-r border-slate-300 text-right">Valor</th>
                <th className="px-2 py-1 border-r border-slate-300">Car.</th>
                <th className="px-1.5 py-1 border-r border-slate-300 text-center">GC</th>
                <th className="px-1.5 py-1 border-r border-slate-300 text-center">Idade</th>
                <th className="px-1.5 py-1 border-r border-slate-300 text-center">V</th>
                <th className="px-1.5 py-1 text-center">E</th>
              </tr>
            </thead>
            <tbody>
              {searchResults.map((p) => {
                const club = p.clubId ? clubsMap.get(p.clubId) : null;
                const isSel = selectedPlayer?.id === p.id;
                const stats = seasonState.playerStats[p.id];
                const isForSale = transferListedSet.has(p.id) || !p.clubId;
                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPlayerId(p.id)}
                    onDoubleClick={() => {
                      setSelectedPlayerId(p.id);
                      setDetailsPlayerId(p.id);
                    }}
                    title="Clique duas vezes para ver todos os dados do jogador"
                    className={`border-b border-slate-200 cursor-pointer ${
                      isSel ? 'bg-[#FFFF00] font-semibold' : 'hover:bg-slate-100'
                    }`}
                  >
                    <td className="px-2 py-1 text-center font-mono font-bold">
                      {getPosLetter(p.primaryPosition)}
                    </td>
                    <td className="px-2 py-1 text-center font-mono text-[10px]">
                      {p.nationality.slice(0, 3).toUpperCase()}
                    </td>
                    <td className="px-2 py-1 max-w-[175px]">
                      <div className="flex items-center gap-1 min-w-0">
                        <PlayerStarBadge tier={p.starTier} size={12} />
                        <span className="truncate">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-2 py-1 truncate max-w-[150px] text-slate-700">
                      {club ? club.name : 'Livre no Mercado'}
                    </td>
                    <td className="px-1.5 py-1 text-center font-mono">
                      {p.preferredFoot === 'Esquerdo' ? 'E' : p.preferredFoot === 'Ambidestro' ? 'A' : 'D'}
                    </td>
                    <td className="px-1.5 py-1 text-center font-mono font-bold text-slate-900">
                      {p.overall}
                    </td>
                    <td className="px-2 py-1 text-right font-mono tabular-nums">
                      {formatCurrency(p.weeklySalary, currencySymbol)}
                    </td>
                    <td className="px-2 py-1 text-right font-mono tabular-nums">
                      {formatCurrency(p.marketValue, currencySymbol)}
                    </td>
                    <td className="px-2 py-1 font-mono text-[11px]">{getTopCharsLabel(p)}</td>
                    <td className="px-1.5 py-1 text-center font-mono">{stats?.goals || 0}</td>
                    <td className="px-1.5 py-1 text-center font-mono">{p.age}</td>
                    <td className="px-1.5 py-1 text-center font-mono">
                      {isForSale ? 'S' : ''}
                    </td>
                    <td className="px-1.5 py-1 text-center font-mono">
                      {p.age <= 24 && p.clubId ? 'S' : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Action Bar */}
        <div className="club-card-header px-4 py-2.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="space-x-3">
            <span
              className={`font-mono font-bold ${
                userClub && userClub.budget < 0 ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              Caixa: {userClub ? formatCurrency(userClub.budget, currencySymbol) : '-'}
            </span>
            {feedback && <span className="font-bold text-amber-300">{feedback}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!selectedPlayer || !userClub || selectedPlayer.clubId === userClub.id || !selectedPlayer.clubId}
              onClick={() => {
                if (!selectedPlayer || !userClub || !selectedPlayer.clubId) return;
                const sellingClub = clubsMap.get(selectedPlayer.clubId);
                if (!sellingClub) return;
                const loanRes = evaluateLoanRequest({
                  player: selectedPlayer,
                  buyingClub: userClub,
                  sellingClub,
                  allPlayers: players,
                });
                if (!loanRes.accepted) {
                  setFeedback(loanRes.reason);
                  return;
                }
                onLoanPlayer(selectedPlayer, loanRes.fee);
                setFeedback(`Empréstimo de ${selectedPlayer.name} confirmado!`);
              }}
              className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-200 px-3 py-1.5 font-bold text-[#0F172A] disabled:opacity-45 cursor-pointer"
            >
              Pedir Empréstimo
            </button>
            <button
              type="button"
              disabled={!selectedPlayer || !userClub || selectedPlayer.clubId === userClub.id}
              onClick={() => {
                if (!selectedPlayer || !userClub) return;
                setFeedback(null);
                setNegotiationMode('offer');
                setShowNegotiation(true);
              }}
              className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-200 px-4 py-1.5 font-bold text-[#0F172A] disabled:opacity-45 cursor-pointer"
            >
              Negociar / Fazer Oferta
            </button>
          </div>
        </div>
      </div>

      {detailsPlayerId && (() => {
        const detailPl = players.find((pl) => pl.id === detailsPlayerId);
        if (!detailPl) return null;
        const detailClub = detailPl.clubId ? clubsMap.get(detailPl.clubId) || null : null;
        return (
          <PlayerDetailsModal
            player={detailPl}
            club={detailClub}
            userClub={userClub}
            stats={seasonState.playerStats[detailPl.id]}
            careerRecord={seasonState.careerPlayerRecords?.[detailPl.id]}
            currencySymbol={currencySymbol}
            isTransferListed={transferListedSet.has(detailPl.id) || !detailPl.clubId}
            onBuyOrOffer={(mode) => {
              setSelectedPlayerId(detailPl.id);
              setDetailsPlayerId(null);
              setFeedback(null);
              setNegotiationMode(mode);
              setShowNegotiation(true);
            }}
            onLoan={() => {
              if (!userClub || !detailPl.clubId) return;
              const sellingClub = clubsMap.get(detailPl.clubId);
              if (!sellingClub) return;
              const loanRes = evaluateLoanRequest({
                player: detailPl,
                buyingClub: userClub,
                sellingClub,
                allPlayers: players,
              });
              setDetailsPlayerId(null);
              if (!loanRes.accepted) {
                setFeedback(loanRes.reason);
                return;
              }
              onLoanPlayer(detailPl, loanRes.fee);
              setFeedback(`Empréstimo de ${detailPl.name} confirmado!`);
            }}
            onClose={() => setDetailsPlayerId(null)}
          />
        );
      })()}

      {showNegotiation && selectedPlayer && userClub && (
        <TransferNegotiationModal
          player={selectedPlayer}
          buyingClub={userClub}
          sellingClub={selectedPlayer.clubId ? clubsMap.get(selectedPlayer.clubId) || null : null}
          allPlayers={players}
          seasonState={seasonState}
          currencySymbol={currencySymbol}
          initialMode={negotiationMode}
          onCompleteDeal={(pl, agreedFee, agreedWage) => {
            onBuyPlayer(pl, agreedFee, agreedWage);
            setFeedback(
              `${pl.name} contratado por ${formatCurrency(agreedFee, currencySymbol)}!`
            );
          }}
          onRejectedBid={onRejectedBid}
          onClose={() => setShowNegotiation(false)}
        />
      )}
    </div>
  );
};
