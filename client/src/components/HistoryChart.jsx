import { LineChart } from "./ui/charts";
import { Card } from "./ui/card";
import { Skeleton } from "./ui/skeleton";
import { useHistory } from "../hooks/useHistory";
import { useI18n } from "../i18n.js";
import { fmtMoney } from "../utils";

function shortDate(iso) {
  if (!iso || typeof iso !== "string") return "";
  const parts = iso.split("-");
  if (parts.length < 3) return iso;
  return `${parts[1]}-${parts[2]}`;
}

export default function HistoryChart({ refreshKey }) {
  const { t } = useI18n();
  const { points, loading } = useHistory(refreshKey);

  const chartPoints = points
    .map((p) => ({ label: shortDate(p.date), value: Number(p.total) || 0 }))
    .filter((p) => Number.isFinite(p.value));

  const last = points.at(-1);
  const first = points[0];
  const delta = last && first ? Number(last.total) - Number(first.total) : null;

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{t("historyTitle")}</h3>
        {delta != null && Number.isFinite(delta) && (
          <span className={"text-xs tabular-nums " + (delta > 0 ? "text-profit" : delta < 0 ? "text-loss" : "text-muted-foreground")}>
            {delta > 0 ? "+" : ""}{fmtMoney(delta)}
            <span className="ml-1 text-muted-foreground">{t("historySinceFirst")}</span>
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton className="h-[220px] w-full" />
      ) : (
        <LineChart
          points={chartPoints}
          emptyText={t("historyEmpty")}
          valueFmt={(v) => fmtMoney(v)}
        />
      )}
    </Card>
  );
}
