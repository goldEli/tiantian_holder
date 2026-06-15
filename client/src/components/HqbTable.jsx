import { fmtMoney } from "../utils";
import DataTable from "./ui/data-table";

export default function HqbTable({ hqb }) {
  if (!hqb || !hqb.holds?.length) {
    return <div className="py-12 text-center text-muted-foreground">暂无活期宝持仓</div>;
  }

  const columns = [
    {
      accessorKey: "fundName",
      header: "基金名称",
      size: 250,
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.fundName}
          <span className="ml-2 inline-flex items-center rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
            活期宝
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
      header: "总份额",
      size: 120,
      cell: ({ getValue }) => (
        <span className="tabular-nums text-right block">{fmtMoney(getValue())}</span>
      ),
    },
    {
      accessorKey: "availableVol",
      header: "可取份额",
      size: 120,
      cell: ({ getValue }) => (
        <span className="tabular-nums text-right block">{fmtMoney(getValue())}</span>
      ),
    },
    {
      accessorKey: "currentRealBalance",
      header: "可用份额",
      size: 120,
      cell: ({ getValue }) => (
        <span className="tabular-nums text-right block">{fmtMoney(getValue())}</span>
      ),
    },
    {
      accessorKey: "unpaidProfit",
      header: "未付收益",
      size: 100,
      cell: ({ getValue }) => (
        <span className="tabular-nums text-right block">{fmtMoney(getValue())}</span>
      ),
    },
    {
      accessorKey: "unitAccrual",
      header: "万分收益",
      size: 90,
      cell: ({ getValue }) => (
        <span className="tabular-nums text-right block">{getValue()}</span>
      ),
    },
    {
      accessorKey: "annual7D",
      header: "七日年化",
      size: 90,
      cell: ({ getValue }) => (
        <span className="tabular-nums text-right block">{getValue()}%</span>
      ),
    },
    {
      accessorKey: "navDate",
      header: "净值日期",
      size: 100,
    },
  ];

  return <DataTable columns={columns} data={hqb.holds} searchPlaceholder="搜索活期宝..." />;
}
