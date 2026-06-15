import { escHtml } from "../utils";
import DataTable from "./ui/data-table";

const RISK_LABEL = { 1: "低", 2: "中低", 3: "中", 4: "中高", 5: "高" };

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
  if (!items?.length) {
    return <div className="py-12 text-center text-muted-foreground">暂无{periodLabel}推荐数据</div>;
  }

  const byCode = new Map(items.map((it) => [it.fundCode, it]));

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
      accessorKey: "company",
      header: "基金公司",
      size: 150,
      cell: ({ getValue }) => <span className="font-medium">{getValue() || "--"}</span>,
    },
    {
      accessorKey: "syl",
      header: `${periodLabel}收益率`,
      size: 120,
      accessorFn: (row) => parseFloat(row.syl),
      cell: ({ getValue }) => (
        <span className={`tabular-nums text-right block ${sylClass(getValue())}`}>
          {sylFmt(getValue())}
        </span>
      ),
    },
    {
      id: "rank",
      header: `${periodLabel}排名`,
      size: 120,
      accessorFn: (row) => rankPctVal(row.rank, row.sc),
      cell: ({ row }) => {
        const it = byCode.get(row.original.fundCode);
        const txt = it?.rank && it?.sc ? `${it.rank}/${it.sc}` : "--";
        return (
          <span className={`tabular-nums text-right block ${rankClass(it?.rank, it?.sc)}`}>
            {txt}
          </span>
        );
      },
    },
    {
      accessorKey: "fundLevel",
      header: "评级",
      size: 70,
      cell: ({ getValue }) => <span className="tabular-nums text-right block">{getValue() || "--"}</span>,
    },
    {
      accessorKey: "riskLevel",
      header: "风险",
      size: 70,
      cell: ({ getValue }) => (
        <span className="tabular-nums text-right block">
          {RISK_LABEL[getValue()] || getValue() || "--"}
        </span>
      ),
    },
  ];

  return <DataTable columns={columns} data={items} searchPlaceholder="搜索基金..." pageSize={50} />;
}
