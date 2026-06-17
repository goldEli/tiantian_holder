import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "./ui/button";
import { useI18n } from "../i18n.js";

export default function ErrorState({ message, onRetry }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <AlertCircle className="h-8 w-8 text-destructive" />
      <div className="space-y-1">
        <p className="text-sm font-medium">{t("loadFailed")}</p>
        {message && <p className="text-xs text-muted-foreground">{message}</p>}
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
          {t("retry")}
        </Button>
      )}
    </div>
  );
}
