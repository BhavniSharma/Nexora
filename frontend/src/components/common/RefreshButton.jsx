import Icon from "./Icon";

export default function RefreshButton({ onClick, disabled, lastSyncTime, ariaLabel = "Refresh data" }) {
  return (
    <div className="refresh-control">
      <button
        type="button"
        className="btn-secondary"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        title="Refresh now"
      >
        Refresh
      </button>
      {lastSyncTime && (
        <span className="last-sync" title="Last successful sync">
          <Icon name="clock" size={12} />
          <span>Last sync: {lastSyncTime}</span>
        </span>
      )}
    </div>
  );
}