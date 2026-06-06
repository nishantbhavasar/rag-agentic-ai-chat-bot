import { ChatSession } from "../models/ChatSession.js";
import { Message } from "../models/Message.js";

export async function createChatSession(userId: string, title = "New Chat") {
  return ChatSession.create({ userId, title });
}

export async function listChatSessions(userId: string, search?: string, page = 1, limit = 20) {
  const filter: Record<string, unknown> = { userId };

  if (search) {
    filter.title = { $regex: search, $options: "i" };
  }

  const skip = (page - 1) * limit;

  const [sessions, total] = await Promise.all([
    ChatSession.find(filter)
      .sort({ pinned: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ChatSession.countDocuments(filter),
  ]);

  return { sessions, total, page, totalPages: Math.ceil(total / limit) };
}

export async function getChatSession(userId: string, sessionId: string) {
  const session = await ChatSession.findOne({ _id: sessionId, userId });
  if (!session) throw new Error("Chat session not found");
  return session;
}

export async function updateChatSession(
  userId: string,
  sessionId: string,
  updates: { title?: string; pinned?: boolean }
) {
  const session = await ChatSession.findOneAndUpdate({ _id: sessionId, userId }, updates, {
    new: true,
  });
  if (!session) throw new Error("Chat session not found");
  return session;
}

export async function deleteChatSession(userId: string, sessionId: string) {
  const session = await ChatSession.findOneAndDelete({ _id: sessionId, userId });
  if (!session) throw new Error("Chat session not found");
  await Message.deleteMany({ sessionId });
  return session;
}

export async function touchChatSession(sessionId: string) {
  await ChatSession.findByIdAndUpdate(sessionId, { updatedAt: new Date() });
}

export async function getMessageHistory(sessionId: string, page = 1, limit = 50) {
  const skip = (page - 1) * limit;

  const [messages, total] = await Promise.all([
    Message.find({ sessionId }).sort({ createdAt: 1 }).skip(skip).limit(limit).lean(),
    Message.countDocuments({ sessionId }),
  ]);

  return { messages, total, page, totalPages: Math.ceil(total / limit) };
}
