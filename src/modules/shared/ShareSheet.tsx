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

/**
 * Lehrermodus: Aufgabe als Link und QR-Code an die Klasse geben, Lösungsweg optional sperren.
 * Der QR-Code steht oben, damit er am Beamer ohne Scrollen ganz sichtbar ist.
 */
export function ShareSheet({ open, onClose, templateId, title, seed, initialLock }: ShareSheetProps) {
  const id = useId();
  const [lock, setLock] = useState(initialLock);
  const [status, setStatus] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const link = exerciseLink({ t: templateId, seed, lockSolution: lock }, window.location);

  // erst leeren, dann neu setzen: so wird auch ein zweites „Link kopiert.“ angesagt
  const announce = (text: string) => {
    setStatus('');
    window.setTimeout(() => setStatus(text), 100);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      announce('Link kopiert.');
    } catch {
      // ohne Zwischenablage-Recht (z. B. altes Safari): Text markieren, dann selbst kopieren
      inputRef.current?.select();
      announce('Kopieren klappt hier nicht. Der Link ist markiert: Kopier ihn mit Strg + C oder Befehl + C.');
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Aufgabe teilen">
      <div className={styles.stack}>
        <figure className={styles.figure}>
          <QrCode
            value={link}
            label={`QR-Code zur Aufgabe ${title}, Aufgabe ${seed}`}
            className={styles.qr}
          />
          <figcaption className={styles.caption}>Mit der Kamera des Tablets oder Handys scannen.</figcaption>
        </figure>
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
        {/* Region bleibt immer im DOM (leer nur unsichtbar), sonst sagen Screenreader die Meldung nicht an */}
        <p role="status" className={status === '' ? 'visually-hidden' : styles.status}>
          {status}
        </p>
      </div>
    </Sheet>
  );
}
