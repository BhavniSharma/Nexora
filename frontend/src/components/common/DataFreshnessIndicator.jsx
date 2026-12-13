import Icon from "./Icon";

const FRESHNESS_CONFIG = {
  live: { label: "LIVE", color: "var(--green)", bg: "var(--green-bg)", icon: "activity" },
  stale: { label: "STALE", color: "var(--amber)", bg: "var(--amber-bg)", icon: "clock" },
  "no-data": { label: "UNAVAILABLE", color: "var(--muted-2)", bg: "var(--bg)", icon: "alert-circle" },
  collecting: { label: "COLLECTING", color: "var(--blue)", bg: "var(--blue-bg)", icon: "loader" },
  failed: { label: "FAILED", color: "var(--red)", bg: "var(--red-bg)", icon: "alert-triangle" },
};

export default function DataFreshnessIndicator({
  status,
  lastUpdated,
  showTimestamp = true,
  variant = "badge",
}) {
  const config = FRESHNESS_CONFIG[status] || FRESHNESS_CONFIG["no-data"];
  const isSpinner = status === "collecting";

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "—";
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return "—";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  };

  if (variant === "inline") {
    return (
      <span className="freshness-inline" style={{ color: config.color }}>
        <Icon name={config.icon} size={14} spin={isSpinner} />
        <span>{config.label}</span>
        {showTimestamp && lastUpdated && (
          <>
            <span className="freshness-sep">•</span>
            <span>Updated {formatTimestamp(lastUpdated)}</span>
          </>
        )}
      </span>
    );
  }

  if (variant === "detailed") {
    return (
      <div className="freshness-detailed">
        <div className="freshness-main" style={{ borderColor: config.color }}>
          <Icon name={config.icon} size={20} spin={isSpinner} style={{ color: config.color }} />
          <div>
            <strong style={{ color: config.color }}>{config.label}</strong>
            {showTimestamp && lastUpdated && (
              <small>Last updated: {formatTimestamp(lastUpdated)}</small>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <span className="freshness-badge" style={{ backgroundColor: config.bg, borderColor: config.color, color: config.color }}>
      <Icon name={config.icon} size={12} spin={isSpinner} />
      <span>{config.label}</span>
    </span>
  );
}