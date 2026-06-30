import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import express from "express";
import { fetchFundRanks, extractFundCodes, getFundStagePerformance } from "./ranks.js";
import { fetchRecommendations, PERIODS as RECOMMEND_PERIODS } from "./recommend.js";
import { fetchRationPlans, STATES as RATION_STATES } from "./ration.js";
import { fetchMarketIndices, fetchMarketTrend } from "./indexData.js";

export function createApp({
  runTtskill,
  cacheFile,
  recommendCacheFile,
  rationCacheFile,
  indexCacheFile,
  rankCacheFile,
  clientDist,
  publicDir,
  cacheTtlMs = 300_000,
  recommendTtlMs = 12 * 60 * 60_000,
  recommendTopN = 20,
  rationTtlMs = 12 * 60 * 60_000,
  now = Date.now,
} = {}) {
  if (!runTtskill) throw new Error("runTtskill is required");
  if (!cacheFile) throw new Error("cacheFile is required");

  const app = express();
  app.use(express.json());

  if (clientDist && existsSync(clientDist)) {
    app.use(express.static(clientDist));
  } else if (publicDir && existsSync(publicDir)) {
    app.use(express.static(publicDir));
  }

  app.get("/api/holdings", async (_req, res) => {
    try {
      if (existsSync(cacheFile)) {
        const cached = JSON.parse(await readFile(cacheFile, "utf-8"));
        const age = now() - cached.ts;
        const fresh = age < cacheTtlMs;
        return res.json({ ...cached, cached: fresh, age_sec: Math.floor(age / 1000) });
      }
      res.json({ cached: false, empty: true });
    } catch {
      res.json({ cached: false, empty: true });
    }
  });

  app.post("/api/sync", async (_req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Transfer-Encoding", "chunked");
    res.flushHeaders();

    const send = (msg) => res.write(JSON.stringify(msg) + "\n");

    try {
      send({ step: "total", status: "running", text: "正在获取总资产..." });
      const total = await runTtskill("ACCOUNT_HOLDING", "holding_total");

      send({ step: "list", status: "running", text: "正在获取基金持仓列表..." });
      const list = await runTtskill("ACCOUNT_HOLDING", "holding_list");

      send({ step: "hqb", status: "running", text: "正在获取活期宝持仓明细..." });
      const hqb = await runTtskill("ACCOUNT_HOLDING", "holding_hqb");

      send({ step: "pension", status: "running", text: "正在获取养老资产..." });
      const pension = await runTtskill("ACCOUNT_HOLDING", "holding_pension");

      send({ step: "gold", status: "running", text: "正在获取黄金持仓..." });
      const gold = await runTtskill("ACCOUNT_HOLDING", "holding_gold");

      send({ step: "rank", status: "running", text: "正在获取近1月同类排名..." });
      const fundCodes = extractFundCodes(list.holding_list_result);
      const ranks = await fetchFundRanks(runTtskill, fundCodes, { cacheFile: rankCacheFile, now });

      const result = {
        ts: now(),
        total: total.holding_total_result,
        list: list.holding_list_result,
        hqb: hqb.holding_hqb_result,
        pension: pension.holding_pension_result,
        gold: gold.holding_gold_result,
        ranks,
      };

      await writeFile(cacheFile, JSON.stringify(result, null, 2), "utf-8");
      send({ step: "done", status: "ok", text: "同步完成" });
    } catch (err) {
      send({ step: "error", status: "error", text: err.message });
    }
    res.end();
  });

  app.get("/favicon.ico", (_req, res) => res.status(204).end());

  app.get("/api/fund/:code/performance", async (req, res) => {
    try {
      const result = await getFundStagePerformance(req.params.code, {
        cacheFile: rankCacheFile,
        now,
      });
      res.json({ code: req.params.code, ...result });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  async function readHoldingFundCodes() {
    try {
      if (!cacheFile || !existsSync(cacheFile)) return new Set();
      const cached = JSON.parse(await readFile(cacheFile, "utf-8"));
      return new Set(extractFundCodes(cached.list));
    } catch {
      return new Set();
    }
  }

  function annotateHeld(items, heldCodes) {
    return (items || []).map((it) => ({ ...it, held: heldCodes.has(it.fundCode) }));
  }

  app.get("/api/recommend", async (_req, res) => {
    try {
      const heldCodes = await readHoldingFundCodes();
      if (recommendCacheFile && existsSync(recommendCacheFile)) {
        const cached = JSON.parse(await readFile(recommendCacheFile, "utf-8"));
        const age = now() - cached.ts;
        const fresh = age < recommendTtlMs;
        const byPeriod = {};
        for (const key of Object.keys(cached.byPeriod || {})) {
          byPeriod[key] = annotateHeld(cached.byPeriod[key], heldCodes);
        }
        return res.json({ ...cached, byPeriod, cached: fresh, age_sec: Math.floor(age / 1000) });
      }
      res.json({ cached: false, empty: true, periods: RECOMMEND_PERIODS });
    } catch {
      res.json({ cached: false, empty: true, periods: RECOMMEND_PERIODS });
    }
  });

  app.post("/api/recommend/sync", async (_req, res) => {
    if (!recommendCacheFile) {
      return res.status(500).json({ error: "recommendCacheFile not configured" });
    }
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Transfer-Encoding", "chunked");
    res.flushHeaders();

    const send = (msg) => res.write(JSON.stringify(msg) + "\n");

    try {
      const { byPeriod } = await fetchRecommendations(runTtskill, {
        topN: recommendTopN,
        onPeriod: (p) => send({ step: p.id, status: "running", text: `正在获取${p.label}排名靠前的基金...` }),
      });
      const result = { ts: now(), topN: recommendTopN, periods: RECOMMEND_PERIODS, byPeriod };
      await writeFile(recommendCacheFile, JSON.stringify(result, null, 2), "utf-8");
      send({ step: "done", status: "ok", text: "推荐数据同步完成" });
    } catch (err) {
      send({ step: "error", status: "error", text: err.message });
    }
    res.end();
  });

  app.get("/api/ration", async (_req, res) => {
    try {
      if (rationCacheFile && existsSync(rationCacheFile)) {
        const cached = JSON.parse(await readFile(rationCacheFile, "utf-8"));
        const age = now() - cached.ts;
        const fresh = age < rationTtlMs;
        return res.json({ ...cached, cached: fresh, age_sec: Math.floor(age / 1000) });
      }
      res.json({ cached: false, empty: true, states: RATION_STATES });
    } catch {
      res.json({ cached: false, empty: true, states: RATION_STATES });
    }
  });

  app.post("/api/ration/sync", async (_req, res) => {
    if (!rationCacheFile) {
      return res.status(500).json({ error: "rationCacheFile not configured" });
    }
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Transfer-Encoding", "chunked");
    res.flushHeaders();

    const send = (msg) => res.write(JSON.stringify(msg) + "\n");

    try {
      const { byState, totals } = await fetchRationPlans(runTtskill, {
        onState: (s) => send({ step: s.id, status: "running", text: `正在获取${s.label}定投计划...` }),
      });

      send({ step: "rank", status: "running", text: "正在获取定投基金近1月同类排名..." });
      const allCodes = Object.values(byState)
        .flatMap((plans) => plans.map((p) => p.productCode))
        .filter((v, i, a) => v && a.indexOf(v) === i);
      const ranks = await fetchFundRanks(runTtskill, allCodes, { cacheFile: rankCacheFile, now });

      const result = { ts: now(), states: RATION_STATES, totals, byState, ranks };
      await writeFile(rationCacheFile, JSON.stringify(result, null, 2), "utf-8");
      send({ step: "done", status: "ok", text: "定投数据同步完成" });
    } catch (err) {
      send({ step: "error", status: "error", text: err.message });
    }
    res.end();
  });

  app.get("/api/index", async (_req, res) => {
    try {
      if (indexCacheFile && existsSync(indexCacheFile)) {
        const cached = JSON.parse(await readFile(indexCacheFile, "utf-8"));
        const age = now() - cached.ts;
        const fresh = age < cacheTtlMs;
        return res.json({ ...cached, cached: fresh, age_sec: Math.floor(age / 1000) });
      }
      res.json({ cached: false, empty: true });
    } catch {
      res.json({ cached: false, empty: true });
    }
  });

  app.post("/api/index/sync", async (_req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Transfer-Encoding", "chunked");
    res.flushHeaders();

    const send = (msg) => res.write(JSON.stringify(msg) + "\n");

    try {
      send({ step: "fetch", status: "running", text: "正在获取市场指数..." });
      const [{ groups }, trend] = await Promise.all([fetchMarketIndices(), fetchMarketTrend()]);

      if (indexCacheFile) {
        const result = { ts: now(), groups, ...trend };
        await writeFile(indexCacheFile, JSON.stringify(result, null, 2), "utf-8");
      }
      send({ step: "done", status: "ok", text: "指数数据同步完成" });
    } catch (err) {
      send({ step: "error", status: "error", text: err.message + (err.cause ? `: ${err.cause.message}` : "") });
    }
    res.end();
  });

  return app;
}
