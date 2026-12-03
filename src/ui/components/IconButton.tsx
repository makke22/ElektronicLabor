import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx';
import styles from './Button.module.css';

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label' | 'children'
> {
  /** Zugänglicher Name – Pflicht, weil kein sichtbarer Text da ist */
  label: string;
  icon: ReactNode;
  variant?: 'plain' | 'tinted' | 'filled';
}

/** Quadratischer Icon-Button, 44 × 44 px. */
export function IconButton({
  label,
  icon,
  variant = 'plain',
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(styles.button, styles.iconOnly, styles[variant], className)}
      {...rest}
    >
      {icon}
    </button>
  );
}
