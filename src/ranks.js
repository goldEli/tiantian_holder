import { readFile, writeFile } from "node:fs/promises";

const FUND_PAGE_HEADERS = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: "https://fund.eastmoney.com/",
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36",
};

const PERIOD_1M = "近1月";
const PERIOD_1W = "近1周";
const CACHE_TTL_MS = 12 * 60 * 60_000;

function stripHtml(value) {
  return String(value || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

function cellsOf(row) {
  return Array.from(row.matchAll(/<(?:th|td)\b[\s\S]*?<\/(?:th|td)>/gi)).map((m) => stripHtml(m[0]));
}

function rowKey(label) {
  if (label.includes("阶段涨幅")) return "stageGrowth";
  if (label.includes("同类排名")) return "peerRank";
  if (label.includes("同类平均")) return "peerAverage";
  if (label.includes("沪深300")) return "hs300";
  if (label.includes("四分位排名")) return "quartileRank";
  return null;
}

function parseRank(value) {
  const match = String(value || "").match(/(\d+)\s*[|/]\s*(\d+)/);
  if (!match) return {};
  return { rank: match[1], sc: match[2] };
}

// 阶段涨幅字符串 (如 "0.22%" / "-0.01%") → 数值 (0.22 / -0.01)；无法解析返回 null。
export function parseGrowth(value) {
  const n = parseFloat(String(value || "").replace("%", "").trim());
  return Number.isFinite(n) ? n : null;
}

export function parseFundStagePerformance(html) {
  const table = String(html || "").match(/id=["']increaseAmount_stage["'][\s\S]*?<table\b[\s\S]*?<\/table>/i)?.[0];
  if (!table) throw new Error("fund stage performance table not found");

  const rows = Array.from(table.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)).map((m) => cellsOf(m[0]));
  const periods = (rows[0] || []).slice(1).filter(Boolean);
  const byPeriod = periods.map((period) => ({ period }));

  for (const row of rows.slice(1)) {
    const key = rowKey(row[0] || "");
    if (!key) continue;
    row.slice(1).forEach((value, index) => {
      if (!byPeriod[index]) return;
      byPeriod[index][key] = value;
      if (key === "peerRank") {
        Object.assign(byPeriod[index], parseRank(value));
      }
    });
  }

  return byPeriod;
}

export async function fetchFundStagePerformance(fundCode, { fetchFn = fetch } = {}) {
  if (!/^\d{6}$/.test(String(fundCode))) throw new Error(`invalid fund code: ${fundCode}`);
  const res = await fetchFn(`https://fund.eastmoney.com/${fundCode}.html`, { headers: FUND_PAGE_HEADERS });
  if (!res.ok) throw new Error(`fund page request failed: ${res.status}`);
  const html = await res.text();
  return parseFundStagePerformance(html);
}

async function readCache(cacheFile) {
  if (!cacheFile) return { funds: {} };
  try {
    const parsed = JSON.parse(await readFile(cacheFile, "utf-8"));
    return parsed?.funds ? parsed : { funds: {} };
  } catch {
    return { funds: {} };
  }
}

async function writeCache(cacheFile, cache) {
  if (!cacheFile) return;
  await writeFile(cacheFile, JSON.stringify(cache, null, 2), "utf-8");
}

async function getCachedStagePerformance(fundCode, { cacheFile, fetchFn, now, ttlMs }) {
  const cache = await readCache(cacheFile);
  const entry = cache.funds[fundCode];
  const oneMonth = entry?.periods?.find((p) => p.period === PERIOD_1M);
  if (entry && now() - entry.ts < ttlMs && Array.isArray(entry.periods) && oneMonth?.rank && oneMonth?.sc) {
    return { periods: entry.periods, cached: true };
  }
  const periods = await fetchFundStagePerformance(fundCode, { fetchFn });
  cache.funds[fundCode] = { ts: now(), periods };
  await writeCache(cacheFile, cache);
  return { periods, cached: false };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchFundRanksFromTtskill(runTtskill, fundCodes, { chunk = 40 } = {}) {
  const ranks = {};
  for (let i = 0; i < fundCodes.length; i += chunk) {
    const codes = fundCodes.slice(i, i + chunk).join(",");
    const body = JSON.stringify({ fcode: codes, pageNum: chunk, pageIndex: 1, rankSy: 1 });
    const result = await runTtskill("TTFUND_CONDITION_SELECT", "query", body);
    const data = result?.Data || [];
    for (const d of data) {
      if (!d.fundCode || !d.sylRank_y || !d.sylNum_y) continue;
      const entry = { rank: String(d.sylRank_y), sc: String(d.sylNum_y) };
      if (d.sylRank_w && d.sylNum_w) {
        entry.rank1w = String(d.sylRank_w);
        entry.sc1w = String(d.sylNum_w);
      }
      ranks[d.fundCode] = entry;
    }
  }
  return ranks;
}

export async function getFundStagePerformance(fundCode, { cacheFile, fetchFn = fetch, now = Date.now, ttlMs = CACHE_TTL_MS } = {}) {
  if (!/^\d{6}$/.test(String(fundCode))) throw new Error(`invalid fund code: ${fundCode}`);
  const { periods, cached } = await getCachedStagePerformance(fundCode, { cacheFile, fetchFn, now, ttlMs });
  return { periods, cached };
}

export async function fetchFundRanks(runTtskill, fundCodes, {
  cacheFile,
  fetchFn = fetch,
  now = Date.now,
  ttlMs = CACHE_TTL_MS,
  delayMs = 1000,
  sleepFn = sleep,
  chunk = 40,
} = {}) {
  const codes = [...new Set((fundCodes || []).filter(Boolean).map(String))];
  if (!cacheFile) return fetchFundRanksFromTtskill(runTtskill, codes, { chunk });

  const ranks = {};
  for (let i = 0; i < codes.length; i += 1) {
    const code = codes[i];
    const { periods, cached } = await getCachedStagePerformance(code, { cacheFile, fetchFn, now, ttlMs });
    const oneMonth = periods.find((p) => p.period === PERIOD_1M);
    if (oneMonth?.rank && oneMonth?.sc) {
      const entry = { rank: oneMonth.rank, sc: oneMonth.sc };
      const g1m = parseGrowth(oneMonth.stageGrowth);
      if (g1m != null) entry.growth1m = g1m;
      const oneWeek = periods.find((p) => p.period === PERIOD_1W);
      if (oneWeek?.rank && oneWeek?.sc) {
        entry.rank1w = oneWeek.rank;
        entry.sc1w = oneWeek.sc;
        const g1w = parseGrowth(oneWeek.stageGrowth);
        if (g1w != null) entry.growth1w = g1w;
      }
      ranks[code] = entry;
    }
    if (!cached && delayMs > 0 && i < codes.length - 1) await sleepFn(delayMs);
  }
  return ranks;
}

export function extractFundCodes(list) {
  return (list || [])
    .filter((f) => f.ptype === "fund" && f.fundCode !== "hqb")
    .map((f) => f.fundCode);
}
