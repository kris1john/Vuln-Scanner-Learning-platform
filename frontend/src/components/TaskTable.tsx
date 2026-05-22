import { Link } from "react-router-dom";
import type { ScanTask } from "../types";
import SeverityBadge from "./SeverityBadge";

const statusLabels: Record<string, string> = {
  pending: "等待中",
  running: "扫描中",
  completed: "已完成",
  failed: "失败",
  cancelled: "已取消",
};

const scanTypeLabels: Record<string, string> = {
  full: "全面扫描",
  xss: "XSS",
  sqli: "SQL注入",
  csrf: "CSRF",
  headers: "HTTP头",
  ports: "端口",
};

function statusColor(status: string): string {
  const map: Record<string, string> = {
    pending: "#94a3b8",
    running: "#3b82f6",
    completed: "#22c55e",
    failed: "#ef4444",
    cancelled: "#6b7280",
  };
  return map[status] || "#94a3b8";
}

function countSeverity(vulns: ScanTask["vulnerabilities"], sev: string): number {
  return vulns.filter((v) => v.severity === sev).length;
}

export default function TaskTable({ tasks }: { tasks: ScanTask[] }) {
  if (tasks.length === 0) {
    return (
      <p style={{ color: "var(--color-text-muted)", textAlign: "center", padding: 40 }}>
        暂无扫描任务。{" "}
        <Link to="/tasks/new" style={{ color: "var(--color-primary)" }}>
          创建第一个扫描
        </Link>
      </p>
    );
  }

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
        <thead>
          <tr
            style={{
              borderBottom: "1px solid var(--color-border)",
              textAlign: "left",
              color: "var(--color-text-muted)",
            }}
          >
            <th style={th}>目标</th>
            <th style={th}>类型</th>
            <th style={th}>状态</th>
            <th style={th}>进度</th>
            <th style={th}>发现</th>
            <th style={th}>创建时间</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => {
            const critCount = countSeverity(task.vulnerabilities, "critical");
            const highCount = countSeverity(task.vulnerabilities, "high");
            const mediumCount = countSeverity(task.vulnerabilities, "medium");

            return (
              <tr
                key={task.id}
                style={{ borderBottom: "1px solid var(--color-border)" }}
              >
                <td style={td}>
                  <Link
                    to={`/tasks/${task.id}`}
                    style={{ fontWeight: 500 }}
                    title={task.target_url}
                  >
                    {task.target_url.length > 40
                      ? task.target_url.slice(0, 40) + "..."
                      : task.target_url}
                  </Link>
                </td>
                <td style={td}>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 4,
                      background: "var(--color-surface-hover)",
                      fontSize: "0.78rem",
                    }}
                  >
                    {scanTypeLabels[task.scan_type] || task.scan_type}
                  </span>
                </td>
                <td style={td}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: statusColor(task.status),
                        display: "inline-block",
                      }}
                    />
                    {statusLabels[task.status] || task.status}
                  </span>
                </td>
                <td style={td}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div
                      style={{
                        flex: 1,
                        maxWidth: 80,
                        height: 5,
                        background: "var(--color-surface-hover)",
                        borderRadius: 3,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${task.progress}%`,
                          background: task.status === "failed"
                            ? "var(--color-critical)"
                            : "var(--color-primary)",
                          borderRadius: 3,
                        }}
                      />
                    </div>
                    <span style={{ fontSize: "0.78rem" }}>{task.progress}%</span>
                  </div>
                </td>
                <td style={td}>
                  <div style={{ display: "flex", gap: 6 }}>
                    {critCount > 0 && <SeverityBadge severity="critical" />}
                    {highCount > 0 && <SeverityBadge severity="high" />}
                    {mediumCount > 0 && <SeverityBadge severity="medium" />}
                    {task.vulnerabilities.length === 0 && task.status === "completed" && (
                      <span style={{ color: "var(--color-success)", fontSize: "0.8rem" }}>
                        安全
                      </span>
                    )}
                    {(task.status === "pending" || task.status === "running") && (
                      <span style={{ color: "var(--color-text-muted)", fontSize: "0.8rem" }}>
                        --
                      </span>
                    )}
                  </div>
                </td>
                <td style={{ ...td, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>
                  {new Date(task.created_at).toLocaleString("zh-CN")}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const th: React.CSSProperties = {
  padding: "10px 12px",
  fontWeight: 600,
  fontSize: "0.8rem",
};

const td: React.CSSProperties = {
  padding: "12px",
};
