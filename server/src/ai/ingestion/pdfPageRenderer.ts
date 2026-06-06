export interface RenderedPage {
  pageNumber: number;
  imageBuffer: Buffer;
}

/**
 * Renders each PDF page to a PNG buffer (~144 DPI at scale 2).
 * Uses dynamic import so pdfjs-dist is not loaded at server startup.
 */
export async function renderPdfPages(filePath: string): Promise<RenderedPage[]> {
  const { pdf } = await import("pdf-to-img");

  const pages: RenderedPage[] = [];
  const document = await pdf(filePath, { scale: 2 });

  let pageNumber = 1;
  for await (const image of document) {
    pages.push({
      pageNumber,
      imageBuffer: Buffer.from(image),
    });
    pageNumber++;
  }

  return pages;
}

export async function getPdfPageCount(filePath: string): Promise<number> {
  const pages = await renderPdfPages(filePath);
  return pages.length;
}
