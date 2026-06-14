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

  const rows = funds.map((f) => {
    const rk = ranks?.[f.fundCode]?.rank || null;
    const sc = ranks?.[f.fundCode]?.sc || null;
    return [
      f.fundName,
      f.fundCode,
      moneyVal(f.assetValue),
      moneyVal(f.constantProfit),
      f.constantProfitRate,
      `${rankClass(rk, sc)}|${rankFmt(rk, sc)}`,
      moneyVal(f.dailyProfit),
    ];
  });

  return (
    <Grid
      columns={[
        {
          name: "基金名称",
          width: "260px",
          formatter: (cell) =>
            html(`<span class="cell-name">${escHtml(cell)}</span><span class="tag tag-fund">基金</span>`),
        },
        {
          name: "代码",
          width: "90px",
          formatter: (cell) => html(`<span class="cell-code">${escHtml(cell)}</span>`),
        },
        {
          name: "持有金额",
          width: "110px",
          formatter: (cell) => html(`<span class="cell-num">${fmtMoney(cell)}</span>`),
        },
        {
          name: "累计收益",
          width: "110px",
          formatter: (cell) => html(`<span class="${numClass(cell)}">${fmtMoney(cell)}</span>`),
        },
        {
          name: "累计收益率",
          width: "90px",
          sort: {
            compare: (a, b) => parseFloat(String(a).replace("%", "")) - parseFloat(String(b).replace("%", "")),
          },
          formatter: (cell) => html(`<span class="${pctClass(cell)}">${cell}</span>`),
        },
        {
          name: "近1月排名",
          width: "100px",
          sort: {
            compare: (a, b) => {
              const pa = a.split("|")[1];
              const pb = b.split("|")[1];
              const va = pa === "--" ? Infinity : parseInt(pa.split("/")[0]) / parseInt(pa.split("/")[1]);
              const vb = pb === "--" ? Infinity : parseInt(pb.split("/")[0]) / parseInt(pb.split("/")[1]);
              return va - vb;
            },
          },
          formatter: (cell) => {
            const [cls, text] = String(cell).split("|");
            return html(`<span class="${cls}">${text}</span>`);
          },
        },
        {
          name: "日收益",
          width: "100px",
          formatter: (cell) => html(`<span class="${numClass(cell)}">${dailyFmt(cell)}</span>`),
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
