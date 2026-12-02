import type { ReactNode } from 'react';
import { cx } from '../cx';
import { ErrorIcon, InfoIcon, LightbulbIcon, WarningIcon } from '../icons';
import styles from './Callout.module.css';

export type CalloutVariant = 'info' | 'hint' | 'warning' | 'error';

const META: Record<CalloutVariant, { label: string; Icon: typeof InfoIcon }> = {
  info: { label: 'Info', Icon: InfoIcon },
  hint: { label: 'Tipp', Icon: LightbulbIcon },
  warning: { label: 'Achtung', Icon: WarningIcon },
  error: { label: 'Fehler', Icon: ErrorIcon },
};

export interface CalloutProps {
  variant?: CalloutVariant;
  /** Überschrift; Standard ist der Name der Variante („Info“, „Tipp“, „Achtung“, „Fehler“). */
  title?: string;
  /**
   * „polite“ meldet neue Inhalte über eine Live-Region (role="status"),
   * „assertive“ sofort (role="alert"). Standard: statischer Hinweis (role="note").
   */
  live?: 'polite' | 'assertive';
  children: ReactNode;
  className?: string | undefined;
}

/** Hinweisbox – immer Icon + Text, nie nur Farbe. */
export function Callout({ variant = 'info', title, live, children, className }: CalloutProps) {
  const { label, Icon } = META[variant];
  const role = live === 'assertive' ? 'alert' : live === 'polite' ? 'status' : 'note';
  return (
    <div role={role} className={cx(styles.callout, styles[variant], className)}>
      <Icon className={styles.icon} size="var(--icon-size)" />
      <div className={styles.body}>
        <p className={styles.title}>
          {title ?? label}
          {title !== undefined && <span className="visually-hidden"> ({label})</span>}
        </p>
        <div className={styles.text}>{children}</div>
      </div>
    </div>
  );
}
