import { BaseMessage, HumanMessage, AIMessage, SystemMessage } from "@langchain/core/messages";
import { Message, IMessage } from "../../models/Message.js";
import { Types } from "mongoose";

const MAX_MESSAGES = 20;
const SUMMARIZE_THRESHOLD = 16;

export async function loadSessionMessages(sessionId: string): Promise<BaseMessage[]> {
  const messages = await Message.find({ sessionId })
    .sort({ createdAt: 1 })
    .limit(MAX_MESSAGES)
    .lean<IMessage[]>();

  return messages.map((msg) => {
    switch (msg.role) {
      case "user":
        return new HumanMessage(msg.content);
      case "assistant":
        return new AIMessage(msg.content);
      case "system":
        return new SystemMessage(msg.content);
      default:
        return new HumanMessage(msg.content);
    }
  });
}

export async function summarizeIfNeeded(
  sessionId: string,
  messages: BaseMessage[]
): Promise<BaseMessage[]> {
  if (messages.length < SUMMARIZE_THRESHOLD) {
    return messages;
  }

  // Skip LLM summarization to save API quota — keep recent messages only
  return messages.slice(-8);
}

export async function saveMessage(
  sessionId: string | Types.ObjectId,
  role: IMessage["role"],
  content: string,
  sources: IMessage["sources"] = []
): Promise<IMessage> {
  return Message.create({ sessionId, role, content, sources });
}
