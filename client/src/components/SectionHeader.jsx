import { RefreshCw } from "lucide-react";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { useI18n } from "../i18n.js";

export default function SectionHeader({ title, subtitle, syncing, progress, statusText, syncLabel, onSync }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {syncing && <Progress value={progress} className="w-32" />}
        {statusText && <span className="text-xs text-muted-foreground">{statusText}</span>}
        <Button size="sm" onClick={onSync} disabled={syncing}>
          <RefreshCw className={"mr-1.5 h-3.5 w-3.5 " + (syncing ? "animate-spin" : "")} />
          {syncing ? t("syncing") : syncLabel}
        </Button>
      </div>
    </div>
  );
}
