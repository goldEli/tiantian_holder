import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildSnapshot, appendSnapshot, readHistory } from "../../src/history.js";

let tmp;
let file;

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), "hist-"));
  file = path.join(tmp, "history.json");
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe("buildSnapshot", () => {
  it("extracts asset breakdown and computes dailyProfit from list", () => {
    const total = { total: "1000", fund: "700", hqb: "100", tg: "0", gdlc: "50", pension: "100", gold: "50" };
    const list = [
      { ptype: "fund", dailyProfit: "12.5" },
      { ptype: "fund", dailyProfit: "-2.5" },
      { ptype: "hqb", dailyProfit: "1" }, // ignored — not a fund
    ];
    const snap = buildSnapshot({ total, list, now: () => Date.UTC(2026, 6, 1, 2, 0, 0) }); // UTC 02:00 → local date may shift; use explicit date assertion below
    expect(snap.total).toBe(1000);
    expect(snap.fund).toBe(700);
    expect(snap.hqb).toBe(100);
    expect(snap.tg).toBe(0);
    expect(snap.gdlc).toBe(50);
    expect(snap.pension).toBe(100);
    expect(snap.gold).toBe(50);
    expect(snap.dailyProfit).toBe(10); // 12.5 + (-2.5)
    expect(snap.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(snap.ts).toBe(Date.UTC(2026, 6, 1, 2, 0, 0));
  });

  it("treats missing values as 0", () => {
    const snap = buildSnapshot({ total: {}, list: [], now: () => 1000 });
    expect(snap.total).toBe(0);
    expect(snap.dailyProfit).toBe(0);
  });
});

describe("appendSnapshot", () => {
  it("creates file with first snapshot", async () => {
    const entry = { date: "2026-07-01", ts: 1, total: 100, dailyProfit: 1 };
    const points = await appendSnapshot(file, entry);
    expect(points).toEqual([entry]);
    const raw = JSON.parse(readFileSync(file, "utf-8"));
    expect(raw.points).toEqual([entry]);
  });

  it("replaces an existing same-date entry (intraday re-sync)", async () => {
    await appendSnapshot(file, { date: "2026-07-01", ts: 1, total: 100, dailyProfit: 1 });
    const points = await appendSnapshot(file, { date: "2026-07-01", ts: 2, total: 105, dailyProfit: 2 });
    expect(points).toHaveLength(1);
    expect(points[0]).toEqual({ date: "2026-07-01", ts: 2, total: 105, dailyProfit: 2 });
  });

  it("appends a new day after existing days, preserving order", async () => {
    await appendSnapshot(file, { date: "2026-06-30", ts: 1, total: 100 });
    const points = await appendSnapshot(file, { date: "2026-07-01", ts: 2, total: 110 });
    expect(points.map((p) => p.date)).toEqual(["2026-06-30", "2026-07-01"]);
  });

  it("trims to the last maxDays entries", async () => {
    for (let i = 0; i < 5; i++) {
      await appendSnapshot(file, { date: `2026-06-2${i}`, ts: i, total: i }, { maxDays: 3 });
    }
    const raw = JSON.parse(readFileSync(file, "utf-8"));
    expect(raw.points).toHaveLength(3);
    expect(raw.points.map((p) => p.date)).toEqual(["2026-06-22", "2026-06-23", "2026-06-24"]);
  });

  it("overwrites a corrupt history file gracefully", async () => {
    writeFileSync(file, "not json");
    const points = await appendSnapshot(file, { date: "2026-07-01", ts: 1, total: 100 });
    expect(points).toHaveLength(1);
  });
});

describe("readHistory", () => {
  it("returns empty points when file missing", async () => {
    expect(await readHistory(file)).toEqual({ points: [] });
  });

  it("returns empty points when file corrupt", async () => {
    writeFileSync(file, "not json");
    expect(await readHistory(file)).toEqual({ points: [] });
  });

  it("returns stored points", async () => {
    await appendSnapshot(file, { date: "2026-07-01", ts: 1, total: 100 });
    expect(await readHistory(file)).toEqual({ points: [{ date: "2026-07-01", ts: 1, total: 100 }] });
  });
});
