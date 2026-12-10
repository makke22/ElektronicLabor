import { useMemo } from 'react';
import { encode } from 'uqr';
import { cx } from '../cx';
import styles from './QrCode.module.css';

export interface QrCodeProps {
  /** Inhalt, meist ein Link */
  value: string;
  /** Beschreibung für Screenreader (role="img") */
  label: string;
  className?: string | undefined;
}

/**
 * QR-Code als SVG (Fehlerkorrektur M, Ruhezone 4 Module). Immer dunkel auf hell, damit ihn jede
 * Kamera-App liest; skaliert mit der Breite des Containers und bleibt auf dem Beamer scharf.
 */
export function QrCode({ value, label, className }: QrCodeProps) {
  const { size, path } = useMemo(() => {
    const qr = encode(value, { ecc: 'M', border: 4 });
    let d = '';
    qr.data.forEach((row, y) => {
      // nebeneinanderliegende dunkle Module zu einem Rechteck zusammenfassen (kürzerer Pfad)
      let x = 0;
      while (x < row.length) {
        if (!row[x]) {
          x++;
          continue;
        }
        const start = x;
        while (x < row.length && row[x]) x++;
        d += `M${start} ${y}h${x - start}v1h${start - x}z`;
      }
    });
    return { size: qr.size, path: d };
  }, [value]);

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={cx(styles.qr, className)}
    >
      <rect width={size} height={size} className={styles.bg} />
      <path d={path} className={styles.fg} />
    </svg>
  );
}
