import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/", label: "仪表盘" },
  { to: "/tasks", label: "任务列表" },
];

export default function Sidebar() {
  return (
    <aside
      style={{
        width: 200,
        background: "var(--color-surface)",
        borderRight: "1px solid var(--color-border)",
        padding: "16px 0",
        display: "flex",
        flexDirection: "column",
        gap: 4,
      }}
    >
      <div
        style={{
          padding: "0 16px 16px",
          fontSize: "1.2rem",
          fontWeight: 700,
          color: "var(--color-primary)",
        }}
      >
        VS
      </div>
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          style={({ isActive }) => ({
            display: "block",
            padding: "10px 16px",
            color: isActive ? "var(--color-primary)" : "var(--color-text-muted)",
            background: isActive ? "var(--color-surface-hover)" : "transparent",
            fontWeight: isActive ? 600 : 400,
            textDecoration: "none",
            borderRight: isActive ? "3px solid var(--color-primary)" : "3px solid transparent",
            transition: "all 0.15s",
          })}
        >
          {item.label}
        </NavLink>
      ))}
    </aside>
  );
}
