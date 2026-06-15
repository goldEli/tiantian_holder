import { useState, useEffect, useCallback } from "react";
import RationTable from "./RationTable";
import { useRationSync } from "../hooks/useRationSync";
import { fmtMoney } from "../utils";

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
    ? `定投更新于: ${new Date(data.ts).toLocaleString("zh-CN")}${isFresh ? "" : "（已过期）"}`
    : "定投数据尚未同步";

  const activeState = states.find((s) => s.id === activeTab) || states[0];
  const items = data?.byState?.[activeState?.id] || [];
  const totals = data?.totals;

  return (
    <section className="ration-section">
      <div className="section-title">
        基金定投 <span className="badge">{totals?.count != null ? `${totals.count} 个进行中` : "我的计划"}</span>
      </div>

      <div className="toolbar">
        <button className={`btn-sync ${syncing ? "syncing" : ""}`} disabled={syncing} onClick={doSync}>
          <span className="spinner"></span>
          <span className="btn-text">{syncing ? " 同步中..." : " 同步定投"}</span>
        </button>
        {progress > 0 && (
          <div className="progress-bar active">
            <div className="fill" style={{ width: `${progress}%` }}></div>
          </div>
        )}
        {statusText && <span className="status-text">{statusText}</span>}
      </div>

      {totals && (
        <div className="ration-summary">
          <div className="ration-summary-item">
            <div className="label">进行中计划</div>
            <div className="value">{totals.count} 个</div>
          </div>
          <div className="ration-summary-item">
            <div className="label">连续定投</div>
            <div className="value">{totals.consecutiveDays} 天</div>
          </div>
          <div className="ration-summary-item">
            <div className="label">本月已定投</div>
            <div className="value">¥ {fmtMoney(totals.monthlyAmount)}</div>
          </div>
        </div>
      )}

      <div className="tabs" role="tablist" aria-label="定投计划状态">
        {states.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={activeTab === s.id}
            className={`tab ${activeTab === s.id ? "active" : ""}`}
            onClick={() => setActiveTab(s.id)}
          >
            {s.label}
            {data?.byState?.[s.id]?.length ? ` (${data.byState[s.id].length})` : ""}
          </button>
        ))}
      </div>

      <div className="table-wrap">
        {data?.empty ? (
          <div className="empty-state">暂无定投数据，点击「同步定投」获取</div>
        ) : (
          <RationTable items={items} stateLabel={activeState?.label || ""} ranks={data?.ranks} />
        )}
      </div>

      <div className="timestamp">{timestamp}</div>
    </section>
  );
}
