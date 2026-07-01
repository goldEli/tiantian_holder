import { useState } from "react";
import { fmtMoney, moneyVal, dailyFmt } from "../utils";
import { useI18n } from "../i18n.js";
import DataTable from "./ui/data-table";
import FundCodeLink from "./FundCodeLink";
import FundDetailDrawer from "./FundDetailDrawer";
import { PercentileBar } from "./ui/charts";
import SuggestionBadge from "./SuggestionBadge";
import { useMarketTrend } from "../hooks/useMarketTrend";
import { suggestHolding } from "../suggestions";

export function rankPct(rank, sc) {
  if (!rank || !sc) return 9999;
  const rn = parseInt(rank);
  const sn = parseInt(sc);
  if (!Number.isFinite(rn) || !Number.isFinite(sn) || sn === 0) return 9999;
  return rn / sn;
}

// 阶段涨幅数值：缺失排序到末尾（desc 时返回 -Infinity）。
function growthNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : -Infinity;
}

function growthFmt(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "--";
  return (n > 0 ? "+" : "") + n.toFixed(2) + "%";
}

function GrowthCell({ value }) {
  const n = Number(value);
  const cls = n > 0 ? "text-profit" : n < 0 ? "text-loss" : "";
  return <span className={cls}><Glyph v={n} />{growthFmt(value)}</span>;
}

function Glyph({ v }) {
  if (v == null || Number.isNaN(v) || v === 0) return null;
  return v > 0 ? <span className="mr-0.5 text-profit">▲</span> : <span className="mr-0.5 text-loss">▼</span>;
}

export default function FundTable({ list, ranks }) {
  const { t } = useI18n();
  const { trend } = useMarketTrend();
  const [selected, setSelected] = useState(null);
  const funds = (list || []).filter((f) => f.ptype === "fund");

  if (!funds.length) {
    return <div className="py-12 text-center text-muted-foreground">{t("noFundHoldings")}</div>;
  }

  const columns = [
    {
      accessorKey: "fundName",
      header: t("fundName"),
      size: 260,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setSelected(row.original)}
          className="text-left font-medium text-foreground underline-offset-2 hover:underline"
          title={t("fundDetail")}
        >
          {row.original.fundName}
        </button>
      ),
    },
    {
      accessorKey: "fundCode",
      header: t("code"),
      size: 100,
      cell: ({ getValue }) => <FundCodeLink code={getValue()} />,
    },
    {
      accessorKey: "assetValue",
      header: t("holdingAmount"),
      size: 120,
      meta: { align: "right" },
      cell: ({ getValue }) => <span>{fmtMoney(getValue())}</span>,
    },
    {
      accessorKey: "constantProfit",
      header: t("totalProfit"),
      size: 120,
      meta: { align: "right" },
      cell: ({ getValue }) => {
        const raw = getValue();
        const v = moneyVal(raw);
        const cls = v > 0 ? "text-profit" : v < 0 ? "text-loss" : "";
        return <span className={cls}><Glyph v={v} />{fmtMoney(raw)}</span>;
      },
    },
    {
      accessorKey: "constantProfitRate",
      header: t("totalProfitRate"),
      size: 100,
      meta: { align: "right" },
      sortingFn: (a, b) =>
        parseFloat(String(a.original.constantProfitRate).replace("%", "")) -
        parseFloat(String(b.original.constantProfitRate).replace("%", "")),
      cell: ({ getValue }) => {
        const v = getValue();
        const n = parseFloat(String(v).replace("%", ""));
        const cls = n > 0 ? "text-profit" : n < 0 ? "text-loss" : "";
        return <span className={cls}><Glyph v={n} />{v}</span>;
      },
    },
    {
      id: "rank1w",
      header: t("oneWeekRank"),
      size: 140,
      meta: { align: "right" },
      sortDescFirst: false,
      accessorFn: (row) => rankPct(ranks?.[row.fundCode]?.rank1w, ranks?.[row.fundCode]?.sc1w),
      cell: ({ row }) => {
        const code = row.original.fundCode;
        const rk = ranks?.[code]?.rank1w;
        const sc = ranks?.[code]?.sc1w;
        return <PercentileBar rank={rk} sc={sc} />;
      },
    },
    {
      id: "rank",
      header: t("oneMonthRank"),
      size: 140,
      meta: { align: "right" },
      sortDescFirst: false,
      accessorFn: (row) => rankPct(ranks?.[row.fundCode]?.rank, ranks?.[row.fundCode]?.sc),
      cell: ({ row }) => {
        const code = row.original.fundCode;
        const rk = ranks?.[code]?.rank;
        const sc = ranks?.[code]?.sc;
        return <PercentileBar rank={rk} sc={sc} />;
      },
    },
    {
      id: "growth1w",
      header: t("oneWeekGrowth"),
      size: 110,
      meta: { align: "right" },
      sortDescFirst: true,
      accessorFn: (row) => growthNum(ranks?.[row.fundCode]?.growth1w),
      cell: ({ row }) => <GrowthCell value={ranks?.[row.original.fundCode]?.growth1w} />,
    },
    {
      id: "growth1m",
      header: t("oneMonthGrowth"),
      size: 110,
      meta: { align: "right" },
      sortDescFirst: true,
      accessorFn: (row) => growthNum(ranks?.[row.fundCode]?.growth1m),
      cell: ({ row }) => <GrowthCell value={ranks?.[row.original.fundCode]?.growth1m} />,
    },
    {
      id: "suggestion",
      header: t("suggestionCol"),
      size: 100,
      cell: ({ row }) => {
        const s = suggestHolding(row.original, ranks, trend);
        return <SuggestionBadge action={s.action} reasons={s.reasons} />;
      },
    },
    {
      accessorKey: "dailyProfit",
      header: t("dailyProfit"),
      size: 110,
      meta: { align: "right" },
      cell: ({ getValue }) => {
        const raw = getValue();
        const v = moneyVal(raw);
        const cls = v > 0 ? "text-profit" : v < 0 ? "text-loss" : "";
        return <span className={cls}><Glyph v={v} />{dailyFmt(raw)}</span>;
      },
    },
  ];

  return (
    <>
      <DataTable columns={columns} data={funds} searchPlaceholder={t("searchFund")} exportFilename="fund-holdings.csv" />
      <FundDetailDrawer
        open={!!selected}
        onOpenChange={(v) => { if (!v) setSelected(null); }}
        code={selected?.fundCode}
        name={selected?.fundName}
        holding={selected || undefined}
        ranks={ranks}
        trend={trend}
      />
    </>
  );
}
