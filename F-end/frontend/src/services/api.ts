// Axios API service for the AI skin analysis backend.
// Base URL is configurable via VITE_API_BASE_URL env var.
import axios from "axios";

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string) || "http://127.0.0.1:8000";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

// ---- Types ----
export interface PredictionData {
  user_id: string;
  prediction: string;
  confidence: number;
  skin_score: number;
  image_path: string;
  timestamp: string;
}

export interface PredictResponse {
  success: boolean;
  data: PredictionData;
}

export interface ProgressData {
  user_id: string;
  condition: string;
  status: "improving" | "worsening" | "stable";
  avg_trend: number;
  confidence_series: number[];
}

// ---- Endpoints ----
export async function predictSkin(file: File, userId: string) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("user_id", userId);
  const { data } = await api.post<PredictResponse>("/predict", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.data;
}

export async function getHistory(userId: string): Promise<PredictionData[]> {
  const { data } = await api.get(`/history`, { params: { user_id: userId } });
  // backend may return either an array or { data: [...] }
  return Array.isArray(data) ? data : data.data ?? [];
}

export async function getProgress(userId: string): Promise<ProgressData> {
  const { data } = await api.get(`/progress`, { params: { user_id: userId } });
  return (data?.data ?? data) as ProgressData;
}

// Resolve relative image paths returned by the backend to full URLs.
export function resolveImageUrl(path: string) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${API_BASE_URL}/${path.replace(/^\//, "")}`;
}
