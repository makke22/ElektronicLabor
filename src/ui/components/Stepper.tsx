import { useId, useRef } from 'react';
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
  const decRef = useRef<HTMLButtonElement>(null);
  const incRef = useRef<HTMLButtonElement>(null);
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Number(v.toFixed(10)))));
  // Am Rand wird der gedrückte Button deaktiviert und verlöre den Fokus (→ <body>).
  // Deshalb den Fokus vorher auf den anderen Button legen.
  const stepBy = (delta: number) => {
    const next = value + delta;
    const atEdge = delta < 0 ? next - step < min - 1e-9 : next + step > max + 1e-9;
    const pressed = delta < 0 ? decRef.current : incRef.current;
    if (atEdge && document.activeElement === pressed) (delta < 0 ? incRef : decRef).current?.focus();
    set(next);
  };

  return (
    <div role="group" aria-labelledby={labelId} className={cx(styles.root, className)}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      <div className={styles.control}>
        <button
          type="button"
          ref={decRef}
          className={styles.button}
          aria-label={`${label} verringern`}
          disabled={!canDec}
          onClick={() => stepBy(-step)}
        >
          <MinusIcon size="var(--icon-size-small)" />
        </button>
        <output className={styles.value} aria-live="polite" aria-atomic="true">
          {format(value)}
        </output>
        <button
          type="button"
          ref={incRef}
          className={styles.button}
          aria-label={`${label} erhöhen`}
          disabled={!canInc}
          onClick={() => stepBy(step)}
        >
          <PlusIcon size="var(--icon-size-small)" />
        </button>
      </div>
    </div>
  );
}
