import Icon from "./Icon";

export default function LoadingState({
  message = "Loading…",
  size = "md",
  inline = false,
}) {
  const sizeClasses = {
    sm: "loading-sm",
    md: "loading-md",
    lg: "loading-lg",
  };

  const iconSizes = {
    sm: 16,
    md: 24,
    lg: 32,
  };

  if (inline) {
    return (
      <span className="inline-loading" aria-busy="true">
        <Icon name="loader" size={iconSizes[size]} spin />
        <span>{message}</span>
      </span>
    );
  }

  return (
    <div className={`loading-state ${sizeClasses[size]}`} role="status" aria-live="polite" aria-busy="true">
      <Icon name="loader" size={iconSizes[size]} spin />
      <span>{message}</span>
    </div>
  );
}