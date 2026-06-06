import { useAuthStore } from "@/store/authStore";
import type { ChatMessage, SourceCitation } from "./api";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

export interface StreamCallbacks {
  onStart?: (streamId: string) => void;
  onToken?: (token: string) => void;
  onEnd?: (data: {
    message?: ChatMessage;
    sources?: SourceCitation[];
    refused?: boolean;
    aborted?: boolean;
  }) => void;
  onError?: (error: string, isQuotaError?: boolean) => void;
}

function parseSseBlock(block: string): { event: string; data: string } | null {
  const lines = block.split("\n");
  let event = "message";
  let data = "";

  for (const line of lines) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    if (line.startsWith("data:")) data += line.slice(5).trim();
  }

  return data ? { event, data } : null;
}

export function streamChatMessage(
  sessionId: string,
  content: string,
  callbacks: StreamCallbacks
): { stop: () => void } {
  const controller = new AbortController();
  const token = useAuthStore.getState().accessToken;

  (async () => {
    try {
      const response = await fetch(`${API_URL}/api/message/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ sessionId, content }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        callbacks.onError?.(
          (body as { error?: string }).error ?? `Request failed (${response.status})`
        );
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        callbacks.onError?.("Streaming not supported by browser");
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";

        for (const block of blocks) {
          const parsed = parseSseBlock(block);
          if (!parsed) continue;

          const payload = JSON.parse(parsed.data) as Record<string, unknown>;

          switch (parsed.event) {
            case "start":
              callbacks.onStart?.(payload.streamId as string);
              break;
            case "token":
              callbacks.onToken?.(payload.token as string);
              break;
            case "end":
              callbacks.onEnd?.({
                message: payload.message as ChatMessage | undefined,
                sources: payload.sources as SourceCitation[] | undefined,
                refused: payload.refused as boolean | undefined,
                aborted: payload.aborted as boolean | undefined,
              });
              break;
            case "error":
              callbacks.onError?.(
                payload.error as string,
                payload.isQuotaError as boolean | undefined
              );
              break;
          }
        }
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      callbacks.onError?.(
        error instanceof Error ? error.message : "Failed to connect to chat stream"
      );
    }
  })();

  return {
    stop: () => controller.abort(),
  };
}
