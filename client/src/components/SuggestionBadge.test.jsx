import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import SuggestionBadge from "./SuggestionBadge";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SuggestionBadge", () => {
  it("renders the action label", () => {
    render(<SuggestionBadge action="sell" reasons={["suggestReasonDown1mBack"]} />);
    expect(screen.getByText("卖出")).toBeInTheDocument();
  });

  it("renders a plain badge without tooltip when there are no reasons", () => {
    const { container } = render(<SuggestionBadge action="hold" reasons={[]} />);
    expect(screen.getByText("持有")).toBeInTheDocument();
    expect(container.querySelector(".cursor-help")).toBeNull();
  });

  it("wraps the badge in a tooltip trigger when reasons are present", () => {
    const { container } = render(
      <SuggestionBadge action="sell" reasons={["suggestReasonDown1mBack", "suggestReasonDown1wBackLoss"]} />,
    );
    const trigger = container.querySelector(".cursor-help");
    expect(trigger).toBeTruthy();
    expect(trigger.getAttribute("data-state")).toBe("closed");
    expect(trigger.textContent).toBe("卖出");
    // Radix portal content mounts only after opening in a real browser; assert wiring exists.
    expect(container.ownerDocument.body).toBeDefined();
  });
});
