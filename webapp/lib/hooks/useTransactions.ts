"use client";

import { getBusinessTransactions } from "@/lib/api/transactions";
import type { Transaction } from "@/lib/types";
import { useLedgerRows } from "./useLedgerRows";

async function readTransactions(id: string, signal: AbortSignal): Promise<Transaction[]> {
  const rows = await getBusinessTransactions(id, undefined, signal);
  return rows.map(tx => ({ ...tx, amount: Number(tx.amount) }));
}

export function useTransactions(businessId: string | null) {
  const { rows, ...state } = useLedgerRows(businessId, readTransactions);
  return { transactions: rows, ...state };
}
