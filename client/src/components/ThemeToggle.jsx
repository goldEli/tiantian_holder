import { useTheme } from "../hooks/useTheme";

const ICONS = { auto: "🌓", light: "☀️", dark: "🌙" };
const LABELS = { auto: "跟随系统", light: "浅色", dark: "深色" };

export default function ThemeToggle({ collapsed }) {
  const { theme, cycleTheme } = useTheme();
  return (
    <button
      onClick={cycleTheme}
      aria-label="切换主题"
      title={collapsed ? LABELS[theme] : undefined}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/50 transition-colors"
    >
      <span className="shrink-0 text-base">{ICONS[theme]}</span>
      {!collapsed && <span>{LABELS[theme]}</span>}
    </button>
  );
}
