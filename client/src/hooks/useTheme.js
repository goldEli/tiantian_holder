import { useEffect, useState, useCallback } from "react";

const STORAGE_KEY = "theme";
const VALID = ["light", "dark", "auto"];

function readStored() {
  if (typeof localStorage === "undefined") return "auto";
  const v = localStorage.getItem(STORAGE_KEY);
  return VALID.includes(v) ? v : "auto";
}

export function applyTheme(mode, root = typeof document !== "undefined" ? document.documentElement : null) {
  if (!root) return;
  if (mode === "auto") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", mode);
  }
}

export function useTheme() {
  const [theme, setTheme] = useState(() => readStored());

  useEffect(() => {
    applyTheme(theme);
    if (typeof localStorage !== "undefined") {
      if (theme === "auto") localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, theme);
    }
  }, [theme]);

  const cycleTheme = useCallback(() => {
    setTheme((t) => (t === "auto" ? "light" : t === "light" ? "dark" : "auto"));
  }, []);

  return { theme, setTheme, cycleTheme };
}
