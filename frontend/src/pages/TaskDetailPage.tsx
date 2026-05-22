import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import type { ScanTask, Vulnerability, WsMessage } from "../types";
import { fetchTask, deleteTask, retryTask, downloadTaskReport } from "../api/tasks";
import { useWebSocket } from "../hooks/useWebSocket";
import VulnerabilityCard from "../components/VulnerabilityCard";
import ScanInfoPanel from "../components/ScanInfoPanel";

const scanTypeLabels: Record<string, string> = {
  full: "全面扫描",
  xss: "XSS",
  sqli: "SQL注入",
  csrf: "CSRF",
  headers: "HTTP头",
  ports: "端口",
};

const statusLabels: Record<string, string> = {
  pending: "等待中",
  running: "扫描中",
  completed: "已完成",
  failed: "失败",
  cancelled: "已取消",
};

export default function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<ScanTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveVulns, setLiveVulns] = useState<Vulnerability[]>([]);

  const loadTask = useCallback(async () => {
    if (!taskId) return;
    try {
      const t = await fetchTask(taskId);
      setTask(t);
      setLiveVulns(t.vulnerabilities);
    } catch {
      // 任务不存在
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleWsMessage = useCallback(
    (msg: WsMessage) => {
      setTask((prev) => {
        if (!prev) return prev;
        switch (msg.type) {
          case "progress":
            return {
              ...prev,
              status: "running",
              progress: msg.data.progress,
              current_step: msg.data.current_step,
            };
          case "plugin_start":
            return {
              ...prev,
              status: "running",
              current_step: `正在执行 ${msg.data.plugin_name} 检测...`,
            };
          case "scan_complete":
            return {
              ...prev,
              status: "completed",
              progress: 100,
              current_step: "扫描完成",
            };
          case "scan_error":
            return { ...prev, status: "failed", error_message: msg.data.error };
          default:
            return prev;
        }
      });

      if (msg.type === "vuln_found") {
        setLiveVulns((prev) => [...prev, msg.data as Vulnerability]);
      }

      if (msg.type === "scan_log") {
        setTask((prev) => {
          if (!prev) return prev;
          if (prev.logs.some((log) => log.id === msg.data.id)) return prev;
          return { ...prev, logs: [...prev.logs, msg.data] };
        });
      }

      if (msg.type === "scan_complete" || msg.type === "scan_error") {
        loadTask();
      }
    },
    [loadTask]
  );

  useWebSocket(
    task && (task.status === "pending" || task.status === "running") ? taskId || null : null,
    handleWsMessage
  );

  async function handleDelete() {
    if (!taskId || !confirm("确定要删除此扫描任务及其所有结果吗？")) return;
    await deleteTask(taskId);
    navigate("/tasks");
  }

  async function handleRetry() {
    if (!taskId) return;
    const newTask = await retryTask(taskId);
    navigate(`/tasks/${newTask.id}`);
  }

  async function handleDownloadReport() {
    if (!taskId) return;
    await downloadTaskReport(taskId);
  }

  if (loading) {
    return <p style={{ color: "var(--color-text-muted)" }}>加载中...</p>;
  }

  if (!task) {
    return (
      <div style={{ textAlign: "center", padding: 40 }}>
        <h2>任务未找到</h2>
        <Link to="/tasks" style={{ marginTop: 12, display: "inline-block" }}>
          返回任务列表
        </Link>
      </div>
    );
  }

  const isRunning = task.status === "pending" || task.status === "running";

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
          <Link
            to="/tasks"
            style={{
              fontSize: "0.85rem",
              color: "var(--color-text-muted)",
              marginBottom: 4,
              display: "block",
            }}
          >
            &larr; 返回任务列表
          </Link>
          <h1 style={{ fontSize: "1.3rem", fontWeight: 700 }}>{task.target_url}</h1>
          <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", marginTop: 4 }}>
            扫描类型：{scanTypeLabels[task.scan_type] || task.scan_type}
            &middot; 状态：{statusLabels[task.status] || task.status}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {!isRunning && (
            <button onClick={handleRetry} style={actionBtnStyle}>
              重新扫描
            </button>
          )}
          <button onClick={handleDownloadReport} style={actionBtnStyle}>
            导出报告
          </button>
          <button onClick={handleDelete} style={actionBtnStyle}>
            删除
          </button>
        </div>
      </div>

      <ScanInfoPanel task={task} vulnerabilities={liveVulns} />

      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 600 }}>
          漏洞列表（{liveVulns.length}）
        </h2>
      </div>

      {liveVulns.length === 0 && !isRunning ? (
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: "var(--radius)",
            padding: "20px",
            textAlign: "center",
            color: "#16a34a",
          }}
        >
          未发现漏洞，目标在此次检测中表现良好。
        </div>
      ) : (
        liveVulns.map((vuln) => (
          <VulnerabilityCard key={vuln.id || Math.random()} vuln={vuln} />
        ))
      )}

      {isRunning && liveVulns.length === 0 && (
        <p style={{ color: "var(--color-text-muted)", textAlign: "center", padding: 40 }}>
          扫描进行中，等待发现漏洞...
        </p>
      )}
    </div>
  );
}

const actionBtnStyle: React.CSSProperties = {
  padding: "8px 18px",
  background: "var(--color-surface-hover)",
  color: "var(--color-text)",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  fontSize: "0.85rem",
};
