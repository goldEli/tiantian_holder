import { useState, useEffect, useCallback } from "react";

const VALID_TABS = ["overview", "index", "funds", "heatmap", "hqb", "recommend", "ration"];

function readHashTab() {
  const h = (typeof window !== "undefined" && window.location.hash || "").replace(/^#/, "");
  return VALID_TABS.includes(h) ? h : "overview";
}
import Summary from "./components/Summary";
import IndexSection from "./components/IndexSection";
import FundTable from "./components/FundTable";
import FundHeatmap from "./components/FundHeatmap";
import HqbTable from "./components/HqbTable";
import RecommendSection from "./components/RecommendSection";
import RationSection from "./components/RationSection";
import HistoryChart from "./components/HistoryChart";
import SuggestionRulesPanel from "./components/SuggestionRulesPanel";
import ThemeToggle from "./components/ThemeToggle";
import LanguageToggle from "./components/LanguageToggle";
import ErrorState from "./components/ErrorState";
import { Button } from "./components/ui/button";
import { Progress } from "./components/ui/progress";
import { Separator } from "./components/ui/separator";
import { Skeleton } from "./components/ui/skeleton";
import { Card } from "./components/ui/card";
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "./components/ui/tooltip";
import { Donut, DonutLegend } from "./components/ui/charts";
import { useSync } from "./hooks/useSync";
import { useI18n } from "./i18n.js";
import { fmtMoney, dailyFmt, moneyVal } from "./utils";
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
  Menu,
  X,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  PieChart,
  Grid3x3,
  AlertTriangle,
} from "lucide-react";

const ALLOCATION_KEYS = [
  { key: "fund", labelKey: "fundAssets", color: "var(--color-chart-1)" },
  { key: "hqb", labelKey: "hqb", color: "var(--color-chart-2)" },
  { key: "tg", labelKey: "tgAssets", color: "var(--color-chart-3)" },
  { key: "gdlc", labelKey: "wealthAssets", color: "var(--color-chart-4)" },
  { key: "pension", labelKey: "pensionAssets", color: "var(--color-chart-5)" },
  { key: "gold", labelKey: "goldAssets", color: "var(--color-primary)" },
];

const NAV_ITEMS = [
  { id: "overview", labelKey: "overview", icon: LayoutDashboard },
  { id: "index", labelKey: "marketIndex", icon: BarChart3 },
  { id: "funds", labelKey: "fundHoldings", icon: Wallet },
  { id: "heatmap", labelKey: "holdingsHeatmap", icon: Grid3x3 },
  { id: "hqb", labelKey: "hqb", icon: Landmark },
  { id: "recommend", labelKey: "recommendations", icon: Sparkles },
  { id: "ration", labelKey: "rationPlans", icon: CalendarClock },
];

function NavList({ activeTab, setActiveTab, collapsed, t, onNavigate }) {
  return (
    <nav className="flex-1 space-y-1 px-2 py-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => {
              setActiveTab(item.id);
              onNavigate?.();
            }}
            className={
              "relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors " +
              (isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground")
            }
            title={collapsed ? t(item.labelKey) : undefined}
          >
            {isActive && <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r bg-primary" />}
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t(item.labelKey)}</span>}
          </button>
        );
      })}
    </nav>
  );
}

function SidebarControls({ collapsed, t, setCollapsed }) {
  return (
    <div className="space-y-2 px-2 py-3">
      <ThemeToggle collapsed={collapsed} />
      <LanguageToggle collapsed={collapsed} />
      <button
        onClick={() => setCollapsed((v) => !v)}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/50 transition-colors"
        title={collapsed ? t("expandSidebar") : t("collapseSidebar")}
      >
        {collapsed ? (
          <PanelLeft className="h-4 w-4 shrink-0" />
        ) : (
          <PanelLeftClose className="h-4 w-4 shrink-0" />
        )}
        {!collapsed && <span>{t("collapseSidebar")}</span>}
      </button>
    </div>
  );
}

function OverviewDashboard({ data, setActiveTab, refreshKey }) {
  const { t } = useI18n();
  if (!data) {
    return <div className="py-12 text-center text-muted-foreground">{t("overviewNoHoldings")}</div>;
  }

  const funds = (data.list || []).filter((f) => f.ptype === "fund");
  const hqbCount = data.hqb?.totalCount || data.hqb?.holds?.length || 0;
  const dailySum = funds.reduce((acc, f) => acc + (moneyVal(f.dailyProfit) || 0), 0);

  const withDaily = funds
    .map((f) => ({ f, dv: moneyVal(f.dailyProfit) || 0 }))
    .filter((x) => Number.isFinite(x.dv) && x.dv !== 0);
  const gainers = [...withDaily].sort((a, b) => b.dv - a.dv).slice(0, 4);
  const losers = [...withDaily].sort((a, b) => a.dv - b.dv).slice(0, 4);

  const total = data.total || {};
  const totalVal = moneyVal(total.total) || 0;
  const donutData = ALLOCATION_KEYS.map(({ key, labelKey, color }) => {
    const v = moneyVal(total[key]) || 0;
    return { key, label: t(labelKey), value: v, color };
  }).filter((d) => d.value > 0);

  const quickLinks = [
    { id: "index", icon: BarChart3, labelKey: "marketIndex" },
    { id: "recommend", icon: Sparkles, labelKey: "overviewRecommendTop" },
    { id: "ration", icon: CalendarClock, labelKey: "overviewActivePlans" },
    { id: "hqb", icon: Landmark, labelKey: "hqb" },
  ];

  const renderMoverRow = ({ f, dv }) => {
    const cls = dv > 0 ? "text-profit" : dv < 0 ? "text-loss" : "text-muted-foreground";
    return (
      <div key={f.fundCode} className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-muted/50">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{f.fundName}</div>
          <div className="text-xs text-muted-foreground">{f.fundCode}</div>
        </div>
        <span className={"flex w-24 items-center justify-end gap-0.5 text-sm tabular-nums " + cls}>
          {dv > 0 ? <TrendingUp className="h-3 w-3" /> : dv < 0 ? <TrendingDown className="h-3 w-3" /> : null}
          {dailyFmt(f.dailyProfit)}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {data.total && <Summary total={data.total} />}

      {data.cached === false && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{t("overviewStaleBanner")}</span>
          <Button variant="ghost" size="sm" className="ml-auto h-6 px-2 text-xs" onClick={() => setActiveTab("overview")}>
            {t("syncData")}
          </Button>
        </div>
      )}

      <HistoryChart refreshKey={data?.ts} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2">
            <PieChart className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">{t("overviewAllocation")}</h3>
          </div>
          {donutData.length ? (
            <div className="flex items-center gap-4">
              <Donut data={donutData} size={140} thickness={20} centerLabel={fmtMoney(totalVal)} centerSub={t("totalAssets")} />
              <div className="min-w-0 flex-1">
                <DonutLegend data={donutData} />
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-muted-foreground">{t("noFundHoldings")}</div>
          )}
        </Card>

        <Card className="p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">{t("overviewTopMovers")}</h3>
            <Button variant="ghost" size="sm" onClick={() => setActiveTab("funds")}>
              {t("viewAll")}
              <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>
          {gainers.length || losers.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 text-xs font-medium text-profit">{t("overviewTopGainers")}</div>
                <div className="space-y-1">
                  {gainers.length ? gainers.map(renderMoverRow) : (
                    <div className="py-4 text-center text-xs text-muted-foreground">{t("overviewNoMovers")}</div>
                  )}
                </div>
              </div>
              <div>
                <div className="mb-1 text-xs font-medium text-loss">{t("overviewTopLosers")}</div>
                <div className="space-y-1">
                  {losers.length ? losers.map(renderMoverRow) : (
                    <div className="py-4 text-center text-xs text-muted-foreground">{t("overviewNoMovers")}</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-muted-foreground">{t("noFundHoldings")}</div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{t("overviewDailyProfit")}</div>
            <div className={"mt-1 text-2xl font-bold tabular-nums " + (dailySum > 0 ? "text-profit" : dailySum < 0 ? "text-loss" : "")}>
              {dailySum > 0 ? "+" : ""}{fmtMoney(dailySum)}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {funds.length} {t("unitFunds")} · {hqbCount} {t("hqb")}
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            {quickLinks.map(({ id, icon: Icon, labelKey }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className="flex flex-col items-start gap-2 rounded-xl border bg-card p-3 text-left transition-colors hover:bg-muted/50"
              >
                <Icon className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-medium">{t(labelKey)}</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function App() {
  const { t, locale } = useI18n();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTabState] = useState(readHashTab);

  useEffect(() => {
    const onHashChange = () => setActiveTabState(readHashTab());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const setActiveTab = useCallback((tab) => {
    setActiveTabState(tab);
    if (typeof window !== "undefined" && window.location.hash.replace(/^#/, "") !== tab) {
      window.history.replaceState(null, "", "#" + tab);
    }
  }, []);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const loadCache = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/holdings");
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

  const { syncing, progress, statusText, doSync } = useSync(loadCache);

  useEffect(() => {
    loadCache().catch(() => {});
  }, [loadCache]);

  const funds = (data?.list || []).filter((f) => f.ptype === "fund");
  const hqbCount = data?.hqb?.totalCount || 0;
  const isFresh = data?.cached;
  const timestamp = data?.ts
    ? t("lastSync") +
      " " +
      new Date(data.ts).toLocaleString(locale) +
      " (" +
      data.age_sec +
      t("secondsAgo") +
      (isFresh ? "" : t("expired")) +
      ")"
    : t("notSynced");

  const sidebarClass =
    "flex flex-col border-r bg-sidebar text-sidebar-foreground transition-all duration-200 " +
    (collapsed ? "w-16" : "w-56");

  return (
    <TooltipProvider>
      <div className="flex h-screen overflow-hidden">
        {/* Desktop sidebar */}
        <aside className={"hidden lg:flex " + sidebarClass}>
          <div className="flex items-center gap-3 px-4 py-5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
              {t("appLogo")}
            </div>
            {!collapsed && (
              <span className="whitespace-nowrap text-sm font-semibold">{t("appName")}</span>
            )}
          </div>
          <Separator />
          <NavList
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            collapsed={collapsed}
            t={t}
          />
          <Separator />
          <SidebarControls collapsed={collapsed} t={t} setCollapsed={setCollapsed} />
        </aside>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setMobileOpen(false)}
              aria-hidden
            />
            <aside className={"absolute inset-y-0 left-0 flex flex-col bg-sidebar text-sidebar-foreground shadow-xl " + (collapsed ? "w-16" : "w-56")}>
              <div className="flex items-center justify-between gap-3 px-4 py-5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
                    {t("appLogo")}
                  </div>
                  {!collapsed && (
                    <span className="truncate text-sm font-semibold">{t("appName")}</span>
                  )}
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label={t("collapseSidebar")}
                  className="rounded-md p-1 text-sidebar-foreground/70 hover:bg-sidebar-accent/50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <Separator />
              <NavList
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                collapsed={collapsed}
                t={t}
                onNavigate={() => setMobileOpen(false)}
              />
              <Separator />
              <SidebarControls collapsed={collapsed} t={t} setCollapsed={setCollapsed} />
            </aside>
          </div>
        )}

        {/* Main content */}
        <main className="flex-1 overflow-auto">
          {/* Top bar */}
          <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-background/95 backdrop-blur px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                aria-label={t("menu")}
                className="rounded-md p-1.5 text-foreground/70 hover:bg-muted lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="text-lg font-semibold">
                {t(NAV_ITEMS.find((n) => n.id === activeTab)?.labelKey || "overview")}
              </h1>
              {isFresh !== undefined && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      className={
                        "inline-flex h-2 w-2 rounded-full " + (isFresh ? "bg-emerald-500" : "bg-amber-500")
                      }
                    />
                  </TooltipTrigger>
                  <TooltipContent>{isFresh ? t("dataFresh") : t("dataStale")}</TooltipContent>
                </Tooltip>
              )}
            </div>
            <div className="flex items-center gap-3">
              {syncing && <Progress value={progress} className="hidden w-32 sm:block" />}
              {statusText && <span className="hidden text-xs text-muted-foreground sm:inline">{statusText}</span>}
              <Button size="sm" onClick={doSync} disabled={syncing}>
                <RefreshCw className={"mr-1.5 h-3.5 w-3.5 " + (syncing ? "animate-spin" : "")} />
                {syncing ? t("syncing") : t("syncData")}
              </Button>
            </div>
          </header>

          {/* Content area */}
          <div className="p-4 sm:p-6">
            {activeTab === "overview" &&
              (loading ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
                    {Array.from({ length: 7 }).map((_, i) => (
                      <Skeleton key={i} className="h-20" />
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <Skeleton className="h-64 lg:col-span-2" />
                    <Skeleton className="h-64" />
                  </div>
                </div>
              ) : error ? (
                <ErrorState message={error} onRetry={loadCache} />
              ) : (
                <OverviewDashboard data={data} setActiveTab={setActiveTab} refreshKey={data?.ts} />
              ))}

            {activeTab === "index" && <IndexSection />}

            {activeTab === "heatmap" &&
              (loading ? (
                <Skeleton className="h-96" />
              ) : error ? (
                <ErrorState message={error} onRetry={loadCache} />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold">{t("holdingsHeatmap")}</h2>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      {funds.length} {t("unitFunds")}
                    </span>
                  </div>
                  <div className="rounded-xl border bg-card p-4">
                    {data && <FundHeatmap list={data.list} total={moneyVal(data.total?.total) || 0} />}
                  </div>
                </div>
              ))}

            {activeTab === "funds" &&
              (loading ? (
                <Skeleton className="h-96" />
              ) : error ? (
                <ErrorState message={error} onRetry={loadCache} />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold">{t("fundHoldings")}</h2>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      {funds.length} {t("unitFunds")}
                    </span>
                  </div>
                  <SuggestionRulesPanel kind="holding" />
                  <div className="rounded-xl border bg-card p-4">
                    {data && <FundTable list={data.list} ranks={data.ranks} />}
                  </div>
                </div>
              ))}

            {activeTab === "hqb" &&
              (loading ? (
                <Skeleton className="h-96" />
              ) : error ? (
                <ErrorState message={error} onRetry={loadCache} />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold">{t("hqbDetails")}</h2>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      {hqbCount} {t("unitFunds")}
                    </span>
                  </div>
                  <div className="rounded-xl border bg-card p-4">
                    {data && <HqbTable hqb={data.hqb} />}
                  </div>
                </div>
              ))}

            {activeTab === "recommend" && <RecommendSection />}

            {activeTab === "ration" && <RationSection />}

            {activeTab !== "index" && activeTab !== "recommend" && activeTab !== "ration" && (
              <div className="mt-6 text-right text-xs text-muted-foreground">{timestamp}</div>
            )}
          </div>
        </main>
      </div>
    </TooltipProvider>
  );
}

export default App;
