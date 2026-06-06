import { Response } from "express";
import { AuthRequest } from "../middleware/auth.js";
import * as chatService from "../services/chat.service.js";

export async function createChat(req: AuthRequest, res: Response) {
  try {
    const { title } = req.body;
    const session = await chatService.createChatSession(req.user!.userId, title);
    res.status(201).json(session);
  } catch (error) {
    res.status(500).json({ error: "Failed to create chat" });
  }
}

export async function listChats(req: AuthRequest, res: Response) {
  try {
    const { page, limit, search } = req.query as {
      page: number;
      limit: number;
      search?: string;
    };
    const result = await chatService.listChatSessions(req.user!.userId, search, page, limit);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: "Failed to list chats" });
  }
}

export async function getChat(req: AuthRequest, res: Response) {
  try {
    const session = await chatService.getChatSession(req.user!.userId, req.params.id);
    res.json(session);
  } catch (error) {
    res.status(404).json({ error: "Chat not found" });
  }
}

export async function updateChat(req: AuthRequest, res: Response) {
  try {
    const session = await chatService.updateChatSession(
      req.user!.userId,
      req.params.id,
      req.body
    );
    res.json(session);
  } catch (error) {
    res.status(404).json({ error: "Chat not found" });
  }
}

export async function deleteChat(req: AuthRequest, res: Response) {
  try {
    await chatService.deleteChatSession(req.user!.userId, req.params.id);
    res.json({ message: "Chat deleted" });
  } catch (error) {
    res.status(404).json({ error: "Chat not found" });
  }
}

export async function getHistory(req: AuthRequest, res: Response) {
  try {
    await chatService.getChatSession(req.user!.userId, req.params.chatId);
    const { page, limit } = req.query as { page: number; limit: number };
    const result = await chatService.getMessageHistory(req.params.chatId, page, limit);
    res.json(result);
  } catch (error) {
    res.status(404).json({ error: "Chat not found" });
  }
}
