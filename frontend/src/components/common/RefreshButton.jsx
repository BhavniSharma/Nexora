import Icon from "./Icon";

export default function RefreshButton({ onClick, disabled, lastSyncTime, ariaLabel = "Refresh data" }) {
  return (
    <div className="refresh-control">
      <button
        className="refresh-btn"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        title="Refresh now"
      >
        <Icon name="refresh-cw" size={18} />
        <span className="sr-only">Refresh</span>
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