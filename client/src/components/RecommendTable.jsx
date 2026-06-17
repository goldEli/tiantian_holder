import { escHtml } from "../utils";
import { useI18n } from "../i18n.js";
import DataTable from "./ui/data-table";
import FundCodeLink from "./FundCodeLink";

function rankClass(rank, sc) {
  if (!rank || !sc) return "text-muted-foreground";
  const pct = (parseInt(rank) / parseInt(sc)) * 100;
  if (pct <= 20) return "text-profit font-semibold";
  if (pct <= 50) return "text-primary";
  return "text-muted-foreground";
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
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.fundName}
          <span className="ml-2 inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
            {t("fund")}
          </span>
        </span>
      ),
    },
    {
      accessorKey: "fundCode",
      header: t("code"),
      size: 100,
      cell: ({ getValue }) => <FundCodeLink code={getValue()} />,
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
      size: 120,
      meta: { align: "right" },
      accessorFn: (row) => parseFloat(row.syl),
      cell: ({ getValue }) => (
        <span className={sylClass(getValue())}>{sylFmt(getValue())}</span>
      ),
    },
    {
      id: "rank",
      header: t("periodRank", { period: periodLabel }),
      size: 120,
      meta: { align: "right" },
      accessorFn: (row) => rankPctVal(row.rank, row.sc),
      cell: ({ row }) => {
        const it = byCode.get(row.original.fundCode);
        const txt = it?.rank && it?.sc ? `${it.rank}/${it.sc}` : "--";
        return <span className={rankClass(it?.rank, it?.sc)}>{txt}</span>;
      },
    },
    {
      accessorKey: "fundLevel",
      header: t("rating"),
      size: 70,
      meta: { align: "right" },
      cell: ({ getValue }) => <span>{getValue() || "--"}</span>,
    },
    {
      accessorKey: "riskLevel",
      header: t("risk"),
      size: 70,
      meta: { align: "right" },
      cell: ({ getValue }) => (
        <span>{getValue() ? t("risk" + getValue()) || getValue() : "--"}</span>
      ),
    },
  ];

  return <DataTable columns={columns} data={items} searchPlaceholder={t("searchFund")} pageSize={50} />;
}
