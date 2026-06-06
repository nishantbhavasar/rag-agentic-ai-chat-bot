export const JUJUTSU_OCR_PROMPT = `You are extracting content from a page of a Japanese Jujutsu martial arts book.

Extract ALL useful information from this page image in structured plain text:

1. All visible text exactly as shown (including Japanese technique names, romanization if present)
2. Chapter and section headings
3. Descriptions of diagrams, body postures, and technique sequences
4. Step-by-step technique instructions visible on the page
5. Labels on images or diagrams

For purely visual technique steps with no text, use the format:
[IMAGE: brief description of what the diagram shows]

Rules:
- Only describe what is actually visible on the page
- Do NOT invent or hallucinate techniques not shown
- Preserve Japanese terms when visible
- Be thorough but concise
- If the page is blank or unreadable, respond with: [BLANK PAGE]`;
