import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { env } from "../../config/env.js";

let chatModel: ChatGoogleGenerativeAI | null = null;
let visionModel: ChatGoogleGenerativeAI | null = null;
let embeddingModel: GoogleGenerativeAIEmbeddings | null = null;

export function getChatModel(streaming = false): ChatGoogleGenerativeAI {
  if (streaming) {
    return new ChatGoogleGenerativeAI({
      model: env.geminiChatModel,
      apiKey: env.googleApiKey,
      streaming: true,
      temperature: 0.3,
    });
  }

  if (!chatModel) {
    chatModel = new ChatGoogleGenerativeAI({
      model: env.geminiChatModel,
      apiKey: env.googleApiKey,
      streaming: false,
      temperature: 0.3,
    });
  }
  return chatModel;
}

export function getVisionModel(): ChatGoogleGenerativeAI {
  if (!visionModel) {
    visionModel = new ChatGoogleGenerativeAI({
      model: env.geminiVisionModel,
      apiKey: env.googleApiKey,
      streaming: false,
      temperature: 0.1,
    });
  }
  return visionModel;
}

export function getEmbeddingModel(): GoogleGenerativeAIEmbeddings {
  if (!embeddingModel) {
    embeddingModel = new GoogleGenerativeAIEmbeddings({
      model: env.geminiEmbeddingModel,
      apiKey: env.googleApiKey,
      stripNewLines: true,
    });
  }
  return embeddingModel;
}

export function resetEmbeddingModel(): void {
  embeddingModel = null;
}
