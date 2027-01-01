"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, apiRequest, DEFAULT_TIMEOUT_MS } from "@/lib/api/client";
import type { Kind, Period, Snapshot } from "./types";
import { retainPlanningSnapshot } from "../../../design-system/planning-data";

interface ResourceState<T> {
  path: string;
  data?: T;
  error?: unknown;
  refreshing?: boolean;
}

export function useResource<T>(path: string) {
  const [state, setState] = useState<ResourceState<T>>({ path: "" });
  const latest = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; latest.current?.abort(); };
  }, []);
  const reload = useCallback(async () => {
    if (!mounted.current) return false;
    latest.current?.abort();
    const controller = new AbortController();
    latest.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, DEFAULT_TIMEOUT_MS);
    setState((previous) => ({ path, data: retainPlanningSnapshot(previous, path), refreshing: true }));
    try {
      const data = await apiRequest<T>(path, { signal: controller.signal });
      if (timedOut) throw new ApiError("Request timed out", 408);
      if (latest.current === controller && !controller.signal.aborted && mounted.current) {
        setState({ path, data, refreshing: false });
        return true;
      }
      return false;
    } catch (error) {
      if (latest.current === controller && (!controller.signal.aborted || timedOut) && mounted.current) {
        // Never keep snapshots when authorization, tenancy or existence can no
        // longer be established. Other refresh failures can show same-path data
        // as a clearly marked, read-only snapshot until another verified read.
        const status = error instanceof ApiError ? error.status : undefined;
        setState((previous) => ({ path, data: retainPlanningSnapshot(previous, path, status), error: timedOut ? new ApiError("Request timed out", 408) : error, refreshing: false }));
      }
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }, [path]);
  useEffect(() => {
    void reload();
    return () => latest.current?.abort();
  }, [reload]);
  return {
    data: state.path === path ? state.data : undefined,
    error: state.path === path ? state.error : undefined,
    refreshing: state.path !== path || Boolean(state.refreshing),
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
