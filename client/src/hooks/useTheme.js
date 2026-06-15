import { useEffect, useState, useCallback } from "react";

const STORAGE_KEY = "theme";
const VALID = ["light", "dark", "auto"];

function readStored() {
  if (typeof localStorage === "undefined") return "auto";
  const v = localStorage.getItem(STORAGE_KEY);
  return VALID.includes(v) ? v : "auto";
}

function getSystemDark() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyTheme(mode, root = typeof document !== "undefined" ? document.documentElement : null) {
  if (!root) return;
  if (mode === "dark" || (mode === "auto" && getSystemDark())) {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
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

  useEffect(() => {
    if (theme !== "auto") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyTheme("auto");
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  const cycleTheme = useCallback(() => {
    setTheme((t) => (t === "auto" ? "light" : t === "light" ? "dark" : "auto"));
  }, []);

  return { theme, setTheme, cycleTheme };
}
