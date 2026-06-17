import { useState, useEffect, useCallback } from "react";
import RecommendTable from "./RecommendTable";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { Skeleton } from "./ui/skeleton";
import ErrorState from "./ErrorState";
import SectionHeader from "./SectionHeader";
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
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("m");

  const loadCache = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/recommend");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      if (!d.empty) setData(d);
      else setData({ empty: true, periods: d.periods });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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

  return (
    <section className="space-y-4">
      <SectionHeader
        title={t("recommendations")}
        subtitle={t("topRankedPeers")}
        syncing={syncing}
        progress={progress}
        statusText={statusText}
        syncLabel={t("syncRecommend")}
        onSync={doSync}
      />

      {loading ? (
        <Skeleton className="h-64" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCache} />
      ) : (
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
      )}

      <div className="text-right text-xs text-muted-foreground">{timestamp}</div>
    </section>
  );
}
