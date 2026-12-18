import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  ChevronRight,
  CloudDownload,
  Database,
  Download,
  FolderOpen,
  Gamepad2,
  HardDrive,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  Shield,
  Sliders,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CareerSave, Club, Player, SaveSlotMetadata } from '../types/game';
import { formatDateBR } from '../utils/formatters';
import { exportCareerBackup, loadCareerSaveAsync, parseImportedCareer } from '../utils/storage';
import {
  GameSettings,
  listSavedCoachPresets,
  loadGameSettings,
  saveGameSettings,
} from '../utils/gameSettings';
import { soundEngine } from '../utils/soundEngine';
import {
  detectGamepadBrand,
  getConnectedGamepads,
} from '../utils/gamepadInput';
import { DatabaseEditorModal } from './DatabaseEditorModal';
import { SettingsModal } from './SettingsModal';
import { UpdateCenterModal } from './UpdateCenterModal';
import { MenuCameraTarget, Stadium3DBackdrop } from './Stadium3DBackdrop';
import { useAppFullscreen } from '../utils/fullscreen';
import { getClubTheme } from '../utils/clubTheme';
import {
  checkForUpdates,
  formatBytes,
  getBundledAppVersion,
  getDesktopUpdateStatus,
  loadUpdaterPreferences,
  saveUpdaterPreferences,
} from '../utils/appUpdater';
import { UpdateCheckResult } from '../types/updater';

interface MainMenuProps {
  saveSlots: SaveSlotMetadata[];
  activeSlotId: string | null;
  databaseClubs: Club[];
  databasePlayers: Player[];
  onDatabaseChanged: () => void;
  onContinueCareer: (slotId: string) => void;
  onStartNewCareer: () => void;
  onOpenCreateCoach: () => void;
  onOpenCreateClub: () => void;
  onLoadSave: (slotId: string) => void;
  onDeleteSave: (slotId: string) => void;
  onImportSave: (save: CareerSave) => void;
}

type MenuActionId =
  | 'new_career'
  | 'continue'
  | 'edit'
  | 'create_coach'
  | 'create_club'
  | 'settings';

interface ConsoleMenuOption {
  id: MenuActionId;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MENU_OPTIONS: ConsoleMenuOption[] = [
  {
    id: 'new_career',
    label: 'Iniciar Nova Carreira',
    subtitle: 'Crie seu técnico, escolha um clube ou funde sua equipe na temporada 2027',
    icon: Plus,
  },
  {
    id: 'continue',
    label: 'Continuar Carreira',
    subtitle: 'Retome seu último save ou gerencie os espaços do Memory Card',
    icon: Play,
  },
  {
    id: 'edit',
    label: 'Editar',
    subtitle: 'Editor completo de clubes, jogadores reais, overais, escudos e transferências',
    icon: Database,
  },
  {
    id: 'create_coach',
    label: 'Criar Treinador',
    subtitle: 'Monte treinadores personalizados com comissão técnica e salve na galeria',
    icon: UserPlus,
  },
  {
    id: 'create_club',
    label: 'Criar Clube',
    subtitle: 'Estúdio de escudos, uniformes, estádio e elenco para o banco ou carreira',
    icon: Building2,
  },
  {
    id: 'settings',
    label: 'Configurações',
    subtitle: 'Música, efeitos sonoros, gráficos 3D, câmera de TV e dificuldade de jogo',
    icon: Sliders,
  },
];

export const MainMenu: React.FC<MainMenuProps> = ({
  saveSlots,
  activeSlotId,
  databaseClubs,
  databasePlayers,
  onDatabaseChanged,
  onContinueCareer,
  onStartNewCareer,
  onOpenCreateCoach,
  onOpenCreateClub,
  onLoadSave,
  onDeleteSave,
  onImportSave,
}) => {
  const [focusedId, setFocusedId] = useState<MenuActionId>(
    saveSlots.length > 0 ? 'continue' : 'new_career'
  );
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [showDatabaseEditor, setShowDatabaseEditor] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [currentVersion, setCurrentVersion] = useState<string>(() => getBundledAppVersion());
  const [updateCheckResult, setUpdateCheckResult] = useState<UpdateCheckResult | null>(null);
  const [bannerDismissedVersion, setBannerDismissedVersion] = useState<string | null>(
    () => loadUpdaterPreferences().dismissedVersion
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [padStatus, setPadStatus] = useState<{ connected: boolean; label: string }>({
    connected: false,
    label: '',
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isFullscreen, enterFullscreen, exitFullscreen } = useAppFullscreen();

  const savedCoachesCount = useMemo(() => listSavedCoachPresets().length, []);

  const latestSave =
    saveSlots.find((s) => s.slotId === activeSlotId) || saveSlots[0] || null;

  const activeMenuClub = useMemo(() => {
    if (!latestSave || latestSave.isUnemployed) return null;
    return (
      databaseClubs.find(
        (c) =>
          (latestSave.clubId && c.id === latestSave.clubId) ||
          c.name === latestSave.clubName
      ) || null
    );
  }, [databaseClubs, latestSave]);

  const menuTheme = useMemo(() => getClubTheme(activeMenuClub), [activeMenuClub]);

  useEffect(() => {
    soundEngine.syncSettings(settings);
    const unlock = () => {
      soundEngine.unlockAndStartMusicIfEnabled();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    let cancelled = false;
    const initUpdates = async () => {
      const status = await getDesktopUpdateStatus();
      if (!cancelled) {
        setCurrentVersion(status.activeVersion);
      }
      const prefs = loadUpdaterPreferences();
      if (prefs.autoCheckUpdates) {
        const res = await checkForUpdates();
        if (!cancelled) {
          setCurrentVersion(res.currentVersion || status.activeVersion);
          setUpdateCheckResult(res);
        }
      }
    };
    const timer = window.setTimeout(() => {
      void initUpdates();
    }, 800);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const executeMenuAction = (id: MenuActionId) => {
    soundEngine.playMenuConfirm();
    switch (id) {
      case 'new_career':
        onStartNewCareer();
        break;
      case 'continue':
        if (saveSlots.length <= 1 && latestSave) {
          onContinueCareer(latestSave.slotId);
        } else {
          setShowLoadModal(true);
        }
        break;
      case 'edit':
        setShowDatabaseEditor(true);
        break;
      case 'create_coach':
        onOpenCreateCoach();
        break;
      case 'create_club':
        onOpenCreateClub();
        break;
      case 'settings':
        setShowSettingsModal(true);
        break;
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showLoadModal || showDatabaseEditor || showSettingsModal || showUpdateModal) {
        if (e.key === 'Escape') {
          soundEngine.playMenuBack();
          setShowLoadModal(false);
          setShowDatabaseEditor(false);
          setShowSettingsModal(false);
          setShowUpdateModal(false);
        }
        return;
      }
      const idx = MENU_OPTIONS.findIndex((o) => o.id === focusedId);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        soundEngine.playMenuHover();
        setFocusedId(MENU_OPTIONS[(idx + 1) % MENU_OPTIONS.length].id);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        soundEngine.playMenuHover();
        setFocusedId(MENU_OPTIONS[(idx - 1 + MENU_OPTIONS.length) % MENU_OPTIONS.length].id);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeMenuAction(focusedId);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMusic();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusedId, showLoadModal, showDatabaseEditor, showSettingsModal, showUpdateModal, saveSlots.length, latestSave]);

  // PS4 & USB Gamepad navigation for MainMenu
  const menuStateRef = useRef({
    focusedId,
    showLoadModal,
    showDatabaseEditor,
    showSettingsModal,
    saveSlotsLength: saveSlots.length,
    latestSave,
    settings,
  });
  menuStateRef.current = {
    focusedId,
    showLoadModal,
    showDatabaseEditor,
    showSettingsModal,
    saveSlotsLength: saveSlots.length,
    latestSave,
    settings,
  };

  useEffect(() => {
    const pollPad = () => {
      const pads = getConnectedGamepads();
      const pad = pads[0];
      if (pad) {
        const brand = detectGamepadBrand(pad.id);
        const label =
          brand === 'playstation'
            ? 'Controle PS4 Conectado'
            : brand === 'xbox'
              ? 'Controle Xbox Conectado'
              : 'Controle USB Conectado';
        setPadStatus((prev) =>
          prev.connected && prev.label === label ? prev : { connected: true, label }
        );
      } else {
        setPadStatus((prev) => (prev.connected ? { connected: false, label: '' } : prev));
      }
    };

    pollPad();
    const timer = window.setInterval(pollPad, 450);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onGpFocus = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      const optId = target.getAttribute('data-menu-opt-id');
      if (optId && MENU_OPTIONS.some((o) => o.id === optId)) {
        setFocusedId(optId as MenuActionId);
      }
    };
    window.addEventListener('gpfocus', onGpFocus);
    return () => window.removeEventListener('gpfocus', onGpFocus);
  }, []);

  const toggleMusic = () => {
    const nextEnabled = !settings.musicEnabled;
    const next = { ...settings, musicEnabled: nextEnabled };
    setSettings(next);
    saveGameSettings(next);
    soundEngine.syncSettings(next);
    if (nextEnabled) {
      soundEngine.unlockAndStartMusicIfEnabled();
      soundEngine.playMenuConfirm();
    } else {
      soundEngine.stopMenuMusic();
      soundEngine.playMenuBack();
    }
  };

  const handleImportFile = async (file: File) => {
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = parseImportedCareer(text);
      if (!parsed) {
        setImportError('Arquivo de backup inválido ou incompatível.');
        return;
      }
      onImportSave(parsed);
    } catch {
      setImportError('Não foi possível ler o arquivo selecionado.');
    }
  };

  const handleExportSlot = async (slotId: string) => {
    const save = await loadCareerSaveAsync(slotId);
    if (save) exportCareerBackup(save);
  };

  const activeOption = MENU_OPTIONS.find((o) => o.id === focusedId) || MENU_OPTIONS[0];
  const customClubCount = useMemo(
    () => databaseClubs.filter((c) => c.isCustom).length,
    [databaseClubs]
  );

  return (
    <div className="relative min-h-[100dvh] w-full club-workspace-bg text-slate-100 flex flex-col justify-between overflow-hidden select-none">
      {/* Live 3D Stadium & Animated Players Backdrop */}
      <Stadium3DBackdrop
        focusedMenu={focusedId as MenuCameraTarget}
        quality={settings.graphicsQuality}
        primaryColor={activeMenuClub ? menuTheme.uiPrimary : '#10b981'}
        secondaryColor={activeMenuClub ? menuTheme.uiSecondary : '#f59e0b'}
        stadiumName={activeMenuClub ? activeMenuClub.name.toUpperCase() : 'FOOTBALL MANAGER BRASIL'}
        paused={showLoadModal || showDatabaseEditor || showSettingsModal || showUpdateModal}
      />

      {/* Measured Contrast Scrims (solid/alpha gradients only, zero backdrop-blur over WebGL) */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,7,10,0.90) 0%, rgba(6,7,10,0.44) 55%, rgba(6,7,10,0.72) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 z-[1] ps2-scanlines"
        style={{
          background:
            'linear-gradient(0deg, rgba(6,7,10,0.94) 0%, transparent 45%, rgba(6,7,10,0.78) 100%)',
        }}
      />

      {/* Console Top Broadcast Header (Strict 3-Zone Contract) */}
      <header className="relative z-10 flex items-center justify-between gap-8 ps2-header-bar px-6 py-3.5 lg:px-12" style={activeMenuClub ? { borderBottomColor: menuTheme.uiSoftBorder } : undefined}>
        <span className="font-display text-2xl sm:text-3xl font-extrabold italic tracking-wider text-white whitespace-nowrap shrink-0">
          FOOTBALL MANAGER <span className="club-text-accent">BRASIL</span>
        </span>

        <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-300">
          <span className="whitespace-nowrap shrink-0">Temporada 2027</span>
          <span className="text-slate-600" aria-hidden="true">/</span>
          <span className="whitespace-nowrap shrink-0">{databaseClubs.length} Clubes</span>
          <span className="text-slate-600" aria-hidden="true">/</span>
          <span className="whitespace-nowrap shrink-0">{databasePlayers.length.toLocaleString('pt-BR')} Jogadores</span>
          <span className="text-slate-600" aria-hidden="true">/</span>
          <span className="whitespace-nowrap shrink-0">Partidas 3D Jogáveis</span>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTabSwitch();
              setShowUpdateModal(true);
            }}
            className={`ps2-tab inline-flex items-center gap-2 rounded-sm px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              updateCheckResult?.updateAvailable
                ? 'border-amber-400/75 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                : 'text-slate-200 hover:text-white'
            }`}
            title="Central de Atualizações"
          >
            <CloudDownload
              className={`h-4 w-4 ${
                updateCheckResult?.updateAvailable ? 'text-amber-300' : 'club-text-accent'
              }`}
            />
            <span className="font-mono">v{currentVersion}</span>
            {updateCheckResult?.updateAvailable && updateCheckResult.manifest && (
              <span className="hidden sm:inline rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                v{updateCheckResult.manifest.version}
              </span>
            )}
          </button>

          <button
            type="button"
            data-gp-l2="true"
            onClick={() => {
              soundEngine.playMenuConfirm();
              if (isFullscreen) {
                void exitFullscreen();
              } else {
                void enterFullscreen();
              }
            }}
            className={`inline-flex items-center gap-2 rounded-sm px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFullscreen
                ? 'border border-amber-400/70 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                : 'ps2-action-primary text-white'
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" />
                <span>Sair da Tela Cheia</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" />
                <span>Iniciar em Tela Cheia</span>
              </>
            )}
          </button>
          <button
            type="button"
            data-gp-r2="true"
            onClick={toggleMusic}
            className="ps2-tab inline-flex items-center gap-2 rounded-sm px-3.5 py-2 text-xs font-bold uppercase tracking-wide text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {settings.musicEnabled ? (
              <Volume2 className="h-4 w-4 club-text-accent" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
            <span className="hidden sm:inline">{settings.musicEnabled ? 'Música: Ligada' : 'Música: Mudo'}</span>
          </button>
        </div>
      </header>

      {/* Main Console Viewport */}
      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 flex items-center px-6 py-8 lg:px-12">
        <div className="w-full grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
          {/* LEFT: Angled PS2 Classic Menu Stack */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-1.5 pl-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-widest club-text-secondary">
                  Menu Principal · {activeMenuClub ? activeMenuClub.name : 'Edição Estádio 3D'}
                </p>
                {!isFullscreen && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuConfirm();
                      void enterFullscreen();
                    }}
                    className="club-btn-soft inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    INICIAR EM TELA CHEIA
                  </button>
                )}
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-white leading-none text-balance">
                COMANDO TÁTICO &amp; GLÓRIA EM CAMPO
              </h1>
            </div>

            {updateCheckResult?.updateAvailable &&
              updateCheckResult.manifest &&
              bannerDismissedVersion !== updateCheckResult.manifest.version && (
                <div className="rounded-sm border border-amber-400/60 bg-gradient-to-r from-amber-950/85 via-slate-900/95 to-emerald-950/80 px-4 py-3 shadow-lg">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Nova atualização disponível: v{currentVersion} → v
                          {updateCheckResult.manifest.version}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-white truncate">
                        {updateCheckResult.manifest.title} ({formatBytes(updateCheckResult.manifest.size)})
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuConfirm();
                          setShowUpdateModal(true);
                        }}
                        className="ps2-action-gold rounded-sm px-3 py-1.5 text-[11px] font-black uppercase tracking-wider cursor-pointer"
                      >
                        Atualizar Agora
                      </button>
                      <button
                        type="button"
                        title="Ocultar aviso desta versão"
                        onClick={() => {
                          const ver = updateCheckResult.manifest?.version || null;
                          setBannerDismissedVersion(ver);
                          saveUpdaterPreferences({ dismissedVersion: ver });
                        }}
                        className="rounded-sm border border-slate-700 bg-black/40 p-1.5 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

            {importError && (
              <div className="flex items-center gap-2.5 rounded-sm border border-red-500/50 bg-red-950/85 px-4 py-2.5 text-xs text-red-100">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <span>{importError}</span>
              </div>
            )}

            <div className="space-y-2.5 pr-2 sm:pr-6">
              {MENU_OPTIONS.map((opt, index) => {
                const Icon = opt.icon;
                const isFocused = focusedId === opt.id;
                const disabledContinue = opt.id === 'continue' && saveSlots.length === 0;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-active={isFocused}
                    data-menu-opt-id={opt.id}
                    data-gp-default={index === 0 ? 'true' : undefined}
                    onMouseEnter={() => {
                      if (focusedId !== opt.id) {
                        soundEngine.playMenuHover();
                        setFocusedId(opt.id);
                      }
                    }}
                    onFocus={() => setFocusedId(opt.id)}
                    onClick={() => {
                      if (disabledContinue) {
                        soundEngine.playMenuConfirm();
                        setShowLoadModal(true);
                        return;
                      }
                      executeMenuAction(opt.id);
                    }}
                    className={`ps2-menu-btn w-full rounded-sm px-5 py-3.5 text-left cursor-pointer ${
                      disabledContinue ? 'opacity-75' : ''
                    }`}
                  >
                    <div className="ps2-unskew flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`font-mono text-xs font-bold tabular-nums w-5 shrink-0 ${
                            isFocused ? 'text-white' : 'text-slate-400'
                          }`}
                        >
                          0{index + 1}
                        </span>
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border ${
                            isFocused
                              ? 'border-white/50 bg-black/35 text-white'
                              : 'border-slate-700/80 club-card-header club-text-accent'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display text-xl font-bold tracking-wide text-white truncate leading-tight">
                            {opt.label}
                          </p>
                          <p
                            className={`text-xs truncate ${
                              isFocused ? 'text-white/90' : 'text-slate-400'
                            }`}
                          >
                            {opt.id === 'continue' && latestSave
                              ? `${latestSave.saveName} · ${latestSave.clubName} (${formatDateBR(latestSave.currentDate)})`
                              : opt.subtitle}
                          </p>
                        </div>
                      </div>
                      <ChevronRight
                        className={`h-5 w-5 shrink-0 transition-transform ${
                          isFocused ? 'translate-x-1 text-white' : 'text-slate-500'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Dynamic PS2 Context Showcase Card (Leaves center 3D stadium open) */}
          <div className="lg:col-span-6 lg:pl-10 flex flex-col justify-end">
            <div className="ps2-panel rounded-sm overflow-hidden">
              <div className="ps2-plate px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Gamepad2 className="h-4 w-4 club-text-accent" />
                  <span className="font-display text-lg font-extrabold italic text-white tracking-wide">
                    {activeOption.label.toUpperCase()}
                  </span>
                </div>
                <span className="font-mono text-xs club-text-accent tabular-nums">
                  {saveSlots.length} {saveSlots.length === 1 ? 'SAVE' : 'SAVES'}
                </span>
              </div>

              <div className="p-5 space-y-4">
                {focusedId === 'continue' && (
                  <div className="space-y-3">
                    {latestSave ? (
                      <>
                        <div className="ps2-panel-dark rounded-sm p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-base font-bold text-white truncate">
                              {latestSave.saveName}
                            </p>
                            <span className="font-mono text-xs club-text-secondary tabular-nums">
                              {latestSave.season}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300">
                            Treinador: <strong className="text-white">{latestSave.coachName}</strong> ·{' '}
                            <span className="club-text-accent font-semibold">{latestSave.clubName}</span>
                          </p>
                          <p className="font-mono text-xs text-slate-400 tabular-nums">
                            Data atual: {formatDateBR(latestSave.currentDate)}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            data-gp-start="true"
                            onClick={() => {
                              soundEngine.playMenuConfirm();
                              onContinueCareer(latestSave.slotId);
                            }}
                            className="ps2-action-primary flex-1 inline-flex items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white cursor-pointer"
                          >
                            <Play className="h-4 w-4" />
                            Continuar Agora
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playTabSwitch();
                              setShowLoadModal(true);
                            }}
                            className="ps2-tab inline-flex items-center gap-2 rounded-sm px-4 py-2.5 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
                          >
                            <HardDrive className="h-4 w-4 club-text-accent" />
                            Memory Card ({saveSlots.length})
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="ps2-panel-dark rounded-sm p-5 text-center space-y-2">
                        <HardDrive className="mx-auto h-7 w-7 text-slate-500" />
                        <p className="text-sm font-semibold text-slate-200">
                          Nenhum save no Memory Card
                        </p>
                        <p className="text-xs text-slate-400">
                          Selecione Iniciar Nova Carreira ou importe um arquivo de backup JSON.
                        </p>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="ps2-tab mt-1 inline-flex items-center gap-2 rounded-sm px-4 py-2 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5 club-text-accent" />
                          Importar Backup (.json)
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {focusedId === 'new_career' && (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-slate-300">
                      Assuma clubes reais da Série A à D, ligas da América do Sul e Europa, com mercado dinâmico, categorias de base, táticas completas e partidas 3D jogáveis.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="ps2-panel-dark rounded-sm p-3">
                        <p className="text-slate-400">Ligas e Copas</p>
                        <p className="mt-0.5 font-semibold text-white">Estaduais · Nacionais · Continentais</p>
                      </div>
                      <div className="ps2-panel-dark rounded-sm p-3">
                        <p className="text-slate-400">Multiplayer Local</p>
                        <p className="mt-0.5 font-semibold text-amber-300">Até 10 Técnicos por Save</p>
                      </div>
                    </div>
                  </div>
                )}

                {focusedId === 'edit' && (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-slate-300">
                      Personalize o banco de dados global antes de iniciar qualquer carreira: altere atributos, idades, salários, transferências entre clubes, escudos e crie novos atletas.
                    </p>
                    <div className="grid grid-cols-3 gap-2.5 text-xs font-mono tabular-nums">
                      <div className="ps2-panel-dark rounded-sm p-3">
                        <p className="font-sans text-slate-400">Clubes</p>
                        <p className="mt-0.5 text-base font-bold text-white">{databaseClubs.length}</p>
                      </div>
                      <div className="ps2-panel-dark rounded-sm p-3">
                        <p className="font-sans text-slate-400">Jogadores</p>
                        <p className="mt-0.5 text-base font-bold club-text-accent">
                          {databasePlayers.length.toLocaleString('pt-BR')}
                        </p>
                      </div>
                      <div className="ps2-panel-dark rounded-sm p-3">
                        <p className="font-sans text-slate-400">Customizados</p>
                        <p className="mt-0.5 text-base font-bold text-amber-300">{customClubCount}</p>
                      </div>
                    </div>
                  </div>
                )}

                {focusedId === 'create_coach' && (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-slate-300">
                      Defina foto, nacionalidade, estilo tático, reputação e comissão técnica própria de 8 profissionais. Salve na galeria ou inicie carreira imediatamente.
                    </p>
                    <div className="ps2-panel-dark rounded-sm p-3 flex items-center justify-between text-xs">
                      <span className="text-slate-300">Treinadores salvos na galeria</span>
                      <span className="font-mono font-bold text-amber-300 tabular-nums">
                        {savedCoachesCount}
                      </span>
                    </div>
                  </div>
                )}

                {focusedId === 'create_club' && (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-slate-300">
                      Funde seu próprio clube com editor de escudo vetorial ou upload, 3 uniformes personalizáveis, estádio, orçamento e elenco completo de 25 jogadores.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="ps2-panel-dark rounded-sm p-3">
                        <p className="text-slate-400">Salvar no Banco</p>
                        <p className="mt-0.5 font-semibold text-white">Disponível em qualquer liga</p>
                      </div>
                      <div className="ps2-panel-dark rounded-sm p-3">
                        <p className="text-slate-400">Modo Carreira</p>
                        <p className="mt-0.5 font-semibold club-text-accent">Estreia na divisão de acesso</p>
                      </div>
                    </div>
                  </div>
                )}

                {focusedId === 'settings' && (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-slate-300">
                      Configure áudio do menu e estádio, qualidade gráfica WebGL, ângulo de câmera das partidas 3D e nível de dificuldade da inteligência artificial.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="ps2-panel-dark rounded-sm p-3">
                        <p className="text-slate-400">Modo Padrão de Jogo</p>
                        <p className="mt-0.5 font-semibold club-text-accent">
                          {settings.defaultMatchMode === '3d_playable' ? 'Partida 3D Jogável' : 'Simulação Tática 2D'}
                        </p>
                      </div>
                      <div className="ps2-panel-dark rounded-sm p-3">
                        <p className="text-slate-400">Gráficos &amp; Dificuldade</p>
                        <p className="mt-0.5 font-semibold text-amber-300 capitalize">
                          {settings.graphicsQuality} · {settings.matchDifficulty}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick Utility Strip */}
                <div className="border-t border-slate-800/90 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTabSwitch();
                      setShowLoadModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <FolderOpen className="h-3.5 w-3.5 club-text-accent" />
                    Gerenciar Saves ({saveSlots.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 club-text-accent" />
                    Importar Backup JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleImportFile(f);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Console Control Bar Footer */}
      <footer className="relative z-10 border-t border-slate-800/80 club-card-header px-6 py-3 lg:px-12 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span>↑ ↓ Navegar Menu</span>
          <span aria-hidden="true">·</span>
          <span>Enter / ✕ Confirmar</span>
          <span aria-hidden="true">·</span>
          <span>M Alternar Música</span>
          {padStatus.connected && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 club-text-accent font-semibold">
                <Gamepad2 className="h-3.5 w-3.5" />
                {padStatus.label}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            8 Países Jogáveis
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <Calendar className="h-3.5 w-3.5 club-text-accent" />
            Temporada 2027
          </span>
        </div>
      </footer>

      {/* Memory Card Save Browser Modal */}
      {showLoadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="ps2-panel ps2-screen-enter w-full max-w-2xl rounded-sm overflow-hidden flex flex-col max-h-[88vh]">
            <div className="ps2-plate flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-3">
                <HardDrive className="h-5 w-5 text-amber-400" />
                <div>
                  <h2 className="font-display text-2xl font-extrabold italic text-white">
                    MEMORY CARD · CARREIRAS SALVAS
                  </h2>
                  <p className="text-xs text-slate-300">
                    Carregue, exporte backup ou gerencie suas carreiras salvas
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-gp-back="true"
                onClick={() => {
                  soundEngine.playMenuBack();
                  setShowLoadModal(false);
                  setConfirmDeleteId(null);
                }}
                className="ps2-tab rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-200 hover:text-white cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3 flex-1">
              {saveSlots.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <Shield className="mx-auto h-10 w-10 text-slate-600" />
                  <p className="text-sm font-semibold text-slate-200">
                    Nenhuma carreira encontrada neste dispositivo.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLoadModal(false);
                      onStartNewCareer();
                    }}
                    className="ps2-action-primary inline-flex items-center gap-2 rounded-sm px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Iniciar Nova Carreira
                  </button>
                </div>
              ) : (
                saveSlots.map((slot) => (
                  <div
                    key={slot.slotId}
                    className="ps2-panel-dark flex flex-wrap items-center justify-between gap-4 rounded-sm p-4 club-hover-border transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-bold text-white truncate">{slot.saveName}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>Treinador: {slot.coachName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="club-text-accent font-semibold">{slot.clubName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{slot.season}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatDateBR(slot.currentDate)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleExportSlot(slot.slotId)}
                        title="Exportar backup JSON"
                        className="ps2-tab rounded-sm p-2 text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Download className="h-4 w-4" />
                      </button>

                      {confirmDeleteId === slot.slotId ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playMenuBack();
                            onDeleteSave(slot.slotId);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-sm bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
                        >
                          Confirmar Exclusão
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(slot.slotId)}
                          title="Excluir save"
                          className="ps2-tab rounded-sm p-2 text-slate-400 hover:border-red-500/50 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuConfirm();
                          setShowLoadModal(false);
                          onLoadSave(slot.slotId);
                        }}
                        className="ps2-action-primary rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white cursor-pointer"
                      >
                        Carregar
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showDatabaseEditor && (
        <DatabaseEditorModal
          clubs={databaseClubs}
          players={databasePlayers}
          onDatabaseChanged={onDatabaseChanged}
          onClose={() => setShowDatabaseEditor(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onChangeSettings={setSettings}
          onImportBackupFile={(file) => {
            void handleImportFile(file);
            setShowSettingsModal(false);
          }}
          onOpenUpdateCenter={() => {
            setShowSettingsModal(false);
            setShowUpdateModal(true);
          }}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showUpdateModal && (
        <UpdateCenterModal
          initialCheckResult={updateCheckResult}
          onUpdateStatusChanged={() => {
            void getDesktopUpdateStatus().then((st) => setCurrentVersion(st.activeVersion));
          }}
          onClose={() => setShowUpdateModal(false)}
        />
      )}
    </div>
  );
};
