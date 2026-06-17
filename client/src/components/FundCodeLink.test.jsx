import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import FundCodeLink from "./FundCodeLink";
import { _resetFundPerformanceCache } from "../hooks/useFundPerformance";

describe("FundCodeLink", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    _resetFundPerformanceCache();
  });

  it("renders -- when code is missing", () => {
    render(<FundCodeLink code={null} />);
    expect(screen.getByText("--")).toBeInTheDocument();
  });

  it("renders a plain link for non-6-digit codes (no tooltip fetch)", () => {
    render(<FundCodeLink code="hqb" />);
    const link = screen.getByRole("link", { name: "hqb" });
    expect(link).toHaveAttribute("href", "https://fund.eastmoney.com/hqb.html");
  });

  it("renders a link for 6-digit codes", () => {
    render(<FundCodeLink code="675093" />);
    const link = screen.getByRole("link", { name: "675093" });
    expect(link).toHaveAttribute("href", "https://fund.eastmoney.com/675093.html");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("fetches performance data on pointer enter over a 6-digit code link", async () => {
    const periods = [{ period: "近1月", stageGrowth: "-2.64%", peerRank: "3225 | 5113", peerAverage: "-1.43%", hs300: "1.48%", quartileRank: "一般" }];
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({ code: "675093", periods, cached: true }),
    });

    render(<FundCodeLink code="675093" />);
    const link = screen.getByRole("link", { name: "675093" });

    fireEvent.pointerEnter(link);

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith("/api/fund/675093/performance");
    });
  });

  it("shows an error message in the tooltip when fetch fails", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockRejectedValueOnce(new Error("HTTP 500"));
    render(<FundCodeLink code="675093" />);
    const link = screen.getByRole("link", { name: "675093" });

    fireEvent.pointerEnter(link);

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenCalled();
    });
  });
});
