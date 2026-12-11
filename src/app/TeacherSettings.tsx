import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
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
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  const [pausedUntil, setPausedUntil] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (asking) inputRef.current?.focus();
  }, [asking]);

  const toggle = (on: boolean) => {
    if (on && !unlocked) {
      setAsking(true);
      return;
    }
    setTeacher(on);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (code.trim() === '' || busy) return;
    if (Date.now() < pausedUntil) {
      setMessage('Zu viele Versuche. Warte 30 Sekunden und versuch es dann noch einmal.');
      return;
    }
    setBusy(true);
    const key = await hashTeacherCode(code);
    setBusy(false);
    if (key === hash) {
      unlockTeacher(key);
      setAsking(false);
      setCode('');
      setTries(0);
      setMessage('Lehrermodus ist auf diesem Gerät freigeschaltet.');
      return;
    }
    const next = tries + 1;
    setTries(next);
    setCode('');
    inputRef.current?.focus();
    if (next >= MAX_TRIES) {
      setPausedUntil(Date.now() + PAUSE_MS);
      setTries(0);
      setMessage('Zu viele Versuche. Warte 30 Sekunden und versuch es dann noch einmal.');
    } else {
      setMessage('Der Code stimmt nicht. Versuch es noch einmal.');
    }
  };

  return (
    <>
      <Toggle
        label="Lehrermodus"
        description={DESCRIPTION}
        checked={teacher && unlocked}
        onChange={toggle}
        className={styles.row}
      />
      {asking && (
        <form className={styles.codeForm} onSubmit={(e) => void submit(e)} aria-labelledby={`${id}-title`}>
          <p id={`${id}-title`} className={styles.codeTitle}>
            Lehrercode eingeben
          </p>
          <p className={styles.note}>
            Den Code bekommst du von der Person, die ElektroLab betreut. Dein Gerät merkt sich die
            Freischaltung.
          </p>
          <label htmlFor={`${id}-code`} className="visually-hidden">
            Lehrercode
          </label>
          <input
            id={`${id}-code`}
            ref={inputRef}
            className={styles.codeInput}
            type="password"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-describedby={`${id}-msg`}
          />
          <div className={styles.codeActions}>
            <Button type="submit" disabled={busy || code.trim() === ''}>
              {busy ? 'Prüfe …' : 'Freischalten'}
            </Button>
            <Button
              variant="plain"
              onClick={() => {
                setAsking(false);
                setCode('');
                setMessage('');
              }}
            >
              Abbrechen
            </Button>
          </div>
        </form>
      )}
      {/* immer im DOM, damit Screenreader die Meldung ansagen */}
      <p id={`${id}-msg`} role="status" className={message === '' ? 'visually-hidden' : styles.codeMessage}>
        {message}
      </p>
      {withCode && unlocked && (
        <div className={styles.row}>
          <Button
            variant="plain"
            onClick={() => {
              lockTeacher();
              setMessage(
                'Lehrermodus auf diesem Gerät abgemeldet. Beim nächsten Einschalten fragt es wieder nach dem Code.',
              );
            }}
          >
            Lehrermodus auf diesem Gerät abmelden
          </Button>
          <p className={styles.note}>Für fremde Geräte, zum Beispiel im Klassenzimmer.</p>
        </div>
      )}
    </>
  );
}
