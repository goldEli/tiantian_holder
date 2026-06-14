import { describe, it, expect, vi } from "vitest";
import { EventEmitter } from "node:events";
import { createTtskillRunner } from "../../src/ttskill.js";

function fakeChild() {
  const child = new EventEmitter();
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  return child;
}

describe("createTtskillRunner", () => {
  it("invokes the binary with the expected args", async () => {
    const child = fakeChild();
    const spawnFn = vi.fn(() => child);
    const run = createTtskillRunner({ bin: "/bin/x", spawnFn, timeoutMs: 1000 });
    const p = run("SKILL", "act", '{"a":1}');
    queueMicrotask(() => {
      child.stdout.emit("data", JSON.stringify({
        code: 0,
        data: { raw_result: { body: { ok: true } } },
      }));
      child.emit("close", 0);
    });
    await expect(p).resolves.toEqual({ ok: true });
    expect(spawnFn).toHaveBeenCalledWith(
      "/bin/x",
      ["invoke", "SKILL", "--action", "act", "--body", '{"a":1}'],
      { timeout: 1000 },
    );
  });

  it("rejects when child exits non-zero", async () => {
    const child = fakeChild();
    const run = createTtskillRunner({ spawnFn: () => child });
    const p = run("S", "a");
    queueMicrotask(() => {
      child.stderr.emit("data", "bad");
      child.emit("close", 2);
    });
    await expect(p).rejects.toThrow("bad");
  });

  it("rejects when raw response code != 0", async () => {
    const child = fakeChild();
    const run = createTtskillRunner({ spawnFn: () => child });
    const p = run("S", "a");
    queueMicrotask(() => {
      child.stdout.emit("data", JSON.stringify({ code: 1, message: "denied" }));
      child.emit("close", 0);
    });
    await expect(p).rejects.toThrow("denied");
  });

  it("rejects on stdout JSON parse error", async () => {
    const child = fakeChild();
    const run = createTtskillRunner({ spawnFn: () => child });
    const p = run("S", "a");
    queueMicrotask(() => {
      child.stdout.emit("data", "not-json");
      child.emit("close", 0);
    });
    await expect(p).rejects.toBeInstanceOf(SyntaxError);
  });

  it("rejects when child errors", async () => {
    const child = fakeChild();
    const run = createTtskillRunner({ spawnFn: () => child });
    const p = run("S", "a");
    queueMicrotask(() => child.emit("error", new Error("spawn fail")));
    await expect(p).rejects.toThrow("spawn fail");
  });
});
