import type { Severity } from "../types";

const severityColors: Record<Severity, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#3b82f6",
  info: "#6b7280",
};

const severityLabels: Record<Severity, string> = {
  critical: "严重",
  high: "高危",
  medium: "中危",
  low: "低危",
  info: "信息",
};

export default function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 10px",
        borderRadius: 12,
        fontSize: "0.75rem",
        fontWeight: 700,
        background: severityColors[severity] + "22",
        color: severityColors[severity],
        border: `1px solid ${severityColors[severity]}44`,
      }}
    >
      {severityLabels[severity] || severity}
    </span>
  );
}
