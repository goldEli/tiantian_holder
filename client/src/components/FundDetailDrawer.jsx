import { useEffect } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { Drawer } from "./ui/drawer";
import PerformanceTable from "./PerformanceTable";
import { PercentileBar } from "./ui/charts";
import SuggestionBadge from "./SuggestionBadge";
import { useFundPerformance } from "../hooks/useFundPerformance";
import { useI18n } from "../i18n.js";
import { suggestHolding } from "../suggestions";
import { fmtMoney, moneyVal, dailyFmt } from "../utils";

// 解析阶段涨幅字符串为数值(用于成长条)。
function growthNum(v) {
  const n = parseFloat(String(v || "").replace("%", "").trim());
  return Number.isFinite(n) ? n : null;
}

function GrowthBars({ periods }) {
  const rows = (periods || [])
    .map((p) => ({ period: p.period, value: growthNum(p.stageGrowth) }))
    .filter((r) => r.value != null);
  if (!rows.length) return null;
  const maxAbs = Math.max(...rows.map((r) => Math.abs(r.value)), 0.01);
  return (
    <div data-testid="growth-bars" className="space-y-1.5">
      {rows.map((r) => {
        const pct = Math.min(50, (Math.abs(r.value) / maxAbs) * 50);
        const pos = r.value >= 0;
        return (
          <div key={r.period} className="flex items-center gap-2 text-xs">
            <span className="w-12 shrink-0 text-muted-foreground">{r.period}</span>
            <span className="relative flex h-3 flex-1 items-center">
              <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-y-1/2 bg-border" />
              {pos ? (
                <span className="absolute left-1/2 h-3 rounded-sm bg-profit" style={{ width: `${pct}%` }} />
              ) : (
                <span className="absolute right-1/2 h-3 rounded-sm bg-loss" style={{ width: `${pct}%` }} />
              )}
            </span>
            <span className={"w-14 shrink-0 text-right tabular-nums " + (pos ? "text-profit" : "text-loss")}>
              {r.value > 0 ? "+" : ""}
              {r.value.toFixed(2)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}

function HoldingSummary({ holding, ranks, trend }) {
  const { t } = useI18n();
  if (!holding) return null;
  const profit = moneyVal(holding.constantProfit);
  const daily = moneyVal(holding.dailyProfit);
  const suggestion = suggestHolding(holding, ranks, trend);
  const rows = [
    { label: t("holdingAmount"), value: fmtMoney(holding.assetValue) },
    { label: t("totalProfit"), value: fmtMoney(holding.constantProfit), cls: profit > 0 ? "text-profit" : profit < 0 ? "text-loss" : "" },
    { label: t("totalProfitRate"), value: holding.constantProfitRate },
    { label: t("dailyProfit"), value: dailyFmt(holding.dailyProfit), cls: daily > 0 ? "text-profit" : daily < 0 ? "text-loss" : "" },
  ];
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {rows.map((r) => (
          <div key={r.label} className="rounded-lg border bg-muted/30 px-3 py-2">
            <div className="text-[11px] text-muted-foreground">{r.label}</div>
            <div className={"mt-0.5 text-sm font-semibold tabular-nums " + (r.cls || "")}>{r.value || "--"}</div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <SuggestionBadge action={suggestion.action} reasons={suggestion.reasons} />
      </div>
    </div>
  );
}

export default function FundDetailDrawer({ open, onOpenChange, code, name, holding, ranks, trend }) {
  const { t } = useI18n();
  const { loading, data, error, fetchOne } = useFundPerformance();

  useEffect(() => {
    if (open && code) fetchOne(code);
  }, [open, code, fetchOne]);

  const periods = data?.periods;
  const oneMonth = periods?.find((p) => p.period === "近1月");

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={name || code || t("fundDetail")}
      description={code}
      closeLabel={t("close")}
    >
      <div className="space-y-4">
        <a
          className="inline-flex items-center gap-1 text-xs text-primary underline-offset-2 hover:underline"
          href={code ? `https://fund.eastmoney.com/${code}.html` : "#"}
          target="_blank"
          rel="noreferrer"
        >
          {t("viewOnEastmoney")}
          <ExternalLink className="h-3 w-3" />
        </a>

        {holding && <HoldingSummary holding={holding} ranks={ranks} trend={trend} />}

        {oneMonth?.rank && oneMonth?.sc && (
          <div className="rounded-lg border px-3 py-2">
            <div className="mb-1 text-[11px] text-muted-foreground">{t("oneMonthRank")}</div>
            <PercentileBar rank={oneMonth.rank} sc={oneMonth.sc} />
          </div>
        )}

        <div>
          <div className="mb-2 text-xs font-semibold text-muted-foreground">{t("perfStageGrowth")}</div>
          {periods?.length ? <GrowthBars periods={periods} /> : null}
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold text-muted-foreground">{t("perfTitle", { code })}</div>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {t("perfLoading")}
            </div>
          ) : error ? (
            <div className="py-6 text-center text-xs text-destructive">{t("perfError")}</div>
          ) : periods?.length ? (
            <PerformanceTable periods={periods} />
          ) : (
            <div className="py-6 text-center text-xs text-muted-foreground">{t("perfNoData")}</div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
