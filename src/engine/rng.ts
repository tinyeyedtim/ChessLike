/** Seeded random numbers. The state is one number, so it can be saved. */
export function nextRand(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

export class Rng {
  constructor(public s: number) {}
  f(): number {
    const [v, s] = nextRand(this.s);
    this.s = s;
    return v;
  }
  /** Whole number from 0 up to but not including n. */
  int(n: number): number {
    return Math.floor(this.f() * n);
  }
  pick<T>(a: readonly T[]): T {
    return a[this.int(a.length)]!;
  }
  chance(p: number): boolean {
    return this.f() < p;
  }
  /** Picks an index using weights. */
  weigh(w: readonly number[]): number {
    const total = w.reduce((a, b) => a + b, 0);
    let r = this.f() * total;
    for (let i = 0; i < w.length; i++) {
      r -= w[i]!;
      if (r < 0) return i;
    }
    return w.length - 1;
  }
  shuffle<T>(a: readonly T[]): T[] {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [r[i], r[j]] = [r[j]!, r[i]!];
    }
    return r;
  }
}
