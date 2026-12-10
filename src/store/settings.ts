import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

export type Appearance = 'system' | 'light' | 'dark';

export interface SettingsState {
  appearance: Appearance;
  /** Sparmodus: keine Blur-Materialien (schwache Hardware, iMac 2015, Chromebook) */
  saver: boolean;
  /** Präsentationsmodus: Schrift × 1,5, Sidebar eingeklappt, Vollbild */
  presentation: boolean;
  /** Bewegung reduzieren – zusätzlich zur Systemeinstellung */
  reduceMotion: boolean;
  /** Lehrermodus: Aufgaben teilen (Link + QR-Code), Lösungen sperren, Präsentation in der Werkzeugleiste */
  teacher: boolean;
  setAppearance: (appearance: Appearance) => void;
  setSaver: (saver: boolean) => void;
  setPresentation: (presentation: boolean) => void;
  setReduceMotion: (reduceMotion: boolean) => void;
  setTeacher: (teacher: boolean) => void;
}

export const SETTINGS_STORAGE_KEY = 'elektrolab-settings';

/** localStorage-Zugriff, der in privaten Fenstern oder bei gesperrtem Speicher nicht abstürzt. */
export const safeLocalStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      /* Speicher voll oder gesperrt: Einstellungen gelten nur für diese Sitzung */
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      /* ignorieren */
    }
  },
};

export const DEFAULT_SETTINGS = {
  appearance: 'system',
  saver: false,
  presentation: false,
  reduceMotion: false,
  teacher: false,
} as const satisfies Partial<SettingsState>;

const isAppearance = (v: unknown): v is Appearance => v === 'system' || v === 'light' || v === 'dark';

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setAppearance: (appearance) => set({ appearance }),
      setSaver: (saver) => set({ saver }),
      setPresentation: (presentation) => set({ presentation }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      setTeacher: (teacher) => set({ teacher }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: ({ appearance, saver, presentation, reduceMotion, teacher }) => ({
        appearance,
        saver,
        presentation,
        reduceMotion,
        teacher,
      }),
      // Beschädigte oder fremde Werte verwerfen
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Record<string, unknown>;
        return {
          ...current,
          appearance: isAppearance(p.appearance) ? p.appearance : current.appearance,
          saver: typeof p.saver === 'boolean' ? p.saver : current.saver,
          presentation: typeof p.presentation === 'boolean' ? p.presentation : current.presentation,
          reduceMotion: typeof p.reduceMotion === 'boolean' ? p.reduceMotion : current.reduceMotion,
          teacher: typeof p.teacher === 'boolean' ? p.teacher : current.teacher,
        };
      },
    },
  ),
);
