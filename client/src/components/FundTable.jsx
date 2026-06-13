import { Grid } from "gridjs-react";
import { html } from "gridjs";
import "gridjs/dist/theme/mermaid.css";
import { fmtMoney, moneyVal, numClass, pctClass, dailyFmt, escHtml } from "../utils";

export default function FundTable({ list }) {
  const funds = (list || []).filter((f) => f.ptype === "fund");

  if (!funds.length) {
    return <div className="empty-state">暂无基金持仓</div>;
  }

  const rows = funds.map((f) => [
    f.fundName,
    f.fundCode,
    moneyVal(f.assetValue),
    moneyVal(f.constantProfit),
    parseFloat(String(f.constantProfitRate).replace("%", "")) || 0,
    moneyVal(f.dailyProfit),
  ]);

  return (
    <Grid
      columns={[
        {
          name: "基金名称",
          width: "280px",
          formatter: (_, r) =>
            html(`<span class="cell-name">${escHtml(r.cells[0].data)}</span><span class="tag tag-fund">基金</span>`),
        },
        {
          name: "代码",
          width: "90px",
          formatter: (_, r) => html(`<span class="cell-code">${escHtml(r.cells[1].data)}</span>`),
        },
        {
          name: "持有金额",
          width: "120px",
          formatter: (_, r) => html(`<span class="cell-num">${fmtMoney(r.cells[2].data)}</span>`),
        },
        {
          name: "累计收益",
          width: "120px",
          formatter: (_, r) =>
            html(`<span class="${numClass(r.cells[3].data)}">${fmtMoney(r.cells[3].data)}</span>`),
        },
        {
          name: "累计收益率",
          width: "100px",
          formatter: (_, r) => {
            const raw = funds.find((f) => f.fundCode === r.cells[1].data);
            const pct = raw ? raw.constantProfitRate : "--";
            return html(`<span class="${pctClass(pct)}">${pct}</span>`);
          },
        },
        {
          name: "日收益",
          width: "100px",
          formatter: (_, r) =>
            html(`<span class="${numClass(r.cells[5].data)}">${dailyFmt(r.cells[5].data)}</span>`),
        },
      ]}
      data={rows}
      sort={true}
      search={{ enabled: true, placeholder: "搜索基金..." }}
      pagination={{ enabled: true, limit: 100 }}
      language={{
        search: { placeholder: "搜索基金..." },
        pagination: { showing: "显示", to: "至", of: "共", results: () => "条" },
      }}
    />
  );
}
