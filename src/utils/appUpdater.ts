import {
  DesktopUpdateStatusInfo,
  PreUpdateBackupInfo,
  RollbackResult,
  UpdateCheckResult,
  UpdateInstallResult,
  UpdateManifest,
  UpdateProgressEvent,
  UserDataBackupSnapshot,
} from '../types/updater';
import { CareerSave } from '../types/game';
import {
  flushIdbSaves,
  getActiveSlotId,
  listSaveSlots,
  loadCareerSaveAsync,
  saveCareerAsync,
  setActiveSlotId,
} from './storage';
import { loadCustomDatabase, saveCustomDatabase } from './customDatabase';
import { listSavedCoachPresets, loadGameSettings, saveGameSettings } from './gameSettings';

export interface FmbDesktopBridge {
  isDesktop: boolean;
  platform: string;
  getDesktopInfo: () => Promise<DesktopUpdateStatusInfo>;
  notifyAppReady?: () => Promise<boolean>;
  openSavesFolder: () => Promise<boolean>;
  writeSaveBackup: (
    fileName: string,
    content: string
  ) => Promise<{ ok: boolean; filePath?: string; error?: string }>;
  setUpdateFeedUrl?: (url: string) => Promise<{ ok: boolean; manifestUrl: string }>;
  setGitHubRepo?: (
    githubOwner: string,
    githubRepo: string
  ) => Promise<{ ok: boolean; githubOwner: string; githubRepo: string; manifestUrl: string }>;
  checkForUpdates?: (customManifestUrl?: string) => Promise<UpdateCheckResult>;
  downloadAndInstallUpdate?: (payload: {
    manifest: UpdateManifest;
    userBackupSnapshot: UserDataBackupSnapshot;
  }) => Promise<UpdateInstallResult>;
  rollbackUpdate?: () => Promise<RollbackResult>;
  reloadApp?: () => Promise<boolean>;
  savePreUpdateBackupSnapshot?: (
    snapshot: UserDataBackupSnapshot
  ) => Promise<{ ok: boolean; backupId?: string; backupDir?: string }>;
  listPreUpdateBackups?: () => Promise<PreUpdateBackupInfo[]>;
  readPreUpdateBackup?: (
    backupId: string
  ) => Promise<{ ok: boolean; snapshot?: UserDataBackupSnapshot; error?: string }>;
  onUpdateProgress?: (callback: (event: UpdateProgressEvent) => void) => () => void;
}

const UPDATER_PREFS_KEY = 'fmb_updater_prefs_v1';
const LOCAL_PRE_UPDATE_BACKUP_KEY = 'fmb_local_pre_update_backups_v1';

export interface UpdaterPreferences {
  autoCheckUpdates: boolean;
  githubOwner: string;
  githubRepo: string;
  customManifestUrl: string;
  dismissedVersion: string | null;
  lastCheckedAt: string | null;
}

export function buildGitHubReleaseManifestUrl(owner: string, repo: string): string {
  const cleanOwner = owner.trim();
  const cleanRepo = repo.trim();
  if (!cleanOwner || !cleanRepo) return '';
  return `https://github.com/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}/releases/latest/download/manifest.json`;
}

export function buildGitHubReleaseAssetUrl(
  owner: string,
  repo: string,
  version: string,
  fileName: string
): string {
  const cleanOwner = owner.trim();
  const cleanRepo = repo.trim();
  const tag = version.startsWith('v') ? version : `v${version}`;
  if (!cleanOwner || !cleanRepo) return '';
  return `https://github.com/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(fileName)}`;
}

export function getBundledAppVersion(): string {
  try {
    return typeof __FMB_APP_VERSION__ === 'string' && __FMB_APP_VERSION__
      ? __FMB_APP_VERSION__
      : '1.0.0';
  } catch {
    return '1.0.0';
  }
}

export function getDefaultGitHubRepo(): { owner: string; repo: string } {
  try {
    const owner = typeof __FMB_GITHUB_OWNER__ === 'string' ? __FMB_GITHUB_OWNER__.trim() : '';
    const repo = typeof __FMB_GITHUB_REPO__ === 'string' ? __FMB_GITHUB_REPO__.trim() : '';
    return { owner, repo };
  } catch {
    return { owner: '', repo: '' };
  }
}

export function getDesktopBridge(): FmbDesktopBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as Window & { fmbDesktop?: FmbDesktopBridge };
  return w.fmbDesktop && w.fmbDesktop.isDesktop ? w.fmbDesktop : null;
}

export function compareVersions(a: string, b: string): number {
  const parse = (v: string) =>
    String(v || '0.0.0')
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => parseInt(n, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function loadUpdaterPreferences(): UpdaterPreferences {
  const defaults = getDefaultGitHubRepo();
  try {
    const raw = localStorage.getItem(UPDATER_PREFS_KEY);
    if (!raw) {
      return {
        autoCheckUpdates: true,
        githubOwner: defaults.owner,
        githubRepo: defaults.repo,
        customManifestUrl: '',
        dismissedVersion: null,
        lastCheckedAt: null,
      };
    }
    const parsed = JSON.parse(raw) as Partial<UpdaterPreferences>;
    return {
      autoCheckUpdates: parsed.autoCheckUpdates !== false,
      githubOwner:
        typeof parsed.githubOwner === 'string' && parsed.githubOwner.trim()
          ? parsed.githubOwner
          : defaults.owner,
      githubRepo:
        typeof parsed.githubRepo === 'string' && parsed.githubRepo.trim()
          ? parsed.githubRepo
          : defaults.repo,
      customManifestUrl: typeof parsed.customManifestUrl === 'string' ? parsed.customManifestUrl : '',
      dismissedVersion: typeof parsed.dismissedVersion === 'string' ? parsed.dismissedVersion : null,
      lastCheckedAt: typeof parsed.lastCheckedAt === 'string' ? parsed.lastCheckedAt : null,
    };
  } catch {
    return {
      autoCheckUpdates: true,
      githubOwner: defaults.owner,
      githubRepo: defaults.repo,
      customManifestUrl: '',
      dismissedVersion: null,
      lastCheckedAt: null,
    };
  }
}

export function saveUpdaterPreferences(patch: Partial<UpdaterPreferences>): UpdaterPreferences {
  const current = loadUpdaterPreferences();
  const next = { ...current, ...patch };
  try {
    localStorage.setItem(UPDATER_PREFS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function validateClientUpdateUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('URL inválida. Informe um endereço completo com https://');
  }
  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocal)) {
    return parsed.toString();
  }
  throw new Error('Por segurança, use HTTPS (ou http://localhost para testes locais).');
}

export async function getDesktopUpdateStatus(): Promise<DesktopUpdateStatusInfo> {
  const bridge = getDesktopBridge();
  const fallbackVersion = getBundledAppVersion();
  const prefs = loadUpdaterPreferences();

  if (bridge) {
    try {
      const info = await bridge.getDesktopInfo();
      const resolvedUrl =
        info.manifestUrl ||
        prefs.customManifestUrl ||
        buildGitHubReleaseManifestUrl(
          info.githubOwner || prefs.githubOwner,
          info.githubRepo || prefs.githubRepo
        );
      return {
        ...info,
        appVersion: info.activeVersion || info.appVersion || fallbackVersion,
        bundledVersion: info.bundledVersion || fallbackVersion,
        activeVersion: info.activeVersion || info.appVersion || fallbackVersion,
        previousVersion: info.previousVersion || null,
        canRollback: Boolean(info.canRollback),
        isPatched: Boolean(info.isPatched),
        githubOwner: info.githubOwner || prefs.githubOwner || '',
        githubRepo: info.githubRepo || prefs.githubRepo || '',
        manifestUrl: resolvedUrl,
        history: Array.isArray(info.history) ? info.history : [],
      };
    } catch {
      // Fallback below
    }
  }

  const webManifestUrl =
    prefs.customManifestUrl ||
    buildGitHubReleaseManifestUrl(prefs.githubOwner, prefs.githubRepo);

  return {
    isDesktop: false,
    platform: 'web',
    appVersion: fallbackVersion,
    bundledVersion: fallbackVersion,
    activeVersion: fallbackVersion,
    previousVersion: null,
    canRollback: false,
    isPatched: false,
    githubOwner: prefs.githubOwner || '',
    githubRepo: prefs.githubRepo || '',
    manifestUrl: webManifestUrl,
    lastCheckedAt: prefs.lastCheckedAt,
    lastUpdatedAt: null,
    history: [
      {
        version: fallbackVersion,
        type: 'bundled',
        installedAt: new Date().toISOString(),
        bundleDir: null,
      },
    ],
  };
}

export async function buildFullUserBackupSnapshot(
  currentVersion: string
): Promise<UserDataBackupSnapshot> {
  await flushIdbSaves();
  const slots = listSaveSlots();
  const saves: CareerSave[] = [];
  for (const slot of slots) {
    const loaded = await loadCareerSaveAsync(slot.slotId);
    if (loaded) saves.push(loaded);
  }

  const snapshot: UserDataBackupSnapshot = {
    createdAt: new Date().toISOString(),
    appVersion: currentVersion,
    activeSlotId: getActiveSlotId(),
    saveSlotsCount: saves.length,
    saves,
    savesIndex: slots,
    customDatabase: loadCustomDatabase(),
    gameSettings: loadGameSettings(),
    savedCoaches: listSavedCoachPresets(),
  };

  // Persist a compact safety record in localStorage (skip full saves if too big, keep metadata + customDB + settings)
  try {
    const existingRaw = localStorage.getItem(LOCAL_PRE_UPDATE_BACKUP_KEY);
    const existing = existingRaw ? (JSON.parse(existingRaw) as PreUpdateBackupInfo[]) : [];
    const entry: PreUpdateBackupInfo = {
      id: `local_${Date.now()}`,
      createdAt: snapshot.createdAt,
      fromVersion: currentVersion,
      toVersion: 'pending',
      dirPath: 'Armazenamento Local (Navegador/App)',
      savesCount: saves.length,
      hasUserSnapshot: true,
    };
    localStorage.setItem(
      LOCAL_PRE_UPDATE_BACKUP_KEY,
      JSON.stringify([entry, ...(Array.isArray(existing) ? existing : [])].slice(0, 8))
    );
  } catch {
    // non-fatal
  }

  return snapshot;
}

export async function restoreFullUserBackupSnapshot(
  snapshot: UserDataBackupSnapshot
): Promise<{ restoredSaves: number }> {
  if (!snapshot || typeof snapshot !== 'object') {
    throw new Error('Snapshot de backup inválido.');
  }

  if (snapshot.customDatabase && typeof snapshot.customDatabase === 'object') {
    saveCustomDatabase(snapshot.customDatabase as ReturnType<typeof loadCustomDatabase>);
  }
  if (snapshot.gameSettings && typeof snapshot.gameSettings === 'object') {
    saveGameSettings(snapshot.gameSettings as ReturnType<typeof loadGameSettings>);
  }
  if (Array.isArray(snapshot.savedCoaches)) {
    try {
      localStorage.setItem('fmb_saved_coaches_v1', JSON.stringify(snapshot.savedCoaches));
    } catch {
      // ignore
    }
  }

  let restoredSaves = 0;
  if (Array.isArray(snapshot.saves)) {
    for (const rawSave of snapshot.saves) {
      const s = rawSave as CareerSave;
      if (s && s.slotId && s.coach && Array.isArray(s.clubs)) {
        const res = await saveCareerAsync(s);
        if (res.ok) restoredSaves++;
      }
    }
  }

  if (snapshot.activeSlotId) {
    setActiveSlotId(snapshot.activeSlotId);
  }

  return { restoredSaves };
}

export function exportFullBackupFile(snapshot: UserDataBackupSnapshot): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fmb-backup-completo-v${snapshot.appVersion}-${snapshot.createdAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function checkForUpdates(customUrl?: string): Promise<UpdateCheckResult> {
  const bridge = getDesktopBridge();
  const prefs = loadUpdaterPreferences();
  const checkedAt = new Date().toISOString();

  if (bridge && bridge.checkForUpdates) {
    const res = await bridge.checkForUpdates(customUrl || prefs.customManifestUrl || undefined);
    saveUpdaterPreferences({ lastCheckedAt: res.checkedAt || checkedAt });
    return res;
  }

  // Web/Browser fallback check
  const status = await getDesktopUpdateStatus();
  const targetUrl = (customUrl || prefs.customManifestUrl || status.manifestUrl || '').trim();
  if (!targetUrl) {
    return {
      ok: false,
      currentVersion: status.activeVersion,
      updateAvailable: false,
      manifest: null,
      checkedAt,
      sourceUrl: '',
      error:
        'Repositório GitHub ainda não configurado. Informe seu usuário e repositório GitHub nas configurações do atualizador.',
    };
  }

  let validatedUrl: string;
  try {
    validatedUrl = validateClientUpdateUrl(targetUrl);
  } catch (err) {
    return {
      ok: false,
      currentVersion: status.activeVersion,
      updateAvailable: false,
      manifest: null,
      checkedAt,
      sourceUrl: targetUrl,
      error: err instanceof Error ? err.message : 'URL inválida.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const res = await fetch(validatedUrl, {
      method: 'GET',
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`Servidor retornou HTTP ${res.status}.`);
    }

    const raw = (await res.json()) as Partial<UpdateManifest>;
    if (!raw || typeof raw.version !== 'string' || typeof raw.downloadUrl !== 'string') {
      throw new Error('Manifesto de atualização inválido.');
    }

    const updateAvailable = compareVersions(raw.version, status.activeVersion) > 0;
    const manifest: UpdateManifest | null = updateAvailable
      ? {
          version: raw.version,
          releaseDate: raw.releaseDate || checkedAt.slice(0, 10),
          channel: raw.channel || 'stable',
          title: raw.title || `Atualização ${raw.version}`,
          notes: Array.isArray(raw.notes) ? raw.notes.map(String) : [],
          updateType: raw.updateType === 'installer' ? 'installer' : 'patch',
          downloadUrl: raw.downloadUrl,
          sha256: String(raw.sha256 || ''),
          size: Number(raw.size || 0),
          minBundledVersion: raw.minBundledVersion,
          signature: raw.signature,
        }
      : null;

    saveUpdaterPreferences({ lastCheckedAt: checkedAt });
    return {
      ok: true,
      currentVersion: status.activeVersion,
      updateAvailable,
      manifest,
      checkedAt,
      sourceUrl: validatedUrl,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Falha na conexão.';
    return {
      ok: false,
      currentVersion: status.activeVersion,
      updateAvailable: false,
      manifest: null,
      checkedAt,
      sourceUrl: validatedUrl,
      offline: true,
      error: `Servidor indisponível no modo navegador (${msg}).`,
    };
  }
}

export async function installAvailableUpdate(
  manifest: UpdateManifest,
  currentVersion: string,
  onProgress: (ev: UpdateProgressEvent) => void
): Promise<UpdateInstallResult> {
  const bridge = getDesktopBridge();

  onProgress({
    phase: 'backing_up',
    percent: 5,
    message: 'Salvando backup completo de carreiras, clubes, jogadores e configurações...',
  });

  const snapshot = await buildFullUserBackupSnapshot(currentVersion);

  if (bridge && bridge.downloadAndInstallUpdate) {
    const unsubscribe = bridge.onUpdateProgress ? bridge.onUpdateProgress(onProgress) : () => {};
    try {
      const res = await bridge.downloadAndInstallUpdate({
        manifest,
        userBackupSnapshot: snapshot,
      });
      return res;
    } finally {
      unsubscribe();
    }
  }

  return {
    ok: false,
    error:
      'A instalação automática direta ocorre no aplicativo Windows (.exe) via Electron. Você pode baixar o pacote manualmente pelo link oficial ou testar na versão Windows.',
  };
}

export async function rollbackDesktopUpdate(): Promise<RollbackResult> {
  const bridge = getDesktopBridge();
  if (!bridge || !bridge.rollbackUpdate) {
    return {
      ok: false,
      error: 'A reversão automática de versão está disponível no aplicativo Windows (Electron).',
    };
  }
  await flushIdbSaves();
  return bridge.rollbackUpdate();
}

export async function listPreUpdateBackups(): Promise<PreUpdateBackupInfo[]> {
  const bridge = getDesktopBridge();
  if (bridge && bridge.listPreUpdateBackups) {
    try {
      return await bridge.listPreUpdateBackups();
    } catch {
      return [];
    }
  }
  try {
    const raw = localStorage.getItem(LOCAL_PRE_UPDATE_BACKUP_KEY);
    return raw ? (JSON.parse(raw) as PreUpdateBackupInfo[]) : [];
  } catch {
    return [];
  }
}

export async function saveUpdateFeedUrl(url: string): Promise<{ ok: boolean; manifestUrl: string; error?: string }> {
  try {
    const validated = validateClientUpdateUrl(url);
    saveUpdaterPreferences({ customManifestUrl: validated });
    const bridge = getDesktopBridge();
    if (bridge && bridge.setUpdateFeedUrl) {
      await bridge.setUpdateFeedUrl(validated);
    }
    return { ok: true, manifestUrl: validated };
  } catch (err) {
    return {
      ok: false,
      manifestUrl: url,
      error: err instanceof Error ? err.message : 'URL inválida.',
    };
  }
}

export async function saveGitHubRepoConfig(
  githubOwner: string,
  githubRepo: string
): Promise<{ ok: boolean; githubOwner: string; githubRepo: string; manifestUrl: string; error?: string }> {
  const owner = githubOwner.trim();
  const repo = githubRepo.trim();
  if (!/^[a-zA-Z0-9._-]+$/.test(owner) || !/^[a-zA-Z0-9._-]+$/.test(repo)) {
    return {
      ok: false,
      githubOwner: owner,
      githubRepo: repo,
      manifestUrl: '',
      error: 'Informe usuário e repositório GitHub válidos (letras, números, ponto, hífen ou _).',
    };
  }

  const manifestUrl = buildGitHubReleaseManifestUrl(owner, repo);
  saveUpdaterPreferences({
    githubOwner: owner,
    githubRepo: repo,
    customManifestUrl: manifestUrl,
  });

  const bridge = getDesktopBridge();
  if (bridge && bridge.setGitHubRepo) {
    try {
      const res = await bridge.setGitHubRepo(owner, repo);
      return { ...res, ok: Boolean(res.ok) };
    } catch (err) {
      return {
        ok: false,
        githubOwner: owner,
        githubRepo: repo,
        manifestUrl,
        error: err instanceof Error ? err.message : 'Erro ao salvar repositório no Electron.',
      };
    }
  }

  return { ok: true, githubOwner: owner, githubRepo: repo, manifestUrl };
}

export function createDemoPreviewManifest(
  currentVersion: string,
  githubOwner?: string,
  githubRepo?: string
): UpdateManifest {
  const parts = currentVersion.split('.').map((n) => parseInt(n, 10) || 0);
  const nextVersion = `${parts[0] || 1}.${parts[1] || 0}.${(parts[2] || 0) + 1}`;
  const downloadUrl =
    githubOwner && githubRepo
      ? buildGitHubReleaseAssetUrl(githubOwner, githubRepo, nextVersion, `fmb-patch-${nextVersion}.zip`)
      : `http://127.0.0.1:4178/fmb-patch-${nextVersion}.zip`;

  return {
    version: nextVersion,
    releaseDate: new Date().toISOString().slice(0, 10),
    channel: 'stable',
    title: 'Pacote de Correções e Melhorias de Temporada',
    notes: [
      'Atualização rápida via patch leve (~3 MB) hospedado no GitHub Releases sem reinstalar o executável.',
      'Preserva 100% das carreiras salvas, elencos editados, clubes criados e estatísticas.',
      'Backup automático pré-atualização e botão de reversão imediata incluídos.',
    ],
    updateType: 'patch',
    downloadUrl,
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    size: 3389500,
  };
}
