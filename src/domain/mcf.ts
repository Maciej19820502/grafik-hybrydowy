/**
 * Przepływ o minimalnym koszcie: successive shortest paths z Bellmanem-Fordem (SPFA).
 * Augmentuje dopóki najkrótsza ścieżka ma koszt ujemny, czyli wynikiem jest przepływ o minimalnym
 * koszcie spośród wszystkich wartości przepływu (koszt jest wypukły względem wartości przepływu).
 * Graf wejściowy jest acykliczny, więc nie ma ujemnych cykli. Działa deterministycznie.
 */
export class MinCostFlow {
  private to: number[] = [];
  private cap: number[] = [];
  private cost: number[] = [];
  private head: number[];
  private next: number[] = [];
  readonly original: number[] = [];

  constructor(public readonly n: number) {
    this.head = new Array(n).fill(-1);
  }

  /** Zwraca indeks krawędzi (do odczytu przepływu przez flowOn). */
  addEdge(u: number, v: number, cap: number, cost: number): number {
    if (cap <= 0) return -1;
    const id = this.to.length;
    this.push(u, v, cap, cost);
    this.push(v, u, 0, -cost);
    this.original[id] = cap;
    return id;
  }

  private push(u: number, v: number, c: number, w: number) {
    this.to.push(v);
    this.cap.push(c);
    this.cost.push(w);
    this.next.push(this.head[u]);
    this.head[u] = this.to.length - 1;
  }

  flowOn(edge: number): number {
    return edge < 0 ? 0 : this.original[edge] - this.cap[edge];
  }

  run(s: number, t: number): { flow: number; cost: number } {
    let flow = 0;
    let total = 0;
    const n = this.n;
    for (;;) {
      const dist = new Array(n).fill(Infinity);
      const inQ = new Array(n).fill(false);
      const prevE = new Array(n).fill(-1);
      dist[s] = 0;
      const q: number[] = [s];
      inQ[s] = true;
      let qi = 0;
      while (qi < q.length) {
        const u = q[qi++];
        inQ[u] = false;
        for (let e = this.head[u]; e !== -1; e = this.next[e]) {
          if (this.cap[e] <= 0) continue;
          const v = this.to[e];
          const nd = dist[u] + this.cost[e];
          if (nd < dist[v]) {
            dist[v] = nd;
            prevE[v] = e;
            if (!inQ[v]) {
              inQ[v] = true;
              q.push(v);
            }
          }
        }
      }
      if (dist[t] === Infinity || dist[t] >= 0) break;
      let aug = Infinity;
      for (let v = t; v !== s; v = this.to[prevE[v] ^ 1]) aug = Math.min(aug, this.cap[prevE[v]]);
      for (let v = t; v !== s; v = this.to[prevE[v] ^ 1]) {
        this.cap[prevE[v]] -= aug;
        this.cap[prevE[v] ^ 1] += aug;
      }
      flow += aug;
      total += aug * dist[t];
    }
    return { flow, cost: total };
  }
}
