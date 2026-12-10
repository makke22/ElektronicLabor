import { useId, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../ui/components/Button';
import { QrCode } from '../../ui/components/QrCode';
import { Sheet } from '../../ui/components/Sheet';
import { Toggle } from '../../ui/components/Toggle';
import { exerciseLink } from './shareLink';
import styles from './ShareSheet.module.css';

export interface ShareSheetProps {
  open: boolean;
  onClose: () => void;
  /** Titel des Fensters, z. B. „Aufgabe teilen“ */
  title: string;
  link: string;
  /** Beschreibung des QR-Codes für Screenreader */
  qrLabel: string;
  /** Text und Schalter zwischen QR-Code und Link */
  children?: ReactNode;
}

/**
 * Lehrermodus: Link und QR-Code an die Klasse geben.
 * Der QR-Code steht oben, damit er am Beamer ohne Scrollen ganz sichtbar ist.
 */
export function ShareSheet({ open, onClose, title, link, qrLabel, children }: ShareSheetProps) {
  const id = useId();
  // Meldung gehört zu einem Link: ändert sich der Link (z. B. Sperre umgeschaltet), gilt sie nicht mehr
  const [message, setMessage] = useState({ link: '', text: '' });
  const status = message.link === link ? message.text : '';
  const inputRef = useRef<HTMLInputElement>(null);

  // erst leeren, dann neu setzen: so wird auch ein zweites „Link kopiert.“ angesagt
  const announce = (text: string) => {
    setMessage({ link: '', text: '' });
    window.setTimeout(() => setMessage({ link, text }), 100);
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
    <Sheet open={open} onClose={onClose} title={title}>
      <div className={styles.stack}>
        <figure className={styles.figure}>
          <QrCode value={link} label={qrLabel} className={styles.qr} />
          <figcaption className={styles.caption}>Mit der Kamera des Tablets oder Handys scannen.</figcaption>
        </figure>
        {children}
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

export interface ExerciseShareSheetProps {
  open: boolean;
  onClose: () => void;
  templateId: string;
  title: string;
  seed: number;
  /** Startwert der Sperre (z. B. aus dem geöffneten Link übernommen) */
  initialLock: boolean;
}

/** Üben: Aufgabe mit Seed teilen, Lösungsweg optional sperren. */
export function ExerciseShareSheet({
  open,
  onClose,
  templateId,
  title,
  seed,
  initialLock,
}: ExerciseShareSheetProps) {
  const [lock, setLock] = useState(initialLock);
  const link = exerciseLink({ t: templateId, seed, lockSolution: lock }, window.location);
  return (
    <ShareSheet
      open={open}
      onClose={onClose}
      title="Aufgabe teilen"
      link={link}
      qrLabel={`QR-Code zur Aufgabe ${title}, Aufgabe ${seed}`}
    >
      <p className={styles.text}>
        Die Klasse sieht genau diese Aufgabe mit denselben Werten: <strong>{title}</strong>, Aufgabe {seed}.
      </p>
      <Toggle
        label="Lösungsweg sperren"
        description="Die Schülerinnen und Schüler sehen den Lösungsweg erst, wenn alles richtig ist. Tipps bleiben erlaubt."
        checked={lock}
        onChange={setLock}
      />
    </ShareSheet>
  );
}
