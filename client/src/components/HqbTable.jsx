import { fmtMoney } from "../utils";
import DataTable from "./ui/data-table";

export default function HqbTable({ hqb }) {
  if (!hqb || !hqb.holds?.length) {
    return <div className="py-12 text-center text-muted-foreground">暂无活期宝持仓</div>;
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
    numCol("assetValue", "总份额", 120),
    numCol("availableVol", "可取份额", 120),
    numCol("currentRealBalance", "可用份额", 120),
    numCol("unpaidProfit", "未付收益", 100),
    numCol("unitAccrual", "万分收益", 90, ({ getValue }) => <span>{getValue()}</span>),
    numCol("annual7D", "七日年化", 90, ({ getValue }) => <span>{getValue()}%</span>),
    {
      accessorKey: "navDate",
      header: "净值日期",
      size: 100,
    },
  ];

  return <DataTable columns={columns} data={hqb.holds} searchPlaceholder="搜索活期宝..." />;
}
