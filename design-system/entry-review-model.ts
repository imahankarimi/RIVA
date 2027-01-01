/** View and submit guard for the same double-entry account pair used by the
 * existing manual transaction confirmation endpoint. Never creates a balance. */
export type EntryAccount = { id: string; name: string; type: string };
export function resolveEntryAccounts(accounts: readonly EntryAccount[], kind: "income"|"spent", ids:{deposit:string;revenue:string;expense:string;paidFrom:string}) {
  const select=(type:string,id:string)=>accounts.find(a=>a.type===type&&a.id===id);
  return kind==="income" ? {debit:select("asset",ids.deposit),credit:select("revenue",ids.revenue)} : {debit:select("expense",ids.expense),credit:select("asset",ids.paidFrom)};
}
