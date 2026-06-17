import { useTheme } from "../hooks/useTheme";
import { useI18n } from "../i18n.js";

const ICONS = { auto: "🌓", light: "☀️", dark: "🌙" };
const LABEL_KEYS = { auto: "autoTheme", light: "lightTheme", dark: "darkTheme" };

export default function ThemeToggle({ collapsed }) {
  const { theme, cycleTheme } = useTheme();
  const { t } = useI18n();
  const label = t(LABEL_KEYS[theme]);
  return (
    <button
      onClick={cycleTheme}
      aria-label={t("toggleTheme")}
      title={collapsed ? label : undefined}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/50 transition-colors"
    >
      <span className="shrink-0 text-base">{ICONS[theme]}</span>
      {!collapsed && <span>{label}</span>}
    </button>
  );
}
