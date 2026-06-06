import type { ComponentType } from "react";
import { useQuery } from "@tanstack/react-query";
import { chatApi, documentApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { MessageSquare, FileText, BookOpen } from "lucide-react";
import { formatDate } from "@/lib/utils";

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  const { data: chats } = useQuery({
    queryKey: ["chats", "dashboard"],
    queryFn: () => chatApi.list({ limit: 5 }).then((r) => r.data),
  });

  const { data: documents } = useQuery({
    queryKey: ["documents"],
    queryFn: () => documentApi.list().then((r) => r.data),
  });

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {user?.name}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            icon={MessageSquare}
            label="Total Chats"
            value={String(chats?.total ?? 0)}
          />
          <StatCard
            icon={FileText}
            label="Ingested PDFs"
            value={String(Array.isArray(documents) ? documents.length : 0)}
          />
          <StatCard icon={BookOpen} label="Status" value="Ready" />
        </div>

        <section>
          <h2 className="mb-4 text-lg font-semibold">Recent Chats</h2>
          <div className="space-y-2">
            {chats?.sessions?.length === 0 && (
              <p className="text-sm text-muted-foreground">No chats yet. Start a new conversation!</p>
            )}
            {chats?.sessions?.map((session) => (
              <div
                key={session._id}
                className="flex items-center justify-between rounded-lg border border-border p-4"
              >
                <span className="font-medium">{session.title}</span>
                <span className="text-xs text-muted-foreground">{formatDate(session.updatedAt)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <Icon className="mb-2 h-5 w-5 text-primary" />
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
