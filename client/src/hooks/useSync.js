import { useStreamSync } from "./useStreamSync.js";

const STEP_TEXT_KEYS = {
  total: "syncStepTotal",
  list: "syncStepList",
  hqb: "syncStepHqb",
  pension: "syncStepPension",
  gold: "syncStepGold",
  rank: "syncStepRank",
};
const STEP_COUNT = Object.keys(STEP_TEXT_KEYS).length;

const getStatusText = (step, t) => t(STEP_TEXT_KEYS[step]) || null;

export function useSync(onDone) {
  return useStreamSync({ apiUrl: "/api/sync", stepCount: STEP_COUNT, getStatusText, onDone });
}
