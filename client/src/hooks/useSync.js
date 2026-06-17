import { useState, useCallback } from "react";
import { useI18n } from "../i18n.js";

const STEP_TEXT_KEYS = { total: "syncStepTotal", list: "syncStepList", hqb: "syncStepHqb", pension: "syncStepPension", gold: "syncStepGold", rank: "syncStepRank" };
const STEPS = Object.keys(STEP_TEXT_KEYS);
const STEP_COUNT = STEPS.length;

export function useSync(onDone) {
  const { t } = useI18n();
  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");

  const doSync = useCallback(async () => {
    setSyncing(true);
    setProgress(0);
    setStatusText("");

    const stepsDone = {};

    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const msg = JSON.parse(line);
            if (msg.step === "error") {
              setStatusText(t("syncError", { message: msg.text }));
              return;
            }
            if (msg.step === "done") {
              setProgress(100);
              setStatusText(t("syncDone"));
              break;
            }
            stepsDone[msg.step] = true;
            setProgress(Math.round(Object.keys(stepsDone).length / STEP_COUNT * 100));
            setStatusText(t(STEP_TEXT_KEYS[msg.step]) || msg.text);
          } catch {}
        }
      }

      if (onDone) await onDone();
    } catch (err) {
      setStatusText(t("syncFailed", { message: err.message }));
    } finally {
      setSyncing(false);
      setTimeout(() => {
        setProgress(0);
        setStatusText("");
      }, 2000);
    }
  }, [onDone, t]);

  return { syncing, progress, statusText, doSync };
}
