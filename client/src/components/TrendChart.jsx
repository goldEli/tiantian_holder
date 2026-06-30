import { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { useI18n } from "../i18n.js";

const HS300_COLOR = "var(--color-chart-1, #2563eb)";
const ZZ500_COLOR = "var(--color-chart-2, #f59e0b)";

const TREND_STYLE = {
  up: { key: "trendUp", cls: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  down: { key: "trendDown", cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  unknown: { key: "trendUnknown", cls: "bg-muted text-muted-foreground" },
};

function fmtPct(v) {
  if (v == null || Number.isNaN(v)) return "--";
  return (v > 0 ? "+" : "") + v.toFixed(2) + "%";
}

function profitClass(v) {
  if (v == null) return "text-muted-foreground";
  return v > 0 ? "text-profit" : v < 0 ? "text-loss" : "text-muted-foreground";
}

function shortDate(d) {
  // "2026-06-15" -> "06-15"
  const m = String(d || "").match(/(\d{2})-(\d{2})$/);
  return m ? `${m[1]}-${m[2]}` : d;
}

// 将两条序列按日期对齐为 [{date, hs300, zz500}]
function mergeSeries(hs300, zz500) {
  const map = new Map();
  for (const p of hs300 || []) {
    if (!map.has(p.date)) map.set(p.date, { date: p.date });
    map.get(p.date).hs300 = p.close;
  }
  for (const p of zz500 || []) {
    if (!map.has(p.date)) map.set(p.date, { date: p.date });
    map.get(p.date).zz500 = p.close;
  }
  return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

export default function TrendChart({ trend, hs300Change20d, zz500Change20d, hs300Series, zz500Series }) {
  const { t } = useI18n();
  const data = useMemo(() => mergeSeries(hs300Series, zz500Series), [hs300Series, zz500Series]);
  const style = TREND_STYLE[trend] || TREND_STYLE.unknown;

  if (!data.length) {
    return (
      <div className="rounded-xl border bg-card p-4">
        <div className="py-8 text-center text-sm text-muted-foreground">{t("noTrendData")}</div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-sm font-semibold ${style.cls}`}>
          {t(style.key)}
        </span>
        <span className="text-xs text-muted-foreground">{t("trendSubtitle20d")}</span>
        <div className="ml-auto flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: HS300_COLOR }} />
            <span className="text-muted-foreground">沪深300</span>
            <span className={`tabular-nums font-medium ${profitClass(hs300Change20d)}`}>{fmtPct(hs300Change20d)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: ZZ500_COLOR }} />
            <span className="text-muted-foreground">中证500</span>
            <span className={`tabular-nums font-medium ${profitClass(zz500Change20d)}`}>{fmtPct(zz500Change20d)}</span>
          </span>
        </div>
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border, #e5e7eb)" vertical={false} />
            <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 10, fill: "var(--color-muted-foreground, #94a3b8)" }} tickLine={false} axisLine={false} minTickGap={16} />
            <YAxis hide domain={["auto", "auto"]} />
            <Tooltip
              contentStyle={{ fontSize: 11, borderRadius: 6, border: "1px solid var(--color-border, #e5e7eb)" }}
              labelFormatter={shortDate}
            />
            <Legend formatter={() => null} />
            <Line type="monotone" dataKey="hs300" name="沪深300" stroke={HS300_COLOR} dot={false} strokeWidth={1.8} connectNulls />
            <Line type="monotone" dataKey="zz500" name="中证500" stroke={ZZ500_COLOR} dot={false} strokeWidth={1.8} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
