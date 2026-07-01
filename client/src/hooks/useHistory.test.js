import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useHistory } from "./useHistory";

describe("useHistory", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ points: [{ date: "2026-07-01", ts: 1, total: 100 }] }),
      })),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads points from /api/history", async () => {
    const { result } = renderHook(() => useHistory());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.points).toEqual([{ date: "2026-07-01", ts: 1, total: 100 }]);
    expect(fetch).toHaveBeenCalledWith("/api/history");
  });

  it("exposes reload that re-fetches", async () => {
    const { result } = renderHook(() => useHistory());
    await waitFor(() => expect(result.current.loading).toBe(false));
    const callsBefore = fetch.mock.calls.length;
    await result.current.reload();
    expect(fetch.mock.calls.length).toBeGreaterThan(callsBefore);
  });

  it("returns empty points on fetch error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 500 })),
    );
    const { result } = renderHook(() => useHistory());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.points).toEqual([]);
    expect(result.current.error).toBeTruthy();
  });
});
