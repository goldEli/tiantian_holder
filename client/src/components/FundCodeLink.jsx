import { Loader2 } from "lucide-react";
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "./ui/tooltip";
import { useFundPerformance } from "../hooks/useFundPerformance";
import { useI18n } from "../i18n.js";
import PerformanceTable from "./PerformanceTable";

function PerformanceCard({ code }) {
  const { t } = useI18n();
  const { loading, data, error, fetchOne } = useFundPerformance();

  const onOpen = () => {
    if (!data && !loading) fetchOne(code);
  };

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <a
            className="font-mono text-xs text-primary underline-offset-2 hover:underline"
            href={`https://fund.eastmoney.com/${code}.html`}
            target="_blank"
            rel="noreferrer"
            onPointerEnter={onOpen}
            onFocus={onOpen}
          >
            {code}
          </a>
        </TooltipTrigger>
        <TooltipContent side="top" className="w-[420px] max-w-[90vw] bg-popover p-0 text-popover-foreground shadow-lg">
          <div className="space-y-2 p-3">
            <div className="text-xs font-semibold">{t("perfTitle", { code })}</div>
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {t("perfLoading")}
              </div>
            ) : error ? (
              <div className="py-4 text-center text-xs text-destructive">{t("perfError")}</div>
            ) : data?.periods?.length ? (
              <PerformanceTable periods={data.periods} />
            ) : (
              <div className="py-4 text-center text-xs text-muted-foreground">{t("perfNoData")}</div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default function FundCodeLink({ code }) {
  if (!code) return <span className="font-mono text-xs text-muted-foreground">--</span>;
  if (!/^\d{6}$/.test(String(code))) {
    return (
      <a
        className="font-mono text-xs text-primary underline-offset-2 hover:underline"
        href={`https://fund.eastmoney.com/${code}.html`}
        target="_blank"
        rel="noreferrer"
      >
        {code}
      </a>
    );
  }
  return <PerformanceCard code={code} />;
}
