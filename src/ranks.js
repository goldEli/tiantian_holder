export async function fetchFundRanks(runTtskill, fundCodes, { chunk = 40 } = {}) {
  const ranks = {};
  for (let i = 0; i < fundCodes.length; i += chunk) {
    const codes = fundCodes.slice(i, i + chunk).join(",");
    const body = JSON.stringify({ fcode: codes, pageNum: chunk, pageIndex: 1, rankSy: 1 });
    const result = await runTtskill("TTFUND_CONDITION_SELECT", "query", body);
    const data = result?.Data || [];
    for (const d of data) {
      if (d.fundCode && d.sylRank_y && d.sylNum_y) {
        ranks[d.fundCode] = { rank: String(d.sylRank_y), sc: String(d.sylNum_y) };
      }
    }
  }
  return ranks;
}

export function extractFundCodes(list) {
  return (list || [])
    .filter((f) => f.ptype === "fund" && f.fundCode !== "hqb")
    .map((f) => f.fundCode);
}
