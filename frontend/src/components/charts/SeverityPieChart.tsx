import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import type { Severity } from "../../types";

const COLORS: Record<Severity, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#3b82f6",
  info: "#6b7280",
};

const LABELS: Record<Severity, string> = {
  critical: "严重",
  high: "高危",
  medium: "中危",
  low: "低危",
  info: "信息",
};

interface Props {
  data: Record<Severity, number>;
}

export default function SeverityPieChart({ data }: Props) {
  const chartData: { name: string; value: number; color: string }[] = (
    Object.keys(COLORS) as Severity[]
  )
    .map((key) => ({
      name: LABELS[key],
      value: data[key] || 0,
      color: COLORS[key],
    }))
    .filter((d) => d.value > 0);

  if (chartData.length === 0) {
    return (
      <div
        style={{
          height: 200,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--color-text-muted)",
          fontSize: "0.88rem",
        }}
      >
        暂无漏洞数据
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={100}
          paddingAngle={3}
          dataKey="value"
        >
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius)",
            color: "var(--color-text)",
          }}
          formatter={(value: number, name: string) => [`${value} 个`, name]}
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
