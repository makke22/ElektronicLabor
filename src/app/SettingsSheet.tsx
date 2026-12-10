import { Sheet } from '../ui/components/Sheet';
import { SegmentedControl, type SegmentOption } from '../ui/components/SegmentedControl';
import { Toggle } from '../ui/components/Toggle';
import { MoonIcon, SunIcon } from '../ui/icons';
import { useSettings, type Appearance } from '../store/settings';
import { usePresentation } from './usePresentation';
import styles from './SettingsSheet.module.css';

const APPEARANCE_OPTIONS: ReadonlyArray<SegmentOption<Appearance>> = [
  { value: 'system', label: 'Automatisch' },
  { value: 'light', label: 'Hell', icon: <SunIcon size="var(--icon-size-small)" /> },
  { value: 'dark', label: 'Dunkel', icon: <MoonIcon size="var(--icon-size-small)" /> },
];

export interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsSheet({ open, onClose }: SettingsSheetProps) {
  const s = useSettings();
  const { toggle: togglePresentation, fullscreenFailed } = usePresentation();

  return (
    <Sheet open={open} onClose={onClose} title="Einstellungen">
      <div className={styles.stack}>
        <section aria-labelledby="settings-appearance" className={styles.section}>
          <h3 id="settings-appearance" className={styles.sectionTitle}>
            Erscheinungsbild
          </h3>
          <div className={styles.group}>
            <SegmentedControl
              label="Erscheinungsbild"
              options={APPEARANCE_OPTIONS}
              value={s.appearance}
              onChange={s.setAppearance}
              className={styles.segmented}
            />
            <p className={styles.note}>„Automatisch“ folgt der Einstellung deines Geräts.</p>
          </div>
        </section>

        <section aria-labelledby="settings-display" className={styles.section}>
          <h3 id="settings-display" className={styles.sectionTitle}>
            Darstellung
          </h3>
          <div className={styles.group}>
            <Toggle
              label="Präsentationsmodus"
              description={
                fullscreenFailed
                  ? 'Große Schrift ist an. Vollbild klappt in diesem Browser leider nicht.'
                  : 'Große Schrift und Vollbild für den Beamer.'
              }
              checked={s.presentation}
              onChange={togglePresentation}
              className={styles.row}
            />
            <Toggle
              label="Lehrermodus"
              description="Aufgaben als Link oder QR-Code an die Klasse geben und den Lösungsweg sperren. Der Präsentationsmodus liegt dann oben in der Werkzeugleiste."
              checked={s.teacher}
              onChange={s.setTeacher}
              className={styles.row}
            />
            <Toggle
              label="Sparmodus"
              description="Schaltet Unschärfe-Effekte aus. Hilft auf älteren Computern."
              checked={s.saver}
              onChange={s.setSaver}
              className={styles.row}
            />
            <Toggle
              label="Bewegung reduzieren"
              description="Ersetzt Animationen. Gilt zusätzlich zur Einstellung deines Geräts."
              checked={s.reduceMotion}
              onChange={s.setReduceMotion}
              className={styles.row}
            />
          </div>
        </section>

        <p className={styles.footer}>
          ElektroLab ist ein Lernprojekt für das BBZ Bruneck. Alles läuft auf deinem Gerät – es werden keine
          Daten gesendet.
        </p>
      </div>
    </Sheet>
  );
}
