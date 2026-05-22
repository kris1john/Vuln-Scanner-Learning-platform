import { Link } from "react-router-dom";

export default function Header() {
  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 32px",
        height: 56,
        background: "var(--color-surface)",
        borderBottom: "1px solid var(--color-border)",
      }}
    >
      <span style={{ fontWeight: 700, fontSize: "1.1rem" }}>
        漏洞扫描平台
      </span>
      <Link to="/tasks/new">
        <button
          style={{
            padding: "8px 20px",
            background: "var(--color-primary)",
            color: "#fff",
            border: "none",
            borderRadius: "var(--radius)",
            fontWeight: 600,
            fontSize: "0.9rem",
          }}
        >
          + 新建扫描
        </button>
      </Link>
    </header>
  );
}
