import { useState, useCallback } from "react";
import { useI18n } from "../i18n.js";

export function useIndexSync(onDone, { stepCount = 1 } = {}) {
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
      const res = await fetch("/api/index/sync", { method: "POST" });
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
            setProgress(Math.round((Object.keys(stepsDone).length / stepCount) * 100));
            setStatusText(msg.step === "fetch" ? t("syncStepIndexFetch") : msg.text);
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
  }, [onDone, stepCount, t]);

  return { syncing, progress, statusText, doSync };
}
