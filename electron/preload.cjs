const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fmbDesktop', {
  isDesktop: true,
  platform: process.platform,
  getDesktopInfo: () => ipcRenderer.invoke('fmb:get-desktop-info'),
  notifyAppReady: () => ipcRenderer.invoke('fmb:notify-app-ready'),
  openSavesFolder: () => ipcRenderer.invoke('fmb:open-saves-folder'),
  writeSaveBackup: (fileName, content) =>
    ipcRenderer.invoke('fmb:write-save-backup', { fileName, content }),
  setUpdateFeedUrl: (url) => ipcRenderer.invoke('fmb:set-update-feed-url', url),
  setGitHubRepo: (githubOwner, githubRepo) =>
    ipcRenderer.invoke('fmb:set-github-repo', { githubOwner, githubRepo }),
  checkForUpdates: (customManifestUrl) => ipcRenderer.invoke('fmb:check-updates', customManifestUrl),
  downloadAndInstallUpdate: (payload) => ipcRenderer.invoke('fmb:download-install-update', payload),
  rollbackUpdate: () => ipcRenderer.invoke('fmb:rollback-update'),
  reloadApp: () => ipcRenderer.invoke('fmb:reload-app'),
  savePreUpdateBackupSnapshot: (snapshot) =>
    ipcRenderer.invoke('fmb:save-pre-update-backup-snapshot', snapshot),
  listPreUpdateBackups: () => ipcRenderer.invoke('fmb:list-pre-update-backups'),
  readPreUpdateBackup: (backupId) => ipcRenderer.invoke('fmb:read-pre-update-backup', backupId),
  onUpdateProgress: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('fmb:update-progress', handler);
    return () => ipcRenderer.removeListener('fmb:update-progress', handler);
  },
});
