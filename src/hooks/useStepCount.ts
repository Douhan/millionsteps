import { useEffect, useState } from "react";
import { getTodaySteps } from "../services/health/healthService";

export function useStepCount() {
  const [steps, setSteps] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const v = await getTodaySteps();
      setSteps(v);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  return { steps, loading, refresh: load, setLoading, setSteps };
}
