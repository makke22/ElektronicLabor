/**
 * Canvas-Auflösung begrenzen (ADR 0006): höchstens 2 Bildpunkte pro CSS-Pixel.
 *
 * uPlot liest `devicePixelRatio` beim Laden des Moduls und bei jedem Wechsel des Bildschirms.
 * Eine Option dafür gibt es in uPlot 1.6 nicht. Deshalb wird der Wert hier global auf 2 begrenzt.
 * Das betrifft nur JavaScript, das `devicePixelRatio` liest (Canvas-Ebenen), nicht die native
 * Bildauswahl des Browsers. Dieses Modul muss VOR `uplot` importiert werden.
 */
export const MAX_PIXEL_RATIO = 2;

type CappedWindow = Window & { __elektrolabDprCap?: true };

function findDescriptor(): PropertyDescriptor | undefined {
  let obj: object | null = window;
  while (obj) {
    const desc = Object.getOwnPropertyDescriptor(obj, 'devicePixelRatio');
    if (desc) return desc;
    obj = Object.getPrototypeOf(obj) as object | null;
  }
  return undefined;
}

export function capDevicePixelRatio(max = MAX_PIXEL_RATIO): void {
  if (typeof window === 'undefined') return;
  const w = window as CappedWindow;
  if (w.__elektrolabDprCap) return;
  const desc = findDescriptor();
  if (!desc) return;
  const getter = desc.get;
  const read = getter ? () => Number(getter.call(window)) : () => Number(desc.value);
  try {
    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      enumerable: desc.enumerable ?? true,
      get: () => Math.min(max, read() || 1),
    });
    w.__elektrolabDprCap = true;
  } catch {
    // Nicht änderbar: dann rendert uPlot mit der vollen Auflösung.
  }
}

capDevicePixelRatio();
