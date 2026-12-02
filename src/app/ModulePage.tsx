import { Suspense } from 'react';
import { SegmentedControl } from '../ui/components/SegmentedControl';
import { segmentId } from '../ui/components/segmentId';
import { MODULE_VIEWS, useModuleView } from '../store/moduleView';
import type { ModuleMeta } from './modules';
import { Toolbar } from './Toolbar';
import { useDocumentTitle } from './useDocumentTitle';
import styles from './pages.module.css';

const PANEL_ID = 'module-panel';

export function ModulePage({ module }: { module: ModuleMeta }) {
  const [view, setView] = useModuleView(module.id);
  const prefix = `view-${module.id}`;
  const { Component } = module;
  useDocumentTitle(module.title);

  return (
    <>
      <Toolbar title={module.title}>
        <SegmentedControl
          label="Ansicht"
          variant="tabs"
          idPrefix={prefix}
          options={MODULE_VIEWS.map((v) => ({ ...v, controls: PANEL_ID }))}
          value={view}
          onChange={setView}
        />
      </Toolbar>
      <div
        id={PANEL_ID}
        role="tabpanel"
        aria-labelledby={segmentId(prefix, view)}
        tabIndex={0}
        className={styles.page}
      >
        <Suspense fallback={<p className={styles.loading}>Modul wird geladen …</p>}>
          <Component view={view} />
        </Suspense>
      </div>
    </>
  );
}
