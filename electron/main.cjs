const { app, BrowserWindow, Menu, ipcMain, protocol, shell } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const APP_NAME = 'Football Manager Brasil';
const APP_PROTOCOL = 'fmb';
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const DEFAULT_UPDATE_CONFIG_PATH = path.join(__dirname, 'update-config.json');

// Enforce a constant app name and userData folder across all future updates
// so IndexedDB, localStorage, and native backups are never lost on reinstall/update.
app.setName(APP_NAME);
if (process.platform === 'win32') {
  app.setAppUserModelId('com.fmb.footballmanagerbrasil');
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_PROTOCOL,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

let mainWindowRef = null;
let healthWatchdogTimer = null;

function getSaveDirectories() {
  const userDataDir = app.getPath('userData');
  const savesBackupDir = path.join(userDataDir, 'saves-backup');
  const customDbBackupDir = path.join(userDataDir, 'custom-database');
  const updatesDir = path.join(userDataDir, 'updates');
  const versionsDir = path.join(updatesDir, 'versions');
  const preUpdateBackupsDir = path.join(updatesDir, 'pre-update-backups');
  const downloadsDir = path.join(updatesDir, 'downloads');
  return {
    userDataDir,
    savesBackupDir,
    customDbBackupDir,
    updatesDir,
    versionsDir,
    preUpdateBackupsDir,
    downloadsDir,
  };
}

function buildGitHubReleaseManifestUrl(owner, repo, assetName = 'manifest.json') {
  const cleanOwner = String(owner || '').trim();
  const cleanRepo = String(repo || '').trim();
  const cleanAsset = String(assetName || 'manifest.json').trim() || 'manifest.json';
  if (!cleanOwner || !cleanRepo) return '';
  return `https://github.com/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}/releases/latest/download/${encodeURIComponent(cleanAsset)}`;
}

function readUpdateConfig() {
  const fallback = {
    provider: 'github-releases',
    githubOwner: '',
    githubRepo: '',
    manifestAssetName: 'manifest.json',
    manifestUrl: '',
    channel: 'stable',
    allowLocalhostTesting: true,
    publicKeyPem: '',
  };
  let merged = { ...fallback };
  try {
    if (fs.existsSync(DEFAULT_UPDATE_CONFIG_PATH)) {
      const raw = JSON.parse(fs.readFileSync(DEFAULT_UPDATE_CONFIG_PATH, 'utf8'));
      if (raw && typeof raw === 'object') {
        merged = { ...merged, ...raw };
      }
    }
  } catch {
    // ignore malformed default config
  }

  const { updatesDir } = getSaveDirectories();
  const userOverridePath = path.join(updatesDir, 'config.json');
  try {
    if (fs.existsSync(userOverridePath)) {
      const override = JSON.parse(fs.readFileSync(userOverridePath, 'utf8'));
      if (override && typeof override === 'object') {
        if (typeof override.githubOwner === 'string') {
          merged.githubOwner = override.githubOwner.trim();
        }
        if (typeof override.githubRepo === 'string') {
          merged.githubRepo = override.githubRepo.trim();
        }
        if (typeof override.manifestUrl === 'string') {
          merged.manifestUrl = override.manifestUrl.trim();
        }
      }
    }
  } catch {
    // ignore
  }

  if (!merged.manifestUrl && merged.githubOwner && merged.githubRepo) {
    merged.manifestUrl = buildGitHubReleaseManifestUrl(
      merged.githubOwner,
      merged.githubRepo,
      merged.manifestAssetName
    );
  }

  if (process.env.FMB_UPDATE_MANIFEST_URL && process.env.FMB_UPDATE_MANIFEST_URL.trim()) {
    merged.manifestUrl = process.env.FMB_UPDATE_MANIFEST_URL.trim();
  }

  return merged;
}

function saveUserUpdateConfig(patch) {
  const { updatesDir } = getSaveDirectories();
  fs.mkdirSync(updatesDir, { recursive: true });
  const userOverridePath = path.join(updatesDir, 'config.json');
  let existing = {};
  try {
    if (fs.existsSync(userOverridePath)) {
      existing = JSON.parse(fs.readFileSync(userOverridePath, 'utf8')) || {};
    }
  } catch {
    existing = {};
  }
  const next = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(userOverridePath, JSON.stringify(next, null, 2), 'utf8');
  return next;
}

function getActiveStatePath() {
  const { updatesDir } = getSaveDirectories();
  return path.join(updatesDir, 'active-state.json');
}

function compareSemver(a, b) {
  const parse = (v) =>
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

function isConfinedPath(targetPath, baseDir) {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedBase = path.resolve(baseDir);
  return resolvedTarget === resolvedBase || resolvedTarget.startsWith(resolvedBase + path.sep);
}

function readActiveUpdateState() {
  const bundledVersion = app.getVersion() || '1.0.0';
  const { versionsDir } = getSaveDirectories();
  const statePath = getActiveStatePath();

  const defaultState = {
    bundledVersion,
    activeVersion: bundledVersion,
    activeBundleDir: null,
    previousVersion: null,
    previousBundleDir: null,
    lastCheckedAt: null,
    lastUpdatedAt: null,
    pendingHealthCheckVersion: null,
    history: [
      {
        version: bundledVersion,
        type: 'bundled',
        installedAt: new Date().toISOString(),
        bundleDir: null,
      },
    ],
  };

  try {
    if (!fs.existsSync(statePath)) {
      return defaultState;
    }
    const parsed = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    if (!parsed || typeof parsed !== 'object') return defaultState;

    // If the user reinstalled a newer .exe bundled version, reset active patch if bundled is newer
    if (compareSemver(bundledVersion, parsed.activeVersion || '0.0.0') > 0) {
      const upgraded = {
        ...defaultState,
        previousVersion: parsed.activeVersion || null,
        previousBundleDir: null,
        lastCheckedAt: parsed.lastCheckedAt || null,
        lastUpdatedAt: new Date().toISOString(),
        history: [
          ...(Array.isArray(parsed.history) ? parsed.history : []),
          {
            version: bundledVersion,
            type: 'bundled',
            installedAt: new Date().toISOString(),
            bundleDir: null,
          },
        ],
      };
      writeActiveUpdateState(upgraded);
      return upgraded;
    }

    // Validate activeBundleDir still exists and is confined inside versionsDir
    let activeBundleDir = parsed.activeBundleDir || null;
    let activeVersion = parsed.activeVersion || bundledVersion;
    if (activeBundleDir) {
      if (
        !isConfinedPath(activeBundleDir, versionsDir) ||
        !fs.existsSync(path.join(activeBundleDir, 'index.html'))
      ) {
        activeBundleDir = null;
        activeVersion = bundledVersion;
      }
    }

    let previousBundleDir = parsed.previousBundleDir || null;
    if (
      previousBundleDir &&
      (!isConfinedPath(previousBundleDir, versionsDir) ||
        !fs.existsSync(path.join(previousBundleDir, 'index.html')))
    ) {
      previousBundleDir = null;
    }

    return {
      ...defaultState,
      ...parsed,
      bundledVersion,
      activeVersion,
      activeBundleDir,
      previousBundleDir,
      history: Array.isArray(parsed.history) && parsed.history.length > 0 ? parsed.history : defaultState.history,
    };
  } catch {
    return defaultState;
  }
}

function writeActiveUpdateState(state) {
  const { updatesDir } = getSaveDirectories();
  fs.mkdirSync(updatesDir, { recursive: true });
  fs.writeFileSync(getActiveStatePath(), JSON.stringify(state, null, 2), 'utf8');
}

function ensurePersistentDirectories() {
  const {
    userDataDir,
    savesBackupDir,
    customDbBackupDir,
    updatesDir,
    versionsDir,
    preUpdateBackupsDir,
    downloadsDir,
  } = getSaveDirectories();
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.mkdirSync(savesBackupDir, { recursive: true });
  fs.mkdirSync(customDbBackupDir, { recursive: true });
  fs.mkdirSync(updatesDir, { recursive: true });
  fs.mkdirSync(versionsDir, { recursive: true });
  fs.mkdirSync(preUpdateBackupsDir, { recursive: true });
  fs.mkdirSync(downloadsDir, { recursive: true });

  const state = readActiveUpdateState();
  if (!fs.existsSync(getActiveStatePath())) {
    writeActiveUpdateState(state);
  }

  const metaFile = path.join(userDataDir, 'install-metadata.json');
  const now = new Date().toISOString();
  let existing = null;
  try {
    if (fs.existsSync(metaFile)) {
      existing = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    }
  } catch {
    existing = null;
  }

  const nextMeta = {
    appName: APP_NAME,
    firstInstalledAt: existing?.firstInstalledAt || now,
    lastLaunchedAt: now,
    lastLaunchedVersion: state.activeVersion,
    bundledVersion: app.getVersion(),
    storageOrigin: `${APP_PROTOCOL}://app`,
  };

  try {
    fs.writeFileSync(metaFile, JSON.stringify(nextMeta, null, 2), 'utf8');
  } catch {
    // Non-fatal
  }
}

function isLocalhostUrl(parsed) {
  return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
}

function isPrivateOrMetadataIp(hostname) {
  const h = (hostname || '').toLowerCase();
  if (h === '169.254.169.254' || h === '0.0.0.0' || h === '::1' || h === '[::1]') return true;
  if (/^10\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  if (/^169\.254\./.test(h)) return true;
  return false;
}

function validateRemoteUpdateUrl(rawUrl, allowLocalhostTesting = true) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new Error('URL de atualização inválida.');
  }

  const isLocal = isLocalhostUrl(parsed);
  if (parsed.protocol === 'https:') {
    if (!isLocal && isPrivateOrMetadataIp(parsed.hostname)) {
      throw new Error('Endereço de rede privada bloqueado por segurança.');
    }
    return parsed.toString();
  }

  if (parsed.protocol === 'http:' && isLocal && allowLocalhostTesting) {
    return parsed.toString();
  }

  throw new Error('Por segurança, o servidor de atualizações deve usar HTTPS.');
}

function verifyManifestSignature(manifest, publicKeyPem) {
  if (!publicKeyPem || !publicKeyPem.trim()) return true;
  if (!manifest.signature || typeof manifest.signature !== 'string') {
    throw new Error('Manifesto sem assinatura digital obrigatória.');
  }
  const payload = `${manifest.version}|${manifest.updateType}|${manifest.sha256.toLowerCase()}|${manifest.downloadUrl}`;
  const isValid = crypto.verify(
    null,
    Buffer.from(payload, 'utf8'),
    publicKeyPem,
    Buffer.from(manifest.signature, 'base64')
  );
  if (!isValid) {
    throw new Error('Assinatura digital da atualização inválida.');
  }
  return true;
}

// Pure-Node secure ZIP extractor using Central Directory (supports Store=0 and Deflate=8)
function extractZipSafely(zipBuffer, targetDir) {
  const EOCD_SIG = 0x06054b50;
  const CD_SIG = 0x02014b50;
  const LFH_SIG = 0x04034b50;

  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBuffer.length - 65557);
  for (let i = zipBuffer.length - 22; i >= minOffset; i--) {
    if (zipBuffer.readUInt32LE(i) === EOCD_SIG) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Arquivo ZIP corrompido ou inválido (EOCD ausente).');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  const rawEntries = [];
  let cursor = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (cursor + 46 > zipBuffer.length || zipBuffer.readUInt32LE(cursor) !== CD_SIG) {
      throw new Error('Cabeçalho central do pacote ZIP inválido.');
    }
    const compressionMethod = zipBuffer.readUInt16LE(cursor + 10);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const uncompressedSize = zipBuffer.readUInt32LE(cursor + 24);
    const nameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const externalAttrs = zipBuffer.readUInt32LE(cursor + 38);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);
    const entryName = zipBuffer.toString('utf8', cursor + 46, cursor + 46 + nameLen);

    cursor += 46 + nameLen + extraLen + commentLen;

    // Reject POSIX symlinks (mode 0120000)
    const unixMode = (externalAttrs >>> 16) & 0o170000;
    if (unixMode === 0o120000) {
      throw new Error(`Link simbólico não permitido no pacote: ${entryName}`);
    }

    rawEntries.push({
      entryName: entryName.replace(/\\/g, '/'),
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
  }

  // Normalize optional single top-level "dist/" folder so both dist/index.html and index.html work
  const fileEntries = rawEntries.filter((e) => !e.entryName.endsWith('/'));
  const allStartWithDist =
    fileEntries.length > 0 && fileEntries.every((e) => e.entryName.startsWith('dist/'));

  fs.mkdirSync(targetDir, { recursive: true });
  const resolvedTargetBase = path.resolve(targetDir);

  let extractedCount = 0;
  for (const entry of fileEntries) {
    let relPath = allStartWithDist ? entry.entryName.slice('dist/'.length) : entry.entryName;
    relPath = relPath.replace(/^\/+/, '');
    if (!relPath) continue;

    if (relPath.includes('\0') || /^[a-zA-Z]:/.test(relPath)) {
      throw new Error(`Caminho inseguro detectado no pacote: ${entry.entryName}`);
    }

    const segments = relPath.split('/');
    if (segments.some((s) => s === '..' || s === '.')) {
      throw new Error(`Tentativa de travessia de diretório bloqueada: ${entry.entryName}`);
    }

    const destPath = path.resolve(resolvedTargetBase, ...segments);
    if (!isConfinedPath(destPath, resolvedTargetBase) || destPath === resolvedTargetBase) {
      throw new Error(`Arquivo fora do diretório de destino bloqueado: ${entry.entryName}`);
    }

    const lfhOff = entry.localHeaderOffset;
    if (lfhOff + 30 > zipBuffer.length || zipBuffer.readUInt32LE(lfhOff) !== LFH_SIG) {
      throw new Error(`Cabeçalho local inválido para ${entry.entryName}`);
    }
    const lfhNameLen = zipBuffer.readUInt16LE(lfhOff + 26);
    const lfhExtraLen = zipBuffer.readUInt16LE(lfhOff + 28);
    const dataStart = lfhOff + 30 + lfhNameLen + lfhExtraLen;
    const dataEnd = dataStart + entry.compressedSize;
    if (dataEnd > zipBuffer.length) {
      throw new Error(`Dados truncados para ${entry.entryName}`);
    }

    const compressedSlice = zipBuffer.subarray(dataStart, dataEnd);
    let content;
    if (entry.compressionMethod === 0) {
      content = compressedSlice;
    } else if (entry.compressionMethod === 8) {
      content = zlib.inflateRawSync(compressedSlice);
    } else {
      throw new Error(`Método de compressão ZIP não suportado (${entry.compressionMethod}) em ${entry.entryName}`);
    }

    if (content.length !== entry.uncompressedSize) {
      throw new Error(`Tamanho extraído divergente para ${entry.entryName}`);
    }

    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, content);
    extractedCount++;
  }

  return extractedCount;
}

function sendProgress(progress) {
  if (mainWindowRef && !mainWindowRef.isDestroyed()) {
    mainWindowRef.webContents.send('fmb:update-progress', progress);
  }
}

function createAutomaticPreUpdateBackup(fromVersion, toVersion, userBackupSnapshot) {
  const { savesBackupDir, customDbBackupDir, preUpdateBackupsDir } = getSaveDirectories();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeFrom = String(fromVersion).replace(/[^a-zA-Z0-9._-]/g, '_');
  const safeTo = String(toVersion).replace(/[^a-zA-Z0-9._-]/g, '_');
  const backupId = `${stamp}_v${safeFrom}_to_v${safeTo}`;
  const backupDir = path.join(preUpdateBackupsDir, backupId);

  fs.mkdirSync(backupDir, { recursive: true });

  if (userBackupSnapshot && typeof userBackupSnapshot === 'object') {
    fs.writeFileSync(
      path.join(backupDir, 'user-data-snapshot.json'),
      JSON.stringify(userBackupSnapshot, null, 2),
      'utf8'
    );
  }

  const copyDirIfNotEmpty = (src, dest) => {
    if (!fs.existsSync(src)) return;
    const entries = fs.readdirSync(src, { withFileTypes: true });
    if (entries.length === 0) return;
    fs.mkdirSync(dest, { recursive: true });
    for (const e of entries) {
      const s = path.join(src, e.name);
      const d = path.join(dest, e.name);
      if (e.isDirectory()) copyDirIfNotEmpty(s, d);
      else if (e.isFile()) fs.copyFileSync(s, d);
    }
  };

  copyDirIfNotEmpty(savesBackupDir, path.join(backupDir, 'saves-backup'));
  copyDirIfNotEmpty(customDbBackupDir, path.join(backupDir, 'custom-database'));

  const meta = {
    id: backupId,
    createdAt: new Date().toISOString(),
    fromVersion,
    toVersion,
    savesCount: Number(userBackupSnapshot?.saveSlotsCount || 0),
    hasUserSnapshot: Boolean(userBackupSnapshot),
  };
  fs.writeFileSync(path.join(backupDir, 'backup-meta.json'), JSON.stringify(meta, null, 2), 'utf8');

  return { backupId, backupDir };
}

function registerOfflineAssetProtocol() {
  protocol.handle(APP_PROTOCOL, async (request) => {
    try {
      const url = new URL(request.url);
      let reqPath = decodeURIComponent(url.pathname || '/');
      if (reqPath === '/' || reqPath === '') {
        reqPath = '/index.html';
      }

      const normalizedRel = path.normalize(reqPath).replace(/^([/\\])+/, '');
      const state = readActiveUpdateState();
      const activePatchRoot = state.activeBundleDir;

      let targetPath = null;

      // 1) Serve from active hot-swapped patch directory first if available
      if (activePatchRoot && fs.existsSync(path.join(activePatchRoot, 'index.html'))) {
        const candidate = path.resolve(activePatchRoot, normalizedRel);
        if (
          isConfinedPath(candidate, activePatchRoot) &&
          fs.existsSync(candidate) &&
          !fs.statSync(candidate).isDirectory()
        ) {
          targetPath = candidate;
        } else if (!path.extname(normalizedRel)) {
          const spaFallback = path.join(activePatchRoot, 'index.html');
          if (fs.existsSync(spaFallback)) {
            targetPath = spaFallback;
          }
        }
      }

      // 2) Fallback to bundled app.asar/dist for unchanged assets (crests, base images) or unpatched baseline
      if (!targetPath) {
        let bundledCandidate = path.resolve(DIST_DIR, normalizedRel);
        if (!isConfinedPath(bundledCandidate, DIST_DIR)) {
          return new Response('Forbidden', { status: 403 });
        }
        if (!fs.existsSync(bundledCandidate) || fs.statSync(bundledCandidate).isDirectory()) {
          if (!path.extname(bundledCandidate)) {
            bundledCandidate = path.join(DIST_DIR, 'index.html');
          } else {
            return new Response('Not Found', { status: 404 });
          }
        }
        targetPath = bundledCandidate;
      }

      const ext = path.extname(targetPath).toLowerCase();
      const mimeType = MIME_TYPES[ext] || 'application/octet-stream';
      const data = await fs.promises.readFile(targetPath);

      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Cache-Control': 'no-cache',
        },
      });
    } catch {
      return new Response('Internal Error', { status: 500 });
    }
  });
}

function resolveWindowIcon() {
  const candidates = [
    path.join(__dirname, 'resources', 'icon.ico'),
    path.join(__dirname, 'resources', 'icon.png'),
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function startPatchHealthWatchdog() {
  if (healthWatchdogTimer) {
    clearTimeout(healthWatchdogTimer);
    healthWatchdogTimer = null;
  }
  const state = readActiveUpdateState();
  if (!state.pendingHealthCheckVersion) return;

  healthWatchdogTimer = setTimeout(() => {
    const latest = readActiveUpdateState();
    if (latest.pendingHealthCheckVersion && latest.activeVersion === latest.pendingHealthCheckVersion) {
      // Auto-recover if a newly installed patch failed to boot cleanly within 15s
      const restoredVersion = latest.previousVersion || latest.bundledVersion;
      const restoredDir = latest.previousBundleDir || null;
      writeActiveUpdateState({
        ...latest,
        activeVersion: restoredVersion,
        activeBundleDir: restoredDir,
        previousVersion: null,
        previousBundleDir: null,
        pendingHealthCheckVersion: null,
      });
      if (mainWindowRef && !mainWindowRef.isDestroyed()) {
        void mainWindowRef.loadURL(`${APP_PROTOCOL}://app/index.html`);
      }
    }
  }, 15000);
}

function createMainWindow() {
  const iconPath = resolveWindowIcon();
  const win = new BrowserWindow({
    width: 1366,
    height: 768,
    minWidth: 1024,
    minHeight: 640,
    title: APP_NAME,
    ...(iconPath ? { icon: iconPath } : {}),
    backgroundColor: '#060a12',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      backgroundThrottling: false,
    },
  });

  mainWindowRef = win;
  Menu.setApplicationMenu(null);

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('closed', () => {
    if (mainWindowRef === win) {
      mainWindowRef = null;
    }
  });

  // Prevent arbitrary popups; allow external https links in system browser if explicitly triggered
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  startPatchHealthWatchdog();

  const devUrl = process.env.ELECTRON_RENDERER_URL;
  if (devUrl) {
    void win.loadURL(devUrl);
  } else {
    void win.loadURL(`${APP_PROTOCOL}://app/index.html`);
  }

  return win;
}

function buildDesktopInfoPayload() {
  const dirs = getSaveDirectories();
  const state = readActiveUpdateState();
  const cfg = readUpdateConfig();
  return {
    isDesktop: true,
    platform: process.platform,
    appVersion: state.activeVersion,
    bundledVersion: state.bundledVersion,
    activeVersion: state.activeVersion,
    previousVersion: state.previousVersion,
    canRollback: Boolean(
      state.activeBundleDir && (state.previousVersion || state.bundledVersion !== state.activeVersion)
    ),
    isPatched: Boolean(state.activeBundleDir),
    githubOwner: cfg.githubOwner || '',
    githubRepo: cfg.githubRepo || '',
    manifestUrl: cfg.manifestUrl || '',
    lastCheckedAt: state.lastCheckedAt || null,
    lastUpdatedAt: state.lastUpdatedAt || null,
    history: state.history || [],
    storageOrigin: `${APP_PROTOCOL}://app`,
    ...dirs,
  };
}

ipcMain.handle('fmb:get-desktop-info', () => buildDesktopInfoPayload());

ipcMain.handle('fmb:notify-app-ready', () => {
  if (healthWatchdogTimer) {
    clearTimeout(healthWatchdogTimer);
    healthWatchdogTimer = null;
  }
  const state = readActiveUpdateState();
  if (state.pendingHealthCheckVersion) {
    writeActiveUpdateState({
      ...state,
      pendingHealthCheckVersion: null,
    });
  }
  return true;
});

ipcMain.handle('fmb:open-saves-folder', async () => {
  const { savesBackupDir } = getSaveDirectories();
  fs.mkdirSync(savesBackupDir, { recursive: true });
  await shell.openPath(savesBackupDir);
  return true;
});

ipcMain.handle('fmb:write-save-backup', async (_event, payload) => {
  if (!payload || typeof payload.fileName !== 'string' || typeof payload.content !== 'string') {
    return { ok: false, error: 'Payload inválido.' };
  }
  const safeName = path.basename(payload.fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
  const { savesBackupDir } = getSaveDirectories();
  fs.mkdirSync(savesBackupDir, { recursive: true });
  const target = path.join(savesBackupDir, safeName);
  await fs.promises.writeFile(target, payload.content, 'utf8');
  return { ok: true, filePath: target };
});

ipcMain.handle('fmb:set-update-feed-url', async (_event, nextUrl) => {
  const cfg = readUpdateConfig();
  const validated = validateRemoteUpdateUrl(nextUrl, cfg.allowLocalhostTesting);
  saveUserUpdateConfig({ manifestUrl: validated });
  return { ok: true, manifestUrl: validated };
});

ipcMain.handle('fmb:set-github-repo', async (_event, payload) => {
  const owner = String(payload?.githubOwner || '').trim();
  const repo = String(payload?.githubRepo || '').trim();
  if (!/^[a-zA-Z0-9._-]+$/.test(owner) || !/^[a-zA-Z0-9._-]+$/.test(repo)) {
    throw new Error('Informe um usuário e nome de repositório GitHub válidos.');
  }
  const cfg = readUpdateConfig();
  const manifestUrl = buildGitHubReleaseManifestUrl(owner, repo, cfg.manifestAssetName);
  saveUserUpdateConfig({
    provider: 'github-releases',
    githubOwner: owner,
    githubRepo: repo,
    manifestUrl,
  });
  return { ok: true, githubOwner: owner, githubRepo: repo, manifestUrl };
});

ipcMain.handle('fmb:check-updates', async (_event, customManifestUrl) => {
  const cfg = readUpdateConfig();
  const state = readActiveUpdateState();
  const checkedAt = new Date().toISOString();
  const candidateUrl = String(customManifestUrl || cfg.manifestUrl || '').trim();

  if (!candidateUrl) {
    return {
      ok: false,
      currentVersion: state.activeVersion,
      updateAvailable: false,
      manifest: null,
      checkedAt,
      sourceUrl: '',
      error:
        'Repositório GitHub ainda não configurado. Informe seu usuário e repositório nas configurações do atualizador ou em electron/update-config.json.',
    };
  }

  let targetUrl;
  try {
    targetUrl = validateRemoteUpdateUrl(candidateUrl, cfg.allowLocalhostTesting);
  } catch (err) {
    return {
      ok: false,
      currentVersion: state.activeVersion,
      updateAvailable: false,
      manifest: null,
      checkedAt,
      sourceUrl: candidateUrl,
      error: err instanceof Error ? err.message : 'URL inválida.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        Accept: 'application/json',
        'Cache-Control': 'no-cache',
        'User-Agent': 'Football-Manager-Brasil-Updater',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.url) {
      validateRemoteUpdateUrl(res.url, cfg.allowLocalhostTesting);
    }

    if (!res.ok) {
      if (res.status === 404 && /github\.com/i.test(targetUrl)) {
        throw new Error(
          'Nenhuma Release pública com manifest.json encontrada no GitHub (HTTP 404). Confira se o repositório está público e se a Release publicada contém manifest.json.'
        );
      }
      throw new Error(`Servidor respondeu com HTTP ${res.status}.`);
    }

    const raw = await res.json();
    if (!raw || typeof raw.version !== 'string' || typeof raw.downloadUrl !== 'string') {
      throw new Error('Formato de manifesto de atualização inválido.');
    }
    if (!/^[a-fA-F0-9]{64}$/.test(String(raw.sha256 || ''))) {
      throw new Error('Manifesto sem hash SHA-256 válido.');
    }

    const validatedDownloadUrl = validateRemoteUpdateUrl(raw.downloadUrl, cfg.allowLocalhostTesting);
    let updateType = raw.updateType === 'installer' ? 'installer' : 'patch';
    let finalDownloadUrl = validatedDownloadUrl;
    let finalSha256 = raw.sha256.toLowerCase();
    let finalSize = Number(raw.size || 0);

    // If patch requires a newer bundled Electron shell and installerUrl is provided, switch to installer
    if (
      updateType === 'patch' &&
      raw.minBundledVersion &&
      compareSemver(state.bundledVersion, raw.minBundledVersion) < 0
    ) {
      if (!raw.installerUrl || !/^[a-fA-F0-9]{64}$/.test(String(raw.installerSha256 || ''))) {
        throw new Error(
          `Esta atualização exige o instalador completo v${raw.minBundledVersion} ou superior.`
        );
      }
      updateType = 'installer';
      finalDownloadUrl = validateRemoteUpdateUrl(raw.installerUrl, cfg.allowLocalhostTesting);
      finalSha256 = raw.installerSha256.toLowerCase();
      finalSize = Number(raw.installerSize || raw.size || 0);
    }

    const manifest = {
      version: raw.version.trim(),
      releaseDate: String(raw.releaseDate || checkedAt.slice(0, 10)),
      channel: String(raw.channel || cfg.channel || 'stable'),
      title: String(raw.title || `Atualização ${raw.version}`),
      notes: Array.isArray(raw.notes) ? raw.notes.map((n) => String(n)) : [],
      updateType,
      downloadUrl: finalDownloadUrl,
      sha256: finalSha256,
      size: finalSize,
      minBundledVersion: raw.minBundledVersion ? String(raw.minBundledVersion) : undefined,
      signature: typeof raw.signature === 'string' ? raw.signature : undefined,
    };

    verifyManifestSignature(manifest, cfg.publicKeyPem);

    writeActiveUpdateState({
      ...state,
      lastCheckedAt: checkedAt,
    });

    const updateAvailable = compareSemver(manifest.version, state.activeVersion) > 0;
    return {
      ok: true,
      currentVersion: state.activeVersion,
      updateAvailable,
      manifest: updateAvailable ? manifest : null,
      checkedAt,
      sourceUrl: targetUrl,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Falha ao verificar atualizações.';
    const offline = /fetch failed|network|enotfound|econnrefused|aborted/i.test(msg);
    return {
      ok: false,
      currentVersion: state.activeVersion,
      updateAvailable: false,
      manifest: null,
      checkedAt,
      sourceUrl: targetUrl,
      offline,
      error: offline
        ? 'Sem conexão com o servidor de atualizações no momento.'
        : msg,
    };
  }
});

ipcMain.handle('fmb:download-install-update', async (_event, payload) => {
  const cfg = readUpdateConfig();
  const state = readActiveUpdateState();
  const { versionsDir, downloadsDir } = getSaveDirectories();

  const manifest = payload?.manifest;
  const userBackupSnapshot = payload?.userBackupSnapshot;

  if (!manifest || typeof manifest.version !== 'string' || typeof manifest.downloadUrl !== 'string') {
    return { ok: false, error: 'Manifesto de atualização ausente.' };
  }

  if (compareSemver(manifest.version, state.activeVersion) <= 0) {
    return { ok: false, error: 'A versão solicitada não é superior à versão atual.' };
  }

  let safeDownloadUrl;
  try {
    safeDownloadUrl = validateRemoteUpdateUrl(manifest.downloadUrl, cfg.allowLocalhostTesting);
    verifyManifestSignature(manifest, cfg.publicKeyPem);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Validação falhou.' };
  }

  const safeVersionSlug = manifest.version.replace(/[^a-zA-Z0-9._-]/g, '_');
  const ext = manifest.updateType === 'installer' ? '.exe' : '.zip';
  const tempDownloadPath = path.join(downloadsDir, `fmb-update-${safeVersionSlug}-${Date.now()}${ext}`);

  try {
    sendProgress({
      phase: 'backing_up',
      percent: 8,
      message: 'Criando backup automático das carreiras, clubes e configurações...',
    });

    const { backupId, backupDir } = createAutomaticPreUpdateBackup(
      state.activeVersion,
      manifest.version,
      userBackupSnapshot
    );

    sendProgress({
      phase: 'downloading',
      percent: 15,
      downloadedBytes: 0,
      totalBytes: manifest.size || 0,
      message: `Baixando versão ${manifest.version}...`,
    });

    const res = await fetch(safeDownloadUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'Cache-Control': 'no-cache',
        'User-Agent': 'Football-Manager-Brasil-Updater',
      },
    });
    if (res.url) {
      validateRemoteUpdateUrl(res.url, cfg.allowLocalhostTesting);
    }
    if (!res.ok) {
      throw new Error(`Falha ao baixar pacote (HTTP ${res.status}).`);
    }

    const totalBytes = Number(res.headers.get('content-length') || manifest.size || 0);
    const reader = res.body?.getReader();
    const chunks = [];
    const hash = crypto.createHash('sha256');
    let downloadedBytes = 0;

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          hash.update(value);
          downloadedBytes += value.byteLength;
          const pct =
            totalBytes > 0
              ? Math.min(72, 15 + Math.round((downloadedBytes / totalBytes) * 57))
              : 45;
          sendProgress({
            phase: 'downloading',
            percent: pct,
            downloadedBytes,
            totalBytes,
            message: `Baixando versão ${manifest.version}...`,
          });
        }
      }
    } else {
      const arrBuf = await res.arrayBuffer();
      const buf = Buffer.from(arrBuf);
      chunks.push(buf);
      hash.update(buf);
      downloadedBytes = buf.length;
    }

    const fullBuffer = Buffer.concat(chunks);

    sendProgress({
      phase: 'verifying',
      percent: 78,
      downloadedBytes,
      totalBytes: fullBuffer.length,
      message: 'Verificando integridade criptográfica SHA-256...',
    });

    const computedSha = hash.digest('hex').toLowerCase();
    if (computedSha !== String(manifest.sha256 || '').toLowerCase()) {
      throw new Error('Verificação de integridade SHA-256 falhou. Atualização abortada.');
    }

    if (manifest.updateType === 'installer') {
      await fs.promises.writeFile(tempDownloadPath, fullBuffer);
      sendProgress({
        phase: 'ready',
        percent: 100,
        message: 'Instalador verificado. Abrindo assistente de instalação...',
      });
      await shell.openPath(tempDownloadPath);
      return {
        ok: true,
        installedVersion: manifest.version,
        updateType: 'installer',
        installerLaunched: true,
        requiresRestart: false,
        backupId,
        backupPath: backupDir,
      };
    }

    // Differential / web-bundle patch installation
    sendProgress({
      phase: 'extracting',
      percent: 86,
      message: 'Extraindo arquivos da nova versão com segurança...',
    });

    const stagingDir = path.join(versionsDir, `.staging-v${safeVersionSlug}-${Date.now()}`);
    const finalVersionDir = path.join(versionsDir, `v${safeVersionSlug}`);

    try {
      const extractedCount = extractZipSafely(fullBuffer, stagingDir);
      if (extractedCount === 0 || !fs.existsSync(path.join(stagingDir, 'index.html'))) {
        throw new Error('Pacote de atualização inválido (index.html ausente).');
      }

      sendProgress({
        phase: 'switching',
        percent: 94,
        message: 'Ativando nova versão e preservando dados...',
      });

      if (fs.existsSync(finalVersionDir)) {
        fs.rmSync(finalVersionDir, { recursive: true, force: true });
      }
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          fs.renameSync(stagingDir, finalVersionDir);
          break;
        } catch (renameErr) {
          if (attempt === 3) throw renameErr;
          await new Promise((r) => setTimeout(r, 150));
        }
      }

      const nextHistory = [
        ...(Array.isArray(state.history) ? state.history : []),
        {
          version: manifest.version,
          type: 'patch',
          installedAt: new Date().toISOString(),
          bundleDir: finalVersionDir,
          notes: manifest.notes || [],
        },
      ].slice(-15);

      writeActiveUpdateState({
        ...state,
        previousVersion: state.activeVersion,
        previousBundleDir: state.activeBundleDir,
        activeVersion: manifest.version,
        activeBundleDir: finalVersionDir,
        lastUpdatedAt: new Date().toISOString(),
        pendingHealthCheckVersion: manifest.version,
        history: nextHistory,
      });

      sendProgress({
        phase: 'ready',
        percent: 100,
        message: `Versão ${manifest.version} instalada com sucesso!`,
      });

      return {
        ok: true,
        installedVersion: manifest.version,
        updateType: 'patch',
        requiresRestart: true,
        backupId,
        backupPath: backupDir,
      };
    } catch (extractErr) {
      fs.rmSync(stagingDir, { recursive: true, force: true });
      throw extractErr;
    }
  } catch (err) {
    try {
      if (fs.existsSync(tempDownloadPath)) fs.unlinkSync(tempDownloadPath);
    } catch {
      // ignore cleanup error
    }
    const msg = err instanceof Error ? err.message : 'Erro ao instalar atualização.';
    sendProgress({
      phase: 'error',
      percent: 0,
      message: msg,
    });
    return { ok: false, error: msg };
  }
});

ipcMain.handle('fmb:rollback-update', async () => {
  const state = readActiveUpdateState();
  const { versionsDir } = getSaveDirectories();

  if (!state.activeBundleDir) {
    return { ok: false, error: 'Você já está executando a versão original do instalador.' };
  }

  let targetVersion = state.previousVersion || state.bundledVersion;
  let targetBundleDir = state.previousBundleDir || null;

  if (targetBundleDir) {
    if (
      !isConfinedPath(targetBundleDir, versionsDir) ||
      !fs.existsSync(path.join(targetBundleDir, 'index.html'))
    ) {
      targetBundleDir = null;
      targetVersion = state.bundledVersion;
    }
  }

  writeActiveUpdateState({
    ...state,
    activeVersion: targetVersion,
    activeBundleDir: targetBundleDir,
    previousVersion: null,
    previousBundleDir: null,
    pendingHealthCheckVersion: null,
    lastUpdatedAt: new Date().toISOString(),
  });

  return { ok: true, restoredVersion: targetVersion };
});

ipcMain.handle('fmb:reload-app', () => {
  if (mainWindowRef && !mainWindowRef.isDestroyed()) {
    startPatchHealthWatchdog();
    const devUrl = process.env.ELECTRON_RENDERER_URL;
    if (devUrl) {
      void mainWindowRef.loadURL(devUrl);
    } else {
      void mainWindowRef.loadURL(`${APP_PROTOCOL}://app/index.html`);
    }
    return true;
  }
  return false;
});

ipcMain.handle('fmb:save-pre-update-backup-snapshot', async (_event, snapshot) => {
  const state = readActiveUpdateState();
  const res = createAutomaticPreUpdateBackup(state.activeVersion, 'manual', snapshot);
  return { ok: true, ...res };
});

ipcMain.handle('fmb:list-pre-update-backups', () => {
  const { preUpdateBackupsDir } = getSaveDirectories();
  if (!fs.existsSync(preUpdateBackupsDir)) return [];
  const entries = fs.readdirSync(preUpdateBackupsDir, { withFileTypes: true });
  const list = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const metaPath = path.join(preUpdateBackupsDir, e.name, 'backup-meta.json');
    if (fs.existsSync(metaPath)) {
      try {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        list.push({ ...meta, dirPath: path.join(preUpdateBackupsDir, e.name) });
      } catch {
        // skip corrupt meta
      }
    }
  }
  list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return list;
});

ipcMain.handle('fmb:read-pre-update-backup', (_event, backupId) => {
  const { preUpdateBackupsDir } = getSaveDirectories();
  const safeId = path.basename(String(backupId || ''));
  const targetDir = path.resolve(preUpdateBackupsDir, safeId);
  if (!isConfinedPath(targetDir, preUpdateBackupsDir)) {
    return { ok: false, error: 'Backup inválido.' };
  }
  const snapPath = path.join(targetDir, 'user-data-snapshot.json');
  if (!fs.existsSync(snapPath)) {
    return { ok: false, error: 'Snapshot de backup não encontrado.' };
  }
  const data = JSON.parse(fs.readFileSync(snapPath, 'utf8'));
  return { ok: true, snapshot: data };
});

app.whenReady().then(() => {
  ensurePersistentDirectories();
  registerOfflineAssetProtocol();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
