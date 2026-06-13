import { spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TTSKILL = "/Users/eli/.local/bin/ttskill";
const CACHE_FILE = path.join(__dirname, "cache.json");

const app = express();
app.use(express.json());

const CLIENT_DIST = path.join(__dirname, "client", "dist");
if (existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
} else {
  app.use(express.static(path.join(__dirname, "public")));
}

function runTtskill(skillId, action, body = "{}") {
  return new Promise((resolve, reject) => {
    const child = spawn(TTSKILL, [
      "invoke", skillId,
      "--action", action,
      "--body", body,
    ], { timeout: 30000 });

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));

    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(stderr || `exit ${code}`));
      try {
        const raw = JSON.parse(stdout);
        if (raw.code !== 0) return reject(new Error(raw.message));
        resolve(raw.data.raw_result.body);
      } catch (e) {
        reject(e);
      }
    });

    child.on("error", reject);
  });
}

async function fetchFundRanks(fundCodes, concurrency = 5) {
  const ranks = {};
  const batch = [...fundCodes];
  while (batch.length) {
    const chunk = batch.splice(0, concurrency);
    const results = await Promise.allSettled(
      chunk.map((code) => runTtskill("TTFUND_BASE_INFOS", "query", JSON.stringify({ fcode: code })))
    );
    for (let i = 0; i < chunk.length; i++) {
      const r = results[i];
      if (r.status === "fulfilled" && r.value) {
        const pi = r.value.expansion?.comprehensive_info?.period_increase;
        if (pi) {
          const month = pi.find((p) => p.title === "Y");
          if (month && month.rank && month.sc) {
            ranks[chunk[i]] = { rank: month.rank, sc: month.sc };
          }
        }
      }
    }
  }
  return ranks;
}

app.get("/api/holdings", async (_req, res) => {
  try {
    if (existsSync(CACHE_FILE)) {
      const cached = JSON.parse(await readFile(CACHE_FILE, "utf-8"));
      const age = Date.now() - cached.ts;
      if (age < 300_000) return res.json({ ...cached, cached: true, age_sec: Math.floor(age / 1000) });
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
    const fundCodes = list.holding_list_result
      .filter((f) => f.ptype === "fund" && f.fundCode !== "hqb")
      .map((f) => f.fundCode);
    const ranks = await fetchFundRanks(fundCodes);

    const result = {
      ts: Date.now(),
      total: total.holding_total_result,
      list: list.holding_list_result,
      hqb: hqb.holding_hqb_result,
      pension: pension.holding_pension_result,
      gold: gold.holding_gold_result,
      ranks,
    };

    await writeFile(CACHE_FILE, JSON.stringify(result, null, 2), "utf-8");
    send({ step: "done", status: "ok", text: "同步完成" });
  } catch (err) {
    send({ step: "error", status: "error", text: err.message });
  }
  res.end();
});

app.get("/favicon.ico", (_req, res) => res.status(204).end());

const PORT = process.env.PORT || 3456;
app.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});
