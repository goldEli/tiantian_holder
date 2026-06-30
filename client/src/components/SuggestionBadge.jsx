import { useI18n } from "../i18n.js";

const STYLES = {
  sell: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  sellHalf: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  pause: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  hold: "bg-muted text-muted-foreground",
  continue: "bg-muted text-muted-foreground",
};

const LABEL_KEY = {
  sell: "suggestSell",
  sellHalf: "suggestSellHalf",
  pause: "suggestPause",
  hold: "suggestHold",
  continue: "suggestContinue",
};

export default function SuggestionBadge({ action, reasons = [] }) {
  const { t } = useI18n();
  const label = t(LABEL_KEY[action] || "suggestHold");
  const title = reasons.length ? reasons.map((r) => t(r)).join("；") : "";
  return (
    <span
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium ${STYLES[action] || STYLES.hold}`}
      title={title}
    >
      {label}
    </span>
  );
}
