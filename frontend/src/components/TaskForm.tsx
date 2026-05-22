import { useState, type FormEvent } from "react";
import type { ScanType } from "../types";
import { scanLessons } from "../data/learning";

interface TaskFormProps {
  onSubmit: (targetUrl: string, scanType: string) => void;
  loading: boolean;
}

const scanTypes: { value: Extract<ScanType, "full" | "xss" | "sqli" | "headers">; label: string; desc: string }[] = [
  { value: "full", label: "全面扫描", desc: scanLessons.full.summary },
  { value: "xss", label: "XSS 检测", desc: scanLessons.xss.summary },
  { value: "sqli", label: "SQL 注入检测", desc: scanLessons.sqli.summary },
  { value: "headers", label: "HTTP 头审计", desc: scanLessons.headers.summary },
];

export default function TaskForm({ onSubmit, loading }: TaskFormProps) {
  const [url, setUrl] = useState("");
  const [scanType, setScanType] = useState<ScanType>("full");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    onSubmit(url.trim(), scanType);
  }

  return (
    <form onSubmit={handleSubmit} style={formStyle}>
      <div style={{ marginBottom: 22 }}>
        <h2 style={{ fontSize: "1.2rem", marginBottom: 6 }}>新建扫描任务</h2>
        <p style={{ color: "var(--color-text-muted)", fontSize: "0.86rem", lineHeight: 1.6 }}>
          选择一个检测模块开始练习。平台会在扫描详情里展示过程、证据、风险解释和修复思路。
        </p>
      </div>

      <label style={labelStyle}>
        目标 URL
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          required
          style={inputStyle}
        />
      </label>

      <label style={labelStyle}>
        扫描类型
        <div style={scanTypeGridStyle}>
          {scanTypes.map((st) => (
            <button
              type="button"
              key={st.value}
              onClick={() => setScanType(st.value)}
              style={{
                textAlign: "left",
                padding: "14px 16px",
                border: `1px solid ${
                  scanType === st.value ? "var(--color-primary)" : "var(--color-border)"
                }`,
                borderRadius: "var(--radius)",
                background:
                  scanType === st.value ? "#eff6ff" : "var(--color-bg)",
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <span style={{ fontWeight: 700, fontSize: "0.92rem" }}>{st.label}</span>
                <span style={pillStyle}>{scanLessons[st.value].modules.length} 项</span>
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", lineHeight: 1.5, marginTop: 8 }}>
                {st.desc}
              </div>
            </button>
          ))}
        </div>
      </label>

      <div style={lessonStyle}>
        <strong style={{ display: "block", marginBottom: 8 }}>本次会重点学习</strong>
        <div style={{ display: "grid", gap: 6 }}>
          {scanLessons[scanType as "full" | "xss" | "sqli" | "headers"].learns.map((item) => (
            <span key={item} style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
              {item}
            </span>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={loading || !url.trim()}
        style={{
          width: "100%",
          padding: "12px 0",
          marginTop: 20,
          background: loading ? "var(--color-surface-hover)" : "var(--color-primary)",
          color: "#fff",
          border: "none",
          borderRadius: "var(--radius)",
          fontWeight: 600,
          fontSize: "1rem",
          opacity: loading || !url.trim() ? 0.6 : 1,
          cursor: loading || !url.trim() ? "not-allowed" : "pointer",
        }}
      >
        {loading ? "正在创建..." : "开始扫描"}
      </button>
    </form>
  );
}

const formStyle: React.CSSProperties = {
  maxWidth: 780,
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: "28px 32px",
  boxShadow: "0 16px 40px rgba(15, 23, 42, 0.06)",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  marginBottom: 16,
  fontSize: "0.88rem",
  fontWeight: 500,
};

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  marginTop: 6,
  padding: "10px 14px",
  background: "var(--color-bg)",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  color: "var(--color-text)",
  fontSize: "0.95rem",
  outline: "none",
};

const scanTypeGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
  gap: 10,
  marginTop: 8,
};

const pillStyle: React.CSSProperties = {
  color: "var(--color-primary)",
  background: "#dbeafe",
  border: "1px solid #bfdbfe",
  borderRadius: 999,
  padding: "2px 8px",
  fontSize: "0.72rem",
  fontWeight: 700,
  whiteSpace: "nowrap",
};

const lessonStyle: React.CSSProperties = {
  background: "#f8fafc",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  padding: "14px 16px",
  marginTop: 8,
};
