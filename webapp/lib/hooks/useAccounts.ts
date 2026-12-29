"use client";

import { getBusinessAccounts } from "@/lib/api/businesses";
import { useLedgerRows } from "./useLedgerRows";

export function useAccounts(businessId: string | null) {
  const { rows, ...state } = useLedgerRows(businessId, getBusinessAccounts);
  return { accounts: rows, ...state };
}
