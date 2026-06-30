import { describe, it, expect, vi } from "vitest";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fetchFundRanks, extractFundCodes, parseFundStagePerformance, fetchFundStagePerformance } from "../../src/ranks.js";

describe("extractFundCodes", () => {
  it("returns only fund types and skips hqb", () => {
    const list = [
      { ptype: "fund", fundCode: "001" },
      { ptype: "fund", fundCode: "hqb" },
      { ptype: "hqb", fundCode: "002" },
      { ptype: "fund", fundCode: "003" },
    ];
    expect(extractFundCodes(list)).toEqual(["001", "003"]);
  });

  it("returns [] for null/undefined input", () => {
    expect(extractFundCodes(null)).toEqual([]);
    expect(extractFundCodes(undefined)).toEqual([]);
  });
});

describe("fetchFundRanks", () => {
  it("chunks codes and merges results into ranks map", async () => {
    const calls = [];
    const runTtskill = vi.fn(async (skillId, action, body) => {
      calls.push({ skillId, action, body: JSON.parse(body) });
      const codes = JSON.parse(body).fcode.split(",");
      return {
        Data: codes.map((c, i) => ({
          fundCode: c,
          sylRank_y: 10 + i,
          sylNum_y: 100,
        })),
      };
    });

    const codes = Array.from({ length: 85 }, (_, i) => String(i).padStart(6, "0"));
    const ranks = await fetchFundRanks(runTtskill, codes, { chunk: 40 });

    expect(runTtskill).toHaveBeenCalledTimes(3);
    expect(calls[0].skillId).toBe("TTFUND_CONDITION_SELECT");
    expect(calls[0].action).toBe("query");
    expect(calls[0].body.fcode.split(",").length).toBe(40);
    expect(calls[2].body.fcode.split(",").length).toBe(5);
    expect(Object.keys(ranks).length).toBe(85);
    expect(ranks["000000"]).toEqual({ rank: "10", sc: "100" });
  });

  it("ignores entries without rank/sc fields", async () => {
    const runTtskill = vi.fn(async () => ({
      Data: [
        { fundCode: "001", sylRank_y: 5, sylNum_y: 50 },
        { fundCode: "002" },
        { fundCode: "003", sylRank_y: 7 },
      ],
    }));
    const ranks = await fetchFundRanks(runTtskill, ["001", "002", "003"]);
    expect(ranks).toEqual({ "001": { rank: "5", sc: "50" } });
  });

  it("includes 1-week rank/sc when sylRank_w/sylNum_w are present", async () => {
    const runTtskill = vi.fn(async () => ({
      Data: [
        { fundCode: "001", sylRank_y: 5, sylNum_y: 50, sylRank_w: 10, sylNum_w: 50 },
        { fundCode: "002", sylRank_y: 7, sylNum_y: 50 },
        { fundCode: "003", sylRank_y: 8, sylNum_y: 50, sylRank_w: 9 },
      ],
    }));
    const ranks = await fetchFundRanks(runTtskill, ["001", "002", "003"]);
    expect(ranks["001"]).toEqual({ rank: "5", sc: "50", rank1w: "10", sc1w: "50" });
    expect(ranks["002"]).toEqual({ rank: "7", sc: "50" });
    expect(ranks["003"]).toEqual({ rank: "8", sc: "50" });
  });

  it("handles empty Data", async () => {
    const runTtskill = vi.fn(async () => ({}));
    const ranks = await fetchFundRanks(runTtskill, ["001"]);
    expect(ranks).toEqual({});
  });

  it("parses stage performance table and extracts one-month rank", () => {
    const html = `<li id="increaseAmount_stage"><table><tr><th></th><th><div>近1周</div></th><th><div>近1月</div></th></tr><tr><td><div>阶段涨幅</div></td><td>-0.01%</td><td>0.22%</td></tr><tr><td><div>同类平均<div>同类排行提示</div></div></td><td>0.01%</td><td>0.25%</td></tr><tr><td><div>沪深300</div></td><td>3.85%</td><td>1.48%</td></tr><tr><td><div>同类排名</div></td><td>1713 | 3182</td><td>1478 | 3189</td></tr><tr><td><div>四分位排名</div></td><td><h3>一般</h3></td><td><h3>良好</h3></td></tr></table></li>`;

    const periods = parseFundStagePerformance(html);

    expect(periods[1]).toEqual({
      period: "近1月",
      stageGrowth: "0.22%",
      peerAverage: "0.25%",
      hs300: "1.48%",
      peerRank: "1478 | 3189",
      rank: "1478",
      sc: "3189",
      quartileRank: "良好",
    });
  });

  it("fetches fund page with browser-like headers", async () => {
    const fetchFn = vi.fn(async () => ({
      ok: true,
      text: async () => `<li id="increaseAmount_stage"><table><tr><th></th><th>近1月</th></tr><tr><td>同类排名</td><td>1 | 2</td></tr></table></li>`,
    }));

    const periods = await fetchFundStagePerformance("675093", { fetchFn });

    expect(fetchFn).toHaveBeenCalledWith("https://fund.eastmoney.com/675093.html", {
      headers: expect.objectContaining({ Referer: "https://fund.eastmoney.com/" }),
    });
    expect(periods[0]).toMatchObject({ period: "近1月", rank: "1", sc: "2" });
  });

  it("uses stage performance cache for one-month ranks and rate limits misses", async () => {
    const tmp = mkdtempSync(path.join(tmpdir(), "rank-cache-"));
    const cacheFile = path.join(tmp, "rank.cache.json");
    const fetchFn = vi.fn(async (url) => ({
      ok: true,
      text: async () => {
        const code = url.match(/(\d{6})/)?.[1];
        return `<li id="increaseAmount_stage"><table><tr><th></th><th>近1月</th></tr><tr><td>同类排名</td><td>${code === "675093" ? "1478 | 3189" : "1 | 9"}</td></tr></table></li>`;
      },
    }));
    const sleepFn = vi.fn(async () => {});

    try {
      const ranks = await fetchFundRanks(vi.fn(), ["675093", "000001"], { cacheFile, fetchFn, now: () => 1000, sleepFn, delayMs: 10 });
      expect(ranks).toEqual({ "675093": { rank: "1478", sc: "3189" }, "000001": { rank: "1", sc: "9" } });
      expect(fetchFn).toHaveBeenCalledTimes(2);
      expect(sleepFn).toHaveBeenCalledTimes(1);

      const cached = JSON.parse(readFileSync(cacheFile, "utf-8"));
      expect(cached.funds["675093"].periods[0].peerRank).toBe("1478 | 3189");

      await fetchFundRanks(vi.fn(), ["675093"], { cacheFile, fetchFn, now: () => 2000, sleepFn, delayMs: 10 });
      expect(fetchFn).toHaveBeenCalledTimes(2);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("extracts 1-week and 1-month stage growth alongside ranks from stage performance HTML", async () => {
    const tmp = mkdtempSync(path.join(tmpdir(), "rank-cache-"));
    const cacheFile = path.join(tmp, "rank.cache.json");
    const fetchFn = vi.fn(async (url) => ({
      ok: true,
      text: async () => {
        const code = url.match(/(\d{6})/)?.[1];
        const weekRank = code === "675093" ? "1713 | 3182" : "2 | 9";
        const monthRank = code === "675093" ? "1478 | 3189" : "1 | 9";
        const weekGrowth = code === "675093" ? "-0.01%" : "0.30%";
        const monthGrowth = code === "675093" ? "0.22%" : "-1.50%";
        return `<li id="increaseAmount_stage"><table><tr><th></th><th>近1周</th><th>近1月</th></tr><tr><td>阶段涨幅</td><td>${weekGrowth}</td><td>${monthGrowth}</td></tr><tr><td>同类排名</td><td>${weekRank}</td><td>${monthRank}</td></tr></table></li>`;
      },
    }));

    try {
      const ranks = await fetchFundRanks(vi.fn(), ["675093", "000001"], { cacheFile, fetchFn, now: () => 1000, sleepFn: vi.fn(async () => {}), delayMs: 0 });
      expect(ranks["675093"]).toEqual({ rank: "1478", sc: "3189", rank1w: "1713", sc1w: "3182", growth1m: 0.22, growth1w: -0.01 });
      expect(ranks["000001"]).toEqual({ rank: "1", sc: "9", rank1w: "2", sc1w: "9", growth1m: -1.5, growth1w: 0.3 });
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("extracts both 1-week and 1-month ranks from stage performance HTML", async () => {
    const tmp = mkdtempSync(path.join(tmpdir(), "rank-cache-"));
    const cacheFile = path.join(tmp, "rank.cache.json");
    const fetchFn = vi.fn(async (url) => ({
      ok: true,
      text: async () => {
        const code = url.match(/(\d{6})/)?.[1];
        const weekRank = code === "675093" ? "1713 | 3182" : "2 | 9";
        const monthRank = code === "675093" ? "1478 | 3189" : "1 | 9";
        return `<li id="increaseAmount_stage"><table><tr><th></th><th>近1周</th><th>近1月</th></tr><tr><td>同类排名</td><td>${weekRank}</td><td>${monthRank}</td></tr></table></li>`;
      },
    }));

    try {
      const ranks = await fetchFundRanks(vi.fn(), ["675093", "000001"], { cacheFile, fetchFn, now: () => 1000, sleepFn: vi.fn(async () => {}), delayMs: 0 });
      expect(ranks["675093"]).toEqual({ rank: "1478", sc: "3189", rank1w: "1713", sc1w: "3182" });
      expect(ranks["000001"]).toEqual({ rank: "1", sc: "9", rank1w: "2", sc1w: "9" });
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
