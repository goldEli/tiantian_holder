import { Grid } from "gridjs-react";
import { html } from "gridjs";
import "gridjs/dist/theme/mermaid.css";
import { escHtml } from "../utils";

const RISK_LABEL = { 1: "低", 2: "中低", 3: "中", 4: "中高", 5: "高" };

function rankClass(rank, sc) {
  if (!rank || !sc) return "cell-rank";
  const pct = (parseInt(rank) / parseInt(sc)) * 100;
  if (pct <= 20) return "cell-rank-top";
  if (pct <= 50) return "cell-rank-good";
  return "cell-rank";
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
  if (isNaN(n)) return "cell-pct";
  return n > 0 ? "cell-pct-pos" : n < 0 ? "cell-pct-neg" : "cell-pct";
}

function sylFmt(v) {
  if (v == null || v === "") return "--";
  const n = parseFloat(v);
  if (isNaN(n)) return "--";
  return (n > 0 ? "+" : "") + n.toFixed(2) + "%";
}

export default function RecommendTable({ items, periodLabel }) {
  if (!items?.length) {
    return <div className="empty-state">暂无{periodLabel}推荐数据</div>;
  }

  const byCode = new Map(items.map((it) => [it.fundCode, it]));

  const rows = items.map((it) => [
    it.fundName,
    it.fundCode,
    it.company || "--",
    parseFloat(it.syl),
    rankPctVal(it.rank, it.sc),
    it.fundLevel || "--",
    RISK_LABEL[it.riskLevel] || it.riskLevel || "--",
  ]);

  return (
    <Grid
      columns={[
        {
          name: "基金名称",
          width: "260px",
          formatter: (cell) =>
            html(`<span class="cell-name">${escHtml(String(cell))}</span><span class="tag tag-fund">基金</span>`),
        },
        {
          name: "代码",
          width: "90px",
          formatter: (cell) => html(`<span class="cell-code">${escHtml(String(cell))}</span>`),
        },
        {
          name: "基金公司",
          width: "150px",
          formatter: (cell) => html(`<span class="cell-name">${escHtml(String(cell))}</span>`),
        },
        {
          name: `${periodLabel}收益率`,
          width: "120px",
          sort: true,
          formatter: (cell) => html(`<span class="${sylClass(cell)}">${sylFmt(cell)}</span>`),
        },
        {
          name: `${periodLabel}排名`,
          width: "120px",
          sort: true,
          formatter: (_cell, row) => {
            const code = row.cells[1].data;
            const it = byCode.get(code);
            const txt = it?.rank && it?.sc ? `${it.rank}/${it.sc}` : "--";
            return html(`<span class="${rankClass(it?.rank, it?.sc)}">${txt}</span>`);
          },
        },
        {
          name: "评级",
          width: "70px",
          formatter: (cell) => html(`<span class="cell-num">${escHtml(String(cell))}</span>`),
        },
        {
          name: "风险",
          width: "70px",
          formatter: (cell) => html(`<span class="cell-num">${escHtml(String(cell))}</span>`),
        },
      ]}
      data={rows}
      sort={true}
      search={{
        enabled: true,
        placeholder: "搜索基金...",
        selector: (cell, _ri, ci) => (ci === 0 || ci === 1 || ci === 2 ? String(cell) : ""),
      }}
      pagination={{ enabled: true, limit: 50 }}
      language={{
        search: { placeholder: "搜索基金..." },
        pagination: { showing: "显示", to: "至", of: "共", results: () => "条" },
      }}
    />
  );
}
