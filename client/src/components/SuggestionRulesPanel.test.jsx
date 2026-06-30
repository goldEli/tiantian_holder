import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SuggestionRulesPanel from "./SuggestionRulesPanel";

describe("SuggestionRulesPanel", () => {
  it("renders the title and is collapsed by default", () => {
    render(<SuggestionRulesPanel kind="holding" />);
    const toggle = screen.getByRole("button", { name: /操作建议规则/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("shows trend basis and threshold after expanding", () => {
    render(<SuggestionRulesPanel kind="holding" />);
    fireEvent.click(screen.getByRole("button", { name: /操作建议规则/ }));
    expect(screen.getByText(/沪深300 或 中证500 近20交易日涨跌幅/)).toBeInTheDocument();
    expect(screen.getByText(/同类排名百分位 > 50%/)).toBeInTheDocument();
  });

  it("lists holding rules with sell/sell-half actions", () => {
    render(<SuggestionRulesPanel kind="holding" />);
    fireEvent.click(screen.getByRole("button", { name: /操作建议规则/ }));
    expect(screen.getByText("下跌趋势")).toBeInTheDocument();
    expect(screen.getByText("上涨趋势")).toBeInTheDocument();
    expect(screen.getAllByText("卖出").length).toBeGreaterThan(0);
    expect(screen.getAllByText("卖出一半").length).toBeGreaterThan(0);
    expect(screen.getByText(/阶段涨幅规则/)).toBeInTheDocument();
    expect(screen.getByText(/无规则命中 → 持有/)).toBeInTheDocument();
  });

  it("lists ration rules with pause actions", () => {
    render(<SuggestionRulesPanel kind="ration" />);
    fireEvent.click(screen.getByRole("button", { name: /操作建议规则/ }));
    expect(screen.getAllByText("暂停定投").length).toBeGreaterThan(0);
    expect(screen.getByText(/无规则命中 → 继续/)).toBeInTheDocument();
  });
});
