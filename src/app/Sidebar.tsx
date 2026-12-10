import { useEffect, useRef, type ComponentType, type KeyboardEvent } from 'react';
import { cx } from '../ui/cx';
import { IconButton } from '../ui/components/IconButton';
import { BookIcon, CloseIcon, HomeIcon, type IconProps } from '../ui/icons';
import { modulesByGroup } from './modules';
import { href } from './router';
import { SIDEBAR_ID } from './shellContext';
import styles from './Sidebar.module.css';

export interface SidebarProps {
  path: string;
  /** Overlay-Modus (schmal oder Präsentation) */
  overlay: boolean;
  open: boolean;
  onClose: () => void;
}

const groups = modulesByGroup();

export function Sidebar({ path, overlay, open, onClose }: SidebarProps) {
  const ref = useRef<HTMLElement>(null);
  const hidden = overlay && !open;

  // Overlay geöffnet: Fokus auf die aktuelle Seite, sonst den ersten Eintrag
  useEffect(() => {
    if (!overlay || !open) return;
    const nav = ref.current;
    (
      nav?.querySelector<HTMLElement>('a[aria-current="page"]') ?? nav?.querySelector<HTMLElement>('a')
    )?.focus();
  }, [overlay, open]);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (overlay && open && e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const link = (to: string, label: string, Icon: ComponentType<IconProps>) => {
    const current = path === to;
    return (
      <li key={to}>
        <a
          href={href(to)}
          className={cx(styles.item, current && styles.current)}
          aria-current={current ? 'page' : undefined}
          onClick={overlay ? onClose : undefined}
        >
          <span className={styles.icon}>
            <Icon size="var(--icon-size)" />
          </span>
          <span className={styles.label}>{label}</span>
        </a>
      </li>
    );
  };

  return (
    <nav
      ref={ref}
      id={SIDEBAR_ID}
      aria-label="Module"
      className={cx(styles.sidebar, overlay && styles.overlay, open && styles.open)}
      inert={hidden}
      onKeyDown={onKeyDown}
    >
      <div className={styles.header}>
        <span className={styles.brand}>ElektroLab</span>
        {overlay && <IconButton label="Seitenleiste schließen" icon={<CloseIcon />} onClick={onClose} />}
      </div>
      <div className={styles.scroll}>
        <ul className={styles.list}>
          {link('/', 'Übersicht', HomeIcon)}
          {link('/glossar', 'Glossar DE/IT', BookIcon)}
        </ul>
        {groups.map(({ group, modules }) => {
          const headingId = `sidebar-group-${group.replace(/\W+/g, '-')}`;
          return (
            // Kein <section>: sonst doppelte Landmarks „Grundlagen“ usw. (Sidebar und Startseite)
            <div key={group} className={styles.group}>
              <h2 id={headingId} className={styles.groupTitle}>
                {group}
              </h2>
              <ul aria-labelledby={headingId} className={styles.list}>
                {modules.map((m) => link(`/${m.id}`, m.title, m.Icon))}
              </ul>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
