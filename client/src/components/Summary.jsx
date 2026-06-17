import { Wallet, TrendingUp, Landmark, Target, Gem, Shield, Medal } from "lucide-react";
import { fmtMoney } from "../utils";
import { useI18n } from "../i18n.js";
import { Card } from "./ui/card";

const CARDS = [
  { labelKey: "totalAssets", key: "total", Icon: Wallet },
  { labelKey: "fundAssets", key: "fund", Icon: TrendingUp },
  { labelKey: "hqb", key: "hqb", Icon: Landmark },
  { labelKey: "tgAssets", key: "tg", Icon: Target },
  { labelKey: "wealthAssets", key: "gdlc", Icon: Gem },
  { labelKey: "pensionAssets", key: "pension", Icon: Shield },
  { labelKey: "goldAssets", key: "gold", Icon: Medal },
];

export default function Summary({ total }) {
  const { t: tr } = useI18n();
  const t = total || {};
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
      {CARDS.map(({ labelKey, key, Icon }) => {
        const val = t[key];
        const isZero = parseFloat(val) === 0;
        return (
          <Card key={key} className="p-4">
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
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
