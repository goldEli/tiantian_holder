import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import LanguageToggle from "./LanguageToggle";
import { I18nProvider } from "../i18n.js";

describe("LanguageToggle", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("toggles between Chinese and English", () => {
    render(
      <I18nProvider>
        <LanguageToggle />
      </I18nProvider>
    );

    const button = screen.getByRole("button", { name: "切换语言" });
    expect(button).toHaveTextContent("English");

    fireEvent.click(button);
    expect(screen.getByRole("button", { name: "Toggle language" })).toHaveTextContent("中文");
    expect(localStorage.getItem("locale")).toBe("en-US");
  });
});
