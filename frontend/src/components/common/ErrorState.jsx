import Icon from "./Icon";

export default function ErrorState({
  title = "Something went wrong",
  message = "An unexpected error occurred.",
  onRetry,
  retryLabel = "Try again",
  icon = "alert-triangle",
}) {
  return (
    <div className="error-state" role="alert">
      <Icon name={icon} size={48} className="error-icon" />
      <h3>{title}</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="btn-primary" onClick={onRetry}>
          <Icon name="refresh-cw" size={16} />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}