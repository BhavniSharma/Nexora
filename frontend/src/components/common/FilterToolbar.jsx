import Icon from "./Icon";

export default function FilterToolbar({
  instanceId,
  instances,
  onInstanceChange,
  selectedRegion,
  onRegionChange,
  timeRange,
  onTimeRangeChange,
  compareEnabled,
  onCompareToggle,
  instanceState,
  onInstanceStateChange,
  onRefresh,
  refreshing,
  disabled = false,
}) {
  const TIME_RANGES = [
    { value: "15m", label: "Last 15 minutes" },
    { value: "30m", label: "Last 30 minutes" },
    { value: "1h", label: "Last 1 hour" },
    { value: "6h", label: "Last 6 hours" },
    { value: "12h", label: "Last 12 hours" },
    { value: "24h", label: "Last 24 hours" },
    { value: "7d", label: "Last 7 days" },
  ];

  const regions = [
    { value: "us-east-1", label: "US East (N. Virginia)" },
    { value: "us-west-2", label: "US West (Oregon)" },
    { value: "eu-west-1", label: "EU (Ireland)" },
    { value: "ap-south-1", label: "Asia Pacific (Mumbai)" },
    { value: "ap-southeast-1", label: "Asia Pacific (Singapore)" },
  ];

  const states = [
    { value: "all", label: "All States" },
    { value: "running", label: "Running" },
    { value: "stopped", label: "Stopped" },
    { value: "terminated", label: "Terminated" },
  ];

  return (
    <section className="filter-toolbar" aria-labelledby="filters-heading">
      <h2 id="filters-heading" className="sr-only">Resource Filters</h2>
      <div className="filters-row">
        <div className="filter-group">
          <label htmlFor="instance-select" className="filter-label">Select Instance</label>
          <div className="select-wrapper">
            <select
              id="instance-select"
              value={instanceId}
              onChange={(event) => onInstanceChange?.(event.target.value)}
              aria-label="Choose instance"
              disabled={instances.length === 0 || disabled}
            >
              <option value="ALL">All Instances ({instances.length})</option>
              {instances.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name || inst.id} — {inst.region} ({inst.instance_type}) [{inst.state}]
                </option>
              ))}
            </select>
            <Icon name="chevron-down" size={16} className="select-arrow" aria-hidden="true" />
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="region-select" className="filter-label">AWS Region</label>
          <div className="select-wrapper">
            <select
              id="region-select"
              value={selectedRegion}
              onChange={(event) => onRegionChange?.(event.target.value)}
              aria-label="Choose AWS region"
              disabled={disabled}
            >
              {regions.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <Icon name="chevron-down" size={16} className="select-arrow" aria-hidden="true" />
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="state-filter" className="filter-label">Instance State</label>
          <div className="select-wrapper">
            <select
              id="state-filter"
              value={instanceState}
              onChange={(event) => onInstanceStateChange?.(event.target.value)}
              aria-label="Filter by instance state"
              disabled={disabled}
            >
              {states.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <Icon name="chevron-down" size={16} className="select-arrow" aria-hidden="true" />
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="time-range" className="filter-label">Time Range</label>
          <div className="select-wrapper">
            <select
              id="time-range"
              value={timeRange}
              onChange={(event) => onTimeRangeChange?.(event.target.value)}
              aria-label="Choose time range"
              disabled={disabled}
            >
              {TIME_RANGES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <Icon name="chevron-down" size={16} className="select-arrow" aria-hidden="true" />
          </div>
        </div>

        <div className="filter-group checkbox-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={compareEnabled}
              onChange={(e) => onCompareToggle?.(e.target.checked)}
              aria-label="Enable comparison with previous period"
              disabled={disabled}
            />
            <span className="checkmark" aria-hidden="true" />
            Compare
          </label>
        </div>

        <div className="filter-group">
          <button
            type="button"
            className="refresh-btn-primary"
            onClick={onRefresh}
            disabled={refreshing || disabled}
            aria-label="Refresh data and trigger discovery"
          >
            <Icon name={refreshing ? "loader" : "refresh-cw"} size={18} spin={refreshing} />
            <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}