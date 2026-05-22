import type { ScanLog, ScanTask, Severity, Vulnerability } from "../types";
import { scanLessons } from "../data/learning";
import ProgressBar from "./ProgressBar";

const severityLabels: Record<Severity, string> = {
  critical: "严重",
  high: "高危",
  medium: "中危",
  low: "低危",
  info: "信息",
};

const severityColors: Record<Severity, string> = {
  critical: "var(--color-critical)",
  high: "var(--color-high)",
  medium: "var(--color-medium)",
  low: "var(--color-low)",
  info: "var(--color-info)",
};

const statusLabels: Record<string, string> = {
  pending: "等待中",
  running: "扫描中",
  completed: "已完成",
  failed: "失败",
  cancelled: "已取消",
};

function formatTime(value?: string | null) {
  if (!value) return "未记录";
  return new Date(value).toLocaleString("zh-CN", { hour12: false });
}

function getDuration(task: ScanTask) {
  if (!task.started_at) return "未开始";
  const end = task.completed_at ? new Date(task.completed_at) : new Date();
  const start = new Date(task.started_at);
  const seconds = Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000));
  if (seconds < 60) return `${seconds} 秒`;
  return `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒`;
}

function countBySeverity(vulns: Vulnerability[]) {
  return vulns.reduce<Record<Severity, number>>(
    (acc, vuln) => {
      acc[vuln.severity] += 1;
      return acc;
    },
    { critical: 0, high: 0, medium: 0, low: 0, info: 0 }
  );
}

function uniquePlugins(vulns: Vulnerability[]) {
  return Array.from(new Set(vulns.map((vuln) => vuln.plugin_name))).sort();
}

export default function ScanInfoPanel({
  task,
  vulnerabilities,
}: {
  task: ScanTask;
  vulnerabilities: Vulnerability[];
}) {
  const scanInfo = scanLessons[task.scan_type as "full" | "xss" | "sqli" | "headers"] || {
    title: task.scan_type,
    shortTitle: task.scan_type,
    summary: "当前扫描类型尚未配置说明。",
    modules: [],
    learns: ["从扫描目标、插件输出、证据和修复建议中理解检测过程。"],
    signals: ["扫描进度", "漏洞证据", "修复建议"],
  };
  const severityCounts = countBySeverity(vulnerabilities);
  const pluginNames = uniquePlugins(vulnerabilities);
  const displayedPlugins = pluginNames.length > 0 ? pluginNames : scanInfo.modules;
  const riskTotal =
    severityCounts.critical + severityCounts.high + severityCounts.medium + severityCounts.low;

  return (
    <section style={panelStyle}>
      <div style={headerGridStyle}>
        <div style={{ minWidth: 0 }}>
          <span style={eyebrowStyle}>扫描学习总览</span>
          <h2 style={titleStyle}>{scanInfo.title}</h2>
          <p style={targetStyle}>{task.target_url}</p>
        </div>
        <div style={statusBoxStyle}>
          <span style={statusLabelStyle}>当前状态</span>
          <strong style={statusValueStyle}>{statusLabels[task.status] || task.status}</strong>
          <span style={statusMetaStyle}>{task.progress}% 完成</span>
        </div>
      </div>

      <div style={progressWrapStyle}>
        <ProgressBar progress={task.progress} currentStep={task.current_step || "等待扫描状态更新"} />
      </div>

      <div style={metricGridStyle}>
        <InfoCell label="发现总数" value={`${vulnerabilities.length}`} hint="已落库或实时推送的发现" />
        <InfoCell label="风险项" value={`${riskTotal}`} hint="严重/高危/中危/低危合计" />
        <InfoCell label="执行耗时" value={getDuration(task)} hint="从 started_at 到 completed_at" />
        <InfoCell label="检测模块" value={`${displayedPlugins.length}`} hint={displayedPlugins.join("、") || "无"} />
      </div>

      <div style={contentGridStyle}>
        <div style={sectionStyle}>
          <h3 style={sectionTitleStyle}>扫描范围</h3>
          <InfoRow label="任务 ID" value={task.id} monospace />
          <InfoRow label="目标地址" value={task.target_url} monospace />
          <InfoRow label="扫描类型" value={scanInfo.title} />
          <InfoRow label="检测插件" value={displayedPlugins.join("、") || "暂无插件"} />
        </div>

        <div style={sectionStyle}>
          <h3 style={sectionTitleStyle}>风险分布</h3>
          <div style={severityGridStyle}>
            {(Object.keys(severityCounts) as Severity[]).map((severity) => (
              <div key={severity} style={severityItemStyle}>
                <span
                  style={{
                    ...severityDotStyle,
                    background: severityColors[severity],
                  }}
                />
                <span>{severityLabels[severity]}</span>
                <strong>{severityCounts[severity]}</strong>
              </div>
            ))}
          </div>
        </div>

        <div style={sectionStyle}>
          <h3 style={sectionTitleStyle}>时间线</h3>
          <InfoRow label="创建时间" value={formatTime(task.created_at)} />
          <InfoRow label="开始时间" value={formatTime(task.started_at)} />
          <InfoRow label="完成时间" value={formatTime(task.completed_at)} />
        </div>

        <div style={sectionStyle}>
          <h3 style={sectionTitleStyle}>学习提示</h3>
          <p style={bodyTextStyle}>{scanInfo.summary}</p>
          <div style={chipGridStyle}>
            {scanInfo.signals.map((signal) => (
              <span key={signal} style={chipStyle}>
                {signal}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div style={learningGridStyle}>
        <div style={learnBoxStyle}>
          <h3 style={sectionTitleStyle}>观察步骤</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {scanInfo.modules.map((module, index) => (
              <div key={module} style={stepStyle}>
                <span style={stepIndexStyle}>{index + 1}</span>
                <span>{module}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={learnBoxStyle}>
          <h3 style={sectionTitleStyle}>理解重点</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {scanInfo.learns.map((item) => (
              <div key={item} style={learnItemStyle}>
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>

      <ScanLogTimeline logs={task.logs || []} />

      {task.error_message && (
        <div style={errorStyle}>
          <strong>失败信息：</strong>
          <span>{task.error_message}</span>
        </div>
      )}
    </section>
  );
}

function ScanLogTimeline({ logs }: { logs: ScanLog[] }) {
  const latestLogs = [...logs]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .slice(-12);

  return (
    <div style={logPanelStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
        <h3 style={sectionTitleStyle}>扫描过程日志</h3>
        <span style={{ color: "var(--color-text-muted)", fontSize: "0.76rem" }}>
          最近 {latestLogs.length} 条
        </span>
      </div>
      {latestLogs.length === 0 ? (
        <p style={bodyTextStyle}>任务开始后，这里会记录插件启动、参数测试、发现数量和异常信息。</p>
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          {latestLogs.map((log) => (
            <div key={log.id} style={logItemStyle}>
              <span style={{ ...logLevelStyle, ...getLogLevelStyle(log.level) }}>
                {log.level}
              </span>
              <span style={logMessageStyle}>{log.message}</span>
              <span style={logMetaStyle}>
                {log.plugin_name || "scan"}
                {log.progress !== null ? ` · ${log.progress}%` : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getLogLevelStyle(level: ScanLog["level"]): React.CSSProperties {
  if (level === "success") return { color: "#15803d", background: "#dcfce7" };
  if (level === "warning") return { color: "#a16207", background: "#fef9c3" };
  if (level === "error") return { color: "#b91c1c", background: "#fee2e2" };
  return { color: "#1d4ed8", background: "#dbeafe" };
}

function InfoCell({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div style={metricStyle}>
      <span style={metricLabelStyle}>{label}</span>
      <strong style={metricValueStyle}>{value}</strong>
      <span style={metricHintStyle}>{hint}</span>
    </div>
  );
}

function InfoRow({
  label,
  value,
  monospace = false,
}: {
  label: string;
  value: string;
  monospace?: boolean;
}) {
  return (
    <div style={rowStyle}>
      <span style={rowLabelStyle}>{label}</span>
      <span style={monospace ? rowCodeStyle : rowValueStyle}>{value}</span>
    </div>
  );
}

const panelStyle: React.CSSProperties = {
  background:
    "linear-gradient(180deg, rgba(239, 246, 255, 0.75) 0%, rgba(255, 255, 255, 1) 30%)",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: 22,
  marginBottom: 24,
  boxShadow: "0 18px 45px rgba(15, 23, 42, 0.08)",
};

const headerGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) 150px",
  gap: 16,
  alignItems: "start",
  marginBottom: 18,
};

const eyebrowStyle: React.CSSProperties = {
  color: "var(--color-primary)",
  fontSize: "0.78rem",
  fontWeight: 700,
};

const titleStyle: React.CSSProperties = {
  fontSize: "1.15rem",
  marginTop: 4,
};

const targetStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  fontSize: "0.86rem",
  marginTop: 6,
  overflowWrap: "anywhere",
};

const statusBoxStyle: React.CSSProperties = {
  border: "1px solid #bfdbfe",
  borderRadius: "var(--radius)",
  padding: "12px 14px",
  background: "#ffffff",
  boxShadow: "0 8px 24px rgba(37, 99, 235, 0.08)",
};

const statusLabelStyle: React.CSSProperties = {
  display: "block",
  color: "var(--color-text-muted)",
  fontSize: "0.76rem",
};

const statusValueStyle: React.CSSProperties = {
  display: "block",
  fontSize: "1rem",
  marginTop: 2,
};

const statusMetaStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  fontSize: "0.78rem",
};

const metricGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
  gap: 10,
  marginTop: 4,
  marginBottom: 18,
};

const metricStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: "10px 12px",
  minWidth: 0,
};

const progressWrapStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: "12px 14px 0",
  marginBottom: 12,
};

const metricLabelStyle: React.CSSProperties = {
  display: "block",
  color: "var(--color-text-muted)",
  fontSize: "0.75rem",
};

const metricValueStyle: React.CSSProperties = {
  display: "block",
  fontSize: "1.2rem",
  marginTop: 3,
};

const metricHintStyle: React.CSSProperties = {
  display: "block",
  color: "var(--color-text-muted)",
  fontSize: "0.72rem",
  marginTop: 2,
  overflowWrap: "anywhere",
};

const contentGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  gap: 12,
};

const sectionStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: 14,
  minWidth: 0,
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: "0.92rem",
  marginBottom: 10,
};

const rowStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "72px minmax(0, 1fr)",
  gap: 8,
  alignItems: "start",
  fontSize: "0.82rem",
  marginBottom: 8,
};

const rowLabelStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
};

const rowValueStyle: React.CSSProperties = {
  overflowWrap: "anywhere",
};

const rowCodeStyle: React.CSSProperties = {
  color: "var(--color-primary)",
  fontFamily: "Consolas, Monaco, monospace",
  overflowWrap: "anywhere",
};

const severityGridStyle: React.CSSProperties = {
  display: "grid",
  gap: 7,
};

const severityItemStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "10px minmax(0, 1fr) auto",
  gap: 8,
  alignItems: "center",
  fontSize: "0.82rem",
};

const severityDotStyle: React.CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: 4,
};

const bodyTextStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  fontSize: "0.82rem",
  lineHeight: 1.6,
};

const chipGridStyle: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 6,
  marginTop: 10,
};

const chipStyle: React.CSSProperties = {
  color: "var(--color-primary)",
  background: "#eff6ff",
  border: "1px solid #bfdbfe",
  borderRadius: 999,
  padding: "4px 9px",
  fontSize: "0.75rem",
  fontWeight: 700,
};

const learningGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  gap: 12,
  marginTop: 12,
};

const learnBoxStyle: React.CSSProperties = {
  background: "#f8fafc",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: 14,
};

const stepStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "24px minmax(0, 1fr)",
  gap: 8,
  alignItems: "center",
  fontSize: "0.82rem",
};

const stepIndexStyle: React.CSSProperties = {
  width: 22,
  height: 22,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 999,
  color: "#ffffff",
  background: "var(--color-primary)",
  fontSize: "0.72rem",
  fontWeight: 800,
};

const learnItemStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  background: "#ffffff",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: "8px 10px",
  fontSize: "0.82rem",
  lineHeight: 1.5,
};

const errorStyle: React.CSSProperties = {
  marginTop: 14,
  padding: "10px 12px",
  border: "1px solid #fecaca",
  borderRadius: "var(--radius)",
  background: "#fef2f2",
  color: "#b91c1c",
  fontSize: "0.82rem",
  overflowWrap: "anywhere",
};

const logPanelStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: 14,
  marginTop: 12,
};

const logItemStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "72px minmax(0, 1fr) auto",
  gap: 10,
  alignItems: "center",
  fontSize: "0.8rem",
  borderBottom: "1px solid var(--color-border)",
  paddingBottom: 8,
};

const logLevelStyle: React.CSSProperties = {
  borderRadius: 999,
  padding: "3px 8px",
  fontSize: "0.72rem",
  fontWeight: 800,
  textAlign: "center",
};

const logMessageStyle: React.CSSProperties = {
  overflowWrap: "anywhere",
};

const logMetaStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  whiteSpace: "nowrap",
};
