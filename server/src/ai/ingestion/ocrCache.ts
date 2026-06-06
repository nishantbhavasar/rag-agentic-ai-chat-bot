import fs from "fs/promises";
import path from "path";
import { env } from "../../config/env.js";

function pageCachePath(fileHash: string, pageNumber: number): string {
  const pageId = String(pageNumber).padStart(3, "0");
  return path.join(env.ocrCacheDir, fileHash, `page-${pageId}.txt`);
}

export function getOcrCacheDir(fileHash: string): string {
  return path.join(env.ocrCacheDir, fileHash);
}

export async function readCachedPageText(
  fileHash: string,
  pageNumber: number
): Promise<string | null> {
  try {
    const content = await fs.readFile(pageCachePath(fileHash, pageNumber), "utf-8");
    return content;
  } catch {
    return null;
  }
}

export async function writeCachedPageText(
  fileHash: string,
  pageNumber: number,
  text: string
): Promise<void> {
  const dir = getOcrCacheDir(fileHash);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(pageCachePath(fileHash, pageNumber), text, "utf-8");
}

export async function hasCachedOcr(fileHash: string, pageCount: number): Promise<boolean> {
  for (let page = 1; page <= pageCount; page++) {
    const cached = await readCachedPageText(fileHash, page);
    if (cached === null) return false;
  }
  return pageCount > 0;
}

export async function clearOcrCache(fileHash: string): Promise<void> {
  try {
    await fs.rm(getOcrCacheDir(fileHash), { recursive: true, force: true });
  } catch {
    /* cache may not exist */
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function invokeWithRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      const isRateLimit = message.includes("429") || message.toLowerCase().includes("rate");

      if (isRateLimit && attempt < maxRetries - 1) {
        const backoff = env.ocrPageDelayMs * (attempt + 2);
        console.warn(`  Rate limited, retrying in ${backoff}ms...`);
        await sleep(backoff);
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}

export { invokeWithRetry };
