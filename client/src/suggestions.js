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

  const action = reasons.length ? strongestHolding(reasons, trend) : "hold";
  return { action, reasons };
}

function strongestHolding(reasons, trend) {
  // down 命中任意 -> sell；up 中 sell(bothBack) > sellHalf(1mBack1wFront)
  if (trend === "down") return "sell";
  if (reasons.includes("suggestReasonUpBothBack")) return "sell";
  return "sellHalf";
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

  return { action: reasons.length ? "pause" : "continue", reasons };
}
