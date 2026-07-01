import { useStreamSync } from "./useStreamSync.js";

const STATE_KEYS = { active: "active", paused: "paused", terminated: "terminated" };

const getStatusText = (step, t) => {
  if (STATE_KEYS[step]) return t("syncStepRation", { state: t(STATE_KEYS[step]) });
  if (step === "rank") return t("syncStepRationRank");
  return null;
};

export function useRationSync(onDone, { stepCount = 4 } = {}) {
  return useStreamSync({ apiUrl: "/api/ration/sync", stepCount, getStatusText, onDone });
}
