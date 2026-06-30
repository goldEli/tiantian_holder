// 卖出/暂停操作建议的纯逻辑。
// 排名语义: rank/sc 百分位 pct = rank/sc，数值越大越靠后。
// 阈值(与 PercentileBar 颜色一致): 靠后 pct > 0.5；靠前 pct <= 0.2(红色档)。

export function rankPct(rank, sc) {
  if (!rank || !sc) return 9999;
  const rn = parseInt(rank, 10);
  const sn = parseInt(sc, 10);
  if (!sn) return 9999;
  return rn / sn;
}

export function isRankBack(rank, sc) {
  if (!rank || !sc) return false;
  return rankPct(rank, sc) > 0.5;
}

export function isRankFront(rank, sc) {
  if (!rank || !sc) return false;
  return rankPct(rank, sc) <= 0.2;
}

// 阶段涨幅为负：数值存在且 < 0。
export function isGrowthNeg(value) {
  const n = Number(value);
  return Number.isFinite(n) && n < 0;
}

// 大盘趋势: 一个涨一个跌视为上涨趋势(up 优先)。仅当无正涨幅且有负涨幅时下跌；否则 unknown。
export function determineTrend({ hs300Change20d, zz500Change20d } = {}) {
  if (hs300Change20d === null && zz500Change20d === null) return "unknown";
  if (hs300Change20d > 0 || zz500Change20d > 0) return "up";
  if (hs300Change20d < 0 || zz500Change20d < 0) return "down";
  return "unknown";
}

function entryFor(ranks, code) {
  return (ranks && code && ranks[code]) || {};
}

// 持仓建议 -> { action: "sell"|"sellHalf"|"hold", reasons: [] }
export function suggestHolding(row, ranks, trend) {
  const e = entryFor(ranks, row?.fundCode);
  const profitNeg = Number(row?.constantProfit) < 0;
  const w1Back = isRankBack(e.rank1w, e.sc1w);
  const m1Back = isRankBack(e.rank, e.sc);
  const w1Front = isRankFront(e.rank1w, e.sc1w);
  const reasons = [];

  if (trend === "down") {
    if (w1Back && profitNeg) reasons.push("suggestReasonDown1wBackLoss");
    if (m1Back) reasons.push("suggestReasonDown1mBack");
    if ((m1Back || w1Back) && profitNeg) reasons.push("suggestReasonDownBackLoss");
  } else if (trend === "up") {
    if (w1Back && m1Back) reasons.push("suggestReasonUpBothBack");
    if (m1Back && w1Front) reasons.push("suggestReasonUp1mBack1wFront");
  }

  // 阶段涨幅规则 (不限趋势)：近1月涨幅<0 -> 卖出；近1周涨幅<0 -> 卖出一半。
  if (isGrowthNeg(e.growth1m)) reasons.push("suggestReason1mGrowthNeg");
  if (isGrowthNeg(e.growth1w)) reasons.push("suggestReason1wGrowthNeg");

  const action = reasons.length ? strongestHolding(reasons) : "hold";
  return { action, reasons };
}

// sell 类原因优先于 sellHalf；无命中 -> hold。
function strongestHolding(reasons) {
  const SELL = [
    "suggestReasonDown1wBackLoss",
    "suggestReasonDown1mBack",
    "suggestReasonDownBackLoss",
    "suggestReasonUpBothBack",
    "suggestReason1mGrowthNeg",
  ];
  if (SELL.some((r) => reasons.includes(r))) return "sell";
  if (reasons.includes("suggestReasonUp1mBack1wFront") || reasons.includes("suggestReason1wGrowthNeg")) {
    return "sellHalf";
  }
  return "hold";
}

// 定投建议 -> { action: "pause"|"continue", reasons: [] }
export function suggestRation(row, ranks, trend) {
  const e = entryFor(ranks, row?.productCode);
  const profitNeg = Number(row?.profit) < 0;
  const w1Back = isRankBack(e.rank1w, e.sc1w);
  const m1Back = isRankBack(e.rank, e.sc);
  const reasons = [];

  if (trend === "down") {
    if (w1Back && profitNeg) reasons.push("suggestReasonDown1wBackLoss");
    if (m1Back) reasons.push("suggestReasonDown1mBack");
  } else if (trend === "up") {
    if (m1Back && w1Back) reasons.push("suggestReasonUpBothBack");
  }

  // 阶段涨幅规则 (不限趋势)：近1月涨幅<0 -> 暂停定投。(卖出一半仅适用于持仓，不定投。)
  if (isGrowthNeg(e.growth1m)) reasons.push("suggestReason1mGrowthNeg");

  return { action: reasons.length ? "pause" : "continue", reasons };
}
