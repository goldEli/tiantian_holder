import { Loader2 } from "lucide-react";
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "./ui/tooltip";
import { useFundPerformance } from "../hooks/useFundPerformance";
import { useI18n } from "../i18n.js";

const ROWS = [
  { key: "stageGrowth", labelKey: "perfStageGrowth" },
  { key: "peerRank", labelKey: "perfPeerRank" },
  { key: "peerAverage", labelKey: "perfPeerAverage" },
  { key: "hs300", labelKey: "perfHs300" },
  { key: "quartileRank", labelKey: "perfQuartileRank" },
];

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
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b">
                      <th className="px-1.5 py-1 text-left font-medium text-muted-foreground"></th>
                      {data.periods.map((p) => (
                        <th key={p.period} className="whitespace-nowrap px-1.5 py-1 text-right font-medium text-muted-foreground">
                          {p.period}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ROWS.map(({ key, labelKey }) => (
                      <tr key={key} className="border-b last:border-0">
                        <td className="whitespace-nowrap px-1.5 py-1 text-left text-muted-foreground">{t(labelKey)}</td>
                        {data.periods.map((p) => (
                          <td
                            key={p.period}
                            className={
                              "whitespace-nowrap px-1.5 py-1 text-right tabular-nums " +
                              (key === "stageGrowth" || key === "peerAverage" || key === "hs300"
                                ? perfClass(p[key])
                                : key === "quartileRank"
                                ? quartileClass(p[key])
                                : "")
                            }
                          >
                            {p[key] || "--"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-4 text-center text-xs text-muted-foreground">{t("perfNoData")}</div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function perfClass(v) {
  if (v == null || v === "") return "";
  const n = parseFloat(String(v).replace("%", ""));
  if (isNaN(n)) return "";
  return n > 0 ? "text-profit" : n < 0 ? "text-loss" : "";
}

function quartileClass(v) {
  if (!v) return "";
  if (v.includes("优秀")) return "text-profit font-semibold";
  if (v.includes("良好")) return "text-primary";
  if (v.includes("不佳")) return "text-loss";
  return "text-muted-foreground";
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
