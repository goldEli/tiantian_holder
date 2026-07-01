import path from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createApp } from "./src/app.js";
import { createTtskillRunner } from "./src/ttskill.js";
import { createScheduler } from "./src/scheduler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = createApp({
  runTtskill: createTtskillRunner(),
  cacheFile: path.join(__dirname, "cache.json"),
  recommendCacheFile: path.join(__dirname, "recommend.cache.json"),
  rationCacheFile: path.join(__dirname, "ration.cache.json"),
  indexCacheFile: path.join(__dirname, "index.cache.json"),
  rankCacheFile: path.join(__dirname, "rank.cache.json"),
  historyFile: path.join(__dirname, "history.json"),
  clientDist: path.join(__dirname, "client", "dist"),
  publicDir: path.join(__dirname, "public"),
});

const PORT = process.env.PORT || 3456;
const server = app.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});

// 每晚 22:00 自动同步（休眠唤醒后补跑）。AUTO_SYNC=0 关闭。
if (process.env.AUTO_SYNC !== "0") {
  const base = `http://127.0.0.1:${PORT}`;
  const stateFile = path.join(__dirname, "autocync.state.json");
  const endpoints = ["/api/sync", "/api/recommend/sync", "/api/ration/sync", "/api/index/sync"];

  const syncFn = async () => {
    for (const ep of endpoints) {
      const res = await fetch(base + ep, { method: "POST" });
      // 消费响应体（端点写缓存是副作用）；NDJSON 流读完即完成。
      if (res.body) await res.body.cancel?.().catch(() => {});
    }
  };

  const readState = async () => {
    try {
      const raw = await readFile(stateFile, "utf-8");
      return JSON.parse(raw);
    } catch {
      return { lastSyncTs: 0 };
    }
  };
  const writeState = async (state) => {
    try {
      await writeFile(stateFile, JSON.stringify(state, null, 2), "utf-8");
    } catch (err) {
      console.error("[scheduler] state write failed:", err?.message || err);
    }
  };

  const scheduler = createScheduler({
    syncFn,
    intervalMs: 3600_000,
    hour: 22,
    readState,
    writeState,
    onError: (err) => console.error("[scheduler] sync failed:", err?.message || err),
  });
  scheduler.start();
  console.log("[scheduler] auto-sync enabled (daily 22:00, hourly check)");
}
