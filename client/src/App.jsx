import { useState, useEffect, useCallback } from "react";
import Summary from "./components/Summary";
import FundTable from "./components/FundTable";
import HqbTable from "./components/HqbTable";
import RecommendSection from "./components/RecommendSection";
import RationSection from "./components/RationSection";
import ThemeToggle from "./components/ThemeToggle";
import { useSync } from "./hooks/useSync";
import "./App.css";

function App() {
  const [data, setData] = useState(null);

  const loadCache = useCallback(async () => {
    const res = await fetch("/api/holdings");
    const d = await res.json();
    if (!d.empty) setData(d);
  }, []);

  const { syncing, progress, statusText, doSync } = useSync(loadCache);

  useEffect(() => {
    loadCache().catch(() => {});
  }, [loadCache]);

  const funds = (data?.list || []).filter((f) => f.ptype === "fund");
  const hqbCount = data?.hqb?.totalCount || 0;
  const isFresh = data?.cached;
  const timestamp = data?.ts
    ? `上次同步: ${new Date(data.ts).toLocaleString("zh-CN")} (${data.age_sec}秒前${isFresh ? "" : "，已过期"})`
    : "尚未同步";

  return (
    <div className="container">
      <h1>
        天天基金 · 持仓总览 <span className={`dot ${isFresh ? "fresh" : ""}`}></span>
        <ThemeToggle />
      </h1>

      <div className="toolbar">
        <button className={`btn-sync ${syncing ? "syncing" : ""}`} disabled={syncing} onClick={doSync}>
          <span className="spinner"></span>
          <span className="btn-text">{syncing ? " 同步中..." : " 同步数据"}</span>
        </button>
        {progress > 0 && (
          <div className="progress-bar active">
            <div className="fill" style={{ width: `${progress}%` }}></div>
          </div>
        )}
        {statusText && <span className="status-text">{statusText}</span>}
      </div>

      {data && <Summary total={data.total} />}

      <div className="section-title">
        基金持仓 <span className="badge">{funds.length} 只</span>
      </div>
      <div className="table-wrap">{data && <FundTable list={data.list} ranks={data.ranks} />}</div>

      <div className="section-title" style={{ marginTop: 28 }}>
        活期宝持仓明细 <span className="badge">{hqbCount} 只</span>
      </div>
      <div className="table-wrap">{data && <HqbTable hqb={data.hqb} />}</div>

      <RecommendSection />

      <RationSection />

      <div className="timestamp">{timestamp}</div>
    </div>
  );
}

export default App;
