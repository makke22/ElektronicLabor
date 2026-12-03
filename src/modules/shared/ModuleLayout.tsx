import type { ReactNode } from 'react';
import styles from './ModuleLayout.module.css';

export interface ModuleLayoutProps {
  /** Simulation (Schaltplan, Ergebnisse) */
  simulation: ReactNode;
  /** Regler und Werkzeuge rechts bzw. darunter */
  inspector: ReactNode;
  /** weitere Simulation (z. B. Diagramm): breit unter der Simulation, schmal erst nach dem Inspector */
  secondary?: ReactNode;
  /** zugänglicher Name des Inspector-Bereichs */
  inspectorLabel?: string;
  /** Inhalte unter beiden Spalten (Diagramme, Forscheraufträge) */
  children?: ReactNode;
}

/**
 * Zwei Spalten (Simulation + Zusatz | Inspector), einspaltig, sobald der Inhaltsbereich schmaler als 820 px ist
 * (iPad hochkant, schmale Fenster neben der Seitenleiste).
 */
export function ModuleLayout({
  simulation,
  secondary,
  inspector,
  inspectorLabel = 'Regler',
  children,
}: ModuleLayoutProps) {
  return (
    <div className={styles.layout}>
      <div className={styles.columns}>
        <div className={styles.simulation}>{simulation}</div>
        <aside className={styles.inspector} aria-label={inspectorLabel}>
          {inspector}
        </aside>
        {secondary !== undefined && <div className={styles.secondary}>{secondary}</div>}
      </div>
      {children !== undefined && <div className={styles.below}>{children}</div>}
    </div>
  );
}
