import { describe, expect, it } from "vitest";
import { SingleFlight, TtlLru } from "@/lib/cache";
import { RateLimiter } from "@/lib/ratelimit";

describe("TtlLru", () => {
  it("evicts least recently used and expires entries", () => {
    let now = 0;
    const c = new TtlLru<number>(2, 100, () => now);
    c.set("a", 1);
    c.set("b", 2);
    c.get("a");
    c.set("c", 3);
    expect(c.get("b")).toBeUndefined();
    expect(c.get("a")).toBe(1);
    now = 150;
    expect(c.get("a")).toBeUndefined();
  });
});

describe("SingleFlight", () => {
  it("shares one call between concurrent callers", async () => {
    const sf = new SingleFlight<number>();
    let calls = 0;
    const fn = async () => {
      calls++;
      await new Promise((r) => setTimeout(r, 10));
      return 7;
    };
    const results = await Promise.all([sf.do("k", fn), sf.do("k", fn), sf.do("k", fn)]);
    expect(results).toEqual([7, 7, 7]);
    expect(calls).toBe(1);
    expect(sf.has("k")).toBe(false);
  });

  it("does not cache failures", async () => {
    const sf = new SingleFlight<number>();
    await expect(sf.do("k", async () => { throw new Error("x"); })).rejects.toThrow("x");
    await expect(sf.do("k", async () => 1)).resolves.toBe(1);
  });
});

describe("RateLimiter", () => {
  it("allows a burst then refills over time", () => {
    let now = 0;
    const rl = new RateLimiter(2, 1, () => now);
    expect(rl.take("u")).toBe(0);
    expect(rl.take("u")).toBe(0);
    expect(rl.take("u")).toBe(1);
    expect(rl.take("other")).toBe(0);
    now = 1000;
    expect(rl.take("u")).toBe(0);
  });
});
