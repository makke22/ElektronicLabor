/** Einfache Union-Find-Struktur (Pfadkompression) für Zusammenhangsprüfungen im Schaltungsgraphen. */
export class UnionFind {
  private readonly parent: Int32Array;

  constructor(n: number) {
    this.parent = new Int32Array(n);
    for (let i = 0; i < n; i++) this.parent[i] = i;
  }

  find(i: number): number {
    let r = i;
    while (this.parent[r]! !== r) r = this.parent[r]!;
    // Pfadkompression
    let j = i;
    while (this.parent[j]! !== r) {
      const next = this.parent[j]!;
      this.parent[j] = r;
      j = next;
    }
    return r;
  }

  /** Verbindet i und j. Gibt false zurück, wenn beide schon verbunden waren. */
  union(i: number, j: number): boolean {
    const a = this.find(i);
    const b = this.find(j);
    if (a === b) return false;
    this.parent[b] = a;
    return true;
  }
}
