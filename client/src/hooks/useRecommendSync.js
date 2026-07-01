import { useStreamSync } from "./useStreamSync.js";

const PERIOD_KEYS = { w: "w", m: "m", q: "q", hy: "hy", y: "y" };

const getStatusText = (step, t) =>
  PERIOD_KEYS[step] ? t("syncStepRecommend", { period: t(PERIOD_KEYS[step]) }) : null;

export function useRecommendSync(onDone, { stepCount = 5 } = {}) {
  return useStreamSync({ apiUrl: "/api/recommend/sync", stepCount, getStatusText, onDone });
}
