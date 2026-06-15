import { useState, useEffect, useCallback } from "react";
import RecommendTable from "./RecommendTable";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { useRecommendSync } from "../hooks/useRecommendSync";

const DEFAULT_PERIODS = [
  { id: "w", label: "近1周" },
  { id: "m", label: "近1月" },
  { id: "q", label: "近3月" },
  { id: "hy", label: "近6月" },
  { id: "y", label: "近1年" },
];

export default function RecommendSection() {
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
    ? "推荐更新于: " + new Date(data.ts).toLocaleString("zh-CN") + (isFresh ? "" : "(已过期)")
    : "推荐数据尚未同步";

  const activePeriod = periods.find((p) => p.id === activeTab) || periods[0];
  const items = data?.byPeriod?.[activePeriod?.id] || [];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">基金推荐</h2>
          <p className="text-xs text-muted-foreground">同类排名靠前</p>
        </div>
        <div className="flex items-center gap-3">
          {syncing && <Progress value={progress} className="w-32" />}
          {statusText && <span className="text-xs text-muted-foreground">{statusText}</span>}
          <Button size="sm" onClick={doSync} disabled={syncing}>
            {syncing ? "同步中..." : "同步推荐"}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          {periods.map((p) => (
            <TabsTrigger key={p.id} value={p.id}>
              {p.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {periods.map((p) => (
          <TabsContent key={p.id} value={p.id}>
            {data?.empty ? (
              <div className="py-12 text-center text-muted-foreground">暂无推荐数据，点击「同步推荐」获取</div>
            ) : (
              <RecommendTable items={data?.byPeriod?.[p.id] || []} periodLabel={p.label} />
            )}
          </TabsContent>
        ))}
      </Tabs>

      <div className="text-right text-xs text-muted-foreground">{timestamp}</div>
    </section>
  );
}
