import { useState, useEffect, useCallback } from "react";
import Summary from "./components/Summary";
import IndexSection from "./components/IndexSection";
import FundTable from "./components/FundTable";
import HqbTable from "./components/HqbTable";
import RecommendSection from "./components/RecommendSection";
import RationSection from "./components/RationSection";
import ThemeToggle from "./components/ThemeToggle";
import { useSync } from "./hooks/useSync";
import "./App.css";

const NAV_TABS = [
  { id: "overview", label: "总览" },
  { id: "index", label: "市场指数" },
  { id: "funds", label: "基金持仓" },
  { id: "hqb", label: "活期宝" },
  { id: "recommend", label: "基金推荐" },
  { id: "ration", label: "基金定投" },
];

function App() {
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");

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
      <div className="sticky-top">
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

        <nav className="nav-tabs" role="tablist">
          {NAV_TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={activeTab === t.id}
              className={`nav-tab ${activeTab === t.id ? "active" : ""}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="tab-content">
        {activeTab === "overview" && (
          <>
            {data && <Summary total={data.total} />}
          </>
        )}

        {activeTab === "index" && <IndexSection />}

        {activeTab === "funds" && (
          <>
            <div className="section-title">
              基金持仓 <span className="badge">{funds.length} 只</span>
            </div>
            <div className="table-wrap">{data && <FundTable list={data.list} ranks={data.ranks} />}</div>
          </>
        )}

        {activeTab === "hqb" && (
          <>
            <div className="section-title">
              活期宝持仓明细 <span className="badge">{hqbCount} 只</span>
            </div>
            <div className="table-wrap">{data && <HqbTable hqb={data.hqb} />}</div>
          </>
        )}

        {activeTab === "recommend" && <RecommendSection />}

        {activeTab === "ration" && <RationSection />}
      </div>

      <div className="timestamp">{timestamp}</div>
    </div>
  );
}

export default App;
