import { describe, it, expect } from "vitest";
import {
  rankPct,
  isRankBack,
  isRankFront,
  determineTrend,
  suggestHolding,
  suggestRation,
} from "./suggestions.js";

const BACK = { rank: "80", sc: "100", rank1w: "80", sc1w: "100" }; // pct 0.8
const FRONT = { rank: "10", sc: "100", rank1w: "10", sc1w: "100" }; // pct 0.1
const MIDDLE = { rank: "50", sc: "100", rank1w: "50", sc1w: "100" }; // pct 0.5 (not back, not front)
const mix = (rank1m, rank1w) => ({ rank: rank1m, sc: "100", rank1w, sc1w: "100" });

describe("rank helpers", () => {
  it("rankPct returns rank/sc, 9999 when missing", () => {
    expect(rankPct("80", "100")).toBe(0.8);
    expect(rankPct("", "")).toBe(9999);
    expect(rankPct(undefined, undefined)).toBe(9999);
  });
  it("isRankBack is pct > 0.5", () => {
    expect(isRankBack("80", "100")).toBe(true);
    expect(isRankBack("50", "100")).toBe(false);
    expect(isRankBack("", "")).toBe(false);
  });
  it("isRankFront is pct <= 0.2", () => {
    expect(isRankFront("10", "100")).toBe(true);
    expect(isRankFront("20", "100")).toBe(true);
    expect(isRankFront("21", "100")).toBe(false);
    expect(isRankFront("", "")).toBe(false);
  });
});

describe("determineTrend", () => {
  it("up when one index rises and the other falls (up takes precedence)", () => {
    expect(determineTrend({ hs300Change20d: 1, zz500Change20d: -1 })).toBe("up");
    expect(determineTrend({ hs300Change20d: -0.5, zz500Change20d: 2 })).toBe("up");
  });
  it("down only when both < 0 (no positives)", () => {
    expect(determineTrend({ hs300Change20d: -1, zz500Change20d: -2 })).toBe("down");
    expect(determineTrend({ hs300Change20d: -0.5, zz500Change20d: 0 })).toBe("down");
  });
  it("up when either > 0", () => {
    expect(determineTrend({ hs300Change20d: 1, zz500Change20d: 0 })).toBe("up");
    expect(determineTrend({ hs300Change20d: 0, zz500Change20d: 2 })).toBe("up");
  });
  it("unknown when both null or both zero", () => {
    expect(determineTrend({ hs300Change20d: null, zz500Change20d: null })).toBe("unknown");
    expect(determineTrend({ hs300Change20d: 0, zz500Change20d: 0 })).toBe("unknown");
  });
});

describe("suggestHolding", () => {
  const row = (code, profit) => ({ fundCode: code, constantProfit: profit });

  it("down: 近1月靠后 -> sell (rule 1.4), even with positive profit", () => {
    const r = suggestHolding(row("A", 100), { A: BACK }, "down");
    expect(r.action).toBe("sell");
    expect(r.reasons).toContain("suggestReasonDown1mBack");
  });

  it("down: 近1周靠后且收益为负 -> sell (rule 1.3)", () => {
    const r = suggestHolding(row("A", -100), { A: mix("50", "80") }, "down");
    expect(r.action).toBe("sell");
    expect(r.reasons).toContain("suggestReasonDown1wBackLoss");
  });

  it("down: 近1周靠后但收益为正 -> hold", () => {
    const r = suggestHolding(row("A", 100), { A: mix("50", "80") }, "down");
    expect(r.action).toBe("hold");
  });

  it("down: both back & loss -> sell with multiple reasons (1.3/1.4/1.5)", () => {
    const r = suggestHolding(row("A", -100), { A: BACK }, "down");
    expect(r.action).toBe("sell");
    expect(r.reasons).toContain("suggestReasonDown1wBackLoss");
    expect(r.reasons).toContain("suggestReasonDown1mBack");
    expect(r.reasons).toContain("suggestReasonDownBackLoss");
  });

  it("down: middle/front ranks, loss -> hold", () => {
    expect(suggestHolding(row("A", -100), { A: mix("50", "10") }, "down").action).toBe("hold");
    expect(suggestHolding(row("A", -100), { A: FRONT }, "down").action).toBe("hold");
  });

  it("up: 近1周 & 近1月 both back -> sell (rule 2.2)", () => {
    const r = suggestHolding(row("A", 100), { A: BACK }, "up");
    expect(r.action).toBe("sell");
    expect(r.reasons).toContain("suggestReasonUpBothBack");
  });

  it("up: 近1月靠后 but 近1周靠前 -> sellHalf (rule 2.3)", () => {
    const r = suggestHolding(row("A", 100), { A: mix("80", "10") }, "up");
    expect(r.action).toBe("sellHalf");
    expect(r.reasons).toContain("suggestReasonUp1mBack1wFront");
  });

  it("up: 近1月靠后 but 近1周 middle -> hold", () => {
    expect(suggestHolding(row("A", 100), { A: mix("80", "50") }, "up").action).toBe("hold");
  });

  it("up: 近1月 not back -> hold even if 近1周 back", () => {
    expect(suggestHolding(row("A", 100), { A: mix("50", "80") }, "up").action).toBe("hold");
  });

  it("unknown trend -> hold", () => {
    expect(suggestHolding(row("A", -100), { A: BACK }, "unknown").action).toBe("hold");
  });

  it("missing ranks -> hold", () => {
    expect(suggestHolding(row("A", -100), {}, "down").action).toBe("hold");
  });

  it("1m stage growth < 0 -> sell regardless of trend (rule 3.1)", () => {
    const r = suggestHolding(row("A", 100), { A: { growth1m: -0.5, growth1w: 1 } }, "up");
    expect(r.action).toBe("sell");
    expect(r.reasons).toContain("suggestReason1mGrowthNeg");
  });

  it("1w stage growth < 0 (and 1m not negative) -> sellHalf regardless of trend (rule 3.2)", () => {
    const r = suggestHolding(row("A", 100), { A: { growth1m: 0.5, growth1w: -0.2 } }, "up");
    expect(r.action).toBe("sellHalf");
    expect(r.reasons).toContain("suggestReason1wGrowthNeg");
  });

  it("1m growth negative beats 1w growth negative -> sell", () => {
    const r = suggestHolding(row("A", 100), { A: { growth1m: -0.5, growth1w: -0.2 } }, "up");
    expect(r.action).toBe("sell");
    expect(r.reasons).toContain("suggestReason1mGrowthNeg");
    expect(r.reasons).toContain("suggestReason1wGrowthNeg");
  });

  it("non-negative growth -> no growth reason (unknown trend, hold)", () => {
    const r = suggestHolding(row("A", 100), { A: { growth1m: 0.5, growth1w: 0 } }, "unknown");
    expect(r.action).toBe("hold");
    expect(r.reasons).not.toContain("suggestReason1mGrowthNeg");
    expect(r.reasons).not.toContain("suggestReason1wGrowthNeg");
  });
});

describe("suggestRation", () => {
  const row = (code, profit) => ({ productCode: code, profit });

  it("down: 近1周靠后且收益为负 -> pause (rule 1.1)", () => {
    const r = suggestRation(row("A", -100), { A: mix("50", "80") }, "down");
    expect(r.action).toBe("pause");
    expect(r.reasons).toContain("suggestReasonDown1wBackLoss");
  });

  it("down: 近1月靠后 -> pause (rule 1.2), even positive profit", () => {
    const r = suggestRation(row("A", 100), { A: BACK }, "down");
    expect(r.action).toBe("pause");
    expect(r.reasons).toContain("suggestReasonDown1mBack");
  });

  it("down: 近1周靠后 but profit positive, 近1月 not back -> continue", () => {
    expect(suggestRation(row("A", 100), { A: mix("50", "80") }, "down").action).toBe("continue");
  });

  it("down: middle ranks, loss -> continue", () => {
    expect(suggestRation(row("A", -100), { A: MIDDLE }, "down").action).toBe("continue");
  });

  it("up: 近1月 & 近1周 both back -> pause (rule 2.1)", () => {
    const r = suggestRation(row("A", 100), { A: BACK }, "up");
    expect(r.action).toBe("pause");
    expect(r.reasons).toContain("suggestReasonUpBothBack");
  });

  it("up: 近1月靠后 but 近1周靠前 -> continue", () => {
    expect(suggestRation(row("A", 100), { A: mix("80", "10") }, "up").action).toBe("continue");
  });

  it("unknown trend -> continue", () => {
    expect(suggestRation(row("A", -100), { A: BACK }, "unknown").action).toBe("continue");
  });

  it("missing ranks -> continue", () => {
    expect(suggestRation(row("A", -100), {}, "down").action).toBe("continue");
  });

  it("1m stage growth < 0 -> pause regardless of trend (rule 3.1)", () => {
    const r = suggestRation(row("A", 100), { A: { growth1m: -0.5, growth1w: 1 } }, "up");
    expect(r.action).toBe("pause");
    expect(r.reasons).toContain("suggestReason1mGrowthNeg");
  });

  it("1w stage growth < 0 alone does not pause ration (sell-half is holdings-only)", () => {
    expect(suggestRation(row("A", 100), { A: { growth1m: 0.5, growth1w: -0.2 } }, "up").action).toBe("continue");
  });
});
