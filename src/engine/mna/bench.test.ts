import { describe, expect, it } from 'vitest';
import { solveDC } from './solve';
import { G, R, V, circuit } from '../test-utils/builders';

describe('Benchmark', () => {
  it('DC einer 20-Knoten-Leiter: Median über 200 Läufe < 1 ms (CI-Grenze 5 ms)', () => {
    const comps = [V('U', 'n0', G, 12)];
    for (let k = 0; k < 19; k++) {
      comps.push(R(`Rs${k}`, `n${k}`, `n${k + 1}`, 100));
      comps.push(R(`Rp${k}`, `n${k + 1}`, G, 200));
    }
    const c = circuit(...comps);
    // 20 Knoten außer Masse
    expect(solveDC(c).nodeVoltages.size).toBe(21);
    for (let i = 0; i < 50; i++) solveDC(c); // Aufwärmen
    const times: number[] = [];
    for (let i = 0; i < 200; i++) {
      const t0 = performance.now();
      solveDC(c);
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    const median = times[100]!;
    console.info(`DC 20-Knoten-Leiter: Median ${(median * 1000).toFixed(1)} µs`);
    const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
    expect(median).toBeLessThan(env?.CI ? 5 : 1);
  });
});
