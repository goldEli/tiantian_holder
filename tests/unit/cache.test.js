import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { readCache } from "../../src/app.js";

let tmp;
let cacheFile;

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), "tt-cache-"));
  cacheFile = path.join(tmp, "cache.json");
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe("readCache", () => {
  it("returns null when cache file is missing", async () => {
    const result = await readCache(cacheFile, 300_000, () => 1000);
    expect(result).toBeNull();
  });

  it("returns null when cache file is corrupt", async () => {
    writeFileSync(cacheFile, "not json");
    const result = await readCache(cacheFile, 300_000, () => 1000);
    expect(result).toBeNull();
  });

  it("returns fresh payload with cached=true and age_sec when within TTL", async () => {
    writeFileSync(cacheFile, JSON.stringify({ ts: 1000, total: { a: 1 } }));
    const result = await readCache(cacheFile, 300_000, () => 1000 + 60_000);
    expect(result.cached).toBe(true);
    expect(result.age_sec).toBe(60);
    expect(result.total).toEqual({ a: 1 });
  });

  it("marks stale cache as cached=false but still returns data", async () => {
    writeFileSync(cacheFile, JSON.stringify({ ts: 1000, total: { a: 1 } }));
    const result = await readCache(cacheFile, 300_000, () => 1000 + 600_000);
    expect(result.cached).toBe(false);
    expect(result.age_sec).toBe(600);
    expect(result.total).toEqual({ a: 1 });
  });

  it("returns null when cacheFile is null", async () => {
    const result = await readCache(null, 300_000, () => 1000);
    expect(result).toBeNull();
  });
});
