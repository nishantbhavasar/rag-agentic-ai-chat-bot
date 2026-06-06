import { createHash } from "crypto";
import fs from "fs/promises";
import path from "path";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { env } from "../../config/env.js";
import { DocumentRecord, ExtractionMethod } from "../../models/Document.js";
import { addDocumentsToStore, deleteDocumentsByFilename } from "../vectorstore/chromaStore.js";
import { detectPdfType, resolveExtractionMethod } from "./pdfDetector.js";
import { loadTextPdf } from "./textPdfLoader.js";
import { clearOcrCache } from "./ocrCache.js";

export interface IngestionResult {
  filename: string;
  status: "ingested" | "skipped" | "error";
  chunks?: number;
  extractionMethod?: ExtractionMethod;
  pageCount?: number;
  ocrPagesProcessed?: number;
  message?: string;
}

export interface IngestionOptions {
  documentsPath?: string;
  force?: boolean;
  onProgress?: (filename: string, message: string) => void;
}

function computeFileHash(content: Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

async function loadPdfDocuments(
  filePath: string,
  filename: string,
  fileHash: string,
  onProgress?: (message: string) => void
): Promise<{ documents: Document[]; extractionMethod: ExtractionMethod; pageCount: number; ocrPagesProcessed: number }> {
  const detection = await detectPdfType(filePath);
  const extractionMethod = resolveExtractionMethod(detection);

  if (extractionMethod === "text") {
    onProgress?.(`Detected text-based PDF (${detection.totalTextLength} chars)`);
    const documents = loadTextPdf(filename, detection);
    return {
      documents,
      extractionMethod: "text",
      pageCount: detection.totalPages,
      ocrPagesProcessed: 0,
    };
  }

  onProgress?.(`Detected scanned/image PDF — starting Gemini Vision OCR (${detection.totalPages} pages)...`);

  const { loadVisionOcrPdf } = await import("./visionOcrLoader.js");
  const ocrResult = await loadVisionOcrPdf(
    filePath,
    filename,
    fileHash,
    (page, total) => onProgress?.(`OCR page ${page}/${total}`)
  );

  return {
    documents: ocrResult.documents,
    extractionMethod: "vision_ocr",
    pageCount: ocrResult.pagesProcessed,
    ocrPagesProcessed: ocrResult.pagesProcessed - ocrResult.pagesFromCache,
  };
}

export async function ingestDocuments(
  options: IngestionOptions = {}
): Promise<IngestionResult[]> {
  const { documentsPath = env.documentsPath, force = false, onProgress } = options;
  const results: IngestionResult[] = [];

  let files: string[];
  try {
    files = await fs.readdir(documentsPath);
  } catch {
    throw new Error(`Documents folder not found: ${documentsPath}`);
  }

  const pdfFiles = files.filter((f) => f.toLowerCase().endsWith(".pdf"));

  if (pdfFiles.length === 0) {
    return [{ filename: "*", status: "error", message: "No PDF files found in documents folder" }];
  }

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: env.chunkSize,
    chunkOverlap: env.chunkOverlap,
  });

  for (const filename of pdfFiles) {
    const filePath = path.join(documentsPath, filename);
    const log = (message: string) => onProgress?.(filename, message);

    try {
      const buffer = await fs.readFile(filePath);
      const hash = computeFileHash(buffer);

      const existing = await DocumentRecord.findOne({ filename });
      if (existing?.hash === hash && !force) {
        results.push({
          filename,
          status: "skipped",
          extractionMethod: existing.extractionMethod,
          pageCount: existing.pageCount,
          message: "Already ingested (unchanged). Use --force to re-ingest.",
        });
        continue;
      }

      if (force && existing) {
        await clearOcrCache(existing.hash);
        await deleteDocumentsByFilename(filename);
      }

      const { documents, extractionMethod, pageCount, ocrPagesProcessed } =
        await loadPdfDocuments(filePath, filename, hash, (msg) => log(msg));

      if (documents.length === 0) {
        results.push({
          filename,
          status: "error",
          extractionMethod,
          pageCount,
          message: "No extractable content found in PDF",
        });
        continue;
      }

      const chunks = await splitter.splitDocuments(documents);
      await addDocumentsToStore(chunks);

      await DocumentRecord.findOneAndUpdate(
        { filename },
        {
          hash,
          ingestedAt: new Date(),
          extractionMethod,
          pageCount,
          ocrPagesProcessed,
        },
        { upsert: true }
      );

      results.push({
        filename,
        status: "ingested",
        chunks: chunks.length,
        extractionMethod,
        pageCount,
        ocrPagesProcessed,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      results.push({ filename, status: "error", message });
    }
  }

  return results;
}

export async function listIngestedDocuments() {
  return DocumentRecord.find().sort({ ingestedAt: -1 }).lean();
}
