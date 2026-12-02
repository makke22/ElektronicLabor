/** Vollbild mit Feature-Detection; Safari (iPad, macOS 12) braucht teils die webkit-Präfixe. */
type FsDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

export function isFullscreenSupported(): boolean {
  const doc = document as FsDocument;
  const el = document.documentElement as FsElement;
  return Boolean(
    (doc.fullscreenEnabled && typeof el.requestFullscreen === 'function') ||
    (doc.webkitFullscreenEnabled && typeof el.webkitRequestFullscreen === 'function'),
  );
}

export function isFullscreen(): boolean {
  const doc = document as FsDocument;
  return Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);
}

/** Muss direkt aus einer Benutzeraktion (Klick) aufgerufen werden. Gibt true zurück, wenn es geklappt hat. */
export async function enterFullscreen(): Promise<boolean> {
  const el = document.documentElement as FsElement;
  try {
    if (typeof el.requestFullscreen === 'function') await el.requestFullscreen();
    else if (typeof el.webkitRequestFullscreen === 'function') await el.webkitRequestFullscreen();
    else return false;
    return true;
  } catch {
    return false;
  }
}

export async function exitFullscreen(): Promise<void> {
  if (!isFullscreen()) return;
  const doc = document as FsDocument;
  try {
    if (typeof doc.exitFullscreen === 'function') await doc.exitFullscreen();
    else if (typeof doc.webkitExitFullscreen === 'function') await doc.webkitExitFullscreen();
  } catch {
    /* schon beendet */
  }
}
