import type { ReactNode } from 'react';
import { IconButton } from '../ui/components/IconButton';
import { GearIcon, PresentationIcon, SidebarIcon } from '../ui/icons';
import { useSettings } from '../store/settings';
import { usePresentation } from './usePresentation';
import { cx } from '../ui/cx';
import { SIDEBAR_ID, SIDEBAR_TOGGLE_ID, useShell } from './shellContext';
import styles from './Toolbar.module.css';

export interface ToolbarProps {
  /** Seitentitel (wird als h1 ausgegeben) */
  title?: string;
  /** Mittelteil, z. B. der Ansicht-Umschalter */
  children?: ReactNode;
  /** zusätzliche Knöpfe rechts, z. B. „Versuch teilen“ im Lehrermodus */
  actions?: ReactNode;
}

/** Werkzeugleiste oben auf jeder Seite (Material mit Blur). */
export function Toolbar({ title, children, actions }: ToolbarProps) {
  const { collapsed, sidebarOpen, toggleSidebar, openSettings } = useShell();
  const teacher = useSettings((s) => s.teacher);
  const { presentation, toggle, fullscreenFailed } = usePresentation();
  return (
    <div className={cx(styles.toolbar, children !== undefined && styles.hasCenter)}>
      <div className={styles.leading}>
        {collapsed && (
          <IconButton
            id={SIDEBAR_TOGGLE_ID}
            label={sidebarOpen ? 'Seitenleiste schließen' : 'Seitenleiste öffnen'}
            aria-expanded={sidebarOpen}
            aria-controls={SIDEBAR_ID}
            icon={<SidebarIcon />}
            onClick={toggleSidebar}
          />
        )}
        {title && <h1 className={styles.title}>{title}</h1>}
      </div>
      {children !== undefined && <div className={styles.center}>{children}</div>}
      <div className={styles.trailing}>
        {actions}
        {teacher && (
          <>
            <IconButton
              label="Präsentationsmodus"
              aria-pressed={presentation}
              variant={presentation ? 'filled' : 'plain'}
              icon={<PresentationIcon />}
              onClick={() => toggle(!presentation)}
            />
            <span role="status" className="visually-hidden">
              {presentation && fullscreenFailed
                ? 'Große Schrift ist an. Vollbild klappt in diesem Browser nicht.'
                : ''}
            </span>
          </>
        )}
        <IconButton label="Einstellungen" icon={<GearIcon />} onClick={openSettings} aria-haspopup="dialog" />
      </div>
    </div>
  );
}
