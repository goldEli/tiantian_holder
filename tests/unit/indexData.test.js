import { describe, it, expect, vi } from "vitest";
import { fetchMarketIndices } from "../../src/indexData.js";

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
