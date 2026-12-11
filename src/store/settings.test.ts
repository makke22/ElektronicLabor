import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, safeLocalStorage, useSettings } from './settings';

afterEach(() => {
  useSettings.setState(DEFAULT_SETTINGS);
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('Einstellungen', () => {
  it('speichert nur die Einstellungen im localStorage', () => {
    useSettings.getState().setAppearance('dark');
    useSettings.getState().setSaver(true);
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw ?? '{}') as { state: Record<string, unknown> };
    expect(parsed.state).toEqual({
      appearance: 'dark',
      saver: true,
      presentation: false,
      reduceMotion: false,
      teacher: false,
      teacherKey: '',
    });
  });

  it('stürzt nicht ab, wenn localStorage gesperrt ist', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(() => safeLocalStorage.setItem('x', '1')).not.toThrow();
    expect(safeLocalStorage.getItem('x')).toBeNull();
    expect(() => useSettings.getState().setPresentation(true)).not.toThrow();
    expect(useSettings.getState().presentation).toBe(true);
  });

  it('verwirft ungültige gespeicherte Werte', async () => {
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { appearance: 'pink', saver: 'ja', reduceMotion: true }, version: 1 }),
    );
    await useSettings.persist.rehydrate();
    const s = useSettings.getState();
    expect(s.appearance).toBe('system');
    expect(s.saver).toBe(false);
    expect(s.reduceMotion).toBe(true);
  });
});
