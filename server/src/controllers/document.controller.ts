import { Response } from "express";
import { AuthRequest } from "../middleware/auth.js";
import * as documentService from "../services/document.service.js";

export async function ingestDocuments(req: AuthRequest, res: Response) {
  try {
    const force = req.query.force === "true";
    const results = await documentService.runIngestion({ force });
    res.json({ results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ingestion failed";
    res.status(500).json({ error: message });
  }
}

export async function listDocuments(req: AuthRequest, res: Response) {
  try {
    const documents = await documentService.getDocuments();
    res.json(documents);
  } catch (error) {
    res.status(500).json({ error: "Failed to list documents" });
  }
}
