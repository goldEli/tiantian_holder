import { useState, useEffect, useCallback } from "react";
import RationTable from "./RationTable";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { Card } from "./ui/card";
import { fmtMoney } from "../utils";
import { useRationSync } from "../hooks/useRationSync";

const DEFAULT_STATES = [
  { id: "active", label: "进行中" },
  { id: "paused", label: "暂停" },
  { id: "terminated", label: "终止" },
];

export default function RationSection() {
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState("active");

  const loadCache = useCallback(async () => {
    const res = await fetch("/api/ration");
    const d = await res.json();
    if (!d.empty) setData(d);
    else setData({ empty: true, states: d.states });
  }, []);

  const { syncing, progress, statusText, doSync } = useRationSync(loadCache);

  useEffect(() => {
    loadCache().catch(() => {});
  }, [loadCache]);

  const states = data?.states?.length ? data.states : DEFAULT_STATES;
  const isFresh = data?.cached;
  const timestamp = data?.ts
    ? "定投更新于: " + new Date(data.ts).toLocaleString("zh-CN") + (isFresh ? "" : "(已过期)")
    : "定投数据尚未同步";

  const activeState = states.find((s) => s.id === activeTab) || states[0];
  const items = data?.byState?.[activeState?.id] || [];
  const totals = data?.totals;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">基金定投</h2>
          <p className="text-xs text-muted-foreground">
            {totals?.count != null ? totals.count + " 个进行中" : "我的计划"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {syncing && <Progress value={progress} className="w-32" />}
          {statusText && <span className="text-xs text-muted-foreground">{statusText}</span>}
          <Button size="sm" onClick={doSync} disabled={syncing}>
            {syncing ? "同步中..." : "同步定投"}
          </Button>
        </div>
      </div>

      {totals && (
        <div className="grid grid-cols-3 gap-3">
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">进行中计划</div>
            <div className="mt-1 text-lg font-bold">{totals.count} 个</div>
          </Card>
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">连续定投</div>
            <div className="mt-1 text-lg font-bold">{totals.consecutiveDays} 天</div>
          </Card>
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">本月已定投</div>
            <div className="mt-1 text-lg font-bold tabular-nums">¥ {fmtMoney(totals.monthlyAmount)}</div>
          </Card>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          {states.map((s) => (
            <TabsTrigger key={s.id} value={s.id}>
              {s.label}
              {data?.byState?.[s.id]?.length ? " (" + data.byState[s.id].length + ")" : ""}
            </TabsTrigger>
          ))}
        </TabsList>
        {states.map((s) => (
          <TabsContent key={s.id} value={s.id}>
            {data?.empty ? (
              <div className="py-12 text-center text-muted-foreground">暂无定投数据，点击「同步定投」获取</div>
            ) : (
              <RationTable items={data?.byState?.[s.id] || []} stateLabel={s.label} ranks={data?.ranks} />
            )}
          </TabsContent>
        ))}
      </Tabs>

      <div className="text-right text-xs text-muted-foreground">{timestamp}</div>
    </section>
  );
}
