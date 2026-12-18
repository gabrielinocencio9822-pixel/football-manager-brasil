import React, { useEffect, useMemo, useState } from 'react';
import { Club, Player, PositionCode, YouthPlayer } from '../types/game';
import { buildYouthFromRealSeeds } from '../data/realYouthAndManagers2026';
import { formatCurrency } from '../utils/formatters';
import { getClubTheme } from '../utils/clubTheme';
import { ClubBadge } from './ClubBadge';

interface YouthAcademyModalProps {
  club: Club;
  youthPlayers: YouthPlayer[];
  currencySymbol: string;
  onEnsureYouthPool: () => void;
  onPromoteYouth: (youth: YouthPlayer) => void;
  onDismissYouth: (youthId: string) => void;
  onRenameYouth: (youthId: string, nickname: string) => void;
  onClose: () => void;
}

const BRA_FIRST = [
  'Justino', 'Rodolfo', 'Rian', 'Danilo', 'Kauã', 'Breno', 'Matheus', 'Caio',
  'Luan', 'Yan', 'Enzo', 'Vitor', 'Igor', 'Gustavo', 'Pedro', 'Murilo',
];
const BRA_LAST = [
  'Chagas', 'Amarante', 'Goebel', 'Mariano', 'Simões', 'Farias', 'Bittencourt',
  'Nogueira', 'Lacerda', 'Duarte', 'Alencar', 'Moreira', 'Barroso', 'Peixoto',
];
const YOUTH_POSITIONS: PositionCode[] = ['GOL', 'LD', 'ZAG', 'MC', 'MEI', 'PD', 'ATA'];

export function generateInitialYouthForClub(
  club: Club,
  existingPlayers: Player[] = []
): YouthPlayer[] {
  const existingSeniorNames = new Set(
    existingPlayers
      .filter((p) => p.clubId === club.id)
      .map((p) => p.name.toLowerCase())
  );
  const realList = buildYouthFromRealSeeds(club, existingSeniorNames);
  const usedNames = new Set(realList.map((y) => y.name.toLowerCase()));

  if (realList.length >= 5) {
    return realList;
  }

  const seed = club.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const needed = Math.max(0, 5 - realList.length);
  const generated: YouthPlayer[] = [];
  for (let i = 0; i < needed; i++) {
    const pos = YOUTH_POSITIONS[(seed + i * 2) % YOUTH_POSITIONS.length];
    const first = BRA_FIRST[(seed + i * 3) % BRA_FIRST.length];
    const last = BRA_LAST[(seed + i * 5 + 1) % BRA_LAST.length];
    const name = `${first} ${last}`;
    if (existingSeniorNames.has(name.toLowerCase()) || usedNames.has(name.toLowerCase())) {
      continue;
    }
    usedNames.add(name.toLowerCase());
    const stars = Math.max(1, Math.min(5, ((seed + i) % 5) + 1));
    const baseOvr = Math.max(48, Math.min(72, Math.round(club.reputation * 0.72 + stars * 2.5 - 4)));
    const dev = Math.max(20, Math.min(88, 25 + ((seed * (i + 2)) % 60)));
    const age = 16 + ((seed + i) % 4);
    const car =
      pos === 'GOL'
        ? 'SGo/DPe'
        : pos === 'LD' || pos === 'LE'
        ? 'Cru/Pas'
        : pos === 'ZAG'
        ? 'Des/Vel'
        : pos === 'MC' || pos === 'MEI'
        ? 'Des/Mar'
        : 'Fin/Res';

    generated.push({
      id: `yp_${club.id}_${i}_${seed}`,
      name,
      age,
      nationality: club.countryId === 'bra' ? 'Brasil' : club.countryId === 'arg' ? 'Argentina' : 'Brasil',
      primaryPosition: pos,
      preferredFoot: i % 2 === 0 ? 'Direito' : 'Esquerdo',
      development: dev,
      potentialStars: stars,
      overall: baseOvr,
      potential: Math.min(92, baseOvr + stars * 5),
      estimatedValue: (150 + stars * 140 + dev * 3) * 1000,
      weeklySalary: 5200 + stars * 400,
      characteristics: car,
    });
  }
  return [...realList, ...generated];
}

function getPosLetter(pos: PositionCode): 'G' | 'L' | 'Z' | 'M' | 'A' {
  if (pos === 'GOL') return 'G';
  if (pos === 'LD' || pos === 'LE') return 'L';
  if (pos === 'ZAG') return 'Z';
  if (pos === 'VOL' || pos === 'MC' || pos === 'MEI') return 'M';
  return 'A';
}

export const YouthAcademyModal: React.FC<YouthAcademyModalProps> = ({
  club,
  youthPlayers,
  currencySymbol,
  onEnsureYouthPool,
  onPromoteYouth,
  onDismissYouth,
  onRenameYouth,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(youthPlayers[0]?.id || '');
  const [editingNickname, setEditingNickname] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState('');

  useEffect(() => {
    if (youthPlayers.length === 0) {
      onEnsureYouthPool();
    } else if (!youthPlayers.some((y) => y.id === selectedId)) {
      setSelectedId(youthPlayers[0]?.id || '');
    }
  }, [youthPlayers, selectedId, onEnsureYouthPool]);

  const theme = useMemo(() => getClubTheme(club), [club]);
  const selectedYouth = youthPlayers.find((y) => y.id === selectedId) || youthPlayers[0] || null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-4xl border border-white/20 club-workspace-bg shadow-2xl overflow-hidden">
        {/* Classic Top Header matching juniores_ffd244f3.png */}
        <div
          className="px-3 py-2 flex items-center justify-between gap-3 border-b border-black"
          style={{ backgroundColor: theme.headerBarBg, color: theme.headerBarText }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <ClubBadge crest={club.crest} shortName={club.shortName} clubId={club.id} size={28} />
            <h2 className="text-sm font-bold truncate">
              Academia de Juniores · {club.name}
            </h2>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="font-mono text-xs font-bold tabular-nums">
              Vagas: {youthPlayers.length}/20
            </span>
            <button
              type="button"
              onClick={onClose}
              className="h-6 w-11 flex items-center justify-center rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-300 text-xs font-bold text-[#0F172A] shadow hover:from-slate-50 hover:to-slate-200 cursor-pointer"
              aria-label="Fechar academia de juniores"
            >
              X
            </button>
          </div>
        </div>

        {/* White Classic Brasfoot Table Body */}
        <div className="p-3 club-workspace-bg">
          <div className="border border-slate-600 bg-white overflow-x-auto min-h-[290px] max-h-[400px] overflow-y-auto">
            <table className="w-full border-collapse text-left text-xs text-[#0F172A]">
              <thead>
                <tr className="bg-[#E5E7EB] border-b border-slate-400 font-semibold">
                  <th className="w-7 px-1.5 py-1.5 text-center border-r border-slate-300">P</th>
                  <th className="w-16 px-1.5 py-1.5 text-center border-r border-slate-300">País</th>
                  <th className="px-2.5 py-1.5 border-r border-slate-300">Nome</th>
                  <th className="w-10 px-1.5 py-1.5 text-center border-r border-slate-300">Id.</th>
                  <th className="w-8 px-1.5 py-1.5 text-center border-r border-slate-300">L</th>
                  <th className="w-36 px-2 py-1.5 border-r border-slate-300">Desenvolvimento</th>
                  <th className="w-24 px-2 py-1.5 border-r border-slate-300 text-center">CPE</th>
                  <th className="px-2 py-1.5 border-r border-slate-300">Car</th>
                  <th className="px-2 py-1.5 text-right border-r border-slate-300">Valor estimado</th>
                  <th className="px-2 py-1.5 text-right">Salário</th>
                </tr>
              </thead>
              <tbody>
                {youthPlayers.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500 font-semibold">
                      Nenhum atleta nas categorias de base no momento.
                    </td>
                  </tr>
                ) : (
                  youthPlayers.map((yp) => {
                    const isSelected = selectedYouth?.id === yp.id;
                    const displayName = yp.nickname ? `${yp.nickname} (${yp.name})` : yp.name;
                    return (
                      <tr
                        key={yp.id}
                        onClick={() => {
                          setSelectedId(yp.id);
                          setEditingNickname(false);
                        }}
                        className={`cursor-pointer border-b border-slate-200 ${
                          isSelected ? 'bg-[#FFFF00] font-semibold' : 'bg-white hover:bg-slate-100'
                        }`}
                      >
                        <td className="px-1.5 py-1.5 text-center font-mono font-bold border-r border-slate-200">
                          {getPosLetter(yp.primaryPosition)}
                        </td>
                        <td className="px-1.5 py-1.5 text-center font-mono text-[11px] border-r border-slate-200">
                          {yp.nationality.slice(0, 3).toUpperCase()}
                        </td>
                        <td className="px-2.5 py-1.5 border-r border-slate-200 truncate max-w-[190px]">
                          {displayName}
                        </td>
                        <td className="px-1.5 py-1.5 text-center font-mono tabular-nums border-r border-slate-200">
                          {yp.age}
                        </td>
                        <td className="px-1.5 py-1.5 text-center font-mono border-r border-slate-200">
                          {yp.preferredFoot === 'Esquerdo' ? 'E' : 'D'}
                        </td>
                        <td className="px-2 py-1 border-r border-slate-200">
                          <div className="relative h-4 w-full border border-slate-400 bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-[#1B5E20]"
                              style={{ width: `${yp.development}%` }}
                            />
                            <span
                              className={`absolute inset-0 flex items-center justify-center font-mono text-[11px] font-bold tabular-nums ${
                                yp.development >= 55 ? 'text-white' : 'text-[#0F172A]'
                              }`}
                            >
                              {yp.development}%
                            </span>
                          </div>
                        </td>
                        <td className="px-2 py-1.5 text-center border-r border-slate-200 font-mono text-[#1B5E20] tracking-tight">
                          {'★'.repeat(yp.potentialStars)}
                        </td>
                        <td className="px-2 py-1.5 font-mono text-[11px] border-r border-slate-200 whitespace-nowrap">
                          {yp.characteristics}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono tabular-nums border-r border-slate-200 whitespace-nowrap">
                          {formatCurrency(yp.estimatedValue, currencySymbol)}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatCurrency(yp.weeklySalary, currencySymbol)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {editingNickname && selectedYouth && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded border border-white/15 club-card-header p-2.5 text-xs">
              <span className="font-semibold text-white">
                Apelido para {selectedYouth.name}:
              </span>
              <input
                type="text"
                value={nicknameDraft}
                onChange={(e) => setNicknameDraft(e.target.value)}
                placeholder="Ex: Juninho, Pedrinho..."
                className="flex-1 min-w-[180px] rounded border border-slate-400 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A]"
              />
              <button
                type="button"
                onClick={() => {
                  onRenameYouth(selectedYouth.id, nicknameDraft.trim());
                  setEditingNickname(false);
                }}
                className="rounded border border-slate-400 bg-gradient-to-b from-white to-slate-200 px-3 py-1 text-xs font-bold text-[#0F172A] cursor-pointer"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setEditingNickname(false)}
                className="rounded border border-slate-500 px-2.5 py-1 text-xs text-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}

          {/* Bottom Classic Silver Buttons Matching Screenshot */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!selectedYouth}
                onClick={() => selectedYouth && onPromoteYouth(selectedYouth)}
                className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-300 px-5 py-1.5 text-xs font-bold text-[#0F172A] shadow hover:from-slate-50 hover:to-slate-200 disabled:opacity-45 cursor-pointer"
              >
                Promover
              </button>
              <button
                type="button"
                disabled={!selectedYouth}
                onClick={() => selectedYouth && onDismissYouth(selectedYouth.id)}
                className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-300 px-5 py-1.5 text-xs font-bold text-[#0F172A] shadow hover:from-slate-50 hover:to-slate-200 disabled:opacity-45 cursor-pointer"
              >
                Dispensar
              </button>
            </div>

            <button
              type="button"
              disabled={!selectedYouth}
              onClick={() => {
                if (!selectedYouth) return;
                setNicknameDraft(selectedYouth.nickname || '');
                setEditingNickname(true);
              }}
              className="rounded-sm border border-slate-400 bg-gradient-to-b from-white to-slate-300 px-5 py-1.5 text-xs font-bold text-[#0F172A] shadow hover:from-slate-50 hover:to-slate-200 disabled:opacity-45 cursor-pointer"
            >
              Definir apelido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
