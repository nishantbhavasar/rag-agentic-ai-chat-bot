import fs from "fs/promises";
import pdf from "pdf-parse";
import { env } from "../../config/env.js";

export interface PdfDetectionResult {
  isTextBased: boolean;
  totalPages: number;
  totalTextLength: number;
  parsedText: string;
  pageTexts: string[];
}

export async function detectPdfType(filePath: string): Promise<PdfDetectionResult> {
  const buffer = await fs.readFile(filePath);
  const parsed = await pdf(buffer);
  const totalPages = parsed.numpages || 1;
  const pageTexts = parsed.text.split(/\f/);
  const normalizedText = parsed.text.replace(/\s+/g, " ").trim();

  return {
    isTextBased: normalizedText.length >= env.pdfTextThreshold,
    totalPages,
    totalTextLength: normalizedText.length,
    parsedText: parsed.text,
    pageTexts,
  };
}

export type ExtractionMethod = "text" | "vision_ocr";

export function resolveExtractionMethod(detection: PdfDetectionResult): ExtractionMethod {
  if (detection.isTextBased) {
    return "text";
  }
  if (!env.ocrEnabled) {
    throw new Error(
      "PDF appears to be scanned/image-based but OCR is disabled (OCR_ENABLED=false)"
    );
  }
  return "vision_ocr";
}
