import { cx } from '../cx';
import { QUANTITIES, QUANTITY_ORDER, type Quantity } from '../quantities';
import styles from './Legend.module.css';

export interface LegendProps {
  quantities?: readonly Quantity[];
  /** Zugänglicher Name der Liste */
  label?: string;
  orientation?: 'horizontal' | 'vertical';
  className?: string | undefined;
}

/** Physikfarben-Legende mit Formelzeichen, Name und Einheit. */
export function Legend({
  quantities = QUANTITY_ORDER,
  label = 'Farben der Größen',
  orientation = 'horizontal',
  className,
}: LegendProps) {
  return (
    <ul
      aria-label={label}
      className={cx(styles.legend, orientation === 'vertical' && styles.vertical, className)}
    >
      {quantities.map((q) => {
        const info = QUANTITIES[q];
        return (
          <li key={q} className={cx(styles.item, styles[q])}>
            <span className={styles.swatch}>{info.symbol}</span>
            <span className={styles.name}>
              {info.name}
              <span className={styles.unit}>
                {' '}
                in {info.unitName} ({info.unit})
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
