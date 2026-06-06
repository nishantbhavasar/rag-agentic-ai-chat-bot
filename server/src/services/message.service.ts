import { runJujutsuAgent } from "../ai/graph/jujutsuAgent.js";
import {
  loadSessionMessages,
  summarizeIfNeeded,
  saveMessage,
} from "../ai/memory/conversationMemory.js";
import { getChatSession, touchChatSession } from "./chat.service.js";
import { sanitizeUserInput } from "../utils/sanitize.js";

export interface SendMessageOptions {
  userId: string;
  sessionId: string;
  content: string;
  onToken?: (token: string) => void;
  signal?: AbortSignal;
}

export async function sendMessage(options: SendMessageOptions) {
  const { userId, sessionId, content, onToken, signal } = options;

  await getChatSession(userId, sessionId);

  const sanitizedContent = sanitizeUserInput(content);
  await saveMessage(sessionId, "user", sanitizedContent);

  let history = await loadSessionMessages(sessionId);
  history = await summarizeIfNeeded(sessionId, history);

  const result = await runJujutsuAgent({
    query: sanitizedContent,
    sessionId,
    history,
    onToken,
    signal,
  });

  if (signal?.aborted) {
    return { aborted: true, response: result.response, sources: result.sources };
  }

  const assistantMessage = await saveMessage(
    sessionId,
    "assistant",
    result.response,
    result.sources
  );

  await touchChatSession(sessionId);

  if (history.length <= 2) {
    const title = sanitizedContent.slice(0, 60) + (sanitizedContent.length > 60 ? "..." : "");
    const { ChatSession } = await import("../models/ChatSession.js");
    await ChatSession.findByIdAndUpdate(sessionId, { title });
  }

  return {
    aborted: false,
    message: assistantMessage,
    sources: result.sources,
    refused: result.refused,
  };
}
