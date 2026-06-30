import { useState, useEffect, useCallback } from "react";
import { determineTrend } from "../suggestions.js";

// 只读取 /api/index 缓存，不触发 sync。返回大盘趋势。
export function useMarketTrend() {
  const [trend, setTrend] = useState("unknown");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/index");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      if (d && !d.empty && d.trend) {
        setTrend(d.trend);
        return;
      }
      // 缓存可能来自旧版本无 trend 字段，回退用 change20d 推导
      if (d && !d.empty) {
        setTrend(determineTrend({ hs300Change20d: d.hs300Change20d, zz500Change20d: d.zz500Change20d }));
        return;
      }
      setTrend("unknown");
    } catch {
      setTrend("unknown");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  return { trend, loading, reload: load };
}
