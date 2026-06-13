import { Grid } from "gridjs-react";
import { html } from "gridjs";
import "gridjs/dist/theme/mermaid.css";
import { fmtMoney, escHtml } from "../utils";

export default function HqbTable({ hqb }) {
  if (!hqb || !hqb.holds?.length) {
    return <div className="empty-state">暂无活期宝持仓</div>;
  }

  const rows = hqb.holds.map((h) => [
    h.fundName,
    h.fundCode,
    parseFloat(h.assetValue),
    parseFloat(h.availableVol),
    parseFloat(h.currentRealBalance),
    parseFloat(h.unpaidProfit),
    parseFloat(h.unitAccrual),
    parseFloat(h.annual7D),
    h.navDate,
  ]);

  return (
    <Grid
      columns={[
        {
          name: "基金名称",
          width: "250px",
          formatter: (_, r) =>
            html(`<span class="cell-name">${escHtml(r.cells[0].data)}</span><span class="tag tag-hqb">活期宝</span>`),
        },
        {
          name: "代码",
          width: "90px",
          formatter: (_, r) => html(`<span class="cell-code">${escHtml(r.cells[1].data)}</span>`),
        },
        {
          name: "总份额",
          width: "120px",
          formatter: (_, r) => html(`<span class="cell-num">${fmtMoney(r.cells[2].data)}</span>`),
        },
        {
          name: "可取份额",
          width: "120px",
          formatter: (_, r) => html(`<span class="cell-num">${fmtMoney(r.cells[3].data)}</span>`),
        },
        {
          name: "可用份额",
          width: "120px",
          formatter: (_, r) => html(`<span class="cell-num">${fmtMoney(r.cells[4].data)}</span>`),
        },
        {
          name: "未付收益",
          width: "100px",
          formatter: (_, r) => html(`<span class="cell-num">${fmtMoney(r.cells[5].data)}</span>`),
        },
        {
          name: "万分收益",
          width: "90px",
          formatter: (_, r) => html(`<span class="cell-num">${r.cells[6].data}</span>`),
        },
        {
          name: "七日年化",
          width: "90px",
          formatter: (_, r) => html(`<span class="cell-num">${r.cells[7].data}%</span>`),
        },
        { name: "净值日期", width: "100px" },
      ]}
      data={rows}
      sort={true}
      search={{ enabled: true, placeholder: "搜索活期宝..." }}
      pagination={{ enabled: true, limit: 100 }}
      language={{
        search: { placeholder: "搜索活期宝..." },
        pagination: { showing: "显示", to: "至", of: "共", results: () => "条" },
      }}
    />
  );
}
