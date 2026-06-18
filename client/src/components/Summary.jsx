import { Wallet, TrendingUp, Landmark, Target, Gem, Shield, Medal } from "lucide-react";
import { fmtMoney, moneyVal } from "../utils";
import { useI18n } from "../i18n.js";
import { Card } from "./ui/card";

const CARDS = [
  { labelKey: "totalAssets", key: "total", Icon: Wallet, isTotal: true },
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
  const totalVal = moneyVal(t.total) || 0;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
      {CARDS.map(({ labelKey, key, Icon, isTotal }) => {
        const val = t[key];
        const num = moneyVal(val);
        const isZero = !Number.isFinite(num) || num === 0;
        const pct = !isTotal && totalVal > 0 && num > 0 ? (num / totalVal) * 100 : null;
        return (
          <Card key={key} className="p-4">
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{tr(labelKey)}</span>
            </div>
            <div className={"mt-2 text-xl font-bold tabular-nums " + (isZero ? "text-muted-foreground" : "")}>
              {fmtMoney(val)}
            </div>
            <div className="mt-1 h-3.5 text-[11px] text-muted-foreground">
              {pct != null ? `${pct.toFixed(1)}% ${tr("ofTotal")}` : !isZero ? " " : ""}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
