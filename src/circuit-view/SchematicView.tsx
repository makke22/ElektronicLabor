/**
 * Schaltplan einer Szene als responsives SVG (Symbole nach CEI EN 60617).
 * Optional mit Zählpfeilen für U und I aus einer DC-Lösung, Auswahl per Zeiger und Tastatur
 * und Stromfluss-Animation (bei reduzierter Bewegung statische Pfeile).
 */
import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { formatQuantity, type Component, type ComponentId, type Solution } from '../engine';
import { useReducedMotionSafe } from '../ui/motion';
import { FlowLayer, type FlowSegment } from './flow/FlowLayer';
import { flowSpeeds, ZERO_CURRENT } from './flow/speed';
import { arrowHeadPath, longestSegment } from './flow/geometry';
import { StaticArrows, type StaticArrow } from './flow/StaticArrows';
import {
  defaultLabel,
  GRID,
  terminalNodes,
  terminalPoints,
  transformerPoints,
  wirePoints,
  type LabelSide,
  type PartPlacement,
  type Point,
  type Scene,
  type SchematicWire,
} from './scene';
import {
  AcSourceSymbol,
  BatterySymbol,
  CapacitorSymbol,
  InductorSymbol,
  FuseSymbol,
  JunctionDot,
  LedSymbol,
  MeterSymbol,
  ResistorSymbol,
  SwitchSymbol,
  TransformerSymbol,
  componentAriaLabel,
  meterLetter,
} from './symbols';
import { LED_COLOR, spokenId } from './symbols/ariaLabel';
import styles from './SchematicView.module.css';

export interface SchematicAnnotate {
  voltages?: boolean;
  currents?: boolean;
  /** Stromwerte an den Zählpfeilen zeigen (Standard: ja). `false` zeigt nur Pfeil und Formelzeichen, z. B. für Messaufgaben. */
  currentValues?: boolean;
}

export interface SchematicViewProps {
  scene: Scene;
  /** Ergebnis von solveDC; aktiviert Zählpfeile und Stromfluss */
  solution?: Solution;
  /** welche Zählpfeile gezeigt werden (Standard mit Lösung: beide) */
  annotate?: SchematicAnnotate;
  selectedId?: ComponentId | null;
  /** macht die Bauteile wählbar (Klick/Touch, Tab + Enter/Leertaste) */
  onSelect?: (id: ComponentId) => void;
  /** welche Bauteile wählbar sind (Standard: alle). Nicht wählbare bleiben Grafik, ohne Tab-Stopp. */
  selectable?: (id: ComponentId) => boolean;
  /** Stromfluss-Animation (braucht `solution`) */
  flow?: boolean;
  /** zugänglicher Name der Grafik (Standard: Titel der Szene) */
  label?: string;
  /** weitere Punkte, die im sichtbaren Bereich liegen sollen (z. B. Ablage der Messspitzen) */
  extend?: readonly Point[];
  /** zusätzliche SVG-Ebene in Schaltplan-Koordinaten über allem (z. B. Messspitzen) */
  overlay?: ReactNode;
  /** Bauteilwerte neben den Symbolen zeigen (Standard: ja; z. B. in Übungen ausblenden, um nichts zu verraten) */
  showValues?: boolean;
  className?: string | undefined;
}

/** kleinster Maßstab: 80 Einheiten große Trefferflächen bleiben ≥ 48 px (Ziel ≥ 44 px) */
const MIN_SCALE = 0.6;
const PAD_X = 11 * GRID;
const PAD_Y = 7 * GRID;
const HIT = 10 * GRID; // 80
const HL_LONG = 9 * GRID; // 72
const HL_SHORT = 4 * GRID; // 32

const isVertical = (p: PartPlacement) => p.rotation === 90 || p.rotation === 270;
const opposite: Record<LabelSide, LabelSide> = {
  above: 'below',
  below: 'above',
  left: 'right',
  right: 'left',
};

function pathD(points: readonly Point[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join('');
}

function partValue(c: Component): string | null {
  if (c.kind === 'resistor') return formatQuantity(c.R, 'Ω');
  if (c.kind === 'vsource') return formatQuantity(c.U, 'V');
  if (c.kind === 'isource') return formatQuantity(c.I, 'A');
  if (c.kind === 'led') return LED_COLOR[c.color];
  if (c.kind === 'capacitor') return formatQuantity(c.C, 'F');
  if (c.kind === 'inductor') return formatQuantity(c.L, 'H');
  if (c.kind === 'transformer') return `${c.N1} : ${c.N2}`;
  return null;
}

/** Lichtfarbe je LED-Farbe (Token); Grün im dunkleren -fg-Ton für Kontrast auf Weiß, Blau = Akzentblau */
const LED_LIGHT = {
  red: 'var(--color-red)',
  green: 'var(--color-green-fg)',
  blue: 'var(--color-accent)',
} as const;

/** Helligkeit 0…1 aus dem LED-Strom (Nennstrom 20 mA = voll) */
function ledLit(c: Component, solution: Solution | undefined): number {
  if (c.kind !== 'led' || c.burnt || !solution) return 0;
  const i = solution.branchCurrents.get(c.id) ?? 0;
  if (!(i > 1e-4)) return 0;
  return Math.min(1, 0.5 + (0.5 * i) / 0.02);
}

function renderSymbol(c: Component, p: PartPlacement, solution?: Solution): ReactNode {
  const common = { x: p.at.x, y: p.at.y, rotation: p.rotation };
  switch (c.kind) {
    case 'resistor':
      return <ResistorSymbol {...common} />;
    case 'vsource':
      return c.ac ? <AcSourceSymbol {...common} /> : <BatterySymbol {...common} />;
    case 'switch':
      return <SwitchSymbol {...common} closed={c.closed} />;
    case 'fuse':
      return <FuseSymbol {...common} blown={c.blown} />;
    case 'meter':
      return <MeterSymbol {...common} letter={meterLetter(c.mode)} />;
    case 'capacitor':
      return <CapacitorSymbol {...common} polarized={c.polarized} />;
    case 'inductor':
      return <InductorSymbol {...common} />;
    case 'transformer':
      return <TransformerSymbol x={p.at.x} y={p.at.y} />;
    case 'led':
      return (
        <g style={{ '--led-light': LED_LIGHT[c.color] } as CSSProperties}>
          <LedSymbol {...common} lit={ledLit(c, solution)} burnt={c.burnt} />
        </g>
      );
    case 'wire':
    case 'isource': {
      const [a, b] = terminalPoints(p);
      if (c.kind === 'wire' && c.removed) {
        // gezogene Drahtbrücke: zwei kurze Enden mit Lücke
        const q = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        return <path className={styles.plainWire} d={`${pathD([a, q(0.25)])}${pathD([q(0.75), b])}`} />;
      }
      return <path className={styles.plainWire} d={pathD([a, b])} />;
    }
  }
}

/** „U_F = 2,0 V“ → U mit tiefgestelltem F (Großbuchstaben gibt es in Unicode nicht tiefgestellt) */
function richLine(l: string): ReactNode {
  const m = /^(.*?)_([A-Za-z0-9]+)(.*)$/.exec(l);
  if (!m) return l;
  return (
    <>
      {m[1]}
      <tspan dy={4} className={styles.sub}>
        {m[2]}
      </tspan>
      {m[3] ? <tspan dy={-4}>{m[3]}</tspan> : null}
    </>
  );
}

/** Formelzeichen für Screenreader: „U_F“ → „U F“ */
const spokenSymbol = (sym: string) =>
  sym.replace(/_(\d{2,})$/, (_, d: string) => ` ${d.split('').join(' ')}`).replace('_', ' ');

/** Textblock neben einem Bauteil: Zeilen gestapelt, Ausrichtung nach Seite */
function SideText({
  at,
  side,
  vertical,
  lines,
  offset,
  className,
}: {
  at: Point;
  side: LabelSide;
  vertical: boolean;
  lines: string[];
  /** Abstand von der Bauteilachse */
  offset: number;
  className?: string | undefined;
}) {
  const lh = 18;
  if (lines.length === 0) return null;
  if (!vertical || side === 'above' || side === 'below') {
    // waagrechtes Bauteil: Zeilen über bzw. unter der Achse, zentriert
    const n = lines.length;
    const firstBaseline = side === 'above' ? at.y - offset - (n - 1) * lh : at.y + offset + 12;
    return (
      <text className={className} textAnchor="middle" aria-hidden>
        {lines.map((l, i) => (
          // Leerzeichen zwischen den Zeilen: Der Text liest sich als „R₁ 100 Ω“, nicht „R₁100 Ω“
          <Fragment key={i}>
            {i > 0 && ' '}
            <tspan x={at.x} y={firstBaseline + i * lh}>
              {richLine(l)}
            </tspan>
          </Fragment>
        ))}
      </text>
    );
  }
  const x = side === 'left' ? at.x - offset : at.x + offset;
  const y0 = at.y - ((lines.length - 1) * lh) / 2 + 5;
  return (
    <text className={className} textAnchor={side === 'left' ? 'end' : 'start'} aria-hidden>
      {lines.map((l, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <tspan x={x} y={y0 + i * lh}>
            {richLine(l)}
          </tspan>
        </Fragment>
      ))}
    </text>
  );
}

function wireCurrent(w: SchematicWire, solution: Solution | undefined): number | null {
  if (!solution || !w.carries || w.carries.length === 0) return null;
  let sum = 0;
  for (const t of w.carries) {
    const i = solution.branchCurrents.get(t.id);
    if (i === undefined || !Number.isFinite(i)) return null;
    sum += t.sign * i;
  }
  return sum;
}

const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });

export function SchematicView({
  scene,
  solution,
  annotate,
  selectedId,
  onSelect,
  selectable,
  flow = false,
  label,
  showValues = true,
  extend,
  overlay,
  className,
}: SchematicViewProps) {
  const { reduced } = useReducedMotionSafe();
  const titleId = useId();
  const { circuit, schematic } = scene;
  const showU = !!solution && (annotate?.voltages ?? true);
  const showI = !!solution && (annotate?.currents ?? true);
  const showIValues = annotate?.currentValues ?? true;
  const interactive = !!onSelect;

  const geometry = useMemo(() => {
    const wires = schematic.wires.map((w, i) => ({ w, i, pts: wirePoints(schematic, w) }));
    const all: Point[] = [];
    const count = new Map<string, { p: Point; n: number }>();
    const bump = (p: Point) => {
      const k = `${p.x},${p.y}`;
      const e = count.get(k);
      if (e) e.n++;
      else count.set(k, { p, n: 1 });
    };
    for (const { pts } of wires) {
      all.push(...pts);
      if (pts.length > 1) {
        bump(pts[0]!);
        bump(pts[pts.length - 1]!);
      }
    }
    for (const c of circuit.components) {
      const p = schematic.parts[c.id];
      if (!p) continue;
      const t = c.kind === 'transformer' ? Object.values(transformerPoints(p)) : terminalPoints(p);
      all.push(...t);
      t.forEach(bump);
    }
    const junctions = [...count.values()].filter((e) => e.n >= 3).map((e) => e.p);
    if (extend) all.push(...extend);
    const xs = all.map((p) => p.x);
    const ys = all.map((p) => p.y);
    const minX = Math.min(...xs) - PAD_X;
    const minY = Math.min(...ys) - PAD_Y;
    const width = Math.max(...xs) + PAD_X - minX;
    const height = Math.max(...ys) + PAD_Y - minY;
    return { wires, junctions, viewBox: { minX, minY, width, height } };
  }, [schematic, circuit, extend]);

  /* ── Stromfluss ── */
  const flowData = useMemo(() => {
    if (!flow || !solution) return null;
    const items: { key: string; pts: Point[]; current: number; labelled?: boolean }[] = [];
    for (const { w, i, pts } of geometry.wires) {
      const I = wireCurrent(w, solution);
      if (I !== null && pts.length > 1) {
        items.push({ key: `w${i}`, pts, current: I, labelled: showI && !!w.currentSymbol });
      }
    }
    for (const c of circuit.components) {
      // durch passive Zweipole (nicht durch die Quelle: dort liegen die Platten im Weg)
      if (c.kind === 'vsource' || c.kind === 'meter' || c.kind === 'transformer') continue;
      const p = schematic.parts[c.id];
      const I = solution.branchCurrents.get(c.id);
      if (!p || I === undefined) continue;
      items.push({ key: `p-${c.id}`, pts: [...terminalPoints(p)], current: I });
    }
    const speeds = flowSpeeds(items.map((it) => it.current));
    const segments: FlowSegment[] = items.map((it, k) => ({
      key: it.key,
      d: pathD(it.pts),
      speed: speeds[k]!,
    }));
    const arrows: StaticArrow[] = [];
    items.forEach((it) => {
      // Leiterzüge mit Strom-Zählpfeil haben schon eine Pfeilspitze
      if (Math.abs(it.current) <= ZERO_CURRENT || it.key.startsWith('p-') || it.labelled) return;
      const seg = longestSegment(it.pts);
      if (!seg || seg.length < 4 * GRID) return;
      const s = Math.sign(it.current);
      arrows.push({ key: it.key, at: seg.at, dir: { x: seg.dir.x * s, y: seg.dir.y * s } });
    });
    return { segments, arrows };
  }, [flow, solution, geometry, circuit, schematic, showI]);

  const handleKey = (id: ComponentId) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(id);
    }
  };

  const vb = geometry.viewBox;
  const title = label ?? scene.title ?? 'Schaltplan';

  // Ist der Schaltplan breiter als sein Platz, scrollt er seitlich. Dann muss der Bereich
  // per Tastatur erreichbar sein (WCAG 2.1.1): fokussierbar, Pfeiltasten scrollen.
  const rootRef = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => setScrollable(el.scrollWidth > el.clientWidth + 1);
    // ResizeObserver meldet sich beim Beobachten ohnehin einmal – kein erzwungenes Layout im Effekt
    if (typeof ResizeObserver !== 'function') {
      update();
      return;
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [vb.width]);

  return (
    <div
      ref={rootRef}
      className={className ? `${styles.root} ${className}` : styles.root}
      tabIndex={scrollable ? 0 : undefined}
      role={scrollable ? 'region' : undefined}
      aria-label={scrollable ? `${title} – seitlich verschiebbar` : undefined}
    >
      <svg
        className={styles.svg}
        viewBox={`${vb.minX} ${vb.minY} ${vb.width} ${vb.height}`}
        style={{ minWidth: `${Math.round(vb.width * MIN_SCALE)}px` }}
        role="group"
        aria-labelledby={titleId}
      >
        <title id={titleId}>{title}</title>

        {/* Leiterzüge */}
        <g className={styles.wires} aria-hidden>
          {geometry.wires.map(({ i, pts }) => (pts.length > 1 ? <path key={i} d={pathD(pts)} /> : null))}
        </g>

        {flowData &&
          (reduced ? (
            <StaticArrows arrows={flowData.arrows} className={styles.flowArrows} />
          ) : (
            <FlowLayer segments={flowData.segments} className={styles.flow} />
          ))}

        {geometry.junctions.map((p) => (
          <JunctionDot key={`${p.x},${p.y}`} x={p.x} y={p.y} />
        ))}

        {/* Bauteile */}
        {circuit.components.map((c) => {
          const p = schematic.parts[c.id];
          if (!p) return null;
          const vertical = isVertical(p);
          const side: LabelSide = p.labelSide ?? (vertical ? 'right' : 'above');
          const name = p.label ?? defaultLabel(c.id);
          const value = showValues ? (p.valueText ?? partValue(c)) : null;
          const lines = [name, value].filter((s): s is string => !!s);
          const selected = selectedId === c.id;
          const canSelect = interactive && (selectable?.(c.id) ?? true);
          // ohne Werte nur Bauteilart und Name („Widerstand R1“) – der Wert steht nach dem ersten Komma
          const full = p.spokenLabel ?? componentAriaLabel(c);
          const plain = showValues ? full : (full.split(',')[0] ?? c.id);
          // Bedienbare Bauteile: Der Name beginnt mit der sichtbaren Beschriftung (WCAG 2.5.3 „Label in Name“),
          // damit man sie auch per Sprachsteuerung („R₁ antippen“) erreicht. Danach die gesprochene Form.
          const aria = canSelect && lines.length ? `${lines.join(' ')}: ${plain}` : plain;
          return (
            <g
              key={c.id}
              className={styles.part}
              data-id={c.id}
              data-selected={selected || undefined}
              role={canSelect ? 'button' : 'img'}
              aria-label={aria}
              aria-pressed={canSelect ? selected : undefined}
              tabIndex={canSelect ? 0 : undefined}
              onClick={canSelect ? () => onSelect?.(c.id) : undefined}
              onKeyDown={canSelect ? handleKey(c.id) : undefined}
            >
              <rect
                className={styles.hit}
                x={p.at.x - HIT / 2}
                y={p.at.y - HIT / 2}
                width={HIT}
                height={HIT}
                rx={GRID}
              />
              {/* sichtbare Markierung für Auswahl und Fokus, enger als die Trefferfläche */}
              <rect
                className={styles.mark}
                x={p.at.x - (vertical ? HL_SHORT : HL_LONG) / 2}
                y={p.at.y - (vertical ? HL_LONG : HL_SHORT) / 2}
                width={vertical ? HL_SHORT : HL_LONG}
                height={vertical ? HL_LONG : HL_SHORT}
                rx={GRID / 2}
              />
              {renderSymbol(c, p, solution)}
              <SideText
                at={p.at}
                side={side}
                vertical={vertical}
                lines={lines}
                offset={
                  c.kind === 'vsource' ? 28 : c.kind === 'transformer' ? 48 : c.kind === 'meter' ? 22 : 16
                }
                className={styles.partLabel}
              />
            </g>
          );
        })}

        {/* Spannungs-Zählpfeile */}
        {showU &&
          circuit.components.map((c) => {
            const p = schematic.parts[c.id];
            if (!p?.voltageSymbol) return null;
            const [na, nb] = terminalNodes(c);
            const ua = na === null ? NaN : solution!.nodeVoltages.get(na);
            const ub = nb === null ? NaN : solution!.nodeVoltages.get(nb);
            if (ua === undefined || ub === undefined || !Number.isFinite(ua - ub)) return null;
            // Rundungsrest der Differenz zweier großer Knotenspannungen (12 V − 11,9999999875 V) als 0
            const U = Math.abs(ua - ub) < 1e-6 * Math.max(1, Math.abs(ua), Math.abs(ub)) ? 0 : ua - ub;
            const vertical = isVertical(p);
            const side = opposite[p.labelSide ?? (vertical ? 'right' : 'above')];
            const [ta, tb] = terminalPoints(p);
            // Achse von Anschluss 1 nach 2; Pfeil von hohem zu niedrigem Potential
            let dir = { x: Math.sign(tb.x - ta.x), y: Math.sign(tb.y - ta.y) };
            if (U < 0) dir = { x: -dir.x, y: -dir.y };
            // LED: weiter außen, damit der Zählpfeil nicht auf den Lichtpfeilen liegt
            const off = c.kind === 'led' ? 36 : 20;
            const n =
              side === 'left'
                ? { x: -off, y: 0 }
                : side === 'right'
                  ? { x: off, y: 0 }
                  : side === 'above'
                    ? { x: 0, y: -off }
                    : { x: 0, y: off };
            const c0 = { x: p.at.x + n.x, y: p.at.y + n.y };
            const half = 20;
            const start = { x: c0.x - dir.x * half, y: c0.y - dir.y * half };
            const end = { x: c0.x + dir.x * (half - 6), y: c0.y + dir.y * (half - 6) };
            const head = { x: c0.x + dir.x * (half - 6), y: c0.y + dir.y * (half - 6) };
            const text = formatQuantity(Math.abs(U), 'V');
            const lines = vertical ? [p.voltageSymbol, text] : [`${p.voltageSymbol} = ${text}`];
            // Richtung ansagen: Beim Umpolen (z. B. Spule beim Abschalten) dreht sich der Pfeil
            const dirWord =
              dir.y > 0 ? 'nach unten' : dir.y < 0 ? 'nach oben' : dir.x > 0 ? 'nach rechts' : 'nach links';
            return (
              <g
                key={`u-${c.id}`}
                className={styles.voltage}
                role="img"
                aria-label={`Spannung ${spokenSymbol(p.voltageSymbol)} an ${spokenId(c.id)}: ${spoken(Math.abs(U), 'V')}, Pfeil ${dirWord}`}
              >
                <path className={styles.arrowLine} d={pathD([start, end])} />
                <path className={styles.arrowHead} d={arrowHeadPath(head, dir, 6)} />
                <SideText
                  at={p.at}
                  side={side}
                  vertical={vertical}
                  lines={lines}
                  offset={vertical ? off + 10 : off + 8}
                  className={styles.annotation}
                />
              </g>
            );
          })}

        {/* Strom-Zählpfeile */}
        {showI &&
          geometry.wires.map(({ w, i, pts }) => {
            if (!w.currentSymbol) return null;
            const raw = wireCurrent(w, solution);
            // Sperr- und Leckströme (pA) als 0 zeigen, nicht als „9 pA“
            const I = raw !== null && Math.abs(raw) < 1e-9 ? 0 : raw;
            const seg = longestSegment(pts);
            if (I === null || !seg) return null;
            const s = I < 0 ? -1 : 1;
            const dir = { x: seg.dir.x * s, y: seg.dir.y * s };
            const vertical = seg.dir.x === 0;
            const side: LabelSide = w.currentLabelSide ?? (vertical ? 'right' : 'above');
            const text = formatQuantity(Math.abs(I), 'A');
            const lines = !showIValues
              ? [w.currentSymbol]
              : vertical
                ? [w.currentSymbol, text]
                : [`${w.currentSymbol} = ${text}`];
            return (
              <g
                key={`i-${i}`}
                className={styles.current}
                role="img"
                aria-label={
                  showIValues
                    ? `Strom ${w.currentSymbol}: ${spoken(Math.abs(I), 'A')}`
                    : `Messstelle für den Strom ${w.currentSymbol}`
                }
              >
                {Math.abs(I) > ZERO_CURRENT && (
                  <path className={styles.arrowHead} d={arrowHeadPath(seg.at, dir, 7)} />
                )}
                <SideText
                  at={seg.at}
                  side={side}
                  vertical={vertical}
                  lines={lines}
                  offset={12}
                  className={styles.annotation}
                />
              </g>
            );
          })}
        {overlay}
      </svg>
    </div>
  );
}
