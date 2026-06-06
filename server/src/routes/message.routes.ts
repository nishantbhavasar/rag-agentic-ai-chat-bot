import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { validateBody, validateQuery } from "../middleware/validate.js";
import { chatLimiter } from "../middleware/rateLimiter.js";
import { promptInjectionGuard } from "../middleware/security.js";
import { sendMessageSchema, paginationSchema } from "../validators/schemas.js";
import * as messageController from "../controllers/message.controller.js";
import * as chatController from "../controllers/chat.controller.js";

const router = Router();

router.use(authenticate);

router.post(
  "/stream",
  chatLimiter,
  validateBody(sendMessageSchema),
  promptInjectionGuard,
  messageController.streamMessage
);

router.post("/stream/stop", messageController.stopStream);

router.post(
  "/send",
  chatLimiter,
  validateBody(sendMessageSchema),
  promptInjectionGuard,
  messageController.sendMessage
);

router.get(
  "/history/:chatId",
  validateQuery(paginationSchema),
  chatController.getHistory
);

export default router;
