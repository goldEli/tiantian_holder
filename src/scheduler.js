// 每晚定点自动同步调度器。
// 休眠处理：不依赖精准命中整点，而是判定"最近一个调度点是否已过且尚未同步"。
// 电脑休眠时 Node 进程冻结、唤醒后恢复，下一次 tick 即补跑错过的同步。

// 返回 <= now 的最近一个 "今日 hour:00" 时刻(本地时间)。
export function lastScheduledMs(nowMs, hour = 22) {
  const today = new Date(nowMs);
  const scheduled = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    hour,
    0,
    0,
    0,
  );
  if (scheduled.getTime() > nowMs) {
    // now 早于今日 hour:00 → 取昨日 hour:00
    scheduled.setDate(scheduled.getDate() - 1);
  }
  return scheduled.getTime();
}

export function createScheduler({
  syncFn,
  now = Date.now,
  intervalMs = 3600_000,
  hour = 22,
  readState,
  writeState,
  onError,
} = {}) {
  let timer = null;

  async function tick() {
    try {
      const state = (await readState?.()) || { lastSyncTs: 0 };
      const nowMs = now();
      if (state.lastSyncTs >= lastScheduledMs(nowMs, hour)) return;
      await syncFn();
      await writeState?.({ lastSyncTs: nowMs });
    } catch (err) {
      // 同步失败：不更新 lastSyncTs，下次 tick 重试。
      if (onError) onError(err);
      else console.error("[scheduler] sync failed:", err?.message || err);
    }
  }

  function start() {
    tick().catch(() => {});
    timer = setInterval(() => {
      tick().catch(() => {});
    }, intervalMs);
    if (typeof timer?.unref === "function") timer.unref();
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return { start, stop, tick };
}
