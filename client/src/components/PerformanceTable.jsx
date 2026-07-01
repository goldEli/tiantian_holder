import { useI18n } from "../i18n.js";

const ROWS = [
  { key: "stageGrowth", labelKey: "perfStageGrowth" },
  { key: "peerRank", labelKey: "perfPeerRank" },
  { key: "peerAverage", labelKey: "perfPeerAverage" },
  { key: "hs300", labelKey: "perfHs300" },
  { key: "quartileRank", labelKey: "perfQuartileRank" },
];

function perfClass(v) {
  if (v == null || v === "") return "";
  const n = parseFloat(String(v).replace("%", ""));
  if (isNaN(n)) return "";
  return n > 0 ? "text-profit" : n < 0 ? "text-loss" : "";
}

function quartileClass(v) {
  if (!v) return "";
  if (v.includes("优秀")) return "text-profit font-semibold";
  if (v.includes("良好")) return "text-primary";
  if (v.includes("不佳")) return "text-loss";
  return "text-muted-foreground";
}

export default function PerformanceTable({ periods }) {
  const { t } = useI18n();
  if (!periods?.length) return null;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b">
            <th className="px-1.5 py-1 text-left font-medium text-muted-foreground"></th>
            {periods.map((p) => (
              <th key={p.period} className="whitespace-nowrap px-1.5 py-1 text-right font-medium text-muted-foreground">
                {p.period}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(({ key, labelKey }) => (
            <tr key={key} className="border-b last:border-0">
              <td className="whitespace-nowrap px-1.5 py-1 text-left text-muted-foreground">{t(labelKey)}</td>
              {periods.map((p) => (
                <td
                  key={p.period}
                  className={
                    "whitespace-nowrap px-1.5 py-1 text-right tabular-nums " +
                    (key === "stageGrowth" || key === "peerAverage" || key === "hs300"
                      ? perfClass(p[key])
                      : key === "quartileRank"
                      ? quartileClass(p[key])
                      : "")
                  }
                >
                  {p[key] || "--"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
