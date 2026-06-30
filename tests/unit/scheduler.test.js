import { describe, it, expect, vi } from "vitest";
import { lastScheduledMs, createScheduler } from "../../src/scheduler.js";

// 用本地 Date 构造保证 TZ 稳定：new Date(y,m,d,h) 在任意时区 getHours 都为 h。
const at = (y, m, d, h, min = 0) => new Date(y, m, d, h, min).getTime();

describe("lastScheduledMs", () => {
  it("returns today's 22:00 when now is after it", () => {
    expect(lastScheduledMs(at(2026, 5, 30, 22, 30), 22)).toBe(at(2026, 5, 30, 22, 0));
  });
  it("returns yesterday's 22:00 when now is before today's 22:00", () => {
    expect(lastScheduledMs(at(2026, 5, 30, 8, 0), 22)).toBe(at(2026, 5, 29, 22, 0));
  });
  it("returns today's 22:00 exactly at 22:00", () => {
    expect(lastScheduledMs(at(2026, 5, 30, 22, 0), 22)).toBe(at(2026, 5, 30, 22, 0));
  });
  it("honors a custom hour", () => {
    expect(lastScheduledMs(at(2026, 5, 30, 10, 30), 9)).toBe(at(2026, 5, 30, 9, 0));
    expect(lastScheduledMs(at(2026, 5, 30, 8, 30), 9)).toBe(at(2026, 5, 29, 9, 0));
  });
});

describe("createScheduler", () => {
  function setup({ nowMs, lastSyncTs = 0 }) {
    const state = { lastSyncTs };
    const syncFn = vi.fn(async () => {});
    const readState = vi.fn(async () => ({ ...state }));
    const writeState = vi.fn(async (s) => {
      state.lastSyncTs = s.lastSyncTs;
    });
    const now = vi.fn(() => nowMs);
    const scheduler = createScheduler({ syncFn, now, intervalMs: 1000, hour: 22, readState, writeState });
    return { scheduler, syncFn, readState, writeState, state };
  }

  it("triggers syncFn and writes state when a scheduled time was missed", async () => {
    const s = setup({ nowMs: at(2026, 5, 30, 22, 30), lastSyncTs: at(2026, 5, 29, 22, 0) });
    await s.scheduler.tick();
    expect(s.syncFn).toHaveBeenCalledTimes(1);
    expect(s.writeState).toHaveBeenCalledWith({ lastSyncTs: at(2026, 5, 30, 22, 30) });
  });

  it("does not trigger when already synced after the last scheduled time", async () => {
    const s = setup({ nowMs: at(2026, 5, 30, 23, 0), lastSyncTs: at(2026, 5, 30, 22, 5) });
    await s.scheduler.tick();
    expect(s.syncFn).not.toHaveBeenCalled();
    expect(s.writeState).not.toHaveBeenCalled();
  });

  it("does not trigger before today's scheduled time when already synced yesterday", async () => {
    const s = setup({ nowMs: at(2026, 5, 30, 20, 0), lastSyncTs: at(2026, 5, 29, 22, 0) });
    await s.scheduler.tick();
    expect(s.syncFn).not.toHaveBeenCalled();
  });

  it("catches up after sleep: wake next morning after missing 22:00", async () => {
    // 6/29 22:00 已同步；本该 6/30 22:00 同步但电脑休眠；7/1 08:00 唤醒 → 补跑 6/30 的同步。
    const s = setup({ nowMs: at(2026, 6, 1, 8, 0), lastSyncTs: at(2026, 5, 29, 22, 5) });
    await s.scheduler.tick();
    expect(s.syncFn).toHaveBeenCalledTimes(1); // 补跑 6/30 22:00 的同步
  });

  it("does not write state when syncFn fails (retries next tick)", async () => {
    const syncFn = vi.fn(async () => {
      throw new Error("network");
    });
    const state = { lastSyncTs: 0 };
    const readState = vi.fn(async () => ({ ...state }));
    const writeState = vi.fn(async (s) => {
      state.lastSyncTs = s.lastSyncTs;
    });
    const now = vi.fn(() => at(2026, 5, 30, 22, 30));
    const scheduler = createScheduler({ syncFn, now, intervalMs: 1000, hour: 22, readState, writeState });
    await scheduler.tick();
    expect(syncFn).toHaveBeenCalledTimes(1);
    expect(writeState).not.toHaveBeenCalled(); // 失败不更新，下次重试
  });

  it("start runs an immediate tick and stop clears the interval", async () => {
    const s = setup({ nowMs: at(2026, 5, 30, 22, 30), lastSyncTs: 0 });
    const clearSpy = vi.spyOn(global, "clearInterval");
    s.scheduler.start();
    await new Promise((r) => setTimeout(r, 5));
    expect(s.syncFn).toHaveBeenCalled();
    s.scheduler.stop();
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });
});
