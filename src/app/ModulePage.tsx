import { Suspense, useEffect, useMemo, useState } from 'react';
import { Callout } from '../ui/components/Callout';
import { SegmentedControl } from '../ui/components/SegmentedControl';
import { segmentId } from '../ui/components/segmentId';
import { MODULE_VIEWS, useModuleView, useModuleViewStore, type ModuleView } from '../store/moduleView';
import { ModuleParamsContext, type ModuleParamsValue } from '../modules/shared/moduleParams';
import { DiscoverShare } from '../modules/shared/DiscoverShare';
import { PresetContext, type PresetRegistry, type PresetSource } from '../modules/shared/presets';
import { TASK_PARAM, VIEW_DISCOVER, VIEW_PARAM } from '../modules/shared/shareLink';
import { useTeacherMode } from '../store/teacher';
import type { ModuleMeta } from './modules';
import { parseQuery, readQueryString, setQuery, useQuery, type QueryParams } from './router';
import { Toolbar } from './Toolbar';
import { useDocumentTitle } from './useDocumentTitle';
import styles from './pages.module.css';

const PANEL_ID = 'module-panel';

/** Parameter ergänzen, ohne andere zu verlieren (liest den aktuellen Stand erst beim Aufruf). */
const mergeParams: ModuleParamsValue['setParams'] = (next) =>
  setQuery({ ...parseQuery(readQueryString()), ...next });

interface Incoming {
  /** Reglerwerte aus dem zuletzt geöffneten „Versuch teilen“-Link */
  values: QueryParams;
  /** zählt geöffnete Links: neuer Link (auch im selben Tab) → Modul neu einhängen */
  count: number;
  /** Query, aus der die Werte stammen (damit dieselbe Adresse nur einmal übernommen wird) */
  from: QueryParams | null;
}

const NO_INCOMING: Incoming = { values: {}, count: 0, from: null };

export function ModulePage({ module }: { module: ModuleMeta }) {
  const [storedView, setView] = useModuleView(module.id);
  const prefix = `view-${module.id}`;
  const { Component } = module;
  const query = useQuery();
  const params = useMemo<ModuleParamsValue>(() => ({ params: query, setParams: mergeParams }), [query]);
  const teacher = useTeacherMode();
  // ein Register je Modul (wird über `key` in AppShell beim Modulwechsel neu angelegt)
  const [registry] = useState<PresetRegistry>(() => new Map());
  useDocumentTitle(module.title);

  // „Versuch teilen“-Link (#/ohm?ansicht=entdecken&u=9&r=470): Werte übernehmen (schon beim Rendern,
  // damit die Regler gleich richtig starten), Entdecken zeigen, dann die Adresse aufräumen.
  // So hängt Üben später kein t/seed an den Link, und nach dem Verlassen gelten wieder die eigenen Werte.
  const linkOpensDiscover = query[VIEW_PARAM] === VIEW_DISCOVER;
  const [incoming, setIncoming] = useState<Incoming>(NO_INCOMING);
  if (linkOpensDiscover && incoming.from !== query) {
    const values = Object.fromEntries(Object.entries(query).filter(([k]) => k !== VIEW_PARAM));
    setIncoming({ values, count: incoming.count + 1, from: query });
  }
  const view: ModuleView = linkOpensDiscover ? 'discover' : storedView;
  const presets = useMemo<PresetSource>(
    () => ({ registry, initial: incoming.values }),
    [registry, incoming.values],
  );

  useEffect(() => {
    if (!linkOpensDiscover) return;
    useModuleViewStore.getState().setView(module.id, 'discover');
    setQuery({});
  }, [linkOpensDiscover, module.id]);

  // Aufgaben-Link (#/ohm?seed=…&t=… oder verpackt #/ohm?a=…) öffnet direkt „Üben“
  useEffect(() => {
    const q = parseQuery(readQueryString());
    if (
      q[VIEW_PARAM] === undefined &&
      (q.t !== undefined || q.seed !== undefined || q[TASK_PARAM] !== undefined)
    )
      useModuleViewStore.getState().setView(module.id, 'practice');
  }, [module.id]);

  const changeView = (next: ModuleView) => {
    // Link-Werte gelten nur bis zum Verlassen von „Entdecken“
    if (next !== 'discover' && incoming.count > 0) setIncoming((i) => ({ ...i, values: {} }));
    setView(next);
  };
  const fromLink = view === 'discover' && Object.keys(incoming.values).length > 0;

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
          onChange={changeView}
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
          <PresetContext.Provider value={presets}>
            {fromLink && (
              <Callout title="Von deiner Lehrkraft eingestellt">
                Die Regler stehen so, wie deine Lehrkraft sie geteilt hat. Du kannst sie frei verändern.
              </Callout>
            )}
            <Suspense fallback={<p className={styles.loading}>Modul wird geladen …</p>}>
              <Component key={incoming.count} view={view} />
            </Suspense>
          </PresetContext.Provider>
        </ModuleParamsContext.Provider>
      </div>
    </>
  );
}
