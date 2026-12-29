"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/api/client";
import type { Kind, Period, Snapshot } from "./types";

export function useResource<T>(path: string) {
  const [state, setState] = useState<{
    path: string;
    data?: T;
    error?: unknown;
  }>({ path: "" });
  const latest = useRef<AbortController | null>(null);
  const reload = useCallback(async () => {
    latest.current?.abort();
    const controller = new AbortController();
    latest.current = controller;
    try {
      const data = await apiRequest<T>(path, { signal: controller.signal });
      if (!controller.signal.aborted) setState({ path, data });
    } catch (error) {
      if (!controller.signal.aborted) setState({ path, error });
    }
  }, [path]);
  useEffect(() => {
    void reload();
    return () => latest.current?.abort();
  }, [reload]);
  return {
    data: state.path === path ? state.data : undefined,
    error: state.path === path ? state.error : undefined,
    reload,
  };
}

export function usePlanning(businessId: string, kind: Kind, period?: Period) {
  const base = `/api/businesses/${encodeURIComponent(businessId)}/planning/${kind}`;
  const query = period
    ? `?start=${period.start_date}&end=${period.end_date}`
    : "";
  const resource = useResource<Snapshot>(base + query);
  return { ...resource, base };
}
