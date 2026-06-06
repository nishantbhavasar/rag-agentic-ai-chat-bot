import { DocumentRecord } from "../models/Document.js";
import type { IngestionOptions, IngestionResult } from "../ai/ingestion/pdfIngestion.js";

export async function runIngestion(options: IngestionOptions = {}): Promise<IngestionResult[]> {
  const { ingestDocuments } = await import("../ai/ingestion/pdfIngestion.js");
  return ingestDocuments(options);
}

export async function getDocuments() {
  return DocumentRecord.find().sort({ ingestedAt: -1 }).lean();
}
