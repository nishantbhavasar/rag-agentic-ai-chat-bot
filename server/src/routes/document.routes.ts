import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import * as documentController from "../controllers/document.controller.js";

const router = Router();

router.use(authenticate);

router.post("/ingest", documentController.ingestDocuments);
router.get("/", documentController.listDocuments);

export default router;
