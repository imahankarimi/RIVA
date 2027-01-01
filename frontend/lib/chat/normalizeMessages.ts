import type { ConversationActionPayload, ConversationMessage } from "@/lib/api/conversations";
import type { ChatAction, ChatMessage } from "@/lib/types";

/** History stores previews and success rows but no durable pending-action ID
 * or per-preview posting status. Show saved receipts without enabling replay.
 * Live previews returned by /api/chat retain the existing confirmation flow. */
export function normalizeMessages(rows: ConversationMessage[]): ChatMessage[] {
  const result: ChatMessage[] = [];
  for (const row of rows) {
    const action = row.action as (ConversationActionPayload & { transactions?: ChatAction[] }) | null | undefined;
    if (row.msgType === "confirmation_required") {
      if (row.content) result.push({ id: `${row.id}:text`, role: row.role, kind: "text", text: row.content });
      const transactions = action && Array.isArray(action.transactions) ? action.transactions : row.action ? [row.action as ChatAction] : [];
      for (const [index, txn] of transactions.entries()) result.push({ id: `${row.id}:preview:${index}`, role: row.role, kind: "transaction", action: txn, status: "archived" });
      continue;
    }
    result.push({ id: row.id, role: row.role, kind: row.msgType === "success" ? "success" : row.msgType === "error" ? "error" : "text", text: row.content });
  }
  return result;
}
