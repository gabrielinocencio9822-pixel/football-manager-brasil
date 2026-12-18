import React, { useEffect, useState } from 'react';
import { Gamepad2, Keyboard, RotateCcw, Wifi, WifiOff } from 'lucide-react';
import {
  DEFAULT_GAMEPAD_BINDINGS,
  DEFAULT_KEYBOARD_BINDINGS,
  formatKeyboardKeyLabel,
  GamepadActionKey,
  GamepadBindings,
  KeyboardActionKey,
  KeyboardBindings,
  PreferredInputMode,
} from '../utils/gameSettings';
import {
  detectGamepadBrand,
  formatBrandButtonLabel,
  GamepadBrand,
  getConnectedGamepads,
  isGamepadButtonPressed,
  readGamepadAxes,
  readRightStickAxes,
  setGamepadCapturing,
} from '../utils/gamepadInput';
import { soundEngine } from '../utils/soundEngine';

interface GamepadConfigPanelProps {
  bindings: GamepadBindings;
  keyboardBindings?: KeyboardBindings;
  preferredInput?: PreferredInputMode;
  showControlHints?: boolean;
  onChangeBindings: (next: GamepadBindings) => void;
  onChangeKeyboardBindings?: (next: KeyboardBindings) => void;
  onChangePreferredInput?: (mode: PreferredInputMode) => void;
  onChangeShowControlHints?: (show: boolean) => void;
}

interface GamepadRowSpec {
  key: GamepadActionKey;
  label: string;
  desc: string;
  keyboardKey?: KeyboardActionKey;
}

interface KeyboardRowSpec {
  key: KeyboardActionKey;
  label: string;
  desc: string;
}

const GAMEPAD_MATCH_ROWS: GamepadRowSpec[] = [
  {
    key: 'shoot',
    label: 'Chute / Desarme em Pé (□ Quadrado)',
    desc: 'Segure para dosar força e altura na barra PES; sem bola, dá o bote',
    keyboardKey: 'shoot',
  },
  {
    key: 'pass',
    label: 'Passe Curto (✕ Cruz)',
    desc: 'Passe rasteiro preciso; com L1 realiza tabelinha 1-2',
    keyboardKey: 'pass',
  },
  {
    key: 'cross',
    label: 'Cruzamento e Passe Alto (○ Bolinha)',
    desc: 'Inversão de jogo e cruzamento na área (na defesa faz carrinho)',
    keyboardKey: 'cross',
  },
  {
    key: 'through',
    label: 'Passe em Profundidade (△ Triângulo)',
    desc: 'Enfiada rasteira na corrida; com L1 faz lançamento alto por cima',
    keyboardKey: 'through',
  },
  {
    key: 'sprint',
    label: 'Correr e Acelerar (R2 — Acelerador)',
    desc: 'Aceleração progressiva conforme a pressão no gatilho R2',
    keyboardKey: 'sprint',
  },
  {
    key: 'switchPlayer',
    label: 'Trocar Jogador & Apoio (L1)',
    desc: 'Troca defensor na marcação; no ataque aciona apoio/tabelinha',
    keyboardKey: 'switchPlayer',
  },
  {
    key: 'finesse',
    label: 'Chute Colocado / Controle Próximo (R1)',
    desc: 'Curva no chute e condução curta (R1 não é botão de corrida)',
    keyboardKey: 'finesse',
  },
  {
    key: 'protect',
    label: 'Proteger a Bola / Domínio Fechado (L2)',
    desc: 'Usa o corpo entre o marcador e a bola para segurar a posse',
    keyboardKey: 'protect',
  },
  {
    key: 'slideTackle',
    label: 'Carrinho na Defesa (○ Bolinha)',
    desc: 'Desarme deslizante quando o time está sem a posse da bola',
    keyboardKey: 'slideTackle',
  },
  {
    key: 'gkRush',
    label: 'Saída do Goleiro (△ Defesa)',
    desc: 'Segure defendendo para o goleiro sair fechando o ângulo',
    keyboardKey: 'gkRush',
  },
  {
    key: 'dribble',
    label: 'Botão Auxiliar de Dribles (R3 / Analógico Dir.)',
    desc: 'Use o Analógico Direito para pedaladas, cortes, fintas e giro 360°',
    keyboardKey: 'dribble',
  },
  {
    key: 'pause',
    label: 'Start / Pausar Partida (Options)',
    desc: 'Inicia a partida ou abre o menu de pausa em campo',
    keyboardKey: 'pause',
  },
];

const KEYBOARD_ROWS: KeyboardRowSpec[] = [
  { key: 'moveUp', label: 'Movimentar para Cima', desc: 'Direciona jogador e mira para cima' },
  { key: 'moveLeft', label: 'Movimentar para Esquerda', desc: 'Direciona jogador e mira para esquerda' },
  { key: 'moveDown', label: 'Movimentar para Baixo', desc: 'Direciona jogador e mira para baixo' },
  { key: 'moveRight', label: 'Movimentar para Direita', desc: 'Direciona jogador e mira para direita' },
  { key: 'pass', label: 'Passe Curto', desc: 'Toca para o companheiro na direção escolhida' },
  { key: 'shoot', label: 'Chute / Barra de Força', desc: 'Segure para dosar potência e altura do chute' },
  { key: 'through', label: 'Passe em Profundidade', desc: 'Enfiada de bola nas costas da defesa' },
  { key: 'cross', label: 'Cruzamento / Passe Alto', desc: 'Cruzamento para a área ou lançamento longo' },
  { key: 'sprint', label: 'Correr e Acelerar', desc: 'Acelera a passada progressivamente' },
  { key: 'protect', label: 'Proteger a Bola', desc: 'Faz pivô e protege a posse com o corpo' },
  { key: 'switchPlayer', label: 'Trocar Jogador / Apoio', desc: 'Troca defensor ou chama tabelinha (Q + Passe)' },
  { key: 'slideTackle', label: 'Carrinho', desc: 'Bote deslizante para interceptar ou desarmar' },
  { key: 'dribble', label: 'Dribles Especiais', desc: 'Executa pedalada, finta, corte lateral ou giro 360°' },
  { key: 'finesse', label: 'Chute Colocado / Curva', desc: 'Segure junto ao chute para bater com efeito' },
  { key: 'gkRush', label: 'Saída do Goleiro', desc: 'Ordena o goleiro sair no mano a mano' },
  { key: 'pause', label: 'Pausar Partida', desc: 'Abre ou fecha a pausa durante o jogo 3D' },
];

const UI_NAV_ROWS: GamepadRowSpec[] = [
  {
    key: 'uiConfirm',
    label: 'Confirmar nos Menus (✕ Cruz)',
    desc: 'Seleciona botões, abre abas e confirma ações',
  },
  {
    key: 'uiBack',
    label: 'Voltar / Cancelar nos Menus (○ Bola)',
    desc: 'Fecha modais e retorna para a tela anterior',
  },
  {
    key: 'uiTabPrev',
    label: 'Aba Anterior (L1)',
    desc: 'Alterna para a aba anterior nos menus',
  },
  {
    key: 'uiTabNext',
    label: 'Próxima Aba (R1)',
    desc: 'Alterna para a próxima aba nos menus',
  },
  {
    key: 'uiFuncL2',
    label: 'Função Adicional Esquerda (L2)',
    desc: 'Atalho secundário contextual nos menus',
  },
  {
    key: 'uiFuncR2',
    label: 'Função Adicional Direita (R2)',
    desc: 'Atalho rápido contextual nos menus',
  },
];

export const GamepadConfigPanel: React.FC<GamepadConfigPanelProps> = ({
  bindings,
  keyboardBindings = DEFAULT_KEYBOARD_BINDINGS,
  preferredInput = 'auto',
  showControlHints = true,
  onChangeBindings,
  onChangeKeyboardBindings,
  onChangePreferredInput,
  onChangeShowControlHints,
}) => {
  const [connectedPads, setConnectedPads] = useState<
    { index: number; id: string; brand: GamepadBrand }[]
  >([]);
  const [stickPos, setStickPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rStickPos, setRStickPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [pressedButtons, setPressedButtons] = useState<number[]>([]);
  const [listeningAction, setListeningAction] = useState<GamepadActionKey | null>(null);
  const [listeningKeyAction, setListeningKeyAction] = useState<KeyboardActionKey | null>(null);

  const activeBrand: GamepadBrand = connectedPads[0]?.brand || 'playstation';

  useEffect(() => {
    setGamepadCapturing(Boolean(listeningAction || listeningKeyAction));
    return () => setGamepadCapturing(false);
  }, [listeningAction, listeningKeyAction]);

  // Capture custom keyboard key press when listeningKeyAction is set
  useEffect(() => {
    if (!listeningKeyAction || !onChangeKeyboardBindings) return;
    const handleKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        soundEngine.playMenuBack();
        setListeningKeyAction(null);
        return;
      }
      const normalized = e.key === ' ' ? ' ' : e.key.toLowerCase();
      soundEngine.playMenuConfirm();
      onChangeKeyboardBindings({
        ...keyboardBindings,
        [listeningKeyAction]: normalized,
      });
      setListeningKeyAction(null);
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [listeningKeyAction, keyboardBindings, onChangeKeyboardBindings]);

  useEffect(() => {
    let rafId = 0;
    let mounted = true;
    let lastWaitSnapshot: boolean[] = [];

    const poll = () => {
      if (!mounted) return;
      const pads = getConnectedGamepads();
      const activeList = pads.map((p) => ({
        index: p.index,
        id: p.id,
        brand: detectGamepadBrand(p.id),
      }));

      setConnectedPads((prev) => {
        if (
          prev.length === activeList.length &&
          prev.every((item, idx) => item.index === activeList[idx]?.index && item.id === activeList[idx]?.id)
        ) {
          return prev;
        }
        return activeList;
      });

      const primary = pads[0];
      if (primary) {
        const axes = readGamepadAxes(primary, 0.05, bindings.invertLeftY);
        const rAxes = readRightStickAxes(primary, 0.05);
        setStickPos({ x: axes.x, y: axes.y });
        setRStickPos({ x: rAxes.x, y: rAxes.y });

        const currentlyPressed: number[] = [];
        primary.buttons.forEach((_btn, idx) => {
          if (isGamepadButtonPressed(primary, idx, 0.55)) {
            currentlyPressed.push(idx);
          }
        });
        setPressedButtons(currentlyPressed);

        if (listeningAction) {
          const freshIdx = currentlyPressed.find((idx) => !lastWaitSnapshot[idx]);
          if (freshIdx !== undefined) {
            soundEngine.playMenuConfirm();
            onChangeBindings({
              ...bindings,
              [listeningAction]: freshIdx,
            });
            setListeningAction(null);
          }
        }
        lastWaitSnapshot = primary.buttons.map((_b, idx) => isGamepadButtonPressed(primary, idx, 0.55));
      } else {
        setStickPos({ x: 0, y: 0 });
        setRStickPos({ x: 0, y: 0 });
        setPressedButtons([]);
        lastWaitSnapshot = [];
      }

      rafId = requestAnimationFrame(poll);
    };

    const onPadChange = () => poll();
    window.addEventListener('gamepadconnected', onPadChange);
    window.addEventListener('gamepaddisconnected', onPadChange);
    rafId = requestAnimationFrame(poll);

    return () => {
      mounted = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', onPadChange);
      window.removeEventListener('gamepaddisconnected', onPadChange);
    };
  }, [listeningAction, bindings, onChangeBindings]);

  return (
    <div className="space-y-4">
      {/* Live Bluetooth / USB Detection Card */}
      <div className="ps2-panel-dark rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
              connectedPads.length > 0
                ? 'club-btn-soft club-border-accent club-text-accent'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {connectedPads.length > 0 ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white flex items-center gap-2">
              {connectedPads.length > 0
                ? 'Controle Bluetooth / USB Detectado'
                : 'Nenhum Controle Conectado'}
            </p>
            <p className="text-xs text-slate-400 truncate">
              {connectedPads.length > 0
                ? connectedPads.map((p) => `#${p.index + 1} ${p.id}`).join(' · ')
                : 'Conecte via Bluetooth ou USB e pressione qualquer botão para ativar automaticamente.'}
            </p>
            {pressedButtons.length > 0 && (
              <p className="mt-1 text-[11px] font-mono text-amber-300">
                Pressionado:{' '}
                {pressedButtons.map((b) => formatBrandButtonLabel(b, activeBrand)).join(', ')}
              </p>
            )}
          </div>
        </div>

        {/* Live Left & Right Stick Visualizers */}
        <div className="flex items-center gap-4 shrink-0 self-end sm:self-center">
          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Esq. (Mover)</p>
              <p className="font-mono text-[10px] club-text-accent tabular-nums">
                {stickPos.x.toFixed(1)},{stickPos.y.toFixed(1)}
              </p>
            </div>
            <div className="relative h-11 w-11 rounded-full border border-slate-600 club-workspace-bg shadow-inner">
              <div className="absolute inset-x-0 top-1/2 h-px bg-slate-800" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-slate-800" />
              <div
                className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full club-bar-fill shadow"
                style={{ left: `${50 + stickPos.x * 36}%`, top: `${50 + stickPos.y * 36}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Dir. (Dribles)</p>
              <p className="font-mono text-[10px] text-amber-300 tabular-nums">
                {rStickPos.x.toFixed(1)},{rStickPos.y.toFixed(1)}
              </p>
            </div>
            <div className="relative h-11 w-11 rounded-full border border-slate-600 club-workspace-bg shadow-inner">
              <div className="absolute inset-x-0 top-1/2 h-px bg-slate-800" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-slate-800" />
              <div
                className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400 shadow"
                style={{ left: `${50 + rStickPos.x * 36}%`, top: `${50 + rStickPos.y * 36}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Input Mode + Control Hints + Analog Tuning */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {onChangePreferredInput && (
          <div className="ps2-panel-dark rounded-xl p-3.5 space-y-2">
            <p className="text-xs font-semibold text-slate-200">Dispositivo Preferido em Campo</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['auto', 'Automático'],
                  ['gamepad', 'Controle'],
                  ['keyboard', 'Teclado'],
                ] as [PreferredInputMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    soundEngine.playTabSwitch();
                    onChangePreferredInput(mode);
                  }}
                  className={`rounded-lg border py-1.5 text-[11px] font-bold cursor-pointer ${
                    preferredInput === mode
                      ? 'club-pill-active'
                      : 'border-slate-800 club-card text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {onChangeShowControlHints && (
          <div className="ps2-panel-dark rounded-xl p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-white">Exibir Dicas de Comandos na Partida</p>
              <p className="text-[11px] text-slate-400">Mostra guia PES rápido na tela do jogo</p>
            </div>
            <button
              type="button"
              onClick={() => onChangeShowControlHints(!showControlHints)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                showControlHints
                  ? 'club-btn-primary'
                  : 'border border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {showControlHints ? 'Ativo' : 'Oculto'}
            </button>
          </div>
        )}

        <div className="ps2-panel-dark rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200">Zona Morta do Analógico</span>
            <span className="font-mono club-text-accent tabular-nums">
              {Math.round(bindings.deadzone * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={8}
            max={40}
            value={Math.round(bindings.deadzone * 100)}
            onChange={(e) =>
              onChangeBindings({
                ...bindings,
                deadzone: Number(e.target.value) / 100,
              })
            }
            className="w-full club-range cursor-pointer"
          />
        </div>

        <div className="ps2-panel-dark rounded-xl p-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-white">Inverter Eixo Vertical (Y)</p>
            <p className="text-[11px] text-slate-400">Para controles com eixo vertical invertido</p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeBindings({
                ...bindings,
                invertLeftY: !bindings.invertLeftY,
              })
            }
            className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
              bindings.invertLeftY
                ? 'club-btn-primary'
                : 'border border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {bindings.invertLeftY ? 'Invertido' : 'Normal'}
          </button>
        </div>
      </div>

      {/* PlayStation PES Gamepad Mapping */}
      <div className="ps2-panel-dark rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 club-card-header px-4 py-2.5">
          <span className="text-xs font-bold text-white flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 club-text-accent" />
            Controle PlayStation (Padrão PES · R2 Acelera · Dir. Dribla)
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuBack();
              setListeningAction(null);
              onChangeBindings({ ...DEFAULT_GAMEPAD_BINDINGS });
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Restaurar Padrão PES
          </button>
        </div>

        <div className="divide-y divide-slate-800/80">
          {GAMEPAD_MATCH_ROWS.map((row) => {
            const isListening = listeningAction === row.key;
            const currentBtnIdx = bindings[row.key];
            const isHighlighted = pressedButtons.includes(currentBtnIdx);
            const kbBadge = row.keyboardKey
              ? formatKeyboardKeyLabel(keyboardBindings[row.keyboardKey])
              : null;

            return (
              <div
                key={row.key}
                className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs ${
                  isHighlighted ? 'club-bg-soft' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-white">{row.label}</p>
                  <p className="text-[11px] text-slate-400">{row.desc}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {kbBadge && (
                    <span className="hidden md:inline-flex items-center gap-1 rounded border border-slate-700/80 club-card px-2 py-1 font-mono text-[10px] text-slate-300">
                      <Keyboard className="h-3 w-3 club-text-accent" />
                      {kbBadge}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTabSwitch();
                      setListeningKeyAction(null);
                      setListeningAction(isListening ? null : row.key);
                    }}
                    className={`min-w-[164px] rounded-lg border px-3 py-1.5 text-center font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                      isListening
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : isHighlighted
                          ? 'club-btn-primary club-border-accent'
                          : 'border-slate-600 club-card club-text-accent club-hover-border'
                    }`}
                  >
                    {isListening
                      ? 'Aperte o botão...'
                      : formatBrandButtonLabel(currentBtnIdx, activeBrand)}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Customizable Keyboard Mapping Table */}
      {onChangeKeyboardBindings && (
        <div className="ps2-panel-dark rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 club-card-header px-4 py-2.5">
            <span className="text-xs font-bold text-white flex items-center gap-2">
              <Keyboard className="h-4 w-4 club-text-accent" />
              Teclado (Personalizável · Clique na tecla para alterar)
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuBack();
                setListeningKeyAction(null);
                onChangeKeyboardBindings({ ...DEFAULT_KEYBOARD_BINDINGS });
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Restaurar Padrão Teclado
            </button>
          </div>

          <div className="divide-y divide-slate-800/80">
            {KEYBOARD_ROWS.map((row) => {
              const isListening = listeningKeyAction === row.key;
              const currentKey = keyboardBindings[row.key];
              return (
                <div
                  key={row.key}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-white">{row.label}</p>
                    <p className="text-[11px] text-slate-400">{row.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTabSwitch();
                      setListeningAction(null);
                      setListeningKeyAction(isListening ? null : row.key);
                    }}
                    className={`min-w-[140px] rounded-lg border px-3 py-1.5 text-center font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                      isListening
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-600 club-card club-text-accent club-hover-border'
                    }`}
                  >
                    {isListening ? 'Pressione a tecla...' : formatKeyboardKeyLabel(currentKey)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* UI Navigation Mapping Table */}
      <div className="ps2-panel-dark rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 club-card-header px-4 py-2.5">
          <span className="text-xs font-bold text-white flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-amber-300" />
            Navegação nos Menus (Analógico Esq. + Direcional)
          </span>
        </div>

        <div className="divide-y divide-slate-800/80">
          {UI_NAV_ROWS.map((row) => {
            const isListening = listeningAction === row.key;
            const currentBtnIdx = bindings[row.key];
            const isHighlighted = pressedButtons.includes(currentBtnIdx);

            return (
              <div
                key={row.key}
                className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs ${
                  isHighlighted ? 'club-bg-soft' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-white">{row.label}</p>
                  <p className="text-[11px] text-slate-400">{row.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTabSwitch();
                    setListeningKeyAction(null);
                    setListeningAction(isListening ? null : row.key);
                  }}
                  className={`min-w-[164px] rounded-lg border px-3 py-1.5 text-center font-mono text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                    isListening
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : isHighlighted
                        ? 'club-btn-primary club-border-accent'
                        : 'border-slate-600 club-card club-text-accent club-hover-border'
                  }`}
                >
                  {isListening
                    ? 'Aperte o botão...'
                    : formatBrandButtonLabel(currentBtnIdx, activeBrand)}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
