"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createConversation,
  deleteConversation,
  listConversations,
} from "@/lib/api/conversations";
import { groupByRecency } from "@/lib/chatHistory/store";
import type { ConversationSummary } from "@/lib/api/conversations";
import type { ChatMessage } from "@/lib/types";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function storageKey(businessId: string) {
  return `riva.active_conversation.${businessId}`;
}

/**
 * Backend-persisted conversation history.
 *
 * - "New Chat" creates a real conversation server-side (with its own ID), so
 *   refreshing the page keeps it.
 * - Selecting a conversation loads its messages.
 * - The active conversation ID is the single source of truth — no message
 *   mixing across conversations.
 * - `selectionKey` changes ONLY on explicit user actions (select/new). When
 *   the backend assigns an ID to the current lazy new chat (via
 *   onConversationId), `activeId` changes but `selectionKey` stays stable —
 *   so the chat view keeps its in-flight messages instead of resetting.
 */
export function useChatHistory(businessId: string) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [historyStatus, setHistoryStatus] = useState<"loading" | "ready" | "error">("loading");
  const latestRequest = useRef(0);
  const restored = useRef(false);
  const creating = useRef(false);
  const [initialized, setInitialized] = useState(false);
  const [selectionVersion, setSelectionVersion] = useState(0);
  const [creatingNew, setCreatingNew] = useState(false);

  const refresh = useCallback(() => {
    if (!businessId) return;
    const request = ++latestRequest.current;
    setHistoryStatus("loading");
    listConversations(businessId)
      .then(rows => {
        if (request !== latestRequest.current) return;
        setConversations(rows);
        if (!restored.current) {
          // Local storage is merely a preference. Restore only an identifier
          // returned by this business's scoped conversation list.
          let saved: string | null = null;
          try { saved = window.localStorage.getItem(storageKey(businessId)); } catch {}
          setActiveId(rows.some(row => row.id === saved) ? saved : null);
          setSelectionVersion(v => v + 1);
          restored.current = true;
          setInitialized(true);
        }
        setHistoryStatus("ready");
      })
      .catch(() => {
        if (request === latestRequest.current) setHistoryStatus("error");
      });
  }, [businessId]);

  // The route mounts one keyed hook instance per business. Invalidate list
  // completions on unmount and never restore a cross-business stored ID.
  useEffect(() => {
    refresh();
    return () => { latestRequest.current += 1; };
  }, [refresh]);

  useEffect(() => {
    if (!initialized) return;
    try {
      if (activeId) window.localStorage.setItem(storageKey(businessId), activeId);
      else window.localStorage.removeItem(storageKey(businessId));
    } catch {}
  }, [activeId, businessId, initialized]);

  /** Create a brand-new conversation server-side and make it active. */
  const startNew = useCallback(async () => {
    if (!businessId || !restored.current || creating.current) return;
    creating.current = true;
    setCreatingNew(true);
    try {
      const created = await createConversation(businessId);
      setActiveId(created.id);
      setActiveMessages([]);
      setSelectionVersion((v) => v + 1);
      refresh();
    } catch {
      setHistoryStatus("error");
    } finally {
      creating.current = false;
      setCreatingNew(false);
    }
  }, [businessId, refresh]);

  /** Load and switch to an existing conversation (user action). */
  const selectConversation = useCallback((id: string) => {
    if (!conversations.some(row => row.id === id)) return;
    setActiveId(id);
    setActiveMessages([]);
    setSelectionVersion((v) => v + 1);
  }, [conversations]);

  const removeConversation = useCallback(
    async (id: string) => {
      if (!conversations.some(row => row.id === id)) return false;
      try {
        await deleteConversation(id);
      } catch {
        setHistoryStatus("error");
        return false;
      }
      latestRequest.current += 1;
      setHistoryStatus("ready");
      setConversations((prev) => prev.filter((c) => c.id !== id));
      setActiveId((current) => {
        if (current !== id) return current;
        // The active conversation was deleted — reset to "New Chat" state
        setActiveMessages([]);
        setSelectionVersion((v) => v + 1);
        return null;
      });
      return true;
    },
    [conversations]
  );

  /**
   * Called by the chat view when the backend reports a conversation ID.
   * Usually this is the first message of a brand-new lazy conversation. We
   * update activeId + refresh history, but do NOT bump selectionVersion, so
   * the chat view's in-flight messages survive.
   */
  const onConversationId = useCallback(
    (id: string) => {
      setActiveId(id);
      refresh();
    },
    [refresh]
  );

  const grouped = useMemo(
    () => groupByRecency(conversations.map((c) => ({ ...c, updatedAt: c.updatedAt }))),
    [conversations]
  );

  const selectionKey = `${businessId}:${selectionVersion}`;

  return {
    conversations,
    grouped,
    activeId,
    activeMessages,
    historyStatus,
    initialized,
    refresh,
    creatingNew,
    selectionKey,
    startNew,
    selectConversation,
    removeConversation,
    onConversationId,
  };
}

export { uid };
