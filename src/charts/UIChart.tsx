import { useMemo, type ReactNode } from 'react';
import type uPlot from 'uplot';
import { formatQuantity } from '../engine';
import { Chart, type ChartMarker, type ChartSeries } from './Chart';
import { UI_LINE_PATTERNS, buildUIData, type UIChartLine, type UIPoint } from './uiData';

export type { UIChartLine, UIPoint } from './uiData';

export interface UIChartProps {
  /** Geraden I = U/R zum Vergleich */
  lines: readonly UIChartLine[];
  /** Größte Spannung der x-Achse in V */
  Umax: number;
  /** Hervorgehobener Arbeitspunkt (Raute) */
  operatingPoint?: UIPoint | undefined;
  /** Messpunkte des Schülers (Kreuze) */
  measurements?: readonly UIPoint[] | undefined;
  /** Stützstellen je Gerade (Standard 11: Tabelle in Zehnteln von Umax) */
  samples?: number | undefined;
  caption?: ReactNode;
  height?: number | undefined;
  className?: string | undefined;
  onInstance?: ((u: uPlot | null) => void) | undefined;
}

/**
 * U-I-Kennlinie (Ohmsches Gesetz): Geraden I = U/R, Arbeitspunkt, Messpunkte.
 * x-Achse U (Spannung, blau), y-Achse I (Strom, rot) mit automatischer Einheit A/mA/µA.
 */
export function UIChart({
  lines,
  Umax,
  operatingPoint,
  measurements,
  samples = 11,
  caption,
  height,
  className,
  onInstance,
}: UIChartProps) {
  // Der Arbeitspunkt gehört nicht zu den Daten: er liegt als Markierung darüber.
  // So zeichnet ein Reglerschritt weder Achsen noch Gitter neu (Frame-Budget).
  // Er liegt auf der Geraden und innerhalb 0…Umax, ändert also die Achsenbereiche nicht.
  const built = useMemo(
    () => buildUIData(lines, Umax, samples, undefined, measurements),
    [lines, Umax, samples, measurements],
  );
  const markers = useMemo<ChartMarker[]>(
    () => [
      {
        label: 'Arbeitspunkt',
        color: 'label',
        marker: 'diamond',
        markerSize: 16,
        x: operatingPoint?.U ?? null,
        y: operatingPoint?.I ?? null,
      },
    ],
    [operatingPoint],
  );

  const series = useMemo<ChartSeries[]>(
    () => [
      ...lines.map((l, k): ChartSeries => ({
        label: l.label,
        spokenLabel: Number.isFinite(l.R)
          ? `R gleich ${formatQuantity(l.R, 'Ω', { spoken: true })}`
          : l.label,
        color: 'current',
        pattern: UI_LINE_PATTERNS[k % UI_LINE_PATTERNS.length],
        endLabel: l.label,
        values: built.lineValues[k]!,
      })),
      {
        label: 'Messpunkte',
        spokenLabel: 'Messpunkt',
        color: 'label',
        showLine: false,
        marker: 'cross',
        markerSize: 11,
        values: built.meas,
      },
    ],
    [lines, built],
  );

  const names = lines.map((l) => l.label).join(', ');
  return (
    <Chart
      label="U-I-Kennlinie"
      caption={
        caption ??
        `U-I-Kennlinie: Der Strom I steigt proportional zur Spannung U (I = U / R)${names ? `. Geraden für ${names}` : ''}.`
      }
      x={{ symbol: 'U', unit: 'V', color: 'voltage', range: built.xRange }}
      y={{ symbol: 'I', unit: 'A', color: 'current', range: built.yRange }}
      xValues={built.x}
      series={series}
      markers={operatingPoint ? markers : undefined}
      height={height}
      className={className}
      onInstance={onInstance}
    />
  );
}
