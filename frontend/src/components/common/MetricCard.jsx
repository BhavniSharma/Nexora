import Icon from "./Icon";
import StatusIndicator from "./StatusIndicator";

export default function MetricCard({ title, description, value, unit = "%", freshness, icon, color, onClick }) {
  const freshnessColors = {
    live: "var(--green)",
    stale: "var(--amber)",
    "no-data": "var(--muted-2)",
  };

  const freshnessLabels = {
    live: "LIVE",
    stale: "STALE",
    "no-data": "UNAVAILABLE",
  };

  return (
    <article className="metric-card" onClick={onClick} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}>
      <div className="metric-header">
        <div className="metric-icon" style={{ backgroundColor: `${color}20`, borderColor: `${color}40` }}>
          <Icon name={icon} size={20} style={{ color }} />
        </div>
        <div className="metric-info">
          <strong className="metric-title">{title}</strong>
          <span className="metric-description">{description}</span>
        </div>
      </div>
      <div className="metric-body">
        <div className="metric-value-wrap">
          <span className="metric-value" style={{ color }}>{value === "—" ? "—" : `${value}${unit}`}</span>
          {freshness && (
            <StatusIndicator status={freshness} size="sm" />
          )}
        </div>
        <div className="metric-freshness" style={{ color: freshnessColors[freshness] || freshnessColors["no-data"] }}>
          {freshness ? freshnessLabels[freshness] : "UNAVAILABLE"}
        </div>
      </div>
    </article>
  );
}