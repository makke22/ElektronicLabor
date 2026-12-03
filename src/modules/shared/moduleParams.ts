import { createContext, useContext } from 'react';

/** Query-Parameter der Modul-Route (z. B. `seed` und `t` für Übungen) */
export type ModuleParams = Readonly<Record<string, string>>;

export interface ModuleParamsValue {
  params: ModuleParams;
  /** ergänzt bzw. überschreibt Parameter; `undefined` entfernt einen Parameter */
  setParams: (params: Readonly<Record<string, string | undefined>>) => void;
}

const NONE: ModuleParamsValue = { params: {}, setParams: () => {} };

/** Die App-Shell verbindet den Kontext mit der URL; ohne Provider (Tests) gibt es keine Parameter. */
export const ModuleParamsContext = createContext<ModuleParamsValue | null>(null);

export function useModuleParams(): ModuleParamsValue {
  return useContext(ModuleParamsContext) ?? NONE;
}
