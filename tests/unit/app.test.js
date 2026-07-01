import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mkdtempSync, writeFileSync, rmSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import { createApp } from "../../src/app.js";

let tmp;
let cacheFile;
let recommendCacheFile;
let rationCacheFile;
let rankCacheFile;
let historyFile;

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), "tt-"));
  cacheFile = path.join(tmp, "cache.json");
  recommendCacheFile = path.join(tmp, "recommend.json");
  rationCacheFile = path.join(tmp, "ration.json");
  rankCacheFile = path.join(tmp, "rank.json");
  historyFile = path.join(tmp, "history.json");
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe("GET /api/holdings", () => {
  it("returns empty when cache file missing", async () => {
    const app = createApp({ runTtskill: vi.fn(), cacheFile });
    const res = await request(app).get("/api/holdings");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ cached: false, empty: true });
  });

  it("returns cached data when fresh", async () => {
    const cached = { ts: 1000, total: { total: "100" }, list: [] };
    writeFileSync(cacheFile, JSON.stringify(cached));
    const now = () => 1000 + 60_000;
    const app = createApp({ runTtskill: vi.fn(), cacheFile, now });
    const res = await request(app).get("/api/holdings");
    expect(res.body.cached).toBe(true);
    expect(res.body.age_sec).toBe(60);
    expect(res.body.total).toEqual({ total: "100" });
  });

  it("treats stale cache as not-fresh but still returns data", async () => {
    const cached = { ts: 1000, total: { total: "100" }, list: [] };
    writeFileSync(cacheFile, JSON.stringify(cached));
    const now = () => 1000 + 10 * 60_000;
    const app = createApp({ runTtskill: vi.fn(), cacheFile, now });
    const res = await request(app).get("/api/holdings");
    expect(res.body.cached).toBe(false);
    expect(res.body.age_sec).toBe(600);
    expect(res.body.total).toEqual({ total: "100" });
    expect(res.body.empty).toBeUndefined();
  });

  it("returns empty when cache file is corrupt", async () => {
    writeFileSync(cacheFile, "not json");
    const app = createApp({ runTtskill: vi.fn(), cacheFile });
    const res = await request(app).get("/api/holdings");
    expect(res.body).toEqual({ cached: false, empty: true });
  });
});

describe("GET /api/fund/:code/performance", () => {
  it("returns periods from rank cache when fresh", async () => {
    const periods = [
      { period: "近1周", stageGrowth: "-1.75%", peerRank: "4565 | 5162", rank: "4565", sc: "5162", peerAverage: "1.97%", hs300: "3.85%", quartileRank: "不佳" },
      { period: "近1月", stageGrowth: "-2.64%", peerRank: "3225 | 5113", rank: "3225", sc: "5113", peerAverage: "-1.43%", hs300: "1.48%", quartileRank: "一般" },
    ];
    writeFileSync(rankCacheFile, JSON.stringify({ funds: { "675093": { ts: 1000, periods } } }));
    const now = () => 1000 + 60_000;
    const app = createApp({ runTtskill: vi.fn(), cacheFile, rankCacheFile, now });
    const res = await request(app).get("/api/fund/675093/performance");
    expect(res.status).toBe(200);
    expect(res.body.code).toBe("675093");
    expect(res.body.cached).toBe(true);
    expect(res.body.periods).toHaveLength(2);
    expect(res.body.periods[1]).toMatchObject({ period: "近1月", rank: "3225", sc: "5113" });
  });

  it("rejects non-6-digit fund codes with 400", async () => {
    const app = createApp({ runTtskill: vi.fn(), cacheFile, rankCacheFile });
    const res = await request(app).get("/api/fund/abc/performance");
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid fund code/);
  });
});

describe("POST /api/sync", () => {
  function makeRunner(overrides = {}) {
    const defaults = {
      ACCOUNT_HOLDING: {
        holding_total: { holding_total_result: { total: "1000.00", fund: "800", hqb: "200" } },
        holding_list: {
          holding_list_result: [
            { ptype: "fund", fundCode: "001", fundName: "测试基金" },
            { ptype: "fund", fundCode: "hqb", fundName: "活期宝聚合" },
          ],
        },
        holding_hqb: { holding_hqb_result: { totalCount: 1, holds: [] } },
        holding_pension: { holding_pension_result: { total: "0" } },
        holding_gold: { holding_gold_result: { total: "0" } },
      },
      TTFUND_CONDITION_SELECT: {
        query: { Data: [{ fundCode: "001", sylRank_y: 5, sylNum_y: 100 }] },
      },
      ...overrides,
    };
    return vi.fn(async (skill, action) => defaults[skill][action]);
  }

  it("streams steps in order and writes cache on success", async () => {
    const runTtskill = makeRunner();
    const app = createApp({ runTtskill, cacheFile, now: () => 12345 });
    const res = await request(app).post("/api/sync");
    expect(res.status).toBe(200);
    const lines = res.text.trim().split("\n").map((l) => JSON.parse(l));
    const steps = lines.map((l) => l.step);
    expect(steps).toEqual(["total", "list", "hqb", "pension", "gold", "rank", "done"]);
    expect(lines.at(-1).status).toBe("ok");

    expect(existsSync(cacheFile)).toBe(true);
    const cached = JSON.parse(readFileSync(cacheFile, "utf-8"));
    expect(cached.ts).toBe(12345);
    expect(cached.ranks).toEqual({ "001": { rank: "5", sc: "100" } });
  });

  it("only requests ranks for fund-type non-hqb codes", async () => {
    const runTtskill = makeRunner();
    const app = createApp({ runTtskill, cacheFile });
    await request(app).post("/api/sync");
    const rankCall = runTtskill.mock.calls.find((c) => c[0] === "TTFUND_CONDITION_SELECT");
    const body = JSON.parse(rankCall[2]);
    expect(body.fcode).toBe("001");
  });

  it("emits error step when ttskill throws", async () => {
    const runTtskill = vi.fn(async () => {
      throw new Error("boom");
    });
    const app = createApp({ runTtskill, cacheFile });
    const res = await request(app).post("/api/sync");
    const lines = res.text.trim().split("\n").map((l) => JSON.parse(l));
    expect(lines.at(-1)).toMatchObject({ step: "error", status: "error", text: "boom" });
    expect(existsSync(cacheFile)).toBe(false);
  });

  it("appends a history snapshot on successful sync", async () => {
    const runTtskill = makeRunner({
      ACCOUNT_HOLDING: {
        holding_total: { holding_total_result: { total: "1000", fund: "800", hqb: "200" } },
        holding_list: { holding_list_result: [{ ptype: "fund", dailyProfit: "12.5" }] },
        holding_hqb: { holding_hqb_result: { totalCount: 0, holds: [] } },
        holding_pension: { holding_pension_result: { total: "0" } },
        holding_gold: { holding_gold_result: { total: "0" } },
      },
    });
    const app = createApp({ runTtskill, cacheFile, historyFile, now: () => 12345 });
    await request(app).post("/api/sync");
    expect(existsSync(historyFile)).toBe(true);
    const raw = JSON.parse(readFileSync(historyFile, "utf-8"));
    expect(raw.points).toHaveLength(1);
    expect(raw.points[0]).toMatchObject({ ts: 12345, total: 1000, fund: 800, hqb: 200, dailyProfit: 12.5 });
  });

  it("does not write history when sync fails", async () => {
    const runTtskill = vi.fn(async () => {
      throw new Error("boom");
    });
    const app = createApp({ runTtskill, cacheFile, historyFile });
    await request(app).post("/api/sync");
    expect(existsSync(historyFile)).toBe(false);
  });
});

describe("GET /api/history", () => {
  it("returns empty points when history file missing", async () => {
    const app = createApp({ runTtskill: vi.fn(), cacheFile, historyFile });
    const res = await request(app).get("/api/history");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ points: [] });
  });

  it("returns stored points", async () => {
    writeFileSync(historyFile, JSON.stringify({ points: [{ date: "2026-07-01", ts: 1, total: 100 }] }));
    const app = createApp({ runTtskill: vi.fn(), cacheFile, historyFile });
    const res = await request(app).get("/api/history");
    expect(res.body.points).toEqual([{ date: "2026-07-01", ts: 1, total: 100 }]);
  });
});

describe("GET /api/recommend", () => {
  it("returns empty + periods catalog when cache file missing", async () => {
    const app = createApp({ runTtskill: vi.fn(), cacheFile, recommendCacheFile });
    const res = await request(app).get("/api/recommend");
    expect(res.status).toBe(200);
    expect(res.body.empty).toBe(true);
    expect(res.body.cached).toBe(false);
    expect(Array.isArray(res.body.periods)).toBe(true);
    expect(res.body.periods.map((p) => p.id)).toEqual(["w", "m", "q", "hy", "y"]);
  });

  it("returns cached recommend data when fresh", async () => {
    const cached = { ts: 1000, topN: 20, periods: [{ id: "m" }], byPeriod: { m: [{ fundCode: "001" }] } };
    writeFileSync(recommendCacheFile, JSON.stringify(cached));
    const now = () => 1000 + 60_000;
    const app = createApp({ runTtskill: vi.fn(), cacheFile, recommendCacheFile, now });
    const res = await request(app).get("/api/recommend");
    expect(res.body.cached).toBe(true);
    expect(res.body.age_sec).toBe(60);
    expect(res.body.byPeriod.m[0].fundCode).toBe("001");
  });

  it("treats stale cache as not-fresh but still returns data", async () => {
    const cached = { ts: 1000, topN: 20, byPeriod: { m: [] } };
    writeFileSync(recommendCacheFile, JSON.stringify(cached));
    const now = () => 1000 + 13 * 60 * 60_000;
    const app = createApp({ runTtskill: vi.fn(), cacheFile, recommendCacheFile, now });
    const res = await request(app).get("/api/recommend");
    expect(res.body.cached).toBe(false);
    expect(res.body.empty).toBeUndefined();
  });

  it("marks recommended funds as held when they appear in holdings", async () => {
    writeFileSync(cacheFile, JSON.stringify({
      ts: 1000,
      list: [
        { ptype: "fund", fundCode: "001", fundName: "持有基金" },
        { ptype: "fund", fundCode: "002", fundName: "另一只" },
        { ptype: "hqb", fundCode: "003", fundName: "活期宝" },
      ],
    }));
    const cached = {
      ts: 1000,
      topN: 20,
      periods: [{ id: "m" }],
      byPeriod: {
        m: [
          { fundCode: "001", fundName: "持有基金" },
          { fundCode: "003", fundName: "未持有基金" },
        ],
      },
    };
    writeFileSync(recommendCacheFile, JSON.stringify(cached));
    const now = () => 1000 + 60_000;
    const app = createApp({ runTtskill: vi.fn(), cacheFile, recommendCacheFile, now });
    const res = await request(app).get("/api/recommend");
    expect(res.body.byPeriod.m[0].held).toBe(true);
    expect(res.body.byPeriod.m[1].held).toBe(false);
  });
});

describe("POST /api/recommend/sync", () => {
  it("streams one step per period and writes cache on success", async () => {
    const runTtskill = vi.fn(async () => ({
      Data: [
        {
          fundCode: "001",
          fundName: "测试基金",
          company: "某基金",
          riskLevel: "4",
          fundLevel: "5",
          monthSyl: "10",
          info: { SYLRANK_M: "5", SYLFNUM_M: "100" },
        },
      ],
    }));
    const app = createApp({
      runTtskill,
      cacheFile,
      recommendCacheFile,
      now: () => 9999,
      recommendTopN: 5,
    });
    const res = await request(app).post("/api/recommend/sync");
    expect(res.status).toBe(200);
    const lines = res.text.trim().split("\n").map((l) => JSON.parse(l));
    const steps = lines.map((l) => l.step);
    expect(steps).toEqual(["w", "m", "q", "hy", "y", "done"]);
    expect(lines.at(-1).status).toBe("ok");

    const cached = JSON.parse(readFileSync(recommendCacheFile, "utf-8"));
    expect(cached.ts).toBe(9999);
    expect(cached.topN).toBe(5);
    expect(cached.byPeriod.m).toHaveLength(1);
    expect(cached.byPeriod.m[0].fundCode).toBe("001");
  });

  it("emits error step when ttskill throws", async () => {
    const runTtskill = vi.fn(async () => {
      throw new Error("rec-fail");
    });
    const app = createApp({ runTtskill, cacheFile, recommendCacheFile });
    const res = await request(app).post("/api/recommend/sync");
    const lines = res.text.trim().split("\n").map((l) => JSON.parse(l));
    expect(lines.at(-1)).toMatchObject({ step: "error", status: "error", text: "rec-fail" });
    expect(existsSync(recommendCacheFile)).toBe(false);
  });

  it("returns 500 when recommendCacheFile not configured", async () => {
    const app = createApp({ runTtskill: vi.fn(), cacheFile });
    const res = await request(app).post("/api/recommend/sync");
    expect(res.status).toBe(500);
  });
});

describe("GET /api/ration", () => {
  it("returns empty + states catalog when cache file missing", async () => {
    const app = createApp({ runTtskill: vi.fn(), cacheFile, rationCacheFile });
    const res = await request(app).get("/api/ration");
    expect(res.status).toBe(200);
    expect(res.body.empty).toBe(true);
    expect(res.body.cached).toBe(false);
    expect(Array.isArray(res.body.states)).toBe(true);
    expect(res.body.states.map((s) => s.id)).toEqual(["active", "paused", "terminated"]);
  });

  it("returns cached ration data when fresh", async () => {
    const cached = {
      ts: 1000,
      totals: { count: 2, consecutiveDays: 30, monthlyAmount: "500" },
      states: [{ id: "active" }],
      byState: { active: [{ planId: "p1", productCode: "001" }], paused: [], terminated: [] },
    };
    writeFileSync(rationCacheFile, JSON.stringify(cached));
    const now = () => 1000 + 60_000;
    const app = createApp({ runTtskill: vi.fn(), cacheFile, rationCacheFile, now });
    const res = await request(app).get("/api/ration");
    expect(res.body.cached).toBe(true);
    expect(res.body.age_sec).toBe(60);
    expect(res.body.byState.active[0].planId).toBe("p1");
  });

  it("treats stale cache as not-fresh but still returns data", async () => {
    const cached = { ts: 1000, byState: { active: [], paused: [], terminated: [] } };
    writeFileSync(rationCacheFile, JSON.stringify(cached));
    const now = () => 1000 + 13 * 60 * 60_000;
    const app = createApp({ runTtskill: vi.fn(), cacheFile, rationCacheFile, now });
    const res = await request(app).get("/api/ration");
    expect(res.body.cached).toBe(false);
    expect(res.body.empty).toBeUndefined();
  });
});

describe("POST /api/ration/sync", () => {
  it("streams one step per state plus rank and writes cache on success", async () => {
    const runTtskill = vi.fn(async (skill, _action, bodyStr) => {
      if (skill === "TTFUND_CONDITION_SELECT") {
        return { Data: [{ fundCode: "001", sylRank_y: 5, sylNum_y: 100 }] };
      }
      const { body } = JSON.parse(bodyStr);
      if (body.planStates === 0) {
        return {
          success: true,
          plan_list_result: {
            count: 1,
            consecutiveDays: 10,
            monthlyAmount: "500",
            plans: [
              {
                bizName: "基金定投",
                planId: "p1",
                productCode: "001",
                productName: "测试基金",
                amount: "500",
                successTimes: 5,
                cumulativeAmount: "2500",
                periodType: "每月",
                nextDeductDate: "2026-07-01",
                planType: "普通定投",
                profit: "20",
                profitRate: "0.5",
                bankInfo: "招商(0001)",
              },
            ],
          },
        };
      }
      return { success: true, plan_list_result: { count: 0, plans: [] } };
    });
    const app = createApp({
      runTtskill,
      cacheFile,
      rationCacheFile,
      now: () => 8888,
    });
    const res = await request(app).post("/api/ration/sync");
    expect(res.status).toBe(200);
    const lines = res.text.trim().split("\n").map((l) => JSON.parse(l));
    const steps = lines.map((l) => l.step);
    expect(steps).toEqual(["active", "paused", "terminated", "rank", "done"]);
    expect(lines.at(-1).status).toBe("ok");

    const cached = JSON.parse(readFileSync(rationCacheFile, "utf-8"));
    expect(cached.ts).toBe(8888);
    expect(cached.totals.consecutiveDays).toBe(10);
    expect(cached.byState.active).toHaveLength(1);
    expect(cached.byState.active[0].planId).toBe("p1");
    expect(cached.ranks).toEqual({ "001": { rank: "5", sc: "100" } });
  });

  it("emits error step when ttskill throws", async () => {
    const runTtskill = vi.fn(async () => {
      throw new Error("ration-fail");
    });
    const app = createApp({ runTtskill, cacheFile, rationCacheFile });
    const res = await request(app).post("/api/ration/sync");
    const lines = res.text.trim().split("\n").map((l) => JSON.parse(l));
    expect(lines.at(-1)).toMatchObject({ step: "error", status: "error", text: "ration-fail" });
    expect(existsSync(rationCacheFile)).toBe(false);
  });

  it("returns 500 when rationCacheFile not configured", async () => {
    const app = createApp({ runTtskill: vi.fn(), cacheFile });
    const res = await request(app).post("/api/ration/sync");
    expect(res.status).toBe(500);
  });
});
