import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { http } from "@/lib/api";

export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    http<T>(path)
      .then((d) => { if (active) { setData(d); setError(null); } })
      .catch((e: Error) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload };
}

/** Mark an assignment done / not done, then run onDone (usually a reload). */
export function useToggleComplete(onDone: () => void) {
  const [busyId, setBusyId] = useState<number | null>(null);

  const toggle = useCallback(
    async (a: { id: number; completedAt: string | null }) => {
      setBusyId(a.id);
      try {
        await http(`/student/assignments/${a.id}/complete`, {
          method: "PATCH",
          body: JSON.stringify({ completed: !a.completedAt }),
        });
        toast.success(a.completedAt ? "Marked as not done" : "Nice work! Marked as done");
        onDone();
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setBusyId(null);
      }
    },
    [onDone]
  );

  return { busyId, toggle };
}