import { describe, it, expect, vi } from "vitest";
import { fetchFundRanks, extractFundCodes } from "../../src/ranks.js";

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

  it("handles empty Data", async () => {
    const runTtskill = vi.fn(async () => ({}));
    const ranks = await fetchFundRanks(runTtskill, ["001"]);
    expect(ranks).toEqual({});
  });
});
