import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { useSettings } from '../store/settings';
import { cx } from '../ui/cx';
import { findModule, MODULE_IDS } from './modules';
import { matchRoute, usePath } from './router';
import { GlossaryPage } from './GlossaryPage';
import { HomePage } from './HomePage';
import { ModulePage } from './ModulePage';
import { NotFoundPage } from './NotFoundPage';
import { SettingsSheet } from './SettingsSheet';
import { Sidebar } from './Sidebar';
import { MAIN_ID, ShellContext, SIDEBAR_TOGGLE_ID } from './shellContext';
import { useMediaQuery } from './useMediaQuery';
import styles from './AppShell.module.css';

const DevGallery = import.meta.env.DEV ? lazy(() => import('./dev/DevGallery')) : null;

export function AppShell() {
  const path = usePath();
  const route = matchRoute(path, MODULE_IDS, import.meta.env.DEV);
  const wide = useMediaQuery('(min-width: 900px)', true);
  const presentation = useSettings((s) => s.presentation);
  const collapsed = !wide || presentation;

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  const overlayOpen = collapsed && sidebarOpen;

  const closeSidebar = () => {
    // Synchron schließen: Erst danach ist <main> nicht mehr inert und der Umschalter fokussierbar.
    flushSync(() => setSidebarOpen(false));
    document.getElementById(SIDEBAR_TOGGLE_ID)?.focus();
  };

  // Seitenwechsel: Fokus auf den Inhalt (Screenreader hört die neue Seite).
  // Das Overlay schließt der angeklickte Sidebar-Link selbst.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [path]);

  const skipToContent = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    mainRef.current?.focus();
  };

  let page;
  if (route.name === 'home') page = <HomePage />;
  else if (route.name === 'glossary') page = <GlossaryPage />;
  else if (route.name === 'module') {
    const mod = findModule(route.id);
    page = mod ? <ModulePage key={mod.id} module={mod} /> : <NotFoundPage />;
  } else if (route.name === 'dev-ui' && DevGallery) {
    page = (
      <Suspense fallback={null}>
        <DevGallery />
      </Suspense>
    );
  } else page = <NotFoundPage />;

  return (
    <ShellContext.Provider
      value={{
        collapsed,
        sidebarOpen: overlayOpen,
        toggleSidebar: () => setSidebarOpen((o) => !o),
        openSettings: () => setSettingsOpen(true),
      }}
    >
      <a className="skip-link" href={`#${MAIN_ID}`} onClick={skipToContent} inert={overlayOpen}>
        Zum Inhalt springen
      </a>
      <div className={cx(styles.shell, collapsed && styles.collapsed)}>
        <Sidebar path={path} overlay={collapsed} open={overlayOpen} onClose={closeSidebar} />
        {overlayOpen && <div className={styles.scrim} aria-hidden="true" onClick={closeSidebar} />}
        <main id={MAIN_ID} ref={mainRef} tabIndex={-1} className={styles.main} inert={overlayOpen}>
          {page}
        </main>
      </div>
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </ShellContext.Provider>
  );
}
