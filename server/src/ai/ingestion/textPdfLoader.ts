import { Document } from "@langchain/core/documents";
import type { PdfDetectionResult } from "./pdfDetector.js";

export function extractChapterSection(text: string): { chapter?: string; section?: string } {
  const chapterMatch = text.match(/(?:chapter|CHAPTER)\s+(\d+[:\s].*)/i);
  const sectionMatch = text.match(/(?:section|SECTION)\s+(\d+[:\s].*)/i);
  return {
    chapter: chapterMatch?.[1]?.trim().slice(0, 100),
    section: sectionMatch?.[1]?.trim().slice(0, 100),
  };
}

export function loadTextPdf(
  filename: string,
  detection: PdfDetectionResult
): Document[] {
  const documents: Document[] = [];

  for (let pageIndex = 0; pageIndex < detection.pageTexts.length; pageIndex++) {
    const pageText = detection.pageTexts[pageIndex]?.trim();
    if (!pageText) continue;

    const { chapter, section } = extractChapterSection(pageText);

    documents.push(
      new Document({
        pageContent: pageText,
        metadata: {
          filename,
          page: pageIndex + 1,
          source: filename,
          chapter: chapter ?? "Unknown",
          section: section ?? "Unknown",
          totalPages: detection.totalPages,
          extractionMethod: "text",
          isScannedDocument: false,
        },
      })
    );
  }

  return documents;
}

export function buildVisionDocument(
  filename: string,
  pageNumber: number,
  pageContent: string,
  totalPages: number
): Document {
  const { chapter, section } = extractChapterSection(pageContent);

  return new Document({
    pageContent,
    metadata: {
      filename,
      page: pageNumber,
      source: filename,
      chapter: chapter ?? "Unknown",
      section: section ?? "Unknown",
      totalPages,
      extractionMethod: "vision_ocr",
      isScannedDocument: true,
    },
  });
}
