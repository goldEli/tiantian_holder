import { useMemo, useState } from "react";
import { fmtMoney, moneyVal } from "../utils";
import { useI18n } from "../i18n.js";

const VIEW = 800;
const PADDING = 6;
const MIN_R = 10;
const MAX_R = 110;
const LABEL_R_THRESHOLD = 26;
const MIN_FONT = 9;
const MAX_FONT = 22;

function isCJK(ch) {
  const code = ch.codePointAt(0);
  return (
    (code >= 0x4e00 && code <= 0x9fff) ||
    (code >= 0x3000 && code <= 0x30ff) ||
    (code >= 0xff00 && code <= 0xffef)
  );
}

function charWidth(ch, fontSize) {
  if (isCJK(ch)) return fontSize;
  if (ch === " ") return fontSize * 0.3;
  return fontSize * 0.55;
}

function tokenize(text) {
  const tokens = [];
  let buf = "";
  for (const ch of text) {
    if (isCJK(ch) || /[\s，。、（）()【】《》·-]/.test(ch)) {
      if (buf) tokens.push(buf);
      tokens.push(ch);
      buf = "";
    } else {
      buf += ch;
    }
  }
  if (buf) tokens.push(buf);
  return tokens;
}

function wrapText(text, maxWidth, fontSize) {
  const lines = [];
  let cur = "";
  let curW = 0;
  for (const tok of tokenize(text)) {
    const tokW = Array.from(tok).reduce((s, ch) => s + charWidth(ch, fontSize), 0);
    if (curW + tokW > maxWidth && cur) {
      lines.push(cur);
      cur = tok;
      curW = tokW;
    } else {
      cur += tok;
      curW += tokW;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function fitText(text, maxW, maxH, startFs) {
  for (let fs = startFs; fs >= MIN_FONT; fs -= 1) {
    const lineHeight = fs * 1.2;
    const lines = wrapText(text, maxW, fs);
    if (lines.length * lineHeight <= maxH) {
      return { lines, fontSize: fs, lineHeight };
    }
  }
  const lineHeight = MIN_FONT * 1.2;
  let lines = wrapText(text, maxW, MIN_FONT);
  const maxLines = Math.max(1, Math.floor(maxH / lineHeight));
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[lines.length - 1] = lines[lines.length - 1].replace(/.$$/, "…");
  }
  return { lines, fontSize: MIN_FONT, lineHeight };
}

function packCircles(items) {
  const placed = [];
  const cx = VIEW / 2;
  const cy = VIEW / 2;
  const collide = (x, y, r) => {
    for (const p of placed) {
      const dx = x - p.x;
      const dy = y - p.y;
      if (Math.hypot(dx, dy) < r + p.r + 1) return true;
    }
    return false;
  };
  const inBounds = (x, y, r) =>
    x - r >= PADDING && x + r <= VIEW - PADDING && y - r >= PADDING && y + r <= VIEW - PADDING;

  for (const it of items) {
    if (placed.length === 0) {
      placed.push({ ...it, x: cx, y: cy });
      continue;
    }
    let theta = 0;
    const dTheta = 0.25;
    const k = 1.2;
    let x = cx;
    let y = cy;
    for (let i = 0; i < 6000; i++) {
      const rad = k * theta;
      x = cx + rad * Math.cos(theta);
      y = cy + rad * Math.sin(theta);
      if (!collide(x, y, it.r) && inBounds(x, y, it.r)) break;
      theta += dTheta;
    }
    placed.push({ ...it, x, y });
  }
  return placed;
}

export default function FundHeatmap({ list, total }) {
  const { t, locale } = useI18n();
  const [removed, setRemoved] = useState(() => new Set());

  const bubbles = useMemo(() => {
    const funds = (list || [])
      .filter((f) => f.ptype === "fund")
      .map((f) => ({ f, amount: moneyVal(f.assetValue) || 0 }))
      .filter((x) => x.amount > 0)
      .filter((x) => !removed.has(x.f.fundCode))
      .sort((a, b) => b.amount - a.amount);
    if (!funds.length) return [];
    const max = funds[0].amount;
    const n = funds.length;
    const items = funds.map((x, i) => {
      const ratio = Math.sqrt(x.amount / max);
      const r = Math.max(MIN_R, ratio * MAX_R);
      const rank = i + 1;
      const opacity = 0.25 + 0.75 * (1 - (rank - 1) / Math.max(1, n - 1));
      return { ...x, r, rank, opacity };
    });
    return packCircles(items);
  }, [list, removed]);

  if (!bubbles.length) {
    return <div className="py-12 text-center text-muted-foreground">{t("noFundHoldings")}</div>;
  }

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        className="mx-auto block h-[600px] max-h-[70vh] w-auto max-w-full"
        role="img"
        aria-label={t("holdingsHeatmap")}
      >
        {bubbles.map((b) => {
          const pct = total > 0 ? (b.amount / total) * 100 : null;
          const showLabel = b.r >= LABEL_R_THRESHOLD;
          const code = b.f.fundCode;
          const titleLines = [
            b.f.fundName,
            `${code} · ${fmtMoney(b.amount)}`,
            pct != null ? `${pct.toFixed(1)}% ${t("ofTotal")}` : "",
            `#${b.rank}`,
          ].filter(Boolean).join("\n");
          return (
            <g
              key={code}
              role="button"
              tabIndex={0}
              aria-label={`${b.f.fundName} · ${fmtMoney(b.amount)} — ${t("removeFromView")}`}
              className="cursor-pointer focus:outline-none"
              onClick={() =>
                setRemoved((prev) => {
                  const next = new Set(prev);
                  next.add(code);
                  return next;
                })
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setRemoved((prev) => {
                    const next = new Set(prev);
                    next.add(code);
                    return next;
                  });
                }
              }}
            >
              <circle
                cx={b.x}
                cy={b.y}
                r={b.r}
                fill="var(--color-primary)"
                fillOpacity={b.opacity}
                stroke="var(--color-background)"
                strokeWidth={1.5}
                className="transition-[fill-opacity] hover:fill-opacity-100"
              >
                <title>{titleLines}</title>
              </circle>
              {showLabel && (() => {
                const name = b.f.fundName || code;
                const startFs = Math.min(MAX_FONT, Math.max(11, Math.floor(b.r * 0.28)));
                const { lines, fontSize, lineHeight } = fitText(
                  name,
                  b.r * 1.7,
                  b.r * 1.6,
                  startFs
                );
                const startY = b.y - ((lines.length - 1) * lineHeight) / 2;
                return lines.map((line, i) => (
                  <text
                    key={i}
                    x={b.x}
                    y={startY + i * lineHeight}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="pointer-events-none fill-background"
                    style={{ fontSize, fontWeight: 600 }}
                  >
                    {line}
                  </text>
                ));
              })()}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
