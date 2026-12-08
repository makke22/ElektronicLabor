/**
 * Alle Versuche des Arbeitsblatts in der Reihenfolge der Abbildungen (Abb. 1 … 8).
 * Gleichstrom (Abb. 1–3, 6, 7) rechnet SupercapDiscover, Wechselstrom (Abb. 4, 5, 8) SupercapAcDiscover.
 */
import type { AcFigure, SupercapSetup } from '../../circuit-view';

export type Figure = SupercapSetup | AcFigure;
export type Level = '1' | '2' | '3' | 'bonus';

export interface FigureInfo {
  fig: string;
  level: Level;
  stage: string;
  title: string;
}

export const FIGURES: Readonly<Record<Figure, FigureInfo>> = {
  charge: { fig: 'Abb. 1', level: '1', stage: 'Stufe 1', title: 'Laden über Vorwiderstand' },
  discharge: { fig: 'Abb. 2', level: '2', stage: 'Stufe 2B', title: 'Entladen über Widerstand' },
  led: { fig: 'Abb. 3', level: '2', stage: 'Stufe 2A', title: 'LED am geladenen Supercap' },
  series: { fig: 'Abb. 7', level: '3', stage: 'Stufe 3b', title: 'Zwei Supercaps in Reihe laden' },
  parallel: { fig: 'Abb. 6', level: '3', stage: 'Stufe 3b', title: 'Zwei Supercaps parallel laden' },
  'ac-series': { fig: 'Abb. 4', level: '3', stage: 'Stufe 3a', title: 'Kondensatoren in Reihe am Generator' },
  'ac-parallel': {
    fig: 'Abb. 5',
    level: '3',
    stage: 'Stufe 3a',
    title: 'Kondensatoren parallel am Generator',
  },
  scope: { fig: 'Abb. 8', level: 'bonus', stage: 'Bonus', title: 'RC-Glied am Oszilloskop' },
};

export const FIGURE_ORDER: readonly Figure[] = [
  'charge',
  'discharge',
  'led',
  'ac-series',
  'ac-parallel',
  'parallel',
  'series',
  'scope',
];

export const isAc = (f: Figure): f is AcFigure => f === 'ac-series' || f === 'ac-parallel' || f === 'scope';

export const FIGURE_OPTIONS = FIGURE_ORDER.map((value) => ({
  value,
  label: FIGURES[value].fig,
  // zugänglicher Name beginnt mit der sichtbaren Beschriftung (WCAG 2.5.3)
  ariaLabel: `${FIGURES[value].fig}: ${FIGURES[value].stage}, ${FIGURES[value].title}`,
}));
