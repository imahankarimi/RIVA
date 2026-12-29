"use client";

import { useCallback, useEffect, useState } from "react";
import { getBusinessAccounts } from "@/lib/api/businesses";
import { ApiError } from "@/lib/api/client";
import { TRANSACTIONS_CHANGED_EVENT } from "@/components/transactions/AddIncomeContext";
import { demoAccounts } from "@/lib/mock/demoData";
import type { Account } from "@/lib/types";

interface UseAccountsResult {
  accounts: Account[];
  status: "loading" | "ready" | "empty" | "error";
  error: string | null;
  usingDemoData: boolean;
  refreshing: boolean;
  refetch: () => void;
}

/** Only a genuinely unreachable backend (no server to answer at all) falls back to
 *  demo data. A real response — even an error one — must never be silently masked. */
function isBackendUnreachable(err: unknown): boolean {
  return !(err instanceof ApiError);
}

export function useAccounts(businessId: string | null) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [status, setStatus] = useState<UseAccountsResult["status"]>("loading");
  const [error, setError] = useState<string | null>(null);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [owner, setOwner] = useState(businessId);
  const [version, setVersion] = useState(0);

  const refetch = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    window.addEventListener(TRANSACTIONS_CHANGED_EVENT, refetch);
    return () => window.removeEventListener(TRANSACTIONS_CHANGED_EVENT, refetch);
  }, [refetch]);

  useEffect(() => {
    if (!businessId) {
      setOwner(null);
      setAccounts([]);
      setStatus("loading");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    setError(null);

    getBusinessAccounts(businessId)
      .then((data) => {
        if (cancelled) return;
        setOwner(businessId);
        setAccounts(data);
        setUsingDemoData(false);
        setStatus(data.length === 0 ? "empty" : "ready");
      })
      .catch((err) => {
        if (cancelled) return;
        setOwner(businessId);
        if (isBackendUnreachable(err)) {
          setAccounts(demoAccounts);
          setUsingDemoData(true);
          setStatus("ready");
        } else {
          setAccounts([]);
          setUsingDemoData(false);
          setError(err instanceof Error ? err.message : "Unknown error");
          setStatus("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [businessId, version]);

  // Keep populated results in place only while refreshing the same workspace.
  const current = owner === businessId;
  const refreshing = current && status === "loading" && accounts.length > 0 && !usingDemoData;
  return {
    accounts: current ? accounts : [],
    status: !current ? "loading" : refreshing ? "ready" : status,
    refreshing,
    error: current ? error : null,
    usingDemoData: current && usingDemoData,
    refetch,
  } satisfies UseAccountsResult;
}
