import { useEffect, useState } from 'react';

let cssFullscreenActive = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & {
    webkitFullscreenEnabled?: boolean;
  };
  return Boolean(doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? true);
}

export function isNativeFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
  };
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export function isAppFullscreen(): boolean {
  return isNativeFullscreen() || cssFullscreenActive;
}

export async function requestAppFullscreen(
  targetEl?: HTMLElement | null,
  options?: { cssFallback?: boolean }
): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  if (isNativeFullscreen()) return true;

  const allowCssFallback = options?.cssFallback ?? true;
  const el = (targetEl || document.documentElement) as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
      cssFullscreenActive = false;
      notifyListeners();
      return true;
    }
    if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
      cssFullscreenActive = false;
      notifyListeners();
      return true;
    }
  } catch {
    // Embedded iframe or non-gesture calls may disallow native Fullscreen API.
  }

  if (!allowCssFallback) {
    return false;
  }

  cssFullscreenActive = true;
  notifyListeners();
  return true;
}

export async function exitAppFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return true;
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void;
    webkitFullscreenElement?: Element | null;
  };
  cssFullscreenActive = false;
  try {
    if (doc.fullscreenElement && doc.exitFullscreen) {
      await doc.exitFullscreen();
    } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore exit errors
  }
  notifyListeners();
  return !isAppFullscreen();
}

export async function toggleAppFullscreen(): Promise<boolean> {
  if (isAppFullscreen()) {
    await exitAppFullscreen();
    return false;
  }
  return requestAppFullscreen();
}

export function useAppFullscreen(): {
  isFullscreen: boolean;
  enterFullscreen: () => Promise<boolean>;
  exitFullscreen: () => Promise<boolean>;
  toggleFullscreen: () => Promise<boolean>;
} {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isAppFullscreen());

  useEffect(() => {
    const sync = () => {
      setIsFullscreen(isAppFullscreen());
    };
    const onNativeChange = () => {
      if (!isNativeFullscreen()) {
        cssFullscreenActive = false;
      }
      setIsFullscreen(isAppFullscreen());
    };
    listeners.add(sync);
    document.addEventListener('fullscreenchange', onNativeChange);
    document.addEventListener('webkitfullscreenchange', onNativeChange);
    return () => {
      listeners.delete(sync);
      document.removeEventListener('fullscreenchange', onNativeChange);
      document.removeEventListener('webkitfullscreenchange', onNativeChange);
    };
  }, []);

  return {
    isFullscreen,
    enterFullscreen: async () => requestAppFullscreen(),
    exitFullscreen: async () => exitAppFullscreen(),
    toggleFullscreen: async () => toggleAppFullscreen(),
  };
}
