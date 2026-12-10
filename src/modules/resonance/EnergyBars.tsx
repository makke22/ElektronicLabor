import { formatQuantity } from '../../engine';
import styles from './EnergyBars.module.css';

export interface EnergyBarsProps {
  /** Energie im Kondensator, in der Spule und schon zu Wärme geworden, in J */
  WC: number;
  WL: number;
  WR: number;
  /** Anfangsenergie (100 %) */
  W0: number;
}

const pct = (w: number, w0: number) => (w0 > 0 ? Math.max(0, Math.min(100, (w / w0) * 100)) : 0);

/**
 * Energiebalken für Kondensator, Spule und Widerstand. Die Balken sind nur Bild; Name, Wert und Anteil
 * stehen als Text daneben (Information nie nur über Farbe oder Länge).
 */
export function EnergyBars({ WC, WL, WR, W0 }: EnergyBarsProps) {
  const rows = [
    { key: 'c', name: 'im Kondensator', symbol: 'W', sub: 'C', w: WC, cls: styles.c },
    { key: 'l', name: 'in der Spule', symbol: 'W', sub: 'L', w: WL, cls: styles.l },
    { key: 'r', name: 'Wärme im Widerstand', symbol: 'W', sub: 'R', w: WR, cls: styles.r },
  ];
  return (
    <ul className={styles.bars} aria-label="Energie">
      {rows.map((r) => {
        const p = pct(r.w, W0);
        return (
          <li key={r.key} className={styles.row}>
            <span className={styles.label}>
              <i>{r.symbol}</i>
              <sub className={styles.upright}>{r.sub}</sub>
              <span className={styles.name}> {r.name}</span>
            </span>
            <span className={styles.track} aria-hidden="true">
              <span className={`${styles.fill} ${r.cls}`} style={{ inlineSize: `${p}%` }} />
            </span>
            <span className={styles.value}>
              {formatQuantity(r.w, 'J')} · {Math.round(p)}&#8239;%
            </span>
          </li>
        );
      })}
    </ul>
  );
}
