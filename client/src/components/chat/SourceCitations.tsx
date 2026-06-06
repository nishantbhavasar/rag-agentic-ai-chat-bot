import type { SourceCitation } from "@/lib/api";
import { BookOpen } from "lucide-react";

interface SourceCitationsProps {
  sources: SourceCitation[];
}

export function SourceCitations({ sources }: SourceCitationsProps) {
  if (!sources.length) return null;

  return (
    <div className="mt-3 rounded-lg border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <BookOpen className="h-3.5 w-3.5" />
        Sources
      </div>
      <ul className="space-y-1">
        {sources.map((source, index) => (
          <li key={index} className="text-xs text-muted-foreground">
            {source.filename} — Page {source.page}
            {source.chapter && source.chapter !== "Unknown" && ` — ${source.chapter}`}
          </li>
        ))}
      </ul>
    </div>
  );
}
