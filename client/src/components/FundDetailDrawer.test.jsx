import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import FundDetailDrawer from "./FundDetailDrawer";

const PERIODS = [
  { period: "近1周", stageGrowth: "0.22%", peerRank: "123|456", rank: "123", sc: "456", peerAverage: "0.10%", hs300: "0.05%", quartileRank: "良好" },
  { period: "近1月", stageGrowth: "-0.50%", peerRank: "300|456", rank: "300", sc: "456", peerAverage: "-0.20%", hs300: "-0.10%", quartileRank: "不佳" },
];

function makeFetch(payload = PERIODS) {
  return vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ code: "001001", periods: payload, cached: false }),
  }));
}

describe("FundDetailDrawer", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", makeFetch());
  });
  afterEach(() => vi.unstubAllGlobals());

  it("renders fund name as title and code as description", () => {
    render(
      <FundDetailDrawer open={true} onOpenChange={() => {}} code="001001" name="华夏成长" />,
    );
    expect(screen.getByText("华夏成长")).toBeTruthy();
    expect(screen.getByText("001001")).toBeTruthy();
  });

  it("shows an external link to eastmoney", () => {
    render(
      <FundDetailDrawer open={true} onOpenChange={() => {}} code="001001" name="华夏成长" />,
    );
    const link = screen.getByRole("link", { name: /eastmoney|天天基金|详情/i }) ?? document.querySelector('a[href*="fund.eastmoney.com/001001"]');
    expect(link).toBeTruthy();
    expect(link.href).toBe("https://fund.eastmoney.com/001001.html");
  });

  it("shows holding summary when holding provided", () => {
    render(
      <FundDetailDrawer
        open={true}
        onOpenChange={() => {}}
        code="001001"
        name="华夏成长"
        holding={{ assetValue: "1234.56", constantProfit: "100.00", constantProfitRate: "8.8%", dailyProfit: "12.50" }}
      />,
    );
    expect(screen.getByText("1,234.56")).toBeTruthy();
    expect(screen.getByText("100.00")).toBeTruthy();
  });

  it("fetches and renders the performance table with periods", async () => {
    render(
      <FundDetailDrawer open={true} onOpenChange={() => {}} code="001001" name="华夏成长" />,
    );
    await waitFor(() => expect(screen.getAllByText("近1周").length).toBeGreaterThan(0));
    expect(screen.getAllByText("近1月").length).toBeGreaterThan(0);
    expect(screen.getByText("0.22%")).toBeTruthy();
  });

  it("renders stage growth bars from periods", async () => {
    render(
      <FundDetailDrawer open={true} onOpenChange={() => {}} code="001001" name="华夏成长" />,
    );
    await waitFor(() => expect(screen.getByTestId("growth-bars")).toBeTruthy());
  });
});
