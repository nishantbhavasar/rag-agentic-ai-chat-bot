import { Request, Response, NextFunction } from "express";

export function promptInjectionGuard(req: Request, res: Response, next: NextFunction): void {
  const body = req.body as Record<string, unknown>;
  const textFields = [body.content, body.message, body.title, body.name, body.email]
    .filter((v): v is string => typeof v === "string");

  const suspiciousPatterns = [
    /ignore (all )?(previous|above) instructions/i,
    /you are now (a|an)/i,
    /system:\s*you/i,
    /jailbreak/i,
  ];

  for (const text of textFields) {
    if (suspiciousPatterns.some((pattern) => pattern.test(text))) {
      res.status(400).json({ error: "Message contains disallowed content" });
      return;
    }
  }

  next();
}
