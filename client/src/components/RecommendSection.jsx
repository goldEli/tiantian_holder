import { useState, useEffect, useCallback } from "react";
import RecommendTable from "./RecommendTable";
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
    ? `推荐更新于: ${new Date(data.ts).toLocaleString("zh-CN")}${isFresh ? "" : "（已过期）"}`
    : "推荐数据尚未同步";

  const activePeriod = periods.find((p) => p.id === activeTab) || periods[0];
  const items = data?.byPeriod?.[activePeriod?.id] || [];

  return (
    <section className="recommend-section">
      <div className="section-title">
        基金推荐 <span className="badge">同类排名靠前</span>
      </div>

      <div className="toolbar">
        <button className={`btn-sync ${syncing ? "syncing" : ""}`} disabled={syncing} onClick={doSync}>
          <span className="spinner"></span>
          <span className="btn-text">{syncing ? " 同步中..." : " 同步推荐"}</span>
        </button>
        {progress > 0 && (
          <div className="progress-bar active">
            <div className="fill" style={{ width: `${progress}%` }}></div>
          </div>
        )}
        {statusText && <span className="status-text">{statusText}</span>}
      </div>

      <div className="tabs" role="tablist" aria-label="推荐时间维度">
        {periods.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={activeTab === p.id}
            className={`tab ${activeTab === p.id ? "active" : ""}`}
            onClick={() => setActiveTab(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="table-wrap">
        {data?.empty ? (
          <div className="empty-state">暂无推荐数据，点击「同步推荐」获取</div>
        ) : (
          <RecommendTable items={items} periodLabel={activePeriod?.label || ""} />
        )}
      </div>

      <div className="timestamp">{timestamp}</div>
    </section>
  );
}
