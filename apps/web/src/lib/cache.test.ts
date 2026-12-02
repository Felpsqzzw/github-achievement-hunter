import { describe, expect, it, vi } from "vitest";
import { TtlCache } from "./cache";

describe("TtlCache", () => {
  it("returns the cached value until it expires", async () => {
    let now = 0;
    const cache = new TtlCache<number>(1000, 10, () => now);
    const load = vi.fn(async () => 42);

    await expect(cache.getOrLoad("a", load)).resolves.toBe(42);
    now = 999;
    await expect(cache.getOrLoad("a", load)).resolves.toBe(42);
    expect(load).toHaveBeenCalledTimes(1);

    now = 1000;
    await cache.getOrLoad("a", load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shares one in-flight load between concurrent callers", async () => {
    const cache = new TtlCache<string>(1000);
    let resolve: (value: string) => void = () => undefined;
    const load = vi.fn(
      () =>
        new Promise<string>((r) => {
          resolve = r;
        }),
    );

    const first = cache.getOrLoad("k", load);
    const second = cache.getOrLoad("k", load);
    resolve("done");
    await expect(Promise.all([first, second])).resolves.toEqual(["done", "done"]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("does not cache failures", async () => {
    const cache = new TtlCache<number>(1000);
    await expect(cache.getOrLoad("x", async () => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    await expect(cache.getOrLoad("x", async () => 7)).resolves.toBe(7);
  });

  it("evicts the oldest entries beyond the limit", async () => {
    const cache = new TtlCache<number>(1000, 2);
    await cache.getOrLoad("a", async () => 1);
    await cache.getOrLoad("b", async () => 2);
    await cache.getOrLoad("c", async () => 3);
    expect(cache.size).toBe(2);
    const reload = vi.fn(async () => 10);
    await expect(cache.getOrLoad("a", reload)).resolves.toBe(10);
    expect(reload).toHaveBeenCalledOnce();
  });
});
