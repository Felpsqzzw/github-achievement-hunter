interface Entry<T> {
  value: Promise<T>;
  expiresAt: number;
}

/**
 * Small in-process TTL cache that also de-duplicates concurrent loads.
 * It keeps the app inside GitHub's rate limits on a single instance; a shared
 * cache (Redis) replaces it when the app runs on more than one instance.
 */
export class TtlCache<T> {
  private readonly entries = new Map<string, Entry<T>>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries = 500,
    private readonly now: () => number = Date.now,
  ) {}

  getOrLoad(key: string, load: () => Promise<T>): Promise<T> {
    const current = this.entries.get(key);
    if (current && current.expiresAt > this.now()) return current.value;

    const value = load();
    this.entries.set(key, { value, expiresAt: this.now() + this.ttlMs });
    // Failed loads must not be cached.
    value.catch(() => {
      if (this.entries.get(key)?.value === value) this.entries.delete(key);
    });
    this.evict();
    return value;
  }

  get size(): number {
    return this.entries.size;
  }

  private evict(): void {
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) return;
      this.entries.delete(oldest);
    }
  }
}
