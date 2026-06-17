import { fmtMoney } from "../utils";
import { useI18n } from "../i18n.js";
import { Card } from "./ui/card";

const CARDS = [
  { labelKey: "totalAssets", key: "total", icon: "💰" },
  { labelKey: "fundAssets", key: "fund", icon: "📈" },
  { labelKey: "hqb", key: "hqb", icon: "🏦" },
  { labelKey: "tgAssets", key: "tg", icon: "🎯" },
  { labelKey: "wealthAssets", key: "gdlc", icon: "💎" },
  { labelKey: "pensionAssets", key: "pension", icon: "🛡" },
  { labelKey: "goldAssets", key: "gold", icon: "🥇" },
];

export default function Summary({ total }) {
  const { t: tr } = useI18n();
  const t = total || {};
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
      {CARDS.map(({ labelKey, key, icon }) => {
        const val = t[key];
        const isZero = parseFloat(val) === 0;
        return (
          <Card key={key} className="p-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">{icon}</span>
              <span className="text-xs text-muted-foreground">{tr(labelKey)}</span>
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
