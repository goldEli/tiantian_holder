import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useStreamSync } from "./useStreamSync";

function makeStream(lines) {
  const encoder = new TextEncoder();
  let i = 0;
  return {
    ok: true,
    status: 200,
    body: {
      getReader() {
        return {
          async read() {
            if (i >= lines.length) return { done: true, value: undefined };
            const value = encoder.encode(lines[i++] + "\n");
            return { done: false, value };
          },
        };
      },
    },
  };
}

describe("useStreamSync", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("runs full step sequence then calls onDone", async () => {
    const messages = [
      { step: "a", text: "a-step" },
      { step: "b", text: "b-step" },
      { step: "done", status: "ok", text: "完成" },
    ].map((m) => JSON.stringify(m));

    const onDone = vi.fn().mockResolvedValue();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(makeStream(messages)));

    const getStatusText = (step, t) => (step === "a" ? t("syncStepIndexFetch") : null);
    const { result } = renderHook(() =>
      useStreamSync({ apiUrl: "/api/x", stepCount: 2, getStatusText, onDone }),
    );

    await act(async () => {
      await result.current.doSync();
    });

    expect(result.current.progress).toBe(100);
    expect(result.current.statusText).toBe("同步完成");
    expect(onDone).toHaveBeenCalled();
    expect(result.current.syncing).toBe(false);

    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(result.current.progress).toBe(0);
    expect(result.current.statusText).toBe("");
  });

  it("reports error step text and skips onDone", async () => {
    const messages = [
      JSON.stringify({ step: "a", text: "a-step" }),
      JSON.stringify({ step: "error", status: "error", text: "fail" }),
    ];
    const onDone = vi.fn();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(makeStream(messages)));
    const { result } = renderHook(() =>
      useStreamSync({ apiUrl: "/api/x", stepCount: 2, getStatusText: () => null, onDone }),
    );
    await act(async () => {
      await result.current.doSync();
    });
    expect(result.current.statusText).toContain("错误");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("handles fetch failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const { result } = renderHook(() =>
      useStreamSync({ apiUrl: "/api/x", stepCount: 1, getStatusText: () => null, onDone: vi.fn() }),
    );
    await act(async () => {
      await result.current.doSync();
    });
    expect(result.current.statusText).toContain("同步失败");
    expect(result.current.statusText).toContain("network down");
    expect(result.current.syncing).toBe(false);
  });

  it("treats a non-ok HTTP response as a failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 500, body: { getReader: () => ({ read: async () => ({ done: true }) }) } }),
    );
    const { result } = renderHook(() =>
      useStreamSync({ apiUrl: "/api/x", stepCount: 1, getStatusText: () => null, onDone: vi.fn() }),
    );
    await act(async () => {
      await result.current.doSync();
    });
    expect(result.current.statusText).toContain("同步失败");
    expect(result.current.statusText).toContain("HTTP 500");
    expect(result.current.syncing).toBe(false);
  });

  it("clears the reset timer on unmount so no state update happens after", async () => {
    const messages = [JSON.stringify({ step: "done", status: "ok", text: "完成" })];
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(makeStream(messages)));
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { result, unmount } = renderHook(() =>
      useStreamSync({ apiUrl: "/api/x", stepCount: 1, getStatusText: () => null, onDone: vi.fn() }),
    );
    await act(async () => {
      await result.current.doSync();
    });
    expect(result.current.progress).toBe(100);
    unmount();
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    // No "Can't perform a React state update on an unmounted component" warning.
    expect(errSpy).not.toHaveBeenCalled();
    errSpy.mockRestore();
  });
});
