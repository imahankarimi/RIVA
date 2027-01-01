"use client";

import { useState } from "react";
import { AssistantChatView } from "@/components/chat/AssistantChatView";
import { ConversationSidebar } from "@/components/chat/ConversationSidebar";
import { useChatHistory } from "@/lib/hooks/useChatHistory";
import { useBusiness } from "@/app/providers";

export default function AssistantPage() {
  const { business } = useBusiness();
  return <AssistantWorkspace key={business.id} businessId={business.id} businessName={business.name} />;
}

function AssistantWorkspace({ businessId, businessName }: { businessId: string; businessName: string }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const history = useChatHistory(businessId);

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-paper">
      {/* Conversation Sidebar - ChatGPT style */}
      <ConversationSidebar
        grouped={history.grouped}
        historyStatus={history.historyStatus}
        retry={history.refresh}
        activeId={history.activeId}
        onSelect={history.selectConversation}
        onNew={history.startNew}
        onRemove={history.removeConversation}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      {/* Main Chat Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <AssistantChatView
          businessId={businessId}
          businessName={businessName}
          scopeStatus={history.initialized ? "ready" : history.historyStatus}
          retryScope={history.refresh}
          historyOpen={sidebarOpen}
          onToggleHistory={() => setSidebarOpen(v => !v)}
          initialMessages={history.activeMessages}
          conversationId={history.activeId}
          onConversationId={history.onConversationId}
          selectionKey={history.selectionKey}
        />
      </div>
    </div>
  );
}
