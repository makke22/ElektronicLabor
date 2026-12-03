import { create } from 'zustand';

/** Die drei Ansichten jedes Moduls */
export type ModuleView = 'discover' | 'explain' | 'practice';

export const MODULE_VIEWS: ReadonlyArray<{ value: ModuleView; label: string }> = [
  { value: 'discover', label: 'Entdecken' },
  { value: 'explain', label: 'Erklären' },
  { value: 'practice', label: 'Üben' },
];

interface ModuleViewState {
  views: Readonly<Record<string, ModuleView>>;
  setView: (moduleId: string, view: ModuleView) => void;
}

/** Gewählte Ansicht je Modul (nur für die laufende Sitzung, nicht gespeichert). */
export const useModuleViewStore = create<ModuleViewState>()((set) => ({
  views: {},
  setView: (moduleId, view) => set((s) => ({ views: { ...s.views, [moduleId]: view } })),
}));

/** Aktuelle Ansicht eines Moduls; Standard „Entdecken“. */
export function useModuleView(moduleId: string): [ModuleView, (view: ModuleView) => void] {
  const view = useModuleViewStore((s) => s.views[moduleId] ?? 'discover');
  const setView = useModuleViewStore((s) => s.setView);
  return [view, (v) => setView(moduleId, v)];
}
