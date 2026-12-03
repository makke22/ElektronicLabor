import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useAnnounce } from './useAnnounce';

describe('useAnnounce', () => {
  it('ändert den Text auch bei gleicher Meldung, damit sie erneut angesagt wird', () => {
    const { result } = renderHook(() => useAnnounce());
    act(() => result.current[1]('3 von 4 Werten richtig.'));
    const first = result.current[0];
    act(() => result.current[1]('3 von 4 Werten richtig.'));
    expect(result.current[0]).not.toBe(first);
    expect(result.current[0].trim()).toBe('3 von 4 Werten richtig.');
    act(() => result.current[1]('3 von 4 Werten richtig.'));
    expect(result.current[0]).toBe(first);
  });
});
