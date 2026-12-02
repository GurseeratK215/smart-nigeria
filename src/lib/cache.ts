/** Small LRU cache with per-entry TTL. Map iteration order gives LRU for free. */
export class TtlLru<V> {
  private map = new Map<string, { value: V; expires: number }>();

  constructor(private capacity: number, private ttlMs: number, private now: () => number = Date.now) {}

  get(key: string): V | undefined {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    if (hit.expires <= this.now()) {
      this.map.delete(key);
      return undefined;
    }
    this.map.delete(key);
    this.map.set(key, hit);
    return hit.value;
  }

  set(key: string, value: V): void {
    this.map.delete(key);
    this.map.set(key, { value, expires: this.now() + this.ttlMs });
    while (this.map.size > this.capacity) {
      const oldest = this.map.keys().next().value as string;
      this.map.delete(oldest);
    }
  }

  get size() {
    return this.map.size;
  }
}

/** Coalesces concurrent calls with the same key into one in-flight promise. */
export class SingleFlight<V> {
  private inflight = new Map<string, Promise<V>>();

  do(key: string, fn: () => Promise<V>): Promise<V> {
    const existing = this.inflight.get(key);
    if (existing) return existing;
    const p = fn().finally(() => this.inflight.delete(key));
    this.inflight.set(key, p);
    return p;
  }

  has(key: string) {
    return this.inflight.has(key);
  }
}
