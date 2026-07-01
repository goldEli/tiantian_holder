// 持仓历史快照：每次 holdings 同步成功后追加一条当日快照，
// 用于在总览页绘制总资产/收益曲线。按日期去重(同日重同步覆盖)，保留最近 maxDays 天。

import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const ASSET_KEYS = ["total", "fund", "hqb", "tg", "gdlc", "pension", "gold"];
const DEFAULT_MAX_DAYS = 365;

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function localDateKey(nowMs) {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function buildSnapshot({ total = {}, list = [], now = Date.now } = {}) {
  const snap = { date: localDateKey(now()), ts: now() };
  for (const k of ASSET_KEYS) snap[k] = num(total[k]);
  const funds = (list || []).filter((f) => f && f.ptype === "fund");
  snap.dailyProfit = funds.reduce((acc, f) => acc + num(f.dailyProfit), 0);
  return snap;
}

export async function readHistory(historyFile) {
  if (!historyFile || !existsSync(historyFile)) return { points: [] };
  try {
    const raw = JSON.parse(await readFile(historyFile, "utf-8"));
    return { points: Array.isArray(raw?.points) ? raw.points : [] };
  } catch {
    return { points: [] };
  }
}

export async function appendSnapshot(historyFile, entry, { maxDays = DEFAULT_MAX_DAYS } = {}) {
  if (!historyFile) return [];
  const { points: existing } = await readHistory(historyFile);
  // 同日覆盖：保留非同日条目，再追加新条目，保持时间顺序。
  const kept = existing.filter((p) => p.date !== entry.date);
  kept.push(entry);
  const trimmed = kept.slice(Math.max(0, kept.length - maxDays));
  await writeFile(historyFile, JSON.stringify({ points: trimmed }, null, 2), "utf-8");
  return trimmed;
}
