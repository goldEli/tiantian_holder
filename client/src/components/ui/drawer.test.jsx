import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Drawer } from "./drawer";

describe("Drawer", () => {
  it("renders nothing when closed", () => {
    render(
      <Drawer open={false} onOpenChange={() => {}} title="t">
        <div>drawer body</div>
      </Drawer>,
    );
    expect(screen.queryByText("drawer body")).toBeNull();
  });

  it("renders title and children when open", () => {
    render(
      <Drawer open={true} onOpenChange={() => {}} title="基金详情">
        <div>drawer body</div>
      </Drawer>,
    );
    expect(screen.getByText("基金详情")).toBeTruthy();
    expect(screen.getByText("drawer body")).toBeTruthy();
  });

  it("calls onOpenChange(false) when close button clicked", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Drawer open={true} onOpenChange={onOpenChange} title="t" closeLabel="关闭" />,
    );
    const btn = screen.getByLabelText("关闭");
    await user.click(btn);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
