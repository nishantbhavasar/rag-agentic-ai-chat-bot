import { useState } from "react";
import {
  Plus,
  Search,
  Pin,
  PinOff,
  Trash2,
  Pencil,
  MessageSquare,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { chatApi, type ChatSession } from "@/lib/api";
import { useChatStore } from "@/store/chatStore";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn, formatDate } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

export function ChatList() {
  const queryClient = useQueryClient();
  const { activeSessionId, setActiveSession, searchQuery, setSearchQuery, reset } =
    useChatStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery, 300);

  const { data, isLoading } = useQuery({
    queryKey: ["chats", debouncedSearch],
    queryFn: () => chatApi.list({ search: debouncedSearch || undefined }).then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => chatApi.create(),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      setActiveSession(res.data._id);
      reset();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => chatApi.delete(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      if (activeSessionId === id) {
        setActiveSession(null);
        reset();
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { title?: string; pinned?: boolean } }) =>
      chatApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      setEditingId(null);
    },
  });

  const handleSelect = (session: ChatSession) => {
    setActiveSession(session._id);
  };

  const handleRename = (id: string) => {
    if (editTitle.trim()) {
      updateMutation.mutate({ id, data: { title: editTitle.trim() } });
    }
  };

  const sessions = data?.sessions ?? [];

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-border p-3">
        <Button
          className="w-full justify-start gap-2"
          onClick={() => createMutation.mutate()}
          disabled={createMutation.isPending}
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search chats..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {isLoading && (
          <p className="p-4 text-center text-sm text-muted-foreground">Loading chats...</p>
        )}

        {!isLoading && sessions.length === 0 && (
          <p className="p-4 text-center text-sm text-muted-foreground">No chats yet</p>
        )}

        {sessions.map((session) => (
          <div
            key={session._id}
            className={cn(
              "group mb-1 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
              activeSessionId === session._id
                ? "bg-accent text-accent-foreground"
                : "hover:bg-muted/50"
            )}
            onClick={() => handleSelect(session)}
          >
            <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />

            <div className="min-w-0 flex-1">
              {editingId === session._id ? (
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRename(session._id);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  autoFocus
                  className="h-7 text-xs"
                />
              ) : (
                <>
                  <p className="truncate font-medium">{session.title}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(session.updatedAt)}</p>
                </>
              )}
            </div>

            <div
              className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() =>
                  updateMutation.mutate({ id: session._id, data: { pinned: !session.pinned } })
                }
              >
                {session.pinned ? (
                  <PinOff className="h-3.5 w-3.5" />
                ) : (
                  <Pin className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => {
                  setEditingId(session._id);
                  setEditTitle(session.title);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive"
                onClick={() => deleteMutation.mutate(session._id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
