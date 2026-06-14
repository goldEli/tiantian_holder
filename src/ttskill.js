import { spawn } from "node:child_process";

const DEFAULT_BIN = "/Users/eli/.local/bin/ttskill";

export function createTtskillRunner({ bin = DEFAULT_BIN, timeoutMs = 30000, spawnFn = spawn } = {}) {
  return function runTtskill(skillId, action, body = "{}") {
    return new Promise((resolve, reject) => {
      const child = spawnFn(bin, [
        "invoke", skillId,
        "--action", action,
        "--body", body,
      ], { timeout: timeoutMs });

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
  };
}

