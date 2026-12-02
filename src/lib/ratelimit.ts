/** Token bucket per client key. Refills continuously; idle buckets are pruned. */
export class RateLimiter {
  private buckets = new Map<string, { tokens: number; updated: number }>();

  constructor(
    private capacity: number,
    private refillPerSec: number,
    private now: () => number = Date.now,
  ) {}

  /** Returns 0 when allowed, otherwise the seconds to wait before retrying. */
  take(key: string, cost = 1): number {
    const t = this.now();
    const b = this.buckets.get(key) ?? { tokens: this.capacity, updated: t };
    b.tokens = Math.min(this.capacity, b.tokens + ((t - b.updated) / 1000) * this.refillPerSec);
    b.updated = t;
    this.buckets.set(key, b);
    if (b.tokens >= cost) {
      b.tokens -= cost;
      this.prune(t);
      return 0;
    }
    return Math.ceil((cost - b.tokens) / this.refillPerSec);
  }

  private prune(t: number) {
    if (this.buckets.size < 10_000) return;
    const fullAfterMs = (this.capacity / this.refillPerSec) * 1000;
    for (const [k, b] of this.buckets) if (t - b.updated > fullAfterMs) this.buckets.delete(k);
  }
}
