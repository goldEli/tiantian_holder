import { useState, useEffect, useCallback } from "react";
import Summary from "./components/Summary";
import IndexSection from "./components/IndexSection";
import FundTable from "./components/FundTable";
import HqbTable from "./components/HqbTable";
import RecommendSection from "./components/RecommendSection";
import RationSection from "./components/RationSection";
import ThemeToggle from "./components/ThemeToggle";
import { Button } from "./components/ui/button";
import { Progress } from "./components/ui/progress";
import { Separator } from "./components/ui/separator";
import { TooltipProvider } from "./components/ui/tooltip";
import { useSync } from "./hooks/useSync";
import {
  LayoutDashboard,
  BarChart3,
  Wallet,
  Landmark,
  Sparkles,
  CalendarClock,
  RefreshCw,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "overview", label: "总览", icon: LayoutDashboard },
  { id: "index", label: "市场指数", icon: BarChart3 },
  { id: "funds", label: "基金持仓", icon: Wallet },
  { id: "hqb", label: "活期宝", icon: Landmark },
  { id: "recommend", label: "基金推荐", icon: Sparkles },
  { id: "ration", label: "基金定投", icon: CalendarClock },
];

function App() {
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [collapsed, setCollapsed] = useState(false);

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
    ? "上次同步: " +
      new Date(data.ts).toLocaleString("zh-CN") +
      " (" +
      data.age_sec +
      "秒前" +
      (isFresh ? "" : "，已过期") +
      ")"
    : "尚未同步";

  return (
    <TooltipProvider>
      <div className="flex h-screen overflow-hidden">
        {/* Sidebar */}
        <aside
          className={
            "flex flex-col border-r bg-sidebar text-sidebar-foreground transition-all duration-200 " +
            (collapsed ? "w-16" : "w-56")
          }
        >
          {/* Logo area */}
          <div className="flex items-center gap-3 px-4 py-5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
              天
            </div>
            {!collapsed && (
              <span className="whitespace-nowrap text-sm font-semibold">天天基金</span>
            )}
          </div>

          <Separator />

          {/* Nav items */}
          <nav className="flex-1 space-y-1 px-2 py-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors " +
                    (isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground")
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </nav>

          <Separator />

          {/* Bottom controls */}
          <div className="space-y-2 px-2 py-3">
            <ThemeToggle collapsed={collapsed} />
            <button
              onClick={() => setCollapsed((v) => !v)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/50 transition-colors"
              title={collapsed ? "展开侧栏" : "收起侧栏"}
            >
              {collapsed ? (
                <PanelLeft className="h-4 w-4 shrink-0" />
              ) : (
                <PanelLeftClose className="h-4 w-4 shrink-0" />
              )}
              {!collapsed && <span>收起侧栏</span>}
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-auto">
          {/* Top bar */}
          <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-background/95 backdrop-blur px-6 py-3">
            <div className="flex items-center gap-4">
              <h1 className="text-lg font-semibold">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label || "总览"}
              </h1>
              {isFresh !== undefined && (
                <span
                  className={
                    "inline-flex h-2 w-2 rounded-full " + (isFresh ? "bg-emerald-500" : "bg-amber-500")
                  }
                />
              )}
            </div>
            <div className="flex items-center gap-3">
              {syncing && <Progress value={progress} className="w-32" />}
              {statusText && <span className="text-xs text-muted-foreground">{statusText}</span>}
              <Button size="sm" onClick={doSync} disabled={syncing}>
                <RefreshCw className={"mr-1.5 h-3.5 w-3.5 " + (syncing ? "animate-spin" : "")} />
                {syncing ? "同步中..." : "同步数据"}
              </Button>
            </div>
          </header>

          {/* Content area */}
          <div className="p-6">
            {activeTab === "overview" && (
              <div className="space-y-6">
                {data && <Summary total={data.total} />}
              </div>
            )}

            {activeTab === "index" && <IndexSection />}

            {activeTab === "funds" && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold">基金持仓</h2>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {funds.length} 只
                  </span>
                </div>
                <div className="rounded-xl border bg-card p-4">
                  {data && <FundTable list={data.list} ranks={data.ranks} />}
                </div>
              </div>
            )}

            {activeTab === "hqb" && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold">活期宝持仓明细</h2>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {hqbCount} 只
                  </span>
                </div>
                <div className="rounded-xl border bg-card p-4">
                  {data && <HqbTable hqb={data.hqb} />}
                </div>
              </div>
            )}

            {activeTab === "recommend" && <RecommendSection />}

            {activeTab === "ration" && <RationSection />}

            <div className="mt-6 text-right text-xs text-muted-foreground">{timestamp}</div>
          </div>
        </main>
      </div>
    </TooltipProvider>
  );
}

export default App;
