import { useState } from 'react';
import { IconButton } from '../../ui/components/IconButton';
import { ShareIcon } from '../../ui/icons';
import type { PresetRegistry } from './presets';
import { discoverLink } from './shareLink';
import { ShareSheet } from './ShareSheet';
import styles from './ShareSheet.module.css';

export interface DiscoverShareProps {
  /** Register der Modulseite mit den aktuellen Reglerwerten */
  registry: PresetRegistry;
  /** Modulname für Text und QR-Beschreibung */
  moduleTitle: string;
}

/** Lehrermodus, Entdecken: Knopf in der Werkzeugleiste, teilt die aktuellen Reglerstellungen. */
export function DiscoverShare({ registry, moduleTitle }: DiscoverShareProps) {
  // Momentaufnahme beim Öffnen: solange das Fenster offen ist, lässt sich kein Regler bewegen
  const [snapshot, setSnapshot] = useState<Record<string, string> | null>(null);
  const count = snapshot ? Object.keys(snapshot).length : 0;
  return (
    <>
      <IconButton
        label="Versuch teilen"
        icon={<ShareIcon />}
        aria-haspopup="dialog"
        onClick={() => setSnapshot(Object.fromEntries(registry))}
      />
      <ShareSheet
        open={snapshot !== null}
        onClose={() => setSnapshot(null)}
        title="Versuch teilen"
        link={discoverLink(snapshot ?? {}, window.location)}
        qrLabel={`QR-Code zum Versuch ${moduleTitle}`}
      >
        <p className={styles.text}>
          {count > 0 ? (
            <>
              Die Klasse öffnet <strong>{moduleTitle}</strong> in „Entdecken“, mit denselben Reglerstellungen
              wie bei dir gerade.
            </>
          ) : (
            <>
              Die Klasse öffnet <strong>{moduleTitle}</strong> in „Entdecken“. Die Regler starten bei den
              Grundwerten.
            </>
          )}
        </p>
      </ShareSheet>
    </>
  );
}
