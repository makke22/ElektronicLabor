/**
 * Schaltzeichen nach CEI EN 60617 als SVG-Gruppen.
 *
 * Lokales Koordinatensystem: Mitte (0, 0), waagrecht, Anschlüsse bei x = ±32 (PART_SPAN).
 * `rotation` dreht im Uhrzeigersinn um die Mitte; Text wird gegengedreht und bleibt lesbar.
 * Mit `title` ist die Gruppe ein beschriftetes Bild (role="img"), sonst aria-hidden.
 */
import type { ReactNode } from 'react';
import type { Rotation } from '../scene';
import styles from './symbols.module.css';

export interface SymbolProps {
  x?: number | undefined;
  y?: number | undefined;
  rotation?: Rotation | undefined;
  /** zugänglicher Name, z. B. „Widerstand R1, 470 Ohm“ */
  title?: string | undefined;
  className?: string | undefined;
}

const H = 32; // halber Anschlussabstand

function SymbolGroup({
  x = 0,
  y = 0,
  rotation = 0,
  title,
  className,
  children,
}: SymbolProps & { children: ReactNode }) {
  const transform = `translate(${x} ${y})${rotation ? ` rotate(${rotation})` : ''}`;
  return (
    <g
      transform={transform}
      className={className ? `${styles.symbol} ${className}` : styles.symbol}
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    >
      {children}
    </g>
  );
}

/** Widerstand: Rechteck im Seitenverhältnis 3 : 1 */
export function ResistorSymbol(props: SymbolProps) {
  return (
    <SymbolGroup {...props}>
      <path d={`M${-H} 0H-24M24 0H${H}`} />
      <rect className={styles.body} x={-24} y={-8} width={48} height={16} />
    </SymbolGroup>
  );
}

/**
 * Gleichspannungsquelle / Batterie (Element): langer dünner Strich = Pluspol, kurzer dicker
 * Strich = Minuspol, zusätzlich „+“ an der Plusseite. Erster Anschluss (links bzw. oben bei 90°) = Plus.
 */
export function BatterySymbol(props: SymbolProps) {
  return (
    <SymbolGroup {...props}>
      <path d={`M${-H} 0H-4M4 0H${H}`} />
      <path d="M-4 -16V16" />
      <path className={styles.bold} d="M4 -8V8" />
      {/* Pluszeichen als Linien, damit es bei jeder Drehung gleich aussieht */}
      <path d="M-18 -18H-10M-14 -22V-14" />
    </SymbolGroup>
  );
}

/**
 * Wechselspannungsquelle (Funktionsgenerator) nach CEI EN 60617: Kreis mit Sinuslinie.
 * Die Sinuslinie liegt quer zur Anschlussachse und bleibt bei jeder Drehung waagrecht.
 */
export function AcSourceSymbol(props: SymbolProps) {
  return (
    <SymbolGroup {...props}>
      <path d={`M${-H} 0H-16M16 0H${H}`} />
      <circle className={styles.body} r={16} />
      <path
        transform={props.rotation ? `rotate(${-props.rotation})` : undefined}
        d="M-9 0C-6 -9 -3 -9 0 0S6 9 9 0"
      />
    </SymbolGroup>
  );
}

export type MeterLetter = 'V' | 'A' | 'Ω';

/** Messgerät: Kreis mit Kennbuchstabe V, A oder Ω */
export function MeterSymbol({ letter, ...props }: SymbolProps & { letter: MeterLetter }) {
  return (
    <SymbolGroup {...props}>
      <path d={`M${-H} 0H-16M16 0H${H}`} />
      <circle className={styles.body} r={16} />
      <text className={styles.letter} transform={props.rotation ? `rotate(${-props.rotation})` : undefined}>
        {letter}
      </text>
    </SymbolGroup>
  );
}

/** Schalter (Schließer). Offen: Kontaktzunge schräg; geschlossen: waagrecht. */
export function SwitchSymbol({ closed = false, ...props }: SymbolProps & { closed?: boolean | undefined }) {
  return (
    <SymbolGroup {...props}>
      <path d={`M${-H} 0H-16M16 0H${H}`} />
      <path d={closed ? 'M-16 0L18 -2' : 'M-16 0L14 -16'} />
      <path d="M16 0V-6" />
    </SymbolGroup>
  );
}

/** Sicherung: Rechteck mit durchgehender Linie */
export function FuseSymbol({ blown = false, ...props }: SymbolProps & { blown?: boolean | undefined }) {
  return (
    <SymbolGroup {...props}>
      <rect className={styles.body} x={-20} y={-7} width={40} height={14} />
      <path d={blown ? `M${-H} 0H-6M6 0H${H}` : `M${-H} 0H${H}`} />
    </SymbolGroup>
  );
}

/**
 * Kondensator: zwei gleich lange, parallele Beläge mit Abstand. Die Anschlussleitungen enden an den
 * Belägen; die Fläche dazwischen bleibt frei (kein Körper, der den Stromfluss verdeckt).
 */
export function CapacitorSymbol({
  polarized = false,
  ...props
}: SymbolProps & { polarized?: boolean | undefined }) {
  return (
    <SymbolGroup {...props}>
      <path d={`M${-H} 0H-5M5 0H${H}`} />
      <path className={styles.bold} d="M-5 -16V16M5 -16V16" />
      {/* gepolt (CEI EN 60617): „+“ am Pluspol (Anschluss a), auf der Seite gegenüber der Beschriftung */}
      {polarized && <path d="M-18 18H-10M-14 14V22" />}
    </SymbolGroup>
  );
}

/** Spule (Induktivität) nach CEI EN 60617: vier Halbkreise */
export function InductorSymbol(props: SymbolProps) {
  return (
    <SymbolGroup {...props}>
      <path
        className={styles.bold}
        d={`M${-H} 0H-20a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0H${H}`}
      />
    </SymbolGroup>
  );
}

/** Wicklung senkrecht von y = −32 bis 32 mit vier Bögen zum Kern hin (sweep 1: nach rechts) */
const winding = (x: number, sweep: 0 | 1) => `M${x} ${-H}V-20${`a5 5 0 0 ${sweep} 0 10`.repeat(4)}V${H}`;

/** Lage der vier Anschlüsse des Transformators relativ zur Mitte */
export const TRANSFORMER_TERMINALS = {
  p1: { x: -16, y: -H },
  p2: { x: -16, y: H },
  s1: { x: 16, y: -H },
  s2: { x: 16, y: H },
} as const;

/**
 * Transformator (CEI EN 60617, mehrpolige Darstellung): Primärwicklung links, Sekundärwicklung
 * rechts, dazwischen ein Strich für den magnetischen Kern (wie bei der Spule mit Kern); Punkte an den gleichsinnigen Wicklungsanfängen
 * (oben). Nur ohne Drehung vorgesehen.
 */
export function TransformerSymbol(props: SymbolProps) {
  return (
    <SymbolGroup {...props}>
      <path className={styles.bold} d={`${winding(-16, 1)}${winding(16, 0)}`} />
      <path className={styles.bold} d="M0 -22V22" />
      <circle className={styles.dot} cx={-23} cy={-22} r={2.5} />
      <circle className={styles.dot} cx={23} cy={-22} r={2.5} />
    </SymbolGroup>
  );
}

/** Pfeil von (x1, y1) nach (x2, y2) mit offener Spitze (für die Lichtpfeile der LED) */
function arrow(x1: number, y1: number, x2: number, y2: number): string {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const h = 5; // Länge der Spitze
  const w = 3; // halbe Breite der Spitze
  const bx = x2 - ux * h;
  const by = y2 - uy * h;
  const f = (n: number) => Math.round(n * 10) / 10;
  return `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}M${f(bx - uy * w)} ${f(by + ux * w)}L${f(x2)} ${f(y2)}L${f(bx + uy * w)} ${f(by - ux * w)}`;
}

const LED_ARROWS_UP = `${arrow(-2, -14, 8, -24)}${arrow(6, -10, 16, -20)}`;
const LED_ARROWS_DOWN = `${arrow(-2, 14, 8, 24)}${arrow(6, 10, 16, 20)}`;

/**
 * Leuchtdiode: Dreieck in Durchlassrichtung (Anode links → Katode rechts), Querstrich an der Katode,
 * zwei Pfeile nach außen (Licht). Die Pfeile bleiben bei jeder Drehung auf derselben Bildschirmseite
 * (bei 90° und 270° rechts). `lit` (0…1) füllt das Dreieck; durchgebrannt: Kreuz, keine Pfeile.
 */
export function LedSymbol({
  lit = 0,
  burnt = false,
  ...props
}: SymbolProps & { lit?: number | undefined; burnt?: boolean | undefined }) {
  const flip = props.rotation === 180 || props.rotation === 270;
  return (
    <SymbolGroup {...props}>
      <path d={`M${-H} 0H-12M12 0H${H}`} />
      <path className={styles.body} d="M-12 -13L12 0L-12 13Z" />
      {lit > 0 && !burnt && (
        <>
          <path className={styles.ledGlow} d="M-12 -13L12 0L-12 13Z" style={{ opacity: Math.min(1, lit) }} />
          <path d="M-12 -13L12 0L-12 13Z" />
        </>
      )}
      <path d="M12 -13V13" />
      {burnt ? (
        <path className={styles.burnt} d="M-14 -14L14 14M-14 14L14 -14" />
      ) : (
        <path d={flip ? LED_ARROWS_DOWN : LED_ARROWS_UP} />
      )}
    </SymbolGroup>
  );
}

/** Knotenpunkt (Verbindung von drei oder mehr Leitern): gefüllter Punkt */
export function JunctionDot({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g className={styles.symbol} aria-hidden>
      <circle className={styles.dot} cx={x} cy={y} r={4} />
    </g>
  );
}
