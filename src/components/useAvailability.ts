"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchAvailability, type Availability } from "@/lib/booking";

export type AvailabilityState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: Availability };

// Loads free and blocked times once `enabled` is true. `reload` fetches them again.
export function useAvailability(enabled: boolean) {
  const [state, setState] = useState<AvailabilityState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let current = true;
    fetchAvailability().then(
      (data) => current && setState({ status: "ready", data }),
      () => current && setState({ status: "error" }),
    );
    return () => {
      current = false;
    };
  }, [enabled, attempt]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  return { availability: state, reload };
}
