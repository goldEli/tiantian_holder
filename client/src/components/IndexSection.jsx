import { useState, useEffect, useCallback } from "react";
import { Card } from "./ui/card";
import { Skeleton } from "./ui/skeleton";
import ErrorState from "./ErrorState";
import SectionHeader from "./SectionHeader";
import TrendChart from "./TrendChart";
import { useIndexSync } from "../hooks/useIndexSync";
import { useI18n } from "../i18n.js";

export default function IndexSection() {
  const { t, locale } = useI18n();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadCache = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/index");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      if (!d.empty) setData(d);
      else setData(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const { syncing, progress, statusText, doSync } = useIndexSync(loadCache);

  useEffect(() => {
    loadCache().catch(() => {});
  }, [loadCache]);

  const isFresh = data?.cached;
  const timestamp = data?.ts
    ? t("indexUpdatedAt") + " " + new Date(data.ts).toLocaleString(locale) + (isFresh ? "" : t("expiredShort"))
    : t("indexNotSynced");

  return (
    <section className="space-y-4">
      <SectionHeader
        title={t("importantIndex")}
        subtitle={t("lastClose")}
        syncing={syncing}
        progress={progress}
        statusText={statusText}
        syncLabel={t("syncIndex")}
        onSync={doSync}
      />

      {!loading && !error && (data?.hs300Series || data?.zz500Series) && (
        <TrendChart
          trend={data.trend}
          hs300Change20d={data.hs300Change20d}
          zz500Change20d={data.zz500Change20d}
          hs300Series={data.hs300Series}
          zz500Series={data.zz500Series}
        />
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadCache} />
      ) : data?.groups ? (
        <div className="space-y-6">
          {data.groups.map((g) => (
            <div key={g.name}>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {g.name}
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {g.indices.map((idx) => {
                  const up = idx.changePct != null && idx.changePct > 0;
                  const down = idx.changePct != null && idx.changePct < 0;
                  return (
                    <Card key={idx.code} className="p-3 transition-transform hover:-translate-y-0.5">
                      <div className="text-xs font-medium text-muted-foreground">{idx.name}</div>
                      <div className={"mt-1 text-lg font-bold tabular-nums " + (up ? "text-profit" : down ? "text-loss" : "")}>
                        {idx.price != null
                          ? idx.price.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                          : "--"}
                      </div>
                      <div className={"text-xs tabular-nums " + (up ? "text-profit" : down ? "text-loss" : "text-muted-foreground")}>
                        {idx.changePct != null ? (
                          <>
                            {idx.changePct > 0 ? "+" : ""}
                            {idx.changePct.toFixed(2)}%
                            {idx.change != null ? " (" + (idx.change > 0 ? "+" : "") + idx.change.toFixed(2) + ")" : ""}
                          </>
                        ) : "--"}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center text-muted-foreground">{t("noIndexData")}</div>
      )}

      <div className="text-right text-xs text-muted-foreground">{timestamp}</div>
    </section>
  );
}
