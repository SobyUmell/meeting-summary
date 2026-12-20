import { useEffect, useState } from "react";

import type { QuotaError } from "../api/summarize-meeting";

export function formatWait(seconds: number) {
  if (seconds < 60) return seconds + " с";
  const minutes = Math.ceil(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return [hours && hours + " ч", minutes % 60 && (minutes % 60) + " мин"]
    .filter(Boolean)
    .join(" ");
}

export function useRetryDelay() {
  const [retryAt, setRetryAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  function start(error: QuotaError) {
    setRetryAt(error.retryAt);
    setRemaining(Math.max(0, Math.ceil((error.retryAt - Date.now()) / 1000)));
  }
  useEffect(() => {
    if (!retryAt) return;
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      const ms = retryAt - Date.now();
      setRemaining(Math.max(0, Math.ceil(ms / 1000)));
      if (ms > 0)
        timer = setTimeout(
          tick,
          Math.min(ms, ms > 60000 ? ms % 60000 || 60000 : 1000),
        );
    }
    tick();
    return () => clearTimeout(timer);
  }, [retryAt]);
  return { start, remaining };
}
