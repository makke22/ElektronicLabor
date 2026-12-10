import { useId, useRef, useState } from 'react';
import { Button } from '../../ui/components/Button';
import { QrCode } from '../../ui/components/QrCode';
import { Sheet } from '../../ui/components/Sheet';
import { Toggle } from '../../ui/components/Toggle';
import { exerciseLink } from './shareLink';
import styles from './ShareSheet.module.css';

export interface ShareSheetProps {
  open: boolean;
  onClose: () => void;
  templateId: string;
  title: string;
  seed: number;
  /** Startwert der Sperre (z. B. aus dem geöffneten Link übernommen) */
  initialLock: boolean;
}

/** Lehrermodus: Aufgabe als Link und QR-Code an die Klasse geben, Lösungsweg optional sperren. */
export function ShareSheet({ open, onClose, templateId, title, seed, initialLock }: ShareSheetProps) {
  const id = useId();
  const [lock, setLock] = useState(initialLock);
  const [status, setStatus] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const link = exerciseLink({ t: templateId, seed, lockSolution: lock }, window.location);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Link kopiert.');
    } catch {
      // ohne Zwischenablage-Recht (z. B. altes Safari): Text markieren, dann selbst kopieren
      inputRef.current?.select();
      setStatus(
        'Kopieren klappt hier nicht. Der Link ist markiert: Kopier ihn mit Strg + C oder Befehl + C.',
      );
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Aufgabe teilen">
      <div className={styles.stack}>
        <p className={styles.text}>
          Die Klasse sieht genau diese Aufgabe mit denselben Werten: <strong>{title}</strong>, Aufgabe {seed}.
        </p>
        <Toggle
          label="Lösungsweg sperren"
          description="Die Schülerinnen und Schüler sehen den Lösungsweg erst, wenn alles richtig ist. Tipps bleiben erlaubt."
          checked={lock}
          onChange={(v) => {
            setLock(v);
            setStatus('');
          }}
        />
        <div className={styles.linkRow}>
          <label htmlFor={`${id}-link`} className={styles.label}>
            Link
          </label>
          <input
            id={`${id}-link`}
            ref={inputRef}
            className={styles.input}
            value={link}
            readOnly
            onFocus={(e) => e.currentTarget.select()}
          />
          <Button onClick={() => void copy()}>Link kopieren</Button>
        </div>
        <p role="status" className={styles.status}>
          {status}
        </p>
        <figure className={styles.figure}>
          <QrCode
            value={link}
            label={`QR-Code zur Aufgabe ${title}, Aufgabe ${seed}`}
            className={styles.qr}
          />
          <figcaption className={styles.caption}>
            Mit der Kamera des Tablets oder Handys scannen. Im Präsentationsmodus wird der Code größer.
          </figcaption>
        </figure>
      </div>
    </Sheet>
  );
}
