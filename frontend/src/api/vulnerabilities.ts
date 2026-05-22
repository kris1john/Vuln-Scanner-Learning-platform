import client from "./client";
import type { Vulnerability } from "../types";

export async function fetchVulnerabilities(
  taskId: string,
  params?: { severity?: string; plugin_name?: string }
): Promise<Vulnerability[]> {
  const { data } = await client.get(`/tasks/${taskId}/vulnerabilities/`, { params });
  return data;
}
