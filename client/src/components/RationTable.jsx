import { fmtMoney } from "../utils";
import { useI18n } from "../i18n.js";
import DataTable from "./ui/data-table";
import FundCodeLink from "./FundCodeLink";
import { PercentileBar } from "./ui/charts";
import SuggestionBadge from "./SuggestionBadge";
import { useMarketTrend } from "../hooks/useMarketTrend";
import { suggestRation } from "../suggestions";

function Glyph({ v }) {
  if (v == null || Number.isNaN(v) || v === 0) return null;
  return v > 0 ? <span className="mr-0.5 text-profit">▲</span> : <span className="mr-0.5 text-loss">▼</span>;
}

function isNil(v) {
  return v == null || v === "null" || v === "";
}

function amountText(it) {
  if (!isNil(it.amountMin) && !isNil(it.amountMax)) {
    return it.amountMin + "~" + it.amountMax;
  }
  return !isNil(it.amount) ? it.amount : "--";
}

function profitClass(v) {
  if (v == null || v === "") return "";
  const n = parseFloat(v);
  if (isNaN(n)) return "";
  return n > 0 ? "text-profit" : n < 0 ? "text-loss" : "";
}

function profitFmt(v) {
  if (v == null || v === "") return "--";
  const n = parseFloat(v);
  if (isNaN(n)) return "--";
  return (n > 0 ? "+" : "") + fmtMoney(v);
}

function rateFmt(v) {
  if (v == null || v === "") return "--";
  const n = parseFloat(v);
  if (isNaN(n)) return "--";
  return (n > 0 ? "+" : "") + n.toFixed(2) + "%";
}

function rankPct(rank, sc) {
  if (!rank || !sc) return 9999;
  const rn = parseInt(rank);
  const sn = parseInt(sc);
  if (!Number.isFinite(rn) || !Number.isFinite(sn) || sn === 0) return 9999;
  return rn / sn;
}

function growthNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : -Infinity;
}

function growthFmt(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "--";
  return (n > 0 ? "+" : "") + n.toFixed(2) + "%";
}

export default function RationTable({ items, stateLabel, ranks }) {
  const { t } = useI18n();
  const { trend } = useMarketTrend();
  if (!items?.length) {
    return <div className="py-12 text-center text-muted-foreground">{t("noStateRationPlans", { state: stateLabel })}</div>;
  }

  const byPlanId = new Map(items.map((it) => [it.planId, it]));

  const columns = [
    {
      accessorKey: "productName",
      header: t("productName"),
      size: 220,
      cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
    },
    {
      accessorKey: "productCode",
      header: t("productCode"),
      size: 100,
      cell: ({ getValue }) => <FundCodeLink code={getValue()} />,
    },
    {
      accessorKey: "bizName",
      header: t("bizType"),
      size: 100,
      cell: ({ getValue }) => (
        <span className="inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
          {getValue() || "--"}
        </span>
      ),
    },
    {
      id: "amount",
      header: t("rationAmount"),
      size: 120,
      meta: { align: "right" },
      accessorFn: (row) => amountText(row),
    },
    {
      accessorKey: "periodType",
      header: t("period"),
      size: 80,
      cell: ({ getValue }) => <span>{getValue() || "--"}</span>,
    },
    {
      accessorKey: "successTimes",
      header: t("successTimes"),
      size: 100,
      meta: { align: "right" },
      accessorFn: (row) => parseInt(row.successTimes) || 0,
      cell: ({ getValue }) => <span>{getValue()}</span>,
    },
    {
      accessorKey: "cumulativeAmount",
      header: t("cumulativeAmount"),
      size: 120,
      meta: { align: "right" },
      accessorFn: (row) => parseFloat(row.cumulativeAmount) || 0,
      cell: ({ getValue }) => <span>{fmtMoney(getValue())}</span>,
    },
    {
      accessorKey: "profit",
      header: t("profit"),
      size: 110,
      meta: { align: "right" },
      accessorFn: (row) => parseFloat(row.profit) || 0,
      cell: ({ row }) => {
        const it = byPlanId.get(row.original.planId);
        const n = parseFloat(it?.profit);
        return <span className={profitClass(it?.profit)}><Glyph v={n} />{profitFmt(it?.profit)}</span>;
      },
    },
    {
      accessorKey: "profitRate",
      header: t("profitRate"),
      size: 110,
      meta: { align: "right" },
      accessorFn: (row) => parseFloat(row.profitRate) || 0,
      cell: ({ row }) => {
        const it = byPlanId.get(row.original.planId);
        const n = parseFloat(it?.profitRate);
        return <span className={profitClass(it?.profitRate)}><Glyph v={n} />{rateFmt(it?.profitRate)}</span>;
      },
    },
    {
      id: "rank1w",
      header: t("oneWeekRank"),
      size: 140,
      meta: { align: "right" },
      accessorFn: (row) => rankPct(ranks?.[row.productCode]?.rank1w, ranks?.[row.productCode]?.sc1w),
      cell: ({ row }) => {
        const code = row.original.productCode;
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
      accessorFn: (row) => rankPct(ranks?.[row.productCode]?.rank, ranks?.[row.productCode]?.sc),
      cell: ({ row }) => {
        const code = row.original.productCode;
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
      accessorFn: (row) => growthNum(ranks?.[row.productCode]?.growth1w),
      cell: ({ row }) => {
        const v = ranks?.[row.original.productCode]?.growth1w;
        const n = Number(v);
        return <span className={profitClass(n)}><Glyph v={n} />{growthFmt(v)}</span>;
      },
    },
    {
      id: "growth1m",
      header: t("oneMonthGrowth"),
      size: 110,
      meta: { align: "right" },
      sortDescFirst: true,
      accessorFn: (row) => growthNum(ranks?.[row.productCode]?.growth1m),
      cell: ({ row }) => {
        const v = ranks?.[row.original.productCode]?.growth1m;
        const n = Number(v);
        return <span className={profitClass(n)}><Glyph v={n} />{growthFmt(v)}</span>;
      },
    },
    {
      id: "suggestion",
      header: t("suggestionCol"),
      size: 100,
      cell: ({ row }) => {
        const s = suggestRation(row.original, ranks, trend);
        return <SuggestionBadge action={s.action} reasons={s.reasons} />;
      },
    },
    {
      accessorKey: "nextDeductDate",
      header: t("nextRationDate"),
      size: 120,
      cell: ({ getValue }) => <span>{getValue() || "--"}</span>,
    },
    {
      accessorKey: "planType",
      header: t("planType"),
      size: 100,
      cell: ({ getValue }) => <span>{getValue() || "--"}</span>,
    },
  ];

  return <DataTable columns={columns} data={items} searchPlaceholder={t("searchRation")} pageSize={50} exportFilename="ration-plans.csv" />;
}
