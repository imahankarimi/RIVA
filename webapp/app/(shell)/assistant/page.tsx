"use client";

import { Drawer } from "@/components/webapp/SessionNavigation";
import { useContext } from "react";
import { AssistantChatView } from "@/components/chat/AssistantChatView";
import { ConversationSidebar } from "@/components/chat/ConversationSidebar";
import { useChatHistory } from "@/lib/hooks/useChatHistory";
import { useBusiness } from "@/app/providers";
import { usePreview } from "@/components/preview/PreviewProvider";
import { GuestAssistantView } from "@/components/preview/views/GuestAssistantView";

/**
 * RIVA AI — ChatGPT-style interface with persistent conversation sidebar.
 *
 * Guests get the product explanation and an authentication prompt instead of a
 * fake chat: the assistant is an account-only workflow, and no anonymous model
 * or conversation API is ever called.
 */
export default function AssistantPage() {
  const { business } = useBusiness();
  const { isGuest } = usePreview();

  if (isGuest || !business) return <GuestAssistantView />;

  return <AssistantWorkspace key={business.id} businessId={business.id} businessName={business.name} />;
}

function AssistantWorkspace({ businessId, businessName }: { businessId: string; businessName: string }) {
  const {open:sidebarOpen, toggle} = useContext(Drawer);
  const history = useChatHistory(businessId);

  return (
    <div className="flex h-full overflow-hidden bg-paper">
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
        onToggle={toggle}
      />

      {/* Main Chat Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <AssistantChatView
          key={`${businessId}-wapp-assistant`}
          businessId={businessId}
          businessName={businessName}
          scopeStatus={history.initialized ? "ready" : history.historyStatus}
          retryScope={history.refresh}
          initialMessages={history.activeMessages}
          conversationId={history.activeId}
          onConversationId={history.onConversationId}
          selectionKey={history.selectionKey}
        />
      </div>
    </div>
  );
}
