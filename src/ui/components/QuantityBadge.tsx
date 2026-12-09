import type { ReactNode } from 'react';
import { cx } from '../cx';
import { formatNumber, NARROW_NBSP } from '../format';
import { QUANTITIES, type Quantity } from '../quantities';
import styles from './QuantityBadge.module.css';

export interface QuantityBadgeProps {
  quantity: Quantity;
  /** Zahlenwert (wird deutsch formatiert) oder bereits formatierter Text */
  value: number | string;
  /** Einheit; Standard ist die SI-Einheit der Größe (V, A, Ω, W). Leer lassen, wenn `value` sie enthält. */
  unit?: string;
  /** Formelzeichen; Standard U, I, R, P. Indizes z. B. „U₁“ oder als Formel-Element. */
  symbol?: ReactNode;
  fractionDigits?: number;
  /** versteckter Name für Screenreader, wenn er vom Namen der Größe abweicht (z. B. „Wirkungsgrad“) */
  name?: string | undefined;
  size?: 'regular' | 'large';
  className?: string | undefined;
}

/** „U = 9,00 V“ in Physikfarbe – Formelzeichen und Name sorgen dafür, dass die Farbe nie allein trägt. */
export function QuantityBadge({
  quantity,
  value,
  unit,
  symbol,
  fractionDigits = 2,
  name,
  size = 'regular',
  className,
}: QuantityBadgeProps) {
  const info = QUANTITIES[quantity];
  const shownUnit = unit ?? (typeof value === 'number' ? info.unit : '');
  const shownValue = typeof value === 'number' ? formatNumber(value, fractionDigits) : value;
  return (
    <span className={cx(styles.badge, styles[quantity], size === 'large' && styles.large, className)}>
      <span className="visually-hidden">{name ?? info.name} </span>
      <span className={styles.symbol}>{symbol ?? info.symbol}</span>
      <span className={styles.equals}> = </span>
      <span className={styles.value}>
        {shownValue}
        {shownUnit && `${NARROW_NBSP}${shownUnit}`}
      </span>
    </span>
  );
}
