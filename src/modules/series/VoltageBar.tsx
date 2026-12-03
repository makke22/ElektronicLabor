import { Fragment } from 'react';
import { formatQuantity } from '../../engine';
import { subscriptDigits } from '../../circuit-view';
import styles from './VoltageBar.module.css';

export interface VoltageBarProps {
  /** Teilspannungen U₁ … Uₙ in V */
  parts: readonly number[];
  /** Quellenspannung in V */
  total: number;
  /** Spannung am Amperemeter in V (eingesetztes Messgerät), sonst `null` */
  meter?: number | null;
}

const fmt = (v: number) => formatQuantity(v, 'V');

/**
 * Maschenregel als Balken: Die Teilspannungen liegen hintereinander und füllen genau die
 * Quellenspannung. Darunter die Summe als Text (für Screenreader die einzige Darstellung).
 */
export function VoltageBar({ parts, total, meter = null }: VoltageBarProps) {
  const sum = parts.reduce((a, b) => a + b, 0) + (meter ?? 0);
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
        {meter !== null && (
          <div className={`${styles.segment} ${styles.meter}`} style={{ flexGrow: share(meter) }}>
            {share(meter) >= 0.1 && (
              <span className={styles.segmentLabel}>
                U<sub>A</sub>
              </span>
            )}
          </div>
        )}
      </div>
      <div className={styles.total} aria-hidden="true">
        <span>U = {fmt(total)}</span>
      </div>
      <p className={styles.sum}>
        {parts.map((u, i) => (
          <Fragment key={i}>
            {i > 0 && <span className={styles.op}> + </span>}
            <span className={styles.term}>
              <span className={styles.symbol}>U{subscriptDigits(String(i + 1))}</span> {fmt(u)}
            </span>
          </Fragment>
        ))}
        {meter !== null && (
          <>
            <span className={styles.op}> + </span>
            <span className={styles.term}>
              <span className={styles.symbol}>
                U<sub>A</sub>
              </span>{' '}
              {fmt(meter)}
            </span>
          </>
        )}
        <span className={styles.op}> = </span>
        <strong className={styles.term}>{fmt(sum)}</strong>
      </p>
      {meter !== null && (
        <p className={styles.note}>
          <span className={styles.symbol}>
            U<sub>A</sub>
          </span>{' '}
          fällt am Amperemeter ab: Es hat selbst einen kleinen Widerstand. Ohne Messgerät teilen sich die
          Widerstände die ganze Spannung.
        </p>
      )}
    </div>
  );
}
