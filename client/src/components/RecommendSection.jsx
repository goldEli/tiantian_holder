import { useState, useEffect, useCallback } from "react";
import RecommendTable from "./RecommendTable";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { useRecommendSync } from "../hooks/useRecommendSync";
import { useI18n } from "../i18n.js";

const DEFAULT_PERIODS = [
  { id: "w" },
  { id: "m" },
  { id: "q" },
  { id: "hy" },
  { id: "y" },
];

export default function RecommendSection() {
  const { t, locale } = useI18n();
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState("m");

  const loadCache = useCallback(async () => {
    const res = await fetch("/api/recommend");
    const d = await res.json();
    if (!d.empty) setData(d);
    else setData({ empty: true, periods: d.periods });
  }, []);

  const { syncing, progress, statusText, doSync } = useRecommendSync(loadCache);

  useEffect(() => {
    loadCache().catch(() => {});
  }, [loadCache]);

  const periods = data?.periods?.length ? data.periods : DEFAULT_PERIODS;
  const isFresh = data?.cached;
  const timestamp = data?.ts
    ? t("recommendUpdatedAt") + " " + new Date(data.ts).toLocaleString(locale) + (isFresh ? "" : t("expiredShort"))
    : t("recommendNotSynced");

  const activePeriod = periods.find((p) => p.id === activeTab) || periods[0];
  const items = data?.byPeriod?.[activePeriod?.id] || [];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{t("recommendations")}</h2>
          <p className="text-xs text-muted-foreground">{t("topRankedPeers")}</p>
        </div>
        <div className="flex items-center gap-3">
          {syncing && <Progress value={progress} className="w-32" />}
          {statusText && <span className="text-xs text-muted-foreground">{statusText}</span>}
          <Button size="sm" onClick={doSync} disabled={syncing}>
            {syncing ? t("syncing") : t("syncRecommend")}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          {periods.map((p) => (
            <TabsTrigger key={p.id} value={p.id}>
              {t(p.id)}
            </TabsTrigger>
          ))}
        </TabsList>
        {periods.map((p) => (
          <TabsContent key={p.id} value={p.id}>
            {data?.empty ? (
              <div className="py-12 text-center text-muted-foreground">{t("noRecommendData")}</div>
            ) : (
              <RecommendTable items={data?.byPeriod?.[p.id] || []} periodLabel={t(p.id)} />
            )}
          </TabsContent>
        ))}
      </Tabs>

      <div className="text-right text-xs text-muted-foreground">{timestamp}</div>
    </section>
  );
}
