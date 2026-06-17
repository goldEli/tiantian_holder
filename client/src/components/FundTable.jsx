import { fmtMoney, moneyVal, numClass, pctClass, dailyFmt } from "../utils";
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

function rankFmt(rank, sc) {
  if (!rank || !sc) return "--";
  return `${rank}/${sc}`;
}

export function rankPct(rank, sc) {
  if (!rank || !sc) return 9999;
  const rn = parseInt(rank);
  const sn = parseInt(sc);
  if (!Number.isFinite(rn) || !Number.isFinite(sn) || sn === 0) return 9999;
  return rn / sn;
}

export default function FundTable({ list, ranks }) {
  const { t } = useI18n();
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
        return <span className={cls}>{fmtMoney(raw)}</span>;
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
        return <span className={cls}>{v}</span>;
      },
    },
    {
      id: "rank",
      header: t("oneMonthRank"),
      size: 100,
      meta: { align: "right" },
      accessorFn: (row) => rankPct(ranks?.[row.fundCode]?.rank, ranks?.[row.fundCode]?.sc),
      cell: ({ row }) => {
        const code = row.original.fundCode;
        const rk = ranks?.[code]?.rank;
        const sc = ranks?.[code]?.sc;
        return <span className={rankClass(rk, sc)}>{rankFmt(rk, sc)}</span>;
      },
    },
    {
      accessorKey: "dailyProfit",
      header: t("dailyProfit"),
      size: 100,
      meta: { align: "right" },
      cell: ({ getValue }) => {
        const raw = getValue();
        const v = moneyVal(raw);
        const cls = v > 0 ? "text-profit" : v < 0 ? "text-loss" : "";
        return <span className={cls}>{dailyFmt(raw)}</span>;
      },
    },
  ];

  return <DataTable columns={columns} data={funds} searchPlaceholder={t("searchFund")} />;
}
