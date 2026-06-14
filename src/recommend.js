export const PERIODS = [
  { id: "w", label: "近1周", code: 2, sylKey: "weekSyl", infoSuffix: "W" },
  { id: "m", label: "近1月", code: 3, sylKey: "monthSyl", infoSuffix: "M" },
  { id: "q", label: "近3月", code: 4, sylKey: "quarterSyl", infoSuffix: "Q" },
  { id: "hy", label: "近6月", code: 5, sylKey: "hySyl", infoSuffix: "HY" },
  { id: "y", label: "近1年", code: 6, sylKey: "yearSyl", infoSuffix: "Y" },
];

function pickSyl(fund, sylKey, infoSuffix) {
  const direct = fund?.[sylKey];
  if (direct != null && direct !== "") return String(direct);
  const fromInfo = fund?.info?.[`SYL_${infoSuffix}`];
  return fromInfo != null && fromInfo !== "" ? String(fromInfo) : null;
}

function pickRank(fund, infoSuffix) {
  const r = fund?.info?.[`SYLRANK_${infoSuffix}`];
  const n = fund?.info?.[`SYLFNUM_${infoSuffix}`];
  if (r == null || r === "" || n == null || n === "") return { rank: null, sc: null };
  return { rank: String(parseInt(r)), sc: String(parseInt(n)) };
}

function mapFund(fund, period) {
  const { rank, sc } = pickRank(fund, period.infoSuffix);
  return {
    fundCode: fund.fundCode,
    fundName: fund.fundName,
    company: fund.company || "",
    riskLevel: fund.riskLevel || "",
    fundLevel: fund.fundLevel || "",
    syl: pickSyl(fund, period.sylKey, period.infoSuffix),
    rank,
    sc,
  };
}

export async function fetchRecommendations(runTtskill, { topN = 20, periods = PERIODS, onPeriod } = {}) {
  const byPeriod = {};
  for (const p of periods) {
    if (onPeriod) onPeriod(p);
    const body = JSON.stringify({
      pageIndex: 1,
      pageNum: topN,
      orderField: `5_${p.code}_-1`,
      rankSy: "1",
    });
    const result = await runTtskill("TTFUND_CONDITION_SELECT", "query", body);
    const data = result?.Data || [];
    byPeriod[p.id] = data
      .filter((f) => f && f.fundCode && f.fundName)
      .map((f) => mapFund(f, p));
  }
  return { byPeriod };
}
