import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { TaskStats } from "../types";
import { fetchStats } from "../api/stats";
import { fetchTasks } from "../api/tasks";
import type { ScanTask } from "../types";
import SeverityPieChart from "../components/charts/SeverityPieChart";
import TaskTable from "../components/TaskTable";
import { learningPath, scanLessons } from "../data/learning";

export default function DashboardPage() {
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [recentTasks, setRecentTasks] = useState<ScanTask[]>([]);

  useEffect(() => {
    fetchStats().then(setStats).catch(console.error);
    fetchTasks({ page_size: 5, sort_by: "created_at", order: "desc" }).then((res) =>
      setRecentTasks(res.items)
    ).catch(console.error);
  }, []);

  if (!stats) {
    return <p style={{ color: "var(--color-text-muted)" }}>加载中...</p>;
  }

  return (
    <div>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 700, marginBottom: 24 }}>仪表盘</h1>

      <section style={learningPanelStyle}>
        <div>
          <span style={eyebrowStyle}>学习路径</span>
          <h2 style={{ fontSize: "1.15rem", marginTop: 4, marginBottom: 8 }}>
            从现象到修复，按模块理解漏洞扫描
          </h2>
          <p style={{ color: "var(--color-text-muted)", fontSize: "0.88rem", lineHeight: 1.7 }}>
            每次扫描都可以当作一次实验：先明确检测假设，再观察证据，最后把证据映射到防护措施。
          </p>
        </div>
        <div style={pathGridStyle}>
          {learningPath.map((item, index) => (
            <div key={item} style={pathItemStyle}>
              <span style={pathIndexStyle}>{index + 1}</span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 16,
          marginBottom: 32,
        }}
      >
        <StatCard label="总扫描数" value={stats.total_scans} color="var(--color-primary)" />
        <StatCard label="已完成" value={stats.completed_scans} color="var(--color-success)" />
        <StatCard
          label="漏洞总数"
          value={stats.total_vulnerabilities}
          color="var(--color-critical)"
        />
        <StatCard
          label="严重漏洞"
          value={stats.by_severity.critical}
          color="var(--color-critical)"
        />
      </div>

      <section style={moduleGridStyle}>
        {Object.entries(scanLessons).map(([key, lesson]) => (
          <Link key={key} to={`/tasks/new`} style={{ textDecoration: "none", color: "inherit" }}>
            <div style={moduleCardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <h3 style={{ fontSize: "0.98rem" }}>{lesson.title}</h3>
                <span style={moduleBadgeStyle}>{lesson.shortTitle}</span>
              </div>
              <p style={{ color: "var(--color-text-muted)", fontSize: "0.82rem", lineHeight: 1.6, marginTop: 8 }}>
                {lesson.summary}
              </p>
            </div>
          </Link>
        ))}
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 2fr",
          gap: 24,
          marginBottom: 32,
        }}
      >
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius)",
            padding: "20px",
          }}
        >
          <h3 style={{ marginBottom: 16, fontSize: "1rem" }}>严重度分布</h3>
          <SeverityPieChart data={stats.by_severity} />
        </div>

        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius)",
            padding: "20px",
          }}
        >
          <h3 style={{ marginBottom: 16, fontSize: "1rem" }}>漏洞类型分布</h3>
          {Object.keys(stats.by_type).length === 0 ? (
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.88rem" }}>
              暂无数据
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {Object.entries(stats.by_type).map(([type, count]) => {
                const typeLabels: Record<string, string> = {
                  xss: "XSS 检测",
                  headers: "HTTP 头审计",
                  sqli: "SQL 注入",
                  csrf: "CSRF",
                  ports: "端口扫描",
                };
                return (
                  <div key={type} style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "0.88rem" }}>{typeLabels[type] || type}</span>
                    <span style={{ fontWeight: 600 }}>{count}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius)",
          padding: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <h3 style={{ fontSize: "1rem" }}>最近扫描</h3>
          <Link to="/tasks" style={{ fontSize: "0.85rem" }}>
            查看全部
          </Link>
        </div>
        <TaskTable tasks={recentTasks} />
      </div>
    </div>
  );
}

const learningPanelStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) minmax(260px, 420px)",
  gap: 20,
  background: "linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)",
  border: "1px solid #bfdbfe",
  borderRadius: "var(--radius)",
  padding: 22,
  marginBottom: 24,
  boxShadow: "0 16px 40px rgba(15, 23, 42, 0.06)",
};

const eyebrowStyle: React.CSSProperties = {
  color: "var(--color-primary)",
  fontSize: "0.78rem",
  fontWeight: 800,
};

const pathGridStyle: React.CSSProperties = {
  display: "grid",
  gap: 8,
};

const pathItemStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "24px minmax(0, 1fr)",
  gap: 10,
  alignItems: "center",
  background: "#ffffff",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: "9px 10px",
  fontSize: "0.84rem",
};

const pathIndexStyle: React.CSSProperties = {
  width: 22,
  height: 22,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 999,
  color: "#fff",
  background: "var(--color-primary)",
  fontWeight: 800,
  fontSize: "0.72rem",
};

const moduleGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: 14,
  marginBottom: 32,
};

const moduleCardStyle: React.CSSProperties = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: 16,
  minHeight: 126,
  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)",
};

const moduleBadgeStyle: React.CSSProperties = {
  color: "var(--color-primary)",
  background: "#eff6ff",
  border: "1px solid #bfdbfe",
  borderRadius: 999,
  padding: "2px 8px",
  fontSize: "0.72rem",
  fontWeight: 800,
  whiteSpace: "nowrap",
};

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius)",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <span style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>{label}</span>
      <span style={{ fontSize: "2rem", fontWeight: 700, color }}>{value}</span>
    </div>
  );
}
