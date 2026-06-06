import axios from "axios";
import { useAuthStore } from "@/store/authStore";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = useAuthStore.getState().refreshToken;
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/api/auth/refresh`, {
            refreshToken,
          });
          useAuthStore.getState().setTokens(data.accessToken, data.refreshToken);
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(originalRequest);
        } catch {
          useAuthStore.getState().logout();
        }
      }
    }

    return Promise.reject(error);
  }
);

export interface SourceCitation {
  filename: string;
  page: number;
  chapter?: string;
  section?: string;
}

export interface ChatMessage {
  _id: string;
  sessionId: string;
  role: "user" | "assistant" | "system" | "error";
  content: string;
  sources: SourceCitation[];
  createdAt: string;
}

export interface ChatSession {
  _id: string;
  userId: string;
  title: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post("/auth/register", data),
  login: (data: { email: string; password: string }) => api.post("/auth/login", data),
  logout: () => api.post("/auth/logout"),
  getProfile: () => api.get("/auth/profile"),
  updateProfile: (data: { name: string }) => api.patch("/auth/profile", data),
};

export const chatApi = {
  create: (title?: string) => api.post<ChatSession>("/chat/create", { title }),
  list: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<{ sessions: ChatSession[]; total: number }>("/chat/list", { params }),
  get: (id: string) => api.get<ChatSession>(`/chat/${id}`),
  update: (id: string, data: { title?: string; pinned?: boolean }) =>
    api.patch<ChatSession>(`/chat/${id}`, data),
  delete: (id: string) => api.delete(`/chat/${id}`),
};

export const messageApi = {
  send: (data: { sessionId: string; content: string }) =>
    api.post("/message/send", data),
  history: (chatId: string, params?: { page?: number; limit?: number }) =>
    api.get<{ messages: ChatMessage[]; total: number }>(`/message/history/${chatId}`, {
      params,
    }),
};

export const documentApi = {
  ingest: () => api.post("/documents/ingest"),
  list: () => api.get("/documents"),
};
