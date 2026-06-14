import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync, existsSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { createApp } from "../../src/app.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturesDir = path.join(__dirname, "fixtures");

function loadFixture(name) {
  return JSON.parse(readFileSync(path.join(fixturesDir, name), "utf-8"));
}

const fixtures = {
  ACCOUNT_HOLDING: {
    holding_total: { holding_total_result: loadFixture("total.json") },
    holding_list: { holding_list_result: loadFixture("list.json") },
    holding_hqb: { holding_hqb_result: loadFixture("hqb.json") },
    holding_pension: { holding_pension_result: { total: "0", available: "0" } },
    holding_gold: { holding_gold_result: { total: "0" } },
  },
  TTFUND_CONDITION_SELECT: {
    query: { Data: loadFixture("ranks.json") },
  },
};

async function fakeRunTtskill(skill, action) {
  await new Promise((r) => setTimeout(r, 50));
  return fixtures[skill][action];
}

const cacheDir = mkdtempSync(path.join(tmpdir(), "tt-e2e-"));
const cacheFile = path.join(cacheDir, "cache.json");

if (process.env.E2E_SEED_CACHE === "1") {
  const seed = {
    ts: Date.now(),
    total: fixtures.ACCOUNT_HOLDING.holding_total.holding_total_result,
    list: fixtures.ACCOUNT_HOLDING.holding_list.holding_list_result,
    hqb: fixtures.ACCOUNT_HOLDING.holding_hqb.holding_hqb_result,
    pension: fixtures.ACCOUNT_HOLDING.holding_pension.holding_pension_result,
    gold: fixtures.ACCOUNT_HOLDING.holding_gold.holding_gold_result,
    ranks: { "001": { rank: "10", sc: "100" }, "002": { rank: "30", sc: "100" } },
  };
  writeFileSync(cacheFile, JSON.stringify(seed));
}

const app = createApp({
  runTtskill: fakeRunTtskill,
  cacheFile,
  clientDist: path.join(__dirname, "..", "..", "client", "dist"),
});

const PORT = process.env.PORT || 3457;
const server = app.listen(PORT, () => {
  console.log(`e2e server: http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => {
    if (existsSync(cacheDir)) rmSync(cacheDir, { recursive: true, force: true });
    process.exit(0);
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
