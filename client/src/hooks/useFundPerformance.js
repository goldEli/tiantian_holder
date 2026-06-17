import { useCallback, useRef, useState } from "react";

const cache = new Map();

export function _resetFundPerformanceCache() {
  cache.clear();
}

export function useFundPerformance() {
  const [state, setState] = useState({ loading: false, data: null, error: null });
  const inflight = useRef(new Map());

  const fetchOne = useCallback(async (code) => {
    if (!code || !/^\d{6}$/.test(String(code))) return;
    if (cache.has(code)) {
      setState({ loading: false, data: cache.get(code), error: null });
      return;
    }
    if (inflight.current.has(code)) {
      try {
        const data = await inflight.current.get(code);
        setState({ loading: false, data, error: null });
      } catch (err) {
        setState({ loading: false, data: null, error: err.message });
      }
      return;
    }
    setState({ loading: true, data: null, error: null });
    const p = fetch(`/api/fund/${code}/performance`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((d) => {
        cache.set(code, d);
        return d;
      })
      .finally(() => inflight.current.delete(code));
    inflight.current.set(code, p);
    try {
      const data = await p;
      setState({ loading: false, data, error: null });
    } catch (err) {
      setState({ loading: false, data: null, error: err.message });
    }
  }, []);

  return { ...state, fetchOne };
}
