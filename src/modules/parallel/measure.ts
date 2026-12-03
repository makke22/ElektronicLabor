import { parallelScene } from '../../circuit-view';
import { autorange, type AutorangeMeasurement } from '../shared/autorange';

/**
 * Amperemeter in der Parallelschaltung mit automatischer Bereichswahl.
 * Messstelle 0 = Hauptleitung (Gesamtstrom I), k = Zweig von R(k) (Teilstrom Iₖ).
 */
export function measureParallel(U: number, R: readonly number[], at: number): AutorangeMeasurement {
  return autorange(
    (range) => parallelScene({ U, R: [...R], ammeter: { at, range } }).circuit,
    `parallel|${U}|${R.join(',')}|${at}`,
  );
}
