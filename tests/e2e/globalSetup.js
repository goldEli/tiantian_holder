import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default async function globalSetup() {
  const dist = path.join(__dirname, "..", "..", "client", "dist");
  if (existsSync(dist) && process.env.E2E_SKIP_BUILD === "1") return;
  const result = spawnSync("npm", ["run", "build"], {
    cwd: path.join(__dirname, "..", "..", "client"),
    stdio: "inherit",
  });
  if (result.status !== 0) throw new Error("client build failed");
}
