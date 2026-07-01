import { useState, useEffect, useCallback } from "react";

// 读取 /api/history 历史快照，不触发 sync。refreshKey 变化(如持仓同步完成后)会自动重载。
export function useHistory(refreshKey) {
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/history");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      setPoints(Array.isArray(d?.points) ? d.points : []);
      setError(null);
    } catch (err) {
      setPoints([]);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload().catch(() => {});
  }, [reload, refreshKey]);

  return { points, loading, error, reload };
}
