import { useCallback, useId, useRef, type PointerEvent, type Ref } from 'react';
import { cx } from '../cx';
import { CheckIcon, ErrorIcon, LightbulbIcon } from '../icons';
import { Formula } from './Formula';
import styles from './GapInput.module.css';

/** Ergebnis einer Prüfung: richtig, Hinweis (z. B. Präfix, knapp daneben) oder falsch */
export type GapStatus = 'correct' | 'hint' | 'wrong';

export interface GapInputProps {
  /** Formelzeichen als TeX, z. B. 'I' oder 'U_\\text{max}' */
  label: string;
  /** Formelzeichen für Screenreader, z. B. „U max“ (Standard: `label`) */
  labelSpoken?: string;
  /** Einheit rechts im Feld, z. B. 'mA' */
  displayUnit: string;
  /** Einheit für Screenreader, z. B. „Milliampere“ (Standard: `displayUnit`) */
  displayUnitSpoken?: string;
  value: string;
  onChange: (value: string) => void;
  /** Status nach dem Prüfen; ohne Status keine Rückmeldung */
  status?: GapStatus | undefined;
  /** Rückmeldetext zum Status (du-Form) */
  feedback?: string | undefined;
  disabled?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  className?: string | undefined;
}

const STATUS: Record<GapStatus, { label: string; Icon: typeof CheckIcon }> = {
  correct: { label: 'Richtig', Icon: CheckIcon },
  hint: { label: 'Hinweis', Icon: LightbulbIcon },
  wrong: { label: 'Falsch', Icon: ErrorIcon },
};

/**
 * Lückenfeld „I = [____] mA“: Formelzeichen, Eingabe mit Dezimaltastatur, Einheit im Feld und
 * Rückmeldung mit Icon und Text (nie nur Farbe).
 */
export function GapInput({
  label,
  labelSpoken,
  displayUnit,
  displayUnitSpoken,
  value,
  onChange,
  status,
  feedback,
  disabled = false,
  inputRef,
  className,
}: GapInputProps) {
  const id = useId();
  const feedbackId = `${id}-feedback`;
  const ownRef = useRef<HTMLInputElement | null>(null);
  const setRefs = useCallback(
    (el: HTMLInputElement | null) => {
      ownRef.current = el;
      if (typeof inputRef === 'function') inputRef(el);
      else if (inputRef) (inputRef as { current: HTMLInputElement | null }).current = el;
    },
    [inputRef],
  );
  // Das ganze Feld ist Trefferfläche: Antippen der Einheit (z. B. „mA“) setzt den Cursor ins Feld
  const focusInput = (e: PointerEvent<HTMLDivElement>) => {
    const input = ownRef.current;
    if (!input || disabled || e.target === input) return;
    e.preventDefault();
    input.focus();
  };
  const meta = status ? STATUS[status] : undefined;
  const spoken = labelSpoken ?? label;
  // „Richtig!“ nicht doppelt ausgeben
  const text = feedback && meta && feedback.replace(/[!.]$/, '') !== meta.label ? feedback : undefined;

  return (
    <div className={cx(styles.root, status && styles[status], className)}>
      <div className={styles.row}>
        <label htmlFor={id} className={styles.label}>
          <Formula tex={label} label={spoken} className={styles.symbol} />
          <span aria-hidden="true" className={styles.equals}>
            =
          </span>
        </label>
        <div className={styles.field} onPointerDown={focusInput}>
          <input
            ref={setRefs}
            id={id}
            className={styles.input}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            value={value}
            disabled={disabled}
            aria-label={`${spoken} in ${displayUnitSpoken ?? displayUnit}`}
            aria-invalid={status === 'hint' || status === 'wrong' ? true : undefined}
            aria-describedby={meta ? feedbackId : undefined}
            onChange={(e) => onChange(e.currentTarget.value)}
          />
          <span className={styles.unit} aria-hidden="true">
            {displayUnit}
          </span>
        </div>
      </div>
      {meta && (
        <p id={feedbackId} className={styles.feedback}>
          <meta.Icon className={styles.icon} size="var(--icon-size-small)" />
          <span>
            <strong>
              {meta.label}
              {text ? ':' : '!'}
            </strong>
            {text && ` ${text}`}
          </span>
        </p>
      )}
    </div>
  );
}
