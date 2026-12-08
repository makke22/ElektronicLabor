import './dpr';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { stepSplits } from './ticks';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import type { SiPrefix } from '../engine';
import { axisPrefix, axisTitle, formatSignificant, formatTicks, formatValue, speakValue } from './format';
import { readChartTheme, subscribeThemeChange, type ChartColor, type ChartTheme } from './theme';
import { DASH, LINE_WIDTH, dashArray, type LinePattern, type MarkerShape } from './series';
import styles from './Chart.module.css';

export type { ChartColor } from './theme';
export type { LinePattern, MarkerShape } from './series';

export interface ChartAxis {
  /** Formelzeichen, z. B. „U“ */
  symbol: string;
  /** SI-Grundeinheit, z. B. „V“; der Präfix wird automatisch gewählt */
  unit: string;
  /** Farbe von Titel und Teilung (Physikfarbe der Größe) */
  color?: ChartColor | undefined;
  /** Fester Bereich in SI-Einheiten; ohne Angabe automatisch */
  range?: readonly [number, number] | undefined;
  /** Feste Teilung in SI-Einheiten (z. B. 0,1 V wie im Arbeitsblatt); ohne Angabe automatisch */
  step?: number | undefined;
}

export interface ChartSeries {
  /** Sichtbarer Name, z. B. „R = 470 Ω“ */
  label: string;
  /** Name für die Sprachausgabe, z. B. „R gleich 470 Ohm“ (Standard: label) */
  spokenLabel?: string | undefined;
  color: ChartColor;
  /** Linienmuster (Standard: durchgezogen) */
  pattern?: LinePattern | undefined;
  /** Linie zeichnen (Standard: ja); `false` für reine Punktreihen wie Messpunkte */
  showLine?: boolean | undefined;
  /** Markierung an jedem Wert ≠ null */
  marker?: MarkerShape | undefined;
  /** Größe der Markierung in CSS-Pixeln */
  markerSize?: number | undefined;
  /** Beschriftung direkt am Linienende */
  endLabel?: string | undefined;
  /** Werte in SI-Einheiten, passend zu `xValues`; `null` = kein Wert */
  values: readonly (number | null)[];
  /** In der Wertetabelle zeigen (Standard: ja); `false` z. B. für reine Hilfsmarken */
  inTable?: boolean | undefined;
}

/**
 * Einzelne Markierung über dem Diagramm (z. B. Arbeitspunkt), die sich oft ändert.
 * Sie liegt als SVG über der Zeichenfläche: Verschieben zeichnet weder Achsen noch Gitter neu.
 */
export interface ChartMarker {
  label: string;
  color: ChartColor;
  marker: MarkerShape;
  /** Größe in CSS-Pixeln */
  markerSize?: number | undefined;
  /** Lage in SI-Einheiten; `null` blendet die Markierung aus */
  x: number | null;
  y: number | null;
}

export interface ChartProps {
  /** Sichtbare Bildunterschrift */
  caption: ReactNode;
  /** Zugänglicher Name des Diagramms (reiner Text) */
  label: string;
  x: ChartAxis;
  y: ChartAxis;
  /** x-Werte in SI-Einheiten, aufsteigend */
  xValues: readonly number[];
  series: readonly ChartSeries[];
  /** Bewegliche Markierungen über der Zeichenfläche (ändern die Daten nicht) */
  markers?: readonly ChartMarker[] | undefined;
  /** Höhe der Zeichenfläche in CSS-Pixeln */
  height?: number | undefined;
  /** Wertetabelle: nur jede n-te Stützstelle (Standard 1 = alle), für lange Zeitverläufe */
  tableEvery?: number | undefined;
  /** Markierungen als eigene Tabellenspalten (Standard: ja). Bei schnell wandernden Markern `false`. */
  markersInTable?: boolean | undefined;
  className?: string | undefined;
  /** Zugriff auf die uPlot-Instanz (z. B. für Messungen); `null` beim Abbau */
  onInstance?: ((u: uPlot | null) => void) | undefined;
}

const ANNOUNCE_INTERVAL_MS = 300;

function maxAbs(values: readonly (number | null)[], init = 0): number {
  let m = init;
  for (const v of values) if (v != null && Number.isFinite(v) && Math.abs(v) > m) m = Math.abs(v);
  return m;
}

function autoRange(min: number | null, max: number | null): [number, number] {
  if (min == null || max == null || !Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) return min === 0 ? [0, 1] : [Math.min(0, min * 0.9), Math.max(0, max * 1.1)];
  const pad = (max - min) * 0.05;
  return [min - pad, max + pad];
}

function hasValues(s: ChartSeries): boolean {
  return s.values.some((v) => v != null);
}

const NO_MARKERS: readonly ChartMarker[] = [];

/** Wert einer gezeichneten Linie an der Stelle xv (linear zwischen den Stützstellen, wie gezeichnet) */
function valueAt(xs: readonly number[], vals: readonly (number | null)[], xv: number): number | null {
  for (let k = 0; k < xs.length; k++) {
    const xk = xs[k]!;
    if (xk === xv) return vals[k] ?? null;
    if (xk > xv) {
      const a = vals[k - 1];
      const b = vals[k];
      if (k === 0 || a == null || b == null) return null;
      const xa = xs[k - 1]!;
      return a + ((b - a) * (xv - xa)) / (xk - xa);
    }
  }
  return null;
}

/** SVG-Pfad einer Markierung um (0, 0), passend zu drawMarker */
function markerPath(shape: MarkerShape, size: number): string {
  const r = size / 2;
  if (shape === 'cross') return `M${-r} ${-r}L${r} ${r}M${r} ${-r}L${-r} ${r}`;
  if (shape === 'diamond') return `M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z`;
  if (shape === 'square') {
    const q = r * 0.85;
    return `M${-q} ${-q}H${q}V${q}H${-q}Z`;
  }
  const c = r * 0.8;
  return `M${-c} 0A${c} ${c} 0 1 0 ${c} 0A${c} ${c} 0 1 0 ${-c} 0Z`;
}

interface Live {
  props: ChartProps;
  xPrefix: SiPrefix;
  yPrefix: SiPrefix;
  theme: ChartTheme;
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  shape: MarkerShape,
  x: number,
  y: number,
  size: number,
  color: string,
  halo: string,
  pr: number,
) {
  const r = (size / 2) * pr;
  ctx.lineJoin = 'round';
  ctx.setLineDash([]);
  if (shape === 'cross') {
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(x - r, y - r);
      ctx.lineTo(x + r, y + r);
      ctx.moveTo(x + r, y - r);
      ctx.lineTo(x - r, y + r);
    };
    ctx.lineCap = 'round';
    path();
    ctx.strokeStyle = halo;
    ctx.lineWidth = 5.5 * pr;
    ctx.stroke();
    path();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5 * pr;
    ctx.stroke();
    return;
  }
  ctx.beginPath();
  if (shape === 'diamond') {
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
  } else if (shape === 'square') {
    const s = r * 0.85;
    ctx.rect(x - s, y - s, 2 * s, 2 * s);
  } else {
    ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = halo;
  ctx.lineWidth = 2 * pr;
  ctx.stroke();
}

/**
 * Dünner React-Wrapper um uPlot mit Textalternative.
 *
 * - Größe folgt dem Container (ResizeObserver), Canvas-DPR ≤ 2 (siehe dpr.ts).
 * - Farben aus den Tokens, Theme-Wechsel ohne Neuaufbau.
 * - Datenänderungen über `setData`, keine Neuinstanziierung.
 * - Tastatur: Pfeil links/rechts, Pos1/Ende; Live-Region mit gesprochenen Einheiten.
 */
export function Chart(props: ChartProps) {
  const { caption, label, x, y, xValues, series, height = 280, className } = props;
  const markers = props.markers ?? NO_MARKERS;
  const tableEvery = Math.max(1, Math.round(props.tableEvery ?? 1));
  const tableMarkers = props.markersInTable === false ? NO_MARKERS : markers;
  const uid = useId();
  const hintId = `${uid}-hint`;
  const holderRef = useRef<HTMLDivElement>(null);
  const uRef = useRef<uPlot | null>(null);
  const lastDataRef = useRef<uPlot.AlignedData | null>(null);
  const markerRefs = useRef<(SVGGElement | null)[]>([]);
  const announceRef = useRef<{ timer: ReturnType<typeof setTimeout> | null; pending: string | null }>({
    timer: null,
    pending: null,
  });
  const [cursorIdx, setCursorIdx] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [tableOpen, setTableOpen] = useState(false);
  const [fontKey, setFontKey] = useState(0);

  // Präfixe hängen nur an Zahlen: Achsen-Objekte, die bei jedem Rendern neu entstehen
  // (z. B. inline übergeben), lösen so kein Neuzeichnen aus.
  const xValuesMax = useMemo(() => maxAbs(xValues), [xValues]);
  const xMax = Math.max(xValuesMax, maxAbs(x.range ?? []));
  const xPrefix = useMemo(() => axisPrefix(xMax), [xMax]);
  // Ohne festen Bereich zählen auch die Markierungen (bei festem Bereich bestimmt er die Einheit)
  const markerYMax = y.range ? 0 : maxAbs(markers.map((m) => m.y));
  const seriesMax = useMemo(() => series.reduce((m, s) => Math.max(m, maxAbs(s.values)), 0), [series]);
  const yMax = Math.max(seriesMax, y.range ? maxAbs(y.range) : markerYMax);
  const yPrefix = useMemo(() => axisPrefix(yMax), [yMax]);

  const data = useMemo(
    () => [xValues, ...series.map((s) => s.values)] as unknown as uPlot.AlignedData,
    [xValues, series],
  );

  // Muster und Linien bestimmen den Aufbau; alles andere wird live aus `liveRef` gelesen.
  const structure = `${series.map((s) => `${s.pattern ?? 'solid'}:${s.showLine !== false}`).join('|')}#${fontKey}`;

  const liveRef = useRef<Live | null>(null);
  useLayoutEffect(() => {
    liveRef.current = {
      props,
      xPrefix,
      yPrefix,
      theme: liveRef.current?.theme ?? readChartTheme(holderRef.current ?? document.documentElement),
    };
  });

  /** Markierungen direkt im DOM verschieben – ohne Neuzeichnen des Canvas */
  const placeMarkers = useCallback((inst?: uPlot) => {
    const u = inst ?? uRef.current;
    const ms = liveRef.current?.props.markers ?? NO_MARKERS;
    const pr = uPlot.pxRatio || 1;
    ms.forEach((m, i) => {
      const g = markerRefs.current[i];
      if (!g) return;
      const xs = u?.scales.x;
      const ys = u?.scales.y;
      const inside =
        u != null &&
        m.x != null &&
        m.y != null &&
        Number.isFinite(m.x) &&
        Number.isFinite(m.y) &&
        xs?.min != null &&
        xs.max != null &&
        ys?.min != null &&
        ys.max != null &&
        m.x >= xs.min &&
        m.x <= xs.max &&
        m.y >= ys.min &&
        m.y <= ys.max;
      if (!inside) {
        g.style.display = 'none';
        return;
      }
      const px = u.bbox.left / pr + u.valToPos(m.x!, 'x');
      const py = u.bbox.top / pr + u.valToPos(m.y!, 'y');
      g.style.display = '';
      g.setAttribute('transform', `translate(${px.toFixed(2)} ${py.toFixed(2)})`);
    });
  }, []);

  useLayoutEffect(() => placeMarkers(), [markers, placeMarkers]);

  const onInstanceRef = useRef(props.onInstance);
  useLayoutEffect(() => {
    onInstanceRef.current = props.onInstance;
  });

  // uPlot anlegen (nur bei Änderung des Aufbaus)
  useEffect(() => {
    const holder = holderRef.current;
    const live = liveRef.current;
    if (!holder || !live) return;
    live.theme = readChartTheme(holder);
    const theme = live.theme;
    const pr = uPlot.pxRatio || 1;
    const font = `${theme.fontSize}px ${theme.fontFamily}`;
    const labelFont = `600 ${theme.fontSize + 1}px ${theme.fontFamily}`;
    const L = () => liveRef.current!;
    const colorOf = (c: ChartColor | undefined) => L().theme.colors[c ?? 'label'];

    const axisBase = {
      font,
      labelFont,
      labelSize: Math.round(theme.fontSize * 1.8),
      labelGap: 2,
      gap: 6,
      grid: { stroke: () => L().theme.grid, width: 1 },
      ticks: { stroke: () => L().theme.grid, width: 1, size: 5 },
      border: { show: true, stroke: () => L().theme.text, width: 1 },
    };

    const draw = (u: uPlot) => {
      const { props: p, theme: t } = L();
      const ctx = u.ctx;
      const { left, top, width, height: h } = u.bbox;
      ctx.save();
      ctx.beginPath();
      ctx.rect(left - 8 * pr, top - 8 * pr, width + 16 * pr, h + 16 * pr);
      ctx.clip();
      const xs = u.data[0];
      p.series.forEach((s, i) => {
        if (!s.marker || !u.series[i + 1]?.show) return;
        const vals = u.data[i + 1] ?? [];
        for (let k = 0; k < xs.length; k++) {
          const v = vals[k];
          if (v == null) continue;
          drawMarker(
            ctx,
            s.marker,
            u.valToPos(xs[k]!, 'x', true),
            u.valToPos(v, 'y', true),
            s.markerSize ?? 12,
            colorOf(s.color),
            t.surface,
            pr,
          );
        }
      });
      // Beschriftungen am Linienende (von oben nach unten, ohne Überlappung)
      const fs = t.fontSize * pr;
      ctx.font = `600 ${fs}px ${t.fontFamily}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.lineJoin = 'round';
      ctx.setLineDash([]);
      const ends: { y: number; text: string; color: string; x: number }[] = [];
      p.series.forEach((s, i) => {
        if (!s.endLabel || s.showLine === false) return;
        const vals = u.data[i + 1] ?? [];
        let k = vals.length - 1;
        while (k >= 0 && vals[k] == null) k--;
        if (k < 0) return;
        ends.push({
          x: u.valToPos(xs[k]!, 'x', true) - 4 * pr,
          y: u.valToPos(vals[k]!, 'y', true) - 6 * pr,
          text: s.endLabel,
          color: colorOf(s.color),
        });
      });
      ends.sort((a, b) => a.y - b.y);
      let last = -Infinity;
      for (const e of ends) {
        const yPos = Math.max(e.y, top + fs + 2 * pr, last + fs + 2 * pr);
        last = yPos;
        ctx.strokeStyle = t.surface;
        ctx.lineWidth = 4 * pr;
        ctx.strokeText(e.text, e.x, yPos);
        ctx.fillStyle = e.color;
        ctx.fillText(e.text, e.x, yPos);
      }
      ctx.restore();
    };

    const opts: uPlot.Options = {
      width: Math.max(200, holder.clientWidth || 600),
      height: live.props.height ?? 280,
      legend: { show: false },
      cursor: {
        drag: { x: false, y: false, setScale: false },
        points: {
          size: 11,
          width: 2,
          fill: (_u, si) => colorOf(L().props.series[si - 1]?.color),
          stroke: () => L().theme.surface,
        },
      },
      select: { show: false, left: 0, top: 0, width: 0, height: 0 },
      scales: {
        x: {
          time: false,
          range: (_u, min, max) =>
            (L().props.x.range ? [...L().props.x.range!] : autoRange(min, max)) as uPlot.Range.MinMax,
        },
        y: {
          range: (_u, min, max) =>
            (L().props.y.range ? [...L().props.y.range!] : autoRange(min, max)) as uPlot.Range.MinMax,
        },
      },
      axes: [
        {
          ...axisBase,
          scale: 'x',
          stroke: () => colorOf(L().props.x.color),
          label: () => axisTitle(L().props.x.symbol, L().props.x.unit, L().xPrefix),
          values: (_u, splits) => formatTicks(splits, L().xPrefix.factor),
          ...(live.props.x.step
            ? {
                splits: (u: uPlot, _i: number, min: number, max: number) =>
                  stepSplits(
                    min,
                    max,
                    L().props.x.step,
                    Math.max(2, Math.floor(u.bbox.width / (uPlot.pxRatio || 1) / 20)),
                  ),
              }
            : {}),
          size: Math.round(theme.fontSize * 2.6),
        },
        {
          ...axisBase,
          scale: 'y',
          stroke: () => colorOf(L().props.y.color),
          label: () => axisTitle(L().props.y.symbol, L().props.y.unit, L().yPrefix),
          values: (_u, splits) => formatTicks(splits, L().yPrefix.factor),
          ...(live.props.y.step
            ? {
                splits: (u: uPlot, _i: number, min: number, max: number) =>
                  stepSplits(
                    min,
                    max,
                    L().props.y.step,
                    Math.max(2, Math.floor(u.bbox.height / (uPlot.pxRatio || 1) / 14)),
                  ),
              }
            : {}),
          size: (_u, values) => {
            const longest = (values ?? []).reduce((m, s) => Math.max(m, String(s).length), 3);
            return Math.ceil(longest * theme.fontSize * 0.62) + 14;
          },
        },
      ],
      series: [
        {},
        ...live.props.series.map((s, i): uPlot.Series => {
          const pattern = s.pattern ?? 'solid';
          const base: uPlot.Series = {
            label: s.label,
            stroke: () => colorOf(L().props.series[i]?.color),
            width: LINE_WIDTH,
            dash: DASH[pattern].map((d) => d * pr),
            cap: pattern === 'solid' || pattern === 'dashed' ? 'butt' : 'round',
            points: { show: false },
            spanGaps: true,
          };
          if (s.showLine === false) base.paths = () => null;
          return base;
        }),
      ],
      hooks: {
        setCursor: [(u) => setCursorIdx(u.cursor.idx ?? null)],
        draw: [draw, (inst) => placeMarkers(inst)],
      },
    };

    const u = new uPlot(opts, data, holder);
    uRef.current = u;
    lastDataRef.current = data;
    onInstanceRef.current?.(u);
    placeMarkers(u);

    // Größe an den Container binden
    let ro: ResizeObserver | null = null;
    const resize = () => {
      const w = Math.max(200, Math.floor(holder.clientWidth));
      const h = L().props.height ?? 280;
      if (w !== u.width || h !== u.height) u.setSize({ width: w, height: h });
    };
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(resize);
      ro.observe(holder);
    } else {
      window.addEventListener('resize', resize);
    }

    // Theme-Wechsel: Farben neu lesen und neu zeichnen, ohne Neuaufbau
    const unsubscribe = subscribeThemeChange(() => {
      const next = readChartTheme(holder);
      const prev = L().theme;
      L().theme = next;
      if (next.fontSize !== prev.fontSize || next.fontFamily !== prev.fontFamily) setFontKey((k) => k + 1);
      else u.redraw(false, false);
    });

    return () => {
      unsubscribe();
      ro?.disconnect();
      if (!ro) window.removeEventListener('resize', resize);
      onInstanceRef.current?.(null);
      u.destroy();
      uRef.current = null;
    };
    // `data` wird beim Anlegen einmal übernommen, danach per setData (Effekt unten)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structure]);

  type LegendEntry = Pick<ChartSeries, 'label' | 'color' | 'pattern' | 'showLine' | 'marker'>;
  const legendItems = useMemo(
    (): { key: string; s: LegendEntry }[] => [
      ...series.flatMap((s, i) => (hasValues(s) ? [{ key: `s${i}`, s }] : [])),
      ...markers.map((m, i) => ({
        key: `m${i}`,
        s: { label: m.label, color: m.color, showLine: false, marker: m.marker },
      })),
    ],
    [series, markers],
  );

  // Datenänderung: setData statt Neuaufbau
  useEffect(() => {
    const u = uRef.current;
    if (!u) return;
    if (lastDataRef.current !== data) {
      lastDataRef.current = data;
      u.setData(data);
    } else {
      u.redraw(false, true);
    }
  }, [data, xPrefix, yPrefix, label]);

  // Höhe
  useEffect(() => {
    const u = uRef.current;
    if (u && u.height !== height) u.setSize({ width: u.width, height });
  }, [height]);

  useEffect(() => {
    const a = announceRef.current;
    return () => {
      if (a.timer) clearTimeout(a.timer);
    };
  }, []);

  /** Gedrosselte Live-Region: sofort, danach höchstens alle 300 ms den letzten Stand. */
  const announce = useCallback((text: string) => {
    const a = announceRef.current;
    if (a.timer) {
      a.pending = text;
      return;
    }
    setAnnouncement(text);
    const tick = () => {
      if (a.pending != null) {
        setAnnouncement(a.pending);
        a.pending = null;
        a.timer = setTimeout(tick, ANNOUNCE_INTERVAL_MS);
      } else {
        a.timer = null;
      }
    };
    a.timer = setTimeout(tick, ANNOUNCE_INTERVAL_MS);
  }, []);

  const visibleSeries = useMemo(
    () => series.map((s, i) => ({ s, i })).filter(({ s }) => hasValues(s)),
    [series],
  );
  const tableSeries = useMemo(() => visibleSeries.filter(({ s }) => s.inTable !== false), [visibleSeries]);
  // nur bei offener Tabelle rechnen; ohne Marker-Spalten hängt sie nicht an den Markierungen
  const rows = useMemo(
    () => (tableOpen ? tableRows(xValues, tableSeries, tableMarkers, tableEvery) : []),
    [tableOpen, xValues, tableSeries, tableMarkers, tableEvery],
  );

  const describePoint = useCallback(
    (idx: number): string => {
      const xv = xValues[idx];
      if (xv == null) return '';
      const parts = [`${x.symbol} gleich ${speakValue(xv, x.unit)}`];
      for (const { s } of visibleSeries) {
        const v = s.values[idx];
        if (v == null) continue;
        parts.push(`${s.spokenLabel ?? s.label}: ${y.symbol} gleich ${speakValue(v, y.unit)}`);
      }
      parts.push(`Punkt ${idx + 1} von ${xValues.length}`);
      return parts.join('. ') + '.';
    },
    [xValues, visibleSeries, x.symbol, x.unit, y.symbol, y.unit],
  );

  const moveTo = useCallback(
    (idx: number) => {
      const u = uRef.current;
      const n = xValues.length;
      if (n === 0) return;
      const i = Math.min(n - 1, Math.max(0, idx));
      if (u) {
        const firstY = visibleSeries.map(({ s }) => s.values[i]).find((v) => v != null);
        const left = u.valToPos(xValues[i]!, 'x');
        const top = firstY != null ? u.valToPos(firstY, 'y') : u.bbox.height / (2 * (uPlot.pxRatio || 1));
        u.setCursor({ left, top });
      }
      setCursorIdx(i);
      announce(describePoint(i));
    },
    [xValues, visibleSeries, announce, describePoint],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = xValues.length;
    const current = cursorIdx ?? -1;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current < 0 ? 0 : current + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current < 0 ? n - 1 : current - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    if (next == null) return;
    e.preventDefault();
    moveTo(next);
  };

  const xTitle = axisTitle(x.symbol, x.unit, xPrefix);
  const yTitle = axisTitle(y.symbol, y.unit, yPrefix);
  const xAtCursor = cursorIdx != null ? xValues[cursorIdx] : undefined;

  return (
    <figure className={[styles.figure, className].filter(Boolean).join(' ')}>
      <ul className={styles.legend} aria-label={`Legende: ${label}`}>
        {legendItems.map(({ key, s }) => {
          return (
            <li key={key} className={styles.legendItem} data-color={s.color}>
              <svg className={styles.swatch} viewBox="0 0 32 16" aria-hidden="true" focusable="false">
                {s.showLine !== false && (
                  <line
                    x1="1"
                    y1="8"
                    x2="31"
                    y2="8"
                    strokeWidth={LINE_WIDTH}
                    strokeDasharray={dashArray(s.pattern)}
                    strokeLinecap={s.pattern === 'dotted' || s.pattern === 'dashdot' ? 'round' : 'butt'}
                  />
                )}
                {s.marker === 'cross' && (
                  <path className={styles.markerStroke} d="M11 3 L21 13 M21 3 L11 13" />
                )}
                {s.marker === 'diamond' && (
                  <path className={styles.markerFill} d="M16 1 L23 8 L16 15 L9 8 Z" />
                )}
                {s.marker === 'circle' && <circle className={styles.markerFill} cx="16" cy="8" r="5" />}
                {s.marker === 'square' && (
                  <rect className={styles.markerFill} x="11" y="3" width="10" height="10" />
                )}
              </svg>
              <span className={styles.legendLabel}>{s.label}</span>
            </li>
          );
        })}
      </ul>

      {/* Werteanzeige zum Fadenkreuz (für Screenreader übernimmt das die Live-Region) */}
      <p className={styles.readout} aria-hidden="true" data-testid="chart-readout">
        {xAtCursor != null && cursorIdx != null && (
          <>
            <span className={styles.readoutItem} data-color={x.color ?? 'label'}>
              {x.symbol} = {formatValue(xAtCursor, x.unit)}
            </span>
            {visibleSeries.map(({ s, i }) => {
              const v = s.values[cursorIdx];
              return v != null ? (
                <span key={i} className={styles.readoutItem} data-color={s.color}>
                  {s.label}: {y.symbol} = {formatValue(v, y.unit)}
                </span>
              ) : null;
            })}
          </>
        )}
      </p>

      <div
        className={styles.plotFocus}
        tabIndex={0}
        role="application"
        aria-roledescription="Diagramm"
        aria-label={label}
        aria-describedby={hintId}
        onKeyDown={onKeyDown}
      >
        <div ref={holderRef} className={styles.plot} aria-hidden="true" style={{ minHeight: height }} />
        {markers.length > 0 && (
          <svg className={styles.markers} aria-hidden="true" focusable="false">
            {markers.map((m, i) => (
              <g
                key={i}
                ref={(el) => {
                  markerRefs.current[i] = el;
                }}
                data-color={m.color}
                data-testid="chart-marker"
                className={styles.marker}
                style={{ display: 'none' }}
              >
                <path
                  d={markerPath(m.marker, m.markerSize ?? 12)}
                  className={m.marker === 'cross' ? styles.markerStroke : styles.markerFill}
                />
              </g>
            ))}
          </svg>
        )}
      </div>
      <p id={hintId} className="visually-hidden">
        {`${xTitle} nach rechts, ${yTitle} nach oben. Pfeiltasten links und rechts wählen einen Punkt, Pos1 und Ende springen an den Anfang und das Ende.`}
      </p>

      <figcaption className={styles.caption}>{caption}</figcaption>

      <details className={styles.details} onToggle={(e) => setTableOpen(e.currentTarget.open)}>
        <summary className={styles.summary}>Werte als Tabelle</summary>
        {tableOpen && (
          <div
            className={styles.tableWrap}
            // scrollbare Fläche muss per Tastatur erreichbar sein (WCAG 2.1.1)
            tabIndex={0}
            role="region"
            aria-label={`${label}: Werte`}
          >
            <table className={styles.table}>
              <caption className="visually-hidden">{label}: Werte</caption>
              <thead>
                <tr>
                  <th scope="col">{xTitle}</th>
                  {tableSeries.map(({ s, i }) => (
                    <th key={i} scope="col">
                      {s.label}: {yTitle}
                    </th>
                  ))}
                  {tableMarkers.map((m, i) => (
                    <th key={`m${i}`} scope="col">
                      {m.label}: {yTitle}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ xv, cells }) => (
                  <tr key={xv}>
                    <th scope="row">{formatSignificant(xv / xPrefix.factor)}</th>
                    {cells.map((v, c) => (
                      <td key={c}>{v != null ? formatSignificant(v / yPrefix.factor) : '–'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>

      <div className={styles.live} aria-live="polite" aria-atomic="true" role="status">
        {announcement}
      </div>
    </figure>
  );
}

/** Tabellenzeilen: alle x-Werte mit mindestens einem Wert, dazu die Lage der Markierungen. */
function tableRows(
  xValues: readonly number[],
  visible: readonly { s: ChartSeries }[],
  markers: readonly ChartMarker[],
  every = 1,
): { xv: number; cells: (number | null)[] }[] {
  const xs = new Set<number>();
  xValues.forEach((xv, k) => {
    if (k % every !== 0 && k !== xValues.length - 1) return;
    if (visible.some(({ s }) => s.values[k] != null)) xs.add(xv);
  });
  for (const m of markers) if (m.x != null && m.y != null && Number.isFinite(m.x)) xs.add(m.x);
  return [...xs]
    .sort((a, b) => a - b)
    .map((xv) => {
      const k = xValues.indexOf(xv);
      const cells = visible.map(({ s }) =>
        k >= 0 ? (s.values[k] ?? null) : s.showLine === false ? null : valueAt(xValues, s.values, xv),
      );
      for (const m of markers) cells.push(m.x === xv && m.y != null ? m.y : null);
      return { xv, cells };
    });
}
