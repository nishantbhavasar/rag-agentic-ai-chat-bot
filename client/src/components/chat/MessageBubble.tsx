import ReactMarkdown from "react-markdown";
import { Copy, Check, RotateCcw } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { SourceCitations } from "./SourceCitations";
import type { ChatMessage } from "@/lib/api";

interface MessageBubbleProps {
  message: ChatMessage;
  isStreaming?: boolean;
  onRetry?: () => void;
}

export function MessageBubble({ message, isStreaming, onRetry }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";
  const isError = message.role === "error";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={cn("group flex w-full gap-4 px-4 py-6", {
        "bg-muted/20": !isUser,
        "justify-end": isUser,
      })}
    >
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          柔
        </div>
      )}

      <div className={cn("max-w-[80%] space-y-2", { "order-first": isUser })}>
        <div
          className={cn("rounded-2xl px-4 py-3 text-sm leading-relaxed", {
            "bg-primary text-primary-foreground": isUser,
            "bg-card border border-border": !isUser && !isError,
            "bg-destructive/10 text-destructive border border-destructive/20": isError,
          })}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown>{message.content}</ReactMarkdown>
              {isStreaming && (
                <span className="inline-block h-4 w-1 animate-pulse bg-primary ml-0.5" />
              )}
            </div>
          )}
        </div>

        {!isUser && !isStreaming && (
          <>
            <SourceCitations sources={message.sources} />
            <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <Button variant="ghost" size="sm" onClick={handleCopy}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
              {onRetry && (
                <Button variant="ghost" size="sm" onClick={onRetry}>
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
