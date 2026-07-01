import { useMemo, useId, useState } from "react";

const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "var(--color-primary)",
];

function polar(cx, cy, r, deg) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx, cy, rOuter, rInner, startAngle, endAngle) {
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  const so = polar(cx, cy, rOuter, endAngle);
  const eo = polar(cx, cy, rOuter, startAngle);
  const si = polar(cx, cy, rInner, startAngle);
  const ei = polar(cx, cy, rInner, endAngle);
  return [
    `M ${so.x} ${so.y}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${eo.x} ${eo.y}`,
    `L ${si.x} ${si.y}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 1 ${ei.x} ${ei.y}`,
    "Z",
  ].join(" ");
}

export function Donut({ data, size = 160, thickness = 22, centerLabel, centerSub }) {
  const total = data.reduce((acc, d) => acc + (d.value > 0 ? d.value : 0), 0);
  const rOuter = size / 2 - 2;
  const rInner = rOuter - thickness;
  const cx = size / 2;
  const cy = size / 2;
  let angle = 0;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rotate-0">
        {total > 0 ? (
          data.map((d, i) => {
            if (d.value <= 0) return null;
            const sweep = (d.value / total) * 360;
            const start = angle;
            const end = angle + sweep;
            angle = end;
            return (
              <path
                key={d.key || i}
                d={arcPath(cx, cy, rOuter, rInner, start, end)}
                fill={d.color || CHART_COLORS[i % CHART_COLORS.length]}
                className="transition-opacity hover:opacity-80"
              >
                <title>{`${d.label}: ${(d.value).toLocaleString("zh-CN", { maximumFractionDigits: 2 })}`}</title>
              </path>
            );
          })
        ) : (
          <circle cx={cx} cy={cy} r={rOuter} fill="none" stroke="var(--color-muted)" strokeWidth={thickness} />
        )}
      </svg>
      {(centerLabel || centerSub) && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {centerLabel && <span className="text-sm font-bold tabular-nums">{centerLabel}</span>}
          {centerSub && <span className="text-[10px] text-muted-foreground">{centerSub}</span>}
        </div>
      )}
    </div>
  );
}

export function DonutLegend({ data }) {
  return (
    <ul className="space-y-1.5">
      {data.map((d, i) => (
        <li key={d.key || i} className="flex items-center gap-2 text-xs">
          <span
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
            style={{ backgroundColor: d.color || CHART_COLORS[i % CHART_COLORS.length] }}
          />
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{d.label}</span>
          <span className="tabular-nums font-medium">{d.displayValue ?? d.value.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}</span>
        </li>
      ))}
    </ul>
  );
}

export function Sparkline({ points, width = 120, height = 32, color = "var(--color-primary)", fill = true }) {
  const rawId = useId();
  const areaId = `spark-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const path = useMemo(() => {
    if (!points || points.length < 2) return null;
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;
    const stepX = width / (points.length - 1);
    const pts = points.map((p, i) => {
      const x = i * stepX;
      const y = height - 2 - ((p - min) / range) * (height - 4);
      return [x, y];
    });
    const line = pts.map(([x, y], i) => (i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`)).join(" ");
    const area = `${line} L ${width} ${height} L 0 ${height} Z`;
    return { line, area, last: pts[pts.length - 1] };
  }, [points, width, height]);

  if (!path) return null;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      {fill && (
        <>
          <defs>
            <linearGradient id={areaId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.25" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={path.area} fill={`url(#${areaId})`} />
        </>
      )}
      <path d={path.line} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={path.last[0]} cy={path.last[1]} r={2} fill={color} />
    </svg>
  );
}

export function MiniBar({ value, max, color, width = 60, height = 8 }) {
  const safeMax = max || 1;
  const w = Math.max(0, Math.min(1, value / safeMax)) * width;
  return (
    <svg width={width} height={height} className="inline-block align-middle">
      <rect x={0} y={0} width={width} height={height} rx={height / 2} fill="var(--color-muted)" />
      <rect x={0} y={0} width={w} height={height} rx={height / 2} fill={color || "var(--color-primary)"} />
    </svg>
  );
}

export function PercentileBar({ rank, sc, width = 56, height = 6 }) {
  const rn = parseInt(rank);
  const sn = parseInt(sc);
  if (!rn || !sn) return <span className="text-muted-foreground">--</span>;
  const pct = Math.max(0, Math.min(1, rn / sn));
  const color = pct <= 0.2 ? "var(--color-profit)" : pct <= 0.5 ? "var(--color-primary)" : "var(--color-muted-foreground)";
  const w = (1 - pct) * width;
  return (
    <span className="inline-flex items-center gap-1.5" title={`${rank}/${sc}`}>
      <svg width={width} height={height} className="inline-block align-middle">
        <rect x={0} y={0} width={width} height={height} rx={height / 2} fill="var(--color-muted)" />
        <rect x={0} y={0} width={w} height={height} rx={height / 2} fill={color} />
      </svg>
      <span className="tabular-nums text-xs text-muted-foreground">{rank}/{sc}</span>
    </span>
  );
}

// 时间序列折线图：points = [{ label, value }]。手写 SVG，带 hover 提示与稀疏 x 轴标签。
export function LineChart({
  points,
  height = 220,
  color = "var(--color-primary)",
  valueFmt = (v) => String(v),
  emptyText,
}) {
  const rawId = useId();
  const areaId = `lc-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [hover, setHover] = useState(null);
  const width = 640;
  const padL = 8;
  const padR = 8;
  const padT = 10;
  const padB = 18;

  const geom = useMemo(() => {
    if (!points || points.length < 2) return null;
    const vals = points.map((p) => Number(p.value));
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = max - min || 1;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;
    const stepX = innerW / (points.length - 1);
    const coords = points.map((p, i) => {
      const x = padL + i * stepX;
      const y = padT + innerH - ((Number(p.value) - min) / range) * innerH;
      return { x, y };
    });
    const line = coords.map((c, i) => (i === 0 ? `M ${c.x} ${c.y}` : `L ${c.x} ${c.y}`)).join(" ");
    const area = `${line} L ${coords.at(-1).x} ${padT + innerH} L ${coords[0].x} ${padT + innerH} Z`;
    // 稀疏 x 轴标签：首、中、末。
    const labelIdx = [0, Math.floor((points.length - 1) / 2), points.length - 1];
    return { coords, line, area, innerH, labelIdx };
  }, [points, height]);

  if (!geom) {
    return (
      <div className="flex items-center justify-center text-xs text-muted-foreground" style={{ height }}>
        {emptyText}
      </div>
    );
  }

  const { coords, line, area, innerH, labelIdx } = geom;
  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * width;
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < coords.length; i++) {
      const d = Math.abs(coords[i].x - x);
      if (d < best) {
        best = d;
        nearest = i;
      }
    }
    setHover(nearest);
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="block w-full"
      style={{ height }}
      onMouseMove={onMove}
      onMouseLeave={() => setHover(null)}
      role="img"
    >
      <defs>
        <linearGradient id={areaId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${areaId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      {labelIdx.map((i) => (
        <text
          key={i}
          x={coords[i].x}
          y={height - 4}
          textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
          className="fill-muted-foreground"
          style={{ fontSize: 10 }}
        >
          {points[i].label}
        </text>
      ))}
      {hover != null && (
        <g className="pointer-events-none">
          <line
            x1={coords[hover].x}
            x2={coords[hover].x}
            y1={padT}
            y2={padT + innerH}
            stroke="var(--color-muted-foreground)"
            strokeDasharray="3 3"
            strokeWidth={1}
          />
          <circle cx={coords[hover].x} cy={coords[hover].y} r={3} fill={color} stroke="var(--color-background)" strokeWidth={1.5} />
          <g transform={`translate(${Math.min(coords[hover].x, width - 120)}, ${Math.max(coords[hover].y - 28, padT)})`}>
            <rect width={120} height={22} rx={4} fill="var(--color-popover)" stroke="var(--color-border)" />
            <text x={8} y={14} className="fill-popover-foreground" style={{ fontSize: 11 }}>
              {points[hover].label} · {valueFmt(points[hover].value)}
            </text>
          </g>
        </g>
      )}
    </svg>
  );
}
