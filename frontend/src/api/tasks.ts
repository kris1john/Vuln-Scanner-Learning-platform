import client from "./client";
import type { ScanTask, ScanStatus } from "../types";

export interface TaskListParams {
  page?: number;
  page_size?: number;
  status?: ScanStatus;
  sort_by?: string;
  order?: "asc" | "desc";
}

export interface TaskListResponse {
  items: ScanTask[];
  total: number;
  page: number;
  page_size: number;
}

export async function fetchTasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const { data } = await client.get("/tasks/", { params });
  return data;
}

export async function fetchTask(taskId: string): Promise<ScanTask> {
  const { data } = await client.get(`/tasks/${taskId}`);
  return data;
}

export async function createTask(targetUrl: string, scanType: string): Promise<ScanTask> {
  const { data } = await client.post("/tasks/", {
    target_url: targetUrl,
    scan_type: scanType,
  });
  return data;
}

export async function deleteTask(taskId: string): Promise<void> {
  await client.delete(`/tasks/${taskId}`);
}

export async function retryTask(taskId: string): Promise<ScanTask> {
  const { data } = await client.post(`/tasks/${taskId}/retry`);
  return data;
}

export async function downloadTaskReport(taskId: string): Promise<void> {
  const { data } = await client.get(`/tasks/${taskId}/report`, {
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `scan-report-${taskId}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
