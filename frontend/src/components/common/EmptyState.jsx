import Icon from "./Icon";

export default function EmptyState({
  icon = "box",
  title = "No data available",
  description = "There's nothing to show right now.",
  action,
}) {
  return (
    <div className="empty-state" role="status" aria-live="polite">
      <Icon name={icon} size={48} className="empty-icon" />
      <h3>{title}</h3>
      <p>{description}</p>
      {action && (
        <button className="btn-primary" onClick={action.onClick}>
          <Icon name={action.icon} size={16} />
          <span>{action.label}</span>
        </button>
      )}
    </div>
  );
}