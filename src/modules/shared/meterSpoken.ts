import type { MeterReading } from '../../engine';

const UNIT_SPOKEN: Record<string, string> = {
  µA: 'Mikroampere',
  mA: 'Milliampere',
  A: 'Ampere',
  mV: 'Millivolt',
  V: 'Volt',
  Ω: 'Ohm',
  kΩ: 'Kiloohm',
  MΩ: 'Megaohm',
};

/** Anzeige in gesprochener Form: Dezimalkomma, Einheit ausgeschrieben, Überlauf und Sicherung benannt */
export function meterSpoken(r: MeterReading): string {
  if (r.events.some((e) => e.type === 'fuse-blown')) return 'keine Anzeige, die Sicherung ist durchgebrannt';
  if (r.overload) return 'Überlauf, O L';
  if (r.display === 'Err') return 'E r r, Fehler: Spannung an den Messspitzen';
  if (r.display === '') return 'keine Anzeige';
  return `${r.display.replace('.', ',')} ${UNIT_SPOKEN[r.unit] ?? r.unit}`;
}
