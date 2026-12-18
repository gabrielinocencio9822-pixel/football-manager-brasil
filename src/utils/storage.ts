import { CareerSave, SaveSlotMetadata } from '../types/game';

const SAVES_INDEX_KEY = 'fmb_saves_index_v1';
const ACTIVE_SLOT_KEY = 'fmb_active_slot_v1';
const SAVE_PREFIX = 'fmb_save_';
const COMPRESSED_PREFIX = 'FMBZ1:';
const CODE_OFFSET = 0x0100;
const CLEAR_CODE = 256;
const MAX_DICT = 32768;

const IDB_NAME = 'fmb_saves_db';
const IDB_STORE = 'saves';
const IDB_VERSION = 1;

// Fast synchronous in-memory cache so saves/loads inside a session are 0ms
const memorySaveCache = new Map<string, CareerSave>();
let idbPromise: Promise<IDBDatabase | null> | null = null;

function openSavesDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (idbPromise) return idbPromise;
  idbPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      if (!db) idbPromise = null;
      resolve(db);
    };
    const timeoutId =
      typeof window !== 'undefined' ? window.setTimeout(() => finish(null), 4000) : null;
    const clearOpenTimeout = () => {
      if (timeoutId !== null && typeof window !== 'undefined') {
        window.clearTimeout(timeoutId);
      }
    };
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'slotId' });
        }
      };
      req.onsuccess = () => {
        clearOpenTimeout();
        const db = req.result;
        db.onclose = () => {
          idbPromise = null;
        };
        db.onversionchange = () => {
          idbPromise = null;
          try {
            db.close();
          } catch {
            // ignore
          }
        };
        finish(db);
      };
      req.onerror = () => {
        clearOpenTimeout();
        finish(null);
      };
      req.onblocked = () => {
        clearOpenTimeout();
        finish(null);
      };
    } catch {
      clearOpenTimeout();
      finish(null);
    }
  });
  return idbPromise;
}

const pendingIdbSaves = new Map<string, CareerSave>();
let idbWriteChain: Promise<boolean> = Promise.resolve(true);
let idbFlushTimer: number | null = null;
let idbIdleHandle: number | null = null;
let storageAsyncErrorListener: ((msg: string | null) => void) | null = null;

export function setStorageAsyncErrorListener(listener: ((msg: string | null) => void) | null): void {
  storageAsyncErrorListener = listener;
}

function clearScheduledIdbFlush(): void {
  if (typeof window === 'undefined') return;
  if (idbFlushTimer !== null) {
    window.clearTimeout(idbFlushTimer);
    idbFlushTimer = null;
  }
  if (idbIdleHandle !== null) {
    const cancelIdle = (window as Window & { cancelIdleCallback?: (id: number) => void })
      .cancelIdleCallback;
    if (typeof cancelIdle === 'function') {
      cancelIdle(idbIdleHandle);
    } else {
      window.clearTimeout(idbIdleHandle);
    }
    idbIdleHandle = null;
  }
}

async function writeSingleIdbSave(save: CareerSave, allowRetry = true): Promise<boolean> {
  const db = await openSavesDB();
  if (!db) return false;
  const ok = await new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(save);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      idbPromise = null;
      resolve(false);
    }
  });
  if (!ok && allowRetry) {
    idbPromise = null;
    return writeSingleIdbSave(save, false);
  }
  return ok;
}

function drainPendingIdbSaves(): Promise<boolean> {
  clearScheduledIdbFlush();
  if (pendingIdbSaves.size === 0) return idbWriteChain;

  idbWriteChain = idbWriteChain.then(async () => {
    let allOk = true;
    while (pendingIdbSaves.size > 0) {
      const entries = Array.from(pendingIdbSaves.entries());
      pendingIdbSaves.clear();
      for (const [slotId, item] of entries) {
        const ok = await writeSingleIdbSave(item);
        if (ok) {
          try {
            localStorage.removeItem(`${SAVE_PREFIX}${slotId}`);
          } catch {
            // ignore
          }
          storageAsyncErrorListener?.(null);
        } else {
          allOk = false;
          storageAsyncErrorListener?.('Não foi possível gravar o save no armazenamento do navegador.');
        }
      }
    }
    return allOk;
  });
  return idbWriteChain;
}

function idbPutSave(save: CareerSave, immediate = false): Promise<boolean> {
  pendingIdbSaves.set(save.slotId, save);
  if (immediate || typeof window === 'undefined') {
    return drainPendingIdbSaves();
  }
  clearScheduledIdbFlush();
  const reqIdle = (
    window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
    }
  ).requestIdleCallback;

  idbFlushTimer = window.setTimeout(() => {
    idbFlushTimer = null;
    if (typeof reqIdle === 'function') {
      idbIdleHandle = reqIdle(
        () => {
          idbIdleHandle = null;
          void drainPendingIdbSaves();
        },
        { timeout: 1400 }
      );
    } else {
      void drainPendingIdbSaves();
    }
  }, 180);
  return idbWriteChain;
}

export function flushIdbSaves(): Promise<boolean> {
  return drainPendingIdbSaves();
}

async function idbGetSave(slotId: string): Promise<CareerSave | null> {
  const db = await openSavesDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(slotId);
      req.onsuccess = () => resolve((req.result as CareerSave) || null);
      req.onerror = () => resolve(null);
    } catch {
      idbPromise = null;
      resolve(null);
    }
  });
}

async function idbDeleteSave(slotId: string): Promise<void> {
  const db = await openSavesDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function decompressUTF8String(payload: string): string {
  const data = payload.startsWith(COMPRESSED_PREFIX)
    ? payload.slice(COMPRESSED_PREFIX.length)
    : payload;
  if (data.length === 0) return '';

  const initDict = () => {
    const d: string[] = new Array(257);
    for (let i = 0; i < 256; i++) d[i] = String.fromCharCode(i);
    d[CLEAR_CODE] = '';
    return d;
  };

  let dict = initDict();
  let pos = 0;
  const firstCode = data.charCodeAt(pos++) - CODE_OFFSET;
  let oldPhrase = dict[firstCode];
  let currChar = oldPhrase;
  const parts: string[] = [oldPhrase];

  while (pos < data.length) {
    const code = data.charCodeAt(pos++) - CODE_OFFSET;
    if (code === CLEAR_CODE) {
      dict = initDict();
      if (pos >= data.length) break;
      const nextFirst = data.charCodeAt(pos++) - CODE_OFFSET;
      oldPhrase = dict[nextFirst];
      currChar = oldPhrase;
      parts.push(oldPhrase);
      continue;
    }

    let phrase: string;
    if (code < dict.length && dict[code] !== undefined) {
      phrase = dict[code];
    } else if (code === dict.length) {
      phrase = oldPhrase + currChar;
    } else {
      throw new Error('Corrupted compressed save payload');
    }
    parts.push(phrase);
    currChar = phrase.charAt(0);
    if (dict.length < MAX_DICT) {
      dict.push(oldPhrase + currChar);
    }
    oldPhrase = phrase;
  }

  const byteStr = parts.join('');
  const bytes = new Uint8Array(byteStr.length);
  for (let i = 0; i < byteStr.length; i++) {
    bytes[i] = byteStr.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function deserializeCareerFromStorage(raw: string): CareerSave {
  const json = raw.startsWith(COMPRESSED_PREFIX) ? decompressUTF8String(raw) : raw;
  return JSON.parse(json) as CareerSave;
}

let slotsIndexCache: SaveSlotMetadata[] | null = null;

export function listSaveSlots(): SaveSlotMetadata[] {
  if (slotsIndexCache) return [...slotsIndexCache];
  try {
    const raw = localStorage.getItem(SAVES_INDEX_KEY);
    if (!raw) {
      slotsIndexCache = [];
      return [];
    }
    const parsed = JSON.parse(raw) as SaveSlotMetadata[];
    slotsIndexCache = [...parsed].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    return [...slotsIndexCache];
  } catch {
    return [];
  }
}

export function getActiveSlotId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_SLOT_KEY);
  } catch {
    return null;
  }
}

export function setActiveSlotId(slotId: string | null): void {
  try {
    if (slotId) {
      localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
    } else {
      localStorage.removeItem(ACTIVE_SLOT_KEY);
    }
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadCareerSave(slotId: string): CareerSave | null {
  const pending = pendingIdbSaves.get(slotId);
  if (pending) return pending;
  const cached = memorySaveCache.get(slotId);
  if (cached) return cached;
  try {
    const raw = localStorage.getItem(`${SAVE_PREFIX}${slotId}`);
    if (!raw) return null;
    const parsed = deserializeCareerFromStorage(raw);
    memorySaveCache.set(slotId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export async function loadCareerSaveAsync(slotId: string): Promise<CareerSave | null> {
  const pending = pendingIdbSaves.get(slotId);
  if (pending) return pending;
  const cached = memorySaveCache.get(slotId);
  if (cached) return cached;

  const fromIdb = await idbGetSave(slotId);
  if (fromIdb) {
    memorySaveCache.set(slotId, fromIdb);
    return fromIdb;
  }

  // Fallback to legacy localStorage entry and auto-migrate to IndexedDB
  try {
    const raw = localStorage.getItem(`${SAVE_PREFIX}${slotId}`);
    if (!raw) return null;
    const parsed = deserializeCareerFromStorage(raw);
    memorySaveCache.set(slotId, parsed);
    void idbPutSave(parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function saveCareerDetailed(
  save: CareerSave,
  flushNow = false
): { ok: boolean; error?: string } {
  const updated: CareerSave = {
    ...save,
    updatedAt: new Date().toISOString(),
  };

  memorySaveCache.set(updated.slotId, updated);

  try {
    const activeClub = updated.currentClubId
      ? updated.clubs.find((c) => c.id === updated.currentClubId)
      : null;

    const meta: SaveSlotMetadata = {
      slotId: updated.slotId,
      saveName: updated.saveName,
      coachName: updated.coach.name,
      clubId: updated.currentClubId || null,
      clubName: activeClub ? activeClub.name : 'Sem Clube (Livre no Mercado)',
      season: updated.season,
      currentDate: updated.currentDate,
      updatedAt: updated.updatedAt,
      isUnemployed: !updated.currentClubId,
    };

    const existing = listSaveSlots().filter((s) => s.slotId !== updated.slotId);
    const nextIndex = [meta, ...existing];
    slotsIndexCache = nextIndex;
    localStorage.setItem(SAVES_INDEX_KEY, JSON.stringify(nextIndex));
    setActiveSlotId(updated.slotId);

    if (typeof indexedDB !== 'undefined') {
      void idbPutSave(updated, flushNow);
    } else {
      localStorage.setItem(`${SAVE_PREFIX}${updated.slotId}`, JSON.stringify(updated));
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Não foi possível gravar os dados localmente.',
    };
  }
}

export async function saveCareerAsync(save: CareerSave): Promise<{ ok: boolean; error?: string }> {
  const syncRes = saveCareerDetailed(save, true);
  if (!syncRes.ok) return syncRes;
  if (typeof indexedDB !== 'undefined') {
    const idbOk = await flushIdbSaves();
    if (!idbOk) {
      return {
        ok: false,
        error: 'Não foi possível gravar o save no IndexedDB do navegador.',
      };
    }
  }
  return { ok: true };
}

export function saveCareer(save: CareerSave): boolean {
  return saveCareerDetailed(save).ok;
}

export function estimateStorageUsage(): { usedKB: number; approxLimitKB: number; percent: number } {
  try {
    let bytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      const v = localStorage.getItem(k) || '';
      bytes += (k.length + v.length) * 2;
    }
    const usedKB = Math.round(bytes / 1024);
    const approxLimitKB = 5120;
    return {
      usedKB,
      approxLimitKB,
      percent: Math.min(100, Math.round((usedKB / approxLimitKB) * 100)),
    };
  } catch {
    return { usedKB: 0, approxLimitKB: 5120, percent: 0 };
  }
}

export function deleteCareerSave(slotId: string): void {
  pendingIdbSaves.delete(slotId);
  memorySaveCache.delete(slotId);
  void idbDeleteSave(slotId);
  try {
    localStorage.removeItem(`${SAVE_PREFIX}${slotId}`);
    const nextIndex = listSaveSlots().filter((s) => s.slotId !== slotId);
    slotsIndexCache = nextIndex;
    localStorage.setItem(SAVES_INDEX_KEY, JSON.stringify(nextIndex));
    if (getActiveSlotId() === slotId) {
      setActiveSlotId(nextIndex[0]?.slotId || null);
    }
  } catch {
    // Ignore errors
  }
}

export function exportCareerBackup(save: CareerSave): void {
  const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = save.saveName.toLowerCase().replace(/[^a-z0-9]+/gi, '_');
  a.href = url;
  a.download = `fmb_${safeName}_${save.currentDate}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedCareer(jsonText: string): CareerSave | null {
  try {
    const parsed = JSON.parse(jsonText) as CareerSave;
    if (!parsed || !parsed.coach || !Array.isArray(parsed.clubs) || !Array.isArray(parsed.players)) {
      return null;
    }
    const newSlotId = `slot_${Date.now()}`;
    return {
      ...parsed,
      slotId: newSlotId,
      saveName: `${parsed.saveName || parsed.coach.name} (Backup)`,
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

const PRE_MIGRATION_BACKUP_PREFIX = 'fmb_premig_backup_v1_';

export function createPreMigrationBackup(save: CareerSave): boolean {
  if (typeof localStorage === 'undefined' || !save?.slotId) return false;
  try {
    const key = `${PRE_MIGRATION_BACKUP_PREFIX}${save.slotId}`;
    // Store lightweight backup only once per version migration
    if (!localStorage.getItem(key)) {
      localStorage.setItem(
        key,
        JSON.stringify({
          backedUpAt: new Date().toISOString(),
          version: save.version,
          schemaVersion: save.seasonState?.saveSchemaVersion || 1,
          save,
        })
      );
    }
    return true;
  } catch {
    return false;
  }
}

export function loadPreMigrationBackup(slotId: string): CareerSave | null {
  if (typeof localStorage === 'undefined' || !slotId) return null;
  try {
    const raw = localStorage.getItem(`${PRE_MIGRATION_BACKUP_PREFIX}${slotId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { save?: CareerSave };
    return parsed?.save || null;
  } catch {
    return null;
  }
}
