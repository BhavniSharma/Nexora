import Icon from "./Icon";

export default function SummaryCard({ id, icon, label, value, foot, status, trend, onClick }) {
  const statusConfig = {
    healthy: { border: "var(--green-border)", iconBg: "var(--green-bg)", iconColor: "var(--green)" },
    warning: { border: "var(--amber-border)", iconBg: "var(--amber-bg)", iconColor: "var(--amber)" },
    critical: { border: "var(--red-border)", iconBg: "var(--red-bg)", iconColor: "var(--red)" },
    unknown: { border: "var(--line)", iconBg: "var(--purple-bg)", iconColor: "var(--purple)" },
  };

  const config = statusConfig[status] || statusConfig.unknown;

  return (
    <article className="summary-card" id={id} onClick={onClick} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}>
      <div className="summary-icon" style={{ backgroundColor: config.iconBg, borderColor: config.border }}>
        <Icon name={icon} size={26} style={{ color: config.iconColor }} />
      </div>
      <div className="summary-body">
        <span className="summary-label">{label}</span>
        <div className="summary-value-row">
          <strong className="summary-value">{value}</strong>
          {trend && <span className={`summary-trend ${trend.direction}`}>{trend.label}</span>}
        </div>
        <small className="summary-foot">{foot}</small>
      </div>
      {status && <span className="summary-status" style={{ borderColor: config.border }} />}
    </article>
  );
}