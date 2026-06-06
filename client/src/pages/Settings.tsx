import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { documentApi } from "@/lib/api";
import { useThemeStore } from "@/store/authStore";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";
import { Moon, Sun, Upload, FileText } from "lucide-react";

export function SettingsPage() {
  const queryClient = useQueryClient();
  const { theme, setTheme } = useThemeStore();

  const { data: documents } = useQuery({
    queryKey: ["documents"],
    queryFn: () => documentApi.list().then((r) => r.data),
  });

  const ingestMutation = useMutation({
    mutationFn: () => documentApi.ingest(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["documents"] }),
  });

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-lg space-y-8">
        <h1 className="text-2xl font-bold">Settings</h1>

        <section className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="font-semibold">Appearance</h2>
          <div className="flex gap-2">
            <Button
              variant={theme === "light" ? "default" : "outline"}
              onClick={() => setTheme("light")}
              className="gap-2"
            >
              <Sun className="h-4 w-4" /> Light
            </Button>
            <Button
              variant={theme === "dark" ? "default" : "outline"}
              onClick={() => setTheme("dark")}
              className="gap-2"
            >
              <Moon className="h-4 w-4" /> Dark
            </Button>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="font-semibold">Knowledge Base</h2>
          <p className="text-sm text-muted-foreground">
            Place PDF files in the <code className="text-primary">documents/</code> folder, then
            ingest them into ChromaDB.
          </p>

          <Button
            onClick={() => ingestMutation.mutate()}
            disabled={ingestMutation.isPending}
            className="gap-2"
          >
            <Upload className="h-4 w-4" />
            {ingestMutation.isPending ? "Ingesting..." : "Ingest Documents"}
          </Button>

          {ingestMutation.isSuccess && (
            <p className="text-sm text-primary">Ingestion completed successfully.</p>
          )}

          {ingestMutation.isError && (
            <p className="text-sm text-destructive">Ingestion failed. Check server logs.</p>
          )}

          <div className="space-y-2">
            <h3 className="text-sm font-medium">Ingested Documents</h3>
            {Array.isArray(documents) && documents.length === 0 && (
              <p className="text-sm text-muted-foreground">No documents ingested yet.</p>
            )}
            {Array.isArray(documents) &&
              documents.map((doc: { _id: string; filename: string; ingestedAt: string }) => (
                <div
                  key={doc._id}
                  className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm"
                >
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="flex-1">{doc.filename}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(doc.ingestedAt)}
                  </span>
                </div>
              ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-6 space-y-2">
          <h2 className="font-semibold">Keyboard Shortcuts</h2>
          <ul className="space-y-1 text-sm text-muted-foreground">
            <li><kbd className="rounded bg-muted px-1.5 py-0.5">Enter</kbd> — Send message</li>
            <li><kbd className="rounded bg-muted px-1.5 py-0.5">Shift + Enter</kbd> — New line</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
