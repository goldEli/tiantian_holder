export function fmtMoney(v) {
  if (v == null || v === "--") return "--";
  const n = parseFloat(v);
  if (isNaN(n)) return v;
  return n.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function moneyVal(v) {
  if (v == null || v === "--") return NaN;
  return parseFloat(v);
}

export function pctClass(v) {
  if (v == null || v === "--") return "cell-pct";
  const n = parseFloat(String(v).replace("%", ""));
  if (isNaN(n)) return "cell-pct";
  return n > 0 ? "cell-pct-pos" : n < 0 ? "cell-pct-neg" : "cell-pct";
}

export function numClass(v) {
  if (v == null || v === "--") return "cell-num";
  const n = parseFloat(v);
  if (isNaN(n)) return "cell-num";
  return n > 0 ? "cell-pos" : n < 0 ? "cell-neg" : "cell-num";
}

export function dailyFmt(v) {
  if (v === "--") return "--";
  const n = parseFloat(v);
  if (isNaN(n)) return v;
  return (n > 0 ? "+" : "") + fmtMoney(v);
}

export function escHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
