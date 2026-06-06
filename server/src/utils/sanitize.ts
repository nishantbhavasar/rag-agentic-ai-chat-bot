/**
 * Sanitizes user input and retrieved RAG context to reduce prompt injection risk.
 */
export function sanitizeUserInput(input: string): string {
  return input
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/<\/?system>/gi, "")
    .replace(/ignore (all )?previous instructions/gi, "[filtered]")
    .trim()
    .slice(0, 4000);
}

export function sanitizeRagContext(context: string): string {
  return context
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/<\/?system>/gi, "")
    .trim()
    .slice(0, 12000);
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
