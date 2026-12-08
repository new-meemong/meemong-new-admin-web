"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";

export function updateDashboardFilters(patch: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  // App Router syncs native history changes to useSearchParams without adding back-button steps.
  window.history.replaceState(null, "", url);
}

export function useDashboardFilter<T extends string>(
  key: string | undefined,
  initial: T,
  allowed?: readonly T[],
) {
  const params = useSearchParams();
  const [local, setLocal] = useState(initial);
  const raw = key && params ? params.get(key) : local;
  const value =
    raw !== null && (!allowed || allowed.some((option) => option === raw))
      ? (raw as T)
      : initial;
  return [
    value,
    (next: T) => {
      if (key && params)
        updateDashboardFilters({ [key]: next === initial ? null : next });
      else setLocal(next);
    },
  ] as const;
}
