/** uPlot-Ersatz für jsdom (kein Canvas). Merkt sich Optionen und Aufrufe. */
import type uPlot from 'uplot';

export const instances: FakeUPlot[] = [];

export class FakeUPlot {
  static pxRatio = 1;
  opts: uPlot.Options;
  data: uPlot.AlignedData;
  width: number;
  height: number;
  series: { show: boolean }[];
  cursor: { idx: number | null; left: number; top: number } = { idx: null, left: -10, top: -10 };
  bbox = { left: 0, top: 0, width: 500, height: 200 };
  scales: Record<string, { min: number | null; max: number | null }> = {
    x: { min: -1e9, max: 1e9 },
    y: { min: -1e9, max: 1e9 },
  };
  setDataCalls = 0;
  redrawCalls = 0;
  destroyed = false;

  constructor(opts: uPlot.Options, data: uPlot.AlignedData) {
    this.opts = opts;
    this.data = data;
    this.width = opts.width;
    this.height = opts.height;
    this.series = opts.series.map(() => ({ show: true }));
    instances.push(this);
  }

  setData(data: uPlot.AlignedData) {
    this.data = data;
    this.setDataCalls++;
  }

  setSize({ width, height }: { width: number; height: number }) {
    this.width = width;
    this.height = height;
  }

  redraw() {
    this.redrawCalls++;
  }

  valToPos(v: number, scale: string) {
    return scale === 'x' ? v * 10 : 200 - v;
  }

  setCursor({ left, top }: { left: number; top: number }) {
    this.cursor.left = left;
    this.cursor.top = top;
    const xs = this.data[0] as number[];
    let best = 0;
    xs.forEach((x, i) => {
      if (Math.abs(x * 10 - left) < Math.abs(xs[best]! * 10 - left)) best = i;
    });
    this.cursor.idx = best;
    this.opts.hooks?.setCursor?.forEach((fn) => fn?.(this as unknown as uPlot));
  }

  destroy() {
    this.destroyed = true;
  }

  /** Achsentitel wie von uPlot gezeichnet */
  axisLabel(i: number): string {
    const label = this.opts.axes?.[i]?.label;
    return typeof label === 'function' ? String(label(this as unknown as uPlot, i, 0, 0)) : String(label);
  }

  /** Teilungsbeschriftung für gegebene Teilungswerte */
  axisValues(i: number, splits: number[]): string[] {
    const values = this.opts.axes?.[i]?.values;
    if (typeof values !== 'function') return [];
    return (values(this as unknown as uPlot, splits, i, 0, 0) as (string | number)[]).map(String);
  }
}

export function resetInstances() {
  instances.length = 0;
}

/** Stubs für matchMedia und ResizeObserver */
export function installBrowserStubs() {
  const listeners = new Set<() => void>();
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  class RO {
    constructor(private cb: ResizeObserverCallback) {}
    observe() {}
    unobserve() {}
    disconnect() {}
    trigger() {
      this.cb([], this as unknown as ResizeObserver);
    }
  }
  window.ResizeObserver = RO as unknown as typeof ResizeObserver;
  return { fireColorSchemeChange: () => listeners.forEach((cb) => cb()) };
}
