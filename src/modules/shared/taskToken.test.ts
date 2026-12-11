import { describe, expect, it } from 'vitest';
import { decodeTaskToken, encodeTaskToken } from './taskToken';

describe('Aufgaben-Link verpacken', () => {
  it('Hin und zurück, auch mit großen Seeds und ohne Sperre', () => {
    for (const p of [
      { t: 'ohm-strom', seed: 1, lock: true },
      { t: 'trafo-uebersetzung', seed: 999_999, lock: false },
      { t: 'r', seed: 0, lock: true },
    ]) {
      const text = encodeTaskToken(p);
      expect(text).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(decodeTaskToken(text)).toEqual(p);
    }
  });

  it('Inhalt ist nicht im Klartext lesbar', () => {
    const text = encodeTaskToken({ t: 'ohm-strom', seed: 42, lock: true });
    expect(atob(text.replace(/-/g, '+').replace(/_/g, '/'))).not.toContain('ohm');
  });

  it('jede Änderung macht den Link ungültig', () => {
    const text = encodeTaskToken({ t: 'ohm-strom', seed: 42, lock: true });
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    let accepted = 0;
    for (let i = 0; i < text.length; i++) {
      for (const c of alphabet) {
        if (c === text[i]) continue;
        const changed = text.slice(0, i) + c + text.slice(i + 1);
        const d = decodeTaskToken(changed);
        if (d && d.lock === false) accepted++;
      }
    }
    expect(accepted).toBe(0);
  });

  it('Müll ergibt null', () => {
    for (const bad of ['', 'abc', '!!!!', 'AAAAAAAAAAAAAAAA', '____________']) {
      expect(decodeTaskToken(bad)).toBeNull();
    }
  });
});
