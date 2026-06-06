import { Response } from "express";
import { AuthRequest } from "../middleware/auth.js";
import * as messageService from "../services/message.service.js";
import { parseGeminiError } from "../utils/geminiError.js";

const activeStreams = new Map<string, AbortController>();

function writeSse(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function streamMessage(req: AuthRequest, res: Response): Promise<void> {
  const { sessionId, content } = req.body;
  const streamId = `${req.user!.userId}-${Date.now()}`;
  const abortController = new AbortController();

  activeStreams.set(streamId, abortController);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  req.on("close", () => {
    abortController.abort();
    activeStreams.delete(streamId);
  });

  writeSse(res, "start", { streamId });

  try {
    const result = await messageService.sendMessage({
      userId: req.user!.userId,
      sessionId,
      content,
      signal: abortController.signal,
      onToken: (token) => writeSse(res, "token", { token }),
    });

    writeSse(res, "end", {
      streamId,
      aborted: result.aborted,
      message: result.message,
      sources: result.sources,
      refused: result.refused,
    });
  } catch (error) {
    const parsed = parseGeminiError(error);
    console.error(`[Chat Stream] session=${sessionId} user=${req.user!.userId}`, parsed.logMessage);
    writeSse(res, "error", { error: parsed.userMessage, isQuotaError: parsed.isQuotaError });
  } finally {
    activeStreams.delete(streamId);
    res.end();
  }
}

export function stopStream(req: AuthRequest, res: Response): void {
  const { streamId } = req.body as { streamId?: string };

  if (streamId) {
    const controller = activeStreams.get(streamId);
    if (controller) {
      controller.abort();
      activeStreams.delete(streamId);
    }
  }

  res.json({ message: "Stream stopped" });
}

export async function sendMessage(req: AuthRequest, res: Response) {
  try {
    const { sessionId, content } = req.body;
    const result = await messageService.sendMessage({
      userId: req.user!.userId,
      sessionId,
      content,
    });
    res.json(result);
  } catch (error) {
    const parsed = parseGeminiError(error);
    console.error("[Chat Message]", parsed.logMessage);
    res.status(parsed.statusCode).json({ error: parsed.userMessage });
  }
}
