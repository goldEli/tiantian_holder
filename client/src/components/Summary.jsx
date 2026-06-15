import { fmtMoney } from "../utils";
import { Card } from "./ui/card";

const CARDS = [
  { label: "总资产", key: "total", icon: "💰" },
  { label: "基金资产", key: "fund", icon: "📈" },
  { label: "活期宝", key: "hqb", icon: "🏦" },
  { label: "投顾资产", key: "tg", icon: "🎯" },
  { label: "高端理财", key: "gdlc", icon: "💎" },
  { label: "养老资产", key: "pension", icon: "🛡" },
  { label: "黄金资产", key: "gold", icon: "🥇" },
];

export default function Summary({ total }) {
  const t = total || {};
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
      {CARDS.map(({ label, key, icon }) => {
        const val = t[key];
        const isZero = parseFloat(val) === 0;
        return (
          <Card key={key} className="p-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">{icon}</span>
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <div className={"mt-2 text-xl font-bold tabular-nums " + (isZero ? "text-muted-foreground" : "")}>
              {fmtMoney(val)}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
