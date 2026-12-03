import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cx } from '../cx';
import { useReducedMotionSafe } from '../motion';
import { segmentId } from './segmentId';
import styles from './SegmentedControl.module.css';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  /** nur Variante „tabs“: id des gesteuerten Panels */
  controls?: string;
}

export interface SegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Zugänglicher Name der Gruppe */
  label: string;
  /** „radio“ (Auswahl) oder „tabs“ (schaltet einen Inhaltsbereich um) */
  variant?: 'radio' | 'tabs';
  /** Präfix für die Element-IDs (z. B. damit ein Tabpanel per aria-labelledby darauf verweisen kann) */
  idPrefix?: string;
  size?: 'regular' | 'small';
  /** viele Optionen: Segmente brechen in weitere Zeilen um (Mindestbreite je Segment, Touch-Ziel ≥ 44 px) */
  wrap?: boolean;
  className?: string | undefined;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  variant = 'radio',
  idPrefix,
  size = 'regular',
  wrap = false,
  className,
}: SegmentedControlProps<T>) {
  const autoId = useId();
  const prefix = idPrefix ?? autoId;
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const { transition } = useReducedMotionSafe();
  const isTabs = variant === 'tabs';
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  const move = (index: number) => {
    const n = options.length;
    const next = ((index % n) + n) % n;
    const option = options[next];
    if (!option) return;
    onChange(option.value);
    refs.current[next]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        move(selectedIndex + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        move(selectedIndex - 1);
        break;
      case 'Home':
        move(0);
        break;
      case 'End':
        move(options.length - 1);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  return (
    <div
      role={isTabs ? 'tablist' : 'radiogroup'}
      aria-label={label}
      aria-orientation={isTabs ? 'horizontal' : undefined}
      className={cx(styles.root, size === 'small' && styles.small, wrap && styles.wrap, className)}
    >
      {options.map((option, i) => {
        const selected = i === selectedIndex;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={segmentId(prefix, option.value)}
            type="button"
            role={isTabs ? 'tab' : 'radio'}
            aria-checked={isTabs ? undefined : selected}
            aria-selected={isTabs ? selected : undefined}
            aria-controls={isTabs ? option.controls : undefined}
            tabIndex={selected ? 0 : -1}
            className={cx(styles.segment, selected && styles.selected)}
            onClick={() => onChange(option.value)}
            onKeyDown={onKeyDown}
          >
            {selected && (
              <motion.span
                aria-hidden="true"
                className={styles.thumb}
                layoutId={`${prefix}-thumb`}
                transition={transition('snappy')}
                initial={false}
              />
            )}
            <span className={styles.content}>
              {option.icon}
              <span>{option.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
