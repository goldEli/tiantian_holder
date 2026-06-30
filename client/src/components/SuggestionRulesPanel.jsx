import CollapsibleSection from "./CollapsibleSection";
import { useI18n } from "../i18n.js";

// 操作建议动作 → 标签文案 key + 颜色样式
const ACTION = {
  sell: { key: "suggestSell", cls: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  sellHalf: { key: "suggestSellHalf", cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  pause: { key: "suggestPause", cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  hold: { key: "suggestHold", cls: "bg-muted text-muted-foreground" },
  continue: { key: "suggestContinue", cls: "bg-muted text-muted-foreground" },
};

function ActionTag({ action }) {
  const { t } = useI18n();
  const a = ACTION[action] || ACTION.hold;
  return (
    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium ${a.cls}`}>
      {t(a.key)}
    </span>
  );
}

function RuleRow({ conditionKey, action }) {
  const { t } = useI18n();
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-1">
      <span className="text-xs text-muted-foreground">{t(conditionKey)}</span>
      <span className="flex items-center gap-1 text-xs text-muted-foreground">→ <ActionTag action={action} /></span>
    </li>
  );
}

function Group({ titleKey, children }) {
  const { t } = useI18n();
  return (
    <div>
      <div className="mb-1 text-xs font-semibold text-foreground">{t(titleKey)}</div>
      <ul className="divide-y divide-border">{children}</ul>
    </div>
  );
}

const HOLDING_RULES = {
  down: [
    { conditionKey: "rulesDownHolding1wBackLoss", action: "sell" },
    { conditionKey: "rulesDownHolding1mBack", action: "sell" },
    { conditionKey: "rulesDownHoldingBackLoss", action: "sell" },
  ],
  up: [
    { conditionKey: "rulesUpHoldingBothBack", action: "sell" },
    { conditionKey: "rulesUpHolding1mBack1wFront", action: "sellHalf" },
  ],
  growth: [
    { conditionKey: "rulesHolding1mGrowthNeg", action: "sell" },
    { conditionKey: "rulesHolding1wGrowthNeg", action: "sellHalf" },
  ],
};

const RATION_RULES = {
  down: [
    { conditionKey: "rulesDownRation1wBackLoss", action: "pause" },
    { conditionKey: "rulesDownRation1mBack", action: "pause" },
  ],
  up: [{ conditionKey: "rulesUpRationBothBack", action: "pause" }],
  growth: [{ conditionKey: "rulesRation1mGrowthNeg", action: "pause" }],
};

export default function SuggestionRulesPanel({ kind = "holding" }) {
  const { t } = useI18n();
  const rules = kind === "ration" ? RATION_RULES : HOLDING_RULES;
  const noMatchKey = kind === "ration" ? "rulesNoMatchRation" : "rulesNoMatchHolding";

  return (
    <CollapsibleSection title={t("suggestionRules")} defaultOpen={false}>
      <div className="space-y-4 text-sm">
        <p className="text-xs leading-relaxed text-muted-foreground">{t("rulesTrendBasis")}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{t("rulesThreshold")}</p>
        <Group titleKey="rulesDownTrend">
          {rules.down.map((r) => (
            <RuleRow key={r.conditionKey} conditionKey={r.conditionKey} action={r.action} />
          ))}
        </Group>
        <Group titleKey="rulesUpTrend">
          {rules.up.map((r) => (
            <RuleRow key={r.conditionKey} conditionKey={r.conditionKey} action={r.action} />
          ))}
        </Group>
        <Group titleKey="rulesGrowthTitle">
          {rules.growth.map((r) => (
            <RuleRow key={r.conditionKey} conditionKey={r.conditionKey} action={r.action} />
          ))}
        </Group>
        <p className="text-xs text-muted-foreground">{t(noMatchKey)}</p>
      </div>
    </CollapsibleSection>
  );
}
