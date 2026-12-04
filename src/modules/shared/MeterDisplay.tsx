import type { MeterReading } from '../../engine';
import { cx } from '../../ui/cx';
import { meterSpoken } from './meterSpoken';
import styles from './MeterDisplay.module.css';

export interface MeterDisplayProps {
  /** z. B. „Amperemeter“ */
  title: string;
  /** Anzeige der Engine; ohne Messgerät `null` */
  reading: MeterReading | null;
  /** Bereich als Text, z. B. „20 mA“ */
  range?: string | undefined;
  /** Text, wenn kein Messgerät eingesetzt ist */
  idle?: string;
  /** gesprochener Text ohne Anzeige (Standard: „nicht eingesetzt“) */
  idleSpoken?: string;
  /** Zusatz für Screenreader, z. B. „die Sicherung ist durchgebrannt“ */
  status?: string | undefined;
  className?: string | undefined;
}

/**
 * Anzeige eines 3½-stelligen Multimeters. Wie auf echten Geräten mit Dezimalpunkt (die App
 * erklärt das einmal). Für Screenreader steht der Wert in `aria-label` mit Dezimalkomma.
 */
export function MeterDisplay({
  title,
  reading,
  range,
  idle = '– – –',
  idleSpoken = 'nicht eingesetzt',
  status,
  className,
}: MeterDisplayProps) {
  const text = reading ? reading.display : idle;
  const spoken = `${title}: ${reading ? meterSpoken(reading) : idleSpoken}${status ? `, ${status}` : ''}`;
  return (
    <div className={cx(styles.meter, className)} role="img" aria-label={spoken}>
      <div className={styles.head}>
        <span className={styles.title}>{title}</span>
        {range && <span className={styles.range}>Bereich {range}</span>}
      </div>
      <div className={cx(styles.lcd, !reading && styles.idle)}>
        <span className={styles.digits}>{text}</span>
        <span className={styles.unit}>{reading?.unit ?? ''}</span>
      </div>
    </div>
  );
}
