export type UpdatePackageType = 'patch' | 'installer';

export interface UpdateManifest {
  version: string;
  releaseDate: string;
  channel?: string;
  title: string;
  notes: string[];
  updateType: UpdatePackageType;
  downloadUrl: string;
  sha256: string;
  size: number;
  minBundledVersion?: string;
  signature?: string;
  installerUrl?: string;
  installerSha256?: string;
  installerSize?: number;
}

export interface UpdateVersionRecord {
  version: string;
  type: 'bundled' | 'patch' | 'installer';
  installedAt: string;
  bundleDir: string | null;
  notes?: string[];
}

export interface PreUpdateBackupInfo {
  id: string;
  createdAt: string;
  fromVersion: string;
  toVersion: string;
  dirPath: string;
  savesCount: number;
  hasUserSnapshot: boolean;
}

export interface DesktopUpdateStatusInfo {
  isDesktop: boolean;
  platform: string;
  appVersion: string;
  bundledVersion: string;
  activeVersion: string;
  previousVersion: string | null;
  canRollback: boolean;
  isPatched: boolean;
  githubOwner: string;
  githubRepo: string;
  manifestUrl: string;
  lastCheckedAt: string | null;
  lastUpdatedAt: string | null;
  userDataDir?: string;
  savesBackupDir?: string;
  updatesDir?: string;
  history: UpdateVersionRecord[];
}

export interface UpdateCheckResult {
  ok: boolean;
  currentVersion: string;
  updateAvailable: boolean;
  manifest: UpdateManifest | null;
  checkedAt: string;
  sourceUrl: string;
  error?: string;
  offline?: boolean;
}

export interface UpdateProgressEvent {
  phase:
    | 'idle'
    | 'backing_up'
    | 'downloading'
    | 'verifying'
    | 'extracting'
    | 'switching'
    | 'ready'
    | 'error';
  percent: number;
  downloadedBytes?: number;
  totalBytes?: number;
  message: string;
}

export interface UserDataBackupSnapshot {
  createdAt: string;
  appVersion: string;
  activeSlotId: string | null;
  saveSlotsCount: number;
  saves: unknown[];
  savesIndex: unknown[];
  customDatabase: unknown;
  gameSettings: unknown;
  savedCoaches: unknown[];
}

export interface UpdateInstallResult {
  ok: boolean;
  installedVersion?: string;
  updateType?: UpdatePackageType;
  requiresRestart?: boolean;
  installerLaunched?: boolean;
  backupId?: string;
  backupPath?: string;
  error?: string;
}

export interface RollbackResult {
  ok: boolean;
  restoredVersion?: string;
  error?: string;
}
