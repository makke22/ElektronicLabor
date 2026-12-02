import { useId, type CSSProperties, type KeyboardEvent } from 'react';
import { cx } from '../cx';
import { formatNumber } from '../format';
import type { Quantity } from '../quantities';
import styles from './Slider.module.css';

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Großer Schritt für Shift+Pfeil und Bild auf/ab. Standard: 10 Schritte, höchstens ein Zehntel des Bereichs. */
  largeStep?: number;
  onChange: (value: number) => void;
  /** Sichtbare Formatierung, z. B. v => `${formatNumber(v)} V` */
  format?: (value: number) => string;
  /** Gesprochene Formatierung für Screenreader (Standard: wie `format`), z. B. „4,7 Kiloohm“ */
  formatSpoken?: (value: number) => string;
  /** Physikfarbe für Füllung und Wert */
  quantity?: Quantity;
  disabled?: boolean;
  /** Zusätzliche Beschreibung unter dem Regler */
  hint?: string;
  className?: string | undefined;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Rundet auf das Schrittraster, damit keine Gleitkommareste entstehen. */
function snap(v: number, min: number, step: number) {
  const steps = Math.round((v - min) / step);
  const decimals = (String(step).split('.')[1] ?? '').length;
  return Number((min + steps * step).toFixed(decimals));
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  largeStep,
  onChange,
  format = (v) => formatNumber(v, 0),
  formatSpoken,
  quantity,
  disabled = false,
  hint,
  className,
}: SliderProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const big = largeStep ?? Math.max(step, Math.min(step * 10, (max - min) / 10));
  const progress = max > min ? ((clamp(value, min, max) - min) / (max - min)) * 100 : 0;
  const shown = format(value);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    let delta = 0;
    if (e.key === 'PageUp') delta = big;
    else if (e.key === 'PageDown') delta = -big;
    else if (e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowRight')) delta = big;
    else if (e.shiftKey && (e.key === 'ArrowDown' || e.key === 'ArrowLeft')) delta = -big;
    if (delta === 0) return;
    e.preventDefault();
    const next = clamp(snap(value + delta, min, step), min, max);
    if (next !== value) onChange(next);
  };

  return (
    <div
      className={cx(styles.root, quantity && styles[quantity], disabled && styles.disabled, className)}
      style={{ '--slider-progress': `${progress}%` } as CSSProperties}
    >
      <div className={styles.header}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        <output htmlFor={id} className={styles.value} aria-hidden="true">
          {shown}
        </output>
      </div>
      <input
        id={id}
        className={styles.input}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={(formatSpoken ?? format)(value)}
        aria-describedby={hint ? hintId : undefined}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
        onKeyDown={handleKeyDown}
      />
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}
