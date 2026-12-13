export default function StatusIndicator({ status, label, size = "md" }) {
  const statusConfig = {
    healthy: { color: "var(--green)", bg: "var(--green-bg)", border: "var(--green-border)", label: "Healthy" },
    warning: { color: "var(--amber)", bg: "var(--amber-bg)", border: "var(--amber-border)", label: "Warning" },
    critical: { color: "var(--red)", bg: "var(--red-bg)", border: "var(--red-border)", label: "Critical" },
    unknown: { color: "var(--muted-2)", bg: "var(--muted-2)", border: "var(--line)", label: "Unknown" },
    collecting: { color: "var(--blue)", bg: "var(--blue-bg)", border: "var(--blue-border)", label: "Collecting" },
    stale: { color: "var(--amber)", bg: "var(--amber-bg)", border: "var(--amber-border)", label: "Stale" },
  };

  const config = statusConfig[status] || statusConfig.unknown;
  const displayLabel = label || config.label;

  const sizeClasses = {
    sm: "status-sm",
    md: "status-md",
    lg: "status-lg",
  };

  return (
    <span
      className={`status-indicator ${sizeClasses[size]}`}
      style={{
        backgroundColor: config.bg,
        borderColor: config.border,
        color: config.color,
      }}
      title={displayLabel}
    >
      <i className="status-dot" style={{ backgroundColor: config.color }} />
      <span>{displayLabel}</span>
    </span>
  );
}