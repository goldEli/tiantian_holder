import { Languages } from "lucide-react";
import { useI18n } from "../i18n.js";

export default function LanguageToggle({ collapsed }) {
  const { t, toggleLocale } = useI18n();
  return (
    <button
      onClick={toggleLocale}
      aria-label={t("toggleLanguage")}
      title={collapsed ? t("language") : undefined}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/50 transition-colors"
    >
      <Languages className="h-4 w-4 shrink-0" />
      {!collapsed && <span>{t("language")}</span>}
    </button>
  );
}
