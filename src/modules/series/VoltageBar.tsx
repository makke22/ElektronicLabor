import { formatQuantity } from '../../engine';
import { subscriptDigits } from '../../circuit-view';
import styles from './VoltageBar.module.css';

export interface VoltageBarProps {
  /** Teilspannungen U₁ … Uₙ in V */
  parts: readonly number[];
  /** Quellenspannung in V */
  total: number;
}

const fmt = (v: number) => formatQuantity(v, 'V');

/**
 * Maschenregel als Balken: Die Teilspannungen liegen hintereinander und füllen genau die
 * Quellenspannung. Darunter die Summe als Text (für Screenreader die einzige Darstellung).
 */
export function VoltageBar({ parts, total }: VoltageBarProps) {
  const sum = parts.reduce((a, b) => a + b, 0);
  const share = (v: number) => (total > 0 ? Math.max(0, v / total) : 0);
  return (
    <div className={styles.root}>
      <div className={styles.bar} aria-hidden="true">
        {parts.map((u, i) => (
          <div key={i} className={styles.segment} style={{ flexGrow: share(u) }}>
            {share(u) >= 0.1 && (
              <span className={styles.segmentLabel}>U{subscriptDigits(String(i + 1))}</span>
            )}
          </div>
        ))}
      </div>
      <div className={styles.total} aria-hidden="true">
        <span>U = {fmt(total)}</span>
      </div>
      <p className={styles.sum}>
        {parts.map((u, i) => (
          <span key={i} className={styles.term}>
            {i > 0 && <span className={styles.op}> + </span>}
            <span className={styles.symbol}>U{subscriptDigits(String(i + 1))}</span> {fmt(u)}
          </span>
        ))}
        <span className={styles.op}> = </span>
        <strong>{fmt(sum)}</strong>
      </p>
    </div>
  );
}
