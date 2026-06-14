import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mkdtempSync, writeFileSync, rmSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import { createApp } from "../../src/app.js";

let tmp;
let cacheFile;

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), "tt-"));
  cacheFile = path.join(tmp, "cache.json");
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
});
