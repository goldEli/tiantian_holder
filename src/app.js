import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import express from "express";
import { fetchFundRanks, extractFundCodes } from "./ranks.js";

export function createApp({
  runTtskill,
  cacheFile,
  clientDist,
  publicDir,
  cacheTtlMs = 300_000,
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
        if (age < cacheTtlMs) {
          return res.json({ ...cached, cached: true, age_sec: Math.floor(age / 1000) });
        }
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
      const ranks = await fetchFundRanks(runTtskill, fundCodes);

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

  return app;
}
