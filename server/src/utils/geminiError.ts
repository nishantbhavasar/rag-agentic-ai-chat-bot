export interface ParsedGeminiError {
  userMessage: string;
  logMessage: string;
  statusCode: number;
  isQuotaError: boolean;
  retryAfterSeconds?: number;
}

export function parseGeminiError(error: unknown): ParsedGeminiError {
  const raw = error instanceof Error ? error.message : String(error);

  const isQuotaError =
    raw.includes("429") ||
    raw.includes("quota") ||
    raw.includes("Too Many Requests") ||
    raw.includes("RESOURCE_EXHAUSTED");

  const retryMatch = raw.match(/retry in ([\d.]+)s/i);
  const retryAfterSeconds = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) : undefined;

  const dailyLimitMatch = raw.match(/limit:\s*(\d+).*model:\s*([\w.-]+)/i);
  const dailyLimit = dailyLimitMatch?.[1];
  const model = dailyLimitMatch?.[2];

  if (isQuotaError) {
    const limitNote = dailyLimit
      ? ` Your free tier daily limit for ${model ?? "this model"} is ${dailyLimit} requests.`
      : "";

    return {
      userMessage:
        `Gemini API quota exceeded.${limitNote} ` +
        `Free tier limits reset at midnight Pacific Time. ` +
        `Try again later, switch to gemini-2.5-flash-lite in .env, or enable billing in Google AI Studio.`,
      logMessage: `[Gemini Quota] ${raw}`,
      statusCode: 429,
      isQuotaError: true,
      retryAfterSeconds,
    };
  }

  if (raw.includes("404") && raw.includes("models/")) {
    return {
      userMessage:
        "The configured Gemini model is not available. Check GEMINI_CHAT_MODEL in your .env file.",
      logMessage: `[Gemini Model Error] ${raw}`,
      statusCode: 502,
      isQuotaError: false,
    };
  }

  return {
    userMessage: "Something went wrong while generating a response. Please try again.",
    logMessage: `[Gemini Error] ${raw}`,
    statusCode: 500,
    isQuotaError: false,
  };
}
