import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import TrendChart from "./TrendChart";

const series = (start) =>
  Array.from({ length: 5 }, (_, i) => ({ date: `2026-06-${String(i + 1).padStart(2, "0")}`, close: start + i }));

describe("TrendChart", () => {
  it("renders placeholder when no series", () => {
    render(<TrendChart trend="unknown" />);
    expect(screen.getByText("暂无趋势数据，请先同步指数")).toBeInTheDocument();
  });

  it("renders both index lines and trend label for an uptrend", () => {
    const { container } = render(
      <TrendChart
        trend="up"
        hs300Change20d={5.2}
        zz500Change20d={-1.3}
        hs300Series={series(100)}
        zz500Series={series(200)}
      />,
    );
    expect(screen.getByText("大盘上涨趋势")).toBeInTheDocument();
    expect(screen.getAllByText(/沪深300/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/中证500/).length).toBeGreaterThan(0);
    expect(screen.getByText(/\+5\.20%/)).toBeInTheDocument();
    expect(screen.getByText(/-1\.30%/)).toBeInTheDocument();
    // ResponsiveContainer does not measure in jsdom, so assert the chart host is mounted instead.
    expect(container.querySelector(".h-56")).toBeTruthy();
  });

  it("renders downtrend label", () => {
    render(
      <TrendChart trend="down" hs300Change20d={-3.1} zz500Change20d={-2.0} hs300Series={series(100)} zz500Series={series(100)} />,
    );
    expect(screen.getByText("大盘下跌趋势")).toBeInTheDocument();
  });

  it("renders unknown trend label when trend is unknown", () => {
    render(<TrendChart trend="unknown" hs300Change20d={null} zz500Change20d={null} hs300Series={series(100)} zz500Series={series(100)} />);
    expect(screen.getByText("大盘趋势不明")).toBeInTheDocument();
  });
});
