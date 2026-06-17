import { fmtMoney } from "../utils";
import { useI18n } from "../i18n.js";
import DataTable from "./ui/data-table";
import FundCodeLink from "./FundCodeLink";

export default function HqbTable({ hqb }) {
  const { t } = useI18n();
  if (!hqb || !hqb.holds?.length) {
    return <div className="py-12 text-center text-muted-foreground">{t("noHqbHoldings")}</div>;
  }

  const numCol = (key, header, size, cellFn) => ({
    accessorKey: key,
    header,
    size,
    meta: { align: "right" },
    cell: cellFn || (({ getValue }) => <span>{fmtMoney(getValue())}</span>),
  });

  const columns = [
    {
      accessorKey: "fundName",
      header: t("fundName"),
      size: 250,
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.fundName}
          <span className="ml-2 inline-flex items-center rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
            {t("hqb")}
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
    numCol("assetValue", t("totalShares"), 120),
    numCol("availableVol", t("withdrawableShares"), 120),
    numCol("currentRealBalance", t("availableShares"), 120),
    numCol("unpaidProfit", t("unpaidProfit"), 100),
    numCol("unitAccrual", t("unitAccrual"), 90, ({ getValue }) => <span>{getValue()}</span>),
    numCol("annual7D", t("annual7d"), 90, ({ getValue }) => <span>{getValue()}%</span>),
    {
      accessorKey: "navDate",
      header: t("navDate"),
      size: 100,
    },
  ];

  return <DataTable columns={columns} data={hqb.holds} searchPlaceholder={t("searchHqb")} />;
}
