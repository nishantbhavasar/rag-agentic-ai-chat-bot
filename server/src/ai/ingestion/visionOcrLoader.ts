import { HumanMessage } from "@langchain/core/messages";
import { Document } from "@langchain/core/documents";
import { getVisionModel } from "../config/models.js";
import { env } from "../../config/env.js";
import { JUJUTSU_OCR_PROMPT } from "./ocrPrompt.js";
import { renderPdfPages } from "./pdfPageRenderer.js";
import { buildVisionDocument } from "./textPdfLoader.js";
import {
  readCachedPageText,
  writeCachedPageText,
  sleep,
  invokeWithRetry,
} from "./ocrCache.js";

export interface VisionOcrResult {
  documents: Document[];
  pagesProcessed: number;
  pagesFromCache: number;
}

async function extractTextFromPageImage(imageBuffer: Buffer): Promise<string> {
  const model = getVisionModel();
  const base64 = imageBuffer.toString("base64");

  const message = new HumanMessage({
    content: [
      { type: "text", text: JUJUTSU_OCR_PROMPT },
      {
        type: "image_url",
        image_url: `data:image/png;base64,${base64}`,
      },
    ],
  });

  const result = await invokeWithRetry(() => model.invoke([message]));
  const text =
    typeof result.content === "string" ? result.content : String(result.content ?? "");

  return text.trim();
}

export async function loadVisionOcrPdf(
  filePath: string,
  filename: string,
  fileHash: string,
  onProgress?: (page: number, total: number) => void
): Promise<VisionOcrResult> {
  const renderedPages = await renderPdfPages(filePath);
  const totalPages = renderedPages.length;
  const documents: Document[] = [];
  let pagesFromCache = 0;

  for (const { pageNumber, imageBuffer } of renderedPages) {
    onProgress?.(pageNumber, totalPages);

    let pageText = await readCachedPageText(fileHash, pageNumber);

    if (pageText !== null) {
      pagesFromCache++;
    } else {
      pageText = await extractTextFromPageImage(imageBuffer);

      if (pageText && pageText !== "[BLANK PAGE]") {
        await writeCachedPageText(fileHash, pageNumber, pageText);
      }

      if (pageNumber < totalPages) {
        await sleep(env.ocrPageDelayMs);
      }
    }

    if (!pageText || pageText === "[BLANK PAGE]") continue;

    documents.push(buildVisionDocument(filename, pageNumber, pageText, totalPages));
  }

  return {
    documents,
    pagesProcessed: totalPages,
    pagesFromCache,
  };
}
