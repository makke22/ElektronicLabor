import { seriesScene } from '../../circuit-view';
import { autorange, type AutorangeMeasurement } from '../shared/autorange';

export { MA_RANGES, rangeLabel } from '../shared/autorange';
export type SeriesMeasurement = AutorangeMeasurement;

/** Amperemeter an Messstelle `at` der Reihenschaltung, mit automatischer Bereichswahl */
export function measureSeries(U: number, R: readonly number[], at: number): SeriesMeasurement {
  return autorange(
    (range) => seriesScene({ U, R: [...R], ammeter: { at, range } }).circuit,
    `series|${U}|${R.join(',')}|${at}`,
  );
}
