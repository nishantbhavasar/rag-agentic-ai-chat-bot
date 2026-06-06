import { Chroma } from "@langchain/community/vectorstores/chroma";
import { Document } from "@langchain/core/documents";
import { getEmbeddingModel } from "../config/models.js";
import { env } from "../../config/env.js";

let vectorStore: Chroma | null = null;

export async function getVectorStore(): Promise<Chroma> {
  if (!vectorStore) {
    vectorStore = new Chroma(getEmbeddingModel(), {
      collectionName: env.chromaCollection,
      url: env.chromaUrl,
    });
  }
  return vectorStore;
}

export async function addDocumentsToStore(documents: Document[]): Promise<void> {
  const store = await getVectorStore();
  await store.addDocuments(documents);
}

export async function deleteDocumentsByFilename(filename: string): Promise<void> {
  const store = await getVectorStore();
  try {
    await store.delete({ filter: { filename } });
  } catch {
    /* collection may be empty or filter unsupported — safe to continue */
  }
}

export async function resetVectorStore(): Promise<void> {
  vectorStore = null;
}
