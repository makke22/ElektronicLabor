/** Texte zum Steckbrett: Namen der Kontaktreihen und Bauteilbeschreibungen für Screenreader */
import { GROUND, formatQuantity, type NodeId } from '../engine';
import { stripOf, type BoardPart } from './breadboard';
import { colorBands } from './colorCode';
import { subscriptDigits } from './scene';

/** Name einer Kontaktreihe bzw. Schiene für Text und Screenreader */
export function stripName(strip: NodeId): string {
  if (strip === GROUND) return 'Minusschiene oben';
  if (strip === 'tp') return 'Plusschiene oben';
  if (strip === 'bp') return 'Plusschiene unten';
  if (strip === 'bm') return 'Minusschiene unten';
  const m = /^([ou])(\d+)$/.exec(strip);
  if (!m) return strip;
  return `Kontaktreihe ${m[2]} ${m[1] === 'o' ? 'oben' : 'unten'}`;
}

export const partName = (id: string) => `${id[0]}${subscriptDigits(id.slice(1))}`;
const JUMPER_COLOR = { red: 'rot', black: 'schwarz', blue: 'blau' } as const;

/** Kurzer Name eines Bauteils (beginnt mit der sichtbaren Beschriftung, Einheit ausgeschrieben) */
export function boardPartLabel(p: BoardPart): string {
  if (p.kind === 'resistor') {
    return `${partName(p.id)} ${formatQuantity(p.R, 'Ω', { spoken: true })}, Widerstand`;
  }
  return `${partName(p.id)}, Drahtbrücke ${JUMPER_COLOR[p.color]}`;
}

/** Beschreibung: Lage auf dem Brett und Farbringe */
export function boardPartDescription(p: BoardPart): string {
  const where = `Steckt in ${p.pins.map((h) => `${h}, ${stripName(stripOf(h))}`).join(', und in ')}.`;
  if (p.kind !== 'resistor') return where;
  const bands = colorBands(p.R)
    .map((b) => b.name)
    .join(', ');
  return `Farbringe ${bands}. ${where}`;
}
