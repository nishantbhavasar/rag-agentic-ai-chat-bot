import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

function requireEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env = {
  port: parseInt(process.env.PORT ?? "5000", 10),
  nodeEnv: process.env.NODE_ENV ?? "development",
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:5173",

  googleApiKey: requireEnv("GOOGLE_API_KEY"),

  jwtSecret: requireEnv("JWT_SECRET", "dev_jwt_secret_change_me"),
  jwtRefreshSecret: requireEnv("JWT_REFRESH_SECRET", "dev_refresh_secret_change_me"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "15m",
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",

  mongoUri: requireEnv(
    "MONGO_URI",
    "mongodb://admin:password123@localhost:27017/jujutsu_sensei?authSource=admin"
  ),

  chromaUrl: process.env.CHROMA_URL ?? "http://localhost:8000",
  chromaCollection: process.env.CHROMA_COLLECTION ?? "jujutsu_knowledge",

  geminiChatModel: process.env.GEMINI_CHAT_MODEL ?? "gemini-2.5-flash-lite",
  geminiVisionModel: process.env.GEMINI_VISION_MODEL ?? "gemini-2.5-flash-lite",
  geminiEmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL ?? "gemini-embedding-001",

  chunkSize: parseInt(process.env.CHUNK_SIZE ?? "1000", 10),
  chunkOverlap: parseInt(process.env.CHUNK_OVERLAP ?? "200", 10),
  retrievalTopK: parseInt(process.env.RETRIEVAL_TOP_K ?? "5", 10),

  pdfTextThreshold: parseInt(process.env.PDF_TEXT_THRESHOLD ?? "200", 10),
  ocrPageDelayMs: parseInt(process.env.OCR_PAGE_DELAY_MS ?? "1000", 10),
  ocrEnabled: process.env.OCR_ENABLED !== "false",
  ocrCacheDir: path.resolve(
    process.cwd(),
    process.env.OCR_CACHE_DIR ?? ".cache/ocr"
  ),

  documentsPath: path.resolve(process.cwd(), "..", "documents"),
} as const;
