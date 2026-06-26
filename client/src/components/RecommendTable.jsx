import { useI18n } from "../i18n.js";
import DataTable from "./ui/data-table";
import FundCodeLink from "./FundCodeLink";
import { PercentileBar } from "./ui/charts";

function Glyph({ v }) {
  if (v == null || Number.isNaN(v) || v === 0) return null;
  return v > 0 ? <span className="mr-0.5 text-profit">▲</span> : <span className="mr-0.5 text-loss">▼</span>;
}

const RISK_CLASSES = {
  1: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  2: "bg-lime-100 text-lime-700 dark:bg-lime-900/30 dark:text-lime-400",
  3: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  4: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  5: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

function StarRating({ level }) {
  if (!level) return <span className="text-muted-foreground">--</span>;
  const n = parseInt(String(level).replace(/\D/g, "")) || 0;
  if (n <= 0) return <span className="text-muted-foreground">{level}</span>;
  return (
    <span className="inline-flex items-center gap-0.5 tabular-nums" title={level}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= n ? "text-amber-500" : "text-muted-foreground/30"}>★</span>
      ))}
    </span>
  );
}

function rankPctVal(rank, sc) {
  if (!rank || !sc) return 9999;
  const rn = parseInt(rank);
  const sn = parseInt(sc);
  if (!Number.isFinite(rn) || !Number.isFinite(sn) || sn === 0) return 9999;
  return rn / sn;
}

function sylClass(v) {
  const n = parseFloat(v);
  if (isNaN(n)) return "";
  return n > 0 ? "text-profit" : n < 0 ? "text-loss" : "";
}

function sylFmt(v) {
  if (v == null || v === "") return "--";
  const n = parseFloat(v);
  if (isNaN(n)) return "--";
  return (n > 0 ? "+" : "") + n.toFixed(2) + "%";
}

export default function RecommendTable({ items, periodLabel }) {
  const { t } = useI18n();
  if (!items?.length) {
    return <div className="py-12 text-center text-muted-foreground">{t("noPeriodRecommendData", { period: periodLabel })}</div>;
  }

  const byCode = new Map(items.map((it) => [it.fundCode, it]));

  const columns = [
    {
      accessorKey: "fundName",
      header: t("fundName"),
      size: 260,
      cell: ({ row }) => <span className="font-medium">{row.original.fundName}</span>,
    },
    {
      accessorKey: "fundCode",
      header: t("code"),
      size: 100,
      cell: ({ getValue }) => <FundCodeLink code={getValue()} />,
    },
    {
      accessorKey: "held",
      header: t("held"),
      size: 70,
      meta: { align: "center" },
      cell: ({ getValue }) => {
        const held = getValue();
        return (
          <span className={"inline-block " + (held ? "text-emerald-500" : "")} title={held ? t("held") : t("notHeld")}>
            {held ? "✅" : "⬜"}
          </span>
        );
      },
    },
    {
      accessorKey: "company",
      header: t("company"),
      size: 150,
      cell: ({ getValue }) => <span className="font-medium">{getValue() || "--"}</span>,
    },
    {
      accessorKey: "syl",
      header: t("periodReturn", { period: periodLabel }),
      size: 130,
      meta: { align: "right" },
      accessorFn: (row) => parseFloat(row.syl),
      cell: ({ getValue }) => (
        <span className={sylClass(getValue())}><Glyph v={getValue()} />{sylFmt(getValue())}</span>
      ),
    },
    {
      id: "rank",
      header: t("periodRank", { period: periodLabel }),
      size: 150,
      meta: { align: "right" },
      accessorFn: (row) => rankPctVal(row.rank, row.sc),
      cell: ({ row }) => {
        const it = byCode.get(row.original.fundCode);
        return <PercentileBar rank={it?.rank} sc={it?.sc} />;
      },
    },
    {
      accessorKey: "fundLevel",
      header: t("rating"),
      size: 110,
      meta: { align: "center" },
      cell: ({ getValue }) => <StarRating level={getValue()} />,
    },
    {
      accessorKey: "riskLevel",
      header: t("risk"),
      size: 80,
      meta: { align: "center" },
      cell: ({ getValue }) => {
        const v = getValue();
        if (!v) return <span className="text-muted-foreground">--</span>;
        const cls = RISK_CLASSES[v] || "bg-muted text-muted-foreground";
        return (
          <span className={"inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium " + cls}>
            {t("risk" + v) || v}
          </span>
        );
      },
    },
  ];

  return <DataTable columns={columns} data={items} searchPlaceholder={t("searchFund")} pageSize={50} exportFilename="recommend.csv" />;
}
