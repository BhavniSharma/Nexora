/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import PageHeader from "../components/common/PageHeader";
import FilterToolbar from "../components/common/FilterToolbar";
import LoadingState from "../components/common/LoadingState";
import EmptyState from "../components/common/EmptyState";
import Icon from "../components/common/Icon";
import { getIncidents, getInstances } from "../services/api";

export default function AlertsPage() {
  const [incidents, setIncidents] = useState([]);
  const [instances, setInstances] = useState([]);
  const [instanceId, setInstanceId] = useState("ALL");
  const [selectedRegion, setSelectedRegion] = useState("us-east-1");
  const [timeRange, setTimeRange] = useState("1h");
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [instanceState, setInstanceState] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchIncidents = useCallback(async () => {
    try {
      const data = await getIncidents(instanceId);
      setIncidents(data.incidents || []);
    } catch (err) {
      console.error("Failed to fetch incidents:", err);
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

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchInstances();
    await fetchIncidents();
    setRefreshing(false);
  }, [fetchIncidents, fetchInstances]);

  useEffect(() => {
    fetchInstances();
    fetchIncidents();
    const interval = setInterval(fetchIncidents, 30000);
    return () => clearInterval(interval);
  }, [fetchIncidents, fetchInstances]);

  const criticalIncidents = incidents.filter(i => i.severity === "critical").length;
  const warningIncidents = incidents.filter(i => i.severity === "warning" || i.severity === "high").length;
  const infoIncidents = incidents.filter(i => i.severity === "info" || i.severity === "low").length;

  return (
    <div className="page">
      <PageHeader
        title="Alerts"
        subtitle="Monitor and manage alert rules, notification channels, and alert history."
        actions={[
          { label: "Refresh", icon: "refresh-cw", onClick: handleRefresh, disabled: refreshing },
        ]}
        breadcrumbs={[{ label: "Alerts", href: "/alerts" }]}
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
        <LoadingState message="Loading alerts data…" size="lg" />
      ) : (
        <>
          <section className="alert-summary" aria-labelledby="alert-summary-heading">
            <h2 id="alert-summary-heading" className="sr-only">Alert Summary</h2>
            <div className="alert-stats-grid">
              <div className="alert-stat critical">
                <Icon name="alert-triangle" size={24} />
                <div>
                  <strong>{criticalIncidents}</strong>
                  <span>Critical</span>
                </div>
              </div>
              <div className="alert-stat warning">
                <Icon name="alert-circle" size={24} />
                <div>
                  <strong>{warningIncidents}</strong>
                  <span>Warning</span>
                </div>
              </div>
              <div className="alert-stat info">
                <Icon name="bell" size={24} />
                <div>
                  <strong>{infoIncidents}</strong>
                  <span>Info</span>
                </div>
              </div>
              <div className="alert-stat total">
                <Icon name="activity" size={24} />
                <div>
                  <strong>{incidents.length}</strong>
                  <span>Total Active</span>
                </div>
              </div>
            </div>
          </section>

          <section className="alerts-section" aria-labelledby="alerts-heading">
            <h2 id="alerts-heading">Active Alerts</h2>

            {incidents.length === 0 ? (
              <EmptyState
                icon="check-circle"
                title="No active alerts"
                description="All systems are operating within normal parameters."
              />
            ) : (
              <div className="table-container">
                <table className="alerts-table" role="grid">
                  <thead>
                    <tr>
                      <th scope="col">Severity</th>
                      <th scope="col">Metric</th>
                      <th scope="col">Message</th>
                      <th scope="col">Value</th>
                      <th scope="col">Instance</th>
                      <th scope="col">Detected</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {incidents.map((incident) => (
                      <tr key={incident.id}>
                        <td>
                          <span className={`severity-badge severity-${incident.severity?.toLowerCase()}`}>
                            {incident.severity}
                          </span>
                        </td>
                        <td>{incident.metric}</td>
                        <td>{incident.message}</td>
                        <td>{incident.value}%</td>
                        <td>{incident.instance_id || "—"}</td>
                        <td>{new Date(incident.created_at).toLocaleString()}</td>
                        <td>
                          <button className="btn-icon" title="View details">
                            <Icon name="external-link" size={16} />
                          </button>
                          <button className="btn-icon" title="Acknowledge">
                            <Icon name="check-circle" size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="alert-rules-section">
              <h3>Alert Rules (Coming Soon)</h3>
              <p className="coming-soon">Alert rule configuration, notification channels, and escalation policies will be available in a future release.</p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}