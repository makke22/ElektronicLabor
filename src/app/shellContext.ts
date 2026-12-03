import { createContext, useContext } from 'react';

export interface ShellContextValue {
  /** Sidebar ist eingeklappt (schmales Fenster oder Präsentationsmodus) */
  collapsed: boolean;
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  openSettings: () => void;
}

export const ShellContext = createContext<ShellContextValue>({
  collapsed: false,
  sidebarOpen: false,
  toggleSidebar: () => {},
  openSettings: () => {},
});

export const useShell = () => useContext(ShellContext);

export const SIDEBAR_ID = 'sidebar';
export const SIDEBAR_TOGGLE_ID = 'sidebar-toggle';
export const MAIN_ID = 'main';
