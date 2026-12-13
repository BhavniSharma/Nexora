import { useState } from "react";
import Icon from "./Icon";

export default function SimulationModal({
  isOpen,
  onClose,
  onSimulate,
  metric = "CPUUtilization",
  defaultValue = 94.6,
  defaultReason = "Simulated chaos spike / peak workload",
  loading = false,
}) {
  const [selectedMetric, setSelectedMetric] = useState(metric);
  const [value, setValue] = useState(defaultValue);
  const [reason, setReason] = useState(defaultReason);

  const metrics = [
    { value: "CPUUtilization", label: "CPU Utilization", max: 100, default: 94.6 },
    { value: "MemoryUtilization", label: "Memory Utilization", max: 100, default: 89.2 },
    { value: "DiskUtilization", label: "Disk Utilization", max: 100, default: 89.2 },
  ];

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSimulate(selectedMetric, value, reason);
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="simulation-modal-title">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="simulation-modal-title">Simulate Metric Spike</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            <Icon name="close" size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-group">
            <label htmlFor="sim-metric" className="form-label">Metric</label>
            <select
              id="sim-metric"
              value={selectedMetric}
              onChange={(e) => {
                setSelectedMetric(e.target.value);
                const cfg = metrics.find(m => m.value === e.target.value);
                if (cfg) setValue(cfg.default);
              }}
              className="form-select"
              disabled={loading}
            >
              {metrics.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="sim-value" className="form-label">Spike Value (%)</label>
            <input
              id="sim-value"
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
              className="form-input"
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="sim-reason" className="form-label">Reason</label>
            <textarea
              id="sim-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="form-textarea"
              disabled={loading}
              rows={3}
              required
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              <Icon name={loading ? "loader" : "activity"} size={16} spin={loading} />
              <span>{loading ? "Simulating…" : "Trigger Spike"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}