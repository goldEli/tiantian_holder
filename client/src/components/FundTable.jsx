import { fmtMoney, moneyVal, numClass, pctClass, dailyFmt } from "../utils";
import DataTable from "./ui/data-table";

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
  const funds = (list || []).filter((f) => f.ptype === "fund");

  if (!funds.length) {
    return <div className="py-12 text-center text-muted-foreground">暂无基金持仓</div>;
  }

  const columns = [
    {
      accessorKey: "fundName",
      header: "基金名称",
      size: 260,
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.fundName}
          <span className="ml-2 inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
            基金
          </span>
        </span>
      ),
    },
    {
      accessorKey: "fundCode",
      header: "代码",
      size: 100,
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-muted-foreground">{getValue()}</span>
      ),
    },
    {
      accessorKey: "assetValue",
      header: "持有金额",
      size: 120,
      cell: ({ getValue }) => (
        <span className="tabular-nums text-right block">{fmtMoney(getValue())}</span>
      ),
    },
    {
      accessorKey: "constantProfit",
      header: "累计收益",
      size: 120,
      cell: ({ getValue }) => {
        const raw = getValue();
        const v = moneyVal(raw);
        const cls = v > 0 ? "text-profit" : v < 0 ? "text-loss" : "";
        return <span className={`tabular-nums text-right block ${cls}`}>{fmtMoney(raw)}</span>;
      },
    },
    {
      accessorKey: "constantProfitRate",
      header: "累计收益率",
      size: 100,
      sortingFn: (a, b) =>
        parseFloat(String(a.original.constantProfitRate).replace("%", "")) -
        parseFloat(String(b.original.constantProfitRate).replace("%", "")),
      cell: ({ getValue }) => {
        const v = getValue();
        const n = parseFloat(String(v).replace("%", ""));
        const cls = n > 0 ? "text-profit" : n < 0 ? "text-loss" : "";
        return <span className={`tabular-nums text-right block ${cls}`}>{v}</span>;
      },
    },
    {
      id: "rank",
      header: "近1月排名",
      size: 100,
      accessorFn: (row) => rankPct(ranks?.[row.fundCode]?.rank, ranks?.[row.fundCode]?.sc),
      cell: ({ row }) => {
        const code = row.original.fundCode;
        const rk = ranks?.[code]?.rank;
        const sc = ranks?.[code]?.sc;
        return (
          <span className={`tabular-nums text-right block ${rankClass(rk, sc)}`}>
            {rankFmt(rk, sc)}
          </span>
        );
      },
    },
    {
      accessorKey: "dailyProfit",
      header: "日收益",
      size: 100,
      cell: ({ getValue }) => {
        const raw = getValue();
        const v = moneyVal(raw);
        const cls = v > 0 ? "text-profit" : v < 0 ? "text-loss" : "";
        return <span className={`tabular-nums text-right block ${cls}`}>{dailyFmt(raw)}</span>;
      },
    },
  ];

  return <DataTable columns={columns} data={funds} searchPlaceholder="搜索基金..." />;
}
