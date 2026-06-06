import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { validateBody, validateQuery } from "../middleware/validate.js";
import { createChatSchema, updateChatSchema, paginationSchema } from "../validators/schemas.js";
import * as chatController from "../controllers/chat.controller.js";

const router = Router();

router.use(authenticate);

router.post("/create", validateBody(createChatSchema), chatController.createChat);
router.get("/list", validateQuery(paginationSchema), chatController.listChats);
router.get("/:id", chatController.getChat);
router.patch("/:id", validateBody(updateChatSchema), chatController.updateChat);
router.delete("/:id", chatController.deleteChat);

export default router;
