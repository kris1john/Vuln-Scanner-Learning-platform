import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { ScanTask, ScanStatus } from "../types";
import { fetchTasks, deleteTask } from "../api/tasks";
import TaskTable from "../components/TaskTable";

const statusLabels: Record<string, string> = {
  "": "全部状态",
  pending: "等待中",
  running: "扫描中",
  completed: "已完成",
  failed: "失败",
};

export default function TaskListPage() {
  const [tasks, setTasks] = useState<ScanTask[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ScanStatus | "">("");
  const pageSize = 20;

  useEffect(() => {
    const params: { page: number; page_size: number; status?: ScanStatus } = {
      page,
      page_size: pageSize,
    };
    if (statusFilter) params.status = statusFilter;
    fetchTasks(params).then((res) => {
      setTasks(res.items);
      setTotal(res.total);
    }).catch(console.error);
  }, [page, statusFilter]);

  async function handleDelete(taskId: string) {
    if (!confirm("确定要删除此任务吗？")) return;
    await deleteTask(taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 700 }}>任务列表</h1>
          <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem", marginTop: 4 }}>
            共 {total} 个任务
          </p>
        </div>
        <Link to="/tasks/new">
          <button
            style={{
              padding: "10px 24px",
              background: "var(--color-primary)",
              color: "#fff",
              border: "none",
              borderRadius: "var(--radius)",
              fontWeight: 600,
            }}
          >
            + 新建扫描
          </button>
        </Link>
      </div>

      <div
        style={{
          marginBottom: 16,
          display: "flex",
          gap: 8,
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>筛选：</span>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as ScanStatus | "");
            setPage(1);
          }}
          style={{
            padding: "6px 12px",
            background: "var(--color-surface)",
            color: "var(--color-text)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius)",
            fontSize: "0.85rem",
          }}
        >
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius)",
          padding: "16px 4px",
        }}
      >
        <TaskTable tasks={tasks} />
        {tasks.length > 0 && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 12,
              marginTop: 16,
              padding: "0 16px",
            }}
          >
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              style={pageBtnStyle(page <= 1)}
            >
              上一页
            </button>
            <span style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
              第 {page} 页 / 共 {totalPages || 1} 页
            </span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= totalPages}
              style={pageBtnStyle(page >= totalPages)}
            >
              下一页
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function pageBtnStyle(disabled: boolean): React.CSSProperties {
  return {
    padding: "6px 16px",
    background: disabled ? "var(--color-surface-hover)" : "var(--color-primary)",
    color: "#fff",
    border: "none",
    borderRadius: "var(--radius)",
    fontSize: "0.85rem",
    opacity: disabled ? 0.5 : 1,
    cursor: disabled ? "not-allowed" : "pointer",
  };
}
