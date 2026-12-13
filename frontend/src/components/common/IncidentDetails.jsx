import Icon from "./Icon";
import StatusIndicator from "./StatusIndicator";
import ErrorState from "./ErrorState";

export default function IncidentDetails({
  incident,
  recommendation,
  auditHistory,
  evidence,
  evidenceLoading,
  evidenceError,
  onRequestRemediation,
  onResolve,
  onFetchEvidence,
  loading,
  onClose,
}) {
  if (!incident) return null;

  const formatTime = (timestamp) => {
    if (!timestamp) return "—";
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="incident-details-panel" role="dialog" aria-modal="true" aria-labelledby="incident-details-title">
      <div className="details-header">
        <div>
          <h2 id="incident-details-title">Incident #{incident.id} — {incident.metric}</h2>
          <p className="details-meta">
            <StatusIndicator status={incident.severity?.toLowerCase()} size="sm" />
            <StatusIndicator status={incident.status?.toLowerCase()} size="sm" />
            <span className="timestamp">Detected: {formatTime(incident.created_at)}</span>
          </p>
        </div>
        <button className="modal-close" onClick={onClose} aria-label="Close details">
          <Icon name="close" size={20} />
        </button>
      </div>

      <div className="details-content">
        <div className="details-main">
          <section className="detail-section">
            <h3>Incident Details</h3>
            <dl className="detail-grid">
              <div><dt>Incident ID</dt><dd>#{incident.id}</dd></div>
              <div><dt>Metric</dt><dd>{incident.metric}</dd></div>
              <div><dt>Message</dt><dd>{incident.message}</dd></div>
              <div><dt>Value</dt><dd>{incident.value}%</dd></div>
              <div><dt>Threshold</dt><dd>{incident.threshold}%</dd></div>
              <div><dt>Severity</dt><dd><StatusIndicator status={incident.severity?.toLowerCase()} /></dd></div>
              <div><dt>Status</dt><dd><StatusIndicator status={incident.status?.toLowerCase()} /></dd></div>
              <div><dt>Detected</dt><dd>{formatTime(incident.created_at)}</dd></div>
              {incident.resolved_at && <div><dt>Resolved</dt><dd>{formatTime(incident.resolved_at)}</dd></div>}
              {incident.instance_id && <div><dt>Instance</dt><dd>{incident.instance_id}</dd></div>}
              {incident.region && <div><dt>Region</dt><dd>{incident.region}</dd></div>}
            </dl>
          </section>

          {recommendation && (
            <section className="detail-section">
              <h3>Remediation Recommendation</h3>
              <dl className="detail-grid">
                <div><dt>Action</dt><dd>{recommendation.action}</dd></div>
                <div><dt>Mode</dt><dd>{recommendation.mode}</dd></div>
                <div><dt>Message</dt><dd>{recommendation.message}</dd></div>
                <div><dt>Executed</dt><dd>{recommendation.executed ? "Yes" : "No"}</dd></div>
                {recommendation.created_at && <div><dt>Created</dt><dd>{formatTime(recommendation.created_at)}</dd></div>}
              </dl>
            </section>
          )}

          {auditHistory && auditHistory.length > 0 && (
            <section className="detail-section">
              <h3>Remediation Audit History</h3>
              <div className="audit-list">
                {auditHistory.map((record) => (
                  <div key={record.id} className="audit-record">
                    <div className="audit-record-header">
                      <strong>{record.action}</strong>
                      <StatusIndicator status={record.result?.toLowerCase()} size="sm" />
                    </div>
                    <dl className="audit-meta">
                      <div><dt>Mode</dt><dd>{record.mode}</dd></div>
                      <div><dt>Executed</dt><dd>{record.executed ? "Yes" : "No"}</dd></div>
                      <div><dt>Time</dt><dd>{formatTime(record.created_at)}</dd></div>
                      {record.message && <div><dt>Message</dt><dd>{record.message}</dd></div>}
                    </dl>
                  </div>
                ))}
              </div>
            </section>
          )}

          {evidence && (
            <section className="detail-section">
              <h3>Process Evidence</h3>
              <dl className="detail-grid">
                <div><dt>Incident ID</dt><dd>#{evidence.incident_id}</dd></div>
                <div><dt>Metric</dt><dd>{evidence.metric}</dd></div>
                <div><dt>Status</dt><dd>{evidence.incident_status}</dd></div>
                <div><dt>Snapshots</dt><dd>{evidence.snapshot_count}</dd></div>
                <div><dt>Scope</dt><dd>{evidence.evidence_scope}</dd></div>
              </dl>
              {evidence.snapshots && evidence.snapshots.length > 0 && (
                <div className="snapshots">
                  {evidence.snapshots.map((snapshot) => (
                    <div key={snapshot.id} className="snapshot-card">
                      <h4>Snapshot #{snapshot.id}</h4>
                      <dl className="snapshot-meta">
                        <div><dt>Captured</dt><dd>{snapshot.captured_at}</dd></div>
                        <div><dt>Reason</dt><dd>{snapshot.capture_reason}</dd></div>
                        <div><dt>Collection</dt><dd>{snapshot.collection_status}</dd></div>
                        <div><dt>Metric Value</dt><dd>{snapshot.metric_value}%</dd></div>
                        <div><dt>Threshold</dt><dd>{snapshot.threshold}%</dd></div>
                      </dl>
                      {snapshot.process_data?.processes?.length > 0 && (
                        <div className="table-container">
                          <table>
                            <thead>
                              <tr>
                                <th>Process</th>
                                <th>PID</th>
                                <th>CPU %</th>
                                <th>Memory %</th>
                              </tr>
                            </thead>
                            <tbody>
                              {snapshot.process_data.processes.map((process) => (
                                <tr key={`${snapshot.id}-${process.pid}`}>
                                  <td>{process.command}</td>
                                  <td>{process.pid}</td>
                                  <td>{process.cpu_percent}%</td>
                                  <td>{process.memory_percent}%</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      {snapshot.capture_reason === "MANUAL_TEST" && (
                        <p className="evidence-note">
                          Manual test snapshot: collected during test, not necessarily during original incident.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {evidenceLoading && (
            <section className="detail-section">
              <div className="loading-state">
                <Icon name="loader" size={24} spin />
                <span>Loading process evidence…</span>
              </div>
            </section>
          )}

          {evidenceError && !evidence && (
            <section className="detail-section">
              <ErrorState
                title="Failed to load evidence"
                message={evidenceError}
                onRetry={onFetchEvidence}
              />
            </section>
          )}
        </div>

        <div className="details-actions">
          <button
            className="btn-primary"
            onClick={() => onRequestRemediation?.(incident.id)}
            disabled={loading[incident.id]}
          >
            <Icon name="bulb" size={16} />
            <span>Recommend Remediation</span>
          </button>
          <button
            className="btn-success"
            onClick={() => onResolve?.(incident.id)}
            disabled={loading[incident.id]}
          >
            <Icon name="check-circle" size={16} />
            <span>Resolve Incident</span>
          </button>
          <button
            className="btn-secondary"
            onClick={() => onFetchEvidence?.(incident.id)}
            disabled={evidenceLoading}
          >
            <Icon name="refresh-cw" size={16} />
            <span>Refresh Evidence</span>
          </button>
        </div>
      </div>
    </div>
  );
}