import { useState, useEffect, useCallback } from "react";
import { useIndexSync } from "../hooks/useIndexSync";

export default function IndexSection() {
  const [data, setData] = useState(null);

  const loadCache = useCallback(async () => {
    const res = await fetch("/api/index");
    const d = await res.json();
    if (!d.empty) setData(d);
  }, []);

  const { syncing, progress, statusText, doSync } = useIndexSync(loadCache);

  useEffect(() => {
    loadCache().catch(() => {});
  }, [loadCache]);

  const isFresh = data?.cached;
  const timestamp = data?.ts
    ? `指数更新于: ${new Date(data.ts).toLocaleString("zh-CN")}${isFresh ? "" : "（已过期）"}`
    : "指数数据尚未同步";

  return (
    <section className="index-section">
      <div className="section-title">
        重要指数 <span className="badge">最近收盘</span>
      </div>

      <div className="toolbar">
        <button className={`btn-sync ${syncing ? "syncing" : ""}`} disabled={syncing} onClick={doSync}>
          <span className="spinner"></span>
          <span className="btn-text">{syncing ? " 同步中..." : " 同步指数"}</span>
        </button>
        {progress > 0 && (
          <div className="progress-bar active">
            <div className="fill" style={{ width: `${progress}%` }}></div>
          </div>
        )}
        {statusText && <span className="status-text">{statusText}</span>}
      </div>

      {data?.groups ? (
        <div className="index-groups">
          {data.groups.map((g) => (
            <div className="index-group" key={g.name}>
              <div className="index-group-name">{g.name}</div>
              <div className="index-cards">
                {g.indices.map((idx) => (
                  <div className="index-card" key={idx.code}>
                    <div className="index-name">{idx.name}</div>
                    <div className={`index-price ${idx.changePct == null ? "" : idx.changePct > 0 ? "index-up" : idx.changePct < 0 ? "index-down" : ""}`}>
                      {idx.price != null ? idx.price.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "--"}
                    </div>
                    <div className={`index-change ${idx.changePct == null ? "" : idx.changePct > 0 ? "index-up" : idx.changePct < 0 ? "index-down" : ""}`}>
                      {idx.changePct != null ? (
                        <>
                          {idx.changePct > 0 ? "+" : ""}
                          {idx.changePct.toFixed(2)}%
                          {idx.change != null ? ` (${idx.change > 0 ? "+" : ""}${idx.change.toFixed(2)})` : ""}
                        </>
                      ) : "--"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">暂无指数数据，点击「同步指数」获取</div>
      )}

      <div className="timestamp">{timestamp}</div>
    </section>
  );
}
