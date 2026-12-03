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

/** Knotenpunkt (Verbindung von drei oder mehr Leitern): gefüllter Punkt */
export function JunctionDot({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g className={styles.symbol} aria-hidden>
      <circle className={styles.dot} cx={x} cy={y} r={4} />
    </g>
  );
}
