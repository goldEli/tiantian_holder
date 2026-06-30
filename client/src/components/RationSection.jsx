import { useState, useEffect, useCallback } from "react";
import RationTable from "./RationTable";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { Card } from "./ui/card";
import { Skeleton } from "./ui/skeleton";
import ErrorState from "./ErrorState";
import SectionHeader from "./SectionHeader";
import SuggestionRulesPanel from "./SuggestionRulesPanel";
import { fmtMoney } from "../utils";
import { useRationSync } from "../hooks/useRationSync";
import { useI18n } from "../i18n.js";

const DEFAULT_STATES = [
  { id: "active" },
  { id: "paused" },
  { id: "terminated" },
];

export default function RationSection() {
  const { t, locale } = useI18n();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("active");

  const loadCache = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ration");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      if (!d.empty) setData(d);
      else setData({ empty: true, states: d.states });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const { syncing, progress, statusText, doSync } = useRationSync(loadCache);

  useEffect(() => {
    loadCache().catch(() => {});
  }, [loadCache]);

  const states = data?.states?.length ? data.states : DEFAULT_STATES;
  const isFresh = data?.cached;
  const timestamp = data?.ts
    ? t("rationUpdatedAt") + " " + new Date(data.ts).toLocaleString(locale) + (isFresh ? "" : t("expiredShort"))
    : t("rationNotSynced");

  const activeState = states.find((s) => s.id === activeTab) || states[0];
  const totals = data?.totals;

  return (
    <section className="space-y-4">
      <SectionHeader
        title={t("rationPlans")}
        subtitle={totals?.count != null ? t("activeCount", { count: totals.count }) : t("myPlans")}
        syncing={syncing}
        progress={progress}
        statusText={statusText}
        syncLabel={t("syncRation")}
        onSync={doSync}
      />

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
          <Skeleton className="h-64" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadCache} />
      ) : (
        <>
          {totals && (
            <div className="grid grid-cols-3 gap-3">
              <Card className="p-3">
                <div className="text-xs text-muted-foreground">{t("activePlans")}</div>
                <div className="mt-1 text-lg font-bold">{totals.count} {t("unitPlans")}</div>
              </Card>
              <Card className="p-3">
                <div className="text-xs text-muted-foreground">{t("consecutiveRation")}</div>
                <div className="mt-1 text-lg font-bold">{totals.consecutiveDays} {t("unitDays")}</div>
              </Card>
              <Card className="p-3">
                <div className="text-xs text-muted-foreground">{t("monthlyRation")}</div>
                <div className="mt-1 text-lg font-bold tabular-nums">¥ {fmtMoney(totals.monthlyAmount)}</div>
              </Card>
            </div>
          )}

          <SuggestionRulesPanel kind="ration" />

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              {states.map((s) => (
                <TabsTrigger key={s.id} value={s.id}>
                  {t(s.id)}
                  {data?.byState?.[s.id]?.length ? " (" + data.byState[s.id].length + ")" : ""}
                </TabsTrigger>
              ))}
            </TabsList>
            {states.map((s) => (
              <TabsContent key={s.id} value={s.id}>
                {data?.empty ? (
                  <div className="py-12 text-center text-muted-foreground">{t("noRationData")}</div>
                ) : (
                  <RationTable items={data?.byState?.[s.id] || []} stateLabel={t(s.id)} ranks={data?.ranks} />
                )}
              </TabsContent>
            ))}
          </Tabs>
        </>
      )}

      <div className="text-right text-xs text-muted-foreground">{timestamp}</div>
    </section>
  );
}
