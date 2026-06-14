import { useState, useCallback } from "react";

export function useRecommendSync(onDone, { stepCount = 5 } = {}) {
  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");

  const doSync = useCallback(async () => {
    setSyncing(true);
    setProgress(0);
    setStatusText("");

    const stepsDone = {};

    try {
      const res = await fetch("/api/recommend/sync", { method: "POST" });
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
              setStatusText("错误: " + msg.text);
              return;
            }
            if (msg.step === "done") {
              setProgress(100);
              setStatusText("同步完成");
              break;
            }
            stepsDone[msg.step] = true;
            setProgress(Math.round((Object.keys(stepsDone).length / stepCount) * 100));
            setStatusText(msg.text);
          } catch {}
        }
      }

      if (onDone) await onDone();
    } catch (err) {
      setStatusText("同步失败: " + err.message);
    } finally {
      setSyncing(false);
      setTimeout(() => {
        setProgress(0);
        setStatusText("");
      }, 2000);
    }
  }, [onDone, stepCount]);

  return { syncing, progress, statusText, doSync };
}
