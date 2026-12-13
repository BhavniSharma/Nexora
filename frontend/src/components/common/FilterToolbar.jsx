
import Icon from "./Icon";

const TIME_RANGES = [
  { value: "15m", label: "Last 15 minutes" },
  { value: "30m", label: "Last 30 minutes" },
  { value: "1h", label: "Last 1 hour" },
  { value: "6h", label: "Last 6 hours" },
  { value: "12h", label: "Last 12 hours" },
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
];

const REGIONS = [
  { value: "us-east-1", label: "US East (N. Virginia)" },
  { value: "us-west-2", label: "US West (Oregon)" },
  { value: "eu-west-1", label: "EU (Ireland)" },
  { value: "ap-south-1", label: "Asia Pacific (Mumbai)" },
  { value: "ap-southeast-1", label: "Asia Pacific (Singapore)" },
];

const INSTANCE_STATES = [
  { value: "all", label: "All States" },
  { value: "running", label: "Running" },
  { value: "stopped", label: "Stopped" },
  { value: "terminated", label: "Terminated" },
];

export default function FilterToolbar({
  instanceId = "ALL",
  instances = [],
  onInstanceChange,
  selectedRegion = "ap-south-1",
  onRegionChange,
  timeRange = "1h",
  onTimeRangeChange,
  compareEnabled = false,
  onCompareToggle,
  instanceState = "all",
  onInstanceStateChange,
  onRefresh,
  refreshing = false,
  onSimulateCpuSpike,
  simulating = false,
  disabled = false,
}) {
  const availableInstances = Array.isArray(instances)
    ? instances
    : [];

  const selectedInstance = availableInstances.find(
    (instance) => instance.id === instanceId
  );

  const simulationDisabled =
    disabled ||
    refreshing ||
    simulating ||
    !selectedInstance ||
    selectedInstance.state !== "running" ||
    typeof onSimulateCpuSpike !== "function";

  const simulationTitle = simulating
    ? "CPU spike simulation in progress"
    : !selectedInstance
      ? "Select a specific running EC2 instance"
      : selectedInstance.state !== "running"
        ? "Simulation requires a running instance"
        : "Simulate a CPU spike on the selected instance";

  return (
    <section
      className="filter-toolbar"
      aria-labelledby="filters-heading"
      aria-busy={refreshing || simulating}
    >
      <h2 id="filters-heading" className="sr-only">
        Resource Filters
      </h2>

      {/* Resource filters */}
      <div className="filters-grid">

        {/* Instance selector */}
        <div className="filter-group">
          <label
            htmlFor="instance-select"
            className="filter-label"
          >
            Select Instance
          </label>

          <div className="select-wrapper">
            <select
              id="instance-select"
              value={instanceId}
              onChange={(event) =>
                onInstanceChange?.(event.target.value)
              }
              disabled={
                availableInstances.length === 0 || disabled
              }
            >
              <option value="ALL">
                All Instances ({availableInstances.length})
              </option>

              {availableInstances.map((instance) => (
                <option
                  key={instance.id}
                  value={instance.id}
                >
                  {instance.name || instance.id}
                  {" — "}
                  {instance.region}
                  {" ("}
                  {instance.instance_type}
                  {") ["}
                  {instance.state}
                  {"]"}
                </option>
              ))}
            </select>

            <Icon
              name="chevron-down"
              size={16}
              className="select-arrow"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* AWS region selector */}
        <div className="filter-group">
          <label
            htmlFor="region-select"
            className="filter-label"
          >
            AWS Region
          </label>

          <div className="select-wrapper">
            <select
              id="region-select"
              value={selectedRegion}
              onChange={(event) =>
                onRegionChange?.(event.target.value)
              }
              disabled={disabled}
            >
              {REGIONS.map((region) => (
                <option
                  key={region.value}
                  value={region.value}
                >
                  {region.label}
                </option>
              ))}
            </select>

            <Icon
              name="chevron-down"
              size={16}
              className="select-arrow"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Instance state selector */}
        <div className="filter-group">
          <label
            htmlFor="state-filter"
            className="filter-label"
          >
            Instance State
          </label>

          <div className="select-wrapper">
            <select
              id="state-filter"
              value={instanceState}
              onChange={(event) =>
                onInstanceStateChange?.(event.target.value)
              }
              disabled={disabled}
            >
              {INSTANCE_STATES.map((state) => (
                <option
                  key={state.value}
                  value={state.value}
                >
                  {state.label}
                </option>
              ))}
            </select>

            <Icon
              name="chevron-down"
              size={16}
              className="select-arrow"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Time range selector */}
        <div className="filter-group">
          <label
            htmlFor="time-range"
            className="filter-label"
          >
            Time Range
          </label>

          <div className="select-wrapper">
            <select
              id="time-range"
              value={timeRange}
              onChange={(event) =>
                onTimeRangeChange?.(event.target.value)
              }
              disabled={disabled}
            >
              {TIME_RANGES.map((range) => (
                <option
                  key={range.value}
                  value={range.value}
                >
                  {range.label}
                </option>
              ))}
            </select>

            <Icon
              name="chevron-down"
              size={16}
              className="select-arrow"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Toolbar actions */}
      <div className="filter-actions">

        {/* Compare previous period */}
        <div className="filter-group checkbox-group">
          <label
            className="checkbox-label"
            title="Compare metrics with the previous time period"
          >
            <input
              type="checkbox"
              checked={compareEnabled}
              onChange={(event) =>
                onCompareToggle?.(event.target.checked)
              }
              disabled={disabled}
            />

            <span>Compare</span>
          </label>
        </div>

        {/* Right-aligned action buttons */}
        <div className="filter-actions-right">

          {/* Refresh metrics */}
          <button
            type="button"
            className="btn-secondary"
            onClick={onRefresh}
            disabled={
              refreshing ||
              disabled ||
              typeof onRefresh !== "function"
            }
            aria-label="Refresh dashboard data"
            title="Fetch the latest dashboard data"
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>

          {/* CPU spike simulation */}
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              if (!simulationDisabled) {
                onSimulateCpuSpike();
              }
            }}
            disabled={simulationDisabled}
            aria-label="Simulate CPU spike on selected instance"
            title={simulationTitle}
          >
            {simulating
              ? "Simulating…"
              : "Simulate CPU Spike"}
          </button>
        </div>
      </div>
    </section>
  );
}
