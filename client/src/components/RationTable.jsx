import { Grid } from "gridjs-react";
import { html } from "gridjs";
import "gridjs/dist/theme/mermaid.css";
import { fmtMoney, escHtml } from "../utils";

function isNil(v) {
  return v == null || v === "null" || v === "";
}

function amountText(it) {
  if (!isNil(it.amountMin) && !isNil(it.amountMax)) {
    return `${it.amountMin}～${it.amountMax}`;
  }
  return !isNil(it.amount) ? it.amount : "--";
}

function profitClass(v) {
  if (v == null || v === "") return "cell-num";
  const n = parseFloat(v);
  if (isNaN(n)) return "cell-num";
  return n > 0 ? "cell-pos" : n < 0 ? "cell-neg" : "cell-num";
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

function rankPct(rank, sc) {
  if (!rank || !sc) return 9999;
  const rn = parseInt(rank);
  const sn = parseInt(sc);
  if (!Number.isFinite(rn) || !Number.isFinite(sn) || sn === 0) return 9999;
  return rn / sn;
}

export default function RationTable({ items, stateLabel, ranks }) {
  if (!items?.length) {
    return <div className="empty-state">暂无{stateLabel}的定投计划</div>;
  }

  const byPlanId = new Map(items.map((it) => [it.planId, it]));

  const rows = items.map((it) => {
    const rk = ranks?.[it.productCode]?.rank || null;
    const sc = ranks?.[it.productCode]?.sc || null;
    return [
      it.productName,
      it.productCode,
      it.bizName || "--",
      amountText(it),
      it.periodType || "--",
      parseInt(it.successTimes) || 0,
      parseFloat(it.cumulativeAmount) || 0,
      parseFloat(it.profit) || 0,
      parseFloat(it.profitRate) || 0,
      rankPct(rk, sc),
      it.nextDeductDate || "--",
      it.planType || "--",
      it.planId,
    ];
  });

  return (
    <Grid
      columns={[
        {
          name: "产品名称",
          width: "220px",
          formatter: (cell) => html(`<span class="cell-name">${escHtml(String(cell))}</span>`),
        },
        {
          name: "产品代码",
          width: "100px",
          formatter: (cell) => html(`<span class="cell-code">${escHtml(String(cell))}</span>`),
        },
        {
          name: "业务类型",
          width: "100px",
          formatter: (cell) => html(`<span class="tag tag-fund">${escHtml(String(cell))}</span>`),
        },
        {
          name: "定投金额",
          width: "120px",
          formatter: (cell) => html(`<span class="cell-num">${escHtml(String(cell))}</span>`),
        },
        {
          name: "周期",
          width: "80px",
          formatter: (cell) => html(`<span class="cell-num">${escHtml(String(cell))}</span>`),
        },
        {
          name: "已成功期数",
          width: "100px",
          sort: true,
          formatter: (cell) => html(`<span class="cell-num">${cell}</span>`),
        },
        {
          name: "累计金额",
          width: "120px",
          sort: true,
          formatter: (cell) => html(`<span class="cell-num">${fmtMoney(cell)}</span>`),
        },
        {
          name: "收益",
          width: "100px",
          sort: true,
          formatter: (cell, row) => {
            const planId = row.cells[12].data;
            const it = byPlanId.get(planId);
            return html(`<span class="${profitClass(it?.profit)}">${profitFmt(it?.profit)}</span>`);
          },
        },
        {
          name: "收益率",
          width: "100px",
          sort: true,
          formatter: (cell, row) => {
            const planId = row.cells[12].data;
            const it = byPlanId.get(planId);
            return html(`<span class="${profitClass(it?.profitRate)}">${rateFmt(it?.profitRate)}</span>`);
          },
        },
        {
          name: "近1月排名",
          width: "100px",
          sort: true,
          formatter: (cell, row) => {
            const code = row.cells[1].data;
            const rk = ranks?.[code]?.rank || null;
            const sc = ranks?.[code]?.sc || null;
            return html(`<span class="${rankClass(rk, sc)}" data-pct="${cell}">${rankFmt(rk, sc)}</span>`);
          },
        },
        {
          name: "下次定投日期",
          width: "120px",
          formatter: (cell) => html(`<span class="cell-num">${escHtml(String(cell))}</span>`),
        },
        {
          name: "计划类型",
          width: "100px",
          formatter: (cell) => html(`<span class="cell-num">${escHtml(String(cell))}</span>`),
        },
        { name: "planId", hidden: true },
      ]}
      data={rows}
      sort={true}
      search={{
        enabled: true,
        placeholder: "搜索定投...",
        selector: (cell, _ri, ci) => (ci === 0 || ci === 1 || ci === 2 ? String(cell) : ""),
      }}
      pagination={{ enabled: true, limit: 50 }}
      language={{
        search: { placeholder: "搜索定投..." },
        pagination: { showing: "显示", to: "至", of: "共", results: () => "条" },
      }}
    />
  );
}
