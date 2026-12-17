import { useEffect, useRef, useState, useCallback } from "react";

// Polls `fetcher` every `intervalMs` (default 10s per the plan's MVP scope
// — no websockets). Pauses while the tab is hidden so we're not burning
// API calls (and Lambda invocations) in a background tab during the demo.
export function usePolling(fetcher, { intervalMs = 10000, deps = [] } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const refetch = useCallback(async () => {
    try {
      const result = await fetcherRef.current();
      setData(result);
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let intervalId;

    const tick = async () => {
      if (document.hidden) return;
      if (cancelled) return;
      await refetch();
    };

    tick(); // fire immediately on mount/dep change, don't wait a full interval
    intervalId = setInterval(tick, intervalMs);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs, refetch, ...deps]);

  return { data, error, loading, refetch };
}
