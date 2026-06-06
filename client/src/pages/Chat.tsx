import { useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChatList } from "@/components/chat/ChatList";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { messageApi } from "@/lib/api";
import { streamChatMessage } from "@/lib/stream";
import { useChatStore } from "@/store/chatStore";
import type { ChatMessage } from "@/lib/api";

export function ChatPage() {
  const {
    activeSessionId,
    setMessages,
    addMessage,
    appendStreamToken,
    setStreaming,
    clearStreaming,
    resetStreamContent,
  } = useChatStore();

  const stopStreamRef = useRef<(() => void) | null>(null);

  useQuery({
    queryKey: ["messages", activeSessionId],
    queryFn: () =>
      messageApi.history(activeSessionId!).then((r) => {
        setMessages(r.data.messages);
        return r.data;
      }),
    enabled: !!activeSessionId,
  });

  const handleSend = useCallback(
    (content: string) => {
      if (!activeSessionId) return;

      const userMessage: ChatMessage = {
        _id: `temp-${Date.now()}`,
        sessionId: activeSessionId,
        role: "user",
        content,
        sources: [],
        createdAt: new Date().toISOString(),
      };

      addMessage(userMessage);
      resetStreamContent();
      setStreaming(true);

      const { stop } = streamChatMessage(activeSessionId, content, {
        onToken: (token) => appendStreamToken(token),
        onEnd: (data) => {
          clearStreaming();
          if (data.message) {
            addMessage(data.message);
          } else if (!data.aborted) {
            addMessage({
              _id: `assistant-${Date.now()}`,
              sessionId: activeSessionId,
              role: "assistant",
              content: "Response completed.",
              sources: data.sources ?? [],
              createdAt: new Date().toISOString(),
            });
          }
          stopStreamRef.current = null;
        },
        onError: (error) => {
          clearStreaming();
          addMessage({
            _id: `error-${Date.now()}`,
            sessionId: activeSessionId,
            role: "error",
            content: error,
            sources: [],
            createdAt: new Date().toISOString(),
          });
          stopStreamRef.current = null;
        },
      });

      stopStreamRef.current = stop;
    },
    [activeSessionId, addMessage, appendStreamToken, clearStreaming, resetStreamContent, setStreaming]
  );

  const handleStop = () => {
    stopStreamRef.current?.();
    clearStreaming();
  };

  return (
    <div className="flex h-full">
      <aside className="hidden w-72 border-r border-border md:block">
        <ChatList />
      </aside>
      <div className="flex flex-1 flex-col">
        <ChatWindow onSend={handleSend} onStop={handleStop} onRetry={handleSend} />
      </div>
    </div>
  );
}
