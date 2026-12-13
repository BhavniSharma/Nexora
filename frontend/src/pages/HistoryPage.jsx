import { useState, useEffect, useCallback } from "react";
import PageHeader from "../components/common/PageHeader";
import FilterToolbar from "../components/common/FilterToolbar";
import LoadingState from "../components/common/LoadingState";
import EmptyState from "../components/common/EmptyState";
import DataFreshnessIndicator from "../components/common/DataFreshnessIndicator";
import Icon from "../components/common/Icon";
import { getIncidentHistory, getRemediationAudit, getProcessEvidence, getInstances, triggerDiscovery } from "../services/api";
import AuditRecords from "../components/incidents/AuditRecords";
import ProcessEvidenceView from "../components/incidents/ProcessEvidenceView";

export default function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [instances, setInstances] = useState([]);
  const [instanceId, setInstanceId] = useState("ALL");
  const [selectedRegion, setSelectedRegion] = useState("us-east-1");
  const [timeRange, setTimeRange] = useState("1h");
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [instanceState, setInstanceState] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSuccessfulFetch, setLastSuccessfulFetch] = useState(null);

  const [auditHistory, setAuditHistory] = useState({});
  const [evidenceHistory, setEvidenceHistory] = useState({});
  const [evidenceLoading, setEvidenceLoading] = useState({});
  const [evidenceErrors, setEvidenceErrors] = useState({});
  const [showAll, setShowAll] = useState(false);

  const fetchHistory = useCallback(async () => {
    try {
      const data = await getIncidentHistory(instanceId);
      setHistory(data.incidents || []);
      setLastSuccessfulFetch(new Date());
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setLoading(false);
    }
  }, [instanceId]);

  const fetchInstances = useCallback(async () => {
    try {
      const data = await getInstances();
      setInstances(data.instances || []);
    } catch (err) {
      console.error("Failed to fetch instances:", err);
      setInstances([]);
    }
  }, []);

  const fetchAudit = useCallback(async (incidentId) => {
    try {
      const data = await getRemediationAudit(incidentId);
      setAuditHistory((prev) => ({ ...prev, [incidentId]: data.audit_history }));
    } catch {
      console.error("Could not load audit history");
    }
  }, []);

  const fetchEvidence = useCallback(async (incidentId) => {
    setEvidenceLoading((prev) => ({ ...prev, [incidentId]: true }));
    setEvidenceErrors((prev) => ({ ...prev, [incidentId]: "" }));
    try {
      const data = await getProcessEvidence(incidentId);
      setEvidenceHistory((prev) => ({ ...prev, [incidentId]: data }));
    } catch (err) {
      setEvidenceErrors((prev) => ({ ...prev, [incidentId]: err.message || "Could not load process evidence." }));
    } finally {
      setEvidenceLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  }, []);

  const handleTriggerDiscovery = useCallback(async () => {
    setRefreshing(true);
    try {
      await triggerDiscovery();
      await fetchInstances();
    } catch (err) {
      console.error("Discovery failed:", err);
    } finally {
      setRefreshing(false);
    }
  }, [fetchInstances]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchInstances();
    await fetchHistory();
    setRefreshing(false);
  }, [fetchHistory, fetchInstances]);

  useEffect(() => {
    fetchInstances();
    fetchHistory();
    const interval = setInterval(fetchHistory, 30000);
    return () => clearInterval(interval);
  }, [fetchHistory, fetchInstances]);

  const displayHistory = showAll ? history : history.slice(0, 3);

  return (
    <div className="page">
      <PageHeader
        title="History"
        subtitle="Review past incidents, their resolution status, and associated audit trails."
        actions={[
          { label: "Refresh", icon: "refresh-cw", onClick: handleRefresh, disabled: refreshing },
          { label: "Discover", icon: "box", onClick: handleTriggerDiscovery, variant: "secondary" },
        ]}
        breadcrumbs={[{ label: "History", href: "/history" }]}
      />

      <FilterToolbar
        instanceId={instanceId}
        instances={instances}
        onInstanceChange={setInstanceId}
        selectedRegion={selectedRegion}
        onRegionChange={setSelectedRegion}
        timeRange={timeRange}
        onTimeRangeChange={setTimeRange}
        compareEnabled={compareEnabled}
        onCompareToggle={setCompareEnabled}
        instanceState={instanceState}
        onInstanceStateChange={setInstanceState}
        onRefresh={handleRefresh}
        refreshing={refreshing}
      />

      {loading ? (
        <LoadingState message="Loading history data…" size="lg" />
      ) : (
        <section className="history-panel" aria-labelledby="history-heading">
          <div className="panel-header">
            <h2 id="history-heading">Incident History</h2>
            <div className="panel-meta">
              <DataFreshnessIndicator status="live" lastUpdated={lastSuccessfulFetch} variant="inline" />
              <button className="view-all-btn" onClick={() => setShowAll(!showAll)}>
                {showAll ? "Show Less" : "View All"} <Icon name="arrow" size={14} />
              </button>
            </div>
          </div>

          {displayHistory.length === 0 ? (
            <EmptyState
              icon="clock"
              title="No incident history available"
              description="No past incidents found for the selected filters."
            />
          ) : (
            displayHistory.map((incident) => (
              <div className="history-item" key={incident.id}>
                <div className="history-row">
                  <span className={`history-check ${incident.status === "RESOLVED" ? "resolved" : "open"}`}>
                    {incident.status === "RESOLVED" ? "✓" : "!"}
                  </span>
                  <div className="history-copy">
                    <strong>#{incident.id} — {incident.metric}</strong>
                    <p>{incident.message}</p>
                    <small>
                      Value: <b>{incident.value}%</b>
                      <span>Severity: {incident.severity}</span>
                    </small>
                  </div>
                  <span className={`resolved-badge ${incident.status === "RESOLVED" ? "" : "open"}`}>
                    {incident.status}
                  </span>
                </div>

                <div className="history-actions">
                  <button onClick={() => fetchAudit(incident.id)}>
                    View Audit History
                  </button>
                  <button
                    onClick={() => fetchEvidence(incident.id)}
                    disabled={evidenceLoading[incident.id]}
                  >
                    {evidenceLoading[incident.id] ? "Loading…" : "View Process Evidence"}
                  </button>
                </div>

                {auditHistory[incident.id] && (
                  <details className="detail-panel" open>
                    <summary>Remediation Audit History</summary>
                    <AuditRecords records={auditHistory[incident.id]} />
                  </details>
                )}

                {(evidenceHistory[incident.id] || evidenceErrors[incident.id]) && (
                  <details className="detail-panel" open>
                    <summary>Historical Process Evidence</summary>
                    <ProcessEvidenceView
                      evidence={evidenceHistory[incident.id]}
                      error={evidenceErrors[incident.id]}
                    />
                  </details>
                )}
              </div>
            ))
          )}

          {!showAll && history.length > 3 && (
            <p className="empty-copy" style={{ textAlign: "center", marginTop: 10 }}>
              {history.length - 3} more incident(s) in storage. Click "View All" to see them.
            </p>
          )}
        </section>
      )}
    </div>
  );
}