import { useId } from 'react';
import { cx } from '../cx';
import { formatNumber } from '../format';
import { MinusIcon, PlusIcon } from '../icons';
import styles from './Stepper.module.css';

export interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  disabled?: boolean;
  className?: string | undefined;
}

/** − / + mit Wertanzeige. Die Buttons sind beschriftet, der Wert wird höflich angesagt. */
export function Stepper({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v) => formatNumber(v, 0),
  disabled = false,
  className,
}: StepperProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const canDec = !disabled && value - step >= min - 1e-9;
  const canInc = !disabled && value + step <= max + 1e-9;
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Number(v.toFixed(10)))));

  return (
    <div role="group" aria-labelledby={labelId} className={cx(styles.root, className)}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      <div className={styles.control}>
        <button
          type="button"
          className={styles.button}
          aria-label={`${label} verringern`}
          disabled={!canDec}
          onClick={() => set(value - step)}
        >
          <MinusIcon size="var(--icon-size-small)" />
        </button>
        <output className={styles.value} aria-live="polite" aria-atomic="true">
          {format(value)}
        </output>
        <button
          type="button"
          className={styles.button}
          aria-label={`${label} erhöhen`}
          disabled={!canInc}
          onClick={() => set(value + step)}
        >
          <PlusIcon size="var(--icon-size-small)" />
        </button>
      </div>
    </div>
  );
}
