import { Suspense, useEffect, useMemo, useState } from 'react';
import { SegmentedControl } from '../ui/components/SegmentedControl';
import { segmentId } from '../ui/components/segmentId';
import { MODULE_VIEWS, useModuleView, useModuleViewStore } from '../store/moduleView';
import { ModuleParamsContext, type ModuleParamsValue } from '../modules/shared/moduleParams';
import { DiscoverShare } from '../modules/shared/DiscoverShare';
import { PresetContext, type PresetRegistry } from '../modules/shared/presets';
import { VIEW_DISCOVER, VIEW_PARAM } from '../modules/shared/shareLink';
import { useSettings } from '../store/settings';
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
  const teacher = useSettings((s) => s.teacher);
  // ein Register je Modul (wird über `key` in AppShell beim Modulwechsel neu angelegt)
  const [registry] = useState<PresetRegistry>(() => new Map());
  useDocumentTitle(module.title);

  // Geteilter Link öffnet direkt die passende Ansicht: Aufgabe (#/ohm?seed=…&t=…) → „Üben“,
  // Reglerstellung (#/ohm?ansicht=entdecken&…) → „Entdecken“
  useEffect(() => {
    const q = parseQuery(readQueryString());
    const { setView } = useModuleViewStore.getState();
    if (q[VIEW_PARAM] === VIEW_DISCOVER) setView(module.id, 'discover');
    else if (q.t !== undefined || q.seed !== undefined) setView(module.id, 'practice');
  }, [module.id]);

  return (
    <>
      <Toolbar
        title={module.title}
        actions={
          teacher && view === 'discover' ? (
            <DiscoverShare registry={registry} moduleTitle={module.title} />
          ) : undefined
        }
      >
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
          <PresetContext.Provider value={registry}>
            <Suspense fallback={<p className={styles.loading}>Modul wird geladen …</p>}>
              <Component view={view} />
            </Suspense>
          </PresetContext.Provider>
        </ModuleParamsContext.Provider>
      </div>
    </>
  );
}
