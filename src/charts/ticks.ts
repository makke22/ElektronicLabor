/** Teilstriche für Diagramme mit fester Teilung (Arbeitsblatt-Raster). */

/** „schöne“ Teilung 1, 2, 5 · 10ⁿ für etwa `target` Abschnitte */
function niceStep(span: number, target = 6): number {
  const raw = span / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

/**
 * Teilstriche mit fester Teilung (z. B. 0,1 V wie im Arbeitsblatt). Die Teilung wird bei jedem
 * Zeichnen aus den aktuellen Props gelesen; wird sie zu dicht oder fehlt sie, gilt eine schöne Teilung.
 * So kann sich Bereich oder Teilung ändern, ohne das Diagramm neu aufzubauen.
 */
export function stepSplits(min: number, max: number, step: number | undefined, maxTicks: number): number[] {
  const span = max - min;
  if (!(span > 0)) return [min];
  const s = step !== undefined && span / step <= maxTicks ? step : niceStep(span);
  const out: number[] = [];
  for (let k = Math.ceil(min / s - 1e-9); k * s <= max + s * 1e-9; k++)
    out.push(Number((k * s).toPrecision(12)));
  return out;
}
