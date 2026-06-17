import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./src/app.js";
import { createTtskillRunner } from "./src/ttskill.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = createApp({
  runTtskill: createTtskillRunner(),
  cacheFile: path.join(__dirname, "cache.json"),
  recommendCacheFile: path.join(__dirname, "recommend.cache.json"),
  rationCacheFile: path.join(__dirname, "ration.cache.json"),
  indexCacheFile: path.join(__dirname, "index.cache.json"),
  rankCacheFile: path.join(__dirname, "rank.cache.json"),
  clientDist: path.join(__dirname, "client", "dist"),
  publicDir: path.join(__dirname, "public"),
});

const PORT = process.env.PORT || 3456;
app.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});
