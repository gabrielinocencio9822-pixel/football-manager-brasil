import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  CloudDownload,
  Gamepad2,
  Monitor,
  Music,
  RotateCcw,
  Sliders,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  DEFAULT_GAME_SETTINGS,
  DefaultMatchMode,
  GameSettings,
  GraphicsQuality,
  MatchCameraMode,
  MatchDifficulty,
  saveGameSettings,
} from '../utils/gameSettings';
import { soundEngine } from '../utils/soundEngine';
import { GamepadConfigPanel } from './GamepadConfigPanel';
import { getBundledAppVersion } from '../utils/appUpdater';

interface SettingsModalProps {
  settings: GameSettings;
  onChangeSettings: (next: GameSettings) => void;
  onImportBackupFile?: (file: File) => void;
  onOpenUpdateCenter?: () => void;
  initialTab?: 'audio' | 'video' | 'gameplay' | 'gamepad' | 'data';
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChangeSettings,
  onImportBackupFile,
  onOpenUpdateCenter,
  initialTab = 'audio',
  onClose,
}) => {
  const [draft, setDraft] = useState<GameSettings>(settings);
  const [activeTab, setActiveTab] = useState<'audio' | 'video' | 'gameplay' | 'gamepad' | 'data'>(initialTab);
  const fileRef = useRef<HTMLInputElement>(null);

  const updateDraft = (patch: Partial<GameSettings>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    saveGameSettings(next);
    soundEngine.syncSettings(next);
    onChangeSettings(next);
  };

  const handleReset = () => {
    soundEngine.playMenuBack();
    const next = { ...DEFAULT_GAME_SETTINGS };
    setDraft(next);
    saveGameSettings(next);
    soundEngine.syncSettings(next);
    onChangeSettings(next);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4">
      <div className="ps2-panel ps2-screen-enter w-full max-w-3xl rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header Plate */}
        <div className="ps2-plate flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-500/15 text-amber-300">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white tracking-wide">
                CONFIGURAÇÕES DO SISTEMA
              </h2>
              <p className="text-xs text-slate-300">
                Áudio, Gráficos 3D, Câmera de Jogo e Dificuldade das Partidas
              </p>
            </div>
          </div>

          <button
            type="button"
            data-gp-back="true"
            onClick={() => {
              soundEngine.playMenuBack();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
            Fechar
          </button>
        </div>

        {/* Category Tabs */}
        <div data-gp-tab-group="true" className="flex flex-wrap gap-1.5 border-b border-slate-800 club-card-header px-6 py-3">
          {(
            [
              { id: 'audio', label: 'Áudio e Música', icon: Volume2 },
              { id: 'video', label: 'Gráficos e Câmera 3D', icon: Monitor },
              { id: 'gameplay', label: 'Partida 3D Jogável', icon: Gamepad2 },
              { id: 'gamepad', label: 'Controles', icon: Gamepad2 },
              { id: 'data', label: 'Dados e Backup', icon: Upload },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-gp-tab-active={active ? 'true' : undefined}
                onClick={() => {
                  soundEngine.playTabSwitch();
                  setActiveTab(tab.id);
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'club-pill-active'
                    : 'border border-slate-800 club-card text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === 'audio' && (
            <div className="space-y-4">
              <div className="ps2-panel-dark rounded-xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Music className="h-5 w-5 club-text-accent shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-white">Música Tema dos Menus</p>
                    <p className="text-xs text-slate-400">
                      Trilha sonora eletrônica clássica inspirada em jogos de futebol de PS2
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextEnabled = !draft.musicEnabled;
                    updateDraft({ musicEnabled: nextEnabled });
                    if (nextEnabled) soundEngine.startMenuMusic();
                    else soundEngine.stopMenuMusic();
                  }}
                  className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
                    draft.musicEnabled
                      ? 'club-btn-primary'
                      : 'border border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  {draft.musicEnabled ? 'Ligada' : 'Desligada'}
                </button>
              </div>

              <div className="ps2-panel-dark rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200">Volume da Música</span>
                  <span className="font-mono club-text-accent tabular-nums">
                    {Math.round(draft.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(draft.musicVolume * 100)}
                  onChange={(e) => updateDraft({ musicVolume: Number(e.target.value) / 100 })}
                  className="w-full club-range cursor-pointer"
                />
              </div>

              <div className="ps2-panel-dark rounded-xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Volume2 className="h-5 w-5 text-amber-400 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-white">Efeitos Sonoros (Menu &amp; Campo 3D)</p>
                    <p className="text-xs text-slate-400">
                      Cliques de menu, apito do árbitro, chutes na bola e vibração da torcida
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextSfx = !draft.sfxEnabled;
                    updateDraft({ sfxEnabled: nextSfx });
                    if (nextSfx) soundEngine.playMenuConfirm();
                  }}
                  className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
                    draft.sfxEnabled
                      ? 'club-btn-primary'
                      : 'border border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  {draft.sfxEnabled ? 'Ligado' : 'Desligado'}
                </button>
              </div>

              <div className="ps2-panel-dark rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-slate-200">Volume dos Efeitos Sonoros</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => soundEngine.playWhistle('foul')}
                      className="rounded border border-slate-700 bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer"
                    >
                      Testar Apito
                    </button>
                    <span className="font-mono club-text-accent tabular-nums">
                      {Math.round(draft.sfxVolume * 100)}%
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(draft.sfxVolume * 100)}
                  onChange={(e) => updateDraft({ sfxVolume: Number(e.target.value) / 100 })}
                  className="w-full club-range cursor-pointer"
                />
              </div>

              <div className="ps2-panel-dark rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-slate-200">Volume da Torcida</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => soundEngine.playCrowdReaction('chance')}
                      className="rounded border border-slate-700 bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer"
                    >
                      Testar Torcida
                    </button>
                    <span className="font-mono club-text-accent tabular-nums">
                      {Math.round((draft.crowdVolume ?? 0.75) * 100)}%
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round((draft.crowdVolume ?? 0.75) * 100)}
                  onChange={(e) => updateDraft({ crowdVolume: Number(e.target.value) / 100 })}
                  className="w-full club-range cursor-pointer"
                />
              </div>

              <div className="ps2-panel-dark rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-slate-200">Volume da Narração</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => soundEngine.playGoalNarration('Camisa 9', 'FMB', true)}
                      className="rounded border border-slate-700 bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer"
                    >
                      Testar Narração
                    </button>
                    <span className="font-mono club-text-accent tabular-nums">
                      {Math.round((draft.narrationVolume ?? 0.85) * 100)}%
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round((draft.narrationVolume ?? 0.85) * 100)}
                  onChange={(e) => updateDraft({ narrationVolume: Number(e.target.value) / 100 })}
                  className="w-full club-range cursor-pointer"
                />
              </div>
            </div>
          )}

          {activeTab === 'video' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Qualidade Gráfica 3D (Estádio &amp; Partidas)</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      ['alta', 'Alta (Sombras + Torcida)', 'Iluminação completa, sombras suaves e arquibancada cheia'],
                      ['media', 'Média (Equilibrada)', 'Ideal para notebooks, ótimo FPS e estádio detalhado'],
                      ['desempenho', 'Desempenho Máximo', 'Prioriza fluidez de 60 FPS em qualquer dispositivo'],
                    ] as [GraphicsQuality, string, string][]
                  ).map(([val, title, desc]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuConfirm();
                        updateDraft({ graphicsQuality: val });
                      }}
                      className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                        draft.graphicsQuality === val
                          ? 'club-pill-active'
                          : 'border-slate-800 club-card club-hover-border'
                      }`}
                    >
                      <p className="text-xs font-bold text-white">{title}</p>
                      <p className="mt-1 text-[11px] text-slate-400 leading-snug">{desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 club-text-accent" />
                  Câmera Padrão da Partida 3D
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      ['broadcast', 'Transmissão TV'],
                      ['wide', 'Ampla (Tática)'],
                      ['dynamic', 'Dinâmica (Ação)'],
                      ['end_to_end', 'Vertical (Atrás do Gol)'],
                    ] as [MatchCameraMode, string][]
                  ).map(([cam, label]) => (
                    <button
                      key={cam}
                      type="button"
                      onClick={() => {
                        soundEngine.playTabSwitch();
                        updateDraft({ matchCamera: cam });
                      }}
                      className={`rounded-lg border px-3 py-2.5 text-xs font-semibold cursor-pointer ${
                        draft.matchCamera === cam
                          ? 'club-pill-active'
                          : 'border-slate-800 club-card text-slate-300 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'gameplay' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Modo de Entrada no Dia de Jogo</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      ['3d_playable', 'Partida 3D Jogável (Padrão)', 'Assuma o controle dos jogadores em campo 3D integrado à carreira'],
                      ['2d_tactical', 'Simulação Tática 2D (Clássico)', 'Acompanhe o campinho tático em velocidades 1x, 2x e 4x'],
                    ] as [DefaultMatchMode, string, string][]
                  ).map(([modeVal, title, desc]) => (
                    <button
                      key={modeVal}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuConfirm();
                        updateDraft({ defaultMatchMode: modeVal });
                      }}
                      className={`rounded-xl border p-3.5 text-left cursor-pointer ${
                        draft.defaultMatchMode === modeVal
                          ? 'club-pill-active'
                          : 'border-slate-800 club-card club-hover-border'
                      }`}
                    >
                      <p className="text-xs font-bold text-white">{title}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Nível de Dificuldade Tática da IA (Partida 3D)</p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(
                    [
                      ['facil', 'Fácil', 'Espaços abertos e marcação leve'],
                      ['normal', 'Normal', 'Equilibrado e competitivo'],
                      ['dificil', 'Difícil', 'Fecha espaços e contra-ataca'],
                      ['profissional', 'Profissional', 'Pressão alta e defesa compacta'],
                      ['lenda', 'Lenda', 'Leitura tática máxima e letal'],
                    ] as [MatchDifficulty, string, string][]
                  ).map(([diff, label, hint]) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => {
                        soundEngine.playTabSwitch();
                        updateDraft({ matchDifficulty: diff });
                      }}
                      className={`rounded-lg border px-2.5 py-2 text-left cursor-pointer ${
                        draft.matchDifficulty === diff
                          ? 'club-pill-active'
                          : 'border-slate-800 club-card text-slate-300 hover:text-white'
                      }`}
                    >
                      <p className="text-xs font-bold">{label}</p>
                      <p className="mt-0.5 text-[10px] opacity-80 leading-tight">{hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="ps2-panel-dark rounded-xl p-4 space-y-2">
                  <p className="text-xs font-semibold text-slate-200">Duração da Partida 3D</p>
                  <div className="flex gap-2">
                    {([3, 5, 8] as const).map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          soundEngine.playTabSwitch();
                          updateDraft({ matchDurationMinutes: mins });
                        }}
                        className={`flex-1 rounded-lg border py-2 text-xs font-mono font-bold cursor-pointer ${
                          draft.matchDurationMinutes === mins
                            ? 'club-btn-primary club-border-accent'
                            : 'border-slate-800 club-card text-slate-300'
                        }`}
                      >
                        {mins} min
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ps2-panel-dark rounded-xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-white">Exibir Comandos na Tela</p>
                    <p className="text-[11px] text-slate-400">Mostra guia de passe, chute e troca em campo</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateDraft({ showControlHints: !draft.showControlHints })}
                    className={`rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
                      draft.showControlHints
                        ? 'club-btn-primary'
                        : 'border border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {draft.showControlHints ? 'Ativo' : 'Oculto'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'gamepad' && (
            <GamepadConfigPanel
              bindings={draft.gamepadBindings}
              keyboardBindings={draft.keyboardBindings}
              preferredInput={draft.preferredInput}
              showControlHints={draft.showControlHints}
              onChangeBindings={(nextBindings) => updateDraft({ gamepadBindings: nextBindings })}
              onChangeKeyboardBindings={(nextKb) => updateDraft({ keyboardBindings: nextKb })}
              onChangePreferredInput={(mode) => updateDraft({ preferredInput: mode })}
              onChangeShowControlHints={(show) => updateDraft({ showControlHints: show })}
            />
          )}

          {activeTab === 'data' && (
            <div className="space-y-4">
              {onOpenUpdateCenter && (
                <div className="ps2-panel-dark rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 border-emerald-500/30">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">
                      Atualizações do Jogo (v{getBundledAppVersion()})
                    </p>
                    <p className="text-xs text-slate-400">
                      Verifique novas versões, baixe patches leves, crie backups ou reverta atualizações.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuConfirm();
                      onOpenUpdateCenter();
                    }}
                    className="ps2-action-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <CloudDownload className="h-4 w-4" />
                    Abrir Central de Atualizações
                  </button>
                </div>
              )}

              <div className="ps2-panel-dark rounded-xl p-4 space-y-3">
                <p className="text-sm font-semibold text-white">Importar Backup de Carreira (.json)</p>
                <p className="text-xs text-slate-400">
                  Carregue um arquivo de backup exportado anteriormente sem apagar suas outras carreiras salvas.
                </p>
                {onImportBackupFile && (
                  <>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-lg border club-btn-soft px-4 py-2.5 text-xs font-semibold cursor-pointer"
                    >
                      <Upload className="h-4 w-4" />
                      Selecionar Arquivo JSON
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImportBackupFile(file);
                        e.target.value = '';
                      }}
                    />
                  </>
                )}
              </div>

              <div className="ps2-panel-dark rounded-xl p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">Restaurar Padrões de Sistema</p>
                  <p className="text-xs text-slate-400">
                    Reinicia áudio, gráficos e câmera para os valores recomendados.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/30 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-950/60 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-800 club-card-header px-6 py-3.5">
          <button
            type="button"
            data-gp-start="true"
            onClick={() => {
              soundEngine.playMenuConfirm();
              onClose();
            }}
            className="ps2-action-primary inline-flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Check className="h-4 w-4" />
            Confirmar e Voltar
          </button>
        </div>
      </div>
    </div>
  );
};
