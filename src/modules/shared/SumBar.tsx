import { Fragment, type ReactNode } from 'react';
import { formatQuantity } from '../../engine';
import { subscriptDigits } from '../../circuit-view';
import { cx } from '../../ui/cx';
import styles from './SumBar.module.css';

export interface SumBarProps {
  /** Spannung (Maschenregel, U₁ + U₂ + … = U) oder Strom (Knotenregel, I₁ + I₂ + … = I) */
  quantity: 'voltage' | 'current';
  /** Teilgrößen in SI-Einheit (V bzw. A), Index 1 … n */
  parts: readonly number[];
  /** Gesamtgröße (Länge des Balkens) */
  total: number;
  /**
   * zusätzlicher Abschnitt, z. B. die Spannung am Amperemeter (`index` als tiefgestellter Text, „A“).
   * Grau dargestellt, mit Erklärung darunter.
   */
  extra?: { index: string; value: number; note: ReactNode } | null;
}

const SYMBOL = { voltage: 'U', current: 'I' } as const;
const UNIT = { voltage: 'V', current: 'A' } as const;

/**
 * Teilgrößen als Balken: Sie liegen hintereinander und füllen genau die Gesamtgröße.
 * Darunter die Summe als Text (für Screenreader die einzige Darstellung). Die Summenzeile bricht
 * zwischen den Summanden um (Reflow bei 320 px).
 */
export function SumBar({ quantity, parts, total, extra = null }: SumBarProps) {
  const symbol = SYMBOL[quantity];
  const fmt = (v: number) => formatQuantity(v, UNIT[quantity]);
  const sum = parts.reduce((a, b) => a + b, 0) + (extra?.value ?? 0);
  const share = (v: number) => (total > 0 ? Math.max(0, v / total) : 0);
  const extraSymbol = extra && (
    <span className={styles.symbol}>
      {symbol}
      <sub>{extra.index}</sub>
    </span>
  );
  return (
    <div className={cx(styles.root, styles[quantity])}>
      <div className={styles.bar} aria-hidden="true">
        {parts.map((v, i) => (
          <div key={i} className={styles.segment} style={{ flexGrow: share(v) }}>
            {share(v) >= 0.1 && (
              <span className={styles.segmentLabel}>
                {symbol}
                {subscriptDigits(String(i + 1))}
              </span>
            )}
          </div>
        ))}
        {extra && (
          <div className={cx(styles.segment, styles.meter)} style={{ flexGrow: share(extra.value) }}>
            {share(extra.value) >= 0.1 && <span className={styles.segmentLabel}>{extraSymbol}</span>}
          </div>
        )}
      </div>
      <div className={styles.total} aria-hidden="true">
        <span>
          {symbol} = {fmt(total)}
        </span>
      </div>
      <p className={styles.sum}>
        {parts.map((v, i) => (
          <Fragment key={i}>
            {i > 0 && <span className={styles.op}> + </span>}
            <span className={styles.term}>
              <span className={styles.symbol}>
                {symbol}
                {subscriptDigits(String(i + 1))}
              </span>{' '}
              {fmt(v)}
            </span>
          </Fragment>
        ))}
        {extra && (
          <>
            <span className={styles.op}> + </span>
            <span className={styles.term}>
              {extraSymbol} {fmt(extra.value)}
            </span>
          </>
        )}
        <span className={styles.op}> = </span>
        <strong className={styles.term}>{fmt(sum)}</strong>
      </p>
      {extra && (
        <p className={styles.note}>
          {extraSymbol} {extra.note}
        </p>
      )}
    </div>
  );
}
