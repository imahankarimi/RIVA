"use client";

import { LedgerReads } from "@/components/webapp/SessionNavigation";
import { useContext, useCallback, useEffect, useRef, useState } from "react";
import { getStoredToken } from "@/lib/api/client";
import { TRANSACTIONS_CHANGED_EVENT } from "@/components/transactions/AddIncomeContext";

type Snapshot<T> = {
  owner: string | null;
  rows: T[];
  status: "loading" | "ready" | "empty" | "error";
};

// SessionKeyed remounts this state on identity changes. Never cache ledger
// responses across sessions or reuse a read that predates a journal mutation.
export function useLedgerRows<T>(owner: string | null, read: (id: string, signal: AbortSignal) => Promise<T[]>) {
  const reads = useContext(LedgerReads);
  const request = useRef<AbortController>();
  const [snapshot, setSnapshot] = useState<Snapshot<T>>(() => {
    const last = reads?.get(read);
    // Always revalidate. Keep the last successful view during quick tab switches.
    const reuse = owner && last?.owner === owner && performance.now() - last.at < 15000;
    return {owner, rows:reuse ? last.rows as T[] : [], status:"loading"};
  });
  const refetch = useCallback(async () => {
    request.current?.abort();
    if (!owner || !getStoredToken()) {
      setSnapshot({ owner, rows: [], status: "empty" });
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setSnapshot(old => ({ owner, rows: old.owner === owner ? old.rows : [], status: "loading" }));
    try {
      const rows = await read(owner, controller.signal);
      if (!controller.signal.aborted) {
        reads?.set(read, {owner, rows, at:performance.now()});
        setSnapshot({ owner, rows, status: rows.length ? "ready" : "empty" });
      }
    } catch {
      if (!controller.signal.aborted) reads?.delete(read);
      // Views supply a localized, retryable message. Never render server details.
      if (!controller.signal.aborted) setSnapshot({ owner, rows: [], status: "error" });
    }
  }, [owner, read, reads]);

  useEffect(() => {
    void refetch();
    window.addEventListener(TRANSACTIONS_CHANGED_EVENT, refetch);
    return () => {
      request.current?.abort();
      window.removeEventListener(TRANSACTIONS_CHANGED_EVENT, refetch);
    };
  }, [refetch]);

  const current = snapshot.owner === owner;
  const refreshing = current && snapshot.status === "loading" && snapshot.rows.length > 0;
  return {
    rows: current ? snapshot.rows : [],
    status: !current ? "loading" : refreshing ? "ready" : snapshot.status,
    refreshing, refetch, usingDemoData: false, error: null,
  } as const;
}
