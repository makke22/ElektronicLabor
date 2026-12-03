import { Suspense, useEffect, useMemo } from 'react';
import { SegmentedControl } from '../ui/components/SegmentedControl';
import { segmentId } from '../ui/components/segmentId';
import { MODULE_VIEWS, useModuleView, useModuleViewStore } from '../store/moduleView';
import { ModuleParamsContext, type ModuleParamsValue } from '../modules/shared/moduleParams';
import type { ModuleMeta } from './modules';
import { parseQuery, readQueryString, setQuery, useQuery } from './router';
import { Toolbar } from './Toolbar';
import { useDocumentTitle } from './useDocumentTitle';
import styles from './pages.module.css';

const PANEL_ID = 'module-panel';

/** Parameter ergänzen, ohne andere zu verlieren (liest den aktuellen Stand erst beim Aufruf). */
const mergeParams: ModuleParamsValue['setParams'] = (next) =>
  setQuery({ ...parseQuery(readQueryString()), ...next });

export function ModulePage({ module }: { module: ModuleMeta }) {
  const [view, setView] = useModuleView(module.id);
  const prefix = `view-${module.id}`;
  const { Component } = module;
  const query = useQuery();
  const params = useMemo<ModuleParamsValue>(() => ({ params: query, setParams: mergeParams }), [query]);
  useDocumentTitle(module.title);

  // Geteilter Aufgaben-Link (#/ohm?seed=…&t=…) öffnet direkt „Üben“
  useEffect(() => {
    const q = parseQuery(readQueryString());
    if (q.t !== undefined || q.seed !== undefined)
      useModuleViewStore.getState().setView(module.id, 'practice');
  }, [module.id]);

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
        <ModuleParamsContext.Provider value={params}>
          <Suspense fallback={<p className={styles.loading}>Modul wird geladen …</p>}>
            <Component view={view} />
          </Suspense>
        </ModuleParamsContext.Provider>
      </div>
    </>
  );
}
