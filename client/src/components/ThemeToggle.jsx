import { useTheme } from "../hooks/useTheme";

const LABELS = { auto: "🌓 跟随系统", light: "☀️ 浅色", dark: "🌙 深色" };

export default function ThemeToggle() {
  const { theme, cycleTheme } = useTheme();
  return (
    <button
      type="button"
      className="btn-theme"
      onClick={cycleTheme}
      aria-label="切换主题"
      data-theme-mode={theme}
    >
      {LABELS[theme]}
    </button>
  );
}
