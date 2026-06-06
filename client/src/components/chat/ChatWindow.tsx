import { useRef, useEffect } from "react";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import { useChatStore } from "@/store/chatStore";
import type { ChatMessage } from "@/lib/api";
import { motion } from "framer-motion";

interface ChatWindowProps {
  onSend: (content: string) => void;
  onStop: () => void;
  onRetry: (content: string) => void;
}

export function ChatWindow({ onSend, onStop, onRetry }: ChatWindowProps) {
  const { messages, streamingContent, isStreaming, activeSessionId } = useChatStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  const streamingMessage: ChatMessage | null =
    isStreaming && streamingContent
      ? {
          _id: "streaming",
          sessionId: activeSessionId ?? "",
          role: "assistant",
          content: streamingContent,
          sources: [],
          createdAt: new Date().toISOString(),
        }
      : null;

  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");

  if (!activeSessionId) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">
            柔
          </div>
          <h2 className="text-2xl font-semibold">AI Jujutsu Sensei</h2>
          <p className="max-w-md text-muted-foreground">
            Your personal Japanese Jujutsu instructor. Ask about techniques, throws, locks,
            chokes, kata, training methods, and martial arts philosophy.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 && !isStreaming && (
          <div className="flex h-full items-center justify-center p-8 text-center text-muted-foreground">
            Start your Jujutsu training session. What would you like to learn?
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message._id}
            message={message}
            onRetry={
              message.role === "assistant" && lastUserMessage
                ? () => onRetry(lastUserMessage.content)
                : undefined
            }
          />
        ))}

        {streamingMessage && (
          <MessageBubble message={streamingMessage} isStreaming />
        )}

        <div ref={bottomRef} />
      </div>

      <ChatInput onSend={onSend} onStop={onStop} isStreaming={isStreaming} disabled={isStreaming} />
    </div>
  );
}
