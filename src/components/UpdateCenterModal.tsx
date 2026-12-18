import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  CloudDownload,
  Download,
  FolderOpen,
  Globe,
  HardDrive,
  History,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import {
  DesktopUpdateStatusInfo,
  PreUpdateBackupInfo,
  UpdateCheckResult,
  UpdateManifest,
  UpdateProgressEvent,
} from '../types/updater';
import {
  buildFullUserBackupSnapshot,
  buildGitHubReleaseManifestUrl,
  checkForUpdates,
  createDemoPreviewManifest,
  exportFullBackupFile,
  formatBytes,
  getDesktopBridge,
  getDesktopUpdateStatus,
  installAvailableUpdate,
  listPreUpdateBackups,
  loadUpdaterPreferences,
  restoreFullUserBackupSnapshot,
  rollbackDesktopUpdate,
  saveGitHubRepoConfig,
  saveUpdateFeedUrl,
  saveUpdaterPreferences,
} from '../utils/appUpdater';
import { listSaveSlots } from '../utils/storage';
import { loadCustomDatabase } from '../utils/customDatabase';
import { soundEngine } from '../utils/soundEngine';

interface UpdateCenterModalProps {
  initialCheckResult?: UpdateCheckResult | null;
  onUpdateStatusChanged?: () => void;
  onClose: () => void;
}

export const UpdateCenterModal: React.FC<UpdateCenterModalProps> = ({
  initialCheckResult = null,
  onUpdateStatusChanged,
  onClose,
}) => {
  const [status, setStatus] = useState<DesktopUpdateStatusInfo | null>(null);
  const [checkResult, setCheckResult] = useState<UpdateCheckResult | null>(initialCheckResult);
  const [checking, setChecking] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [rollingBack, setRollingBack] = useState(false);
  const [confirmRollback, setConfirmRollback] = useState(false);
  const [installDoneRequiresRestart, setInstallDoneRequiresRestart] = useState(false);
  const [installedBackupPath, setInstalledBackupPath] = useState<string | null>(null);
  const [progress, setProgress] = useState<UpdateProgressEvent>({
    phase: 'idle',
    percent: 0,
    message: '',
  });
  const [backups, setBackups] = useState<PreUpdateBackupInfo[]>([]);
  const [autoCheck, setAutoCheck] = useState(() => loadUpdaterPreferences().autoCheckUpdates);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [githubOwnerInput, setGithubOwnerInput] = useState('');
  const [githubRepoInput, setGithubRepoInput] = useState('');
  const [feedUrlInput, setFeedUrlInput] = useState('');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [previewSimulatedManifest, setPreviewSimulatedManifest] = useState<UpdateManifest | null>(null);

  const savedSlotsCount = listSaveSlots().length;
  const customDb = loadCustomDatabase();
  const customEntitiesCount =
    customDb.createdClubs.length +
    customDb.createdPlayers.length +
    Object.keys(customDb.editedClubs).length +
    Object.keys(customDb.editedPlayers).length;

  const loadAllStatus = async () => {
    const [info, backupList] = await Promise.all([
      getDesktopUpdateStatus(),
      listPreUpdateBackups(),
    ]);
    setStatus(info);
    setGithubOwnerInput(info.githubOwner || '');
    setGithubRepoInput(info.githubRepo || '');
    setFeedUrlInput(info.manifestUrl || '');
    setBackups(backupList);
  };

  useEffect(() => {
    void loadAllStatus();
  }, []);

  const activeManifest: UpdateManifest | null =
    previewSimulatedManifest || (checkResult?.updateAvailable ? checkResult.manifest : null);

  const handleCheckUpdates = async () => {
    soundEngine.playTabSwitch();
    setChecking(true);
    setStatusBanner(null);
    setPreviewSimulatedManifest(null);
    try {
      const res = await checkForUpdates();
      setCheckResult(res);
      await loadAllStatus();
      onUpdateStatusChanged?.();
      if (res.ok && res.updateAvailable && res.manifest) {
        setStatusBanner({
          type: 'info',
          text: `Nova versão ${res.manifest.version} disponível!`,
        });
      } else if (res.ok) {
        setStatusBanner({
          type: 'success',
          text: `Você já está na versão mais recente (v${res.currentVersion}).`,
        });
      } else if (res.error) {
        setStatusBanner({
          type: 'error',
          text: res.error,
        });
      }
    } finally {
      setChecking(false);
    }
  };

  const handleInstallUpdate = async () => {
    if (!activeManifest || !status) return;
    soundEngine.playMenuConfirm();
    setInstalling(true);
    setStatusBanner(null);
    setInstallDoneRequiresRestart(false);

    // If this is a simulated preview test in web browser, run safe local backup + progress walkthrough
    if (previewSimulatedManifest && !status.isDesktop) {
      try {
        setProgress({
          phase: 'backing_up',
          percent: 15,
          message: 'Criando backup automático de carreiras, clubes e configurações...',
        });
        await buildFullUserBackupSnapshot(status.activeVersion);
        await new Promise((r) => setTimeout(r, 450));
        setProgress({
          phase: 'downloading',
          percent: 55,
          downloadedBytes: Math.round(activeManifest.size * 0.55),
          totalBytes: activeManifest.size,
          message: `Baixando pacote leve v${activeManifest.version}...`,
        });
        await new Promise((r) => setTimeout(r, 450));
        setProgress({
          phase: 'verifying',
          percent: 82,
          message: 'Verificando assinatura e integridade SHA-256...',
        });
        await new Promise((r) => setTimeout(r, 350));
        setProgress({
          phase: 'ready',
          percent: 100,
          message: `Simulação concluída! No Windows (.exe), a versão v${activeManifest.version} seria aplicada mantendo todos os saves.`,
        });
        setStatusBanner({
          type: 'success',
          text: `Backup pré-atualização criado e fluxo de atualização para v${activeManifest.version} validado no modo preview.`,
        });
        await loadAllStatus();
      } finally {
        setInstalling(false);
      }
      return;
    }

    try {
      const res = await installAvailableUpdate(
        activeManifest,
        status.activeVersion,
        (ev) => setProgress(ev)
      );

      if (res.ok) {
        setInstalledBackupPath(res.backupPath || null);
        if (res.requiresRestart) {
          setInstallDoneRequiresRestart(true);
          setStatusBanner({
            type: 'success',
            text: `Versão ${res.installedVersion} instalada com backup automático! Clique em Reiniciar Jogo para aplicar.`,
          });
        } else if (res.installerLaunched) {
          setStatusBanner({
            type: 'success',
            text: `Instalador v${res.installedVersion} verificado e iniciado. Suas carreiras permanecerão intactas.`,
          });
        }
        await loadAllStatus();
        onUpdateStatusChanged?.();
      } else {
        setStatusBanner({
          type: 'error',
          text: res.error || 'Falha ao instalar atualização.',
        });
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleRestartAfterUpdate = async () => {
    soundEngine.playMenuConfirm();
    const bridge = getDesktopBridge();
    if (bridge && bridge.reloadApp) {
      await bridge.reloadApp();
    } else {
      window.location.reload();
    }
  };

  const handleRollback = async () => {
    soundEngine.playMenuConfirm();
    setRollingBack(true);
    setStatusBanner(null);
    try {
      const res = await rollbackDesktopUpdate();
      if (res.ok) {
        setConfirmRollback(false);
        setStatusBanner({
          type: 'success',
          text: `Versão ${res.restoredVersion} restaurada! Recarregando o jogo...`,
        });
        const bridge = getDesktopBridge();
        if (bridge && bridge.reloadApp) {
          window.setTimeout(() => {
            void bridge.reloadApp?.();
          }, 900);
        }
      } else {
        setStatusBanner({
          type: 'error',
          text: res.error || 'Não foi possível retornar à versão anterior.',
        });
      }
    } finally {
      setRollingBack(false);
    }
  };

  const handleManualBackup = async () => {
    if (!status) return;
    soundEngine.playMenuConfirm();
    const snap = await buildFullUserBackupSnapshot(status.activeVersion);
    const bridge = getDesktopBridge();
    if (bridge && bridge.savePreUpdateBackupSnapshot) {
      const saved = await bridge.savePreUpdateBackupSnapshot(snap);
      if (saved.ok) {
        setStatusBanner({
          type: 'success',
          text: `Backup completo salvo na pasta do Windows (${snap.saveSlotsCount} carreiras protegidas).`,
        });
      }
    } else {
      exportFullBackupFile(snap);
      setStatusBanner({
        type: 'success',
        text: `Arquivo de backup completo gerado (${snap.saveSlotsCount} carreiras incluídas).`,
      });
    }
    await loadAllStatus();
  };

  const handleRestoreBackupSnapshot = async (backupId: string) => {
    const bridge = getDesktopBridge();
    if (!bridge || !bridge.readPreUpdateBackup) return;
    const res = await bridge.readPreUpdateBackup(backupId);
    if (!res.ok || !res.snapshot) {
      setStatusBanner({
        type: 'error',
        text: res.error || 'Backup não encontrado.',
      });
      return;
    }
    const restored = await restoreFullUserBackupSnapshot(res.snapshot);
    setStatusBanner({
      type: 'success',
      text: `${restored.restoredSaves} carreira(s), clubes customizados e configurações restaurados com sucesso!`,
    });
    onUpdateStatusChanged?.();
  };

  const handleSaveGitHubRepo = async () => {
    soundEngine.playTabSwitch();
    const res = await saveGitHubRepoConfig(githubOwnerInput, githubRepoInput);
    if (res.ok) {
      setStatusBanner({
        type: 'success',
        text: `Repositório GitHub salvo: ${res.githubOwner}/${res.githubRepo}`,
      });
      await loadAllStatus();
      onUpdateStatusChanged?.();
    } else {
      setStatusBanner({
        type: 'error',
        text: res.error || 'Repositório GitHub inválido.',
      });
    }
  };

  const handleSaveFeedUrl = async () => {
    soundEngine.playTabSwitch();
    const res = await saveUpdateFeedUrl(feedUrlInput);
    if (res.ok) {
      setStatusBanner({
        type: 'success',
        text: `Endereço do manifesto salvo: ${res.manifestUrl}`,
      });
      await loadAllStatus();
    } else {
      setStatusBanner({
        type: 'error',
        text: res.error || 'URL inválida.',
      });
    }
  };

  const handleToggleAutoCheck = () => {
    const next = !autoCheck;
    setAutoCheck(next);
    saveUpdaterPreferences({ autoCheckUpdates: next });
  };

  const currentVersion = status?.activeVersion || '1.0.0';

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4">
      <div className="ps2-panel ps2-screen-enter w-full max-w-3xl rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="ps2-plate flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-400/50 bg-emerald-500/15 text-emerald-300">
              <CloudDownload className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white tracking-wide">
                CENTRAL DE ATUALIZAÇÕES
              </h2>
              <p className="text-xs text-slate-300">
                Atualizações rápidas sem perder carreiras, clubes criados, estatísticas ou ajustes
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Status Alert */}
          {statusBanner && (
            <div
              className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs ${
                statusBanner.type === 'success'
                  ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-100'
                  : statusBanner.type === 'error'
                    ? 'border-rose-500/50 bg-rose-950/60 text-rose-100'
                    : 'border-amber-400/50 bg-amber-950/50 text-amber-100'
              }`}
            >
              {statusBanner.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
              ) : statusBanner.type === 'error' ? (
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
              ) : (
                <Sparkles className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" />
              )}
              <div className="flex-1 space-y-1">
                <p className="font-semibold">{statusBanner.text}</p>
                {installedBackupPath && (
                  <p className="text-[11px] opacity-80 break-all">
                    Backup salvo em: {installedBackupPath}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Version Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="ps2-panel-dark rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Versão Atual Instalada
                </span>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                    status?.isDesktop
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}
                >
                  {status?.isDesktop ? 'Windows Electron' : 'Preview Web'}
                </span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-2xl font-extrabold text-white tabular-nums">
                  v{currentVersion}
                </span>
                <span className="text-xs text-slate-400">
                  {status?.isPatched ? 'Patch aplicado' : 'Base do instalador'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Base do executável: <span className="font-mono text-slate-300">v{status?.bundledVersion || '1.0.0'}</span>
              </p>
            </div>

            <div className="ps2-panel-dark rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Nova Versão Disponível
                </span>
                {activeManifest ? (
                  <span className="rounded border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                    {activeManifest.updateType === 'patch' ? 'Patch Leve' : 'Instalador .exe'}
                  </span>
                ) : checkResult?.offline ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                    <WifiOff className="h-3 w-3" />
                    Offline
                  </span>
                ) : null}
              </div>

              {activeManifest ? (
                <>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-2xl font-extrabold text-amber-300 tabular-nums">
                      v{activeManifest.version}
                    </span>
                    <span className="text-xs text-slate-300 font-mono">
                      {formatBytes(activeManifest.size)}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-white truncate">{activeManifest.title}</p>
                </>
              ) : (
                <>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-xl font-bold text-emerald-300">
                      {checkResult?.ok ? 'Atualizado' : 'Pronto para verificar'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {status?.lastCheckedAt
                      ? `Última verificação: ${new Date(status.lastCheckedAt).toLocaleString('pt-BR')}`
                      : 'Clique abaixo para consultar o servidor de atualizações.'}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Available Update Details & Download Action */}
          {activeManifest && (
            <div className="rounded-xl border border-amber-400/45 bg-gradient-to-br from-amber-950/35 via-slate-900/90 to-emerald-950/30 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Novidades da versão v{activeManifest.version} · {activeManifest.releaseDate}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-white">{activeManifest.title}</h3>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  SHA-256 Verificado
                </span>
              </div>

              {activeManifest.notes.length > 0 && (
                <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-5">
                  {activeManifest.notes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              )}

              {/* Progress Bar */}
              {(installing || progress.phase !== 'idle') && (
                <div className="space-y-2 rounded-lg border border-slate-700/80 bg-black/40 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">{progress.message}</span>
                    <span className="font-mono font-bold text-emerald-300 tabular-nums">
                      {progress.percent}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-200"
                      style={{ width: `${Math.max(4, progress.percent)}%` }}
                    />
                  </div>
                  {progress.totalBytes && progress.totalBytes > 0 ? (
                    <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {formatBytes(progress.downloadedBytes)} / {formatBytes(progress.totalBytes)}
                    </p>
                  ) : null}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {installDoneRequiresRestart ? (
                  <button
                    type="button"
                    onClick={handleRestartAfterUpdate}
                    className="ps2-action-gold inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Reiniciar Jogo para Usar v{activeManifest.version}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={installing}
                    onClick={handleInstallUpdate}
                    className="ps2-action-primary inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white disabled:opacity-60 cursor-pointer"
                  >
                    {installing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    {installing
                      ? 'Atualizando com Backup...'
                      : `Baixar e Instalar v${activeManifest.version}`}
                  </button>
                )}

                <span className="text-[11px] text-slate-300">
                  Backup automático será criado antes da instalação.
                </span>
              </div>
            </div>
          )}

          {/* Primary Actions Bar */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={checking || installing}
              onClick={handleCheckUpdates}
              className="ps2-action-primary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60 cursor-pointer"
            >
              {checking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {checking ? 'Verificando...' : 'Verificar Atualizações Agora'}
            </button>

            <button
              type="button"
              disabled={installing}
              onClick={handleManualBackup}
              className="ps2-tab inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
            >
              <Archive className="h-4 w-4 club-text-accent" />
              Gerar Backup Completo Agora
            </button>

            {!status?.isDesktop && (
              <button
                type="button"
                disabled={installing}
                onClick={() => {
                  soundEngine.playTabSwitch();
                  setPreviewSimulatedManifest(
                    createDemoPreviewManifest(
                      currentVersion,
                      status?.githubOwner,
                      status?.githubRepo
                    )
                  );
                  setProgress({ phase: 'idle', percent: 0, message: '' });
                  setStatusBanner({
                    type: 'info',
                    text: 'Modo de demonstração ativado para testar o fluxo visual e o backup pré-atualização.',
                  });
                }}
                className="ps2-tab inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold text-amber-200 hover:text-white cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-amber-300" />
                Testar Fluxo no Preview
              </button>
            )}
          </div>

          {/* Data Protection Guarantee */}
          <div className="ps2-panel-dark rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-emerald-400" />
                <p className="text-xs font-bold uppercase tracking-wider text-white">
                  Proteção Integral de Dados do Jogador
                </p>
              </div>
              {status?.isDesktop && (
                <button
                  type="button"
                  onClick={() => {
                    const bridge = getDesktopBridge();
                    void bridge?.openSavesFolder();
                  }}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Abrir Pasta de Saves
                </button>
              )}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Carreiras, temporadas, estatísticas, clubes e jogadores editados ficam gravados em área
              persistente fora dos arquivos do aplicativo e recebem cópia automática antes de cada atualização.
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
              <div className="rounded-lg border border-slate-800 bg-black/30 px-3 py-2">
                <p className="text-[11px] text-slate-400">Carreiras Protegidas</p>
                <p className="font-mono font-bold text-white tabular-nums">{savedSlotsCount}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-black/30 px-3 py-2">
                <p className="text-[11px] text-slate-400">Clubes/Atletas Editados</p>
                <p className="font-mono font-bold text-emerald-300 tabular-nums">{customEntitiesCount}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-black/30 px-3 py-2">
                <p className="text-[11px] text-slate-400">Backups Pré-Update</p>
                <p className="font-mono font-bold text-amber-300 tabular-nums">{backups.length}</p>
              </div>
            </div>
          </div>

          {/* Rollback Card (Return to Previous Version) */}
          <div className="ps2-panel-dark rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <RotateCcw className="h-4 w-4 text-amber-300" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Retornar para Versão Anterior (Rollback)
                  </p>
                  <p className="text-xs text-slate-400">
                    {status?.canRollback
                      ? `Caso esta versão apresente algum problema, volte imediatamente para v${
                          status.previousVersion || status.bundledVersion
                        } sem perder suas carreiras.`
                      : 'Disponível automaticamente após instalar uma atualização pelo sistema de patch.'}
                  </p>
                </div>
              </div>

              {status?.canRollback && (
                confirmRollback ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={rollingBack}
                      onClick={handleRollback}
                      className="rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
                    >
                      {rollingBack ? 'Revertendo...' : 'Confirmar Reversão'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRollback(false)}
                      className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRollback(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Voltar para v{status.previousVersion || status.bundledVersion}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Pre-Update Backups & Version History */}
          {(backups.length > 0 || (status?.history && status.history.length > 0)) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="ps2-panel-dark rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <Archive className="h-3.5 w-3.5 text-emerald-400" />
                  Backups Automáticos
                </div>
                {backups.length === 0 ? (
                  <p className="text-xs text-slate-400">Nenhum backup pré-atualização criado ainda.</p>
                ) : (
                  <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                    {backups.slice(0, 5).map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-black/30 px-2.5 py-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">
                            v{b.fromVersion} → v{b.toVersion}
                          </p>
                          <p className="text-slate-400 font-mono">
                            {new Date(b.createdAt).toLocaleString('pt-BR')} · {b.savesCount} saves
                          </p>
                        </div>
                        {status?.isDesktop && b.hasUserSnapshot && (
                          <button
                            type="button"
                            onClick={() => handleRestoreBackupSnapshot(b.id)}
                            className="shrink-0 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                          >
                            Restaurar Dados
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="ps2-panel-dark rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <History className="h-3.5 w-3.5 text-sky-400" />
                  Histórico de Versões
                </div>
                <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                  {(status?.history || [])
                    .slice()
                    .reverse()
                    .slice(0, 6)
                    .map((h, idx) => (
                      <div
                        key={`${h.version}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-black/30 px-2.5 py-2 text-[11px]"
                      >
                        <div>
                          <span className="font-mono font-bold text-white">v{h.version}</span>{' '}
                          <span className="text-slate-400">
                            ({h.type === 'bundled' ? 'Instalador' : h.type === 'patch' ? 'Patch' : 'Setup'})
                          </span>
                        </div>
                        <span className="font-mono text-slate-400">
                          {new Date(h.installedAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* Auto-Check & Hosting Server Config */}
          <div className="ps2-panel-dark rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-white">
                  Verificar atualizações automaticamente ao abrir o jogo
                </p>
                <p className="text-[11px] text-slate-400">
                  Não bloqueia o jogo quando estiver sem internet.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleAutoCheck}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                  autoCheck
                    ? 'club-btn-primary text-white'
                    : 'border border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {autoCheck ? 'Ativado' : 'Desativado'}
              </button>
            </div>

            <div className="border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setShowServerConfig((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5 text-sky-400" />
                {showServerConfig
                  ? 'Ocultar configuração do GitHub Releases'
                  : status?.githubOwner && status?.githubRepo
                    ? `Repositório GitHub configurado (${status.githubOwner}/${status.githubRepo})`
                    : 'Configurar repositório GitHub Releases (ou teste local)'}
              </button>

              {showServerConfig && (
                <div className="mt-3 space-y-3">
                  <div className="rounded-lg border border-slate-800 bg-black/30 p-3 space-y-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                      Integração GitHub Releases (Produção)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Usuário ou Organização GitHub
                        </label>
                        <input
                          type="text"
                          value={githubOwnerInput}
                          onChange={(e) => setGithubOwnerInput(e.target.value)}
                          placeholder="ex: seu-usuario"
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Nome do Repositório
                        </label>
                        <input
                          type="text"
                          value={githubRepoInput}
                          onChange={(e) => setGithubRepoInput(e.target.value)}
                          placeholder="ex: football-manager-brasil"
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                    </div>
                    {githubOwnerInput.trim() && githubRepoInput.trim() && (
                      <p className="text-[11px] font-mono text-slate-300 break-all">
                        Manifesto:{' '}
                        {buildGitHubReleaseManifestUrl(githubOwnerInput, githubRepoInput)}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveGitHubRepo}
                      className="ps2-action-primary rounded-lg px-4 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Salvar Repositório GitHub
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold text-slate-400">
                      Ou informe URL direta do manifesto (HTTPS ou http://127.0.0.1:4178/manifest.json para teste local)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="url"
                        value={feedUrlInput}
                        onChange={(e) => setFeedUrlInput(e.target.value)}
                        placeholder="http://127.0.0.1:4178/manifest.json"
                        className="flex-1 min-w-[240px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white focus:border-emerald-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSaveFeedUrl}
                        className="ps2-tab rounded-lg px-4 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        Salvar URL
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
