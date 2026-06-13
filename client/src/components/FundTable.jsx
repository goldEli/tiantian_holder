import { Grid } from "gridjs-react";
import { html } from "gridjs";
import "gridjs/dist/theme/mermaid.css";
import { fmtMoney, moneyVal, numClass, pctClass, dailyFmt, escHtml } from "../utils";

function rankClass(rank, sc) {
  if (!rank || !sc) return "cell-rank";
  const pct = parseInt(rank) / parseInt(sc) * 100;
  if (pct <= 20) return "cell-rank-top";
  if (pct <= 50) return "cell-rank-good";
  return "cell-rank";
}

function rankFmt(rank, sc) {
  if (!rank || !sc) return "--";
  return `${rank}/${sc}`;
}

export default function FundTable({ list, ranks }) {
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
    ranks?.[f.fundCode]?.rank || null,
    ranks?.[f.fundCode]?.sc || null,
  ]);

  return (
    <Grid
      columns={[
        {
          name: "基金名称",
          width: "260px",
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
          width: "110px",
          formatter: (_, r) => html(`<span class="cell-num">${fmtMoney(r.cells[2].data)}</span>`),
        },
        {
          name: "累计收益",
          width: "110px",
          formatter: (_, r) =>
            html(`<span class="${numClass(r.cells[3].data)}">${fmtMoney(r.cells[3].data)}</span>`),
        },
        {
          name: "累计收益率",
          width: "90px",
          formatter: (_, r) => {
            const raw = funds.find((f) => f.fundCode === r.cells[1].data);
            const pct = raw ? raw.constantProfitRate : "--";
            return html(`<span class="${pctClass(pct)}">${pct}</span>`);
          },
        },
        {
          name: "近1月排名",
          width: "100px",
          formatter: (_, r) => {
            const rk = r.cells[6]?.data;
            const sc = r.cells[7]?.data;
            return html(`<span class="${rankClass(rk, sc)}">${rankFmt(rk, sc)}</span>`);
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
