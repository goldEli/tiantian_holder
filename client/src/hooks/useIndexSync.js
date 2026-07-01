import { useStreamSync } from "./useStreamSync.js";

const getStatusText = (step, t) => (step === "fetch" ? t("syncStepIndexFetch") : null);

export function useIndexSync(onDone, { stepCount = 1 } = {}) {
  return useStreamSync({ apiUrl: "/api/index/sync", stepCount, getStatusText, onDone });
}
