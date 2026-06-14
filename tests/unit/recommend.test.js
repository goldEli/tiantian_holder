import { describe, it, expect, vi } from "vitest";
import { fetchRecommendations, PERIODS } from "../../src/recommend.js";

function makeRunner({ dataByCode } = {}) {
  return vi.fn(async (skillId, action, body) => {
    expect(skillId).toBe("TTFUND_CONDITION_SELECT");
    expect(action).toBe("query");
    const parsed = JSON.parse(body);
    const data = (dataByCode?.[parsed.orderField] || []).slice(0, parsed.pageNum);
    return { Data: data };
  });
}

describe("fetchRecommendations", () => {
  it("queries each of the 5 periods with the correct orderField", async () => {
    const runner = makeRunner();
    await fetchRecommendations(runner, { topN: 5 });
    const orderFields = runner.mock.calls.map((c) => JSON.parse(c[2]).orderField);
    expect(orderFields).toEqual(["5_2_-1", "5_3_-1", "5_4_-1", "5_5_-1", "5_6_-1"]);
    for (const c of runner.mock.calls) {
      const body = JSON.parse(c[2]);
      expect(body.pageNum).toBe(5);
      expect(body.pageIndex).toBe(1);
      expect(body.rankSy).toBe("1");
    }
  });

  it("maps fundCode/fundName/company plus syl & rank from period info", async () => {
    const sampleFund = {
      fundCode: "001",
      fundName: "测试基金A",
      company: "某基金",
      riskLevel: "4",
      fundLevel: "5",
      monthSyl: "12.34",
      info: { SYLRANK_M: "3", SYLFNUM_M: "100", SYL_M: "12.34" },
    };
    const runner = makeRunner({
      dataByCode: { "5_3_-1": [sampleFund] },
    });
    const { byPeriod } = await fetchRecommendations(runner, {
      topN: 1,
      periods: PERIODS.filter((p) => p.id === "m"),
    });
    expect(byPeriod.m).toEqual([
      {
        fundCode: "001",
        fundName: "测试基金A",
        company: "某基金",
        riskLevel: "4",
        fundLevel: "5",
        syl: "12.34",
        rank: "3",
        sc: "100",
      },
    ]);
  });

  it("falls back to info.SYL_* when top-level period field is missing", async () => {
    const fund = {
      fundCode: "002",
      fundName: "测试基金B",
      info: { SYL_W: "5.00", SYLRANK_W: "10", SYLFNUM_W: "200" },
    };
    const runner = makeRunner({ dataByCode: { "5_2_-1": [fund] } });
    const { byPeriod } = await fetchRecommendations(runner, {
      topN: 1,
      periods: PERIODS.filter((p) => p.id === "w"),
    });
    expect(byPeriod.w[0].syl).toBe("5.00");
    expect(byPeriod.w[0].rank).toBe("10");
    expect(byPeriod.w[0].sc).toBe("200");
  });

  it("leaves rank/sc null when info fields are absent", async () => {
    const fund = { fundCode: "003", fundName: "测试基金C", monthSyl: "1.0", info: {} };
    const runner = makeRunner({ dataByCode: { "5_3_-1": [fund] } });
    const { byPeriod } = await fetchRecommendations(runner, {
      topN: 1,
      periods: PERIODS.filter((p) => p.id === "m"),
    });
    expect(byPeriod.m[0].rank).toBeNull();
    expect(byPeriod.m[0].sc).toBeNull();
  });

  it("invokes onPeriod callback per period", async () => {
    const runner = makeRunner();
    const seen = [];
    await fetchRecommendations(runner, { topN: 1, onPeriod: (p) => seen.push(p.id) });
    expect(seen).toEqual(["w", "m", "q", "hy", "y"]);
  });

  it("filters out items missing fundCode or fundName", async () => {
    const runner = makeRunner({
      dataByCode: {
        "5_3_-1": [
          { fundCode: "001", fundName: "ok", info: {} },
          { fundCode: "", fundName: "no code", info: {} },
          { fundCode: "002", info: {} },
        ],
      },
    });
    const { byPeriod } = await fetchRecommendations(runner, {
      topN: 5,
      periods: PERIODS.filter((p) => p.id === "m"),
    });
    expect(byPeriod.m).toHaveLength(1);
    expect(byPeriod.m[0].fundCode).toBe("001");
  });
});
