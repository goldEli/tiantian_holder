import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import HistoryChart from "./HistoryChart";

describe("HistoryChart", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          points: [
            { date: "2026-06-29", ts: 1, total: 1000 },
            { date: "2026-06-30", ts: 2, total: 1050 },
            { date: "2026-07-01", ts: 3, total: 1025 },
          ],
        }),
      })),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("renders a line chart when points have >= 2 entries", async () => {
    const { container } = render(<HistoryChart />);
    await waitFor(() => expect(container.querySelector("path")).toBeTruthy());
    // 至少有 area + line 两条 path
    expect(container.querySelectorAll("path").length).toBeGreaterThanOrEqual(2);
  });

  it("shows empty state when fewer than 2 points", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ points: [{ date: "2026-07-01", ts: 1, total: 100 }] }),
      })),
    );
    const { findByText } = render(<HistoryChart />);
    expect(await findByText(/同步|sync/i)).toBeTruthy();
  });
});
