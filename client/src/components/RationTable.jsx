import { fmtMoney } from "../utils";
import DataTable from "./ui/data-table";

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

function rankClass(rank, sc) {
  if (!rank || !sc) return "text-muted-foreground";
  const pct = (parseInt(rank) / parseInt(sc)) * 100;
  if (pct <= 20) return "text-profit font-semibold";
  if (pct <= 50) return "text-primary";
  return "text-muted-foreground";
}

function rankFmt(rank, sc) {
  if (!rank || !sc) return "--";
  return rank + "/" + sc;
}

function rankPct(rank, sc) {
  if (!rank || !sc) return 9999;
  const rn = parseInt(rank);
  const sn = parseInt(sc);
  if (!Number.isFinite(rn) || !Number.isFinite(sn) || sn === 0) return 9999;
  return rn / sn;
}

export default function RationTable({ items, stateLabel, ranks }) {
  if (!items?.length) {
    return <div className="py-12 text-center text-muted-foreground">{"暂无" + stateLabel + "的定投计划"}</div>;
  }

  const byPlanId = new Map(items.map((it) => [it.planId, it]));

  const columns = [
    {
      accessorKey: "productName",
      header: "产品名称",
      size: 220,
      cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
    },
    {
      accessorKey: "productCode",
      header: "产品代码",
      size: 100,
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-muted-foreground">{getValue()}</span>
      ),
    },
    {
      accessorKey: "bizName",
      header: "业务类型",
      size: 100,
      cell: ({ getValue }) => (
        <span className="inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
          {getValue() || "--"}
        </span>
      ),
    },
    {
      id: "amount",
      header: "定投金额",
      size: 120,
      accessorFn: (row) => amountText(row),
    },
    {
      accessorKey: "periodType",
      header: "周期",
      size: 80,
      cell: ({ getValue }) => <span>{getValue() || "--"}</span>,
    },
    {
      accessorKey: "successTimes",
      header: "已成功期数",
      size: 100,
      accessorFn: (row) => parseInt(row.successTimes) || 0,
      cell: ({ getValue }) => <span className="tabular-nums text-right block">{getValue()}</span>,
    },
    {
      accessorKey: "cumulativeAmount",
      header: "累计金额",
      size: 120,
      accessorFn: (row) => parseFloat(row.cumulativeAmount) || 0,
      cell: ({ getValue }) => (
        <span className="tabular-nums text-right block">{fmtMoney(getValue())}</span>
      ),
    },
    {
      accessorKey: "profit",
      header: "收益",
      size: 100,
      accessorFn: (row) => parseFloat(row.profit) || 0,
      cell: ({ row }) => {
        const it = byPlanId.get(row.original.planId);
        return (
          <span className={"tabular-nums text-right block " + profitClass(it?.profit)}>
            {profitFmt(it?.profit)}
          </span>
        );
      },
    },
    {
      accessorKey: "profitRate",
      header: "收益率",
      size: 100,
      accessorFn: (row) => parseFloat(row.profitRate) || 0,
      cell: ({ row }) => {
        const it = byPlanId.get(row.original.planId);
        return (
          <span className={"tabular-nums text-right block " + profitClass(it?.profitRate)}>
            {rateFmt(it?.profitRate)}
          </span>
        );
      },
    },
    {
      id: "rank",
      header: "近1月排名",
      size: 100,
      accessorFn: (row) => rankPct(ranks?.[row.productCode]?.rank, ranks?.[row.productCode]?.sc),
      cell: ({ row }) => {
        const code = row.original.productCode;
        const rk = ranks?.[code]?.rank;
        const sc = ranks?.[code]?.sc;
        return (
          <span className={"tabular-nums text-right block " + rankClass(rk, sc)}>
            {rankFmt(rk, sc)}
          </span>
        );
      },
    },
    {
      accessorKey: "nextDeductDate",
      header: "下次定投日期",
      size: 120,
      cell: ({ getValue }) => <span>{getValue() || "--"}</span>,
    },
    {
      accessorKey: "planType",
      header: "计划类型",
      size: 100,
      cell: ({ getValue }) => <span>{getValue() || "--"}</span>,
    },
  ];

  return <DataTable columns={columns} data={items} searchPlaceholder="搜索定投..." pageSize={50} />;
}
