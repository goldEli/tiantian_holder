import { describe, it, expect, vi } from "vitest";
import { fetchMarketIndices, fetchIndexChange20d, fetchMarketTrend, INDEX_CODES } from "../../src/indexData.js";

describe("INDEX_CODES", () => {
  it("includes 沪深300 and 中证500", () => {
    const codes = INDEX_CODES.map((i) => i.code);
    expect(codes).toContain("1.000300");
    expect(codes).toContain("1.000905");
    expect(INDEX_CODES.find((i) => i.code === "1.000905").name).toBe("中证500");
  });
});

describe("fetchMarketIndices", () => {
  it("requests Eastmoney with browser-like headers and groups indices", async () => {
    const fetchFn = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        data: {
          diff: [
            { f2: 4108.08, f3: 0.4, f4: 16.19, f12: "000001", f14: "上证指数" },
            { f2: 15880.95, f3: 1.31, f4: 205.7, f12: "399001", f14: "深证成指" },
          ],
        },
      }),
    }));

    const { groups } = await fetchMarketIndices({ fetchFn });

    expect(fetchFn).toHaveBeenCalledWith(expect.stringContaining("secids=1.000001"), {
      headers: expect.objectContaining({
        Accept: "application/json, text/plain, */*",
        Referer: "https://quote.eastmoney.com/",
        "User-Agent": expect.stringContaining("Mozilla/5.0"),
      }),
    });
    expect(groups[0].name).toBe("A股");
    expect(groups[0].indices[0]).toMatchObject({ code: "000001", name: "上证指数", price: 4108.08 });
  });

  it("throws when Eastmoney returns a non-ok response", async () => {
    const fetchFn = vi.fn(async () => ({ ok: false, status: 403 }));

    await expect(fetchMarketIndices({ fetchFn })).rejects.toThrow("指数接口请求失败: 403");
  });
});

function klineResponse(closes) {
  const klines = closes.map((c, i) => `2026-06-${String(i + 1).padStart(2, "0")},${c}`);
  return {
    ok: true,
    json: async () => ({ data: { klines } }),
  };
}

describe("fetchIndexChange20d", () => {
  it("computes 20-trading-day pct change and returns the close series", async () => {
    // 21 closes: first 100 -> last 110 => +10%
    const closes = [100, ...Array.from({ length: 19 }, () => 105), 110];
    const fetchFn = vi.fn(async () => klineResponse(closes));
    const r = await fetchIndexChange20d("1.000300", { fetchFn });

    expect(fetchFn).toHaveBeenCalledWith(
      expect.stringContaining("secid=1.000300"),
      expect.objectContaining({ headers: expect.any(Object) }),
    );
    expect(fetchFn.mock.calls[0][0]).toMatch(/lmt=21/);
    expect(fetchFn.mock.calls[0][0]).toMatch(/klt=101/);
    expect(r.change20d).toBeCloseTo(10, 5);
    expect(r.series).toHaveLength(21);
    expect(r.series[0]).toEqual({ date: "2026-06-01", close: 100 });
    expect(r.series[r.series.length - 1]).toEqual({ date: "2026-06-21", close: 110 });
  });

  it("returns negative pct when index fell", async () => {
    const closes = [120, ...Array.from({ length: 19 }, () => 110), 90];
    const fetchFn = vi.fn(async () => klineResponse(closes));
    const r = await fetchIndexChange20d("1.000905", { fetchFn });
    expect(r.change20d).toBeCloseTo(-25, 5);
  });

  it("returns null when fewer than 2 closes", async () => {
    const fetchFn = vi.fn(async () => klineResponse([100]));
    expect(await fetchIndexChange20d("1.000300", { fetchFn })).toBeNull();
  });

  it("returns null on non-ok response", async () => {
    const fetchFn = vi.fn(async () => ({ ok: false, status: 500 }));
    expect(await fetchIndexChange20d("1.000300", { fetchFn })).toBeNull();
  });
});

describe("fetchMarketTrend", () => {
  it("is up when one index rises and the other falls (up takes precedence)", async () => {
    const fetchFn = vi.fn(async (url) => {
      const secid = new URL(url).searchParams.get("secid");
      // hs300 up, zz500 down -> up
      const closes = secid === "1.000905" ? [100, 90] : [100, 110];
      return klineResponse([closes[0], ...Array.from({ length: 19 }, () => closes[0]), closes[1]]);
    });
    const r = await fetchMarketTrend({ fetchFn });
    expect(r.trend).toBe("up");
    expect(r.hs300Change20d).toBeGreaterThan(0);
    expect(r.zz500Change20d).toBeLessThan(0);
    expect(r.hs300Series).toHaveLength(21);
    expect(r.zz500Series).toHaveLength(21);
  });

  it("is down when both indices < 0 (no positives)", async () => {
    const fetchFn = vi.fn(async () => klineResponse([100, ...Array.from({ length: 19 }, () => 95), 90]));
    const r = await fetchMarketTrend({ fetchFn });
    expect(r.trend).toBe("down");
  });

  it("is up when both indices > 0", async () => {
    const fetchFn = vi.fn(async () => klineResponse([100, ...Array.from({ length: 19 }, () => 105), 110]));
    const r = await fetchMarketTrend({ fetchFn });
    expect(r.trend).toBe("up");
  });

  it("is unknown when both changes are null", async () => {
    const fetchFn = vi.fn(async () => ({ ok: false, status: 500 }));
    const r = await fetchMarketTrend({ fetchFn });
    expect(r.trend).toBe("unknown");
    expect(r.hs300Change20d).toBeNull();
    expect(r.zz500Change20d).toBeNull();
    expect(r.hs300Series).toBeNull();
    expect(r.zz500Series).toBeNull();
  });
});
