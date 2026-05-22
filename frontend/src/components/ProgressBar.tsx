export default function ProgressBar({
  progress,
  currentStep,
}: {
  progress: number;
  currentStep?: string | null;
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
          {currentStep || "准备中..."}
        </span>
        <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{progress}%</span>
      </div>
      <div
        style={{
          height: 8,
          background: "var(--color-surface-hover)",
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress}%`,
            background: progress === 100 ? "var(--color-success)" : "var(--color-primary)",
            borderRadius: 4,
            transition: "width 0.3s ease",
          }}
        />
      </div>
    </div>
  );
}
