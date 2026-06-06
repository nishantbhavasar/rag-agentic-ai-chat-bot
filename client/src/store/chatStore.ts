import { create } from "zustand";
import type { ChatMessage } from "@/lib/api";

interface ChatState {
  activeSessionId: string | null;
  messages: ChatMessage[];
  streamingContent: string;
  isStreaming: boolean;
  searchQuery: string;

  setActiveSession: (id: string | null) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  appendStreamToken: (token: string) => void;
  setStreaming: (streaming: boolean) => void;
  clearStreaming: () => void;
  setSearchQuery: (query: string) => void;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  activeSessionId: null,
  messages: [],
  streamingContent: "",
  isStreaming: false,
  searchQuery: "",

  setActiveSession: (id) => set({ activeSessionId: id }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  appendStreamToken: (token) =>
    set((state) => ({ streamingContent: state.streamingContent + token })),
  setStreaming: (isStreaming) => set({ isStreaming }),
  clearStreaming: () => set({ streamingContent: "", isStreaming: false }),
  resetStreamContent: () => set({ streamingContent: "" }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  reset: () =>
    set({
      activeSessionId: null,
      messages: [],
      streamingContent: "",
      isStreaming: false,
    }),
}));
