import { Callout } from '../ui/components/Callout';
import { Card } from '../ui/components/Card';
import { MODULE_VIEWS, type ModuleView } from '../store/moduleView';
import styles from './ModulePlaceholder.module.css';

const PREVIEW: Record<ModuleView, string> = {
  discover: 'Hier veränderst du bald Werte und siehst sofort, was in der Schaltung passiert.',
  explain: 'Hier erfährst du bald Schritt für Schritt, warum die Schaltung so reagiert.',
  practice: 'Hier löst du bald Aufgaben und bekommst sofort eine Rückmeldung.',
};

/** Platzhalter für Module, die noch entstehen. */
export function ModulePlaceholder({ view }: { view: ModuleView }) {
  const label = MODULE_VIEWS.find((v) => v.value === view)?.label ?? '';
  return (
    <Card as="section" className={styles.card} aria-labelledby="placeholder-title">
      <p className={styles.eyebrow}>Ansicht: {label}</p>
      <h2 id="placeholder-title" className={styles.title}>
        Dieses Modul entsteht gerade.
      </h2>
      <p className={styles.text}>{PREVIEW[view]}</p>
      <Callout variant="info" title="Schon gewusst?">
        Oben kannst du zwischen Entdecken, Erklären und Üben wechseln. Die App merkt sich deine Wahl für jedes
        Modul, solange sie geöffnet ist.
      </Callout>
    </Card>
  );
}
