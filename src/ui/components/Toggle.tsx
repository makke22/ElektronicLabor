import { useId, type Ref } from 'react';
import { cx } from '../cx';
import styles from './Toggle.module.css';

export interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Erklärung unter dem Label */
  description?: string;
  disabled?: boolean;
  className?: string | undefined;
  /** Zugriff auf den Schalter, z. B. um den Fokus zurückzugeben */
  ref?: Ref<HTMLButtonElement>;
}

/** Schalter (role="switch"). Klick auf Label oder Schalter, Leertaste/Enter schalten um. */
export function Toggle({
  label,
  checked,
  onChange,
  description,
  disabled = false,
  className,
  ref,
}: ToggleProps) {
  const id = useId();
  const descId = `${id}-desc`;
  return (
    <div className={cx(styles.root, disabled && styles.disabled, className)}>
      <span className={styles.text}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        {description && (
          <span id={descId} className={styles.description}>
            {description}
          </span>
        )}
      </span>
      <button
        ref={ref}
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? descId : undefined}
        disabled={disabled}
        className={cx(styles.switch, checked && styles.on)}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.knob} aria-hidden="true" />
      </button>
    </div>
  );
}
