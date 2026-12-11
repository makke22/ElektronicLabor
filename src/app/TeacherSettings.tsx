import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Button } from '../ui/components/Button';
import { Toggle } from '../ui/components/Toggle';
import { useSettings } from '../store/settings';
import { hashTeacherCode, isTeacherUnlocked, TEACHER_HASH } from '../store/teacher';
import styles from './SettingsSheet.module.css';

/** nach so vielen falschen Eingaben kurz warten */
const MAX_TRIES = 5;
const PAUSE_MS = 30_000;

const DESCRIPTION =
  'Aufgaben als Link oder QR-Code an die Klasse geben und den Lösungsweg sperren. Der Präsentationsmodus liegt dann oben in der Werkzeugleiste.';

/**
 * Schalter „Lehrermodus“. Ist ein Lehrercode eingerichtet (GitHub-Secret LEHRERCODE), fragt das
 * erste Einschalten auf einem Gerät nach dem Code; danach merkt sich das Gerät die Freischaltung,
 * bis man sich abmeldet. So können Schülerinnen und Schüler die Lösungen nicht selbst freischalten.
 */
export function TeacherSettings({ hash = TEACHER_HASH }: { hash?: string }) {
  const id = useId();
  const teacher = useSettings((s) => s.teacher);
  const teacherKey = useSettings((s) => s.teacherKey);
  const setTeacher = useSettings((s) => s.setTeacher);
  const unlockTeacher = useSettings((s) => s.unlockTeacher);
  const lockTeacher = useSettings((s) => s.lockTeacher);
  const unlocked = isTeacherUnlocked(teacherKey, hash);
  const withCode = hash !== '';

  const [asking, setAsking] = useState(false);
  const [code, setCode] = useState('');
  /** Ansage (Live-Region); bei offenem Formular nur für Screenreader, sichtbar steht `error` am Feld */
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  const [pausedUntil, setPausedUntil] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const switchRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (asking) inputRef.current?.focus();
  }, [asking]);

  const fail = (text: string) => {
    setError(text);
    setMessage(text);
  };

  const close = () => {
    setAsking(false);
    setCode('');
    setError('');
    // Das Einstellungsfenster bleibt offen: Fokus zurück auf den Schalter, nicht ins Leere
    switchRef.current?.focus();
  };

  const toggle = (on: boolean) => {
    if (on && !unlocked) {
      setMessage('');
      setAsking(true);
      return;
    }
    setTeacher(on);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (code.trim() === '' || busy) return;
    const wait = Math.ceil((pausedUntil - Date.now()) / 1000);
    if (wait > 0) {
      // Sekunden im Text: jede Meldung unterscheidet sich und wird wieder angesagt
      fail(`Zu viele Versuche. Warte noch ${wait} Sekunden.`);
      return;
    }
    setBusy(true);
    const key = await hashTeacherCode(code);
    setBusy(false);
    if (key === hash) {
      unlockTeacher(key);
      setTries(0);
      close();
      setMessage('Lehrermodus ist auf diesem Gerät freigeschaltet.');
      return;
    }
    const next = tries + 1;
    setCode('');
    inputRef.current?.focus();
    if (next >= MAX_TRIES) {
      setPausedUntil(Date.now() + PAUSE_MS);
      setTries(0);
      fail(`Zu viele Versuche. Warte ${PAUSE_MS / 1000} Sekunden und versuch es dann noch einmal.`);
    } else {
      setTries(next);
      const left = MAX_TRIES - next;
      fail(`Der Code stimmt nicht. Du hast noch ${left} ${left === 1 ? 'Versuch' : 'Versuche'}.`);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Escape') return;
    // Escape bricht nur die Eingabe ab, nicht das ganze Einstellungsfenster
    e.preventDefault();
    e.stopPropagation();
    close();
    setMessage('');
  };

  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <div className={styles.row}>
      <Toggle
        ref={switchRef}
        label="Lehrermodus"
        description={
          withCode && !unlocked
            ? `${DESCRIPTION} Beim ersten Mal fragt ElektroLab nach dem Lehrercode.`
            : DESCRIPTION
        }
        checked={teacher && unlocked}
        onChange={toggle}
      />
      {asking && (
        <form
          className={styles.codeForm}
          onSubmit={(e) => void submit(e)}
          aria-labelledby={`${id}-code-label`}
        >
          <label htmlFor={`${id}-code`} className={styles.codeTitle}>
            Lehrercode eingeben
          </label>
          <p id={hintId} className={styles.note}>
            Den Code bekommst du von der Person, die ElektroLab betreut. Dein Gerät merkt sich die
            Freischaltung.
          </p>
          <input
            id={`${id}-code`}
            ref={inputRef}
            className={styles.codeInput}
            type="password"
            // bewusst kein Passwort-Manager: Klassen-PCs werden geteilt, der Browser soll den Code
            // nicht für die nächste Person anbieten. Einfügen funktioniert trotzdem.
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={onKeyDown}
            aria-invalid={error === '' ? undefined : true}
            aria-describedby={error === '' ? hintId : `${errorId} ${hintId}`}
          />
          {error !== '' && (
            <p id={errorId} className={styles.codeError}>
              {error}
            </p>
          )}
          <div className={styles.codeActions}>
            <Button type="submit" disabled={busy || code.trim() === ''}>
              {busy ? 'Prüfe …' : 'Freischalten'}
            </Button>
            <Button
              variant="plain"
              onClick={() => {
                close();
                setMessage('');
              }}
            >
              Abbrechen
            </Button>
          </div>
        </form>
      )}
      {/* immer im DOM, damit Screenreader die Meldung ansagen */}
      <p role="status" className={message === '' || asking ? 'visually-hidden' : styles.codeMessage}>
        {message}
      </p>
      {withCode && unlocked && (
        <div className={styles.logout}>
          <Button
            variant="plain"
            aria-describedby={`${id}-logout`}
            onClick={() => {
              lockTeacher();
              switchRef.current?.focus();
              setMessage(
                'Lehrermodus auf diesem Gerät abgemeldet. Beim nächsten Einschalten fragt ElektroLab wieder nach dem Code.',
              );
            }}
          >
            Lehrermodus auf diesem Gerät abmelden
          </Button>
          <p id={`${id}-logout`} className={styles.note}>
            Für fremde Geräte, zum Beispiel im Klassenzimmer.
          </p>
        </div>
      )}
    </div>
  );
}
