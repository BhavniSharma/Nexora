import { useState } from "react";
import Icon from "./Icon";
import StatusIndicator from "./StatusIndicator";

export default function IncidentTable({
  incidents,
  loading = {},
  onRequestRemediation,
  onResolve,
  onViewDetails,
  showActions = true,
  sortKey = "created_at",
  sortDirection = "desc",
  onSort,
}) {
  const [sortConfig, setSortConfig] = useState({ key: sortKey, direction: sortDirection });

  const sortedIncidents = [...incidents].sort((a, b) => {
    const aVal = a[sortConfig.key];
    const bVal = b[sortConfig.key];
    if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
    return 0;
  });

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
    onSort?.(key, prev => prev.key === key && prev.direction === "asc" ? "desc" : "asc");
  };

  return (
    <div className="incident-table-container">
      <table className="incident-table" role="grid">
        <thead>
          <tr>
            <th scope="col" onClick={() => handleSort("id")}>
              ID <Icon name={sortConfig.key === "id" && sortConfig.direction === "asc" ? "up" : "down"} size={12} />
            </th>
            <th scope="col" onClick={() => handleSort("metric")}>
              Metric <Icon name={sortConfig.key === "metric" && sortConfig.direction === "asc" ? "up" : "down"} size={12} />
            </th>
            <th scope="col">Message</th>
            <th scope="col" onClick={() => handleSort("value")}>
              Value <Icon name={sortConfig.key === "value" && sortConfig.direction === "asc" ? "up" : "down"} size={12} />
            </th>
            <th scope="col" onClick={() => handleSort("severity")}>
              Severity <Icon name={sortConfig.key === "severity" && sortConfig.direction === "asc" ? "up" : "down"} size={12} />
            </th>
            <th scope="col" onClick={() => handleSort("status")}>
              Status <Icon name={sortConfig.key === "status" && sortConfig.direction === "asc" ? "up" : "down"} size={12} />
            </th>
            <th scope="col" onClick={() => handleSort("created_at")}>
              Detected <Icon name={sortConfig.key === "created_at" && sortConfig.direction === "asc" ? "up" : "down"} size={12} />
            </th>
            {showActions && <th scope="col">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {sortedIncidents.length === 0 ? (
            <tr>
              <td colSpan={showActions ? 8 : 7} className="empty-row">
                <EmptyState
                  icon="bell"
                  title="No incidents found"
                  description="No incidents match the current filters."
                />
              </td>
            </tr>
          ) : (
            sortedIncidents.map((incident) => (
              <tr key={incident.id} onClick={() => onViewDetails?.(incident.id)} className="incident-row">
                <td><strong>#{incident.id}</strong></td>
                <td>
                  <span className="metric-badge">{incident.metric}</span>
                </td>
                <td className="message-cell">{incident.message}</td>
                <td><span className="value-cell">{incident.value}%</span></td>
                <td>
                  <StatusIndicator status={incident.severity?.toLowerCase()} size="sm" />
                </td>
                <td>
                  <StatusIndicator status={incident.status?.toLowerCase()} size="sm" />
                </td>
                <td className="timestamp-cell">{new Date(incident.created_at).toLocaleString()}</td>
                {showActions && (
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn-icon btn-recommend"
                        onClick={(e) => { e.stopPropagation(); onRequestRemediation?.(incident.id); }}
                        disabled={loading[incident.id]}
                        aria-label={`Request remediation for incident #${incident.id}`}
                        title="Recommend Remediation"
                      >
                        <Icon name="bulb" size={16} />
                      </button>
                      <button
                        className="btn-icon btn-resolve"
                        onClick={(e) => { e.stopPropagation(); onResolve?.(incident.id); }}
                        disabled={loading[incident.id]}
                        aria-label={`Resolve incident #${incident.id}`}
                        title="Resolve Incident"
                      >
                        <Icon name="check-circle" size={16} />
                      </button>
                      <button
                        className="btn-icon btn-view"
                        onClick={(e) => { e.stopPropagation(); onViewDetails?.(incident.id); }}
                        aria-label={`View details for incident #${incident.id}`}
                        title="View Details"
                      >
                        <Icon name="external-link" size={16} />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function EmptyState({ icon, title, description }) {
  return (
    <div className="empty-state">
      <Icon name={icon} size={48} className="empty-icon" />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}