import client from "./client";
import type { TaskStats } from "../types";

export async function fetchStats(): Promise<TaskStats> {
  const { data } = await client.get("/stats/");
  return data;
}
