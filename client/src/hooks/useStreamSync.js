import { useState, useCallback, useRef, useEffect } from "react";
import { useI18n } from "../i18n.js";

/**
 * Shared streaming-sync state machine for the POST /api/.../sync endpoints.
 *
 * @param {object} opts
 * @param {string} opts.apiUrl         - Sync endpoint to POST.
 * @param {number} opts.stepCount      - Denominator for progress (expected non-done steps).
 * @param {(step: string, t: (k: string, p?: object) => string) => string|null} opts.getStatusText
 *        Map an incoming step to localized status text, or null to fall back to msg.text.
 * @param {() => Promise<void>} [opts.onDone] - Called after a successful "done" step.
 */
export function useStreamSync({ apiUrl, stepCount, getStatusText, onDone }) {
  const { t } = useI18n();
  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const resetTimer = useRef(null);

  const doSync = useCallback(async () => {
    setSyncing(true);
    setProgress(0);
    setStatusText("");

    const stepsDone = {};

    try {
      const res = await fetch(apiUrl, { method: "POST" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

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
            setStatusText(getStatusText(msg.step, t) || msg.text);
          } catch {}
        }
      }

      if (onDone) await onDone();
    } catch (err) {
      setStatusText(t("syncFailed", { message: err.message }));
    } finally {
      setSyncing(false);
      resetTimer.current = setTimeout(() => {
        setProgress(0);
        setStatusText("");
      }, 2000);
    }
  }, [apiUrl, stepCount, getStatusText, onDone, t]);

  useEffect(() => {
    return () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  return { syncing, progress, statusText, doSync };
}
