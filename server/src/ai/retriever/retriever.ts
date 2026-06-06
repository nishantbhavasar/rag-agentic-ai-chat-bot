import { Document } from "@langchain/core/documents";
import { getVectorStore } from "../vectorstore/chromaStore.js";
import { env } from "../../config/env.js";
import { queryCache } from "../cache/queryCache.js";
import { ISourceCitation } from "../../models/Message.js";

export interface RetrievedContext {
  documents: Document[];
  sources: ISourceCitation[];
  contextText: string;
}

function documentsToSources(documents: Document[]): ISourceCitation[] {
  const seen = new Set<string>();
  const sources: ISourceCitation[] = [];

  for (const doc of documents) {
    const filename = String(doc.metadata.filename ?? doc.metadata.source ?? "Unknown");
    const page = Number(doc.metadata.page ?? 1);
    const key = `${filename}-${page}`;

    if (seen.has(key)) continue;
    seen.add(key);

    sources.push({
      filename,
      page,
      chapter: doc.metadata.chapter ? String(doc.metadata.chapter) : undefined,
      section: doc.metadata.section ? String(doc.metadata.section) : undefined,
    });
  }

  return sources;
}

function formatContext(documents: Document[]): string {
  return documents
    .map((doc, index) => {
      const filename = doc.metadata.filename ?? doc.metadata.source ?? "Unknown";
      const page = doc.metadata.page ?? "?";
      const chapter = doc.metadata.chapter ?? "Unknown";
      return `[Source ${index + 1}: ${filename}, Page ${page}, Chapter: ${chapter}]\n${doc.pageContent}`;
    })
    .join("\n\n---\n\n");
}

export async function retrieveContext(query: string): Promise<RetrievedContext> {
  const cached = queryCache.get(query);
  if (cached) return cached;

  const store = await getVectorStore();
  const retriever = store.asRetriever({ k: env.retrievalTopK });
  const documents = await retriever.invoke(query);

  const result: RetrievedContext = {
    documents,
    sources: documentsToSources(documents),
    contextText: formatContext(documents),
  };

  queryCache.set(query, result);
  return result;
}
